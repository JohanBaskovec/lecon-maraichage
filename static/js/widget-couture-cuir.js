import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-couture-cuir"]');

if (host) {
  const TASKS = {
    genou_jean: {
      label: "Genou de jean / pantalon de travail déchiré",
      stitch: "Pièce +3–4 cm + Sashiko / reprise",
      needle: "Aiguille Jeans 100/16–110/18",
      thread: "Fil polyester extra-fort (n° 30–50)",
      mode: "repair",
    },
    accroc_veste: {
      label: "Accroc veste / curseur de fermeture éclair / bouton",
      stitch: "Pièce interne · Curseur neuf · Queue de fil",
      needle: "Universelle 90/14 + pince plate fine",
      thread: "Fil polyester fort (n° 50–80) ciré main",
      mode: "repair",
    },
    cuir_harnais: {
      label: "Cuir : bottes de travail, sangle ou étui d'outil",
      stitch: "Point sellier à 2 aiguilles (en 8)",
      needle: "Alêne losange + 2 aiguilles bout rond",
      thread: "Fil lin/polyester poissé 0,8–1 mm (4× longueur)",
      mode: "leather",
    },
    toile_ciree_souple: {
      label: "Toile cirée souple (tablier, sac de récolte)",
      stitch: "Coton/lin serré 300–400 g/m² · 65/35",
      needle: "Pinceau soies + sèche-cheveux",
      thread: "65 % cire d'abeille + 35 % huile de lin cuite",
      mode: "wax_soft",
    },
    toile_ciree_pluie: {
      label: "Toile cirée pluie battante (veste, guêtres, bâche)",
      stitch: "Coton/lin serré 350–450 g/m² · 50/35/15",
      needle: "Pinceau soies + décapeur doux / fer + papier",
      thread: "50 % cire d'abeille + 35 % cire dure/huile + 15 % colophane",
      mode: "wax_rain",
    },
    laine_trouee: {
      label: "Chaussette ou pull en laine troué",
      stitch: "Reprisage en tissage sur champignon",
      needle: "Aiguille à laine bout rond + champignon bois",
      thread: "Fil de laine de même calibre (chaîne + trame)",
      mode: "wool",
    },
  };

  const state = {
    task: "toile_ciree_souple",
    areaM2: 1.0,
    intensity: "courant",
  };

  let done = isExerciseCompletedLocal("atelier-couture-cuir");
  let interactions = 0;

  function fmt(n, d = 1) {
    return n.toFixed(d).replace(".", ",");
  }

  function compute() {
    const t = TASKS[state.task];
    const mult = state.intensity === "intensif" ? 1.2 : 1.0;

    if (t.mode === "wax_soft") {
      const totalG = Math.round(state.areaM2 * 100 * mult);
      const waxG = Math.round(totalG * 0.65);
      const oilG = totalG - waxG;
      return {
        ok: true,
        kpi1Label: "Mélange total à fondre",
        kpi1Val: `${totalG} g (${fmt(state.areaM2)} m²)`,
        kpi1Sub: `${waxG} g cire d'abeille + ${oilG} g huile de lin`,
        kpi2Label: "Tissu & préparation",
        kpi2Val: "Coton/lin 300–400 g/m²",
        kpi2Sub: "Tissage serré, lavé SANS adoucissant",
        kpi3Label: "Finition & entretien",
        kpi3Val: "Imprégnation chaude",
        kpi3Sub: "Brosse à sec + eau froide (0 machine !)",
        notes: [
          `Faites fondre ${waxG} g de cire d'abeille et ${oilG} g d'huile de lin cuite STRICTEMENT au bain-marie (75–85 °C, jamais sur flamme directe !).`,
          "Appliquez en 2 couches fines au pinceau puis passez au sèche-cheveux chaud (ou fer tiède sous papier sulfurisé) pour faire pénétrer la cire au cœur des fibres.",
          "Sécurité incendie huile de lin : étendez immédiatement les chiffons imbibés À PLAT DEHORS jusqu'à séchage complet (risque d'auto-combustion en boule !). Laissez durcir la toile 48–72 h.",
        ],
      };
    }

    if (t.mode === "wax_rain") {
      const totalG = Math.round(state.areaM2 * 120 * mult);
      const waxG = Math.round(totalG * 0.5);
      const baseG = Math.round(totalG * 0.35);
      const rosinG = totalG - waxG - baseG;
      return {
        ok: true,
        kpi1Label: "Formule pluie battante",
        kpi1Val: `${totalG} g (${fmt(state.areaM2)} m²)`,
        kpi1Sub: `${waxG} g cire + ${baseG} g paraffine/cire dure + ${rosinG} g colophane`,
        kpi2Label: "Tissu & coutures",
        kpi2Val: "Coton/lin 350–450 g/m²",
        kpi2Sub: "Insister sur épaules, coudes et coutures",
        kpi3Label: "Durabilité",
        kpi3Val: "Réimperméabilisable à vie",
        kpi3Sub: "Zéro PFAS · retouche aux plis tous les 1–2 ans",
        notes: [
          `Mélange au bain-marie doux (80–85 °C) : ${waxG} g de cire d'abeille + ${baseG} g de cire dure/paraffine (ou huile de lin) + ${rosinG} g de colophane de pin finement pilée.`,
          "La colophane renforce l'adhérence mécanique sur les fibres et limite les traces blanches aux pliures sous la pluie battante.",
          "Ne lavez jamais à l'eau chaude ni au détergent : brossez la boue sèche, rincez à l'éponge froide et réactivez au sèche-cheveux.",
        ],
      };
    }

    if (t.mode === "leather") {
      const balmG = Math.round(state.areaM2 * 60 * mult);
      const waxG = Math.round(balmG * 0.3);
      const fatG = balmG - waxG;
      const seamCm = Math.round(state.areaM2 * 40);
      const threadCm = seamCm * 4;
      return {
        ok: true,
        kpi1Label: "Baume cuir maison (30/70)",
        kpi1Val: `${balmG} g de baume`,
        kpi1Sub: `${waxG} g de cire d'abeille + ${fatG} g de suif fondu / huile`,
        kpi2Label: "Point sellier (si couture)",
        kpi2Val: `Fil ≈ ${threadCm} cm`,
        kpi2Sub: `Règle 4× pour ~${seamCm} cm de couture · pas 4–5 mm`,
        kpi3Label: "Règle vitale séchage",
        kpi3Val: "18–22 °C + journal",
        kpi3Sub: "JAMAIS près d'un radiateur ou poêle !",
        notes: [
          "Séchage des bottes mouillées : brossez la boue à l'eau tiède, retirez les semelles, bourrez de papier journal froissé (changé après 3–4 h) et séchez loin de toute chaleur (> 45 °C détruit définitivement le collagène du cuir !).",
          `Appliquez une noisette de baume (${waxG} g de cire + ${fatG} g de suif/huile) sur cuir propre et sec toutes les 4–8 semaines (évitez la cire lourde sur membranes respirantes type Gore-Tex).`,
          "Pour étuis, sangles et harnais : percez à l'alêne losange à 45° et cousez au point sellier à 2 aiguilles bout rond — chaque point verrouillé en « 8 » résiste aux ronces sans jamais se découdre.",
        ],
      };
    }

    if (t.mode === "wool") {
      return {
        ok: true,
        kpi1Label: "Technique adaptée",
        kpi1Val: "Tissage sur champignon",
        kpi1Sub: "Chaîne verticale + trame alternée 1/1",
        kpi2Label: "Aiguille & fil",
        kpi2Val: "Aiguille bout rond",
        kpi2Sub: "Laine de même grosseur (0 tiraillement)",
        kpi3Label: "Entretien anti-feutrage",
        kpi3Val: "Eau froide / tiède",
        kpi3Sub: "Séchage à plat, zéro essorage brutal",
        notes: [
          "Glissez un champignon à repriser (ou petite courge/bocal lisse) sous le trou sans étirer le tricot, puis posez un fil de contour à 1 cm dans la zone saine pour stopper les mailles qui filent.",
          "Tendez des fils de chaîne parallèles (tous les 2 mm) puis tissez la trame en passant alternativement dessus/dessous : la reprise reste souple et plate, confortable même au talon dans une botte.",
          "Pour tricoter vos pièces d'hiver : privilégiez les moufles (plus chaudes que les gants) et mitaines (doigts libres au verger/jardin).",
        ],
      };
    }

    // repair (genou_jean or accroc_veste)
    const isJean = state.task === "genou_jean";
    return {
      ok: true,
      kpi1Label: "Technique structurelle",
      kpi1Val: isJean ? "Pièce +3–4 cm + Sashiko" : "Curseur / Queue de fil",
      kpi1Sub: isJean ? "Répartit l'effort au-delà des fibres usées" : "Sauve 80 % des vestes en 5 min",
      kpi2Label: "Aiguille & machine",
      kpi2Val: t.needle,
      kpi2Sub: "Machine mécanique tout métal recommandée",
      kpi3Label: "Fil recommandé",
      kpi3Val: isJean ? "Extra-fort (n° 30–50)" : "Polyester fort (n° 50–80)",
      kpi3Sub: "Tester tout vieux fil coton avant usage",
      notes: isJean
        ? [
            "Découpez une pièce de denim ou toile solide dépassant de 3 à 4 cm sur tout le pourtour de la zone amincie (jamais de couture bord à bord sur un genou !).",
            "Maintenez provisoirement la pièce à l'intérieur (épingles ou léger thermocollant) puis ancrez toute la surface par des lignes parallèles de points avant (sashiko, espacement 6–8 mm) ou des allers-retours serrés à la machine.",
            "Pour les bas de jambe effilochés, réalisez un ourlet double replié (1 cm + 1,5 cm) afin d'enfermer complètement le bord brut.",
          ]
        : [
            "Fermeture éclair qui s'ouvre derrière le passage : vérifiez le numéro au dos du curseur (5, 8, 5C spirale, 5V Vislon), resserrez très doucement (~0,5 mm) ou glissez un curseur neuf puis cousez une butée solide au sommet.",
            "Bouton sur veste épaisse : glissez une allumette sur le bouton pendant la couture puis enroulez 4–5 tours sous le bouton pour créer une queue de fil souple de 2–3 mm.",
            "Pour un accroc sur toile de veste, posez une pièce interne dépassant de 3 cm et piquez en zigzag fin ou au point de reprise.",
          ],
    };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Assistant couture & cuir";
    }
    const vArea = host.querySelector("[data-v-areaM2]");
    if (vArea) vArea.textContent = `${fmt(state.areaM2)} m²`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">${escapeHtml(r.kpi1Label)}</span>
            <strong class="calc-kpi-val">${escapeHtml(r.kpi1Val)}</strong>
            <small>${escapeHtml(r.kpi1Sub)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">${escapeHtml(r.kpi2Label)}</span>
            <strong class="calc-kpi-val">${escapeHtml(r.kpi2Val)}</strong>
            <small>${escapeHtml(r.kpi2Sub)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">${escapeHtml(r.kpi3Label)}</span>
            <strong class="calc-kpi-val">${escapeHtml(r.kpi3Val)}</strong>
            <small>${escapeHtml(r.kpi3Sub)}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.ok ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-couture-cuir", { task: state.task, areaM2: state.areaM2 });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Réparation textile &amp; cuir • Chapitre 28.5</p>
        <h3>Assistant Couture utilitaire, cuir &amp; formulateur de toile cirée (waxed canvas)</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Projet ou réparation</span>
        <select class="season-select" data-s="task">
          ${Object.entries(TASKS)
            .map(([k, v]) => `<option value="${k}" ${state.task === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Surface textile / cuir à traiter : <strong data-v-areaM2></strong></span>
        <input type="range" min="0.2" max="3.0" step="0.2" value="${state.areaM2}" data-r="areaM2" />
      </label>
      <label class="lab-field">
        <span>Sollicitation terrain</span>
        <select class="season-select" data-s="intensity">
          <option value="courant" selected>Jardin &amp; atelier courants</option>
          <option value="intensif">Intensif (pluie battante, boue, ronces)</option>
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
