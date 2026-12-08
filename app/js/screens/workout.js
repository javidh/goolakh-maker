// Workout in progress (ui/workout.md). One tap per set: the dock's steppers come prefilled.
import { h, clear } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { sheet, actionSheet, dialog, toast, stepper, numericSheet, noteSheet, toggleRow, clipThumb } from "../ui/components.js";
import { unlockAudio, beep, vibrate } from "../ui/device.js";
import { activeSession, putSession, deleteSession, withSettings } from "../store.js";
import * as L from "../log.js";
import { suggest, prefill } from "../progression.js";
import { setIsPR } from "../stats.js";
import { exerciseById, workoutById } from "../plan.js";
import { fmtWeight, fmtRange, fmtSetsReps, fmtClock, fmtNum, toDisplay, fromDisplay, unitLabel, weightStep, roundTyped, fmtDay } from "../format.js";
import { howToSheet } from "./plan.js";

const GO_MS = 1500;

export function render(ctx) {
  const s = activeSession(ctx.state);
  if (!s) return { redirect: "#/today" };
  const plan = ctx.plan;
  const w = workoutById(plan, s.workoutId);
  const step = s.live.step;
  const ui = ctx.ui;
  const save = (next) => ctx.commit((st) => putSession(st, next));

  const clock = h("span.clock.num", fmtClock((Date.now() - Date.parse(s.startedAt)) / 1000));
  const bar = ctx.topbar({
    left: { icon: "back", label: "Leave workout", onclick: () => ctx.go("#/today") },
    title: h("span.wtitle", w.name, clock),
    right: [h("button.ib", { "aria-label": "Workout menu", onclick: () => workoutMenu(ctx, s) }, icon("more"))],
  });

  const strip = h("button.strip.fixed-col", { "aria-label": "Exercise list", onclick: () => exerciseList(ctx, s) },
    h("i." + (s.live.warmup.some(Boolean) ? "done" : typeof step === "number" || step === "cooldown" ? "skipped" : "todo") + (step === "warmup" ? ".cur" : "")),
    s.entries.map((e, i) => h("i" + (i === step ? ".cur" : e.status === "done" ? ".done" : e.status === "skipped" ? ".skipped" : ""))),
    h("i" + (step === "cooldown" ? ".cur" : s.live.cooldown.some(Boolean) ? ".done" : "")));

  let content, dock, tick;
  if (step === "warmup" || step === "cooldown") {
    ({ content, dock } = checklistStep(ctx, s, w, step, save));
  } else {
    ({ content, dock, tick } = exerciseStep(ctx, s, w, step, save));
  }
  dock.classList.add("dock", "fixed-col");
  dock.setAttribute("data-testid", "dock");
  const screen = h("div.screen.workout-screen", content);

  return {
    nodes: [bar, strip, screen, dock],
    mounted() {
      const fit = () => screen.style.setProperty("--dock-h", dock.offsetHeight + "px");
      fit();
      // the current set row is never under the dock: scroll it into view after each log and whenever it is covered
      const cur = screen.querySelector(".setrow.current");
      if (cur) {
        const covered = cur.getBoundingClientRect().bottom > dock.getBoundingClientRect().top;
        if (ui.scrollToCurrent || covered) { ui.scrollToCurrent = false; fit(); cur.scrollIntoView({ block: "nearest" }); }
      }
    },
    tick(now) {
      clock.textContent = fmtClock((now - Date.parse(s.startedAt)) / 1000);
      if (tick) tick(now);
    },
  };
}

