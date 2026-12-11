#!/usr/bin/env python3
"""Serve app/ and collect feedback (D-003; mirrors P-001's scripts/playtest-serve.py, D-068/D-077/D-080/D-088 there).

Static files come from app/ (Cache-Control: no-cache; the service worker does the offline part).
GET /plan.json serves plan/plan.json, or contract/fixtures/plan.min.json when the real plan is missing
(GK_PLAN overrides the path; the Pages workflow does the same copy at deploy time).
GET /anim/<file> serves anim/out/<file> (D-007, contract/ANIM.md; GK_ANIM overrides the folder): manifest.json, clips
(video/mp4, with HTTP byte ranges: iOS Safari only plays video served with 206 responses) and posters. Missing -> 404,
which the app reads as "no clips".

Feedback API (CORS: only https://javidh.github.io, plus Private-Network preflight for Chrome):
POST /feedback JSON {"note", "kind": "do"|"ask", "version", "screen", "state": {...}, "audio": base64, "audio_type",
  "ts": epoch ms, "offline": bool, "transcribe": bool, "draft": bool}
  -> feedback/inbox/<stamp>.md (+ <stamp>.<m4a|webm|ogg> when audio). The .md: "# Feedback <stamp>", header lines
  "- kind/version/screen/offline/audio", the note, an optional "Voice: ..." line (audio is transcribed when sent
  offline, with no typed note, or with transcribe:true; draft:true lets the transcript replace the note), then
  "## State" with the app-state snapshot as a ```json block (instead of P-001's screenshot). Returns {"ok", "stamp"}.
POST /feedback/transcribe raw audio -> ffmpeg 16 kHz wav -> local whisper-server (GK_WHISPER_URL, default
  http://127.0.0.1:8178/inference) -> {"text": str | null, "error"?}.
GET /feedback/list -> {"items": [{"stamp", "ts", "kind", "screen", "text"}]}, newest first (inbox only).
PUT /feedback/<stamp> {"note"?, "kind"?} -> rewrites the text and/or kind; the old file goes to inbox/.edited/<stamp>.<n>.md.
DELETE /feedback/<stamp> -> moves <stamp>.* to inbox/.deleted/.
GK_INBOX overrides the inbox folder (tests); GK_QUIET=1 silences the request log.

Usage: python3 scripts/serve.py [port]   (default 8770, bound to 127.0.0.1; scripts/up.sh also runs tailscale serve :8444)
"""
import base64, datetime, email.utils, functools, http.server, json, os, re, shutil, subprocess, sys, tempfile, threading, urllib.parse, urllib.request, uuid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "app")
PLAN = os.environ.get("GK_PLAN") or os.path.join(ROOT, "plan", "plan.json")
FIXTURE = os.path.join(ROOT, "contract", "fixtures", "plan.min.json")
ANIM = os.environ.get("GK_ANIM") or os.path.join(ROOT, "anim", "out")
ANIM_NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*$")
INBOX = os.environ.get("GK_INBOX") or os.path.join(ROOT, "feedback", "inbox")
WHISPER = os.environ.get("GK_WHISPER_URL", "http://127.0.0.1:8178/inference")
FFMPEG = os.environ.get("GK_FFMPEG") or shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
ORIGINS = ("https://javidh.github.io",)
STAMP = re.compile(r"^\d{4}-\d{2}-\d{2}-\d{6}(-\d+)?$")
KINDS = ("do", "ask")
MAX_BODY = 40 * 1024 * 1024
MAX_NOTE = 20000
STATE_HEAD = "## State"
LOCK = threading.Lock()


def audio_ext(t):
    t = (t or "").lower()
    if "mp4" in t or "m4a" in t or "aac" in t:
        return ".m4a"
    if "ogg" in t:
        return ".ogg"
    if "wav" in t:
        return ".wav"
    return ".webm"


