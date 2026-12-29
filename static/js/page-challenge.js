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
    summaryUnit: "de légumes bio sur vos 4 planches",
  },
  microferme: {
    label: "Micro-ferme autonome — Potager, verger, élevage, eau & énergie",
    shortLabel: "Micro-ferme autonome",
    desc: "Pilotez une <strong>micro-ferme autonome complète</strong> de janvier à décembre : verger &amp; vigne PIWI, basse-cour &amp; ruches, potager vivrier, clôtures, bois de chauffe, phytoépuration, solaire autonome, conserves sûres et résilience hivernale.",
    cover: "/static/img/verger-potager-bande-fleurie.webp",
    coverAlt: "Micro-ferme autonome combinant verger, potager et haies nourricières",
    harvestMax: 72.5,
    harvestLow: 48,
    summaryUnit: "de productions vivrières (potager, verger, œufs, miel & réserves)",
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
      season: "Saints de Glace",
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
            "Arroser en plein cagnard évapore près de la moitié de l'eau avant qu'elle n'atteigne les racines et favorise les maladies foliaires (mildiou aéroporté sur feuilles humides et éclaboussures d'alternariose) (Ch. 6.1).",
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
      season: "Été & Vacances",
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
      title: "Abondance de courges, choux et carottes : zéro-gaspi !",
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
            "Courges et oignons pourrissent à l'humidité ! Séparez toujours les courges (12–16 °C sec), les oignons (0–4 °C / hors gel très sec) et les racines (cave fraîche humide 1–5 °C) (Ch. 10.4).",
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
      season: "Bilan & Cap Année 2",
      image: "/static/img/schema-analyse-sol-labo.webp",
      title: "Récoltes d'hiver, bilan du carnet et rotation Année 2",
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
            "Démarrage de pro (Ch. 16.3, 16.4 & 24.1) : la taille des pépins hors gel cicatrise proprement sans geler les tissus, et le bois coupé hors sève puis séché 2 ans (< 20 % HR) chauffe deux fois mieux sans encrasser le conduit.",
        },
        {
          label:
            "Rabattre sévèrement tous les pommiers ET les cerisiers à −5 °C pour les rajeunir vite, puis brûler immédiatement les bûches fraîchement coupées",
          effects: { soil: -2, water: 0, bio: -4, harvest: -1 },
          lesson:
            "Triple erreur (Ch. 16.3 & 26.2) : tailler en plein gel nécrose le cambium, les fruitiers à noyaux (cerisier) se taillent en vert en été contre la gommose, et le bois vert (> 40 % HR) goudronne le conduit avec un rendement désastreux.",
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
            "Ramasser les fruits véreux tombés + poser des bandes pièges en carton ondulé sur les troncs, traiter les recoins du poulailler (nettoyage thermique + terre de diatomée + perchoirs isolés) et sécher le foin à < 15 % HR avant stockage",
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
            "Timing vital (Ch. 17.2 & 25.7) : traiter le Varroa dès août protège les abeilles d'hiver qui doivent vivre 6 mois, et un grain rentré bien sec (< 14 % HR) se garde plusieurs années sans moisir.",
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
    const builder = selectedScenario === "microferme" ? buildFarmTurns : buildTurns;
    turns = builder(selectedClimate, selectedSoil, seedRoll).map((t) => ({
      ...t,
      choices: shuffleArray(t.choices.map((c, idx) => ({ ...c, good: idx === 0 }))),
    }));
    turnIndex = 0;
    state = {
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
    const harvestPct = clamp(Math.round((state.harvest / sc.harvestMax) * 100), 0, 100);
    return `
      <div class="challenge-gauges" aria-label="Indicateurs du potager">
        <div class="gauge-card">
          <div class="gauge-top">
            <span>Santé du sol</span>
            <strong>${state.soil} / 100 ${lastDelta ? deltaBadge(lastDelta.soil) : ""}</strong>
          </div>
          <div class="gauge-track"><div class="gauge-fill fill-soil" style="width:${state.soil}%"></div></div>
        </div>
        <div class="gauge-card">
          <div class="gauge-top">
            <span>Réserve d'eau</span>
            <strong>${state.water} / 100 ${lastDelta ? deltaBadge(lastDelta.water) : ""}</strong>
          </div>
          <div class="gauge-track"><div class="gauge-fill fill-water" style="width:${state.water}%"></div></div>
        </div>
        <div class="gauge-card">
          <div class="gauge-top">
            <span>Biodiversité</span>
            <strong>${state.bio} / 100 ${lastDelta ? deltaBadge(lastDelta.bio) : ""}</strong>
          </div>
          <div class="gauge-track"><div class="gauge-fill fill-bio" style="width:${state.bio}%"></div></div>
        </div>
        <div class="gauge-card">
          <div class="gauge-top">
            <span>Récoltes cumulées</span>
            <strong>${state.harvest.toFixed(1).replace(".", ",")} kg ${lastDelta ? deltaBadge(lastDelta.harvest, " kg") : ""}</strong>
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
                  )} (${Number(best.runs || best.attempts) || 1} saison${(Number(best.runs || best.attempts) || 1) > 1 ? "s" : ""})</p>`
                : ""
            }

            <div class="lab-actions-row">
              <button type="button" class="btn btn-primary" id="chall-start-btn">Démarrer la saison (Janvier → Décembre)</button>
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
    const turn = turns[turnIndex];
    const progressPct = Math.round(((turnIndex + (lastChoice !== null ? 1 : 0)) / turns.length) * 100);

    mount.innerHTML = `
      <div class="challenge-topbar">
        <span class="challenge-month-pill">Mois ${turnIndex + 1} / 12 · <strong>${escapeHtml(
      turn.month
    )}</strong> (${escapeHtml(turn.season)})</span>
        <span class="challenge-context-tag">${escapeHtml((SCENARIOS[selectedScenario] || SCENARIOS.potager).shortLabel)} · ${escapeHtml(CLIMATES[selectedClimate].label)} · ${escapeHtml(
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
                       ${turnIndex < turns.length - 1 ? `Passer à ${escapeHtml(turns[turnIndex + 1].month)} →` : "Découvrir mon bilan annuel →"}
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
        state = {
          soil: clamp(state.soil + picked.effects.soil, 0, 100),
          water: clamp(state.water + picked.effects.water, 0, 100),
          bio: clamp(state.bio + picked.effects.bio, 0, 100),
          harvest: Math.max(0, Number((state.harvest + picked.effects.harvest).toFixed(1))),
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
    const r = finalResult;
    const advice = [];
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

    mount.innerHTML = `
      <section class="challenge-summary-card">
        <p class="eyebrow">Bilan annuel • ${escapeHtml(sc.shortLabel)} • ${escapeHtml(CLIMATES[selectedClimate].label)}</p>
        <div class="challenge-score-hero">
          <div class="challenge-score-circle">
            <strong>${r.totalScore}</strong>
            <span>/ 100</span>
          </div>
          <div>
            <h2>${escapeHtml(r.badge)}</h2>
            <p>
              Vous avez récolté <strong>${r.harvestKg} kg</strong> ${escapeHtml(sc.summaryUnit)}, avec un sol à <strong>${r.soilScore}/100</strong>, une autonomie hydrique à <strong>${r.waterScore}/100</strong> et une biodiversité à <strong>${r.bioScore}/100</strong>.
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
                 <p>Saison remarquablement équilibrée ! Vos 4 jauges sont au vert : vous avez les réflexes complets d'un maraîcher sur sol vivant.</p>
               </div>`
        }

        <details class="challenge-recap-details">
          <summary>Relire le journal de vos 12 décisions mensuelles</summary>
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
          <button type="button" class="btn btn-primary" id="chall-replay-btn">Rejouer une nouvelle saison</button>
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
