import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "viv-1",
    title: "Plantation de 12 fraisiers en fin d'été",
    scene:
      "Vous préparez une planche dédiée aux fraisiers pour les 3 prochaines années. À quelle profondeur placer le pied et que poser au sol ?",
    options: [
      {
        label: "Collet (cœur) strictement au ras du sol + paillage propre et sec (paille ou lin) pour protéger les fruits du Botrytis",
        ok: true,
        feedback:
          "Parfait ! Un collet enterré pourrit vite, des racines à l'air sèchent, et la paille sèche isole les fraises de la terre humide.",
      },
      {
        label: "Enterrer le cœur de 8 cm comme une tomate et pailler de tontes fraîches épaisses contre la tige",
        ok: false,
        feedback:
          "Danger ! Contrairement à la tomate, le fraisier ne supporte pas l'enfouissement du cœur, et les tontes fraîches humides déclenchent le Botrytis.",
      },
      {
        label: "Planter au pied d'un mur plein nord à l'ombre complète pour éviter que les fraises ne rougissent trop vite",
        ok: false,
        feedback:
          "Les fraisiers ont besoin de 6 à 8 h de soleil pour fabriquer leurs sucres et limiter l'humidité stagnante.",
      },
    ],
  },
  {
    id: "viv-2",
    title: "Taille d'hiver d'un framboisier non remontant",
    scene:
      "En janvier, votre rang de framboisiers non remontants mêle des cannes sèches gris-brun (qui ont donné en juin) et de jeunes cannes souples poussées dans l'été.",
    options: [
      {
        label: "Couper uniquement les vieilles cannes sèches au ras du sol et conserver les jeunes cannes de l'année pour juin prochain",
        ok: true,
        feedback:
          "Exact ! Chez le non remontant, les jeunes cannes de l'année N fructifient en année N+1 puis sèchent.",
      },
      {
        label: "Tout raser au ras du sol chaque hiver sans exception",
        ok: false,
        feedback:
          "Si vous rasez un non remontant chaque hiver, vous supprimez les cannes qui devaient donner la récolte de juin : zéro framboise l'été suivant !",
      },
      {
        label: "Ne jamais rien couper et brûler les feuilles mortes autour du pied",
        ok: false,
        feedback:
          "Garder le bois mort étouffe la souche et favorise les maladies ; quant aux feuilles mortes, c'est le meilleur paillis forestier du framboisier.",
      },
    ],
  },
  {
    id: "viv-3",
    title: "Jardinière d'aromatiques près de la cuisine",
    scene:
      "Vous voulez créer deux bacs d'aromatiques en Zone 1 pour cuisiner toute l'année avec basilic, persil, ciboulette, thym et romarin.",
    options: [
      {
        label: "Séparer en deux ambiances : bac frais & humifère (persil, ciboulette, basilic en été) et bac sec & très drainant plein sud (thym, romarin)",
        ok: true,
        feedback:
          "Bravo ! Respecter l'écologie d'origine évite à la fois le persil grillé et le romarin asphyxié par l'eau stagnante.",
      },
      {
        label: "Tout planter ensemble dans le même bac avec un arrosage copieux quotidien et 50 % de compost frais",
        ok: false,
        feedback:
          "Le thym et le romarin pourrissent vite dans un terreau riche constamment détrempé, alors que le persil adore cette fraîcheur.",
      },
      {
        label: "Planter le basilic dehors dès le mois de mars pour qu'il s'habitue au gel",
        ok: false,
        feedback:
          "Le basilic est une tropicale gélive qui souffre dès que les nuits descendent sous 8 °C : on le sort après les dernières gelées.",
      },
    ],
  },
  {
    id: "viv-4",
    title: "Première récolte sur une jeune souche de rhubarbe",
    scene:
      "Votre pied de rhubarbe planté il y a 2 ans produit enfin de superbes pétioles rouges et d'énormes limbes verts.",
    options: [
      {
        label: "Arracher les pétioles rouges en les tordant à la base (sans couper au couteau) et mettre les limbes verts toxiques en paillis/compost",
        ok: true,
        feedback:
          "Geste parfait ! Tordre évite de laisser un moignon qui pourrit, et les limbes verts riches en acide oxalique ne se mangent jamais mais font un excellent paillis.",
      },
      {
        label: "Cuisiner les grands limbes verts comme des épinards et jeter les pétioles rouges",
        ok: false,
        feedback:
          "Surtout pas ! C'est exactement l'inverse : les limbes verts de la rhubarbe sont toxiques (acide oxalique), seuls les pétioles sont comestibles.",
      },
      {
        label: "Bêcher profondément autour de la souche chaque printemps pour la déplacer dans la rotation annuelle",
        ok: false,
        feedback:
          "La rhubarbe est une vivace de 8–10 ans qui reste en place hors rotation, simplement nourrie au compost mûr en surface.",
      },
    ],
  },
  {
    id: "viv-5",
    title: "Renouveler sa planche de fraisiers sans racheter de plants",
    scene:
      "Vos fraisiers arrivent en année 3 et émettent de longues tiges rampantes portant de petites rosettes de feuilles.",
    options: [
      {
        label: "Poser 2 ou 3 stolons vigoureux sur des petits godets de terreau, attendre 3 semaines qu'ils s'enracinent, puis couper le lien au pied-mère",
        ok: true,
        feedback:
          "Super ! Vous obtenez des plants gratuits, vigoureux et déjà adaptés à votre jardin pour créer la nouvelle planche d'année 4.",
      },
      {
        label: "Arracher les stolons immédiatement et semer des graines extraites d'une fraise du supermarché",
        ok: false,
        feedback:
          "Le semis est très long et ne reproduit pas fidèlement la variété (hybrides), alors que le marcottage de stolons est rapide, gratuit et fidèle.",
      },
      {
        label: "Laisser tous les stolons envahir toute la planche sans jamais éclaircir pendant 6 ans",
        ok: false,
        feedback:
          "Un tapis trop dense épuise le pied-mère, bloque l'air et favorise la pourriture grise : mieux vaut sélectionner les plus beaux stolons et renouveler ailleurs.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-vivaces",
  exerciseId: "atelier-vivaces",
  kicker: "Atelier pratique • Chapitre 16.1",
  heading: "5 décisions d'expert sur les petits fruits et vivaces",
  tablistLabel: "Choisir un cas vivace",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  passMessage: "Bravo ! Vos planches vivaces produiront fidèlement pendant des années.",
  failMessage: "Relisez les explications et retentez pour décrocher au moins 4/5 !",
  cases: CASES,
});
