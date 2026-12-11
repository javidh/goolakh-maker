// Places (ui/places.md, D-010): place chip, place sheet, places list (#/places), place editor (#/places/new,
// #/places/<id>). Place logic is in places.js (pure); state helpers in store.js.
import { h } from "../ui/dom.js";
import { icon, eqIcon } from "../ui/icons.js";
import { sheet, dialog, toast, metaRow } from "../ui/components.js";
import { currentPlace, placeById, putPlace, removePlace, setCurrentPlace, activeSession, putSession } from "../store.js";
import * as PL from "../places.js";
import { applyPlace } from "../log.js";
import { workoutById } from "../plan.js";
import { nextWorkoutId, position, rotationFor } from "../schedule.js";

// ---------- shared bits ----------
const item = (plan, id) => (plan.equipmentItems || []).find((i) => i.id === id) || { id, name: id, icon: "other" };

/** An equipment item's eq icon, labelled with the item name ("Dumbbells"); warn = missing (--warn). */
export function itemIcon(plan, id, { warn = false, size = 20 } = {}) {
  const it = item(plan, id);
  const s = eqIcon(it.icon || "other", size);
  s.setAttribute("aria-label", it.name);
  if (warn) s.classList.add("warn-i");
  return s;
}

/** "dumbbells" / "barbell and plates and flat bench": the missing items as words, for aria-labels. */
export const missingWords = (plan, ids) => ids.map((id) => item(plan, id).name.toLowerCase()).join(" and ");

/** Place row line 2: up to 5 item icons + "+N"; nothing ticked → the bodyweight icon only. */
function placeLine(plan, place) {
  const ids = PL.tickedIds(plan, place).filter((id) => (plan.equipmentItems || []).some((i) => i.id === id));
  if (!ids.length) return h("span.pl-line", eqIcon("bodyweight"));
  return h("span.pl-line", ids.slice(0, 5).map((id) => itemIcon(plan, id)), ids.length > 5 ? h("span.cap.t2", `+${ids.length - 5}`) : null);
}

const newChip = (plan, place) => { const n = PL.unseen(plan, place).length; return n ? h("span.chip.warn", `${n} new`) : null; };

/** Swap count for the next (or running) plan workout at a place. */
function swapsAt(ctx, place) {
  const plan = ctx.plan;
  const w = workoutById(plan, nextWorkoutId(plan, ctx.state.sessions));
  return w ? PL.swapCount(PL.resolveWorkout(plan, place, w)) : 0;
}
const atText = (ctx, place) => { const n = swapsAt(ctx, place); return n ? `At ${place.name} · ${n} swap${n === 1 ? "" : "s"}` : `At ${place.name}`; };

/** Make a place current; a workout in progress re-resolves its untouched exercises (places.md "Changing place"). */
export function pickPlace(ctx, id, toastText = null) {
  ctx.commit((st) => {
    let n = setCurrentPlace(st, id);
    const a = activeSession(n);
    if (a) n = putSession(n, applyPlace(ctx.plan, a, currentPlace(n)));
    return n;
  });
  toast(toastText || atText(ctx, currentPlace(ctx.state)));
}

/** Preset place ("none" | "full"), current at once (one tap). */
export function addPreset(ctx, kind, makeCurrent = true) {
  const plan = ctx.plan;
  const all = PL.itemIds(plan);
  const p = PL.newPlace({ name: PL.presetName(ctx.state.places, kind === "none" ? "No equipment" : "Full gym"), ticked: kind === "none" ? [] : all, seen: all });
  ctx.commit((st) => putPlace(st, p));
  if (makeCurrent) pickPlace(ctx, p.id);
  else toast(`Saved ${p.name}`);
}

const byUse = (ctx) => {
  const cur = ctx.state.currentPlaceId;
  return ctx.state.places.slice().sort((a, b) => (b.id === cur) - (a.id === cur) || String(b.lastUsedAt || "").localeCompare(String(a.lastUsedAt || "")));
};

// ---------- chip + sheet ----------
export function placeChip(ctx) {
  const p = currentPlace(ctx.state);
  return h("button.place-chip", { "aria-label": `Place: ${p.name}. Change place`, onclick: (e) => { e.stopPropagation(); placeSheet(ctx); } },
    icon("place"), h("span.nm", p.name), icon("chevron-down"));
}

