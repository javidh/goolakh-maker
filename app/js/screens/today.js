// Today tab (ui/today.md, D-008: ring, flame number, dots, body map and tiles instead of sentences).
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { iconButton, ring, bodyMap, metaRow, exTile, liveDot } from "../ui/components.js";
import { activeSession, currentPlace } from "../store.js";
import { resolveWorkout, available, missing } from "../places.js";
import { placeChip, missingWords } from "./places.js";
import { startFree } from "./free.js";
import { nextWorkoutId, position, doneOn, dayKey, completed } from "../schedule.js";
import { streak, weekDots, ringValue } from "../stats.js";
import { plannedSets, setCount, slotOf as L_slot } from "../log.js";
import { fmtSetsReps, fmtDay, liveClock } from "../format.js";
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
  const nextId = nextWorkoutId(plan, sessions);
  const place = currentPlace(state);
  const w = workoutById(plan, nextId);
  const doneToday = doneOn(sessions, todayKey);
  const comp = completed(sessions);
  const lastOfThis = [...comp].reverse().find((s) => s.workoutId === nextId);
  const st = ctx.settings;
  const ui = ctx.ui;

  const bar = ctx.topbar({ brand: true, right: [iconButton("settings", "Settings", () => ctx.go("#/settings"))] });

  // status row: ring = program week, flame = streak, dots = this week (no phase chip, D-013: it's in the ring's label)
  const weekLabel = pos.finished ? `Program done · ${plan.program.weeks} of ${plan.program.weeks} weeks` : `Week ${pos.week} of ${plan.program.weeks} · ${pos.phase.name}`;
  const n = streak(sessions, plan.program.daysPerWeek, todayKey);
  const dots = weekDots(sessions, plan.program.daysPerWeek, todayKey);
  const status = h("div.status-wrap", h("button.status", { onclick: () => ctx.go("#/plan") },
    ring({ value: pos.finished ? 1 : pos.progress, text: String(pos.week), denom: `/${plan.program.weeks}`, label: weekLabel, iconName: pos.finished ? "trophy" : null }),
    h("span.flame" + (n ? "" : ".zero"), { role: "img", "aria-label": n ? `${n}-week streak` : "Your streak starts today." }, icon("flame"), h("span.num", { "aria-hidden": "true" }, String(n))),
    h("div.dots", { role: "img", "aria-label": `${dots.filled} of ${plan.program.daysPerWeek} done` },
      Array.from({ length: dots.total }, (_, i) => h("i" + (i < dots.filled ? ".on" : ""))))), placeChip(ctx));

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

  // next-up card (idle only): the workout resolved for the current place (D-010)
  const avail = available(plan, place);
  const rowsData = resolveWorkout(plan, place, w).map((r) => ({ ...r, rx: r.rx || r.slot }));
  const ids = rowsData.map((r) => r.exerciseId);
  const maxRows = window.innerHeight < 700 ? 4 : 5;
  const rows = rowsData.slice(0, maxRows).map((r) => {
    const ex = exerciseById(plan, r.exerciseId);
    const planned = exerciseById(plan, r.plannedId);
    const nofit = r.how === "nofit";
    const swapped = !nofit && r.exerciseId !== r.plannedId && r.how !== "swap";
    const why = r.how === "override" ? "your pick" : `no ${missingWords(plan, missing(planned, avail))}`;
    return h("div.nu-row", exTile({ clip: ctx.clipFor(ex.id), equipment: ex.equipment, size: 32, label: ex.name }),
      h("div", h("div.nm" + (nofit ? ".t3" : ""), ex.name,
        swapped ? h("span.swap-i", { role: "img", "aria-label": `instead of ${planned.name}: ${why} at ${place.name}` }, icon("swap")) : null,
        nofit ? h("span.warn-i", { role: "img", "aria-label": `no fit at ${place.name}: needs ${missingWords(plan, missing(planned, avail))}` }, icon("alert")) : null),
        h("div.sr2", fmtSetsReps(r.rx))));
  });
  const titleRight = metaRow([{ icon: "clock", text: String(w.minutes), label: `about ${w.minutes} minutes` }]);
  const card = active ? null : h("a.card.stack", { href: `#/plan/${encodeURIComponent(w.id)}`, style: { display: "block", padding: "var(--sp-4)" }, "data-testid": "next-up" },
    h("div.cap.t2.nu-cap", { style: { fontWeight: "var(--fw-semi)" } }, "NEXT UP"),
    h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "var(--sp-2)" } }, h("div.h1", w.name), titleRight),
    h("div.nu-body", bodyMap(workoutMuscles(plan, ids), "sm"),
      h("div.nu-rows", rows, rowsData.length > maxRows ? h("span.chip", `+${rowsData.length - maxRows}`) : null)),
    lastOfThis ? h("div.cap.t3", { style: { display: "flex", gap: "var(--sp-1)", alignItems: "center" }, "aria-label": `Last time ${fmtDay(lastOfThis.startedAt)}` }, icon("clock"), fmtDay(lastOfThis.startedAt)) : null);

  const tip = plan.tips[Math.floor(Date.now() / DAY) % plan.tips.length];
  const tipRow = h("div.group",
    h("button.row", { "aria-expanded": String(!!ui.tipOpen), onclick: () => { ui.tipOpen = !ui.tipOpen; ctx.render(); } },
      icon("info"), h("span.main", tip.title), icon(ui.tipOpen ? "chevron-down" : "chevron")),
    ui.tipOpen ? h("p.t2", { style: { padding: "0 var(--sp-4) var(--sp-3)" } }, tip.text) : null);

  const live = active ? liveCard(ctx, active) : null;
  const content = h("div.screen.stack", { style: { paddingBottom: "calc(var(--pad-bottom) + var(--tap-log) + 24px)" } },
    status,
    ctx.app.updateReady && !active ? h("button.chip.accent.update-pill", { onclick: () => location.reload() }, "Update ready · Reload") : null,
    warn,
    pos.finished ? h("div.notice.pr", icon("trophy"), "Program done. Keep going or restart in Settings.") : null,
    !active && doneToday.length ? h("span.chip.success", { "aria-label": `Done today: ${ctx.sessionName(doneToday[doneToday.length - 1])}` }, icon("check"), ctx.sessionName(doneToday[doneToday.length - 1])) : null,
    live ? live.el : card,
    freeButton(ctx, active, place),
    tipRow);

  const label = active ? `Back to ${active.kind === "free" ? "free style" : w2name(plan, active)}` : `Start ${w.name}`;
  const cta = h("div.fixed-cta.fixed-col", { style: { bottom: "calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 12px)" } },
    h("button.btn.pri.big", { onclick: () => (active ? ctx.go("#/workout") : startWorkout(ctx)) }, icon("play"), label));

  return { nodes: [bar, content, cta], tab: "today", tick: live ? live.tick : undefined };
}

