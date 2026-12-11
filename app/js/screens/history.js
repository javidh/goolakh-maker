// History list, session detail and edit (ui/history.md). Works without a plan (falls back to ids).
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { dialog, toast, sheet, stepper, noteSheet, emptyState, bodyMap, metaRow, exTile } from "../ui/components.js";
import { putSession, deleteSession, activeSession } from "../store.js";
import { completed, nextWorkoutId, dayKey } from "../schedule.js";
import { sessionVolume, sessionPRs, activityGrid } from "../stats.js";
import { workoutMuscles } from "../muscles.js";
import * as L from "../log.js";
import { exerciseById } from "../plan.js";
import { sessionGroup, groupName } from "../freestyle.js";
import { fmtDayNum, fmtDay, fmtDateLong, fmtMonth, fmtShort, fmtTime, fmtDuration, fmtThousands, toDisplay, fromDisplay, unitLabel, fmtWeight, weightStep, fmtNum } from "../format.js";
import { startWorkout } from "./welcome.js";

export function render(ctx, [id]) {
  return id ? detail(ctx, id) : list(ctx);
}

function list(ctx) {
  const units = ctx.units;
  const done = completed(ctx.state.sessions).reverse();
  const ui = ctx.ui;
  ui.limit ||= 50;
  const bar = ctx.topbar({ title: "History", titleHidden: true });
  const groups = [];
  let month = null;
  for (const s of done.slice(0, ui.limit)) {
    const m = fmtMonth(s.startedAt);
    if (m !== month) { month = m; groups.push(h("div.month.caption", m), h("div.group")); }
    const prs = sessionPRs(ctx.state.sessions, s).length;
    const sets = s.entries.reduce((n, e) => n + e.sets.length, 0);
    const vol = sessionVolume(s);
    groups[groups.length - 1].append(h("a.row.hrow", { href: `#/history/${encodeURIComponent(s.id)}`, "data-testid": "history-row" },
      h("span.d.num", fmtDayNum(s.startedAt)),
      ctx.plan ? bodyMap(sessionMuscles(ctx, s), "xs") : null,
      h("div.main", h("div", listName(ctx, s)), sessionMeta(s, units, prs, false)),
      h("span.chev", icon("chevron"))));
  }
  const more = done.length > ui.limit ? h("button.btn.ghost", { onclick: () => { ui.limit += 50; ctx.render(); } }, "Show more") : null;
  const active = activeSession(ctx.state);
  const body = done.length
    ? [activity(ctx), ...groups, more]
    : [emptyState("history", "No workouts yet", "Your sessions will show up here.",
      !active && ctx.plan ? h("button.btn.pri.inline", { onclick: () => startWorkout(ctx) }, `Start ${ctx.workoutName(nextWorkoutId(ctx.plan, ctx.state.sessions))}`) : null)];
  return { nodes: [bar, h("div.screen", h("h1.h1", { "data-large-title": "1" }, "History"), ...body)], tab: "history" };
}

/** "Workout A", "Free style", or "Free style · Legs" when its exercises share one group (free-style.md). */
function listName(ctx, s) {
  if (s.kind !== "free") return ctx.workoutName(s.workoutId);
  const g = ctx.plan ? sessionGroup(ctx.plan, s) : null;
  return g ? [h("span", "Free style"), h("span.t2", ` · ${groupName(ctx.plan, g)}`)] : "Free style";
}

/** Muscles of the exercises a session actually did. */
function sessionMuscles(ctx, s) {
  return workoutMuscles(ctx.plan, [...new Set(s.entries.filter((e) => e.sets.length).map((e) => e.exerciseId))]);
}

/** Meta row: duration (start time too in detail), sets, volume, PRs (ui/history.md). */
function sessionMeta(s, units, prs, withStart) {
  const ms = Date.parse(s.endedAt) - Date.parse(s.startedAt);
  const sets = s.entries.reduce((n, e) => n + e.sets.length, 0);
  const vol = sessionVolume(s);
  const dur = fmtDuration(ms).replace(" min", "");
  return metaRow([
    { icon: "clock", text: withStart ? `${fmtTime(s.startedAt)} · ${dur}` : dur, label: `${withStart ? `started ${fmtTime(s.startedAt)}, ` : ""}${fmtDuration(ms).replace("min", "minutes")}` },
    { icon: "sets", text: String(sets), label: `${sets} sets` },
    vol ? { icon: "weight", text: fmtThousands(toDisplay(vol, units)), label: `Volume ${fmtThousands(toDisplay(vol, units))} ${unitLabel(units)}` } : null,
    prs ? { icon: "trophy", text: String(prs), label: `${prs} PR${prs > 1 ? "s" : ""}` } : null,
    withStart && s.placeName ? { icon: "place", text: s.placeName, label: `Place: ${s.placeName}` } : null,
  ]);
}

