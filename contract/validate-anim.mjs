// Validate anim/out against contract/ANIM.md. Usage: node contract/validate-anim.mjs [anim/out] [plan/plan.json]
import { readFileSync, statSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
const dir = process.argv[2] || "anim/out", planFile = process.argv[3] || "plan/plan.json";
const bad = [];
const m = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
const planEx = new Map(JSON.parse(readFileSync(planFile, "utf8")).exercises.map((e) => [e.id, e]));
const ids = new Set(planEx.keys());
const same = (a, b) => JSON.stringify([...(a || [])].sort()) === JSON.stringify([...(b || [])].sort());
if (m.version !== 1) bad.push("manifest version must be 1");
for (const [id, c] of Object.entries(m.clips || {})) {
  if (!ids.has(id)) bad.push(`${id}: not an exercise in ${planFile}`);
  const pe = planEx.get(id);
  if (pe && !(c.muscles && same(c.muscles.primary, pe.primary) && same(c.muscles.secondary, pe.secondary))) bad.push(`${id}: muscles differ from the plan`);
  if (c.approved !== true) bad.push(`${id}: not approved by the coach`);
  if (!["side", "front", "three-quarter"].includes(c.view)) bad.push(`${id}: bad view ${c.view}`);
  if (!(c.seconds >= 2 && c.seconds <= 5)) bad.push(`${id}: seconds ${c.seconds} not in 2–5`);
  for (const [k, max] of [["mp4", 400e3], ["poster", 60e3]]) {
    const f = join(dir, c[k] || "");
    if (!c[k] || !existsSync(f)) { bad.push(`${id}: missing ${k}`); continue; }
    if (statSync(f).size > max) bad.push(`${id}: ${c[k]} is ${statSync(f).size} bytes > ${max}`);
  }
  const f = join(dir, c.mp4 || "");
  if (c.mp4 && existsSync(f)) {
    try {
      const o = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height,pix_fmt", "-of", "csv=p=0", f]).toString().trim();
      if (o !== "h264,720,720,yuv420p") bad.push(`${id}: stream is ${o}, want h264,720,720,yuv420p`);
      const a = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", f]).toString().trim();
      if (a) bad.push(`${id}: has audio`);
    } catch (e) { bad.push(`${id}: ffprobe failed`); }
  }
}
if (bad.length) { bad.forEach((b) => console.log("INVALID: " + b)); process.exit(1); }
console.log(`valid: ${Object.keys(m.clips || {}).length} clips`);
