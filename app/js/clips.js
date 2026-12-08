// Exercise demo clips (D-007, contract/ANIM.md, ui/exercise-clip.md). Pure apart from loadClips' injected fetch.
// anim/manifest.json next to index.html (serve.py and the Pages workflow map anim/out/ there). Anything wrong with
// the manifest means "no clips": the app then looks exactly as it did before clips existed.

export const NO_CLIPS = Object.freeze({});
const SAFE = /^[a-z0-9][a-z0-9._-]*$/i; // a plain file name inside anim/: no folders, no URLs

/** Fetch and parse the manifest into { [exerciseId]: { mp4, poster, seconds, view } } (URLs relative to the page). */
export async function loadClips(url, fetchFn = globalThis.fetch) {
  try {
    const r = await fetchFn(url, { cache: "no-cache" });
    if (!r.ok) return NO_CLIPS;
    const m = await r.json();
    if (!m || m.version !== 1 || typeof m.clips !== "object") return NO_CLIPS;
    const base = url.replace(/[^/]*$/, "");
    const out = {};
    for (const [id, c] of Object.entries(m.clips)) {
      if (!c || !SAFE.test(c.mp4 || "") || !SAFE.test(c.poster || "")) continue;
      out[id] = { mp4: base + c.mp4, poster: base + c.poster, seconds: Number(c.seconds) || 0, view: c.view };
    }
    return Object.keys(out).length ? out : NO_CLIPS;
  } catch (e) {
    return NO_CLIPS;
  }
}

export const clipFor = (clips, exerciseId) => (clips && clips[exerciseId]) || null;

export const hasAnyClip = (clips, ids) => ids.some((id) => clipFor(clips, id));

const VIEWS = { side: "Side view", front: "Front view", "three-quarter": "Three-quarter view" };

/** "Side view · loops 3 s" */
export function clipCaption(clip) {
  const loop = `loops ${Math.round(clip.seconds * 10) / 10} s`;
  return VIEWS[clip.view] ? `${VIEWS[clip.view]} · ${loop}` : loop.charAt(0).toUpperCase() + loop.slice(1);
}
