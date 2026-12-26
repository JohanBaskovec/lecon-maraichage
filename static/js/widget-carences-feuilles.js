import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { shuffleArray } from "./widget-common.js";

const host = document.querySelector('[data-widget="atelier-carences-feuilles"]');

if (host) {
  const EXERCISE_ID = "atelier-carences-feuilles";
  const STYLE_ID = "widget-carences-feuilles-styles";

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .clin-dots-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        margin-bottom: 1rem;
      }
      .clin-dots {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
      }
      .clin-dot-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.36rem 0.72rem;
        border-radius: 999px;
        border: 1px solid var(--rule-strong);
        background: var(--paper);
        color: var(--ink-soft);
        font-family: inherit;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.16s ease;
      }
      .clin-dot-btn:hover {
        border-color: var(--forest);
        color: var(--ink);
      }
      .clin-dot-btn.is-current {
        background: var(--forest-solid);
        border-color: var(--forest-solid);
        color: #fff;
      }
      .clin-dot-btn.is-solved:not(.is-current) {
        background: var(--forest-tint);
        border-color: var(--forest-border);
        color: var(--forest);
      }
      .clin-grid {
        display: flex;
        flex-direction: column;
        gap: 1.05rem;
      }
      .clin-plate {
        border-radius: var(--radius-md, 12px);
        border: 1px solid var(--rule-strong);
        background: #faf7f0;
        padding: 0.75rem 0.9rem;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.55rem;
      }
      .clin-plate img {
        width: 100%;
        max-width: 520px;
        height: auto;
        display: block;
        border-radius: var(--radius-sm, 6px);
        mix-blend-mode: multiply;
      }
      html[data-theme="dark"] .clin-plate {
        background: #f3eee2;
        border-color: var(--rule);
      }
      html[data-theme="dark"] .clin-plate img {
        mix-blend-mode: normal;
      }
      .clin-plate-caption {
        width: 100%;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.8rem;
        color: var(--ink-soft);
        padding: 0.25rem 0.2rem 0;
      }
      html[data-theme="dark"] .clin-plate-caption {
        color: #4a453b;
      }
      .clin-zone-tag {
        display: inline-block;
        padding: 0.16rem 0.52rem;
        border-radius: 999px;
        font-size: 0.75rem;
        font-weight: 700;
        background: var(--ochre-tint);
        color: var(--ink);
        border: 1px solid var(--ochre);
      }
      html[data-theme="dark"] .clin-plate .clin-zone-tag {
        background: #f5ecd6;
        color: #3a2e1a;
        border-color: #9e7426;
      }
      .clin-chart {
        padding: 0.9rem 1.05rem;
        border-radius: var(--radius-md, 12px);
        background: var(--paper);
        border: 1px solid var(--rule);
        border-left: 3.5px solid var(--forest);
        margin-bottom: 1rem;
      }
      .clin-chart h4 {
        margin: 0 0 0.35rem;
        font-size: 1.08rem;
        color: var(--ink);
      }
      .clin-chart p {
        margin: 0;
        font-size: 0.94rem;
        color: var(--ink-soft);
        line-height: 1.5;
      }
      .clin-step {
        margin-bottom: 1rem;
      }
      .clin-step-title {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.92rem;
        font-weight: 700;
        color: var(--ink);
        margin: 0 0 0.55rem;
      }
      .clin-step-num {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.35rem;
        height: 1.35rem;
        border-radius: 50%;
        font-size: 0.78rem;
        background: var(--forest-solid);
        color: #fff;
      }
      .clin-options {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.55rem;
      }
      .clin-options.is-stack {
        grid-template-columns: 1fr;
      }
      @media (max-width: 560px) {
        .clin-options {
          grid-template-columns: 1fr;
        }
      }
      .clin-choice {
        text-align: left;
        padding: 0.68rem 0.85rem;
        border-radius: var(--radius-sm, 6px);
        border: 1px solid var(--rule-strong);
        background: var(--card);
        color: var(--ink);
        font-family: inherit;
        font-size: 0.9rem;
        font-weight: 600;
        line-height: 1.35;
        cursor: pointer;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      .clin-choice:hover:not(:disabled) {
        border-color: var(--forest);
        background: var(--forest-tint);
      }
      .clin-choice:disabled {
        cursor: default;
      }
      .clin-choice.is-correct {
        background: var(--forest-tint);
        border-color: var(--forest);
        color: var(--ink);
      }
      .clin-choice.is-wrong {
        background: var(--terracotta-tint);
        border-color: var(--terracotta);
        color: var(--ink-soft);
        opacity: 0.82;
      }
      .clin-hint {
        margin-top: 0.55rem;
        padding: 0.65rem 0.85rem;
        border-radius: var(--radius-sm, 6px);
        background: var(--terracotta-tint);
        border: 1px solid var(--terracotta);
        color: var(--ink);
        font-size: 0.88rem;
        line-height: 1.45;
      }
      .clin-explain {
        margin-top: 0.85rem;
        padding: 0.9rem 1.05rem;
        border-radius: var(--radius-md, 12px);
        background: var(--forest-tint);
        border: 1px solid var(--forest-border);
        color: var(--ink);
        font-size: 0.92rem;
        line-height: 1.5;
      }
      .clin-explain strong {
        color: var(--ink);
      }
      .clin-footer {
        margin-top: 1rem;
        padding-top: 0.9rem;
        border-top: 1px solid var(--rule);
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 0.7rem;
      }
    `;
    document.head.appendChild(style);
  }

  const CASES = [
    {
      id: "azote",
      shortLabel: "Cas 1",
      title: "Cas 1 — Feuilles du bas pâlies, croissance au ralenti",
      zoneTag: "Vieilles feuilles (bas)",
      mobility: "Élément mobile",
      symptomText:
        "Plant de 5 semaines en pleine croissance : les vieilles feuilles du bas deviennent uniformément jaune pâle (nervures comprises), tandis que les jeunes feuilles du sommet restent vertes.",
      step1Options: [
        {
          id: "N",
          label: "Azote (N)",
          ok: true,
        },
        {
          id: "Fe",
          label: "Fer (Fe)",
          ok: false,
          hint: "Le fer est immobile : sa carence touche d'abord les jeunes feuilles du sommet en laissant les nervures vert vif. Ici, ce sont les vieilles feuilles du bas qui pâlissent uniformément !",
        },
        {
          id: "P",
          label: "Phosphore (P)",
          ok: false,
          hint: "Le manque de phosphore teinte le revers des feuilles et les pétioles de pourpre/violet, surtout en sol froid.",
        },
        {
          id: "Ca",
          label: "Calcium (Ca)",
          ok: false,
          hint: "Le calcium est très peu mobile : sa carence nécrose les jeunes apex ou le bas des fruits (cul noir), pas le feuillage âgé.",
        },
      ],
      step2Options: [
        {
          id: "compost-ortie",
          label: "Apporter du compost mûr ou un engrais organique azoté (corne, guano, sang séché) et intégrer des légumineuses en rotation",
          ok: true,
        },
        {
          id: "chaux",
          label: "Épandre de la chaux ou de la cendre pure en surface",
          ok: false,
          hint: "La chaux et la cendre ne contiennent pas d'azote et risquent d'alcaliniser excessivement le sol.",
        },
        {
          id: "taille",
          label: "Couper les jeunes feuilles vertes du haut pour rééquilibrer",
          ok: false,
          hint: "Surtout pas ! Le sommet vert est le moteur photosynthétique du plant : il faut nourrir le sol en azote assimilable.",
        },
      ],
      explanation:
        "L'azote (N) est un élément mobile : quand le sol en manque, la plante démonte les protéines chloroplastiques (notamment la RuBisCO) de ses vieilles feuilles du bas pour réexporter l'azote vers ses jeunes pousses — la chlorophylle est dégradée en parallèle, provoquant le jaunissement. Compost mûr, engrais organique azoté (corne, guano) et engrais verts légumineuses (fixation du N₂ atmosphérique) restaurent durablement le stock (un extrait d'ortie dilué à 10 % n'apporte que ~0,05 g N/L : c'est un biostimulant, pas un engrais azoté).",
    },
    {
      id: "fer",
      shortLabel: "Cas 2",
      title: "Cas 2 — Sommet jaune vif à nervures vertes sur sol calcaire",
      zoneTag: "Jeunes feuilles (sommet)",
      mobility: "Élément immobile",
      symptomText:
        "En sol calcaire (pH 8,1), les toutes jeunes feuilles du haut virent au jaune citron, mais leurs nervures restent tracées en vert vif comme un filet. Les vieilles feuilles du bas sont parfaitement vertes.",
      step1Options: [
        {
          id: "Fe",
          label: "Fer (Fe) — chlorose ferrique",
          ok: true,
        },
        {
          id: "N",
          label: "Azote (N)",
          ok: false,
          hint: "L'azote est mobile : il fait jaunir les vieilles feuilles du bas uniformément, jamais le sommet avec nervures vertes.",
        },
        {
          id: "K",
          label: "Potassium (K)",
          ok: false,
          hint: "Le potassium se manifeste par des bordures jaunies puis grillées/brunes sur les vieilles feuilles du bas.",
        },
        {
          id: "P",
          label: "Phosphore (P)",
          ok: false,
          hint: "Le phosphore donne une coloration pourpre/violette au revers des feuilles et sur les pétioles.",
        },
      ],
      step2Options: [
        {
          id: "humus-chelateur",
          label: "Apporter du compost de feuilles / humus chélateur (et ne surtout pas ajouter de chaux !)",
          ok: true,
        },
        {
          id: "chauler",
          label: "Chauler la planche ou saupoudrer de la cendre de bois",
          ok: false,
          hint: "La chaux et la cendre font encore monter le pH : elles aggraveraient instantanément le blocage du fer !",
        },
        {
          id: "eau-calcaire",
          label: "Arroser abondamment à l'eau du robinet très calcaire",
          ok: false,
          hint: "Les bicarbonates d'une eau très calcaire accentuent encore la chlorose ; privilégiez l'eau de pluie et l'humus acide/neutre.",
        },
      ],
      explanation:
        "Le fer (Fe) est un élément immobile : la plante ne peut pas le transférer des vieilles feuilles vers les jeunes pousses. Au-dessus de pH 7,5–7,8 en sol calcaire, la solubilité résiduelle des oxydes et hydroxydes ferriques devient trop faible et les bicarbonates (HCO₃⁻) empêchent les racines d'acidifier la rhizosphère pour absorber le fer. L'humus (compost de feuilles, BRF) forme des chélates naturels qui rendent le fer de nouveau assimilable — sans jamais chauler !",
    },
    {
      id: "phosphore",
      shortLabel: "Cas 3",
      title: "Cas 3 — Teinte pourpre au revers sur jeune plant de printemps",
      zoneTag: "Revers & pétioles",
      mobility: "Élément mobile (bloqué par le froid)",
      symptomText:
        "Jeune plant repiqué tôt en avril sur sol encore froid (9 °C). Le revers des feuilles et les pétioles virent au pourpre/violet, et le plant reste bloqué sans pousser.",
      step1Options: [
        {
          id: "P",
          label: "Phosphore (P)",
          ok: true,
        },
        {
          id: "K",
          label: "Potassium (K)",
          ok: false,
          hint: "La carence en potassium grille le bord des vieilles feuilles (nécrose marginale brune), elle ne colore pas le revers en violet.",
        },
        {
          id: "Fe",
          label: "Fer (Fe)",
          ok: false,
          hint: "La chlorose ferrique jaunit les jeunes feuilles du sommet en gardant des nervures vert vif.",
        },
        {
          id: "Ca",
          label: "Calcium (Ca)",
          ok: false,
          hint: "Le calcium affecte surtout l'extrémité des fruits (nécrose apicale) ou les bourgeons terminaux.",
        },
      ],
      step2Options: [
        {
          id: "rechauffer-mycorhizes",
          label: "Attendre le réchauffement du sol (> 14 °C), éviter de pailler trop tôt et favoriser les mycorhizes",
          ok: true,
        },
        {
          id: "paillage-epais-avril",
          label: "Poser immédiatement 15 cm de paille fraîche sur le sol encore froid",
          ok: false,
          hint: "Un paillage épais posé sur un sol encore froid l'isole du soleil printanier et prolonge le blocage du phosphore !",
        },
        {
          id: "labour-profond",
          label: "Retourner le sol sur 30 cm pour briser le réseau fongique",
          ok: false,
          hint: "Le travail profond détruit justement les mycorhizes qui explorent le sol pour aller chercher le phosphore peu mobile.",
        },
      ],
      explanation:
        "Le phosphore (P) diffuse très lentement dans le sol et dépend fortement de la température (> 12–14 °C) et des champignons mycorhiziens. En sol froid de printemps, l'accumulation d'anthocyanes colore pétioles et revers en pourpre : laisser le sol se réchauffer (voile de forçage / sol vivant mycorhizé) suffit souvent à lever le blocage !",
    },
    {
      id: "potassium",
      shortLabel: "Cas 4",
      title: "Cas 4 — Bordures grillées sur vieilles feuilles & fruits fades",
      zoneTag: "Bordures (vieilles feuilles)",
      mobility: "Élément mobile",
      symptomText:
        "À la mise à fruits, les bords des vieilles feuilles du bas jaunissent puis sèchent en liseré brun grillé (le centre reste vert). La floraison est faible et les fruits manquent de sucre.",
      step1Options: [
        {
          id: "K",
          label: "Potassium (K)",
          ok: true,
        },
        {
          id: "N",
          label: "Azote (N)",
          ok: false,
          hint: "L'azote pâlit uniformément toute la vieille feuille sans créer cette bordure brune grillée typique.",
        },
        {
          id: "Ca",
          label: "Calcium (Ca)",
          ok: false,
          hint: "Le calcium provoque une tache noire enfoncée au bas du fruit (« cul noir »), pas des marges foliaires brûlées en bas du plant.",
        },
        {
          id: "Fe",
          label: "Fer (Fe)",
          ok: false,
          hint: "Le fer touche uniquement les jeunes feuilles du sommet avec jaunissement internervaire.",
        },
      ],
      step2Options: [
        {
          id: "compost-consoude",
          label: "Apporter du compost mûr, un paillis de feuilles de consoude ou du Patentkali (ou une pincée de cendre tamisée en sol non calcaire)",
          ok: true,
        },
        {
          id: "ortie-pur",
          label: "Apporter de fortes doses d'azote rapide (sang séché ou farine de plumes en excès)",
          ok: false,
          hint: "L'excès d'azote fait pousser des feuilles tendres sensibles aux maladies et déséquilibre encore davantage la floraison et la qualité des fruits.",
        },
        {
          id: "effeuiller-haut",
          label: "Supprimer les bouquets floraux et arroser à l'eau pure uniquement",
          ok: false,
          hint: "Retirer les fleurs ne recharge pas la réserve potassique du sol.",
        },
      ],
      explanation:
        "Le potassium (K⁺) est l'élément de la fleur, du fruit, de la régulation hydrique (stomates) et des sucres. Étant mobile, sa carence commence en bordure des vieilles feuilles (aspect brûlé). Le compost mûr, un paillis de feuilles de consoude (riches en K), le Patentkali (en sol calcaire) ou un soupçon de cendre tamisée (uniquement en sol acide ou neutre, jamais calcaire !) corrigent la situation.",
    },
    {
      id: "calcium",
      shortLabel: "Cas 5",
      title: "Cas 5 — Tache noire enfoncée au bas de la tomate (« cul noir »)",
      zoneTag: "Bas du fruit (apex)",
      mobility: "Élément immobile (flux hydrique perturbé)",
      symptomText:
        "En juillet chaud, le feuillage est bien vert mais plusieurs tomates allongées présentent une large tache noire, coriace et enfoncée à l'extrémité opposée au pédoncule.",
      step1Options: [
        {
          id: "Ca",
          label: "Calcium (Ca) — nécrose apicale « cul noir »",
          ok: true,
        },
        {
          id: "K",
          label: "Potassium (K)",
          ok: false,
          hint: "Le potassium provoque des bordures de vieilles feuilles grillées et des fruits fades, pas cette nécrose noire sèche au bas de la tomate.",
        },
        {
          id: "N",
          label: "Azote (N)",
          ok: false,
          hint: "Un manque d'azote jaunit les vieilles feuilles du bas ; ici le feuillage est vert et vigoureux !",
        },
        {
          id: "P",
          label: "Phosphore (P)",
          ok: false,
          hint: "Le phosphore teinte pétioles et revers en pourpre sur jeunes plants en sol froid.",
        },
      ],
      step2Options: [
        {
          id: "arrosage-paillage",
          label: "Assurer un arrosage régulier + un paillage épais pour stabiliser le flux de sève",
          ok: true,
        },
        {
          id: "cuivre",
          label: "Pulvériser de la bouillie bordelaise contre un champignon",
          ok: false,
          hint: "Le « cul noir » n'est PAS une maladie fongique ! Le cuivre est totalement inutile (et toxique pour la vie du sol).",
        },
        {
          id: "stopper-eau",
          label: "Arrêter d'arroser pendant 10 jours pour assécher la tache",
          ok: false,
          hint: "Stopper l'eau aggrave immédiatement le problème : c'est justement l'à-coup sec/humide qui prive l'extrémité du fruit de Ca²⁺ !",
        },
      ],
      explanation:
        "Le calcium (Ca²⁺) est presque toujours présent en quantité suffisante dans le sol ! Mais il ne voyage que dans la sève brute (xylème), porté par la transpiration. Une alternance sec / gros arrosage coupe son arrivée jusqu'au bout du fruit : arrosage régulier + paillage épais règlent définitivement le « cul noir » sur les grappes suivantes.",
    },
  ];

  const CASE_IMAGES = {
    azote: {
      file: "carence-azote-feuilles.webp",
      alt: "Planche botanique aquarelle montrant le jaunissement uniforme des vieilles feuilles basses",
    },
    fer: {
      file: "carence-fer-chlorose.webp",
      alt: "Planche botanique aquarelle montrant de jeunes feuilles jaunes aux nervures restées vert vif",
    },
    phosphore: {
      file: "carence-phosphore-pourpre.webp",
      alt: "Planche botanique aquarelle montrant une teinte violacée sur les feuilles et pétioles",
    },
    potassium: {
      file: "carence-potassium-bordures.webp",
      alt: "Planche botanique aquarelle montrant des bordures brunes et grillées sur les vieilles feuilles",
    },
    calcium: {
      file: "carence-calcium-cul-noir.webp",
      alt: "Planche botanique aquarelle montrant une nécrose noire enfoncée à l'apex des tomates",
    },
  };

  function renderPlantSvg(caseId) {
    const img = CASE_IMAGES[caseId] || CASE_IMAGES.azote;
    return `
      <div class="clin-plate-art">
        <img
          src="/static/img/${img.file}"
          alt="${escapeHtml(img.alt)}"
          width="900"
          height="672"
          loading="lazy"
          decoding="async"
        />
      </div>
    `;
  }

  function makeInitialProgress() {
    const map = {};
    for (const c of CASES) {
      map[c.id] = {
        step1Solved: false,
        step1Wrong: [],
        step1Hint: "",
        step2Solved: false,
        step2Wrong: [],
        step2Hint: "",
      };
    }
    return map;
  }

  let currentIdx = 0;
  let progress = makeInitialProgress();
  let done = isExerciseCompletedLocal(EXERCISE_ID);

  function countSolved() {
    return CASES.filter((c) => progress[c.id].step1Solved && progress[c.id].step2Solved).length;
  }

  function countClean() {
    return CASES.filter(
      (c) =>
        progress[c.id].step1Solved &&
        progress[c.id].step2Solved &&
        progress[c.id].step1Wrong.length === 0 &&
        progress[c.id].step2Wrong.length === 0
    ).length;
  }

  function maybeComplete() {
    const score = countSolved();
    if (score >= 4 && !done) {
      done = true;
      recordExerciseComplete(EXERCISE_ID, { score });
    }
  }

  function buildShuffledOptions() {
    const map = {};
    for (const item of CASES) {
      map[item.id] = {
        step1: shuffleArray(item.step1Options),
        step2: shuffleArray(item.step2Options),
      };
    }
    return map;
  }

  let shuffledOptions = buildShuffledOptions();

  function render() {
    const c = CASES[currentIdx];
    const opts = shuffledOptions[c.id];
    const st = progress[c.id];
    const solvedCount = countSolved();
    const cleanCount = countClean();
    const caseDone = st.step1Solved && st.step2Solved;

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Clinique visuelle • Chapitre 1.2</p>
          <h3>Clinique des feuilles : diagnostiquez 5 carences minérales</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? (solvedCount > 0 ? `✓ Clinique validée (${solvedCount}/5)` : "✓ Clinique validée") : `Cas résolus : ${solvedCount} / 5`}
        </span>
      </div>

      <div class="clin-dots-row">
        <div class="clin-dots" role="tablist" aria-label="Choisir un cas clinique">
          ${CASES.map((item, idx) => {
            const p = progress[item.id];
            const isSolved = p.step1Solved && p.step2Solved;
            const isCurrent = idx === currentIdx;
            return `
              <button
                type="button"
                role="tab"
                aria-selected="${isCurrent ? "true" : "false"}"
                class="clin-dot-btn ${isCurrent ? "is-current" : ""} ${isSolved ? "is-solved" : ""}"
                data-clin-goto="${idx}"
              >
                ${isSolved ? "✓ " : ""}${escapeHtml(item.shortLabel)}
              </button>
            `;
          }).join("")}
        </div>
        <span style="font-size:0.84rem;color:var(--ink-soft);">Objectif : ≥ 4/5 cas diagnostiqués</span>
      </div>

      <div class="clin-grid">
        <div class="clin-plate">
          ${renderPlantSvg(c.id)}
          <div class="clin-plate-caption">
            <span class="clin-zone-tag">${escapeHtml(c.zoneTag)}</span>
            <span>${caseDone ? escapeHtml(c.mobility) : "Observez la zone touchée"}</span>
          </div>
        </div>

        <div>
          <div class="clin-chart">
            <h4>${escapeHtml(c.title)}</h4>
            <p>${escapeHtml(c.symptomText)}</p>
          </div>

          <!-- Étape 1 -->
          <div class="clin-step">
            <p class="clin-step-title">
              <span class="clin-step-num" aria-hidden="true">${st.step1Solved ? "✓" : "1"}</span>
              <span>Étape 1 — Quel élément manque (ou est bloqué) ?</span>
            </p>
            <div class="clin-options">
              ${opts.step1
                .map((opt) => {
                  const isCorrectShown = st.step1Solved && opt.ok;
                  const isWrongShown = st.step1Wrong.includes(opt.id);
                  const disabled = st.step1Solved || isWrongShown;
                  return `
                    <button
                      type="button"
                      class="clin-choice ${isCorrectShown ? "is-correct" : ""} ${isWrongShown ? "is-wrong" : ""}"
                      data-step1="${opt.id}"
                      ${disabled ? "disabled" : ""}
                    >
                      ${isCorrectShown ? "✓ " : isWrongShown ? "✕ " : ""}${escapeHtml(opt.label)}
                    </button>
                  `;
                })
                .join("")}
            </div>
            ${st.step1Hint && !st.step1Solved ? `<div class="clin-hint" role="alert">${escapeHtml(st.step1Hint)}</div>` : ""}
          </div>

          <!-- Étape 2 -->
          ${
            st.step1Solved
              ? `
            <div class="clin-step">
              <p class="clin-step-title">
                <span class="clin-step-num" aria-hidden="true">${st.step2Solved ? "✓" : "2"}</span>
                <span>Étape 2 — Quel bon geste bio appliquer ?</span>
              </p>
              <div class="clin-options is-stack">
                ${opts.step2
                  .map((opt) => {
                    const isCorrectShown = st.step2Solved && opt.ok;
                    const isWrongShown = st.step2Wrong.includes(opt.id);
                    const disabled = st.step2Solved || isWrongShown;
                    return `
                      <button
                        type="button"
                        class="clin-choice ${isCorrectShown ? "is-correct" : ""} ${isWrongShown ? "is-wrong" : ""}"
                        data-step2="${opt.id}"
                        ${disabled ? "disabled" : ""}
                      >
                        ${isCorrectShown ? "✓ " : isWrongShown ? "✕ " : ""}${escapeHtml(opt.label)}
                      </button>
                    `;
                  })
                  .join("")}
              </div>
              ${st.step2Hint && !st.step2Solved ? `<div class="clin-hint" role="alert">${escapeHtml(st.step2Hint)}</div>` : ""}
            </div>
          `
              : ""
          }

          <!-- Explication scientifique dès que les 2 étapes sont trouvées -->
          ${
            caseDone
              ? `
            <div class="lab-result clin-explain" role="status" aria-live="polite">
              <strong>✓ Diagnostic confirmé (${escapeHtml(c.mobility)}) :</strong> ${escapeHtml(c.explanation)}
            </div>
          `
              : ""
          }
        </div>
      </div>

      ${
        solvedCount >= 4
          ? `
        <div class="calc-kpi-grid" style="margin-top:1rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Cas diagnostiqués</span>
            <strong class="calc-kpi-val">${solvedCount} / 5</strong>
            <small>Seuil de validation atteint (≥ 4/5)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Diagnostics sans faute</span>
            <strong class="calc-kpi-val">${cleanCount} / ${solvedCount}</strong>
            <small>Repérage mobile vs immobile acquis</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Règle d'or à retenir</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;">Bas = N, P, K, Mg · Haut = Fe · Apex &amp; Fruit = Ca</strong>
            <small>Avant d'ajouter, vérifiez pH, froid et eau</small>
          </div>
        </div>
      `
          : ""
      }

      <div class="clin-footer">
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" data-clin-prev ${currentIdx === 0 ? "disabled" : ""}>
            ← Cas précédent
          </button>
          <button type="button" class="btn btn-primary btn-sm" data-clin-next ${currentIdx === CASES.length - 1 ? "disabled" : ""}>
            Cas suivant →
          </button>
        </div>
        <button type="button" class="btn ${done ? "btn-completed" : "btn-secondary"} btn-sm" data-clin-reset>
          ↺ Réinitialiser la clinique
        </button>
      </div>
    `;

    host.querySelectorAll("[data-clin-goto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentIdx = Number(btn.dataset.clinGoto);
        render();
      });
    });

    host.querySelector("[data-clin-prev]")?.addEventListener("click", () => {
      if (currentIdx > 0) {
        currentIdx -= 1;
        render();
      }
    });

    host.querySelector("[data-clin-next]")?.addEventListener("click", () => {
      if (currentIdx < CASES.length - 1) {
        currentIdx += 1;
        render();
      }
    });

    host.querySelector("[data-clin-reset]")?.addEventListener("click", () => {
      progress = makeInitialProgress();
      shuffledOptions = buildShuffledOptions();
      currentIdx = 0;
      render();
    });

    host.querySelectorAll("[data-step1]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const opt = c.step1Options.find((o) => o.id === btn.dataset.step1);
        if (!opt || st.step1Solved) return;
        if (opt.ok) {
          st.step1Solved = true;
          st.step1Hint = "";
        } else {
          if (!st.step1Wrong.includes(opt.id)) st.step1Wrong.push(opt.id);
          st.step1Hint = opt.hint || "Observez bien où se situe le symptôme sur le plant.";
        }
        render();
      });
    });

    host.querySelectorAll("[data-step2]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const opt = c.step2Options.find((o) => o.id === btn.dataset.step2);
        if (!opt || st.step2Solved) return;
        if (opt.ok) {
          st.step2Solved = true;
          st.step2Hint = "";
          maybeComplete();
        } else {
          if (!st.step2Wrong.includes(opt.id)) st.step2Wrong.push(opt.id);
          st.step2Hint = opt.hint || "Ce geste risque d'aggraver le déséquilibre.";
        }
        render();
      });
    });
  }

  render();
}
