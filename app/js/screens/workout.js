// Workout in progress (ui/workout.md). One tap per set: the dock's steppers come prefilled.
import { h, clear } from "../ui/dom.js";
import { icon, eqIcon } from "../ui/icons.js";
import { afterPops, sheet, actionSheet, dialog, toast, stepper, numericSheet, noteSheet, toggleRow, clipThumb, bodyMap, metaRow, ring, repBarsEl, deltaChip, exTile, sessionChip } from "../ui/components.js";
import { unlockAudio, beep, vibrate } from "../ui/device.js";
import { activeSession, putSession, deleteSession, currentPlace, setOverride } from "../store.js";
import { available, fits, missing } from "../places.js";
import { placeSheet, itemIcon, missingWords } from "./places.js";
import { pickSheet, chooseContent } from "./free.js";
import * as L from "../log.js";
import { suggest, prefill, lastPerformances } from "../progression.js";
import { setIsPR, repBars, ringValue } from "../stats.js";
import { exerciseMuscles, workoutMuscles } from "../muscles.js";
import { exerciseById, workoutById } from "../plan.js";
import { fmtWeight, fmtRange, fmtSetsReps, fmtClock, fmtNum, toDisplay, fromDisplay, unitLabel, weightStep, roundTyped, fmtDay, setSummary } from "../format.js";
import { howToSheet } from "./plan.js";

const GO_MS = 1500;

