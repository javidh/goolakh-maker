// Plan tab (ui/plan.md) and the How-to sheet (ui/workout.md §3). Coach text is rendered as plain text.
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { sheet, clipSlot, clipPlayer } from "../ui/components.js";
import { clipCaption } from "../clips.js";
import { withSettings } from "../store.js";
import { exerciseById, workoutById } from "../plan.js";
import { position, nextWorkoutId, rotationFor } from "../schedule.js";
import { fmtSetsReps, fmtClock } from "../format.js";

export function render(ctx, [id]) {
  return id ? workoutDetail(ctx, id) : root(ctx);
}

function root(ctx) {
  const plan = ctx.plan;
  const ui = ctx.ui;
  const pos = position(plan, ctx.state.sessions);
  const next = nextWorkoutId(plan, ctx.state.sessions);
  if (ui.open === undefined) ui.open = pos.phase.id;
  const bar = ctx.topbar({ title: "Plan", titleHidden: true });
  const phases = plan.phases.map((ph) => {
    const cur = ph.id === pos.phase.id;
    const past = ph.toWeek < pos.week;
    const open = ui.open === ph.id;
    return h("button.phase", { "aria-expanded": String(open), onclick: () => { ui.open = open ? null : ph.id; ctx.render(); } },
      h("span.dot" + (cur ? ".cur" : past ? ".past" : ""), past ? icon("check", "sm") : null),
      h("div.main",
        h("div", { style: { display: "flex", gap: "var(--sp-2)", alignItems: "center", flexWrap: "wrap" } },
          h("span", { style: { fontWeight: "var(--fw-semi)" } }, ph.name), h("span.small.t2", `weeks ${ph.fromWeek}–${ph.toWeek}`),
          cur ? h("span.chip.accent", "You're here") : null),
        h("p.small.t2", ph.goal),
        open && ph.notes.length ? h("ul", ph.notes.map((n) => h("li.small.t2.bul", n))) : null),
      !cur ? h("span.chev", icon(open ? "down" : "chevron")) : null);
  });
  const workouts = plan.workouts.map((w) => h("a.row", { href: `#/plan/${encodeURIComponent(w.id)}` },
    h("div.main", h("div", w.name), h("div.sub", `~${w.minutes} min · ${w.exercises.length} exercises`)),
    w.id === next ? h("span.chip.accent", "Next") : null, h("span.chev", icon("chevron"))));
  ui.tips ||= {};
  const tips = plan.tips.map((t, i) => h("button.row", { style: { flexDirection: "column", alignItems: "stretch" }, "aria-expanded": String(!!ui.tips[i]), onclick: () => { ui.tips[i] = !ui.tips[i]; ctx.render(); } },
    h("div", { style: { display: "flex", justifyContent: "space-between" } }, h("span", t.title), icon(ui.tips[i] ? "down" : "chevron")),
    ui.tips[i] ? h("p.t2", { style: { marginTop: "var(--sp-2)" } }, t.text) : null));
  const rot = rotationFor(plan, pos.week).join(" → ");
  const content = h("div.screen.stack",
    h("h1.h1", { "data-large-title": "1" }, "Plan"),
    h("div.title", plan.program.name),
    h("p.t2", plan.program.summary),
    h("div.chips", h("span.chip", `${plan.program.daysPerWeek} days/week`), h("span.chip", `${plan.program.weeks} weeks`), h("span.chip", rot)),
    h("div.caption.section-cap", "PHASES"), h("div.group", phases),
    h("div.caption.section-cap", "WORKOUTS"), h("div.group", workouts),
    h("div.caption.section-cap", "HOW YOU PROGRESS"),
    h("div.card.stack", h("p", plan.progression.rule),
      h("p.t2", h("b", "If you stall: "), plan.progression.deload),
      h("p.t2", h("b", "Missed a session? "), plan.progression.missedSession),
      h("p.t2", h("b", "Rest days: "), plan.program.restDays)),
    h("div.caption.section-cap", "TIPS"), h("div.group", tips));
  return { nodes: [bar, content], tab: "plan" };
}

