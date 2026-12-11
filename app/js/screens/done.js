// Workout done summary (ui/workout-done.md, D-008: ring/clock/weight tiles, body map, rep bars per exercise).
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { noteSheet, ring, bodyMap, repBarsEl, exTile } from "../ui/components.js";
import { putSession } from "../store.js";
import { setNote } from "../log.js";
import { sessionVolume, hasUnweighted, sessionPRs, bestSet, repBars, ringValue } from "../stats.js";
import { completed, completedPlan } from "../schedule.js";
import { fmtThousands, fmtDuration, fmtWeight, toDisplay, unitLabel, fmtNum } from "../format.js";
import { exerciseById, workoutById } from "../plan.js";
import { workoutMuscles } from "../muscles.js";
import { plannedTotal } from "./today.js";

const LINES = ["That's how goolakhs are made.", "Another brick in the wall.", "Strong work. Eat, sleep, repeat.", "Goolakh +1."];
const PR_WORDS = { heaviest: "heaviest", repsAt: "most reps at this weight", reps: "most reps", hold: "longest hold" };

/** Spoken form of a PR (aria-labels; D-008 shows PRs as bars and trophies). */
export function prLabel(pr, units) {
  const s = pr.set;
  if (pr.kind === "heaviest" || pr.kind === "repsAt") return `PR: ${fmtWeight(s.weight, units)} × ${s.reps}, ${PR_WORDS[pr.kind]}`;
  if (pr.kind === "reps") return `PR: ${s.reps} reps, most reps`;
  return `PR: ${s.seconds} s, longest hold`;
}

export function exerciseSummary(sets, units) {
  if (!sets.length) return null;
  if (sets.every((x) => x.reps === null)) return sets.map((x) => `${x.seconds} s`).join(", ");
  const b = bestSet(sets);
  const lead = b.weight ? fmtNum(toDisplay(b.weight, units)) : "BW";
  return `${lead} × ${sets.map((x) => x.reps).join(",")}`;
}

/** The slot's rep range for an entry (for rep bars); falls back to the logged values. */
export function rangeFor(plan, s, e) {
  const slot = e.rx || (plan && s.workoutId && workoutById(plan, s.workoutId) ? workoutById(plan, s.workoutId).exercises[e.slot] : null);
  if (slot) return { range: slot.reps, type: slot.type };
  const time = e.sets.some((x) => x.reps === null);
  const vals = e.sets.map((x) => (time ? x.seconds : x.reps) || 0);
  return { range: [Math.min(...vals), Math.max(...vals, 1)], type: time ? "time" : "reps" };
}

