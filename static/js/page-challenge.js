import { escapeHtml, isAuthenticated, loadGardenProfileLocal } from "./app.js";
import { shuffleArray } from "./widget-common.js";

const LOCAL_CHALLENGE_KEY = "maraichage_challenge_best_v1";

const CLIMATES = {
  tempere: {
    label: "Tempéré de plaine",
    springFrostRisk: "mi-mai",
    summerHeatDelta: 0,
    rainBonus: 0,
  },
  oceanique: {
    label: "Océanique (humide & doux)",
    springFrostRisk: "fin avril",
    summerHeatDelta: -3,
    rainBonus: 8,
  },
  continental: {
    label: "Continental / Montagne",
    springFrostRisk: "fin mai",
    summerHeatDelta: 0,
    rainBonus: 3,
  },
  mediterraneen: {
    label: "Méditerranéen (chaud & sec)",
    springFrostRisk: "mi-avril",
    summerHeatDelta: 6,
    rainBonus: -10,
  },
};

const SOILS = {
  franc: { label: "Sol franc équilibré", soilBonus: 5, waterBonus: 0 },
  argileux: { label: "Sol argileux (riche mais lourd)", soilBonus: 0, waterBonus: 6 },
  limoneux: { label: "Sol limoneux (fertile mais battant)", soilBonus: 2, waterBonus: 1 },
  sableux: { label: "Sol sableux (filtrant & rapide)", soilBonus: -4, waterBonus: -6 },
};

const SCENARIOS = {
  potager: {
    label: "Potager — 4 planches permanentes (12,8 m²)",
    shortLabel: "Potager 4 planches",
    desc: "Vous disposez de <strong>4 planches permanentes (12,8 m²)</strong>, d'un cabanon et de vos six outils manuels. Prenez une décision par mois et voyez comment réagissent votre sol, votre eau, vos auxiliaires et votre panier.",
    cover: "/static/img/chronique-quatre-planches.webp",
    coverAlt: "Quatre planches permanentes en plein été",
    harvestMax: 55,
    harvestLow: 38,
    harvestUnit: " kg",
    summaryVerb: "récolté",
    summaryUnit: "de légumes bio sur vos 4 planches",
    startBtn: "Démarrer la saison (Janvier → Décembre)",
    turnPrefix: "Mois",
    gauges: ["Santé du sol", "Réserve d'eau", "Biodiversité", "Récoltes cumulées"],
  },
  microferme: {
    label: "Micro-ferme autonome — Potager, verger, élevage, eau & énergie",
    shortLabel: "Micro-ferme autonome",
    desc: "Pilotez une <strong>micro-ferme autonome complète</strong> de janvier à décembre : verger &amp; vigne PIWI, basse-cour &amp; ruches, potager vivrier, clôtures, bois de chauffe, phytoépuration, solaire autonome, conserves sûres et résilience hivernale.",
    cover: "/static/img/verger-potager-bande-fleurie.webp",
    coverAlt: "Micro-ferme autonome combinant verger, potager et haies nourricières",
    harvestMax: 72.5,
    harvestLow: 48,
    harvestUnit: " kg",
    summaryVerb: "récolté",
    summaryUnit: "de productions vivrières (potager, verger, œufs, miel & réserves)",
    startBtn: "Démarrer la saison (Janvier → Décembre)",
    turnPrefix: "Mois",
    gauges: ["Santé du sol", "Réserve d'eau", "Biodiversité", "Récoltes cumulées"],
  },
  proBfr: {
    label: "Maraîchage pro — Trésorerie (BFR), plan de culture & équipe (12 mois)",
    shortLabel: "Maraîchage pro & BFR",
    desc: "Installez et pilotez une <strong>micro-ferme maraîchère bio-intensive de 2 500 m²</strong> : matelas de trésorerie (creux BFR d'avril-mai), choix micro-BA/réel, mix AMAP/marché/chefs, embauche TESA, ergonomie post-récolte, climat 2050 et prévention du burn-out.",
    cover: "/static/img/tresorerie-bfr-comptabilite-ferme.webp",
    coverAlt: "Bureau paysan de pilotage de trésorerie BFR et plan de culture",
    harvestMax: 42,
    harvestLow: 28,
    harvestUnit: " k€",
    summaryVerb: "encaissé",
    summaryUnit: "de chiffre d'affaires annuel sur 2 500 m²",
    startBtn: "Démarrer l'exercice annuel (Janvier → Décembre)",
    turnPrefix: "Mois",
    gauges: ["Trésorerie & BFR", "Sol & itinéraires", "Équipe & légalité", "Chiffre d'affaires"],
  },
  crise15j: {
    label: "15 jours hors réseau — Gestion de crise & coupure longue (J1 → J15)",
    shortLabel: "15 j hors réseau (Crise)",
    desc: "Une tempête hivernale coupe <strong>électricité, eau courante et télécoms pour 15 jours</strong>. Gérez sereinement eau potable (3 L/pers./j), congélateur, poêle &amp; détecteur CO, batteries LiFePO₄, radio PMR446, alerte crue, premiers secours et entraide de hameau.",
    cover: "/static/img/securite-incendie-ramonage-old-coupe-feu.webp",
    coverAlt: "Maison rurale résiliente équipée pour une coupure prolongée",
    harvestMax: 15,
    harvestLow: 11,
    harvestUnit: " j",
    summaryVerb: "assuré",
    summaryUnit: "d'autonomie sereine et sécurisée sans réseau",
    startBtn: "Lancer la simulation (Jour 1 → Jour 15)",
    turnPrefix: "Étape",
    gauges: ["Eau & hygiène", "Énergie & chaleur", "Sécurité & santé", "Autonomie sécurisée"],
  },
};