def transcribe(raw, ctype):
    with tempfile.TemporaryDirectory() as d:
        src, wav = os.path.join(d, "in" + audio_ext(ctype)), os.path.join(d, "out.wav")
        with open(src, "wb") as f:
            f.write(raw)
        r = subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-i", src, "-ar", "16000", "-ac", "1",
                            "-c:a", "pcm_s16le", wav], capture_output=True, timeout=30)
        if r.returncode != 0 or not os.path.exists(wav) or os.path.getsize(wav) <= 44:
            raise RuntimeError("ffmpeg: " + r.stderr.decode(errors="replace")[-300:])
        wavb = open(wav, "rb").read()
    b = uuid.uuid4().hex
    parts = [f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
             for k, v in (("response_format", "text"), ("language", "en"), ("temperature", "0.0"))]
    parts.append(f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode() + wavb + b"\r\n")
    parts.append(f"--{b}--\r\n".encode())
    rq = urllib.request.Request(WHISPER, data=b"".join(parts), method="POST", headers={"Content-Type": f"multipart/form-data; boundary={b}"})
    with urllib.request.urlopen(rq, timeout=60) as resp:
        return " ".join(resp.read().decode("utf-8", errors="replace").split())


def clean(v, n=160):
    return re.sub(r"[\x00-\x1f\"]+", " ", str(v))[:n].strip()


def note_parts(lines):
    """(meta dict, end of the "- k: v" header lines, start of the body, start of "## State" or len)."""
    meta, i = {}, 0
    if i < len(lines) and lines[i].startswith("# "):
        i += 1
    while i < len(lines) and not lines[i].strip():
        i += 1
    while i < len(lines) and lines[i].startswith("- "):
        k, _, v = lines[i][2:].partition(": ")
        meta[k.strip()] = v.strip()
        i += 1
    meta_end = i
    while i < len(lines) and not lines[i].strip():
        i += 1
    end = next((j for j in range(len(lines) - 1, i - 1, -1) if lines[j].rstrip() == STATE_HEAD), len(lines))
    return meta, meta_end, i, end


def note_summary(stamp):
    lines = open(os.path.join(INBOX, stamp + ".md"), encoding="utf-8", errors="replace").read().splitlines()
    meta, _, body, end = note_parts(lines)
    try:
        ts = datetime.datetime.strptime(stamp[:17], "%Y-%m-%d-%H%M%S").timestamp() * 1000
    except ValueError:
        ts = 0
    kind = meta.get("kind", "do")
    return {"stamp": stamp, "ts": int(ts), "kind": kind if kind in KINDS else "do", "screen": meta.get("screen", ""),
            "text": "\n".join(lines[body:end]).strip()}


def inbox_list():
    if not os.path.isdir(INBOX):
        return []
    stamps = [f[:-3] for f in os.listdir(INBOX) if f.endswith(".md") and STAMP.match(f[:-3])]
    return [note_summary(s) for s in sorted(stamps, reverse=True)]


def inbox_delete(stamp):
    names = [f for f in os.listdir(INBOX) if f.startswith(stamp + ".")]
    trash = os.path.join(INBOX, ".deleted")
    os.makedirs(trash, exist_ok=True)
    for f in names:
        dst, n = os.path.join(trash, f), 1
        while os.path.exists(dst):
            n += 1
            dst = os.path.join(trash, f"{stamp}.dup{n}{f[len(stamp):]}")
        shutil.move(os.path.join(INBOX, f), dst)
    return names


def inbox_edit(stamp, note, kind):
    md = os.path.join(INBOX, stamp + ".md")
    if not os.path.isfile(md):
        return None
    old = open(md, encoding="utf-8", errors="replace").read()
    keep = os.path.join(INBOX, ".edited")
    os.makedirs(keep, exist_ok=True)
    n = 1
    while os.path.exists(os.path.join(keep, f"{stamp}.{n}.md")):
        n += 1
    kept = f"{stamp}.{n}.md"
    shutil.copy2(md, os.path.join(keep, kept))
    lines = old.splitlines()
    _, meta_end, body, end = note_parts(lines)
    head = [l for l in lines[:meta_end] if not l.startswith("- edited: ")]
    if kind is not None:
        at = [i for i, l in enumerate(head) if l.startswith("- kind: ")]
        if at:
            head[at[0]] = f"- kind: {kind}"
        else:
            head.append(f"- kind: {kind}")
    head.append(f"- edited: {datetime.datetime.now():%Y-%m-%d %H:%M:%S} (earlier text: [.edited/{kept}](.edited/{kept}))")
    text = note if note is not None else "\n".join(lines[body:end]).strip()
    tail = "\n".join(lines[end:]).strip()
    out = "\n".join(head) + f"\n\n{text}\n" + (f"\n{tail}\n" if tail else "")
    with open(md + ".tmp", "w", encoding="utf-8") as f:
        f.write(out)
    os.replace(md + ".tmp", md)
    return kept


