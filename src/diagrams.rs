/// Returns hand-crafted, accessible French educational SVG diagrams embedded inside chapters.
pub fn render_svg(id: &str) -> Option<&'static str> {
    match id {
        "beche-vs-grelinette" => Some(BECHE_VS_GRELINETTE),
        "posture-dos" => Some(POSTURE_DOS),
        _ => None,
    }
}

const BECHE_VS_GRELINETTE: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-beche-title">
  <svg viewBox="0 0 820 390" role="img" aria-labelledby="svg-beche-title svg-beche-desc" class="edu-svg">
    <title id="svg-beche-title">Comparaison entre le bêchage qui retourne le sol et la grelinette qui l'aère</title>
    <desc id="svg-beche-desc">À gauche, le bêchage inverse les couches du sol, enfouit les micro-organismes aérobies et coupe les galeries de vers de terre. À droite, la grelinette soulève et fissure la terre sur place sans inverser les horizons.</desc>

    <!-- Background panels -->
    <rect x="10" y="10" width="385" height="370" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <rect x="425" y="10" width="385" height="370" rx="10" fill="#F7FAF4" stroke="#C7D7BE" stroke-width="1.5"/>

    <!-- Titles -->
    <text x="202" y="42" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#8C3B2B">Retournement (bêche / motoculteur)</text>
    <text x="617" y="42" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#2F5938">Aération douce (grelinette)</text>

    <!-- LEFT: Soil layers inverted -->
    <!-- Sky/air zone -->
    <rect x="34" y="66" width="337" height="58" rx="6" fill="#F3EFE6"/>
    <!-- Inverted subsoil brought to top -->
    <rect x="34" y="124" width="337" height="68" fill="#B5936F"/>
    <!-- Buried living humus layer trapped underneath -->
    <rect x="34" y="192" width="337" height="72" fill="#5A422E"/>
    <!-- Compacted plough pan (semelle de labour) -->
    <rect x="34" y="264" width="337" height="22" fill="#7D644B"/>
    <line x1="34" y1="264" x2="371" y2="264" stroke="#4D3A29" stroke-width="2" stroke-dasharray="6 4"/>
    <!-- Deep soil -->
    <rect x="34" y="286" width="337" height="38" rx="4" fill="#9E7E5C"/>

    <!-- Flipping arrow -->
    <text x="148" y="100" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12.5" font-weight="600" fill="#8C3B2B">Couches inversées</text>
    <path d="M 238 112 C 238 78, 294 78, 294 114" fill="none" stroke="#B54A35" stroke-width="2.8" stroke-linecap="round"/>
    <polygon points="294,122 287,110 301,110" fill="#B54A35"/>

    <!-- Left labels -->
    <text x="48" y="148" font-family="system-ui, sans-serif" font-size="12.5" font-weight="600" fill="#2E2118">Terre profonde ramenée en surface</text>
    <text x="48" y="166" font-family="system-ui, sans-serif" font-size="11.5" fill="#3D2D20">• Graines d'adventices réveillées par la lumière</text>
    <text x="48" y="182" font-family="system-ui, sans-serif" font-size="11.5" fill="#3D2D20">• Croûte de battance après la pluie</text>

    <text x="48" y="218" font-family="system-ui, sans-serif" font-size="12.5" font-weight="600" fill="#FAF5EB">Vie de surface enfouie sans oxygène</text>
    <text x="48" y="236" font-family="system-ui, sans-serif" font-size="11.5" fill="#EFE4D2">• Bactéries aérobies asphyxiées</text>
    <text x="48" y="252" font-family="system-ui, sans-serif" font-size="11.5" fill="#EFE4D2">• Mycélium et galeries de vers détruits</text>

    <text x="202" y="279" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#FAF5EB">Semelle compactée (l'eau stagne)</text>

    <!-- Left bottom summary -->
    <text x="202" y="346" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12.5" font-weight="600" fill="#8C3B2B">Sol fragilisé • Plus de désherbage • Effort intense</text>
    <text x="202" y="365" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#6E5D4F">La vie microbienne met des mois à se reconstituer</text>

    <!-- RIGHT: Preserved horizons with grelinette -->
    <!-- Mulch surface -->
    <rect x="449" y="66" width="337" height="58" rx="6" fill="#EFF4EA"/>
    <!-- Straw mulch band -->
    <rect x="449" y="112" width="337" height="12" fill="#D9B76C"/>
    <!-- Rich humus top horizon (0-10cm) -->
    <rect x="449" y="124" width="337" height="68" fill="#5A422E"/>
    <!-- Loamy middle horizon (10-25cm) -->
    <rect x="449" y="192" width="337" height="78" fill="#8A6B4D"/>
    <!-- Deep undisturbed horizon -->
    <rect x="449" y="270" width="337" height="54" rx="4" fill="#AE8E6C"/>

    <!-- Vertical fissures from grelinette tines -->
    <g stroke="#2F5938" stroke-width="2.5" stroke-linecap="round">
      <line x1="482" y1="84" x2="482" y2="252"/>
      <line x1="526" y1="84" x2="526" y2="252"/>
      <line x1="570" y1="84" x2="570" y2="252"/>
      <line x1="476" y1="84" x2="576" y2="84" stroke-width="4"/>
    </g>
    <!-- Air & water arrows down fissures -->
    <path d="M 504 92 L 504 110 M 500 105 L 504 111 L 508 105" fill="none" stroke="#3B7A8C" stroke-width="2" stroke-linecap="round"/>
    <path d="M 548 92 L 548 110 M 544 105 L 548 111 L 552 105" fill="none" stroke="#3B7A8C" stroke-width="2" stroke-linecap="round"/>
    <text x="684" y="96" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="#2F5938">Air &amp; eau pénètrent</text>
    <text x="684" y="110" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4C634E">en profondeur sans retourner</text>

    <!-- Intact earthworm tunnel -->
    <path d="M 766 128 C 760 170, 774 215, 764 298" fill="none" stroke="#E5B7A3" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M 766 128 C 760 170, 774 215, 764 298" fill="none" stroke="#C47762" stroke-width="2" stroke-dasharray="3 3"/>

    <!-- Right labels -->
    <text x="588" y="148" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="#FAF5EB">0–10 cm : vie aérobie</text>
    <text x="588" y="166" font-family="system-ui, sans-serif" font-size="11.2" fill="#EFE4D2">Humus, champignons</text>
    <text x="588" y="181" font-family="system-ui, sans-serif" font-size="11.2" fill="#EFE4D2">et bactéries restent en haut</text>

    <text x="588" y="218" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="#FAF5EB">10–25 cm : fissuré</text>
    <text x="588" y="236" font-family="system-ui, sans-serif" font-size="11.2" fill="#F2E9DB">Les racines descendent</text>
    <text x="588" y="251" font-family="system-ui, sans-serif" font-size="11.2" fill="#F2E9DB">sans obstacle</text>

    <text x="588" y="294" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2E2118">Galeries préservées</text>
    <text x="588" y="310" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">Drainage naturel intact</text>

    <!-- Right bottom summary -->
    <text x="617" y="346" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12.5" font-weight="600" fill="#2F5938">Sol structuré • Moins d'adventices • Dos préservé</text>
    <text x="617" y="365" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#4C634E">Chaque saison, la terre devient plus meuble naturellement</text>
  </svg>
  <figcaption>Schéma 1 — Pourquoi l'aération à la grelinette respecte les étages biologiques du sol vivant, contrairement au retournement classique.</figcaption>