// ---------- warm-up / cool-down ----------
function checklistStep(ctx, s, w, step, save) {
  const list = step === "warmup" ? w.warmup : w.cooldown;
  const checks = s.live[step];
  const secs = list.reduce((n, x) => n + x.seconds, 0);
  const rows = list.map((x, i) => h("button.check-row", { role: "checkbox", "aria-checked": String(!!checks[i]), onclick: () => save(L.toggleCheck(s, step, i)) },
    h("span.box", checks[i] ? icon("check") : null), h("span.txt", x.text), h("span.num.t2", fmtClock(x.seconds))));
  const names = s.entries.map((e) => ctx.exerciseName(e.exerciseId));
  const content = h("div.stack",
    h("div.caption", `${step === "warmup" ? "WARM-UP" : "COOL-DOWN"} · ${Math.ceil(secs / 60)} min`),
    h("h1.h2", step === "warmup" ? "Get warm, then get strong." : "Nice work. Breathe it out."),
    h("div.group", rows),
    step === "warmup" ? h("p.small.t2", `Coming up: ${names.join(", ")}`) : null);
  const first = s.entries.findIndex((e) => e.status === "todo");
  const dock = step === "warmup"
    ? h("div", checks.some(Boolean) ? null : h("button.btn.ghost", { onclick: () => save(L.goTo(s, first < 0 ? "cooldown" : first)) }, "Skip warm-up"),
      h("button.btn.pri.big", { onclick: () => save(L.goTo(s, first < 0 ? "cooldown" : first)) }, "Start lifting"))
    : h("div", h("button.btn.pri.big", { onclick: () => finishFlow(ctx, s) }, "Finish workout"));
  return { content, dock };
}

// ---------- exercise step ----------
function reasonText(sug, units) {
  const vals = sug.lastValues.join(", ");
  if (sug.status === "first") return "First time: pick a weight you could do 2–3 more reps with.";
  if (sug.status === "up") return sug.weight !== null && sug.weight !== sug.lastWeight ? `You hit ${vals} last time. Up ${fmtWeight(sug.increment, units)}.` : `You hit ${vals} last time. Go for more.`;
  if (sug.status === "deload") return `Tough two sessions. Drop to ${fmtWeight(sug.weight, units)} and build back.`;
  return `Last time ${vals}. Same ${sug.weight !== null ? "weight" : "plan"}, chase ${sug.target[1]}${sug.type === "time" ? " s" : "s"}.`;
}

function setText(set, units) {
  const v = set.seconds !== null && set.seconds !== undefined && set.reps === null ? `${set.seconds} s` : null;
  const w = set.weight;
  if (v) return w ? `${fmtWeight(w, units)} · ${v}` : v;
  if (w === null || w === undefined) return `${set.reps} reps`;
  return `${fmtWeight(w, units)} × ${set.reps}`;
}

