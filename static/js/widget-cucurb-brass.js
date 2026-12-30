import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "cb-1",
    title: "15 juin : 12 fleurs de courgettes, zéro petite courgette",
    scene:
      "Votre pied de courgette est magnifique mais toutes ses fleurs ouvertes jusqu'ici ont une tige fine sans mini-fruit dessous.",
    options: [
      {
        label: "Je patiente une semaine : les fleurs mâles sortent toujours d'abord pour attirer les bourdons, les fleurs femelles arrivent juste après !",
        ok: true,
        feedback:
          "Bien vu ! C'est le rythme biologique normal des Cucurbitacées ; ajoutez quelques pieds de bourrache pour fidéliser les pollinisateurs.",
      },
      {
        label: "Je coupe toutes les fleurs mâles pour forcer la plante à faire des fruits",
        ok: false,
        feedback:
          "Sans fleurs mâles, il n'y aura plus de pollen pour féconder les fleurs femelles quand elles s'ouvriront !",
      },
    ],
  },
  {
    id: "cb-2",
    title: "Faut-il tailler vos pieds de potimarrons et butternuts en juillet ?",
    scene:
      "Vos courges courent sur 3 mètres avec un feuillage sain et de nombreux jeunes fruits. Un livre ancien conseille de couper court après deux feuilles.",
    options: [
      {
        label: "Je ne taille pas le feuillage en été (chaque feuille fabrique le sucre des fruits) ; je pince éventuellement les extrémités fin août pour stopper les fruits trop tardifs",
        ok: true,
        feedback:
          "Agronomie validée ! Conserver tout le feuillage sain et les racines adventives aux nœuds maximise rendement et saveur sucrée.",
      },
      {
        label: "Je rabats sévèrement toutes les tiges en juillet pour ne laisser que 6 feuilles par pied",
        ok: false,
        feedback:
          "Tailler l'appareil photosynthétique en plein été fait chuter le calibre, la garde et la teneur en sucres des courges.",
      },
    ],
  },
  {
    id: "cb-3",
    title: "Conduire des concombres sur une planche étroite de 80 cm",
    scene:
      "Vous voulez récolter 25 concombres droits et sains sur seulement 2 mètres de planche sans attraper l'oïdium.",
    options: [
      {
        label: "Palissage vertical sur treillis/ficelle (1,80 m), suppression des 3 premiers fruits des 40 cm bas pour bâtir les racines, et arrosage régulier au pied sous paillis",
        ok: true,
        feedback:
          "Méthode éprouvée ! Les fruits restent droits, propres, sans amertume hydrique, et l'air circule librement entre les feuilles.",
      },
      {
        label: "Laisser courir au sol sans paillage et espacer les arrosages de 12 jours",
        ok: false,
        feedback:
          "Le stress hydrique rend les concombres amers (cucurbitacine) et le contact du sol humide favorise limaces et pourritures.",
      },
    ],
  },
  {
    id: "cb-4",
    title: "Choux qui flétrissent à midi avec racines gonflées de galles (hernie)",
    scene:
      "Votre parcelle est acide (pH = 5,6) et vous aviez semé de la moutarde blanche cet hiver avant vos choux pommés.",
    options: [
      {
        label: "Hernie du chou : j'arrache les pieds atteints (hors compost !), j'observe 7–10 ans sans aucune Brassicacée (ni moutarde ni adventices Brassicacées ; 4 ans en sol sain) et je remonte le pH vers 7,2–7,4",
        ok: true,
        feedback:
          "Réponse exemplaire ! La moutarde fait partie des Brassicacées et multiplie les spores de Plasmodiophora brassicae en sol acide : en parcelle contaminée, seuls pH 7,2–7,4 + drainage + rotation de 7–10 ans sans hôte bloquent la maladie.",
      },
      {
        label: "Je mets les racines bosselées dans mon compost froid et je replante des choux au même endroit à l'automne",
        ok: false,
        feedback:
          "Vous contamineriez tout votre compost et toute votre parcelle pour plus de dix ans !",
      },
    ],
  },
  {
    id: "cb-5",
    title: "Repiquer brocolis et choux-fleurs pour zéro chenille sans traiter",
    scene:
      "Vos plants en mottes ont 4 vraies feuilles. Comment assurer leur ancrage et les protéger des piérides et mouches du chou ?",
    options: [
      {
        label: "Enterrer la tige jusqu'aux cotylédons, borner fermement au pied, pailler frais et poser immédiatement un filet anti-insectes bien fermé (maille 0,8 mm contre piérides et mouche du chou, ou maille très fine 0,4–0,6 mm contre les altises)",
        ok: true,
        feedback:
          "Zéro chenille, zéro mouche du chou — et zéro altise avec une maille très fine 0,4–0,6 mm — plus des pieds ancrés solidement contre le vent d'automne !",
      },
      {
        label: "Laisser la tige haute hors de terre et attendre les premières chenilles avant de poser un filet",
        ok: false,
        feedback:
          "Poser le filet après la ponte enfermerait les chenilles à l'abri des oiseaux ! Il se pose dès le jour du repiquage.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-cucurb-brass",
  exerciseId: "atelier-cucurb-brass",
  kicker: "Atelier Cucurbitacées & Brassicacées • Chapitre 13.3",
  heading: "5 cas terrain : pollinisation, taille & prophylaxie choux",
  tablistLabel: "Choisir un cas Cucurbitacées et Brassicacées",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  passMessage: (s, t) => `Excellent (${s}/${t}) ! Vous maîtrisez les deux familles phares d'été et d'automne.`,
  failMessage: (s, t, m) => `${s}/${t} — relisez la conduite verticale, la taille et la hernie du chou pour viser ${m}/${t}.`,
  cases: CASES,
});
