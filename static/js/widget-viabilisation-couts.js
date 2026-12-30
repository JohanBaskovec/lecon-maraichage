import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-viabilisation-couts"]');

if (host) {
  const ANC_OPTIONS = {
    collectif: { label: "Tout-à-l'égout (PFAC + raccordement)", baseMin: 2500, baseMax: 7500 },
    epandage: { label: "ANC : Fosse toutes eaux + épandage", baseMin: 6000, baseMax: 9500 },
    filtre_plante: { label: "ANC : Filtre planté agréé (zéro électricité)", baseMin: 9000, baseMax: 14500 },
    micro_station: { label: "ANC : Micro-station (consommation 24 h/24)", baseMin: 8000, baseMax: 13000 },
  };

  const state = {
    distanceM: 20,
    soilType: "normal", // normal | roche
    elecMode: "mono", // mono | tri
    sanitation: "epandage",
  };

  let done = isExerciseCompletedLocal("atelier-viabilisation-couts");
  let interactions = 0;

  function compute() {
    const trenchPerMMin = state.soilType === "roche" ? 110 : 50;
    const trenchPerMMax = state.soilType === "roche" ? 185 : 85;
    const trenchMin = state.distanceM * trenchPerMMin;
    const trenchMax = state.distanceM * trenchPerMMax;

    const elecBaseMin = state.elecMode === "tri" ? 2100 : 1400;
    const elecBaseMax = state.elecMode === "tri" ? 4200 : 3000;
    const longCablePenalty = state.distanceM > 30 ? (state.distanceM - 30) * 35 : 0;

    const waterMin = 1200;
    const waterMax = 2800;
    const telecomMin = 400;
    const telecomMax = 1200;

    const san = ANC_OPTIONS[state.sanitation];
    const totalMin = Math.round((trenchMin + elecBaseMin + longCablePenalty + waterMin + telecomMin + san.baseMin) / 100) * 100;
    const totalMax = Math.round((trenchMax + elecBaseMax + longCablePenalty * 1.4 + waterMax + telecomMax + san.baseMax) / 100) * 100;

    const notes = [];
    let verdict = "ok";
    if (state.distanceM > 30) {
      verdict = "warn";
      notes.push(`Distance > 30 m (${state.distanceM} m) : branchement Enedis Type 2 (disjoncteur en limite de propriété) et câble privé de forte section à prévoir.`);
    }
    if (state.distanceM > 100) {
      notes.push("Alerte réseau (> 100 m) : vérifiez impérativement le CUb avant l'achat — l'extension du réseau public peut coûter plusieurs dizaines de milliers d'euros !");
    }
    if (state.soilType === "roche") {
      notes.push("Sol rocheux : majoration brise-roche hydraulique (BRH) incluse sur la tranchée VRD.");
    }
    notes.push("Codes couleur des gaines : Rouge (électricité ≥ 50 cm / 85 cm sous zone carrossable) · Vert (télécom, écart ≥ 20 cm) · Bleu (eau hors gel 0,8–1,0 m) · Marron (EU pente 2 %, toujours sous l'eau potable).");
    notes.push("Conformités : Consuel (NF C 15-100, terre ≤ 100 Ω, 30 mA) + SPANC (si ANC) obligatoires avant emménagement.");
    return { trenchMin, trenchMax, totalMin, totalMax, notes, verdict };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Estimateur VRD";
    }
    const vDist = host.querySelector("[data-v-distanceM]");
    if (vDist) vDist.textContent = `${state.distanceM} m`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Tranchée commune VRD</span>
            <strong class="calc-kpi-val">${r.trenchMin.toLocaleString("fr-FR")} – ${r.trenchMax.toLocaleString("fr-FR")} €</strong>
            <small>${state.distanceM} m (${state.soilType === "roche" ? "rocheux / BRH" : "terre meuble"})</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Assainissement choisi</span>
            <strong class="calc-kpi-val">${ANC_OPTIONS[state.sanitation].baseMin.toLocaleString("fr-FR")} – ${ANC_OPTIONS[state.sanitation].baseMax.toLocaleString("fr-FR")} €</strong>
            <small>${state.sanitation === "collectif" ? "PFAC + raccordement privé" : "Étude de sol & SPANC inclus"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Budget global indicatif</span>
            <strong class="calc-kpi-val">${r.totalMin.toLocaleString("fr-FR")} – ${r.totalMax.toLocaleString("fr-FR")} €</strong>
            <small>Hors tableau électrique intérieur</small>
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
      recordExerciseComplete("atelier-viabilisation-couts", { distanceM: state.distanceM, sanitation: state.sanitation });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Viabilisation &amp; VRD • Chapitre 33.3</p>
        <h3>Estimer le coût réel de raccordement (eau, électricité, fibre &amp; assainissement)</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Distance voirie → maison : <strong data-v-distanceM></strong></span>
        <input type="range" min="5" max="120" step="5" value="${state.distanceM}" data-r="distanceM" />
      </label>
      <label class="lab-field">
        <span>Nature du sous-sol</span>
        <select class="season-select" data-s="soilType">
          <option value="normal">Terre / argile standard</option>
          <option value="roche">Roche dure (brise-roche)</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Branchement Enedis</span>
        <select class="season-select" data-s="elecMode">
          <option value="mono">Monophasé (6–12 kVA)</option>
          <option value="tri">Triphasé (atelier / grosse PAC)</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Assainissement</span>
        <select class="season-select" data-s="sanitation">
          ${Object.entries(ANC_OPTIONS).map(([k, v]) => `<option value="${k}" ${state.sanitation === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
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
