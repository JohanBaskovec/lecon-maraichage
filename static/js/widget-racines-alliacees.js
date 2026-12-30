import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "rac-1",
    title: "Repiquage de 60 plants de poireaux en juin",
    scene:
      "Votre voisin vous tend un sécateur pour couper les racines à 1 cm et la moitié du feuillage avant repiquage. Que faites-vous ?",
    options: [
      {
        label: "Je garde ~80 % du chevelu racinaire intact (je rafraîchis juste les pointes > 6 cm), je plante au fond d'un sillon de 12–15 cm et je pose aussitôt un filet 0,8 mm",
        ok: true,
        feedback:
          "Exact ! Les essais prouvent que conserver l'essentiel des racines accélère la reprise de 10–15 jours, tandis que le sillon blanchit le fût et le filet bloque la mouche mineuse.",
      },
      {
        label: "Je rase totalement racines et feuilles à 1 cm puis je plante à plat sans filet",
        ok: false,
        feedback:
          "Un habillage sévère épuise le plant et retarde le grossissement ; sans filet, la mineuse et la teigne déciment vite la planche.",
      },
    ],
  },
  {
    id: "rac-2",
    title: "Oignons qui montent tous en fleur dès la fin mai",
    scene:
      "Vous avez choisi les plus grosses bulbilles du filet (22–25 mm) en mars « pour avoir de plus gros oignons », et la moitié monte en tige florale dure.",
    options: [
      {
        label: "Vernalisation de grosses bulbilles par le froid : l'an prochain, je ne plante en garde que des petits calibres (< 16 mm) ou je sème en mini-mottes multi-semis en février",
        ok: true,
        feedback:
          "Diagnostic 100 % juste ! Les petites bulbilles (< 16 mm) ne sont pas induites à fleurir par le froid printanier et produisent des oignons fermes longue conservation.",
      },
      {
        label: "Il fallait planter des bulbilles encore plus grosses (35 mm) en janvier",
        ok: false,
        feedback:
          "Plus la bulbille est grosse et exposée au froid, plus elle se comporte en bisannuelle de deuxième année et fleurit immédiatement !",
      },
    ],
  },
  {
    id: "rac-3",
    title: "Semis de carottes & panais sous vent d'Est sec en avril",
    scene:
      "Vos sillons de 5 mm sèchent en trois heures chaque après-midi alors que les carottes mettent 18 jours à germer.",
    options: [
      {
        label: "Faux-semis préalable + toile de jute humide posée sur le rang (brumisée tous les 2 jours), inspectée chaque matin dès J+8 pour la retirer pile à l'émergence",
        ok: true,
        feedback:
          "Technique incontournable ! La toile de jute maintient une humidité parfaite dans les 5 mm de surface sans former de croûte de battance.",
      },
      {
        label: "Semer à 4 cm de profondeur et recouvrir de 10 cm de paille sèche",
        ok: false,
        feedback:
          "Une minuscule graine de carotte (1 mg) n'a pas assez de réserves pour traverser 4 cm de terre : elle meurt avant d'atteindre la lumière.",
      },
    ],
  },
  {
    id: "rac-4",
    title: "Récolte et garde longue (9 mois) de vos oignons jaunes",
    scene:
      "Fin juillet, les deux tiers des fanes de vos oignons jaunissent et se couchent naturellement. Comment optimiser la conservation jusqu'en avril ?",
    options: [
      {
        label: "Arrosage stoppé 3 semaines avant, arrachage par jour sec, affinage (curing) 10–15 jours à l'ombre ventilée jusqu'au collet papier, puis stockage au froid sec (0–4 °C, 65–70 % HR)",
        ok: true,
        feedback:
          "Zéro perte ! L'affinage (curing) scelle le collet contre Botrytis, et le froid sec (0–4 °C, 65–70 % HR) assure 9 mois de garde : l'oignon germe au contraire le plus vite entre 10 et 15 °C (à la différence des courges d'hiver à 12–16 °C et de l'ail au sec à 15–18 °C hors chambre froide à −1/0 °C, car la dormance de l'ail se lève entre 4 et 10 °C).",
      },
      {
        label: "Arroser abondamment avant d'arracher, laver les bulbes au jet et les ranger dans du sable humide à 6 °C",
        ok: false,
        feedback:
          "Eau + sable humide à 6 °C est le climat des carottes, mais pour l'oignon l'humidité déclenche pourriture et reprise racinaire en quelques semaines !",
      },
    ],
  },
  {
    id: "rac-5",
    title: "Planter son ail blanc en sol argileux hivernal",
    scene:
      "Octobre arrive : votre terre est argileuse et garde facilement l'eau pendant les pluies de décembre.",
    options: [
      {
        label: "Sélectionner les plus gros caïeux extérieurs, les planter pointe affleurante sur un petit ados (butte drainante de 10 cm) sans aucun compost frais",
        ok: true,
        feedback:
          "Parfait ! L'ail profite du froid hivernal pour diviser ses gousses tout en gardant le plateau racinaire hors d'eau stagnante.",
      },
      {
        label: "Enfoncer tous les caïeux à 12 cm de profondeur dans une cuvette creusée garnie de fumier frais",
        ok: false,
        feedback:
          "Excès d'eau + azote frais font pourrir 80 % des caïeux d'ail avant le mois de mars.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-racines-alliacees",
  exerciseId: "atelier-racines-alliacees",
  kicker: "Atelier Racines & Allioïdées • Chapitre 10.2",
  heading: "5 cas techniques : carottes, poireaux, oignons & ail",
  tablistLabel: "Choisir un cas Racines et Allioïdées",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  passMessage: (s, t) => `Impeccable (${s}/${t}) ! Vos levées lentes et vos bulbes de garde sont sécurisés.`,
  failMessage: (s, t, m) => `${s}/${t} — relisez photopériode, habillage et affinage (curing) pour décrocher ${m}/${t}.`,
  cases: CASES,
});