function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function buildTurns(climateKey, soilKey, seedRoll) {
  const isArgile = soilKey === "argileux";
  const isMed = climateKey === "mediterraneen";
  const isCont = climateKey === "continental";
  const isOcean = climateKey === "oceanique";
  const hailEvent = seedRoll % 2 === 0;

  return [
    {
      month: "Janvier",
      season: "Hiver",
      image: "/static/img/varietes-catalogue-graines.webp",
      title: "Commander vos graines et planifier la rotation",
      event: isCont
        ? "Le sol est gelé sous la neige. En climat continental, vos gelées durent jusqu'à fin mai et reviennent dès fin septembre."
        : "Vos 4 planches dorment sous leurs feuilles mortes. C'est l'heure de composer votre panier de graines pour l'année.",
      choices: [
        {
          label: isCont
            ? "Choisir 8 sachets bio reproductibles dont des tomates hâtives (55–60 j) et tester mes vieux sachets sur essuie-tout"
            : "Composer un panier sobre de 8 sachets bio reproductibles adaptés à mes 4 groupes de rotation + test des vieux sachets",
          effects: { soil: 4, water: 2, bio: 5, harvest: 2 },
          lesson:
            "Excellent départ (Ch. 10.1 & 5.1) : un panier sobre, des variétés adaptées au climat et un test germinatif évitent les semis perdus et le découragement.",
        },
        {
          label: "Acheter 25 sachets variés (y compris variétés tardives exotiques) sans plan de rotation précis",
          effects: { soil: -3, water: -2, bio: 0, harvest: 0.5 },
          lesson:
            "Piège classique d'année 1 : trop d'espèces dispersent votre attention et les variétés trop tardives peinent à mûrir avant l'automne (Ch. 10.1).",
        },
        {
          label: "Ressemer uniquement un vieux sachet de panais de 4 ans et des graines récupérées sur une courge achetée au marché",
          effects: { soil: 0, water: 0, bio: -2, harvest: -1 },
          lesson:
            "Double risque : le panais ne germe plus passé 2 ans, et une courge allogame non certifiée peut s'être hybridée avec une coloquinte amère (Ch. 8.2 & 10.1).",
        },
      ],
    },
    {
      month: "Février",
      season: "Fin d'hiver",
      image: "/static/img/abris-saison-froide.webp",
      title: "Premiers semis au chaud et préparation du matériel",
      event:
        "Les jours rallongent. Vous voulez avancer vos premiers plants (laitues, tomates ou fèves) et préparer vos outils.",
      choices: [
        {
          label: "Affûter le sarcloir à 25–30° et le sécateur à 20–25° (biseau extérieur seul), installer une cuve opaque sur le cabanon et préparer un châssis lumineux pour les mottes",
          effects: { soil: 3, water: 12, bio: 2, harvest: 2.5 },
          lesson:
            "Anticiper la récupération d'eau de pluie avant le printemps et affûter ses outils fait gagner des heures et sécurise tout l'été (Ch. 2.2 & 10.3).",
        },
        {
          label: "Semer mes tomates dès le 10 février dans le salon chauffé à 22 °C, loin de la fenêtre",
          effects: { soil: 0, water: 0, bio: 0, harvest: -1 },
          lesson:
            "Trop tôt et pas assez lumineux ! Les plants filent en tiges pâles et faibles : mieux vaut semer en mars ou sortir au frais lumineux dès la levée (Ch. 5.2).",
        },
        {
          label: "Retourner toute la parcelle à la bêche dès le dégel pour « aérer en profondeur »",
          effects: { soil: -14, water: -6, bio: -8, harvest: 0 },
          lesson:
            "Retourner la terre en hiver asphyxie la vie aérobie de surface, détruit les galeries de vers anéciques et remonte des milliers de graines d'adventices (Ch. 1.2–1.3).",
        },
      ],
    },
    {
      month: "Mars",
      season: "Début du printemps",
      image: "/static/img/grelinette-ergonomie.webp",
      title: isArgile ? "Pluie récente sur votre sol argileux" : "Ouverture de la saison sur les 4 planches",
      event: isArgile
        ? "Il a plu toute la semaine : la terre argileuse colle encore fortement aux bottes, mais vous avez hâte de passer la grelinette."
        : "Le sol s'est bien ressuyé (10 °C). C'est le moment de lancer les cultures rustiques (pois, radis, épinards, laitues).",
      choices: [
        {
          label: isArgile
            ? "Attendre 4 jours que la terre soit ressuyée, puis greliner en douceur sans retourner et semer pois, radis et épinards"
            : "Passer la grelinette en douceur, étaler 1 à 2 cm de compost mûr sur la planche Fruits et semer pois ramés, radis et épinards",
          effects: { soil: 9, water: 3, bio: 4, harvest: 4.5 },
          lesson:
            "Parfait ! Respecter le ressuyage protège les grumeaux du complexe argilo-humique, et les espèces rustiques démarrent dès 5–6 °C (Ch. 1.2–1.3 & 8.1).",
        },
        {
          label: isArgile
            ? "Passer la grelinette tout de suite dans la boue pour ne pas prendre de retard"
            : "Apporter 8 cm de fumier frais sur les 4 planches, y compris celle des carottes et oignons",
          effects: { soil: -12, water: -4, bio: -5, harvest: 1 },
          lesson: isArgile
            ? "Travailler une argile collante détruit la structure poreuse pour des mois (Ch. 1.2 & 10.2)."
            : "Le fumier frais fait fourcher les carottes et pourrir les oignons ; on réserve le compost mûr aux légumes-fruits (Ch. 4.1).",
        },
        {
          label: "Ne rien semer du tout avant fin mai pour être absolument sûr qu'il ne gèle plus",
          effects: { soil: 1, water: 2, bio: 0, harvest: -2 },
          lesson:
            "Dommage ! Pois, fèves, radis, laitues et épinards tolèrent de petites gelées et offrent deux mois de récoltes gratuites au printemps (Ch. 8.1).",
        },
      ],
    },
    {
      month: "Avril",
      season: "Printemps",
      image: "/static/img/faux-semis-trois-etapes.webp",
      title: "Faux-semis de carottes & première offensive des limaces",
      event:
        "Les pluies douces d'avril réveillent à la fois les graines d'adventices sur la planche 3 et une armée de limaces autour de vos jeunes laitues.",
      choices: [
        {
          label: "Pratiquer un faux-semis (scalpage à 2 cm au fil blanc) avant les carottes + repiquer des laitues en mottes vigoureuses (collet dégagé, arrosage le matin)",
          effects: { soil: 6, water: 2, bio: 6, harvest: 5.5 },
          lesson:
            "Double coup de maître ! Le faux-semis divise le désherbage des carottes par 5 (Ch. 3.3), et des plants vigoureux au collet sec résistent bien aux limaces (Ch. 11.1).",
        },
        {
          label: "Semer les carottes directement dans les herbes levées et saupoudrer du marc de café pur partout contre les limaces",
          effects: { soil: -2, water: -2, bio: -1, harvest: 1.5 },
          lesson:
            "Les adventices étouffent vite les carottes lentes (15–21 j), et la caféine du marc frais inhibe la germination sans bloquer les limaces sous la pluie (Ch. 9.3).",
        },
        {
          label: "Épandre des granulés anti-limaces chimiques au métaldéhyde sur tout le potager",
          effects: { soil: -4, water: 0, bio: -18, harvest: 3 },
          lesson:
            "Le métaldéhyde intoxique hérissons, carabes et oiseaux auxiliaires : en bio manuel, on mise sur plants forts, paillis écarté et carabes (Ch. 7.1).",
        },
      ],
    },
    {
      month: "Mai",
      season: "Saints de glace",
      image: "/static/img/abris-saison-froide.webp",
      title: isMed
        ? "Coup de frais nocturne (+1 °C) & plantation des frileuses"
        : "Alerte gelée tardive (−2 °C) & plantation des frileuses",
      event: isMed
        ? "Le printemps est déjà chaud, mais une descente d'air frais surprise annonce +1 °C à l'aube sur vos jeunes tomates et courgettes."
        : "Vos tomates et courgettes sont prêtes, mais la météo annonce une nuit claire à −2 °C autour du 12 mai !",
      choices: [
        {
          label: "Attendre le passage du coup de froid (ou poser un double voile P17 sur arceaux sans toucher les feuilles), puis planter à 60 cm d'écart avec tige de tomate enterrée",
          effects: { soil: 4, water: 2, bio: 4, harvest: 7 },
          lesson:
            "Gestion impeccable ! Le double P17 sur arceaux gagne +2 à +3 °C, et espacer les tomates à 60 cm prévient le mildiou tout l'été (Ch. 6.2 & 10.2).",
        },
        {
          label: isMed
            ? "Planter très serré (12 tomates sur 4 m) sans voile de protection malgré le coup de froid nocturne"
            : "Planter dès le 2 mai très serré (12 tomates sur 4 m) sans protection pour gagner deux semaines",
          effects: { soil: -2, water: -4, bio: -2, harvest: 1 },
          lesson: isMed
            ? "Double pénalité : le choc thermique (+1 °C) bloque la reprise des jeunes plants frileux, et des tomates serrées à 30 cm s'étouffent dans l'humidité estivale (Ch. 7.2 & 11.1)."
            : "Double pénalité : le gel tardif brûle les jeunes tiges, et des tomates serrées à 30 cm s'étouffent dans l'humidité estivale (Ch. 7.2 & 11.1).",
        },
        {
          label: isMed
            ? "Poser une bâche plastique directement collée sur les jeunes feuilles la veille du coup de frais"
            : "Poser une bâche plastique directement collée sur les jeunes feuilles la veille du gel",
          effects: { soil: 0, water: 0, bio: 0, harvest: 2.5 },
          lesson: isMed
            ? "Le plastique humide collé au feuillage favorise la condensation glacée et le refroidissement radiatif : utilisez toujours un voile P17 respirant sur arceaux (Ch. 10.2)."
            : "Le plastique humide posé contre les feuilles gèle les tissus par conduction : utilisez toujours un voile P17 respirant sur arceaux (Ch. 10.2).",
        },
      ],
    },
    {
      month: "Juin",
      season: "Début d'été",
      image: "/static/img/auxiliaires-potager-planche.webp",
      title: "Colonie de pucerons sur fèves & installation du paillage d'été",
      event:
        "Vos fèves et jeunes haricots se couvrent de pucerons noirs, tandis que le soleil commence à chauffer la terre entre les rangs.",
      choices: [
        {
          label: "Pincer le sommet des fèves, observer l'arrivée des larves de coccinelles/syrphes pendant 10 jours et poser 10 cm de paillis sur sol humide + filet 0,8 mm sur carottes/poireaux",
          effects: { soil: 8, water: 12, bio: 12, harvest: 7.5 },
          lesson:
            "Le réflexe du sol vivant ! Attendre le décalage naturel proie-prédateur préserve vos alliés, le filet 0,8 mm bloque la mouche de la carotte, et 10 cm de paillis divisent l'arrosage par deux (Ch. 6.1 & 7.1).",
        },
        {
          label: "Pulvériser immédiatement un insecticide naturel (pyrèthre) sur toutes les planches pour éradiquer chaque puceron",
          effects: { soil: 0, water: -2, bio: -16, harvest: 4 },
          lesson:
            "Effet rebond garanti ! Même d'origine végétale, un insecticide à large spectre tue coccinelles et syrphes — les pucerons reviennent deux fois plus nombreux (Ch. 7.1).",
        },
        {
          label: "Laisser la terre nue tout l'été et arroser légèrement 5 minutes chaque soir sur les feuilles",
          effects: { soil: -8, water: -16, bio: -4, harvest: 3 },
          lesson:
            "Sol nu + petits arrosages quotidiens = racines superficielles, croûte de battance, gaspillage d'eau et porte ouverte au mildiou (Ch. 6.1).",
        },
      ],
    },
    {
      month: "Juillet",
      season: "Plein été",
      image: "/static/img/voile-ombrage-canicule.webp",
      title: isOcean
        ? "Alternance pluies chaudes et éclaircies sur les tomates"
        : "Vague de canicule (38 °C) & coulure des fleurs",
      event: isOcean
        ? "Trois jours de bruine douce (19 °C) suivis de chaleur : les premières feuilles basses des tomates touchent le sol humide."
        : "Cinq jours à 38 °C ! Les feuilles de courgettes pendent à 15 h et quelques fleurs de tomates tombent sans former de fruits.",
      choices: [
        {
          label: isOcean
            ? "Effeuiller proprement les 30 cm bas par temps sec, poser un abri parapluie ouvert au vent et arroser strictement au pied"
            : "Tendre un voile d'ombrage 30–50 % sur salades/tomates, garder 10 cm de paillis, arroser copieusement au pied le soir et vérifier la turgescence à 7 h",
          effects: { soil: 6, water: 8, bio: 5, harvest: 9.5 },
          lesson: isOcean
            ? "Vous avez brisé le microclimat favorable aux spores aéroportées du mildiou (Phytophthora) et aux éclaboussures telluriques (alternariose/septoriose) sans une goutte de cuivre (Ch. 7.2) !"
            : "Parfait ! L'ombrage fait chuter la température foliaire de 5 °C, évite la coulure thermique et stoppe le cul noir lié aux à-coups d'eau (Ch. 10.2 & 7.2).",
        },
        {
          label: "Arroser abondamment tout le feuillage au jet à 14 h en plein soleil pour rafraîchir le potager",
          effects: { soil: -3, water: -16, bio: -2, harvest: 4.5 },
          lesson:
            "Arroser en plein cagnard évapore près de la moitié de l'eau avant qu'elle n'atteigne les racines et favorise les maladies foliaires (mildiou aéroporté sur feuilles humides et éclaboussures d'alternariose ; Ch. 6.1).",
        },
        {
          label: "Retirer toutes les feuilles autour des grappes de tomates pour que le soleil tape fort sur les fruits",
          effects: { soil: -1, water: -4, bio: 0, harvest: 3.5 },
          lesson:
            "Dénuder les grappes provoque des coups de soleil (taches blanches sèches) et prive les tomates des sucres fabriqués par la photosynthèse des feuilles (Ch. 6.2) !",
        },
      ],
    },
    {
      month: "Août",
      season: "Été & vacances",
      image: hailEvent ? "/static/img/grele-plantes-secours.webp" : "/static/img/vacances-ete-potager.webp",
      title: hailEvent
        ? "Orage de grêle surprise puis départ en vacances (12 jours)"
        : "Préparer 14 jours de vacances d'été sans stress",
      event: hailEvent
        ? "Un orage de grêle perce les feuilles de courgettes et casse une tête de tomate — et vous partez 12 jours en vacances la semaine suivante !"
        : "Vos courgettes, haricots et tomates donnent à plein régime, mais vous partez 14 jours en vacances demain matin.",
      choices: [
        {
          label: hailEvent
            ? "Attendre 48 h, tailler juste les tiges brisées (garder feuilles trouées vertes, zéro engrais azoté), récolter à blanc, pailler 12 cm + oyas et confier les récoltes au voisin"
            : "Récolter à blanc courgettes/haricots/tomates mûres, renforcer le paillis à 12 cm, arroser profondément, remplir les oyas et offrir les récoltes à un voisin",
          effects: { soil: 5, water: 8, bio: 4, harvest: 8.5 },
          lesson: hailEvent
            ? "Exemplaire (Ch. 10.2 & 11.1) ! Les feuilles trouées continuent la photosynthèse, récolter à blanc maintient la floraison, et le trio paillis + oyas + voisin sauve les vacances."
            : "Exemplaire (Ch. 11.1) ! Récolter à blanc maintient la floraison pendant votre absence, et le trio paillis épais + oyas + voisin sauve les vacances.",
        },
        {
          label: "Semer une grande planche de carottes juste avant de partir et laisser les courgettes grossir sur pied",
          effects: { soil: -1, water: -6, bio: 0, harvest: 2 },
          lesson:
            "Un semis frais grille en 48 h sans brumisation, et des courgettes de 3 kg envoient un signal hormonal stoppant toute nouvelle fleur (Ch. 11.1) !",
        },
        {
          label: hailEvent
            ? "Arracher toutes les feuilles trouées et doper à l'engrais azoté rapide (sang séché / guano) avant de fermer le portail"
            : "Retirer le paillage pour que la pluie pénètre mieux et apporter une forte dose d'engrais azoté rapide avant de partir",
          effects: { soil: -3, water: -4, bio: -3, harvest: 1.5 },
          lesson: hailEvent
            ? "Défolier affaiblit la cicatrisation et un excès d'azote rapide sur plaies produit des tissus tendres vulnérables aux champignons opportunistes (Ch. 10.2)."
            : "Retirer le paillis accélère le dessèchement du sol en plein été, et un excès d'azote rapide sans suivi d'arrosage stresse les plantes et attire les pucerons (Ch. 6.1 & 11.1).",
        },
      ],
    },
    {
      month: "Septembre",
      season: "Début d'automne",
      image: "/static/img/campagnol-oiseaux-protection.webp",
      title: "Relais d'automne-hiver & visite d'un campagnol",
      event:
        "Une belle laitue de la planche 4 fane brutalement (racine rongée nette par en dessous), tandis que la planche 2 (haricots) se libère.",
      choices: [
        {
          label: "Couper les haricots au ras du sol (nodosités en terre), semer mâche & épinards sur sol ferme, engrais vert sur P2 et piégeage mécanique / perchoir rapace (0 poison) contre le campagnol",
          effects: { soil: 9, water: 4, bio: 10, harvest: 6 },
          lesson:
            "Maîtrise totale ! Vous gardez l'azote des Fabacées, préparez vos récoltes d'hiver dès septembre et régulez le campagnol sans empoisonner chouettes ni chats (Ch. 8.1 & 10.3).",
        },
        {
          label: "Bêcher profond la planche de haricots et laisser les 2 planches vides nues jusqu'en mars",
          effects: { soil: -10, water: -5, bio: -5, harvest: 1 },
          lesson:
            "Double perte : vous ratez mâche et épinards d'hiver et vous exposez la terre nue au lessivage des pluies d'automne (Ch. 8.1 & 11.1).",
        },
        {
          label: "Déposer des appâts anticoagulants dans les galeries de campagnols pour aller vite",
          effects: { soil: -2, water: 0, bio: -18, harvest: 3 },
          lesson:
            "Les anticoagulants provoquent l'empoisonnement secondaire des rapaces, renards, chats et hérissons — vos meilleurs alliés durables contre les rongeurs (Ch. 10.3) !",
        },
      ],
    },
    {
      month: "Octobre",
      season: "Automne",
      image: "/static/img/lactofermentation-bocaux.webp",
      title: "Abondance de courges, choux et carottes : zéro gaspillage !",
      event:
        "Avant les premières gelées, vous récoltez potimarrons, choux pommés, carottes et les dernières tomates encore vertes.",
      choices: [
        {
          label: "Affiner les courges 15 j au chaud puis stocker à 14 °C au sec, ranger carottes en sable frais (3 °C) et lancer 3 bocaux de chou/carottes lactofermentés (sel 2–3 %)",
          effects: { soil: 3, water: 2, bio: 2, harvest: 9 },
          lesson:
            "Zéro gaspillage et zéro électricité ! Chaque famille a son climat de garde, et la lactofermentation (pH < 4,5) préserve vitamines et croquant pour tout l'hiver (Ch. 10.4).",
        },
        {
          label: "Entasser courges, oignons et carottes ensemble dans une cave froide et très humide à 3 °C",
          effects: { soil: 0, water: 0, bio: 0, harvest: 3 },
          lesson:
            "Courges et oignons pourrissent à l'humidité ! Séparez toujours les courges (12–16 °C sec), les oignons (0–4 °C / hors gel très sec) et les racines (cave fraîche humide 1–5 °C ; Ch. 10.4).",
        },
        {
          label: "Laisser les potimarrons dehors jusqu'aux premières gelées de novembre pour qu'ils grossissent encore",
          effects: { soil: 0, water: 0, bio: 0, harvest: 1 },
          lesson:
            "Un seul coup de gel détruit les cellules de l'écorce des courges : elles pourrissent ensuite en moins de 15 jours (Ch. 10.2 & 10.4).",
        },
      ],
    },
    {
      month: "Novembre",
      season: "Fin d'automne",
      image: "/static/img/mare-haie-biodiversite.webp",
      title: "Couvrir les planches et préparer les abris d'hiver",
      event:
        "Les feuilles mortes tapissent le jardin. Les premières gelées blanches approchent et vos mâches et poireaux sont en place.",
      choices: [
        {
          label: "Étaler 1 cm de compost mûr + 10 cm de feuilles mortes sur les planches libres, poser un voile P17 sur la mâche, vidanger la cuve hors gel et laisser une bordure sauvage pour les auxiliaires",
          effects: { soil: 10, water: 6, bio: 10, harvest: 3.5 },
          lesson:
            "L'hiver prépare le printemps ! Sol protégé du lessivage, cuve sauvée du gel, récoltes d'hiver assurées et gîte préservé pour coccinelles et carabes (Ch. 8.2 & 10.3).",
        },
        {
          label: "Tout nettoyer au cordeau (tiges sèches, tas de feuilles, herbes de bordure) et laisser la cuve pleine d'eau robinet fermé",
          effects: { soil: -6, water: -10, bio: -10, harvest: 1.5 },
          lesson:
            "Un jardin stérile prive les auxiliaires d'abri hivernal, et l'eau qui gèle dans une cuve pleine éclate vannes et parois (Ch. 10.3).",
        },
        {
          label: "Enfouir profondément 15 cm de broyat de bois frais dans la terre des futures planches de printemps",
          effects: { soil: -6, water: 2, bio: 0, harvest: 1 },
          lesson:
            "Le bois frais (BRF) se pose toujours en surface, jamais enfoui : mélangé à la terre, son C/N élevé déclenche une faim d'azote au printemps (Ch. 6.1 & 12.2) !",
        },
      ],
    },
    {
      month: "Décembre",
      season: "Bilan & cap sur l'année 2",
      image: "/static/img/schema-analyse-sol-labo.webp",
      title: "Récoltes d'hiver, bilan du carnet et rotation de l'année 2",
      event:
        "Vous récoltez vos derniers poireaux, carottes sous feuilles et mâche sous P17. C'est le moment de faire le bilan et d'envisager l'année 2.",
      choices: [
        {
          label: "Consigner le bilan dans mon carnet, faire tourner les 4 groupes d'un cran, et prévoir une petite mare ou une analyse de sol si j'agrandis au printemps",
          effects: { soil: 6, water: 4, bio: 8, harvest: 3 },
          lesson:
            "Boucle parfaite ! Votre carnet d'année 1 + la rotation sur 4 ans + une approche mesurée construisent un sol toujours plus fertile chaque année (Ch. 11.1 & 11.2).",
        },
        {
          label: "Replanter tomates et pommes de terre exactement sur la même planche l'an prochain puisque les tuteurs y sont déjà",
          effects: { soil: -6, water: 0, bio: -4, harvest: 0.5 },
          lesson:
            "Répéter les Solanacées au même emplacement accumule les maladies telluriques (alternariose, fusariose, verticilliose, nématodes) et laisse les repousses de pommes de terre relancer le mildiou : décalez toujours vos tuteurs sur la planche suivante (Ch. 4.1) !",
        },
        {
          label: "Passer directement de 12 m² à 400 m² en mars prochain sans standardiser ni outils adaptés",
          effects: { soil: -2, water: -4, bio: 0, harvest: 1 },
          lesson:
            "Pour changer d'échelle sans s'épuiser, on grandit par paliers avec planches standardisées (80 cm), houe maraîchère et analyse de sol (Ch. 11.2).",
        },
      ],
    },
  ];
}

// Scénario 2 du simulateur 12 mois : « 12 mois en micro-ferme autonome »
// Même signature et même structure de retour que buildTurns(climateKey, soilKey, seedRoll)
// dans static/js/page-challenge.js (choix index 0 = meilleur choix avant mélange shuffleArray).