export function placeSheet(ctx) {
  const plan = ctx.plan;
  const from = ctx.route.name;
  let sh;
  const rows = byUse(ctx).map((p) => {
    const on = p.id === ctx.state.currentPlaceId;
    return h("div.pl-row",
      h("button.pl-main", { role: "radio", "aria-checked": String(on), "aria-label": p.name, onclick: (ev) => {
        ev.currentTarget.setAttribute("aria-checked", "true");
        setTimeout(() => { sh.close(); if (!on) pickPlace(ctx, p.id); }, 150);
      } },
        h("span.radio" + (on ? ".on" : "")),
        h("span.pl-txt", h("span.pl-name", p.name, newChip(plan, p)), placeLine(plan, p))),
      h("button.ib", { "aria-label": `Edit ${p.name}`, onclick: () => { sh.close(); ctx.go(`#/places/${encodeURIComponent(p.id)}?from=${from}`); } }, icon("edit")));
  });
  const places = ctx.state.places;
  let preset = null;
  if (!places.some((p) => PL.isNone(plan, p))) preset = h("button.btn.sec", { onclick: () => { sh.close(); addPreset(ctx, "none"); } }, eqIcon("bodyweight"), "No equipment");
  else if (!places.some((p) => PL.isAll(plan, p))) preset = h("button.btn.sec", { onclick: () => { sh.close(); addPreset(ctx, "full"); } }, eqIcon("barbell"), "Full gym");
  const add = h("button.btn.sec", { "aria-label": "New place", onclick: () => { sh.close(); ctx.go(`#/places/new?from=${from}`); } }, icon("plus"), "New place");
  sh = sheet({ title: "Where are you?", body: [h("div.group", rows)], footer: preset ? [preset, add] : [add], footerRow: !!preset });
  return sh;
}

// ---------- screens ----------
export function render(ctx, [id]) {
  if (!ctx.plan) return { redirect: "#/settings" };
  return id ? editor(ctx, id) : list(ctx);
}

function list(ctx) {
  const plan = ctx.plan;
  const bar = ctx.topbar({ left: { icon: "back", label: "Back", onclick: () => ctx.go("#/settings") }, title: "Places" });
  const rows = byUse(ctx).map((p) => {
    const on = p.id === ctx.state.currentPlaceId;
    return h("a.row.pl-lrow", { href: `#/places/${encodeURIComponent(p.id)}?from=places`, "aria-label": `${p.name}${on ? ", current" : ""}` },
      h("span.pl-txt", h("span.pl-name", p.name, newChip(plan, p)), placeLine(plan, p)),
      on ? h("span", { style: { color: "var(--accent)", display: "flex" } }, icon("check")) : null,
      h("span.chev", icon("chevron")));
  });
  const content = h("div.screen.stack",
    h("div.group", rows),
    h("button.btn.sec", { "aria-label": "New place", onclick: () => ctx.go("#/places/new?from=places") }, icon("plus"), "New place"),
    ctx.state.places.some((p) => PL.isNone(plan, p)) ? null
      : h("button.btn.ghost", { onclick: () => addPreset(ctx, "none", false) }, "Add No equipment"));
  return { nodes: [bar, content], tab: "today" };
}

const BACK = { today: "#/today", plan: "#/plan", places: "#/places", workout: "#/workout", settings: "#/places" };

