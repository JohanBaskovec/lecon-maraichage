import assert from "node:assert/strict";
import test from "node:test";
import {
  computeBedStats,
  computeBrineSalt,
  computeNextSrsInterval,
  computeRainwaterTank,
  computeStarterShoppingList,
  formatGardenLogsCsv,
  norm,
  shiftCropMonths,
  shiftMonths,
} from "../../static/js/agronomy-math.js";

test("norm strips French diacritics and lowercases cleanly", () => {
  assert.equal(norm("Épinard & Oïdium — Fraîcheur"), "epinard & oidium — fraicheur");
});

test("shiftMonths wraps around 12-month boundary without duplicates", () => {
  assert.deepEqual(shiftMonths([1, 2, 12], -1), [12, 1, 11]);
  assert.deepEqual(shiftMonths([11, 12], 1), [12, 1]);
  assert.deepEqual(shiftMonths([3, 4], 0), [3, 4]);
});

test("shiftCropMonths shifts spring and autumn independently for continental and mediterranean climates", () => {
  // Continental (+1 spring, -1 autumn): delays spring sowings [3,4] -> [4,5] AND advances autumn [8,9] -> [7,8]
  assert.deepEqual(shiftCropMonths([3, 4, 8, 9], 1, -1), [4, 5, 7, 8]);
  // Mediterranean (-1 spring, +1 autumn): advances spring [3,4] -> [2,3] AND extends autumn [8,9] -> [9,10]
  assert.deepEqual(shiftCropMonths([3, 4, 8, 9], -1, 1), [2, 3, 9, 10]);
  // Tempere (0, 0): unchanged
  assert.deepEqual(shiftCropMonths([3, 4, 8, 9], 0, 0), [3, 4, 8, 9]);
});

test("computeBedStats computes accurate bed area, compost, water savings, and plant counts", () => {
  const stats = computeBedStats(4, 4, { plants_per_m2: 2 });
  assert.equal(stats.beds, 4);
  assert.equal(stats.len, 4);
  assert.ok(Math.abs(stats.bedArea - 3.2) < 1e-6);
  assert.ok(Math.abs(stats.totalArea - 12.8) < 1e-6);
  assert.equal(stats.compost2L, 256);
  assert.equal(stats.compost4L, 512);
  assert.equal(stats.waterMulch, 154);
  assert.equal(stats.waterBare, 320);
  assert.equal(stats.waterSaved, 166);
  assert.equal(stats.perBed, 6);
  assert.equal(stats.totalPlants, 26);
});

test("computeStarterShoppingList adapts quantities to soil type and climate", () => {
  const sandy = computeStarterShoppingList(4, 5, "sableux", "mediterraneen");
  const franc = computeStarterShoppingList(4, 5, "franc", "tempere");
  assert.equal(sandy.items.length, 5);
  assert.ok(sandy.items[0].note.includes("Fractionné"));
  assert.ok(sandy.items[1].note.includes("10–12 cm"));
  assert.notEqual(sandy.items[0].qty, franc.items[0].qty);
});

test("computeNextSrsInterval increases interval on streak and resets on failure", () => {
  assert.deepEqual(computeNextSrsInterval(0, true), { status: "mastered", streak: 1, days: 3 });
  assert.deepEqual(computeNextSrsInterval(1, true), { status: "mastered", streak: 2, days: 7 });
  assert.deepEqual(computeNextSrsInterval(2, true), { status: "mastered", streak: 3, days: 14 });
  assert.deepEqual(computeNextSrsInterval(3, true), { status: "mastered", streak: 4, days: 21 });
  assert.deepEqual(computeNextSrsInterval(3, false), { status: "review", streak: 0, days: 1 });
});

test("formatGardenLogsCsv generates semicolon CSV with proper quoting", () => {
  const csv = formatGardenLogsCsv(
    [
      {
        log_date: "2026-04-12",
        bed_number: 2,
        action_kind: "semis",
        crop_slug: "carotte",
        note: 'Semis "Touchon"; faux-semis OK',
      },
    ],
    { carotte: { name: "Carotte" } }
  );
  const lines = csv.split("\r\n");
  assert.equal(lines.length, 2);
  assert.equal(lines[0], "Date;Planche;Action;Culture;Observation");
  assert.equal(lines[1], '2026-04-12;Planche 2;semis;Carotte;"Semis ""Touchon""; faux-semis OK"');
});

test("computeRainwaterTank calculates harvestable roof volume and mulched autonomy accurately", () => {
  const res = computeRainwaterTank({
    roofAreaM2: 30,
    annualRainMm: 600,
    beds: 4,
    bedLengthM: 4,
    mulched: true,
    tankLiters: 1000,
  });
  assert.equal(res.annualCollectL, 15300);
  assert.equal(res.gardenAreaM2, 12.8);
  assert.equal(res.weeklyNeedL, 154);
  assert.equal(res.autonomyWeeks, 6.5);

  const bare = computeRainwaterTank({
    roofAreaM2: 30,
    annualRainMm: 600,
    beds: 4,
    bedLengthM: 4,
    mulched: false,
    tankLiters: 1000,
  });
  assert.equal(bare.weeklyNeedL, 320);
  assert.ok(res.autonomyWeeks > bare.autonomyWeeks * 1.9);
});

test("computeBrineSalt computes 2% dry-salting and 3% brine salt mass", () => {
  assert.equal(computeBrineSalt("dry", 1500).saltG, 30);
  assert.equal(computeBrineSalt("brine", 2).saltG, 60);
});

