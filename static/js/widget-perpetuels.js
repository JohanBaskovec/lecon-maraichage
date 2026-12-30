import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "per-1",
    title: "Planter 10 griffes d'asperges pour 15 ans de récoltes",
    scene:
      "Votre terrain possède un bas-fond argileux humide tout l'hiver et une bordure haute, sableuse et ensoleillée.",
    options: [
      {
        label: "Installer les asperges sur la bordure haute bien drainée hors rotation, ne rien récolter en An 1 (et quasi rien en An 2), puis dès l'An 3 stopper chaque année vers le 15 juin pour recharger les griffes",
        ok: true,
        feedback:
          "Parfait ! L'asperge redoute par-dessus tout l'eau stagnante hivernale, et le repos estival des « fougères » garantit 15 ans de gros turions.",
      },
      {
        label: "Les planter dans le bas-fond humide au milieu de la planche de tomates et tout couper jusqu'en août dès la première année",
        ok: false,
        feedback:
          "En sol gorgé d'eau, la griffe pourrit en un hiver — et couper dès l'An 1 tue la plante par épuisement !",
      },
    ],
  },
  {
    id: "per-2",
    title: "Récolter et conserver 25 kg de patates douces en octobre",
    scene:
      "Vous venez de déterrer de superbes patates douces orangées avant la première gelée. Comment les garder jusqu'en avril ?",
    options: [
      {
        label: "Pratiquer un affinage (curing) de 7–10 jours au chaud humide (25–28 °C) pour cicatriser la peau et sucrer la chair, puis stocker à 13–15 °C dans un local tempéré pas trop sec (80–90 % HR, jamais au réfrigérateur !)",
        ok: true,
        feedback:
          "Geste d'expert ! Sans affinage (curing) et sous 10 °C, la patate douce pourrit et durcit au cœur ; bien affinée à 14 °C, elle se conserve 6 à 8 mois et devient confite !",
      },
      {
        label: "Les laver à grande eau froide et les ranger immédiatement au réfrigérateur à 4 °C",
        ok: false,
        feedback:
          "Sous 10 °C, la patate douce subit un choc thermique irréversible (chilling injury) et pourrit en deux semaines.",
      },
    ],
  },
  {
    id: "per-3",
    title: "Protéger vos artichauts pour l'hiver en climat tempéré (−8 °C)",
    scene:
      "En novembre, les pluies froides s'installent et des gelées sont annoncées en janvier.",
    options: [
      {
        label: "Lier les feuilles, butter légèrement la base et couvrir de paille/feuilles sèches coiffées d'une tuile ou cloche aérée afin d'écarter la pluie du cœur",
        ok: true,
        feedback:
          "Exact ! L'artichaut supporte bien le froid sec, mais l'eau stagnante qui gèle dans son cœur le fait pourrir : l'abri parapluie + paillis sec est la clé.",
      },
      {
        label: "Enfermer la touffe dans un sac plastique noir hermétique bien serré jusqu'en avril",
        ok: false,
        feedback:
          "Un sac plastique hermétique condense l'humidité et provoque une pourriture totale du cœur par asphyxie !",
      },
    ],
  },
  {
    id: "per-4",
    title: "Conserver vos topinambours et votre souche de poire de terre (yacon)",
    scene:
      "Fin novembre, le gel vient de noircir le feuillage de vos topinambours et de votre yacon.",
    options: [
      {
        label: "Laisser les topinambours en terre sous paillis pour arracher au besoin tout l'hiver, mais arracher le yacon (gélif) et conserver sa souche mère hors gel dans du sable légèrement frais",
        ok: true,
        feedback:
          "Distinction botanique parfaite ! Le topinambour résiste à −25 °C en terre, alors que la souche du yacon (originaire des Andes) gèle dès −2 °C.",
      },
      {
        label: "Tout laisser dehors sans protection ou tout stocker dans un salon sec à 22 °C",
        ok: false,
        feedback:
          "Le yacon gèlerait dehors, et le topinambour flétrirait en 4 jours dans un salon chaud à 22 °C !",
      },
    ],
  },
  {
    id: "per-5",
    title: "Multiplier un chou perpétuel Daubenton pour l'offrir ou agrandir sa bordure",
    scene:
      "Votre pied de 3 ans forme un beau buisson ramifié de 90 cm de large.",
    options: [
      {
        label: "Prélever des rameaux latéraux de 15 cm au printemps ou en septembre, retirer les feuilles basses et les piquer en terre légère humide à mi-ombre",
        ok: true,
        feedback:
          "Inratable ! Le chou Daubenton s'enracine en 2–3 semaines et produit des pousses tendres 12 mois sur 12.",
      },
      {
        label: "Attendre impatiemment qu'il monte en graines pour en récolter des milliers",
        ok: false,
        feedback:
          "Le vrai chou Daubenton ne fleurit pratiquement jamais — c'est justement pour cela qu'il reste vivace et se multiplie par bouture !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-perpetuels",
  exerciseId: "atelier-perpetuels",
  kicker: "Atelier vivaces & insolites • Chapitre 18.1",
  heading: "Implanter et conduire ses légumes perpétuels pour 10 ans",
  tablistLabel: "Choisir un cas de légume perpétuel",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : votre bordure de légumes perpétuels et insolites est prête pour une décennie de récoltes !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant le repos des asperges en An 1–2, l'affinage (curing) de la patate douce et la différence entre topinambour et yacon.`,
});
