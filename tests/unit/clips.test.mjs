// Exercise clips (D-007, contract/ANIM.md, ui/exercise-clip.md). Written before app/js/clips.js (D-006).
import test from "node:test";
import assert from "node:assert/strict";
import { loadClips, clipFor, clipCaption, hasAnyClip, NO_CLIPS } from "../../app/js/clips.js";
import { loadJSON } from "./helpers.mjs";

const manifest = () => loadJSON("tests/fixtures/anim/manifest.json");
const ok = (body) => async () => ({ ok: true, status: 200, json: async () => body });

test("loadClips: a valid manifest gives a lookup with URLs under anim/", async () => {
  const clips = await loadClips("anim/manifest.json", ok(manifest()));
  assert.deepEqual(clipFor(clips, "goblet-squat"), { mp4: "anim/goblet-squat.mp4", poster: "anim/goblet-squat.jpg", seconds: 2, view: "side" });
  assert.equal(clipFor(clips, "plank"), null, "no entry = no clip");
});

test("missing, unreachable or broken manifest -> no clips (never throws)", async () => {
  assert.equal(await loadClips("x", async () => ({ ok: false, status: 404, json: async () => manifest() })), NO_CLIPS, "a 404 body is never read");
  assert.equal(await loadClips("x", async () => { throw new TypeError("offline"); }), NO_CLIPS);
  assert.equal(await loadClips("x", async () => ({ ok: true, json: async () => { throw new SyntaxError("bad"); } })), NO_CLIPS);
  assert.equal(await loadClips("x", ok({ version: 2, clips: {} })), NO_CLIPS, "unknown version");
  assert.equal(clipFor(NO_CLIPS, "goblet-squat"), null);
});

test("entries without both files, or with unsafe paths, are dropped", async () => {
  const m = manifest();
  m.clips["no-poster"] = { mp4: "a.mp4", seconds: 3, view: "side" };
  m.clips["escape"] = { mp4: "../secret.mp4", poster: "x.jpg", seconds: 3, view: "side" };
  m.clips["abs"] = { mp4: "https://evil.example/x.mp4", poster: "x.jpg", seconds: 3, view: "side" };
  const clips = await loadClips("anim/manifest.json", ok(m));
  assert.equal(clipFor(clips, "no-poster"), null);
  assert.equal(clipFor(clips, "escape"), null);
  assert.equal(clipFor(clips, "abs"), null);
  assert.ok(clipFor(clips, "goblet-squat"));
});

test("caption: view label + loop length", () => {
  assert.equal(clipCaption({ view: "side", seconds: 3 }), "Side view · loops 3 s");
  assert.equal(clipCaption({ view: "three-quarter", seconds: 2.5 }), "Three-quarter view · loops 2.5 s");
  assert.equal(clipCaption({ view: "front", seconds: 4 }), "Front view · loops 4 s");
  assert.equal(clipCaption({ view: "odd", seconds: 4 }), "Loops 4 s");
});

test("hasAnyClip for a workout's exercise ids (Plan rows get a slot only then)", async () => {
  const clips = await loadClips("anim/manifest.json", ok(manifest()));
  assert.equal(hasAnyClip(clips, ["plank", "goblet-squat"]), true);
  assert.equal(hasAnyClip(clips, ["plank"]), false);
  assert.equal(hasAnyClip(NO_CLIPS, ["goblet-squat"]), false);
});
