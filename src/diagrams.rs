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
        "rotation-quatre-ans" => Some(ROTATION_QUATRE_ANS),
        "paillage-thermique-eau" => Some(PAILLAGE_THERMIQUE_EAU),
        "equilibre-proie-predateur" => Some(EQUILIBRE_PROIE_PREDATEUR),
        "calendrier-premiere-annee" => Some(CALENDRIER_PREMIERE_ANNEE),
        "angle-affutage-biseau" => Some(ANGLE_AFFUTAGE_BISEAU),
        "calendrier-faux-semis" => Some(CALENDRIER_FAUX_SEMIS),
        "etapes-godet-endurcissage" => Some(ETAPES_GODET_ENDURCISSAGE),
        "taille-et-irrigation" => Some(TAILLE_ET_IRRIGATION),
        "triangle-maladie" => Some(TRIANGLE_MALADIE),
        "abris-thermiques" => Some(ABRIS_THERMIQUES),
        "plan-orientation-strates" => Some(PLAN_ORIENTATION_STRATES),
        "petits-fruits-taille" => Some(PETITS_FRUITS_TAILLE),
        "motte-pressee-air-pruning" => Some(MOTTE_PRESSEE_AIR_PRUNING),
        "mythes-vs-science" => Some(MYTHES_VS_SCIENCE),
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
  <figcaption>Schéma 1.1 — Pourquoi l'aération à la grelinette respecte les étages biologiques du sol vivant, contrairement au retournement classique.</figcaption>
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
  <figcaption>Schéma 2.1 — Règle d'or de l'ergonomie manuelle : adapter la longueur du manche à sa taille et utiliser le poids du corps plutôt que les lombaires.</figcaption>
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
    <text x="410" y="295" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.4" font-weight="700" fill="#25201A">Cations stockés par le CAH : NH₄⁺ (azote) • K⁺ (fruits) • Ca²⁺ (pont) • Mg²⁺ (chlorophylle) • Fe²⁺ (oligo-élément)</text>
    <text x="410" y="314" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.4" fill="#594F44">Les nitrates (NO₃⁻), chargés négativement, ne sont pas retenus : d'où l'intérêt des engrais verts l'hiver.</text>
  </svg>
  <figcaption>Schéma 1.2 — Le complexe argilo-humique retient les éléments minéraux nutritifs à la portée des racines tout en formant des grumeaux aérés.</figcaption>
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
  <figcaption>Schéma 1.3 — La plante construit l'essentiel de son corps avec le carbone du CO₂ de l'air et l'eau du sol, en utilisant les minéraux comme outils chimiques indispensables.</figcaption>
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
  <figcaption>Schéma 1.4 — Une graine n'est pas inerte : c'est un embryon en vie ralentie accompagné de son propre stock de nourriture. C'est pourquoi une petite graine (laitue) ne peut jamais être enfouie profondément.</figcaption>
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
    <text x="348" y="122" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#8C3B2B">Tourbillons rabattants</text>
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
  <figcaption>Schéma 1.5 — Pourquoi une haie arbustive mélangée protège beaucoup mieux et plus loin qu'un mur plein, tout en hébergeant oiseaux et insectes auxiliaires.</figcaption>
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
  <figcaption>Schéma 3.1 — L'occultation supprime l'herbe par privation de lumière tout en conservant la chaleur, l'humidité et les vers de terre actifs sous la couverture.</figcaption>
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
  <figcaption>Schéma 4.1 — Plus la graine est petite, plus elle doit rester proche de la lumière ; plus elle est grosse, plus elle profite de l'humidité stable en profondeur.</figcaption>
</figure>"##;

const ROTATION_QUATRE_ANS: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-rot-title">
  <svg viewBox="0 0 820 390" role="img" aria-labelledby="svg-rot-title svg-rot-desc" class="edu-svg">
    <title id="svg-rot-title">Cycle de rotation des cultures sur 4 ans sur une même planche</title>
    <desc id="svg-rot-desc">Année 1 : légumes-fruits gourmands sur compost mûr ; Année 2 : légumes-racines sans fumure fraîche ; Année 3 : légumes-feuilles sur compost léger ; Année 4 : légumineuses fixatrices d'azote atmosphérique N2.</desc>

    <rect x="10" y="10" width="800" height="370" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="17.5" font-weight="700" fill="#25201A">Cycle de rotation classique sur 4 ans (sur une même planche)</text>

    <!-- Year 1: Top-Left -->
    <rect x="34" y="60" width="318" height="106" rx="9" fill="#FDF3EE" stroke="#C97E63" stroke-width="1.6"/>
    <text x="50" y="85" font-family="Georgia, serif" font-size="14.5" font-weight="700" fill="#8C3B2B">Année 1 — Légumes-fruits (gourmands)</text>
    <text x="50" y="107" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#3D2D20">Solanacées &amp; Cucurbitacées</text>
    <text x="50" y="125" font-family="system-ui, sans-serif" font-size="11" fill="#5E4D3E">Tomate, courgette, courge, aubergine, poivron</text>
    <text x="50" y="149" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#8C3B2B">Sol : 4 à 5 cm de compost mûr en surface</text>

    <!-- Year 2: Top-Right -->
    <rect x="468" y="60" width="318" height="106" rx="9" fill="#FBF5E6" stroke="#C9A45C" stroke-width="1.6"/>
    <text x="484" y="85" font-family="Georgia, serif" font-size="14.5" font-weight="700" fill="#8B6318">Année 2 — Légumes-racines &amp; bulbes</text>
    <text x="484" y="107" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#3D2D20">Apiacées, Alliacées, racines</text>
    <text x="484" y="125" font-family="system-ui, sans-serif" font-size="11" fill="#5E4D3E">Carotte, oignon, ail, betterave, radis, navet</text>
    <text x="484" y="149" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#8B6318">Sol : zéro fumure fraîche (racines droites)</text>

    <!-- Year 3: Bottom-Right -->
    <rect x="468" y="224" width="318" height="106" rx="9" fill="#F1F7EC" stroke="#7DA174" stroke-width="1.6"/>
    <text x="484" y="249" font-family="Georgia, serif" font-size="14.5" font-weight="700" fill="#2F5938">Année 3 — Légumes-feuilles</text>
    <text x="484" y="271" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2D3D2E">Astéracées, Amaranthacées, choux</text>
    <text x="484" y="289" font-family="system-ui, sans-serif" font-size="11" fill="#465947">Laitue, épinard, blette, chou (compost renforcé)</text>
    <text x="484" y="313" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#2F5938">Sol : 2 cm de compost fin (3–4 cm pour choux)</text>

    <!-- Year 4: Bottom-Left -->
    <rect x="34" y="224" width="318" height="106" rx="9" fill="#EDF4F4" stroke="#5A8C89" stroke-width="1.6"/>
    <text x="50" y="249" font-family="Georgia, serif" font-size="14.5" font-weight="700" fill="#2B5E5B">Année 4 — Légumineuses (régénération)</text>
    <text x="50" y="271" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#243D3B">Fabacées &amp; engrais verts</text>
    <text x="50" y="289" font-family="system-ui, sans-serif" font-size="11" fill="#3E5C5A">Haricot, petit pois, fève, trèfle incarnat</text>
    <text x="50" y="313" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#2B5E5B">Sol : fixation du N₂ de l'air (+ azote naturel)</text>

    <!-- Arrows connecting the 4 steps clockwise -->
    <!-- 1 -> 2 -->
    <line x1="360" y1="113" x2="454" y2="113" stroke="#6E5D4F" stroke-width="2.6"/>
    <polygon points="462,113 450,106 450,120" fill="#6E5D4F"/>
    <text x="410" y="102" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#6E5D4F">An 2</text>

    <!-- 2 -> 3 -->
    <line x1="627" y1="173" x2="627" y2="210" stroke="#6E5D4F" stroke-width="2.6"/>
    <polygon points="627,218 620,206 634,206" fill="#6E5D4F"/>
    <text x="642" y="199" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#6E5D4F">An 3</text>

    <!-- 3 -> 4 -->
    <line x1="460" y1="277" x2="366" y2="277" stroke="#6E5D4F" stroke-width="2.6"/>
    <polygon points="358,277 370,270 370,284" fill="#6E5D4F"/>
    <text x="410" y="295" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#6E5D4F">An 4</text>

    <!-- 4 -> 1 -->
    <line x1="193" y1="217" x2="193" y2="180" stroke="#2F5938" stroke-width="2.6"/>
    <polygon points="193,172 186,184 200,184" fill="#2F5938"/>
    <text x="208" y="199" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#2F5938">Retour An 1</text>

    <!-- Center summary pill -->
    <rect x="332" y="175" width="156" height="40" rx="20" fill="#FFFFFF" stroke="#C7D7BE" stroke-width="1.4"/>
    <text x="410" y="193" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#2F5938">4 ans d'intervalle</text>
    <text x="410" y="207" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#5E4D3E">entre deux mêmes familles</text>

    <!-- Bottom summary -->
    <text x="410" y="362" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" font-weight="600" fill="#2F5938">Chaque famille explore une profondeur et des minéraux différents : les parasites spécialisés ne trouvent plus leur hôte.</text>
  </svg>
  <figcaption>Schéma 5.1 — En faisant tourner 4 grands groupes sur 4 ans, on répartit l'usage des minéraux, on profite de l'azote fixé par les légumineuses et on casse le cycle des maladies du sol.</figcaption>