export function render(ctx) {
  const s = activeSession(ctx.state);
  if (!s) return { redirect: "#/today" };
  const plan = ctx.plan;
  const free = s.kind === "free";
  const w = free ? { name: "Free style", warmup: [], cooldown: [] } : workoutById(plan, s.workoutId);
  const step = s.live.step;
  const ui = ctx.ui;
  const save = (next) => ctx.commit((st) => putSession(st, next));

  // top bar: the session chip is the title (D-013, ui/README.md "Modes") + a 2px --accent bottom edge
  const elapsed = (t) => fmtClock((t - Date.parse(s.startedAt)) / 1000);
  const chip = sessionChip(ctx.sessionName(s), elapsed(Date.now()));
  const leave = () => {
    // an accidental Free style tap (no move chosen, nothing logged) leaves no trace (free-style.md)
    if (L.isEmptyFree(activeSession(ctx.state))) ctx.commit((st) => deleteSession(st, s.id));
    ctx.go("#/today");
  };
  const bar = ctx.topbar({
    left: { icon: "back", label: "Leave workout", onclick: leave },
    title: chip.el,
    right: [h("button.ib", { "aria-label": "Workout menu", onclick: () => workoutMenu(ctx, s) }, icon("more"))],
  });
  bar.classList.add("live");

  const strip = h("button.strip.fixed-col", { "aria-label": "Exercise list", onclick: () => exerciseList(ctx, s) },
    free ? null : h("i." + (s.live.warmup.some(Boolean) ? "done" : typeof step === "number" || step === "cooldown" ? "skipped" : "todo") + (step === "warmup" ? ".cur" : "")),
    s.entries.map((e, i) => h("i" + (i === step ? ".cur" : e.status === "done" ? ".done" : e.status === "skipped" ? ".skipped" : ""))),
    free ? h("i.nextmove" + (step === "choose" ? ".cur" : "")) : h("i" + (step === "cooldown" ? ".cur" : s.live.cooldown.some(Boolean) ? ".done" : "")));

  let content, dock, tick;
  if (free && (step === "choose" || step === "cooldown" || step === "warmup" || !s.entries[step])) {
    ({ content, dock, tick } = chooseStep(ctx, s, save));
  } else if (step === "warmup" || step === "cooldown") {
    ({ content, dock } = checklistStep(ctx, s, w, step, save));
  } else if (s.entries[step].how === "nofit" && !s.entries[step].sets.length) {
    ({ content, dock } = noFitStep(ctx, s, step, save));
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
      chip.set(elapsed(now));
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
  const done = checks.filter(Boolean).length;
  const title = step === "warmup" ? "Warm-up" : "Cool-down";
  const plan = ctx.plan;
  const ids = s.entries.map((e) => e.exerciseId);
  const content = h("div.stack",
    h("div", { style: { display: "flex", alignItems: "center", gap: "var(--sp-3)" } },
      h("h1.h2", { style: { flex: 1 } }, title),
      metaRow([{ icon: "clock", text: `${Math.ceil(secs / 60)} min`, label: `about ${Math.ceil(secs / 60)} minutes` }]),
      ring({ value: ringValue(done, list.length), text: String(done), size: 32, label: `${done} of ${list.length} done` })),
    h("div.group", rows),
    step === "warmup" ? h("div.tiles-row", ids.map((id) => {
      const ex = exerciseById(plan, id);
      return exTile({ clip: ctx.clipFor(id), equipment: ex.equipment, size: 40, label: ex.name });
    }), bodyMap(workoutMuscles(plan, ids), "xs")) : null);
  const first = s.entries.findIndex((e) => e.status === "todo");
  const dock = step === "warmup"
    ? h("div", checks.some(Boolean) ? null : h("button.btn.ghost", { onclick: () => save(L.goTo(s, first < 0 ? "cooldown" : first)) }, "Skip warm-up"),
      h("button.btn.pri.big", { onclick: () => save(L.goTo(s, first < 0 ? "cooldown" : first)) }, "Start lifting"))
    : h("div", h("button.btn.pri.big", { onclick: () => finishFlow(ctx, s) }, "Finish workout"));
  return { content, dock };
}

// ---------- exercise step ----------
/** The sentence the target card replaced (D-008): kept as its aria-label. */
function reasonText(sug, units) {
  const vals = sug.lastValues.join(", ");
  if (sug.status === "first") return `First time: pick a weight you could do 2–3 more reps with. Start: ${sug.start}`;
  const lead = sug.weight !== null ? `Suggested ${fmtWeight(sug.weight, units)}. ` : "";
  if (sug.status === "up") return sug.delta && sug.delta.kind === "up" ? `${lead}You hit ${vals} last time. Up ${fmtWeight(sug.delta.lb, units)}.` : `${lead}You hit ${vals} last time. Go for more.`;
  if (sug.status === "deload") return `${lead}Tough two sessions. Drop to ${fmtWeight(sug.weight, units)} and build back.`;
  return `${lead}Last time ${vals}. Same ${sug.weight !== null ? "weight" : "plan"}, chase ${sug.target[1]}${sug.type === "time" ? " s" : "s"}.`;
}

export function setText(set, units) {
  const v = set.seconds !== null && set.seconds !== undefined && set.reps === null ? `${set.seconds} s` : null;
  const w = set.weight;
  if (v) return w ? `${fmtWeight(w, units)} · ${v}` : v;
  if (w === null || w === undefined) return `${set.reps} reps`;
  return `${fmtWeight(w, units)} × ${set.reps}`;
}

/** Meta pairs for a slot: equipment, sets x range, rest (ui/components.md "Meta row"). */
export function slotMeta(ex, slot, planned = slot.sets, lead = []) {
  const unit = slot.type === "time" ? "seconds" : "reps";
  return metaRow([
    ...lead,
    { node: eqIcon(ex.equipment) },
    { icon: "sets", text: fmtSetsReps({ ...slot, sets: planned }), label: `${planned} sets of ${slot.reps[0]} to ${slot.reps[1]} ${unit}${slot.perSide ? " per side" : ""}` },
    { icon: "clock", text: fmtClock(slot.restSeconds), label: `rest ${restWords(slot.restSeconds)}` },
  ]);
}
/** Meta pairs for a place swap / override (swap icon) and a pick that doesn't fit the place (alert), D-010. */
function placePairs(ctx, s, e) {
  const plan = ctx.plan;
  const place = currentPlace(ctx.state);
  const avail = available(plan, place);
  const out = [];
  if ((e.how === "place" || e.how === "override") && e.exerciseId !== e.plannedId) {
    const planned = exerciseById(plan, e.plannedId);
    const why = e.how === "override" ? "your pick" : `no ${missingWords(plan, missing(planned, avail))}`;
    out.push({ node: h("span.swap-i", { role: "img", "aria-label": `Instead of ${planned.name}: ${why} at ${place.name}` }, icon("swap")) });
  }
  if (!fits(exerciseById(plan, e.exerciseId), avail)) out.push({ node: h("span.warn-i", { role: "img", "aria-label": `Not at ${place.name}` }, icon("alert")) });
  return out;
}

// ---------- no-fit step (workout.md §2a) ----------
function noFitStep(ctx, s, i, save) {
  const plan = ctx.plan;
  const e = s.entries[i];
  const ex = exerciseById(plan, e.exerciseId);
  const place = currentPlace(ctx.state);
  const miss = missing(ex, available(plan, place));
  const content = h("div.stack",
    h("div.ex-hdr", h("button.bm-btn", { "aria-label": `How to do ${ex.name}, muscles`, onclick: () => howToSheet(ctx, ex.id) }, bodyMap(exerciseMuscles(plan, ex.id), "sm")),
      h("div.ex-text", h("h1.h2.t3", ex.name))),
    h("div.nofit-band", { role: "img", "aria-label": `Needs ${missingWords(plan, miss)}, not at ${place.name}` },
      h("span.warn-i", icon("alert")), miss.map((m) => itemIcon(plan, m, { warn: true, size: 24 }))));
  const dock = h("div",
    h("button.btn.ghost", { onclick: () => skip(ctx, i) }, "Skip"),
    h("button.btn.pri.big", { onclick: () => pickAnother(ctx, i) }, "Pick another"));
  return { content, dock };
}

function pickAnother(ctx, i) {
  const e = activeSession(ctx.state).entries[i];
  pickSheet(ctx, e.plannedId, (id, always) => {
    ctx.commit((st) => {
      let n = putSession(st, L.pickExercise(ctx.plan, activeSession(st), i, id));
      if (always) n = setOverride(n, currentPlace(n).id, e.plannedId, id);
      return n;
    });
    toast(`Swapped to ${ctx.exerciseName(id)}`);
  }, { alwaysToggle: true });
}

// ---------- free style Choose step (free-style.md, D-013) ----------
function chooseStep(ctx, s, save) {
  const { content, suggested, start } = chooseContent(ctx, s, save);
  const now = Date.now();
  const end = s.live.restEndsAt;
  if (end && end > now - GO_MS) {
    const { dock, tick } = restDock(ctx, s, null, end, save, suggested ? `Next: ${ctx.exerciseName(suggested)}` : "");
    return { content, dock, tick };
  }
  const dock = h("div.choose-dock",
    h("button.btn.sec", { style: { minHeight: "52px" }, onclick: () => finishFlow(ctx, activeSession(ctx.state)) }, icon("check"), "Finish session"),
    suggested ? h("button.btn.pri.big", { "aria-label": `Start ${ctx.exerciseName(suggested)}`, onclick: () => start(suggested) }, icon("play"),
      h("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, `Start ${ctx.exerciseName(suggested)}`)) : null);
  return { content, dock };
}

const restWords = (sec) => { const m = Math.floor(sec / 60), r = sec % 60; return m ? `${m} minute${m > 1 ? "s" : ""}${r ? ` ${r}` : ""}` : `${r} seconds`; };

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
  // free style: a done move opened from the done list / Exercise list = review (D-014): logged rows only, review dock
  const review = s.kind === "free" && e.status === "done";
  const ui = ctx.ui;
  const key = `${s.id}:${i}:${setIdx}:${e.exerciseId}`;
  if (!ui.draft || ui.draft.key !== key) {
    const pf = prefill(sug, e.sets, setIdx);
    ui.draft = { key, weight: pf.weight, value: pf.value, prefill: pf, showWeight: ex.equipment !== "bodyweight" || (pf.weight || 0) > 0, hold: null };
  }
  const d = ui.draft;
  const isTime = slot.type === "time";
  const rangeLabel = `${fmtRange(slot.reps)}${isTime ? " s" : ""}`;

  // ---- set rows
  const note = L.lastNote(ctx.state.sessions, e.exerciseId);
  const rows = [];
  e.sets.forEach((set, k) => {
    const pr = setIsPR(ctx.state.sessions, s, e.exerciseId, set);
    rows.push(h("button.setrow" + (ui.flash === `${i}:${k}` ? ".flash" : ""), { "data-testid": `set-row-${k}`, "aria-label": `Set ${k + 1}: ${setText(set, units)}${pr ? ", PR" : ""}. Tap to edit`, onclick: () => editSet(ctx, s, i, k) },
      h("span.setn", String(k + 1)), h("span.v", setText(set, units)), pr ? h("span.chip.pr", icon("trophy"), "PR") : null, h("span.tick", icon("check"))));
  });
  for (let k = setIdx; k < (review ? setIdx : planned); k++) {
    const cur = k === setIdx;
    const wTxt = !d.showWeight ? "" : `${fmtWeight(d.weight || 0, units)} × `;
    rows.push(h("div.setrow" + (cur ? ".current" : ".planned"), { "data-testid": `set-row-${k}` },
      h("span.setn", String(k + 1)), h("span.v", cur ? `${wTxt}${rangeLabel}` : `— × ${rangeLabel}`), cur ? h("span.small.t2", "← now") : null));
  }
  ui.flash = null;

  // ---- target card: number + delta chip + last-time rep bars; the old sentence is its aria-label
  let lead;
  if (sug.status === "first") lead = [h("span.chip.accent", "1st"), h("span", slot.start)];
  else if (sug.weight !== null) lead = [h("span.big", fmtWeight(sug.weight, units)), deltaChip(sug.delta, units)];
  else lead = [h("span.big", isTime ? `${slot.reps[1]} s` : `${slot.reps[1]} reps`), deltaChip(sug.delta, units)];
  const last = lastPerformances(ctx.state.sessions, e.exerciseId, s.id, 1)[0];
  const target = h("div.target", { "data-testid": "target", role: "group", "aria-label": reasonText(sug, units) },
    h("div.lead", lead), last ? repBarsEl(repBars(last.sets, slot.reps, slot.type), units) : null);

  // ---- header: clip thumb (if any) + body map (tap = How-to) + name and meta
  const openHowTo = () => howToSheet(ctx, ex.id, { inWorkout: { s, i } });
  const clip = ctx.clipFor(ex.id);
  const header = h("div.ex-hdr",
    clip ? clipThumb({ clip, name: ex.name, onclick: openHowTo }) : null,
    h("button.bm-btn", { "aria-label": `How to do ${ex.name}, muscles`, onclick: openHowTo }, bodyMap(exerciseMuscles(plan, ex.id), "sm")),
    h("div.ex-text", h("h1.h2", ex.name), slotMeta(ex, slot, planned, placePairs(ctx, s, e))));

  const content = h("div.stack",
    header,
    target,
    h("div", rows),
    allDone && !review ? h("button.ib", { "aria-label": "Add set", style: { color: "var(--accent)" }, onclick: () => save(L.addPlannedSet(s, i)) }, icon("plus")) : null,
    note ? h("p.note-line", icon("note"), `“${note}”`) : null,
    e.note ? h("p.note-line", icon("note"), `Today: “${e.note}”`) : null,
    h("div.iconrow",
      h("button.ib", { "aria-label": "Exercise note", onclick: () => exerciseNote(ctx, s, i) }, icon("note")),
      h("button.ib", { "aria-label": "More", onclick: () => exerciseMenu(ctx, s, i) }, icon("more"))));

  // ---- dock
  const now = Date.now();
  const end = s.live.restEndsAt;
  const phase = !end ? "log" : end > now ? "rest" : now - end < GO_MS ? "go" : "over";
  let dock, tick;
  if (phase === "rest" || phase === "go") {
    ({ dock, tick } = restDock(ctx, s, i, end, save));
  } else if (review) {
    dock = h("div",
      h("button.btn.ghost", { onclick: () => { ui.choose = null; save(L.oneMoreSet(plan, activeSession(ctx.state), i)); } }, icon("plus"), "One more set"),
      h("button.btn.pri.big", { onclick: () => save(L.goTo(activeSession(ctx.state), "choose")) }, icon("free-style"), "Next move"));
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
    const step = weightStep(ex.equipment, units);
    const pf = d.prefill.weight === null ? 0 : toDisplay(d.prefill.weight, units);
    out.push(h("div", h("span.caption.step-label", `WEIGHT · ${unitLabel(units)}${ex.equipment === "dumbbell" ? " each" : ""}`),
      stepper({ name: "weight", value: disp, unit: unitLabel(units), step, max: 999, prefill: pf, format: fmtNum,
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

function restDock(ctx, s, i, end, save, nextText = null) {
  const plan = ctx.plan;
  const total = (s.live.restTotal || 60) * 1000;
  const cur = typeof s.live.step === "number" ? s.live.step : i;
  const e = typeof cur === "number" ? s.entries[cur] : null;
  const nextLabel = (() => {
    if (nextText !== null) return nextText;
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
      stepper({ name: "weight", value: toDisplay(v.weight || 0, units), unit: unitLabel(units), step: weightStep(ex.equipment, units), max: 999, format: fmtNum, onchange: (x) => { v.weight = fromDisplay(x, units); } }));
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
  const avail = available(plan, currentPlace(ctx.state));
  const ok = (id) => id && fits(exerciseById(plan, id), avail);
  const free = s.kind === "free";
  actionSheet(ex.name, [
    { icon: "info", label: "How to do it", onclick: () => howToSheet(ctx, ex.id, { inWorkout: { s, i } }) },
    ok(ex.easier) && { icon: "arrow-down", label: `Swap for easier: ${ctx.exerciseName(ex.easier)}`, onclick: () => swapSheet(ctx, i, ex.easier) },
    ok(ex.harder) && { icon: "arrow-up", label: `Swap for harder: ${ctx.exerciseName(ex.harder)}`, onclick: () => swapSheet(ctx, i, ex.harder) },
    !free && { icon: "swap", label: `Pick another for ${ctx.exerciseName(e.plannedId)}`, onclick: () => pickAnother(ctx, i) },
    free ? (e.sets.length
      ? { icon: "check", label: "Done with this move", onclick: () => ctx.commit((st) => putSession(st, L.doneWithMove(activeSession(st), i))) }
      : { icon: "trash", label: "Remove this move", onclick: () => ctx.commit((st) => putSession(st, L.removeEntry(activeSession(st), i))) })
      : { icon: "skip", label: e.sets.length ? "Done with this exercise" : "Skip this exercise", onclick: () => skip(ctx, i) },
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
  const place = currentPlace(ctx.state);
  let always = false;
  const sh = sheet({
    title: `Swap ${from} for ${to}?`,
    body: [h("p.t2", "Just for today, logged sets stay as they are."),
      h("div.group", { style: { marginTop: "var(--sp-3)" } }, s.kind === "free" ? null : toggleRow({ title: `Use ${to} every time at ${place.name}`, checked: false, onchange: (v) => { always = v; } }))],
    footer: [
      h("button.btn.pri", { onclick: () => {
        sh.close();
        const plannedId = activeSession(ctx.state).entries[i].plannedId;
        ctx.commit((st) => {
          let n = putSession(st, L.swapExercise(ctx.plan, activeSession(st), i, toId));
          if (always) n = setOverride(n, place.id, plannedId, toId);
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
  const free = s.kind === "free";
  const list = free ? []
    : [row("Warm-up", "", s.live.step === "warmup" ? "cur" : s.live.warmup.some(Boolean) ? "done" : "", "warmup")];
  // line 2: the set summary for done rows (components.md, D-014), "2 of 3 sets" for current/partial ones
  const sub = (e, i) => (e.status === "done" && e.sets.length && s.live.step !== i ? setSummary(e, ctx.units) : `${e.sets.length} of ${L.plannedSets(plan, s, i)} sets`);
  s.entries.forEach((e, i) => list.push(row(ctx.exerciseName(e.exerciseId), sub(e, i), s.live.step === i ? "cur" : e.status, i)));
  if (free) list.push(h("button.action-row", { onclick: () => { sh.close(); ctx.commit((st) => putSession(st, L.goTo(activeSession(st), "choose"))); } }, icon("plus"), "Next move"));
  else list.push(row("Cool-down", "", s.live.step === "cooldown" ? "cur" : "", "cooldown"));
  sh = sheet({ title: "Exercises", body: list });
}

const noun = (s) => (s.kind === "free" ? "session" : "workout");

function workoutMenu(ctx, s) {
  actionSheet(ctx.sessionName(s), [
    { icon: "check", label: `Finish ${noun(s)}`, onclick: () => finishFlow(ctx, activeSession(ctx.state)) },
    { icon: "note", label: "Workout note", onclick: () => noteSheet({ title: "Workout note", placeholder: "How did today go?", value: s.note, save: (t) => ctx.commit((st) => putSession(st, L.setNote(activeSession(st), null, t))) }) },
    { icon: "plan", label: "Exercise list", onclick: () => exerciseList(ctx, activeSession(ctx.state)) },
    { icon: "place", label: `Place: ${currentPlace(ctx.state).name}`, onclick: () => placeSheet(ctx) },
    { icon: "trash", label: `Discard ${noun(s)}`, danger: true, onclick: () => discard(ctx) },
  ]);
}

function discard(ctx) {
  const s = activeSession(ctx.state);
  const n = L.setCount(s);
  const w = noun(s);
  dialog({ title: `Discard this ${w}?`, body: `The ${n} set${n === 1 ? "" : "s"} you logged will be deleted.`, buttons: [
    { label: "Discard", kind: "danger", onclick: () => { ctx.commit((st) => deleteSession(st, s.id)); ctx.go("#/today"); toast(`${w === "session" ? "Session" : "Workout"} discarded`); } },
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
      { label: "Discard", kind: "danger", onclick: () => { ctx.commit((st) => deleteSession(st, s.id)); ctx.go("#/today"); toast(`${noun(s) === "session" ? "Session" : "Workout"} discarded`); } },
      { label: "Keep going", kind: "sec" },
    ] });
  } else if (chk.kind === "unfinished") {
    dialog({ title: `Finish with ${chk.count} exercise${chk.count === 1 ? "" : "s"} not done?`, body: "They'll be marked skipped.", buttons: [
      { label: "Finish", kind: "pri", onclick: doIt },
      { label: "Keep going", kind: "sec" },
    ] });
  } else doIt();
}
