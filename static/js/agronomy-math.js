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
 * - Autumn / late-summer window (Aug–Nov, months 8..11) shifts by `autumnShift` (clamped 7..12)
 * - Mid-summer (7) and mid-winter (12, 1) stay anchored unless spring/autumn extends into them.
 */
export function shiftCropMonths(months, springShift = 0, autumnShift = 0) {
  if (!Array.isArray(months)) return [];
  if (!springShift && !autumnShift) return months.slice();
  const out = new Set();
  for (const raw of months) {
    const m = Number(raw);
    if (m >= 2 && m <= 6) {
      out.add(Math.max(1, Math.min(7, m + springShift)));
    } else if (m >= 8 && m <= 11) {
      out.add(Math.max(7, Math.min(12, m + autumnShift)));
    } else if (m >= 1 && m <= 12) {
      out.add(m);
    }
  }
  return Array.from(out).sort((a, b) => a - b);
}

export function computeBedStats(bedsRaw, lengthRaw, crop) {
  const beds = Math.max(1, Math.min(50, Number(bedsRaw) || 4));
  const len = Math.max(1, Math.min(50, Number(lengthRaw) || 4));
  const bedArea = 0.8 * len;
  const totalArea = beds * bedArea;

  // 2 cm = 20 L/m² (entretien courant), 4 cm = 40 L/m² (cultures gourmandes). 1 brouette ≈ 60 L.
  const compost2L = Math.round(totalArea * 20);
  const compost2B = compost2L / 60;
  const compost4L = Math.round(totalArea * 40);
  const compost4B = compost4L / 60;

  // Summer water: ~12 L/m²/week mulched vs ~25 L/m²/week bare soil.
  const waterMulch = Math.round(totalArea * 12);
  const waterBare = Math.round(totalArea * 25);
  const waterSaved = Math.max(0, waterBare - waterMulch);

  const density = Number(crop?.plants_per_m2) || 4;
  const perBed = Math.max(1, Math.round(bedArea * density));
  const totalPlants = Math.max(1, Math.round(totalArea * density));

  return {
    beds,
    len,
    bedArea,
    totalArea,
    compost2L,
    compost2B,
    compost4L,
    compost4B,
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

  const compostL = Math.round(totalArea * (soilType === "sableux" ? 35 : 30));
  const compostWheelbarrows = Math.max(1, Math.round(compostL / 60));
  const mulchBales = Math.max(1, Math.ceil(totalArea / 6)); // ~1 petite botte de paille/foin (15 kg) couvre ~6 m² à 10 cm
  const p17Meters = Math.ceil(len * Math.min(beds, 2) + 1);
  const netMeters = Math.ceil(len + 1);
  const hoopsCount = Math.max(4, Math.ceil(len / 1.2) + 1);

  const items = [
    {
      label: "Compost végétal bien mûr",
      qty: `${compostL} L (≈ ${compostWheelbarrows} brouette${compostWheelbarrows > 1 ? "s" : ""})`,
      note:
        soilType === "sableux"
          ? "Fractionné en 2–3 apports dans la saison (sol sableux filtrant)"
          : "2 cm en entretien courant, 4 cm sur les planches gourmandes",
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
          : "Protège semis précoces et mâche d'hiver (+2 à +3 °C)",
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

  const gardenAreaM2 = Number((bedCount * bedLen * 0.8).toFixed(1));
  const annualCollectL = Math.round(roof * rain * runoffCoeff);
  const summerCollectL = Math.round(annualCollectL * summerShare);

  // Mulched living soil ~12 L/m²/wk vs bare soil ~25 L/m²/wk in peak summer
  const weeklyNeedL = Math.round(gardenAreaM2 * (mulched ? 12 : 25));
  const summerNeed12WeeksL = weeklyNeedL * 12;

  const autonomyWeeks = weeklyNeedL > 0 ? Number((tank / weeklyNeedL).toFixed(1)) : 0;
  const recommendedTankL = Math.max(
    300,
    Math.ceil((weeklyNeedL * 5) / 250) * 250 // 5 weeks of dry-spell buffer rounded up to 250 L steps
  );
  const coveragePct =
    summerNeed12WeeksL > 0
      ? Math.min(100, Math.round(((tank + summerCollectL) / summerNeed12WeeksL) * 100))
      : 100;

  return {
    roof,
    rain,
    gardenAreaM2,
    annualCollectL,
    summerCollectL,
    weeklyNeedL,
    summerNeed12WeeksL,
    tank,
    autonomyWeeks,
    recommendedTankL,
    coveragePct,
  };
}

/**
 * Lactofermentation salt calculator (Ch. 10.4).
 * - mode "dry": 2% of vegetable weight in grams (20 g / kg)
 * - mode "brine": 3% of water volume in grams (30 g / L)
 */
export function computeBrineSalt(mode, amount) {
  const val = Math.max(0, Number(amount) || 0);
  if (mode === "brine") {
    const saltG = Math.round(val * 30);
    return { saltG, pct: 3, unitLabel: `${val} L d'eau`, note: "30 g de sel non iodé par litre d'eau (saumure à 3 %)" };
  }
  const saltG = Math.round((val * 2) / 100);
  return { saltG, pct: 2, unitLabel: `${val} g de légumes`, note: "2 % du poids des légumes râpés (20 g / kg)" };
}

