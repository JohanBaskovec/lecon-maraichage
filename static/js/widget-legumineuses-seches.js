import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-legumineuses-seches"]');

if (host) {
  const LEGUMES = {
    haricot_nain: {
      label: "Haricot sec nain (lingot, coco, flageolet, noir)",
      sowing: "Mi-mai – fin juin (sol ≥ 15 °C)",
      yieldKgM2: 0.17,
      protPct: 23,
      nFixGm2: 6,
      bruchidRisk: "Élevé (bruche du haricot, Acanthoscelides obtectus — se reproduit en bocal !)",
      cooking: "Trempage 12 h + ébullition franche ≥ 10 min OBLIGATOIRE (détruit les lectines/phasine).",
      tip: "Aucun tuteur requis. Arrachez les pieds quand 80 % des gousses sont jaunes et cliquettent ; terminez le séchage suspendu à l'abri si l'automne est pluvieux.",
      warn: false,
    },
    haricot_rames: {
      label: "Haricot sec à rames (Tarbais, Soissons, 3 Sœurs)",
      sowing: "Mai (sur tipis de 2,2 m ou tiges de maïs)",
      yieldKgM2: 0.24,
      protPct: 23,
      nFixGm2: 8,
      bruchidRisk: "Élevé (bruche du haricot — passage −18 °C impératif).",
      cooking: "Trempage 12 h + ébullition franche ≥ 10 min OBLIGATOIRE (détruit les lectines/phasine).",
      tip: "Meilleur rendement au m² grâce au volume vertical ! Cueillette échelonnée des gousses sèches du bas vers le haut avant les pluies.",
      warn: false,
    },
    lentille: {
      label: "Lentille (verte du Puy, blonde, corail)",
      sowing: "Mars – avril (sol léger, zéro azote !)",
      yieldKgM2: 0.12,
      protPct: 25,
      nFixGm2: 5,
      bruchidRisk: "Modéré à élevé (bruche de la lentille — passage −18 °C recommandé).",
      cooking: "Cuisson rapide 20–30 min sans trempage obligatoire (rinçage et tri des petits cailloux).",
      tip: "ASTUCE ANTI-VERSE : semez toujours 10 % d'orge de printemps ou de cameline avec vos lentilles pour tuteurer leurs tiges frêles !",
      warn: false,
    },
    pois_chiche: {
      label: "Pois chiche (champion chaleur & sécheresse)",
      sowing: "Mars – avril (sol très drainant, plein soleil)",
      yieldKgM2: 0.14,
      protPct: 20,
      nFixGm2: 5,
      bruchidRisk: "Faible à modéré (surveiller en stockage chaud — −18 °C préventif).",
      cooking: "Trempage 12–18 h (avec 1 pincée de bicarbonate si eau calcaire) puis cuisson 60–90 min.",
      tip: "Craint les excès de pluie prolongés (ascochytose/anthracnose) : espacez les rangs à 35–40 cm et ne mouillez jamais le feuillage.",
      warn: false,
    },
    feve_pois: {
      label: "Fève sèche / pois sec cassé (rustique au froid)",
      sowing: "Oct.–nov. (climat doux) ou février–mars",
      yieldKgM2: 0.22,
      protPct: 25,
      nFixGm2: 10,
      bruchidRisk: "Très élevé sur la fève (bruche Bruchus rufimanus) — gel −18 °C dès séchage !",
      cooking: "Trempage 12 h ; la peau épaisse des vieilles fèves s'enlève facilement après trempage ou en purée.",
      tip: "Fixation record d'azote atmosphérique (environ 100 kg N/ha équivalent) ! Tolère −5 °C : parfait pour occuper une planche tôt au printemps.",
      warn: false,
    },
    soja: {
      label: "Soja sec / edamame (⚠ inoculant spécifique requis)",
      sowing: "Mai (sol ≥ 14 °C, arrosage régulier à la floraison)",
      yieldKgM2: 0.20,
      protPct: 36,
      nFixGm2: 9,
      bruchidRisk: "Faible en Europe — séchage rigoureux < 12 % H₂O indispensable (riche en huile !).",
      cooking: "Trempage 12–18 h + cuisson longue (1 h 30–2 h) pour inactiver les inhibiteurs de trypsine.",
      tip: "POINT CRITIQUE : sa bactérie symbiotique (Bradyrhizobium japonicum) est absente des sols européens ! Inoculez les graines avant le 1ᵉʳ semis, sinon le soja jaunit par manque d'azote.",
      warn: true,
    },
  };

  const state = {
    species: "haricot_nain",
    areaM2: 50,
  };

  let done = isExerciseCompletedLocal("atelier-legumineuses-seches");
  let interactions = 0;

  function compute() {
    const leg = LEGUMES[state.species];
    const dryKg = leg.yieldKgM2 * state.areaM2;
    const protKg = dryKg * (leg.protPct / 100);
    // 1 adulte ≈ 65 g protéines/j -> jours d'apport protéique total équivalent
    const adultProtDays = Math.round((protKg * 1000) / 65);
    const nFixedG = leg.nFixGm2 * state.areaM2;
    // 1 bocal 1 L ≈ 0,8 kg de légumineuses sèches
    const jars1L = Math.max(1, Math.ceil(dryKg / 0.8));
    const portions = Math.round((dryKg * 1000) / 75);
    return { leg, dryKg, protKg, adultProtDays, nFixedG, jars1L, portions };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur légumineuses sèches";
    }
    const vArea = host.querySelector("[data-v-areaM2]");
    if (vArea) vArea.textContent = `${state.areaM2} m²`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Récolte de grains secs</span>
            <strong class="calc-kpi-val">≈ ${r.dryKg.toFixed(1).replace(".", ",")} kg</strong>
            <small>≈ ${r.jars1L} ${r.jars1L > 1 ? "bocaux" : "bocal"} de 1 L · ${r.portions} portions</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Protéines végétales pures</span>
            <strong class="calc-kpi-val">${r.protKg.toFixed(2).replace(".", ",")} kg</strong>
            <small>${r.leg.protPct} % · ≈ ${r.adultProtDays} j de besoin adulte</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Azote N₂ fixé (0 engrais)</span>
            <strong class="calc-kpi-val">≈ ${Math.round(r.nFixedG)} g N</strong>
            <small>Équivalent ${r.leg.nFixGm2 * 10} kg N/ha (Rhizobium)</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.leg.warn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            <li><strong>Semis :</strong> ${escapeHtml(r.leg.sowing)}</li>
            <li><strong>Conduite terrain :</strong> ${escapeHtml(r.leg.tip)}</li>
            <li><strong>Parade anti-bruches :</strong> ${escapeHtml(r.leg.bruchidRisk)} → séchage &lt; 12 % H₂O puis <strong>48–72 h à −18 °C</strong> en bocal fermé, puis réchauffement 12 h bocal fermé (zéro condensation).</li>
            <li><strong>Sécurité cuisson :</strong> ${escapeHtml(r.leg.cooking)}</li>
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-legumineuses-seches", { species: state.species, areaM2: state.areaM2 });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Protéines végétales &amp; garde • Chapitre 17.3</p>
        <h3>Planificateur de légumineuses sèches : récolte, protéines, azote N₂ &amp; sécurité anti-bruches</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Légumineuse sèche</span>
        <select class="season-select" data-s="species">
          ${Object.entries(LEGUMES).map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Surface cultivée : <strong data-v-areaM2></strong></span>
        <input type="range" min="10" max="300" step="5" value="${state.areaM2}" data-r="areaM2" />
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
