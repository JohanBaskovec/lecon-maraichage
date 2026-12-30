import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "mon-1",
    title: "Choisir l'emplacement de votre potager à 1 050 m d'altitude",
    scene:
      "Votre terrain comprend un pré plat tout au fond du vallon près du ruisseau, un coteau mi-pente orienté Sud-Est et une pente Nord boisée.",
    options: [
      {
        label: "Installer le potager à mi-pente sur le coteau Sud-Est (adret) en terrasses horizontales, avec un passage ouvert en bas pour drainer l'air froid",
        ok: true,
        feedback:
          "Impeccable ! Vous échappez au lac d'air froid du fond de vallon (souvent 4 à 6 °C plus glacial par nuit claire) et captez le premier soleil du matin.",
      },
      {
        label: "S'installer au fond du vallon bien plat et planter une haie très serrée juste en aval pour « bloquer le froid »",
        ok: false,
        feedback:
          "Double piège ! Le fond de vallon est un piège à gel (inversion thermique), et une haie étanche en aval fait barrage à l'air froid qui s'y accumule encore plus.",
      },
    ],
  },
  {
    id: "mon-2",
    title: "Gérer le paillage en avril après la fonte de la neige",
    scene:
      "Le 15 avril, le sol est enfin ressuyé mais n'affiche que 7 °C à 10 cm de profondeur. Vous voulez planter pommes de terre et salades.",
    options: [
      {
        label: "Laisser la planche bombée nue au soleil (ou sous mini-tunnel) pour monter la terre à 14 °C, puis poser le paillis seulement fin mai–juin",
        ok: true,
        feedback:
          "Exact ! Un sol découvert foncé absorbe vite les rayons printaniers ; pailler trop tôt maintient l'hiver sous la paille !",
      },
      {
        label: "Étaler immédiatement 20 cm de paille épaisse dès le 15 avril sur toute la terre froide",
        ok: false,
        feedback:
          "La paille isole du soleil comme une glacière : votre sol mettra 3 semaines de plus à se réchauffer et les tubercules risquent de pourrir.",
      },
    ],
  },
  {
    id: "mon-3",
    title: "Réussir des tomates mûres avant la gelée du 20 septembre à 950 m",
    scene:
      "La saison sans gel ne dure que 110 jours. Quelle stratégie choisissez-vous ?",
    options: [
      {
        label: "Variétés ultra-précoces (Stupice, Glacier, Bloody Butcher : 55–65 jours), conduites sous serre renforcée ou devant un mur Sud, et étêtage dès le 12 août",
        ok: true,
        feedback:
          "Stratégie gagnante ! Les variétés précoces + chaleur d'abri + pincement d'août concentrent toute la sève sur des grappes qui mûrissent avant les premiers gels.",
      },
      {
        label: "Semer directement en pleine terre plein vent des tomates géantes tardives (95 jours) et ne jamais les tailler",
        ok: false,
        feedback:
          "À 950 m en plein vent, une variété de 95 jours gèlera entièrement couverte de tomates vertes !",
      },
    ],
  },
  {
    id: "mon-4",
    title: "Protéger une planche de mâche et d'épinards à −12 °C sous serre froide",
    scene:
      "Une vague de froid sèche à −12 °C est annoncée la nuit prochaine en janvier.",
    options: [
      {
        label: "Poser des arceaux internes + un voile P30 à l'intérieur de la serre (double couche d'air) et ouvrir pour aérer dès que le soleil fait monter la serre au-dessus de 10 °C",
        ok: true,
        feedback:
          "Parfait ! La double peau gagne +3 à +5 °C la nuit (et coupe le vent glacial), ce qui protège largement mâche et épinards rustiques jusqu'à −15 °C (voire −18 °C pour la mâche), tandis que l'aération de midi évacue l'humidité responsable de la pourriture grise (Botrytis).",
      },
      {
        label: "Arroser abondamment les feuilles le soir pour faire un « glaçon protecteur » et garder la serre hermétiquement fermée tout l'hiver",
        ok: false,
        feedback:
          "L'eau sur le feuillage par −12 °C sans aspersion continue brûle les feuilles, et une serre jamais aérée condense une humidité mortelle !",
      },
    ],
  },
  {
    id: "mon-5",
    title: "Installer une serre tunnel dans une région recevant 60 cm de neige lourde",
    scene:
      "Vous commandez une serre tunnel de 4 × 8 m à 1 100 m d'altitude.",
    options: [
      {
        label: "Choisir un modèle renforcé à toit en ogive et arceaux espacés de 1 m à 1,50 m (ou prévoir un débâchage facile en hiver si elle ne sert pas)",
        ok: true,
        feedback:
          "Indispensable ! Un profil en ogive évacue la neige lourde et des arceaux rapprochés évitent le pliage irréversible de la charpente.",
      },
      {
        label: "Prendre le tunnel premier prix à toit arrondi plat avec arceaux espacés de 2,50 m",
        ok: false,
        feedback:
          "Sous 50 cm de neige mouillée (100 à 150 kg/m² !), un tunnel standard à toit plat s'effondre dès le premier gros épisode neigeux.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-montagne",
  exerciseId: "atelier-montagne",
  kicker: "Atelier montagne & climat froid • Chapitre 18.3",
  heading: "Déjouer le gel et prolonger la saison en altitude",
  tablistLabel: "Choisir un scénario d'altitude",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : vous maîtrisez l'adret, l'inversion thermique, le paillage tardif, la double protection P30 et les variétés d'altitude !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant l'inversion thermique en fond de vallon, le moment du paillage et la double protection P30.`,
});
