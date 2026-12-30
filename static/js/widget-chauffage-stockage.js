import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-chauffage-stockage"]');

if (host) {
  const INSUL = {
    passoire: { label: "Ancienne non isolée", g: 1.5, kwhM2: 190 },
    moyen: { label: "Isolée années 1990–2005", g: 0.9, kwhM2: 95 },
    moderne: { label: "Bien isolée (RT2012 / RE2020)", g: 0.55, kwhM2: 45 },
    passive: { label: "Bioclimatique / passive", g: 0.25, kwhM2: 15 },
  };

  const state = {
    tab: "chauffage",
    surfaceM2: 90,
    insul: "moderne",
    people: 2,
    months: 6,
  };

  let done = isExerciseCompletedLocal("atelier-chauffage-stockage");
  let interactions = 0;

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Atelier interactif";
    }
    host.querySelectorAll("[data-tab-btn]").forEach((b) => {
      const active = b.dataset.tabBtn === state.tab;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    ["chauffage", "pantry"].forEach((k) => {
      const p = host.querySelector(`[data-panel="${k}"]`);
      if (p) p.hidden = state.tab !== k;
    });

    const setTxt = (sel, txt) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setTxt("[data-v-surfaceM2]", `${state.surfaceM2} m²`);
    setTxt("[data-v-people]", `${state.people} personne${state.people > 1 ? "s" : ""}`);
    setTxt("[data-v-months]", `${state.months} mois`);

    const out = host.querySelector("[data-output]");
    if (!out) return;

    if (state.tab === "chauffage") {
      const ins = INSUL[state.insul];
      const annualKwh = Math.round(state.surfaceM2 * ins.kwhM2);
      // Peak power estimate at ΔT = 26°C (19°C inside vs -7°C outside), ceiling height 2.5m
      const peakKw = Number(((ins.g * state.surfaceM2 * 2.5 * 26) / 1000).toFixed(1));
      // Dry hardwood ≈ 2050 kWh/stère, stove real efficiency ≈ 0.80
      const steresClassic = Number((annualKwh / (2050 * 0.78)).toFixed(1));
      const steresMasse = Number((annualKwh / (2050 * 0.88)).toFixed(1));
      const elecPacKwh = Math.round(annualKwh / 3.5);
      const verdict = state.insul === "passoire" ? "warn" : "ok";

      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Besoin chauffage estimé</span>
            <strong class="calc-kpi-val">${annualKwh.toLocaleString("fr-FR")} kWh/an</strong>
            <small>Puissance pic (−7 °C) : ~${peakKw.toString().replace(".", ",")} kW</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Bois sec (H &lt; 20 %)</span>
            <strong class="calc-kpi-val">${steresMasse.toString().replace(".", ",")} – ${steresClassic.toString().replace(".", ",")} stères</strong>
            <small>Poêle de masse (88 %) / poêle (78 %)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Équivalent PAC (SCOP 3,5)</span>
            <strong class="calc-kpi-val">${elecPacKwh.toLocaleString("fr-FR")} kWh électriques</strong>
            <small>Exige raccordement réseau</small>
          </div>
        </div>
        <div class="lab-diagnosis ${verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          ${state.insul === "passoire"
            ? "Priorité absolue : isoler combles, murs et traquer les fuites d'air AVANT de changer de poêle ! Passer de « passoire » à « bien isolée » divise vos stères par 4."
            : "Rappel sécurité : bois sec H < 20 %, allumage par le haut (top-down), ramonage régulier et détecteur CO indispensable dans la pièce de vie."}
        </div>
      `;
    } else {
      const m = state.people * state.months;
      const grainsKg = Math.round(m * 4.5);
      const legumesKg = Math.round(m * 1.8);
      const oilL = Math.max(1, Math.round(m * 0.6));
      const jars = Math.round(m * 5);
      const rootsKg = Math.round(m * 5);
      const waterEmergencyL = state.people * 3 * 7;

      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Placard sec (verre / métal)</span>
            <strong class="calc-kpi-val">${grainsKg} kg de céréales</strong>
            <small>+ ${legumesKg} kg de légumineuses · ${oilL} L d'huile</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Caveau / cellier (10–16 °C)</span>
            <strong class="calc-kpi-val">${jars} bocaux</strong>
            <small>+ ~${rootsKg} kg de racines / pommes de terre / courges</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Réserve d'eau potable (7 j)</span>
            <strong class="calc-kpi-val">${waterEmergencyL} L</strong>
            <small>3 L/pers./jour (rotation régulière)</small>
          </div>
        </div>
        <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
          Règle d'or : zéro carton/sachet fin (mites &amp; souris), rotation <strong>PEPS/FIFO</strong>, séparation pommes/carottes (éthylène) et contrôle du « plop » de chaque bocal à l'ouverture.
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-chauffage-stockage", { insul: state.insul, tab: state.tab });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Thermique &amp; garde-manger • Chapitre 29.6</p>
        <h3>Estimer vos besoins de chauffage et dimensionner votre garde-manger</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-tabs" role="tablist" aria-label="Onglets thermique et garde-manger" style="margin-bottom:0.9rem;">
      <button type="button" class="pill-btn is-active" role="tab" aria-selected="true" data-tab-btn="chauffage">1. Chauffage &amp; stères de bois</button>
      <button type="button" class="pill-btn" role="tab" aria-selected="false" data-tab-btn="pantry">2. Garde-manger autonome</button>
    </div>
    <div data-panel="chauffage">
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface chauffée : <strong data-v-surfaceM2></strong></span>
          <input type="range" min="15" max="200" step="5" value="${state.surfaceM2}" data-r="surfaceM2" />
        </label>
        <label class="lab-field">
          <span>Niveau d'isolation</span>
          <select class="season-select" data-s="insul">
            ${Object.entries(INSUL).map(([k, v]) => `<option value="${k}" ${state.insul === k ? "selected" : ""}>${escapeHtml(v.label)} (~${v.kwhM2} kWh/m²)</option>`).join("")}
          </select>
        </label>
      </div>
    </div>
    <div data-panel="pantry" hidden>
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Nombre de personnes : <strong data-v-people></strong></span>
          <input type="range" min="1" max="6" step="1" value="${state.people}" data-r="people" />
        </label>
        <label class="lab-field">
          <span>Horizon de réserve : <strong data-v-months></strong></span>
          <input type="range" min="1" max="12" step="1" value="${state.months}" data-r="months" />
        </label>
      </div>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-tab-btn]").forEach((b) => {
    b.addEventListener("click", () => {
      state.tab = b.dataset.tabBtn;
      markInteracted();
      update();
    });
  });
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