function exerciseStep(ctx, s, w, i, save) {
  const plan = ctx.plan;
  const units = ctx.units;
  const e = s.entries[i];
  const ex = exerciseById(plan, e.exerciseId);
  const slot = L.slotOf(plan, s, i);
  const planned = L.plannedSets(plan, s, i);
  const sug = suggest(plan, slot, ctx.state.sessions, { exerciseId: e.exerciseId, excludeId: s.id });
  const setIdx = e.sets.length;
  const allDone = setIdx >= planned;
  const ui = ctx.ui;
  const key = `${s.id}:${i}:${setIdx}:${e.exerciseId}`;
  if (!ui.draft || ui.draft.key !== key) {
    const pf = prefill(sug, e.sets, setIdx);
    ui.draft = { key, weight: pf.weight, value: pf.value, prefill: pf, showWeight: ex.equipment !== "bodyweight" || (pf.weight || 0) > 0, hold: null };
  }
  const d = ui.draft;
  const isTime = slot.type === "time";
  const bodyweight = ex.equipment === "bodyweight";
  const rangeLabel = `${fmtRange(slot.reps)}${isTime ? " s" : ""}`;

  // ---- content
  const idxOf = s.entries.filter((x, j) => j <= i).length;
  const lastSets = sug.lastAt ? sug.lastValues : [];
  const note = L.lastNote(ctx.state.sessions, e.exerciseId);
  const rows = [];
  e.sets.forEach((set, k) => {
    const pr = setIsPR(ctx.state.sessions, s, e.exerciseId, set);
    rows.push(h("button.setrow" + (ui.flash === `${i}:${k}` ? ".flash" : ""), { "data-testid": `set-row-${k}`, onclick: () => editSet(ctx, s, i, k) },
      h("span.n", `Set ${k + 1}`), h("span.v", setText(set, units)), pr ? h("span.chip.pr", icon("trophy"), "PR") : null, h("span.tick", icon("check"))));
  });
  for (let k = setIdx; k < planned; k++) {
    const cur = k === setIdx;
    const wTxt = !d.showWeight ? "" : `${fmtNum(toDisplay(d.weight, units))} × `;
    rows.push(h("div.setrow" + (cur ? ".current" : ".planned"), { "data-testid": `set-row-${k}` },
      h("span.n", `Set ${k + 1}`), h("span.v", cur ? `${wTxt}${rangeLabel}` : `— × ${rangeLabel}`), cur ? h("span.small.t2", "← now") : null));
  }
  ui.flash = null;

  let suggestion;
  if (bodyweight && !isTime && sug.status === "first") suggestion = h("div.sugg", h("div.title", "Bodyweight."), h("div.small.t2", `Aim for ${rangeLabel} clean reps.`));
  else if (sug.status === "first") suggestion = h("div.sugg", h("div.title", slot.start), h("div.small.t2", reasonText(sug, units)));
  else if (sug.weight === null) suggestion = h("div.sugg", h("div.title", isTime ? `Aim for ${rangeLabel}` : `Aim for ${rangeLabel} reps`), h("div.small.t2", reasonText(sug, units)));
  else suggestion = h("div.sugg", h("div.title", `Suggested ${fmtWeight(sug.weight, units)}`), h("div.small.t2", reasonText(sug, units)));

  const caption = h("div.caption", `EXERCISE ${idxOf} OF ${s.entries.length} · ${ex.equipment}`);
  const target = h("p.t2", `${fmtSetsReps({ ...slot, sets: planned })}${slot.perSide ? " per side" : ""}${isTime ? "" : " reps"} · rest ${fmtClock(slot.restSeconds)}`);
  const openHowTo = () => howToSheet(ctx, ex.id, { inWorkout: { s, i } });
  const clip = ctx.clipFor(ex.id);
  // with a clip, the poster thumbnail replaces the How-to pill and sits beside caption + name + target (0 pt extra)
  const head = clip
    ? [h("div.ex-top", h("div.ex-text", caption, h("h1.h2", ex.name), target), clipThumb({ clip, name: ex.name, onclick: openHowTo }))]
    : [caption, h("div.ex-head", h("h1.h2", ex.name), h("button.pill", { onclick: openHowTo }, icon("info"), "How-to")), target];
  const content = h("div.stack",
    ...head,
    suggestion,
    h("div", rows),
    allDone ? h("button.btn.ghost", { onclick: () => save(L.addPlannedSet(s, i)) }, icon("plus"), "Add set") : null,
    lastSets.length ? h("p.small.t3", `Last time: ${sug.lastWeight !== null ? fmtWeight(sug.lastWeight, units) + " × " : ""}${lastSets.join(", ")}${isTime ? " s" : ""} · ${fmtDay(sug.lastAt)}`) : null,
    note ? h("p.note-line", icon("note"), `“${note}”`) : null,
    e.note ? h("p.note-line", icon("note"), `Today: “${e.note}”`) : null,
    h("div", { style: { display: "flex", gap: "var(--sp-2)" } },
      h("button.pill", { style: { minHeight: "44px" }, onclick: () => exerciseNote(ctx, s, i) }, "Exercise note"),
      h("button.pill", { style: { minHeight: "44px" }, "aria-label": "Exercise menu", onclick: () => exerciseMenu(ctx, s, i) }, icon("more"))));

  // ---- dock
  const now = Date.now();
  const end = s.live.restEndsAt;
  const phase = !end ? "log" : end > now ? "rest" : now - end < GO_MS ? "go" : "over";
  let dock, tick;
  if (phase === "rest" || phase === "go") {
    ({ dock, tick } = restDock(ctx, s, i, end, save));
  } else {
    const overtime = phase === "over" ? h("div.overtime.num", `Rested ${fmtClock((now - end) / 1000)} more`) : null;
    dock = h("div", overtime, ...logDock(ctx, s, i, slot, ex, d, save, planned, setIdx));
    tick = (t) => { if (overtime) overtime.textContent = `Rested ${fmtClock((t - end) / 1000)} more`; };
  }
  return { content, dock, tick };
}