function editor(ctx, id) {
  const plan = ctx.plan;
  const ui = ctx.ui;
  const isNew = id === "new";
  const existing = isNew ? null : placeById(ctx.state, id);
  if (!isNew && !existing) return { redirect: "#/places" };
  const from = (ctx.route.query && ctx.route.query.from) || "places";
  const back = BACK[from] || "#/places";
  const all = PL.itemIds(plan);
  if (!ui.draft || ui.draft.key !== id) {
    const ticked = isNew ? [] : PL.tickedIds(plan, existing);
    ui.draft = { key: id, name: isNew ? "" : existing.name, ticked: new Set(ticked), orig: { name: isNew ? "" : existing.name, ticked: ticked.slice().sort().join(",") } };
  }
  const d = ui.draft;
  const dirty = () => d.name !== d.orig.name || [...d.ticked].sort().join(",") !== d.orig.ticked;
  const leave = () => { ui.draft = null; ctx.go(back); };
  const draftPlace = () => ({ ...(existing || { overrides: {} }), ticked: [...d.ticked], seen: all });

  const unseen = existing ? PL.unseen(plan, existing) : [];
  const items = (plan.equipmentItems || []);
  const rowFor = (it) => {
    if (it.alwaysPresent) {
      return h("div.eq-row.fixed", { role: "checkbox", "aria-checked": "true", "aria-disabled": "true", "aria-label": `${it.name}, always available` },
        itemIcon(plan, it.id, { size: 24 }), h("span.main", it.name), h("span.box.on.dim", icon("check")));
    }
    const on = d.ticked.has(it.id);
    return h("button.eq-row", { role: "checkbox", "aria-checked": String(on), "aria-label": it.name, onclick: () => {
      if (d.ticked.has(it.id)) d.ticked.delete(it.id); else d.ticked.add(it.id);
      repaint();
    } }, itemIcon(plan, it.id, { size: 24 }), h("span.main", it.name), h("span.box" + (on ? ".on" : ""), on ? icon("check") : null));
  };
  const sections = [];
  if (unseen.length) sections.push(h("div.caption.section-cap", "NEW"), h("div.group", items.filter((i) => unseen.includes(i.id)).map(rowFor)));
  const rest = items.filter((i) => !unseen.includes(i.id));
  const groups = [...new Set(rest.map((i) => i.group || ""))];
  for (const g of groups) {
    if (g) sections.push(h("div.caption.section-cap", g.replace(/-/g, " ").toUpperCase()));
    sections.push(h("div.group", rest.filter((i) => (i.group || "") === g).map(rowFor)));
  }

  const nameInput = h("input.textin", { type: "text", maxlength: String(PL.NAME_MAX), placeholder: "Home, hotel, work gym…", "aria-label": "Name", autocomplete: "off", value: d.name });
  const nameErr = h("div.cap.err-cap");
  const save = h("button.btn.pri", { onclick: () => doSave() }, "Save");
  const fitBox = h("div.fitline");
  const listBox = h("div", sections);

  function paintFoot() {
    const prob = PL.nameProblem(ctx.state.places, d.name, existing ? existing.id : null);
    save.disabled = !!prob;
    nameErr.textContent = prob === "duplicate" ? `You already have ${d.name.trim()}.` : "";
    const pos = position(plan, ctx.state.sessions);
    const f = PL.fitSummary(plan, draftPlace(), rotationFor(plan, pos.week));
    fitBox.replaceChildren(h("span", { role: "img", "aria-label": `${f.planned} of ${f.total} exercises as planned, ${f.swapped} swapped, ${f.noFit} with no fit` },
      metaRow([{ icon: "check", text: `${f.planned}/${f.total}` }, { icon: "swap", text: String(f.swapped) },
        f.noFit ? { node: h("span.warn-i", icon("alert")), text: String(f.noFit) } : null])));
  }
  function repaint() {
    const fresh = [];
    if (unseen.length) fresh.push(h("div.caption.section-cap", "NEW"), h("div.group", items.filter((i) => unseen.includes(i.id)).map(rowFor)));
    for (const g of groups) {
      if (g) fresh.push(h("div.caption.section-cap", g.replace(/-/g, " ").toUpperCase()));
      fresh.push(h("div.group", rest.filter((i) => (i.group || "") === g).map(rowFor)));
    }
    listBox.replaceChildren(...fresh);
    paintFoot();
  }
  nameInput.addEventListener("input", () => { d.name = nameInput.value; paintFoot(); });

  function doSave() {
    if (PL.nameProblem(ctx.state.places, d.name, existing ? existing.id : null)) return;
    const name = d.name.trim();
    const now = new Date().toISOString();
    const p = existing ? { ...existing, name, ticked: [...d.ticked], seen: all, updatedAt: now } : PL.newPlace({ name, ticked: [...d.ticked], seen: all });
    ctx.commit((st) => putPlace(st, p));
    ui.draft = null;
    if (isNew && from !== "places" && from !== "settings") pickPlace(ctx, p.id, `Saved ${name}`); // made from the place sheet: current (D-010)
    else {
      const a = activeSession(ctx.state);
      if (existing && a && a.placeId === p.id) ctx.commit((st) => putSession(st, applyPlace(plan, a, p)));
      toast(`Saved ${name}`);
    }
    ctx.go(back);
  }
  function del() {
    dialog({ title: `Delete ${existing.name}?`, body: "Your workouts there stay in History.", buttons: [
      { label: "Delete", kind: "danger", onclick: () => {
        const wasCurrent = ctx.state.currentPlaceId === existing.id;
        ctx.commit((st) => removePlace(st, existing.id));
        ui.draft = null;
        toast(wasCurrent ? `At ${currentPlace(ctx.state).name}` : `Deleted ${existing.name}`);
        ctx.go(back === "#/workout" ? "#/workout" : "#/places");
      } },
      { label: "Cancel", kind: "sec" },
    ] });
  }

  const bar = ctx.topbar({ left: { icon: "back", label: "Back", onclick: () => {
    if (!dirty()) return leave();
    dialog({ title: "Discard changes?", buttons: [{ label: "Discard", kind: "danger", onclick: leave }, { label: "Keep editing", kind: "sec" }] });
  } }, title: isNew ? "New place" : existing.name });
  const content = h("div.screen.stack.editor-screen",
    h("div", h("div.caption", { style: { marginBottom: "var(--sp-1)" } }, "NAME"), nameInput, nameErr),
    h("div.btn-pair", h("button.btn.ghost.inline", { onclick: () => { all.forEach((x) => d.ticked.add(x)); repaint(); } }, "Tick all"),
      h("button.btn.ghost.inline", { onclick: () => { d.ticked.clear(); repaint(); } }, "Clear")),
    listBox,
    existing && ctx.state.places.length > 1 ? h("button.btn.danger", { style: { marginTop: "var(--sp-6)" }, onclick: del }, "Delete place") : null);
  const foot = h("div.fixed-cta.fixed-col.editor-foot", { style: { bottom: "calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 12px)" } }, fitBox, save);
  paintFoot();
  return { nodes: [bar, content, foot], tab: "today" };
}