const w2name = (plan, s) => workoutById(plan, s.workoutId).name;
const movesText = (s) => { const n = s.entries.filter((e) => e.sets.length).length; return `${n} move${n === 1 ? "" : "s"}`; };

/** The live card (D-013, ui/today.md "Layout: live"): IN PROGRESS + clock, session name + sets, the now row. */
function liveCard(ctx, s) {
  const { plan } = ctx;
  const free = s.kind === "free";
  const clock = h("span.num" + (liveClock(s).startsWith("Rest") ? ".rest" : ""), liveClock(s));
  const sets = setCount(s);
  const right = free
    ? metaRow([{ icon: "sets", text: String(sets), label: `${sets} set${sets === 1 ? "" : "s"}` }, { text: movesText(s), label: movesText(s) }])
    : ring({ value: ringValue(sets, plannedTotal(plan, s)), text: String(sets), size: 44, label: `${sets} of ${plannedTotal(plan, s)} sets` });
  const step = s.live.step;
  let now;
  if (typeof step === "number" && s.entries[step]) {
    const e = s.entries[step];
    const ex = exerciseById(plan, e.exerciseId);
    now = [exTile({ clip: ctx.clipFor(ex.id), equipment: ex.equipment, size: 40, label: ex.name }),
      h("div", h("div.nm", ex.name), h("div.cap.t2", `set ${Math.min(e.sets.length + 1, plannedSets(plan, s, step))} of ${plannedSets(plan, s, step)}`))];
  } else if (step === "choose") now = [h("span.plus-tile", icon("free-style")), h("span.t2", "Choosing next move")];
  else now = [h("span.plus-tile", icon(step === "warmup" ? "flame" : "check")), h("span.t2", step === "warmup" ? "Warm-up" : "Cool-down")];
  const el = h("a.live-card", { href: "#/workout", "data-testid": "live-card" },
    h("div.lc-top", liveDot(), h("span.cap-a", "IN PROGRESS"), clock),
    h("div.lc-title", h("div.h1", ctx.sessionName(s)), right),
    h("div.lc-now", now));
  return { el, tick(t) { const c = liveClock(s, t); clock.textContent = c; clock.classList.toggle("rest", c.startsWith("Rest")); } };
}

/** Free style (D-013, ui/free-style.md "Entry"): Secondary 52, one tap starts a free session; hidden while live. */
function freeButton(ctx, active, place) {
  if (active || !(ctx.plan.muscleGroups || []).length) return null;
  return h("button.btn.sec.free-btn", { style: { height: "52px" }, "aria-label": `Start free style at ${place.name}`, onclick: () => startFree(ctx) },
    icon("free-style"), h("span.grow", "Free style"), icon("play"));
}
