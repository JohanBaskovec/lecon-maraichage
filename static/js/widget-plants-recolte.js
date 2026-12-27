import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "choix-tomate-marche",
    title: "Situation 1 — Au marché en mai : quel plant de tomate bio acheter ?",
    scene:
      "Devant vous, trois godets de 8 cm : (A) un plant de 42 cm à tige fine portant déjà une petite tomate verte ; (B) un plant trapu de 18 cm à tige épaisse et velue, feuilles vert franc sans fleurs ; (C) un plant de 20 cm dont les feuilles basses sont jaunies avec des racines brunes en spirale sous le pot.",
    options: [
      {
        label:
          "Le plant (B) trapu de 18 cm sans fleurs : il a encore toute sa vigueur racinaire et rattrapera vite les autres en pleine terre",
        ok: true,
        feedback:
          "Excellent œil ! Le plant (A) a stressé en petit godet et fleuri par survie ; le plant (C) souffre de faim et d'un chignon racinaire. Le plant (B) s'enracinera en flèche dès la plantation.",
      },
      {
        label: "Le plant (A) de 42 cm déjà en fruit : je vais manger des tomates trois semaines plus tôt",
        ok: false,
        feedback:
          "Faux ami classique ! Un plant déjà en fruit dans un tout petit godet a bloqué sa croissance racinaire et plafonnera ensuite au jardin.",
      },
      {
        label: "Le plant (C) aux racines qui dépassent : c'est signe qu'il a énormément de racines",
        ok: false,
        feedback:
          "Des racines brunes qui tournent en boule serrée (chignon) et un feuillage jaune signalent au contraire un plant épuisé et bloqué depuis trop longtemps dans son godet.",
      },
    ],
  },
  {
    id: "plant-serre-chauffee",
    title: "Situation 2 — Vos plants achetés en jardinerie sortent d'une serre chaude",
    scene:
      "Vous achetez 4 beaux plants de courgettes et tomates bio dans une grande jardinerie couverte, et un grand soleil à 24 °C est annoncé demain midi.",
    options: [
      {
        label:
          "Les endurcir 3 à 5 jours progressivement dehors à mi-ombre avant de les repiquer un soir (ou par temps couvert)",
        ok: true,
        feedback:
          "Parfait ! Le verre et le plastique filtrent les UV : quelques jours d'acclimatation progressive épaississent la cuticule et évitent le blanchiment des feuilles (coup de soleil végétal).",
      },
      {
        label: "Les planter immédiatement à 13 h en plein soleil pour qu'ils profitent vite de la lumière",
        ok: false,
        feedback:
          "Brutal ! Plantés en plein cagnard sans endurcissage, leurs feuilles tendres risquent de brûler et blanchir en une seule après-midi.",
      },
      {
        label: "Les laisser 10 jours dans un garage sombre pour qu'ils se reposent du transport",
        ok: false,
        feedback:
          "Dans le noir, ils fileraient et s'affaibliraient très vite : il leur faut de l'air extérieur et une lumière douce progressive.",
      },
    ],
  },
  {
    id: "limaces-nuit-pluie",
    title: "Situation 3 — Nuit pluvieuse sur vos jeunes laitues fraîchement repiquées",
    scene:
      "Deux jours après avoir repiqué 12 laitues au milieu d'une planche paillée de paille épaisse, quatre jeunes plants ont été grignotés avec des traces brillantes au sol.",
    options: [
      {
        label:
          "Dégager la paille sur 5 cm autour de chaque collet, poser une planchette-piège et faire une tournée express de 5 min à la lampe frontale ce soir",
        ok: true,
        feedback:
          "Réflexe de pro ! La paille humide collée aux collets abrite les limaces à 2 cm du festin. Dégager le pied + piéger/ramasser pendant les 15 premiers jours sauve toute la planche.",
      },
      {
        label: "Tasser encore plus de paille humide contre les feuilles pour faire barrage",
        ok: false,
        feedback:
          "Au contraire, la paille humide offre fraîcheur et abri aux limaces juste à côté de vos laitues !",
      },
      {
        label: "Arroser abondamment les feuilles le soir à 21 h pour noyer les limaces",
        ok: false,
        feedback:
          "Les limaces adorent l'humidité nocturne : arroser le soir déroule le tapis rouge pour leur sortie !",
      },
    ],
  },
  {
    id: "cueillette-laitue-couper",
    title: "Situation 4 — Votre première belle laitue à couper (et vos épinards) sont prêts !",
    scene:
      "Il est 7 h 30, les feuilles sont bien fraîches et croquantes. Comment récolter pour manger de la salade plusieurs semaines sur le même rang ?",
    options: [
      {
        label:
          "Couper uniquement les grandes feuilles extérieures aux ciseaux en gardant le cœur central intact (puis rincer soigneusement à l'eau courante)",
        ok: true,
        feedback:
          "Impeccable ! Le cœur continue d'émettre de nouvelles feuilles pendant 4 à 8 semaines, et la cueillette du matin assure un croquant maximal.",
      },
      {
        label: "Arracher tout le pied avec ses racines et attendre 15 h pour que les feuilles sèchent au soleil",
        ok: false,
        feedback:
          "Vous perdez 3 à 4 récoltes gratuites, et une salade cueillie à 15 h en plein soleil flétrit en 10 minutes dans le panier !",
      },
      {
        label: "Tremper simplement les feuilles dans de l'eau vinaigrée sans les frotter ni les rincer",
        ok: false,
        feedback:
          "Le vinaigre blanc dilué ne détruit pas les œufs de parasites du sol : c'est le frottement doux + plusieurs rinçages à l'eau courante qui nettoie vraiment les légumes crus.",
      },
    ],
  },
  {
    id: "recolte-courgettes-haricots",
    title: "Situation 5 — Vos premiers haricots nains et courgettes commencent à donner",
    scene:
      "Une première courgette atteint déjà 18 cm et les gousses de haricots verts sont fines et tendres. Que faire ?",
    options: [
      {
        label:
          "Cueillir jeune tous les 2–3 jours (courgettes vers 15–20 cm au sécateur, haricots fins avant formation des gros grains) pour stimuler de nouvelles fleurs",
        ok: true,
        feedback:
          "Exact ! Tant que la plante n'a pas mené de graines à maturité, elle continue de fleurir et de produire sans relâche tout l'été.",
      },
      {
        label: "Laisser grossir la première courgette jusqu'à 2 kg pour rentabiliser le pied",
        ok: false,
        feedback:
          "Une courgette géante devient fibreuse, pleine de graines dures… et envoie à la plante le signal d'arrêter de produire de nouveaux fruits !",
      },
      {
        label: "Arracher les courgettes en tirant fort sur la tige principale pour aller plus vite",
        ok: false,
        feedback:
          "Vous risquez de fendre la tige creuse du pied : un simple coup de sécateur ou de couteau sur le pédoncule garde la plante intacte.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-plants-recolte",
  exerciseId: "atelier-plants-recolte",
  kicker: "Atelier pratique • Chapitre 5.3",
  heading: "Au marché & au jardin : 5 réflexes pour réussir son premier mois",
  tablistLabel: "Choisir une situation pratique",
  tabPrefix: "Situation",
  nextLabel: "Situation suivante →",
  resetLabel: "Recommencer les 5 situations",
  minPassScore: 4,
  passMessage: (score, total) =>
    `Parfait (${score}/${total}) ! Vous avez tous les réflexes pour choisir de beaux plants bio, protéger vos jeunes levées et récolter deux fois plus longtemps.`,
  failMessage: (score, total, min) =>
    `Score actuel : ${score}/${total} (minimum ${min}/${total}). Reprenez les cas piégeux pour valider vos réflexes !`,
  cases: CASES,
});
