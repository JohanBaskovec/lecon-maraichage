import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-bilan-npk"]');

if (host) {
  let state = {
    crop: "tomate",
    moPct: 4,
    coverCrop: true,
    compostKgM2: 18, // 3 cm de compost seul -> surcharge en phosphore à corriger !
    hornGM2: 0, // corne/plume ~12-0-0
    kaliGM2: 0, // patentkali ~0-0-30
  };
  let interacted = false;
  let done = isExerciseCompletedLocal("atelier-bilan-npk");

  // Targets in g/m² (10 g/m² = 100 kg/ha)
  const CROPS = {
    tomate: { label: "Tomates / Aubergines / Courges (très exigeantes)", n: 18, p: 6.5, k: 26 },
    chou: { label: "Choux / Poireaux d'hiver (très exigeants)", n: 19, p: 6.0, k: 22 },
    carotte: { label: "Carottes / Betteraves / Laitues (moyennes)", n: 10, p: 4.5, k: 16 },
    haricot: { label: "Haricots / Petits pois (légumineuses)", n: 2, p: 3.0, k: 8 },
  };

  function compute(s) {
    const c = CROPS[s.crop];
    // Free soil supplies (g/m²)
    const soilN = s.moPct * 1.9; // 4% MO -> 7.6 g/m² (76 kg/ha)
    const coverN = s.coverCrop ? 5.5 : 0; // +55 kg N/ha
    const coverK = s.coverCrop ? 4.0 : 0;

    // Compost: 1 kg/m² -> ~1.6 g N available yr 1 (16% of 1% N), ~5.5 g P2O5, ~9.5 g K2O? Wait realistic fresh wet compost:
    // Dry matter 55%, N total 1.0% -> 10 g N/kg, 20% yr1 = 2.0 g N/kg? Actually fresh compost (~55% MS) has ~0.8% N (8g/kg) -> 20% = 1.6 g N/kg; P2O5 ~0.4% (4g/kg) * 50% = 2.0 g/kg (total 4g/kg); K2O ~0.8% (8g/kg) -> 70% = 5.6 g/kg!
    // Wait: let's check numbers with 6 kg/m² (60 t/ha, ~1 cm):
    // 6 kg/m² compost -> N_dispo = 6 * 1.1 = 6.6 g/m² (66 kg/ha); P_total = 6 * 1.2 = 7.2 g/m² (72 kg/ha); K_dispo = 6 * 2.5 = 15 g/m² (150 kg/ha).
    // If someone puts 20 kg/m² (~3.5 cm) compost alone: N = 22 g/m², P = 24 g/m² (370% of tomato need -> huge P alert!!). That matches real ITAB numbers!
    const nFromCompost = s.compostKgM2 * 1.1;
    const pFromCompost = s.compostKgM2 * 1.2;
    const kFromCompost = s.compostKgM2 * 2.5;

    // Horn/feather meal (~12% N, 85% available in season -> 0.102 g N per g)
    const nFromHorn = s.hornGM2 * 0.105;
    // Patentkali (30% K2O -> 0.30 g K per g)
    const kFromKali = s.kaliGM2 * 0.3;

    // Soil base P & K release from humus
    const soilP = s.moPct * 0.4;
    const soilK = s.moPct * 1.1;

    const totalN = Number((soilN + coverN + nFromCompost + nFromHorn).toFixed(1));
    const totalP = Number((soilP + pFromCompost).toFixed(1));
    const totalK = Number((soilK + coverK + kFromCompost + kFromKali).toFixed(1));

    const pctN = Math.round((totalN / Math.max(1, c.n)) * 100);
    const pctP = Math.round((totalP / Math.max(1, c.p)) * 100);
    const pctK = Math.round((totalK / Math.max(1, c.k)) * 100);

    const pOverload = pctP > 165;
    const nOk = s.crop === "haricot" ? totalN <= 16 : pctN >= 85 && pctN <= 135;
    const kOk = pctK >= 80 && pctK <= 150;
    const pOk = pctP >= 65 && !pOverload;
    const balanced = nOk && pOk && kOk;

    let advice = "Bilan parfaitement équilibré : vos cultures sont nourries à 100 % sans accumuler de phosphore ni gaspiller d'azote !";
    if (pOverload) {
      advice = `ALERTE SURCHARGE EN PHOSPHORE (${pctP} % du besoin) ! Réduisez la dose de compost (1–2 cm max = 6–12 kg/m²) et complétez l'azote avec l'engrais vert ou un peu de corne/plume sans P.`;
    } else if (s.crop === "haricot" && totalN > 16) {
      advice = "Trop d'azote sur des légumineuses ! Réduisez compost et corne à zéro pour laisser leurs nodosités fixer gratuitement l'azote de l'air.";
    } else if (!nOk) {
      advice = pctN < 85
        ? `Déficit en azote (${pctN} %) : activez un engrais vert légumineux ou complétez avec de la corne/farine de plume.`
        : `Excès d'azote (${pctN} %) : risque de feuillage mou, pucerons et lessivage — réduisez la corne/plume ou le compost.`;
    } else if (!kOk) {
      advice = pctK < 80
        ? `Déficit en potassium K₂O (${pctK} %) : ajoutez un paillis de consoude ou un léger complément de Patentkali pour des fruits sucrés.`
        : `Excès de potassium (${pctK} %) : allégez le Patentkali ou le compost.`;
    } else if (!pOk) {
      advice = `Léger déficit en phosphore (${pctP} %) : un petit apport de compost mûr (3–6 kg/m²) rééquilibrera la planche.`;
    }

    return { c, totalN, totalP, totalK, pctN, pctP, pctK, pOverload, balanced, advice };
  }

  function bar(label, val, target, pct, dangerHigh) {
    const clamped = Math.min(200, Math.max(0, pct));
    const cls = pct > dangerHigh ? "is-danger" : pct < 75 ? "is-warn" : "is-ok";
    const valFr = String(val).replace(".", ",");
    const targetFr = String(target).replace(".", ",");
    return `
      <div class="npk-bar-row">
        <div class="npk-bar-head">
          <span><strong>${label}</strong></span>
          <span>${valFr} g/m² / cible ${targetFr} g/m² (<strong>${pct} %</strong>)</span>
        </div>
        <div class="npk-track">
          <div class="npk-fill ${cls}" style="width:${Math.min(100, clamped / 2)}%"></div>
          <div class="npk-target-line" style="left:50%" title="100 % du besoin"></div>
        </div>
      </div>`;
  }

  function update() {
    const r = compute(state);
    if (interacted && r.balanced && !done) {
      done = true;
      recordExerciseComplete("atelier-bilan-npk");
    }

    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Bilan équilibré validé" : r.pOverload ? "⚠ Excès de P" : "Ajustez les curseurs";
    }
    const vMo = host.querySelector("[data-v-moPct]");
    if (vMo) vMo.textContent = `${state.moPct} % MO`;
    const vComp = host.querySelector("[data-v-compostKgM2]");
    if (vComp) vComp.textContent = `${state.compostKgM2} kg/m² (~${(state.compostKgM2 / 6).toFixed(1).replace(".", ",")} cm)`;
    const vHorn = host.querySelector("[data-v-hornGM2]");
    if (vHorn) vHorn.textContent = `${state.hornGM2} g/m²`;
    const vKali = host.querySelector("[data-v-kaliGM2]");
    if (vKali) vKali.textContent = `${state.kaliGM2} g/m²`;

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="npk-bars">
          ${bar("Azote disponible (N)", r.totalN, r.c.n, r.pctN, state.crop === "haricot" ? 800 : 135)}
          ${bar("Phosphore (P₂O₅)", r.totalP, r.c.p, r.pctP, 165)}
          ${bar("Potassium (K₂O)", r.totalK, r.c.k, r.pctK, 150)}
        </div>

        <div class="lab-feedback ${r.balanced ? "is-ok" : "is-warn"}" role="status">
          ${escapeHtml(r.advice)}
        </div>
      `;
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calculateur de bilan N · P · K • Chapitre 16.4</p>
          <h3>Équilibrez vos apports organiques sans surcharger en phosphore</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Culture visée sur la planche</span>
          <select class="season-select" data-s="crop">
            ${Object.entries(CROPS)
              .map(([k, v]) => `<option value="${k}" ${state.crop === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>

        <label class="lab-field">
          <span>Matière organique du sol : <strong data-v-moPct>${state.moPct} % MO</strong></span>
          <input type="range" min="2" max="6" step="1" value="${state.moPct}" data-r="moPct" />
        </label>

        <label class="lab-field">
          <span>Compost mûr : <strong data-v-compostKgM2>${state.compostKgM2} kg/m² (~${(state.compostKgM2 / 6).toFixed(1).replace(".", ",")} cm)</strong></span>
          <input type="range" min="0" max="24" step="2" value="${state.compostKgM2}" data-r="compostKgM2" />
        </label>

        <label class="lab-field">
          <span>Corne / farine de plume (N sans P) : <strong data-v-hornGM2>${state.hornGM2} g/m²</strong></span>
          <input type="range" min="0" max="100" step="10" value="${state.hornGM2}" data-r="hornGM2" />
        </label>

        <label class="lab-field">
          <span>Patentkali / équiv. consoude (K + Mg) : <strong data-v-kaliGM2>${state.kaliGM2} g/m²</strong></span>
          <input type="range" min="0" max="60" step="5" value="${state.kaliGM2}" data-r="kaliGM2" />
        </label>

        <label class="lab-field lab-checkbox-field">
          <input type="checkbox" ${state.coverCrop ? "checked" : ""} data-b="coverCrop" />
          <span>Précédent engrais vert avec légumineuses (+55 kg N/ha)</span>
        </label>
      </div>

      <div data-output></div>
    `;

    update();

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        interacted = true;
        state[inp.dataset.r] = Number(inp.value);
        update();
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        interacted = true;
        state[sel.dataset.s] = sel.value;
        update();
      });
    });
    host.querySelectorAll("[data-b]").forEach((cb) => {
      cb.addEventListener("change", () => {
        interacted = true;
        state[cb.dataset.b] = cb.checked;
        update();
      });
    });
  }

  init();
}
