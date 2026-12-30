import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-fumiers"]');

if (host) {
  const SOURCES = {
    cheval: {
      label: "Fumier de cheval (pailleux)",
      doseKgM2: 3.5,
      kgPerWheelbarrow: 28,
      nPct: 0.6,
      pPct: 0.3,
      kPct: 0.6,
      freshSafe: false,
      note: "Chaud et aéré : excellent pour sols argileux ou couches chaudes. Vérifiez toujours vermifuges (ivermectine) et origine du foin (aminopyralide).",
    },
    bovin: {
      label: "Fumier bovin (vache)",
      doseKgM2: 4.0,
      kgPerWheelbarrow: 40,
      nPct: 0.5,
      pPct: 0.25,
      kPct: 0.6,
      freshSafe: false,
      note: "Fumier froid très humifère : idéal sur sols sableux ou fatigués, libération douce et durable.",
    },
    mouton: {
      label: "Fumier de mouton / chèvre",
      doseKgM2: 2.5,
      kgPerWheelbarrow: 35,
      nPct: 0.8,
      pPct: 0.35,
      kPct: 0.9,
      freshSafe: false,
      note: "Chaud et riche en potassium (K₂O) : parfait composté pour tomates, courges, pommes de terre et verger.",
    },
    volaille: {
      label: "Fientes de volailles (poules / canards)",
      doseKgM2: 0.7,
      kgPerWheelbarrow: 40,
      nPct: 1.8,
      pPct: 1.4,
      kPct: 0.9,
      freshSafe: false,
      note: "Très concentré en azote ammoniacal et phosphore : manipulez avec masque FFP2 (poussières/pathogènes), ne préparez jamais de « thé/purin de fientes crues », diluez avec 2 volumes de paille/feuilles et compostez à chaud (≥ 55 °C) ou 6–12 mois.",
    },
    lapin: {
      label: "Fumier de lapin (crottes sèches pures)",
      doseKgM2: 0.9,
      kgPerWheelbarrow: 35,
      nPct: 1.4,
      pPct: 0.8,
      kPct: 0.9,
      freshSafe: true,
      note: "Les crottes sèches pures (0,5–1 kg/m²) sont froides et utilisables en surface sans brûler (en respectant le délai sanitaire sur légumes crus). Attention : une litière de clapier saturée d'urine est chaude (ammoniac) et doit être compostée avant épandage !",
    },
    laine: {
      label: "Laine de mouton brute (paillage)",
      doseKgM2: 0.5,
      kgPerWheelbarrow: 5,
      nPct: 10.5,
      pPct: 0.2,
      kPct: 4.5,
      freshSafe: true,
      note: "Paillage retenant 3× son poids en eau avec libération très lente d'azote et de potasse (suint) sur 1 à 2 ans. Vérifiez toujours l'absence de traitements antiparasitaires externes récents (ectoparasiticides) avant usage potager.",
    },
  };

  let state = {
    source: "cheval",
    maturity: "composte", // frais | composte
    cropType: "gourmand", // gourmand | racine | cru
    areaM2: 30,
    bioCertified: true,
  };
  let done = isExerciseCompletedLocal("atelier-fumiers");
  let interactions = 0;

  function compute(s) {
    const src = SOURCES[s.source];
    let mult = 1;
    if (s.cropType === "racine") mult = 0.25;
    if (s.cropType === "cru") mult = 0.6;
    const totalKg = Number((src.doseKgM2 * mult * s.areaM2).toFixed(1));
    const wheelbarrows = Number((totalKg / src.kgPerWheelbarrow).toFixed(1));
    const nG = Math.round(totalKg * src.nPct * 10);
    const pG = Math.round(totalKg * src.pPct * 10);
    const kG = Math.round(totalKg * src.kPct * 10);

    const alerts = [];
    let verdict = "ok";
    let delay = "Aucun délai sanitaire (matière compostée ou laine brute propre)";

    if (s.maturity === "frais" && !src.freshSafe) {
      verdict = "warn";
      alerts.push("Risque de brûlure racinaire (ammoniac) et pathogènes : compostez 6–12 mois (ou phase thermophile 55–65 °C) avant d'étaler !");
    } else if (s.maturity === "frais" && s.source === "lapin") {
      if (s.cropType === "cru" || s.cropType === "racine") {
        verdict = "warn";
        alerts.push("Crottes de lapin fraîches sur légumes crus ou racines : même sans brûlure racinaire (si pures et sans urine), respectez impérativement 120 jours avant récolte ou compostez à chaud contre les pathogènes !");
      } else {
        alerts.push("Crottes de lapin fraîches : utilisables en surface uniquement si sèches et pures (sans litière urinée), en respectant 90 jours avant récolte (ou compostez en cas de doute).");
      }
    }
    if (s.maturity === "frais" && s.source !== "laine") {
      delay = s.cropType === "cru" || s.cropType === "racine"
        ? "120 jours recommandés avant récolte (légume cru en contact avec le sol)"
        : "90 jours recommandés avant récolte (légume hors sol / cuit)";
    }
    if (s.cropType === "racine" && s.source !== "laine") {
      verdict = "warn";
      alerts.push("Carottes, radis, oignons et ail redoutent le fumier (fourchage des racines et pourriture des bulbes) : apportez-le sur la culture précédente dans la rotation !");
    }
    if (!s.bioCertified && s.source === "laine") {
      verdict = "warn";
      alerts.push("Laine issue d'élevage non bio : vérifiez auprès de l'éleveur l'absence de bains ou pour-on antiparasitaires externes (pyréthrinoïdes, organophosphorés) persistants dans le suint avant de pailler des légumes !");
    } else if (!s.bioCertified && (s.source === "cheval" || s.source === "bovin" || s.source === "mouton" || s.source === "lapin")) {
      verdict = "warn";
      alerts.push("Origine non bio : faites impérativement le bio-essai du haricot en godet (14–21 j, jusqu'aux premières feuilles trifoliées) pour exclure l'aminopyralide, et vérifiez la date du dernier vermifuge (ivermectine).");
    }
    if (s.source === "volaille" && s.areaM2 > 0) {
      alerts.push("Fientes très riches en phosphore : ne pas répéter chaque année au même endroit (risque de blocage mycorhizien) et portez un masque FFP2 au curage.");
    }

    return { src, totalKg, wheelbarrows, nG, pG, kG, delay, alerts, verdict };
  }

  function update() {
    const r = compute(state);
    const vArea = host.querySelector("[data-v-areaM2]");
    if (vArea) vArea.textContent = `${state.areaM2} m²`;
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur interactif";
    }
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Dose conseillée</span>
            <strong class="calc-kpi-val">${r.totalKg.toLocaleString("fr-FR")} kg</strong>
            <small>≈ ${r.wheelbarrows.toLocaleString("fr-FR")} ${r.wheelbarrows >= 2 ? "brouettes" : "brouette"} (~${r.src.kgPerWheelbarrow} kg/brouette)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Apports estimés (total)</span>
            <strong class="calc-kpi-val">${r.nG.toLocaleString("fr-FR")} g N · ${r.pG.toLocaleString("fr-FR")} g P₂O₅ · ${r.kG.toLocaleString("fr-FR")} g K₂O</strong>
            <small>Libération progressive dans le sol</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Délai avant récolte</span>
            <strong class="calc-kpi-val" style="font-size:0.95rem;">${escapeHtml(r.delay)}</strong>
            <small>Sécurité sanitaire potagère</small>
          </div>
        </div>

        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.45rem;"><strong>Profil agronomique :</strong> ${escapeHtml(r.src.note)}</p>
          ${r.alerts.length ? `<ul style="margin:0.35rem 0 0;padding-left:1.2rem;">${r.alerts.map((a) => `<li><strong>Vigilance :</strong> ${escapeHtml(a)}</li>`).join("")}</ul>` : `<p style="margin:0;"><strong>Feu vert :</strong> dosage, maturité et filière compatibles avec cette culture.</p>`}
        </div>
      `;
    }
    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Bilan fumiers validé" : "Valider mon bilan fumiers";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calculateur fumiers • Chapitre 21.1</p>
          <h3>Calculateur &amp; vérificateur de fumiers et amendements animaux</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Matière animale</span>
          <select class="season-select" data-s="source">
            ${Object.entries(SOURCES).map(([k, v]) => `<option value="${k}" ${state.source === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
          </select>
        </label>

        <label class="lab-field">
          <span>État de maturité</span>
          <select class="season-select" data-s="maturity">
            <option value="composte" ${state.maturity === "composte" ? "selected" : ""}>Bien composté (6–12 mois ou 60 °C)</option>
            <option value="frais" ${state.maturity === "frais" ? "selected" : ""}>Frais / brut (sortie d'écurie ou poulailler)</option>
          </select>
        </label>

        <label class="lab-field">
          <span>Culture envisagée sur la planche</span>
          <select class="season-select" data-s="cropType">
            <option value="gourmand" ${state.cropType === "gourmand" ? "selected" : ""}>Légumes gourmands (courges, tomates, choux, pommes de terre)</option>
            <option value="cru" ${state.cropType === "cru" ? "selected" : ""}>Légumes feuilles crus (laitues, épinards, mâche, fraises)</option>
            <option value="racine" ${state.cropType === "racine" ? "selected" : ""}>Racines &amp; Allioïdées (ex-Alliacées : carottes, radis, oignons, ail)</option>
          </select>
        </label>

        <label class="lab-field">
          <span>Surface à amender : <strong data-v-areaM2>${state.areaM2} m²</strong></span>
          <input type="range" min="4" max="200" step="2" value="${state.areaM2}" data-r="areaM2" />
        </label>
      </div>

      <div class="lab-checks-row" style="margin:0.75rem 0 1rem;">
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="bioCertified" ${state.bioCertified ? "checked" : ""} />
          <span>Élevage bio connu (foin non traité, vermifugation raisonnée)</span>
        </label>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
        <span class="muted" style="font-size:0.88rem;">Essayez « Fientes de volailles » à l'état frais ou « Carottes » pour voir les garde-fous.</span>
      </div>
    `;

    update();

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.c] = chk.checked;
        interactions += 1;
        update();
      });
    });
    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-fumiers", { source: state.source, interactions });
        update();
      }
    });
  }

  init();
}