/** 12-week activity grid (no text; the aria-label counts the workouts). */
function activity(ctx) {
  const cells = activityGrid(ctx.state.sessions, dayKey(new Date()));
  const n = cells.filter((c) => c.done).length;
  return h("div.grid-act", { role: "img", "aria-label": `Last 12 weeks: ${n} workout${n === 1 ? "" : "s"}` },
    cells.map((c) => h("i" + (c.done ? ".on" : "") + (c.today ? ".today" : "") + (c.future ? ".future" : ""))));
}

function slotType(ctx, s, e) {
  if (e.sets.some((x) => x.reps === null && x.seconds !== null)) return "time";
  if (ctx.plan) { const slot = L.slotOf(ctx.plan, s, s.entries.indexOf(e)); if (slot) return slot.type; }
  return "reps";
}

function detail(ctx, id) {
  const s = ctx.state.sessions.find((x) => x.id === id && x.endedAt);
  if (!s) return { redirect: "#/history" };
  const units = ctx.units;
  const ui = ctx.ui;
  const editing = ui.editing === id;
  const save = (next) => ctx.commit((st) => putSession(st, next));
  const prs = sessionPRs(ctx.state.sessions, s);
  const sets = s.entries.reduce((n, e) => n + e.sets.length, 0);
  const vol = sessionVolume(s);
  const bar = ctx.topbar({
    left: { icon: "back", label: "Back", onclick: () => { ui.editing = null; ctx.go("#/history"); } },
    title: fmtDay(s.startedAt),
    right: [h("button.txtbtn", { onclick: () => { ui.editing = editing ? null : id; ctx.render(); } }, editing ? "Done" : "Edit")],
  });
  const isPR = (e, set) => prs.some((p) => p.exerciseId === e.exerciseId && p.set.loggedAt === set.loggedAt && p.set.weight === set.weight && p.set.reps === set.reps && p.set.seconds === set.seconds);

  const blocks = s.entries.map((e, i) => {
    const name = ctx.exerciseName(e.exerciseId);
    const at = s.placeName ? ` at ${s.placeName}` : "";
    const head = e.how === "nofit" ? `${ctx.exerciseName(e.plannedId)} · no fit`
      : e.exerciseId === e.plannedId || e.how === "free" ? name
      : e.how === "place" || e.how === "override" ? `${name} (for ${ctx.exerciseName(e.plannedId)}${at})`
      : `${name} (swapped from ${ctx.exerciseName(e.plannedId)})`;
    const type = slotType(ctx, s, e);
    const rows = e.sets.map((set, k) => h("div.srow", editing ? { role: "button", tabindex: "0", "aria-label": `Edit set ${k + 1}: ${type === "time" ? `${set.seconds} s` : set.weight ? `${fmtWeight(set.weight, units)} × ${set.reps}` : `${set.reps} reps`}`, onclick: () => editSet(ctx, s, i, k, type) } : {},
      h("span.n", String(k + 1)),
      h("span.v", type === "time" ? `${set.seconds} s` : set.weight ? `${fmtWeight(set.weight, units)} × ${set.reps}` : `${set.reps} reps`),
      isPR(e, set) ? h("span.chip.pr", { "aria-label": "PR" }, icon("trophy")) : null,
      editing ? h("button.ib", { "aria-label": `Delete set ${k + 1}`, style: { color: "var(--danger)" }, onclick: (ev) => {
        ev.stopPropagation();
        const before = s;
        save(L.deleteSet(s, i, k));
        toast("Set deleted", () => ctx.commit((st) => putSession(st, before)));
      } }, icon("trash")) : null));
    const ex = ctx.plan && exerciseById(ctx.plan, e.exerciseId);
    return h("div",
      h("div.ex-cap", { style: { display: "flex", gap: "var(--sp-2)", alignItems: "center" } },
        exTile({ clip: ctx.clipFor(e.exerciseId), equipment: ex ? ex.equipment : "other", size: 32, label: name }),
        h("span", head, !e.sets.length ? h("span.t3", e.status === "skipped" ? " · skipped" : " · no sets") : null)),
      rows,
      e.note ? h(editing ? "button.note-line" : "p.note-line", editing ? { onclick: () => note(ctx, s, i) } : {}, icon("note"), `“${e.note}”`)
        : editing ? h("button.btn.ghost", { style: { justifyContent: "flex-start" }, onclick: () => note(ctx, s, i) }, icon("note"), "Add note") : null,
      editing ? h("button.btn.ghost", { style: { justifyContent: "flex-start" }, onclick: () => {
        const last = e.sets[e.sets.length - 1] || { weight: null, reps: 8, seconds: 30 };
        save(L.appendSet(planFor(ctx, s, type), s, i, type === "time" ? { weight: last.weight, seconds: last.seconds || 30 } : { weight: last.weight, reps: last.reps || 8 }));
      } }, icon("plus"), "Add set") : null);
  });

  const startInput = editing ? h("label.row", h("div.main", "Started"), h("input", { type: "datetime-local", value: localInput(s.startedAt),
    onchange: (ev) => { const t = Date.parse(ev.target.value); if (!isNaN(t)) save(L.moveStart(s, t)); } })) : null;

  const content = h("div.screen.stack",
    startInput ? h("div.group", startInput) : null,
    h("h1.h1", ctx.sessionName(s)),
    sessionMeta(s, units, prs.length, true),
    ctx.plan ? bodyMap(sessionMuscles(ctx, s), "md") : null,
    s.note ? h(editing ? "button.note-line" : "p.note-line", editing ? { onclick: () => note(ctx, s, null) } : {}, icon("note"), `“${s.note}”`)
      : editing ? h("button.btn.ghost", { style: { justifyContent: "flex-start" }, onclick: () => note(ctx, s, null) }, icon("note"), "Add workout note") : null,
    ...blocks,
    editing ? h("button.btn.danger", { style: { marginTop: "var(--sp-8)" }, onclick: () => dialog({
      title: "Delete this workout?", body: `${fmtDay(s.startedAt)} · ${ctx.sessionName(s)} · ${sets} sets. This can't be undone.`,
      buttons: [{ label: "Delete", kind: "danger", onclick: () => { ui.editing = null; ctx.commit((st) => deleteSession(st, s.id)); ctx.go("#/history"); toast("Workout deleted"); } }, { label: "Cancel", kind: "sec" }],
    }) }, "Delete workout") : null);
  return { nodes: [bar, content], tab: "history" };
}

