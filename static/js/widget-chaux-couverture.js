import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-chaux-couverture"]');

if (host) {
  const LAYERS = {
    gobetis: {
      label: "Couche 1 — Gobetis d'accroche (4 mm, fluide fouetté)",
      thicknessMm: 4,
      sandRatio: 1.75,
      sandGrade: "Sable lavé grossier 0/4 mm",
      binderRec: "NHL 3,5 (pure EN 459-1)",
      waterPerLimeL: 0.72,
      waitNote: "Laisser tirer 2 à 7 jours sans lisser, après mouillage à refus du mur la veille.",
    },
    corps: {
      label: "Couche 2 — Corps d'enduit / dégrossi (15 mm)",
      thicknessMm: 15,
      sandRatio: 2.5,
      sandGrade: "Sable lavé 0/4 mm",
      binderRec: "NHL 3,5 (pierre dure/extérieur) ou NHL 2 (pierre tendre)",
      waterPerLimeL: 0.52,
      waitNote: "Dresser à la règle, griffer légèrement et attendre 7 à 15 jours avant finition.",
    },
    finition: {
      label: "Couche 3 — Finition talochée ou serrée (6 mm)",
      thicknessMm: 6,
      sandRatio: 3.0,
      sandGrade: "Sable fin lavé 0/2 mm (+ pigments minéraux ≤ 5–8 %)",
      binderRec: "CL 90 (intérieur / très perspirant) ou NHL 2 (extérieur)",
      waterPerLimeL: 0.55,
      waitNote: "Dosage maigre plus souple que le corps ; brumiser finement si air sec/chaud.",
    },
    dalle: {
      label: "Dalle perspirante chaux-granulats sur hérisson ventilé (12 cm)",
      thicknessMm: 120,
      sandRatio: 2.75,
      sandGrade: "Granulats capillaires/isolants (sable 0/4 + gravier 4/16, pouzzolane ou billes d'argile)",
      binderRec: "NHL 3,5 (ou NHL 5 si sol très humide) — ZÉRO acier !",
      waterPerLimeL: 0.55,
      waitNote: "Sur hérisson ventilé 15–25 cm (graviers 20/40 lavés) ; revêtement respirant obligatoire (terre cuite, pierre, parquet ventilé).",
    },
  };

  const BINDERS = {
    nhl35: { label: "Chaux hydraulique NHL 3,5 (sac 25 kg ≈ 28 L)", litersPerBag: 28, warnCl: false },
    nhl2: { label: "Chaux hydraulique NHL 2 (sac 25 kg ≈ 30 L)", litersPerBag: 30, warnCl: false },
    cl90: { label: "Chaux aérienne CL 90-S poudre (sac 25 kg ≈ 42 L)", litersPerBag: 42, warnCl: true },
  };

  const state = {
    tab: "chaux",
    layer: "corps",
    binder: "nhl35",
    areaM2: 20,
    roofM2: 65,
    gutterLen: 10,
    material: "zinc",
  };

  let done = isExerciseCompletedLocal("atelier-chaux-couverture");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-chaux-couverture", {
        tab: state.tab,
        layer: state.layer,
        areaM2: state.areaM2,
        roofM2: state.roofM2,
      });
    }
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Doseur Chaux & Zinguerie";
    }

    const areaVal = host.querySelector("[data-v-area]");
    if (areaVal) areaVal.textContent = `${state.areaM2} m²`;
    const roofVal = host.querySelector("[data-v-roof]");
    if (roofVal) roofVal.textContent = `${state.roofM2} m²`;
    const gutterVal = host.querySelector("[data-v-gutter]");
    if (gutterVal) gutterVal.textContent = `${state.gutterLen} m`;

    const out = host.querySelector("[data-results]");
    if (!out) return;

    if (state.tab === "chaux") {
      const ly = LAYERS[state.layer];
      const bn = BINDERS[state.binder];
      // Total compacted mortar volume in liters (+25% dry-to-wet compaction/loss allowance)
      const wetVolL = state.areaM2 * ly.thicknessMm;
      const drySumL = wetVolL * 1.25;
      const limeL = drySumL / (1 + ly.sandRatio);
      const sandL = limeL * ly.sandRatio;
      const waterL = limeL * ly.waterPerLimeL;
      const bags = Math.ceil(limeL / bn.litersPerBag);
      const limeBuckets = limeL / 10;
      const sandBuckets = sandL / 10;

      const mismatchWarn =
        (state.binder === "cl90" && (state.layer === "dalle" || state.layer === "gobetis"))
          ? "⚠ Attention : la chaux aérienne CL 90 seule ne fait pas de prise hydraulique (trop lente/tendre pour un gobetis extérieur ou une dalle au sol) ! Préférez une NHL 3,5 pure."
          : "";

      out.innerHTML = `
        <div class="calc-kpi-grid" style="margin-top:0.85rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Chaux nécessaire (1 vol.)</span>
            <strong class="calc-kpi-val">${bags} sac${bags > 1 ? "s" : ""} de 25 kg</strong>
            <small>≈ ${Math.round(limeL)} L (${limeBuckets.toFixed(1).replace(".", ",")} seaux de 10 L)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Sable / granulats (${String(ly.sandRatio).replace(".", ",")} vol.)</span>
            <strong class="calc-kpi-val">${Math.round(sandL)} L</strong>
            <small>≈ ${sandBuckets.toFixed(0)} seaux de 10 L (${(sandL / 1000).toFixed(2).replace(".", ",")} m³)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Eau de gâchage indicative</span>
            <strong class="calc-kpi-val">≈ ${Math.round(waterL)} L</strong>
            <small>Ajuster progressivement selon l'humidité du sable</small>
          </div>
        </div>

        <div class="lab-diagnosis ${mismatchWarn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          ${mismatchWarn ? `<p style="margin:0 0 0.45rem 0;"><strong>${escapeHtml(mismatchWarn)}</strong></p>` : ""}
          <p style="margin:0 0 0.4rem 0;"><strong>Ratio pratique à la bétonnière :</strong> 1 seau de chaux pour <strong>${String(ly.sandRatio).replace(".", ",")} seaux</strong> de ${escapeHtml(ly.sandGrade)}.</p>
          <p style="margin:0 0 0.4rem 0;"><strong>Liant recommandé :</strong> ${escapeHtml(ly.binderRec)} (refusez tout sac NHL-Z / bâtard au ciment !).</p>
          <p style="margin:0 0 0.4rem 0;"><strong>Mise en œuvre :</strong> ${escapeHtml(ly.waitNote)}</p>
          <p style="margin:0;"><strong>EPI obligatoires (pH 12,5) :</strong> lunettes fermées, gants étanches nitrile/néoprène, masque FFP2 au versement des sacs et eau de rinçage à portée.</p>
        </div>
      `;
    } else {
      const dev = state.roofM2 <= 45 ? "Développé 25 cm (Ø ~115 mm)" : state.roofM2 <= 100 ? "Développé 33 cm (Ø ~150 mm)" : "Développé 33 cm × 2 descentes (ou 40 cm)";
      const pipe = state.roofM2 <= 45 ? "Ø 80 mm" : state.roofM2 <= 100 ? "Ø 80 ou 100 mm" : "2 × Ø 80–100 mm";
      const dropMmMin = Math.round(state.gutterLen * 3);
      const dropMmMax = Math.round(state.gutterLen * 5);
      const hooks = Math.ceil(state.gutterLen / 0.45) + 1;
      // Linear thermal expansion for ΔT ≈ 30 °C (PVC ~0.07 mm/m/°C → 2.1, zinc ~0.025–0.030 → 0.9, alu ~0.024 → 0.72)
      const expFactor = state.material === "pvc" ? 2.1 : state.material === "alu" ? 0.75 : 0.9;
      const expansionMm = Math.round(state.gutterLen * expFactor);
      const needsExpJoint = state.material === "zinc" && state.gutterLen > 10;

      out.innerHTML = `
        <div class="calc-kpi-grid" style="margin-top:0.85rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Gouttière (DTU 60.11)</span>
            <strong class="calc-kpi-val">${escapeHtml(dev.split(" (")[0])}</strong>
            <small>${escapeHtml(dev)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Tuyau de descente &amp; crochets</span>
            <strong class="calc-kpi-val">${escapeHtml(pipe)}</strong>
            <small>≈ ${hooks} crochets (entraxe 45 cm maximum)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Dénivelé total (pente 3–5 mm/m)</span>
            <strong class="calc-kpi-val">${dropMmMin}–${dropMmMax} mm</strong>
            <small>Soit ${(dropMmMin / 10).toFixed(1).replace(".", ",")} à ${(dropMmMax / 10).toFixed(1).replace(".", ",")} cm vers la naissance</small>
          </div>
        </div>

        <div class="lab-diagnosis ${needsExpJoint || state.roofM2 > 100 ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.4rem 0;"><strong>Dilatation thermique estimée (ΔT 30 °C) :</strong> ≈ <strong>${expansionMm} mm</strong> sur ${state.gutterLen} m (doublée sur l'amplitude été/hiver ΔT 60 °C).${needsExpJoint ? " <strong>Joint de dilatation obligatoire</strong> au-delà de 10–12 m en zinc soudé !" : " Laissez les extrémités libres de coulisser (raccords à bague souple en PVC)."}</p>
          <p style="margin:0 0 0.4rem 0;"><strong>Récupération d'eau de pluie :</strong> installez une <strong>crapaudine</strong> dans la naissance pour stopper feuilles et mousses avant la descente.</p>
          <p style="margin:0;"><strong>Sécurité hauteur :</strong> échelle attachée dépassant l'égout de 1 m, zéro pied sur toit humide/moussu ou fibrociment (risque de chute + amiante avant 1997).</p>
        </div>
      `;
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });

    const controls = host.querySelector("[data-controls]");
    if (!controls) return;

    if (state.tab === "chaux") {
      controls.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Ouvrage ou couche à réaliser</span>
            <select class="season-select" data-s="layer">
              ${Object.entries(LAYERS)
                .map(([k, v]) => `<option value="${k}" ${state.layer === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Chaux naturelle choisie (pure EN 459-1)</span>
            <select class="season-select" data-s="binder">
              ${Object.entries(BINDERS)
                .map(([k, v]) => `<option value="${k}" ${state.binder === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Surface à couvrir : <strong data-v-area>${state.areaM2} m²</strong></span>
            <input type="range" min="4" max="80" step="2" value="${state.areaM2}" data-r="areaM2" />
          </label>
        </div>
      `;
    } else {
      controls.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Surface projetée du pan de toiture : <strong data-v-roof>${state.roofM2} m²</strong></span>
            <input type="range" min="15" max="140" step="5" value="${state.roofM2}" data-r="roofM2" />
          </label>
          <label class="lab-field">
            <span>Longueur de gouttière : <strong data-v-gutter>${state.gutterLen} m</strong></span>
            <input type="range" min="3" max="20" step="1" value="${state.gutterLen}" data-r="gutterLen" />
          </label>
          <label class="lab-field">
            <span>Matériau de gouttière</span>
            <select class="season-select" data-s="material">
              <option value="zinc" ${state.material === "zinc" ? "selected" : ""}>Zinc naturel (durée de vie 40–60 ans)</option>
              <option value="alu" ${state.material === "alu" ? "selected" : ""}>Aluminium laqué (sans soudure, léger)</option>
              <option value="pvc" ${state.material === "pvc" ? "selected" : ""}>PVC (économique, forte dilatation)</option>
            </select>
          </label>
        </div>
      `;
    }

    controls.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        updateResults();
      });
    });
    controls.querySelectorAll("[data-r]").forEach((inp) => {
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
        <p class="lab-kicker">Maçonnerie Chaux &amp; Couverture • Chapitre 33.7</p>
        <h3>Doseur de mortiers/enduits à la chaux &amp; calculateur de gouttière zinc/PVC</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="choice-pills" style="margin-bottom:0.85rem;">
      <button type="button" class="pill-btn is-active" data-tab="chaux">Doseur chaux (enduit 3 couches &amp; dalle)</button>
      <button type="button" class="pill-btn" data-tab="gouttiere">Dimensionnement gouttière &amp; pente</button>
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
