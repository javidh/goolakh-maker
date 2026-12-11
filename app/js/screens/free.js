// Free style (ui/free-style.md, D-013): one tap starts a session on the Choose step (one suggested next move + a
// grouped, searchable single-select list); the shared single-select picker sheet ("Pick for <planned>").
// Logic (next move, groups, search, override sections) lives in freestyle.js; this file only renders it.
import { h } from "../ui/dom.js";
import { icon, eqIcon } from "../ui/icons.js";
import { afterPops, sheet, toggleRow, bodyMap, exTile, emptyState, metaRow } from "../ui/components.js";
import { activeSession, currentPlace, putSession } from "../store.js";
import * as F from "../freestyle.js";
import { available, fits, missing, defaultsRx } from "../places.js";
import { newFreeSession, chooseMove, oneMoreSet, setDoneOpen, goTo } from "../log.js";
import { exerciseById } from "../plan.js";
import { position } from "../schedule.js";
import { lastPerformances } from "../progression.js";
import { bestSet } from "../stats.js";
import { fmtWeight, fmtSetsReps, setSummary, setSummaryLabel } from "../format.js";
import { exerciseMuscles } from "../muscles.js";
import { howToSheet } from "./plan.js";
import { itemIcon } from "./places.js";
const phaseNumber = (ctx) => { const pos = position(ctx.plan, ctx.state.sessions); return ctx.plan.phases.indexOf(pos.phase) + 1 || 1; };

/** Today's Free style button: one tap creates the session and opens it on the Choose step. */
export function startFree(ctx) {
  if (activeSession(ctx.state)) return ctx.go("#/workout");
  const s = newFreeSession(ctx.plan, { place: currentPlace(ctx.state) });
  ctx.commit((st) => putSession(st, s));
  ctx.go("#/workout");
}

function bestText(ctx, id) {
  const last = lastPerformances(ctx.state.sessions, id, null, 1)[0];
  if (!last) return null;
  const b = bestSet(last.sets);
  if (!b) return null;
  if (b.seconds !== undefined) return `${b.seconds} s`;
  return b.weight ? `${fmtWeight(b.weight, ctx.units)} × ${b.reps}` : `${b.reps} reps`;
}

const tileOf = (ctx, id, size = 48) => {
  const ex = exerciseById(ctx.plan, id);
  const clip = ctx.clipFor(id);
  return clip ? exTile({ clip, size, label: ex.name }) : h("span.tile-x", { style: { width: `${size}px`, height: `${size}px` } }, bodyMap(exerciseMuscles(ctx.plan, id), size - 4));
};

/**
 * The single-select picker: search field + list. Without a query: `groups` (Choose step: every fitting move in
 * accordions) or the override sections (ALTERNATIVES / SAME MUSCLES for plannedId). With a query: one flat list +
 * NEEDS OTHER EQUIPMENT. state: { query, otherOpen }; open/onToggle: accordion state; done: { id: sets } this session.
 */
