// Display formatting (ui/logic-for-ui.md units and durations; ui/README.md copy voice). Pure.
// Stored weights are kg. lb display = kg × 2.20462 rounded to 0.5; typed lb is stored at full precision.

export const LB = 2.20462;
const trim = (n) => String(Math.round(n * 100) / 100);

export function toDisplay(kg, units) {
  if (kg === null || kg === undefined) return null;
  return units === "lb" ? Math.round(kg * LB * 2) / 2 : Math.round(kg * 100) / 100;
}

export function fromDisplay(v, units) {
  return units === "lb" ? v / LB : v;
}

export const unitLabel = (units) => (units === "lb" ? "lb" : "kg");

export function fmtWeight(kg, units) {
  if (kg === null || kg === undefined) return "BW";
  return `${trim(toDisplay(kg, units))} ${unitLabel(units)}`;
}

export const fmtNum = (n) => trim(n);

/** Stepper step in display units (ui/components.md Stepper). */
export function weightStep(increment, units) {
  const inc = increment > 0 ? increment : 2.5;
  if (units === "lb") return inc <= 1.25 ? 2.5 : 5;
  return inc;
}

/** Typed weights round to 0.25 kg / 0.5 lb. */
export function roundTyped(v, units) {
  const q = units === "lb" ? 0.5 : 0.25;
  return Math.round(Math.round(v / q) * q * 100) / 100;
}

/** "42,5" or "42.5" -> 42.5; anything else -> null. */
export function parseNumber(s) {
  const t = String(s).trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return null;
  return Number(t);
}

export const fmtRange = ([a, b]) => (a === b ? `${a}` : `${a}–${b}`);

export function fmtSetsReps(slot) {
  return `${slot.sets} × ${fmtRange(slot.reps)}${slot.type === "time" ? " s" : ""}`;
}

const p2 = (n) => String(n).padStart(2, "0");

/** Seconds -> "m:ss", or "h:mm:ss" from an hour. Negative -> "0:00". */
export function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${p2(m)}:${p2(s % 60)}` : `${m}:${p2(s % 60)}`;
}

export const fmtMinSec = (sec) => fmtClock(sec);

/** Session duration: "47 min", or "h:mm" from an hour. */
export function fmtDuration(ms) {
  const min = Math.max(0, Math.round(ms / 60000));
  return min >= 60 ? `${Math.floor(min / 60)}:${p2(min % 60)}` : `${min} min`;
}

export const fmtThousands = (n) => Math.round(n).toLocaleString("en-US");

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
const D = (d) => (d instanceof Date ? d : new Date(d));

export const fmtDay = (d) => { d = D(d); return `${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`; };
export const fmtDayNum = (d) => { d = D(d); return `${DAYS[d.getDay()]} ${d.getDate()}`; };
export const fmtDateLong = (d) => `${fmtDay(d)} ${D(d).getFullYear()}`;
export const fmtShort = (d) => { d = D(d); return `${d.getDate()} ${MON[d.getMonth()]}`; };
export const fmtMonth = (d) => { d = D(d); return `${MONTH[d.getMonth()]} ${d.getFullYear()}`; };
export const fmtTime = (d) => { d = D(d); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