function buildFarmTurns(climateKey, soilKey, seedRoll) {
  const isArgile = soilKey === "argileux";
  const isSable = soilKey === "sableux";
  const isMed = climateKey === "mediterraneen";
  const isCont = climateKey === "continental";
  const isOcean = climateKey === "oceanique";
  const frostOrStorm = seedRoll % 2 === 0;

  return [
    {
      month: "Janvier",
      season: "Hiver",
      image: "/static/img/foret-trognes-taillis-piquets.webp",
      title: "Taille d'hiver du verger & bois de chauffe hors sève",
      event: isCont
        ? "Le thermomètre affiche −6 °C le matin et le bois de chauffage fond vite. Vos pommiers et votre taillis de châtaigniers attendent l'entretien hivernal."
        : "Vos pommiers sont au repos végétatif et vous devez sécuriser 4 stères de bois de chauffe + des piquets durables pour vos clôtures.",
      choices: [
        {
          label:
            "Attendre une journée hors gel pour tailler en douceur les pommiers (bois mort + éclaircie aérée), prélever 4 greffons dormants au sable frais et couper le bois en taillis hors sève (séchage 2 ans sous chapeau)",
          effects: { soil: 5, water: 2, bio: 6, harvest: 2.5 },
          lesson:
            "Démarrage de pro (Ch. 16.3, 16.4 & 24.1) : la taille des pépins hors gel cicatrise proprement sans geler les tissus, et le bois coupé hors sève puis séché 2 ans (< 20 % d'humidité) chauffe deux fois mieux sans encrasser le conduit.",
        },
        {
          label:
            "Rabattre sévèrement tous les pommiers ET les cerisiers à −5 °C pour les rajeunir vite, puis brûler immédiatement les bûches fraîchement coupées",
          effects: { soil: -2, water: 0, bio: -4, harvest: -1 },
          lesson:
            "Triple erreur (Ch. 16.3 & 26.2) : tailler en plein gel nécrose le cambium, les fruitiers à noyaux (cerisier) se taillent en vert en été contre la gommose, et le bois vert (> 40 % d'humidité) goudronne le conduit avec un rendement désastreux.",
        },
        {
          label:
            "Couper à blanc toute la haie bocagère et laisser les pommiers envahis de vieux bois mort et de momies sèches",
          effects: { soil: -5, water: -4, bio: -10, harvest: 0 },
          lesson:
            "Raser la haie supprime brise-vent et auxiliaires (Ch. 15.3 & 24.3), et laisser les momies dans les branches relance la moniliose dès le printemps (Ch. 16.5).",
        },
      ],
    },
    {
      month: "Février",
      season: "Fin d'hiver",
      image: "/static/img/plantation-arbre-racines-nues.webp",
      title: "Plantation de fruitiers racines nues & préparation des clôtures",
      event: isArgile
        ? "Vos 4 jeunes pommiers et 2 ceps de vigne PIWI arrivent en racines nues, mais votre sol argileux reste lourd après les pluies d'hiver."
        : "Vos 4 jeunes arbres fruitiers et 2 ceps de vigne PIWI arrivent en racines nues ; il faut aussi clôturer le futur parc de la basse-cour.",
      choices: [
        {
          label: isArgile
            ? "Attendre le ressuyage, planter sur petite butte drainante après pralinage (point de greffe 5 cm au-dessus du sol) + poser des jambes de force aux angles et 3 piquets de terre pour la clôture"
            : "Habiller et praliner les racines, planter hors gel avec le point de greffe bien dégagé au-dessus du sol + ancrer les jambes de force et 3 piquets de terre pour la clôture électrique",
          effects: { soil: 6, water: 4, bio: 5, harvest: 3 },
          lesson:
            "Impeccable (Ch. 16.2, 16.7 & 24.5) : un point de greffe enterré affranchit le greffon (l'arbre perd la vigueur maîtrisée du porte-greffe !), et une bonne prise de terre garantit 90 % de l'efficacité de la clôture.",
        },
        {
          label:
            "Planter profond jusqu'à enterrer le bourrelet de greffe pour mieux tenir l'arbre au vent, et planter un seul piquet rouillé de 40 cm pour la terre de l'électrificateur",
          effects: { soil: -3, water: -2, bio: -1, harvest: 0.5 },
          lesson:
            "Piège classique (Ch. 16.2 & 24.5) : enterrer la greffe provoque l'affranchissement et la pourriture du collet, et une prise de terre courte ou rouillée rend la clôture presque inopérante.",
        },
        {
          label:
            "Laisser les racines nues à l'air libre 3 jours au soleil avant de les enfouir dans une boue collante avec 10 kg de fumier frais au fond du trou",
          effects: { soil: -6, water: -2, bio: -3, harvest: -1 },
          lesson:
            "Les radicelles sèchent en quelques heures à l'air libre et le fumier frais au fond du trou fermente en anaérobiose en brûlant les racines (Ch. 16.2 & 25.1).",
        },
      ],
    },
    {
      month: "Mars",
      season: "Début de printemps",
      image: "/static/img/taille-fruitiere-bourgeons.webp",
      title: "Cloque du pêcher, taille Guyot de la vigne & semis vivriers",
      event:
        "Les bourgeons des pêchers gonflent avec la douceur humide, vos vignes PIWI doivent être taillées et la planche vivrière est prête pour lentilles et pois chiches.",
      choices: [
        {
          label:
            "Tailler la vigne tard (Guyot simple : 1 baguette + 1 courson) pour décaler le débourrement, protéger le pêcher au stade bourgeon gonflé avant l'éclatement et semer lentilles + engrais vert sur sol ressuyé",
          effects: { soil: 8, water: 3, bio: 5, harvest: 5 },
          lesson:
            "Synchronisation parfaite (Ch. 16.5, 16.7 & 17.3) : contre la cloque du pêcher, seule l'intervention préventive avant l'ouverture des feuilles est efficace ; la taille tardive de la vigne réduit aussi le risque de gel printanier.",
        },
        {
          label:
            "Attendre fin avril que les feuilles du pêcher soient toutes boursouflées et rouges pour pulvériser trois doses successives de bouillie bordelaise",
          effects: { soil: -8, water: -2, bio: -10, harvest: 1 },
          lesson:
            "Inutile et polluant (Ch. 16.5) : une fois la feuille infectée par la cloque, le cuivre ne guérit plus rien et s'accumule durablement dans la vie microbienne du sol !",
        },
        {
          label:
            "Passer le motoculteur profond sur toute la parcelle vivrière encore humide et supprimer tous les coursons de rappel sur la vigne",
          effects: { soil: -11, water: -5, bio: -6, harvest: 0.5 },
          lesson:
            "Le motoculteur en sol humide crée une semelle de labour imperméable (Ch. 1.2 & 12.1), et supprimer le courson à 2 yeux empêche de renouveler la baguette fruitière l'an prochain (Ch. 16.7).",
        },
      ],
    },
    {
      month: "Avril",
      season: "Printemps",
      image: "/static/img/poulailler-bioclimatique-hygiene.webp",
      title: "Couvaison à la basse-cour, faux-semis & vigilance gelée fruitière",
      event: frostOrStorm
        ? "Une gelée tardive (−2 °C) menace les fleurs d'abricotiers et de jeunes plants ; au poulailler, votre poule rousse couve 9 œufs depuis 7 jours."
        : "Votre poule couve 9 œufs depuis 7 jours, les adventices lèvent sur les futures planches de carottes et les premiers pucerons arrivent au verger.",
      choices: [
        {
          label:
            "Mirer les œufs à la lampe LED à J7 (retirer les œufs clairs), pailler l'abri ventilé sans courants d'air, pratiquer le faux-semis au potager et poser un voile P17 sur les jeunes plants/fruitiers nains",
          effects: { soil: 6, water: 3, bio: 7, harvest: 5.5 },
          lesson:
            "Maîtrise multi-ateliers (Ch. 3.3, 10.2 & 25.9) : le mirage à J7 évite qu'un œuf clair ou mort n'explose et ne contamine la couvée, tandis que faux-semis et P17 sécurisent le printemps.",
        },
        {
          label:
            "Ne jamais mirer les œufs, fermer hermétiquement toutes les aérations du poulailler « pour garder le chaud » et désherber au désherbant total autour des fruitiers",
          effects: { soil: -6, water: -2, bio: -12, harvest: 1.5 },
          lesson:
            "Un poulailler non ventilé accumule ammoniac et humidité (maladies respiratoires, Ch. 25.2 & 25.7), et les herbicides détruisent les mycorhizes du verger (Ch. 16.2).",
        },
        {
          label:
            "Lâcher les 8 poules directement dans le potager fraîchement semé de carottes et salades pour « manger les limaces »",
          effects: { soil: -2, water: 0, bio: 1, harvest: -1.5 },
          lesson:
            "Les poules grattent tous les semis fins en 10 minutes ! On les cantonne aux planches en repos d'hiver ou sous le verger via un tracteur à poules mobile (Ch. 25.2).",
        },
      ],
    },
    {
      month: "Mai",
      season: "Plein printemps",
      image: "/static/img/apiculture-ruche-produits-potager.webp",
      title: "Fièvre d'essaimage au rucher & semis vivriers de chaleur",
      event:
        "Vos deux ruches Dadant débordent d'abeilles et vous repérez 6 cellules royales en bas de cadres. En parallèle, le sol atteint 15 °C pour maïs grain, tournesol, haricots secs et tomates.",
      choices: [
        {
          label:
            "Réaliser une division préventive en ruchette (cadres de couvain + provisions + cellule royale) ou donner de l'espace par une hausse, éclaircir les jeunes pommes et semer maïs/haricots secs/tournesol + pailler 10 cm",
          effects: { soil: 6, water: 7, bio: 10, harvest: 7 },
          lesson:
            "Excellente conduite (Ch. 16.3, 17.2 & 25.9) : anticiper l'essaimage renouvelle votre cheptel sans perdre la miellée, l'éclaircissage supprime l'alternance fruitière et les cultures vivrières de mai démarrent vite en sol chaud.",
        },
        {
          label:
            "Détruire toutes les cellules royales sans agrandir la ruche, puis pulvériser un insecticide au jardin en pleine floraison du trèfle",
          effects: { soil: 0, water: -2, bio: -18, harvest: 2.5 },
          lesson:
            "Catastrophe apicole (Ch. 7.1 & 25.5) : écraser les cellules sans donner d'espace ne stoppe pas l'essaimage, et tout insecticide en période de butinage décime vos abeilles et pollinisateurs sauvages !",
        },
        {
          label:
            "Semer le maïs grain sur un seul rang isolé de 10 m et laisser 5 pommes serrées par bouquet sur les jeunes pommiers",
          effects: { soil: 0, water: -2, bio: 0, harvest: 2 },
          lesson:
            "Le maïs se pollinise par le vent et doit se semer en bloc (≥ 4 rangs) pour bien remplir les épis (Ch. 17.2), et des bouquets non éclaircis cassent les branches et épuisent l'arbre (Ch. 16.3).",
        },
      ],
    },
    {
      month: "Juin",
      season: "Début d'été",
      image: "/static/img/sante-verger-maladies-pieges.webp",
      title: "Carpocapse au verger, poux rouges au poulailler & fauchage du foin",
      event:
        "Les premières petites pommes chutent véreuses (carpocapse), vous observez des grappes gris-rouge sous les perchoirs du poulailler le soir, et la prairie est prête à faucher.",
      choices: [
        {
          label:
            "Ramasser les fruits véreux tombés + poser des bandes pièges en carton ondulé sur les troncs, traiter les recoins du poulailler (nettoyage thermique + terre de diatomée + perchoirs isolés) et sécher le foin à < 15 % d'humidité avant stockage",
          effects: { soil: 5, water: 5, bio: 9, harvest: 7.5 },
          lesson:
            "Trois réflexes sanitaires décisifs (Ch. 16.5, 24.3 & 25.7) : les bandes pièges brisent le cycle du carpocapse, traquer les poux rouges dans leurs caches nocturnes sauve les poules de l'anémie, et un foin sec évite tout risque d'auto-combustion.",
        },
        {
          label:
            "Rentrer le foin encore légèrement vert et humide en gros tas serré dans la grange avant l'orage, et ignorer les taches grisâtres sous les perchoirs",
          effects: { soil: 0, water: 0, bio: -8, harvest: 2 },
          lesson:
            "Double danger grave (Ch. 24.3 & 25.7) : un foin stocké à > 20 % d'humidité fermente jusqu'à 70–80 °C et peut déclencher un incendie de grange, tandis que les poux rouges épuisent et tuent les poules en quelques semaines.",
        },
        {
          label:
            "Laisser les fruits véreux pourrir au pied des pommiers pour « faire de l'engrais » et faucher la prairie en plein midi sous 30 °C avec une faux émoussée",
          effects: { soil: -1, water: -2, bio: -5, harvest: 2.5 },
          lesson:
            "Les fruits véreux au sol relâchent la génération suivante de carpocapse (Ch. 16.5), et la faux se bat à l'enclumette puis coupe net à la rosée du matin (Ch. 24.3).",
        },
      ],
    },
    {
      month: "Juillet",
      season: "Plein été",
      image: "/static/img/autonomie-solaire-eau-maison.webp",
      title: isMed
        ? "Canicule (39 °C), pompe solaire 12 V & survie de la basse-cour"
        : "Pic d'été : autonomie eau, pompe solaire 12 V & conduite des cultures",
      event: isSable
        ? "Votre sol sableux sèche à vue d'œil. Vous devez raccorder une pompe 12 V (600 W sur 10 m) sur votre batterie solaire et sécuriser eau + ombre pour potager et volailles."
        : "Vague de chaleur estivale ! Votre pompe solaire 12 V (600 W à 8 m de la batterie) doit alimenter la cuve tampon ; les poules halètent et les légumes-fruits réclament un arrosage précis.",
      choices: [
        {
          label:
            "Câbler la pompe en forte section cuivre (50 A en 12 V → chute < 3 % + fusible au + batterie), arroser profond tôt le matin au pied sur 12 cm de paillis + oyas et garantir ombre dense + eau fraîche 2×/jour aux volailles",
          effects: { soil: 7, water: 12, bio: 6, harvest: 9 },
          lesson:
            "Physique et agronomie réunies (Ch. 6.1, 25.2 & 30.1) : P = U × I implique 50 A pour 600 W en 12 V (un fil trop fin chauffe et fait décrocher la pompe), et paillis + arrosage matinal profond divisent par deux la consommation d'eau.",
        },
        {
          label:
            "Brancher la pompe 12 V de 600 W avec une vieille rallonge 1,5 mm² sans fusible et arroser tout le potager au jet à 14 h en plein soleil",
          effects: { soil: -4, water: -15, bio: -3, harvest: 3.5 },
          lesson:
            "Risque d'incendie électrique + gaspillage d'eau (Ch. 30.1 & 6.1) : 50 A dans du 1,5 mm² fait fondre l'isolant (chute de tension énorme et échauffement R × I²), et arroser à 14 h évapore la moitié de l'eau.",
        },
        {
          label:
            "Laisser la cuve d'eau des poules en plein soleil toute la semaine et dénuder les grappes de tomates pour accélérer le mûrissement",
          effects: { soil: -2, water: -6, bio: -6, harvest: 3 },
          lesson:
            "Des poules sans ombre ni eau fraîche meurent vite de coup de chaleur (Ch. 25.2), et dénuder les tomates cause des brûlures solaires et coupe leur apport en sucres (Ch. 6.2).",
        },
      ],
    },
    {
      month: "Août",
      season: "Fin d'été",
      image: "/static/img/cereales-moisson-vannage.webp",
      title: "Moisson du blé, traitement anti-Varroa & semis d'hiver",
      event: isOcean
        ? "Entre deux averses, le blé est mûr, les hausses de miel viennent d'être retirées et le comptage sur lange graissé révèle 4 varroas/jour !"
        : "Votre parcelle de blé/sarrasin est dorée à point, vous venez de récolter les hausses de miel, et le suivi sur lange graissé montre un pic de Varroa.",
      choices: [
        {
          label:
            "Moissonner par temps sec (grain dur à l'ongle), battre/vanner et stocker en fûts hermétiques, lancer aussitôt le traitement AMM anti-Varroa post-récolte (thymol/bandes) et semer navets/radis d'automne",
          effects: { soil: 5, water: 4, bio: 10, harvest: 8.5 },
          lesson:
            "Timing vital (Ch. 17.2 & 25.7) : traiter le Varroa dès août protège les abeilles d'hiver qui doivent vivre 6 mois, et un grain rentré bien sec (< 14 % d'humidité) se garde plusieurs années sans moisir.",
        },
        {
          label:
            "Reporter le traitement anti-Varroa à novembre « pour voir si la ruche résiste seule » et stocker le blé humide en sac plastique fermé",
          effects: { soil: 0, water: 0, bio: -16, harvest: 1.5 },
          lesson:
            "Perte quasi certaine de la colonie et de la moisson (Ch. 25.7 & 17.2) : attendre novembre condamne la génération d'abeilles d'hiver, et le grain humide développe vite moisissures et mycotoxines.",
        },
        {
          label:
            "Traiter les ruches pendant que les hausses de miel à consommer sont encore posées dessus et oublier tous les semis d'automne-hiver au potager",
          effects: { soil: -2, water: 0, bio: -4, harvest: 2 },
          lesson:
            "On ne traite JAMAIS contre le Varroa avec les hausses de récolte en place (contamination du miel, Ch. 25.7), et août est le mois décisif du potager d'hiver (Ch. 14.1).",
        },
      ],
    },
    {
      month: "Septembre",
      season: "Début d'automne",
      image: "/static/img/conserves-sterilisation-sechage.webp",
      title: "Conserves sûres (seuil pH 4,6), haricots secs & engrais verts",
      event:
        "Abondance totale : 25 kg de haricots verts, carottes, tomates et 6 kg de haricots secs ! Vous voulez tout mettre en réserve pour l'hiver sans aucun risque sanitaire.",
      choices: [
        {
          label:
            "Autoclave 116–121 °C obligatoire (ou lactofermentation/congélation) pour haricots verts et carottes (pH > 4,6), bain-marie 100 °C uniquement pour tomates acidifiées (pH < 4,6), passage 72 h au congélateur (−18 °C) pour les haricots secs anti-bruches et semis d'engrais verts",
          effects: { soil: 8, water: 4, bio: 5, harvest: 8.5 },
          lesson:
            "Sécurité alimentaire exemplaire (Ch. 17.3, 23.3 & 12.1) : au-dessus de pH 4,6, les spores de Clostridium botulinum survivent à 100 °C (autoclave indispensable !) ; 48–72 h à −18 °C neutralisent les œufs de bruches dans les grains secs.",
        },
        {
          label:
            "Stériliser les bocaux de haricots verts et carottes au simple bain-marie à 100 °C pendant 1 h 30 sans acidifier, et ranger les haricots secs directement en bocal tiède",
          effects: { soil: 0, water: 0, bio: 0, harvest: -2 },
          lesson:
            "DANGER BOTULIQUE MAJEUR (Ch. 23.3) : 100 °C ne détruit pas les spores botuliques en milieu peu acide (pH > 4,6) ! Et sans congélation préventive, les bruches perforent toute la récolte de haricots secs en 2 mois (Ch. 17.3).",
        },
        {
          label:
            "Tout congeler dans trois vieux congélateurs gourmands sur votre petite batterie solaire et laisser les planches libérées nues jusqu'en avril",
          effects: { soil: -8, water: -4, bio: -4, harvest: 3 },
          lesson:
            "En autonomie énergétique, le froid électrique est le premier gouffre à kWh (Ch. 29.5 & 23.3) : privilégiez lactofermentation, séchage, cave fraîche et bocaux sûrs, et couvrez toujours vos planches d'engrais verts.",
        },
      ],
    },
    {
      month: "Octobre",
      season: "Automne",
      image: "/static/img/pressoir-jus-cidre-fruitier.webp",
      title: "Vendanges, pressage du jus/cidre & stockage d'automne",
      event:
        "Vos pommiers ploient sous les fruits, vos ceps PIWI sont mûrs et les potimarrons doivent être rentrés avant la première gelée nocturne.",
      choices: [
        {
          label:
            "Cueillir les pommes de garde sans chocs (pédoncule intact) pour le fruitier frais, presser le surplus en jus pasteurisé à 78–80 °C ou cidre, pratiquer un ouillage régulier sur le vin en dame-jeanne et affiner les courges 15 j au chaud",
          effects: { soil: 3, water: 2, bio: 4, harvest: 9 },
          lesson:
            "Zéro gaspillage de la récolte (Ch. 16.6, 16.7 & 10.4) : une pasteurisation juste (78–80 °C) conserve arômes et jus 1–2 ans sans goût de cuit, et l'ouillage à ras bord empêche le vin de tourner au vinaigre.",
        },
        {
          label:
            "Faire bouillir le jus de pomme 30 minutes à gros bouillons, laisser la dame-jeanne de vin à moitié vide sous un bouchon lâche et stocker les pommes avec les pommes de terre",
          effects: { soil: 0, water: 0, bio: 0, harvest: 2.5 },
          lesson:
            "Le jus bouilli perd ses arômes, l'air en dame-jeanne déclenche la piqûre acétique (Ch. 16.7), et l'éthylène dégagé par les pommes fait germer les pommes de terre prématurément (Ch. 10.4 & 16.6) !",
        },
        {
          label:
            "Secouer violemment les pommiers à la perche pour tout ramasser au sol en une heure et stocker les fruits meurtris en tas au fruitier",
          effects: { soil: 0, water: 0, bio: -2, harvest: 1.5 },
          lesson:
            "Un seul fruit meurtri ou tombé pourrit en quelques jours et contamine toute la clayette : les fruits tombés vont au pressage immédiat, jamais en garde (Ch. 16.6).",
        },
      ],
    },
    {
      month: "Novembre",
      season: "Fin d'automne",
      image: "/static/img/mare-naturelle-baissiere-source.webp",
      title: "Prophylaxie verger, pépinière froide & mise hors gel eau/solaire",
      event:
        "Les feuilles tombent, les premiers gels arrivent. Vous préparez vos jeunes porte-greffes, vos réseaux d'eau et votre parc de batteries LiFePO₄ dans l'atelier non chauffé.",
      choices: [
        {
          label:
            "Retirer les momies de moniliose et broyer les feuilles tavelées, stratifier pépins et noyaux en sable humide grillagé dehors, vidanger/isoler les tuyaux extérieurs et placer les batteries LiFePO₄ dans un caisson isolé hors gel (> 0 °C en charge)",
          effects: { soil: 9, water: 8, bio: 8, harvest: 3.5 },
          lesson:
            "Anticipation sans faille (Ch. 16.5, 16.8, 29.5 & 30.2) : charger une batterie LiFePO₄ sous 0 °C détruit irréversiblement ses cellules, la prophylaxie foliaire coupe la tavelure de 80 %, et la stratification froide lève la dormance gratuitement.",
        },
        {
          label:
            "Laisser la batterie LiFePO₄ en charge à −5 °C dans un abri ouvert, laisser les tuyaux PEHD aériens pleins d'eau et laisser les pépins de pomme au sec à 20 °C dans un tiroir",
          effects: { soil: 0, water: -12, bio: -2, harvest: 0.5 },
          lesson:
            "Triple casse hivernale (Ch. 29.5, 30.2 & 16.8) : gel des conduites, dégradation irréversible du LiFePO₄ en charge négative, et dormance non levée sur pépins restés au chaud sec !",
        },
        {
          label:
            "Brûler toutes les feuilles mortes saines du jardin et vider la mare naturelle pour « nettoyer la vase » en plein automne",
          effects: { soil: -8, water: -6, bio: -14, harvest: 0.5 },
          lesson:
            "Brûler des déchets verts est interdit et prive le sol d'humus, et vider une mare en automne détruit tritons, grenouilles et larves de libellules entrés en hivernage (Ch. 10.3 & 24.4).",
        },
      ],
    },
    {
      month: "Décembre",
      season: "Bilan & Entraide",
      image: "/static/img/autonomie-realiste-atelier-collectif.webp",
      title: "Hivernage apicole, bilan calorique & entraide locale",
      event:
        "Les colonies d'abeilles sont enfin hors couvain après trois semaines de froid. L'hiver invite à faire le bilan de votre micro-ferme : charge de travail, calories produites et projet de pressoir partagé avec trois voisins.",
      choices: [
        {
          label:
            "Appliquer le traitement hivernal AMM à l'acide oxalique hors couvain, dresser le bilan temps/calories/sol de l'année et formaliser par écrit (règles d'usage, budget, sortie) l'achat collectif du pressoir avec les voisins",
          effects: { soil: 6, water: 4, bio: 9, harvest: 3.5 },
          lesson:
            "Sagesse de l'autonomie réaliste (Ch. 25.7, 17.1 & 32.2–32.3) : l'acide oxalique hors couvain élimine > 90 % des derniers varroas, et la vraie résilience repose sur des outils mutualisés avec des règles claires plutôt que l'isolement épuisant !",
        },
        {
          label:
            "Ouvrir longuement les ruches à 2 °C pour inspecter chaque cadre de fond en comble, puis vouloir devenir 100 % autonome tout seul en achetant seul tracteur, moulin, pressoir et scierie",
          effects: { soil: 0, water: 0, bio: -12, harvest: 0.5 },
          lesson:
            "Ouvrir une grappe d'abeilles par grand froid peut la tuer en une heure (Ch. 25.5), et le mythe de l'autarcie solitaire mène droit au surinvestissement et à l'épuisement (Ch. 32.2).",
        },
        {
          label:
            "Lancer un achat collectif de matériel et de terrain entre amis sur une simple poignée de main, sans écrit ni clause de sortie, en promettant de tout régler « à l'amiable »",
          effects: { soil: 2, water: 2, bio: 2, harvest: 1 },
          lesson:
            "Les meilleures amitiés s'abîment quand l'argent et le travail ne sont pas clarifiés avant de s'engager : statuts clairs, gouvernance par consentement et clause de sortie écrite protègent le collectif (Ch. 32.3).",
        },
      ],
    },
  ];
}

