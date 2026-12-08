// Today tab (ui/today.md).
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { iconButton } from "../ui/components.js";
import { activeSession } from "../store.js";
import { nextWorkoutId, position, doneOn, dayKey, completed } from "../schedule.js";
import { streak, weekDots } from "../stats.js";
import { plannedSets, setCount } from "../log.js";
import { fmtSetsReps, fmtDay } from "../format.js";
import { workoutById, exerciseById } from "../plan.js";
import { startWorkout } from "./welcome.js";

const DAY = 86400000;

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
  const yesterday = doneOn(sessions, dayKey(new Date(Date.now() - DAY)));
  const comp = completed(sessions);
  const lastOfThis = [...comp].reverse().find((s) => s.workoutId === nextId);
  const total = plan.program.weeks * plan.program.daysPerWeek;

  const bar = ctx.topbar({ brand: true, right: [iconButton("settings", "Settings", () => ctx.go("#/settings"))] });

  const weekLine = pos.finished
    ? `Program done · ${plan.program.weeks} of ${plan.program.weeks} weeks`
    : `Week ${pos.week} of ${plan.program.weeks} · ${pos.phase.name}`;

  // one warning row at most: backup overdue beats storage not protected
  const st = ctx.settings;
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

  const rows = w.exercises.slice(0, 6).map((x) => h("div.row", { style: { padding: "var(--sp-1) 0", minHeight: "auto" } },
    h("div.main", exerciseById(plan, (st.swaps || {})[x.exerciseId] || x.exerciseId).name), h("div.val.num", fmtSetsReps(x))));
  const more = w.exercises.length > 6 ? h("div.small.t2", `+${w.exercises.length - 6} more`) : null;
  let caption = h("div.caption", doneToday.length ? "NEXT TIME" : "NEXT UP");
  if (active) {
    const planned = active.entries.reduce((n, _, i) => n + (active.entries[i].status === "skipped" ? active.entries[i].sets.length : Math.max(plannedSets(plan, active, i), active.entries[i].sets.length)), 0);
    caption = h("div.caption", { style: { color: "var(--accent)" } }, `In progress · ${setCount(active)} of ${planned} sets`);
  }

  const dots = weekDots(sessions, plan.program.daysPerWeek, todayKey);
  const n = streak(sessions, plan.program.daysPerWeek, todayKey);
  const tipList = plan.tips;
  const tip = tipList[Math.floor(Date.now() / DAY) % tipList.length];

  const content = h("div.screen.stack", { style: { paddingBottom: "calc(var(--pad-bottom) + var(--tap-log) + 24px)" } },
    h("div", h("div.small.t2", weekLine), h("div.progress", { style: { marginTop: "var(--sp-2)" } }, h("i", { style: { width: `${Math.round(pos.progress * 100)}%` } })),
      ctx.app.updateReady && !active ? h("button.chip.accent.update-pill", { onclick: () => location.reload() }, "Update ready · Reload") : null),
    warn,
    pos.finished ? h("div.notice.pr", `You finished the program. Keep going with the same rotation, or start over in Settings.`) : null,
    doneToday.length ? h("div.notice.success", icon("check"), `Done today: ${ctx.workoutName(doneToday[doneToday.length - 1].workoutId)}. Rest up, goolakh.`) : null,
    h("a.card.stack", { href: `#/plan/${encodeURIComponent(w.id)}`, style: { display: "block" } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } }, caption, h("span.chip", `~${w.minutes} min`)),
      h("div.h1", w.name),
      h("div", rows, more),
      lastOfThis ? h("div.cap.t3", `Last time: ${fmtDay(lastOfThis.startedAt)}`) : null),
    h("div.card.stack",
      h("div.title", { style: { display: "flex", gap: "var(--sp-2)", alignItems: "center" } },
        n ? [h("span", { style: { color: "var(--accent)", display: "flex" } }, icon("flame")), `${n}-week streak`] : "Your streak starts today."),
      h("div", { style: { display: "flex", gap: "var(--sp-3)", alignItems: "center" } },
        h("div.dots", Array.from({ length: dots.total }, (_, i) => h("i" + (i < dots.filled ? ".on" : "")))),
        h("span.small.t2", `${dots.filled} of ${plan.program.daysPerWeek} done`)),
      doneToday.length || yesterday.length ? h("p.small.t2", plan.program.restDays) : null),
    h("div.card.stack", h("div.caption", "TIP"), h("div", { style: { fontWeight: "var(--fw-semi)" } }, tip.title), h("p.t2", tip.text)));

  const label = active ? `Resume ${w.name}` : `Start ${w.name}`;
  const cta = h("div.fixed-cta.fixed-col", { style: { bottom: "calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 12px)" } },
    h("button.btn.pri.big", { onclick: () => (active ? ctx.go("#/workout") : startWorkout(ctx)) }, active ? icon("play") : null, label));

  return { nodes: [bar, content, cta], tab: "today" };
}