export function picker(ctx, { state, onChoose, plannedId = null, sticky = false, groups = false, open = {}, onToggle, done = {} }) {
  const plan = ctx.plan;
  const place = currentPlace(ctx.state);
  const avail = available(plan, place);
  const label = `Search moves at ${place.name}`;
  const input = h("input.search-in", { type: "search", enterkeyhint: "search", placeholder: label, "aria-label": label, autocomplete: "off", value: state.query || "" });
  const clearBtn = h("button.ib", { "aria-label": "Clear search", onclick: () => { state.query = ""; input.value = ""; paint(); input.blur(); } }, icon("close"));
  const field = h("div.search" + (sticky ? ".sticky" : ""), icon("search"), input, clearBtn);
  const body = h("div.picker-body");
  input.addEventListener("input", () => { state.query = input.value; paint(); });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
  if (sticky) input.addEventListener("focus", () => field.scrollIntoView({ block: "start" }));

  const row = (id) => {
    const ex = exerciseById(plan, id);
    const fit = fits(ex, avail);
    const best = bestText(ctx, id);
    const n = done[id];
    const meta = h("span.meta", fit ? eqIcon(ex.equipment) : missing(ex, avail).map((m) => itemIcon(plan, m, { warn: true })),
      groups ? h("span.num.cap.t2", fmtSetsReps(defaultsRx(ex))) : null, best ? h("span.num.cap.t2", best) : null);
    const txt = h("span.pick-txt", h("span.nm", ex.name), meta);
    if (!groups) {
      return h("button.row.single" + (fit ? "" : ".other"), { "aria-label": fit ? ex.name : `${ex.name}, not at ${place.name}`, onclick: () => onChoose(id) },
        tileOf(ctx, id), txt, id === plannedId ? h("span.cap.t3", "planned") : null);
    }
    return h("div.move-row" + (fit ? "" : ".other"),
      h("button.tile-btn", { "aria-label": `How to do ${ex.name}`, onclick: () => howToSheet(ctx, id) }, tileOf(ctx, id)),
      h("button.pick", { "aria-label": fit ? ex.name : `${ex.name}, not at ${place.name}`, onclick: () => onChoose(id) }, txt,
        n ? h("span.done-i", { role: "img", "aria-label": `done, ${n} set${n === 1 ? "" : "s"}` }, icon("check"), h("span.num", String(n))) : null));
  };
  const listGroup = (ids) => h("div.group", ids.map(row));
  const otherSection = (ids) => {
    if (!ids.length) return null;
    return [h("button.row.acc-h.other-h", { "aria-expanded": String(!!state.otherOpen), onclick: () => { state.otherOpen = !state.otherOpen; paint(); } },
      h("span.warn-i", icon("alert")), h("span.main.caption", `NEEDS OTHER EQUIPMENT (${ids.length})`), icon(state.otherOpen ? "chevron-down" : "chevron")),
    state.otherOpen ? listGroup(ids) : null];
  };

  function paint() {
    clearBtn.hidden = !state.query;
    const q = (state.query || "").trim();
    const out = [];
    if (q) {
      const r = F.search(plan, place, q);
      if (!r.fits.length && !r.other.length) {
        out.push(emptyState("search", "No match", "", h("button.btn.ghost.inline", { onclick: () => { state.query = ""; input.value = ""; paint(); } }, "Clear search")));
      } else {
        if (r.fits.length) out.push(listGroup(r.fits));
        out.push(otherSection(r.other));
      }
    } else if (groups) {
      for (const g of F.movesByGroup(plan, place, phaseNumber(ctx))) {
        const isOpen = !!open[g.id];
        out.push(h("div.group",
          h("button.grp-h", { "aria-expanded": String(isOpen), "aria-label": `${g.name} · ${g.ids.length}`, onclick: () => onToggle(g.id, !isOpen) },
            bodyMap({ primary: F.groupMuscles(plan, g.id), secondary: [] }, "xs"), h("span.main", g.name), h("span.num.t2", String(g.ids.length)), icon(isOpen ? "chevron-down" : "chevron")),
          isOpen ? g.ids.map(row) : null));
      }
    } else {
      const s = F.pickFor(plan, place, plannedId);
      out.push(h("div.caption.section-cap", "ALTERNATIVES"), listGroup(s.alternatives.map((a) => a.id)));
      if (s.same.length) out.push(h("div.caption.section-cap", "SAME MUSCLES"), listGroup(s.same));
    }
    body.replaceChildren(...out.flat().filter(Boolean));
  }
  paint();
  return { el: h("div.picker", field, body), input };
}

// ---------- #/free (D-013: no picker screen any more) ----------
export function render(ctx) {
  const s = ctx.state && activeSession(ctx.state);
  return { redirect: s && s.kind === "free" ? "#/workout" : "#/today" };
}

/**
 * The Choose step's content (ui/free-style.md "Choose step"). The suggestion is computed once per Choose visit
 * (ctx.ui.choose) so it never changes under the user's thumb while the rest timer ticks.
 * Returns { content, suggested: exerciseId|null, start(id) }.
 */
