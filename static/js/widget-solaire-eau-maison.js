import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-solaire-eau-maison"]');

if (host) {
  const REGIONS = {
    nord: { label: "Nord / Bretagne / Est", summerH: 4.5, winterH: 0.9, rainMm: 800 },
    centre: { label: "Centre / Ouest tempéré", summerH: 5.0, winterH: 1.2, rainMm: 750 },
    sud: { label: "Sud / Méditerranée", summerH: 5.8, winterH: 2.0, rainMm: 620 },
    montagne: { label: "Montagne (ensoleillé mais froid)", summerH: 5.2, winterH: 1.6, rainMm: 1050 },
  };

  const PROFILES = {
    van: { label: "Van / tiny ultra-sobre", baseWh: 700, roofM2: 6, people: 1 },
    tiny: { label: "Tiny house / roulotte 4 saisons", baseWh: 1800, roofM2: 18, people: 2 },
    maison_sobre: { label: "Maison autonome sobre (2–3 personnes)", baseWh: 3800, roofM2: 80, people: 2 },
    famille: { label: "Grande maison sobre (4 personnes)", baseWh: 5500, roofM2: 110, people: 4 },
  };

  const state = {
    profile: "maison_sobre",
    region: "centre",
    autonomyDays: 3,
    roofM2: 80,
    people: 2,
    dryToilets: true,
    dailyWh: 3800,
  };

  let done = isExerciseCompletedLocal("atelier-solaire-eau-maison");
  let interactions = 0;

  function compute() {
    const reg = REGIONS[state.region];
    const volt = state.dailyWh <= 1000 ? 12 : state.dailyWh <= 2500 ? 24 : 48;
    const eff = 0.8;
    // Solar PV sizing for summer vs winter (tilt lat+15° boosts winter slightly ~+15%)
    const pvSummerWc = Math.ceil((state.dailyWh / (reg.summerH * eff)) / 50) * 50;
    const pvWinterWc = Math.ceil((state.dailyWh / (reg.winterH * 1.15 * eff)) / 100) * 100;

    // LiFePO4 battery (80 % DoD, 0.90 inverter efficiency)
    const battKwh = Math.max(0.6, Number(((state.dailyWh * state.autonomyDays) / (1000 * 0.8 * 0.9)).toFixed(1)));
    const battAh = Math.ceil((battKwh * 1000) / volt);

    // Rainwater sizing
    const rainCollectedM3 = Math.round((state.roofM2 * reg.rainMm * 0.85) / 1000);
    const literPerPersDay = state.dryToilets ? 55 : 110;
    const annualNeedM3 = Math.round((state.people * literPerPersDay * 365) / 1000);
    const coveragePct = Math.min(100, Math.round((rainCollectedM3 / Math.max(1, annualNeedM3)) * 100));
    const isVanSmallRoof = state.roofM2 <= 12;
    const tankM3 = isVanSmallRoof
      ? 0
      : Math.max(2, Math.min(30, Math.round((state.people * literPerPersDay * 75) / 1000)));
    const tankLabel = isVanSmallRoof ? "Réserve embarquée 60–120 L" : `Citerne conseillée : ~${tankM3} m³`;

    const notes = [];
    let verdict = "ok";
    if (pvWinterWc > pvSummerWc * 2.8) {
      verdict = "warn";
      notes.push(`Écart saisonnier majeur : ${pvSummerWc.toLocaleString("fr-FR")} Wc suffisent l'été, mais ${pvWinterWc.toLocaleString("fr-FR")} Wc seraient requis en décembre plein ! Un petit groupe électrogène inverter d'appoint réduit fortement le surcoût.`);
    } else {
      notes.push(`Inclinaison optimale en site isolé : plein Sud à latitude +10–15° (~55–65°) pour favoriser l'hiver.`);
    }
    notes.push(`Tension recommandée : ${volt} V — batterie LiFePO₄ maintenue > 0 °C à la charge (BMS antigel) + fusible DC à < 15 cm du (+) batterie.`);
    if (isVanSmallRoof) {
      notes.push(`Toiture très réduite (${state.roofM2} m², format van) : on ne collecte pas l'eau en citerne enterrée ; prévoyez un réservoir embarqué de 60 à 120 L rempli aux bornes d'eau potable.`);
    } else if (coveragePct >= 95) {
      notes.push(`Eau de pluie : ${rainCollectedM3} m³/an collectés pour ${annualNeedM3} m³/an consommés (${state.dryToilets ? "toilettes sèches incluses" : "WC à eau"}) → autonomie annuelle très confortable avec ~${tankM3} m³ enterrés !`);
    } else {
      notes.push(`Eau de pluie : ${rainCollectedM3} m³/an collectés contre ${annualNeedM3} m³/an visés (${coveragePct} % couverts) → passer aux toilettes sèches ou ajouter une surface de toiture (grange/hangar) double l'autonomie !`);
    }
    return { volt, pvSummerWc, pvWinterWc, battKwh, battAh, rainCollectedM3, annualNeedM3, coveragePct, tankLabel, notes, verdict };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Dimensionneur complet";
    }
    const setTxt = (sel, txt) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setTxt("[data-v-dailyWh]", `${state.dailyWh.toLocaleString("fr-FR")} Wh/jour`);
    setTxt("[data-v-autonomyDays]", `${state.autonomyDays} jour${state.autonomyDays > 1 ? "s" : ""}`);
    setTxt("[data-v-roofM2]", `${state.roofM2} m²`);
    setTxt("[data-v-people]", `${state.people} personne${state.people > 1 ? "s" : ""}`);

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Champ PV (été / décembre)</span>
            <strong class="calc-kpi-val">${(r.pvSummerWc / 1000).toFixed(1).replace(".", ",")} / ${(r.pvWinterWc / 1000).toFixed(1).replace(".", ",")} kWc</strong>
            <small>Tension du système : <strong>${r.volt} V</strong></small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Batterie LiFePO₄ (${state.autonomyDays} jour${state.autonomyDays > 1 ? "s" : ""})</span>
            <strong class="calc-kpi-val">${r.battKwh.toString().replace(".", ",")} kWh</strong>
            <small>≈ ${r.battAh} Ah en ${r.volt} V (80 % DoD)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Eau de pluie &amp; réserve</span>
            <strong class="calc-kpi-val">${r.rainCollectedM3} m³/an (${r.coveragePct} %)</strong>
            <small>${escapeHtml(r.tankLabel)}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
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
      recordExerciseComplete("atelier-solaire-eau-maison", { dailyWh: state.dailyWh, roofM2: state.roofM2 });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Autonomie eau &amp; électricité • Chapitre 29.5</p>
        <h3>Dimensionner votre solaire autonome (12/24/48 V) et votre citerne d'eau de pluie</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Profil de départ</span>
        <select class="season-select" data-s="profile">
          ${Object.entries(PROFILES).map(([k, v]) => `<option value="${k}" ${state.profile === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Région climatique</span>
        <select class="season-select" data-s="region">
          ${Object.entries(REGIONS).map(([k, v]) => `<option value="${k}" ${state.region === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Besoin électrique : <strong data-v-dailyWh></strong></span>
        <input type="range" min="400" max="8000" step="100" value="${state.dailyWh}" data-r="dailyWh" />
      </label>
      <label class="lab-field">
        <span>Autonomie de la batterie : <strong data-v-autonomyDays></strong></span>
        <input type="range" min="1" max="5" step="1" value="${state.autonomyDays}" data-r="autonomyDays" />
      </label>
      <label class="lab-field">
        <span>Toiture projetée : <strong data-v-roofM2></strong></span>
        <input type="range" min="6" max="180" step="2" value="${state.roofM2}" data-r="roofM2" />
      </label>
      <label class="lab-field">
        <span>Occupants : <strong data-v-people></strong></span>
        <input type="range" min="1" max="6" step="1" value="${state.people}" data-r="people" />
      </label>
    </div>
    <label style="display:inline-flex;align-items:center;gap:0.5rem;margin-top:0.65rem;font-size:0.92rem;cursor:pointer;">
      <input type="checkbox" data-c="dryToilets" checked />
      <span>Toilettes sèches installées (~55 L/pers./jour au lieu de ~110 L)</span>
    </label>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelector('[data-s="profile"]').addEventListener("change", (e) => {
    const p = PROFILES[e.target.value];
    state.profile = e.target.value;
    state.dailyWh = p.baseWh;
    state.roofM2 = p.roofM2;
    state.people = p.people;
    host.querySelector('[data-r="dailyWh"]').value = state.dailyWh;
    host.querySelector('[data-r="roofM2"]').value = state.roofM2;
    host.querySelector('[data-r="people"]').value = state.people;
    markInteracted();
    update();
  });
  host.querySelector('[data-s="region"]').addEventListener("change", (e) => {
    state.region = e.target.value;
    markInteracted();
    update();
  });
  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });
  host.querySelector('[data-c="dryToilets"]').addEventListener("change", (e) => {
    state.dryToilets = e.target.checked;
    markInteracted();
    update();
  });

  update();
}