def plan_path():
    return PLAN if os.path.isfile(PLAN) else FIXTURE


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        if not os.environ.get("GK_QUIET"):
            super().log_message(fmt, *args)

    TYPES = {".webmanifest": "application/manifest+json", ".js": "text/javascript", ".json": "application/json",
             ".mp4": "video/mp4", ".jpg": "image/jpeg"}

    def guess_type(self, path):
        return self.TYPES.get(os.path.splitext(str(path))[1].lower()) or super().guess_type(path)

    def cors(self):
        o = self.headers.get("Origin", "")
        if o in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", o)
            self.send_header("Vary", "Origin")

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.cors()
        super().end_headers()

    def json_reply(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_body(self):
        n = int(self.headers.get("Content-Length", "0") or 0)
        if n <= 0 or n > MAX_BODY:
            self.send_error(413)
            return None
        return self.rfile.read(n)

    def stamp_of(self):
        path = self.path.split("?", 1)[0]
        if not path.startswith("/feedback/"):
            self.send_error(404)
            return None
        stamp = path[len("/feedback/"):]
        if not STAMP.match(stamp):
            self.json_reply(400, {"ok": False, "error": "bad stamp"})
            return None
        return stamp

    def do_OPTIONS(self):
        self.send_response(204)
        if self.headers.get("Origin", "") in ORIGINS:
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Private-Network", "true")
            self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/feedback/list":
            return self.json_reply(200, {"items": inbox_list()})
        if path.startswith("/anim/"):
            return self.send_anim(urllib.parse.unquote(path[len("/anim/"):]))
        if path == "/plan.json":
            body = open(plan_path(), "rb").read()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def send_anim(self, name):
        f = os.path.join(ANIM, name)
        if not ANIM_NAME.match(name) or not os.path.isfile(f):
            return self.send_error(404)
        st = os.stat(f)
        size = st.st_size
        # Validators: clips are re-rendered under the same names, so the service worker revalidates its cached copy
        # with If-None-Match / If-Modified-Since and gets a cheap 304 when unchanged (GitHub Pages sends both too).
        etag = f'"{st.st_mtime_ns:x}-{size:x}"'
        lm = email.utils.formatdate(int(st.st_mtime), usegmt=True)
        inm, ims = self.headers.get("If-None-Match"), self.headers.get("If-Modified-Since")
        fresh = etag in [t.strip() for t in inm.split(",")] if inm else False
        if not inm and ims:
            try:
                fresh = int(st.st_mtime) <= email.utils.parsedate_to_datetime(ims).timestamp()
            except (TypeError, ValueError):
                fresh = False
        if fresh:
            self.send_response(304)
            self.send_header("ETag", etag)
            self.send_header("Last-Modified", lm)
            self.end_headers()
            return
        start, end, code = 0, size - 1, 200
        m = re.match(r"^bytes=(\d*)-(\d*)$", self.headers.get("Range", "").strip())
        if m and (m.group(1) or m.group(2)):
            if m.group(1):
                start = int(m.group(1))
                end = min(int(m.group(2)), size - 1) if m.group(2) else size - 1
            else:  # suffix range: the last n bytes
                start = max(0, size - int(m.group(2)))
            if start >= size or start > end:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            code = 206
        with open(f, "rb") as fh:
            fh.seek(start)
            body = fh.read(end - start + 1)
        self.send_response(code)
        self.send_header("Content-Type", self.guess_type(f))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("ETag", etag)
        self.send_header("Last-Modified", lm)
        self.send_header("Content-Length", str(len(body)))
        if code == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def do_HEAD(self):
        path = self.path.split("?", 1)[0]
        if path.startswith("/anim/"):
            return self.send_anim(urllib.parse.unquote(path[len("/anim/"):]))
        super().do_HEAD()

    def do_DELETE(self):
        stamp = self.stamp_of()
        if stamp is None:
            return
        with LOCK:
            if not os.path.isfile(os.path.join(INBOX, stamp + ".md")):
                return self.json_reply(404, {"ok": False, "error": "not in the inbox"})
            self.json_reply(200, {"ok": True, "moved": inbox_delete(stamp)})

    def do_PUT(self):
        stamp = self.stamp_of()
        if stamp is None:
            return
        raw = self.read_body()
        if raw is None:
            return
        try:
            data = json.loads(raw)
            note, kind = data.get("note"), data.get("kind")
            if (note is None and kind is None) or (note is not None and not isinstance(note, str)) or (kind is not None and kind not in KINDS):
                raise ValueError
        except (ValueError, AttributeError):
            return self.json_reply(400, {"ok": False, "error": 'send {"note": text, "kind": "do" or "ask"}'})
        if note is not None:
            note = note.replace("\r\n", "\n").strip()
            if not note or len(note) > MAX_NOTE:
                return self.json_reply(400, {"ok": False, "error": "empty or too long note"})
        with LOCK:
            kept = inbox_edit(stamp, note, kind)
        if kept is None:
            return self.json_reply(404, {"ok": False, "error": "not in the inbox"})
        row = note_summary(stamp)
        self.json_reply(200, {"ok": True, "text": row["text"], "kind": row["kind"], "kept": kept})

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        if path == "/feedback/transcribe":
            raw = self.read_body()
            if raw is None:
                return
            try:
                text = transcribe(raw, self.headers.get("Content-Type", ""))
            except Exception as e:
                sys.stderr.write(f"transcribe failed: {e}\n")
                return self.json_reply(200, {"text": None, "error": str(e)[:300]})
            self.log_message("TRANSCRIBE bytes=%d chars=%d", len(raw), len(text))
            return self.json_reply(200, {"text": text})
        if path != "/feedback":
            return self.send_error(404)
        raw = self.read_body()
        if raw is None:
            return
        try:
            data = json.loads(raw)
            note = str(data.get("note") or "").strip()[:MAX_NOTE]
            audio = base64.b64decode(data.get("audio") or b"")
        except (ValueError, TypeError, AttributeError):
            return self.send_error(400)
        os.makedirs(INBOX, exist_ok=True)
        when = datetime.datetime.now()
        try:
            if data.get("ts"):
                when = datetime.datetime.fromtimestamp(float(data["ts"]) / 1000.0)
        except (ValueError, TypeError, OverflowError, OSError):
            pass
        offline = bool(data.get("offline"))
        voice = None
        if audio and (offline or not note or data.get("transcribe")):
            try:
                voice = transcribe(audio, data.get("audio_type", ""))
                if (data.get("draft") or not note) and voice.strip():
                    note, voice = voice.strip(), None
            except Exception as e:
                voice = f"(transcription failed: {str(e)[:200]})"
        with LOCK:
            base = when.strftime("%Y-%m-%d-%H%M%S")
            stamp, n = base, 1
            while os.path.exists(os.path.join(INBOX, stamp + ".md")):
                n += 1
                stamp = f"{base}-{n}"
            aname = ""
            if audio:
                aname = stamp + audio_ext(data.get("audio_type"))
                with open(os.path.join(INBOX, aname), "wb") as f:
                    f.write(audio)
            kind = data.get("kind") if data.get("kind") in KINDS else "do"
            out = [f"# Feedback {stamp}", "", f"- kind: {kind}"]
            for k in ("version", "screen"):
                if data.get(k):
                    out.append(f"- {k}: {clean(data[k])}")
            if self.headers.get("Origin"):
                out.append(f"- origin: {clean(self.headers['Origin'])}")
            if offline:
                out.append(f"- offline: recorded {when:%Y-%m-%d %H:%M:%S}, synced {datetime.datetime.now():%Y-%m-%d %H:%M:%S}")
            if aname:
                out.append(f"- audio: [{aname}]({aname})")
            out += ["", note or "(no text)"]
            if voice is not None:
                out += ["", f"Voice: {voice}"]
            state = data.get("state")
            if state is not None:
                snap = json.dumps(state, indent=1, ensure_ascii=False).replace("```", "'''")
                out += ["", STATE_HEAD, "", "```json", snap[:200000], "```"]
            with open(os.path.join(INBOX, stamp + ".md"), "w", encoding="utf-8") as f:
                f.write("\n".join(out) + "\n")
        self.json_reply(200, {"ok": True, "stamp": stamp})


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8770
    h = functools.partial(Handler, directory=SITE)
    class Server(http.server.ThreadingHTTPServer):
        request_queue_size = 128  # a cold page load opens ~30 module requests at once; the default backlog of 5 drops some
        daemon_threads = True
    Server(("127.0.0.1", port), h).serve_forever()


if __name__ == "__main__":
    main()
