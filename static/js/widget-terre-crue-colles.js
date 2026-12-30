import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-terre-crue-colles"]');

if (host) {
  const EARTH_USES = {
    torchis: {
      label: "Torchis sur clayonnage en bois (remplissage isolant)",
      idealClayMin: 18,
      idealClayMax: 30,
      fiberNote: "Beaucoup de paille longue ou chanvre (~25–35 kg/m³)",
      waterState: "Barbotine épaisse enrobant les fibres",
    },
    bauge: {
      label: "Bauge / cob (mur porteur ou four à pain)",
      idealClayMin: 15,
      idealClayMax: 25,
      fiberNote: "Paille longue ~15–20 kg/m³ (moins de paille pour un four à pain côté foyer)",
      waterState: "Consistance ferme (test de chute de la boule)",
    },
    adobe: {
      label: "Briques d'adobe moulées",
      idealClayMin: 15,
      idealClayMax: 22,
      fiberNote: "Paille hachée courte (3–5 cm), ~10–15 kg/m³",
      waterState: "Pâte plastique moulable, séchage d'abord à l'ombre",
    },
    oya: {
      label: "Poterie primitive & oya poreuse (cuisson en fosse)",
      idealClayMin: 65,
      idealClayMax: 85,
      fiberNote: "15 à 25 % de dégraissant minéral (sable fin ou chamotte, JAMAIS de gros gravier)",
      waterState: "Argile lévigée plastique, façonnée au colombin",
    },
  };

  const GLUES = {
    brai: {
      label: "Colle de résine de pin (brai thermoplastique)",
      bestFor: "Emmanchement de petit outil, réparation étanche extérieure, colmatage bois/pierre/cuir",
      waterResist: "Très haute (étanche)",
      mechanism: "Thermoplastique réversible à chaud : résine (70 %) + charbon de bois pilé anti-fragilité (20 %) + cire d'abeille plastifiante (10 %).",
      safety: "Faire fondre à feu très doux ou au bain-marie loin des flammes vives (vapeurs de résine inflammables !).",
    },
    caseine: {
      label: "Colle de caséine (lait caillé + chaux Ca(OH)₂)",
      bestFor: "Collage structural du bois en atelier (résistant à l'eau)",
      waterResist: "Haute (caséinate de calcium)",
      mechanism: "Protéines de caséine (lait écrémé caillé au vinaigre puis pressé) réagissant avec la chaux éteinte Ca(OH)₂ (~12 % du caillé) en milieu alcalin.",
      safety: "Chaux éteinte caustique (pH ~12,5) : gants et lunettes obligatoires ! Utiliser la colle dans les 2 à 4 heures.",
    },
    amidon: {
      label: "Colle d'amidon / farine",
      bestFor: "Étiquettes de bocaux, papier, carton, sachets de graines",
      waterResist: "Soluble à l'eau chaude (idéal pour nettoyer les bocaux)",
      mechanism: "Gélatinisation des granules d'amidon dans l'eau chauffée entre 65 et 75 °C en remuant jusqu'à épaississement translucide.",
      safety: "Non toxique ; ajouter une pincée de sel ou un clou de girofle pour éviter la fermentation au-delà de 3–4 jours.",
    },
  };

  let state = {
    tab: "terre", // terre | colles
    earthUse: "bauge",
    clayPct: 24,
    hasBoots: true,
    hasHat: true,
    hasPreheat: true,
    glueType: "brai",
    batchG: 200,
  };
  let done = isExerciseCompletedLocal("atelier-terre-crue-colles");
  let interactions = 0;

  function computeEarth(s) {
    const u = EARTH_USES[s.earthUse];
    const alerts = [];
    let verdict = "ok";
    let correction = "Terre bien équilibrée telle quelle";
    let shrinkRisk = "Faible (retrait maîtrisé)";

    if (s.earthUse === "oya") {
      if (s.clayPct < u.idealClayMin) {
        verdict = "warn";
        shrinkRisk = "Pâte trop maigre (difficile au colombin)";
        correction = "Purifiez par lévigation (décantation à l'eau) pour concentrer l'argile fine";
        alerts.push(`Pour la poterie au colombin, une terre brute < ${u.idealClayMin} % d'argile manque de plasticité : pratiquez la lévigation puis réincorporez 15–25 % de dégraissant fin (chamotte ou sable fin).`);
      } else if (s.clayPct > u.idealClayMax) {
        verdict = "warn";
        shrinkRisk = "Élevé (risque de fissures / casse à la cuisson)";
        const addDeg = Math.round(((s.clayPct - 78) / 78) * 100);
        correction = `Ajoutez ~${Math.max(15, Math.min(25, addDeg))} % de chamotte ou sable fin`;
        alerts.push("Argile très pure (> 85 %) : ajoutez impérativement 15–25 % de dégraissant (sable fin tamisé ou terre cuite pilée / chamotte) pour absorber les chocs thermiques.");
      } else {
        correction = "Ajoutez ~15–20 % de dégraissant fin (sable fin ou chamotte)";
        alerts.push("Bonne argile plastique : façonnez au colombin sans bulle d'air, puis séchez lentement 1–2 semaines à l'ombre à l'abri des courants d'air.");
      }
      if (!s.hasPreheat) {
        verdict = "warn";
        alerts.push("DANGER EXPLOSION EN FOSSE : préchauffez impérativement vos oyas > 100 °C autour des braises pendant 1–2 h avant de couvrir de bois vif (700–850 °C) !");
      } else {
        alerts.push("Cuisson basse température (700–850 °C) validée : votre terre cuite restera microporeuse, parfaite pour irriguer par succion racinaire (Ch. 6.2).");
      }
    } else {
      if (s.clayPct < u.idealClayMin) {
        verdict = "warn";
        shrinkRisk = "Faible retrait, mais mélange friable";
        correction = `Enrichissez en argile (+${Math.round((u.idealClayMin - s.clayPct) * 1.4)} L d'argile / 100 L de terre)`;
        alerts.push(`Terre trop maigre (${s.clayPct} % d'argile contre ${u.idealClayMin}–${u.idealClayMax} % visés) : manque de cohésion mécanique. Ajoutez une terre plus argileuse et vérifiez avec le test de la pastille sèche.`);
      } else if (s.clayPct > u.idealClayMax) {
        verdict = "warn";
        shrinkRisk = "Élevé (fissuration au retrait !)";
        const targetMid = (u.idealClayMin + u.idealClayMax) / 2;
        const sandToAddL = Math.round(((s.clayPct / targetMid) - 1) * 100);
        correction = `Dégraissez avec ~${sandToAddL} L de sable grossier / 100 L de terre`;
        alerts.push(`Terre trop argileuse (${s.clayPct} % contre ${u.idealClayMin}–${u.idealClayMax} % visés) : risque fort de fissures au séchage ! Ajoutez ~${sandToAddL} L de sable grossier (0–4 mm) par 100 L de terre + fibres végétales.`);
      } else {
        correction = "Dosage argile/sable optimal : ajoutez les fibres végétales";
        alerts.push("Excellente fenêtre granulométrique ! Validez toujours sur place par le test de la pastille sèche (zéro fissure) et le test de chute de la boule.");
      }

      if (!s.hasBoots) {
        verdict = "warn";
        alerts.push("Manque « de bonnes bottes » : un mur en terre posé directement sur sol humide s'érode par remontées capillaires. Construisez un soubassement en pierre/drain de 30–50 cm (chaux NHL).");
      }
      if (!s.hasHat) {
        verdict = "warn";
        alerts.push("Manque « un bon chapeau » : prévoyez un débord de toit généreux (≥ 40–60 cm) et n'appliquez jamais d'enduit ciment étanche (préférez un enduit terre ou chaux aérienne CL : Ca(OH)₂ + CO₂ → CaCO₃ + H₂O).");
      }
    }

    return { u, correction, shrinkRisk, alerts, verdict };
  }

  function computeGlue(s) {
    const g = GLUES[s.glueType];
    const w = s.batchG;
    let formulaKpi = "";
    let formulaSub = "";

    if (s.glueType === "brai") {
      const resin = Math.round(w * 0.7);
      const charcoal = Math.round(w * 0.2);
      const wax = w - resin - charcoal;
      formulaKpi = `${resin} g de résine • ${charcoal} g de charbon • ${wax} g de cire`;
      formulaSub = "Ratio classique 70 % / 20 % / 10 % (total " + w + " g)";
    } else if (s.glueType === "caseine") {
      const curd = Math.round(w * 0.88);
      const lime = Math.max(5, w - curd);
      const milkMl = Math.round(curd * 5.5);
      formulaKpi = `${curd} g de caillé pressé + ${lime} g de chaux Ca(OH)₂`;
      formulaSub = `Issu d'environ ${milkMl} mL de lait écrémé caillé au vinaigre`;
    } else {
      const flour = Math.round(w * 0.22);
      const water = w - flour;
      formulaKpi = `${flour} g de farine + ${water} mL d'eau`;
      formulaSub = "Chauffer en remuant à 65–75 °C (gélatinisation de l'amidon)";
    }

    return { g, formulaKpi, formulaSub };
  }

  function renderControls() {
    const body = host.querySelector("[data-tab-body]");
    if (!body) return;

    if (state.tab === "terre") {
      const isOya = state.earthUse === "oya";
      body.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Ouvrage en terre</span>
            <select class="season-select" data-s="earthUse">
              ${Object.entries(EARTH_USES).map(([k, v]) => `<option value="${k}" ${state.earthUse === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Taux d'argile estimé (test du bocal) : <strong data-v-clay>${state.clayPct} %</strong></span>
            <input type="range" min="5" max="95" step="1" value="${state.clayPct}" data-r="clayPct" />
          </label>
        </div>
        <div class="lab-checks-row" style="margin:0.75rem 0 1rem;display:flex;flex-wrap:wrap;gap:1rem;">
          ${
            isOya
              ? `
            <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
              <input type="checkbox" data-c="hasPreheat" ${state.hasPreheat ? "checked" : ""} />
              <span>Préchauffage progressif > 100 °C autour des braises (1–2 h) avant feu vif</span>
            </label>
          `
              : `
            <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
              <input type="checkbox" data-c="hasBoots" ${state.hasBoots ? "checked" : ""} />
              <span>De bonnes bottes (soubassement en pierre/drain 30–50 cm)</span>
            </label>
            <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
              <input type="checkbox" data-c="hasHat" ${state.hasHat ? "checked" : ""} />
              <span>Un bon chapeau (débord de toit ≥ 40–60 cm)</span>
            </label>
          `
          }
        </div>
      `;
    } else {
      body.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Type de colle naturelle</span>
            <select class="season-select" data-s="glueType">
              ${Object.entries(GLUES).map(([k, v]) => `<option value="${k}" ${state.glueType === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Quantité à préparer : <strong data-v-batch>${state.batchG} g</strong></span>
            <input type="range" min="50" max="500" step="25" value="${state.batchG}" data-r="batchG" />
          </label>
        </div>
      `;
    }

    body.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        if (sel.dataset.s === "earthUse") {
          if (state.earthUse === "oya" && state.clayPct < 55) state.clayPct = 78;
          if (state.earthUse !== "oya" && state.clayPct > 55) state.clayPct = 24;
          renderControls();
        }
        interactions += 1;
        updateOutput();
      });
    });
    body.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        updateOutput();
      });
    });
    body.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.c] = chk.checked;
        interactions += 1;
        updateOutput();
      });
    });
  }

  function updateOutput() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Formulateur interactif";
    }
    host.querySelectorAll("[data-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tab === state.tab);
    });
    const vc = host.querySelector("[data-v-clay]");
    if (vc) vc.textContent = `${state.clayPct} %`;
    const vb = host.querySelector("[data-v-batch]");
    if (vb) vb.textContent = `${state.batchG} g`;

    const out = host.querySelector("[data-output]");
    if (!out) return;

    if (state.tab === "terre") {
      const r = computeEarth(state);
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Correction granulométrique</span>
            <strong class="calc-kpi-val">${escapeHtml(r.correction)}</strong>
            <small>Cible argile : ${r.u.idealClayMin}–${r.u.idealClayMax} %</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Risque de retrait / fissure</span>
            <strong class="calc-kpi-val">${escapeHtml(r.shrinkRisk)}</strong>
            <small>${escapeHtml(r.u.waterState)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Armature / dégraissant</span>
            <strong class="calc-kpi-val">${state.earthUse === "oya" ? "Minéral (chamotte/sable)" : "Fibres végétales"}</strong>
            <small>${escapeHtml(r.u.fiberNote)}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    } else {
      const r = computeGlue(state);
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Formule pesée (${state.batchG} g)</span>
            <strong class="calc-kpi-val">${escapeHtml(r.formulaKpi)}</strong>
            <small>${escapeHtml(r.formulaSub)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Tenue à l'eau</span>
            <strong class="calc-kpi-val">${escapeHtml(r.g.waterResist)}</strong>
            <small>${escapeHtml(r.g.bestFor)}</small>
          </div>
        </div>
        <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            <li><strong>Mécanisme :</strong> ${escapeHtml(r.g.mechanism)}</li>
            <li><strong>Sécurité &amp; mise en œuvre :</strong> ${escapeHtml(r.g.safety)}</li>
          </ul>
        </div>
      `;
    }

    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Formulateur Terre & Colles validé" : "Valider mon atelier Terre crue & Colles";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Formulateur Matériaux &amp; Colles • Chapitre 28.4</p>
          <h3>Formulateur Terre à bâtir (torchis, bauge, adobe, oya) &amp; colles naturelles</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-tabs" style="margin-bottom:0.85rem;">
        <button type="button" class="pill-btn is-active" data-tab="terre">1. Formulateur Terre &amp; Oyas</button>
        <button type="button" class="pill-btn" data-tab="colles">2. Doseur de Colles naturelles</button>
      </div>

      <div data-tab-body></div>
      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.tab;
        interactions += 1;
        renderControls();
        updateOutput();
      });
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-terre-crue-colles", {
          tab: state.tab,
          earthUse: state.earthUse,
          clayPct: state.clayPct,
          glueType: state.glueType,
          interactions,
        });
        updateOutput();
      }
    });

    renderControls();
    updateOutput();
  }

  init();
}