function logDock(ctx, s, i, slot, ex, d, save, planned, setIdx) {
  const units = ctx.units;
  const isTime = slot.type === "time";
  const out = [];
  if (d.showWeight) {
    const disp = toDisplay(d.weight || 0, units);
    const step = weightStep(ex.increment, units);
    const pf = d.prefill.weight === null ? 0 : toDisplay(d.prefill.weight, units);
    out.push(h("div", h("span.caption.step-label", `WEIGHT · ${unitLabel(units)}${ex.equipment === "dumbbell" ? " per dumbbell" : ""}`),
      stepper({ name: "weight", value: disp, unit: unitLabel(units), step, max: units === "lb" ? 2200 : 999, prefill: pf, format: fmtNum,
        onchange: (v) => { d.weight = fromDisplay(v, units); },
        onTapValue: () => numericSheet({ title: "Weight", kind: "weight", value: fmtNum(toDisplay(d.weight || 0, units)), max: 999, round: (v) => roundTyped(v, units), done: (v) => { d.weight = fromDisplay(v, units); ctx.render(); } }) })));
  } else {
    out.push(h("button.addw", { onclick: () => { d.showWeight = true; d.weight = 0; ctx.render(); } }, "+ Add weight"));
  }
  const name = isTime ? "seconds" : "reps";
  const valStepper = stepper({ name, value: d.value, unit: isTime ? "s" : "reps", step: isTime ? 5 : 1, max: isTime ? 600 : 99, prefill: d.prefill.value,
    onchange: (v) => { d.value = v; },
    onTapValue: () => numericSheet({ title: isTime ? "Seconds" : "Reps", kind: name, value: d.value, max: isTime ? 600 : 99, done: (v) => { d.value = v; ctx.render(); } }) });
  out.push(h("div", h("span.caption.step-label", `${isTime ? "SECONDS" : "REPS"} · target ${fmtRange(slot.reps)}${slot.perSide ? " per side" : ""}`), valStepper));
  if (isTime) {
    out.push(h("button.btn.sec", { style: { minHeight: "44px" }, onclick: () => holdTimer(ctx, d) }, d.hold ? "Stop" : "Start hold timer"));
  }
  out.push(h("button.btn.pri.big", { onclick: () => logIt(ctx, s, i, d, save) }, `Log set ${setIdx + 1} of ${planned}`));
  return out;
}

function holdTimer(ctx, d) {
  if (d.hold) {
    d.value = Math.round((Date.now() - d.hold) / 1000);
    d.hold = null;
    clearInterval(d.holdTimer);
    ctx.render();
    return;
  }
  d.hold = Date.now();
  if (ctx.settings.sound !== false) { unlockAudio(); beep(); }
  ctx.render();
  d.holdTimer = setInterval(() => {
    const el = document.querySelector("[data-testid=reps-value]");
    if (!d.hold) return clearInterval(d.holdTimer);
    if (el) { el.firstChild.textContent = String(Math.round((Date.now() - d.hold) / 1000)); el.classList.add("changed"); }
  }, 250);
}

