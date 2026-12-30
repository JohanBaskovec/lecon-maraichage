import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "sd-1",
    title: "Lotissement neuf : remblai argilo-caillouteux gris (MO < 1 %)",
    scene:
      "L'eau stagne en flaques après chaque pluie et la terre sèche en croûte dure comme du ciment. Vous démarrez en automne.",
    options: [
      {
        label: "Planches permanentes de 80 cm (zéro piétinement), grelinette douce sur sol ressuyé, 3–4 cm de compost mûr + couvert de radis fourrager/féverole, puis cultures pionnières (courges, pommes de terre, haricots)",
        ok: true,
        feedback:
          "Plan 24 mois parfait ! En 2 saisons, les racines pivotantes, les vers et l'humus reconstruisent un horizon vivant sans acheter 20 tonnes de terre.",
      },
      {
        label: "Passer une grosse motobineuse, tamiser chaque caillou et semer des carottes longues dès mars",
        ok: false,
        feedback:
          "Pulvériser un remblai sans humus aggrave la croûte de battance à la première pluie et les carottes fourcheront immédiatement.",
      },
    ],
  },
  {
    id: "sd-2",
    title: "Plateau calcaire (pH = 8,1) : jeunes feuilles jaunes à nervures vertes",
    scene:
      "Vos haricots et fraisiers présentent une chlorose ferrique typique sur un sol clair plein de petits cailloux crayeux.",
    options: [
      {
        label: "Construire un humus de surface (compost de feuilles mortes/broyat), garder le sol bien aéré et arroser à l'eau de pluie non calcaire",
        ok: true,
        feedback:
          "Exact ! Les acides humiques forment des chélates organiques qui débloquent le fer même à pH 8, sans lutter inutilement contre la roche mère.",
      },
      {
        label: "Épandre de la cendre de bois et verser du vinaigre blanc chaque semaine",
        ok: false,
        feedback:
          "La cendre est ultra-alcaline (elle aggrave la chlorose !) et le vinaigre est neutralisé en 48 h par le pouvoir tampon du calcaire.",
      },
    ],
  },
  {
    id: "sd-3",
    title: "Sol granitique très acide (pH = 5,1) à fougères",
    scene:
      "Les choux attrapent la hernie et la décomposition organique est très lente. Comment corriger l'acidité ?",
    options: [
      {
        label: "Apporter en automne un amendement calcaire terrestre doux (calcaire broyé CaCO₃ ou dolomie : 150 g/m²/an sur 2–3 ans) associé à du compost mûr",
        ok: true,
        feedback:
          "Parfait ! On remonte le pH par paliers doux (≤ +0,5 unité/an) avec du calcaire broyé ou de la dolomie (en évitant le lithothamne marin protégé) pour stimuler les bactéries et les vers sans jamais brûler l'humus.",
      },
      {
        label: "Incorporer 1 kg/m² de chaux vive en une seule fois pour passer directement à pH 7,2",
        ok: false,
        feedback:
          "La chaux vive minéralise brutalement l'humus et détruit la vie microbienne : jamais de choc brutal en sol vivant.",
      },
    ],
  },
  {
    id: "sd-4",
    title: "Cour urbaine à mi-ombre (3 h 30 de soleil direct/jour)",
    scene:
      "Votre terrain est lumineux le matin mais passe à l'ombre d'un immeuble dès 12 h 30. Que cultiver pour récolter abondamment ?",
    options: [
      {
        label: "Miser sur les feuilles, racines courtes et petits fruits de sous-bois (laitues, épinards, mâche, blettes, kale, radis, persil, groseilliers) + paillis clair réfléchissant",
        ok: true,
        feedback:
          "Stratégie 100 % réaliste ! Ces cultures excellent à 3–4 h de soleil direct et les salades y résistent même mieux à la chaleur estivale.",
      },
      {
        label: "Planter 10 pieds d'aubergines, de melons et de poivrons en doublant le compost",
        ok: false,
        feedback:
          "Aucun compost ne remplace les photons : sans 6–8 h de soleil direct, aubergines et melons ne mûrissent pas.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-sols-difficiles",
  exerciseId: "atelier-sols-difficiles",
  kicker: "Atelier réhabilitation • Chapitre 12.3",
  heading: "4 terrains « impossibles » : quel protocole choisir ?",
  tablistLabel: "Choisir un terrain difficile",
  tabPrefix: "Terrain",
  nextLabel: "Terrain suivant →",
  resetLabel: "Recommencer les 4 terrains",
  minPassScore: 3,
  passMessage: (score, total) =>
    `Solide (${score}/${total}) ! Aucun remblai, pH extrême ou cour ombragée ne vous arrêtera.`,
  failMessage: (score, total, min) =>
    `${score}/${total} — relisez les protocoles pour pH extrêmes, remblais et mi-ombre pour atteindre ${min}/${total}.`,
  cases: CASES,
});
