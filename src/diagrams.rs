/// Returns hand-crafted, accessible French educational SVG diagrams embedded inside chapters.
pub fn render_svg(id: &str) -> Option<&'static str> {
    match id {
        "beche-vs-grelinette" => Some(BECHE_VS_GRELINETTE),
        "posture-dos" => Some(POSTURE_DOS),
        "complexe-argilo-humique" => Some(COMPLEXE_ARGILO_HUMIQUE),
        "photosynthese-seve" => Some(PHOTOSYNTHESE_SEVE),
        "graine-coupe" => Some(GRAINE_COUPE),
        "haie-brise-vent" => Some(HAIE_BRISE_VENT),
        "occultation-chronologie" => Some(OCCULTATION_CHRONOLOGIE),
        "profondeur-semis-echelle" => Some(PROFONDEUR_SEMIS_ECHELLE),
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

const COMPLEXE_ARGILO_HUMIQUE: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-cah-title">
  <svg viewBox="0 0 820 350" role="img" aria-labelledby="svg-cah-title svg-cah-desc" class="edu-svg">
    <title id="svg-cah-title">Le complexe argilo-humique : le garde-manger magnétique du sol vivant</title>
    <desc id="svg-cah-desc">Les feuillets d'argile et l'humus, tous deux chargés négativement, sont reliés par des ponts de calcium (Ca2+). Ensemble ils retiennent les ions minéraux positifs (K+, Mg2+, NH4+) que les poils absorbants des racines peuvent ensuite prélever.</desc>

    <rect x="8" y="8" width="804" height="334" rx="12" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#25201A">Le complexe argilo-humique (CAH) : le « garde-manger » du sol</text>
    <text x="410" y="58" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#6E6254">Comment argile et humus s'associent comme des aimants pour retenir les minéraux malgré la pluie</text>

    <!-- Clay sheets (left) -->
    <g>
      <rect x="44" y="108" width="196" height="24" rx="5" fill="#B66A48" stroke="#7A3F25" stroke-width="1.5"/>
      <rect x="44" y="142" width="196" height="24" rx="5" fill="#A65A3A" stroke="#7A3F25" stroke-width="1.5"/>
      <rect x="44" y="176" width="196" height="24" rx="5" fill="#B66A48" stroke="#7A3F25" stroke-width="1.5"/>
      <text x="142" y="124" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#FFFDF8">Feuillet d'argile ( − )</text>
      <text x="142" y="158" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#FFFDF8">Feuillet d'argile ( − )</text>
      <text x="142" y="192" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#FFFDF8">Feuillet d'argile ( − )</text>
      <text x="142" y="222" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#6E5544">Chargé négativement (−)</text>
    </g>

    <!-- Calcium bridge -->
    <g>
      <line x1="242" y1="154" x2="314" y2="154" stroke="#8C7A65" stroke-width="2.5" stroke-dasharray="4 3"/>
      <circle cx="278" cy="154" r="24" fill="#EFE6D2" stroke="#9C7A3C" stroke-width="2"/>
      <text x="278" y="158" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#6E4E12">Ca²⁺</text>
      <text x="278" y="214" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#6E4E12">Pont calcium</text>
      <text x="278" y="229" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="#7D6B5D">(« colle » naturelle)</text>
    </g>

    <!-- Humus organic cloud (center) -->
    <g>
      <ellipse cx="426" cy="154" rx="108" ry="62" fill="#4E3A28" stroke="#2F2116" stroke-width="1.8"/>
      <text x="426" y="144" text-anchor="middle" font-family="Georgia, serif" font-size="16" font-weight="700" fill="#FAF5EB">Humus ( − )</text>
      <text x="426" y="164" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#E8DCC8">Compost, feuilles et racines</text>
      <text x="426" y="180" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#E8DCC8">transformés par la vie du sol</text>
    </g>

    <!-- Held mineral cations around humus -->
    <g font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" text-anchor="middle">
      <circle cx="372" cy="88" r="20" fill="#EBF2E9" stroke="#2F5938" stroke-width="1.8"/>
      <text x="372" y="92" fill="#214128">NH₄⁺</text>

      <circle cx="432" cy="82" r="20" fill="#FBF5E6" stroke="#B5842C" stroke-width="1.8"/>
      <text x="432" y="86" fill="#7A5410">K⁺</text>

      <circle cx="490" cy="92" r="20" fill="#E8F1F5" stroke="#366E82" stroke-width="1.8"/>
      <text x="490" y="96" fill="#234F60">Mg²⁺</text>

      <circle cx="426" cy="236" r="20" fill="#FBF0EC" stroke="#A6492E" stroke-width="1.8"/>
      <text x="426" y="240" fill="#7C2E19">Fe²⁺</text>
    </g>

    <!-- Root hair exchanging ions (right) -->
    <g>
      <path d="M 785 112 C 720 112, 680 128, 635 144 L 560 144 C 546 144, 546 164, 560 164 L 635 164 C 680 180, 720 194, 785 194 Z"
            fill="#F4EBD7" stroke="#8C7355" stroke-width="1.8"/>
      <text x="690" y="148" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#3A2D20">Poil absorbant</text>
      <text x="690" y="166" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#5C4D3D">d'une racine</text>

      <!-- Exchange arrows -->
      <path d="M 526 136 L 552 136 M 546 131 L 553 136 L 546 141" fill="none" stroke="#2F5938" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M 552 172 L 526 172 M 532 167 L 525 172 L 532 177" fill="none" stroke="#A6492E" stroke-width="2.2" stroke-linecap="round"/>
      <text x="665" y="102" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#2F5938">La racine puise K⁺, Mg²⁺, NH₄⁺</text>
      <text x="665" y="218" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#8C3B2B">en échange d'ions H⁺</text>
    </g>

    <!-- Legend strip at bottom -->
    <rect x="26" y="274" width="768" height="52" rx="8" fill="#F2ECE0"/>
    <text x="410" y="296" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#25201A">NH₄⁺ : Azote (feuilles)  •  K⁺ : Potassium (fruits &amp; résistance)  •  Mg²⁺ : Magnésium (chlorophylle)  •  Fe²⁺ : Fer (oligo-élément)</text>
    <text x="410" y="315" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#594F44">Sans humus, la pluie lessive ces minéraux en profondeur ; avec du compost, le sol les stocke et les libère à la demande.</text>
  </svg>
  <figcaption>Schéma 2 — Le complexe argilo-humique retient les éléments minéraux nutritifs à la portée des racines tout en formant des grumeaux aérés.</figcaption>
</figure>"##;

const PHOTOSYNTHESE_SEVE: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-photo-title">
  <svg viewBox="0 0 820 430" role="img" aria-labelledby="svg-photo-title svg-photo-desc" class="edu-svg">
    <title id="svg-photo-title">Comment pousse une plante : photosynthèse, sève brute et sève élaborée</title>
    <desc id="svg-photo-desc">Les racines absorbent eau et minéraux qui montent en sève brute jusqu'aux feuilles. Grâce à la lumière du soleil et au CO2 de l'air, la photosynthèse fabrique des sucres qui redescendent en sève élaborée pour bâtir toute la plante.</desc>

    <!-- Frame -->
    <rect x="8" y="8" width="804" height="414" rx="12" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#25201A">Le moteur d'une plante : photosynthèse &amp; double circulation de sève</text>

    <!-- Sky & Soil zones -->
    <rect x="28" y="54" width="764" height="226" rx="8" fill="#F4F8F2"/>
    <rect x="28" y="280" width="764" height="122" rx="8" fill="#6C523B"/>
    <rect x="28" y="276" width="764" height="8" fill="#D5B46A"/>

    <!-- Sun -->
    <circle cx="96" cy="108" r="28" fill="#F2C85B" stroke="#C89328" stroke-width="2"/>
    <g stroke="#D9A332" stroke-width="2.4" stroke-linecap="round">
      <line x1="96" y1="68" x2="96" y2="75"/>
      <line x1="96" y1="141" x2="96" y2="148"/>
      <line x1="56" y1="108" x2="63" y2="108"/>
      <line x1="129" y1="108" x2="136" y2="108"/>
      <line x1="120" y1="130" x2="290" y2="165" stroke-dasharray="5 5"/>
    </g>
    <text x="96" y="164" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#8A6112">Énergie lumineuse</text>

    <!-- Plant stem -->
    <path d="M 410 280 L 410 118" stroke="#3D7344" stroke-width="12" stroke-linecap="round"/>

    <!-- Left & Right leaves -->
    <path d="M 405 186 C 350 156, 298 158, 286 184 C 310 212, 362 214, 405 186 Z" fill="#639A58" stroke="#2F5938" stroke-width="2"/>
    <path d="M 415 156 C 470 124, 526 126, 540 154 C 514 182, 462 184, 415 156 Z" fill="#6CA361" stroke="#2F5938" stroke-width="2"/>
    <path d="M 408 122 C 384 88, 398 70, 412 72 C 430 74, 436 96, 412 122 Z" fill="#77AE6B" stroke="#2F5938" stroke-width="2"/>

    <!-- Roots -->
    <g stroke="#EFE1C6" stroke-width="3" fill="none" stroke-linecap="round">
      <path d="M 410 282 L 410 368"/>
      <path d="M 410 302 C 374 316, 344 334, 318 358"/>
      <path d="M 410 310 C 446 322, 478 340, 504 364"/>
      <path d="M 410 334 C 386 350, 368 366, 354 382"/>
      <path d="M 410 340 C 434 354, 452 370, 468 384"/>
    </g>

    <!-- Sève brute (UP arrow, left of stem) -->
    <path d="M 382 325 L 382 198" fill="none" stroke="#2C6E8A" stroke-width="3.5" stroke-linecap="round"/>
    <polygon points="382,190 375,203 389,203" fill="#2C6E8A"/>

    <!-- Sève élaborée (DOWN arrow, right of stem) -->
    <path d="M 438 178 L 438 320" fill="none" stroke="#C87D28" stroke-width="3.5" stroke-linecap="round"/>
    <polygon points="438,328 431,315 445,315" fill="#C87D28"/>

    <!-- Callout boxes: Left (CO2 + Sève brute) -->
    <rect x="46" y="188" width="218" height="72" rx="8" fill="#FFFDF8" stroke="#B7D2DF" stroke-width="1.5"/>
    <text x="155" y="210" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12.5" font-weight="700" fill="#23576E">1. Sève brute (xylème ↑)</text>
    <text x="155" y="229" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#445660">Eau + minéraux dissous (N, P, K…)</text>
    <text x="155" y="246" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#445660">puisés par les poils absorbants</text>

    <!-- Callout box: Top Right (Photosynthèse) -->
    <rect x="548" y="72" width="232" height="92" rx="8" fill="#FFFDF8" stroke="#B8D4B2" stroke-width="1.5"/>
    <text x="664" y="94" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12.5" font-weight="700" fill="#214128">2. Photosynthèse (feuilles)</text>
    <text x="664" y="114" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#3B4D3E">CO₂ de l'air + Eau + Soleil</text>
    <text x="664" y="132" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#2F5938">→ Sucres (glucose) + O₂</text>
    <text x="664" y="151" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.4" fill="#596A5C">90 % de la matière sèche vient de l'air !</text>

    <!-- Callout box: Bottom Right (Sève élaborée) -->
    <rect x="556" y="184" width="220" height="76" rx="8" fill="#FFFDF8" stroke="#E5C896" stroke-width="1.5"/>
    <text x="666" y="206" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12.5" font-weight="700" fill="#8F5512">3. Sève élaborée (phloème ↓)</text>
    <text x="666" y="225" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#5C4934">Redistribue les sucres aux tiges,</text>
    <text x="666" y="242" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#5C4934">fruits, racines et mycorhizes</text>

    <!-- Soil labels -->
    <text x="155" y="324" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#FAF5EB">Sol vivant &amp; humide</text>
    <text x="155" y="344" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#E9DCC8">Eau + ions minéraux (N, P, K, Ca, Mg)</text>
    <text x="155" y="362" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#E9DCC8">+ oxygène pour la respiration racinaire</text>

    <text x="666" y="324" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#FAF5EB">Échange souterrain</text>
    <text x="666" y="344" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#E9DCC8">La plante cède jusqu'à 20 % de ses</text>
    <text x="666" y="362" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#E9DCC8">sucres aux champignons et bactéries</text>
  </svg>
  <figcaption>Schéma 3 — La plante construit l'essentiel de son corps avec le carbone du CO₂ de l'air et l'eau du sol, en utilisant les minéraux comme outils chimiques indispensables.</figcaption>
</figure>"##;

const GRAINE_COUPE: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-graine-title">
  <svg viewBox="0 0 820 330" role="img" aria-labelledby="svg-graine-title svg-graine-desc" class="edu-svg">
    <title id="svg-graine-title">Anatomie interne d'une graine de haricot</title>
    <desc id="svg-graine-desc">Coupe d'une graine montrant le tégument protecteur à l'extérieur, le cotylédon rempli de réserves nutritives, et l'embryon complet composé de la gemmule, de la tigelle et de la radicule près du micropyle.</desc>

    <rect x="8" y="8" width="804" height="314" rx="12" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#25201A">Dans le secret d'une graine : une plante miniature + son sac à dos</text>

    <!-- Outer seed coat (tégument) -->
    <path d="M 355 78 C 460 72, 515 130, 502 206 C 490 272, 405 294, 342 266 C 296 246, 294 202, 316 176 C 328 162, 324 142, 310 128 C 296 108, 314 80, 355 78 Z"
          fill="#9E623C" stroke="#5A341C" stroke-width="2.5"/>

    <!-- Inner cotyledon (réserves nutritives) -->
    <path d="M 358 90 C 448 86, 498 136, 488 202 C 478 258, 404 278, 348 254 C 312 238, 310 202, 328 180 C 340 164, 336 140, 324 126 C 314 112, 326 92, 358 90 Z"
          fill="#F5E9CB" stroke="#C7AD7B" stroke-width="1.8"/>

    <!-- Embryo inside left curve -->
    <!-- Gemmule (tiny folded leaves) -->
    <path d="M 354 146 C 368 128, 392 126, 402 140 C 388 152, 370 156, 354 146 Z" fill="#639A58" stroke="#2F5938" stroke-width="1.8"/>
    <path d="M 358 152 C 378 144, 398 150, 406 164 C 388 170, 370 166, 358 152 Z" fill="#77AE6B" stroke="#2F5938" stroke-width="1.8"/>
    <!-- Tigelle (embryonic stem) -->
    <path d="M 354 148 C 344 162, 342 178, 348 192" fill="none" stroke="#4F8348" stroke-width="7" stroke-linecap="round"/>
    <!-- Radicule (embryonic root) -->
    <path d="M 348 192 C 350 210, 340 226, 328 234" fill="none" stroke="#DFC896" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M 348 192 C 350 210, 340 226, 328 234" fill="none" stroke="#8C734B" stroke-width="1.4" stroke-linecap="round"/>

    <!-- Micropyle dot -->
    <circle cx="315" cy="182" r="4.5" fill="#2C6E8A"/>

    <!-- Left callouts -->
    <g font-family="system-ui, sans-serif">
      <!-- Tégument -->
      <line x1="258" y1="100" x2="316" y2="100" stroke="#7A5238" stroke-width="1.5"/>
      <text x="248" y="96" text-anchor="end" font-size="13" font-weight="700" fill="#7A3F25">Tégument</text>
      <text x="248" y="113" text-anchor="end" font-size="11.2" fill="#5C4E42">Coque protectrice contre le sec</text>
      <text x="248" y="128" text-anchor="end" font-size="11.2" fill="#5C4E42">et les moisissures</text>

      <!-- Micropyle -->
      <line x1="258" y1="182" x2="309" y2="182" stroke="#2C6E8A" stroke-width="1.5"/>
      <text x="248" y="178" text-anchor="end" font-size="13" font-weight="700" fill="#23576E">Micropyle</text>
      <text x="248" y="195" text-anchor="end" font-size="11.2" fill="#5C4E42">Porte d'entrée de l'eau</text>
      <text x="248" y="210" text-anchor="end" font-size="11.2" fill="#5C4E42">qui déclenche la germination</text>

      <!-- Radicule -->
      <line x1="258" y1="242" x2="326" y2="232" stroke="#8C734B" stroke-width="1.5"/>
      <text x="248" y="244" text-anchor="end" font-size="13" font-weight="700" fill="#6E5532">Radicule</text>
      <text x="248" y="261" text-anchor="end" font-size="11.2" fill="#5C4E42">Sort toujours en premier vers</text>
      <text x="248" y="276" text-anchor="end" font-size="11.2" fill="#5C4E42">le bas pour ancrer la plante</text>
    </g>

    <!-- Right callouts -->
    <g font-family="system-ui, sans-serif">
      <!-- Gemmule -->
      <line x1="406" y1="138" x2="554" y2="104" stroke="#2F5938" stroke-width="1.5"/>
      <text x="564" y="102" text-anchor="start" font-size="13" font-weight="700" fill="#214128">Gemmule</text>
      <text x="564" y="119" text-anchor="start" font-size="11.2" fill="#5C4E42">Déjà 2 vraies feuilles miniatures</text>
      <text x="564" y="134" text-anchor="start" font-size="11.2" fill="#5C4E42">pliées, prêtes à capter la lumière</text>

      <!-- Tigelle -->
      <line x1="354" y1="176" x2="554" y2="176" stroke="#4F8348" stroke-width="1.5"/>
      <text x="564" y="174" text-anchor="start" font-size="13" font-weight="700" fill="#2F5938">Tigelle</text>
      <text x="564" y="191" text-anchor="start" font-size="11.2" fill="#5C4E42">Future tige qui soulève le germe</text>
      <text x="564" y="206" text-anchor="start" font-size="11.2" fill="#5C4E42">à travers la terre</text>

      <!-- Cotylédon -->
      <line x1="464" y1="234" x2="554" y2="246" stroke="#A6823B" stroke-width="1.5"/>
      <text x="564" y="244" text-anchor="start" font-size="13" font-weight="700" fill="#8A6112">Cotylédons (réserves)</text>
      <text x="564" y="261" text-anchor="start" font-size="11.2" fill="#5C4E42">Amidon, protéines et lipides :</text>
      <text x="564" y="276" text-anchor="start" font-size="11.2" fill="#5C4E42">nourrissent le plant avant le soleil</text>
    </g>
  </svg>
  <figcaption>Schéma 4 — Une graine n'est pas inerte : c'est un embryon en vie ralentie accompagné de son propre stock de nourriture. C'est pourquoi une petite graine (laitue) ne peut jamais être enfouie profondément.</figcaption>
</figure>"##;

const HAIE_BRISE_VENT: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-vent-title">
  <svg viewBox="0 0 820 350" role="img" aria-labelledby="svg-vent-title svg-vent-desc" class="edu-svg">
    <title id="svg-vent-title">Aérodynamique au jardin : mur plein contre haie brise-vent perméable</title>
    <desc id="svg-vent-desc">Un mur plein dévie brutalement le vent vers le haut et crée des tourbillons violents juste derrière lui. Une haie vive perméable laisse passer environ la moitié de l'air en le freinant, protégeant les cultures sur dix fois sa hauteur.</desc>

    <!-- Top panel: Solid wall -->
    <rect x="10" y="10" width="800" height="156" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="28" y="36" font-family="Georgia, serif" font-size="15.5" font-weight="700" fill="#8C3B2B">Mur plein ou palissade étanche : zone de tourbillons</text>
    <rect x="28" y="128" width="764" height="14" rx="3" fill="#8A6B4D"/>
    <!-- Wall -->
    <rect x="220" y="66" width="18" height="62" fill="#A89B87" stroke="#5E5448" stroke-width="1.6"/>
    <!-- Incoming wind -->
    <g stroke="#3B7A8C" stroke-width="2.2" fill="none" stroke-linecap="round">
      <path d="M 48 84 L 195 84"/>
      <path d="M 48 106 L 195 106"/>
      <!-- Deflected violently over wall & curling down -->
      <path d="M 195 84 C 218 50, 260 44, 330 68 C 365 82, 385 112, 435 116 L 760 116"/>
      <path d="M 195 106 C 215 62, 245 58, 290 88 C 312 104, 286 122, 268 112 C 254 104, 266 90, 282 96" stroke="#B54A35" stroke-dasharray="4 3"/>
    </g>
    <text x="120" y="74" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2B5E6E">Vent dominant →</text>
    <text x="295" y="124" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#8C3B2B">Tourbillons rabattants</text>
    <text x="610" y="92" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#6E5D4F">Protection courte (~3 × hauteur du mur)</text>

    <!-- Bottom panel: Permeable living hedge -->
    <rect x="10" y="182" width="800" height="158" rx="10" fill="#F7FAF4" stroke="#C7D7BE" stroke-width="1.5"/>
    <text x="28" y="208" font-family="Georgia, serif" font-size="15.5" font-weight="700" fill="#2F5938">Haie vive perméable (~50 %) : freinage doux &amp; abri long</text>
    <rect x="28" y="302" width="764" height="14" rx="3" fill="#6E533B"/>
    <!-- Hedge -->
    <ellipse cx="229" cy="264" rx="22" ry="38" fill="#6CA361" stroke="#2F5938" stroke-width="1.8"/>
    <circle cx="220" cy="248" r="14" fill="#7CB270" opacity="0.7"/>
    <circle cx="238" cy="262" r="13" fill="#5D9252" opacity="0.7"/>
    <!-- Smooth filtered wind -->
    <g stroke="#3B7A8C" stroke-width="2.2" fill="none" stroke-linecap="round">
      <path d="M 48 256 L 196 256"/>
      <path d="M 48 278 L 196 278"/>
      <!-- Filtered gentle air passing through -->
      <path d="M 200 256 C 240 236, 360 234, 760 252" stroke-width="1.8" opacity="0.75"/>
      <path d="M 255 278 L 760 278" stroke-dasharray="6 5" stroke-width="1.6" opacity="0.7"/>
    </g>
    <!-- Sheltered zone highlight -->
    <rect x="266" y="284" width="516" height="16" rx="4" fill="#DCEBD7"/>
    <text x="524" y="296" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.6" font-weight="700" fill="#214128">Zone abritée calme : 10 à 12 × la hauteur H (moins d'évaporation, auxiliaires)</text>
    <text x="120" y="246" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2B5E6E">Vent dominant →</text>
    <text x="229" y="330" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#2F5938">Hauteur H</text>
  </svg>
  <figcaption>Schéma 5 — Pourquoi une haie arbustive mélangée protège beaucoup mieux et plus loin qu'un mur plein, tout en hébergeant oiseaux et insectes auxiliaires.</figcaption>
</figure>"##;

const OCCULTATION_CHRONOLOGIE: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-occ-title">
  <svg viewBox="0 0 820 265" role="img" aria-labelledby="svg-occ-title svg-occ-desc" class="edu-svg">
    <title id="svg-occ-title">Transformer une pelouse en planche permanente en 4 étapes sans motoculteur</title>
    <desc id="svg-occ-desc">Étape 1 : tonte rase et arrosage. Étape 2 : occultation opaque pendant 6 à 12 semaines. Étape 3 : retrait ou décomposition, apport de compost mûr et grelinette. Étape 4 : planche permanente de 80 cm prête à semer.</desc>

    <rect x="8" y="8" width="804" height="249" rx="12" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="36" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#25201A">D'une pelouse à une planche cultivable sans moteur (chronologie)</text>

    <!-- Step 1 -->
    <g transform="translate(24,56)">
      <rect width="176" height="178" rx="9" fill="#FFFDF8" stroke="#DFD5C3" stroke-width="1.4"/>
      <circle cx="24" cy="24" r="13" fill="#2F5938"/>
      <text x="24" y="28" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#fff">1</text>
      <text x="46" y="28" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#25201A">Tonte &amp; eau</text>
      <!-- Visual -->
      <rect x="16" y="88" width="144" height="28" rx="4" fill="#7D6248"/>
      <path d="M 24 88 L 28 74 L 34 88 M 48 88 L 52 72 L 58 88 M 82 88 L 86 76 L 92 88 M 118 88 L 122 73 L 128 88" stroke="#5A8F4E" stroke-width="2.2" fill="none"/>
      <text x="88" y="138" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#4E453B">Couper l'herbe très ras</text>
      <text x="88" y="154" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#4E453B">puis bien arroser le sol</text>
    </g>

    <!-- Arrow 1->2 -->
    <path d="M 205 144 L 219 144 M 214 139 L 220 144 L 214 149" fill="none" stroke="#9C8D78" stroke-width="2" stroke-linecap="round"/>

    <!-- Step 2 -->
    <g transform="translate(224,56)">
      <rect width="176" height="178" rx="9" fill="#FFFDF8" stroke="#DFD5C3" stroke-width="1.4"/>
      <circle cx="24" cy="24" r="13" fill="#2F5938"/>
      <text x="24" y="28" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#fff">2</text>
      <text x="46" y="28" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#25201A">Occultation</text>
      <!-- Visual -->
      <rect x="16" y="88" width="144" height="28" rx="4" fill="#634B35"/>
      <rect x="14" y="76" width="148" height="12" rx="3" fill="#C49A62" stroke="#8A6434" stroke-width="1.4"/>
      <rect x="20" y="68" width="136" height="8" rx="2" fill="#E3C67D"/>
      <text x="88" y="138" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#4E453B">Carton brun + paille</text>
      <text x="88" y="154" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#4E453B">(ou bâche) 6 à 12 sem.</text>
    </g>

    <!-- Arrow 2->3 -->
    <path d="M 405 144 L 419 144 M 414 139 L 420 144 L 414 149" fill="none" stroke="#9C8D78" stroke-width="2" stroke-linecap="round"/>

    <!-- Step 3 -->
    <g transform="translate(424,56)">
      <rect width="176" height="178" rx="9" fill="#FFFDF8" stroke="#DFD5C3" stroke-width="1.4"/>
      <circle cx="24" cy="24" r="13" fill="#2F5938"/>
      <text x="24" y="28" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#fff">3</text>
      <text x="46" y="28" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#25201A">Compost &amp; air</text>
      <!-- Visual -->
      <rect x="16" y="88" width="144" height="28" rx="4" fill="#6E533B"/>
      <rect x="16" y="76" width="144" height="12" rx="3" fill="#3F2E1E"/>
      <g stroke="#2F5938" stroke-width="2" stroke-linecap="round">
        <line x1="60" y1="62" x2="60" y2="108"/>
        <line x1="88" y1="62" x2="88" y2="108"/>
        <line x1="116" y1="62" x2="116" y2="108"/>
        <line x1="56" y1="62" x2="120" y2="62" stroke-width="3"/>
      </g>
      <text x="88" y="138" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#4E453B">3 à 5 cm de compost</text>
      <text x="88" y="154" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#4E453B">+ 1 passe de grelinette</text>
    </g>

    <!-- Arrow 3->4 -->
    <path d="M 605 144 L 619 144 M 614 139 L 620 144 L 614 149" fill="none" stroke="#9C8D78" stroke-width="2" stroke-linecap="round"/>

    <!-- Step 4 -->
    <g transform="translate(624,56)">
      <rect width="172" height="178" rx="9" fill="#F4F9F2" stroke="#B8D4B2" stroke-width="1.5"/>
      <circle cx="24" cy="24" r="13" fill="#2F5938"/>
      <text x="24" y="28" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#fff">4</text>
      <text x="46" y="28" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#214128">Planche prête</text>
      <!-- Visual -->
      <path d="M 18 116 L 28 84 L 144 84 L 154 116 Z" fill="#4E3A28"/>
      <path d="M 54 84 C 48 68, 56 64, 62 74 C 66 64, 74 68, 66 84" fill="#639A58"/>
      <path d="M 106 84 C 100 68, 108 64, 114 74 C 118 64, 126 68, 118 84" fill="#639A58"/>
      <text x="86" y="138" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" font-weight="600" fill="#214128">80 cm de large</text>
      <text x="86" y="154" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#4C634E">jamais piétinée !</text>
    </g>
  </svg>
  <figcaption>Schéma 6 — L'occultation supprime l'herbe par privation de lumière tout en conservant la chaleur, l'humidité et les vers de terre actifs sous la couverture.</figcaption>
</figure>"##;

const PROFONDEUR_SEMIS_ECHELLE: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-semis-title">
  <svg viewBox="0 0 820 340" role="img" aria-labelledby="svg-semis-title svg-semis-desc" class="edu-svg">
    <title id="svg-semis-title">Profondeur de semis à l'échelle selon la taille de la graine</title>
    <desc id="svg-semis-desc">Coupe du sol graduée de 0 à 50 millimètres montrant que la laitue se sème à 3 mm, la carotte à 5 mm, le radis à 10 mm, le haricot à 30 mm et la courge à 40 mm, selon la règle des 2 à 3 fois la taille de la graine.</desc>

    <rect x="8" y="8" width="804" height="324" rx="12" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="17.5" font-weight="700" fill="#25201A">Profondeur de semis : la règle des « 2 à 3 fois la taille de la graine »</text>

    <!-- Sky & Soil -->
    <rect x="74" y="58" width="714" height="50" fill="#F4F8F2"/>
    <rect x="74" y="108" width="714" height="178" fill="#7D5E43"/>
    <line x1="74" y1="108" x2="788" y2="108" stroke="#3F2E1E" stroke-width="2.5"/>

    <!-- Depth scale (0 to 50 mm, 3.2px per mm) -->
    <g font-family="system-ui, sans-serif" font-size="11" fill="#594F44" text-anchor="end">
      <line x1="74" y1="108" x2="788" y2="108" stroke="#3F2E1E" stroke-width="1.5"/>
      <text x="64" y="112" font-weight="700">0 mm</text>

      <line x1="74" y1="140" x2="788" y2="140" stroke="rgba(255,250,240,0.28)" stroke-dasharray="4 4"/>
      <text x="64" y="144">10 mm</text>

      <line x1="74" y1="172" x2="788" y2="172" stroke="rgba(255,250,240,0.28)" stroke-dasharray="4 4"/>
      <text x="64" y="176">20 mm</text>

      <line x1="74" y1="204" x2="788" y2="204" stroke="rgba(255,250,240,0.28)" stroke-dasharray="4 4"/>
      <text x="64" y="208">30 mm</text>

      <line x1="74" y1="236" x2="788" y2="236" stroke="rgba(255,250,240,0.28)" stroke-dasharray="4 4"/>
      <text x="64" y="240">40 mm</text>

      <line x1="74" y1="268" x2="788" y2="268" stroke="rgba(255,250,240,0.28)" stroke-dasharray="4 4"/>
      <text x="64" y="272">50 mm</text>
    </g>

    <!-- 1. Laitue (3 mm -> y=118) -->
    <g transform="translate(148,0)">
      <text x="0" y="78" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#25201A">Laitue</text>
      <text x="0" y="96" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2F5938">2–3 mm</text>
      <line x1="0" y1="108" x2="0" y2="117" stroke="#FAF5EB" stroke-width="1.5"/>
      <ellipse cx="0" cy="118" rx="4" ry="1.8" fill="#2D2A26"/>
      <text x="0" y="138" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="#FAF5EB">Presque en surface</text>
    </g>

    <!-- 2. Carotte (5 mm -> y=124) -->
    <g transform="translate(284,0)">
      <text x="0" y="78" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#25201A">Carotte</text>
      <text x="0" y="96" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2F5938">5 mm</text>
      <line x1="0" y1="108" x2="0" y2="124" stroke="#FAF5EB" stroke-width="1.5"/>
      <ellipse cx="0" cy="124" rx="4.5" ry="2.4" fill="#D5B886" stroke="#5A422E" stroke-width="0.9"/>
      <text x="0" y="146" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="#FAF5EB">Terre très fine</text>
    </g>

    <!-- 3. Radis (10 mm -> y=140) -->
    <g transform="translate(422,0)">
      <text x="0" y="78" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#25201A">Radis</text>
      <text x="0" y="96" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2F5938">10 mm (1 cm)</text>
      <line x1="0" y1="108" x2="0" y2="140" stroke="#FAF5EB" stroke-width="1.5"/>
      <circle cx="0" cy="140" r="4.5" fill="#B56E4B" stroke="#4D2918" stroke-width="1"/>
      <text x="0" y="164" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="#FAF5EB">Levée en 4 jours</text>
    </g>

    <!-- 4. Haricot (30 mm -> y=204) -->
    <g transform="translate(566,0)">
      <text x="0" y="78" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#25201A">Haricot</text>
      <text x="0" y="96" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2F5938">25–30 mm</text>
      <line x1="0" y1="108" x2="0" y2="200" stroke="#FAF5EB" stroke-width="1.5" stroke-dasharray="3 3"/>
      <ellipse cx="0" cy="204" rx="11" ry="6.5" fill="#8C4233" stroke="#3D1A12" stroke-width="1.3"/>
      <text x="0" y="226" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="#FAF5EB">Grosses réserves</text>
    </g>

    <!-- 5. Courge (40 mm -> y=236) -->
    <g transform="translate(710,0)">
      <text x="0" y="78" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#25201A">Courge</text>
      <text x="0" y="96" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2F5938">35–40 mm</text>
      <line x1="0" y1="108" x2="0" y2="232" stroke="#FAF5EB" stroke-width="1.5" stroke-dasharray="3 3"/>
      <ellipse cx="0" cy="236" rx="13" ry="7.5" fill="#F2E4C2" stroke="#7A6542" stroke-width="1.3"/>
      <text x="0" y="260" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="#FAF5EB">Pointe vers le bas</text>
    </g>

    <!-- Footer tip -->
    <text x="410" y="312" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="600" fill="#2F5938">Après recouvrement, on « plombe » au dos du râteau : le contact terre-graine fait remonter l'eau par capillarité.</text>
  </svg>
  <figcaption>Schéma 7 — Plus la graine est petite, plus elle doit rester proche de la lumière ; plus elle est grosse, plus elle profite de l'humidité stable en profondeur.</figcaption>
</figure>"##;
