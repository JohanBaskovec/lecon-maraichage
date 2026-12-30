import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-nutrition-autonomie"]');

if (host) {
  const DIETS = {
    omnivore_fermier: {
      label: "Omnivore fermier (œufs, laitages, viande/poisson réguliers)",
      b12: "ok",
      b12Note: "B₁₂ couverte par œufs, laitages, viande/poisson (vérifiez quand même si consommation animale faible).",
      ironBase: 2,
      dBase: 1,
    },
    vegetarien: {
      label: "Végétarien (œufs & produits laitiers, sans viande ni poisson)",
      b12: "warn",
      b12Note: "B₁₂ fragile si < 2 œufs + 2 laitages/jour : une petite supplémentation hebdomadaire sécurise totalement.",
      ironBase: 1,
      dBase: 0,
    },
    vegetalien: {
      label: "Végétalien / 100 % végétal",
      b12: "danger",
      b12Note: "ALERTE VITALE : aucune source végétale fiable (spiruline/algues = analogues inactifs). Supplémentation B₁₂ directe OBLIGATOIRE !",
      ironBase: 0,
      dBase: 0,
    },
  };

  const RESERVES = [
    { id: "vitc", label: "Choucroute crue, choux kale/hiver, cynorrhodons ou graines germées quotidiens" },
    { id: "uv_mush", label: "Poissons gras d'hiver OU champignons séchés après exposition UV solaire (vitamine D)" },
    { id: "iode", label: "Sel marin iodé (ou algues alimentaires dosées hors excès de kombu)" },
    { id: "omega3", label: "Graines de lin moulues, huile de cameline froide ou noix chaque jour" },
    { id: "levain", label: "Pain au levain long (12–18 h) & trempage/ébullition franche ≥ 10 min des haricots" },
    { id: "calcium", label: "Laitages réguliers OU choux/kale + maïs nixtamalisé Ca(OH)₂ / eaux calcaires" },
  ];

  const state = {
    tab: "audit",
    diet: "vegetarien",
    reserves: new Set(["vitc", "levain", "omega3"]),
    teaWithMeals: false,
    cornKg: 1.5,
    alkali: "chaux",
  };

  let done = isExerciseCompletedLocal("atelier-nutrition-autonomie");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-nutrition-autonomie", {
        diet: state.diet,
        reserves: state.reserves.size,
        cornKg: state.cornKg,
        alkali: state.alkali,
      });
    }
  }

  function buildAudit() {
    const d = DIETS[state.diet];
    const has = (id) => state.reserves.has(id);
    const items = [
      {
        name: "Vitamine C (110 mg/j)",
        status: has("vitc") ? "ok" : "danger",
        msg: has("vitc")
          ? "Couverte par sources vivantes hivernales (choucroute crue, kale, cynorrhodons, germes)."
          : "Risque de déficit hivernal : les pommes de terre perdent 50–70 % de vitamine C avant mars ! Lancez des bocaux de graines germées + choucroute crue.",
      },
      {
        name: "Vitamine B₁₂ (4 µg/j)",
        status: d.b12,
        msg: d.b12Note,
      },
      {
        name: "Vitamine D (15 µg/j)",
        status: has("uv_mush") ? "ok" : d.dBase > 0 ? "warn" : "danger",
        msg: has("uv_mush")
          ? "Bonne couverture hivernale (poissons gras ou champignons exposés UV D₂)."
          : "D'octobre à mars en France, zéro synthèse cutanée UVB : ajoutez poissons gras, champignons séchés au soleil UV ou avis médical/supplémentation.",
      },
      {
        name: "Iode (150 µg/j)",
        status: has("iode") ? "ok" : "danger",
        msg: has("iode")
          ? "Apport thyroïdien sécurisé par sel iodé ou algues dosées."
          : "Risque de carence en sols continentaux/montagne : passez au sel marin iodé (le sel gris brut ne contient presque pas d'iode).",
      },
      {
        name: "Oméga-3 (ALA / EPA-DHA)",
        status: has("omega3") ? "ok" : "warn",
        msg: has("omega3")
          ? "Ratio ω6/ω3 protégé (lin fraîchement moulu, cameline froide, noix)."
          : "Ajoutez 1 cuillère à soupe par jour de lin moulu ou d'huile de cameline froide + noix pour éviter l'excès inflammatoire d'oméga-6.",
      },
      {
        name: "Fer & Calcium (biodisponibilité)",
        status:
          has("calcium") && has("levain") && !state.teaWithMeals && (has("vitc") || d.ironBase >= 2)
            ? "ok"
            : state.teaWithMeals || !has("calcium")
            ? "danger"
            : "warn",
        msg: state.teaWithMeals
          ? "ALERTE : le thé et le café pris au repas réduisent de 50–70 % l'absorption du fer ! Espacez de 1 h 30–2 h et associez vitamine C + levain long."
          : has("calcium") && has("levain")
          ? "Excellente biodisponibilité : phytates dégradés au levain long + calcium assimilable (choux, laitages ou nixtamal)."
          : "Activez le levain long (dégrade 60–90 % de l'acide phytique), associez vitamine C au fer végétal et sécurisez le calcium (choux/laitages/nixtamal).",
      },
    ];
    const okCount = items.filter((i) => i.status === "ok").length;
    const dangerCount = items.filter((i) => i.status === "danger").length;
    return { items, okCount, dangerCount };
  }

  function renderAuditResults() {
    const a = buildAudit();
    return `
      <div class="calc-kpi-grid" style="margin-top:0.85rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Piliers couverts</span>
          <strong class="calc-kpi-val">${a.okCount} / 6</strong>
          <small>Bilan micronutritionnel d'hiver</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Alertes critiques</span>
          <strong class="calc-kpi-val ${a.dangerCount > 0 ? "is-danger" : ""}">${a.dangerCount}</strong>
          <small>${a.dangerCount === 0 ? "Aucun angle mort majeur" : a.dangerCount === 1 ? "1 point à corriger avant l'hiver" : "Points à corriger avant l'hiver"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Sécurité lectines</span>
          <strong class="calc-kpi-val">100 °C · ≥ 10 min</strong>
          <small>Jamais de haricots crus en mijoteuse à 80 °C !</small>
        </div>
      </div>

      <div class="lab-diagnosis ${a.dangerCount === 0 && a.okCount >= 5 ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
        ${a.items
          .map((item) => {
            const icon = item.status === "ok" ? "✓" : item.status === "warn" ? "⚠" : "⛔";
            return `<p style="margin:0 0 0.45rem 0;"><strong>${icon} ${escapeHtml(item.name)} :</strong> ${escapeHtml(item.msg)}</p>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderNixtamalResults() {
    const isLime = state.alkali === "chaux";
    const waterL = +(state.cornKg * 3.0).toFixed(1);
    const agentG = Math.round(state.cornKg * (isLime ? 10 : 28));
    const masaKg = +(state.cornKg * 1.85).toFixed(2);
    const tortillas = Math.round((masaKg * 1000) / 35);
    const caGain = isLime ? "≈ 120–150 mg Ca / 100 g (×15–20 !)" : "≈ 40–65 mg Ca / 100 g (selon cendre)";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">${isLime ? "Chaux éteinte alimentaire Ca(OH)₂" : "Cendre blanche de feuillus tamisée"}</span>
          <strong class="calc-kpi-val">${agentG} g</strong>
          <small>${isLime ? "Additif E526 / cal (JAMAIS de chaux NHL !)" : "Bois 100 % non traité uniquement"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Eau de cuisson (ratio 3:1)</span>
          <strong class="calc-kpi-val">${waterL.toFixed(1).replace(".", ",")} L</strong>
          <small>Marmite inox ou émail (JAMAIS d'aluminium !)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Pâte masa fraîche estimée</span>
          <strong class="calc-kpi-val">≈ ${masaKg.toFixed(1).replace(".", ",")} kg</strong>
          <small>≈ ${tortillas} tortillas (35 g) sans gluten</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Protocole exact :</strong> dissolvez ${agentG} g ${isLime ? "de Ca(OH)₂ alimentaire" : "de cendre fine tamisée"} dans ${waterL.toFixed(1).replace(".", ",")} L d'eau (inox), ajoutez ${state.cornKg.toFixed(1).replace(".", ",")} kg de maïs sec entier, puis maintenez un <strong>frémissement doux (${isLime ? "35–50 min" : "45–65 min"})</strong> jusqu'à ce que la peau glisse entre deux doigts.</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Repos &amp; rinçage :</strong> laissez tremper <strong>10 à 14 h</strong> hors du feu dans le bain (<em>nejayote</em>), puis frottez sous 2–3 eaux fraîches pour enlever 80–90 % du péricarpe.</p>
        <p style="margin:0;"><strong>Bénéfices biochimiques :</strong> libération complète de la <strong>niacine (vitamine B₃ contre la pellagre)</strong>, calcium <strong>${escapeHtml(caGain)}</strong> et réduction de <strong>70 à 90 % des mycotoxines</strong> !</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Outil interactif";
    }
    const cornVal = host.querySelector("[data-v-corn]");
    if (cornVal) cornVal.textContent = `${state.cornKg.toFixed(1).replace(".", ",")} kg`;
    host.querySelectorAll("[data-tea]").forEach((btn) => {
      btn.classList.toggle("is-active", (btn.dataset.tea === "1") === state.teaWithMeals);
    });
    host.querySelectorAll("[data-alkali]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.alkali === state.alkali);
    });
    const out = host.querySelector("[data-results]");
    if (out) {
      out.innerHTML = state.tab === "audit" ? renderAuditResults() : renderNixtamalResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const controls = host.querySelector("[data-controls]");
    if (!controls) return;

    if (state.tab === "audit") {
      controls.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Régime alimentaire du foyer</span>
            <select class="season-select" data-s="diet">
              ${Object.entries(DIETS)
                .map(([k, v]) => `<option value="${k}" ${state.diet === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <div class="lab-field">
            <span>Habitude thé / café aux repas</span>
            <div class="choice-pills">
              <button type="button" class="pill-btn ${!state.teaWithMeals ? "is-active" : ""}" data-tea="0">Espacé ≥ 1 h 30 des repas</button>
              <button type="button" class="pill-btn ${state.teaWithMeals ? "is-active" : ""}" data-tea="1">Pris pendant le repas</button>
            </div>
          </div>
        </div>

        <div style="margin-top:0.8rem;padding:0.75rem 0.9rem;border:1px solid var(--border);border-radius:10px;background:var(--surface);">
          <p style="margin:0 0 0.5rem 0;font-weight:700;">Cochez vos réserves &amp; pratiques hivernales réelles :</p>
          <div style="display:grid;gap:0.42rem;">
            ${RESERVES.map(
              (r) => `
              <label style="display:flex;gap:0.5rem;align-items:flex-start;cursor:pointer;font-size:0.94rem;">
                <input type="checkbox" data-chk="${r.id}" ${state.reserves.has(r.id) ? "checked" : ""} style="margin-top:0.2rem;" />
                <span>${escapeHtml(r.label)}</span>
              </label>`
            ).join("")}
          </div>
        </div>
      `;
    } else {
      const isLime = state.alkali === "chaux";
      controls.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Poids de maïs grain sec entier : <strong data-v-corn>${state.cornKg.toFixed(1).replace(".", ",")} kg</strong></span>
            <input type="range" min="0.5" max="10" step="0.5" value="${state.cornKg}" data-r="cornKg" />
          </label>
          <div class="lab-field">
            <span>Agent alcalin (pH 11–12)</span>
            <div class="choice-pills">
              <button type="button" class="pill-btn ${isLime ? "is-active" : ""}" data-alkali="chaux">Chaux alimentaire Ca(OH)₂ (1 %)</button>
              <button type="button" class="pill-btn ${!isLime ? "is-active" : ""}" data-alkali="cendre">Cendre de feuillus tamisée (2,8 %)</button>
            </div>
          </div>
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

    controls.querySelectorAll("[data-tea]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.teaWithMeals = btn.dataset.tea === "1";
        markInteracted();
        updateResults();
      });
    });

    controls.querySelectorAll("[data-alkali]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.alkali = btn.dataset.alkali;
        markInteracted();
        updateResults();
      });
    });

    controls.querySelectorAll("[data-chk]").forEach((cb) => {
      cb.addEventListener("change", () => {
        if (cb.checked) state.reserves.add(cb.dataset.chk);
        else state.reserves.delete(cb.dataset.chk);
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
        <p class="lab-kicker">Nutrition vivrière &amp; biochimie culinaire • Chapitre 17.5</p>
        <h3>Auditeur nutritionnel d'hiver &amp; Calculateur de nixtamalisation du maïs</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="audit">1. Audit des 6 micronutriments d'hiver</button>
      <button type="button" class="pill-btn" data-tab="nixtamal">2. Calculateur de nixtamalisation (Ca(OH)₂ / cendre)</button>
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