</figure>"##;

const PAILLAGE_THERMIQUE_EAU: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-paillis-title">
  <svg viewBox="0 0 820 380" role="img" aria-labelledby="svg-paillis-title svg-paillis-desc" class="edu-svg">
    <title id="svg-paillis-title">Effet thermique et hydrique du paillage en plein été comparé à un sol nu</title>
    <desc id="svg-paillis-desc">À gauche, un sol nu sous un soleil d'été à 32 degrés monte à 42–50 degrés en surface, perd jusqu'à 70 pour cent de son eau par évaporation et forme une croûte dure. À droite, sous 8 cm de paillis végétal, le sol reste à 20–23 degrés, humide, grumeleux et peuplé de vers de terre actifs.</desc>

    <!-- Panels -->
    <rect x="10" y="10" width="388" height="360" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <rect x="422" y="10" width="388" height="360" rx="10" fill="#F7FAF4" stroke="#C7D7BE" stroke-width="1.5"/>

    <text x="204" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="16.5" font-weight="700" fill="#8C3B2B">Sol nu en plein été (air 32 °C)</text>
    <text x="616" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="16.5" font-weight="700" fill="#2F5938">Sol paillé (8 cm de foin / paille)</text>

    <!-- LEFT: Sky & hot sun -->
    <rect x="30" y="54" width="348" height="82" rx="6" fill="#FBF1DD"/>
    <circle cx="82" cy="84" r="18" fill="#E39B3B"/>
    <g stroke="#D47E28" stroke-width="2" stroke-linecap="round">
      <line x1="82" y1="58" x2="82" y2="63"/>
      <line x1="106" y1="84" x2="112" y2="84"/>
      <line x1="99" y1="68" x2="104" y2="63"/>
      <line x1="99" y1="100" x2="104" y2="105"/>
    </g>
    <!-- Upward evaporation arrows -->
    <g stroke="#B54A35" stroke-width="2.2" fill="none" stroke-linecap="round">
      <path d="M 164 130 Q 158 112 166 96 Q 174 82 166 68"/>
      <path d="M 224 130 Q 218 112 226 96 Q 234 82 226 68"/>
      <path d="M 284 130 Q 278 112 286 96 Q 294 82 286 68"/>
    </g>
    <polygon points="166,62 161,72 171,72" fill="#B54A35"/>
    <polygon points="226,62 221,72 231,72" fill="#B54A35"/>
    <polygon points="286,62 281,72 291,72" fill="#B54A35"/>
    <text x="336" y="88" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#8C3B2B">Évaporation</text>
    <text x="336" y="103" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#8C3B2B">intense</text>

    <!-- Bare cracked crust + dry soil -->
    <rect x="30" y="136" width="348" height="22" fill="#C4A57B"/>
    <path d="M 86 136 L 94 152 L 88 158 M 192 136 L 186 148 L 196 158 M 298 136 L 306 150 L 300 158" stroke="#6E5238" stroke-width="1.6" fill="none"/>
    <rect x="30" y="158" width="348" height="148" rx="4" fill="#AE8C64"/>

    <!-- Temp pill left -->
    <rect x="104" y="168" width="200" height="28" rx="14" fill="#8C3B2B"/>
    <text x="204" y="186" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#FFF8F0">Surface : 42 à 50 °C</text>

    <text x="48" y="220" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2E2118">• Croûte dure : l'eau ruisselle en surface</text>
    <text x="48" y="242" font-family="system-ui, sans-serif" font-size="11.5" fill="#2E2118">• Microbes et mycorhizes brûlés en haut</text>
    <text x="48" y="264" font-family="system-ui, sans-serif" font-size="11.5" fill="#2E2118">• Vers en léthargie à plus de 30 cm</text>
    <text x="48" y="286" font-family="system-ui, sans-serif" font-size="11.5" fill="#2E2118">• Lumière directe = levée d'herbes folles</text>

    <text x="204" y="332" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#8C3B2B">Perte d'eau rapide • Stress hydrique</text>
    <text x="204" y="352" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#6E5D4F">Oblige à arroser presque chaque soir</text>

    <!-- RIGHT: Sky & buffered sun -->
    <rect x="442" y="54" width="348" height="66" rx="6" fill="#EEF4EA"/>
    <circle cx="494" cy="82" r="16" fill="#E39B3B"/>
    <text x="640" y="80" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2F5938">Rayonnement solaire intercepté</text>
    <text x="640" y="98" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4B664E">Évaporation divisée par 2 à 3</text>

    <!-- Mulch blanket -->
    <rect x="442" y="120" width="348" height="32" fill="#DEC176" stroke="#B59347" stroke-width="1"/>
    <g stroke="#9E7E36" stroke-width="1.3" stroke-linecap="round">
      <line x1="452" y1="128" x2="482" y2="134"/>
      <line x1="456" y1="143" x2="486" y2="138"/>
      <line x1="744" y1="129" x2="778" y2="135"/>
      <line x1="742" y1="144" x2="774" y2="139"/>
    </g>
    <rect x="492" y="125" width="248" height="22" rx="11" fill="#F8E9BE" opacity="0.92"/>
    <text x="616" y="140" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#4A3814">Couverture végétale (8 cm d'air isolant)</text>

    <!-- Dark moist humus soil -->
    <rect x="442" y="152" width="348" height="154" rx="4" fill="#5D4532"/>

    <!-- Temp pill right -->
    <rect x="516" y="168" width="200" height="28" rx="14" fill="#2F5938"/>
    <text x="616" y="186" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#F5FAF2">Sous paillis : 20 à 23 °C</text>

    <text x="460" y="220" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#FAF5EB">• Terre fraîche, humide et grumeleuse</text>
    <text x="460" y="242" font-family="system-ui, sans-serif" font-size="11.5" fill="#EFE4D2">• Vers de terre et champignons très actifs</text>
    <text x="460" y="264" font-family="system-ui, sans-serif" font-size="11.5" fill="#EFE4D2">• Décomposition lente → humus gratuit</text>
    <text x="460" y="286" font-family="system-ui, sans-serif" font-size="11.5" fill="#EFE4D2">• Obscurité totale = 80 % d'herbes en moins</text>

    <text x="616" y="332" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#2F5938">Réserve d'eau protégée • Sol vivant</text>
    <text x="616" y="352" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4D5F4F">Un bon arrosage tient 4 à 7 jours</text>
  </svg>
  <figcaption>Schéma 6.1 — Le paillage agit exactement comme la litière d'une forêt : il coupe l'évaporation, amortit les chocs thermiques et nourrit la vie du sol par le dessus.</figcaption>
</figure>"##;

