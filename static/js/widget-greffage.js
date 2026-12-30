import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "gre-1",
    title: "Synchroniser les semis pour greffer 12 aubergines sur porte-greffe tomate",
    scene:
      "Vous voulez obtenir des tiges d'exactement 1,8 mm le jour J pour utiliser vos pinces silicone 2 mm.",
    options: [
      {
        label: "Semer les aubergines (lentes) 12 jours avant le porte-greffe tomate, et prévoir un second mini-semis de porte-greffe 4 jours plus tard en filet de sécurité",
        ok: true,
        feedback:
          "Méthode éprouvée ! L'avance de 10–14 jours compense la lenteur de l'aubergine et le double semis de porte-greffe assure 100 % de diamètres assortis.",
      },
      {
        label: "Semer le porte-greffe tomate 15 jours avant l'aubergine pour qu'il soit bien gros",
        ok: false,
        feedback:
          "Le porte-greffe aura déjà une tige de 5 mm quand l'aubergine sortira à peine ses cotylédons : impossible de plaquer leurs cambiums !",
      },
    ],
  },
  {
    id: "gre-2",
    title: "Jour 1 de cicatrisation : où poser votre enceinte fermée ?",
    scene:
      "Vous venez de poser les pinces silicone sur 15 tomates greffées et de les glisser dans la caisse humide.",
    options: [
      {
        label: "À 23–25 °C dans une forte pénombre (voile opaque sur le couvercle, zéro soleil direct) avec 95 % d'humidité pendant 48 h",
        ok: true,
        feedback:
          "Impeccable ! L'absence de soleil direct évite la surchauffe mortelle et ferme les stomates pendant que le cal cicatriciel démarre.",
      },
      {
        label: "En plein soleil derrière la vitre sud de la serre à 36 °C pour accélérer la pousse",
        ok: false,
        feedback:
          "Sous un rayon de soleil direct en boîte fermée, la température grimpe à 45 °C en 10 minutes : vos greffons cuisent instantanément !",
      },
    ],
  },
  {
    id: "gre-3",
    title: "Planter votre tomate greffée en pleine terre mi-mai",
    scene:
      "Le bourrelet de greffe est magnifique, situé à 6 cm au-dessus de la motte. Vous avez l'habitude d'enterrer profondément vos tomates.",
    options: [
      {
        label: "Planter droit en laissant impérativement le bourrelet de greffe 3 à 5 cm au-dessus du sol et du paillis, et surveiller toute pousse sous la greffe",
        ok: true,
        feedback:
          "Indispensable ! Si le greffon touche terre, il s'affranchit par ses propres racines et perd la protection anti-fusariose du porte-greffe.",
      },
      {
        label: "Coucher la tige et enterrer le point de greffe sous 10 cm de terre + compost pour faire plein de racines",
        ok: false,
        feedback:
          "Erreur fatale sur plant greffé ! Le greffon court-circuiterait le porte-greffe et redeviendrait sensible aux maladies du sol.",
      },
    ],
  },
  {
    id: "gre-4",
    title: "Trois semaines après plantation, une tige vigoureuse part sous le bourrelet",
    scene:
      "Une pousse au feuillage légèrement différent sort tout en bas de la tige, sous la cicatrice de greffe.",
    options: [
      {
        label: "La pincer à ras immédiatement : c'est un gourmand du porte-greffe qui pomperait toute la sève au détriment de votre variété !",
        ok: true,
        feedback:
          "Exact ! Le porte-greffe est sélectionné pour sa vigueur folle : un seul rejet oublié en bas finit par dominer tout le pied.",
      },
      {
        label: "La laisser pousser comme deuxième tige pour doubler la récolte de Cœur de Bœuf",
        ok: false,
        feedback:
          "Cette tige porte la génétique du porte-greffe (petits fruits acides sans intérêt), pas celle de votre variété greffée !",
      },
    ],
  },
  {
    id: "gre-5",
    title: "Débuter le greffage des concombres sur courge de Siam avec un taux maximal de succès",
    scene:
      "Vous voulez greffer 6 concombres sur courge à feuilles de figuier (Cucurbita ficifolia, courge de Siam) sans enceinte climatique sophistiquée.",
    options: [
      {
        label: "Utiliser le greffage par approche en languette : les deux plantes gardent leurs propres racines côte à côte pendant les 7 jours de soudure avant sevrage",
        ok: true,
        feedback:
          "Excellente technique ! Comme le greffon continue à boire par ses propres racines pendant toute la cicatrisation, le risque de flétrissement est quasi nul. Note : la courge de Siam (C. ficifolia) est dédiée au concombre — pour le melon, utilisez un porte-greffe hybride C. maxima × C. moschata !",
      },
      {
        label: "Greffer le concombre sur une tige de tomate Arnold",
        ok: false,
        feedback:
          "Tomate (Solanacée) et concombre (Cucurbitacée) sont deux familles totalement incompatibles : aucune soudure n'est possible !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-greffage",
  exerciseId: "atelier-greffage",
  kicker: "Atelier greffage • Chapitre 19.2",
  heading: "Maîtriser le greffage potager et l'enceinte de cicatrisation",
  tablistLabel: "Choisir une étape de greffage",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : vous êtes prêt à lancer votre premier atelier greffage maison à 90 % de réussite !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant la pénombre humide des 48 premières heures et l'interdiction d'enterrer le point de greffe.`,
});
