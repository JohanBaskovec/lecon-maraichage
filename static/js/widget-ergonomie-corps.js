import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-ergonomie-corps"]');

if (host) {
  const POSTURES = {
    dos_rond: {
      label: "Dos rond · jambes tendues (à éviter)",
      trunkMomentKgCm: 880, // ~35 kg upper body × ~25 cm lever
      shearNote: "Flexion arrondie : cisaillement postérieur élevé sur le disque L5–S1 (risque de sciatique / hernie).",
    },
    dos_neutre: {
      label: "Dos neutre · fente / squat (recommandé)",
      trunkMomentKgCm: 360, // upright neutral torso
      shearNote: "Colonne alignée : pression répartie axialement, effort pris en charge par quadriceps et fessiers.",
    },
    torsion: {
      label: "Dos penché + torsion du tronc (danger maximal !)",
      trunkMomentKgCm: 1020,
      shearNote: "Flexion + rotation combinées : contrainte la plus destructrice sur l'anneau fibreux lombaire ! Pivotez toujours vos pieds.",
    },
  };

  const state = {
    loadKg: 15,
    leverCm: 45,
    posture: "dos_rond",
    heightCm: 175,
  };

  let done = isExerciseCompletedLocal("atelier-ergonomie-corps");
  let interactions = 0;

  function compute() {
    const p = POSTURES[state.posture];
    // Simplified biomechanical equilibrium around L5-S1 (extensor internal moment arm ≈ 5 cm)
    const internalArmCm = 5.0;
    const upperBodyKg = 35;
    const muscleForceKg = (state.loadKg * state.leverCm + p.trunkMomentKgCm) / internalArmCm;
    const axialCompKg = Math.round(muscleForceKg + state.loadKg + upperBodyKg);

    // NIOSH-inspired indicative thresholds (~340 kg ≈ 3.4 kN action limit for acute lumbar disc stress)
    let riskLevel = "Zone sûre (compression maîtrisée)";
    let isDanger = false;
    let isWarn = false;
    if (axialCompKg >= 340 || state.posture === "torsion") {
      riskLevel = "Zone rouge : surcharge discale aiguë !";
      isDanger = true;
      isWarn = true;
    } else if (axialCompKg >= 230 || state.posture === "dos_rond") {
      riskLevel = "Zone orange : usure chronique à réduire";
      isWarn = true;
    }

    // Personalized anthropometric ergonomic heights
    const handleMinCm = Math.round(state.heightCm * 0.84);
    const handleMaxCm = Math.round(state.heightCm * 0.93);
    const tableLightCm = Math.round(state.heightCm * 0.54);
    const tableHeavyCm = Math.round(state.heightCm * 0.48);

    const tips = [p.shearNote];
    if (state.loadKg > 15) {
      tips.push(`Caisse trop lourde (${state.loadKg} kg) : plafonnez vos caisses de récolte à 12–15 kg maximum ou utilisez une charrette maraîchère à 2 roues !`);
    }
    if (state.leverCm > 25) {
      tips.push(`Bras de levier excessif (${state.leverCm} cm) : rapprochez la caisse contre votre nombril (15–20 cm) pour faire chuter immédiatement la charge lombaire.`);
    }
    tips.push(
      `Vos réglages sur mesure (pour ${state.heightCm} cm) : manches longs (râteau, sarcloir) de ${handleMinCm} à ${handleMaxCm} cm · table de semis/lavage à ~${tableLightCm} cm · établi de force à ~${tableHeavyCm} cm.`
    );

    return { axialCompKg, riskLevel, isDanger, isWarn, handleMinCm, handleMaxCm, tableLightCm, tips };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur L5–S1";
    }

    const vLoad = host.querySelector("[data-v-load]");
    if (vLoad) vLoad.textContent = `${state.loadKg} kg`;
    const vLever = host.querySelector("[data-v-lever]");
    if (vLever) vLever.textContent = `${state.leverCm} cm`;
    const vHeight = host.querySelector("[data-v-height]");
    if (vHeight) vHeight.textContent = `${state.heightCm} cm`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Compression estimée L5–S1</span>
            <strong class="calc-kpi-val ${r.isDanger ? "is-danger" : ""}">≈ ${r.axialCompKg} kg</strong>
            <small>${escapeHtml(r.riskLevel)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Manches longs (épaule–menton)</span>
            <strong class="calc-kpi-val">${r.handleMinCm} – ${r.handleMaxCm} cm</strong>
            <small>Travail debout sans courber le dos</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Table semis / lavage légumes</span>
            <strong class="calc-kpi-val">≈ ${r.tableLightCm} cm</strong>
            <small>À hauteur des poignets / coudes −8 cm</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.isWarn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-ergonomie-corps", {
        posture: state.posture,
        loadKg: state.loadKg,
        leverCm: state.leverCm,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Biomécanique &amp; ergonomie • Chapitre 35.1</p>
        <h3>Simulateur lombaire L5–S1 &amp; calcul de vos hauteurs d'outils / établi</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Posture adoptée</span>
        <select class="season-select" data-s="posture">
          ${Object.entries(POSTURES).map(([k, v]) => `<option value="${k}" ${state.posture === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Poids de la charge : <strong data-v-load></strong></span>
        <input type="range" min="4" max="30" step="1" value="${state.loadKg}" data-r="loadKg" />
      </label>
      <label class="lab-field">
        <span>Distance charge → lombaires : <strong data-v-lever></strong></span>
        <input type="range" min="15" max="60" step="5" value="${state.leverCm}" data-r="leverCm" />
      </label>
      <label class="lab-field">
        <span>Votre taille : <strong data-v-height></strong></span>
        <input type="range" min="150" max="200" step="2" value="${state.heightCm}" data-r="heightCm" />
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
