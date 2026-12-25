import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "hor-1",
    title: "Irriguer 400 m² sur un terrain sans électricité ni eau de ville",
    scene:
      "Vous disposez d'une citerne enterrée de 10 000 L en bas du terrain et d'un point haut naturel 3 m au-dessus de vos planches.",
    options: [
      {
        label: "Poser un panneau solaire 100 W + pompe 12 V sans batterie qui remonte l'eau au fil du soleil vers une cuve tampon de 1 000 L au point haut (flotteur), puis irriguer par gravité en gaines basse pression",
        ok: true,
        feedback:
          "Architecture autonome exemplaire ! 3 m de dénivelé donnent 0,3 bar constant jour et nuit sans aucune batterie coûteuse à entretenir.",
      },
      {
        label: "Acheter un groupe électrogène essence et 4 grosses batteries au plomb à recharger chaque semaine",
        ok: false,
        feedback:
          "Bruit, essence, entretien lourd et batteries fragiles au gel : la gravité solaire fait le même travail silencieusement pendant 15 ans !",
      },
    ],
  },
  {
    id: "hor-2",
    title: "Poser une cuve IBC de 1 000 L à 2 m de haut pour irriguer par gravité",
    scene:
      "Votre terrain est tout plat et vous voulez surélever votre cuve tampon de 1 000 L à 2 mètres.",
    options: [
      {
        label: "Construire une vraie tour en poutres épaisses contreventées en croix (ou profiter d'un talus/hangar calculé pour > 1,2 tonne), car 1 000 L d'eau pèsent une tonne pleine !",
        ok: true,
        feedback:
          "Sécurité irréprochable ! Une tonne en hauteur s'effondre mortellement sur un bricolage léger : contreventement et assise solide sont non négociables.",
      },
      {
        label: "Empiler simplement des palettes en bois récupérées les unes sur les autres sans les visser",
        ok: false,
        feedback:
          "Danger mortel ! Une pile de palettes vrille et s'écroule sous 1 000 kg dès que le bois gonfle à l'humidité.",
      },
    ],
  },
  {
    id: "hor-3",
    title: "Traiter 120 L d'eau terreuse issus du lavage hebdomadaire de vos carottes et radis",
    scene:
      "L'eau de rinçage (sans aucun savon) crée une mare boueuse derrière votre table de lavage.",
    options: [
      {
        label: "Installer un premier bac de décantation (pour récupérer la terre vers le compost), suivi d'un petit bassin de graviers planté de roseaux et d'iris des marais",
        ok: true,
        feedback:
          "Boucle vertueuse parfaite ! La décantation évite le colmatage des graviers, et la phytoépuration (en bassin rigide ou bâche EPDM ≥ 1 mm anti-rhizomes) rend une eau claire pour arroser une noue fruitière ou une haie (jamais une mare écologique à cause de l'eutrophisation).",
      },
      {
        label: "Verser directement la terre et l'eau boueuse sur les graviers sans bac de décantation et ajouter de l'eau de Javel pour « désinfecter »",
        ok: false,
        feedback:
          "La boue bouche le filtre en 2 mois et la Javel tue instantanément toutes les bactéries épuratrices des racines !",
      },
    ],
  },
  {
    id: "hor-4",
    title: "Supprimer les microplastiques sur vos rangs de tomates et semis de printemps",
    scene:
      "Chaque automne, des bouts de ficelle plastique bleue et des morceaux de film de paillage déchiré finissent dans votre compost.",
    options: [
      {
        label: "Passer à la ficelle 100 % sisal ou chanvre (compostable), aux mottes pressées sans godet et aux paillis de paille/foin, tout en pliant soigneusement vos filets anti-insectes à l'ombre",
        ok: true,
        feedback:
          "Transition pragmatique et redoutablement efficace : zéro fragment synthétique dans votre sol et des filets réutilisables qui tiennent 10 ans !",
      },
      {
        label: "Jeter tous vos tuyaux PEHD neufs et brûler les vieilles bâches de serre au fond du jardin",
        ok: false,
        feedback:
          "Brûler du plastique libère des dioxines toxiques (et est interdit !), et jeter des tuyaux durables qui servent 20 ans est un non-sens écologique.",
      },
    ],
  },
  {
    id: "hor-5",
    title: "Raccorder votre cuve gravitaire (0,2 bar) à 5 planches de légumes",
    scene:
      "Vous avez branché des goutteurs autorégulants 2 bars récupérés sur votre cuve à 2 m de haut… et presque aucune goutte ne sort !",
    options: [
      {
        label: "Remplacer par une rampe principale large (Ø 25–32 mm) et des gaines/goutteurs basse pression gravitaires conçus pour fonctionner dès 0,2 bar",
        ok: true,
        feedback:
          "Physique maîtrisée ! Les goutteurs autorégulants ont une membrane qui bloque sous 0,8 bar ; les gaines basse pression coulent parfaitement dès 2 m de hauteur.",
      },
      {
        label: "Rétrécir le tuyau principal à Ø 8 mm pour « augmenter la pression »",
        ok: false,
        feedback:
          "Réduire le diamètre d'un tuyau augmente les pertes de charge par frottement et diminue encore plus le débit disponible !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-hors-reseau",
  exerciseId: "atelier-hors-reseau",
  kicker: "Atelier autonomie • Chapitre 20.2",
  heading: "Maîtriser le pompage solaire, la phytoépuration et la sortie du plastique",
  tablistLabel: "Choisir un défi d'autonomie",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : votre jardin ou micro-ferme est autonome en eau et sobre en plastiques !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant la pression gravitaire (0,2 bar à 2 m), le rôle de la décantation et le choix des matériaux durables.`,
});
