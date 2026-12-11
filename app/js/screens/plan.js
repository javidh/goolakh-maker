// Plan tab (ui/plan.md) and the How-to sheet (ui/workout.md §3). D-008: phase bar, workout tiles with body maps,
// accordions for coach text; the clip is the how-to, text steps collapsed under it. Coach text stays plain text.
import { h } from "../ui/dom.js";
import { icon, eqIcon } from "../ui/icons.js";
import { sheet, clipSlot, clipPlayer, bodyMap, muscleChips, metaRow, accordion, toast } from "../ui/components.js";
import { placeChip, itemIcon } from "./places.js";
import { pickSheet } from "./free.js";
import { clipCaption } from "../clips.js";
import { currentPlace, setOverride, activeSession } from "../store.js";
import { resolveWorkout, available, fits } from "../places.js";
import { exerciseById, workoutById } from "../plan.js";
import { position, nextWorkoutId, rotationFor } from "../schedule.js";
import { fmtSetsReps, fmtClock } from "../format.js";
import { exerciseMuscles, workoutMuscles } from "../muscles.js";

export function render(ctx, [id]) {
  return id ? workoutDetail(ctx, id) : root(ctx);
}

const toggle = (ctx, key) => () => { ctx.ui[key] = !ctx.ui[key]; ctx.render(); };

function root(ctx) {
  const plan = ctx.plan;
  const ui = ctx.ui;
  const pos = position(plan, ctx.state.sessions);
  const next = nextWorkoutId(plan, ctx.state.sessions);
  const weeks = plan.program.weeks;
  const shown = plan.phases.find((p) => p.id === ui.phase) || pos.phase;
  const bar = ctx.topbar({ title: "Plan", titleHidden: true });

  const segs = plan.phases.map((ph) => {
    const cur = ph.id === pos.phase.id;
    const past = ph.toWeek < pos.week;
    const span = ph.toWeek - ph.fromWeek + 1;
    return h("button.seg" + (cur ? ".cur" : past ? ".past" : ""), { style: { flex: String(span) }, "aria-label": `${ph.name}, weeks ${ph.fromWeek}–${ph.toWeek}`, onclick: () => { ui.phase = ph.id; ctx.render(); } },
      past ? icon("check") : null, ph.name,
      cur ? h("i.mark", { style: { left: `${((pos.week - ph.fromWeek + 0.5) / span) * 100}%` } }) : null);
  });
  const phaseBar = h("div", { role: "img", "aria-label": `You're here: ${pos.phase.name}, week ${pos.week} of ${weeks}` }, h("div.phasebar", segs));

  const place = currentPlace(ctx.state);
  const tiles = h("div.wtiles", plan.workouts.map((w) => {
    const rows = resolveWorkout(plan, place, w);
    const sw = rows.filter((r) => r.how === "place" || r.how === "override").length;
    const nf = rows.filter((r) => r.how === "nofit").length;
    return h("a.wtile", { href: `#/plan/${encodeURIComponent(w.id)}`, "aria-label": `${w.name}${w.id === next ? ", next" : ""}` },
      h("div.top", bodyMap(workoutMuscles(plan, rows.map((r) => r.exerciseId)), "sm"), w.id === next ? h("span.chip.accent", "Next") : null),
      h("div.title", w.name),
      metaRow([{ icon: "clock", text: String(w.minutes), label: `about ${w.minutes} minutes` }, { icon: "sets", text: String(w.exercises.length), label: `${w.exercises.length} exercises` },
        sw ? { icon: "swap", text: String(sw), label: `${sw} swapped` } : null,
        nf ? { node: h("span.warn-i", icon("alert")), text: String(nf), label: `${nf} with no fit` } : null]));
  }));

  ui.tips ||= {};
  const content = h("div.screen.stack",
    h("h1.h1", { "data-large-title": "1" }, "Plan"),
    h("div.title", plan.program.name),
    metaRow([{ icon: "today", text: `${plan.program.daysPerWeek}/wk`, label: `${plan.program.daysPerWeek} days a week` },
      { icon: "clock", text: `${weeks} wk`, label: `${weeks} weeks` },
      { node: h("span.chip", rotationFor(plan, pos.week).join(" → ")), label: `rotation ${rotationFor(plan, pos.week).join(", ")}` }]),
    h("div", placeChip(ctx)),
    h("div.group", accordion({ label: "About", open: ui.about, onToggle: toggle(ctx, "about"), body: h("p.t2", plan.program.summary) })),
    phaseBar,
    h("p", shown.goal),
    shown.notes.length ? h("div.group", accordion({ label: "Notes", open: ui.notes, onToggle: toggle(ctx, "notes"), body: h("ul.howto", shown.notes.map((n) => h("li.small.t2.bul", n))) })) : null,
    tiles,
    h("div.group", accordion({ label: "How you progress", iconName: "arrow-up", open: ui.prog, onToggle: toggle(ctx, "prog"),
      body: h("div.stack", h("p", plan.progression.rule),
        h("p.t2", h("b", "If you stall: "), plan.progression.deload),
        h("p.t2", h("b", "Missed a session? "), plan.progression.missedSession),
        h("p.t2", h("b", "Rest days: "), plan.program.restDays)) })),
    h("div.caption.section-cap", "TIPS"),
    h("div.group", plan.tips.map((t, i) => accordion({ label: t.title, open: ui.tips[i], onToggle: () => { ui.tips[i] = !ui.tips[i]; ctx.render(); }, body: h("p.t2", t.text) }))));
  return { nodes: [bar, content], tab: "plan" };
}

