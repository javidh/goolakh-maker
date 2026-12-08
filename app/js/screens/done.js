// Workout done summary (ui/workout-done.md).
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { noteSheet } from "../ui/components.js";
import { putSession } from "../store.js";
import { setNote } from "../log.js";
import { sessionVolume, hasUnweighted, sessionPRs, bestSet } from "../stats.js";
import { completed } from "../schedule.js";
import { fmtThousands, fmtDuration, fmtWeight, toDisplay, unitLabel, fmtNum } from "../format.js";

const LINES = ["That's how goolakhs are made.", "Another brick in the wall.", "Strong work. Eat, sleep, repeat.", "Goolakh +1."];

export function prLabel(pr, units) {
  const s = pr.set;
  if (pr.kind === "heaviest") return `${fmtWeight(s.weight, units)} × ${s.reps} · heaviest`;
  if (pr.kind === "repsAt") return `${fmtWeight(s.weight, units)} × ${s.reps} · most reps at ${fmtWeight(s.weight, units)}`;
  if (pr.kind === "reps") return `${s.reps} reps · most reps`;
  return `${s.seconds} s · longest hold`;
}

export function exerciseSummary(sets, units) {
  if (!sets.length) return null;
  if (sets.every((x) => x.reps === null)) return sets.map((x) => `${x.seconds} s`).join(", ");
  const b = bestSet(sets);
  const lead = b.weight ? fmtNum(toDisplay(b.weight, units)) : "BW";
  return `${lead} × ${sets.map((x) => x.reps).join(",")}`;
}

export function render(ctx, [id]) {
  const s = ctx.state.sessions.find((x) => x.id === id);
  if (!s || !s.endedAt) return { redirect: "#/today" };
  const units = ctx.units;
  const prs = sessionPRs(ctx.state.sessions, s);
  const comp = completed(ctx.state.sessions);
  const count = comp.findIndex((x) => x.id === s.id) + 1;
  const vol = sessionVolume(s);
  const sets = s.entries.reduce((n, e) => n + e.sets.length, 0);
  const finishedProgram = count === ctx.plan.program.weeks * ctx.plan.program.daysPerWeek;
  const exCount = new Set(s.entries.filter((e) => e.sets.length).map((e) => e.exerciseId)).size;

  const tiles = h("div.tiles",
    h("div.tile", h("div.v", fmtDuration(Date.parse(s.endedAt) - Date.parse(s.startedAt)).replace(" min", "")), h("div.l", Date.parse(s.endedAt) - Date.parse(s.startedAt) >= 3600000 ? "h:mm" : "min")),
    h("div.tile", { "data-testid": "stat-sets" }, h("div.v", String(sets)), h("div.l", "sets")),
    vol > 0
      ? h("div.tile", { "data-testid": "stat-volume" }, h("div.v", fmtThousands(toDisplay(vol, units))), h("div.l", `${unitLabel(units)} volume`))
      : h("div.tile", { "data-testid": "stat-volume" }, h("div.v", String(exCount)), h("div.l", "exercises")));

  const content = h("div.screen.stack", { style: { paddingBottom: "calc(var(--tap-log) + 48px + env(safe-area-inset-bottom))" } },
    icon("check", "big-check"),
    h("h1.h1", `${ctx.workoutName(s.workoutId)} done`),
    h("p.title.t2", { style: { fontWeight: "var(--fw-regular)" } }, prs.length ? "New PR. Goolakh behaviour." : LINES[(count - 1 + LINES.length) % LINES.length]),
    tiles,
    hasUnweighted(s) ? h("p.cap.t3", "Volume counts weighted sets only.") : null,
    prs.length ? h("div.stack", h("div.caption", { style: { color: "var(--pr)" } }, "NEW PRs"),
      prs.map((p) => h("div.pr-row", icon("trophy"), h("div", h("div", ctx.exerciseName(p.exerciseId)), h("div.small.t2", prLabel(p, units)))))) : null,
    h("div", h("div.caption", "EXERCISES"),
      s.entries.map((e) => h("div.exline", h("span", ctx.exerciseName(e.exerciseId)),
        e.sets.length ? h("span.r", exerciseSummary(e.sets, units)) : h("span.t3", "skipped")))),
    h("button.btn.ghost", { style: { justifyContent: "flex-start" }, onclick: () => noteSheet({ title: "Workout note", placeholder: "How did today go?", value: s.note,
      save: (t) => ctx.commit((st) => putSession(st, setNote(st.sessions.find((x) => x.id === s.id), null, t))) }) },
      icon("note"), s.note ? `“${s.note}”` : "Add a workout note"),
    finishedProgram ? h("div.notice.pr", `You finished all ${ctx.plan.program.weeks} weeks. Big goolakh energy.`) : null);

  const cta = h("div.fixed-cta.fixed-col", { style: { bottom: "calc(24px + env(safe-area-inset-bottom))" } },
    h("button.btn.pri.big", { onclick: () => ctx.go("#/today", { replace: true }) }, "Back to Today"));
  return { nodes: [ctx.topbar({ bare: true }), content, cta] };
}