export function render(ctx, [id]) {
  const s = ctx.state.sessions.find((x) => x.id === id);
  if (!s || !s.endedAt) return { redirect: "#/today" };
  const plan = ctx.plan;
  const units = ctx.units;
  const prs = sessionPRs(ctx.state.sessions, s);
  const comp = completed(ctx.state.sessions);
  const count = comp.findIndex((x) => x.id === s.id) + 1;
  const vol = sessionVolume(s);
  const sets = s.entries.reduce((n, e) => n + e.sets.length, 0);
  const planned = Math.max(sets, plannedTotal(plan, { ...s, entries: s.entries.map((e) => ({ ...e, status: e.sets.length ? "done" : "skipped" })) }));
  const planCount = completedPlan(ctx.state.sessions).findIndex((x) => x.id === s.id) + 1;
  const finishedProgram = s.kind !== "free" && planCount === plan.program.weeks * plan.program.daysPerWeek;
  const doneIds = [...new Set(s.entries.filter((e) => e.sets.length).map((e) => e.exerciseId))];
  const mins = Math.round((Date.parse(s.endedAt) - Date.parse(s.startedAt)) / 60000);

  const tiles = h("div.tiles.done-tiles",
    h("div.tile", { "data-testid": "stat-sets", role: "img", "aria-label": `${sets} of ${planned} sets logged` }, ring({ value: ringValue(sets, planned), text: String(sets), denom: `/${planned}`, label: "" })),
    h("div.tile", { role: "img", "aria-label": `${fmtDuration(mins * 60000)}`.replace("min", "minutes") }, icon("clock"), h("div.v", mins >= 60 ? fmtDuration(mins * 60000) : String(mins))),
    vol > 0
      ? h("div.tile", { "data-testid": "stat-volume", role: "img", "aria-label": `Volume ${fmtThousands(toDisplay(vol, units))} ${unitLabel(units)}${hasUnweighted(s) ? ", weighted sets only" : ""}` },
        icon("weight"), h("div.v", fmtThousands(toDisplay(vol, units))))
      : h("div.tile", { "data-testid": "stat-volume", role: "img", "aria-label": `${doneIds.length} exercises, bodyweight and time only` }, icon("eq-bodyweight"), h("div.v", String(doneIds.length))));

  const rows = s.entries.map((e) => {
    const ex = plan && exerciseById(plan, e.exerciseId);
    const pr = prs.find((p) => p.exerciseId === e.exerciseId);
    const prIndex = pr ? e.sets.findIndex((x) => x.loggedAt === pr.set.loggedAt && x.weight === pr.set.weight && x.reps === pr.set.reps && x.seconds === pr.set.seconds) : -1;
    const { range, type } = rangeFor(plan, s, e);
    return h("div.drow", { "data-testid": "done-row" },
      exTile({ clip: ctx.clipFor(e.exerciseId), equipment: ex ? ex.equipment : "other", size: 32, label: ctx.exerciseName(e.exerciseId) }),
      h("div.main",
        h("div.prow-mid", h("span.small", ctx.exerciseName(e.exerciseId)), pr ? h("span.chip.pr", { "aria-label": prLabel(pr, units) }, icon("trophy")) : null),
        e.sets.length ? repBarsEl(repBars(e.sets, range, type), units, { prIndex, label: exerciseSummary(e.sets, units) })
          : h("span.t3", { "aria-label": "skipped", style: { display: "flex" } }, icon("skip"))));
  });

  const content = h("div.screen.stack", { style: { paddingBottom: "calc(var(--tap-log) + 48px + env(safe-area-inset-bottom))" } },
    icon("check", "big-check"),
    h("h1.h1", `${ctx.sessionName(s)} done`),
    h("p.title.t2", { style: { fontWeight: "var(--fw-regular)" } }, prs.length ? "New PR. Goolakh behaviour." : LINES[(count - 1 + LINES.length) % LINES.length]),
    tiles,
    h("div", { style: { display: "flex", alignItems: "center", gap: "var(--sp-4)" } }, bodyMap(workoutMuscles(plan, doneIds), "md"),
      prs.length ? h("span.chip.pr", { "aria-label": `${prs.length} PR${prs.length > 1 ? "s" : ""}` }, icon("trophy"), String(prs.length)) : null),
    h("div", rows),
    h("button.ib", { "aria-label": "Workout note", style: s.note ? { width: "auto", borderRadius: "var(--r-md)", padding: "0 var(--sp-2)", gap: "var(--sp-2)", display: "inline-flex" } : {},
      onclick: () => noteSheet({ title: "Workout note", placeholder: "How did today go?", value: s.note,
        save: (t) => ctx.commit((st) => putSession(st, setNote(st.sessions.find((x) => x.id === s.id), null, t))) }) },
      icon("note"), s.note ? h("span.t2", `“${s.note}”`) : null),
    finishedProgram ? h("div.notice.pr", icon("trophy"), `${plan.program.weeks}/${plan.program.weeks} weeks`) : null);

  const cta = h("div.fixed-cta.fixed-col", { style: { bottom: "calc(24px + env(safe-area-inset-bottom))" } },
    h("button.btn.pri.big", { onclick: () => ctx.go("#/today", { replace: true }) }, "Back to Today"));
  return { nodes: [ctx.topbar({ bare: true }), content, cta] };
}
