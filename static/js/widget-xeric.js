import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "xer-1",
    title: "Canicule à 38 °C : vos tomates perdent leurs fleurs et brûlent",
    scene:
      "Nous sommes le 15 juillet dans le Gard, le thermomètre affiche 38 °C à l'ombre et plusieurs tomates portent des taches blanches parcheminées côté sud.",
    options: [
      {
        label: "Tendre une ombrière blanche/verte 35 % à 2 m de haut, vérifier les 12 cm de paille claire au sol et pulvériser un fin film d'argile kaolin calciné le matin (masque FFP2 à la pesée de la poudre)",
        ok: true,
        feedback:
          "Réflexe d'expert ! L'ombrière abaisse la température foliaire de 5–6 °C (relançant la pollinisation) et le kaolin calciné réfléchit UV, lumière excédentaire et proche infrarouge pour protéger les fruits sans bloquer la photosynthèse.",
      },
      {
        label: "Effeuiller totalement les pieds de tomates pour les « aérer » et arroser les feuilles à 15 h en plein soleil",
        ok: false,
        feedback:
          "Effeuiller expose directement les fruits aux coups de soleil, et arroser à 15 h évapore 30 à 50 % de l'eau tout en créant un choc thermique !",
      },
    ],
  },
  {
    id: "xer-2",
    title: "Aménager un terrain en pente sèche de 6 % soumis aux orages cévenols",
    scene:
      "Chaque automne, 80 mm de pluie tombent en 3 heures et dévalent votre parcelle sans pénétrer la terre sèche.",
    options: [
      {
        label: "Sur ce sol perméable en pente douce, creuser une noue d'infiltration horizontale en amont munie d'un trop-plein stabilisé, pailler le fond de broyat et cultiver en planches légèrement encaissées en aval",
        ok: true,
        feedback:
          "Magnifique hydrologie régénérative ! L'eau d'orage est ralentie, étalée et infiltrée en profondeur (le trop-plein enherbé ou empierré évacue sans ravinement le surplus des gros orages ; à éviter toutefois sur pente forte > 12–15 % ou argile imperméable).",
      },
      {
        label: "Construire de hautes buttes orientées dans le sens de la pente pour accélérer l'écoulement",
        ok: false,
        feedback:
          "Des sillons dans le sens de la pente créent des ravines d'érosion qui emportent votre humus précieux hors du jardin !",
      },
    ],
  },
  {
    id: "xer-3",
    title: "Sevrer vos tomates et courges en culture sans arrosage (dry-farming) sur sol profond argilo-limoneux",
    scene:
      "Votre sol profond de 90 cm a reçu 550 mm de pluie cet hiver. Vous venez de planter vos tomates fin avril.",
    options: [
      {
        label: "Donner 2 à 3 gros arrosages profonds (6–8 L/pied) les 3 premières semaines, couvrir de 15 cm de paille claire, puis couper l'arrosage pour forcer les racines à plonger",
        ok: true,
        feedback:
          "Parfait ! Les racines colonisent alors jusqu'à 1 m de profondeur, accédant à la réserve hivernale et produisant des tomates d'un goût exceptionnel.",
      },
      {
        label: "Arroser 1 L chaque soir tout le mois de mai puis arrêter brutalement le 1ᵉʳ juillet",
        ok: false,
        feedback:
          "Des petits arrosages quotidiens gardent toutes les racines dans les 10 premiers centimètres : au premier arrêt en juillet, les pieds flétrissent immédiatement !",
      },
    ],
  },
  {
    id: "xer-4",
    title: "Choisir des légumes feuilles productifs en plein mois d'août à 35 °C",
    scene:
      "Vos épinards de printemps et laitues de plein soleil sont tous montés en graine. Que récolter en verdure fraîche en août ?",
    options: [
      {
        label: "Tétragone cornue, pourpier doré, amarante-épinard et jeunes feuilles de blette sous ombrière 35 %",
        ok: true,
        feedback:
          "Exact ! La tétragone et le pourpier prospèrent sous la chaleur intense là où l'épinard classique monte aussitôt en graine dès 24 °C.",
      },
      {
        label: "Ressemer de l'épinard géant d'hiver et de la mâche en plein soleil sans ombrage",
        ok: false,
        feedback:
          "Au-dessus de 25 °C, les graines d'épinard et de mâche entrent en thermodormance et refusent tout simplement de germer !",
      },
    ],
  },
  {
    id: "xer-5",
    title: "Casser un mistral brûlant à 70 km/h qui dessèche les planches",
    scene:
      "Le vent du nord souffle fort 100 jours par an sur votre potager ouvert.",
    options: [
      {
        label: "Planter une haie brise-vent semi-perméable (40–50 % de porosité) d'essences locales résistantes au sec, qui protège sur 10 fois sa hauteur sans turbulences",
        ok: true,
        feedback:
          "Juste ! Contrairement à un mur plein qui provoque un tourbillon destructeur juste derrière lui, une haie filtrante freine le vent en douceur et coupe l'ETP d'un tiers.",
      },
      {
        label: "Construire un mur plein en parpaings de 2 m juste au bord de la première planche",
        ok: false,
        feedback:
          "Un obstacle étanche crée une dépression et des rafales plongeantes très violentes juste derrière lui, cassant souvent les tiges !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-xeric",
  exerciseId: "atelier-xeric",
  kicker: "Atelier climat chaud & sec • Chapitre 18.2",
  heading: "Concevoir un potager résilient sous canicule et sécheresse",
  tablistLabel: "Choisir un scénario en climat sec",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : vous maîtrisez l'hydrologie du sol, la culture sans arrosage (dry-farming) et les parades anti-canicule !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant l'albédo du paillis clair, le sevrage racinaire profond et le rôle des haies semi-perméables.`,
});
