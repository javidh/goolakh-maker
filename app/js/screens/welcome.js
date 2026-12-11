// First run (ui/first-run.md): Welcome, then the iPhone "install first" screen in a Safari tab, then the warm-up.
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { segmented, brandMark, metaRow } from "../ui/components.js";
import { isIOS, isStandalone } from "../ui/device.js";
import { withSettings, putSession, currentPlace } from "../store.js";
import { newSession } from "../log.js";
import { nextWorkoutId, position } from "../schedule.js";

export function startWorkout(ctx) {
  const plan = ctx.plan;
  const s = newSession(plan, nextWorkoutId(plan, ctx.state.sessions), { week: position(plan, ctx.state.sessions).week, place: currentPlace(ctx.state) });
  ctx.commit((st) => putSession(st, s));
  ctx.go("#/workout");
}

export function render(ctx) {
  if (ctx.state.settings && !ctx.ui.install) return { redirect: "#/today" };
  const plan = ctx.plan;
  const ui = ctx.ui;
  ui.units ||= "lb"; // US default (D-008)
  const bar = ctx.topbar({ bare: true });

  if (ui.install) {
    return { nodes: [bar, h("div.screen.welcome", h("div.stack.grow",
      h("h1.h1", "Put it on your Home Screen"),
      h("p.t2", "It opens full screen and works without signal."),
      h("ol.stack", { style: { listStyle: "none", padding: 0 } },
        h("li.row", h("span.num", "1"), icon("share"), "Tap Share"),
        h("li.row", h("span.num", "2"), icon("plus"), "Add to Home Screen"),
        h("li.row", h("span.num", "3"), h("span", { style: { width: "24px" } }), "Open it from your Home Screen")),
      h("div.notice.warn", icon("alert"), h("span.grow", "Safari and the Home Screen app keep separate data. Log in one only."))),
    h("div.bottom.stack",
      ui.installDone ? h("p.title", "Now open Goolakh Maker from your Home Screen.")
        : h("button.btn.sec", { onclick: () => { ui.installDone = true; ctx.render(); } }, "Done, I'll open it there"),
      h("button.btn.ghost", { onclick: () => { ui.install = false; startWorkout(ctx); } }, "Keep going in Safari")))] };
  }

  const first = plan.workouts.find((w) => w.id === nextWorkoutId(plan, []));
  return { nodes: [bar, h("div.screen.welcome",
    h("div.stack.grow",
      h("h1.h1", { style: { marginTop: "var(--sp-6)" } }, brandMark()),
      h("p.title.t2", { style: { fontWeight: "var(--fw-regular)" } }, "Every set you log is a brick. Let's build."),
      h("div.card.stack",
        h("div.title", plan.program.name),
        metaRow([{ icon: "today", text: `${plan.program.daysPerWeek}/wk`, label: `${plan.program.daysPerWeek} days a week` },
          { icon: "clock", text: `${plan.program.weeks} wk`, label: `${plan.program.weeks} weeks` }])),
      h("div", h("div.cap.t2", { style: { marginBottom: "var(--sp-1)" } }, "Show weights in"),
        segmented("units", [["lb", "lb"], ["kg", "kg"]], ui.units, (v) => { ui.units = v; }))),
    h("div.bottom.stack",
      h("button.btn.pri.big", { onclick: () => start(ctx) }, `Start ${first.name}`),
      h("p.cap.t3", { style: { textAlign: "center" } }, "Your data stays on this phone. Back it up in Settings.")))] };
}

async function start(ctx) {
  const ui = ctx.ui;
  const ios = isIOS() && !isStandalone();
  if (ios) ui.install = true;
  ctx.commit((s) => withSettings(s, { units: ui.units, createdAt: new Date().toISOString(), installHintShown: ios }));
  ctx.requestPersist().catch(() => {});
  if (!ios) startWorkout(ctx);
}
