import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "pos-1",
    title: "Vendredi de juillet : préparer 40 bottes de radis et 12 kg de mesclun pour le marché du samedi",
    scene:
      "Il fait 15 °C à 6 h 30 et 31 °C annoncés à 15 h. Quand et comment cueillir et refroidir vos feuilles ?",
    options: [
      {
        label: "Cueillir dès 6 h 30 au maximum de turgescence, faire un bain rapide d'hydrocooling (eau potable fraîche 8–10 °C), essorer doucement sans eau libre et stocker en Zone 1 (2–4 °C)",
        ok: true,
        feedback:
          "Protocole d'orfèvre ! En eau potable renouvelée (réservé aux feuilles, radis et carottes — jamais sur tomates chaudes à cause de l'infiltration par le pédoncule, ni sur courges, oignons/ail, petits fruits fragiles ou légumes tropicaux comme le basilic et l'aubergine), vos mescluns et radis arrivent croquants et tiennent 7 jours !",
      },
      {
        label: "Cueillir à 15 h en plein soleil pour qu'ils soient bien secs, puis les tasser mouillés en sacs fermés à 15 °C",
        ok: false,
        feedback:
          "Récolte à chaud + eau libre stagnante = feuilles flétries et gluantes dès le samedi matin !",
      },
    ],
  },
  {
    id: "pos-2",
    title: "Où ranger vos tomates Cœur de Bœuf, courgettes et bouquets de basilic avant la distribution ?",
    scene:
      "Votre chambre froide (ou réfrigérateur) est réglée à 3 °C pour les salades et carottes.",
    options: [
      {
        label: "Dans un local frais à 11–14 °C (Zone 2), hors du réfrigérateur à 3 °C qui casse irréversiblement les arômes des tomates et noircit le basilic !",
        ok: true,
        feedback:
          "Exact ! Le froid du réfrigérateur (2–4 °C) détruit les composés volatils de la tomate, noircit le basilic (< 10 °C) et provoque des piqûres de froid (chilling injury) sous 10 °C sur concombres/aubergines, sous 7 °C sur courgettes et sous 4–5 °C sur haricots verts (plages optimales : 10–14 °C tomates/basilic, 7–10 °C courgettes, 5–7 °C haricots verts).",
      },
      {
        label: "Tout mettre à 3 °C avec les carottes pour que ça tienne trois semaines",
        ok: false,
        feedback:
          "Vos tomates perdront leur goût pour toujours et votre basilic sera noirci en une nuit !",
      },
    ],
  },
  {
    id: "pos-3",
    title: "Vos carottes stockées au frais deviennent étrangement amères en 10 jours",
    scene:
      "Elles partagent la même petite réserve fermée que quatre caisses de pommes mûres et des tomates cueillies la veille.",
    options: [
      {
        label: "Séparer immédiatement pommes et tomates (émetteurs d'éthylène C₂H₄) des carottes, salades et choux, et ventiler la pièce",
        ok: true,
        feedback:
          "Diagnostic biochimique parfait ! L'éthylène déclenche chez la carotte la synthèse d'isocoumarine (goût très amer) et fait roussir les laitues.",
      },
      {
        label: "Laver les carottes à l'eau chaude pour retirer l'amertume",
        ok: false,
        feedback:
          "L'amertume provient d'un composé synthétisé dans les tissus sous l'effet du gaz éthylène : seule la séparation physique l'empêche.",
      },
    ],
  },
  {
    id: "pos-4",
    title: "Conserver vos potimarrons, butternuts et tresses d'ail jusqu'en mars",
    scene:
      "Vous hésitez entre une cave humide à 6 °C (90 % HR) et un cellier sec et ventilé à 13–15 °C (60 % HR).",
    options: [
      {
        label: "Le cellier tempéré sec et ventilé (12–16 °C, 55–65 % HR — Zone 3), après un bon ressuyage/curing en plein air au sec (les oignons de garde se conservent plutôt au sec à 0–4 °C, 65–70 % HR)",
        ok: true,
        feedback:
          "Impeccable ! Courges d'hiver et ail craignent le froid humide (l'ail évite la plage 4–10 °C qui lève sa dormance), alors que les oignons de garde se conservent 9 mois au froid sec (0–4 °C, 65–70 % HR) car 10–15 °C accélère leur germination.",
      },
      {
        label: "La cave humide à 6 °C, empilés en tas les uns sur les autres sans aération",
        ok: false,
        feedback:
          "Dans une cave froide à 90 % d'humidité, potimarrons et ail pourrissent ou germent en quelques semaines.",
      },
    ],
  },
  {
    id: "pos-5",
    title: "Réduire la fatigue et gagner 1 h 30 chaque jour de récolte",
    scene:
      "Vous récoltez vos radis en vrac dans des seaux au sol, portez les caisses à bout de bras, puis les lavez dans une bassine posée sur l'herbe.",
    options: [
      {
        label: "Botteler directement au champ (principe de la touche unique), rouler les caisses sur chariot, et installer une table de lavage grillagée à hauteur de hanches (90 cm)",
        ok: true,
        feedback:
          "C'est le secret de longévité des maraîchers professionnels : supprimer les gestes doublons et travailler dos droit à hauteur de hanches préserve votre dos ET votre rentabilité !",
      },
      {
        label: "Travailler deux heures de plus chaque soir pour compenser",
        ok: false,
        feedback:
          "Allonger les journées au lieu d'améliorer l'ergonomie mène tout droit à l'épuisement dès la deuxième saison.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-post-recolte",
  exerciseId: "atelier-post-recolte",
  kicker: "Atelier post-récolte • Chapitre 24.6",
  heading: "Maîtriser cueillette, hydrocooling, stockage et éthylène",
  tablistLabel: "Choisir un cas post-récolte",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : votre chaîne post-récolte garantit fraîcheur gastronomique, conservation longue et dos préservé !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en revoyant les 3 zones thermiques, l'hydrocooling sans eau libre et l'incompatibilité à l'éthylène.`,
});