function logIt(ctx, s, i, d, save) {
  unlockAudio();
  const slot = L.slotOf(ctx.plan, s, i);
  const set = slot.type === "time" ? { weight: d.showWeight ? d.weight : null, seconds: d.value } : { weight: d.showWeight ? d.weight : null, reps: d.value };
  if (d.hold) { set.seconds = Math.round((Date.now() - d.hold) / 1000); d.hold = null; clearInterval(d.holdTimer); }
  const r = L.logSet(ctx.plan, s, set);
  if (r.next === "ignored") return;
  ctx.ui.flash = `${i}:${s.entries[i].sets.length}`;
  ctx.ui.scrollToCurrent = true;
  ctx.ui.beepedFor = null;
  save(r.session);
}

function restDock(ctx, s, i, end, save) {
  const plan = ctx.plan;
  const total = (s.live.restTotal || 60) * 1000;
  const cur = typeof s.live.step === "number" ? s.live.step : i;
  const e = s.entries[cur];
  const nextLabel = (() => {
    if (cur !== i || !e) return e ? `Next: ${ctx.exerciseName(e.exerciseId)}` : "";
    const slot = L.slotOf(plan, s, cur);
    const d = ctx.ui.draft;
    const wt = d && d.showWeight && d.weight !== null ? `${fmtWeight(d.weight, ctx.units)} × ` : "";
    return `Next: set ${e.sets.length + 1} · ${wt}${fmtRange(slot.reps)}`;
  })();
  const clockEl = h("div.rest-clock", { "data-testid": "rest-clock" }, fmtClock((end - Date.now()) / 1000 + 0.999));
  const bar = h("i", { style: { width: "100%" } });
  const dock = h("div",
    h("div.rest-top", h("span.caption", "REST"), h("span.small.t2", nextLabel)),
    clockEl,
    h("div.progress", bar),
    h("div.row3",
      h("button.btn.sec", { onclick: () => save(L.adjustRest(activeSession(ctx.state), -15)) }, "−15 s"),
      h("button.btn.sec", { onclick: () => save(L.adjustRest(activeSession(ctx.state), 15)) }, "+15 s"),
      h("button.btn.pri", { onclick: () => save(L.skipRest(activeSession(ctx.state))) }, "Skip")));
  const tick = (now) => {
    const left = end - now;
    if (left > 0) {
      clockEl.textContent = fmtClock(left / 1000 + 0.999);
      bar.style.width = `${Math.max(0, Math.min(100, (left / total) * 100))}%`;
      return;
    }
    if (ctx.ui.beepedFor !== end) {
      ctx.ui.beepedFor = end;
      if (left > -2000) {
        if (ctx.settings.sound !== false) beep();
        if (ctx.settings.vibrate !== false) vibrate([200, 100, 200]);
      }
    }
    clockEl.textContent = "Go!";
    clockEl.classList.add("go");
    bar.style.width = "0%";
    if (-left >= GO_MS) ctx.render();
  };
  tick(Date.now());
  return { dock, tick };
}

