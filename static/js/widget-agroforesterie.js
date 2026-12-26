import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "agr-1",
    title: "Implanter 4 pommiers le long d'un potager de 150 m²",
    scene:
      "Vous voulez récolter des pommes croquantes tout en gardant un maximum de soleil pour vos tomates, courgettes et haricots.",
    options: [
      {
        label: "Choisir des pommiers sur porte-greffe nanisant/semi-nanisant (M9 ou M26), alignés en espalier sur un axe Nord–Sud ou en bordure Nord, à 1,5 m des planches",
        ok: true,
        feedback:
          "Impeccable ! Mise à fruit dès la 2e–3e année, cueillette à hauteur d'homme, ombre légère mobile et zéro asphyxie racinaire sur vos légumes.",
      },
      {
        label: "Planter 4 pommiers haute-tige sur franc en bordure Sud, collés à 50 cm de la planche de tomates",
        ok: false,
        feedback:
          "Au Sud, des pommiers haute-tige (8 m) plongeront toutes vos tomates dans l'ombre permanente dès la 5e année !",
      },
    ],
  },
  {
    id: "agr-2",
    title: "Un beau noyer pousse déjà au fond du terrain",
    scene:
      "Vous hésitez à installer votre grande planche de tomates, pommes de terre et poivrons à l'aplomb de sa ramure.",
    options: [
      {
        label: "Éloigner les Solanacées hors de la zone racinaire du noyer (juglone allélopathique) et utiliser son pied pour des allées, du stockage ou des arbustes tolérants",
        ok: true,
        feedback:
          "Exact ! Le noyer sécrète de la juglone (surtout le noyer noir Juglans nigra, très allélopathique, et dans une moindre mesure le noyer commun Juglans regia sous sa couronne et sa litière fraîche) qui freine les tomates, poivrons, aubergines et pommes de terre.",
      },
      {
        label: "Pailler généreusement les tomates avec les feuilles mortes du noyer",
        ok: false,
        feedback:
          "Les feuilles fraîches de noyer sont riches en juglone : il vaut mieux les composter à chaud longuement à part que de les mettre directement sur des légumes sensibles.",
      },
    ],
  },
  {
    id: "agr-3",
    title: "Votre bande fleurie est superbe en juillet, mais déserte en avril et octobre",
    scene:
      "Au printemps, les pucerons explosent avant l'arrivée des syrphes et coccinelles faute de fleurs précoces.",
    options: [
      {
        label: "Compléter la bande pour couvrir mars → novembre : ciboulette, romarin et phacélie semée en automne (en hiver doux), aneth/achillée/bourrache (été), asters et lierre (automne)",
        ok: true,
        feedback:
          "Stratégie pro ! Un continuum nectarifère sur 9 mois fidélise les auxiliaires sur place dès la sortie d'hiver et prépare les reines de bourdons avant le gel.",
      },
      {
        label: "Semer uniquement des œillets d'Inde en mai car ils repoussent tous les insectes",
        ok: false,
        feedback:
          "Une seule fleur d'été laisse les auxiliaires affamés au printemps (au moment critique des pucerons) et en automne.",
      },
    ],
  },
  {
    id: "agr-4",
    title: "Fin octobre : faut-il tout raser « au propre » dans la bande fleurie ?",
    scene:
      "Les tiges d'achillée, de fenouil et d'aneth sont sèches et brunies après les premières gelées.",
    options: [
      {
        label: "Laisser les tiges creuses sèches debout tout l'hiver et ne tailler qu'à partir de fin mars–avril (> 10 °C), en laissant 30–40 cm debout pour les abeilles solitaires",
        ok: true,
        feedback:
          "Réflexe écologique essentiel ! Ces tiges creuses sont l'hôtel 5 étoiles d'hiver des coccinelles, chrysopes et abeilles solitaires.",
      },
      {
        label: "Tout broyer au ras du sol le 1er novembre et emporter à la déchetterie",
        ok: false,
        feedback:
          "Vous évacueriez en même temps des centaines d'auxiliaires prêts à protéger votre potager dès le printemps suivant !",
      },
    ],
  },
  {
    id: "agr-5",
    title: "Composer une haie brise-vent utile côté Ouest (vents dominants)",
    scene:
      "Votre parcelle est balayée par les vents d'Ouest qui dessèchent les planches et cassent les tiges de haricots.",
    options: [
      {
        label: "Planter une haie champêtre fruitière perméable à 3 étages : noisetier, sureau, cornouiller mâle, cassissiers, groseilliers et pied de consoude Bocking 14",
        ok: true,
        feedback:
          "Multifonctionnel ! Elle casse 50 % de la vitesse du vent sans tourbillons sur 10 fois sa hauteur, donne des fruits, nourrit les oiseaux et fournit du paillis riche en potasse.",
      },
      {
        label: "Poser une palissade pleine en plastique opaque de 2 m de haut",
        ok: false,
        feedback:
          "Un écran plein crée de violents tourbillons juste derrière lui et n'apporte ni biodiversité, ni ombre vivante, ni récolte.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-agroforesterie",
  exerciseId: "atelier-agroforesterie",
  kicker: "Atelier agroforesterie • Chapitre 15.3",
  heading: "Concevoir un verger-potager productif et résilient",
  tablistLabel: "Choisir un cas d'agroforesterie",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : votre verger-potager conjugue désormais arbres, auxiliaires et planches maraîchères en harmonie !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en relisant les règles d'orientation Nord–Sud, porte-greffes nanisants et floraison continue mars–novembre.`,
});
