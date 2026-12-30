import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "ind-1",
    title: "Allée de jardin couverte de grand plantain et de renouée des oiseaux",
    scene:
      "Votre future planche n° 1 a servi de passage de voiture et de brouette pendant 5 ans : le grand plantain y forme un tapis ras compact.",
    options: [
      {
        label: "Diagnostiquer une compaction mécanique de surface, interdire le piétinement (planches permanentes), passer la grelinette sur sol ressuyé et pailler de compost",
        ok: true,
        feedback:
          "Exact ! Le grand plantain adore les sols piétinés sans air : dès que la porosité et l'humus reviennent, il disparaît naturellement !",
      },
      {
        label: "Diagnostiquer un sol trop meuble et rouler la planche au rouleau à gazon pour la tasser davantage",
        ok: false,
        feedback:
          "Tasser davantage ne fera qu'étouffer totalement les racines de vos légumes et faire exploser le plantain !",
      },
    ],
  },
  {
    id: "ind-2",
    title: "Tapis jaune de renoncule rampante + tiges de prêle en bas de parcelle",
    scene:
      "Au printemps, 40 % de la zone basse de votre terrain est envahie de boutons d'or rampants et de prêle des champs.",
    options: [
      {
        label: "Diagnostiquer un engorgement hivernal / sous-sol humide (manque d'oxygène) : cultiver en planches surélevées drainantes de 15 cm et apporter de la matière organique structurante",
        ok: true,
        feedback:
          "Cortège lu à la perfection ! Renoncule + prêle signent l'eau stagnante et l'asphyxie hivernale ; surélever les planches sauve les racines !",
      },
      {
        label: "Creuser des cuvettes encaissées pour retenir encore plus d'eau de pluie tout l'hiver",
        ok: false,
        feedback:
          "Les planches encaissées sont faites pour le climat aride méditerranéen — sur sol hydromorphe, elles noieraient toutes vos cultures !",
      },
    ],
  },
  {
    id: "ind-3",
    title: "Explosion de mouron blanc (Stellaria media) sur vos planches paillées en mars",
    scene:
      "Après 2 ans de non-travail du sol et de compost de surface, un fin tapis vert pomme à minuscules fleurs blanches en étoile couvre vos planches libres.",
    options: [
      {
        label: "Se réjouir : le mouron blanc est le marqueur d'un sol vivant, meuble et équilibré ! Un simple coup de sarcloir superficiel avant la montée en graines suffit (ou on le mange en salade, sans jamais le confondre avec le mouron rouge/bleu toxique)",
        ok: true,
        feedback:
          "Bravo ! Le mouron blanc (Stellaria media, fleurs blanches) est l'indicateur n° 1 de réussite du maraîchage sur sol vivant — très facile à désherber et comestible cru (attention : ne jamais confondre avec le mouron rouge ou bleu, Lysimachia arvensis, qui est toxique !).",
      },
      {
        label: "Paniquer et labourer à 35 cm de profondeur en épandant de la chaux vive",
        ok: false,
        feedback:
          "Ce serait détruire un sol en pleine santé ! Le mouron blanc est un allié indicateur qui s'arrache d'un seul revers de râteau.",
      },
    ],
  },
  {
    id: "ind-4",
    title: "Un seul pied d'ortie pousse au coin du composteur : faut-il diagnostiquer un excès d'azote partout ?",
    scene:
      "Tout le potager est en herbe rase moyenne, mais un unique gros pied d'ortie pousse au pied de votre vieux tas de compost.",
    options: [
      {
        label: "Non ! Une plante isolée sur un point particulier (près d'un composteur) ne représente jamais toute la parcelle : seule une dominance ≥ 20–30 % en cortège est indicatrice",
        ok: true,
        feedback:
          "Esprit scientifique parfait ! L'ortie profite simplement du jus riche localisé sous le composteur — elle ne dit rien de la fertilité du reste du jardin.",
      },
      {
        label: "Oui, cela prouve que les 500 m² du jardin sont saturés en nitrates et qu'il ne faut plus jamais mettre de compost",
        ok: false,
        feedback:
          "C'est le biais d'extrapolation classique ! Toujours observer la dominance sur la zone réelle cultivée et croiser avec le test bêche.",
      },
    ],
  },
  {
    id: "ind-5",
    title: "Fougère aigle + petite oseille rougeâtre sur une lande bretonne",
    scene:
      "Vous créez un potager en lisière d'une parcelle granitique envahie de petite oseille (Rumex acetosella) et de fougères.",
    options: [
      {
        label: "Suspecter un sol très acide (pH < 5,5) pauvre en calcium, mesurer le pH puis corriger progressivement (calcaire broyé CaCO₃ ou dolomie 150 g/m²/an + compost mûr)",
        ok: true,
        feedback:
          "Juste ! Ce duo acidophile invite à mesurer le pH avant de planter des choux (sensibles à la hernie sous pH 6) et à amender tout en douceur avec du calcaire broyé terrestre ou de la dolomie (en évitant le lithothamne marin protégé).",
      },
      {
        label: "Ajouter du soufre acidifiant et du terreau de bruyère pour faire encore baisser le pH",
        ok: false,
        feedback:
          "Acidifier encore un sol déjà à pH 5 bloquerait le phosphore, le calcium et les bactéries fixatrices d'azote !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-bio-indicatrices",
  exerciseId: "atelier-bio-indicatrices",
  kicker: "Atlas pratique • Chapitre 20.1",
  heading: "Lire la flore bio-indicatrice avec rigueur scientifique",
  tablistLabel: "Choisir un relevé floristique",
  tabPrefix: "Relevé",
  nextLabel: "Relevé suivant →",
  resetLabel: "Recommencer les 5 relevés",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : vous savez lire le langage de la flore spontanée sans jamais tomber dans les raccourcis !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant la règle du cortège dominant et les signaux plantain, renoncule et mouron blanc.`,
});
