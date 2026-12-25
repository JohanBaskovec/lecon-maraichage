import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-profondeur-repiquage"]');

if (host) {
  const EXERCISE_ID = "atelier-profondeur-repiquage";
  const MIN_SOLVED = 4;

  // Soil surface Y coordinate in SVG (viewBox 0 0 360 290) for levels 1..5
  const LEVEL_META = {
    5: {
      soilY: 108,
      short: "Très profond (+10–12 cm)",
      desc: "Jusqu'à la base des feuilles vertes (au plantoir)",
    },
    4: {
      soilY: 142,
      short: "Tige enterrée (+5–8 cm)",
      desc: "Jusqu'aux cotylédons / premières vraies feuilles",
    },
    3: {
      soilY: 178,
      short: "Ras exact du collet (0 cm)",
      desc: "Cœur / bourgeon central juste au niveau du sol",
    },
    2: {
      soilY: 196,
      short: "Collet hors sol (+0,5–1 cm)",
      desc: "Motte légèrement surélevée, collet bien dégagé",
    },
    1: {
      soilY: 228,
      short: "Trop haut (−2 cm)",
      desc: "Haut de la motte et racines exposés à l'air libre",
    },
  };

  const CROPS = [
    {
      id: "tomate",
      name: "Tomate",
      badge: "Solanacée",
      startLevel: 2,
      ideal: 4,
      hint: "Observez les petits poils sur sa tige : un indice précieux sur son super-pouvoir racinaire.",
      idealLabel: "Jusqu'aux premières vraies feuilles (+6–8 cm)",
      okMsg:
        "Parfait ! La tige poilue de la tomate porte des ébauches racinaires : enterrée profondément jusqu'aux premières vraies feuilles (en retirant les cotylédons), elle fabrique un deuxième étage de racines adventives qui double son ancrage et sa résistance à la sécheresse.",
      shallowMsg:
        "Pas assez profond ! Plantée trop haut, la tomate reste dépendante de sa petite motte initiale : vous perdez son atout n° 1 — les racines adventives qui poussent le long de la tige enterrée.",
      deepMsg:
        "Trop profond ! À cette hauteur, vous enterrez le feuillage actif et le bourgeon terminal : les feuilles humides pourrissent au contact de la terre et le plant étouffe.",
      callouts: [
        { y: 78, label: "Bourgeon apical" },
        { y: 136, label: "1res vraies feuilles" },
        { y: 158, label: "Cotylédons" },
        { y: 184, label: "Collet" },
        { y: 222, label: "Motte & racines" },
      ],
    },
    {
      id: "laitue",
      name: "Laitue",
      badge: "Astéracée",
      startLevel: 4,
      ideal: 2,
      hint: "Son collet est très sensible à l'humidité stagnante et aux champignons de surface.",
      idealLabel: "Collet strictement au-dessus du sol (motte affleurante / légèrement surélevée)",
      okMsg:
        "Exact ! Chez la laitue, on laisse la motte affleurer voire dépasser de 0,5 à 1 cm : le collet reste au sec et bien ventilé, ce qui évite la pourriture grise (Botrytis) et le sclérotinia.",
      shallowMsg:
        "Trop haut ! Les racines de la motte sont carrément à l'air libre : elles vont sécher en quelques heures au premier coup de vent ou de soleil.",
      deepMsg:
        "Danger de pourriture ! Si le collet et la base des feuilles touchent la terre humide, la pourriture grise (Botrytis) s'installe rapidement et fait fondre la salade.",
      callouts: [
        { y: 120, label: "Rosette de feuilles" },
        { y: 176, label: "Collet fragile" },
        { y: 204, label: "Haut de la motte" },
        { y: 236, label: "Racines fines" },
      ],
    },
    {
      id: "poireau",
      name: "Poireau",
      badge: "Alliacée",
      startLevel: 2,
      ideal: 5,
      hint: "Que recherche-t-on dans un beau poireau ? Un long fût blanc, tendre et protégé de la lumière !",
      idealLabel: "Enfoncé au plantoir sur 10–12 cm (jusqu'à la base des feuilles vertes)",
      okMsg:
        "Impeccable ! Enfoncé sur 10–12 cm dans un trou au plantoir (sans tasser la terre dedans : un arrosage au goulot fait couler la terre fine sur les racines), le fût reste à l'obscurité et blanchit sur toute sa hauteur.",
      shallowMsg:
        "Trop superficiel ! Exposée à la lumière du jour, la base du poireau verdit et durcit : vous récolterez un fût très court et fibreux avec peu de blanc.",
      deepMsg: "",
      callouts: [
        { y: 74, label: "Feuilles vertes" },
        { y: 108, label: "Base du « V » vert" },
        { y: 150, label: "Fût à blanchir" },
        { y: 204, label: "Plateau racinaire" },
        { y: 238, label: "Racines habillées" },
      ],
    },
    {
      id: "chou",
      name: "Chou",
      badge: "Brassicacée",
      startLevel: 2,
      ideal: 4,
      hint: "Un chou adulte pèse lourd et offre une forte prise au vent : pensez à la stabilité de sa tige.",
      idealLabel: "Tige enterrée jusqu'aux cotylédons / premières feuilles",
      okMsg:
        "Bien joué ! Enterrer la tige du chou jusqu'aux cotylédons / premières feuilles stabilise solidement le plant contre le vent, évite le déchaussement et limite le balancement qui blesse le collet.",
      shallowMsg:
        "Pas assez enterré ! Avec une tige grêle exposée, le chou se couche au premier coup de vent ou bascule sous le poids de sa future pomme.",
      deepMsg:
        "Trop profond ! Ne recouvrez jamais le bourgeon central (le cœur) du chou : enseveli sous la terre humide, il borgne et ne pourra plus former de pomme.",
      callouts: [
        { y: 96, label: "Cœur (à dégager)" },
        { y: 138, label: "1res feuilles" },
        { y: 154, label: "Cotylédons" },
        { y: 184, label: "Collet" },
        { y: 224, label: "Motte & racines" },
      ],
    },
    {
      id: "fraisier",
      name: "Fraisier",
      badge: "Rosacée",
      startLevel: 5,
      ideal: 3,
      hint: "Tout se joue au millimètre autour de son cœur (le bourgeon central d'où partent les feuilles).",
      idealLabel: "Cœur (bourgeon central) au ras exact du sol",
      okMsg:
        "Au millimètre près ! Le fraisier a les racines totalement en terre et son cœur (bourgeon central) posé exactement au ras du sol : il respire sans sécher ni pourrir.",
      shallowMsg:
        "Trop haut ! Les racines supérieures sont à l'air libre : le fraisier sèche très vite, végète et ne produit presque pas de fruits.",
      deepMsg:
        "Trop profond ! Le cœur (bourgeon central) est recouvert de terre : dès les premiers arrosages ou pluies, il étouffe et pourrit.",
      callouts: [
        { y: 112, label: "Feuilles trifoliées" },
        { y: 176, label: "Cœur / bourgeon" },
        { y: 204, label: "Collet racinaire" },
        { y: 238, label: "Chevelu racinaire" },
      ],
    },
  ];

  let activeIdx = 0;
  const levels = Object.fromEntries(CROPS.map((c) => [c.id, c.startLevel]));
  const feedbackByCrop = {}; // { [id]: { ok: boolean, msg: string } }
  const solved = new Set();
  let completed = isExerciseCompletedLocal(EXERCISE_ID);

  function renderPlantSvg(crop, level) {
    const soilY = LEVEL_META[level].soilY;
    const fb = feedbackByCrop[crop.id];
    const lineColor = fb ? (fb.ok ? "var(--forest)" : "var(--terracotta)") : "var(--ochre)";
    const cx = 148;

    let plantArtwork = "";

    if (crop.id === "tomate") {
      // Adventitious roots appear along buried stem when soil covers stem (level >= 4)
      const advRoots =
        level >= 4
          ? `
          <g stroke="#d7c29e" stroke-width="1.6" fill="none" stroke-linecap="round">
            <path d="M ${cx - 4} 150 Q ${cx - 18} 154 ${cx - 26} 162" />
            <path d="M ${cx + 4} 153 Q ${cx + 19} 157 ${cx + 27} 166" />
            <path d="M ${cx - 4} 164 Q ${cx - 20} 168 ${cx - 30} 175" />
            <path d="M ${cx + 4} 167 Q ${cx + 18} 171 ${cx + 26} 179" />
          </g>`
          : "";
      plantArtwork = `
        <!-- Rootball -->
        <path d="M ${cx - 24} 188 L ${cx + 24} 188 L ${cx + 19} 248 Q ${cx} 254 ${cx - 19} 248 Z" fill="#6b5038" opacity="0.88" />
        <g stroke="#e0cba8" stroke-width="1.5" fill="none" opacity="0.9">
          <path d="M ${cx - 10} 195 Q ${cx - 16} 218 ${cx - 24} 246" />
          <path d="M ${cx} 192 Q ${cx - 3} 222 ${cx - 6} 254" />
          <path d="M ${cx + 8} 194 Q ${cx + 16} 220 ${cx + 23} 248" />
          <path d="M ${cx - 3} 206 Q ${cx + 12} 226 ${cx + 10} 252" />
        </g>
        <!-- Hairy stem -->
        <rect x="${cx - 4.5}" y="84" width="9" height="106" rx="4" fill="#4f8344" />
        <g stroke="#92c27c" stroke-width="1.2" opacity="0.85">
          <line x1="${cx - 5}" y1="148" x2="${cx - 9}" y2="146" />
          <line x1="${cx + 5}" y1="154" x2="${cx + 9}" y2="152" />
          <line x1="${cx - 5}" y1="164" x2="${cx - 9}" y2="162" />
          <line x1="${cx + 5}" y1="170" x2="${cx + 9}" y2="168" />
          <line x1="${cx - 5}" y1="176" x2="${cx - 9}" y2="174" />
        </g>
        ${advRoots}
        <!-- Cotyledons -->
        <ellipse cx="${cx - 18}" cy="158" rx="14" ry="4.5" transform="rotate(-10 ${cx - 18} 158)" fill="#77a859" />
        <ellipse cx="${cx + 18}" cy="158" rx="14" ry="4.5" transform="rotate(10 ${cx + 18} 158)" fill="#77a859" />
        <!-- First true leaves (serrated tomato leaflets) -->
        <path d="M ${cx - 4} 138 Q ${cx - 28} 126 ${cx - 52} 132 Q ${cx - 36} 145 ${cx - 18} 141 Z" fill="#3a7239" />
        <path d="M ${cx + 4} 138 Q ${cx + 28} 126 ${cx + 52} 132 Q ${cx + 36} 145 ${cx + 18} 141 Z" fill="#3a7239" />
        <!-- Upper foliage & apical shoot -->
        <path d="M ${cx - 4} 112 Q ${cx - 34} 96 ${cx - 58} 106 Q ${cx - 38} 122 ${cx - 14} 116 Z" fill="#2f6632" />
        <path d="M ${cx + 4} 112 Q ${cx + 34} 96 ${cx + 58} 106 Q ${cx + 38} 122 ${cx + 14} 116 Z" fill="#2f6632" />
        <path d="M ${cx} 86 Q ${cx - 14} 64 ${cx} 56 Q ${cx + 14} 64 ${cx} 86 Z" fill="#529147" />
        <circle cx="${cx}" cy="84" r="4" fill="#82bd66" />
      `;
    } else if (crop.id === "laitue") {
      plantArtwork = `
        <!-- Compact peat plug -->
        <path d="M ${cx - 22} 188 L ${cx + 22} 188 L ${cx + 17} 246 Q ${cx} 252 ${cx - 17} 246 Z" fill="#6b5038" opacity="0.9" />
        <g stroke="#e0cba8" stroke-width="1.4" fill="none">
          <path d="M ${cx - 8} 194 Q ${cx - 14} 222 ${cx - 16} 248" />
          <path d="M ${cx} 192 Q ${cx + 2} 220 ${cx - 2} 250" />
          <path d="M ${cx + 9} 194 Q ${cx + 15} 220 ${cx + 18} 246" />
        </g>
        <!-- Collar (highlighted delicate zone) -->
        <rect x="${cx - 7}" y="174" width="14" height="15" rx="4" fill="#d9e5b2" stroke="#85a858" stroke-width="1.2" />
        <!-- Rosette of wavy butterhead lettuce leaves -->
        <path d="M ${cx - 4} 175 C ${cx - 32} 172 ${cx - 64} 152 ${cx - 58} 128 C ${cx - 42} 118 ${cx - 22} 138 ${cx - 4} 164 Z" fill="#5b9c49" />
        <path d="M ${cx + 4} 175 C ${cx + 32} 172 ${cx + 64} 152 ${cx + 58} 128 C ${cx + 42} 118 ${cx + 22} 138 ${cx + 4} 164 Z" fill="#5b9c49" />
        <path d="M ${cx - 2} 172 C ${cx - 26} 152 ${cx - 44} 122 ${cx - 28} 102 C ${cx - 10} 96 ${cx - 4} 128 ${cx} 162 Z" fill="#74b55a" />
        <path d="M ${cx + 2} 172 C ${cx + 26} 152 ${cx + 44} 122 ${cx + 28} 102 C ${cx + 10} 96 ${cx + 4} 128 ${cx} 162 Z" fill="#74b55a" />
        <path d="M ${cx} 168 C ${cx - 16} 140 ${cx - 14} 112 ${cx} 96 C ${cx + 14} 112 ${cx + 16} 140 ${cx} 168 Z" fill="#9bd076" />
      `;
    } else if (crop.id === "poireau") {
      plantArtwork = `
        <!-- Trimmed bare roots ("habillées") -->
        <g stroke="#e6d6b8" stroke-width="1.8" fill="none" stroke-linecap="round">
          <path d="M ${cx - 7} 204 Q ${cx - 16} 226 ${cx - 18} 248" />
          <path d="M ${cx - 3} 205 Q ${cx - 8} 228 ${cx - 8} 252" />
          <path d="M ${cx + 2} 205 Q ${cx + 4} 228 ${cx + 4} 252" />
          <path d="M ${cx + 7} 204 Q ${cx + 16} 226 ${cx + 18} 247" />
        </g>
        <!-- Root plate -->
        <ellipse cx="${cx}" cy="202" rx="11" ry="4.5" fill="#d9cbb0" />
        <!-- Long white-to-pale-green cylindrical shaft ("fût") -->
        <linearGradient id="poireauShaft" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#f5f0e2" />
          <stop offset="65%" stop-color="#e5ebd2" />
          <stop offset="100%" stop-color="#7eb06a" />
        </linearGradient>
        <path d="M ${cx - 10} 201 L ${cx - 8.5} 108 L ${cx + 8.5} 108 L ${cx + 10} 201 Z" fill="url(#poireauShaft)" stroke="#9ab08a" stroke-width="1" />
        <!-- V-shaped strap leaves fanning from y=108 -->
        <path d="M ${cx - 8} 112 Q ${cx - 26} 76 ${cx - 56} 56 Q ${cx - 34} 84 ${cx - 2} 114 Z" fill="#3c7849" />
        <path d="M ${cx + 8} 112 Q ${cx + 26} 76 ${cx + 56} 56 Q ${cx + 34} 84 ${cx + 2} 114 Z" fill="#3c7849" />
        <path d="M ${cx - 5} 110 Q ${cx - 16} 68 ${cx - 32} 42 Q ${cx - 14} 72 ${cx} 108 Z" fill="#4f8f5c" />
        <path d="M ${cx + 5} 110 Q ${cx + 16} 68 ${cx + 32} 42 Q ${cx + 14} 72 ${cx} 108 Z" fill="#4f8f5c" />
        <path d="M ${cx - 3} 108 Q ${cx} 68 ${cx} 36 Q ${cx + 4} 68 ${cx + 3} 108 Z" fill="#68a872" />
      `;
    } else if (crop.id === "chou") {
      plantArtwork = `
        <!-- Rootball -->
        <path d="M ${cx - 23} 188 L ${cx + 23} 188 L ${cx + 18} 248 Q ${cx} 254 ${cx - 18} 248 Z" fill="#6b5038" opacity="0.88" />
        <g stroke="#e0cba8" stroke-width="1.5" fill="none">
          <path d="M ${cx - 8} 195 Q ${cx - 16} 220 ${cx - 20} 247" />
          <path d="M ${cx} 193 Q ${cx} 222 ${cx - 2} 252" />
          <path d="M ${cx + 8} 195 Q ${cx + 17} 222 ${cx + 20} 248" />
        </g>
        <!-- Sturdy cabbage stem -->
        <rect x="${cx - 5.5}" y="114" width="11" height="76" rx="4" fill="#689a6e" />
        <!-- Kidney-shaped cotyledons at y=154 -->
        <ellipse cx="${cx - 17}" cy="154" rx="12" ry="5" transform="rotate(-8 ${cx - 17} 154)" fill="#7bb079" />
        <ellipse cx="${cx + 17}" cy="154" rx="12" ry="5" transform="rotate(8 ${cx + 17} 154)" fill="#7bb079" />
        <!-- Broad blue-green cabbage leaves -->
        <path d="M ${cx - 5} 138 C ${cx - 34} 134 ${cx - 60} 108 ${cx - 48} 86 C ${cx - 30} 78 ${cx - 14} 104 ${cx - 4} 126 Z" fill="#3a7c66" />
        <path d="M ${cx + 5} 138 C ${cx + 34} 134 ${cx + 60} 108 ${cx + 48} 86 C ${cx + 30} 78 ${cx + 14} 104 ${cx + 4} 126 Z" fill="#3a7c66" />
        <!-- Midribs -->
        <path d="M ${cx - 6} 132 Q ${cx - 28} 114 ${cx - 42} 96" stroke="#b9dfc8" stroke-width="1.6" fill="none" />
        <path d="M ${cx + 6} 132 Q ${cx + 28} 114 ${cx + 42} 96" stroke="#b9dfc8" stroke-width="1.6" fill="none" />
        <!-- Inner heart bud (must stay clear!) -->
        <ellipse cx="${cx}" cy="100" rx="14" ry="18" fill="#5da388" />
        <ellipse cx="${cx}" cy="100" rx="7" ry="11" fill="#8fd0b2" />
      `;
    } else if (crop.id === "fraisier") {
      plantArtwork = `
        <!-- Fanned dark fibrous strawberry roots -->
        <g stroke="#b89872" stroke-width="2" fill="none" stroke-linecap="round">
          <path d="M ${cx - 6} 188 Q ${cx - 28} 214 ${cx - 38} 248" />
          <path d="M ${cx - 3} 189 Q ${cx - 16} 220 ${cx - 18} 252" />
          <path d="M ${cx} 190 Q ${cx} 224 ${cx + 1} 254" />
          <path d="M ${cx + 3} 189 Q ${cx + 16} 220 ${cx + 20} 251" />
          <path d="M ${cx + 6} 188 Q ${cx + 28} 214 ${cx + 38} 248" />
        </g>
        <!-- Petioles & trifoliate leaves -->
        <g stroke="#4b8440" stroke-width="2.6" fill="none" stroke-linecap="round">
          <path d="M ${cx - 4} 174 Q ${cx - 26} 146 ${cx - 42} 122" />
          <path d="M ${cx} 172 Q ${cx} 136 ${cx} 102" />
          <path d="M ${cx + 4} 174 Q ${cx + 26} 146 ${cx + 42} 122" />
        </g>
        <!-- Left trifoliate leaf -->
        <ellipse cx="${cx - 46}" cy="116" rx="13" ry="9" transform="rotate(-35 ${cx - 46} 116)" fill="#3b7a38" />
        <ellipse cx="${cx - 56}" cy="127" rx="11" ry="7" transform="rotate(-15 ${cx - 56} 127)" fill="#4c8c46" />
        <ellipse cx="${cx - 34}" cy="126" rx="11" ry="7" transform="rotate(15 ${cx - 34} 126)" fill="#4c8c46" />
        <!-- Center trifoliate leaf -->
        <ellipse cx="${cx}" cy="92" rx="12" ry="15" fill="#3b7a38" />
        <ellipse cx="${cx - 14}" cy="104" rx="11" ry="8" transform="rotate(-25 ${cx - 14} 104)" fill="#4c8c46" />
        <ellipse cx="${cx + 14}" cy="104" rx="11" ry="8" transform="rotate(25 ${cx + 14} 104)" fill="#4c8c46" />
        <!-- Right trifoliate leaf -->
        <ellipse cx="${cx + 46}" cy="116" rx="13" ry="9" transform="rotate(35 ${cx + 46} 116)" fill="#3b7a38" />
        <ellipse cx="${cx + 56}" cy="127" rx="11" ry="7" transform="rotate(15 ${cx + 56} 127)" fill="#4c8c46" />
        <ellipse cx="${cx + 34}" cy="126" rx="11" ry="7" transform="rotate(-15 ${cx + 34} 126)" fill="#4c8c46" />
        <!-- Central crown / heart bud (key landmark at y=178!) -->
        <path d="M ${cx - 12} 188 Q ${cx - 11} 172 ${cx} 166 Q ${cx + 11} 172 ${cx + 12} 188 Z" fill="#8b5a3c" stroke="#c78a5d" stroke-width="1.3" />
        <path d="M ${cx - 4} 176 Q ${cx} 164 ${cx + 4} 176 Z" fill="#8cc468" />
      `;
    }

    const calloutSvg = crop.callouts
      .map(
        (pt) => `
        <g>
          <line x1="${cx + 54}" y1="${pt.y}" x2="232" y2="${pt.y}" stroke="var(--rule-strong)" stroke-width="1" stroke-dasharray="2 2" />
          <circle cx="232" cy="${pt.y}" r="2.2" fill="var(--ink-muted)" />
          <text x="238" y="${pt.y + 3.5}" font-size="10.5" fill="var(--ink-soft)" font-weight="600">${escapeHtml(pt.label)}</text>
        </g>`
      )
      .join("");

    // Translucent soil cross-section so buried roots/stem remain visible!
    const soilHeight = 290 - soilY;
    return `
      <svg viewBox="0 0 360 290" width="100%" role="img" aria-label="Coupe de plantation pour ${escapeHtml(crop.name)} au niveau ${level}" style="display:block;border-radius:var(--radius-md);border:1px solid var(--rule-strong);background:var(--paper);">
        <!-- Subtle sky/air backdrop -->
        <rect x="0" y="0" width="360" height="${soilY}" fill="var(--paper-warm)" opacity="0.55" />
        <text x="12" y="20" font-size="10" font-weight="700" letter-spacing="0.06em" fill="var(--ink-muted)">AIR &amp; LUMIÈRE</text>

        <!-- Soil backdrop behind plant -->
        <rect x="0" y="${soilY}" width="360" height="${soilHeight}" fill="#6e4b30" opacity="0.22" />

        <!-- Botanical plant -->
        ${plantArtwork}

        <!-- Translucent foreground soil cutaway -->
        <rect x="0" y="${soilY}" width="222" height="${soilHeight}" fill="#5c3c24" opacity="0.56" />
        <!-- Humus speckles & tiny pebbles inside cutaway -->
        <g fill="#3a2313" opacity="0.45">
          <circle cx="26" cy="${Math.min(278, soilY + 18)}" r="2" />
          <circle cx="62" cy="${Math.min(275, soilY + 34)}" r="2.5" />
          <circle cx="195" cy="${Math.min(274, soilY + 22)}" r="2" />
          <circle cx="44" cy="${Math.min(282, soilY + 54)}" r="1.8" />
          <circle cx="186" cy="${Math.min(280, soilY + 48)}" r="2.6" />
          <circle cx="94" cy="${Math.min(283, soilY + 62)}" r="1.8" />
        </g>

        <!-- Moving soil surface line -->
        <line x1="0" y1="${soilY}" x2="225" y2="${soilY}" stroke="${lineColor}" stroke-width="3.2" />
        <line x1="225" y1="${soilY}" x2="354" y2="${soilY}" stroke="${lineColor}" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.7" />
        <rect x="8" y="${soilY - 22}" width="92" height="18" rx="9" fill="${lineColor}" />
        <text x="54" y="${soilY - 9.5}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">Niveau du sol</text>

        <text x="12" y="279" font-size="10" font-weight="700" letter-spacing="0.06em" fill="#f5eadc" opacity="0.9">TERRE / SOL</text>

        <!-- Anatomical callouts on right side -->
        ${calloutSvg}
      </svg>
    `;
  }

  function render() {
    const crop = CROPS[activeIdx];
    const level = levels[crop.id];
    const fb = feedbackByCrop[crop.id] || null;
    const solvedCount = solved.size;

    const tabsHtml = CROPS.map((c, i) => {
      const isActive = i === activeIdx;
      const isSolved = solved.has(c.id);
      return `
        <button
          type="button"
          class="preset-btn ${isActive ? "is-active" : ""}"
          data-tab="${i}"
          aria-pressed="${isActive ? "true" : "false"}"
        >
          ${isSolved ? "✓ " : ""}${escapeHtml(c.name)}
        </button>
      `;
    }).join("");

    // Stacked depth stops from 5 (top) down to 1 (bottom) matching soil surface movement
    const depthButtonsHtml = [5, 4, 3, 2, 1]
      .map((lv) => {
        const meta = LEVEL_META[lv];
        const active = lv === level;
        return `
          <button
            type="button"
            data-level="${lv}"
            style="
              text-align:left;
              padding:0.52rem 0.72rem;
              border-radius:var(--radius-sm);
              border:1.5px solid ${active ? "var(--forest)" : "var(--rule-strong)"};
              background:${active ? "var(--forest-tint)" : "var(--paper)"};
              color:${active ? "var(--forest-deep)" : "var(--ink)"};
              cursor:pointer;
              font-family:inherit;
              transition:all 0.14s ease;
              display:flex;
              justify-content:space-between;
              align-items:center;
              gap:0.5rem;
            "
            aria-pressed="${active ? "true" : "false"}"
          >
            <span>
              <strong style="display:block;font-size:0.88rem;">${lv}. ${escapeHtml(meta.short)}</strong>
              <small style="display:block;font-size:0.78rem;color:var(--ink-soft);">${escapeHtml(meta.desc)}</small>
            </span>
            <span style="font-weight:700;font-size:0.85rem;color:${active ? "var(--forest)" : "var(--ink-muted)"};">
              ${active ? "◀ Sol" : ""}
            </span>
          </button>
        `;
      })
      .join("");

    const nextUnsolvedIdx = CROPS.findIndex((c, idx) => idx !== activeIdx && !solved.has(c.id));

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier interactif • Chapitre 4.2</p>
          <h3>Atelier repiquage : à quelle hauteur enterrer la tige ?</h3>
        </div>
        <span class="lab-badge ${completed ? "is-done" : ""}" aria-live="polite">
          ${completed ? `✓ Maîtrisé (${solvedCount}/${CROPS.length})` : `${solvedCount} / ${CROPS.length} plantes réussies`}
        </span>
      </div>

      <div class="lab-tabs" role="tablist" aria-label="Choisir un légume à repiquer">
        ${tabsHtml}
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1.25rem;align-items:start;">
        <div>
          <div data-svg-slot>${renderPlantSvg(crop, level)}</div>
          <p style="margin:0.55rem 0 0;font-size:0.85rem;color:var(--ink-soft);">
            <strong>${escapeHtml(crop.name)}</strong> (${escapeHtml(crop.badge)}) — ${escapeHtml(crop.hint)}
          </p>
        </div>

        <div style="display:flex;flex-direction:column;gap:0.5rem;">
          <label class="lab-field" style="margin-bottom:0.2rem;">
            <span>Régler la hauteur du sol : <strong data-level-val>Niveau ${level} / 5</strong></span>
            <input type="range" min="1" max="5" step="1" value="${level}" data-depth-range aria-label="Profondeur de repiquage de 1 trop haut à 5 très profond" />
          </label>
          <div data-depth-buttons style="display:flex;flex-direction:column;gap:0.5rem;">
            ${depthButtonsHtml}
          </div>
        </div>
      </div>

      <div data-feedback-slot>
      ${
        fb
          ? `<div class="lab-feedback ${fb.ok ? "is-ok" : "is-warn"}" role="status" aria-live="polite">
              <strong>${fb.ok ? "✓ Excellent repiquage !" : "✕ Ajustez la profondeur !"}</strong>
              ${escapeHtml(fb.msg)}
              ${
                fb.ok
                  ? `<div style="margin-top:0.35rem;font-size:0.86rem;color:var(--ink-soft);"><em>Repère à retenir : ${escapeHtml(crop.idealLabel)}</em></div>`
                  : ""
              }
            </div>`
          : ""
      }
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${solved.has(crop.id) ? "btn-completed" : "btn-primary"}" data-plant>
          ${solved.has(crop.id) ? "✓ Repiquage réussi — Re-tester" : `Planter ce légume (${escapeHtml(crop.name)}) !`}
        </button>
        ${
          fb && fb.ok && nextUnsolvedIdx !== -1
            ? `<button type="button" class="btn btn-secondary" data-next-crop="${nextUnsolvedIdx}">Légume suivant (${escapeHtml(CROPS[nextUnsolvedIdx].name)}) →</button>`
            : ""
        }
      </div>
    `;

    function syncDepthUI(newLevel) {
      const svgSlot = host.querySelector("[data-svg-slot]");
      if (svgSlot) svgSlot.innerHTML = renderPlantSvg(crop, newLevel);
      const lvlVal = host.querySelector("[data-level-val]");
      if (lvlVal) lvlVal.textContent = `Niveau ${newLevel} / 5`;
      const fbSlot = host.querySelector("[data-feedback-slot]");
      if (fbSlot) fbSlot.innerHTML = "";
      host.querySelectorAll("[data-level]").forEach((btn) => {
        const active = Number(btn.dataset.level) === newLevel;
        btn.setAttribute("aria-pressed", active ? "true" : "false");
        btn.style.borderColor = active ? "var(--forest)" : "var(--rule-strong)";
        btn.style.background = active ? "var(--forest-tint)" : "var(--paper)";
        btn.style.color = active ? "var(--forest-deep)" : "var(--ink)";
        const indicator = btn.lastElementChild;
        if (indicator) {
          indicator.textContent = active ? "◀ Sol" : "";
          indicator.style.color = active ? "var(--forest)" : "var(--ink-muted)";
        }
      });
    }

    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeIdx = Number(btn.dataset.tab);
        render();
      });
    });

    const rangeEl = host.querySelector("[data-depth-range]");
    if (rangeEl) {
      rangeEl.addEventListener("input", () => {
        const val = Number(rangeEl.value);
        levels[crop.id] = val;
        delete feedbackByCrop[crop.id];
        syncDepthUI(val);
      });
    }

    host.querySelectorAll("[data-level]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = Number(btn.dataset.level);
        levels[crop.id] = val;
        delete feedbackByCrop[crop.id];
        if (rangeEl) rangeEl.value = String(val);
        syncDepthUI(val);
      });
    });

    host.querySelector("[data-plant]")?.addEventListener("click", async () => {
      const chosen = levels[crop.id];
      const ok = chosen === crop.ideal;
      const msg = ok ? crop.okMsg : chosen < crop.ideal ? crop.shallowMsg : crop.deepMsg;
      feedbackByCrop[crop.id] = { ok, msg };
      if (ok) {
        solved.add(crop.id);
        if (solved.size >= MIN_SOLVED && !completed) {
          completed = true;
          await recordExerciseComplete(EXERCISE_ID, { solved: solved.size, total: CROPS.length });
        } else if (solved.size === CROPS.length) {
          await recordExerciseComplete(EXERCISE_ID, { solved: solved.size, total: CROPS.length });
        }
      }
      render();
    });

    host.querySelector("[data-next-crop]")?.addEventListener("click", (ev) => {
      activeIdx = Number(ev.currentTarget.dataset.nextCrop);
      render();
    });
  }

  render();
}
