// Today tab (ui/today.md, D-008: ring, flame number, dots, body map and tiles instead of sentences).
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { iconButton, ring, bodyMap, metaRow, exTile } from "../ui/components.js";
import { activeSession } from "../store.js";
import { nextWorkoutId, position, doneOn, dayKey, completed } from "../schedule.js";
import { streak, weekDots, ringValue } from "../stats.js";
import { plannedSets, setCount } from "../log.js";
import { fmtSetsReps, fmtDay } from "../format.js";
import { workoutById, exerciseById } from "../plan.js";
import { workoutMuscles } from "../muscles.js";
import { startWorkout } from "./welcome.js";

const DAY = 86400000;

export function plannedTotal(plan, s) {
  return s.entries.reduce((n, e, i) => n + (e.status === "skipped" ? e.sets.length : Math.max(plannedSets(plan, s, i), e.sets.length)), 0);
}

export function render(ctx) {
  const { plan, state } = ctx;
  if (!state.settings) return { redirect: "#/welcome" };
  const sessions = state.sessions;
  const pos = position(plan, sessions);
  const todayKey = dayKey(new Date());
  const active = activeSession(state);
  const nextId = active ? active.workoutId : nextWorkoutId(plan, sessions);
  const w = workoutById(plan, nextId);
  const doneToday = doneOn(sessions, todayKey);
  const comp = completed(sessions);
  const lastOfThis = [...comp].reverse().find((s) => s.workoutId === nextId);
  const st = ctx.settings;
  const swaps = st.swaps || {};
  const ui = ctx.ui;

  const bar = ctx.topbar({ brand: true, right: [iconButton("settings", "Settings", () => ctx.go("#/settings"))] });

  // status row: ring = program week, flame = streak, dots = this week, phase chip
  const weekLabel = pos.finished ? `Program done · ${plan.program.weeks} of ${plan.program.weeks} weeks` : `Week ${pos.week} of ${plan.program.weeks} · ${pos.phase.name}`;
  const n = streak(sessions, plan.program.daysPerWeek, todayKey);
  const dots = weekDots(sessions, plan.program.daysPerWeek, todayKey);
  const status = h("button.status", { onclick: () => ctx.go("#/plan") },
    h("div.status-col",
      ring({ value: pos.finished ? 1 : pos.progress, text: String(pos.week), denom: `/${plan.program.weeks}`, label: weekLabel, iconName: pos.finished ? "trophy" : null }),
      h("span.chip.accent", { "aria-hidden": "true" }, pos.phase.name)),
    h("span.flame" + (n ? "" : ".zero"), { role: "img", "aria-label": n ? `${n}-week streak` : "Your streak starts today." }, icon("flame"), h("span.num", { "aria-hidden": "true" }, String(n))),
    h("div.dots", { role: "img", "aria-label": `${dots.filled} of ${plan.program.daysPerWeek} done` },
      Array.from({ length: dots.total }, (_, i) => h("i" + (i < dots.filled ? ".on" : "")))));

  // one warning row at most: backup overdue beats storage not protected
  const lastBackup = st.lastBackupAt ? Date.parse(st.lastBackupAt) : null;
  const nagOk = !st.backupNagAt || Date.now() - Date.parse(st.backupNagAt) > 7 * DAY;
  let warn = null;
  if (comp.length >= 3 && (!lastBackup || Date.now() - lastBackup > 14 * DAY) && nagOk) {
    const ago = lastBackup ? `${Math.floor((Date.now() - lastBackup) / DAY)} days ago` : "never";
    warn = h("div.notice.warn", h("button.grow", { style: { display: "flex", gap: "var(--sp-3)", alignItems: "center", textAlign: "left", color: "inherit" }, onclick: () => ctx.go("#/settings") }, icon("alert"), `Back up your progress · last backup ${ago}`),
      h("button.ib", { "aria-label": "Dismiss", style: { color: "inherit" }, onclick: () => ctx.setSettings({ backupNagAt: new Date().toISOString() }) }, icon("close")));
  } else if (comp.length >= 1 && st.persist === "denied") {
    warn = h("button.notice.warn", { onclick: () => ctx.go("#/settings") }, icon("alert"), h("span.grow", "Your browser may clear this data. Back it up."));
  }

  // next-up card
  const ids = w.exercises.map((x) => swaps[x.exerciseId] || x.exerciseId);
  const rows = w.exercises.slice(0, 5).map((x, i) => {
    const ex = exerciseById(plan, ids[i]);
    return h("div.nu-row", exTile({ clip: ctx.clipFor(ex.id), equipment: ex.equipment, size: 32, label: ex.name }),
      h("div", h("div.nm", ex.name), h("div.sr2", fmtSetsReps(x))));
  });
  const titleRight = active
    ? ring({ value: ringValue(setCount(active), plannedTotal(plan, active)), text: String(setCount(active)), size: 32, label: `${setCount(active)} of ${plannedTotal(plan, active)} sets` })
    : metaRow([{ icon: "clock", text: String(w.minutes), label: `about ${w.minutes} minutes` }]);
  const card = h("a.card.stack", { href: `#/plan/${encodeURIComponent(w.id)}`, style: { display: "block", padding: "var(--sp-4)" }, "data-testid": "next-up" },
    h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "var(--sp-2)" } }, h("div.h1", w.name), titleRight),
    h("div.nu-body", bodyMap(workoutMuscles(plan, ids), "sm"),
      h("div.nu-rows", rows, w.exercises.length > 5 ? h("span.chip", `+${w.exercises.length - 5}`) : null)),
    lastOfThis ? h("div.cap.t3", { style: { display: "flex", gap: "var(--sp-1)", alignItems: "center" }, "aria-label": `Last time ${fmtDay(lastOfThis.startedAt)}` }, icon("clock"), fmtDay(lastOfThis.startedAt)) : null);

  const tip = plan.tips[Math.floor(Date.now() / DAY) % plan.tips.length];
  const tipRow = h("div.group",
    h("button.row", { "aria-expanded": String(!!ui.tipOpen), onclick: () => { ui.tipOpen = !ui.tipOpen; ctx.render(); } },
      icon("info"), h("span.main", tip.title), icon(ui.tipOpen ? "chevron-down" : "chevron")),
    ui.tipOpen ? h("p.t2", { style: { padding: "0 var(--sp-4) var(--sp-3)" } }, tip.text) : null);

  const content = h("div.screen.stack", { style: { paddingBottom: "calc(var(--pad-bottom) + var(--tap-log) + 24px)" } },
    status,
    ctx.app.updateReady && !active ? h("button.chip.accent.update-pill", { onclick: () => location.reload() }, "Update ready · Reload") : null,
    warn,
    pos.finished ? h("div.notice.pr", icon("trophy"), "Program done. Keep going or restart in Settings.") : null,
    doneToday.length ? h("span.chip.success", { "aria-label": `Done today: ${ctx.workoutName(doneToday[doneToday.length - 1].workoutId)}` }, icon("check"), ctx.workoutName(doneToday[doneToday.length - 1].workoutId)) : null,
    card,
    tipRow);

  const label = active ? `Resume ${w.name}` : `Start ${w.name}`;
  const cta = h("div.fixed-cta.fixed-col", { style: { bottom: "calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 12px)" } },
    h("button.btn.pri.big", { onclick: () => (active ? ctx.go("#/workout") : startWorkout(ctx)) }, active ? icon("play") : null, label));

  return { nodes: [bar, content, cta], tab: "today" };
}
