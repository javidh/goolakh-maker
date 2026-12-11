// Display rules (ui/logic-for-ui.md units/durations, ui/README.md copy voice, ui/components.md stepper).
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/js/format.js";

// D-008: weights are stored in lb (the plan's unit); kg is a display option.
test("lb is shown as logged; kg = lb x 0.45359237 rounded to 0.25; typed kg round-trips", () => {
  assert.equal(F.toDisplay(45, "lb"), 45);
  assert.equal(F.toDisplay(47.5, "lb"), 47.5);
  assert.equal(F.toDisplay(45, "kg"), 20.5); // 20.41 -> 20.5
  assert.equal(F.toDisplay(26.5, "kg"), 12);
  const lb = F.fromDisplay(42.5, "kg");
  assert.ok(Math.abs(lb - 42.5 / 0.45359237) < 1e-9, "stored at full precision");
  assert.equal(F.toDisplay(lb, "kg"), 42.5);
  assert.equal(F.fromDisplay(95, "lb"), 95);
  assert.equal(F.fmtWeight(95, "lb"), "95 lb");
  assert.equal(F.fmtWeight(lb, "kg"), "42.5 kg");
  assert.equal(F.fmtWeight(null, "lb"), "BW");
  assert.equal(F.defaultUnits, "lb");
});

test("stepper steps: 5 lb (2.5 lb barbell); kg mode 2.5 kg (1.25 kg barbell); typed weights round", () => {
  assert.equal(F.weightStep("dumbbell", "lb"), 5);
  assert.equal(F.weightStep("machine", "lb"), 5);
  assert.equal(F.weightStep("barbell", "lb"), 2.5);
  assert.equal(F.weightStep("dumbbell", "kg"), 2.5);
  assert.equal(F.weightStep("barbell", "kg"), 1.25);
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

// components.md "Set summary" (D-014): one line per entry for the done list and the Exercise list sheet.
test("setSummary: same weight/reps, rep range, differing weights, bodyweight, time, kg", () => {
  const S = (sets) => ({ sets: sets.map(([weight, reps, seconds = null]) => ({ weight, reps, seconds })) });
  assert.equal(F.setSummary(S([[35, 10], [35, 10], [35, 10]]), "lb"), "3 × 10 @ 35 lb");
  assert.equal(F.setSummary(S([[35, 10]]), "lb"), "1 × 10 @ 35 lb");
  assert.equal(F.setSummary(S([[35, 10], [35, 8], [35, 9]]), "lb"), "3 × 8–10 @ 35 lb");
  assert.equal(F.setSummary(S([[35, 10], [40, 8], [40, 6]]), "lb"), "3 sets · top 40 lb × 8");
  assert.equal(F.setSummary(S([[null, 12], [null, 12], [null, 12]]), "lb"), "3 × 12");
  assert.equal(F.setSummary(S([[0, 10], [null, 12], [0, 11]]), "lb"), "3 × 10–12", "0 = no added load");
  assert.equal(F.setSummary(S([[null, 10], [10, 8]]), "lb"), "2 sets · top 10 lb × 8", "added load counts as a weight");
  assert.equal(F.setSummary(S([[null, null, 40], [null, null, 40]]), "lb"), "2 × 40 s");
  assert.equal(F.setSummary(S([[null, null, 30], [null, null, 40]]), "lb"), "2 × 30–40 s");
  assert.equal(F.setSummary(S([[45, 10], [45, 10]]), "kg"), "2 × 10 @ 20.5 kg");
  assert.equal(F.setSummary(S([]), "lb"), "");
});

test("setSummaryLabel spells it out for VoiceOver", () => {
  const S = (sets) => ({ sets: sets.map(([weight, reps, seconds = null]) => ({ weight, reps, seconds })) });
  assert.equal(F.setSummaryLabel(S([[35, 10], [35, 8], [35, 9]]), "lb"), "3 sets, 8 to 10 reps at 35 pounds");
  assert.equal(F.setSummaryLabel(S([[35, 10]]), "lb"), "1 set, 10 reps at 35 pounds");
  assert.equal(F.setSummaryLabel(S([[35, 10], [40, 8]]), "lb"), "2 sets, top set 40 pounds for 8 reps");
  assert.equal(F.setSummaryLabel(S([[null, null, 30], [null, null, 40]]), "lb"), "2 sets, 30 to 40 seconds");
  assert.equal(F.setSummaryLabel(S([[45, 10]]), "kg"), "1 set, 10 reps at 20.5 kilograms");
});
