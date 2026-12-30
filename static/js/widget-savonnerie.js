import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-savonnerie"]');

if (host) {
  const OILS = [
    { key: "olive", label: "Huile d'olive", sap: 0.134, max: 1000, step: 10, role: "Douceur & base stable" },
    { key: "coco", label: "Huile de coco", sap: 0.183, max: 600, step: 10, role: "Mousse & dureté (détergente)" },
    { key: "karite", label: "Beurre de karité", sap: 0.128, max: 500, step: 10, role: "Onctuosité & dureté" },
    { key: "colza", label: "Huile de colza (00)", sap: 0.133, max: 400, step: 10, role: "Locale & douce (limiter ≤ 20 %)" },
    { key: "tournesol", label: "Huile de tournesol", sap: 0.134, max: 400, step: 10, role: "Préférer oléique (limiter ≤ 20 %)" },
    { key: "ricin", label: "Huile de ricin", sap: 0.128, max: 150, step: 5, role: "Renforce la mousse (5–8 % maximum)" },
    { key: "cire", label: "Cire d'abeille", sap: 0.069, max: 80, step: 5, role: "Durcit (2–4 % maximum, trace rapide)" },
  ];

  const PRESETS = {
    classique: {
      label: "Doux quotidien (Olive / Coco / Karité / Ricin)",
      masses: { olive: 350, coco: 120, karite: 100, colza: 0, tournesol: 0, ricin: 30, cire: 0 },
      superfat: 7,
      waterPct: 33,
    },
    castille: {
      label: "Castille 100 % Olive (peaux sensibles)",
      masses: { olive: 500, coco: 0, karite: 0, colza: 0, tournesol: 0, ricin: 0, cire: 0 },
      superfat: 6,
      waterPct: 30,
    },
    local: {
      label: "Local & cire (Olive / Colza / Tournesol / Cire)",
      masses: { olive: 320, coco: 80, karite: 0, colza: 90, tournesol: 90, ricin: 0, cire: 20 },
      superfat: 7,
      waterPct: 32,
    },
    menager: {
      label: "Ménager détachant (Coco / Olive, 1 % surgras)",
      masses: { olive: 150, coco: 350, karite: 0, colza: 0, tournesol: 0, ricin: 0, cire: 0 },
      superfat: 1,
      waterPct: 34,
    },
  };

  let state = {
    preset: "classique",
    masses: { ...PRESETS.classique.masses },
    superfat: PRESETS.classique.superfat,
    waterPct: PRESETS.classique.waterPct,
  };

  let done = isExerciseCompletedLocal("atelier-savonnerie");
  let interactions = 0;

  function compute(s) {
    let totalOilsG = 0;
    let naohExact0 = 0;
    const breakdown = [];

    for (const oil of OILS) {
      const m = Number(s.masses[oil.key] || 0);
      totalOilsG += m;
      const contrib = m * oil.sap;
      naohExact0 += contrib;
      if (m > 0) {
        breakdown.push({ oil, mass: m, contrib });
      }
    }

    const naohNet = naohExact0 * (1 - s.superfat / 100);
    const waterG = totalOilsG * (s.waterPct / 100);
    const lyeTotal = naohNet + waterG;
    const lyeConcPct = lyeTotal > 0 ? (naohNet / lyeTotal) * 100 : 0;
    const batchRawG = totalOilsG + lyeTotal;
    const curedG = totalOilsG + naohNet + waterG * 0.45;
    const bars100g = Math.max(0, Math.round(curedG / 100));

    const pct = (key) => (totalOilsG > 0 ? ((s.masses[key] || 0) / totalOilsG) * 100 : 0);
    const cocoPct = pct("coco");
    const ricinPct = pct("ricin");
    const cirePct = pct("cire");
    const pufaPct = pct("colza") + pct("tournesol");

    const alerts = [];
    let verdict = "ok";

    if (totalOilsG < 100) {
      verdict = "warn";
      alerts.push("Ajoutez au moins 200 à 500 g d'huiles au total pour limiter les erreurs relatives de pesée de la soude (précision de la balance).");
    }
    if (s.superfat < 5) {
      verdict = "warn";
      alerts.push(`Surgraissage faible (${s.superfat} %) : formule destinée à un usage MÉNAGER (vaisselle, détachant du linge) — trop décapante pour le corps ! Pour la peau, réglez 5 à 8 %.`);
    } else if (s.superfat > 10) {
      alerts.push(`Surgraissage très élevé (${s.superfat} %) : savon très doux mais plus mou et moins moussant (rallongez la cure à 6 semaines).`);
    }
    if (cocoPct > 30 && s.superfat >= 5) {
      verdict = "warn";
      alerts.push(`Huile de coco élevée (${cocoPct.toFixed(0)} %) : au-delà de 25–30 %, le savon devient asséchant pour la peau (sauf surgraissage élevé ou usage ménager).`);
    }
    if (ricinPct > 10) {
      verdict = "warn";
      alerts.push(`Huile de ricin élevée (${ricinPct.toFixed(0)} %) : limitez à 5–8 % pour éviter un savon mou ou collant.`);
    }
    if (cirePct > 5) {
      verdict = "warn";
      alerts.push(`Cire d'abeille élevée (${cirePct.toFixed(1).replace(".", ",")} %) : au-dessus de 4–5 %, la pâte fige très vite (« fausse trace ») et le savon mousse moins.`);
    }
    if (pufaPct > 35) {
      verdict = "warn";
      alerts.push(`Colza + tournesol = ${pufaPct.toFixed(0)} % : privilégiez du tournesol oléique ou réduisez sous 25–30 % pour limiter le risque de rancissement (taches orange) au stockage.`);
    }
    if (lyeConcPct > 36) {
      verdict = "warn";
      alerts.push(`Lessive de soude très concentrée (${lyeConcPct.toFixed(1).replace(".", ",")} %) : augmentez légèrement le taux d'eau vers 30–34 % pour travailler sereinement.`);
    }

    alerts.push("Protocole de sécurité absolu : lunettes fermées + gants nitrile, verser TOUJOURS la soude (NaOH) dans l'eau froide, matériel inox/verre/PEHD uniquement — JAMAIS d'aluminium (dégagement d'hydrogène H₂ !).");
    alerts.push("Cure obligatoire : 4 à 6 semaines en local sec ventilé avant usage (contrôle du pH final ~9–10 ; ne jamais substituer une huile sans recalculer le SAP).");

    return {
      totalOilsG,
      naohExact0,
      naohNet,
      waterG,
      lyeConcPct,
      batchRawG,
      curedG,
      bars100g,
      breakdown,
      alerts,
      verdict,
    };
  }

  function update() {
    const r = compute(state);
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur SAP exact";
    }

    for (const oil of OILS) {
      const m = state.masses[oil.key] || 0;
      const pct = r.totalOilsG > 0 ? ((m / r.totalOilsG) * 100).toFixed(0) : "0";
      const sp = host.querySelector(`[data-v-oil="${oil.key}"]`);
      if (sp) sp.textContent = `${m} g (${pct} %)`;
      const inp = host.querySelector(`[data-oil="${oil.key}"]`);
      if (inp && Number(inp.value) !== m) inp.value = String(m);
    }

    const vSf = host.querySelector("[data-v-superfat]");
    if (vSf) vSf.textContent = `${state.superfat} %`;
    const inpSf = host.querySelector('[data-param="superfat"]');
    if (inpSf && Number(inpSf.value) !== state.superfat) inpSf.value = String(state.superfat);

    const vWat = host.querySelector("[data-v-waterPct]");
    if (vWat) vWat.textContent = `${state.waterPct} %`;
    const inpWat = host.querySelector('[data-param="waterPct"]');
    if (inpWat && Number(inpWat.value) !== state.waterPct) inpWat.value = String(state.waterPct);

    host.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.preset === state.preset);
    });

    const out = host.querySelector("[data-output]");
    if (out) {
      const fmt1 = (n) => n.toFixed(1).replace(".", ",");
      const fmt2 = (n) => n.toFixed(2).replace(".", ",");
      const formulaRows = r.breakdown
        .map(
          ({ oil, mass, contrib }) =>
            `<li>${escapeHtml(oil.label)} : ${mass} g × ${oil.sap.toFixed(3).replace(".", ",")} = <strong>${fmt2(contrib)} g</strong> NaOH (à 0 %)</li>`
        )
        .join("");

      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Soude caustique (NaOH) à peser</span>
            <strong class="calc-kpi-val">${fmt1(r.naohNet)} g</strong>
            <small>Exact 0 % : ${fmt2(r.naohExact0)} g • Surgraissage −${state.superfat} %</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Eau froide (pour lessive NaOH)</span>
            <strong class="calc-kpi-val">${fmt1(r.waterG)} g</strong>
            <small>Concentration de la lessive : ${fmt1(r.lyeConcPct)} % NaOH</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Masse totale d'huiles / pâte</span>
            <strong class="calc-kpi-val">${r.totalOilsG.toLocaleString("fr-FR")} g → ${Math.round(r.batchRawG).toLocaleString("fr-FR")} g</strong>
            <small>≈ ${r.bars100g} pain${r.bars100g > 1 ? "s" : ""} de ~100 g après cure (4–6 semaines)</small>
          </div>
        </div>

        <div class="lab-subpanel" style="margin-top:0.85rem;">
          <h4>Détail mathématique du calcul SAP</h4>
          ${
            r.breakdown.length > 0
              ? `<ul style="margin:0.35rem 0 0;padding-left:1.2rem;font-size:0.9rem;">
                  ${formulaRows}
                 </ul>
                 <p style="margin:0.45rem 0 0;font-size:0.9rem;">
                   Total NaOH net = ${fmt2(r.naohExact0)} × (1 − ${state.superfat}/100) = <strong>${fmt2(r.naohNet)} g</strong> (à peser à 0,1 g près).
                 </p>`
              : `<p style="margin:0.35rem 0 0;font-size:0.9rem;">Sélectionnez au moins une huile ci-dessus.</p>`
          }
        </div>

        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }

    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Recette SAF calculée et validée" : "Valider mon calcul de saponification à froid";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calculateur scientifique SAF • Chapitre 29.5</p>
          <h3>Saponification à froid : masses exactes de soude (NaOH), SAP, surgraissage &amp; eau</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-tabs" style="margin-bottom:0.85rem;" role="group" aria-label="Recettes types de savon">
        ${Object.entries(PRESETS)
          .map(
            ([k, p]) =>
              `<button type="button" class="pill-btn ${state.preset === k ? "is-active" : ""}" data-preset="${k}">${escapeHtml(p.label)}</button>`
          )
          .join("")}
      </div>

      <div class="lab-controls-grid">
        ${OILS.map(
          (oil) => `
          <label class="lab-field">
            <span>${escapeHtml(oil.label)} (SAP ${oil.sap.toFixed(3).replace(".", ",")}) : <strong data-v-oil="${oil.key}"></strong></span>
            <input type="range" min="0" max="${oil.max}" step="${oil.step}" value="${state.masses[oil.key]}" data-oil="${oil.key}" />
            <small style="opacity:0.82;">${escapeHtml(oil.role)}</small>
          </label>`
        ).join("")}
        <label class="lab-field">
          <span>Taux de surgraissage : <strong data-v-superfat>${state.superfat} %</strong></span>
          <input type="range" min="0" max="12" step="1" value="${state.superfat}" data-param="superfat" />
          <small style="opacity:0.82;">5–8 % pour la peau ; 0–2 % pour le ménage</small>
        </label>
        <label class="lab-field">
          <span>Taux d'eau (% des huiles) : <strong data-v-waterPct>${state.waterPct} %</strong></span>
          <input type="range" min="28" max="38" step="1" value="${state.waterPct}" data-param="waterPct" />
          <small style="opacity:0.82;">Standard SAF : 30–34 % d'eau froide</small>
        </label>
      </div>

      <div data-output style="margin-top:0.9rem;"></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    update();

    host.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.preset;
        const p = PRESETS[key];
        if (!p) return;
        state.preset = key;
        state.masses = { ...p.masses };
        state.superfat = p.superfat;
        state.waterPct = p.waterPct;
        interactions += 1;
        update();
      });
    });

    host.querySelectorAll("[data-oil]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state.preset = "custom";
        state.masses[inp.dataset.oil] = Number(inp.value);
        interactions += 1;
        update();
      });
    });

    host.querySelectorAll("[data-param]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state.preset = "custom";
        state[inp.dataset.param] = Number(inp.value);
        interactions += 1;
        update();
      });
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      const r = compute(state);
      if (r.totalOilsG >= 100 && !done) {
        done = true;
        recordExerciseComplete("atelier-savonnerie", {
          totalOilsG: r.totalOilsG,
          naohNet: Number(r.naohNet.toFixed(2)),
          superfat: state.superfat,
          interactions,
        });
        update();
      }
    });
  }

  init();
}