// ---------- sheets and menus ----------
function editSet(ctx, s, i, k) {
  const plan = ctx.plan;
  const units = ctx.units;
  const e = s.entries[i];
  const slot = L.slotOf(plan, s, i);
  const ex = exerciseById(plan, e.exerciseId);
  const set = e.sets[k];
  const isTime = slot.type === "time";
  const v = { weight: set.weight, value: isTime ? set.seconds : set.reps };
  const body = [];
  if (set.weight !== null || ex.equipment !== "bodyweight") {
    body.push(h("span.caption.step-label", `WEIGHT · ${unitLabel(units)}`),
      stepper({ name: "weight", value: toDisplay(v.weight || 0, units), unit: unitLabel(units), step: weightStep(ex.increment, units), max: 999, format: fmtNum, onchange: (x) => { v.weight = fromDisplay(x, units); } }));
  }
  body.push(h("span.caption.step-label", { style: { marginTop: "var(--sp-3)" } }, isTime ? "SECONDS" : "REPS"),
    stepper({ name: isTime ? "seconds" : "reps", value: v.value, unit: isTime ? "s" : "reps", step: isTime ? 5 : 1, max: isTime ? 600 : 99, onchange: (x) => { v.value = x; } }));
  const sh = sheet({
    title: `Set ${k + 1} · ${ex.name}`, body,
    footer: [
      h("button.btn.pri", { onclick: () => { sh.close(); const cur = activeSession(ctx.state); ctx.commit((st) => putSession(st, L.updateSet(plan, cur, i, k, isTime ? { weight: v.weight, seconds: v.value } : { weight: v.weight, reps: v.value }))); } }, "Save"),
      h("button.btn.ghost", { style: { color: "var(--danger)" }, onclick: () => { sh.close(); const cur = activeSession(ctx.state); ctx.commit((st) => putSession(st, L.deleteSet(cur, i, k))); } }, "Delete set"),
    ],
  });
}

function exerciseNote(ctx, s, i) {
  const name = ctx.exerciseName(s.entries[i].exerciseId);
  noteSheet({ title: `Note for ${name}`, placeholder: "Seat height, grip, how it felt…", value: s.entries[i].note,
    save: (t) => ctx.commit((st) => putSession(st, L.setNote(activeSession(st), i, t))) });
}

function exerciseMenu(ctx, s, i) {
  const plan = ctx.plan;
  const e = s.entries[i];
  const ex = exerciseById(plan, e.exerciseId);
  actionSheet(ex.name, [
    { icon: "info", label: "How to do it", onclick: () => howToSheet(ctx, ex.id, { inWorkout: { s, i } }) },
    ex.easier && { icon: "swap", label: `Swap for easier: ${ctx.exerciseName(ex.easier)}`, onclick: () => swapSheet(ctx, i, ex.easier) },
    ex.harder && { icon: "swap", label: `Swap for harder: ${ctx.exerciseName(ex.harder)}`, onclick: () => swapSheet(ctx, i, ex.harder) },
    { icon: "skip", label: e.sets.length ? "Done with this exercise" : "Skip this exercise", onclick: () => skip(ctx, i) },
    { icon: "plus", label: "Add a set", onclick: () => ctx.commit((st) => putSession(st, L.addPlannedSet(activeSession(st), i))) },
    e.sets.length && { icon: "minus", label: "Remove last set", onclick: () => ctx.commit((st) => putSession(st, L.removeLastSet(activeSession(st), i))) },
    { icon: "note", label: "Exercise note", onclick: () => exerciseNote(ctx, s, i) },
  ]);
}

function skip(ctx, i) {
  const before = activeSession(ctx.state);
  const e = before.entries[i];
  ctx.commit((st) => putSession(st, L.skipEntry(before, i)));
  if (!e.sets.length) toast(`Skipped ${ctx.exerciseName(e.exerciseId)}`, () => ctx.commit((st) => putSession(st, before)));
}

export function swapSheet(ctx, i, toId) {
  const s = activeSession(ctx.state);
  const from = ctx.exerciseName(s.entries[i].exerciseId);
  const to = ctx.exerciseName(toId);
  let always = false;
  const sh = sheet({
    title: `Swap ${from} for ${to}?`,
    body: [h("p.t2", "Just for today, logged sets stay as they are."),
      h("div.group", { style: { marginTop: "var(--sp-3)" } }, toggleRow({ title: `Use ${to} every time from now`, checked: false, onchange: (v) => { always = v; } }))],
    footer: [
      h("button.btn.pri", { onclick: () => {
        sh.close();
        const plannedId = activeSession(ctx.state).entries[i].plannedId;
        ctx.commit((st) => {
          let n = putSession(st, L.swapExercise(ctx.plan, activeSession(st), i, toId));
          if (always) n = withSettings(n, { swaps: { ...(n.settings.swaps || {}), [plannedId]: toId } });
          return n;
        });
        toast(`Swapped to ${to}`);
      } }, "Swap"),
      h("button.btn.ghost", { onclick: () => sh.close() }, "Cancel"),
    ],
  });
}

