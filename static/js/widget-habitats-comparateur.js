import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-habitats-comparateur"]');

if (host) {
  const HABITATS = [
    {
      id: "tente",
      name: "Tente coton / Tipi",
      budgetMin: 300,
      budgetMax: 4000,
      mobility: 5,
      winter: 1,
      autonomy: 2,
      legalEase: 5,
      rVal: "≈ 0,1 m²·K/W",
      life: "3–8 ans",
      note: "Parfait d'avril à octobre ou en abri provisoire. Zéro inertie, risque condensation et feu élevé avec poêle.",
    },
    {
      id: "van",
      name: "Van / fourgon aménagé",
      budgetMin: 12000,
      budgetMax: 65000,
      mobility: 5,
      winter: 2,
      autonomy: 4,
      legalEase: 4,
      rVal: "1,0–1,8 m²·K/W",
      life: "10–20 ans",
      note: "Liberté routière totale. Attention à la condensation sur la tôle, au PTAC ≤ 3,5 t (charge utile souvent limitée à 800–1 300 kg) et à l'homologation VASP caravane si fixe.",
    },
    {
      id: "roulotte",
      name: "Roulotte bois isolée",
      budgetMin: 15000,
      budgetMax: 50000,
      mobility: 2,
      winter: 3,
      autonomy: 3,
      legalEase: 3,
      rVal: "2,0–3,5 m²·K/W",
      life: "25–40 ans",
      note: "Ambiance chaleureuse et saine en bois, souvent non routière (porte-char). Règle des 3 mois/an ou STECAL en zone A/N.",
    },
    {
      id: "yourte",
      name: "Yourte contemporaine isolée",
      budgetMin: 12000,
      budgetMax: 38000,
      mobility: 3,
      winter: 3,
      autonomy: 3,
      legalEase: 3,
      rVal: "1,5–2,8 m²·K/W",
      life: "15–25 ans",
      note: "Volume rond spacieux et démontable. Entretien régulier du feutre/toile contre l'humidité. Pastille STECAL requise en A/N.",
    },
    {
      id: "tiny",
      name: "Tiny house (≤ 3,5 t)",
      budgetMin: 25000,
      budgetMax: 90000,
      mobility: 4,
      winter: 4,
      autonomy: 4,
      legalEase: 3,
      rVal: "3,0–4,5 m²·K/W",
      life: "30–50 ans",
      note: "Vraie maison compacte 4 saisons sur remorque (permis BE). Surveiller strictement le poids total ≤ 3,5 t et la règle des 3 mois.",
    },
    {
      id: "cabane",
      name: "Cabane bois isolée / chalet",
      budgetMin: 10000,
      budgetMax: 120000,
      mobility: 1,
      winter: 4,
      autonomy: 4,
      legalEase: 3,
      rVal: "2,5–5,0 m²·K/W",
      life: "40–80 ans",
      note: "Excellente base évolutive (12–20 cm d'isolant obligatoires !). DP ≤ 20 m² ou PC > 20 m² en zone U.",
    },
    {
      id: "maison",
      name: "Maison bioclimatique / passive",
      budgetMin: 90000,
      budgetMax: 260000,
      mobility: 1,
      winter: 5,
      autonomy: 5,
      legalEase: 2,
      rVal: "5,0–8,0+ m²·K/W",
      life: "60–150+ ans",
      note: "Confort maximal 4 saisons, très faibles besoins de chauffage, inertie forte. Exige terrain constructible, PC et RE2020.",
    },
  ];

  const state = {
    budgetK: 40,
    mobilityNeed: 3, // 1..5
    winterNeed: 3, // 1..5
    autonomyNeed: 3, // 1..5
  };

  let done = isExerciseCompletedLocal("atelier-habitats-comparateur");
  let interactions = 0;

  function scoreHabitat(h) {
    let score = 100;
    const budget = state.budgetK * 1000;
    if (budget < h.budgetMin) {
      score -= Math.min(55, Math.round(((h.budgetMin - budget) / h.budgetMin) * 70));
    }
    score -= Math.max(0, state.mobilityNeed - h.mobility) * 14;
    score -= Math.max(0, state.winterNeed - h.winter) * 14;
    score -= Math.max(0, state.autonomyNeed - h.autonomy) * 8;
    return Math.max(10, Math.min(100, Math.round(score)));
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Comparateur interactif";
    }
    const setTxt = (sel, txt) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setTxt("[data-v-budgetK]", `${state.budgetK.toLocaleString("fr-FR")} k€`);
    setTxt("[data-v-mobilityNeed]", `${state.mobilityNeed} / 5`);
    setTxt("[data-v-winterNeed]", `${state.winterNeed} / 5`);
    setTxt("[data-v-autonomyNeed]", `${state.autonomyNeed} / 5`);

    const ranked = HABITATS.map((h) => ({ ...h, score: scoreHabitat(h) })).sort(
      (a, b) => b.score - a.score
    );
    const best = ranked[0];

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Option la mieux alignée</span>
            <strong class="calc-kpi-val">${escapeHtml(best.name)}</strong>
            <small>Score d'adéquation : ${best.score} %</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Résistance R typique</span>
            <strong class="calc-kpi-val">${escapeHtml(best.rVal)}</strong>
            <small>Longévité : ${escapeHtml(best.life)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Fourchette (hors terrain)</span>
            <strong class="calc-kpi-val">${(best.budgetMin / 1000).toLocaleString("fr-FR")}–${(best.budgetMax / 1000).toLocaleString("fr-FR")} k€</strong>
            <small>Hors viabilisation &amp; foncier</small>
          </div>
        </div>
        <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.55rem 0;"><strong>Pourquoi ce profil :</strong> ${escapeHtml(best.note)}</p>
          <div style="display:grid;gap:0.35rem;">
            ${ranked
              .slice(0, 4)
              .map(
                (h) => `
              <div style="display:flex;align-items:center;gap:0.6rem;font-size:0.9rem;">
                <span style="min-width:170px;font-weight:600;">${escapeHtml(h.name)}</span>
                <span style="flex:1;height:8px;border-radius:4px;background:rgba(90,75,60,0.16);overflow:hidden;">
                  <span style="display:block;height:100%;width:${h.score}%;background:${h.score >= 80 ? "#3D6B44" : h.score >= 60 ? "#B67A22" : "#A63F2B"};"></span>
                </span>
                <span style="min-width:42px;text-align:right;font-weight:700;">${h.score}%</span>
              </div>`
              )
              .join("")}
          </div>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-habitats-comparateur", { budgetK: state.budgetK });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Comparateur d'habitats • Chapitre 33.1</p>
        <h3>Trouver l'habitat cohérent avec votre budget, votre climat et votre mobilité</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Budget maximal (hors terrain) : <strong data-v-budgetK></strong></span>
        <input type="range" min="1" max="260" step="1" value="${state.budgetK}" data-r="budgetK" />
      </label>
      <label class="lab-field">
        <span>Besoin de mobilité : <strong data-v-mobilityNeed></strong></span>
        <input type="range" min="1" max="5" step="1" value="${state.mobilityNeed}" data-r="mobilityNeed" />
      </label>
      <label class="lab-field">
        <span>Exigence hivernale 4 saisons : <strong data-v-winterNeed></strong></span>
        <input type="range" min="1" max="5" step="1" value="${state.winterNeed}" data-r="winterNeed" />
      </label>
      <label class="lab-field">
        <span>Priorité autonomie (eau/énergie) : <strong data-v-autonomyNeed></strong></span>
        <input type="range" min="1" max="5" step="1" value="${state.autonomyNeed}" data-r="autonomyNeed" />
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });

  update();
}
