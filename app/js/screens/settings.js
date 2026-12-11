// Settings (ui/settings.md): display, workout, your data (storage, backup, restore), about, reset.
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { segmented, toggleRow, dialog, sheet, toast } from "../ui/components.js";
import { canVibrate, isIOS, isStandalone } from "../ui/device.js";
import { emptyState as emptyAppState, withSettings, requestPersist } from "../store.js";
import { makeBackup, parseBackup } from "../backup.js";
import { sendBackup, readFileText } from "../backup-io.js";
import { completed } from "../schedule.js";
import { fmtDay, fmtDateLong } from "../format.js";
import { unseen } from "../places.js";

const DAY = 86400000;

export function render(ctx) {
  const st = ctx.settings;
  const ui = ctx.ui;
  const comp = completed(ctx.state.sessions);
  const bar = ctx.topbar({ left: { icon: "back", label: "Back", onclick: () => ctx.go("#/today") }, title: "Settings" });

  if (ui.persisted === undefined && navigator.storage && navigator.storage.persisted) {
    ui.persisted = null;
    navigator.storage.persisted().then((v) => { ui.persisted = v; ctx.render(); }).catch(() => {});
    if (navigator.storage.estimate) navigator.storage.estimate().then((e) => { ui.usage = e.usage; ctx.render(); }).catch(() => {});
  }
  let storageRow = null;
  if (navigator.storage && navigator.storage.persisted && ui.persisted !== null && ui.persisted !== undefined) {
    const ok = ui.persisted;
    storageRow = h("div.row", { style: { alignItems: "flex-start" } },
      h("span", { style: { color: ok ? "var(--success)" : "var(--warn)", display: "flex" } }, icon(ok ? "shield" : "alert")),
      h("div.main", h("div", "Storage"),
        h("div.sub", ok ? "Your browser won't clear this data on its own." : "Your browser may clear it if the phone runs low on space. Back up often."),
        ui.usage !== undefined ? h("div.sub.t3", `Using ${(ui.usage / 1048576).toFixed(1)} MB`) : null,
        !ok ? h("button.btn.ghost.inline", { style: { padding: 0 }, onclick: async () => {
          const r = await requestPersist();
          ui.persisted = r === "persisted";
          ctx.setSettings({ persist: r });
          toast(ui.persisted ? "Storage protected" : "Your browser said no. Keep backups.");
        } }, "Ask again") : null),
      h("span.val", ok ? "Protected" : "Not protected"));
  }
  const last = st.lastBackupAt ? Date.parse(st.lastBackupAt) : null;
  const overdue = comp.length >= 3 && (!last || Date.now() - last > 14 * DAY);
  const lastText = last ? (Date.now() - last < DAY ? "today" : `${Math.floor((Date.now() - last) / DAY)} days ago`) : "never";

  const file = h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) restore(ctx, f); } });

  const content = h("div.screen",
    h("div.caption.section-cap", "DISPLAY"),
    h("div.group",
      h("div.row", h("div.main", "Units"), segmented("units", [["lb", "lb"], ["kg", "kg"]], st.units || "lb", (v) => ctx.setSettings({ units: v }))),
      h("div.row", { style: { flexWrap: "wrap" } }, h("div.main", "Appearance"),
        segmented("theme", [["dark", "Dark"], ["light", "Light"], ["system", "System"]], st.theme || "dark", (v) => { ctx.setSettings({ theme: v }); setTimeout(() => window.goolakhApplyTheme(), 0); }))),
    h("div.caption.section-cap", "WORKOUT"),
    h("div.group",
      toggleRow({ title: "Rest timer sound", checked: st.sound !== false, onchange: (v) => ctx.setSettings({ sound: v }) }),
      canVibrate() ? toggleRow({ title: "Vibrate when rest ends", checked: st.vibrate !== false, onchange: (v) => ctx.setSettings({ vibrate: v }) })
        : toggleRow({ title: "Vibrate when rest ends", sub: "Not supported on this phone", checked: false, disabled: true, onchange: () => {} }),
      toggleRow({ title: "Keep screen awake", checked: st.wake !== false, onchange: (v) => ctx.setSettings({ wake: v }) })),
    h("div.caption.section-cap", "PLACES"),
    h("div.group", h("button.row", { "aria-label": `Places, ${ctx.state.places.length}`, onclick: () => ctx.go("#/places") },
      icon("place"), h("div.main", "Places"),
      ctx.plan && ctx.state.places.some((p) => unseen(ctx.plan, p).length) ? h("span.chip.warn", `${ctx.state.places.reduce((n, p) => n + (unseen(ctx.plan, p).length ? 1 : 0), 0)} new`) : null,
      h("span.val.num", String(ctx.state.places.length)), h("span.chev", icon("chevron")))),
    h("div.caption.section-cap", "YOUR DATA"),
    h("div.group",
      storageRow,
      h("div.row", h("div.main", "Last backup"), h("span.val", { style: overdue ? { color: "var(--warn)" } : {} }, lastText)),
      h("div.stack", { style: { padding: "var(--sp-3) var(--sp-4) var(--sp-4)" } },
        h("button.btn.pri", { onclick: () => backup(ctx) }, icon("share"), "Email backup"),
        h("button.btn.sec", { onclick: () => file.click() }, icon("upload"), "Restore from file"), file,
        isIOS() ? h("div.card.tight", { style: { background: "var(--surface-2)" } },
          h("p.small.t2", "On iPhone, Safari and the Home Screen app keep separate data. Use one. To move: Email backup here, then Restore from file in the other one."),
          h("p.small", { style: { marginTop: "var(--sp-2)" } }, "You're in: ", h("b", isStandalone() ? "Home Screen app" : "Safari tab"))) : null)),
    h("div.caption.section-cap", "ABOUT"),
    h("div.group",
      h("div.row", h("div.main", "Version"), h("span.val.num", ctx.version)),
      ctx.plan ? h("div.row", h("div.main", "Plan"), h("span.val", `${ctx.plan.program.name} v${ctx.plan.version}`)) : null,
      h("button.row", { onclick: () => ctx.openFeedback() }, h("div.main", "Send feedback"), h("span.chev", icon("chevron")))),
    h("div.caption.section-cap", "DANGER ZONE"),
    h("button.btn.danger", { onclick: () => reset(ctx) }, "Reset everything"));
  return { nodes: [bar, content], tab: "today" };
}

