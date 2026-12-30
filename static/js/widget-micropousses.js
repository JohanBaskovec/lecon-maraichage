import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-micropousses"]');

if (host) {
  const MODES = {
    tray1020: { label: "Plateau professionnel 1020 (50 × 25 cm)", unit: "plateau(x) 1020", scale: 1.0, isJar: false, subCost: 1.35 },
    home: { label: "Barquette maison (20 × 15 cm)", unit: "barquette(s)", scale: 0.24, isJar: false, subCost: 0.35 },
    jar: { label: "Bocal germoir 750 mL (eau seule)", unit: "bocal(aux)", scale: 1.0, isJar: true, subCost: 0.05 },
  };

  const SPECIES = {
    radis: {
      label: "Radis (Daikon / Sango pourpre)",
      jarOk: true,
      mucilage: false,
      seed1020: 28,
      seedJar: 20,
      soakTrayH: 0,
      soakJarH: 6,
      blackoutDays: 3,
      harvestTray: 7,
      harvestJar: 5,
      yield1020: 220,
      yieldJar: 150,
      seedCostKg: 28,
      notes: "Inratable pour débuter : goût poivré net, poils absorbants blancs très visibles à J2–J3 (ne pas confondre avec de la moisissure !).",
    },
    tournesol: {
      label: "Tournesol noir (non décortiqué)",
      jarOk: false,
      mucilage: false,
      seed1020: 125,
      seedJar: 0,
      soakTrayH: 10,
      soakJarH: 0,
      blackoutDays: 4,
      harvestTray: 9,
      harvestJar: 0,
      yield1020: 440,
      yieldJar: 0,
      seedCostKg: 14,
      notes: "Champion en rendement et marge professionnelle (goût noisette croquant). Lest de 3 kg indispensable pendant 4 jours pour décoller les coques noires.",
    },
    pois: {
      label: "Pois fourrager / mange-tout (vrilles)",
      jarOk: false,
      mucilage: false,
      seed1020: 250,
      seedJar: 0,
      soakTrayH: 12,
      soakJarH: 0,
      blackoutDays: 4,
      harvestTray: 10,
      harvestJar: 0,
      yield1020: 420,
      yieldJar: 0,
      seedCostKg: 9,
      notes: "Saveur petit pois frais sucré. Coupez au-dessus du premier nœud bas : vous pouvez obtenir une 2ᵉ récolte (≈ 50 % du poids) 7 jours plus tard !",
    },
    brocoli: {
      label: "Brocoli (riche en sulforaphane)",
      jarOk: true,
      mucilage: false,
      seed1020: 22,
      seedJar: 18,
      soakTrayH: 0,
      soakJarH: 6,
      blackoutDays: 3,
      harvestTray: 8,
      harvestJar: 5,
      yield1020: 200,
      yieldJar: 135,
      seedCostKg: 38,
      notes: "Doux et très concentré en glucoraphanine (10–50× plus que le brocoli adulte). Ventilation douce recommandée en fin de cycle.",
    },
    moutarde: {
      label: "Moutarde brune / rouge Frills",
      jarOk: false,
      mucilage: true,
      seed1020: 20,
      seedJar: 0,
      soakTrayH: 0,
      soakJarH: 0,
      blackoutDays: 3,
      harvestTray: 8,
      harvestJar: 0,
      seedCostKg: 30,
      notes: "Notes piquantes façon wasabi. Légèrement mucilagineuse : semez toujours à sec sur substrat humide sans trempage préalable.",
    },
    cresson: {
      label: "Cresson alénois (mucilagineux)",
      jarOk: false,
      mucilage: true,
      seed1020: 22,
      seedJar: 0,
      soakTrayH: 0,
      soakJarH: 0,
      blackoutDays: 2,
      harvestTray: 8,
      harvestJar: 0,
      seedCostKg: 26,
      notes: "Graine fortement mucilagineuse : JAMAIS en bocal ! Semez à sec en surface sur terreau humide ou tapis de chanvre et brumisez finement.",
    },
    alfalfa: {
      label: "Luzerne (Alfalfa)",
      jarOk: true,
      mucilage: false,
      seed1020: 25,
      seedJar: 15,
      soakTrayH: 0,
      soakJarH: 6,
      blackoutDays: 3,
      harvestTray: 7,
      harvestJar: 5,
      yield1020: 190,
      yieldJar: 140,
      seedCostKg: 24,
      notes: "Star incontournable du bocal germoir : rendement volumique énorme (×9), rinçage 2×/jour et égouttage strict à 45°.",
    },
    lentille: {
      label: "Lentille verte / corail",
      jarOk: true,
      mucilage: false,
      seed1020: 180,
      seedJar: 60,
      soakTrayH: 8,
      soakJarH: 8,
      blackoutDays: 3,
      harvestTray: 8,
      harvestJar: 4,
      yield1020: 360,
      yieldJar: 190,
      seedCostKg: 8,
      notes: "Ultra-économique et rapide en bocal (3–4 jours dès que la radicule atteint 1–2 cm). À ne pas confondre avec les haricots Phaseolus toxiques crus !",
    },
    fenugrec: {
      label: "Fenugrec",
      jarOk: true,
      mucilage: false,
      seed1020: 40,
      seedJar: 25,
      soakTrayH: 8,
      soakJarH: 8,
      blackoutDays: 3,
      harvestTray: 7,
      harvestJar: 4,
      yield1020: 210,
      yieldJar: 130,
      seedCostKg: 18,
      notes: "Arôme chaleureux de curry. Récoltez jeune (J4 en bocal) car il devient amer dès que les feuilles verdissent trop.",
    },
  };

  const state = {
    mode: "tray1020",
    species: "radis",
    count: 4,
    pricePer100g: 6.0,
  };

  let done = isExerciseCompletedLocal("atelier-micropousses");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-micropousses", {
        mode: state.mode,
        species: state.species,
        count: state.count,
      });
    }
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur 7 jours";
    }

    const vCount = host.querySelector("[data-v-count]");
    if (vCount) {
      const unitLabel =
        state.mode === "tray1020"
          ? state.count > 1
            ? "plateaux 1020"
            : "plateau 1020"
          : state.mode === "home"
            ? state.count > 1
              ? "barquettes"
              : "barquette"
            : state.count > 1
              ? "bocaux"
              : "bocal";
      vCount.textContent = `${state.count} ${unitLabel}`;
    }
    const vPrice = host.querySelector("[data-v-price]");
    if (vPrice) {
      vPrice.textContent =
        state.pricePer100g === 0
          ? "0 € (usage familial)"
          : `${state.pricePer100g.toFixed(1).replace(".", ",")} € / 100 g`;
    }

    const m = MODES[state.mode];
    const sp = SPECIES[state.species];
    const out = host.querySelector("[data-output]");
    if (!out) return;

    if (m.isJar && !sp.jarOk) {
      const reason = sp.mucilage
        ? `Incompatible avec le bocal germoir : ${sp.label} est une graine MUCILAGINEUSE ! Au contact de l'eau, elle forme un gel qui colmate le tamis et pourrit en 24–48 h. Passez en mode « Barquette maison » ou « Plateau 1020 » sur substrat humide sans trempage.`
        : `Peu adapté au bocal germoir : ${sp.label} donne ses meilleurs résultats (saveur, décollage des coques et absence de moisissure) en mode micropousse sur substrat (plateau 1020 ou barquette maison).`;
      out.innerHTML = `
        <div class="lab-diagnosis is-warn" aria-live="polite">
          <p><strong>⚠ Alerte compatibilité :</strong> ${escapeHtml(reason)}</p>
        </div>
      `;
      return;
    }

    const dryPerUnit = m.isJar ? sp.seedJar : Math.round(sp.seed1020 * m.scale);
    const totalDry = dryPerUnit * state.count;
    const soakH = m.isJar ? sp.soakJarH : sp.soakTrayH;
    const blackout = m.isJar ? 0 : sp.blackoutDays;
    const harvestDay = m.isJar ? sp.harvestJar : sp.harvestTray;
    const freshPerUnit = m.isJar ? sp.yieldJar : Math.round(sp.yield1020 * m.scale);
    const totalFresh = freshPerUnit * state.count;

    const seedCost = (totalDry / 1000) * sp.seedCostKg;
    const directCost = seedCost + m.subCost * state.count;
    const revenue = state.pricePer100g > 0 ? (totalFresh / 100) * state.pricePer100g : 0;
    const grossMargin = revenue - directCost;
    const fmtEur = (n) => `${n.toFixed(2).replace(".", ",")} €`;

    out.innerHTML = `
      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Graines sèches à peser</span>
          <strong class="calc-kpi-val">${totalDry} g</strong>
          <small>${dryPerUnit} g / unité (bio non traitées)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Trempage &amp; Obscurité</span>
          <strong class="calc-kpi-val">${soakH > 0 ? `${soakH} h` : "0 h (à sec)"}</strong>
          <small>${m.isJar ? "Rinçage 2×/jour + égouttage 45°" : `Obscurité lestée : J1 → J${blackout}`}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Récolte attendue (J${harvestDay})</span>
          <strong class="calc-kpi-val">${totalFresh >= 1000 ? `${(totalFresh / 1000).toFixed(2).replace(".", ",")} kg` : `${totalFresh} g`}</strong>
          <small>≈ ${freshPerUnit} g frais / unité</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">${state.pricePer100g > 0 ? "Marge brute estimée" : "Coût de revient direct"}</span>
          <strong class="calc-kpi-val">${state.pricePer100g > 0 ? fmtEur(grossMargin) : fmtEur(directCost)}</strong>
          <small>${state.pricePer100g > 0 ? `CA ${fmtEur(revenue)} − charges ${fmtEur(directCost)}` : `Soit ${fmtEur((directCost / Math.max(totalFresh, 1)) * 100)} / 100 g frais`}</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p><strong>Repère technique (${escapeHtml(sp.label)}) :</strong> ${escapeHtml(sp.notes)}</p>
        <p style="margin-top:0.35rem;">${
          m.isJar
            ? `<strong>Calendrier bocal :</strong> J0 trempage ${soakH} h à l'eau potable fraîche → J1 à J${harvestDay} rincer 2×/jour et égoutter à 45° sans eau stagnante → consommer entier (racine comprise) sous 2–4 jours au frais.`
            : `<strong>Calendrier plateau :</strong> ${soakH > 0 ? `J0 trempage ${soakH} h → ` : ""}J1–J${blackout} obscurité lestée (2–4 kg sur 2–3 cm de substrat) → J${blackout + 1}–J${harvestDay} lumière 14–16 h/jour (DLI 6–12 mol/m²/j, arrosage par le bas) → coupe à sec 1 cm au-dessus du substrat à J${harvestDay}.`
        }</p>
      </div>
    `;
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Culture intérieure 4 saisons • Chapitre 14.4</p>
        <h3>Planificateur de graines germées &amp; micropousses (densité, cycle &amp; marge)</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Système de culture</span>
        <select class="season-select" data-s="mode">
          ${Object.entries(MODES)
            .map(([k, v]) => `<option value="${k}" ${state.mode === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Espèce cultivée</span>
        <select class="season-select" data-s="species">
          ${Object.entries(SPECIES)
            .map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Volume hebdomadaire : <strong data-v-count></strong></span>
        <input type="range" min="1" max="20" step="1" value="${state.count}" data-r="count" />
      </label>
      <label class="lab-field">
        <span>Valorisation vente directe : <strong data-v-price></strong></span>
        <input type="range" min="0" max="10" step="0.5" value="${state.pricePer100g}" data-r="pricePer100g" />
      </label>
    </div>

    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });

  update();
}