function buildProBfrTurns(climateKey, soilKey) {
  const isMed = climateKey === "mediterraneen";
  const isArgile = soilKey === "argileux";
  return [
    {
      month: "Janvier",
      season: "Plan financier",
      image: "/static/img/tresorerie-bfr-comptabilite-ferme.webp",
      title: "Boucler le budget de trésorerie (BFR) & le régime fiscal",
      event:
        "Vous démarrez votre saison sur 2 500 m² de planches permanentes. Vos achats de semences, terreau, voiles et cotisations MSA tombent entre janvier et mai, avant vos premiers gros marchés d'été.",
      choices: [
        {
          label:
            "Construire un plan de trésorerie mensuel sur 12 mois avec un matelas BFR couvrant 6 mois de charges fixes et comparer micro-BA vs réel avec un comptable agricole avant tout crédit",
          effects: { soil: 10, water: 5, bio: 6, harvest: 1.5 },
          lesson:
            "Réflexe vital (Ch. 22.4) : 60 à 70 % des dépenses sortent avant juin. Sans matelas BFR dédié ni simulation fiscale (amortissements au réel vs abattement micro-BA), même une ferme rentable casse sa trésorerie au printemps.",
        },
        {
          label:
            "Utiliser toute votre épargne disponible pour acheter du matériel neuf flambant neuf en janvier en comptant sur les ventes de mai pour payer la MSA",
          effects: { soil: -14, water: 0, bio: 0, harvest: 0.5 },
          lesson:
            "Piège classique d'installation (Ch. 22.4) : immobiliser son fonds de roulement en matériel neuf avant la saison crée une impasse de trésorerie dès avril-mai.",
        },
        {
          label:
            "Démarrer en cotisant solidaire sans suivre vos heures ni vos factures, en pensant voir le résultat en fin d'année",
          effects: { soil: -6, water: -2, bio: -8, harvest: 0.5 },
          lesson:
            "Attention : le cotisant solidaire ne valide pas de trimestres de retraite agricole et l'absence de tableau mensuel masque les cultures déficitaires (Ch. 22.4).",
        },
      ],
    },
    {
      month: "Février",
      season: "Pépinière & Abris",
      image: "/static/img/serre-bioclimatique-adossee-walipini.webp",
      title: "Démarrer la pépinière et commander terreau & fournitures",
      event:
        "Votre serre froide et votre pépinière doivent produire 8 000 plants de printemps en mottes pressées. Les coûts de chauffage électrique explosent si la pépinière est mal isolée.",
      choices: [
        {
          label:
            "Grouper les commandes de terreau bio et graines avec deux fermes voisines, isoler la table de germination (nappe chauffante ciblée + double voile P17) et caler les séries sur un diagramme de Gantt",
          effects: { soil: 8, water: 8, bio: 5, harvest: 1.5 },
          lesson:
            "Maîtrise bio-intensive (Ch. 14.5 & 21.1) : chauffer uniquement la zone racinaire sous double couverture réduit la facture énergétique de 70 % et la commande groupée allège le BFR.",
        },
        {
          label:
            "Chauffer tout le tunnel de 200 m² à 18 °C au canon à air chaud pendant 6 semaines",
          effects: { soil: -12, water: 2, bio: -2, harvest: 1 },
          lesson:
            "Gouffre financier et écologique : chauffer un tunnel simple paroi en février engloutit la marge nette des primeurs (Ch. 14.2 & 14.5).",
        },
        {
          label:
            "Acheter tous vos 8 000 plants prêts en jardinerie grand public au prix fort sans plan de séries",
          effects: { soil: -10, water: -3, bio: 0, harvest: 1 },
          lesson:
            "Sur une micro-ferme, acheter en jardinerie multiplie par 4 à 6 le coût des plants et vous prive de variétés pro résistantes (Ch. 19.1).",
        },
      ],
    },
    {
      month: "Mars",
      season: "Financement printemps",
      image: "/static/img/design-masterplan-ferme-zonage.webp",
      title: "Sécuriser la trésorerie avant le creux d'avril-mai",
      event:
        "Les factures de printemps s'accumulent et vous finalisez votre organisation de vente. Deux AMAP locales vous proposent un partenariat de 35 paniers hebdomadaires.",
      choices: [
        {
          label:
            "Signer un contrat AMAP équilibré (35 paniers préfinancés en 3 chèques trimestriels) couvrant ~40 % du CA, tout en gardant un marché hebdomadaire pour la liberté de gamme",
          effects: { soil: 12, water: 4, bio: 6, harvest: 3.0 },
          lesson:
            "Stratégie d'or (Ch. 22.4–22.5) : le préfinancement AMAP lisse exactement le creux de BFR du printemps, tandis que le marché valorise les surplus d'été à plein tarif.",
        },
        {
          label:
            "Refuser l'AMAP et tout miser sur un seul marché de plein vent du samedi matin",
          effects: { soil: -6, water: 0, bio: -2, harvest: 1.5 },
          lesson:
            "Dépendance risquée (Ch. 22.5) : un seul orage ou week-end prolongé peut faire chuter vos ventes de 50 % avec des légumes frais périssables sur les bras.",
        },
        {
          label:
            "Brader vos paniers à 8 € pour attirer vite 80 adhérents sans calculer votre coût de revient horaire",
          effects: { soil: -10, water: 0, bio: -6, harvest: 2.0 },
          lesson:
            "Piège classique : plus de volume sous-facturé vous fait travailler 65 h/semaine pour un revenu négatif ! (Ch. 21.5 & 22.3).",
        },
      ],
    },
    {
      month: "Avril",
      season: "Implantation & Aides",
      image: "/static/img/grelinette-ergonomie.webp",
      title: isArgile ? "Sol argileux lent à ressuyer & faux-semis" : "Surcharge de printemps & dossier aides (PCAE/DJA)",
      event:
        "Les premières séries de carottes, radis, laitues et navets démarrent. Vous avez un créneau pour déposer une demande d'aide PCAE pour votre station de lavage et serre.",
      choices: [
        {
          label:
            "Privilégier des faux-semis rigoureux + filets anti-insectes sur planches standardisées (80 cm) et n'engager les travaux PCAE qu'après réception de l'accusé d'éligibilité officiel",
          effects: { soil: 8, water: 10, bio: 5, harvest: 3.0 },
          lesson:
            "Double sans-faute (Ch. 3.3 & 22.4) : démarrer un chantier avant l'accord écrit annule la subvention PCAE/DJA, et le faux-semis économise 50 h de désherbage manuel en mai.",
        },
        {
          label:
            "Acheter la serre tout de suite sur facture avant l'accord du dossier PCAE et négliger les faux-semis",
          effects: { soil: -12, water: -8, bio: -4, harvest: 1.5 },
          lesson:
            "Erreur administrative fréquente : tout commencement d'exécution avant accusé officiel rend la dépense inéligible à la subvention (Ch. 22.4).",
        },
        {
          label:
            "Abandonner la standardisation des planches pour cultiver des largeurs différentes à chaque série",
          effects: { soil: -2, water: -8, bio: -4, harvest: 1.5 },
          lesson:
            "Sans largeur standard (75–80 cm), ni bâches, ni arceaux, ni filets, ni semoir ne s'adaptent d'une planche à l'autre : perte énorme de temps ! (Ch. 21.1).",
        },
      ],
    },
    {
      month: "Mai",
      season: "Main-d'œuvre légale",
      image: "/static/img/etal-marche-amap-equipe-ferme.webp",
      title: "Pic de plantations d'été : renforcer l'équipe légalement",
      event:
        "Tomates, courgettes, haricots et désherbage explosent simultanément : vous avez besoin de 2 semaines de renfort productif. Un ami vous propose de « faire venir deux WWOOFers à temps plein sur le marché ».",
      choices: [
        {
          label:
            "Embaucher un saisonnier en 5 minutes via le TESA (MSA, déclaratif simplifié) ou un stagiaire avec convention tripartite officielle, en réservant le WWOOFing au partage non productif",
          effects: { soil: 4, water: 6, bio: 14, harvest: 4.0 },
          lesson:
            "Conformité absolue (Ch. 22.5) : le TESA sécurise immédiatement contrat, fiche de paie et couverture ATEXA. Faire travailler un WWOOFer sur un marché ou en horaires imposés est du travail dissimulé !",
        },
        {
          label:
            "Faire récolter 40 h/semaine et tenir l'étal du marché par deux WWOOFers contre le gîte et le couvert",
          effects: { soil: -8, water: 2, bio: -18, harvest: 3.0 },
          lesson:
            "Risque pénal et URSSAF/MSA majeur (Ch. 22.5) : en cas d'accident ou de contrôle, la requalification en travail dissimulé coûte des dizaines de milliers d'euros et engage votre responsabilité pénale.",
        },
        {
          label:
            "Travailler seul 85 heures par semaine sans dormir en laissant les adventices envahir la moitié des planches",
          effects: { soil: -4, water: -8, bio: -12, harvest: 2.0 },
          lesson:
            "Voie royale vers l'épuisement et les pertes de récoltes : payer 2 semaines de TESA sur les pics rapporte bien plus que son coût en CA sauvé (Ch. 21.5 & 22.5).",
        },
      ],
    },
    {
      month: "Juin",
      season: "Vente & Post-récolte",
      image: "/static/img/etal-marche-amap-equipe-ferme.webp",
      title: "Scénographie d'étal, fraîcheur et lavage en marche en avant",
      event:
        "Vos premiers gros marchés d'été battent leur plein (mesclun, radis, courgettes, premières tomates). Les températures grimpent à 29 °C dès 10 h.",
      choices: [
        {
          label:
            "Récolter à l'aube, laver à l'eau potable en 3 bacs cascades (marche en avant), stocker au frais hors soleil, incliner vos caisses sur un étal abondant avec prix/kg + origine France + AB lisibles",
          effects: { soil: 8, water: 6, bio: 8, harvest: 5.5 },
          lesson:
            "Standard pro (Ch. 21.3 & 22.5) : une récolte fraîche à l'aube divise la respiration Q₁₀ par 3, l'eau potable respecte l'hygiène HACCP et un étal incliné lisible augmente le panier moyen de +20 à +30 % !",
        },
        {
          label:
            "Laver les salades dans une cuve d'eau de pluie stagnante et exposer les bottes de radis en plein soleil sans affichage du prix au kilo",
          effects: { soil: -6, water: -4, bio: -12, harvest: 2.5 },
          lesson:
            "Double faute grave (Ch. 21.3 & 22.3) : l'eau de lavage des légumes consommés crus DOIT être potable, et l'absence de prix au kilo/origine expose à une amende DGCCRF.",
        },
        {
          label:
            "Tout cueillir à 14 h en plein cagnard pour éviter de se lever tôt",
          effects: { soil: -4, water: -4, bio: -2, harvest: 3.0 },
          lesson:
            "Un mesclun cueilli à 30 °C fane en 2 heures sur l'étal : jusqu'à 25 % de démarque sèche perdue ! (Ch. 21.3).",
        },
      ],
    },
    {
      month: "Juillet",
      season: "Canicule 2050",
      image: "/static/img/climat-futur-analogues-invasives.webp",
      title: isMed ? "Canicule 40 °C & coupure d'eau d'irrigation" : "Vague de chaleur 37 °C & punaise diabolique",
      event:
        "Le thermomètre dépasse 37 °C pendant 6 jours : les fleurs de tomates coulent sous serre et vous observez des punaises diaboliques (antennes à anneaux blancs) sur poivrons et tomates.",
      choices: [
        {
          label:
            "Poser un filet d'ombrage 35 % (ou blanchiment chaux) sur la serre, arroser tôt le matin sous paillis épais et protéger les cultures sensibles par filets insect-proof sans insecticide",
          effects: { soil: 5, water: 12, bio: 8, harvest: 6.0 },
          lesson:
            "Adaptation climat 2050 (Ch. 10.5 & 14.2) : l'ombrage 30–40 % abaisse la température foliaire de 5–8 °C (sauvant la nouaison des tomates), et les filets bloquent les punaises tout en préservant les auxiliaires.",
        },
        {
          label:
            "Pulvériser un insecticide pyrèthre en plein après-midi sur toutes les fleurs et arroser au jet par-dessus le feuillage à 15 h",
          effects: { soil: -4, water: -10, bio: -12, harvest: 3.0 },
          lesson:
            "Catastrophe agronomique (Ch. 7.1 & 10.5) : le pyrèthre détruit abeilles, bourdons et punaises prédatrices, et arroser en plein soleil brûle les feuilles et favorise l'oïdium/mildiou.",
        },
        {
          label:
            "Fermer les côtés de la serre pour « garder l'humidité » et attendre la pluie",
          effects: { soil: -4, water: -12, bio: -2, harvest: 2.5 },
          lesson:
            "Sous serre fermée, l'air dépasse 50 °C en 30 minutes : pollen stérilisé à > 32 °C et nécrose apicale généralisée ! (Ch. 14.2).",
        },
      ],
    },
    {
      month: "Août",
      season: "Faim de printemps",
      image: "/static/img/abris-saison-froide.webp",
      title: "Préparer les revenus d'hiver et combler le trou d'avril",
      event:
        "Vos étals débordent de tomates et courgettes, mais votre plan de culture vous rappelle que si vous ne semez rien en août, votre chiffre d'affaires chutera à zéro entre novembre et avril.",
      choices: [
        {
          label:
            "Bloquer impérativement 2 demi-journées en août pour semer épinards, mâche, radis d'hiver, navets, fenouils et laitues d'hivernage sous tunnel, afin d'assurer un CA hivernal régulier",
          effects: { soil: 8, water: 8, bio: 5, harvest: 5.5 },
          lesson:
            "Secret des maraîchers rentables (Ch. 14.1 & 21.1) : le chiffre d'affaires de novembre à mars se sème entre le 15 juillet et le 15 septembre !",
        },
        {
          label:
            "Ne cultiver que les tomates d'été et attendre mars suivant pour recommencer à semer",
          effects: { soil: -8, water: -4, bio: -2, harvest: 4.5 },
          lesson:
            "Vous perdez 4 mois de ventes hivernales et risquez de perdre la fidélité de vos clients AMAP et marché au printemps (Ch. 14.1 & 22.5).",
        },
        {
          label:
            "Arracher les tomates encore saines dès le 1er août pour tout remplacer par des radis",
          effects: { soil: -6, water: 0, bio: 0, harvest: 2.5 },
          lesson:
            "On utilise des planches dédiées ou la rotation des séries précoces (pois/pommes de terre) sans sacrifier le pic de marge des tomates d'août-septembre (Ch. 21.1).",
        },
      ],
    },
    {
      month: "Septembre",
      season: "Débouchés chefs",
      image: "/static/img/genetique-pollinisation-selection-paysanne.webp",
      title: "Développer la vente aux restaurateurs & valoriser les surplus",
      event:
        "Un chef local veut commander chaque jeudi 80 € de légumes originaux et aromatiques ; simultanément, vous avez 60 kg de tomates légèrement fendues invendables à l'étal frais.",
      choices: [
        {
          label:
            "Envoyer au chef une mercuriale SMS claire chaque mardi (produits, calibres, prix pro, franco) et transformer les tomates fendues en coulis pasteurisé (pH < 4,3) via un atelier collectif agréé",
          effects: { soil: 9, water: 4, bio: 6, harvest: 5.0 },
          lesson:
            "Excellence commerciale (Ch. 22.3 & 22.5) : une mercuriale hebdomadaire fiable fidélise les chefs, et la transformation collective valorise 100 % des écarts de tri dans le respect légal HACCP.",
        },
        {
          label:
            "Vendre des bocaux de ratatouille stérilisés maison dans votre cuisine familiale sans étiquette ni autoclave",
          effects: { soil: -6, water: 0, bio: -12, harvest: 2.5 },
          lesson:
            "Danger sanitaire (botulisme sur légumes pH > 4,6 sans autoclave) et infraction sanitaire grave en vente au public (Ch. 22.3 & 23.3).",
        },
        {
          label:
            "Livrer le chef 4 fois par semaine pour 15 € de commande à 25 km de la ferme",
          effects: { soil: -8, water: 0, bio: -4, harvest: 2.5 },
          lesson:
            "Un franco de livraison minimum (ex. 60–80 €) et un jour fixe de tournée sont indispensables pour que la livraison ne dévore pas votre marge ! (Ch. 22.5).",
        },
      ],
    },
    {
      month: "Octobre",
      season: "Garde & Trésorerie",
      image: "/static/img/nutrition-hivernale-nixtamalisation-mais.webp",
      title: "Récolte des légumes de garde & point de gestion EBE",
      event:
        "Courges, patates douces, pommes de terre et carottes de garde arrivent à maturité. Vous faites votre point comptable intermédiaire d'octobre.",
      choices: [
        {
          label:
            "Affiner les courges 10–15 j au chaud puis stocker à 12–15 °C (séparées des pommes de terre à 5–7 °C), et calculer votre EBE réel en provisionnant MSA + annuités",
          effects: { soil: 10, water: 6, bio: 4, harvest: 4.0 },
          lesson:
            "Gestion rigoureuse (Ch. 21.3 & 22.4) : respecter les 2 zones thermiques de stockage évite 30 % de pourriture, et provisionner la MSA évite la douche froide de l'année N+1.",
        },
        {
          label:
            "Entasser courges, pommes de terre et oignons ensemble dans une cave humide à 4 °C",
          effects: { soil: -4, water: -6, bio: 0, harvest: 1.5 },
          lesson:
            "Les courges pourrissent sous 10 °C et l'humidité fait germer ou moisir les oignons : des semaines de travail perdues ! (Ch. 21.3).",
        },
        {
          label:
            "Dépenser tout le solde du compte bancaire pro en octobre sans garder de provision pour la régularisation MSA et le printemps suivant",
          effects: { soil: -14, water: 0, bio: -4, harvest: 2.0 },
          lesson:
            "La trésorerie d'octobre n'est PAS un bénéfice net : elle doit financer les 5 mois creux de l'hiver-printemps suivants (Ch. 22.4).",
        },
      ],
    },
    {
      month: "Novembre",
      season: "Sol & Atelier",
      image: "/static/img/atelier-bois-rabot-metal-taraudage.webp",
      title: "Couvrir les planches & entretenir l'outillage avant l'hiver",
      event:
        "Les jours raccourcissent, la vente passe en rythme d'hiver (légumes de garde + verdures sous tunnel). Votre matériel manuel et vos bâches ont tourné 9 mois non-stop.",
      choices: [
        {
          label:
            "Semer seigle/vesce ou pailler de feuilles/compost toutes les planches libres, sécher/plier les bâches à l'abri des rongeurs et affûter/huiler tous les outils manuels",
          effects: { soil: 6, water: 10, bio: 6, harvest: 2.0 },
          lesson:
            "Capital préservé (Ch. 12.1 & 28.6) : une bâche bien rangée dure 8 ans au lieu de 2, et des sols couverts démarrent plus vite et plus propres au printemps.",
        },
        {
          label:
            "Laisser bâches, tuyaux pleins d'eau et outils dehors sous le gel jusqu'en mars",
          effects: { soil: -8, water: -6, bio: -2, harvest: 1.0 },
          lesson:
            "Tuyaux éclatés par le gel, bâches déchirées aux UV et lames rouillées : des centaines d'euros de charges évitables chaque printemps ! (Ch. 23.2).",
        },
        {
          label:
            "Labourer profondément au motoculteur sous la pluie pour « nettoyer » les résidus",
          effects: { soil: -4, water: -12, bio: -6, harvest: 1.0 },
          lesson:
            "Tassement durable (semelle de labour) et minéralisation brutale de l'humus lessivé par les pluies d'hiver (Ch. 1.2 & 20.2).",
        },
      ],
    },
    {
      month: "Décembre",
      season: "Bilan & Durabilité",
      image: "/static/img/autonomie-realiste-atelier-collectif.webp",
      title: "Clôture comptable, marge horaire & prévention du burn-out",
      event:
        "L'exercice touche à sa fin. Vous analysez vos temps de travail par culture, votre revenu disponible net et votre niveau de fatigue pour préparer l'année 2.",
      choices: [
        {
          label:
            "Supprimer les 3 cultures les moins rentables à l'heure, sécuriser 5 semaines de congés réels sur l'hiver et ajuster vos prix sur vos coûts de revient réels",
          effects: { soil: 8, water: 6, bio: 10, harvest: 1.5 },
          lesson:
            "Clef d'une ferme qui dure 20 ans (Ch. 21.5 & 22.4) : une micro-ferme rentable repose sur des choix clairs de gamme, une rémunération horaire mesurée et un vrai repos hivernal !",
        },
        {
          label:
            "Ajouter 15 nouvelles espèces complexes l'an prochain tout en travaillant 7 j/7 sans aucun congé hivernal",
          effects: { soil: -4, water: -4, bio: -14, harvest: 1.0 },
          lesson:
            "Première cause d'abandon en maraîchage au bout de 3 ans : la dispersion et l'épuisement chronique (Ch. 21.5).",
        },
        {
          label:
            "Ne tenir aucun bilan chiffré et reconduire exactement les mêmes erreurs par habitude",
          effects: { soil: -6, water: -2, bio: -4, harvest: 0.5 },
          lesson:
            "Sans analyse annuelle (temps, marges, ratés), on répète les mêmes goulets d'étranglement année après année (Ch. 11.1 & 22.4).",
        },
      ],
    },
  ];
}