function workoutDetail(ctx, id) {
  const plan = ctx.plan;
  const w = workoutById(plan, id);
  if (!w) return { redirect: "#/plan" };
  const swaps = ctx.settings.swaps || {};
  const slots = w.exercises.some((x) => ctx.clipFor(x.exerciseId)); // any clip -> every row gets the 48 slot
  const simple = (list) => list.map((x) => h("div.row", { style: { minHeight: "44px", padding: "var(--sp-2) 0" } }, h("span.main.t2", x.text), h("span.num.t2", fmtClock(x.seconds))));
  const exRows = w.exercises.map((x) => {
    const ex = exerciseById(plan, x.exerciseId);
    const sw = swaps[x.exerciseId];
    return h("div", h("button.row", { style: { minHeight: "64px" }, onclick: () => howToSheet(ctx, ex.id) },
      slots ? clipSlot(ctx.clipFor(ex.id)) : null,
      h("div.main", h("div", ex.name), h("div.sub", `rest ${fmtClock(x.restSeconds)} · start: ${x.start}`)),
      h("span.val.num", fmtSetsReps(x) + (x.perSide ? " per side" : ""))),
    sw ? h("div.row", h("span.main.small", `You use: ${ctx.exerciseName(sw)}`),
      h("button.btn.ghost.inline", { onclick: () => { const n = { ...swaps }; delete n[x.exerciseId]; ctx.commit((s) => withSettings(s, { swaps: n })); } }, "Undo swap")) : null);
  });
  const content = h("div.screen.stack",
    h("h1.h1", w.name), h("p.t2", `~${w.minutes} min`),
    h("div.caption.section-cap", "WARM-UP"), h("div", simple(w.warmup)),
    h("div.caption.section-cap", "EXERCISES"), h("div.group", exRows),
    h("div.caption.section-cap", "COOL-DOWN"), h("div", simple(w.cooldown)));
  const bar = ctx.topbar({ left: { icon: "back", label: "Back", onclick: () => ctx.go("#/plan") }, title: w.name });
  return { nodes: [bar, content], tab: "plan" };
}

/** How-to sheet. opts.inWorkout = { s, i } adds the easier/harder swap footer. */
export function howToSheet(ctx, exerciseId, opts = {}) {
  const ex = exerciseById(ctx.plan, exerciseId);
  const footer = [];
  if (opts.inWorkout) {
    const { i } = opts.inWorkout;
    for (const [k, label] of [["easier", "Easier"], ["harder", "Harder"]]) {
      if (ex[k]) footer.push(h("button.btn.sec", { onclick: async () => { sh.close(); const m = await import("./workout.js"); m.swapSheet(ctx, i, ex[k]); } }, `${label}: ${ctx.exerciseName(ex[k])}`));
    }
  }
  const clip = ctx.clipFor(ex.id);
  const player = clip ? clipPlayer(clip) : null;
  const sh = sheet({
    title: ex.name, tall: true, footerRow: true, footer,
    onClose: () => player && player.stop(),
    body: [
      player ? player.el : null,
      clip ? h("p.cap.t3.clip-caption", clipCaption(clip)) : null,
      h("div.chips", ex.muscles.map((m) => h("span.chip", m)), h("span.chip", ex.equipment)),
      h("div.caption.section-cap", "HOW TO"),
      h("ol.howto", { style: { listStyle: "none", padding: 0, margin: 0 } }, ex.steps.map((t, n) => h("li", h("span.num-c.num", String(n + 1)), h("span", t)))),
      h("div.caption.section-cap", "THINK ABOUT"),
      h("ul.howto", ex.cues.map((t) => h("li.bul", t))),
      h("div.caption.section-cap", "AVOID"),
      h("ul.howto", ex.mistakes.map((t) => h("li.bul.bad", t))),
    ],
  });
  // autoplay after the slide-in (never under reduced motion); the player itself handles a blocked play()
  if (player) setTimeout(() => player.start(), parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dur-slow")) || 0);
  return sh;
}
