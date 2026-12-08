// Muscles for the body map (D-008, ui/components.md "Body map"). Pure.
import { exerciseById } from "./plan.js";

export const MUSCLE_NAMES = {
  chest: "Chest", "front-delts": "Front shoulders", "side-delts": "Side shoulders", "rear-delts": "Rear shoulders",
  biceps: "Biceps", triceps: "Triceps", forearms: "Forearms", traps: "Traps", lats: "Lats", "upper-back": "Upper back",
  "lower-back": "Lower back", abs: "Abs", obliques: "Obliques", glutes: "Glutes", quads: "Quads",
  hamstrings: "Hamstrings", adductors: "Inner thighs", calves: "Calves",
};

export function exerciseMuscles(plan, id) {
  const e = exerciseById(plan, id);
  return e ? { primary: e.primary.slice(), secondary: e.secondary.filter((m) => !e.primary.includes(m)) } : { primary: [], secondary: [] };
}

/** Union over exercises: primary if primary in any, else secondary if secondary in any. */
export function workoutMuscles(plan, ids) {
  const prim = [], sec = [];
  for (const id of ids) for (const m of exerciseMuscles(plan, id).primary) if (!prim.includes(m)) prim.push(m);
  for (const id of ids) for (const m of exerciseMuscles(plan, id).secondary) if (!prim.includes(m) && !sec.includes(m)) sec.push(m);
  return { primary: prim, secondary: sec };
}

const list = (ids) => {
  const n = ids.map((m) => (MUSCLE_NAMES[m] || m).toLowerCase());
  return n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
};

/** "Works quads and glutes; helps inner thighs and abs" (the body map's aria-label). */
export function musclesLabel({ primary, secondary }) {
  return `Works ${list(primary)}${secondary.length ? `; helps ${list(secondary)}` : ""}`;
}