</figure>"##;

const POSTURE_DOS: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-posture-title">
  <svg viewBox="0 0 820 340" role="img" aria-labelledby="svg-posture-title svg-posture-desc" class="edu-svg">
    <title id="svg-posture-title">Ergonomie au jardin : posture dos rond avec manche court contre posture dos droit avec manche long</title>
    <desc id="svg-posture-desc">À gauche, un outil au manche trop court oblige à courber les lombaires. À droite, un manche long adapté à la taille permet de garder le dos droit et d'utiliser le poids du corps.</desc>

    <!-- Panels -->
    <rect x="10" y="10" width="385" height="320" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <rect x="425" y="10" width="385" height="320" rx="10" fill="#F7FAF4" stroke="#C7D7BE" stroke-width="1.5"/>

    <text x="202" y="40" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#8C3B2B">À éviter : dos rond &amp; manche court</text>
    <text x="617" y="40" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#2F5938">Bon geste : dos droit &amp; poids du corps</text>

    <!-- Ground lines -->
    <rect x="34" y="256" width="337" height="18" rx="4" fill="#8A6B4D"/>
    <rect x="449" y="256" width="337" height="18" rx="4" fill="#6E533B"/>

    <!-- LEFT STICK FIGURE (bent back) -->
    <g stroke="#3A312A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <!-- Legs -->
      <line x1="115" y1="256" x2="122" y2="190"/>
      <line x1="145" y1="256" x2="132" y2="190"/>
      <!-- Curved spine -->
      <path d="M 127 190 Q 152 135, 206 144" stroke="#B54A35" stroke-width="5"/>
      <!-- Head -->
      <circle cx="222" cy="148" r="14" fill="#FAF7F0"/>
      <!-- Arms reaching down -->
      <line x1="185" y1="145" x2="215" y2="208"/>
      <!-- Short tool -->
      <line x1="205" y1="196" x2="255" y2="256" stroke="#8C6239" stroke-width="4"/>
      <line x1="248" y1="256" x2="266" y2="256" stroke="#555" stroke-width="5"/>
    </g>
    <!-- Pain indicator on lower back -->
    <circle cx="148" cy="158" r="14" fill="none" stroke="#B54A35" stroke-width="2" stroke-dasharray="3 3"/>
    <text x="148" y="128" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#8C3B2B">Lombaires en tension</text>

    <text x="202" y="298" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#5A4A3E">Force concentrée dans le bas du dos</text>
    <text x="202" y="316" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#7D6B5D">Fatigue rapide après 15 minutes de travail</text>

    <!-- RIGHT STICK FIGURE (upright with broadfork/long handle) -->
    <g stroke="#2B3A2E" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <!-- Legs (one foot stepping on bar) -->
      <line x1="548" y1="256" x2="558" y2="188"/>
      <line x1="585" y1="234" x2="564" y2="188"/>
      <!-- Straight spine -->
      <line x1="561" y1="188" x2="564" y2="118" stroke="#2F5938" stroke-width="5"/>
      <!-- Head -->
      <circle cx="565" cy="100" r="14" fill="#FAF7F0"/>
      <!-- Arms forward at chest/shoulder height -->
      <line x1="564" y1="130" x2="612" y2="132"/>
      <!-- Tall tool handle -->
      <line x1="612" y1="108" x2="612" y2="236" stroke="#8C6239" stroke-width="4.5"/>
      <!-- Footbar & tines -->
      <line x1="582" y1="236" x2="626" y2="236" stroke="#4A5550" stroke-width="5"/>
      <line x1="596" y1="236" x2="596" y2="268" stroke="#4A5550" stroke-width="3"/>
      <line x1="612" y1="236" x2="612" y2="268" stroke="#4A5550" stroke-width="3"/>
      <line x1="624" y1="236" x2="624" y2="268" stroke="#4A5550" stroke-width="3"/>
    </g>

    <!-- Downward weight arrow + leverage arc -->
    <path d="M 642 126 L 642 170 M 636 162 L 642 172 L 648 162" fill="none" stroke="#2F5938" stroke-width="2.2" stroke-linecap="round"/>
    <text x="712" y="136" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2F5938">1. Poids du corps</text>
    <text x="712" y="152" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4C634E">pour enfoncer les dents</text>

    <text x="712" y="196" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2F5938">2. Bras en levier</text>
    <text x="712" y="212" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4C634E">en reculant d'un pas</text>

    <text x="540" y="154" text-anchor="end" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2F5938">Colonne droite</text>

    <text x="617" y="298" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#2F5938">Manche à hauteur d'épaule / menton</text>
    <text x="617" y="316" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#4C634E">On travaille en reculant sans jamais piétiner la planche</text>
  </svg>
  <figcaption>Schéma 2 — Règle d'or de l'ergonomie manuelle : adapter la longueur du manche à sa taille et utiliser le poids du corps plutôt que les lombaires.</figcaption>
</figure>"##;