function workoutDetail(ctx, id) {
  const plan = ctx.plan;
  const w = workoutById(plan, id);
  if (!w) return { redirect: "#/plan" };
  const ui = ctx.ui;
  const place = currentPlace(ctx.state);
  const avail = available(plan, place);
  const resolved = resolveWorkout(plan, place, w);
  const list = (items) => h("div", items.map((x) => h("div.row", { style: { minHeight: "44px", padding: "var(--sp-2) 0" } }, h("span.main.t2", x.text), h("span.num.t2", fmtClock(x.seconds)))));
  const mins = (items) => Math.ceil(items.reduce((n, x) => n + x.seconds, 0) / 60);
  const pick = (plannedId) => pickSheet(ctx, plannedId, (id) => {
    ctx.commit((st) => setOverride(st, place.id, plannedId, id));
    toast(`Swapped to ${ctx.exerciseName(id)}`);
  });
  const exRows = resolved.map((r) => {
    const x = r.rx || r.slot;
    const ex = exerciseById(plan, r.exerciseId);
    const plannedName = ctx.exerciseName(r.plannedId);
    const clip = ctx.clipFor(ex.id);
    let sub = null;
    if (r.how === "place") sub = h("div.subline", icon("swap"), h("span", `for ${plannedName} · no`), r.missing.map((m) => itemIcon(plan, m, { warn: true })));
    else if (r.how === "nofit") sub = h("div.subline", h("span.warn-i", icon("alert")), h("span", "no"), r.missing.map((m) => itemIcon(plan, m, { warn: true })));
    else if (r.how === "override") sub = h("div.subline", icon("swap"), h("span", `your pick for ${plannedName}`), !fits(ex, avail) ? h("span.chip.warn", `Not at ${place.name}`) : null,
      h("button.btn.ghost.inline", { onclick: () => { ctx.commit((st) => setOverride(st, place.id, r.plannedId, null)); toast(`Back to auto for ${plannedName}`); } }, "Back to auto"));
    const main = h("button.row.grow", { style: { minHeight: "64px" }, "aria-label": `${ex.name}, ${fmtSetsReps(x)}`, onclick: () => howToSheet(ctx, ex.id) },
      clip ? clipSlot(clip) : h("span.clip-slot", { "data-testid": "clip-slot", "data-state": "map" }, bodyMap(exerciseMuscles(plan, ex.id), 46)),
      h("div.main", h("div" + (r.how === "nofit" ? ".t3" : ""), ex.name),
        metaRow([{ node: eqIcon(ex.equipment) }, { icon: "clock", text: fmtClock(x.restSeconds), label: `rest ${fmtClock(x.restSeconds)}` }])),
      h("span.val.num", fmtSetsReps(x) + (x.perSide ? " /side" : "")));
    return h("div.pl-ex",
      h("div.row-wrap", main, r.how !== "planned" ? h("button.ib", { "aria-label": `Pick another for ${plannedName}`, onclick: () => pick(r.plannedId) }, icon("swap")) : null),
      sub);
  });
  const content = h("div.screen.stack",
    h("div", { style: { display: "flex", alignItems: "center", gap: "var(--sp-3)" } }, h("h1.h1", w.name),
      metaRow([{ icon: "clock", text: String(w.minutes), label: `about ${w.minutes} minutes` }])),
    bodyMap(workoutMuscles(plan, resolved.map((r) => r.exerciseId)), "md"),
    h("div.group", accordion({ label: `Warm-up ${mins(w.warmup)} min`, iconName: "clock", open: ui.wu, onToggle: toggle(ctx, "wu"), body: list(w.warmup) })),
    h("div.group", exRows),
    h("div.group", accordion({ label: `Cool-down ${mins(w.cooldown)} min`, iconName: "clock", open: ui.cd, onToggle: toggle(ctx, "cd"), body: list(w.cooldown) })));
  const bar = ctx.topbar({ left: { icon: "back", label: "Back", onclick: () => ctx.go("#/plan") }, title: w.name });
  return { nodes: [bar, content], tab: "plan" };
}

