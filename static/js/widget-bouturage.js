import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "bou-1",
    title: "15 novembre : vous voulez créer une haie de 12 cassissiers gratuits",
    scene:
      "Votre unique pied de cassis Noir de Bourgogne a perdu toutes ses feuilles et porte de beaux rameaux droits de l'année.",
    options: [
      {
        label: "Bouturage de bois sec : coupez 12 rameaux de 22 cm (droit sous un œil en bas, en biseau en haut) et plantez les 2/3 directement en terre meuble à mi-ombre",
        ok: true,
        feedback:
          "Impeccable ! Sans feuilles en hiver, la bouture ne transpire pas : 85 à 95 % s'enracineront naturellement dès le printemps sans aucune cloche.",
      },
      {
        label: "Attendre le mois de juin pour prélever des tiges fleuries et les planter dans du compost pur en plein soleil",
        ok: false,
        feedback:
          "Les tiges fleuries en plein soleil se dessèchent en 24 h et le compost pur fait pourrir la base ! L'hiver en bois sec est bien plus simple et fiable pour le cassis.",
      },
    ],
  },
  {
    id: "bou-2",
    title: "Fin août : multiplier un romarin officinal particulièrement rustique",
    scene:
      "Ses pousses de l'année sont encore vertes au bout mais commencent à brunir (se lignifier) à la base.",
    options: [
      {
        label: "Bouture semi-aoûtée à talon (12 cm), effeuillée sur la moitié basse, dans 50 % terreau / 50 % sable-perlite à l'étouffée à la lumière tamisée",
        ok: true,
        feedback:
          "Parfait ! Le talon emporte un petit éclat de cambium riche en cellules totipotentes, et l'atmosphère humide à l'ombre claire garantit l'enracinement en 5 à 6 semaines.",
      },
      {
        label: "Plonger une grosse vieille branche boisée de 5 ans dans un bocal d'eau en plein soleil",
        ok: false,
        feedback:
          "Le vieux bois de romarin ne s'enracine presque jamais, et l'eau stagnante au soleil fait pourrir la tige.",
      },
    ],
  },
  {
    id: "bou-3",
    title: "Mars : votre pied de rhubarbe de 6 ans fait des tiges plus fines au centre",
    scene:
      "Les gros bourgeons rouges commencent tout juste à gonfler au sortir de l'hiver.",
    options: [
      {
        label: "Diviser proprement la souche à la bêche affûtée en 3 éclats comportant chacun au moins 1–2 gros bourgeons rouges et un beau morceau de racine charnue",
        ok: true,
        feedback:
          "Exact ! La division printanière rajeunit la souche fatiguée et offre 3 pieds vigoureux ; laissez les nouveaux pieds s'installer la première saison avant de trop récolter.",
      },
      {
        label: "Semer des graines de rhubarbe en espérant retrouver exactement la même variété douce",
        ok: false,
        feedback:
          "Le semis de rhubarbe est lent (3 ans avant récolte) et très hétérogène génétiquement : seule la division clone fidèlement une variété douce et peu acide.",
      },
    ],
  },
  {
    id: "bou-4",
    title: "Multiplier un figuier ou un noisetier sans aucun risque d'échec",
    scene:
      "Une belle branche souple part tout près du sol sur votre arbuste fruitier préféré.",
    options: [
      {
        label: "Marcottage par couchage : inciser légèrement l'écorce sous un nœud, maintenir dans un sillon de terreau frais avec un crochet en bois et sevrer à l'automne suivant",
        ok: true,
        feedback:
          "100 % de réussite ! Alimentée en continu par le pied-mère, la marcotte fabrique tranquillement son propre système racinaire sans aucun stress hydrique.",
      },
      {
        label: "Couper la branche immédiatement en juin avec toutes ses grandes feuilles et la planter en plein champ",
        ok: false,
        feedback:
          "Sans racines, les grandes feuilles du figuier ou du noisetier vont vider la branche de son eau en moins de 12 heures.",
      },
    ],
  },
  {
    id: "bou-5",
    title: "Installer 20 pieds de consoude Bocking 14 pour vos paillis & purins",
    scene:
      "On vous a donné deux belles racines brunes de consoude stérile Bocking 14 au début du printemps.",
    options: [
      {
        label: "Découper les racines en tronçons de 5 cm et les enterrer à plat sous 3 cm de terreau humide : chaque bouture de racine forme un plant complet !",
        ok: true,
        feedback:
          "Super-pouvoir végétal ! La consoude Bocking 14 fleurit mais ne produit pas de graines viables envahissantes et se multiplie à l'infini par simples éclats de racine.",
      },
      {
        label: "Attendre les graines de la Bocking 14 pour les semer en pépinière",
        ok: false,
        feedback:
          "Le cultivar Bocking 14 est sélectionné précisément parce qu'il est stérile (il ne produit pas de graines viables) afin de ne jamais envahir vos planches !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-bouturage",
  exerciseId: "atelier-bouturage",
  kicker: "Atelier multiplication végétative • Chapitre 15.1",
  heading: "Choisir le geste exact de bouturage, marcottage ou division",
  tablistLabel: "Choisir un cas de multiplication végétative",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : vous maîtrisez désormais la multiplication gratuite de vos aromatiques, petits fruits et vivaces !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant la différence entre bois sec d'hiver, bouture semi-aoûtée à l'étouffée et marcottage.`,
});
