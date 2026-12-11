#!/usr/bin/env python3
"""Tests for scripts/serve.py: static app/, /plan.json (plan/plan.json or the fixture), the feedback API
(POST, list, PUT, DELETE, transcribe failure), CORS for https://javidh.github.io, the note file format.

Starts the server on a free port with GK_INBOX in a temp folder and GK_WHISPER_URL pointing at a closed port
(so the audio case gets the "transcription failed" line). Usage: python3 tests/serve_test.py  (exit 0 = all passed)
"""
import json, os, socket, subprocess, sys, tempfile, time, urllib.error, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
failed = []


def check(cond, what):
    print(("ok   " if cond else "FAIL ") + what)
    if not cond:
        failed.append(what)


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def req(base, method, path, body=None, headers=None):
    data = json.dumps(body).encode() if isinstance(body, (dict, list)) else body
    h = {"Content-Type": "application/json"} if isinstance(body, (dict, list)) else {}
    h.update(headers or {})
    r = urllib.request.Request(base + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(r, timeout=10) as resp:
            return resp.status, resp.headers, resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers, e.read()


def start(env_extra):
    port = free_port()
    env = dict(os.environ, **env_extra)
    p = subprocess.Popen([sys.executable, os.path.join(ROOT, "scripts", "serve.py"), str(port)], env=env,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    base = f"http://127.0.0.1:{port}"
    for _ in range(50):
        try:
            urllib.request.urlopen(base + "/", timeout=1)
            return p, base
        except Exception:
            time.sleep(0.1)
    p.kill()
    raise SystemExit("server did not start")


def main():
    tmp = tempfile.mkdtemp()
    inbox = os.path.join(tmp, "inbox")
    dead = free_port()
    anim = os.path.join(ROOT, "tests", "fixtures", "anim")
    proc, base = start({"GK_INBOX": inbox, "GK_WHISPER_URL": f"http://127.0.0.1:{dead}/inference",
                        "GK_PLAN": os.path.join(tmp, "missing-plan.json"), "GK_ANIM": anim})
    try:
        st, h, body = req(base, "GET", "/")
        check(st == 200 and b"<html" in body.lower(), "GET / serves app/index.html")
        check(h.get("Cache-Control") == "no-cache", "static files are served no-cache")
        st, h, body = req(base, "GET", "/plan.json")
        check(st == 200 and json.loads(body)["program"]["id"] == "fixture", "/plan.json falls back to the fixture when plan/plan.json is missing")
        st, h, _ = req(base, "GET", "/manifest.webmanifest")
        check(st == 200 and "manifest+json" in h.get("Content-Type", ""), "manifest served as application/manifest+json")

        # anim/out mapped to /anim/ (D-007), with byte ranges for iOS video
        st, h, body = req(base, "GET", "/anim/manifest.json")
        check(st == 200 and "goblet-squat" in json.loads(body)["clips"], "/anim/manifest.json served from anim/out (GK_ANIM)")
        size = os.path.getsize(os.path.join(anim, "goblet-squat.mp4"))
        st, h, body = req(base, "GET", "/anim/goblet-squat.mp4")
        check(st == 200 and h.get("Content-Type") == "video/mp4" and len(body) == size and h.get("Accept-Ranges") == "bytes", "mp4 served whole as video/mp4 with Accept-Ranges")
        st, h, body = req(base, "GET", "/anim/goblet-squat.mp4", headers={"Range": "bytes=0-99"})
        check(st == 206 and len(body) == 100 and h.get("Content-Range") == f"bytes 0-99/{size}", "Range request -> 206 with Content-Range")
        st, h, body = req(base, "GET", "/anim/goblet-squat.mp4", headers={"Range": f"bytes={size - 10}-"})
        check(st == 206 and len(body) == 10, "open-ended Range")
        st, h, _ = req(base, "GET", "/anim/goblet-squat.mp4", headers={"Range": f"bytes={size + 5}-"})
        check(st == 416, "unsatisfiable Range -> 416")
        st, h, body = req(base, "GET", "/anim/goblet-squat.jpg")
        check(st == 200 and h.get("Content-Type") == "image/jpeg", "poster served as image/jpeg")
        # validators so the service worker can revalidate a cached clip cheaply (re-rendered clips keep their names)
        st, h, _ = req(base, "GET", "/anim/goblet-squat.mp4")
        etag, lm = h.get("ETag"), h.get("Last-Modified")
        check(st == 200 and etag and etag.startswith('"') and lm, "clips carry ETag and Last-Modified")
        st, h, body = req(base, "GET", "/anim/goblet-squat.mp4", headers={"If-None-Match": etag})
        check(st == 304 and body == b"" and h.get("ETag") == etag, "If-None-Match matching -> 304, no body")
        st, h, body = req(base, "GET", "/anim/goblet-squat.mp4", headers={"If-None-Match": '"stale"'})
        check(st == 200 and len(body) == size, "If-None-Match stale -> 200 whole file")
        st, _, _ = req(base, "GET", "/anim/goblet-squat.mp4", headers={"If-Modified-Since": lm})
        check(st == 304, "If-Modified-Since unchanged -> 304")
        st, _, body = req(base, "GET", "/anim/goblet-squat.mp4", headers={"If-Modified-Since": "Thu, 01 Jan 1970 00:00:00 GMT"})
        check(st == 200 and len(body) == size, "If-Modified-Since older -> 200")
        st, _, _ = req(base, "GET", "/anim/..%2F..%2Fscripts%2Fserve.py")
        check(st == 404, "no path escape from /anim/")
        st, _, _ = req(base, "GET", "/anim/nope.mp4")
        check(st == 404, "missing clip -> 404")

        # CORS
        st, h, _ = req(base, "OPTIONS", "/feedback", headers={"Origin": "https://javidh.github.io", "Access-Control-Request-Method": "POST"})
        check(st == 204 and h.get("Access-Control-Allow-Origin") == "https://javidh.github.io", "preflight from github.io allowed")
        check("PUT" in h.get("Access-Control-Allow-Methods", "") and "DELETE" in h.get("Access-Control-Allow-Methods", ""), "preflight allows PUT and DELETE")
        st, h, _ = req(base, "OPTIONS", "/feedback", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"})
        check("Access-Control-Allow-Origin" not in h, "other origins get no CORS header")

        # POST a note
        state = {"route": "#/workout", "workoutId": "A", "set": 2}
        st, h, body = req(base, "POST", "/feedback", {"note": "Log button too small", "kind": "ask", "version": "0.1.0",
                                                      "screen": "#/workout", "state": state, "ts": 1767607200000},
                          headers={"Origin": "https://javidh.github.io"})
        check(st == 200 and h.get("Access-Control-Allow-Origin") == "https://javidh.github.io", "POST /feedback ok with CORS header")
        stamp = json.loads(body)["stamp"]
        md = open(os.path.join(inbox, stamp + ".md"), encoding="utf-8").read()
        check(md.startswith(f"# Feedback {stamp}\n"), "note file has a title")
        check("- kind: ask\n" in md and "- version: 0.1.0\n" in md and "- screen: #/workout\n" in md, "header: kind, version, screen")
        check("\nLog button too small\n" in md, "note text in the body")
        check("## State" in md and '"workoutId": "A"' in md and "```json" in md, "state snapshot as a JSON block")
        check(stamp.startswith(time.strftime("%Y-%m-%d", time.localtime(1767607200))), "stamp from ts")

        # offline flag + bad kind
        st, _, body = req(base, "POST", "/feedback", {"note": "queued one", "kind": "weird", "offline": True, "ts": 1767607200000})
        stamp2 = json.loads(body)["stamp"]
        md2 = open(os.path.join(inbox, stamp2 + ".md"), encoding="utf-8").read()
        check(stamp2 != stamp and "- kind: do\n" in md2 and "- offline: recorded" in md2, "same ts gets a new stamp; unknown kind -> do; offline line")

        # audio with transcription down
        import base64
        st, _, body = req(base, "POST", "/feedback", {"note": "", "audio": base64.b64encode(b"notaudio").decode(), "audio_type": "audio/mp4"})
        stamp3 = json.loads(body)["stamp"]
        md3 = open(os.path.join(inbox, stamp3 + ".md"), encoding="utf-8").read()
        check(os.path.exists(os.path.join(inbox, stamp3 + ".m4a")) and "Voice: (transcription failed" in md3, "audio saved; failed transcription noted")
        st, _, body = req(base, "POST", "/feedback/transcribe", b"notaudio", headers={"Content-Type": "audio/mp4"})
        check(st == 200 and json.loads(body)["text"] is None, "transcribe failure -> {text: null}")

        # list
        st, _, body = req(base, "GET", "/feedback/list")
        items = json.loads(body)["items"]
        check([i["stamp"] for i in items] == sorted([stamp, stamp2, stamp3], reverse=True), "list newest first")
        first = next(i for i in items if i["stamp"] == stamp)
        check(first["text"] == "Log button too small" and first["kind"] == "ask", "list text stops before ## State")

        # PUT
        st, _, body = req(base, "PUT", f"/feedback/{stamp}", {"note": "Log button bigger please", "kind": "do"})
        check(st == 200 and json.loads(body)["text"] == "Log button bigger please", "PUT edits the text")
        md = open(os.path.join(inbox, stamp + ".md"), encoding="utf-8").read()
        check("- kind: do\n" in md and "## State" in md and "- edited:" in md, "PUT keeps the state block, updates kind, notes the edit")
        check(os.path.exists(os.path.join(inbox, ".edited", stamp + ".1.md")), "old text kept in .edited/")
        st, _, _ = req(base, "PUT", f"/feedback/{stamp}", {"note": "   "})
        check(st == 400, "empty note -> 400")
        st, _, _ = req(base, "PUT", "/feedback/2099-01-01-000000", {"note": "x"})
        check(st == 404, "unknown stamp -> 404")
        st, _, _ = req(base, "PUT", "/feedback/..%2Fetc", {"note": "x"})
        check(st == 400, "bad stamp -> 400")

        # DELETE
        st, _, _ = req(base, "DELETE", f"/feedback/{stamp2}")
        check(st == 200 and not os.path.exists(os.path.join(inbox, stamp2 + ".md")) and os.path.exists(os.path.join(inbox, ".deleted", stamp2 + ".md")), "DELETE moves to .deleted/")
        st, _, _ = req(base, "DELETE", f"/feedback/{stamp2}")
        check(st == 404, "second DELETE -> 404")
    finally:
        proc.kill()

    # plan/plan.json preferred when it exists
    plan = os.path.join(tmp, "plan.json")
    with open(os.path.join(ROOT, "contract", "fixtures", "plan.min.json")) as f:
        p = json.load(f)
    p["program"]["id"] = "real"
    with open(plan, "w") as f:
        json.dump(p, f)
    proc, base = start({"GK_INBOX": inbox, "GK_PLAN": plan, "GK_ANIM": os.path.join(tmp, "no-anim")})
    try:
        st, _, body = req(base, "GET", "/plan.json")
        check(json.loads(body)["program"]["id"] == "real", "/plan.json serves plan/plan.json when present")
        st, _, _ = req(base, "GET", "/anim/manifest.json")
        check(st == 404, "no anim/out -> /anim/manifest.json 404 (app shows no clips)")
    finally:
        proc.kill()

    print(f"\n{'FAILED: ' + str(len(failed)) if failed else 'all passed'}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
