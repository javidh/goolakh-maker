# Contract: exercise animation clips (D-007)

The only link between the animator (`anim/`) and the app (`app/`). The app never runs Godot; it plays files. The animator never edits app code.

Output folder: `anim/out/` (committed). For each exercise id from `plan/plan.json`:
- `anim/out/<exercise-id>.mp4`: H.264 (yuv420p, `+faststart`), no audio, square 720×720, 24 fps, one rep that loops seamlessly (first frame = last frame), 2–5 s, ≤ 400 KB.
- `anim/out/<exercise-id>.jpg`: poster, the start position, 720×720, ≤ 60 KB.

`anim/out/manifest.json`:
```json
{ "version": 1,
  "clips": { "goblet-squat": { "mp4": "goblet-squat.mp4", "poster": "goblet-squat.jpg", "seconds": 3.0, "view": "side" } } }
```
`view`: "side" | "front" | "three-quarter". An exercise without an entry has no clip; the app shows its text how-to only.
The app loads them from `anim/` next to `index.html` (serve.py and the Pages workflow map `anim/out/` there, like plan.json).
Validator: `node contract/validate-anim.mjs` (every manifest entry's files exist and meet the limits; every id exists in plan/plan.json).