export function chooseContent(ctx, s, save) {
  const plan = ctx.plan;
  const ui = ctx.ui;
  const place = currentPlace(ctx.state);
  const key = `${s.id}:${s.entries.length}:${place.id}`;
  if (!ui.choose || ui.choose.key !== key) {
    const nm = F.nextMove(plan, place, ctx.state.sessions, s, Date.now(), phaseNumber(ctx));
    const firstVisit = !s.live.open || !Object.keys(s.live.open).length;
    const groupOf = nm.exerciseId ? (F.movesByGroup(plan, place, phaseNumber(ctx)).find((g) => g.ids.includes(nm.exerciseId)) || {}).id : null;
    ui.choose = { key, nm, query: "", otherOpen: false, initialOpen: firstVisit && groupOf ? { [groupOf]: true } : null };
  }
  const st = ui.choose;
  const open = { ...(st.initialOpen || {}), ...(s.live.open || {}) };
  const nm = st.nm;
  const start = (id) => { ui.choose = null; save(chooseMove(plan, activeSession(ctx.state), id)); };
  const done = {};
  s.entries.forEach((e) => { if (e.sets.length) done[e.exerciseId] = (done[e.exerciseId] || 0) + e.sets.length; });

  const doneBlock = doneList(ctx, s, save);

  let card = null;
  if (nm.exerciseId) {
    const ex = exerciseById(plan, nm.exerciseId);
    const best = bestText(ctx, ex.id);
    const how = () => howToSheet(ctx, ex.id);
    const clip = ctx.clipFor(ex.id);
    const rx = defaultsRx(ex);
    card = h("div.sugg", { "data-testid": "suggestion", role: "group", "aria-label": `Next move: ${ex.name}` },
      h("button.poster", { "aria-label": `How to do ${ex.name}`, onclick: how }, clip && clip.poster ? h("img", { src: clip.poster, alt: "" }) : bodyMap(exerciseMuscles(plan, ex.id), "sm")),
      h("button.s-txt", { onclick: how, "aria-label": `${ex.name}. How to do it` },
        h("span.s-name", ex.name),
        h("span.s-grp", bodyMap({ primary: F.groupMuscles(plan, nm.groupId), secondary: [] }, "xs"), F.groupName(plan, nm.groupId)),
        metaRow([{ node: eqIcon(ex.equipment) }, { icon: "sets", text: fmtSetsReps(rx), label: `${rx.sets} sets of ${rx.reps[0]} to ${rx.reps[1]} ${rx.type === "time" ? "seconds" : "reps"}` },
          best ? { text: best, label: `last best ${best}` } : null])),
      h("button.ib.s-info", { "aria-label": `About ${ex.name}`, onclick: how }, icon("info")));
  }
  const recovering = nm.allRecovering && !s.entries.some((e) => e.sets.length)
    ? h("p.go-light", icon("info"), "Everything's still recovering. Go light today.") : null;

  const pk = picker(ctx, { state: st, onChoose: start, sticky: true, groups: true, open, done,
    onToggle: (g, v) => save({ ...activeSession(ctx.state), live: { ...activeSession(ctx.state).live, open: { ...open, [g]: v } } }) });
  const content = h("div.stack", doneBlock, h("div.caption.t2", { style: { fontWeight: "var(--fw-semi)" } }, "NEXT MOVE"), card, recovering, pk.el);
  return { content, suggested: nm.exerciseId, start };
}

/**
 * The done list (ui/free-style.md §Done list, D-014): moves with logged sets, oldest -> newest, right above NEXT
 * MOVE; row = review that move, [+] = one more set. Collapsed to the newest 3 (2 below 700 high); null when empty.
 */
function doneList(ctx, s, save) {
  const dl = F.doneList(s, { compact: window.innerHeight < 700 });
  if (!dl.total) return null;
  const open = !!s.live.doneOpen;
  const toggle = dl.collapsible
    ? h("button.btn.ghost.inline.dl-toggle", { onclick: () => save(setDoneOpen(activeSession(ctx.state), !open)) }, open ? "Show less" : "Show all")
    : null;
  const row = (i) => {
    const e = s.entries[i];
    const name = ctx.exerciseName(e.exerciseId);
    return h("div.done-row", { "data-testid": "done-row" },
      h("button.dr-main", { "aria-label": `${name}, ${setSummaryLabel(e, ctx.units)}, review`, onclick: () => save(goTo(activeSession(ctx.state), i)) },
        tileOf(ctx, e.exerciseId, 40), h("span.dr-txt", h("span.nm", name), h("span.num.small.t2", setSummary(e, ctx.units)))),
      h("button.dr-plus", { "aria-label": `One more set of ${name}`, onclick: () => { ctx.ui.choose = null; save(oneMoreSet(ctx.plan, activeSession(ctx.state), i)); } },
        h("span.circ", icon("plus"))));
  };
  return h("section.donelist", { "aria-label": "Done" },
    h("div.dl-h", h("span.caption", `DONE · ${dl.total}`), toggle),
    h("div.group", dl.rows.map(row)));
}

/**
 * "Pick for <planned>" (single) sheet. onChoose(id, always). alwaysToggle: show "Use every time at <place>"
 * (workout; default off). Plan picks are always permanent (no toggle).
 */
export function pickSheet(ctx, plannedId, onChoose, { alwaysToggle = false } = {}) {
  const place = currentPlace(ctx.state);
  const st = { query: "", otherOpen: false, picks: [] };
  let always = false;
  let sh;
  const pk = picker(ctx, { state: st, plannedId, onChoose: (id) => { sh.close(); afterPops().then(() => onChoose(id, always)); } });
  const name = ctx.exerciseName(plannedId);
  sh = sheet({ title: `Pick for ${name}`, tall: true, body: [pk.el,
    alwaysToggle ? h("div.group", { style: { marginTop: "var(--sp-3)" } }, toggleRow({ title: `Use every time at ${place.name}`, checked: false, onchange: (v) => { always = v; } })) : null] });
  return sh;
}
