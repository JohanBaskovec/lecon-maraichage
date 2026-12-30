import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-droit-voisinage"]');

if (host) {
  const CASES = [
    {
      id: "branches",
      title: "1. Branches et racines du chêne voisin",
      situation:
        "Le grand chêne de votre voisin, planté à 1,60 m de la clôture il y a 15 ans, étend ses branches de 3 m au-dessus de votre serre et ses racines soulèvent votre bordure de planche. Des glands et pommes d'un pommier voisin tombent aussi sur votre herbe.",
      options: [
        "Je coupe moi-même les branches à la tronçonneuse à l'aplomb exact de ma clôture, sans prévenir le voisin.",
        "Je peux couper moi-même les racines/ronces jusqu'à la limite et ramasser les fruits tombés naturellement, mais je dois demander (puis mettre en demeure si besoin) au voisin d'élaguer ses branches — jamais les couper moi-même sans accord écrit ou décision du juge.",
        "Comme l'arbre a plus de 10 ans, je ne peux plus rien demander, ni pour les branches ni pour les racines.",
      ],
      correct: 1,
      ref: "Code civil, art. 671 à 673",
      feedback:
        "Exact ! L'art. 673 autorise à couper soi-même racines, ronces et brindilles à la limite séparative et à ramasser les fruits tombés naturellement au sol, mais interdit formellement de couper soi-même les branches du voisin sans son accord ou un jugement. Le droit d'exiger l'élagage des branches est imprescriptible (contrairement à la distance de plantation, qui se prescrit par 30 ans après dépassement de 2 m).",
    },
    {
      id: "bornage",
      title: "2. Cadastre vs limite réelle avant clôture",
      situation:
        "En superposant Géoportail et le plan cadastral, vous pensez que le vieux chemin de votre voisin empiète de 1,20 m sur votre pré. Vous envisagez de planter des piquets béton dès ce week-end selon le trait du cadastre.",
      options: [
        "Je plante mes piquets en suivant le plan cadastral imprimé en mairie : c'est un titre officiel incontestable.",
        "Je ne pose rien sur le seul cadastre (document fiscal non probant) : je vérifie les bornes et propose un bornage amiable par un géomètre-expert inscrit à l'OGE avec procès-verbal signé par les voisins (ou bornage judiciaire art. 646 en cas de refus).",
        "Je demande au maire de venir tracer la limite entre deux terrains privés avec un mètre ruban.",
      ],
      correct: 1,
      ref: "Code civil, art. 646 · Monopole OGE",
      feedback:
        "Exact ! Le cadastre est un document fiscal souvent imprécis de 0,50 m à plusieurs mètres en zone rurale ; il ne prouve pas les limites de propriété. Seul un géomètre-expert inscrit à l'OGE peut établir un procès-verbal de bornage amiable signé (déjà opposable aux signataires et archivé sur Géofoncier ; publication optionnelle au SPF via notaire), ou intervenir en expertise judiciaire (art. 646) après tentative de conciliation.",
    },
    {
      id: "eau",
      title: "3. Ruisseau riverain, arrosage et projet de busage",
      situation:
        "Un ruisseau permanent non domanial borde votre potager de 600 m². Des branches mortes bloquent l'écoulement après une tempête, vous voulez pomper ~120 m³/an pour le jardin, et buser 15 m du ruisseau à la mini-pelle pour garer une remorque.",
      options: [
        "Comme le lit m'appartient jusqu'au milieu, je peux tout faire librement : enlever les branches, pomper sans limite même en sécheresse et buser 15 m.",
        "Je dois enlever les embâcles (entretien obligatoire L.215-14) et peux prélever en usage domestique (≤ 1 000 m³/an, hors arrêtés sécheresse et en respectant le débit biologique), mais INTERDICTION de buser le cours d'eau sans dossier Loi sur l'eau (IOTA) auprès de la DDT !",
        "Je n'ai pas le droit de toucher aux branches tombées dans le ruisseau ni de prélever un seul arrosoir.",
      ],
      correct: 1,
      ref: "Code env., art. L.215-14, R.214-1 (IOTA) & R.214-5",
      feedback:
        "Exact ! L'eau courante est patrimoine commun de la nation : le riverain a l'obligation d'entretien courant (retrait des embâcles, élagage sélectif sans raser la berge), un droit d'usage domestique ≤ 1 000 m³/an soumis au débit biologique et aux arrêtés sécheresse, mais tout busage, digue, dérivation ou remblai de zone humide sans dossier IOTA auprès de la DDT est un délit contrôlé par l'OFB.",
    },
    {
      id: "ruches",
      title: "4. Installer 3 ruches sur une parcelle de 1 500 m²",
      situation:
        "L'arrêté préfectoral de votre département fixe une distance de 20 m entre les ruches et les propriétés voisines. Votre terrain fait 25 m de large et vous souhaitez poser 3 ruches à 5 m de la clôture du voisin.",
      options: [
        "C'est totalement impossible : avec un terrain de 25 m de large, aucune ruche ne peut jamais être installée légalement.",
        "Je peux installer les ruches à 5 m à condition d'interposer un mur, une palissade en planches jointes ou une haie pleine continue d'au moins 2,00 m de haut débordant d'au moins 2,00 m de chaque côté des ruches (art. L.211-7), plus déclaration annuelle NAPI obligatoire et RC apicole conseillée.",
        "Il suffit de poser un simple grillage à moutons de 1,20 m devant les ruches et de prévenir oralement le voisin.",
      ],
      correct: 1,
      ref: "Code rural, art. L.211-6 & L.211-7",
      feedback:
        "Exact ! L'article L.211-7 supprime toute prescription de distance dès qu'un écran continu (mur, palissade jointe ou haie vive/sèche pleine) d'au moins 2 m de haut et s'étendant sur au moins 2 m de chaque côté force les abeilles à prendre de l'altitude dès l'envol. N'oubliez pas la déclaration annuelle NAPI obligatoire (1ᵉʳ sept.–31 déc.) et une assurance RC apicole vivement conseillée (art. 1243 C. civ.) !",
    },
    {
      id: "enclave",
      title: "5. Terrain enclavé et chemin verbal fermé par le nouveau voisin",
      situation:
        "L'ancien voisin vous laissait gentiment traverser son pré en tracteur depuis 6 ans (accord purement oral). Il vend sa parcelle : le nouvel acquéreur pose un cadenas sur la barrière et votre parcelle n'a aucune autre issue sur la voie publique.",
      options: [
        "L'accord oral de 6 ans vaut automatiquement servitude définitive gratuite ; je peux couper le cadenas moi-même.",
        "Une simple tolérance verbale est révocable, mais si mon terrain est réellement enclavé (sans issue suffisante sur la voie publique), l'art. 682 du Code civil me donne droit à une servitude légale de passage (trajet le moins dommageable + indemnité) — à formaliser par acte notarié publié au SPF (ou en justice).",
        "Je n'ai aucun recours : ma parcelle devient définitivement inaccessible.",
      ],
      correct: 1,
      ref: "Code civil, art. 682 à 685-1 · SPF",
      feedback:
        "Exact ! Une tolérance verbale ne crée pas de droit permanent (ne coupez jamais un cadenas !). En revanche, en cas d'enclave réelle, l'art. 682 ouvre droit au désenclavement légal contre indemnité (ou sur les parcelles issues d'une division antérieure selon l'art. 684). Vérifiez toujours l'acte notarié et le Service de Publicité Foncière (SPF) avant tout achat !",
    },
  ];

  const state = {
    tab: "verif",
    distM: 1.5,
    heightM: 3.0,
    yearsOver2m: 5,
    beehiveScreen: "plein2m",
    activeCase: "branches",
    answers: {},
  };

  let done = isExerciseCompletedLocal("atelier-droit-voisinage");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-droit-voisinage", {
        tab: state.tab,
        distM: state.distM,
        heightM: state.heightM,
        answeredCases: Object.keys(state.answers).length,
      });
    }
  }

  function renderVerifControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Distance centre du tronc ↔ limite séparative : <strong data-v-distM>${state.distM.toFixed(2).replace(".", ",")} m</strong></span>
          <input type="range" min="0.1" max="5.0" step="0.1" value="${state.distM}" data-r="distM" />
        </label>
        <label class="lab-field">
          <span>Hauteur adulte prévue de la plantation : <strong data-v-heightM>${state.heightM.toFixed(1).replace(".", ",")} m</strong></span>
          <input type="range" min="0.5" max="12.0" step="0.5" value="${state.heightM}" data-r="heightM" />
        </label>
        <label class="lab-field">
          <span>Ancienneté (depuis dépassement de 2 m, ou plantation si &lt; 0,50 m) : <strong data-v-yearsOver2m>${state.yearsOver2m} an${state.yearsOver2m > 1 ? "s" : ""}</strong></span>
          <input type="range" min="0" max="35" step="1" value="${state.yearsOver2m}" data-r="yearsOver2m" />
        </label>
        <label class="lab-field">
          <span>Option rucher proche limite (art. L.211-7)</span>
          <select class="season-select" data-s="beehiveScreen">
            <option value="plein2m" ${state.beehiveScreen === "plein2m" ? "selected" : ""}>Mur, palissade jointe ou haie pleine ≥ 2 m (débordant ≥ 2 m/côté)</option>
            <option value="grillage" ${state.beehiveScreen === "grillage" ? "selected" : ""}>Grillage ouvert, haie basse (< 2 m) ou terrain nu</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderVerifResults() {
    const reqDist = state.heightM > 2.0 ? 2.0 : 0.5;
    const isCompliantDist = state.distM + 1e-6 >= reqDist;
    const hasPrescription = !isCompliantDist && state.yearsOver2m >= 30;

    let cls = "is-ok";
    let status = "";
    let detail = "";

    if (isCompliantDist) {
      status = "CONFORME à l'art. 671 du Code civil";
      detail =
        state.heightM > 2.0 && state.distM < 4.0
          ? `Distance légale respectée (≥ 2,00 m pour une plantation > 2 m). Conseil de prudence : pour un grand arbre de ${state.heightM.toFixed(1).replace(".", ",")} m, prévoyez idéalement 4 à 6 m de recul pour éviter que les branches n'avancent chez le voisin (art. 673 : élagage exigible sans prescription !).`
          : `Distance légale respectée (≥ ${reqDist.toFixed(2).replace(".", ",")} m pour ${state.heightM.toFixed(1).replace(".", ",")} m de hauteur). Vérifiez tout de même votre PLU ou règlement de lotissement, qui peuvent imposer des règles locales spécifiques.`;
    } else if (hasPrescription) {
      cls = "is-warn";
      status = "NON CONFORME mais PRESCRIPTION TRENTENAIRE possible (art. 672)";
      detail =
        state.distM < 0.5 && state.heightM <= 2.0
          ? `À moins de 0,50 m de la limite (hauteur ≤ 2 m), la prescription trentenaire court dès la date de plantation : si vous prouvez 30 ans sans contestation, le voisin ne peut plus exiger l'arrachage. Attention : l'obligation de couper les branches surplombantes reste IMPRESCRIPTIBLE (art. 673), et aucun remplacement au même endroit n'est autorisé si le végétal meurt !`
          : `Si vous pouvez prouver que l'arbre dépasse 2,00 m depuis au moins 30 ans sans contestation (photos datées, témoignages), le voisin ne peut plus exiger son arrachage ni son rabattage. Attention : l'obligation de couper les branches surplombantes reste IMPRESCRIPTIBLE (art. 673), et si l'arbre meurt vous ne pourrez pas en replanter un au même endroit !`;
    } else {
      cls = "is-warn";
      status = "NON CONFORME à l'art. 671 du Code civil";
      detail =
        state.distM < 0.5
          ? `À ${state.distM.toFixed(2).replace(".", ",")} m (< 0,50 m), le voisin peut exiger l'ARRACHAGE complet (sauf espalier adossé à un mur ne dépassant pas la crête, titre écrit ou prescription 30 ans depuis la plantation).`
          : `À ${state.distM.toFixed(2).replace(".", ",")} m (entre 0,50 m et 2,00 m), la plantation doit impérativement être maintenue à ≤ 2,00 m de hauteur ! À ${state.heightM.toFixed(1).replace(".", ",")} m, le voisin peut exiger le rabattage à 2,00 m.`;
    }

    const hiveText =
      state.beehiveScreen === "plein2m"
        ? "✓ Exemption art. L.211-7 valide : aucune distance préfectorale minimale requise derrière un écran continu ≥ 2 m de haut débordant ≥ 2 m de chaque côté (déclaration NAPI obligatoire, RC apicole vivement conseillée)."
        : "⚠ Sans écran plein de ≥ 2 m, vous DEVEZ respecter les distances de l'arrêté préfectoral de votre département (souvent 10–20 m des voisins/voies publiques et 50–100 m des écoles/hôpitaux).";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Distance minimale légale (art. 671)</span>
          <strong class="calc-kpi-val">≥ ${reqDist.toFixed(2).replace(".", ",")} m</strong>
          <small>Mesurée du centre du tronc à la ligne bornée</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Votre configuration</span>
          <strong class="calc-kpi-val">${state.distM.toFixed(2).replace(".", ",")} m / ${state.heightM.toFixed(1).replace(".", ",")} m</strong>
          <small>${isCompliantDist ? "✓ Conforme art. 671" : hasPrescription ? "⏱ Prescription 30 ans à prouver" : "✕ Trop proche / trop haut"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Statut rucher (art. L.211-7)</span>
          <strong class="calc-kpi-val">${state.beehiveScreen === "plein2m" ? "Dispensé distance" : "Arrêté préfectoral"}</strong>
          <small>Déclaration NAPI obligatoire dès la 1ʳᵉ ruche</small>
        </div>
      </div>

      <div class="lab-diagnosis ${cls}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>${escapeHtml(status)} :</strong> ${escapeHtml(detail)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Ruches :</strong> ${escapeHtml(hiveText)}</p>
        <p style="margin:0;"><small>Rappel : vérifiez toujours les bornes OGE (jamais le seul cadastre) et les usages locaux / PLU en mairie.</small></p>
      </div>
    `;
  }

  function renderCasesControls() {
    const pills = CASES.map((c) => {
      const answered = state.answers[c.id] !== undefined;
      const isRight = answered && state.answers[c.id] === c.correct;
      const mark = answered ? (isRight ? " ✓" : " ✕") : "";
      return `<button type="button" class="pill-btn ${state.activeCase === c.id ? "is-active" : ""}" data-case="${c.id}">${escapeHtml(c.title)}${mark}</button>`;
    }).join("");

    return `<div class="choice-pills" style="margin-bottom:0.75rem;">${pills}</div>`;
  }

  function renderCasesResults() {
    const current = CASES.find((c) => c.id === state.activeCase) || CASES[0];
    const picked = state.answers[current.id];
    const totalAnswered = Object.keys(state.answers).length;
    const totalCorrect = CASES.filter((c) => state.answers[c.id] === c.correct).length;

    const optionsHtml = current.options
      .map((opt, idx) => {
        let extraCls = "";
        if (picked !== undefined) {
          if (idx === current.correct) extraCls = "is-correct";
          else if (idx === picked) extraCls = "is-wrong";
        }
        return `
          <label class="quiz-option ${extraCls}" style="cursor:pointer;">
            <input type="radio" name="droit-case-${current.id}" value="${idx}" ${picked === idx ? "checked" : ""} data-opt="${idx}" />
            <span>${escapeHtml(opt)}</span>
          </label>
        `;
      })
      .join("");

    const scoreNote =
      totalAnswered > 0
        ? `Score cas pratiques : ${totalCorrect}/${totalAnswered} résolu${totalCorrect > 1 ? "s" : ""}`
        : `Aucun cas encore répondu (0/${CASES.length})`;

    const feedbackHtml =
      picked !== undefined
        ? `
          <div class="lab-diagnosis ${picked === current.correct ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
            <p style="margin:0 0 0.35rem 0;"><strong>${picked === current.correct ? "✓ Bonne réponse" : "⚠ Attention au piège juridique"} (${escapeHtml(current.ref)}) :</strong></p>
            <p style="margin:0;">${escapeHtml(current.feedback)}</p>
          </div>
        `
        : `<p class="lab-meta" style="margin-top:0.6rem;">Choisissez la bonne réponse juridique ci-dessus pour afficher l'article de loi et le protocole terrain. (${scoreNote})</p>`;

    return `
      <div style="padding:0.85rem 1rem;border:1px solid var(--rule);border-radius:10px;background:var(--paper);">
        <p style="margin:0 0 0.5rem 0;"><strong>Situation :</strong> ${escapeHtml(current.situation)}</p>
        <div class="quiz-options">${optionsHtml}</div>
      </div>
      ${feedbackHtml}
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Assistant droit rural";
    }
    const vDist = host.querySelector("[data-v-distM]");
    if (vDist) vDist.textContent = `${state.distM.toFixed(2).replace(".", ",")} m`;
    const vH = host.querySelector("[data-v-heightM]");
    if (vH) vH.textContent = `${state.heightM.toFixed(1).replace(".", ",")} m`;
    const vY = host.querySelector("[data-v-yearsOver2m]");
    if (vY) vY.textContent = `${state.yearsOver2m} an${state.yearsOver2m > 1 ? "s" : ""}`;

    const res = host.querySelector("[data-results]");
    if (!res) return;
    res.innerHTML = state.tab === "verif" ? renderVerifResults() : renderCasesResults();

    if (state.tab === "cas") {
      res.querySelectorAll("[data-opt]").forEach((radio) => {
        radio.addEventListener("change", () => {
          state.answers[state.activeCase] = Number(radio.value);
          markInteracted();
          renderControls();
        });
      });
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML = state.tab === "verif" ? renderVerifControls() : renderCasesControls();

    ctrl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        updateResults();
      });
    });

    ctrl.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        markInteracted();
        updateResults();
      });
    });

    ctrl.querySelectorAll("[data-case]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeCase = btn.dataset.case;
        markInteracted();
        renderControls();
      });
    });

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Droit rural du voisinage • Chapitre 26.2</p>
        <h3>Vérificateur distances (art. 671) &amp; Simulateur de 5 cas juridiques</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="verif">Distances plantations (art. 671) &amp; ruches</button>
      <button type="button" class="pill-btn" data-tab="cas">Simulateur : 5 cas juridiques courants</button>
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
