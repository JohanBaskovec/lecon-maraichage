/**
 * Pure agronomy calculation & formatting helpers shared across pages and tested with `node --test`.
 */

export const MONTHS_SHORT = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

export const MONTHS_FULL = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

export function norm(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function shiftMonths(months, shift) {
  if (!Array.isArray(months)) return [];
  if (!shift) return months.slice();
  return Array.from(
    new Set(
      months.map((m) => {
        const next = (((Number(m) - 1 + shift) % 12) + 12) % 12 + 1;
        return next;
      })
    )
  );
}

/**
 * Agronomically realistic seasonal shift:
 * - Spring / early-summer window (Feb–Jun, months 2..6) shifts by `springShift` (clamped 1..7)
 * - Autumn window (Sep–Nov, months 9..11) shifts by `autumnShift` (clamped 8..12)
 * - Peak summer (7, 8) and mid-winter (12, 1) stay anchored unless spring/autumn extends into them.
 */
export function shiftCropMonths(months, springShift = 0, autumnShift = 0) {
  if (!Array.isArray(months)) return [];
  if (!springShift && !autumnShift) return months.slice();
  const mapMonth = (m) => {
    if (m >= 2 && m <= 6) return Math.max(1, Math.min(7, m + springShift));
    if (m >= 9 && m <= 11) return Math.max(8, Math.min(12, m + autumnShift));
    return m;
  };
  const orig = new Set(months.map(Number).filter((m) => m >= 1 && m <= 12));
  const out = new Set();
  for (const m of orig) {
    const a = mapMonth(m);
    out.add(a);
    const next = (m % 12) + 1;
    if (orig.has(next)) {
      const b = mapMonth(next);
      const dist = (b - a + 12) % 12;
      if (dist > 1 && dist <= 3) {
        for (let k = 1; k < dist; k++) {
          out.add(((a - 1 + k) % 12) + 1);
        }
      }
    }
  }
  return Array.from(out).sort((a, b) => a - b);
}

export function computeBedStats(bedsRaw, lengthRaw, crop) {
  const beds = Math.max(1, Math.min(50, Number(bedsRaw) || 4));
  const len = Math.max(1, Math.min(50, Number(lengthRaw) || 4));
  const bedArea = 0.8 * len;
  const totalArea = beds * bedArea;

  // 0.7 cm ≈ 7 L/m² (~4 kg/m²/an : entretien sobre), 2 cm = 20 L/m² (~12 kg/m² : création / An 1 gourmands). 1 brouette ≈ 60 L.
  const compostMaintL = Math.round(totalArea * 7);
  const compostMaintB = compostMaintL / 60;
  const compostCreateL = Math.round(totalArea * 20);
  const compostCreateB = compostCreateL / 60;

  // Summer water: ~12 L/m²/week mulched vs ~25 L/m²/week bare soil.
  const waterMulch = Math.round(totalArea * 12);
  const waterBare = Math.round(totalArea * 25);
  const waterSaved = Math.max(0, waterBare - waterMulch);

  const density = Number(crop?.plants_per_m2) || 4;
  const perBed = Math.max(1, Math.round(bedArea * density));
  const totalPlants = perBed * beds;

  return {
    beds,
    len,
    bedArea,
    totalArea,
    compostMaintL,
    compostMaintB,
    compostCreateL,
    compostCreateB,
    waterMulch,
    waterBare,
    waterSaved,
    perBed,
    totalPlants,
  };
}

export function computeStarterShoppingList(bedsRaw, lengthRaw, soilType = "", climateZone = "tempere") {
  const beds = Math.max(1, Math.min(50, Number(bedsRaw) || 4));
  const len = Math.max(1, Math.min(50, Number(lengthRaw) || 4));
  const bedArea = 0.8 * len;
  const totalArea = beds * bedArea;

  // 10 L/m² (~1 cm / ~6 kg/m²) en moyenne en année 1 (15 L/m² fractionnés en sol sableux pauvre)
  const compostL = Math.round(totalArea * (soilType === "sableux" ? 15 : 10));
  const compostWheelbarrows = Math.max(1, Math.round(compostL / 60));
  const mulchBales = Math.max(1, Math.ceil(totalArea / 6)); // ~1 petite botte de paille/foin (15 kg) couvre ~6 m² à 10 cm
  const p17Beds = Math.min(beds, 2);
  const p17Meters = Math.ceil((len + 1) * p17Beds);
  const netMeters = Math.ceil(len + 1);
  const hoopsCount = Math.max(4, (Math.ceil(len / 1.2) + 1) * p17Beds);

  const items = [
    {
      label: "Compost végétal bien mûr",
      qty: `${compostL} L (≈ ${compostWheelbarrows} brouette${compostWheelbarrows > 1 ? "s" : ""})`,
      note:
        soilType === "sableux"
          ? "Fractionné en 2–3 petits apports dans la saison (sol sableux filtrant)"
          : "0,5 à 1 cm en entretien annuel (jusqu'à 2 cm en création / année 1 sur planches gourmandes)",
    },
    {
      label: "Paillage vivant (paille bio ou foin)",
      qty: `${mulchBales} botte${mulchBales > 1 ? "s" : ""} (couverture 8–10 cm)`,
      note:
        climateZone === "mediterraneen"
          ? "Prévoyez 10–12 cm en climat méditerranéen pour couper l'évaporation"
          : "Protège le sol de la battance et divise les arrosages par deux",
    },
    {
      label: "Voile de forçage P17 (largeur 2 m) + arceaux",
      qty: `${p17Meters} m de voile · ${hoopsCount} arceaux`,
      note:
        climateZone === "continental"
          ? "Indispensable en climat continental pour sécuriser printemps et automne"
          : "Protège semis précoces et mâche d'hiver (+1 à +2 °C ; +2 à +3 °C en double épaisseur)",
    },
    {
      label: "Filet anti-insectes maille 0,8 mm (largeur 2 m)",
      qty: `${netMeters} m (1 planche complète)`,
      note: "Protection 100 % bio pour carottes, radis, choux et poireaux",
    },
    {
      label: "Kit de 8 sachets bio reproductibles « année 1 »",
      qty: "Radis, laitue, haricot vert, carotte, betterave, épinard, mâche, petit pois",
      note: "Complétez avec 2–4 plants bio de tomates, 2 courgettes et 1 bordure de fraisiers/aromatiques",
    },
  ];

  return { totalArea, items };
}

export function computeNextSrsInterval(prevStreak, correct) {
  if (!correct) {
    return { status: "review", streak: 0, days: 1 };
  }
  const streak = Math.min(10, (Number(prevStreak) || 0) + 1);
  const days = streak === 1 ? 3 : streak === 2 ? 7 : streak === 3 ? 14 : 21;
  return { status: "mastered", streak, days };
}

export function csvEscape(value) {
  const str = String(value ?? "");
  if (/[",\r\n;]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function formatGardenLogsCsv(logs, cropMap = {}) {
  const header = ["Date", "Planche", "Action", "Culture", "Observation"];
  const rows = (Array.isArray(logs) ? logs : []).map((l) => [
    l.log_date || "",
    Number(l.bed_number) > 0 ? `Planche ${l.bed_number}` : "Général",
    l.action_kind || "observation",
    (l.crop_slug && cropMap[l.crop_slug]?.name) || l.crop_slug || "",
    l.note || "",
  ]);
  return [header, ...rows].map((row) => row.map(csvEscape).join(";")).join("\r\n");
}

/**
 * Rainwater harvesting & summer autonomy sizing helper (Ch. 10.3).
 * `roofAreaM2` is the projected horizontal roof footprint (surface projetée au sol).
 * Yield coefficient defaults to 0.85 for pitched tile/metal roofs.
 */
export function computeRainwaterTank({
  roofAreaM2 = 30,
  annualRainMm = 650,
  summerShare = 0.2,
  beds = 4,
  bedLengthM = 4,
  mulched = true,
  tankLiters = 1000,
  runoffCoeff = 0.85,
} = {}) {
  const roof = Math.max(4, Math.min(300, Number(roofAreaM2) || 30));
  const rain = Math.max(200, Math.min(2000, Number(annualRainMm) || 650));
  const bedCount = Math.max(1, Math.min(40, Number(beds) || 4));
  const bedLen = Math.max(1, Math.min(30, Number(bedLengthM) || 4));
  const tank = Math.max(200, Math.min(15000, Number(tankLiters) || 1000));

  const share = Math.max(0.05, Math.min(0.6, Number(summerShare) || 0.2));
  const gardenAreaM2 = Number((bedCount * bedLen * 0.8).toFixed(1));
  const annualCollectL = Math.round(roof * rain * runoffCoeff);
  const summerCollectL = Math.round(annualCollectL * share);
  const offSeasonCollectL = Math.max(0, annualCollectL - summerCollectL);
  const effectiveTankL = Math.min(tank, offSeasonCollectL);
  const tankOversized = tank > offSeasonCollectL;
  // Cap usable summer rain capture by tank buffer (~4 refill cycles over 12 summer weeks) to account for storm overflow
  const usableSummerCollectL = Math.min(summerCollectL, tank * 4);

  // Mulched living soil ~12 L/m²/wk vs bare soil ~25 L/m²/wk in peak summer
  const weeklyNeedL = Math.round(gardenAreaM2 * (mulched ? 12 : 25));
  const summerNeed12WeeksL = weeklyNeedL * 12;

  const autonomyWeeks = weeklyNeedL > 0 ? Number((effectiveTankL / weeklyNeedL).toFixed(1)) : 0;
  const rawRecommendedTankL = Math.max(
    300,
    Math.ceil((weeklyNeedL * 5) / 250) * 250 // 5 weeks of dry-spell buffer rounded up to 250 L steps
  );
  const maxFillableTankL =
    offSeasonCollectL > 0 ? Math.max(200, Math.floor(offSeasonCollectL / 100) * 100) : 300;
  const recommendedTankL = Math.min(rawRecommendedTankL, maxFillableTankL);
  const roofLimited = maxFillableTankL < rawRecommendedTankL;
  const coveragePct =
    summerNeed12WeeksL > 0
      ? Math.min(100, Math.round(((effectiveTankL + usableSummerCollectL) / summerNeed12WeeksL) * 100))
      : 100;

  return {
    roof,
    rain,
    gardenAreaM2,
    annualCollectL,
    summerCollectL,
    usableSummerCollectL,
    offSeasonCollectL,
    effectiveTankL,
    tankOversized,
    weeklyNeedL,
    summerNeed12WeeksL,
    tank,
    autonomyWeeks,
    rawRecommendedTankL,
    recommendedTankL,
    roofLimited,
    coveragePct,
  };
}

/**
 * Lactofermentation salt calculator (Ch. 10.4).
 * - mode "dry": 2% of vegetable weight in grams (20 g / kg)
 * - mode "brine": 4% of potable water volume in grams (40 g / L, yielding ~2% at equilibrium with vegetables; pro method: 2% of total vegetables + water mass)
 */
export function computeBrineSalt(mode, amount) {
  const val = Math.max(0, Number(amount) || 0);
  if (mode === "brine") {
    const saltG = Math.round(val * 40);
    return {
      saltG,
      pct: 4,
      unitLabel: `${val} L d'eau potable`,
      note: "40 g de sel sans antiagglomérant par litre d'eau potable (saumure à 4 % ≈ 2 % à l'équilibre ; en pro : 2 % du poids total légumes + eau)",
    };
  }
  const saltG = Math.round((val * 2) / 100);
  return {
    saltG,
    pct: 2,
    unitLabel: `${val} g de légumes`,
    note: "2 % du poids des légumes râpés (20 g / kg, sel fin ou gris sans antiagglomérant)",
  };
}

/**
 * Balcony / terrace planter box volume, wet load (kg/m²), and 50/30/20 living substrate calculator (Ch. 14.3).
 * No clay-ball drainage layer (perched water table physics — Ch. 9.3 & 14.3): perforated bottom + geotextile only.
 */
export function computeBalconyBox({
  lengthCm = 100,
  widthCm = 45,
  depthCm = 40,
  wetKgPerL = 0.72,
} = {}) {
  const l = Math.max(20, Math.min(300, Number(lengthCm) || 100));
  const w = Math.max(15, Math.min(150, Number(widthCm) || 45));
  const d = Math.max(14, Math.min(80, Number(depthCm) || 40));
  const density = Math.max(0.35, Math.min(1.7, Number(wetKgPerL) || 0.72));

  const exactAreaM2 = (l * w) / 10000;
  const areaM2 = Number(exactAreaM2.toFixed(2));
  const drainageCm = 0; // No clay-ball layer: perforated bottom + geotextile only
  const soilDepthCm = Math.max(10, d - 3); // 3 cm watering rim at top
  const soilLiters = Math.round((l * w * soilDepthCm) / 1000);
  const drainageLiters = 0;
  // Tare weight scales with both bottom + 4 side walls (~8 kg/m² for wood/composite planter panels)
  const wallAreaM2 = (2 * (l + w) * d) / 10000;
  const boxTareKg = Math.round((exactAreaM2 + wallAreaM2) * 8);
  const wetWeightKg = Math.round(boxTareKg + soilLiters * density);
  const loadKgM2 = Math.round(wetWeightKg / Math.max(0.02, exactAreaM2));

  const perliteL = Math.max(1, Math.round(soilLiters * 0.2));
  const compostL = Math.max(1, Math.round(soilLiters * 0.3));
  const terreauL = Math.max(1, soilLiters - compostL - perliteL);

  return {
    areaM2,
    soilLiters,
    drainageCm,
    drainageLiters,
    boxTareKg,
    wetWeightKg,
    loadKgM2,
    overBalconyLimit: loadKgM2 > 350,
    terreauL,
    compostL,
    perliteL,
  };
}

/**
 * Technical drip (T-Tape) & micro-sprinkler hydraulic runtime calculator (Ch. 16.2).
 * Reference crop coefficient Kc = 1.0 (full canopy; seedbeds under micro-sprinklers typically need Kc ≈ 0.5).
 * Under full canopy, organic mulch reduces total ETc by ~20% (FAO-56 dual-Kc model).
 */
export function computeIrrigationMinutes({
  isSprinkler = false,
  lhPerM = 5.0,
  sprinklerMmPerH = 12.0,
  linesPerBed = 3,
  bedLengthM = 15,
  bedsOnZone = 4,
  etpMmDay = 5,
  daysBetween = 2,
  mulched = true,
  sourceFlowLh = 1800,
} = {}) {
  const len = Math.max(2, Number(bedLengthM) || 15);
  const beds = Math.max(1, Number(bedsOnZone) || 1);
  const rawTotalAreaM2 = len * 0.8 * beds;
  const totalAreaM2 = Number(rawTotalAreaM2.toFixed(1));
  // Overhead micro-sprinklers wet both the 0.8 m cultivated bed and the 0.4 m path (1.2 m total pitch)
  const rawWettedAreaM2 = isSprinkler ? len * 1.2 * beds : rawTotalAreaM2;
  const wettedAreaM2 = Number(rawWettedAreaM2.toFixed(1));
  const efficiency = isSprinkler ? 0.8 : 0.9;
  const mulchFactor = mulched && !isSprinkler ? 0.8 : 1.0;
  const rawNetTargetMm = etpMmDay * daysBetween * mulchFactor;
  const rawTargetMm = rawNetTargetMm / efficiency;
  const netTargetMm = Number(rawNetTargetMm.toFixed(1));
  const targetMm = Number(rawTargetMm.toFixed(1));

  let rawMmPerHour;
  let zoneFlowLh;
  if (isSprinkler) {
    rawMmPerHour = Number(sprinklerMmPerH) || 12;
    zoneFlowLh = Math.round(rawWettedAreaM2 * rawMmPerHour);
  } else {
    const lhPerLinearM = (Number(lhPerM) || 5) * Math.max(1, Number(linesPerBed) || 2);
    rawMmPerHour = lhPerLinearM / 0.8;
    zoneFlowLh = Math.round(lhPerLinearM * len * beds);
  }
  const mmPerHour = Number(rawMmPerHour.toFixed(1));

  const minutes = Math.max(1, Math.round((rawTargetMm / Math.max(0.5, rawMmPerHour)) * 60));
  const usableFlowLh = Math.round((Number(sourceFlowLh) || 1500) * 0.8);
  const flowOk = zoneFlowLh <= usableFlowLh;
  const totalLiters = Math.round((zoneFlowLh * minutes) / 60);

  return {
    totalAreaM2,
    wettedAreaM2,
    efficiency,
    netTargetMm,
    targetMm,
    mmPerHour,
    zoneFlowLh,
    usableFlowLh,
    flowOk,
    minutes,
    totalLiters,
  };
}

/**
 * Organic NPK balance helper (g/m², where 10 g/m² = 100 kg/ha) (Ch. 16.4).
 * Mature compost ITAB/COMIFER Year-1 available estimates (~10-12% N mineralization):
 *   0.8 g N/kg, 2.5 g P₂O₅/kg available, 6.0 g K₂O/kg.
 * Horn/feather meal (~13% N, ~75-80% Year-1 availability): 0.10 g N/g.
 * Cover crops fix N₂ but only recycle existing soil K (no net K creation).
 */
export function computeOrganicNpkBalance({
  targetN = 18,
  targetP = 6.5,
  targetK = 26,
  moPct = 4,
  coverCrop = true,
  compostKgM2 = 3,
  hornGM2 = 20,
  kaliGM2 = 15,
} = {}) {
  const soilN = moPct * 1.9; // N mineralization from soil organic matter (~19 kg N/ha per % MO)
  const soilP = 2.0; // base living-soil mineral P₂O₅ supply (g/m²)
  const soilK = 6.5; // base living-soil mineral K₂O supply (g/m²)

  const totalN = Number((soilN + (coverCrop ? 5.5 : 0) + compostKgM2 * 0.8 + hornGM2 * 0.1).toFixed(1));
  const totalP = Number((soilP + compostKgM2 * 2.5).toFixed(1));
  const totalK = Number((soilK + compostKgM2 * 6.0 + kaliGM2 * 0.3).toFixed(1));

  const pctN = Math.round((totalN / Math.max(1, targetN)) * 100);
  const pctP = Math.round((totalP / Math.max(1, targetP)) * 100);
  const pctK = Math.round((totalK / Math.max(1, targetK)) * 100);

  return {
    totalN,
    totalP,
    totalK,
    pctN,
    pctP,
    pctK,
    pOverload: pctP > 165,
  };
}

function icsEscape(str) {
  return String(str || "")
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replace(/\r?\n/g, "\\n");
}

/**
 * Generates a RFC 5545 .ics calendar file containing 12 monthly climate-adapted
 * garden reminders (1st of each month) for the selected climate zone.
 */
export function buildCalendarIcs(months, crops, climate, year = new Date().getFullYear()) {
  const cl = climate || { id: "tempere", label: "Climat tempéré", spring_shift_months: 0, autumn_shift_months: 0 };
  const springShift = Number(cl.spring_shift_months) || 0;
  const autumnShift = Number(cl.autumn_shift_months) || 0;
  const stamp = `${year}0101T080000Z`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Atelier du Sol Vivant//Agenda Potager//FR",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${icsEscape(`Potager bio — ${cl.label}`)}`,
  ];

  for (const m of Array.isArray(months) ? months : []) {
    const num = Number(m.number) || 1;
    const mm = String(num).padStart(2, "0");
    const dtStart = `${year}${mm}01`;
    const dtEnd = `${year}${mm}02`;

    const toSow = [];
    const toPlant = [];
    const toHarvest = [];
    for (const c of Array.isArray(crops) ? crops : []) {
      if (shiftCropMonths(c.sow_months || [], springShift, autumnShift).includes(num)) toSow.push(c.name);
      if (shiftCropMonths(c.plant_months || [], springShift, autumnShift).includes(num)) toPlant.push(c.name);
      if (shiftCropMonths(c.harvest_months || [], springShift, autumnShift).includes(num)) toHarvest.push(c.name);
    }

    const descParts = [
      m.summary || "",
      "",
      "Gestes prioritaires :",
      ...(Array.isArray(m.tasks) ? m.tasks.map((t) => `- ${t}`) : []),
    ];
    if (toSow.length) descParts.push("", `À semer : ${toSow.join(", ")}`);
    if (toPlant.length) descParts.push(`À planter : ${toPlant.join(", ")}`);
    if (toHarvest.length) descParts.push(`À récolter : ${toHarvest.join(", ")}`);

    lines.push(
      "BEGIN:VEVENT",
      `UID:atelier-sol-vivant-${cl.id}-${year}-${mm}@maraichage.johanbaskovec.fr`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${icsEscape(`Potager (${m.name}) : ${m.headline || "Gestes du mois"}`)}`,
      `DESCRIPTION:${icsEscape(descParts.join("\n"))}`,
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR", "");
  return lines.join("\r\n");
}

/**
 * Pure 4-year crop rotation analyzer used by the interactive visual plot planner in `/carnet`.
 * Families follow the classic 4-year market-garden rotation:
 * - "gourmands" (Solanacées / Cucurbitacées)
 * - "racines" (Apiacées / Amaryllidacées (Allioïdées))
 * - "feuilles" (Brassicacées / Astéracées / Amaranthacées)
 * - "legumineuses" (Fabacées & engrais verts)
 * - "vivaces" (bordure permanente hors rotation)
 */
export const DEFAULT_ROTATION_CYCLE = ["gourmands", "racines", "feuilles", "legumineuses"];

export const ROTATION_GROUPS = [
  { id: "gourmands", label: "Fruits gourmands (Solanacées / Cucurbitacées)", short: "Fruits / Solanacées", color: "#c95d3c", examples: "Tomate, courgette, courge, aubergine, poivron, melon" },
  { id: "racines", label: "Racines & Bulbes (Apiacées / Amaryllidacées — Allioïdées)", short: "Racines & Bulbes", color: "#c58b2a", examples: "Carotte, panais, céleri-rave, fenouil, poireau, oignon, ail, échalote" },
  { id: "feuilles", label: "Feuilles & Choux (Brassicacées / Astéracées / Amaranthacées)", short: "Feuilles & Choux", color: "#3d7a4a", examples: "Choux, radis, navet, laitues, épinards, blettes, betterave, chicorées, mâche" },
  { id: "legumineuses", label: "Légumineuses & Engrais verts (Fabacées)", short: "Légumineuses", color: "#4e6fa8", examples: "Haricot, petit pois, fève, pois chiche, trèfle, vesce" },
  { id: "vivaces", label: "Vivaces permanentes (hors rotation)", short: "Vivaces fixes", color: "#7a5b8d", examples: "Asperge, artichaut, fraisier, rhubarbe, aromatiques" },
];

export function buildDefaultRotationGrid(bedCount = 4) {
  const n = Math.max(1, Math.min(20, Number(bedCount) || 4));
  const grid = [];
  for (let b = 0; b < n; b++) {
    const row = [];
    for (let y = 0; y < 4; y++) {
      row.push(DEFAULT_ROTATION_CYCLE[(b + y) % 4]);
    }
    grid.push(row);
  }
  return grid;
}

export function analyzeRotationPlan(grid) {
  const warnings = [];
  let totalChecks = 0;
  let cleanTransitions = 0;
  const rows = Array.isArray(grid) ? grid : [];

  const SENSITIVE_GROUPS = [
    { id: "gourmands", label: "Solanacées/Cucurbitacées" },
    { id: "feuilles", label: "Brassicacées/Feuilles (hernie du chou)" },
    { id: "racines", label: "Allioïdées/Apiacées (pourriture blanche/mouche)" },
    { id: "legumineuses", label: "Fabacées/Légumineuses (pourriture racinaire Aphanomyces/Fusarium)" },
  ];

  rows.forEach((years, bedIdx) => {
    if (!Array.isArray(years)) return;
    const bedNum = bedIdx + 1;

    // If bed is designated permanent perennials all 4 years, no rotation conflict
    const isAllVivaces = years.length === 4 && years.every((g) => g === "vivaces");
    if (isAllVivaces) return;

    const consecutiveErrorGroups = new Set();

    for (let y = 0; y < years.length; y++) {
      const cur = years[y];
      if (!cur) continue;

      if (cur === "vivaces" && !isAllVivaces) {
        warnings.push({
          bed: bedNum,
          year: y + 1,
          severity: "warn",
          message: `Planche ${bedNum} (An ${y + 1}) : les vivaces s'installent sur une planche permanente dédiée sur les 4 ans, hors rotation annuelle.`,
        });
      }

      if (y > 0 && years[y - 1]) {
        totalChecks += 1;
        const prev = years[y - 1];
        if (prev === cur && cur !== "vivaces") {
          consecutiveErrorGroups.add(cur);
          const grpLabel = ROTATION_GROUPS.find((g) => g.id === cur)?.short || cur;
          warnings.push({
            bed: bedNum,
            year: y + 1,
            severity: "error",
            message: `Planche ${bedNum} (An ${y} → An ${y + 1}) : répétition immédiate du même groupe (${grpLabel}) — risque accru de maladies telluriques et d'épuisement ciblé.`,
          });
        } else {
          cleanTransitions += 1;
        }
      }
    }

    // Circular wrap-around check (An 4 → An 1 of next cycle)
    if (years.length === 4 && years[0] && years[3]) {
      totalChecks += 1;
      if (years[0] === years[3] && years[0] !== "vivaces") {
        consecutiveErrorGroups.add(years[0]);
        const grpLabel = ROTATION_GROUPS.find((g) => g.id === years[0])?.short || years[0];
        warnings.push({
          bed: bedNum,
          year: 4,
          severity: "error",
          message: `Planche ${bedNum} (An 4 → An 1 suivant) : bouclage immédiat du même groupe (${grpLabel}) entre la fin et le début du cycle.`,
        });
      } else {
        cleanTransitions += 1;
      }
    }

    // Check 3–4 year return interval for disease-sensitive families (Solanaceae/Cucurbits, Brassicaceae, Allioideae/Apiaceae)
    for (const grp of SENSITIVE_GROUPS) {
      if (consecutiveErrorGroups.has(grp.id)) continue;
      const hitYears = years
        .map((g, i) => (g === grp.id ? i + 1 : null))
        .filter((v) => v !== null);
      if (hitYears.length > 1) {
        warnings.push({
          bed: bedNum,
          year: hitYears[1],
          severity: "warn",
          message: `Planche ${bedNum} (An ${hitYears.join(" & An ")}) : retour des ${grp.label} en moins de 3 ans sur un cycle de 4 ans (visez 3 à 4 ans d'écart).`,
        });
      }
    }
  });

  const scorePct =
    totalChecks === 0
      ? 100
      : Math.max(
          0,
          Math.round(
            (cleanTransitions / totalChecks) * 100 -
              warnings.filter((w) => w.severity === "warn").length * 8
          )
        );

  return {
    ok: warnings.length === 0,
    scorePct,
    warnings,
  };
}

