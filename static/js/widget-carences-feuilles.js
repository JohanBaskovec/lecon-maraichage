import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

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
        background: var(--forest);
        border-color: var(--forest);
        color: #fff;
      }
      .clin-dot-btn.is-solved:not(.is-current) {
        background: var(--forest-tint);
        border-color: var(--forest-border);
        color: var(--forest);
      }
      .clin-grid {
        display: grid;
        grid-template-columns: 270px minmax(0, 1fr);
        gap: 1.25rem;
        align-items: start;
      }
      @media (max-width: 780px) {
        .clin-grid {
          grid-template-columns: 1fr;
        }
      }
      .clin-plate {
        border-radius: var(--radius-md, 12px);
        border: 1px solid var(--rule-strong);
        background: var(--paper);
        padding: 0.75rem;
        display: flex;
        flex-direction: column;
        gap: 0.55rem;
      }
      .clin-plate svg {
        width: 100%;
        height: auto;
        display: block;
        border-radius: var(--radius-sm, 6px);
      }
      .clin-plate-caption {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.8rem;
        color: var(--ink-soft);
        padding: 0.25rem 0.2rem 0;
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
        background: var(--forest);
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
          label: "Apporter du compost mûr, un extrait d'ortie dilué (1/10) ou intégrer des légumineuses en rotation",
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
        "L'azote (N) est un élément mobile : quand le sol en manque, la plante démonte la chlorophylle de ses vieilles feuilles du bas pour sauver ses jeunes pousses. Compost mûr, extrait d'ortie dilué (coup de pouce rapide) et engrais verts légumineuses (fixation du N₂ atmosphérique) restaurent durablement le stock.",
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
        "Le fer (Fe) est un élément immobile : la plante ne peut pas le transférer des vieilles feuilles vers les jeunes pousses. Au-dessus de pH 7,8, le fer précipite en oxydes insolubles. L'humus (compost de feuilles, BRF) forme des chélates naturels qui rendent le fer de nouveau assimilable — sans jamais chauler !",
    },
    {
      id: "phosphore",
      shortLabel: "Cas 3",
      title: "Cas 3 — Teinte pourpre au revers sur jeune plant de printemps",
      zoneTag: "Revers & pétioles",
      mobility: "Blocage par le froid",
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
          label: "Poser immédiatement 15 cm de paille fraîche sur le sol gelé",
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
          label: "Apporter du compost mûr, un extrait de consoude (ou une pincée de cendre tamisée en sol non calcaire)",
          ok: true,
        },
        {
          id: "ortie-pur",
          label: "Apporter de fortes doses d'azote (extrait d'ortie concentré)",
          ok: false,
          hint: "L'excès d'azote fait pousser des feuilles tendres sensibles aux maladies et retarde encore la floraison et la qualité des fruits.",
        },
        {
          id: "effeuiller-haut",
          label: "Supprimer les bouquets floraux et arroser à l'eau pure uniquement",
          ok: false,
          hint: "Retirer les fleurs ne recharge pas la réserve potassique du sol.",
        },
      ],
      explanation:
        "Le potassium (K⁺) est l'élément de la fleur, du fruit, de la régulation hydrique (stomates) et des sucres. Étant mobile, sa carence commence en bordure des vieilles feuilles (aspect brûlé). Le compost mûr, la consoude (très riche en K) et un soupçon de cendre tamisée (uniquement en sol acide ou neutre, jamais calcaire !) corrigent la situation.",
    },
    {
      id: "calcium",
      shortLabel: "Cas 5",
      title: "Cas 5 — Tache noire enfoncée au bas de la tomate (« cul noir »)",
      zoneTag: "Bas du fruit (apex)",
      mobility: "Flux de sève bloqué",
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
          hint: "Stopper l'eau aggrave immédiatement le problème : c'est justement l'à-coup sec/humide qui prive l'extrémité du fruit en Ca²⁺ !",
        },
      ],
      explanation:
        "Le calcium (Ca²⁺) est presque toujours présent en quantité suffisante dans le sol ! Mais il ne voyage que dans la sève brute (xylème), porté par la transpiration. Un alternance sec / gros arrosage coupe son arrivée jusqu'au bout du fruit : arrosage régulier + paillage épais règlent définitivement le « cul noir » sur les grappes suivantes.",
    },
  ];

  function renderPlantSvg(caseId) {
    // Shared plant silhouette: soil, stem, 2 lower old leaves, 2 mid leaves, 2 upper young leaves, fruit cluster
    // Colors carefully tailored per symptom so the learner SEES old vs young leaves, veins, undersides, and fruit apex!
    const isN = caseId === "azote";
    const isFe = caseId === "fer";
    const isP = caseId === "phosphore";
    const isK = caseId === "potassium";
    const isCa = caseId === "calcium";

    const greenHealthy = "#4D8A49";
    const greenDark = "#2B5B2E";
    const greenYoung = "#68A85A";
    const yellowPale = "#E6D26A";
    const yellowChlorosis = "#F4E268";
    const purpleTint = "#874382";
    const scorchBrown = "#8A3E21";

    const lowerLeafFill = isN ? yellowPale : isK ? "#7CA654" : isP ? "#5E6B52" : greenHealthy;
    const lowerLeafStroke = isN ? "#B99D37" : isK ? scorchBrown : isP ? purpleTint : greenDark;
    const lowerVeinStroke = isN ? "#CBB652" : isP ? purpleTint : greenDark;

    const upperLeafFill = isFe ? yellowChlorosis : isP ? "#687D58" : greenYoung;
    const upperLeafStroke = isFe ? "#2A6B34" : isP ? purpleTint : greenDark;
    const upperVeinStroke = isFe ? "#1F6D2E" : isP ? purpleTint : greenDark;
    const upperVeinWidth = isFe ? "2.2" : "1.2";

    const stemColor = isP ? "#7C4574" : isN ? "#849E5A" : "#3F733B";
    const stemScaleY = isN || isP ? "0.94" : "1";

    // Extra visual details per case
    let extraVisuals = "";
    if (isN) {
      extraVisuals = `
        <!-- Flèche indiquant la remobilisation de N vers le haut -->
        <path d="M 118 205 L 118 118" fill="none" stroke="var(--ochre)" stroke-width="2" stroke-dasharray="4 3"/>
        <path d="M 113 125 L 118 116 L 123 125" fill="none" stroke="var(--ochre)" stroke-width="2" stroke-linecap="round"/>
        <rect x="10" y="196" width="84" height="32" rx="6" fill="var(--ochre-tint)" stroke="var(--ochre)" stroke-width="1.2"/>
        <text x="52" y="210" text-anchor="middle" font-size="9" font-weight="800" fill="var(--ink)">Jaune uniforme</text>
        <text x="52" y="222" text-anchor="middle" font-size="8.5" fill="var(--ink-soft)">(vieilles feuilles)</text>
      `;
    } else if (isFe) {
      extraVisuals = `
        <!-- Zoom nervures vertes sur jeune feuille du haut -->
        <circle cx="198" cy="64" r="32" fill="var(--card)" stroke="var(--forest)" stroke-width="1.8"/>
        <path d="M 176 74 Q 198 36 220 56 Q 204 86 176 74 Z" fill="${yellowChlorosis}" stroke="#1E6B2D" stroke-width="1.6"/>
        <path d="M 178 73 L 217 57 M 188 68 L 194 53 M 196 65 L 204 51 M 194 66 L 205 71 M 203 62 L 211 66" fill="none" stroke="#1E6B2D" stroke-width="2" stroke-linecap="round"/>
        <text x="198" y="108" text-anchor="middle" font-size="8.8" font-weight="700" fill="var(--ink)">Nervures vert vif</text>
        <!-- Cailloux calcaires dans le sol -->
        <circle cx="52" cy="252" r="5" fill="#E6E0D2" stroke="#B6AC98"/>
        <circle cx="176" cy="256" r="6" fill="#E6E0D2" stroke="#B6AC98"/>
        <circle cx="102" cy="258" r="4" fill="#E6E0D2" stroke="#B6AC98"/>
        <rect x="148" y="232" width="78" height="20" rx="10" fill="var(--terracotta-tint)" stroke="var(--terracotta)"/>
        <text x="187" y="245" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink)">Sol pH 8,1</text>
      `;
    } else if (isP) {
      extraVisuals = `
        <!-- Encart feuille retournée (revers pourpre) -->
        <circle cx="196" cy="116" r="32" fill="var(--card)" stroke="#874382" stroke-width="1.8"/>
        <path d="M 173 124 Q 196 86 218 108 Q 202 138 173 124 Z" fill="#8E488A" stroke="#5A2757" stroke-width="1.5"/>
        <path d="M 176 123 L 215 109 M 189 118 L 196 104 M 199 114 L 206 122" fill="none" stroke="#D39ED0" stroke-width="1.4" stroke-linecap="round"/>
        <text x="196" y="160" text-anchor="middle" font-size="8.8" font-weight="700" fill="var(--ink)">Revers pourpre</text>
        <!-- Badge sol froid -->
        <rect x="148" y="232" width="80" height="20" rx="10" fill="var(--ochre-tint)" stroke="var(--ochre)"/>
        <text x="188" y="245" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink)">❄ Sol 9 °C</text>
      `;
    } else if (isK) {
      extraVisuals = `
        <!-- Liserés bruns grillés en bordure des vieilles feuilles -->
        <path d="M 52 178 C 44 186, 48 198, 62 204 C 76 208, 92 204, 102 195" fill="none" stroke="${scorchBrown}" stroke-width="4.2" stroke-linecap="round" stroke-dasharray="7 3"/>
        <path d="M 186 184 C 194 192, 188 205, 174 209 C 160 212, 146 207, 136 198" fill="none" stroke="${scorchBrown}" stroke-width="4.2" stroke-linecap="round" stroke-dasharray="7 3"/>
        <rect x="12" y="128" width="86" height="32" rx="6" fill="var(--terracotta-tint)" stroke="var(--terracotta)" stroke-width="1.2"/>
        <text x="55" y="142" text-anchor="middle" font-size="8.8" font-weight="800" fill="var(--ink)">Bords grillés</text>
        <text x="55" y="154" text-anchor="middle" font-size="8.2" fill="var(--ink-soft)">(vieilles feuilles)</text>
      `;
    } else if (isCa) {
      extraVisuals = `
        <!-- Zoom sur la tomate avec nécrose apicale "cul noir" -->
        <circle cx="195" cy="144" r="35" fill="var(--card)" stroke="var(--terracotta)" stroke-width="1.8"/>
        <!-- Tomate allongée -->
        <path d="M 195 117 C 211 117, 215 136, 210 156 C 206 168, 184 168, 180 156 C 175 136, 179 117, 195 117 Z" fill="#D14932" stroke="#8C2B1C" stroke-width="1.5"/>
        <!-- Calice vert -->
        <path d="M 188 118 L 195 113 L 202 118 M 195 113 L 195 109" fill="none" stroke="#2D6A35" stroke-width="2" stroke-linecap="round"/>
        <!-- Tache noire enfoncée à l'apex -->
        <ellipse cx="195" cy="161" rx="11.5" ry="6.5" fill="#261C18" stroke="#4D372E" stroke-width="1.2"/>
        <text x="195" y="191" text-anchor="middle" font-size="8.8" font-weight="800" fill="var(--terracotta)">Apex noir enfoncé</text>
        <!-- Sol sec/humide irrégulier -->
        <path d="M 30 245 L 42 254 L 36 262 M 162 246 L 172 255 L 166 263" fill="none" stroke="var(--terracotta)" stroke-width="1.4" opacity="0.7"/>
        <rect x="134" y="232" width="96" height="20" rx="10" fill="var(--ochre-tint)" stroke="var(--ochre)"/>
        <text x="182" y="245" text-anchor="middle" font-size="8.8" font-weight="800" fill="var(--ink)">Eau irrégulière</text>
      `;
    }

    const fruitSvg = isCa
      ? `
        <g>
          <path d="M 134 150 Q 146 152 148 162" fill="none" stroke="#3F733B" stroke-width="1.8"/>
          <ellipse cx="148" cy="171" rx="8" ry="11" fill="#D14932" stroke="#8C2B1C" stroke-width="1.2"/>
          <ellipse cx="148" cy="179" rx="5.5" ry="3.2" fill="#261C18"/>
        </g>
      `
      : isK
      ? `
        <g>
          <path d="M 132 148 Q 146 150 148 160" fill="none" stroke="#3F733B" stroke-width="1.6"/>
          <circle cx="148" cy="166" r="6.5" fill="#E3A578" stroke="#A86942" stroke-width="1.2"/>
        </g>
      `
      : `
        <g>
          <path d="M 132 148 Q 146 150 148 160" fill="none" stroke="#3F733B" stroke-width="1.6"/>
          <circle cx="148" cy="167" r="7.5" fill="#D25238" stroke="#8C2B1C" stroke-width="1.2"/>
        </g>
      `;

    return `
      <svg viewBox="0 0 240 272" role="img" aria-label="Illustration des symptômes : ${escapeHtml(CASES.find((c) => c.id === caseId)?.title || "")}">
        <!-- Fond carnet botanique -->
        <rect x="0" y="0" width="240" height="272" rx="8" fill="var(--paper-warm)"/>
        <!-- Sol -->
        <rect x="0" y="236" width="240" height="36" fill="var(--paper)"/>
        <rect x="0" y="236" width="240" height="36" fill="#6E5238" opacity="0.22"/>
        <line x1="0" y1="236" x2="240" y2="236" stroke="var(--rule-strong)" stroke-width="2"/>

        <!-- Repères de zone (Haut = jeunes / Bas = vieilles) -->
        <text x="10" y="20" font-size="9.2" font-weight="700" fill="var(--ink-soft)">▲ Sommet (jeunes feuilles)</text>
        <text x="10" y="229" font-size="9.2" font-weight="700" fill="var(--ink-soft)">▼ Base (vieilles feuilles)</text>

        <!-- Racines légères -->
        <path d="M 120 236 C 114 248, 102 256, 92 262 M 120 236 C 122 250, 128 258, 140 264 M 120 240 L 116 265" fill="none" stroke="#8C6E4E" stroke-width="1.8" stroke-linecap="round" opacity="0.75"/>

        <g transform="translate(0 ${stemScaleY === "1" ? 0 : 14}) scale(1 ${stemScaleY})">
          <!-- Tige principale -->
          <path d="M 120 236 C 118 186, 122 128, 120 62" fill="none" stroke="${stemColor}" stroke-width="6" stroke-linecap="round"/>

          <!-- Vieilles feuilles (bas) -->
          <g>
            <!-- Gauche bas -->
            <path d="M 118 192 Q 86 164 52 178 Q 62 212 104 198 Z" fill="${lowerLeafFill}" stroke="${lowerLeafStroke}" stroke-width="2"/>
            <path d="M 117 192 Q 86 184 58 181 M 92 187 L 82 175 M 84 186 L 74 198" fill="none" stroke="${lowerVeinStroke}" stroke-width="1.4" stroke-linecap="round"/>
            <!-- Droite bas -->
            <path d="M 122 196 Q 154 170 186 184 Q 176 216 134 202 Z" fill="${lowerLeafFill}" stroke="${lowerLeafStroke}" stroke-width="2"/>
            <path d="M 123 196 Q 154 188 180 187 M 148 191 L 158 179 M 156 190 L 166 202" fill="none" stroke="${lowerVeinStroke}" stroke-width="1.4" stroke-linecap="round"/>
          </g>

          <!-- Feuilles intermédiaires -->
          <g>
            <path d="M 119 138 Q 88 114 62 126 Q 74 152 110 144 Z" fill="${isP ? "#5E6E52" : greenHealthy}" stroke="${isP ? purpleTint : greenDark}" stroke-width="1.8"/>
            <path d="M 118 138 Q 92 132 68 128" fill="none" stroke="${isP ? purpleTint : greenDark}" stroke-width="1.2"/>
            <path d="M 121 142 Q 148 118 174 130 Q 162 154 128 147 Z" fill="${isP ? "#5E6E52" : greenHealthy}" stroke="${isP ? purpleTint : greenDark}" stroke-width="1.8"/>
            <path d="M 122 142 Q 148 135 168 132" fill="none" stroke="${isP ? purpleTint : greenDark}" stroke-width="1.2"/>
          </g>

          <!-- Fruit -->
          ${fruitSvg}

          <!-- Jeunes feuilles (sommet) -->
          <g>
            <!-- Gauche haut -->
            <path d="M 119 86 Q 94 60 72 72 Q 82 98 112 91 Z" fill="${upperLeafFill}" stroke="${upperLeafStroke}" stroke-width="1.9"/>
            <path d="M 118 86 Q 96 78 76 74 M 102 81 L 96 70 M 94 79 L 87 88" fill="none" stroke="${upperVeinStroke}" stroke-width="${upperVeinWidth}" stroke-linecap="round"/>
            <!-- Droite haut -->
            <path d="M 121 84 Q 146 58 168 70 Q 158 96 128 90 Z" fill="${upperLeafFill}" stroke="${upperLeafStroke}" stroke-width="1.9"/>
            <path d="M 122 84 Q 144 76 164 72 M 138 79 L 144 68 M 146 77 L 153 86" fill="none" stroke="${upperVeinStroke}" stroke-width="${upperVeinWidth}" stroke-linecap="round"/>
            <!-- Apex central -->
            <path d="M 120 64 Q 108 40 120 30 Q 132 40 120 64 Z" fill="${upperLeafFill}" stroke="${upperLeafStroke}" stroke-width="1.8"/>
            <line x1="120" y1="62" x2="120" y2="34" stroke="${upperVeinStroke}" stroke-width="${upperVeinWidth}"/>
          </g>
        </g>

        ${extraVisuals}
      </svg>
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

  function render() {
    const c = CASES[currentIdx];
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
          ${done ? `✓ Clinique validée (${solvedCount}/5)` : `Cas résolus : ${solvedCount} / 5`}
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
                ${isSolved ? "✓" : `${idx + 1}.`} ${escapeHtml(item.shortLabel)}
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
              ${c.step1Options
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
                ${c.step2Options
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
            <strong class="calc-kpi-val" style="font-size:1.05rem;">Bas = N, K · Haut = Fe · Fruit = Ca</strong>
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
