import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-materiaux-isolation"]');

if (host) {
  const MATERIALS = {
    fibre_bois: { label: "Fibre de bois dense", lambda: 0.04, density: 140, cp: 2100, mu: 4, breath: "Excellente (perspirante)" },
    ouate: { label: "Ouate de cellulose", lambda: 0.039, density: 55, cp: 2000, mu: 2, breath: "Excellente (perspirante)" },
    paille: { label: "Botte de paille (à plat, CP 2012)", lambda: 0.052, density: 100, cp: 2000, mu: 1.5, breath: "Excellente (perspirante)" },
    liege: { label: "Liège expansé", lambda: 0.041, density: 115, cp: 1800, mu: 10, breath: "Bonne (imputrescible)" },
    chanvre_chaux: { label: "Béton de chanvre (chaux)", lambda: 0.08, density: 350, cp: 1300, mu: 4, breath: "Excellente (perspirante)" },
    laine_verre: { label: "Laine de verre légère", lambda: 0.035, density: 20, cp: 850, mu: 1.5, breath: "Très bonne" },
    pir: { label: "Polyuréthane / PIR", lambda: 0.024, density: 32, cp: 1400, mu: 65, breath: "Étanche (non perspirant)" },
    pse: { label: "Polystyrène (PSE/XPS)", lambda: 0.033, density: 25, cp: 1450, mu: 50, breath: "Quasi étanche (à éviter sur bâti ancien)" },
    bois_massif: { label: "Bois résineux massif", lambda: 0.13, density: 500, cp: 1600, mu: 40, breath: "Moyenne (structure)" },
    terre_crue: { label: "Pisé / terre crue compactée", lambda: 0.9, density: 1900, cp: 1000, mu: 10, breath: "Excellente (forte inertie, faible isolant)" },
  };

  const TARGETS = {
    mur: { label: "Mur extérieur", rMin: 4.0, rOpt: 5.0, rSurf: 0.17 },
    combles: { label: "Toiture / combles", rMin: 8.0, rOpt: 10.0, rSurf: 0.14 },
    sol: { label: "Plancher bas / sol", rMin: 3.0, rOpt: 4.0, rSurf: 0.21 },
  };

  const state = {
    mat: "fibre_bois",
    thickCm: 20,
    target: "mur",
  };

  let done = isExerciseCompletedLocal("atelier-materiaux-isolation");
  let interactions = 0;

  function compute() {
    const m = MATERIALS[state.mat];
    const t = TARGETS[state.target];
    const e = state.thickCm / 100;
    const R = e / m.lambda;
    // Inclut résistances superficielles ISO 6946 (Rsi + Rse : mur 0,17 · combles 0,14 · sol 0,21 m²·K/W)
    const U = 1 / (R + t.rSurf);
    // Phase shift (déphasage) approximation in hours: φ = 1.38 * e * sqrt(ρ * c / (3600 * λ))
    const dephasageH = 1.38 * e * Math.sqrt((m.density * m.cp) / (3600 * m.lambda));
    const sd = e * m.mu;
    const okR = R >= t.rMin;
    const okSummer = dephasageH >= 10 || state.target === "sol";

    const alerts = [];
    if (okR) {
      alerts.push(`Résistance thermique R = ${R.toFixed(2).replace(".", ",")} m²·K/W : conforme au repère RE2020 ${t.label.toLowerCase()} (≥ ${t.rMin.toFixed(1).replace(".", ",")}).`);
    } else {
      const needCm = Math.ceil(t.rMin * m.lambda * 100);
      alerts.push(`Isolation insuffisante pour ${state.target === "combles" ? "une toiture / des combles" : `un ${t.label.toLowerCase()}`} (cible ≥ ${t.rMin.toFixed(1).replace(".", ",")} m²·K/W) : il faudrait ~${needCm} cm de ce matériau ou un complément isolant.`);
    }
    if (state.target !== "sol") {
      if (dephasageH >= 10) {
        alerts.push(`Confort d'été excellent : déphasage ≈ ${dephasageH.toFixed(1).replace(".", ",")} h (la chaleur de 14 h arrive tard la nuit, ventilable !).`);
      } else {
        alerts.push(`Confort d'été limité : déphasage ≈ ${dephasageH.toFixed(1).replace(".", ",")} h — en canicule, la chaleur traverse avant le soir.`);
      }
    }
    alerts.push(`Perspirance : ${m.breath} (Sd ≈ ${sd.toFixed(2).replace(".", ",")} m pour ${state.thickCm} cm). Pensez à la règle 5:1 (Sd intérieur ≥ 5 × Sd extérieur).`);
    return { R, U, dephasageH, sd, okR, okSummer, alerts };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur thermique";
    }
    const vThick = host.querySelector("[data-v-thickCm]");
    if (vThick) vThick.textContent = `${state.thickCm} cm`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Résistance thermique (R = e / λ)</span>
            <strong class="calc-kpi-val">${r.R.toFixed(2).replace(".", ",")} m²·K/W</strong>
            <small>U<sub>paroi</sub> ≈ ${r.U.toFixed(2).replace(".", ",")} W/(m²·K)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Déphasage estival</span>
            <strong class="calc-kpi-val">≈ ${r.dephasageH.toFixed(1).replace(".", ",")} h</strong>
            <small>${r.dephasageH >= 10 ? "Excellent confort d'été" : "Moyen / faible l'été"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Frein à la vapeur (Sd)</span>
            <strong class="calc-kpi-val">${r.sd.toFixed(2).replace(".", ",")} m</strong>
            <small>μ = ${MATERIALS[state.mat].mu}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.okR ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-materiaux-isolation", { mat: state.mat, thickCm: state.thickCm });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Physique du bâtiment • Chapitre 33.5</p>
        <h3>Calculateur de paroi : résistance R, coefficient U, déphasage d'été &amp; Sd</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Paroi évaluée</span>
        <select class="season-select" data-s="target">
          ${Object.entries(TARGETS).map(([k, v]) => `<option value="${k}" ${state.target === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Matériau principal</span>
        <select class="season-select" data-s="mat">
          ${Object.entries(MATERIALS).map(([k, v]) => `<option value="${k}" ${state.mat === k ? "selected" : ""}>${escapeHtml(v.label)} (λ = ${v.lambda.toString().replace(".", ",")})</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Épaisseur : <strong data-v-thickCm></strong></span>
        <input type="range" min="4" max="60" step="2" value="${state.thickCm}" data-r="thickCm" />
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
