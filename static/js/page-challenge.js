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

function badgeForScore(score) {
  if (score >= 85) return "Maître du Sol Vivant";
  if (score >= 70) return "Maraîcher Autonome";
  if (score >= 55) return "Apprenti Prometteur";
  return "Première Saison d'Apprentissage";
}

function computeFinalResult(state) {
  const soilScore = clamp(state.soil, 0, 100);
  const waterScore = clamp(state.water, 0, 100);
  const bioScore = clamp(state.bio, 0, 100);
  const harvestKg = Math.max(0, Number(state.harvest.toFixed(1)));
  const harvestScore = clamp(Math.round((harvestKg / 55) * 100), 0, 100);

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
    turns = buildTurns(selectedClimate, selectedSoil, seedRoll).map((t) => ({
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
    const harvestPct = clamp(Math.round((state.harvest / 55) * 100), 0, 100);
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
    mount.innerHTML = `
      <div class="challenge-setup-card">
        <div class="challenge-setup-grid">
          <div>
            <h2>Configurez votre parcelle de départ</h2>
            <p>Vous disposez de <strong>4 planches permanentes (12,8 m²)</strong>, d'un cabanon et de vos six outils manuels. Prenez une décision par mois et voyez comment réagissent votre sol, votre eau, vos auxiliaires et votre panier.</p>

            <div class="challenge-selectors">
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
            <img src="/static/img/chronique-quatre-planches.webp" alt="Quatre planches permanentes en plein été" loading="eager">
          </figure>
        </div>
      </div>
    `;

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
        <span class="challenge-context-tag">${escapeHtml(CLIMATES[selectedClimate].label)} · ${escapeHtml(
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
        finalResult = computeFinalResult(state);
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
    if (r.harvestKg < 38) {
      advice.push({
        text: "Optimiser les relais de saison et la gestion des vacances pour remplir davantage le panier",
        href: "/cours/chronique-premiere-saison",
        label: "Revoir Ch. 8.1 & 11.1",
      });
    }

    mount.innerHTML = `
      <section class="challenge-summary-card">
        <p class="eyebrow">Bilan annuel • ${escapeHtml(CLIMATES[selectedClimate].label)}</p>
        <div class="challenge-score-hero">
          <div class="challenge-score-circle">
            <strong>${r.totalScore}</strong>
            <span>/ 100</span>
          </div>
          <div>
            <h2>${escapeHtml(r.badge)}</h2>
            <p>
              Vous avez récolté <strong>${r.harvestKg} kg</strong> de légumes bio sur vos 4 planches, avec un sol à <strong>${r.soilScore}/100</strong>, une autonomie hydrique à <strong>${r.waterScore}/100</strong> et une biodiversité à <strong>${r.bioScore}/100</strong>.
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
          <button type="button" class="btn btn-secondary" id="chall-reconfig-btn">Changer de climat / sol</button>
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