function exerciseList(ctx, s) {
  const plan = ctx.plan;
  let sh;
  const row = (label, sub, status, go) => h("button.action-row", { onclick: () => { sh.close(); ctx.commit((st) => putSession(st, L.goTo(activeSession(st), go))); } },
    h("span", { style: { width: "24px", display: "grid", placeItems: "center", color: status === "done" ? "var(--success)" : status === "cur" ? "var(--accent)" : "var(--text-3)" } },
      status === "done" ? icon("check") : status === "skipped" ? icon("skip") : status === "cur" ? h("i", { style: { width: "10px", height: "10px", borderRadius: "50%", background: "var(--accent)", display: "block" } }) : null),
    h("span", { style: { flex: 1 } }, label), h("span.small.t2", sub));
  const list = [row("Warm-up", "", s.live.step === "warmup" ? "cur" : s.live.warmup.some(Boolean) ? "done" : "", "warmup")];
  s.entries.forEach((e, i) => list.push(row(ctx.exerciseName(e.exerciseId), `${e.sets.length} of ${L.plannedSets(plan, s, i)} sets`, s.live.step === i ? "cur" : e.status, i)));
  list.push(row("Cool-down", "", s.live.step === "cooldown" ? "cur" : "", "cooldown"));
  sh = sheet({ title: "Exercises", body: list });
}

function workoutMenu(ctx, s) {
  actionSheet(ctx.workoutName(s.workoutId), [
    { icon: "check", label: "Finish workout", onclick: () => finishFlow(ctx, activeSession(ctx.state)) },
    { icon: "note", label: "Workout note", onclick: () => noteSheet({ title: "Workout note", placeholder: "How did today go?", value: s.note, save: (t) => ctx.commit((st) => putSession(st, L.setNote(activeSession(st), null, t))) }) },
    { icon: "plan", label: "Exercise list", onclick: () => exerciseList(ctx, activeSession(ctx.state)) },
    { icon: "trash", label: "Discard workout", danger: true, onclick: () => discard(ctx) },
  ]);
}

function discard(ctx) {
  const s = activeSession(ctx.state);
  const n = L.setCount(s);
  dialog({ title: "Discard this workout?", body: `The ${n} set${n === 1 ? "" : "s"} you logged will be deleted.`, buttons: [
    { label: "Discard", kind: "danger", onclick: () => { ctx.commit((st) => deleteSession(st, s.id)); ctx.go("#/today"); toast("Workout discarded"); } },
    { label: "Cancel", kind: "sec" },
  ] });
}

export function finishFlow(ctx, s) {
  const chk = L.finishCheck(s);
  const doIt = () => {
    const f = L.finish(activeSession(ctx.state));
    ctx.commit((st) => putSession(st, f));
    ctx.go(`#/done/${encodeURIComponent(f.id)}`, { replace: true });
  };
  if (chk.kind === "empty") {
    dialog({ title: "Nothing logged yet", body: "Finish without saving?", buttons: [
      { label: "Discard", kind: "danger", onclick: () => { ctx.commit((st) => deleteSession(st, s.id)); ctx.go("#/today"); toast("Workout discarded"); } },
      { label: "Keep going", kind: "sec" },
    ] });
  } else if (chk.kind === "unfinished") {
    dialog({ title: `Finish with ${chk.count} exercise${chk.count === 1 ? "" : "s"} not done?`, body: "They'll be marked skipped.", buttons: [
      { label: "Finish", kind: "pri", onclick: doIt },
      { label: "Keep going", kind: "sec" },
    ] });
  } else doIt();
}