function buildCrise15jTurns() {
  return [
    {
      month: "Jour 1",
      season: "Coupure H+2",
      image: "/static/img/securite-incendie-ramonage-old-coupe-feu.webp",
      title: "Tempête hivernale : coupure générale électricité, eau & mobile",
      event:
        "Il fait 1 °C dehors, les lignes électriques et châteaux d'eau sont hors service pour une durée indéterminée (plusieurs jours). Votre congélateur coffre est plein et le téléphone n'a plus de réseau.",
      choices: [
        {
          label:
            "Laisser le congélateur FERMÉ (couvert d'une couverture isolante : il tient 36–48 h), couper les appareils sensibles au disjoncteur contre la surtension au retour, et sortir la radio FM à piles",
          effects: { soil: 6, water: 10, bio: 8, harvest: 1.2 },
          lesson:
            "Réflexes parfaits H+2 (Ch. 31.4) : un congélateur coffre plein et fermé garde ses aliments congelés 36–48 h ; ouvrir toutes les 2 heures divise son autonomie par trois.",
        },
        {
          label:
            "Ouvrir longuement le congélateur pour tout trier immédiatement et brancher un groupe électrogène dans le garage fermé attenant à la maison",
          effects: { soil: 0, water: -8, bio: -18, harvest: 0.3 },
          lesson:
            "DANGER MORTEL (Ch. 31.4) : un groupe électrogène même dans un garage ou sous-sol diffuse du monoxyde de carbone (CO) inodore dans toute la maison ! Toujours dehors à > 6 m des ouvertures.",
        },
        {
          label:
            "Prendre la voiture sous la tempête nocturne pour aller voir ce qui se passe au bourg",
          effects: { soil: 0, water: -4, bio: -12, harvest: 0.5 },
          lesson:
            "Chutes d'arbres, câbles haute tension au sol et routes inondées : rester à l'abri tant que la tempête n'est pas passée (Ch. 31.4–31.5).",
        },
      ],
    },
    {
      month: "Jour 2",
      season: "Eau potable",
      image: "/static/img/potager-littoral-cressonniere-azolla.webp",
      title: "Gérer l'eau potable (3 L/pers./j) et l'eau de lavage",
      event:
        "Le robinet ne coule plus. Vous avez 40 L en jerricans propres pour 2 personnes, et une cuve extérieure de 1 000 L d'eau de pluie de toiture.",
      choices: [
        {
          label:
            "Réserver les jerricans propres à la boisson/cuisine (3 L/p/j), utiliser l'eau de pluie pour les sanitaires, et préparer un filtre gravitaire céramique 0,2 µm + ébullition franche 1 min (ou pastille chlore) pour renouveler l'eau potable",
          effects: { soil: 14, water: 4, bio: 8, harvest: 1.2 },
          lesson:
            "Protocole sanitaire exact (Ch. 26.4 & 31.4) : l'eau de pluie brute de toiture contient bactéries/fientes ; filtrer puis faire bouillir 1 min à gros bouillons la rend potable sans risque de gastro-entérite.",
        },
        {
          label:
            "Boire directement l'eau de pluie de la cuve sans filtration ni ébullition en gardant l'eau en bouteille pour la vaisselle",
          effects: { soil: -14, water: 0, bio: -14, harvest: 0.3 },
          lesson:
            "Risque majeur de diarrhée infectieuse et déshydratation en pleine coupure sans secours rapides (Ch. 26.4).",
        },
        {
          label:
            "Ajouter une grosse rasade d'eau de Javel parfumée au pif dans un seau d'eau trouble non filtrée",
          effects: { soil: -10, water: 0, bio: -12, harvest: 0.4 },
          lesson:
            "Double erreur : jamais de Javel parfumée/avec tensioactifs, et le chlore est inactivé par la matière organique d'une eau trouble non filtrée ! (Ch. 26.4).",
        },
      ],
    },
    {
      month: "Jour 3",
      season: "Chaleur & CO",
      image: "/static/img/securite-incendie-ramonage-old-coupe-feu.webp",
      title: "Chauffer une pièce refuge au bois sans intoxication au CO",
      event:
        "Il gèle à −4 °C la nuit. Votre poêle à bois est ramoné et vous disposez de bois sec (< 20 %), ainsi que d'un détecteur de monoxyde de carbone à piles.",
      choices: [
        {
          label:
            "Concentrer la vie dans la pièce du poêle (portes fermées, rideaux épais), brûler uniquement du bois sec < 20 % à feu vif en top-down, vérifier l'arrivée d'air frais et le détecteur CO EN 50291",
          effects: { soil: 4, water: 14, bio: 10, harvest: 1.2 },
          lesson:
            "Chaleur sûre et sobre (Ch. 26.2 & 31.5) : une pièce refuge divise par 3 la consommation de bois, et un feu vif sur bois sec évite bistre et monoxyde de carbone.",
        },
        {
          label:
            "Boucher toutes les grilles d'aération de la pièce et faire couver des bûches humides au ralenti toute la nuit",
          effects: { soil: 0, water: -6, bio: -18, harvest: 0.2 },
          lesson:
            "Combinaison mortelle (Ch. 26.2 & 31.5) : manque d'oxygène + feu couvé = production massive de monoxyde de carbone CO et dépôt rapide de bistre inflammable dans le conduit !",
        },
        {
          label:
            "Allumer un barbecue à charbon de bois dans la cuisine pour réchauffer plus vite",
          effects: { soil: 0, water: -8, bio: -20, harvest: 0.1 },
          lesson:
            "INTERDICTION ABSOLUE : un brasero ou barbecue intérieur tue une famille en moins d'une heure par intoxication au CO (Ch. 31.4).",
        },
      ],
    },
    {
      month: "Jour 4",
      season: "Électricité sûre",
      image: "/static/img/electronique-reparation-soudure-bms.webp",
      title: "Alimenter lampes, radio & frigo sans danger électrique",
      event:
        "Un voisin bien intentionné vous propose un « câble mâle-mâle » pour injecter le courant de son groupe électrogène directement dans une prise murale de votre maison.",
      choices: [
        {
          label:
            "Refuser catégoriquement le câble mâle-mâle (danger mortel !) : alimenter les appareils essentiels uniquement par rallonge directe dédiée ou via un inverseur de source I-0-II conforme, et recharger la station LiFePO₄ à > 5 °C",
          effects: { soil: 2, water: 12, bio: 12, harvest: 1.2 },
          lesson:
            "Sécurité électrique vitale (Ch. 30.7 & 31.4) : un câble mâle-mâle réinjecte 20 000 V sur le réseau Enedis (électrocutant les techniciens) et expose à des broches 230 V mortelles ; une LiFePO₄ ne se charge JAMAIS sous 0 °C.",
        },
        {
          label:
            "Brancher le câble mâle-mâle dans la prise du salon sans couper le disjoncteur général",
          effects: { soil: 0, water: -10, bio: -20, harvest: 0.1 },
          lesson:
            "Risque d'électrocution mortelle immédiate pour vous et pour les agents Enedis en intervention sur la ligne, plus risque d'incendie au retour du courant (Ch. 31.4).",
        },
        {
          label:
            "Charger la batterie lithium LiFePO₄ dehors dans l'abri gelé à −5 °C avec le panneau solaire",
          effects: { soil: 0, water: -10, bio: -8, harvest: 0.5 },
          lesson:
            "Charger une cellule LiFePO₄ sous 0 °C provoque un dépôt irréversible de lithium métallique (lithium plating) détruisant la batterie et créant un risque de court-circuit interne (Ch. 30.7).",
        },
      ],
    },
    {
      month: "Jour 5",
      season: "Entraide & Radio",
      image: "/static/img/autonomie-realiste-atelier-collectif.webp",
      title: "Information officielle & entraide de hameau",
      event:
        "Toujours aucun réseau mobile ni internet. Les rumeurs commencent à circuler dans le village, et une voisine âgée vit seule 200 m plus bas.",
      choices: [
        {
          label:
            "Écouter les bulletins officiels (France Inter / radio locale FM), convenir d'un canal et d'horaires fixes en PMR446 avec deux voisins et aller vérifier la chaleur, l'eau et les médicaments de la voisine isolée",
          effects: { soil: 6, water: 6, bio: 12, harvest: 1.2 },
          lesson:
            "Cœur de la résilience (Ch. 31.4 & 32.2) : l'information vérifiée évite la panique, des rendez-vous radio PMR446 économisent les piles, et l'entraide de voisinage sauve les personnes vulnérables.",
        },
        {
          label:
            "S'enfermer chez soi sans parler à personne en laissant les talkies-walkies allumés en continu jour et nuit",
          effects: { soil: 0, water: -6, bio: -8, harvest: 0.5 },
          lesson:
            "L'isolement aggrave les risques en cas d'accident domestique, et la veille radio permanente vide vos piles en 24 heures (Ch. 31.4).",
        },
        {
          label:
            "Croire une rumeur alarmiste non vérifiée et abandonner sa maison chauffée sur des routes verglacées",
          effects: { soil: -4, water: -8, bio: -10, harvest: 0.4 },
          lesson:
            "On ne quitte jamais un abri sûr sans consigne officielle préfectorale ou danger immédiat avéré (incendie/crue) (Ch. 31.4–31.5).",
        },
      ],
    },
    {
      month: "Jour 6",
      season: "Sauver les vivres",
      image: "/static/img/four-a-pain-fumoir-shoyu-autonomie.webp",
      title: "Sauvetage du congélateur sans risque de botulisme",
      event:
        "Au 6e jour sans courant durable, les viandes et légumes du congélateur commencent à dégeler (< 4 °C). Il faut les cuisiner ou les stabiliser sans intoxication alimentaire.",
      choices: [
        {
          label:
            "Cuisiner aussitôt les denrées encore froides (< 4 °C) pour un repas partagé au hameau, saler/lactofermenter les légumes compatibles et n'appertiser viandes/légumes peu acides (pH ≥ 4,6) QU'à l'autoclave 116–121 °C (sinon consommer sous 48 h)",
          effects: { soil: 8, water: 6, bio: 10, harvest: 1.2 },
          lesson:
            "Règle sanitaire absolue (Ch. 23.3 & 31.4) : jamais de recongélation d'un produit décongelé, et jamais de bocaux de viande/haricots au simple bain-marie à 100 °C (risque mortel de Clostridium botulinum !).",
        },
        {
          label:
            "Mettre viandes et haricots verts décongelés en bocaux et les bouillir 45 minutes dans une simple marmite d'eau (100 °C) pour les garder 6 mois",
          effects: { soil: -6, water: -4, bio: -18, harvest: 0.2 },
          lesson:
            "DANGER MORTEL (Ch. 23.3) : les spores de Clostridium botulinum survivent à 100 °C en milieu pH ≥ 4,6 et produisent une neurotoxine mortelle dans le bocal !",
        },
        {
          label:
            "Laisser la viande décongelée 4 jours à température ambiante avant de la consommer pour ne pas gaspiller",
          effects: { soil: -4, water: 0, bio: -16, harvest: 0.2 },
          lesson:
            "Toxi-infection alimentaire assurée : tout produit frais resté au-dessus de 4 °C sans cuisson/salaison adaptée doit être écarté.",
        },
      ],
    },
    {
      month: "Jour 7",
      season: "Hygiène sans eau",
      image: "/static/img/herboristerie-galenique-droguerie-naturelle.webp",
      title: "Sanitaires, lavage des mains & hygiène domestique sobre",
      event:
        "Sans pression d'eau courante, les chasses d'eau classiques consommeraient 40 L/jour. Maintenir une hygiène stricte des mains est pourtant vital pour éviter toute épidémie digestive.",
      choices: [
        {
          label:
            "Basculer immédiatement sur un seau de toilettes sèches avec sciure/copeaux (compostage dédié 18–24 mois hors potager) et installer un lave-mains gravitaire au savon à la sortie",
          effects: { soil: 14, water: 6, bio: 10, harvest: 1.3 },
          lesson:
            "Hygiène low-tech impeccable (Ch. 29.5 & 31.4) : zéro litre d'eau gaspillé, zéro odeur grâce à la sciure carbonée et lavage des mains systématique au savon.",
        },
        {
          label:
            "Utiliser vos jerricans d'eau potable pour tirer la chasse d'eau classique",
          effects: { soil: -16, water: 0, bio: -6, harvest: 0.4 },
          lesson:
            "Une seule chasse consomme 9 L = 3 jours d'eau de boisson d'un adulte ! (Ch. 29.5).",
        },
        {
          label:
            "Mélanger eau de Javel et vinaigre blanc pour « mieux désinfecter » le seau dans la salle de bain fermée",
          effects: { soil: -6, water: 0, bio: -18, harvest: 0.2 },
          lesson:
            "DANGER CHIMIQUE MORTEL (Ch. 27.7) : acide + Javel libère du dichlore gazeux (Cl₂) gravement toxique pour les poumons !",
        },
      ],
    },
    {
      month: "Jour 8",
      season: "Alerte crue",
      image: "/static/img/maconnerie-chaux-couverture-zinguerie.webp",
      title: "Pluies diluviennes : montée rapide du ruisseau en bas de vallée",
      event:
        "Un redoux pluvieux fait déborder le ruisseau en bas du hameau : la route d'accès est déjà recouverte de 35 cm d'eau rapide et l'eau approche du rez-de-chaussée d'un voisin.",
      choices: [
        {
          label:
            "Ne JAMAIS s'engager en voiture ni à pied dans les 35 cm d'eau courante ; couper électricité et gaz, mettre vivres/papiers à l'étage et appeler le 112 si évacuation urgente requise",
          effects: { soil: 6, water: 6, bio: 14, harvest: 1.3 },
          lesson:
            "Règle vitale anti-crue (Ch. 31.5) : 30 cm d'eau en mouvement suffisent à soulever et emporter une voiture ! On coupe les réseaux, on monte à l'étage et on attend les secours.",
        },
        {
          label:
            "Tenter de traverser les 35 cm d'eau en voiture utilitaire pour aller chercher du carburant",
          effects: { soil: 0, water: -6, bio: -20, harvest: 0.1 },
          lesson:
            "Première cause de décès lors des inondations en France : la voiture devient un piège flottant incontrôlable dès 30 cm d'eau rapide (Ch. 31.5).",
        },
        {
          label:
            "Descendre dans la cave inondée sans avoir coupé le tableau électrique pour sauver des bocaux",
          effects: { soil: -2, water: -4, bio: -18, harvest: 0.2 },
          lesson:
            "Risque mortel d'électrocution et de noyade rapide dans un sous-sol en cours de remplissage (Ch. 31.5).",
        },
      ],
    },
    {
      month: "Jour 9",
      season: "Premiers secours",
      image: "/static/img/atelier-bois-rabot-metal-taraudage.webp",
      title: "Incident domestique : brûlure thermique à la cuisson au bois",
      event:
        "En manipulant une marmite d'eau bouillante sur le poêle, votre compagnon s'ébouillante l'avant-bras (rougeur vive et cloque sur la taille d'une paume).",
      choices: [
        {
          label:
            "Appliquer immédiatement la règle 15–15–15 : arroser à l'eau fraîche tempérée (15–20 °C) à 15 cm en amont pendant 15–20 min, retirer bijoux/vêtements non collés sans percer la cloque, couvrir proprement et demander un avis médical (15/112)",
          effects: { soil: 4, water: 2, bio: 14, harvest: 1.3 },
          lesson:
            "Geste PSC irréprochable (Ch. 31.3) : le refroidissement prolongé à eau tempérée stoppe la brûlure en profondeur ; on ne perce jamais une cloque et on ne met aucun corps gras.",
        },
        {
          label:
            "Appliquer du beurre, de l'huile essentielle pure et des glaçons directement sur la peau, puis percer la cloque avec une aiguille",
          effects: { soil: 0, water: 0, bio: -16, harvest: 0.3 },
          lesson:
            "Triplement dangereux (Ch. 31.3) : le gras retient la chaleur et infecte la plaie, la glace nécrose les tissus et percer la cloque ouvre une porte directe aux infections !",
        },
        {
          label:
            "Arracher de force la manche collée à la brûlure puis laisser sécher sans refroidir",
          effects: { soil: 0, water: 0, bio: -14, harvest: 0.4 },
          lesson:
            "Un tissu collé à une brûlure ne s'arrache jamais (on refroidit à travers et on découpe autour si besoin) (Ch. 31.3).",
        },
      ],
    },
    {
      month: "Jour 10",
      season: "Nutrition d'hiver",
      image: "/static/img/nutrition-hivernale-nixtamalisation-mais.webp",
      title: "Maintenir énergie, vitamine C et digestion sur vos stocks",
      event:
        "Depuis dix jours, vous vivez sur vos réserves (blé/riz, lentilles, haricots secs, courges, bocaux de choucroute crue, pommes, noix et sel marin). L'énergie baisse un peu.",
      choices: [
        {
          label:
            "Associer céréales + légumineuses trempées 12–24 h (réduction des phytates + protéines complètes), ajouter chaque jour choucroute crue / choux du jardin (vitamine C) et noix/huile de colza (oméga-3)",
          effects: { soil: 8, water: 6, bio: 10, harvest: 1.3 },
          lesson:
            "Nutrition d'autonomie maîtrisée (Ch. 17.5) : le trempage divise l'acide phytique et les temps de cuisson au bois, tandis que les légumes lactofermentés crus fournissent la vitamine C cruciale en hiver.",
        },
        {
          label:
            "Ne manger que des pâtes blanches sans légumes ni protéines et jeter le jus de la choucroute",
          effects: { soil: -4, water: 0, bio: -8, harvest: 0.6 },
          lesson:
            "Carences rapides en fibres, vitamine C et protéines, plus fatigue accrue au froid (Ch. 17.5).",
        },
        {
          label:
            "Cuire les haricots rouges secs seulement 10 minutes à feu doux pour économiser le bois",
          effects: { soil: -2, water: 2, bio: -14, harvest: 0.3 },
          lesson:
            "Intoxication sévère à la phytohémagglutinine (phasine) ! Les haricots secs doivent tremper puis bouillir à gros bouillons ≥ 10–15 min (marmite norvégienne ensuite pour économiser le bois) (Ch. 17.3).",
        },
      ],
    },
    {
      month: "Jour 12",
      season: "Sécurité feu",
      image: "/static/img/securite-incendie-ramonage-old-coupe-feu.webp",
      title: "Fumée inhabituelle & grondement dans le conduit d'un voisin",
      event:
        "Un voisin qui brûlait du sapin vert depuis 10 jours vous appelle affolé : un grondement sourd résonne dans son tuyau de poêle et des flammèches sortent sur le toit (feu de cheminée !).",
      choices: [
        {
          label:
            "Fermer immédiatement tous les tirages d'air du poêle, éloigner tout combustible du conduit, évacuer et alerter les pompiers (18/112) — SANS JAMAIS jeter un seau d'eau froide dans le foyer ou le conduit !",
          effects: { soil: 4, water: 6, bio: 14, harvest: 1.3 },
          lesson:
            "Réflexe vital incendie (Ch. 31.5) : de l'eau jetée dans un conduit à 1 000 °C se vaporise instantanément (×1 700 en volume) et fait exploser la maçonnerie de la cheminée !",
        },
        {
          label:
            "Jeter un grand seau d'eau glacée directement sur les braises et dans la buse du poêle",
          effects: { soil: -4, water: -4, bio: -20, harvest: 0.1 },
          lesson:
            "DANGER D'EXPLOSION DE VAPEUR et d'éclatement du conduit (Ch. 31.5) : toujours couper l'air et appeler le 18/112 !",
        },
        {
          label:
            "Ouvrir grand la porte du poêle et toutes les fenêtres pour « évacuer la fumée »",
          effects: { soil: 0, water: -6, bio: -16, harvest: 0.2 },
          lesson:
            "Apporter de l'oxygène attise instantanément le feu de bistre au-delà de 1 200 °C et propage l'incendie à la charpente (Ch. 31.5).",
        },
      ],
    },
    {
      month: "Jour 15",
      season: "Retour réseau",
      image: "/static/img/electronique-reparation-soudure-bms.webp",
      title: "Rétablissement du réseau & retour d'expérience du hameau",
      event:
        "Le courant et l'eau reviennent au 15e jour ! Avant de tout rebrancher et reprendre la routine, vous sécurisez la remise en route.",
      choices: [
        {
          label:
            "Réenclencher les circuits progressivement (éviter l'appel de courant simultané), laisser couler l'eau froide quelques minutes (vérifier l'avis mairie de potabilité), recharger les stocks d'eau/piles et noter 3 améliorations en réunion de hameau",
          effects: { soil: 10, water: 10, bio: 10, harvest: 1.3 },
          lesson:
            "Clôture exemplaire (Ch. 31.4 & 32.2) : remise sous tension progressive, vigilance potabilité de l'eau après remise en pression des conduites et apprentissage collectif rendent tout le hameau plus serein pour l'avenir.",
        },
        {
          label:
            "Tout réenclencher d'un coup, boire immédiatement l'eau trouble du robinet et ranger le matériel de secours sans le recharger",
          effects: { soil: -8, water: -6, bio: -8, harvest: 0.5 },
          lesson:
            "Après une coupure longue, l'eau peut être temporairement non potable lors de la remise en pression et des batteries laissées vides se dégradent vite (Ch. 30.7 & 31.4).",
        },
        {
          label:
            "Vider la cuve de pluie et revendre le poêle à bois en pensant qu'une coupure n'arrivera plus jamais",
          effects: { soil: -6, water: -8, bio: -6, harvest: 0.4 },
          lesson:
            "Les événements climatiques extrêmes augmentent d'ici 2050 (Ch. 10.5) : entretenir calmement des redondances simples sert toute l'année !",
        },
      ],
    },
  ];
}

