import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "imp-1",
    title: "Avril : limaces sur vos toutes premières laitues",
    scene:
      "Après une nuit pluvieuse d'avril, vos jeunes semis de laitues à 2 feuilles ont été rasés sur la planche 4.",
    options: [
      {
        label: "Je repique des plants en mottes déjà vigoureux (4–5 feuilles), je dégage le paillis de 5 cm autour du collet et j'arrose le matin",
        ok: true,
        feedback:
          "Imparable ! Passer au plant en motte déjà développé et supprimer le refuge humide au ras du collet règle 80 % des attaques printanières.",
      },
      {
        label: "Je remets immédiatement des graines sous 10 cm de paille mouillée",
        ok: false,
        feedback:
          "La paille humide collée au sillon est un hôtel cinq étoiles pour les limaces qui dévoreront la nouvelle levée dès sa sortie !",
      },
    ],
  },
  {
    id: "imp-2",
    title: "Fin avril : les carottes ne lèvent toujours pas après 14 jours",
    scene:
      "Un vent d'est sec a soufflé pendant une semaine sur votre sillon de carottes de la planche 3. La croûte de surface est sèche.",
    options: [
      {
        label: "J'humidifie finement et je pose une toile de jute humide (ou planche) sur le rang en surveillant chaque matin jusqu'à la levée",
        ok: true,
        feedback:
          "Classique du maraîcher ! La carotte exige 15 à 21 jours d'humidité continue en surface ; la toile de jute évite le dessèchement et se retire dès le premier brin vert.",
      },
      {
        label: "Je gratte le sillon en profondeur au râteau pour aider les graines à sortir",
        ok: false,
        feedback:
          "Gratter casserait les radicules tout juste en train de germer sous 5 mm de terre ! Patience et humidité constante.",
      },
    ],
  },
  {
    id: "imp-3",
    title: "Mi-mai : la tentation de serrer 12 tomates sur 4 mètres",
    scene:
      "Vos jeunes plants de tomates font à peine 20 cm en godets. Vous avez envie d'en serrer 12 sur une seule planche de 4 m × 0,80 m.",
    options: [
      {
        label: "Je m'en tiens à 5 ou 6 pieds bien espacés (60–70 cm) et j'intercale du basilic et 2 laitues au pied",
        ok: true,
        feedback:
          "Sage discipline ! En août, un pied de tomate fait 80 cm d'envergure : aérer le feuillage est votre meilleure assurance anti-mildiou.",
      },
      {
        label: "J'en plante 12 serrés à 30 cm pour doubler la récolte",
        ok: false,
        feedback:
          "Une jungle de feuillage humide et ombragé produit moins de fruits et déclenche le mildiou à la première pluie d'été.",
      },
    ],
  },
  {
    id: "imp-4",
    title: "Fin juillet : départ en vacances de 12 jours !",
    scene:
      "Vous partez après-demain. Votre pied de courgette et vos haricots donnent à plein régime, et vous aviez prévu de semer des carottes d'automne.",
    options: [
      {
        label: "Je récolte tout à blanc (même les petites courgettes), je paille à 12 cm, j'arrose profond, je reporte le semis au retour et je propose au voisin de cueillir !",
        ok: true,
        feedback:
          "Liste de contrôle parfaite ! Vos plantes ne bloquent pas leur floraison, ne sèchent pas, et aucun semis fragile ne grille pendant votre absence.",
      },
      {
        label: "Je sème mes carottes juste avant de partir et je laisse les courgettes grossir sur pied",
        ok: false,
        feedback:
          "Le semis séchera en 48 h et des courgettes géantes de 3 kg arrêteront toute nouvelle floraison jusqu'à la fin de l'été !",
      },
    ],
  },
  {
    id: "imp-5",
    title: "Mi-septembre : la planche 2 (haricots) se libère",
    scene:
      "Les derniers haricots nains sont récoltés. Que faire de cette planche jusqu'au printemps suivant ?",
    options: [
      {
        label: "Je coupe les tiges au ras du sol (racines azotées laissées en terre) et je sème un engrais vert gélif (moutarde/phacélie) ou j'étale des feuilles mortes",
        ok: true,
        feedback:
          "Exact ! Les nodosités des haricots restent dans le sol et le couvert végétal empêche le lessivage hivernal.",
      },
      {
        label: "J'arrache les racines, je bêche à fond et je laisse la terre totalement nue tout l'hiver",
        ok: false,
        feedback:
          "Terre nue + pluies hivernales = battance, érosion et perte de vie biologique : gardez toujours la terre couverte !",
      },
    ],
  },
  {
    id: "imp-6",
    title: "Novembre : bilan de l'année 1 et préparation de l'année 2",
    scene:
      "Premières gelées blanches : vous rangez les tuteurs et préparez vos planches pour le printemps prochain.",
    options: [
      {
        label: "Je note dans mon carnet mes 3 réussites et 2 ajustements, je fais tourner les 4 groupes d'un cran, et je protège mâche et épinards sous voile P17",
        ok: true,
        feedback:
          "Vous avez désormais de vrais réflexes de maraîcher ! Votre carnet de bord d'année 1 vaut plus que dix livres pour réussir l'année 2.",
      },
      {
        label: "Je replante les tomates exactement au même endroit l'an prochain puisque les tuteurs sont déjà là",
        ok: false,
        feedback:
          "Replacer les Solanacées au même endroit concentre les maladies telluriques (alternariose, fusariose, verticilliose, nématodes) et les repousses de tubercules porteurs de mildiou : déplacez les tuteurs sur la planche suivante !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-imprevus",
  exerciseId: "atelier-imprevus",
  kicker: "Atelier fil rouge • Chapitre 11.1",
  heading: "6 imprévus d'une première saison sur 4 planches",
  tablistLabel: "Choisir un imprévu saisonnier",
  tabPrefix: "Imprévu",
  nextLabel: "Imprévu suivant →",
  resetLabel: "Recommencer la saison",
  minPassScore: 5,
  passMessage: (score, total) =>
    `Bravo (${score}/${total}) ! Vous savez traverser les vrais imprévus d'une saison sans vous décourager.`,
  failMessage: (score, total, min) =>
    `${score}/${total} — relisez les astuces limaces, vacances et relais d'automne pour atteindre ${min}/${total}.`,
  cases: CASES,
});
