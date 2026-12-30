import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-cuisine-garde-manger"]');

if (host) {
  // Consommation réaliste annuelle (12 mois) pour 1 équivalent adulte actif en autonomie alimentaire quotidienne
  const ANNUAL_ADULT_KG = {
    cereales: 68,       // grains entiers & farines paysannes (pain, pâtes, galettes, polenta)
    legumineuses: 18,   // haricots secs, lentilles, pois chiches, pois cassés
    racines: 65,        // pommes de terre, carottes, betteraves, panais, oignons/ail
    courges: 22,        // courges de garde (octobre–avril)
    bocaux: 36,         // coulis tomates, légumes/plats stérilisés (≈ 45 bocaux 0,75–1 L)
    lactofermentes: 16, // choucroute, carottes, haricots, kimchi (≈ 20 bocaux 0,75–1 L)
    huileL: 9,          // huile végétale pressée à froid (litres)
    selKg: 3.5,         // sel marin pur non iodé (cuisine + lactofermentation + salaisons)
  };

  const DRY_FOODS = {
    haricots_rouges: {
      label: "Haricots rouges / blancs / noirs secs (Phaseolus vulgaris)",
      soakH: "12–16 h (eau jetée + rinçage)",
      waterRatio: 3.2,
      boilMinLow: 10,
      boilMinHigh: 15,
      hayboxMin: 180,
      hayboxMax: 240,
      classicMin: 95,
      bicarbOk: true,
      bicarbDose: "1 à 1,5 g/L (si graines > 1 an)",
      lectinAlert: true,
      tip: "Ne salez et n'ajoutez la tomate (acide) qu'UNE FOIS les grains fondants, sinon pH < 5 verrouille les pectines !",
    },
    pois_chiches: {
      label: "Pois chiches secs (Cicer arietinum)",
      soakH: "16–24 h (+ pré-germination 24 h recommandée)",
      waterRatio: 3.5,
      boilMinLow: 15,
      boilMinHigh: 20,
      hayboxMin: 180,
      hayboxMax: 270,
      classicMin: 110,
      bicarbOk: true,
      bicarbDose: "1,5 à 2 g/L max (½ c. à café rase/L)",
      lectinAlert: false,
      tip: "Avec un carré d'algue kombu (3×3 cm) et 1,5 g/L de NaHCO₃, vous obtenez des pois chiches ultra-fondants pour houmous tout en préservant la vitamine B₁.",
    },
    lentilles_vertes: {
      label: "Lentilles vertes / brunes / noires",
      soakH: "Optionnel : 2–6 h (ou pré-germées 24 h)",
      waterRatio: 2.5,
      boilMinLow: 6,
      boilMinHigh: 8,
      hayboxMin: 30,
      hayboxMax: 45,
      classicMin: 30,
      bicarbOk: false,
      bicarbDose: "Inutile (cuisson naturellement rapide)",
      lectinAlert: false,
      tip: "Évitez le bicarbonate qui réduit vite les lentilles en purée ; ajoutez sarriette, laurier et 1 oignon piqué de clous de girofle.",
    },
    pois_casses: {
      label: "Pois cassés / lentilles corail",
      soakH: "Rinçage soigneux uniquement (pas de trempage long)",
      waterRatio: 3.0,
      boilMinLow: 6,
      boilMinHigh: 8,
      hayboxMin: 35,
      hayboxMax: 50,
      classicMin: 35,
      bicarbOk: false,
      bicarbDose: "Inutile",
      lectinAlert: false,
      tip: "Écumez la mousse protéique après 3 min d'ébullition puis fermez aussitôt le couvercle avant transfert en marmite norvégienne.",
    },
    ble_epeautre: {
      label: "Blé, grand épeautre ou orge mondé entiers",
      soakH: "12 h (eau jetée + rinçage)",
      waterRatio: 2.5,
      boilMinLow: 10,
      boilMinHigh: 12,
      hayboxMin: 90,
      hayboxMax: 150,
      classicMin: 60,
      bicarbOk: false,
      bicarbDose: "Inutile",
      lectinAlert: false,
      tip: "La pré-germination 24 h active la phytase et rend les grains entiers beaucoup plus digestes et riches en fer/zinc assimilables.",
    },
    riz_complet: {
      label: "Riz complet ou avoine nue en grains",
      soakH: "8–12 h (eau jetée + rinçage)",
      waterRatio: 2.2,
      boilMinLow: 8,
      boilMinHigh: 10,
      hayboxMin: 45,
      hayboxMax: 75,
      classicMin: 45,
      bicarbOk: false,
      bicarbDose: "Inutile",
      lectinAlert: false,
      tip: "Remplissez la cocotte au moins aux 2/3 pour garder une forte inertie thermique ; égouttez l'excédent ou ajustez à 2 vol. pour cuisson par absorption.",
    },
    polenta_mais: {
      label: "Polenta / semoule de maïs nixtamalisé",
      soakH: "Aucun (verser en pluie dans l'eau/bouillon bouillant)",
      waterRatio: 4.5,
      boilMinLow: 5,
      boilMinHigh: 6,
      hayboxMin: 30,
      hayboxMax: 45,
      classicMin: 35,
      bicarbOk: false,
      bicarbDose: "Inutile (préférer maïs nixtamalisé à Ca(OH)₂)",
      lectinAlert: false,
      tip: "Fouettez 5 min sur feu vif pour hydrater la semoule sans grumeaux, puis 35 min en marmite norvégienne : zéro fond accroché !",
    },
  };

  const state = {
    tab: "reserves",
    adults: 2,
    children: 1,
    months: 12,
    foodKey: "haricots_rouges",
    dryGrams: 500,
    altitudeM: 300,
  };

  let done = isExerciseCompletedLocal("atelier-cuisine-garde-manger");
  let interactions = 0;

  function fmt(num, dec = 1) {
    return Number(num).toFixed(dec).replace(".", ",");
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-cuisine-garde-manger", {
        tab: state.tab,
        adults: state.adults,
        children: state.children,
        months: state.months,
        foodKey: state.foodKey,
      });
    }
  }

  function renderReservesControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Adultes au foyer : <strong data-v-adults>${state.adults} adulte${state.adults > 1 ? "s" : ""}</strong></span>
          <input type="range" min="1" max="8" step="1" value="${state.adults}" data-r="adults" />
        </label>
        <label class="lab-field">
          <span>Enfants (coeff. 0,6 adulte) : <strong data-v-children>${state.children} enfant${state.children > 1 ? "s" : ""}</strong></span>
          <input type="range" min="0" max="6" step="1" value="${state.children}" data-r="children" />
        </label>
        <label class="lab-field">
          <span>Horizon d'autonomie garde-manger : <strong data-v-months>${state.months} mois</strong></span>
          <input type="range" min="1" max="12" step="1" value="${state.months}" data-r="months" />
        </label>
      </div>
    `;
  }

  function renderReservesResults() {
    const eqAdults = state.adults + state.children * 0.6;
    const factor = eqAdults * (state.months / 12);

    const cereales = Math.round(ANNUAL_ADULT_KG.cereales * factor);
    const legum = Math.round(ANNUAL_ADULT_KG.legumineuses * factor);
    const racines = Math.round(ANNUAL_ADULT_KG.racines * factor);
    const courges = Math.round(ANNUAL_ADULT_KG.courges * factor);
    const bocauxKg = Math.round(ANNUAL_ADULT_KG.bocaux * factor);
    const bocauxUnits = Math.max(4, Math.round(bocauxKg / 0.75));
    const lactoKg = Math.round(ANNUAL_ADULT_KG.lactofermentes * factor);
    const lactoUnits = Math.max(2, Math.round(lactoKg / 0.8));
    const huileL = +(ANNUAL_ADULT_KG.huileL * factor).toFixed(1);
    const selKg = +(ANNUAL_ADULT_KG.selKg * factor).toFixed(1);

    const dryJars15L = Math.max(4, Math.ceil((cereales * 0.35 + legum) / 1.2));
    const grainBuckets20L = Math.max(1, Math.ceil((cereales * 0.65) / 14));
    const shelfMeters = +(
      (bocauxUnits + lactoUnits) / 16 +
      dryJars15L / 12
    ).toFixed(1);

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Céréales &amp; grains entiers (blé, épeautre, sarrasin, avoine, maïs)</span>
          <strong class="calc-kpi-val">${cereales} kg</strong>
          <small>Grains entiers (2–5 ans) moulus au besoin · ≈ ${grainBuckets20L} fût${grainBuckets20L > 1 ? "s" : ""} PEHD 20 L</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Légumineuses sèches (haricots, pois chiches, lentilles)</span>
          <strong class="calc-kpi-val">${legum} kg</strong>
          <small>Congélation −18 °C / 72 h anti-bruches + verre hermétique</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Racines, tubercules &amp; courges d'hiver</span>
          <strong class="calc-kpi-val">${racines} kg + ${courges} kg</strong>
          <small>${racines} kg racines/pdt/oignons (zones distinctes, Ch. 27.2) · ${courges} kg cellier sec 12–15 °C</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Bocaux stérilisés &amp; lactofermentés</span>
          <strong class="calc-kpi-val">${bocauxKg} kg + ${lactoKg} kg</strong>
          <small>≈ ${bocauxUnits} bocaux stérilisés + ${lactoUnits} bocaux lactofermentés (0,75–1 L)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Huiles pressées à froid &amp; sel marin pur</span>
          <strong class="calc-kpi-val">${fmt(huileL)} L · ${fmt(selKg)} kg</strong>
          <small>Huiles au frais obscur (6–12 mois) · Sel pur non iodé sans additifs</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Rayonnage PEPS conseillé (prof. 25–35 cm)</span>
          <strong class="calc-kpi-val">≈ ${fmt(shelfMeters)} m linéaires</strong>
          <small>Pour ${fmt(eqAdults)} équiv. adulte sur ${state.months} mois · ≈ ${dryJars15L} bocaux secs 1,5 L</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Protocole PEPS (Premier Entré, Premier Sorti) :</strong> glissez chaque nouveau lot à l'arrière/droite, prélevez devant/gauche, étiquetez au marqueur indélébile (<em>Produit + Mois/Année + Traitement</em>) et effectuez un <strong>inventaire de 20 min à chaque changement de saison</strong>.</p>
        <p style="margin:0;"><strong>Rappel soudure (mars–mai) :</strong> réservez d'office ~25 % de vos bocaux lactofermentés, graines à germer (radis, lentilles, alfalfa) et légumineuses sèches pour traverser les 10 semaines de creux potager sans rupture.</p>
      </div>
    `;
  }

  function renderMarmiteControls() {
    const optionsHtml = Object.entries(DRY_FOODS)
      .map(
        ([k, v]) =>
          `<option value="${escapeHtml(k)}" ${state.foodKey === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`
      )
      .join("");

    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Aliment sec / grain à cuire</span>
          <select class="season-select" data-s="foodKey">${optionsHtml}</select>
        </label>
        <label class="lab-field">
          <span>Masse sèche pesée : <strong data-v-dryGrams>${state.dryGrams} g</strong></span>
          <input type="range" min="200" max="1500" step="50" value="${state.dryGrams}" data-r="dryGrams" />
        </label>
        <label class="lab-field">
          <span>Altitude du lieu : <strong data-v-altitudeM>${state.altitudeM} m</strong></span>
          <input type="range" min="0" max="1800" step="100" value="${state.altitudeM}" data-r="altitudeM" />
        </label>
      </div>
    `;
  }

  function renderMarmiteResults() {
    const item = DRY_FOODS[state.foodKey] || DRY_FOODS.haricots_rouges;
    const isHighAlt = state.altitudeM >= 1000;
    const isVeryHighAlt = state.altitudeM >= 1500;
    const boilTempC = Math.round(100 - state.altitudeM / 300);
    const boilMin = isVeryHighAlt && item.lectinAlert
      ? 25
      : isHighAlt
      ? item.boilMinHigh
      : item.boilMinLow;
    const waterL = +((state.dryGrams / 1000) * item.waterRatio).toFixed(2);
    const cookedKg = +((state.dryGrams * 2.2) / 1000).toFixed(2);
    const bicarbMaxG = item.bicarbOk ? +(waterL * 1.5).toFixed(1) : 0;

    // Énergie estimée : montée en ébullition (~6 min équiv. plein feu) + maintien actif
    const classicTotalFire = item.classicMin;
    const activeFire = boilMin + 6;
    const savingsPct = Math.max(
      45,
      Math.min(78, Math.round((1 - activeFire / (classicTotalFire + 6)) * 100))
    );
    const savedMin = Math.max(15, classicTotalFire - boilMin);
    const savedKwh = +((savedMin / 60) * 0.9).toFixed(2);

    const hayboxTxt =
      item.hayboxMin >= 60
        ? `${fmt(item.hayboxMin / 60, 1)} h à ${fmt(item.hayboxMax / 60, 1)} h`
        : `${item.hayboxMin} à ${item.hayboxMax} min`;

    const diagClass = item.lectinAlert ? "is-warn" : "is-ok";
    const altLectinNote = isVeryHighAlt
      ? ` À ${state.altitudeM} m, l'eau bout à ~${boilTempC} °C : prolongez à <strong>20–30 min</strong> d'ébullition franche ou utilisez un <strong>autocuiseur</strong> (> 100 °C).`
      : isHighAlt
      ? ` À ${state.altitudeM} m, l'eau bout à ~${boilTempC} °C : prolongez bien à <strong>${boilMin} min</strong> d'ébullition franche.`
      : "";
    const alertHtml = item.lectinAlert
      ? `<p style="margin:0 0 0.5rem 0;"><strong>⛔ ALERTE SÉCURITÉ LECTINES (phytohémagglutinine) :</strong> les haricots rouges, blancs et noirs secs exigent impérativement <strong>${boilMin} minutes d'ÉBULLITION FRANCHE (à ~${boilTempC} °C)</strong> (après trempage 12–16 h et eau de trempage JETÉE) AVANT tout transfert en marmite norvégienne !${altLectinNote} Ne lancez JAMAIS un mijotage à 75–85 °C sans cette ébullition préalable.</p>`
      : "";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Trempage préalable</span>
          <strong class="calc-kpi-val">${escapeHtml(item.soakH)}</strong>
          <small>Eau de cuisson fraîche : ≈ ${fmt(waterL)} L (rendement ≈ ${fmt(cookedKg)} kg cuits)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Ébullition franche active (${isVeryHighAlt ? "haute altitude ≥ 1 500 m" : isHighAlt ? "altitude ≥ 1 000 m" : "plaine"})</span>
          <strong class="calc-kpi-val">${boilMin} min à ~${boilTempC} °C</strong>
          <small>${isVeryHighAlt && item.lectinAlert ? "Ou autocuiseur (> 100 °C) · OBLIGATOIRE anti-lectines !" : `Cocotte fermée · ${item.lectinAlert ? "OBLIGATOIRE anti-lectines !" : "Accumulation inertie thermique"}`}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Finition passive 0 W en marmite norvégienne</span>
          <strong class="calc-kpi-val">${hayboxTxt}</strong>
          <small>Transfert immédiat sans soulever le couvercle (zéro lame d'air)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Économie d'énergie estimée</span>
          <strong class="calc-kpi-val">−${savingsPct} % d'énergie</strong>
          <small>≈ ${savedMin} min de feu évitées (≈ ${fmt(savedKwh, 2)} kWh économisés/cuisson)</small>
        </div>
      </div>

      <div class="lab-diagnosis ${diagClass}" style="margin-top:0.85rem;" aria-live="polite">
        ${alertHtml}
        <p style="margin:0 0 0.45rem 0;"><strong>Adjuvants &amp; bicarbonate NaHCO₃ :</strong> ${
          item.bicarbOk
            ? `plafond raisonné = <strong>${fmt(bicarbMaxG)} g</strong> pour vos ${fmt(waterL)} L d'eau (${escapeHtml(item.bicarbDose)}) afin d'attendrir les pectines sans détruire la vitamine B₁.`
            : `${escapeHtml(item.bicarbDose)} (privilégiez algue kombu 3×3 cm et sarriette/laurier).`
        }</p>
        <p style="margin:0;"><strong>Tour de main :</strong> ${escapeHtml(item.tip)}</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur 2-en-1";
    }
    const vAdults = host.querySelector("[data-v-adults]");
    if (vAdults) vAdults.textContent = `${state.adults} adulte${state.adults > 1 ? "s" : ""}`;
    const vChildren = host.querySelector("[data-v-children]");
    if (vChildren) vChildren.textContent = `${state.children} enfant${state.children > 1 ? "s" : ""}`;
    const vMonths = host.querySelector("[data-v-months]");
    if (vMonths) vMonths.textContent = `${state.months} mois`;
    const vDry = host.querySelector("[data-v-dryGrams]");
    if (vDry) vDry.textContent = `${state.dryGrams} g`;
    const vAlt = host.querySelector("[data-v-altitudeM]");
    if (vAlt) vAlt.textContent = `${state.altitudeM} m`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "reserves" ? renderReservesResults() : renderMarmiteResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "reserves" ? renderReservesControls() : renderMarmiteControls();

    ctrl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        updateResults();
      });
    });

    ctrl.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        markInteracted();
        updateResults();
      });
    });

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Cuisine quotidienne d'autonomie • Chapitre 27.5</p>
        <h3>Planificateur Garde-manger 12 mois (PEPS) &amp; Cuisson marmite norvégienne</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="reserves">Quantités foyer &amp; PEPS</button>
      <button type="button" class="pill-btn" data-tab="marmite">Trempage &amp; Marmite norvégienne</button>
    </div>

    <div data-controls></div>
    <div data-results></div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      markInteracted();
      renderControls();
    });
  });

  renderControls();
}