const EQUILIBRE_PROIE_PREDATEUR: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-eq-title">
  <svg viewBox="0 0 820 365" role="img" aria-labelledby="svg-eq-title svg-eq-desc" class="edu-svg">
    <title id="svg-eq-title">Courbe écologique proies et prédateurs au potager</title>
    <desc id="svg-eq-desc">Les pucerons augmentent d'abord pendant 2 semaines, puis les auxiliaires (coccinelles et syrphes) arrivent avec 10 à 15 jours de décalage et font chuter les pucerons sous le seuil de tolérance de la plante.</desc>

    <rect x="10" y="10" width="800" height="345" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#25201A">Dynamique proies / prédateurs : pourquoi attendre 10 à 15 jours</text>

    <!-- Plot axes -->
    <line x1="74" y1="68" x2="74" y2="266" stroke="#6E5D4F" stroke-width="1.8"/>
    <line x1="74" y1="266" x2="776" y2="266" stroke="#6E5D4F" stroke-width="1.8"/>
    <text x="80" y="72" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#5E4D3E">Effectifs d'insectes</text>

    <!-- Subtle horizontal grid -->
    <line x1="74" y1="128" x2="776" y2="128" stroke="#E8E0D0" stroke-width="1"/>
    <line x1="74" y1="196" x2="776" y2="196" stroke="#C9A45C" stroke-width="1.5" stroke-dasharray="6 4"/>

    <!-- X-axis ticks -->
    <g font-family="system-ui, sans-serif" font-size="11" fill="#5E4D3E" text-anchor="middle">
      <text x="115" y="284">Sem. 1</text>
      <text x="230" y="284">Sem. 2</text>
      <text x="345" y="284">Sem. 3</text>
      <text x="460" y="284">Sem. 4</text>
      <text x="575" y="284">Sem. 5</text>
      <text x="690" y="284">Sem. 6</text>
    </g>

    <!-- Prey curve (Aphids - terracotta) -->
    <path d="M 86 254 C 155 248, 210 112, 278 106 C 344 100, 394 218, 466 232 C 540 246, 640 242, 756 244"
          fill="none" stroke="#B54A35" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="278" cy="106" r="5" fill="#B54A35"/>
    <text x="220" y="102" text-anchor="end" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#8C3B2B">Pic de pucerons</text>

    <!-- Predator curve (Ladybugs & hoverflies - forest green) -->
    <path d="M 86 262 C 195 260, 295 232, 378 124 C 440 120, 488 214, 566 236 C 636 252, 700 246, 756 248"
          fill="none" stroke="#2F5938" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="378" cy="124" r="5" fill="#2F5938"/>
    <rect x="389" y="96" width="128" height="32" rx="6" fill="#FBF8F1" opacity="0.95"/>
    <text x="394" y="110" font-family="system-ui, sans-serif" font-size="11.2" font-weight="700" fill="#2F5938">Arrivée des larves</text>
    <text x="394" y="124" font-family="system-ui, sans-serif" font-size="10.4" fill="#2F5938">(coccinelles, syrphes)</text>

    <!-- Threshold label cleanly on the right, away from curves -->
    <rect x="524" y="177" width="248" height="17" rx="4" fill="#FBF8F1" opacity="0.95"/>
    <text x="770" y="189" text-anchor="end" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#8B6318">Seuil de tolérance (dégâts négligeables)</text>

    <!-- Lag bracket -->
    <line x1="278" y1="84" x2="378" y2="84" stroke="#6E5D4F" stroke-width="1.6"/>
    <line x1="278" y1="79" x2="278" y2="89" stroke="#6E5D4F" stroke-width="1.6"/>
    <line x1="378" y1="79" x2="378" y2="89" stroke="#6E5D4F" stroke-width="1.6"/>
    <text x="328" y="76" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#4A3F35">Décalage : 10–15 jours</text>

    <!-- Insecticide warning box -->
    <rect x="526" y="76" width="244" height="96" rx="8" fill="#FDF3EE" stroke="#D19582" stroke-width="1.4"/>
    <text x="540" y="97" font-family="Georgia, serif" font-size="12.5" font-weight="700" fill="#8C3B2B">Piège du traitement chimique</text>
    <text x="540" y="117" font-family="system-ui, sans-serif" font-size="10.8" fill="#3D2D20">• Élimine aussi les auxiliaires</text>
    <text x="540" y="135" font-family="system-ui, sans-serif" font-size="10.8" fill="#3D2D20">• Les pucerons reviennent 3× plus vite</text>
    <text x="540" y="153" font-family="system-ui, sans-serif" font-size="10.8" font-weight="600" fill="#8C3B2B">• Sans prédateurs : effet rebond !</text>

    <!-- Legend -->
    <line x1="150" y1="312" x2="180" y2="312" stroke="#B54A35" stroke-width="3.2"/>
    <text x="188" y="316" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#3D2D20">Ravageurs (pucerons)</text>
    <line x1="390" y1="312" x2="420" y2="312" stroke="#2F5938" stroke-width="3.2"/>
    <text x="428" y="316" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#3D2D20">Auxiliaires (prédateurs naturels)</text>

    <text x="410" y="342" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#2F5938">Tolérer quelques pucerons au printemps, c'est offrir le repas qui fixe les coccinelles au jardin tout l'été.</text>
  </svg>
  <figcaption>Schéma 7.1 — Les prédateurs arrivent toujours après leurs proies. Agir trop vite avec un insecticide casse cet équilibre et déclenche souvent une pullulation encore plus forte.</figcaption>
</figure>"##;