let stepsOpen = null; // remembered per app session, not per exercise (ui/workout.md §3)

/** How-to sheet. opts.inWorkout = { s, i } adds the easier/harder swap footer. */
export function howToSheet(ctx, exerciseId, opts = {}) {
  const ex = exerciseById(ctx.plan, exerciseId);
  const clip = ctx.clipFor(ex.id);
  const m = exerciseMuscles(ctx.plan, ex.id);
  const footer = [];
  if (opts.inWorkout) {
    const { i } = opts.inWorkout;
    const avail = available(ctx.plan, currentPlace(ctx.state));
    for (const [k, ic] of [["easier", "arrow-down"], ["harder", "arrow-up"]]) {
      if (ex[k] && fits(exerciseById(ctx.plan, ex[k]), avail)) footer.push(h("button.btn.sec", { "aria-label": `Swap for ${k}: ${ctx.exerciseName(ex[k])}`, onclick: async () => { sh.close(); const mod = await import("./workout.js"); mod.swapSheet(ctx, i, ex[k]); } }, icon(ic), ctx.exerciseName(ex[k])));
    }
  }
  const player = clip ? clipPlayer(clip) : null;
  const steps = h("div");
  const open = stepsOpen === null ? !clip : stepsOpen;
  const paintSteps = (isOpen) => {
    steps.replaceChildren(accordion({
      label: `Steps · ${ex.steps.length}`, open: isOpen,
      onToggle: () => { stepsOpen = !isOpen; paintSteps(stepsOpen); if (stepsOpen) steps.scrollIntoView({ block: "nearest" }); },
      body: h("ol.howto.ht-steps", { style: { listStyle: "none", padding: 0, margin: 0 } },
        ex.steps.map((t, n) => h("li", h("span.num-c.num", String(n + 1)), h("span", t))),
        ex.cues.map((t) => h("li", h("span.ok-i", icon("check")), h("span", t))),
        ex.mistakes.map((t) => h("li", h("span.no-i", icon("close")), h("span", t)))),
    }));
  };
  paintSteps(open);
  const sh = sheet({
    title: h("span", { style: { display: "inline-flex", alignItems: "center", gap: "var(--sp-2)" } }, ex.name, eqIcon(ex.equipment)),
    label: ex.name, tall: true, footerRow: true, footer,
    onClose: () => player && player.stop(),
    body: [
      player ? player.el : null,
      clip ? h("p.cap.t3.clip-caption", clipCaption(clip)) : null,
      h("div.ht-grid", bodyMap(m, "lg"),
        h("div.cols", h("div.cap.t3", "MAIN"), muscleChips(m.primary, "primary"),
          m.secondary.length ? [h("div.cap.t3", "HELPS"), muscleChips(m.secondary, "secondary")] : null)),
      h("div.group", { style: { marginTop: "var(--sp-3)" } }, steps),
    ],
  });
  if (player) setTimeout(() => player.start(), parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dur-slow")) || 0);
  return sh;
}
