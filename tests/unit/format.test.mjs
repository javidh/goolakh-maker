// Display rules (ui/logic-for-ui.md units/durations, ui/README.md copy voice, ui/components.md stepper).
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/js/format.js";

test("kg <-> lb: lb display rounds to 0.5; typed lb round-trips", () => {
  assert.equal(F.toDisplay(42.5, "kg"), 42.5);
  assert.equal(F.toDisplay(20, "lb"), 44);
  assert.equal(F.toDisplay(42.5, "lb"), 93.5);
  const kg = F.fromDisplay(95, "lb");
  assert.ok(Math.abs(kg - 95 / 2.20462) < 1e-12);
  assert.equal(F.toDisplay(kg, "lb"), 95);
  assert.equal(F.fmtWeight(42.5, "kg"), "42.5 kg");
  assert.equal(F.fmtWeight(40, "kg"), "40 kg");
  assert.equal(F.fmtWeight(null, "kg"), "BW");
});

test("steps and rounding of typed weights", () => {
  assert.equal(F.weightStep(2.5, "kg"), 2.5);
  assert.equal(F.weightStep(0, "kg"), 2.5);
  assert.equal(F.weightStep(2.5, "lb"), 5);
  assert.equal(F.weightStep(1.25, "lb"), 2.5);
  assert.equal(F.roundTyped(42.37, "kg"), 42.25);
  assert.equal(F.roundTyped(42.7, "lb"), 42.5);
  assert.equal(F.parseNumber("42,5"), 42.5);
  assert.equal(F.parseNumber("abc"), null);
  assert.equal(F.parseNumber(""), null);
});

test("ranges, sets x reps, clocks, durations, thousands", () => {
  assert.equal(F.fmtRange([8, 12]), "8–12");
  assert.equal(F.fmtSetsReps({ sets: 3, type: "reps", reps: [8, 12] }), "3 × 8–12");
  assert.equal(F.fmtSetsReps({ sets: 2, type: "time", reps: [20, 40] }), "2 × 20–40 s");
  assert.equal(F.fmtClock(72), "1:12");
  assert.equal(F.fmtClock(3725), "1:02:05");
  assert.equal(F.fmtClock(-3), "0:00");
  assert.equal(F.fmtMinSec(300), "5:00");
  assert.equal(F.fmtDuration(47 * 60000), "47 min");
  assert.equal(F.fmtDuration(65 * 60000), "1:05");
  assert.equal(F.fmtThousands(4320), "4,320");
  assert.equal(F.fmtThousands(4320.6), "4,321");
});

test("dates", () => {
  const d = new Date(2026, 11, 7, 18, 2);
  assert.equal(F.fmtDay(d), "Mon 7 Dec");
  assert.equal(F.fmtDayNum(d), "Mon 7");
  assert.equal(F.fmtDateLong(d), "Mon 7 Dec 2026");
  assert.equal(F.fmtShort(d), "7 Dec");
  assert.equal(F.fmtMonth(d), "DECEMBER 2026");
  assert.equal(F.fmtTime(d), "18:02");
});