function badgeForScore(score) {
  if (score >= 85) return "Maître du Sol Vivant";
  if (score >= 70) return "Maraîcher Autonome";
  if (score >= 55) return "Apprenti Prometteur";
  return "Première Saison d'Apprentissage";
}

function computeFinalResult(state, harvestMax = 55) {
  const soilScore = clamp(state.soil, 0, 100);
  const waterScore = clamp(state.water, 0, 100);
  const bioScore = clamp(state.bio, 0, 100);
  const harvestKg = Math.max(0, Number(state.harvest.toFixed(1)));
  const harvestScore = clamp(Math.round((harvestKg / harvestMax) * 100), 0, 100);

  const totalScore = clamp(
    Math.round(soilScore * 0.3 + waterScore * 0.2 + bioScore * 0.2 + harvestScore * 0.3),
    0,
    100
  );

  const badge = badgeForScore(totalScore);

  return { soilScore, waterScore, bioScore, harvestKg, harvestScore, totalScore, badge };
}

function loadLocalBest() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_CHALLENGE_KEY) || "null");
  } catch {
    return null;
  }
}

function saveLocalBest(score, badge, harvestKg) {
  const prev = loadLocalBest();
  const attempts = (Number(prev?.attempts) || 0) + 1;
  const best_score = Math.max(Number(prev?.best_score) || 0, score);
  const best_badge = score >= (Number(prev?.best_score) || 0) ? badge : prev.best_badge;
  const best_harvest_kg = Math.max(Number(prev?.best_harvest_kg) || 0, harvestKg);
  const next = {
    best_score,
    best_badge,
    best_harvest_kg,
    attempts,
    last_played_at: new Date().toISOString(),
  };
  try {
    localStorage.setItem(LOCAL_CHALLENGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

async function persistRun(result) {
  const local = saveLocalBest(result.totalScore, result.badge, result.harvestKg);
  if (!isAuthenticated()) return local;
  try {
    const res = await fetch("/api/v1/challenge/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        score: result.totalScore,
        harvest_kg: result.harvestKg,
        soil_health: result.soilScore,
      }),
    });
    if (res.ok) {
      const body = await res.json();
      if (body.challenge) return body.challenge;
    }
  } catch {}
  return local;
}

