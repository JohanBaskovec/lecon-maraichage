import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "gra-1",
    title: "Montagne (altitude 700 m) : quelle tomate choisir ?",
    scene:
      "Vos dernières gelées tombent fin mai et le froid revient dès la fin septembre. Vous hésitez entre une « Cœur de Bœuf » tardive (85–90 j) et une « Stupice » ou « Glacier » hâtive (55–60 j).",
    options: [
      {
        label: "La variété hâtive (55–60 j) : elle mûrit un mois plus tôt et sécurise toute la récolte avant le gel d'automne",
        ok: true,
        feedback:
          "Excellent choix ! En climat continental ou d'altitude, la précocité variétale compte bien plus que la fertilisation pour récolter des tomates mûres en pleine terre.",
      },
      {
        label: "La tardive de 90 j, en doublant la dose de compost pour la faire aller deux fois plus vite",
        ok: false,
        feedback:
          "Un excès d'azote favorise surtout le feuillage et retarde même parfois la maturation ! On adapte la variété au climat, pas l'inverse.",
      },
    ],
  },
  {
    id: "gra-2",
    title: "Vieux sachet de panais (3 ans) au fond du placard",
    scene:
      "Fin mars, vous retrouvez un sachet de panais acheté il y a trois ans. Votre planche de racines est prête après faux-semis.",
    options: [
      {
        label: "Je renouvelle le sachet (ou je teste 10 graines sur essuie-tout avant) : le panais perd sa germination dès 1–2 ans",
        ok: true,
        feedback:
          "Parfait ! Le panais et l'oignon ont la durée germinative la plus courte du potager. Vérifier ou racheter évite d'attendre quatre semaines sur une planche vide.",
      },
      {
        label: "Je le sème directement sans test : toutes les graines potagères restent viables 6 à 8 ans",
        ok: false,
        feedback:
          "Seules les tomates, courges, concombres et choux tiennent 5–6 ans ; sur du panais de 3 ans, le taux de levée tombe souvent sous 10 %.",
      },
    ],
  },
  {
    id: "gra-3",
    title: "Résultat du test sur essuie-tout : 6 / 10 graines de carottes germées",
    scene:
      "Votre sachet de carottes de 3 ans donne 6 radicules franches sur 10 graines après 14 jours sur essuie-tout humide à 20 °C (soit 60 %).",
    options: [
      {
        label: "Sachet encore utilisable : je sème simplement environ 65 % plus dense (≈ 1,7×) sur le rang pour obtenir une levée homogène",
        ok: true,
        feedback:
          "Bien raisonné ! Entre 50 % et 75 % de germination, les semences restent tout à fait exploitables en ajustant la densité de semis. En dessous de 50 %, on renouvelle.",
      },
      {
        label: "Je jette immédiatement le sachet : sous 95 %, aucune carotte ne peut pousser",
        ok: false,
        feedback:
          "À 60 % de germination, 6 graines sur 10 sont parfaitement viables — un semis légèrement plus serré évite tout gaspillage !",
      },
    ],
  },
  {
    id: "gra-4",
    title: "Choisir ses laitues pour le mois de juillet",
    scene:
      "Vous voulez semer des salades fin juin pour récolter fin juillet–août malgré les jours longs et la chaleur estivale.",
    options: [
      {
        label: "Une batavia ou romaine d'été résistante à la montaison, semée au frais à l'ombre puis paillée",
        ok: true,
        feedback:
          "Exact ! Les batavias d'été (Blonde de Paris, Reine des Glaces) tolèrent bien mieux la chaleur et les jours longs, et germeront mieux si le terreau reste sous 22 °C.",
      },
      {
        label: "Une laitue de printemps ou un épinard de mars en plein soleil : toutes les laitues se comportent pareil",
        ok: false,
        feedback:
          "Les variétés de printemps et les épinards montent en fleur en quinze jours dès que les journées dépassent 15 heures et 26 °C.",
      },
    ],
  },
  {
    id: "gra-5",
    title: "Autonomie semencière : quelles graines récolter vous-même ?",
    scene:
      "Vous voulez produire vos propres semences gratuites et fidèles dès la deuxième année sans risquer d'hybridations surprises.",
    options: [
      {
        label: "Les variétés populations autogames : tomates, haricots verts, petits pois et laitues",
        ok: true,
        feedback:
          "Bravo ! Ces quatre espèces s'autofécondent majoritairement avant même l'ouverture de la fleur : leurs graines reproduisent fidèlement la variété mère (contrairement aux hybrides F1 et aux courges allogames).",
      },
      {
        label: "Des courgettes hybrides F1 cultivées à côté de coloquintes décoratives",
        ok: false,
        feedback:
          "Double piège ! Les F1 ne sont pas fidèles en F2, et les courges croisées avec des coloquintes peuvent produire des fruits riches en cucurbitacine toxique.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "panier-graines",
  exerciseId: "panier-graines",
  kicker: "Atelier semences • Chapitre 10.1",
  heading: "5 décisions variétales & tests germinatifs",
  tablistLabel: "Choisir un scénario de semences",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  passMessage: (score, total) =>
    `Bravo (${score}/${total}) ! Votre panier de graines est sobre, adapté à votre climat et fiable.`,
  failMessage: (score, total, min) =>
    `${score}/${total} — relisez les repères de précocité et de durée germinative pour viser au moins ${min}/${total}.`,
  cases: CASES,
});
