import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-charpente-bois"]');

if (host) {
  const BUILDINGS = {
    abri_bois: {
      label: "Abri à bois ouvert",
      bracing: "Jambes de force diagonales à 45° (50–70 cm) sur chaque poteau dans les 2 axes X et Y.",
      wood: "Poteaux douglas hors aubier / mélèze / chêne sur pieds galvanisés ≥ 15 cm au-dessus du sol ; côtés ouverts pour ventiler les bûches.",
      windNote: "Ancrage crucial contre le soulèvement au vent (plots béton 35×35×50 cm minimum + liaison haute boulonnée).",
    },
    poulailler: {
      label: "Poulailler bois surélevé",
      bracing: "Panneaux OSB 3 (12–15 mm) vissés périphériquement tous les 15 cm OU écharpes diagonales + écharpe de porte du bas-gonds vers haut-serrure.",
      wood: "Ossature douglas/épicéa abritée + bardage mélèze/douglas ventilé ; surélévation ≥ 30–40 cm anti-humidité et anti-rongeurs.",
      windNote: "Écran sous-toiture + lame d'air ventilée indispensables pour éviter toute condensation humide nocive aux volailles.",
    },
    serre_bois: {
      label: "Petite serre bois vitrée / polycarbonate",
      bracing: "Contrefiches d'angle assemblées à mi-bois ou tenon-mortaise chevillé ; fondation sur plots ou muret pierre hors rejaillissement.",
      wood: "Douglas hors aubier, mélèze ou robinier (résiste à l'hygrométrie forte de la serre sans sels toxiques près des légumes !).",
      windNote: "Prévoir ouvrants hauts (≥ 15–20 % de surface) et visserie 100 % inox A2/A4.",
    },
    carport: {
      label: "Préau d'atelier / abri voiture",
      bracing: "Fort contreventement par jambes de force en chêne/douglas embrevées + chevillées ou boulonnées dans les 2 axes.",
      wood: "Poteaux 120×120 à 150×150 mm en douglas/chêne sur pieds de poteaux réglables lourds hors zone d'éclaboussure.",
      windNote: "Effet « aile d'avion » maximal : exige un calcul de charpente précis si portée > 4 m ou zone de neige lourde !",
    },
  };

  const COVERINGS = {
    bac_acier: {
      label: "Bac acier / tôle nervurée",
      minSlope: "7 à 10 % (≥ 15 % si recouvrement)",
      loadFactor: 1.0,
      tip: "Vis en SOMMET d'onde (rondelle EPDM) + feutre anti-condensation ou écran HPV + contre-lattage ventilé.",
    },
    polycarbonate: {
      label: "Polycarbonate alvéolaire (16 mm)",
      minSlope: "10 à 15 %",
      loadFactor: 0.95,
      tip: "Face traitée anti-UV tournée vers le soleil, ruban plein en haut, micro-perforé en bas, jeu de dilatation.",
    },
    shingle: {
      label: "Bardeau bitumé (shingle) sur volige",
      minSlope: "20 % (~11°)",
      loadFactor: 1.1,
      tip: "Exige un platelage bois continu (volige ou OSB 3) + clous larges galvanisés.",
    },
    tuile: {
      label: "Tuiles mécaniques ou canal",
      minSlope: "25 à 35 % (selon modèle/région)",
      loadFactor: 1.28,
      tip: "Charge permanente élevée (~45–55 kg/m²) : majorez impérativement les sections de pannes et chevrons !",
    },
  };

  const SNOW_ZONES = {
    plaine: { label: "Plaine / climat doux (< 400 m)", factor: 1.0 },
    colline: { label: "Colline / neige modérée (400–800 m)", factor: 1.18 },
    montagne: { label: "Montagne / neige lourde (> 800 m)", factor: 1.38 },
  };

  const state = {
    building: "abri_bois",
    spanM: 3.0,
    covering: "bac_acier",
    snow: "plaine",
  };

  let done = isExerciseCompletedLocal("atelier-charpente-bois");
  let interactions = 0;

  function pickBeamHeight(rawMm) {
    const std = [100, 125, 150, 175, 200, 225, 250, 280, 300];
    return std.find((h) => h >= rawMm) || 300;
  }

  function pickRafterHeight(rawMm) {
    const std = [75, 100, 125, 150, 175, 200];
    return std.find((h) => h >= rawMm) || 200;
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Assistant charpente";
    }
    const vSpan = host.querySelector("[data-v-span]");
    if (vSpan) vSpan.textContent = `${state.spanM.toFixed(1).replace(".", ",")} m`;

    const b = BUILDINGS[state.building];
    const c = COVERINGS[state.covering];
    const s = SNOW_ZONES[state.snow];

    const mult = c.loadFactor * s.factor;
    // Rule of thumb for beam height on edge: h ≈ (L / 15.5) * mult
    const rawBeamH = ((state.spanM * 1000) / 15.5) * mult;
    const beamH = pickBeamHeight(rawBeamH);
    const beamW = beamH >= 225 ? 100 : 75;

    // Rafters (assuming intermediate support or 60% of span / direct rafters <= 2.5m)
    const rafterSpan = Math.min(state.spanM, 2.6);
    const rawRafterH = ((rafterSpan * 1000) / 19) * mult;
    const rafterH = pickRafterHeight(rawRafterH);
    const rafterW = rafterH >= 150 ? 63 : 50;

    const beamExceeded = rawBeamH > 300;
    const heavyCase =
      beamExceeded ||
      state.spanM >= 4.2 ||
      (state.snow === "montagne" && state.spanM >= 3.2) ||
      (state.covering === "tuile" && state.spanM >= 3.8);

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Panne / poutre sur chant</span>
            <strong class="calc-kpi-val">${beamExceeded ? `> 300 mm (${Math.ceil(rawBeamH)} mm)` : `${beamW} × ${beamH} mm`}</strong>
            <small>${beamExceeded ? "Hors bois massif courant — bureau d'études / lamellé-collé ou poteau intermédiaire requis" : `Repère portée ${state.spanM.toFixed(1).replace(".", ",")} m (bois C24)`}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Chevron (entraxe 50–60 cm)</span>
            <strong class="calc-kpi-val">${rafterW} × ${rafterH} mm</strong>
            <small>Toujours posé sur chant (h³)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Pente minimale requise</span>
            <strong class="calc-kpi-val">${escapeHtml(c.minSlope)}</strong>
            <small>${escapeHtml(c.label)}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${heavyCase ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${heavyCase ? `<li><strong>Vigilance portée / charge lourde :</strong> ajoutez un poteau intermédiaire ou faites valider le dimensionnement par un charpentier / bureau d'études (neige lourde, tuiles ou section > 300 mm).</li>` : ""}
            <li><strong>Contreventement :</strong> ${escapeHtml(b.bracing)}</li>
            <li><strong>Durabilité bois &amp; hors sol :</strong> ${escapeHtml(b.wood)}</li>
            <li><strong>Couverture &amp; condensation :</strong> ${escapeHtml(c.tip)}</li>
            <li><strong>Vent &amp; visserie :</strong> ${escapeHtml(b.windNote)} Vis de charpente structurelles (inox A2/A4 si chêne ou extérieur — zéro vis à plaques de plâtre !).</li>
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-charpente-bois", {
        building: state.building,
        spanM: state.spanM,
        covering: state.covering,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Menuiserie &amp; petite charpente • Chapitre 34.4</p>
        <h3>Dimensionneur repère : portée sur chant, pente &amp; liste de contrôle anti-pourriture</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Type d'ouvrage utilitaire</span>
        <select class="season-select" data-s="building">
          ${Object.entries(BUILDINGS).map(([k, v]) => `<option value="${k}" ${state.building === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Portée libre entre poteaux : <strong data-v-span></strong></span>
        <input type="range" min="1.5" max="5.0" step="0.5" value="${state.spanM}" data-r="spanM" />
      </label>
      <label class="lab-field">
        <span>Couverture prévue</span>
        <select class="season-select" data-s="covering">
          ${Object.entries(COVERINGS).map(([k, v]) => `<option value="${k}" ${state.covering === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Exposition neige</span>
        <select class="season-select" data-s="snow">
          ${Object.entries(SNOW_ZONES).map(([k, v]) => `<option value="${k}" ${state.snow === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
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
