import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-faune-defense"]');

if (host) {
  const CLUES = {
    boutis_sanglier: {
      label: "Prairie ou planche labourée en plaques profondes (10–30 cm), tubercules déterrés, empreintes à 4 doigts avec gardes",
      species: "Sanglier (Sus scrofa)",
      priority: "Urgente (dégâts massifs en 1 nuit)",
      legalPro: "Grand gibier (ESOD groupe 3 selon arrêté préfectoral). Déclaration agricole rapide à la FDC possible pour indemnisation (Art. L.426-1 Code env.) et demande de prêt de clôture.",
      legalPerso: "Grand gibier. Pas d'indemnisation agricole FDC pour un potager d'agrément ; seule la prévention physique (ou signalement au maire/louveterie en cas de danger collectif) s'applique.",
      parade: "Clôture électrique basse 3 fils tendus à 20, 40 et 60 cm du sol, électrificateur ≥ 3–5 Joules délivrés (≥ 4 500–5 000 V), prise de terre ≥ 3 piquets galvanisés de 1 m espacés de 3 m (< 300 V) et herbe strictement fauchée sous le fil à 20 cm. Pose préventive AVANT les premiers boutis.",
      avoid: "Éviter un grillage souple seul (soulevé au groin), les répulsifs olfactifs/ultrasons (inefficaces après 1 pluie), l'électrification de fil barbelé (strictement interdite) et l'absence de panneaux jaunes le long d'un chemin public.",
      cls: "is-warn",
    },
    frottis_chevreuil: {
      label: "Écorce arrachée en lambeaux verticaux à 30–90 cm sur jeunes troncs et bourgeons pincés/effilochés jusqu'à 1,20 m",
      species: "Chevreuil (Capreolus capreolus) — voire cerf si dégâts > 1,40 m",
      priority: "Élevée (ceinturage mortel des jeunes fruitiers)",
      legalPro: "Grand gibier chassable soumis à plan de chasse. Dégâts sur vergers/cultures agricoles déclarables à la FDC selon les seuils départementaux.",
      legalPerso: "Grand gibier chassable. Protection individuelle des arbres indispensable ; aucune destruction ni capture hors cadre légal de chasse.",
      parade: "Corset individuel en grillage soudé rigide galvanisé (fil ≥ 1,8–2,0 mm, maille 50×50 ou 50×100 mm), Ø 35–45 cm, hauteur 1,50 m minimum (1,80 m si cerf), ancré solidement sur 2 à 3 piquets robustes en robinier ou châtaignier pendant 5 à 8 ans. Clôture périphérique efficace uniquement à 1,80–2,00 m.",
      avoid: "Éviter les gaines plastiques souples sur un seul bambou (couchées par le brocard en une nuit), les clôtures de 1,20–1,40 m (sautées sans élan) et les savons/cheveux suspendus.",
      cls: "is-warn",
    },
    biseau_lapin: {
      label: "Tiges de choux, salades ou pousses basses coupées NET en biseau à 45° (comme au sécateur) sous 60–70 cm + crottes rondes fibreuses",
      species: "Lapin de garenne (Oryctolagus cuniculus) ou lièvre (Lepus europaeus)",
      priority: "Moyenne à élevée sur semis et jeunes plants",
      legalPro: "Gibier (lapin parfois classé ESOD groupe 3 localement). Interdiction de piéger ou fureter sans autorisation légale / droit de chasse.",
      legalPerso: "Gibier sauvage. Utilisez exclusivement les barrières physiques (grillage enterré, manchons d'arbres) sans pièges illégaux ni poisons.",
      parade: "Autour des planches : grillage maille ≤ 25–30 mm, hauteur 60–80 cm hors sol, impérativement enterré sur 20 cm avec retour en L de 15–20 cm vers l'extérieur. Sur jeunes fruitiers isolés : spirales perforées ou manchons grillagés fine maille de 60 cm (80 cm en secteur enneigé/lièvre).",
      avoid: "Éviter de poser le grillage simplement posé au sol (le lapin creuse dessous en une nuit) et d'oublier de retirer les spirales avant qu'elles n'étranglent le tronc.",
      cls: "is-ok",
    },
    tumulus_campagnol: {
      label: "Tumulus bas, aplatis et excentrés (galerie oblique) + légumes-racines ou jeunes pommiers taillés en pointe de crayon",
      species: "Campagnol terrestre / rat taupier (Arvicola amphibius)",
      priority: "Haute (pullulation rapide possible)",
      legalPro: "Rongeur fouisseur agricole : piégeage mécanique sélectif autorisé sur sa parcelle sans agrément de piégeur gibier. Interdiction stricte d'épandre des anticoagulants hors cadre homologué (et catastrophique pour les rapaces).",
      legalPerso: "Rongeur fouisseur : piégeage mécanique sélectif autorisé dans son jardin. Les rodenticides anticoagulants en plein champ sont strictement interdits aux particuliers !",
      parade: "Stratégie 3 étages : (1) grillage métallique galvanisé maille ≤ 13 mm sous bacs, safran et paniers racinaires des jeunes pommiers ; (2) piégeage mécanique ciblé sans appât (Topcat ou paire de Putange) uniquement dans les galeries actives vérifiées (rebouchées en < 24 h) ; (3) perchoirs à rapaces en T (2,5–3,5 m), nichoirs à chouettes et tas de pierres pour la belette.",
      avoid: "JAMAIS d'anticoagulants (empoisonnement secondaire mortel des chouettes effraies, buses, faucons et renards !), jamais de bornes à ultrasons (inefficaces), jamais de plastique en fond de bac (rongé en 2 min).",
      cls: "is-warn",
    },
    taupiniere_taupe: {
      label: "Taupinières hautes, bien coniques et centrées sur une cheminée verticale, terre très fine sans débris, aucune racine rongée",
      species: "Taupe d'Europe (Talpa europaea) — AUXILIAIRE INSECTIVORE",
      priority: "Très faible (tolérance recommandée !)",
      legalPro: "Mammifère non protégé mais auxiliaire précieux du sol vivant : inutile de la détruire en grande majorité des situations.",
      legalPerso: "Insectivore pur : ne mange JAMAIS vos carottes, pommes de terre ni bulbes ! Tolérance fortement recommandée.",
      parade: "Récupérez la terre fine, aérée et déjà tamisée des taupinières pour vos semis ou pour niveler une pelouse, et rappuyez simplement les jeunes semis éventuellement déchaussés mécaniquement. En sol vivant, la taupe vous débarrasse gratuitement des vers blancs (hannetons), larves de taupins et limaces.",
      avoid: "Ne confondez surtout pas la taupe (conique centrée, carnivore) avec le campagnol terrestre (aplatie excentrée, herbivore) ! Évitez les pétards, gaz, verre pilé et poisons qui polluent le sol vivant.",
      cls: "is-ok",
    },
    oiseaux_choux_semis: {
      label: "Gros semis (pois, maïs, fèves) déterrés en ligne à l'aube, ou feuilles de choux squelettisées ne laissant que la nervure centrale",
      species: "Corvidés (corneilles, freux, pies) sur semis / Pigeon ramier (choux) / Étourneaux (fruits)",
      priority: "Moyenne (fenêtre critique courte de 15 jours)",
      legalPro: "Certains corvidés/pigeons/étourneaux peuvent être classés ESOD (groupes 2–3 selon département), mais toute régulation exige un cadre réglementaire strict. Tous les petits passereaux (mésanges, rouges-gorges) sont strictement protégés (Art. L.411-1).",
      legalPerso: "Ne piégez ni ne tirez jamais les oiseaux au jardin ! Seules les protections physiques sélectives sont légales et durables.",
      parade: "Posez des filets anti-oiseaux (maille ≤ 15–20 mm, fil visible) ou voiles P17 TENDUS COMME UNE PEAU DE TAMBOUR sur arceaux rigides (bords plaqués sous tasseaux ou enterrés). Pour pois/fèves/maïs : semez en plaques alvéolées (godets) et repiquez une fois la graine résorbée ! Sur cerisiers : cerf-volant effaroucheur mobile déplacé tous les 3 jours.",
      avoid: "JAMAIS de filet fin posé de façon lâche jusqu'au sol (étranglement mortel des hérissons protégés, couleuvres et petits oiseaux !). Oubliez les CD suspendus et hiboux en plastique fixes (habituation en 3–5 jours).",
      cls: "is-ok",
    },
    predation_basse_cour: {
      label: "Volailles disparues la nuit sous un grillage creusé/déchiré (plumes coupées net) OU tuées sur place avec fente de 5 cm et œufs volés",
      species: "Renard roux (grillage creusé/déchiré, proies emportées) ou Fouine (fente de 4–5 cm, tuerie sur place, œufs volés)",
      priority: "Critique (sécurité basse-cour)",
      legalPro: "Renard et fouine peuvent être classés ESOD groupe 2 selon les départements : collets et pièges tuants sont strictement réservés aux piégeurs agréés avec déclaration en mairie (les boîtes-pièges de cat. 1 hors bâtiments exigent aussi déclaration en mairie et relève < 2 h après le lever du soleil). Interdiction de capturer pour relâcher ailleurs !",
      legalPerso: "Même en département ESOD, un particulier non agréé n'a PAS le droit de poser un collet ou piège tuant (et une boîte-piège cat. 1 hors bâtiments exige une déclaration préalable en mairie et ne peut jamais servir à déplacer/relâcher l'animal). Sécurisez physiquement le poulailler et le parcours.",
      parade: "Poulailler clos en dur verrouillé chaque soir (trappe automatique vérifiée, zéro ouverture > 3 cm sous toiture contre la fouine). Parcours en grillage soudé rigide (fil ≥ 1,4–1,6 mm, maille ≤ 25×25 mm, hauteur 1,80 m) enterré sur 40 cm ou rabattu en L de 50 cm au sol vers l'extérieur + 2 fils électriques extérieurs à 15 et 35 cm.",
      avoid: "Éviter le grillage hexagonal fin « à poules » (déchiré aux dents par un renard en 2 minutes), les pièges illégaux sans agrément ni déclaration, les poisons et la destruction illégale de blaireaux (gibier) ou de rapaces (strictement protégés).",
      cls: "is-warn",
    },
  };

  const state = {
    tab: "diag",
    clue: "tumulus_campagnol",
    context: "particulier",
    perimeterM: 160,
    wires: 3,
    soilType: "normal",
    vegLoad: "moderee",
    publicRoad: "oui",
    treeCount: 15,
    treeThreat: "campagnol_chevreuil",
    netBedsM2: 24,
  };

  let done = isExerciseCompletedLocal("atelier-faune-defense");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-faune-defense", {
        tab: state.tab,
        clue: state.clue,
        perimeterM: state.perimeterM,
        treeCount: state.treeCount,
      });
    }
  }

  function renderDiagControls() {
    const options = Object.entries(CLUES)
      .map(
        ([k, v]) =>
          `<option value="${k}" ${state.clue === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`
      )
      .join("");
    return `
      <div class="lab-controls-grid">
        <label class="lab-field" style="grid-column: 1 / -1;">
          <span>Indice exact observé sur le terrain</span>
          <select class="season-select" data-s="clue">${options}</select>
        </label>
        <label class="lab-field">
          <span>Votre statut / cadre de la parcelle</span>
          <select class="season-select" data-s="context">
            <option value="particulier" ${state.context === "particulier" ? "selected" : ""}>Jardin potager / verger familial (particulier)</option>
            <option value="agricole" ${state.context === "agricole" ? "selected" : ""}>Parcelle agricole / micro-ferme (exploitant ou cotisant solidaire)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderDiagResults() {
    const c = CLUES[state.clue] || CLUES.tumulus_campagnol;
    const legalTxt = state.context === "agricole" ? c.legalPro : c.legalPerso;
    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Espèce probable diagnostiquée</span>
          <strong class="calc-kpi-val" style="font-size:1.02rem;">${escapeHtml(c.species)}</strong>
          <small>Vérifiez toujours 2 indices croisés avant d'agir</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Niveau de priorité d'intervention</span>
          <strong class="calc-kpi-val" style="font-size:1.02rem;">${escapeHtml(c.priority)}</strong>
          <small>Approche : prévention physique &amp; biodiversité</small>
        </div>
      </div>

      <div class="lab-diagnosis ${c.cls}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.5rem 0;"><strong>Parade mécanique &amp; écologique efficace :</strong> ${escapeHtml(c.parade)}</p>
        <p style="margin:0 0 0.5rem 0;"><strong>Erreurs coûteuses, nuisibles ou illégales à éviter :</strong> ${escapeHtml(c.avoid)}</p>
        <p style="margin:0;"><strong>Cadre légal français (${state.context === "agricole" ? "parcelle agricole" : "particulier"}) :</strong> ${escapeHtml(legalTxt)}</p>
      </div>
    `;
  }

  function renderClotureControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Périmètre à protéger contre les sangliers : <strong data-v-perimeterM>${state.perimeterM} m</strong></span>
          <input type="range" min="40" max="1200" step="20" value="${state.perimeterM}" data-r="perimeterM" />
        </label>
        <label class="lab-field">
          <span>Configuration des fils bas</span>
          <select class="season-select" data-s="wires">
            <option value="3" ${Number(state.wires) === 3 ? "selected" : ""}>3 fils (20 / 40 / 60 cm — recommandé)</option>
            <option value="2" ${Number(state.wires) === 2 ? "selected" : ""}>2 fils (25 / 50 cm — terrain plat dégagé)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Nature du sol (conductivité prise de terre)</span>
          <select class="season-select" data-s="soilType">
            <option value="humide" ${state.soilType === "humide" ? "selected" : ""}>Sol frais à humide (limon / argile fraîche)</option>
            <option value="normal" ${state.soilType === "normal" ? "selected" : ""}>Sol équilibré s'asséchant l'été</option>
            <option value="sec" ${state.soilType === "sec" ? "selected" : ""}>Sol sec, sableux ou très caillouteux</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Pression de végétation sous le fil à 20 cm</span>
          <select class="season-select" data-s="vegLoad">
            <option value="fauchee" ${state.vegLoad === "fauchee" ? "selected" : ""}>Bande paillée / fauchée ras en continu</option>
            <option value="moderee" ${state.vegLoad === "moderee" ? "selected" : ""}>Herbe fauchée toutes les 2–3 semaines</option>
            <option value="dense" ${state.vegLoad === "dense" ? "selected" : ""}>Bordure boisée / repousses rapides</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Bordure d'un chemin ou voie ouverte au public ?</span>
          <select class="season-select" data-s="publicRoad">
            <option value="oui" ${state.publicRoad === "oui" ? "selected" : ""}>Oui (signalisation légale obligatoire)</option>
            <option value="non" ${state.publicRoad === "non" ? "selected" : ""}>Non (parcelle entièrement intérieure)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderClotureResults() {
    const wires = Number(state.wires) || 3;
    const wireLenM = Math.round(state.perimeterM * wires * 1.08);
    const interPosts = Math.ceil(state.perimeterM / 4.5);
    const cornerPosts = 4;
    const isolators = (interPosts + cornerPosts) * wires;
    const vegFactor = state.vegLoad === "dense" ? 1.5 : state.vegLoad === "moderee" ? 1.2 : 1.0;
    const baseJoules = state.perimeterM <= 200 ? 3.0 : state.perimeterM <= 600 ? 4.5 : 6.0;
    const minJoules = +(baseJoules * vegFactor).toFixed(1);
    const earthStakes =
      state.soilType === "sec"
        ? Math.max(4, Math.ceil(minJoules))
        : state.soilType === "normal"
        ? Math.max(3, Math.ceil(minJoules * 0.7))
        : 3;
    const signs = state.publicRoad === "oui" ? Math.max(2, Math.ceil(state.perimeterM / 50)) : 0;
    const wireAdvice =
      state.perimeterM > 250
        ? "Fil acier galvanisé Ø 2,0 mm (< 0,05 Ω/m) ou cordon cuivre-inox (< 0,3 Ω/m) obligatoire pour limiter la chute de tension."
        : "Cordon cuivre-inox haute conductivité (< 0,3 Ω/m) ou fil galva Ø 2,0 mm (évitez les cordons inox bas de gamme > 6 Ω/m).";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Fil conducteur (${wires} rangs + 8 % raccords)</span>
          <strong class="calc-kpi-val">${wireLenM} m</strong>
          <small>${interPosts} piquets intermédiaires (tous les 4,5 m) + ${cornerPosts} angles · ${isolators} isolateurs</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Électrificateur minimal (délivré sur 500 Ω)</span>
          <strong class="calc-kpi-val">≥ ${minJoules.toFixed(1).replace(".", ",")} Joules</strong>
          <small>Cible permanente sur la ligne : ≥ 4 500–5 000 V</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Prise de terre galvanisée (piquets 1 m)</span>
          <strong class="calc-kpi-val">${earthStakes} piquets (espacés de 3 m)</strong>
          <small>Contrôle voltmètre sous court-circuit : &lt; 300 V</small>
        </div>
      </div>

      <div class="lab-diagnosis ${state.vegLoad === "dense" || state.soilType === "sec" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Conducteur &amp; pose :</strong> ${escapeHtml(wireAdvice)} Posez les fils à <strong>${wires === 3 ? "20 / 40 / 60 cm" : "25 / 50 cm"}</strong> et activez la clôture <strong>AVANT</strong> les premiers dégâts.</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Point critique n° 1 :</strong> ${state.soilType === "sec" ? "en sol sec ou caillouteux, ajoutez un fil de retour relié aux piquets de terre (système +/−) pour garantir un choc franc même en août !" : "enfoncez les piquets de terre dans le coin le plus frais/humide (pied d'un mur nord ou sortie de gouttière)."} Fauchez impérativement sous le fil bas.</p>
        <p style="margin:0;"><strong>Conformité légale :</strong> ${signs > 0 ? `prévoyez <strong>${signs} panneaux jaunes « Clôture électrique »</strong> (1 tous les 50 m + accès).` : "pas de panneau public obligatoire en parcelle strictement intérieure, mais conseillé aux entrées."} <strong>Interdiction absolue d'électrifier du fil barbelé !</strong></p>
      </div>
    `;
  }

  function renderVergerControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Nombre de jeunes arbres fruitiers à protéger : <strong data-v-treeCount>${state.treeCount} arbre${state.treeCount > 1 ? "s" : ""}</strong></span>
          <input type="range" min="1" max="60" step="1" value="${state.treeCount}" data-r="treeCount" />
        </label>
        <label class="lab-field">
          <span>Pression faune sur le verger</span>
          <select class="season-select" data-s="treeThreat">
            <option value="chevreuil" ${state.treeThreat === "chevreuil" ? "selected" : ""}>Chevreuil seul (frottis &amp; abroutissement)</option>
            <option value="cerf" ${state.treeThreat === "cerf" ? "selected" : ""}>Chevreuil + cerf élaphe (hauteur 1,80 m)</option>
            <option value="lapin" ${state.treeThreat === "lapin" ? "selected" : ""}>Lapin de garenne / lièvre (écorçage basal)</option>
            <option value="campagnol_chevreuil" ${state.treeThreat === "campagnol_chevreuil" ? "selected" : ""}>Chevreuil + campagnol terrestre (combo complet)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Surface de planches potagères sous filet anti-oiseaux tendu : <strong data-v-netBedsM2>${state.netBedsM2} m²</strong></span>
          <input type="range" min="0" max="100" step="4" value="${state.netBedsM2}" data-r="netBedsM2" />
        </label>
      </div>
    `;
  }

  function renderVergerResults() {
    const n = state.treeCount;
    const isRabbitOnly = state.treeThreat === "lapin";
    const isCerf = state.treeThreat === "cerf";
    const hasVole = state.treeThreat === "campagnol_chevreuil";

    const corsetH = isRabbitOnly ? "0,60–0,80 m" : isCerf ? "1,80 m" : "1,50 m";
    const meshRollM = isRabbitOnly ? +(n * 0.75).toFixed(1) : +(n * 1.45).toFixed(1);
    const stakesPerTree = isRabbitOnly ? 1 : isCerf ? 3 : 2;
    const totalStakes = n * stakesPerTree;
    const voleMeshM2 = hasVole ? +(n * 1.8).toFixed(1) : 0;
    const perches = hasVole ? Math.max(2, Math.ceil(n / 12)) : 1;

    // Net over arches: ~1.65x bed surface to allow arch height + secured ground edges
    const netSurfaceM2 = state.netBedsM2 > 0 ? Math.round(state.netBedsM2 * 1.65) : 0;
    const bedLinearM = state.netBedsM2 > 0 ? Math.round(state.netBedsM2 / 0.8) : 0;
    const arches = bedLinearM > 0 ? Math.ceil(bedLinearM / 1.5) + 1 : 0;

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">${isRabbitOnly ? "Manchons maille ≤ 25 mm (ou spirales)" : "Grillage soudé rigide (corsets Ø 40 cm)"}</span>
          <strong class="calc-kpi-val">${meshRollM.toFixed(1).replace(".", ",")} ml · H ${corsetH}</strong>
          <small>${totalStakes} piquets robinier/châtaignier (${stakesPerTree}/arbre)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">${hasVole ? "Paniers racinaires anti-campagnol (≤ 13 mm)" : "Auxiliaires &amp; perchoirs à rapaces"}</span>
          <strong class="calc-kpi-val">${hasVole ? `${voleMeshM2.toFixed(1).replace(".", ",")} m² grillage` : `${perches} perchoir en T`}</strong>
          <small>${hasVole ? `+ ${perches} perchoirs en T (2,5–3,5 m) + pièges Topcat/Putange` : "Installation gratuite d'affût pour buses &amp; faucons"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Filet anti-oiseaux TENDU (maille ≤ 15–20 mm)</span>
          <strong class="calc-kpi-val">${netSurfaceM2 > 0 ? `${netSurfaceM2} m²` : "Non demandé"}</strong>
          <small>${arches > 0 ? `≈ ${arches} arceaux rigides (tous les 1,5 m sur ${bedLinearM} ml de planches)` : "Ajustez la surface de planches si besoin"}</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Pose des corsets :</strong> ${isRabbitOnly ? "plaquez bien la base du manchon au sol (contrôle hivernal pour ne pas étrangler le tronc) et montez à 80 cm si neige ou lièvres." : `laissez un cylindre large (Ø 40 cm) sur ${stakesPerTree} piquets plantés à l'extérieur du grillage pour encaisser les frottis de bois pendant 5 à 8 ans.`}</p>
        ${hasVole ? `<p style="margin:0 0 0.45rem 0;"><strong>Anti-campagnol sans poison :</strong> formez des paniers de Ø 50–60 cm × 45 cm en grillage galvanisé NON plastifié (maille ≤ 13 mm), dépassant de 5 cm au collet ; couplez avec les perchoirs en T et le piégeage mécanique des galeries actives (ZÉRO anticoagulant).</p>` : ""}
        <p style="margin:0;"><strong>Règle de sécurité filets :</strong> tendez toujours le filet sur les arceaux et plaquez les bords sous tasseaux ou pierres — <strong>jamais de filet mou traînant au sol</strong> où hérissons et oiseaux s'étranglent.</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Outil 3-en-1";
    }
    const vPerim = host.querySelector("[data-v-perimeterM]");
    if (vPerim) vPerim.textContent = `${state.perimeterM} m`;
    const vTrees = host.querySelector("[data-v-treeCount]");
    if (vTrees) vTrees.textContent = `${state.treeCount} arbre${state.treeCount > 1 ? "s" : ""}`;
    const vBeds = host.querySelector("[data-v-netBedsM2]");
    if (vBeds) vBeds.textContent = `${state.netBedsM2} m²`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "diag"
          ? renderDiagResults()
          : state.tab === "cloture"
          ? renderClotureResults()
          : renderVergerResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "diag"
        ? renderDiagControls()
        : state.tab === "cloture"
        ? renderClotureControls()
        : renderVergerControls();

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

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Coexistence faune sauvage &amp; défenses • Chapitre 19.6</p>
        <h3>Diagnostiqueur d'indices terrain &amp; Dimensionneur de défenses légales</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="diag">1. Diagnostiquer un indice</button>
      <button type="button" class="pill-btn" data-tab="cloture">2. Clôture anti-sanglier</button>
      <button type="button" class="pill-btn" data-tab="verger">3. Corsets verger &amp; filets</button>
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
