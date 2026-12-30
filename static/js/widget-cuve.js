import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { computeRainwaterTank } from "./agronomy-math.js";

const host = document.querySelector('[data-widget="calculateur-cuve"]');

if (host) {
  let state = {
    roofAreaM2: 30,
    annualRainMm: 650,
    summerShare: 0.22,
    beds: 4,
    bedLengthM: 4,
    mulched: true,
    tankLiters: 1000,
    checked: false,
  };
  let done = isExerciseCompletedLocal("calculateur-cuve");

  const PRESETS = [
    { label: "Océanique (850 mm)", rain: 850, summerShare: 0.18 },
    { label: "Tempéré (650 mm)", rain: 650, summerShare: 0.22 },
    { label: "Continental (750 mm)", rain: 750, summerShare: 0.30 },
    { label: "Méditerranéen (500 mm)", rain: 500, summerShare: 0.08 },
  ];

  function render() {
    const r = computeRainwaterTank(state);
    const toneClass = r.tankOversized ? "is-warn" : r.autonomyWeeks >= 4 ? "is-ok" : "is-warn";
    const weeksFr = String(r.autonomyWeeks).replace(".", ",");
    const areaFr = String(r.gardenAreaM2).replace(".", ",");
    const verdict =
      r.autonomyWeeks >= 6
        ? `Excellente autonomie ! Avec ${r.effectiveTankL.toLocaleString("fr-FR")} L stockés sur sol ${
            state.mulched ? "paillé" : "nu"
          }, vous tenez ${weeksFr} semaines sèches complètes sans ouvrir le robinet du réseau.`
        : r.autonomyWeeks >= 3
          ? `Bonne réserve intermédiaire (${weeksFr} semaines sèches). ${
              !state.mulched
                ? "Activez le paillage 10 cm : il double instantanément votre autonomie !"
                : r.roofLimited
                  ? `Votre toiture limite le remplissage hivernal à ~${r.recommendedTankL.toLocaleString("fr-FR")} L (pour un besoin 5 sem. de ${r.rawRecommendedTankL.toLocaleString("fr-FR")} L) : raccorder une seconde gouttière ou un abri augmente directement votre stock.`
                  : `Pour viser 5 semaines sans pluie, une cuve d'environ ${r.recommendedTankL.toLocaleString("fr-FR")} L est idéale.`
            }`
          : `Réserve courte (${weeksFr} semaine${r.autonomyWeeks >= 2 ? "s" : ""} sans pluie). ${
              !state.mulched
                ? "Priorité n° 1 : paillez à 10 cm pour diviser votre consommation par deux avant même d'agrandir la cuve !"
                : r.roofLimited || state.tankLiters >= r.recommendedTankL
                  ? `Votre toiture actuelle plafonne le remplissage hivernal à ~${r.recommendedTankL.toLocaleString("fr-FR")} L (besoin 5 sem. : ${r.rawRecommendedTankL.toLocaleString("fr-FR")} L) : raccordez une surface de toit supplémentaire (ou réduisez la surface irriguée) plutôt que de surdimensionner la cuve.`
                  : `Envisagez de coupler une cuve supplémentaire pour approcher ${r.recommendedTankL.toLocaleString("fr-FR")} L.`
            }`;

    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Calculateur validé" : "Simulation interactive";
    }
    host.querySelectorAll("[data-rain]").forEach((btn) => {
      btn.classList.toggle("is-active", state.annualRainMm === Number(btn.dataset.rain));
    });
    const setV = (k, t) => {
      const el = host.querySelector(`[data-v-${k}]`);
      if (el) el.textContent = t;
    };
    setV("roofAreaM2", `${state.roofAreaM2} m²`);
    setV("annualRainMm", `${state.annualRainMm} mm/an`);
    setV("beds", `${state.beds}`);
    setV("bedLengthM", `${state.bedLengthM} m`);
    setV("tankLiters", `${state.tankLiters.toLocaleString("fr-FR")} L`);
    const rainInput = host.querySelector('[data-field="annualRainMm"]');
    if (rainInput && Number(rainInput.value) !== state.annualRainMm) {
      rainInput.value = String(state.annualRainMm);
    }

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Eau récupérable / an</span>
            <strong class="calc-kpi-val">${r.annualCollectL.toLocaleString("fr-FR")} L</strong>
            <small>dont ~${r.summerCollectL.toLocaleString("fr-FR")} L en été (${Math.round(state.summerShare * 100)} %)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Besoin d'été (${areaFr} m²)</span>
            <strong class="calc-kpi-val">${r.weeklyNeedL.toLocaleString("fr-FR")} L / semaine</strong>
            <small>${r.summerNeed12WeeksL.toLocaleString("fr-FR")} L sur 12 semaines</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Autonomie sèche (${r.tankOversized ? "stock réel" : "cuve pleine"})</span>
            <strong class="calc-kpi-val">${weeksFr} ${r.autonomyWeeks >= 2 ? "semaines" : "semaine"}</strong>
            <small>Couverture estivale estimée : ${r.coveragePct} %</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">${r.roofLimited ? "Cuve maximale remplissable (toit limitant)" : "Cuve conseillée (5 semaines sans pluie)"}</span>
            <strong class="calc-kpi-val">${r.recommendedTankL.toLocaleString("fr-FR")} L</strong>
            <small>${r.roofLimited ? `Besoin 5 semaines : ${r.rawRecommendedTankL.toLocaleString("fr-FR")} L` : "Cuve opaque + filtre crapaudine"}</small>
          </div>
        </div>

        ${
          r.tankOversized
            ? `<div class="lab-diagnosis is-warn" aria-live="polite">
                 <p><strong>⚠ Cuve surdimensionnée par rapport à votre toiture :</strong> votre toit ne capte que ${r.offSeasonCollectL.toLocaleString("fr-FR")} L hors été (pour ${r.tank.toLocaleString("fr-FR")} L de cuve). La cuve ne se remplira jamais entièrement : l'autonomie et la couverture sont calculées sur ${r.effectiveTankL.toLocaleString("fr-FR")} L réellement stockables.</p>
               </div>`
            : ""
        }

        <div class="lab-diagnosis ${toneClass}" aria-live="polite">
          <p>${escapeHtml(verdict)}</p>
        </div>
      `;
    }
    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.textContent = done ? "✓ Dimensionnement d'eau validé" : "Valider mon dimensionnement d'eau";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calculateur hydrique • Chapitre 10.3</p>
          <h3>Dimensionner votre cuve d'eau de pluie</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <p class="lab-intro">
        Ajustez la surface de toiture disponible (cabanon, garage, maison), votre pluviométrie locale et la taille de votre potager pour comparer votre potentiel de récupération à vos besoins d'été.
      </p>

      <div class="cuve-presets" role="group" aria-label="Préréglages climatiques de pluviométrie">
        ${PRESETS.map(
          (p) => `
          <button type="button" class="pill-btn ${state.annualRainMm === p.rain ? "is-active" : ""}" data-rain="${p.rain}">
            ${escapeHtml(p.label)}
          </button>`
        ).join("")}
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface de toiture projetée au sol : <strong data-v-roofAreaM2>${state.roofAreaM2} m²</strong></span>
          <input type="range" min="6" max="150" step="2" value="${state.roofAreaM2}" data-field="roofAreaM2" />
        </label>

        <label class="lab-field">
          <span>Pluviométrie annuelle : <strong data-v-annualRainMm>${state.annualRainMm} mm/an</strong></span>
          <input type="range" min="350" max="1400" step="25" value="${state.annualRainMm}" data-field="annualRainMm" />
        </label>

        <label class="lab-field">
          <span>Nombre de planches (largeur 80 cm) : <strong data-v-beds>${state.beds}</strong></span>
          <input type="range" min="1" max="20" step="1" value="${state.beds}" data-field="beds" />
        </label>

        <label class="lab-field">
          <span>Longueur de chaque planche : <strong data-v-bedLengthM>${state.bedLengthM} m</strong></span>
          <input type="range" min="2" max="15" step="1" value="${state.bedLengthM}" data-field="bedLengthM" />
        </label>

        <label class="lab-field">
          <span>Capacité de cuve envisagée : <strong data-v-tankLiters>${state.tankLiters.toLocaleString("fr-FR")} L</strong></span>
          <input type="range" min="300" max="5000" step="100" value="${state.tankLiters}" data-field="tankLiters" />
        </label>

        <label class="lab-field lab-checkbox-field">
          <input type="checkbox" ${state.mulched ? "checked" : ""} data-field="mulched" />
          <span><strong>Planches paillées (8–10 cm)</strong> — 12 L/m²/semaine au lieu de 25 L/m² sur sol nu</span>
        </label>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-action="validate"></button>
      </div>
    `;

    render();

    host.querySelectorAll("[data-rain]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rain = Number(btn.dataset.rain);
        const preset = PRESETS.find((p) => p.rain === rain);
        state.annualRainMm = rain;
        if (preset) state.summerShare = preset.summerShare;
        render();
      });
    });

    host.querySelectorAll("[data-field]").forEach((input) => {
      const eventName = input.type === "checkbox" ? "change" : "input";
      input.addEventListener(eventName, () => {
        const key = input.dataset.field;
        state[key] = input.type === "checkbox" ? input.checked : Number(input.value);
        if (key === "annualRainMm") {
          const matchedPreset = PRESETS.find((p) => p.rain === state.annualRainMm);
          state.summerShare = matchedPreset ? matchedPreset.summerShare : 0.2;
        }
        render();
      });
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        state.checked = true;
        const r = computeRainwaterTank(state);
        recordExerciseComplete("calculateur-cuve", {
          roofAreaM2: state.roofAreaM2,
          annualRainMm: state.annualRainMm,
          gardenAreaM2: r.gardenAreaM2,
          tankLiters: state.tankLiters,
          autonomyWeeks: r.autonomyWeeks,
          mulched: state.mulched,
        });
        render();
      }
    });
  }

  init();
}
