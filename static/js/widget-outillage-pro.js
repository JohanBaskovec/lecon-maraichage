import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-outillage-pro"]');

if (host) {
  const TOOLS = [
    {
      id: "houe",
      label: "Houe maraîchère + 3 fers (lame oscillante, delta, butteurs)",
      costNew: 460,
      costShared: 250,
      hoursPer100m2: 6.5, // weeding hours saved per 100 m²/season (multi-series)
      note: "Rentable dès 200–300 m² : divise par 3 à 4 le temps de sarclage debout.",
    },
    {
      id: "baches",
      label: "Bâches d'ensilage 150 µm noir/blanc + sacs de sable (30 % surface)",
      costNew: 180,
      costShared: 110,
      hoursPer100m2: 5.5,
      note: "Meilleur retour sur temps dès 150–250 m² ; durée de vie 8–12 ans pliée à l'ombre.",
    },
    {
      id: "rateau",
      label: "Grelinette 6 dents / campagnole + râteau-rayonneur 75–80 cm",
      costNew: 420,
      costShared: 210,
      hoursPer100m2: 4.0,
      note: "Rangs rigoureusement parallèles (3 à 6 rangs) + décompactage sans retournement.",
    },
    {
      id: "semoir",
      label: "Semoir de précision Jang JP-1 + 4 rouleaux alvéolés",
      costNew: 690,
      costShared: 260,
      hoursPer100m2: 5.8,
      note: "Supprime la quasi-totalité de l'éclaircissage ; idéal en achat partagé CUMA/voisins.",
    },
    {
      id: "pyro",
      label: "Pyrodésherbeur propane (lance/rampe + bouteille + vitre témoin)",
      costNew: 360,
      costShared: 180,
      hoursPer100m2: 3.6,
      note: "Roi de la pré-levée carotte/panais (choc 70–80 °C) — interdit par sécheresse/risque incendie !",
    },
  ];

  const CROPS = {
    carotte: {
      label: "Carotte (graine nue)",
      seeder: "Jang JP-1 · rouleau X-24 ou XY-24 · espacement 1,5–2,5 cm · prof. 0,5–1 cm (4–5 rangs sur 75–80 cm)",
      calibrate: "Cible sur 1 m de table : 45 à 60 graines intactes sans doubles.",
      wheelConfig: "Double roue chevauchant le rang dès la levée (jusqu'à 20 cm), puis roue simple en inter-rang étroit (lame 125 mm).",
    },
    radis: {
      label: "Radis rond / Navet",
      seeder: "Jang JP-1 · rouleau F-24 ou MJ-24 (radis) / X-24, XY-24 ou Y-24 (navet) · espacement 2,5–4 cm (radis) / 5–7 cm (navet) · prof. 1–1,5 cm",
      calibrate: "Cible sur 1 m de table : 25–35 graines (radis) ou 15–20 graines (navet).",
      wheelConfig: "Double roue à la levée ou roue simple avec lame oscillante 125 mm ; cycle court (25–40 j) très sensible à un bon faux-semis.",
    },
    epinard: {
      label: "Épinard (pousses ou gros pieds)",
      seeder: "Jang JP-1 · rouleau MJ-12 ou LJ-12 · espacement 3–5 cm (jeunes pousses) ou 7–10 cm (pieds adultes) · prof. 1,5–2 cm (4–5 rangs)",
      calibrate: "Vérifiez que les graines irrégulières ne se coincent pas sous la brosse avant d'aller sur la planche.",
      wheelConfig: "Roue simple avec lame oscillante 125–150 mm au stade fil blanc ; terre bien fraîche et ressuyée.",
    },
    betterave: {
      label: "Betterave / Blette (glomérules)",
      seeder: "Jang JP-1 · rouleau LJ-12 ou MJ-12 (ou EarthWay disque betterave) · espacement 8–12 cm (betterave) / 20–25 cm (blette) · prof. 1,5–2 cm (3–4 rangs)",
      calibrate: "Un glomérule contient souvent 2–3 germes : ne serrez pas trop sur le rang pour éviter de démarier.",
      wheelConfig: "Roue simple avec lame oscillante 150–175 mm ou soc delta dès que la croûte durcit.",
    },
    mesclun: {
      label: "Mesclun / Roquette / Moutardes (jeunes pousses)",
      seeder: "Semoir Six-Row / Pinpoint Seeder (6 rangs à 5,7 cm en un passage — 6 à 12 rangs/planche !) ou Jang JP-1 rouleau F-24 / X-24 très serré",
      calibrate: "Semis dense sur 1–2 cm d'écart : privilégiez un faux-semis ou une bâche 150 µm 2–3 sem. avant, car aucun sarclage inter-rang n'est possible entre rangs à 5,7 cm !",
      wheelConfig: "Pas de houe entre rangs ultra-serrés : la propreté repose à 100 % sur la bâche d'ensilage ou le faux-semis préalable.",
    },
    poireau: {
      label: "Poireau / Haricot / Chou (repiqué ou grosses graines)",
      seeder: "Râteau-rayonneur (3 rangs à 25 cm) + rayonneur sur houe maraîchère (poireaux/choux) ; pour haricots/pois : Jang JP-1 rouleau BL-6 / L-6 ou EarthWay à 3–4 cm",
      calibrate: "Pour les haricots au semoir, vérifiez sur table qu'aucune graine n'est fendue par le disque/rouleau.",
      wheelConfig: "Herse étrille à dents souples sur culture bien enracinée, puis disques butteurs face concave vers le rang pour chausser poireaux/haricots.",
    },
  };

  const STAGES = {
    prelevee: {
      label: "Pré-levée lente (carotte / panais avec vitre témoin)",
      tool: "Pyrodésherbeur propane (choc thermique 70–80 °C)",
      setting: "Posez une vitre 30 × 40 cm dès le semis ; flammez toute la planche le jour où les 1ers cotylédons percent sous la vitre (vitesse 2,5–4 km/h, test de l'empreinte de pouce : JAMAIS carboniser !). Strictement interdit par sécheresse/risque incendie.",
      warn: true,
    },
    filblanc: {
      label: "Adventices stade fil blanc / cotylédons (sol sec/ressuyé)",
      tool: "Houe maraîchère · Lame oscillante 125–250 mm (ou herse étrille sur culture enracinée)",
      setting: "Manches à hauteur du bassin, lame strictement parallèle au sol à 1,5–2 cm de profondeur max. Passez par journée sèche/ensoleillée pour dessécher les plantules en 2 h sans remonter de graines dormantes.",
      warn: false,
    },
    developpe: {
      label: "Adventices 2–4 vraies feuilles ou sol légèrement croûté",
      tool: "Houe maraîchère · Sarcloir delta (patte d'oie) ou lames Lelièvre",
      setting: "Profondeur 2,5–4 cm, lame affûtée à 25–30° à la lime plate. Gardez 4–5 cm de marge près des plantules fines ; en sol trop humide, attendez le ressuyage pour éviter de repiquer les adventices !",
      warn: false,
    },
    buttage: {
      label: "Buttage / chaussage ou débuttage du collet",
      tool: "Houe maraîchère · Disques butteurs / débutteurs réglables",
      setting: "Face concave vers le rang pour remonter la terre (poireaux, haricots, fenouils, jeunes choux) ; inversez les disques pour dégager le collet (oignons) sur terre meuble sans paille longue.",
      warn: false,
    },
    interculture: {
      label: "Relais entre deux séries estivales (sans travail du sol)",
      tool: "Bâche d'ensilage 150 µm noir/blanc + sacs de sable (2–4 semaines)",
      setting: "Fauchez ras les résidus, ARROSEZ copieusement (10–15 mm), posez la bâche hermétiquement lestée tous les 1,5–2 m (face blanche en haut si canicule > 32 °C). Au retrait : terre propre et grumeleuse prête au râteau-rayonneur !",
      warn: false,
    },
  };

  const state = {
    tab: "budget",
    areaM2: 450,
    hourlyVal: 18,
    mode: "neuf", // "neuf" | "partage"
    selected: {
      houe: true,
      baches: true,
      rateau: true,
      semoir: true,
      pyro: false,
    },
    crop: "carotte",
    stage: "filblanc",
  };

  let done = isExerciseCompletedLocal("atelier-outillage-pro");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-outillage-pro", {
        tab: state.tab,
        areaM2: state.areaM2,
        mode: state.mode,
        crop: state.crop,
        stage: state.stage,
      });
    }
  }

  function renderBudgetControls() {
    const checkboxes = TOOLS.map((t) => {
      const price = state.mode === "neuf" ? t.costNew : t.costShared;
      const checked = state.selected[t.id] ? "checked" : "";
      return `
        <label style="display:flex;align-items:flex-start;gap:0.55rem;padding:0.55rem 0.7rem;border:1px solid var(--rule);border-radius:8px;background:var(--paper);cursor:pointer;">
          <input type="checkbox" data-tool="${t.id}" ${checked} style="margin-top:0.2rem;" />
          <span style="font-size:0.9rem;line-height:1.35;">
            <strong>${escapeHtml(t.label)}</strong>
            <span style="color:var(--ink-muted);"> — ~${price} €</span><br />
            <small style="color:var(--ink-muted);">${escapeHtml(t.note)}</small>
          </span>
        </label>
      `;
    }).join("");

    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface cultivée en planches (75–80 cm) : <strong data-v-areaM2>${state.areaM2} m²</strong></span>
          <input type="range" min="100" max="4000" step="50" value="${state.areaM2}" data-r="areaM2" />
        </label>
        <label class="lab-field">
          <span>Mode d'acquisition (stratégie budgétaire)</span>
          <select class="season-select" data-s="mode">
            <option value="neuf" ${state.mode === "neuf" ? "selected" : ""}>Achat neuf individuel (qualité pro)</option>
            <option value="partage" ${state.mode === "partage" ? "selected" : ""}>Partagé CUMA / voisins / autoconstruction Atelier Paysan</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Valorisation indicative du temps économisé : <strong data-v-hourlyVal>${state.hourlyVal} €/h</strong></span>
          <input type="range" min="10" max="35" step="1" value="${state.hourlyVal}" data-r="hourlyVal" />
        </label>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(250px, 1fr));gap:0.55rem;margin-top:0.75rem;">
        ${checkboxes}
      </div>
    `;
  }

  function renderBudgetResults() {
    const picked = TOOLS.filter((t) => state.selected[t.id]);
    const totalCost = picked.reduce((acc, t) => acc + (state.mode === "neuf" ? t.costNew : t.costShared), 0);
    // Smooth, monotonic diminishing marginal savings above 1 500 m²
    const scale = state.areaM2 / 100;
    const effectiveScale = scale <= 15 ? scale : 15 + (scale - 15) * 0.8;
    const hoursSaved = Math.round(
      picked.reduce((acc, t) => acc + t.hoursPer100m2 * effectiveScale, 0)
    );
    const annualValue = hoursSaved * state.hourlyVal;
    const roiSeasons = annualValue > 0 ? +(totalCost / annualValue).toFixed(1) : 0;

    let diagClass = "is-ok";
    let diagTitle = "";
    let diagText = "";

    if (picked.length === 0) {
      diagClass = "is-warn";
      diagTitle = "Aucun équipement sélectionné";
      diagText = "Cochez au moins un outil ci-dessus (commencez par les bâches d'ensilage 150 µm et la houe maraîchère) pour calculer votre temps gagné et votre amortissement.";
    } else if (state.areaM2 < 250 && totalCost > 750) {
      diagClass = "is-warn";
      diagTitle = "Suréquipement probable sous 250 m²";
      diagText = "Sous 250 m², une bâche d'ensilage 150 µm + un bon sarcloir oscillant ou une houe maraîchère simple suffisent déjà largement. Pour un semoir Jang JP-1 ou un pyrodésherbeur, privilégiez l'achat partagé entre voisins/CUMA !";
    } else if (roiSeasons <= 2.0) {
      diagClass = "is-ok";
      diagTitle = "Investissement très vite amorti (≤ 2 saisons !)";
      diagText = `Sur ${state.areaM2} m² en planches standardisées (75–80 cm), cette panoplie économise environ ${hoursSaved} h de tâches répétitives par saison sans jamais compacter le sol vivant — et dure 10 à 25 ans avec un entretien simple.`;
    } else if (roiSeasons <= 4.0) {
      diagClass = "is-ok";
      diagTitle = "Amortissement confortable sur 2 à 4 saisons";
      diagText = `Matériel durable (8–25 ans) : le gain de confort dorsal et la régularité des semis justifient pleinement l'équipement, surtout si vous échelonnez l'achat sur 2 ans ou mutualisez le semoir.`;
    } else {
      diagClass = "is-warn";
      diagTitle = "Retour sur investissement lent (> 4 saisons)";
      diagText = "Testez l'option « Partagé CUMA / voisins / Atelier Paysan » ou décochez d'abord les outils les plus spécifiques (semoir JP-1, pyrodésherbeur) pour prioriser houe maraîchère + bâches 150 µm.";
    }

    const bedsCount = Math.max(1, Math.round(state.areaM2 / 24)); // ~0.8 m × 30 m = 24 m²

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Budget total estimé (${state.mode === "neuf" ? "neuf pro" : "partagé / autoconstruit"})</span>
          <strong class="calc-kpi-val">${totalCost.toLocaleString("fr-FR")} €</strong>
          <small>${picked.length} équipement${picked.length > 1 ? "s" : ""} · ≈ ${bedsCount} planche${bedsCount > 1 ? "s" : ""} de 30 m × 80 cm</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Temps économisé par saison</span>
          <strong class="calc-kpi-val">≈ ${hoursSaved} h / an</strong>
          <small>Soit ≈ ${(hoursSaved / 7).toFixed(1).replace(".", ",")} journées de 7 h libérées</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Retour sur investissement</span>
          <strong class="calc-kpi-val">${picked.length === 0 ? "—" : roiSeasons <= 0.5 ? "< 1 saison" : `${roiSeasons.toFixed(1).replace(".", ",")} saison${roiSeasons >= 2 ? "s" : ""}`}</strong>
          <small>Base ${state.hourlyVal} €/h · matériel durable 8–25 ans</small>
        </div>
      </div>

      <div class="lab-diagnosis ${diagClass}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.4rem 0;"><strong>${escapeHtml(diagTitle)} :</strong> ${escapeHtml(diagText)}</p>
        <p style="margin:0;"><strong>Ordre d'achat conseillé :</strong> 1) Bâches d'ensilage 150 µm + sacs de sable → 2) Houe maraîchère + lame oscillante → 3) Râteau-rayonneur 75–80 cm → 4) Semoir JP-1 (souvent idéal en partage) → 5) Pyrodésherbeur.</p>
      </div>
    `;
  }

  function renderSettingsControls() {
    const cropOpts = Object.entries(CROPS)
      .map(([k, v]) => `<option value="${k}" ${state.crop === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
      .join("");
    const stageOpts = Object.entries(STAGES)
      .map(([k, v]) => `<option value="${k}" ${state.stage === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
      .join("");

    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Culture ciblée (réglage semoir &amp; rangs)</span>
          <select class="season-select" data-s="crop">${cropOpts}</select>
        </label>
        <label class="lab-field">
          <span>Stade des adventices / opération sur la planche</span>
          <select class="season-select" data-s="stage">${stageOpts}</select>
        </label>
      </div>
    `;
  }

  function renderSettingsResults() {
    const c = CROPS[state.crop];
    const st = STAGES[state.stage];

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Semoir &amp; rouleau alvéolé recommandé</span>
          <strong class="calc-kpi-val" style="font-size:0.98rem;">${escapeHtml(c.label)}</strong>
          <small>${escapeHtml(c.seeder)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Fer / protocole désherbage adapté</span>
          <strong class="calc-kpi-val" style="font-size:0.98rem;">${escapeHtml(st.tool)}</strong>
          <small>Toujours sur sol ressuyé (sauf arrosage avant bâche)</small>
        </div>
      </div>

      <div class="lab-diagnosis ${st.warn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>1. Calibrage semoir (sur table avant semis) :</strong> ${escapeHtml(c.calibrate)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>2. Configuration houe pour cette culture :</strong> ${escapeHtml(c.wheelConfig)}</p>
        <p style="margin:0;"><strong>3. Réglage exact de l'opération :</strong> ${escapeHtml(st.setting)}</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur & réglages";
    }
    const vArea = host.querySelector("[data-v-areaM2]");
    if (vArea) vArea.textContent = `${state.areaM2} m²`;
    const vHourly = host.querySelector("[data-v-hourlyVal]");
    if (vHourly) vHourly.textContent = `${state.hourlyVal} €/h`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML = state.tab === "budget" ? renderBudgetResults() : renderSettingsResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML = state.tab === "budget" ? renderBudgetControls() : renderSettingsControls();

    ctrl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        if (sel.dataset.s === "mode") {
          renderControls();
        } else {
          updateResults();
        }
      });
    });

    ctrl.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        markInteracted();
        updateResults();
      });
    });

    ctrl.querySelectorAll("[data-tool]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state.selected[chk.dataset.tool] = chk.checked;
        markInteracted();
        updateResults();
      });
    });

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Outillage bio-intensif intermédiaire • Chapitre 24.3</p>
        <h3>Calculateur d'amortissement &amp; Sélecteur de fer / rouleau JP-1</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="budget">Budget, temps gagné &amp; ROI</button>
      <button type="button" class="pill-btn" data-tab="reglages">Sélecteur fer de houe &amp; rouleau JP-1</button>
    </div>

    <div data-controls></div>
    <div data-results></div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      markInteracted();
      renderControls();
    });
  });

  renderControls();
}