/** The plan, or a stand-in with this session's slot types when the plan failed to load (History must still work). */
function planFor(ctx, s, type) {
  return ctx.plan || { workouts: [{ id: s.workoutId, exercises: s.entries.map(() => ({ type })) }] };
}

function localInput(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function note(ctx, s, i) {
  const value = i === null ? s.note : s.entries[i].note;
  noteSheet({ title: i === null ? "Workout note" : `Note for ${ctx.exerciseName(s.entries[i].exerciseId)}`, placeholder: i === null ? "How did today go?" : "Seat height, grip, how it felt…", value,
    save: (t) => ctx.commit((st) => putSession(st, L.setNote(st.sessions.find((x) => x.id === s.id), i, t))) });
}

function editSet(ctx, s, i, k, type) {
  const units = ctx.units;
  const set = s.entries[i].sets[k];
  const ex = ctx.plan && exerciseById(ctx.plan, s.entries[i].exerciseId);
  const v = { weight: set.weight, value: type === "time" ? set.seconds : set.reps };
  const body = [];
  if (set.weight !== null || (ex && ex.equipment !== "bodyweight")) {
    body.push(h("span.caption.step-label", `WEIGHT · ${unitLabel(units)}`),
      stepper({ name: "weight", value: toDisplay(v.weight || 0, units), unit: unitLabel(units), step: weightStep(ex ? ex.equipment : "other", units), max: 999, format: fmtNum, onchange: (x) => { v.weight = fromDisplay(x, units); } }));
  }
  body.push(h("span.caption.step-label", { style: { marginTop: "var(--sp-3)" } }, type === "time" ? "SECONDS" : "REPS"),
    stepper({ name: type === "time" ? "seconds" : "reps", value: v.value, unit: type === "time" ? "s" : "reps", step: type === "time" ? 5 : 1, max: type === "time" ? 600 : 99, onchange: (x) => { v.value = x; } }));
  const plan = planFor(ctx, s, type);
  const sh = sheet({ title: `Set ${k + 1} · ${ctx.exerciseName(s.entries[i].exerciseId)}`, body, footer: [
    h("button.btn.pri", { onclick: () => { sh.close(); ctx.commit((st) => putSession(st, L.updateSet(plan, st.sessions.find((x) => x.id === s.id), i, k, type === "time" ? { weight: v.weight, seconds: v.value } : { weight: v.weight, reps: v.value }))); } }, "Save"),
  ] });
}
