import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-cereales"]');

if (host) {
  const SPECIES = {
    ble_tendre: {
      label: "Blé tendre population (ex. Rouge de Bordeaux)",
      hulled: false,
      sowing: "Octobre – mi-novembre (lignes à 15 cm)",
      seedGm2: 18,
      yieldKgM2: 0.36,
      strawKgM2: 0.50,
      flourRatio: 0.85,
      foodUnit: "pains au levain de 800 g",
      foodPerKgGrain: 1.45,
      hoursPerM2: 0.14,
      note: "Grain nu : se bat facilement au fléau ou par piétinement sur bâche. Paille longue excellente pour pailler les planches.",
    },
    seigle: {
      label: "Seigle d'hiver (champion sols pauvres & froids)",
      hulled: false,
      sowing: "Fin septembre – octobre (lignes à 15 cm)",
      seedGm2: 16,
      yieldKgM2: 0.34,
      strawKgM2: 0.65,
      flourRatio: 0.85,
      foodUnit: "pains de seigle / méteil de 800 g",
      foodPerKgGrain: 1.45,
      hoursPerM2: 0.13,
      note: "Grain nu, allélopathique contre les adventices, paille géante (1,6 m) : évitez tout excès d'azote pour limiter la verse.",
    },
    epeautre: {
      label: "Grand épeautre / engrain (⚠ grain vêtu)",
      hulled: true,
      sowing: "Octobre – novembre (en épillets vêtus)",
      seedGm2: 24,
      yieldKgM2: 0.23, // équivalent grain décortiqué net (sur ~0,33 kg brut)
      strawKgM2: 0.55,
      flourRatio: 0.85,
      foodUnit: "pains d'épeautre de 800 g (après décorticage)",
      foodPerKgGrain: 1.40,
      hoursPerM2: 0.22,
      note: "ATTENTION GRAIN VÊTU : après battage, les glumes restent soudées au grain (~30 % de perte en poids). Un décortiqueur mécanique est indispensable avant de moudre !",
    },
    sarrasin: {
      label: "Sarrasin / blé noir (pseudo-céréale d'été)",
      hulled: false,
      sowing: "Mi-mai – début juillet (après gelées !)",
      seedGm2: 7,
      yieldKgM2: 0.18,
      strawKgM2: 0.22,
      flourRatio: 0.72,
      foodUnit: "galettes bretonnes complètes",
      foodPerKgGrain: 18,
      hoursPerM2: 0.10,
      note: "Cycle ultra-court (90–100 j), étouffe les adventices et nourrit abeilles et syrphes. Récolter dès que 75 % des akènes sont bruns (maturation échelonnée).",
    },
    mais_grain: {
      label: "Maïs grain population / polenta (en bloc ≥ 4×4 rangs)",
      hulled: false,
      sowing: "Mai (sol ≥ 12 °C, bloc carré anti-pollinisation ratée)",
      seedGm2: 4,
      yieldKgM2: 0.55,
      strawKgM2: 0.45,
      flourRatio: 0.90,
      foodUnit: "assiettes de polenta / tortillas (80 g sec)",
      foodPerKgGrain: 11.2,
      hoursPerM2: 0.11,
      note: "Grain nu champion des calories ! Toujours semer en bloc d'au moins 4×4 rangs (jamais en 1 seul rang !) pour la pollinisation par le vent. Égrenage à la main sur épis bien secs.",
    },
    avoine_nue: {
      label: "Avoine nue (grain nu sans décortiqueur)",
      hulled: false,
      sowing: "Mars (printemps) ou octobre (climats doux)",
      seedGm2: 15,
      yieldKgM2: 0.28,
      strawKgM2: 0.42,
      flourRatio: 0.92,
      foodUnit: "bols de flocons / porridge (60 g)",
      foodPerKgGrain: 15.3,
      hoursPerM2: 0.13,
      note: "Contrairement à l'avoine vêtue ordinaire, l'avoine nue libère son amande au battage manuel — idéale pour flocons maison à l'aplatisseur !",
    },
  };

  const state = {
    species: "ble_tendre",
    areaM2: 100,
  };

  let done = isExerciseCompletedLocal("atelier-cereales");
  let interactions = 0;

  function compute() {
    const sp = SPECIES[state.species];
    const seedKg = (sp.seedGm2 * state.areaM2) / 1000;
    const grainKg = sp.yieldKgM2 * state.areaM2;
    const strawKg = sp.strawKgM2 * state.areaM2;
    // Paillage ~1,2 kg de paille sèche par m² sur 8–10 cm
    const mulchM2 = Math.round(strawKg / 1.2);
    const flourKg = grainKg * sp.flourRatio;
    const foodCount = Math.round(grainKg * sp.foodPerKgGrain);
    const laborH = sp.hoursPerM2 * state.areaM2;
    const kcal = Math.round(grainKg * 3400);
    // Fûts 30 L ≈ 22 kg de grain
    const drums30L = Math.max(1, Math.ceil(grainKg / 22));

    const alerts = [sp.note];
    if (state.species === "mais_grain" && state.areaM2 < 20) {
      alerts.push("Attention sur petite surface : disposez votre maïs en carré compact (au moins 4×4 pieds espacés de 40 × 60 cm) pour garantir une bonne fécondation des soies.");
    }
    alerts.push(`Stockage sûr : séchez impérativement sous 13 % d'humidité (grain qui casse net sous la dent, jamais mou à l'ongle), puis stockez dans ~${drums30L} fût${drums30L > 1 ? "s" : ""} ou bocaux hermétiques sur cales hors sol contre charançons et rongeurs.`);

    return { sp, seedKg, grainKg, strawKg, mulchM2, flourKg, foodCount, laborH, kcal, drums30L, alerts };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur céréales";
    }
    const vArea = host.querySelector("[data-v-areaM2]");
    if (vArea) vArea.textContent = `${state.areaM2} m²`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      const seedLabel = r.seedKg < 1 ? `${Math.round(r.seedKg * 1000)} g` : `${r.seedKg.toFixed(2).replace(".", ",")} kg`;
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Semence nécessaire</span>
            <strong class="calc-kpi-val">${seedLabel}</strong>
            <small>${escapeHtml(r.sp.sowing)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Grain propre attendu</span>
            <strong class="calc-kpi-val">≈ ${r.grainKg.toFixed(1).replace(".", ",")} kg</strong>
            <small>≈ ${r.flourKg.toFixed(1).replace(".", ",")} kg de farine · ${Math.round(r.kcal / 1000)} Mcal</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Équivalent assiette</span>
            <strong class="calc-kpi-val">≈ ${r.foodCount}</strong>
            <small>${escapeHtml(r.sp.foodUnit)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Paille bonus &amp; temps manuel</span>
            <strong class="calc-kpi-val">≈ ${Math.round(r.strawKg)} kg · ${r.laborH.toFixed(1).replace(".", ",")} h</strong>
            <small>Paille pour ~${r.mulchM2} m² de potager</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.sp.hulled ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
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
      recordExerciseComplete("atelier-cereales", { species: state.species, areaM2: state.areaM2 });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Céréales à petite échelle • Chapitre 17.2</p>
        <h3>Planificateur de parcelle céréalière : semences, grain propre, pains, paille &amp; temps manuel</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Céréale ou pseudo-céréale</span>
        <select class="season-select" data-s="species">
          ${Object.entries(SPECIES).map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Surface semée : <strong data-v-areaM2></strong></span>
        <input type="range" min="20" max="600" step="10" value="${state.areaM2}" data-r="areaM2" />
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