export async function backup(ctx) {
  const b = makeBackup(ctx.state, { appVersion: ctx.version });
  const d = new Date();
  const dateText = fmtDateLong(d).replace(/^\w+ /, "");
  const r = await sendBackup(b, { dateText, shareText: `Goolakh Maker backup from ${dateText}. Open the app, Settings, Restore from file.` });
  if (r === "cancelled") return r;
  ctx.setSettings({ lastBackupAt: new Date().toISOString() });
  if (r === "downloaded") toast("Backup saved to Downloads");
  return r;
}

async function restore(ctx, f) {
  const parsed = parseBackup(await readFileText(f));
  if (!parsed.ok) {
    dialog({ title: "That's not a Goolakh Maker backup.", body: "Pick a file named goolakh-backup-….json.", buttons: [{ label: "OK", kind: "sec" }] });
    return;
  }
  const c = parsed.counts;
  const nowN = completed(ctx.state.sessions).length;
  const inProgress = ctx.state.sessions.some((s) => !s.endedAt);
  const plural = (n) => `${n} workout${n === 1 ? "" : "s"}`;
  const sh = sheet({
    title: "Restore this backup?",
    body: [h("div.stack",
      h("p", `From ${parsed.exportedAt ? fmtDateLong(parsed.exportedAt).replace(/^\w+ /, "") : "an unknown date"} · ${plural(c.sessions)}${c.last ? ` · last on ${fmtDay(c.last)}` : ""}`),
      h("p.t2", `This replaces everything on this phone (${plural(nowN)} now).`),
      inProgress ? h("p.t2", "Your workout in progress will be lost.") : null)],
    footer: [
      h("button.btn.danger", { onclick: () => {
        sh.close();
        ctx.commit(parsed.data);
        toast(`Backup restored · ${plural(c.sessions)}`);
        ctx.go("#/today");
      } }, "Replace my data"),
      h("button.btn.ghost", { onclick: () => sh.close() }, "Cancel"),
    ],
  });
}

function reset(ctx) {
  const d = dialog({
    title: "Reset everything?",
    body: "Deletes all workouts, notes and settings on this phone. Email a backup first if you might want them.",
    buttons: [
      { label: "Email backup first", kind: "sec", onclick: () => { backup(ctx).finally(() => reset(ctx)); } },
      { label: "Delete everything", kind: "danger", onclick: () => { ctx.app.ui = {}; ctx.commit(emptyAppState()); ctx.go("#/welcome"); } },
      { label: "Cancel", kind: "sec" },
    ],
  });
  return d;
}
