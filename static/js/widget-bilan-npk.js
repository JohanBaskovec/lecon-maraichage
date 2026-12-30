import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { computeOrganicNpkBalance } from "./agronomy-math.js";

const host = document.querySelector('[data-widget="atelier-bilan-npk"]');

if (host) {
  let state = {
    crop: "tomate",
    moPct: 4,
    coverCrop: true,
    compostKgM2: 12, // ~2 cm de compost seul -> surcharge en phosphore à corriger !
    hornGM2: 0, // corne/plume ~12-0-0
    kaliGM2: 0, // patentkali ~0-0-30 (0,30 g K₂O par g)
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
    // Delegates to shared ITAB/COMIFER-calibrated helper:
    // - Compost: 0.8 g N/kg (~10-12% Year-1 N mineralization), 2.5 g P₂O₅/kg available, 6.0 g K₂O/kg
    // - Cover crop fixes N₂ (+5.5 g/m²) but only recycles soil K (no net K creation)
    // - Horn/feather meal: 0.10 g N per g; Patentkali: 0.30 g K₂O per g
    // - Base living-soil mineral supply (2.0 g P₂O₅/m², 6.5 g K₂O/m²)
    const { totalN, totalP, totalK, pctN, pctP, pctK, pOverload } = computeOrganicNpkBalance({
      targetN: c.n,
      targetP: c.p,
      targetK: c.k,
      moPct: s.moPct,
      coverCrop: s.coverCrop,
      compostKgM2: s.compostKgM2,
      hornGM2: s.hornGM2,
      kaliGM2: s.kaliGM2,
    });

    const nOk = s.crop === "haricot" ? s.hornGM2 === 0 && totalN <= 13 : pctN >= 85 && pctN <= 135;
    const kOk = pctK >= 80 && pctK <= 150;
    const pOk = pctP >= 65 && !pOverload;
    const balanced = nOk && pOk && kOk;

    let advice = "Bilan parfaitement équilibré : vos cultures sont nourries à 100 % sans accumuler de phosphore ni gaspiller d'azote !";
    if (pOverload) {
      advice = `ALERTE SURCHARGE EN PHOSPHORE (${pctP} % du besoin) ! Réduisez la dose de compost d'entretien (2–3 kg/m², soit ~0,5 cm/an) et complétez l'azote avec l'engrais vert ou un peu de corne/plume sans P.`;
    } else if (s.crop === "haricot" && !nOk) {
      advice =
        s.hornGM2 > 0
          ? "Jamais d'engrais azoté (corne/farine de plumes) sur des Fabacées ! Mettez la corne à 0 g/m² pour laisser leurs nodosités fixer gratuitement le diazote de l'air."
          : s.compostKgM2 > 0
            ? "Trop d'azote sur des légumineuses ! Réduisez le compost à zéro pour stimuler leurs nodosités fixatrices d'azote."
            : "Le sol seul (matière organique élevée et/ou précédent légumineux) fournit déjà beaucoup d'azote : décochez le précédent engrais vert légumineux avant haricots/pois ou placez une culture gourmande sur cette planche.";
    } else if (!nOk) {
      advice = pctN < 85
        ? `Déficit en azote (${pctN} %) : activez un engrais vert légumineux ou complétez avec de la corne/farine de plume.`
        : `Excès d'azote (${pctN} %) : risque de feuillage mou, pucerons et lessivage — réduisez la corne/plume ou le compost.`;
    } else if (!kOk) {
      advice = pctK < 80
        ? `Déficit en potassium K₂O (${pctK} %) : ajoutez un paillis de consoude (K seul) ou un léger complément de Patentkali (K + Mg) pour des fruits sucrés.`
        : `Excès de potassium (${pctK} %) : allégez le Patentkali ou le compost.`;
    } else if (!pOk) {
      advice = `Léger déficit en phosphore (${pctP} %) : un petit apport de compost mûr (1–3 kg/m²) rééquilibrera la planche.`;
    }

    return { c, totalN, totalP, totalK, pctN, pctP, pctK, pOverload, balanced, advice };
  }

  function bar(label, val, target, pct, minOk, dangerHigh, forceDanger = false) {
    const clamped = Math.min(200, Math.max(0, pct));
    const cls = forceDanger || pct > dangerHigh ? "is-danger" : pct < minOk ? "is-warn" : "is-ok";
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
          ${bar("Azote disponible (N)", r.totalN, r.c.n, r.pctN, state.crop === "haricot" ? 0 : 85, state.crop === "haricot" ? 650 : 135, state.crop === "haricot" && state.hornGM2 > 0)}
          ${bar("Phosphore (P₂O₅)", r.totalP, r.c.p, r.pctP, 65, 165)}
          ${bar("Potassium (K₂O)", r.totalK, r.c.k, r.pctK, 80, 150)}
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
          <p class="lab-kicker">Calculateur de bilan N · P · K • Chapitre 24.5</p>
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
          <input type="range" min="0" max="20" step="1" value="${state.compostKgM2}" data-r="compostKgM2" />
        </label>

        <label class="lab-field">
          <span>Corne / farine de plume (N sans P) : <strong data-v-hornGM2>${state.hornGM2} g/m²</strong></span>
          <input type="range" min="0" max="100" step="10" value="${state.hornGM2}" data-r="hornGM2" />
        </label>

        <label class="lab-field">
          <span>Patentkali (K + Mg) ou équivalent consoude (K seul) : <strong data-v-kaliGM2>${state.kaliGM2} g/m²</strong></span>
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
