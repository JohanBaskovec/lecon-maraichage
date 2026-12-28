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
  // Continental (+1 spring, -1 autumn): delays spring sowings [3,4] -> [4,5] AND shifts autumn [9,10] -> [8,9]
  assert.deepEqual(shiftCropMonths([3, 4, 9, 10], 1, -1), [4, 5, 8, 9]);
  // Mediterranean (-1 spring, +1 autumn): advances spring [3,4] -> [2,3] AND extends autumn [9,10] -> [10,11]
  assert.deepEqual(shiftCropMonths([3, 4, 9, 10], -1, 1), [2, 3, 10, 11]);
  // Peak summer [6,7,8] keeps August intact in continental climate (never collapses to [7])
  assert.deepEqual(shiftCropMonths([6, 7, 8], 1, -1), [7, 8]);
  assert.deepEqual(shiftCropMonths([6, 7, 8], -1, 1), [5, 6, 7, 8]);
  assert.deepEqual(shiftCropMonths([7, 8], 1, -1), [7, 8]);
  // Tempere (0, 0): unchanged
  assert.deepEqual(shiftCropMonths([3, 4, 8, 9], 0, 0), [3, 4, 8, 9]);
});

test("shiftCropMonths preserves circular connectedness on Z12 without mid-season holes", () => {
  const climates = [
    ["oceanic", 0, 1],
    ["mediterranean", -1, 1],
    ["continental", 1, -1],
  ];
  const allYear = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  // Exact regression expectations across all 3 shifted climates
  assert.deepEqual(shiftCropMonths([7, 8, 9, 10], 0, 1), [7, 8, 9, 10, 11]);
  assert.deepEqual(shiftCropMonths([7, 8, 9, 10], -1, 1), [7, 8, 9, 10, 11]);
  assert.deepEqual(shiftCropMonths([7, 8, 9, 10], 1, -1), [7, 8, 9]);

  assert.deepEqual(shiftCropMonths([6, 7, 8, 9, 10], 0, 1), [6, 7, 8, 9, 10, 11]);
  assert.deepEqual(shiftCropMonths([6, 7, 8, 9, 10], -1, 1), [5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(shiftCropMonths([6, 7, 8, 9, 10], 1, -1), [7, 8, 9]);

  assert.deepEqual(shiftCropMonths([11, 12, 1, 2, 3], 0, 1), [1, 2, 3, 12]);
  assert.deepEqual(shiftCropMonths([11, 12, 1, 2, 3], -1, 1), [1, 2, 12]);
  assert.deepEqual(shiftCropMonths([11, 12, 1, 2, 3], 1, -1), [1, 2, 3, 4, 10, 11, 12]);

  for (const [, sp, au] of climates) {
    assert.deepEqual(shiftCropMonths(allYear, sp, au), allYear);
  }
});

test("computeBedStats computes accurate bed area, realistic compost doses, water savings, and consistent plant counts", () => {
  const stats = computeBedStats(4, 4, { plants_per_m2: 2 });
  assert.equal(stats.beds, 4);
  assert.equal(stats.len, 4);
  assert.ok(Math.abs(stats.bedArea - 3.2) < 1e-6);
  assert.ok(Math.abs(stats.totalArea - 12.8) < 1e-6);
  assert.equal(stats.compostMaintL, 90);
  assert.equal(stats.compostCreateL, 256);
  assert.equal(stats.waterMulch, 154);
  assert.equal(stats.waterBare, 320);
  assert.equal(stats.waterSaved, 166);
  assert.equal(stats.perBed, 6);
  assert.equal(stats.totalPlants, 24);
});

test("computeStarterShoppingList adapts quantities to soil type and climate", () => {
  const sandy = computeStarterShoppingList(4, 5, "sableux", "mediterraneen");
  const franc = computeStarterShoppingList(4, 5, "franc", "tempere");
  assert.equal(sandy.items.length, 5);
  assert.ok(sandy.items[0].note.includes("Fractionné"));
  assert.ok(sandy.items[1].note.includes("10–12 cm"));
  assert.notEqual(sandy.items[0].qty, franc.items[0].qty);
  // 2 beds of P17 for 5 m beds: (5 + 1) * 2 = 12 m cloth and (ceil(5/1.2) + 1) * 2 = 12 hoops
  assert.equal(franc.items[2].qty, "12 m de voile · 12 arceaux");
  assert.ok(franc.items[2].note.includes("+1 à +2 °C"));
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

test("computeRainwaterTank calculates harvestable roof volume, mass conservation, storm overflow cap, and mulched autonomy accurately", () => {
  const res = computeRainwaterTank({
    roofAreaM2: 30,
    annualRainMm: 600,
    beds: 4,
    bedLengthM: 4,
    mulched: true,
    tankLiters: 1000,
  });
  assert.equal(res.annualCollectL, 15300);
  assert.equal(res.offSeasonCollectL, 12240);
  assert.equal(res.effectiveTankL, 1000);
  assert.equal(res.tankOversized, false);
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

  // Oversized tank on small roof: enforce water mass conservation & cap recommendedTankL
  const oversized = computeRainwaterTank({
    roofAreaM2: 6,
    annualRainMm: 400,
    summerShare: 0.2,
    beds: 4,
    bedLengthM: 4,
    mulched: true,
    tankLiters: 5000,
  });
  assert.equal(oversized.annualCollectL, 2040);
  assert.equal(oversized.summerCollectL, 408);
  assert.equal(oversized.offSeasonCollectL, 1632);
  assert.equal(oversized.effectiveTankL, 1632);
  assert.equal(oversized.tankOversized, true);
  assert.equal(oversized.autonomyWeeks, Number((1632 / 154).toFixed(1)));
  assert.ok(oversized.recommendedTankL <= oversized.offSeasonCollectL);
  assert.equal(oversized.coveragePct, 100);

  // Tiny tank on huge roof: summer storm overflow caps usableSummerCollectL
  const tinyTank = computeRainwaterTank({
    roofAreaM2: 200,
    annualRainMm: 800,
    summerShare: 0.25,
    beds: 10,
    bedLengthM: 10,
    mulched: false,
    tankLiters: 300,
  });
  assert.equal(tinyTank.usableSummerCollectL, 1200);
  assert.ok(tinyTank.coveragePct < 20);
});

test("computeBrineSalt computes 2% dry-salting and 4% brine salt mass", () => {
  assert.equal(computeBrineSalt("dry", 1500).saltG, 30);
  assert.equal(computeBrineSalt("brine", 2).saltG, 80);
});


import {
  DEFAULT_ROTATION_CYCLE,
  ROTATION_GROUPS,
  analyzeRotationPlan,
  buildCalendarIcs,
  buildDefaultRotationGrid,
  computeBalconyBox,
  computeIrrigationMinutes,
  computeOrganicNpkBalance,
} from "../../static/js/agronomy-math.js";

test("computeBalconyBox calculates volume without clay-ball drainage, wall+floor tare, exact small-pot load, and 350 kg/m² Eurocode 1 limit", () => {
  const light = computeBalconyBox({ lengthCm: 100, widthCm: 45, depthCm: 40, wetKgPerL: 0.72 });
  assert.equal(light.areaM2, 0.45);
  assert.equal(light.drainageLiters, 0);
  assert.equal(light.overBalconyLimit, false);
  assert.equal(light.terreauL + light.compostL + light.perliteL, light.soilLiters);

  const heavySoil = computeBalconyBox({ lengthCm: 100, widthCm: 50, depthCm: 50, wetKgPerL: 1.55 });
  assert.equal(heavySoil.overBalconyLimit, true);
  assert.ok(heavySoil.loadKgM2 > 350);

  // Small deep pot (20x20x50 cm) must divide by actual 0.04 m² footprint, not clamped 0.08 m²
  const smallDeepPot = computeBalconyBox({ lengthCm: 20, widthCm: 20, depthCm: 50, wetKgPerL: 1.0 });
  assert.ok(smallDeepPot.loadKgM2 > 500);

  // Minimum pot (20x15x14 cm -> 3 L) must still conserve total substrate volume
  const minPot = computeBalconyBox({ lengthCm: 20, widthCm: 15, depthCm: 14, wetKgPerL: 0.72 });
  assert.equal(minPot.terreauL + minPot.compostL + minPot.perliteL, minPot.soilLiters);
});

test("computeIrrigationMinutes computes exact T-Tape and micro-sprinkler runtimes without premature rounding", () => {
  // 3 lines * 5 L/h/m = 15 L/h per linear m -> 18.75 mm/h on 0.8 m bed.
  // Net 10 mm / 0.90 drip efficiency = 11.11 mm gross -> round(35.56) = 36 min.
  // 4 beds of 15 m -> 4 * 15 * 15 = 900 L/h <= 1440 L/h (80% of 1800).
  const ok = computeIrrigationMinutes({
    isSprinkler: false,
    lhPerM: 5.0,
    linesPerBed: 3,
    bedLengthM: 15,
    bedsOnZone: 4,
    etpMmDay: 5,
    daysBetween: 2,
    mulched: false,
    sourceFlowLh: 1800,
  });
  assert.equal(ok.netTargetMm, 10);
  assert.equal(ok.targetMm, 11.1);
  assert.equal(ok.mmPerHour, 18.8);
  assert.equal(ok.wettedAreaM2, 48);
  assert.equal(ok.zoneFlowLh, 900);
  assert.equal(ok.usableFlowLh, 1440);
  assert.equal(ok.flowOk, true);
  assert.equal(ok.minutes, 36);
  assert.equal(ok.totalLiters, 540);

  // Micro-sprinkler wets bed + 0.4 m path (1.2 m pitch -> 72 m² vs 48 m² beds), efficiency 0.80
  const sprinkler = computeIrrigationMinutes({
    isSprinkler: true,
    sprinklerMmPerH: 12.0,
    bedLengthM: 15,
    bedsOnZone: 4,
    etpMmDay: 5,
    daysBetween: 2,
    sourceFlowLh: 1800,
  });
  assert.equal(sprinkler.totalAreaM2, 48);
  assert.equal(sprinkler.wettedAreaM2, 72);
  assert.equal(sprinkler.targetMm, 12.5);
  assert.equal(sprinkler.zoneFlowLh, 864);
  assert.equal(sprinkler.minutes, 63);
  assert.equal(sprinkler.totalLiters, 907);

  const overloaded = computeIrrigationMinutes({
    isSprinkler: false,
    lhPerM: 5.0,
    linesPerBed: 3,
    bedLengthM: 15,
    bedsOnZone: 10,
    sourceFlowLh: 1200,
  });
  assert.equal(overloaded.flowOk, false);
});

test("computeOrganicNpkBalance uses 5-15% Year-1 compost N mineralization, no coverK creation, and flags P overload", () => {
  const balanced = computeOrganicNpkBalance({
    targetN: 18,
    targetP: 6.5,
    targetK: 26,
    moPct: 4,
    coverCrop: true,
    compostKgM2: 3,
    hornGM2: 20,
    kaliGM2: 15,
  });
  assert.equal(balanced.pOverload, false);
  assert.ok(balanced.pctN >= 95 && balanced.pctN <= 115);
  assert.ok(balanced.pctP >= 100 && balanced.pctP <= 155);
  assert.ok(balanced.pctK >= 95 && balanced.pctK <= 120);

  // Legumes with zero compost & zero horn must not be falsely forced to add compost
  const legumeZero = computeOrganicNpkBalance({
    targetN: 2,
    targetP: 3.0,
    targetK: 8,
    moPct: 4,
    coverCrop: false,
    compostKgM2: 0,
    hornGM2: 0,
    kaliGM2: 0,
  });
  assert.ok(legumeZero.pctP >= 65);
  assert.ok(legumeZero.pctK >= 80);

  // Cover crops recycle K rather than creating net K
  const noCover = computeOrganicNpkBalance({
    targetN: 18,
    targetP: 6.5,
    targetK: 26,
    moPct: 4,
    coverCrop: false,
    compostKgM2: 3,
    hornGM2: 20,
    kaliGM2: 15,
  });
  assert.equal(noCover.totalK, balanced.totalK);

  const compostHeavy = computeOrganicNpkBalance({
    targetN: 18,
    targetP: 6.5,
    targetK: 26,
    moPct: 4,
    coverCrop: false,
    compostKgM2: 6,
    hornGM2: 0,
    kaliGM2: 0,
  });
  assert.equal(compostHeavy.pOverload, true);
  assert.ok(compostHeavy.pctP > 200);
});

test("buildCalendarIcs generates valid RFC 5545 VCALENDAR with climate-adapted monthly VEVENTs", () => {
  const ics = buildCalendarIcs(
    [{ number: 3, name: "Mars", headline: "Semis de printemps", summary: "La terre se réchauffe.", tasks: ["Semer radis, carottes"] }],
    [{ name: "Carotte", sow_months: [3], plant_months: [], harvest_months: [7] }],
    { id: "tempere", label: "Climat tempéré", spring_shift_months: 0, autumn_shift_months: 0 },
    2026
  );
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(ics.includes("BEGIN:VEVENT\r\n"));
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20260301\r\n"));
  assert.ok(ics.includes("À semer : Carotte"));
  assert.ok(ics.includes("Semer radis\\, carottes"));
  assert.ok(ics.trimEnd().endsWith("END:VCALENDAR"));
});

test("buildDefaultRotationGrid and analyzeRotationPlan validate clean 4-year rotations, wrap-around An 4->1, and Brassicaceae/Allioideae return", () => {
  const clean = buildDefaultRotationGrid(4);
  assert.equal(clean.length, 4);
  assert.deepEqual(clean[0], DEFAULT_ROTATION_CYCLE);
  assert.deepEqual(
    ROTATION_GROUPS.slice(0, 4).map((g) => g.id),
    ["gourmands", "racines", "feuilles", "legumineuses"]
  );
  const resClean = analyzeRotationPlan(clean);
  assert.equal(resClean.ok, true);
  assert.equal(resClean.scorePct, 100);
  assert.equal(resClean.warnings.length, 0);

  // Repeat Solanacées/gourmands back-to-back -> must flag error and lower score
  const bad = [
    ["gourmands", "gourmands", "racines", "legumineuses"],
    ["vivaces", "vivaces", "vivaces", "vivaces"], // permanent perennial bed -> OK!
  ];
  const resBad = analyzeRotationPlan(bad);
  assert.equal(resBad.ok, false);
  assert.ok(resBad.warnings.some((w) => w.severity === "error" && w.bed === 1));
  assert.equal(resBad.warnings.some((w) => w.bed === 2), false);
  assert.ok(resBad.scorePct < 100);

  // Circular wrap-around An 4 -> An 1 repeat -> must flag error!
  const wrapBad = [["gourmands", "racines", "feuilles", "gourmands"]];
  const resWrap = analyzeRotationPlan(wrapBad);
  assert.equal(resWrap.ok, false);
  assert.ok(resWrap.warnings.some((w) => w.severity === "error" && w.year === 4));

  // Brassicaceae ("feuilles") returning every 2 years -> must warn!
  const brassicaFast = [["feuilles", "racines", "feuilles", "legumineuses"]];
  const resBrassica = analyzeRotationPlan(brassicaFast);
  assert.equal(resBrassica.ok, false);
  assert.ok(resBrassica.warnings.some((w) => w.severity === "warn"));
});

test("short glossary queries match whole words and rank the glossary entry first", async () => {
  const { searchResultRank, textMatchesQuery } = await import("../../static/js/lexicon-query.js");

  assert.equal(textMatchesQuery("l'eau du sol", "eau"), true);
  assert.equal(textMatchesQuery("les eaux de pluie", "eaux"), true);
  assert.equal(textMatchesQuery("terreau fin et biseau", "eau"), false);
  assert.equal(textMatchesQuery("trois niveaux de biologie", "eau"), false);
  assert.equal(textMatchesQuery("plantes aromatiques sèches", "aromatiques"), true);

  const glossaryEau = {
    kind: "glossaire",
    title: "Eau (H₂O)",
    keywords: "eau Eau eaux Eaux",
  };
  const chapter = {
    kind: "chapitre",
    title: "Observer son terrain : soleil, eau, vent et microclimats",
    keywords: "eau",
  };
  assert.ok(searchResultRank(glossaryEau, "eau") < searchResultRank(chapter, "eau"));

  const glossaryAro = {
    kind: "glossaire",
    title: "Aromatique (plante aromatique)",
    keywords: "aromatique aromatiques plante aromatique",
  };
  const chapterAro = {
    kind: "chapitre",
    title: "Petits fruits, aromatiques et légumes vivaces",
    keywords: "aromatiques",
  };
  assert.ok(searchResultRank(glossaryAro, "aromatiques") < searchResultRank(chapterAro, "aromatiques"));
});