function initChallenge() {
  const mount = document.getElementById("challenge-mount");
  if (!mount) return;

  let serverBest = null;
  let serverProfile = {};
  try {
    serverBest = JSON.parse(document.getElementById("challenge-best-data")?.textContent || "null");
  } catch {}
  try {
    serverProfile = JSON.parse(
      document.getElementById("challenge-profile-data")?.textContent || "{}"
    );
  } catch {}

  const localProfile = isAuthenticated() ? serverProfile : loadGardenProfileLocal();
  let best = serverBest || loadLocalBest();

  let selectedClimate = CLIMATES[localProfile?.climate_zone] ? localProfile.climate_zone : "tempere";
  let selectedSoil = SOILS[localProfile?.soil_type] ? localProfile.soil_type : "franc";
  let selectedScenario = "potager";

  let phase = "setup"; // "setup" | "playing" | "summary"
  let turns = [];
  let turnIndex = 0;
  let state = { soil: 60, water: 65, bio: 55, harvest: 0 };
  let lastChoice = null;
  let lastDelta = null;
  let history = [];
  let saving = false;
  let finalResult = null;

  function startRun() {
    const cl = CLIMATES[selectedClimate] || CLIMATES.tempere;
    const so = SOILS[selectedSoil] || SOILS.franc;
    const seedRoll = Math.floor(Math.random() * 1000);
    const builder =
      selectedScenario === "microferme"
        ? buildFarmTurns
        : selectedScenario === "proBfr"
          ? buildProBfrTurns
          : selectedScenario === "crise15j"
            ? buildCrise15jTurns
            : buildTurns;
    turns = builder(selectedClimate, selectedSoil, seedRoll).map((t) => ({
      ...t,
      choices: shuffleArray(t.choices.map((c, idx) => ({ ...c, good: idx === 0 }))),
    }));
    turnIndex = 0;
    state =
      selectedScenario === "crise15j"
        ? { soil: 60, water: 60, bio: 60, harvest: 0 }
        : selectedScenario === "proBfr"
          ? { soil: 55, water: clamp(60 + so.soilBonus, 35, 80), bio: 60, harvest: 0 }
          : {
              soil: clamp(60 + so.soilBonus, 30, 80),
              water: clamp(65 + so.waterBonus + cl.rainBonus, 35, 85),
              bio: 55,
              harvest: 0,
            };
    lastChoice = null;
    lastDelta = null;
    history = [];
    finalResult = null;
    phase = "playing";
    render();
  }

  function deltaBadge(val, suffix = "") {
    if (!val) return "";
    const cls = val > 0 ? "is-pos" : "is-neg";
    const sign = val > 0 ? "+" : "";
    return `<span class="gauge-delta ${cls}">${sign}${val}${suffix}</span>`;
  }

  function renderGauges() {
    const sc = SCENARIOS[selectedScenario] || SCENARIOS.potager;
    const [g1, g2, g3, g4] = sc.gauges || ["Santé du sol", "Réserve d'eau", "Biodiversité", "Récoltes cumulées"];
    const unit = sc.harvestUnit || " kg";
    const harvestPct = clamp(Math.round((state.harvest / sc.harvestMax) * 100), 0, 100);
    return `
      <div class="challenge-gauges" aria-label="Indicateurs de la simulation">
        <div class="gauge-card">
          <div class="gauge-top">
            <span>${escapeHtml(g1)}</span>
            <strong>${state.soil} / 100 ${lastDelta ? deltaBadge(lastDelta.soil) : ""}</strong>
          </div>
          <div class="gauge-track"><div class="gauge-fill fill-soil" style="width:${state.soil}%"></div></div>
        </div>
        <div class="gauge-card">
          <div class="gauge-top">
            <span>${escapeHtml(g2)}</span>
            <strong>${state.water} / 100 ${lastDelta ? deltaBadge(lastDelta.water) : ""}</strong>
          </div>
          <div class="gauge-track"><div class="gauge-fill fill-water" style="width:${state.water}%"></div></div>
        </div>
        <div class="gauge-card">
          <div class="gauge-top">
            <span>${escapeHtml(g3)}</span>
            <strong>${state.bio} / 100 ${lastDelta ? deltaBadge(lastDelta.bio) : ""}</strong>
          </div>
          <div class="gauge-track"><div class="gauge-fill fill-bio" style="width:${state.bio}%"></div></div>
        </div>
        <div class="gauge-card">
          <div class="gauge-top">
            <span>${escapeHtml(g4)}</span>
            <strong>${state.harvest.toFixed(1).replace(".", ",")}${escapeHtml(unit)} ${lastDelta ? deltaBadge(lastDelta.harvest, unit) : ""}</strong>
          </div>
          <div class="gauge-track"><div class="gauge-fill fill-harvest" style="width:${harvestPct}%"></div></div>
        </div>
      </div>
    `;
  }

  function renderSetup() {
    const sc = SCENARIOS[selectedScenario] || SCENARIOS.potager;
    mount.innerHTML = `
      <div class="challenge-setup-card">
        <div class="challenge-setup-grid">
          <div>
            <h2>Configurez votre scénario et votre terrain</h2>
            <div class="lab-pill-row" role="group" aria-label="Choix du scénario" style="display:flex;gap:.5rem;flex-wrap:wrap;margin:.6rem 0 1rem;">
              ${Object.entries(SCENARIOS)
                .map(
                  ([k, v]) =>
                    `<button type="button" class="pill-btn ${k === selectedScenario ? "is-active" : ""}" data-scenario="${k}" aria-pressed="${k === selectedScenario ? "true" : "false"}">${escapeHtml(v.shortLabel)}</button>`
                )
                .join("")}
            </div>
            <p>${sc.desc}</p>

            <div class="challenge-selectors">
              <label class="lab-field">
                <span>Scénario</span>
                <select id="chall-scenario" class="season-select">
                  ${Object.entries(SCENARIOS)
                    .map(
                      ([k, v]) =>
                        `<option value="${k}" ${k === selectedScenario ? "selected" : ""}>${escapeHtml(
                          v.label
                        )}</option>`
                    )
                    .join("")}
                </select>
              </label>
              <label class="lab-field">
                <span>Zone climatique</span>
                <select id="chall-climate" class="season-select">
                  ${Object.entries(CLIMATES)
                    .map(
                      ([k, v]) =>
                        `<option value="${k}" ${k === selectedClimate ? "selected" : ""}>${escapeHtml(
                          v.label
                        )}</option>`
                    )
                    .join("")}
                </select>
              </label>
              <label class="lab-field">
                <span>Texture de votre sol</span>
                <select id="chall-soil" class="season-select">
                  ${Object.entries(SOILS)
                    .map(
                      ([k, v]) =>
                        `<option value="${k}" ${k === selectedSoil ? "selected" : ""}>${escapeHtml(
                          v.label
                        )}</option>`
                    )
                    .join("")}
                </select>
              </label>
            </div>

            ${
              best && typeof best.best_score === "number"
                ? `<p class="challenge-best-pill">Record personnel : <strong>${best.best_score} / 100</strong> — ${escapeHtml(
                    best.best_badge || badgeForScore(best.best_score)
                  )} (${Number(best.runs || best.attempts) || 1} partie${(Number(best.runs || best.attempts) || 1) > 1 ? "s" : ""})</p>`
                : ""
            }

            <div class="lab-actions-row">
              <button type="button" class="btn btn-primary" id="chall-start-btn">${escapeHtml(sc.startBtn || "Démarrer la simulation")}</button>
            </div>
          </div>

          <figure class="plate-figure challenge-cover">
            <img src="${escapeHtml(sc.cover)}" alt="${escapeHtml(sc.coverAlt)}" loading="eager">
          </figure>
        </div>
      </div>
    `;

    mount.querySelectorAll("[data-scenario]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedScenario = btn.dataset.scenario;
        render();
      });
    });
    mount.querySelector("#chall-scenario")?.addEventListener("change", (e) => {
      selectedScenario = e.target.value;
      render();
    });
    mount.querySelector("#chall-climate")?.addEventListener("change", (e) => {
      selectedClimate = e.target.value;
    });
    mount.querySelector("#chall-soil")?.addEventListener("change", (e) => {
      selectedSoil = e.target.value;
    });
    mount.querySelector("#chall-start-btn")?.addEventListener("click", startRun);
  }

  function renderPlaying() {
    const sc = SCENARIOS[selectedScenario] || SCENARIOS.potager;
    const turn = turns[turnIndex];
    const progressPct = Math.round(((turnIndex + (lastChoice !== null ? 1 : 0)) / turns.length) * 100);

    mount.innerHTML = `
      <div class="challenge-topbar">
        <span class="challenge-month-pill">${escapeHtml(sc.turnPrefix || "Mois")} ${turnIndex + 1} / ${turns.length} · <strong>${escapeHtml(
      turn.month
    )}</strong> (${escapeHtml(turn.season)})</span>
        <span class="challenge-context-tag">${escapeHtml(sc.shortLabel)} · ${escapeHtml(CLIMATES[selectedClimate].label)} · ${escapeHtml(
      SOILS[selectedSoil].label
    )}</span>
      </div>
      <div class="progress-track challenge-progress" aria-hidden="true">
        <div class="progress-fill" style="width:${progressPct}%"></div>
      </div>

      ${renderGauges()}

      <article class="challenge-turn-card">
        <div class="challenge-turn-grid">
          <div class="challenge-turn-body">
            <h2>${escapeHtml(turn.title)}</h2>
            <p class="challenge-event">${escapeHtml(turn.event)}</p>

            <div class="challenge-choices">
              ${turn.choices
                .map((ch, idx) => {
                  let cls = "";
                  if (lastChoice !== null) {
                    if (idx === lastChoice) cls = ch.good ? "is-correct" : "is-picked";
                  }
                  return `
                    <button
                      type="button"
                      class="aux-opt-btn challenge-choice-btn ${cls}"
                      data-cidx="${idx}"
                      ${lastChoice !== null ? "disabled" : ""}
                    >
                      ${escapeHtml(ch.label)}
                    </button>`;
                })
                .join("")}
            </div>

            ${
              lastChoice !== null
                ? `<div class="lab-diagnosis ${
                    turn.choices[lastChoice].good ? "is-ok" : "is-warn"
                  }" aria-live="polite">
                     <p>${escapeHtml(turn.choices[lastChoice].lesson)}</p>
                   </div>
                   <div class="lab-actions-row">
                     <button type="button" class="btn btn-primary" id="chall-next-btn">
                       ${turnIndex < turns.length - 1 ? `Passer à ${escapeHtml(turns[turnIndex + 1].month)} →` : "Découvrir mon bilan final →"}
                     </button>
                   </div>`
                : ""
            }
          </div>

          <figure class="plate-figure challenge-turn-figure">
            <img src="${escapeHtml(turn.image)}" alt="${escapeHtml(turn.title)}" loading="lazy">
          </figure>
        </div>
      </article>
    `;

    mount.querySelectorAll("[data-cidx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (lastChoice !== null) return;
        const idx = Number(btn.dataset.cidx);
        const picked = turn.choices[idx];
        lastChoice = idx;
        lastDelta = picked.effects;
        const scCur = SCENARIOS[selectedScenario] || SCENARIOS.potager;
        const rawHarvest = Math.max(0, Number((state.harvest + picked.effects.harvest).toFixed(1)));
        state = {
          soil: clamp(state.soil + picked.effects.soil, 0, 100),
          water: clamp(state.water + picked.effects.water, 0, 100),
          bio: clamp(state.bio + picked.effects.bio, 0, 100),
          harvest: selectedScenario === "crise15j" ? Math.min(scCur.harvestMax, rawHarvest) : rawHarvest,
        };
        history.push({
          month: turn.month,
          title: turn.title,
          choice: picked.label,
          lesson: picked.lesson,
          good: Boolean(picked.good),
        });
        render();
        mount.querySelector("#chall-next-btn")?.focus();
      });
    });

    mount.querySelector("#chall-next-btn")?.addEventListener("click", async () => {
      if (turnIndex < turns.length - 1) {
        turnIndex += 1;
        lastChoice = null;
        lastDelta = null;
        render();
      } else {
        const scNow = SCENARIOS[selectedScenario] || SCENARIOS.potager;
        finalResult = computeFinalResult(state, scNow.harvestMax);
        lastDelta = null;
        phase = "summary";
        saving = true;
        render();
        best = await persistRun(finalResult);
        saving = false;
        render();
      }
    });
  }

  function renderSummary() {
    const sc = SCENARIOS[selectedScenario] || SCENARIOS.potager;
    const [g1, g2, g3] = sc.gauges || ["Santé du sol", "Réserve d'eau", "Biodiversité"];
    const r = finalResult;
    const advice = [];

    if (selectedScenario === "proBfr") {
      if (r.soilScore < 70) {
        advice.push({
          text: "Sécuriser votre matelas BFR de printemps, vos provisions MSA et votre régime fiscal",
          href: "/cours/tresorerie-bfr-comptabilite-aides-retraite",
          label: "Revoir Ch. 22.4",
        });
      }
      if (r.waterScore < 70) {
        advice.push({
          text: "Fiabiliser plan de culture 4 saisons, ombrage canicule et conservation post-récolte",
          href: "/cours/plan-culture-annuel-series",
          label: "Revoir Ch. 21.1 & 21.3",
        });
      }
      if (r.bioScore < 70) {
        advice.push({
          text: "Sécuriser vos débouchés (AMAP/chefs) et le cadre légal TESA / WWOOFing / HACCP",
          href: "/cours/commercialisation-marche-amap-main-doeuvre",
          label: "Revoir Ch. 22.5",
        });
      }
    } else if (selectedScenario === "crise15j") {
      if (r.soilScore < 70) {
        advice.push({
          text: "Consolider votre protocole eau potable (3 L/p/j, filtration 0,2 µm, ébullition) et toilettes sèches",
          href: "/cours/eau-potable-filtration-puits-sanitaire",
          label: "Revoir Ch. 26.4 & 29.5",
        });
      }
      if (r.waterScore < 70) {
        advice.push({
          text: "Maîtriser bois sec < 20 %, batteries LiFePO₄ (> 0 °C) et sécurité électrique hors réseau",
          href: "/cours/resilience-coupures-crise-radio-autonomie",
          label: "Revoir Ch. 30.7 & 31.4",
        });
      }
      if (r.bioScore < 70) {
        advice.push({
          text: "Revoir les réflexes vitaux anti-CO, feu de cheminée, crue 30 cm, botulisme et gestes PSC",
          href: "/cours/securite-incendie-ramonage-old-inondations",
          label: "Revoir Ch. 31.3 & 31.5",
        });
      }
    } else {
      if (r.soilScore < 70) {
        advice.push({
          text: "Renforcer la structure et la vie du sol (ressuyage, non-retournement, compost en surface)",
          href: "/cours/le-sol-vivant",
          label: "Revoir Ch. 1.2–1.3 & 3.1–3.2",
        });
      }
      if (r.waterScore < 70) {
        advice.push({
          text: "Sécuriser l'autonomie en eau (paillage 10 cm, cuve de pluie, arrosage profond au pied)",
          href: "/cours/autonomie-eau-biodiversite",
          label: "Revoir Ch. 6.1 & 10.3",
        });
      }
      if (r.bioScore < 70) {
        advice.push({
          text: "Protéger vos auxiliaires (zéro insecticide/poison, bordures d'hiver, filets mécaniques)",
          href: "/cours/auxiliaires-et-prevention",
          label: "Revoir Ch. 7.1 & 10.3",
        });
      }
      if (r.harvestKg < sc.harvestLow) {
        advice.push({
          text: "Optimiser les relais de saison et la gestion des vacances pour remplir davantage le panier",
          href: "/cours/chronique-premiere-saison",
          label: "Revoir Ch. 8.1 & 11.1",
        });
      }
    }

    mount.innerHTML = `
      <section class="challenge-summary-card">
        <p class="eyebrow">Bilan final • ${escapeHtml(sc.shortLabel)} • ${escapeHtml(CLIMATES[selectedClimate].label)}</p>
        <div class="challenge-score-hero">
          <div class="challenge-score-circle">
            <strong>${r.totalScore}</strong>
            <span>/ 100</span>
          </div>
          <div>
            <h2>${escapeHtml(r.badge)}</h2>
            <p>
              Vous avez ${escapeHtml(sc.summaryVerb || "récolté")} <strong>${String(r.harvestKg).replace(".", ",")}${escapeHtml(sc.harvestUnit || " kg")}</strong> ${escapeHtml(sc.summaryUnit)}, avec « ${escapeHtml(g1)} » à <strong>${r.soilScore}/100</strong>, « ${escapeHtml(g2)} » à <strong>${r.waterScore}/100</strong> et « ${escapeHtml(g3)} » à <strong>${r.bioScore}/100</strong>.
            </p>
            <p class="plan-saved-note">
              ${
                saving
                  ? "Enregistrement du score…"
                  : best
                    ? `Meilleur score enregistré : ${best.best_score}/100 (${escapeHtml(
                        best.best_badge || badgeForScore(best.best_score)
                      )}).`
                    : ""
              }
            </p>
          </div>
        </div>

        ${renderGauges()}

        ${
          advice.length > 0
            ? `<div class="challenge-advice">
                 <h3>Axes de progrès ciblés</h3>
                 <ul>
                   ${advice
                     .map(
                       (a) =>
                         `<li>${escapeHtml(a.text)} — <a href="${a.href}">${escapeHtml(a.label)} →</a></li>`
                     )
                     .join("")}
                 </ul>
               </div>`
            : `<div class="lab-diagnosis is-ok">
                 <p>Parcours remarquablement équilibré ! Vos 4 jauges sont au vert : vous maîtrisez les réflexes techniques et de sécurité de ce scénario.</p>
               </div>`
        }

        <details class="challenge-recap-details">
          <summary>Relire le journal de vos ${history.length} décisions</summary>
          <ol class="challenge-recap-list">
            ${history
              .map(
                (h) => `
                <li class="${h.good ? "is-good" : "is-mixed"}">
                  <strong>${escapeHtml(h.month)} — ${escapeHtml(h.title)}</strong>
                  <p><em>Votre choix :</em> ${escapeHtml(h.choice)}</p>
                  <p>${escapeHtml(h.lesson)}</p>
                </li>`
              )
              .join("")}
          </ol>
        </details>

        <div class="lab-actions-row">
          <button type="button" class="btn btn-primary" id="chall-replay-btn">Rejouer ce scénario</button>
          <button type="button" class="btn btn-secondary" id="chall-reconfig-btn">Changer de scénario / climat / sol</button>
          <a class="btn btn-secondary" href="/carnet">Retour au carnet de bord</a>
        </div>
      </section>
    `;

    mount.querySelector("#chall-replay-btn")?.addEventListener("click", startRun);
    mount.querySelector("#chall-reconfig-btn")?.addEventListener("click", () => {
      phase = "setup";
      render();
    });
  }

  function render() {
    if (phase === "setup") renderSetup();
    else if (phase === "playing") renderPlaying();
    else renderSummary();
  }

  render();
}

document.addEventListener("DOMContentLoaded", initChallenge);
