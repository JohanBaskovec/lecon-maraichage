import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "viv-1",
    title: "Une planche envahie de chiendent rampant au printemps",
    scene:
      "Votre nouvelle planche de 10 m² est traversée d'un feutre blanc de rhizomes de chiendent dans les 12 premiers centimètres de terre fraîche.",
    options: [
      {
        label: "Soulever délicatement à la fourche-bêche sans couper, extraire les rhizomes entiers à la main (séchage sur dalle), puis occulter 4 mois ou semer un sarrasin très dense",
        ok: true,
        feedback:
          "Victoire garantie ! Le chiendent est superficiel : 2 passages patients à la fourche + concurrence du sarrasin ou bâche estivale le nettoient à 95 % !",
      },
      {
        label: "Passer 3 fois la motobineuse à pleine vitesse pour réduire les racines en miettes",
        ok: false,
        feedback:
          "Catastrophe classique ! Chaque bout de 3 cm haché par les fraises repartira en une nouvelle touffe de chiendent dans 15 jours !",
      },
    ],
  },
  {
    id: "viv-2",
    title: "Le liseron des champs ressort entre vos tomates paillées",
    scene:
      "En juin, de jeunes tiges de liseron pointent à travers la paille au pied de vos tomates. Impossible de bêcher ni de bâcher cette planche en culture !",
    options: [
      {
        label: "Tirer doucement chaque petite pousse tous les 10 jours (avant qu'elle n'ouvre 4 feuilles) : sous paillis épais, la tige blanche sort facilement et la souche s'épuise peu à peu",
        ok: true,
        feedback:
          "Stratégie d'épuisement imparable ! Sans jamais pouvoir faire de photosynthèse pendant 18 mois, même un liseron profond finit par vider ses réserves.",
      },
      {
        label: "Laisser le liseron grimper et fleurir sur les tomates tout l'été en se disant qu'on l'arrachera en novembre",
        ok: false,
        feedback:
          "Tout l'été de feuilles vertes au soleil recharge massivement les racines traçantes drageonnantes très profondes du liseron des champs (Convolvulus arvensis ; c'est le liseron des haies, Calystegia sepium, qui forme des rhizomes) — l'année suivante, il sera deux fois plus dense !",
      },
    ],
  },
  {
    id: "viv-3",
    title: "Un foyer de chardons des champs (Cirsium arvense) monte en tige en juin",
    scene:
      "Des chardons de 50 cm forment leurs premiers boutons floraux mauves encore fermés sur le bord du potager.",
    options: [
      {
        label: "Couper toutes les tiges à ras du sol dès aujourd'hui (stade bouton fermé = réserves racinaires au plus bas) et répéter sur chaque repousse avant floraison",
        ok: true,
        feedback:
          "Timing parfait ! Couper au stade bouton fermé frappe le chardon juste après son plus gros investissement énergétique et empêche toute dissémination de graines.",
      },
      {
        label: "Attendre fin juillet que les fleurs s'ouvrent et fassent du duvet blanc avant de tondre",
        ok: false,
        feedback:
          "Trop tard ! Les graines volantes auront colonisé tout le voisinage et les racines auront eu le temps de recharger leurs réserves glucidiques (fructanes/inuline).",
      },
    ],
  },
  {
    id: "viv-4",
    title: "Éliminer 6 gros pieds de rumex crépu installés sur une future planche",
    scene:
      "Six gros rumex déploient leurs feuilles ondulées sur un sol ressuyé en avril.",
    options: [
      {
        label: "Ameublir autour à la fourche-bêche et extraire impérativement les 15–20 premiers centimètres du collet/pivot (sans jamais laisser grainer ni jeter frais au compost)",
        ok: true,
        feedback:
          "Exact ! Seul le haut du pivot porte les bourgeons régénérateurs : retiré proprement sur 20 cm, le rumex ne repart plus !",
      },
      {
        label: "Couper simplement les feuilles à 2 cm du sol au sécateur une fois au printemps",
        ok: false,
        feedback:
          "Avec sa gigantesque réserve racinaire, le rumex aura refait un bouquet complet de feuilles en 12 jours !",
      },
    ],
  },
  {
    id: "viv-5",
    title: "La prêle envahit une planche fraîche en bordure basse",
    scene:
      "Des centaines de tiges vertes de prêle sortent sur 6 m² au bas du jardin.",
    options: [
      {
        label: "Accepter qu'elle ne s'extrait pas à la bêche : surélever/drainer la planche, vérifier le pH/calcium, ombrer fortement (courges denses) et récolter ses tiges pour vos décoctions !",
        ok: true,
        feedback:
          "Approche lucide et maligne ! L'ombre dense des courges et le drainage font reculer la prêle, tout en vous fournissant gratuitement la meilleure substance de base antifongique !",
      },
      {
        label: "Tenter de creuser une tranchée de 2 mètres de profondeur à la pioche pour retirer chaque rhizome noir",
        ok: false,
        feedback:
          "Épuisant et inutile : le moindre fragment de rhizome restant à 1,5 m repartira, alors que l'ombrage + drainage la calment sans détruire votre sol !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-vivaces-adventices",
  exerciseId: "atelier-vivaces-adventices",
  kicker: "Atelier désherbage écologique • Chapitre 19.3",
  heading: "Choisir la bonne tactique face aux vivaces coriaces",
  tablistLabel: "Choisir une adventice vivace",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : chiendent, liseron, chardon, rumex et prêle n'ont plus aucun secret biologique pour vous !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant le piège de la fragmentation, le stade bouton du chardon et le collet du rumex.`,
});