const CALENDRIER_PREMIERE_ANNEE: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-cal-title">
  <svg viewBox="0 0 820 390" role="img" aria-labelledby="svg-cal-title svg-cal-desc" class="edu-svg">
    <title id="svg-cal-title">Calendrier repère de semis et récoltes de première année (mars à novembre)</title>
    <desc id="svg-cal-desc">Fenêtres de semis ou plantation et de récolte de 8 légumes faciles pour débutants (radis, laitue, petit pois, carotte, haricot nain, courgette, épinard, mâche) de mars à novembre, avec le repère des dernières gelées vers la mi-mai.</desc>

    <rect x="10" y="10" width="800" height="370" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="36" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#25201A">Calendrier repère de 1ʳᵉ année (climat tempéré, pleine terre)</text>

    <!-- Month header strip (9 months: x=160..790, step=70px) -->
    <rect x="160" y="50" width="630" height="24" rx="4" fill="#F1EADE"/>
    <g font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#4A3F35" text-anchor="middle">
      <text x="195" y="66">Mars</text>
      <text x="265" y="66">Avril</text>
      <text x="335" y="66">Mai</text>
      <text x="405" y="66">Juin</text>
      <text x="475" y="66">Juil.</text>
      <text x="545" y="66">Août</text>
      <text x="615" y="66">Sept.</text>
      <text x="685" y="66">Oct.</text>
      <text x="755" y="66">Nov.</text>
    </g>

    <!-- Vertical month gridlines -->
    <g stroke="#E6DEC9" stroke-width="1">
      <line x1="160" y1="74" x2="160" y2="322"/>
      <line x1="230" y1="74" x2="230" y2="322"/>
      <line x1="300" y1="74" x2="300" y2="322"/>
      <line x1="370" y1="74" x2="370" y2="322"/>
      <line x1="440" y1="74" x2="440" y2="322"/>
      <line x1="510" y1="74" x2="510" y2="322"/>
      <line x1="580" y1="74" x2="580" y2="322"/>
      <line x1="650" y1="74" x2="650" y2="322"/>
      <line x1="720" y1="74" x2="720" y2="322"/>
      <line x1="790" y1="74" x2="790" y2="322"/>
    </g>

    <!-- Subtle alternating row bands -->
    <g fill="#F6F1E6">
      <rect x="28" y="76" width="762" height="29"/>
      <rect x="28" y="136" width="762" height="29"/>
      <rect x="28" y="196" width="762" height="29"/>
      <rect x="28" y="256" width="762" height="29"/>
    </g>

    <!-- Crop labels -->
    <g font-family="Georgia, serif" font-size="12.5" font-weight="700" fill="#25201A">
      <text x="38" y="95">Radis (25 j)</text>
      <text x="38" y="125">Laitue</text>
      <text x="38" y="155">Petit pois</text>
      <text x="38" y="185">Carotte</text>
      <text x="38" y="215">Haricot nain</text>
      <text x="38" y="245">Courgette</text>
      <text x="38" y="275">Épinard</text>
      <text x="38" y="305">Mâche</text>
    </g>

    <!-- Bars: top half (#C8963E) = Semis / Plantation, bottom half (#2F5938) = Récolte -->
    <!-- 1. Radis: 2 fenêtres fraîches (Printemps Mars->mi-Juin + Fin août->Sept) pour éviter la canicule -->
    <rect x="164" y="80" width="234" height="9" rx="4" fill="#C8963E"/>
    <rect x="214" y="92" width="210" height="9" rx="4" fill="#2F5938"/>
    <rect x="540" y="80" width="96" height="9" rx="4" fill="#C8963E"/>
    <rect x="576" y="92" width="110" height="9" rx="4" fill="#2F5938"/>

    <!-- 2. Laitue: Semis/Plant Mars->Août (164..576), Récolte Mai->Oct (290..715) -->
    <rect x="164" y="110" width="412" height="9" rx="4" fill="#C8963E"/>
    <rect x="290" y="122" width="425" height="9" rx="4" fill="#2F5938"/>

    <!-- 3. Petit pois: Semis Mars->Avril (164..298), Récolte mi-Mai->mi-Juil (335..480) -->
    <rect x="164" y="140" width="134" height="9" rx="4" fill="#C8963E"/>
    <rect x="335" y="152" width="145" height="9" rx="4" fill="#2F5938"/>

    <!-- 4. Carotte: Semis fin Mars->Juil (196..506), Récolte Juil->Nov (442..784) -->
    <rect x="196" y="170" width="310" height="9" rx="4" fill="#C8963E"/>
    <rect x="442" y="182" width="342" height="9" rx="4" fill="#2F5938"/>

    <!-- 5. Haricot nain: Semis mi-Mai->Juil (335..508), Récolte Juil->Sept (455..646) -->
    <rect x="335" y="200" width="173" height="9" rx="4" fill="#C8963E"/>
    <rect x="455" y="212" width="191" height="9" rx="4" fill="#2F5938"/>

    <!-- 6. Courgette: Plant/Semis mi-Mai->Juin (335..438), Récolte Juil->Oct (445..688) -->
    <rect x="335" y="230" width="103" height="9" rx="4" fill="#C8963E"/>
    <rect x="445" y="242" width="243" height="9" rx="4" fill="#2F5938"/>

    <!-- 7. Épinard: 2 windows (Printemps avant montaison de juin + Automne) -->
    <rect x="164" y="260" width="110" height="9" rx="4" fill="#C8963E"/>
    <rect x="260" y="272" width="116" height="9" rx="4" fill="#2F5938"/>
    <rect x="514" y="260" width="132" height="9" rx="4" fill="#C8963E"/>
    <rect x="640" y="272" width="144" height="9" rx="4" fill="#2F5938"/>

    <!-- 8. Mâche: Semis Août->Sept (514..646), Récolte Oct->Nov+ (652..784) -->
    <rect x="514" y="290" width="132" height="9" rx="4" fill="#C8963E"/>
    <rect x="652" y="302" width="132" height="9" rx="4" fill="#2F5938"/>

    <!-- Mid-May frost line (Saints de Glace) -->
    <line x1="335" y1="74" x2="335" y2="322" stroke="#B54A35" stroke-width="1.8" stroke-dasharray="5 4"/>

    <!-- Legend -->
    <rect x="68" y="341" width="22" height="10" rx="4" fill="#C8963E"/>
    <text x="98" y="350" font-family="system-ui, sans-serif" font-size="11.2" font-weight="600" fill="#3D2D20">Semis ou plantation</text>

    <rect x="266" y="341" width="22" height="10" rx="4" fill="#2F5938"/>
    <text x="296" y="350" font-family="system-ui, sans-serif" font-size="11.2" font-weight="600" fill="#3D2D20">Récoltes</text>

    <line x1="406" y1="346" x2="432" y2="346" stroke="#B54A35" stroke-width="2" stroke-dasharray="5 3"/>
    <text x="440" y="350" font-family="system-ui, sans-serif" font-size="11.2" font-weight="600" fill="#8C3B2B">Fin des gelées (~15 mai : cultures frileuses après)</text>
  </svg>
  <figcaption>Schéma 8.1 — Dès le mois de mars on sème les cultures résistantes au frais (radis, pois, épinard), puis après les dernières gelées on installe haricots et courgettes, et dès août on prépare déjà l'hiver.</figcaption>
</figure>"##;

const ANGLE_AFFUTAGE_BISEAU: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-aff-title">
  <svg viewBox="0 0 820 340" role="img" aria-labelledby="svg-aff-title svg-aff-desc" class="edu-svg">
    <title id="svg-aff-title">Angle d'affûtage d'une lame de sarcloir ou de binette (25 à 30 degrés)</title>
    <desc id="svg-aff-desc">Comparaison de trois profils de lame : lame émoussée arrondie qui demande trop d'effort, biseau idéal à 25–30 degrés robuste et tranchant, et biseau trop fin à 10 degrés qui s'ébrèche sur le premier caillou.</desc>

    <rect x="10" y="10" width="800" height="320" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#25201A">Géométrie du tranchant : pourquoi viser un biseau à 25–30°</text>

    <!-- Card 1: Lame émoussée -->
    <rect x="28" y="60" width="240" height="218" rx="9" fill="#FDF3EE" stroke="#D69881" stroke-width="1.5"/>
    <text x="148" y="84" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#8C3B2B">Lame émoussée</text>
    <!-- Blunt cross-section -->
    <path d="M 66 138 L 194 138 Q 214 148 194 158 L 66 158 Z" fill="#8C9398" stroke="#4D5459" stroke-width="1.8"/>
    <text x="148" y="188" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#8C3B2B">Bord arrondi (0° tranchant)</text>
    <text x="148" y="210" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">• Repousse les racines sans couper</text>
    <text x="148" y="228" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">• 3× plus d'effort pour les bras</text>
    <text x="148" y="246" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">• L'herbe repousse dès le lendemain</text>

    <!-- Card 2: Biseau idéal 25–30° -->
    <rect x="290" y="60" width="240" height="218" rx="9" fill="#F1F7EC" stroke="#6E9969" stroke-width="2"/>
    <text x="410" y="84" text-anchor="middle" font-family="Georgia, serif" font-size="14.5" font-weight="700" fill="#2F5938">Biseau idéal (25–30°)</text>
    <!-- Ideal bevel cross-section -->
    <polygon points="326,138 432,138 486,158 326,158" fill="#78848C" stroke="#2F5938" stroke-width="1.8"/>
    <!-- Bright freshly filed bevel highlight -->
    <line x1="432" y1="138" x2="486" y2="158" stroke="#F8FAF8" stroke-width="3"/>
    <!-- File stroke direction arrow -->
    <line x1="434" y1="120" x2="478" y2="136" stroke="#2F5938" stroke-width="2.2"/>
    <polygon points="484,138 472,139 476,130" fill="#2F5938"/>
    <text x="410" y="114" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.2" font-weight="700" fill="#2F5938">Limer en poussant (1 seul sens)</text>
    <text x="410" y="188" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2F5938">Coupe nette + résiste aux graviers</text>
    <text x="410" y="210" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">• Tranche net au stade fil blanc</text>
    <text x="410" y="228" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">• Glisse sans forcer sur le dos</text>
    <text x="410" y="246" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">• 2 min de lime par mois suffisent</text>

    <!-- Card 3: Trop fin (<15°) -->
    <rect x="552" y="60" width="240" height="218" rx="9" fill="#FBF5E6" stroke="#CFA95C" stroke-width="1.5"/>
    <text x="672" y="84" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#8B6318">Biseau trop fin (&lt; 15°)</text>
    <!-- Over-thin brittle edge -->
    <polygon points="586,143 656,143 754,158 586,158" fill="#8C9398" stroke="#8B6318" stroke-width="1.6"/>
    <text x="672" y="188" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#8B6318">Fil de rasoir trop fragile</text>
    <text x="672" y="210" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">• S'ébrèche au premier caillou</text>
    <text x="672" y="228" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">• S'use très vite dans le sable</text>
    <text x="672" y="246" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">• Risque de coupure inutile</text>

    <text x="410" y="306" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" font-weight="600" fill="#2F5938">Une lime plate bâtarde ne coupe qu'en poussant : soulevez-la toujours au retour pour ne pas l'émousser.</text>
  </svg>
  <figcaption>Schéma 2.2 — Un outil de terre n'a pas besoin d'un fil de rasoir : un biseau franc à 25–30° reste tranchant longtemps même en sol caillouteux.</figcaption>
</figure>"##;

const CALENDRIER_FAUX_SEMIS: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-faux-title">
  <svg viewBox="0 0 820 340" role="img" aria-labelledby="svg-faux-title svg-faux-desc" class="edu-svg">
    <title id="svg-faux-title">Chronologie du faux-semis sur 15 jours pour diviser le désherbage par cinq</title>
    <desc id="svg-faux-desc">Jour 0 : préparer un lit fin et arroser sans semer. Jour 8 à 12 : les graines d'adventices des 2 premiers centimètres germent. Jour 14 : passage ultra-superficiel du sarcloir à 2 cm sans remonter de terre profonde. Jour 15 : semis réel du légume sur une surface vidée de 80 pour cent de ses adventices.</desc>

    <rect x="10" y="10" width="800" height="320" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#25201A">La chronologie du faux-semis (15 jours d'avance = 5× moins de désherbage)</text>

    <!-- Horizontal progress line -->
    <line x1="76" y1="90" x2="744" y2="90" stroke="#C7B9A2" stroke-width="4" stroke-linecap="round"/>

    <!-- Step 1 -->
    <circle cx="110" cy="90" r="18" fill="#2F5938"/>
    <text x="110" y="95" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#FFF">J 0</text>
    <rect x="30" y="122" width="176" height="148" rx="8" fill="#FFFFFF" stroke="#DFD5C3" stroke-width="1.4"/>
    <text x="118" y="146" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#25201A">1. Piéger</text>
    <text x="118" y="170" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">Râteler finement la</text>
    <text x="118" y="186" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">planche comme pour</text>
    <text x="118" y="202" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">semer, puis arroser</text>
    <text x="118" y="226" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#8C3B2B">Sans mettre de graines !</text>

    <!-- Step 2 -->
    <circle cx="310" cy="90" r="18" fill="#C8963E"/>
    <text x="310" y="95" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#FFF">J 10</text>
    <rect x="224" y="122" width="176" height="148" rx="8" fill="#FFFFFF" stroke="#DFD5C3" stroke-width="1.4"/>
    <text x="312" y="146" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#8B6318">2. Laisser lever</text>
    <text x="312" y="170" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">Chaleur + lumière +</text>
    <text x="312" y="186" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">eau réveillent les</text>
    <text x="312" y="202" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#4A3F35">adventices des 2 cm</text>
    <text x="312" y="226" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#8B6318">Tapis de fils blancs</text>

    <!-- Step 3 -->
    <circle cx="510" cy="90" r="18" fill="#B54A35"/>
    <text x="510" y="95" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#FFF">J 14</text>
    <rect x="418" y="122" width="176" height="148" rx="8" fill="#FDF3EE" stroke="#D69881" stroke-width="1.5"/>
    <text x="506" y="146" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#8C3B2B">3. Scalper à 2 cm</text>
    <text x="506" y="170" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">Un passage léger du</text>
    <text x="506" y="186" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">sarcloir oscillant par</text>
    <text x="506" y="202" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">temps sec et ensoleillé</text>
    <text x="506" y="226" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#8C3B2B">Ne JAMAIS creuser !</text>

    <!-- Step 4 -->
    <circle cx="702" cy="90" r="18" fill="#2F5938"/>
    <text x="702" y="95" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#FFF">J 15</text>
    <rect x="612" y="122" width="176" height="148" rx="8" fill="#F1F7EC" stroke="#7DA174" stroke-width="1.6"/>
    <text x="700" y="146" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#2F5938">4. Semer propre</text>
    <text x="700" y="170" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">Vous semez carottes</text>
    <text x="700" y="186" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">ou radis sur un lit</text>
    <text x="700" y="202" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">vidé de sa vague</text>
    <text x="700" y="226" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#2F5938">-80 % de désherbage !</text>

    <text x="410" y="304" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" font-weight="600" fill="#2F5938">Si vous creusez à plus de 3 cm à l'étape 3, vous remontez des milliers de graines dormantes et annulez l'effet !</text>
  </svg>
  <figcaption>Schéma 3.2 — Indispensable avant les semis lents comme la carotte ou le panais : les adventices lèvent avant le légume, puis disparaissent en 2 minutes au sarcloir.</figcaption>
</figure>"##;

const ETAPES_GODET_ENDURCISSAGE: &str = r##"<figure class="diagram-figure" aria-labelledby="svg-godet-title">
  <svg viewBox="0 0 820 350" role="img" aria-labelledby="svg-godet-title svg-godet-desc" class="edu-svg">
    <title id="svg-godet-title">Les 4 phases de réussite d'un plant en godet jusqu'à la plantation</title>
    <desc id="svg-godet-desc">Phase 1 : germination chaude à 20–24 degrés. Phase 2 : dès la sortie des cotylédons, lumière maximale et fraîcheur à 15–18 degrés pour éviter le filage. Phase 3 : endurcissage progressif 7 jours dehors au vent et soleil doux. Phase 4 : plantation de la motte après les dernières gelées.</desc>

    <rect x="10" y="10" width="800" height="330" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#25201A">Du semis en godet à la pleine terre : la clé chaleur puis lumière fraîche</text>

    <!-- 4 phase cards -->
    <rect x="28" y="62" width="180" height="206" rx="9" fill="#FDF3EE" stroke="#D69881" stroke-width="1.5"/>
    <text x="118" y="86" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#8C3B2B">1. Germination</text>
    <text x="118" y="106" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#8C3B2B">Semaine 1</text>
    <text x="118" y="136" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Chaleur : 20–24 °C</text>
    <text x="118" y="158" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Terreau fin humide</text>
    <text x="118" y="180" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Lumière secondaire</text>
    <text x="118" y="218" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#8C3B2B">Objectif : lever vite</text>
    <text x="118" y="234" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#8C3B2B">sans pourrir</text>

    <rect x="224" y="62" width="180" height="206" rx="9" fill="#FBF5E6" stroke="#CFA95C" stroke-width="1.5"/>
    <text x="314" y="86" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#8B6318">2. Croissance trapue</text>
    <text x="314" y="106" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#8B6318">Semaines 2 à 5</text>
    <text x="314" y="136" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Baisser à 15–18 °C !</text>
    <text x="314" y="158" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Pleine lumière</text>
    <text x="314" y="180" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Arrosage par le bas</text>
    <text x="314" y="218" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#8B6318">Évite le « filage »</text>
    <text x="314" y="234" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#8B6318">(tiges fines et pâles)</text>

    <rect x="420" y="62" width="180" height="206" rx="9" fill="#EDF4F4" stroke="#6B9B98" stroke-width="1.5"/>
    <text x="510" y="86" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#2B5E5B">3. Endurcissage</text>
    <text x="510" y="106" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#2B5E5B">Semaine 6 (7 jours)</text>
    <text x="510" y="136" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#243D3B">• J1–2 : 2 h mi-ombre</text>
    <text x="510" y="158" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#243D3B">• J3–5 : demi-journée</text>
    <text x="510" y="180" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#243D3B">• J6–7 : dehors + nuit</text>
    <text x="510" y="218" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#2B5E5B">Épaissit la cuticule</text>
    <text x="510" y="234" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#2B5E5B">contre UV et vent</text>

    <rect x="616" y="62" width="176" height="206" rx="9" fill="#F1F7EC" stroke="#6E9969" stroke-width="1.8"/>
    <text x="704" y="86" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#2F5938">4. Mise en terre</text>
    <text x="704" y="106" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#2F5938">Après gelées</text>
    <text x="704" y="136" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">• Motte bien humide</text>
    <text x="704" y="158" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">• Par temps couvert</text>
    <text x="704" y="180" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">• Arrosage de reprise</text>
    <text x="704" y="218" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#2F5938">Reprise sans choc</text>
    <text x="704" y="234" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#2F5938">et 4 sem. d'avance !</text>

    <!-- Arrows between cards -->
    <polygon points="222,165 211,158 211,172" fill="#6E5D4F"/>
    <polygon points="418,165 407,158 407,172" fill="#6E5D4F"/>
    <polygon points="614,165 603,158 603,172" fill="#2F5938"/>

    <text x="410" y="308" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" font-weight="600" fill="#2F5938">Règle biologique : trop de chaleur + pas assez de lumière = plant qui « file » en 48 h vers la fenêtre.</text>
  </svg>
  <figcaption>Schéma 4.2 — Réussir ses plants en godets repose sur deux transitions : baisser la température dès la levée (pour garder un plant trapu) et habituer progressivement aux UV avant de planter.</figcaption>
</figure>"##;

const TAILLE_ET_IRRIGATION: &str = r##"<figure class="diagram-figure">
  <svg viewBox="0 0 820 340" role="img" aria-labelledby="svg-taille-title svg-taille-desc" class="edu-svg">
    <title id="svg-taille-title">Dimensionner l'irrigation économe au potager : arrosoir, goutte-à-goutte gravitaire et oya</title>
    <desc id="svg-taille-desc">Comparaison pratique des trois modes d'irrigation manuelle selon la surface cultivée, la consommation d'eau hebdomadaire sur sol paillé et le temps passé.</desc>

    <rect x="10" y="10" width="800" height="320" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#25201A">Choisir son irrigation selon la surface cultivée (sur sol paillé)</text>

    <!-- Card 1: Arrosoir -->
    <rect x="28" y="60" width="242" height="206" rx="9" fill="#FBF5E6" stroke="#C9A45C" stroke-width="1.6"/>
    <text x="149" y="86" text-anchor="middle" font-family="Georgia, serif" font-size="14.5" font-weight="700" fill="#8B6318">1. Arrosoir (6–10 L)</text>
    <text x="149" y="106" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#8B6318">Surface idéale : 10 à 30 m²</text>
    <text x="44" y="134" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Indispensable pour les semis fins</text>
    <text x="44" y="156" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Permet d'observer chaque plant</text>
    <text x="44" y="178" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Besoin été : ~15 à 20 L / m² / sem.</text>
    <text x="44" y="200" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Limite : lourd au-delà de 30–40 m²</text>
    <rect x="44" y="220" width="210" height="30" rx="6" fill="#F2E6C9"/>
    <text x="149" y="239" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#6E4E10">30 m² = ~45 à 60 arrosoirs / sem.</text>

    <!-- Card 2: Oyas -->
    <rect x="289" y="60" width="242" height="206" rx="9" fill="#FDF3EE" stroke="#C97E63" stroke-width="1.6"/>
    <text x="410" y="86" text-anchor="middle" font-family="Georgia, serif" font-size="14.5" font-weight="700" fill="#8C3B2B">2. Oyas en terre cuite</text>
    <text x="410" y="106" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#8C3B2B">Idéal : tomates, courges, salades</text>
    <text x="305" y="134" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Succion matricielle à la demande</text>
    <text x="305" y="156" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Surface sèche = peu d'adventices</text>
    <text x="305" y="178" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Remplissage tous les 3 à 7 jours</text>
    <text x="305" y="200" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">• Rayon utile : 25–40 cm par jarre</text>
    <rect x="305" y="220" width="210" height="30" rx="6" fill="#F6E2D9"/>
    <text x="410" y="239" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#7A3122">Économie : −50 à −70 % d'eau</text>

    <!-- Card 3: Goutte-à-goutte gravitaire -->
    <rect x="550" y="60" width="242" height="206" rx="9" fill="#F1F7EC" stroke="#7DA174" stroke-width="1.6"/>
    <text x="671" y="86" text-anchor="middle" font-family="Georgia, serif" font-size="14.5" font-weight="700" fill="#2F5938">3. Goutte-à-goutte gravitaire</text>
    <text x="671" y="106" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#2F5938">Surface idéale : 40 à 300 m²</text>
    <text x="566" y="134" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">• Cuve surélevée 60–100 cm (0,1 bar)</text>
    <text x="566" y="156" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">• Goutteurs basse pression + filtre</text>
    <text x="566" y="178" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">• Tuyaux glissés sous le paillis</text>
    <text x="566" y="200" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">• Zéro eau sur le feuillage (anti-mildiou)</text>
    <rect x="566" y="220" width="210" height="30" rx="6" fill="#E1EFE0"/>
    <text x="671" y="239" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="700" fill="#22462B">50 m² paillés ≈ 750–1 000 L / sem.</text>

    <text x="410" y="302" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" font-weight="600" fill="#3D2D20">Astuce : un paillis épais de 8 cm réduit déjà les besoins en eau de moitié quel que soit le système choisi.</text>
  </svg>
  <figcaption>Schéma 6.2 — Comparatif des trois méthodes d'irrigation manuelle sur sol vivant selon la surface et l'autonomie recherchée.</figcaption>
</figure>"##;

const TRIANGLE_MALADIE: &str = r##"<figure class="diagram-figure">
  <svg viewBox="0 0 820 355" role="img" aria-labelledby="svg-tri-title svg-tri-desc" class="edu-svg">
    <title id="svg-tri-title">Le triangle de la maladie en agronomie et comment briser un de ses côtés</title>
    <desc id="svg-tri-desc">Une maladie infectieuse exige trois facteurs réunis : un pathogène, un hôte sensible et un microclimat favorable. La prophylaxie bio brise un ou plusieurs côtés sans recourir aux pesticides.</desc>

    <rect x="10" y="10" width="800" height="335" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#25201A">Le triangle de la maladie : brisez UN côté pour stopper l'épidémie</text>

    <!-- Central Triangle -->
    <polygon points="410,94 252,258 568,258" fill="#FDF3EE" stroke="#B54A35" stroke-width="2.6"/>
    <text x="410" y="200" text-anchor="middle" font-family="Georgia, serif" font-size="15" font-weight="700" fill="#8C3B2B">MALADIE</text>
    <text x="410" y="218" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#8C3B2B">(si les 3 côtés</text>
    <text x="410" y="233" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#8C3B2B">sont réunis)</text>

    <!-- Top Vertex: Microclimat -->
    <rect x="285" y="54" width="250" height="54" rx="8" fill="#EDF4F4" stroke="#5A8C89" stroke-width="1.8"/>
    <text x="410" y="76" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#2B5E5B">1. Microclimat favorable</text>
    <text x="410" y="95" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#243D3B">Feuilles mouillées, air confiné, éclaboussures</text>

    <!-- Bottom-Left Vertex: Pathogène -->
    <rect x="28" y="232" width="248" height="62" rx="8" fill="#FBF5E6" stroke="#C9A45C" stroke-width="1.8"/>
    <text x="152" y="254" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#8B6318">2. Agent pathogène présent</text>
    <text x="152" y="272" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.6" fill="#4E3B16">Spores au sol, débris malades,</text>
    <text x="152" y="286" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.6" fill="#4E3B16">repousses de pommes de terre</text>

    <!-- Bottom-Right Vertex: Hôte sensible -->
    <rect x="544" y="232" width="248" height="62" rx="8" fill="#F1F7EC" stroke="#7DA174" stroke-width="1.8"/>
    <text x="668" y="254" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#2F5938">3. Plante hôte sensible</text>
    <text x="668" y="272" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.6" fill="#2D3D2E">Variété fragile, plantation serrée,</text>
    <text x="668" y="286" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.6" fill="#2D3D2E">excès d'azote (tissus mous)</text>

    <!-- Levers left & right -->
    <rect x="28" y="122" width="214" height="86" rx="8" fill="#F7FAF4" stroke="#7DA174" stroke-width="1.4" stroke-dasharray="4 3"/>
    <text x="135" y="144" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" font-weight="700" fill="#2F5938">Couper l'eau &amp; les foyers</text>
    <text x="40" y="164" font-family="system-ui, sans-serif" font-size="10.5" fill="#2D3D2E">• Arrosage au pied + paillis épais</text>
    <text x="40" y="180" font-family="system-ui, sans-serif" font-size="10.5" fill="#2D3D2E">• Abri parapluie ouvert au vent</text>
    <text x="40" y="196" font-family="system-ui, sans-serif" font-size="10.5" fill="#2D3D2E">• Rotation 4 ans + évacuer débris</text>

    <rect x="578" y="122" width="214" height="86" rx="8" fill="#F7FAF4" stroke="#7DA174" stroke-width="1.4" stroke-dasharray="4 3"/>
    <text x="685" y="144" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" font-weight="700" fill="#2F5938">Renforcer la plante</text>
    <text x="590" y="164" font-family="system-ui, sans-serif" font-size="10.5" fill="#2D3D2E">• Variétés rustiques tolérantes</text>
    <text x="590" y="180" font-family="system-ui, sans-serif" font-size="10.5" fill="#2D3D2E">• Espacer (60–70 cm) &amp; épamprer</text>
    <text x="590" y="196" font-family="system-ui, sans-serif" font-size="10.5" fill="#2D3D2E">• Compost mûr (pas d'excès d'N)</text>

    <text x="410" y="324" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#594F44">Rappel : le « cul noir », l'éclatement et la montaison sont hors de ce triangle (0 microbe, 100 % physiologiques).</text>
  </svg>
  <figcaption>Schéma 7.2 — Le triangle de la maladie : la prophylaxie agit sur le microclimat, les foyers et la vigueur plutôt que de traiter au cuivre.</figcaption>
</figure>"##;

const ABRIS_THERMIQUES: &str = r##"<figure class="diagram-figure">
  <svg viewBox="0 0 820 330" role="img" aria-labelledby="svg-abri-title svg-abri-desc" class="edu-svg">
    <title id="svg-abri-title">Gains thermiques comparés du voile P17, du mini-tunnel nantais et du châssis froid</title>
    <desc id="svg-abri-desc">Comparaison des gains de température la nuit contre le gel et du risque de surchauffe au soleil de mars pour trois abris non chauffés.</desc>

    <rect x="10" y="10" width="800" height="310" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#25201A">Physique des petits abris froids : protection nocturne vs surchauffe au soleil</text>

    <!-- Column Headers -->
    <rect x="28" y="56" width="764" height="32" rx="6" fill="#EFE8DA"/>
    <text x="132" y="76" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#25201A">Abri non chauffé</text>
    <text x="335" y="76" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2B5E5B">Gain la nuit (gel)</text>
    <text x="530" y="76" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#8C3B2B">Risque au soleil (fermé)</text>
    <text x="704" y="76" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2F5938">Usage principal</text>

    <!-- Row 1: Voile P17 -->
    <rect x="28" y="96" width="764" height="58" rx="7" fill="#F7FAF4" stroke="#C7D7BE" stroke-width="1.2"/>
    <text x="42" y="120" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#2F5938">Voile P17 (17 g/m²)</text>
    <text x="42" y="139" font-family="system-ui, sans-serif" font-size="10.5" fill="#465947">Perméable à la pluie &amp; à l'air</text>
    <rect x="262" y="112" width="74" height="22" rx="5" fill="#4C7394"/>
    <text x="350" y="127" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2B5E5B">+2 à +3 °C</text>
    <text x="530" y="128" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#2F5938">Faible (respirant)</text>
    <text x="704" y="121" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#2D3D2E">Gelées blanches d'avril,</text>
    <text x="704" y="137" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#2D3D2E">salades &amp; semis précoces</text>

    <!-- Row 2: Mini-tunnel -->
    <rect x="28" y="162" width="764" height="58" rx="7" fill="#FBF5E6" stroke="#DFD5C3" stroke-width="1.2"/>
    <text x="42" y="186" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#8B6318">Mini-tunnel nantais</text>
    <text x="42" y="205" font-family="system-ui, sans-serif" font-size="10.5" fill="#5E4D3E">Arceaux + film transparent 80 cm</text>
    <rect x="262" y="178" width="106" height="22" rx="5" fill="#3B6E8C"/>
    <text x="380" y="193" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2B5E5B">+3 à +4 °C</text>
    <text x="530" y="186" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#B54A35">Élevé (+20–25 °C)</text>
    <text x="530" y="203" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.2" fill="#8C3B2B">Relever 1 côté dès le soleil</text>
    <text x="704" y="187" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#3D2D20">Réchauffer la terre en mars,</text>
    <text x="704" y="203" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#3D2D20">carottes &amp; radis primeurs</text>

    <!-- Row 3: Châssis froid -->
    <rect x="28" y="228" width="764" height="58" rx="7" fill="#FDF3EE" stroke="#DFC7BC" stroke-width="1.2"/>
    <text x="42" y="252" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#8C3B2B">Châssis froid vitré</text>
    <text x="42" y="271" font-family="system-ui, sans-serif" font-size="10.5" fill="#5E4D3E">Coffre bois + vitre inclinée sud</text>
    <rect x="262" y="244" width="128" height="22" rx="5" fill="#2B5E5B"/>
    <text x="400" y="259" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2B5E5B">+4 à +6 °C</text>
    <text x="530" y="252" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#8C3B2B">Très élevé (&gt; 40 °C !)</text>
    <text x="530" y="269" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.2" fill="#8C3B2B">Cale d'aération indispensable</text>
    <text x="704" y="253" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#3D2D20">Pépinière godets, endurcissage,</text>
    <text x="704" y="269" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#3D2D20">récoltes d'épinards en hiver</text>

    <text x="410" y="308" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#2F5938">Règle d'or : ouvrir dès 9–10 h quand le soleil sort, refermer vers 16–17 h pour garder la chaleur de la nuit.</text>
  </svg>
  <figcaption>Schéma 8.2 — Trois abris passifs sans chauffage : plus l'effet de serre est puissant la nuit, plus l'aération matinale est cruciale au soleil.</figcaption>
</figure>"##;

const PLAN_ORIENTATION_STRATES: &str = r##"<figure class="diagram-figure">
  <svg viewBox="0 0 820 350" role="img" aria-labelledby="svg-strates-title svg-strates-desc" class="edu-svg">
    <title id="svg-strates-title">Étagement Nord-Sud des strates végétales et racines complémentaires</title>
    <desc id="svg-strates-desc">Coupe Nord-Sud d'une planche potagère : plantes hautes au nord, moyennes au centre et basses + fleurs auxiliaires au sud pour capter le soleil sans ombre portée.</desc>

    <rect x="10" y="10" width="800" height="330" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="38" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#25201A">Orientation Nord → Sud : étager les hauteurs et les racines</text>

    <!-- Sun at South (top-right) -->
    <circle cx="752" cy="76" r="22" fill="#E8B84B" stroke="#B5842C" stroke-width="1.8"/>
    <text x="752" y="114" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#8B6318">SUD (Soleil)</text>

    <!-- North indicator -->
    <text x="68" y="76" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2B5E5B">NORD</text>
    <text x="68" y="92" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9.8" fill="#594F44">(zéro ombre portée</text>
    <text x="68" y="105" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9.8" fill="#594F44">sur les voisines)</text>

    <!-- Sun rays routed cleanly above/left of SUD label -->
    <line x1="726" y1="72" x2="294" y2="96" stroke="#D9A73E" stroke-width="1.4" stroke-dasharray="6 4"/>
    <line x1="728" y1="80" x2="430" y2="128" stroke="#D9A73E" stroke-width="1.4" stroke-dasharray="6 4"/>
    <line x1="732" y1="88" x2="625" y2="148" stroke="#D9A73E" stroke-width="1.4" stroke-dasharray="6 4"/>

    <!-- Soil band -->
    <rect x="34" y="218" width="752" height="86" rx="8" fill="#EFE4D2" stroke="#CBB79B" stroke-width="1.3"/>
    <line x1="34" y1="218" x2="786" y2="218" stroke="#7A5A3A" stroke-width="2.2"/>

    <!-- Tier 1: North (Tall) -->
    <rect x="122" y="96" width="172" height="122" rx="8" fill="#E9F2E6" stroke="#2F5938" stroke-width="1.5"/>
    <text x="208" y="120" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-weight="700" fill="#2F5938">Strate haute (Nord)</text>
    <text x="208" y="139" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.6" fill="#2D3D2E">1,5 à 2 m de haut</text>
    <text x="208" y="160" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="600" fill="#25201A">Tomates tuteurées,</text>
    <text x="208" y="176" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="600" fill="#25201A">haricots à rames, pois</text>
    <text x="208" y="200" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#594F44">Plein soleil 7–8 h</text>
    <!-- Deep roots -->
    <path d="M208 218 L208 286 M208 240 L182 272 M208 248 L236 276" stroke="#7A5A3A" stroke-width="2" fill="none"/>
    <text x="208" y="296" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" font-weight="600" fill="#5E442A">Racines profondes (40–80 cm)</text>

    <!-- Tier 2: Middle (Medium) -->
    <rect x="318" y="130" width="184" height="88" rx="8" fill="#F7FAF4" stroke="#7DA174" stroke-width="1.5"/>
    <text x="410" y="154" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-weight="700" fill="#2F5938">Strate moyenne</text>
    <text x="410" y="174" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="600" fill="#25201A">Carottes, poireaux,</text>
    <text x="410" y="191" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" font-weight="600" fill="#25201A">choux, betteraves</text>
    <!-- Taproot -->
    <path d="M410 218 L402 266 L418 266 Z" fill="#C96B33" opacity="0.85"/>
    <text x="410" y="288" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" font-weight="600" fill="#5E442A">Pivotantes moyennes (20–30 cm)</text>

    <!-- Tier 3: South (Low + Flowers) -->
    <rect x="526" y="150" width="234" height="68" rx="8" fill="#FBF5E6" stroke="#B5842C" stroke-width="1.5"/>
    <text x="643" y="171" text-anchor="middle" font-family="Georgia, serif" font-size="12.5" font-weight="700" fill="#8B6318">Strate basse &amp; bordure (Sud)</text>
    <text x="643" y="190" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.4" font-weight="600" fill="#3D2D20">Laitues, radis, aromatiques</text>
    <text x="643" y="205" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.4" font-weight="600" fill="#3D2D20">&amp; œillets d'Inde / bourrache</text>
    <!-- Shallow roots -->
    <path d="M594 218 Q614 240 634 236 M644 218 Q664 242 690 234" stroke="#7A5A3A" stroke-width="1.8" fill="none"/>
    <text x="643" y="264" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" font-weight="600" fill="#5E442A">Racines superficielles (5–15 cm)</text>

    <text x="410" y="327" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#2F5938">En orientant les hautes au nord, chaque légume capte sa dose de lumière et explore un étage de sol différent.</text>
  </svg>
  <figcaption>Schéma 5.2 — Plan en strates aériennes et souterraines : associer des hauteurs et des profondeurs de racines différentes maximise la récolte par m².</figcaption>
</figure>"##;

const PETITS_FRUITS_TAILLE: &str = r##"<figure class="diagram-figure">
  <svg viewBox="0 0 820 340" role="img" aria-labelledby="svg-vivaces-title svg-vivaces-desc" class="edu-svg">
    <title id="svg-vivaces-title">Taille des framboisiers non remontants et remontants en deux gestes simples</title>
    <desc id="svg-vivaces-desc">Comparaison entre la taille d'un framboisier non remontant (couper à ras les vieilles cannes sèches de 2 ans) et d'un remontant (raccourcir le sommet ayant fructifié en automne).</desc>

    <rect x="10" y="10" width="388" height="320" rx="10" fill="#F7FAF4" stroke="#C7D7BE" stroke-width="1.5"/>
    <rect x="422" y="10" width="388" height="320" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>

    <text x="204" y="40" text-anchor="middle" font-family="Georgia, serif" font-size="15.5" font-weight="700" fill="#2F5938">Framboisier NON REMONTANT</text>
    <text x="204" y="59" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#465947">1 grosse récolte groupée en juin–juillet</text>

    <text x="616" y="40" text-anchor="middle" font-family="Georgia, serif" font-size="15.5" font-weight="700" fill="#8B6318">Framboisier REMONTANT</text>
    <text x="616" y="59" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#5E4D3E">2 récoltes : automne (sommet) + juin suivant (bas)</text>

    <!-- Left soil + canes -->
    <rect x="34" y="254" width="340" height="22" rx="6" fill="#DDD0BC"/>
    <!-- Old dry cane -->
    <line x1="130" y1="254" x2="118" y2="98" stroke="#8C5A3C" stroke-width="5" stroke-linecap="round"/>
    <line x1="104" y1="242" x2="152" y2="242" stroke="#B54A35" stroke-width="2.2" stroke-dasharray="5 3"/>
    <text x="118" y="88" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#8C3B2B">Canne sèche (An 2)</text>
    <text x="118" y="232" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.2" font-weight="700" fill="#B54A35">✂ Couper à ras</text>

    <!-- Young green cane -->
    <line x1="274" y1="254" x2="282" y2="108" stroke="#3D7A47" stroke-width="5" stroke-linecap="round"/>
    <circle cx="280" cy="144" r="5" fill="#5D9E63"/>
    <circle cx="277" cy="186" r="5" fill="#5D9E63"/>
    <text x="282" y="96" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#2F5938">Jeune canne (An 1)</text>
    <text x="282" y="218" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.2" font-weight="600" fill="#2F5938">✓ Conserver intacte</text>
    <text x="204" y="302" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#2D3D2E">Donnera toutes les framboises de juin prochain</text>

    <!-- Right soil + canes -->
    <rect x="446" y="254" width="340" height="22" rx="6" fill="#DDD0BC"/>
    <!-- Old 2-year cane -->
    <line x1="532" y1="254" x2="522" y2="112" stroke="#8C5A3C" stroke-width="5" stroke-linecap="round"/>
    <line x1="506" y1="242" x2="554" y2="242" stroke="#B54A35" stroke-width="2.2" stroke-dasharray="5 3"/>
    <text x="524" y="98" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#8C3B2B">Vieille canne (2 ans)</text>
    <text x="530" y="232" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.2" font-weight="700" fill="#B54A35">✂ Couper à ras</text>

    <!-- Year 1 cane whose top fruited in autumn -->
    <line x1="688" y1="254" x2="692" y2="164" stroke="#3D7A47" stroke-width="5.5" stroke-linecap="round"/>
    <line x1="692" y1="164" x2="694" y2="104" stroke="#B88746" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="654" y1="164" x2="732" y2="164" stroke="#B54A35" stroke-width="2.2" stroke-dasharray="5 3"/>
    <text x="692" y="92" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.2" font-weight="700" fill="#8B6318">Sommet déjà récolté (automne)</text>
    <text x="692" y="155" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.2" font-weight="700" fill="#B54A35">✂ Raccourcir sous la zone sèche</text>
    <text x="692" y="210" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.2" font-weight="600" fill="#2F5938">✓ Base verte → fruits en juin</text>
    <text x="616" y="302" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#3D2D20">Astuce : associez les deux types pour récolter de juin à octobre</text>
  </svg>
  <figcaption>Schéma 9.1 — Reconnaître d'un coup d'œil quelle canne tailler en hiver selon le type de framboisier.</figcaption>
</figure>"##;

const MOTTE_PRESSEE_AIR_PRUNING: &str = r##"<figure class="diagram-figure">
  <svg viewBox="0 0 820 330" role="img" aria-labelledby="svg-mottes-title svg-mottes-desc" class="edu-svg">
    <title id="svg-mottes-title">Comparaison entre godet plastique (chignon racinaire) et motte pressée (auto-cernage à l'air)</title>
    <desc id="svg-mottes-desc">À gauche, dans un godet plastique, les racines tournent en spirale contre la paroi. À droite, dans une motte pressée à l'air libre, les racines s'arrêtent net au bord et se ramifient en brosse dense.</desc>

    <rect x="10" y="10" width="388" height="310" rx="10" fill="#FDF3EE" stroke="#DFC7BC" stroke-width="1.5"/>
    <rect x="422" y="10" width="388" height="310" rx="10" fill="#F7FAF4" stroke="#C7D7BE" stroke-width="1.5"/>

    <text x="204" y="40" text-anchor="middle" font-family="Georgia, serif" font-size="15.5" font-weight="700" fill="#8C3B2B">Godet plastique (paroi bloquante)</text>
    <text x="616" y="40" text-anchor="middle" font-family="Georgia, serif" font-size="15.5" font-weight="700" fill="#2F5938">Motte pressée (auto-cernage / air-pruning)</text>

    <!-- Left pot -->
    <polygon points="144,126 264,126 248,238 160,238" fill="#7D5A3C" stroke="#4D4842" stroke-width="3"/>
    <!-- Seedling left -->
    <line x1="204" y1="126" x2="204" y2="86" stroke="#3D7A47" stroke-width="3.5"/>
    <ellipse cx="188" cy="84" rx="18" ry="8" fill="#6AA168"/>
    <ellipse cx="220" cy="84" rx="18" ry="8" fill="#6AA168"/>
    <!-- Spiraling circling roots -->
    <path d="M204 126 C204 166 250 176 248 206 C246 232 166 232 164 214 C162 198 240 202 240 226 C240 235 170 236 172 224" fill="none" stroke="#FAF3E0" stroke-width="2.6"/>
    <text x="204" y="266" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#8C3B2B">Chignon racinaire au fond</text>
    <text x="204" y="286" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="#5E4D3E">Reprise plus lente (7–10 j) + déchet plastique</text>

    <!-- Right freestanding cube -->
    <rect x="556" y="126" width="120" height="112" rx="4" fill="#5D432E" stroke="#3B2B1E" stroke-width="1.5"/>
    <!-- Air arrows -->
    <text x="514" y="176" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#2B5E5B">AIR →</text>
    <text x="718" y="176" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#2B5E5B">← AIR</text>
    <!-- Seedling right -->
    <line x1="616" y1="126" x2="616" y2="82" stroke="#2F5938" stroke-width="4"/>
    <ellipse cx="596" cy="80" rx="21" ry="9" fill="#589457"/>
    <ellipse cx="636" cy="80" rx="21" ry="9" fill="#589457"/>
    <!-- Dense branching roots stopping neatly at edges -->
    <path d="M616 126 L616 226 M616 146 L568 158 M616 146 L664 158 M616 170 L562 182 M616 170 L670 182 M616 196 L568 212 M616 196 L664 212 M592 152 L578 172 M640 152 L654 172 M588 184 L574 202 M644 184 L658 202" fill="none" stroke="#FAF3E0" stroke-width="2.1" stroke-linecap="round"/>
    <text x="616" y="266" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#2F5938">Brosse de centaines de pointes actives</text>
    <text x="616" y="286" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="#2D3D2E">Reprise immédiate au jardin • 0 plastique • sans tourbe</text>
  </svg>
  <figcaption>Schéma 9.2 — Pourquoi l'auto-cernage à l'air supprime le chignon racinaire et accélère la reprise en pleine terre.</figcaption>
</figure>"##;

const MYTHES_VS_SCIENCE: &str = r##"<figure class="diagram-figure">
  <svg viewBox="0 0 820 340" role="img" aria-labelledby="svg-mythes-title svg-mythes-desc" class="edu-svg">
    <title id="svg-mythes-title">Méthode de la demi-planche témoin pour tester une pratique au jardin</title>
    <desc id="svg-mythes-desc">Protocole simple sur une même planche de 80 cm : moitié A témoin inchangée et moitié B avec la pratique testée, pour comparer objectivement levée, santé et récolte.</desc>

    <rect x="10" y="10" width="800" height="320" rx="10" fill="#FBF8F1" stroke="#DFD5C3" stroke-width="1.5"/>
    <text x="410" y="40" text-anchor="middle" font-family="Georgia, serif" font-size="16.5" font-weight="700" fill="#25201A">La méthode de la « demi-planche témoin »</text>
    <text x="410" y="60" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.2" fill="#594F44">Même sol • Même variété • Même date de semis • Même arrosage</text>

    <!-- Single bed split in half -->
    <rect x="44" y="88" width="356" height="148" rx="8" fill="#EFE8DA" stroke="#B8A98F" stroke-width="1.8"/>
    <rect x="420" y="88" width="356" height="148" rx="8" fill="#E9F2E6" stroke="#2F5938" stroke-width="1.8"/>
    <line x1="410" y1="82" x2="410" y2="244" stroke="#8C3B2B" stroke-width="2.2" stroke-dasharray="6 4"/>

    <text x="222" y="116" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#3D2D20">Moitié A — TÉMOIN (inchangée)</text>
    <text x="222" y="142" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#594F44">Pratique habituelle du jardin</text>
    <text x="222" y="164" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#594F44">(ex. paillis paille classique,</text>
    <text x="222" y="182" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#594F44">arrosage à l'eau de pluie seule)</text>
    <rect x="116" y="198" width="212" height="24" rx="5" fill="#FAF7F0" stroke="#C9BCA5"/>
    <text x="222" y="214" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#3D2D20">Mesure : date levée + kg récoltés</text>

    <text x="598" y="116" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#2F5938">Moitié B — PRATIQUE TESTÉE</text>
    <text x="598" y="142" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#2D3D2E">UN SEUL changement à la fois</text>
    <text x="598" y="164" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#2D3D2E">(ex. extrait de consoude à 10 %,</text>
    <text x="598" y="182" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.8" fill="#2D3D2E">ou nouveau paillis de feuilles broyées)</text>
    <rect x="492" y="198" width="212" height="24" rx="5" fill="#FAF7F0" stroke="#A7C4A0"/>
    <text x="598" y="214" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#2F5938">Mesure : date levée + kg récoltés</text>

    <!-- Bottom conclusion box -->
    <rect x="44" y="258" width="732" height="52" rx="8" fill="#FBF5E6" stroke="#DFD5C3"/>
    <text x="410" y="280" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#8B6318">Pourquoi ce protocole bat toutes les rumeurs :</text>
    <text x="410" y="298" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#3D2D20">Même météo, même terre : si B ne dépasse pas A, vous économisez temps et effort dès la saison suivante !</text>
  </svg>
  <figcaption>Schéma 9.3 — Le réflexe scientifique au potager : ne tester qu'une seule variable à la fois face à un témoin simultané.</figcaption>
</figure>"##;
