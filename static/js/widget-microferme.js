import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "mic-1",
    title: "Bulletin de laboratoire A : pH = 6,6 · MO = 1,5 % · C/N = 10 · CEC = 7 cmol⁺/kg",
    scene:
      "Vous reprenez 400 m² d'une ancienne parcelle céréalière sableuse. Le pH et le C/N sont bons, mais la matière organique et la CEC sont très basses.",
    options: [
      {
        label: "Priorité humus : apports fractionnés et raisonnés de compost mûr (0,5–1 cm deux fois par an, soit 1–2 cm/an maximum) + engrais verts denses et paillis carbonés pendant 2–3 ans, sans chauler",
        ok: true,
        feedback:
          "Diagnostic exact ! En sol sableux (CEC = 7 cmol⁺/kg), fractionner des doses modérées + engrais verts/paillis fait remonter la MO % et la CEC durablement sans lessiver ni saturer le sol en phosphore.",
      },
      {
        label: "Apporter une forte dose de chaux pour monter le pH à 8,0",
        ok: false,
        feedback:
          "À pH 6,6, l'acidité est déjà dans la zone idéale (6,2–7,0) ! Chauler bloquerait le fer et le phosphore.",
      },
    ],
  },
  {
    id: "mic-2",
    title: "Bulletin de laboratoire B : pH = 8,1 · MO = 4,8 % · C/N = 10 · CEC = 22 cmol⁺/kg",
    scene:
      "Sol argilo-calcaire profond. Vos jeunes haricots et fraisiers présentent des feuilles jaunissantes aux nervures restées bien vertes.",
    options: [
      {
        label: "Chlorose ferrique liée au pH calcaire : j'entretiens un bon humus de surface (compost de feuilles/broyat) et j'évite tout compactage, sans choquer le sol à l'acide",
        ok: true,
        feedback:
          "Parfait ! Sur un sol fortement tamponné par le calcaire (CaCO₃) et une CEC élevée (22 cmol⁺/kg), on ne lutte pas contre la roche mère au soufre : l'activité microbienne et les acides humiques chélatent le fer pour le rendre assimilable.",
      },
      {
        label: "Je répands de la cendre de bois en épaisseur chaque hiver",
        ok: false,
        feedback:
          "La cendre de bois est très alcaline (pH > 10) : elle aggraverait immédiatement le blocage du fer !",
      },
    ],
  },
  {
    id: "mic-3",
    title: "Bulletin de laboratoire C : pH = 6,5 · MO = 11,8 % · C/N = 11 · P très élevé",
    scene:
      "Après 6 ans de maraîchage intensif avec 5 cm de compost chaque année sur 300 m², la MO atteint près de 12 % avec un fort excès de phosphore.",
    options: [
      {
        label: "Je lève le pied sur le compost : passage à un entretien léger (engrais verts, paillis carbonés) pour éviter les excès de phosphore et nitrates",
        ok: true,
        feedback:
          "Excellente lecture ! Trop de compost finit aussi par déséquilibrer le sol : l'analyse de contrôle tous les 3–4 ans évite la surfertilisation invisible.",
      },
      {
        label: "Je double la dose à 8 cm de compost pour viser 20 % de MO",
        ok: false,
        feedback:
          "Au-dessus de 8–10 % de MO en pleine terre, le surplus de phosphore bloque les mycorhizes et l'azote excédentaire lessive vers la nappe.",
      },
    ],
  },
  {
    id: "mic-4",
    title: "Bulletin de laboratoire D : pH = 6,3 · MO = 4,2 % · C/N = 16,5",
    scene:
      "À la suite d'un enfouissement massif de broyat de bois frais par l'ancien occupant, vos jeunes choux et laitues jaunissent et stagnent.",
    options: [
      {
        label: "Faim d'azote classique (C/N > 14) : j'apporte un peu de compost mûr en surface et je démarre la parcelle avec des légumineuses (pois, haricots, fèves)",
        ok: true,
        feedback:
          "Bien vu ! Les bactéries et champignons qui digèrent le bois frais mobilisent temporairement l'azote du sol : les Fabacées (autonomes en N₂) et le compost mûr corrigent le tir sans stress.",
      },
      {
        label: "J'enfouis encore plus de sciure fraîche pour nourrir les champignons",
        ok: false,
        feedback:
          "Ajouter encore du carbone pur dans la terre ferait grimper le C/N au-dessus de 20 et bloquerait totalement la croissance des légumes.",
      },
    ],
  },
  {
    id: "mic-5",
    title: "Passer de 20 m² à 400 m² sans s'épuiser",
    scene:
      "Vous disposez d'un budget d'outillage limité pour aménager une parcelle de 400 m² comprenant 20 planches permanentes de 15 m × 0,80 m (240 m² cultivés + passe-pieds et bordures).",
    options: [
      {
        label: "Je standardise toutes les planches (0,80 × 15 m) et j'investis d'abord dans une houe maraîchère, une grelinette large et des filets de 15 m interchangeables",
        ok: true,
        feedback:
          "Priorité ergonomique 100 % gagnante ! La standardisation + la houe maraîchère divisent le temps de désherbage et d'installation par 4 dès la première saison.",
      },
      {
        label: "Je dessine des planches courbes de 12 tailles différentes et j'achète un gros motoculteur",
        ok: false,
        feedback:
          "Des planches irrégulières empêchent toute réutilisation rapide des filets/arceaux, et le motoculteur ruine la structure du sol vivant.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-microferme",
  exerciseId: "atelier-microferme",
  kicker: "Atelier micro-maraîchage • Chapitre 24.1",
  heading: "5 études de cas : analyses de sol & changement d'échelle",
  tablistLabel: "Choisir une étude de cas",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  passMessage: (score, total) =>
    `Maîtrise complète (${score}/${total}) ! Vous lisez un bulletin de sol et pilotez une micro-parcelle comme un professionnel.`,
  failMessage: (score, total, min) =>
    `${score}/${total} — relisez les seuils pH, MO %, C/N et CEC pour atteindre ${min}/${total}.`,
  cases: CASES,
});
