import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-solaire-thermique"]');

if (host) {
  const CLIMATES = {
    nord: { label: "Nord / Nord-Ouest / Bretagne (ensoleillement modéré)", irrAnnual: 1150, irrSummer: 4.6 },
    centre: { label: "Centre / Ouest / Est tempéré", irrAnnual: 1320, irrSummer: 5.3 },
    sud: { label: "Sud / Méditerranée / Sud-Ouest", irrAnnual: 1680, irrSummer: 6.4 },
    montagne: { label: "Montagne / altitude (hivers froids, soleil vif)", irrAnnual: 1450, irrSummer: 5.5 },
  };

  const state = {
    climate: "centre",
    collectorM2: 3.0,
    stoveMassT: 2.0, // tonnes d'inertie poêle de masse / RMH
    woodHeatNeedKwh: 6000, // besoin annuel chauffage kWh
    jeanPainM3: 25, // m³ de broyat vert pour comparaison réaliste
  };

  let done = isExerciseCompletedLocal("atelier-solaire-thermique");
  let interactions = 0;

  function compute() {
    const cl = CLIMATES[state.climate];
    // Rendement optique & système réel d'un CESI bien incliné (55-65°) ≈ 52 % net annuel, ~58 % belle journée
    const annualSolarKwh = Math.round(state.collectorM2 * cl.irrAnnual * 0.52);
    const dailyHotKwhSummer = state.collectorM2 * cl.irrSummer * 0.58;
    // Chauffer 1 L d'eau de 15 °C à 55 °C (ΔT = 40 K) demande 40 * 1.163 Wh = 46,5 Wh (0,0465 kWh)
    const dailyHotLiters = Math.round(dailyHotKwhSummer / 0.0465);

    // Bois sec (< 20 % H) : ~1 800 kWh PCI brut par stère de feuillus durs
    // Poêle classique au ralenti (rendement moyen réel ~45 %) vs Poêle de masse / RMH (~85 %)
    const steresClassic = (state.woodHeatNeedKwh / (1800 * 0.45));
    const steresMass = (state.woodHeatNeedKwh / (1800 * 0.85));
    const autonomyH = Math.round(8 + state.stoveMassT * 6.5);

    // Comparaison réaliste compost Jean Pain & biogaz
    const jpViable = state.jeanPainM3 >= 20;
    const jpMassT = Math.round(state.jeanPainM3 * 0.45); // ~450 kg/m³ broyat frais humide
    const jpPowerKw = jpViable ? (state.jeanPainM3 * 0.032) : (state.jeanPainM3 * 0.02);
    const jpMonths = state.jeanPainM3 < 10 ? 2 : state.jeanPainM3 < 20 ? 4 : Math.min(10, Math.round(state.jeanPainM3 * 0.22));

    const notes = [];
    notes.push(`Solaire thermique (${state.collectorM2.toFixed(1).replace(".", ",")} m² plein Sud à 55–65°) : ~${dailyHotLiters} L/jour d'eau à 55 °C par belle journée (~${annualSolarKwh.toLocaleString("fr-FR")} kWh/an gratuits, rendement ~50–60 % contre ~20 % en PV).`);
    notes.push("Sécurités CESI thermosiphon : ballon IMPÉRATIVEMENT plus haut que le capteur (Δh ≥ 30–50 cm), pente montante continue, circuit glycol alimentaire ou drainback contre le gel, et montée régulière > 55–60 °C (anti-légionelles) + mitigeur thermostatique.");
    notes.push(`Poêle de masse / RMH (${state.stoveMassT.toFixed(1).replace(".", ",")} t) : pour ${state.woodHeatNeedKwh.toLocaleString("fr-FR")} kWh/an, il ne faut que ~${steresMass.toFixed(1).replace(".", ",")} stères de bois sec (< 20 % H) contre ~${steresClassic.toFixed(1).replace(".", ",")} stères dans un poêle étouffé, avec ~${autonomyH} h de restitution douce. Maintenir les fumées > 100–120 °C, DTU 24.1, prise d'air extérieure et détecteur de CO.`);
    if (jpViable) {
      notes.push(`Compost Jean Pain (${state.jeanPainM3} m³ ≈ ${jpMassT} tonnes de broyat vert) : peut fournir ~${jpPowerKw.toFixed(1).replace(".", ",")} kW en moyenne continue d'eau tiède (45–55 °C) pendant ~${jpMonths} mois — pertinent uniquement en collectif / ressource en bois broyé abondante et gratuite.`);
    } else {
      notes.push(`⚠ Compost Jean Pain de ${state.jeanPainM3} m³ trop petit : sous 20 m³ (~10 t de broyat), le tas refroidit en ${jpMonths} mois dès qu'on prélève de la chaleur ! Quant au biogaz domestique en France, son bilan net hivernal est quasi nul (bactéries mésophiles exigeant 30–38 °C + risques CH₄/H₂S).`);
    }

    return { annualSolarKwh, dailyHotLiters, steresClassic, steresMass, autonomyH, jpViable, jpMassT, notes };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur thermique";
    }
    const setTxt = (attr, val) => {
      const el = host.querySelector(`[data-v-${attr}]`);
      if (el) el.textContent = val;
    };
    setTxt("collectorM2", `${state.collectorM2.toFixed(1).replace(".", ",")} m²`);
    setTxt("stoveMassT", `${state.stoveMassT.toFixed(1).replace(".", ",")} t`);
    setTxt("woodHeatNeedKwh", `${state.woodHeatNeedKwh.toLocaleString("fr-FR")} kWh/an`);
    setTxt("jeanPainM3", `${state.jeanPainM3} m³`);

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">ECS solaire (belle journée)</span>
            <strong class="calc-kpi-val">~${r.dailyHotLiters} L à 55 °C</strong>
            <small>~${r.annualSolarKwh.toLocaleString("fr-FR")} kWh thermiques / an</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Bois : poêle de masse / classique</span>
            <strong class="calc-kpi-val">${r.steresMass.toFixed(1).replace(".", ",")} stères (contre ${r.steresClassic.toFixed(1).replace(".", ",")})</strong>
            <small>Restitution douce ≈ ${r.autonomyH} h / flambée</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Tas Jean Pain (${state.jeanPainM3} m³)</span>
            <strong class="calc-kpi-val">${r.jpViable ? "Viable (collectif)" : "Trop petit"}</strong>
            <small>≈ ${r.jpMassT} t de broyat vert requis</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.jpViable ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-solaire-thermique", {
        climate: state.climate,
        collectorM2: state.collectorM2,
        stoveMassT: state.stoveMassT,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Énergie thermique sobre • Chapitre 32.3</p>
        <h3>Dimensionner son solaire thermique ECS, son poêle de masse &amp; tester le bilan Jean Pain</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Climat en France</span>
        <select class="season-select" data-s="climate">
          ${Object.entries(CLIMATES).map(([k, v]) => `<option value="${k}" ${state.climate === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Surface du capteur solaire thermique : <strong data-v-collectorM2></strong></span>
        <input type="range" min="1" max="8" step="0.5" value="${state.collectorM2}" data-r="collectorM2" />
      </label>
      <label class="lab-field">
        <span>Masse du poêle / banc en terre : <strong data-v-stoveMassT></strong></span>
        <input type="range" min="0.8" max="3.5" step="0.2" value="${state.stoveMassT}" data-r="stoveMassT" />
      </label>
      <label class="lab-field">
        <span>Besoin annuel de chauffage de l'habitat : <strong data-v-woodHeatNeedKwh></strong></span>
        <input type="range" min="2000" max="14000" step="500" value="${state.woodHeatNeedKwh}" data-r="woodHeatNeedKwh" />
      </label>
      <label class="lab-field">
        <span>Volume du tas de broyat Jean Pain testé : <strong data-v-jeanPainM3></strong></span>
        <input type="range" min="5" max="50" step="5" value="${state.jeanPainM3}" data-r="jeanPainM3" />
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
