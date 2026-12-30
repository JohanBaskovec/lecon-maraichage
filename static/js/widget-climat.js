import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "cli-1",
    title: "Canicule à 39 °C : courgettes molles à 15 h",
    scene:
      "Il fait 39 °C à l'ombre depuis 3 jours. Vos feuilles de courgettes pendent fortement à 15 h alors que le paillis a été arrosé abondamment avant-hier soir.",
    options: [
      {
        label: "Je pose un voile d'ombrage léger si possible et je vérifie la turgescence demain à 7 h avant de décider d'arroser",
        ok: true,
        feedback:
          "Parfait ! Par 39 °C, les grandes feuilles flétrissent par protection physiologique : si elles sont bien droites à 7 h le lendemain, le sol a encore assez d'eau.",
      },
      {
        label: "J'arrose immédiatement au jet sur tout le feuillage à 15 h pour les rafraîchir",
        ok: false,
        feedback:
          "Arroser à 15 h perd l'essentiel de l'eau par évaporation immédiate et risque de noyer les racines si le sol sous le paillis était encore frais.",
      },
    ],
  },
  {
    id: "cli-2",
    title: "Alerte gelée tardive (−2 °C) annoncée le 11 mai",
    scene:
      "Vos jeunes pommes de terre ont levé sur 15 cm et vos haricots commencent à pointer. Météo France annonce un ciel clair et −2 °C à l'aube.",
    options: [
      {
        label: "À 18 h, je pose un double voile P17 sur arceaux (sans toucher les feuilles), bien lesté jusqu'au sol",
        ok: true,
        feedback:
          "Réflexe parfait ! La double couche d'air + P17 piège la chaleur rayonnée par le sol (+2 à +3 °C) et protège les tissus sans contact gelé.",
      },
      {
        label: "Je pose une fine bâche plastique collée directement sur les feuilles humides",
        ok: false,
        feedback:
          "Le plastique humide posé contre le feuillage conduit le froid et provoque des brûlures de gel encore plus sévères aux points de contact.",
      },
    ],
  },
  {
    id: "cli-3",
    title: "Orage de grêle de 10 minutes à la mi-juin",
    scene:
      "Les feuilles de vos courgettes sont percées de dizaines de trous, deux tomates ont la tête cassée, et les jeunes laitues sont hachées.",
    options: [
      {
        label: "J'attends 24–48 h que les plaies sèchent, je coupe net les tiges cassées (en gardant les feuilles vertes trouées), zéro engrais azoté, et je ressème des laitues/radis",
        ok: true,
        feedback:
          "Exact ! Les feuilles percées continuent de nourrir la plante, un gourmand remplacera la tête des tomates, et éviter l'azote évite les champignons sur les plaies.",
      },
      {
        label: "J'arrache toutes les feuilles trouées dès la fin de l'averse et j'arrose avec un engrais azoté rapide (sang séché ou engrais liquide) pour stimuler la repousse",
        ok: false,
        feedback:
          "Double erreur : défolier prive la plante d'énergie de cicatrisation et un coup de fouet azoté sur plaies humides ouvre la porte aux maladies.",
      },
    ],
  },
  {
    id: "cli-4",
    title: "18 jours de pluies continues sur sol argileux",
    scene:
      "La terre est gorgée d'eau, l'eau affleure dans les passe-pieds et les premières taches suspectes menacent vos tomates.",
    options: [
      {
        label: "Je ne pose jamais le pied sur les planches, j'écarte le paillis collé aux collets et j'installe un abri parapluie aéré au-dessus des tomates",
        ok: true,
        feedback:
          "Bravo ! Respecter le sol non ressuyé sauve sa structure grumeleuse, tandis que l'abri parapluie ouvert coupe le mouillage foliaire (triangle du mildiou brisé).",
      },
      {
        label: "Je passe la grelinette en profondeur sous la pluie pour aider l'eau à s'infiltrer",
        ok: false,
        feedback:
          "Travailler une argile saturée d'eau lisse les parois et détruit irréversiblement les agrégats : elle séchera ensuite comme du béton !",
      },
    ],
  },
  {
    id: "cli-5",
    title: "Coulure des fleurs de tomates pendant une semaine à 36 °C",
    scene:
      "Vos pieds de tomates sont superbes et verts, mais les bouquets floraux jaunissent et tombent sans donner de fruits.",
    options: [
      {
        label: "Phénomène thermique temporaire (> 33 °C stérilise le pollen) : je pose un ombrage 30–50 %, je maintiens un sol frais et les bouquets suivants noueront dès le retour sous 30 °C",
        ok: true,
        feedback:
          "Tout juste ! Pas de panique ni de traitement : la plante n'est pas malade, le pollen redevient fertile dès que les températures baissent.",
      },
      {
        label: "C'est une maladie bactérienne incurable : j'arrache tous les pieds de tomates",
        ok: false,
        feedback:
          "La coulure thermique est purement physiologique et réversible ! Les tomates repartent en production dès la fin du pic caniculaire.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-climat",
  exerciseId: "atelier-climat",
  kicker: "Atelier résilience • Chapitre 14.1",
  heading: "5 crises climatiques : quel est le bon réflexe ?",
  tablistLabel: "Choisir une crise climatique",
  tabPrefix: "Crise",
  nextLabel: "Crise suivante →",
  resetLabel: "Recommencer les 5 crises",
  minPassScore: 4,
  passMessage: (score, total) =>
    `Solide (${score}/${total}) ! Vous savez amortir les extrêmes météo sans céder à la panique.`,
  failMessage: (score, total, min) =>
    `${score}/${total} — révisez les réflexes canicule, gelée, grêle et sol saturé pour atteindre ${min}/${total}.`,
  cases: CASES,
});
