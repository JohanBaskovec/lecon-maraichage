import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-soins-courants"]');

if (host) {
  const REFLEX_QUIZ = [
    {
      q: "1. Enfant de 5 ans présentant une varicelle fébrile ou un adulte avec une plaie rouge chaude suspecte d'infection :",
      options: [
        { label: "Donner de l'ibuprofène (AINS) pour calmer vite la fièvre et la douleur", ok: false },
        { label: "JAMAIS d'AINS (ibuprofène/kétoprofène) : risque d'aggravation foudroyante en fasciite/sepsis ! Avis médical + paracétamol dosé au poids si inconfort", ok: true },
      ],
      tip: "Les AINS sont formellement proscrits sur varicelle, infection cutanée, angine, otite ou fièvre bactérienne suspectée (alertes ANSM).",
    },
    {
      q: "2. Plafond de sécurité du paracétamol en automédication (adulte > 50 kg vs enfant) :",
      options: [
        { label: "Adulte ≤ 3 g/24 h (max 1 g/prise, espacé d'au moins 6 h ; 4 g uniquement sur avis médical) · Enfant 60 mg/kg/j en 4 prises — vérifier les médicaments combinés !", ok: true },
        { label: "Adulte jusqu'à 6 g/24 h sans danger tant que la douleur persiste", ok: false },
      ],
      tip: "Le surdosage en paracétamol est la 1ʳᵉ cause d'hépatite fulminante médicamenteuse : ne jamais dépasser le plafond ni cumuler avec un sachet anti-rhume contenant déjà du paracétamol.",
    },
    {
      q: "3. Torsion de cheville au verger : la personne ne peut pas faire 4 pas et a une douleur vive directement sur la malléole externe :",
      options: [
        { label: "Bande serrée très fort et reprise du jardinage dès le lendemain", ok: false },
        { label: "Critères d'Ottawa positifs → froid protégé par un linge (15–20 min), surélévation, contention souple non garrottante et consultation + radio !", ok: true },
      ],
      tip: "Incapacité de faire 4 pas ou douleur osseuse directe (malléole, naviculaire, base du 5ᵉ métatarsien) = radiographie médicale obligatoire pour éliminer une fracture.",
    },
    {
      q: "4. Nourrisson de 6 semaines (< 3 mois) avec une température mesurée à 38,3 °C, même s'il semble calme :",
      options: [
        { label: "URGENCE IMMÉDIATE : appel 15 ou urgences pédiatriques sans attendre demain !", ok: true },
        { label: "Lui donner un bain froid et surveiller à la maison 48 h", ok: false },
      ],
      tip: "Avant 3 mois, toute fièvre ≥ 38 °C est une urgence médicale absolue ; et le bain froid comme les frictions à l'alcool sont toujours dangereux.",
    },
    {
      q: "5. Enfant ou adulte fébrile présentant de petites taches rouge-violacé qui NE s'effacent PAS lorsqu'on appuie un verre transparent dessus :",
      options: [
        { label: "Mettre de la crème apaisante et attendre la fin du week-end", ok: false },
        { label: "Test de vitropression positif (purpura fébrile) → APPEL 15 IMMÉDIAT !", ok: true },
      ],
      tip: "Un purpura fébrile ne s'effaçant pas à la vitropression fait suspecter une méningococcémie (purpura fulminans) : urgence vitale absolue = 15 immédiatement.",
    },
  ];

  const state = {
    tab: "plaie",
    // Tab 1: Triage plaie
    woundType: "franche", // franche | souillee | morsure | profonde_risque
    woundAge: "recent", // recent (<6h) | ancien (>6h)
    tetanus: "a_jour", // a_jour | doute
    // Tab 2: SRO
    sroVolumeL: 1, // 0.5 | 1 | 2
    sroPatient: "adulte", // adulte | nourrisson
  };

  const quizAnswers = new Map();
  let done = isExerciseCompletedLocal("atelier-soins-courants");
  let toolInteractions = 0;

  function checkQuizGood() {
    let good = 0;
    REFLEX_QUIZ.forEach((step, idx) => {
      const pick = quizAnswers.get(idx);
      if (pick !== undefined && step.options[pick]?.ok) good += 1;
    });
    return good;
  }

  function markInteracted(source = "tool") {
    if (source === "tool") toolInteractions += 1;
    const good = checkQuizGood();
    const quizPassed = quizAnswers.size === REFLEX_QUIZ.length && good >= 4;
    if (!done && (quizPassed || (source === "tool" && toolInteractions >= 3))) {
      done = true;
      recordExerciseComplete("atelier-soins-courants", {
        tab: state.tab,
        quizGood: good,
        sroVolumeL: state.sroVolumeL,
      });
    }
  }

  function renderPlaieControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Nature et localisation de la plaie (hors hémorragie massive → 15/18)</span>
          <select class="season-select" data-s="woundType">
            <option value="franche" ${state.woundType === "franche" ? "selected" : ""}>Coupure franche, superficielle, propre, bords nets (bras/jambe)</option>
            <option value="souillee" ${state.woundType === "souillee" ? "selected" : ""}>Plaie souillée de terre, d'épines ou outil de jardin</option>
            <option value="morsure" ${state.woundType === "morsure" ? "selected" : ""}>Morsure animale (chien, chat, rongeur) ou humaine</option>
            <option value="profonde_risque" ${state.woundType === "profonde_risque" ? "selected" : ""}>Plaie profonde / visage / paupière / main / articulation / perte sensibilité</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Ancienneté de la plaie</span>
          <select class="season-select" data-s="woundAge">
            <option value="recent" ${state.woundAge === "recent" ? "selected" : ""}>Moins de 6 heures</option>
            <option value="ancien" ${state.woundAge === "ancien" ? "selected" : ""}>Plus de 6 heures</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Vaccination tétanos (DTP : 25 / 45 / 65 ans puis tous les 10 ans)</span>
          <select class="season-select" data-s="tetanus">
            <option value="a_jour" ${state.tetanus === "a_jour" ? "selected" : ""}>À jour et vérifiée</option>
            <option value="doute" ${state.tetanus === "doute" ? "selected" : ""}>En retard, inconnue ou doute</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderPlaieResults() {
    const canSteri = state.woundType === "franche" && state.woundAge === "recent";
    let orient = "Soins locaux propres possibles à domicile + surveillance";
    let cls = "is-ok";
    const steps = [
      "1. Lavage soigneux des mains (30 s au savon) + gants nitrile propres si vous soignez une autre personne.",
      "2. IRRIGATION MÉCANIQUE ABONDANTE à l'eau courante potable tiède + savon doux ou au sérum physiologique (retire ~95 % des bactéries !), compresses stériles (jamais de coton qui peluche).",
      "3. PROSCRIRE alcool à 70°, eau oxygénée (cytotoxiques, retardent la cicatrisation) et produits colorés (éosine/mercurochrome qui masquent la rougeur).",
    ];

    if (state.woundType === "morsure") {
      cls = "is-warn";
      orient = "CONSULTATION MÉDICALE RAPIDE OBLIGATOIRE (ne JAMAIS fermer !)";
      steps.push("4. Antiseptique aqueux incolore (chlorhexidine) après rinçage du savon, pansement stérile non occlusif : NE JAMAIS poser de Steri-Strip sur une morsure (risque majeur d'abcès anaérobie / Pasteurella ; antibiotique préventif souvent prescrit par le médecin + surveillance rage selon cas).");
    } else if (state.woundType === "profonde_risque") {
      cls = "is-warn";
      orient = "URGENCES / MÉDECIN RAPIDEMENT (exploration tendon/nerf ou suture chirurgicale)";
      steps.push("4. NE PAS poser de Steri-Strip : couvrir de compresses stériles propres, comprimer doucement si saignement, surélever le membre et faire évaluer par un médecin (suture esthétique visage ou bilan tendineux/nerveux main).");
    } else if (state.woundType === "souillee") {
      cls = "is-warn";
      orient = "Lavage prolongé + antiseptique aqueux (avis médical si débris incrustés ou plaie large)";
      steps.push("4. NE PAS fermer par Steri-Strip une plaie souillée de terre : appliquer un antiseptique aqueux incolore (chlorhexidine) après rinçage complet du savon, puis pansement stérile propre.");
    } else if (!canSteri) {
      cls = "is-warn";
      orient = "Plaie > 6 h : NE PAS fermer par Steri-Strip — avis médical si les berges bâillent";
      steps.push("4. Au-delà de 6 heures, la colonisation bactérienne contre-indique la fermeture directe par Steri-Strip : antiseptique aqueux incolore, pansement stérile propre et avis médical si nécessaire.");
    } else {
      steps.push("4. Bandelettes adhésives Steri-Strip POSSIBLES (coupure franche, superficielle, propre, < 6 h) : sécher les berges, poser perpendiculairement sans tension excessive (espacées de 3–5 mm), puis protéger d'un pansement sec.");
    }

    if (state.tetanus === "doute") {
      if (cls === "is-ok") {
        orient = "Soins locaux possibles + CONSULTATION SOUS 24–48 H (vérification / rappel tétanos DTP)";
      } else {
        orient += " + vérification / rappel tétanos (DTP)";
      }
      cls = "is-warn";
      steps.push("⚠ VACCIN TÉTANOS (DTP) NON À JOUR OU INCERTAIN : consultez un médecin ou les urgences dans les 24–48 h (rappel DTP ± immunoglobulines selon souillure) !");
    } else {
      steps.push("✓ Vaccin tétanos à jour : surveillez les 5 signes d'infection les jours suivants (tracez le contour de toute rougeur au stylo à bille avec l'heure ! Chaleur, gonflement/douleur croissante, pus, fièvre ou traînée rouge = médecin rapide).");
    }

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Bandelettes Steri-Strip</span>
          <strong class="calc-kpi-val">${canSteri ? "✓ Possibles" : "✗ Contre-indiquées"}</strong>
          <small>${canSteri ? "Coupure franche, propre, < 6 h" : "Ne pas fermer (risque infectieux ou zone à risque)"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Orientation médicale</span>
          <strong class="calc-kpi-val">${cls === "is-warn" ? "Médecin / Urgences" : "Soins propres + suivi"}</strong>
          <small>En cas d'hémorragie massive ou doute : 15 / 18 / 112</small>
        </div>
      </div>

      <div class="lab-diagnosis ${cls}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>${escapeHtml(orient)}</strong></p>
        <ul style="margin:0;padding-left:1.2rem;">
          ${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  function renderSroControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Volume d'eau potable sûre (bouillie refroidie ou en bouteille)</span>
          <div class="choice-pills" style="margin-top:0.35rem;">
            ${[0.5, 1, 2]
              .map(
                (v) =>
                  `<button type="button" class="pill-btn ${state.sroVolumeL === v ? "is-active" : ""}" data-vol="${v}">${String(v).replace(".", ",")} L</button>`
              )
              .join("")}
          </div>
        </label>
        <label class="lab-field">
          <span>Profil de la personne à réhydrater</span>
          <select class="season-select" data-s="sroPatient">
            <option value="adulte" ${state.sroPatient === "adulte" ? "selected" : ""}>Adulte ou grand enfant (pharmacie fermée / urgence)</option>
            <option value="nourrisson" ${state.sroPatient === "nourrisson" ? "selected" : ""}>Nourrisson ou jeune enfant (&lt; 3 ans)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderSroResults() {
    const v = state.sroVolumeL;
    const sugarTsp = v * 6; // 3, 6, 12
    const sugarGMin = Math.round(v * 25);
    const sugarGMax = Math.round(v * 30);
    const saltLabel = v === 0.5 ? "1/4 c. à café rase" : v === 1 ? "1/2 c. à café rase" : "1 c. à café rase";
    const saltGMin = (v * 2.5).toFixed(1).replace(".", ",");
    const saltGMax = (v * 3.0).toFixed(1).replace(".", ",");

    const isBaby = state.sroPatient === "nourrisson";
    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Eau potable sûre</span>
          <strong class="calc-kpi-val">${String(v).replace(".", ",")} litre${v > 1 ? "s" : ""}</strong>
          <small>Eau en bouteille ou bouillie 1 min puis refroidie</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Sucre blanc (cuillères RASES)</span>
          <strong class="calc-kpi-val">${sugarTsp} c. à café rases</strong>
          <small>≈ ${sugarGMin}–${sugarGMax} g (active le transporteur SGLT1)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Sel fin (NE JAMAIS SURDOSER !)</span>
          <strong class="calc-kpi-val">${saltLabel}</strong>
          <small>≈ ${saltGMin}–${saltGMax} g · goût ≤ à celui des larmes</small>
        </div>
      </div>

      <div class="lab-diagnosis ${isBaby ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        ${
          isBaby
            ? `<p style="margin:0 0 0.45rem 0;"><strong>⛔ PRIORITÉ NOURRISSON / JEUNE ENFANT : utilisez IMPÉRATIVEMENT des sachets SRO calibrés de pharmacie</strong> (1 sachet dans 200 mL d'eau peu minéralisée) ! La marge d'erreur sur le sodium chez le bébé est minuscule. Si pharmacie inaccessible, appelez le <strong>15</strong> pour avis médical immédiat, surtout si couches sèches &gt; 6 h, perte de poids ≥ 5 %, vomissements répétés ou somnolence.</p>`
            : `<p style="margin:0 0 0.45rem 0;"><strong>Recette OMS d'urgence (si pharmacie fermée) :</strong> rasez chaque cuillère au dos d'un couteau (jamais bombée !). <strong>NE JAMAIS SURDOSER LE SEL</strong> (risque d'hypernatrémie cérébrale grave) : goûtez toujours la solution, elle ne doit pas être plus salée que des larmes.</p>`
        }
        <p style="margin:0;"><strong>Mode d'emploi :</strong> donner frais par <strong>petites gorgées très fréquentes</strong> (5–10 mL toutes les 2–5 min en cas de vomissements). Jeter après <strong>24 h</strong>. Si absence d'urines &gt; 6–8 h, confusion, fièvre mal tolérée ou vomissements incoercibles → <strong>15 / urgences</strong>.</p>
      </div>
    `;
  }

  function renderQuizControls() {
    return `
      <p class="lab-intro" style="margin:0 0 0.6rem 0;"><strong>Tranchez ces 5 situations réelles d'automédication et d'alerte 15 (4 / 5 minimum pour valider) :</strong></p>
      <div style="display:grid;gap:0.75rem;">
        ${REFLEX_QUIZ.map((step, idx) => {
          const picked = quizAnswers.get(idx);
          const isOk = picked !== undefined && step.options[picked]?.ok;
          return `
            <div class="calc-kpi" style="gap:0.5rem;">
              <strong style="font-size:0.95rem;">${escapeHtml(step.q)}</strong>
              <div class="choice-pills">
                ${step.options
                  .map((opt, oi) => {
                    const isPicked = picked === oi;
                    const cls = isPicked && opt.ok ? "is-active" : "";
                    const wrongStyle =
                      isPicked && !opt.ok
                        ? ' style="border-color:#c62828;background:rgba(198,40,40,0.14);color:inherit;font-weight:700;"'
                        : "";
                    const prefix = isPicked ? (opt.ok ? "✓ " : "✗ ") : "";
                    return `<button type="button" class="pill-btn ${cls}"${wrongStyle} aria-pressed="${isPicked ? "true" : "false"}" data-qidx="${idx}" data-qopt="${oi}">${prefix}${escapeHtml(opt.label)}</button>`;
                  })
                  .join("")}
              </div>
              ${
                picked !== undefined
                  ? `<div class="lab-diagnosis ${isOk ? "is-ok" : "is-warn"}" style="margin-top:0.2rem;">
                       <p style="margin:0;"><strong>${isOk ? "✓ Bon réflexe !" : "✗ Dangereux !"}</strong> ${escapeHtml(step.tip)}</p>
                     </div>`
                  : ""
              }
            </div>`;
        }).join("")}
      </div>
    `;
  }

  function renderQuizResults() {
    const good = checkQuizGood();
    const answered = quizAnswers.size;
    if (answered === 0) return "";
    return `
      <div class="lab-diagnosis ${good >= 4 ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0;"><strong>Score réflexes sûrs : ${good} / ${REFLEX_QUIZ.length}</strong> (${answered}/${REFLEX_QUIZ.length} répondues). Rappel numéros : <strong>15</strong> (SAMU) · <strong>18</strong> (pompiers) · <strong>112</strong> (urgence UE) · <strong>114</strong> (SMS/visio sourds &amp; malentendants) · <strong>Centre Antipoison régional (CAPTV)</strong> (numéro à 10 chiffres 24 h/24 sur centres-antipoison.net — ne jamais faire vomir !).</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      const good = checkQuizGood();
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done
        ? "✓ Atelier validé"
        : state.tab === "reflexes"
        ? `Réflexes : ${good} / ${REFLEX_QUIZ.length}`
        : "Assistant 3-en-1";
    }
    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "plaie"
          ? renderPlaieResults()
          : state.tab === "sro"
          ? renderSroResults()
          : renderQuizResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "plaie"
        ? renderPlaieControls()
        : state.tab === "sro"
        ? renderSroControls()
        : renderQuizControls();

    ctrl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted("tool");
        updateResults();
      });
    });

    ctrl.querySelectorAll("[data-vol]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sroVolumeL = Number(btn.dataset.vol);
        markInteracted("tool");
        renderControls();
      });
    });

    ctrl.querySelectorAll("[data-qidx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.qidx);
        const opt = Number(btn.dataset.qopt);
        quizAnswers.set(idx, opt);
        markInteracted("quiz");
        renderControls();
      });
    });

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Santé familiale &amp; soins d'attente • Chapitre 35.4</p>
        <h3>Assistant Soins courants : triage plaie, dosage SRO OMS &amp; 5 réflexes sûrs</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="plaie">1. Triage plaie &amp; Steri-Strip</button>
      <button type="button" class="pill-btn" data-tab="sro">2. Calculateur SRO OMS</button>
      <button type="button" class="pill-btn" data-tab="reflexes">3. Quiz 5 réflexes &amp; alertes 15</button>
    </div>

    <div data-controls></div>
    <div data-results></div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      markInteracted("tab");
      renderControls();
    });
  });

  renderControls();
}
