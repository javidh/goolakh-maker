// Progress: exercise list and per-exercise chart of the best set (ui/progress.md). Inline SVG, no library.
import { h, clear } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { segmented, emptyState } from "../ui/components.js";
import { progressRows, exerciseSeries, allTimeBest, sessionPRs } from "../stats.js";
import { exerciseById } from "../plan.js";
import { fmtWeight, fmtDay, fmtShort, toDisplay, fmtNum, weightStep } from "../format.js";

const SVGNS = "http://www.w3.org/2000/svg";
const svg = (tag, attrs = {}) => { const e = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

export function bestText(best, units) {
  if (best.seconds !== undefined) return `${best.seconds} s`;
  if (best.weight) return `${fmtWeight(best.weight, units)} × ${best.reps}`;
  return `${best.reps} reps`;
}
const headline = (best, units) => (best.seconds !== undefined ? `${best.seconds} s` : best.weight ? fmtWeight(best.weight, units) : `${best.reps} reps`);

export function render(ctx, [id]) {
  return id ? detail(ctx, id) : list(ctx);
}

function list(ctx) {
  const units = ctx.units;
  const rows = progressRows(ctx.state.sessions);
  const bar = ctx.topbar({ title: "Progress", titleHidden: true });
  const trendIcon = (t) => (t === "up" ? h("span", { style: { color: "var(--success)", display: "flex" } }, icon("up", "sm"))
    : t === "flat" ? h("span.t3", { style: { display: "flex" } }, icon("flat", "sm")) : t === "down" ? h("span.t3", { style: { display: "flex" } }, icon("dn", "sm")) : null);
  const body = rows.length ? h("div.group", { style: { marginTop: "var(--sp-4)" } }, rows.map((r) => {
    const top = allTimeBest(ctx.state.sessions, r.exerciseId);
    return h("a.row", { href: `#/progress/${encodeURIComponent(r.exerciseId)}`, "data-testid": "progress-row" },
      h("div.main", h("div", ctx.exerciseName(r.exerciseId)), h("div.sub", `${r.sessions} session${r.sessions === 1 ? "" : "s"} · PR ${bestText(top.best, units)}`)),
      h("span.val.num", headline(r.best, units)), trendIcon(r.trend), h("span.chev", icon("chevron")));
  })) : emptyState("progress", "Nothing to chart yet", "Log a workout and your lifts show up here.");
  return { nodes: [bar, h("div.screen", h("h1.h1", { "data-large-title": "1" }, "Progress"), body)], tab: "progress" };
}

function detail(ctx, id) {
  const units = ctx.units;
  const ui = ctx.ui;
  const series = exerciseSeries(ctx.state.sessions, id);
  if (!series.length) return { redirect: "#/progress" };
  const name = ctx.exerciseName(id);
  const ex = ctx.plan && exerciseById(ctx.plan, id);
  const top = allTimeBest(ctx.state.sessions, id);
  const kind = top.best.seconds !== undefined ? "time" : series.some((r) => r.best.weight) ? "weight" : "reps";
  const span = Date.parse(series[series.length - 1].at) - Date.parse(series[0].at);
  ui.range ||= {};
  const range = ui.range[id] || (span < 90 * 86400000 ? "all" : "3m");
  const cutoff = range === "3m" ? Date.now() - 91 * 86400000 : 0;
  const vis = series.filter((r) => Date.parse(r.at) >= cutoff);
  const prSessions = new Set(ctx.state.sessions.filter((s) => s.endedAt && sessionPRs(ctx.state.sessions, s).some((p) => p.exerciseId === id)).map((s) => s.id));
  const yOf = (r) => (kind === "time" ? r.best.seconds : kind === "weight" ? toDisplay(r.best.weight || 0, units) : r.best.reps);
  const label = kind === "time" ? "Longest hold, s" : kind === "weight" ? `Heaviest set, ${units}` : "Most reps";

  const card = h("div.chart-card");
  drawChart(card, vis, { yOf, prSessions, step: kind === "weight" ? weightStep(ex ? ex.increment : 2.5, units) : 1, tipText: (r) => `${fmtDay(r.at)} · ${bestText(r.best, units)}` });

  const content = h("div.screen.stack",
    h("h1.h1", name),
    h("p", { style: { color: "var(--pr)", display: "flex", gap: "var(--sp-2)", alignItems: "center" } }, icon("trophy"), `Best: ${bestText(top.best, units)} · ${fmtDay(top.at)}`),
    h("p.cap.t2", label),
    segmented(`range-${id}`, [["3m", "3 months"], ["all", "All"]], range, (v) => { ui.range[id] = v; ctx.render(); }),
    card,
    h("p.cap.t3", vis.length === 1 ? "One down. Log more to see a line." : "Tap a point to see the set."),
    h("div.caption", { style: { marginTop: "var(--sp-4)" } }, "SESSIONS"),
    h("div.group", [...series].reverse().map((r) => h("a.row", { href: `#/history/${encodeURIComponent(r.sessionId)}`, style: { minHeight: "52px" } },
      h("span.num", { style: { width: "96px" } }, fmtDay(r.at)),
      h("span.main.num.t2", r.sets.every((x) => x.reps === null) ? r.sets.map((x) => `${x.seconds} s`).join(", ")
        : `${r.best.weight ? fmtWeight(r.best.weight, units) + " × " : ""}${r.sets.map((x) => x.reps).join(", ")}`),
      prSessions.has(r.sessionId) ? h("span.chip.pr", icon("trophy"), "PR") : null))));

  const bar = ctx.topbar({ left: { icon: "back", label: "Back", onclick: () => ctx.go("#/progress") }, title: name });
  return { nodes: [bar, content], tab: "progress" };
}

function drawChart(card, rows, { yOf, prSessions, step, tipText }) {
  const W = 320, H = 200, L = 36, R = 12, T = 12, B = 24;
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, "data-chart": "1", preserveAspectRatio: "none", role: "img", "aria-label": "Best set per session" });
  const xs = rows.map((r) => Date.parse(r.at));
  const ys = rows.map(yOf);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = Math.max((y1 - y0) * 0.1, step);
  y0 = Math.max(0, Math.floor((y0 - pad) / step) * step);
  y1 = Math.ceil((y1 + pad) / step) * step;
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const px = (t) => (x1 === x0 ? (L + W - R) / 2 : L + ((t - x0) / (x1 - x0)) * (W - L - R));
  const py = (v) => T + (1 - (v - y0) / (y1 - y0 || 1)) * (H - T - B);
  for (let i = 0; i < 3; i++) {
    const v = y0 + ((y1 - y0) * i) / 2;
    s.append(svg("line", { x1: L, x2: W - R, y1: py(v), y2: py(v), stroke: "var(--chart-grid)", "stroke-width": 1, "vector-effect": "non-scaling-stroke" }));
    const t = svg("text", { x: L - 6, y: py(v) + 4, "text-anchor": "end", fill: "var(--text-3)", "font-size": 11 });
    t.textContent = fmtNum(Math.round(v * 10) / 10);
    s.append(t);
  }
  [x0, (x0 + x1) / 2, x1].filter((v, i, a) => x1 !== x0 || i === 0).forEach((t, i, a) => {
    const lab = svg("text", { x: px(t), y: H - 6, "text-anchor": a.length === 1 ? "middle" : i === 0 ? "start" : i === 2 ? "end" : "middle", fill: "var(--text-3)", "font-size": 11 });
    lab.textContent = fmtShort(new Date(t));
    s.append(lab);
  });
  if (rows.length > 1) {
    s.append(svg("polyline", { points: rows.map((r, i) => `${px(xs[i])},${py(ys[i])}`).join(" "), fill: "none", stroke: "var(--chart-line)", "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" }));
  }
  const tip = h("div.tip");
  tip.hidden = true;
  rows.forEach((r, i) => {
    const pr = prSessions.has(r.sessionId);
    const c = svg("circle", { cx: px(xs[i]), cy: py(ys[i]), r: pr ? 5 : 4, fill: pr ? "var(--pr)" : "var(--chart-line)", stroke: "var(--surface-1)", "stroke-width": 2, "data-point": "1" });
    const hit = svg("circle", { cx: px(xs[i]), cy: py(ys[i]), r: 16, fill: "transparent", style: "cursor:pointer" });
    const show = (ev) => {
      ev.stopPropagation();
      clear(tip).append(tipText(r));
      tip.hidden = false;
      const box = card.getBoundingClientRect(), pt = c.getBoundingClientRect();
      const tw = tip.offsetWidth;
      let left = pt.left - box.left + pt.width / 2 - tw / 2;
      left = Math.max(8, Math.min(left, box.width - tw - 8));
      tip.style.left = `${left}px`;
      tip.style.top = `${Math.max(4, pt.top - box.top - 34)}px`;
    };
    hit.addEventListener("click", show);
    hit.addEventListener("mouseenter", show);
    s.append(c, hit);
  });
  card.addEventListener("click", () => { tip.hidden = true; });
  card.append(s, tip);
}
