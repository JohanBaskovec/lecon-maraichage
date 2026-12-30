import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "sola-1",
    title: "1ᵉʳ mars : semis de poivrons et d'aubergines à 19 °C",
    scene:
      "Deux semaines après le semis sur le rebord de fenêtre à 19 °C, vos tomates ont toutes levé en 7 jours, mais aucun poivron ni aucune aubergine ne pointe.",
    options: [
      {
        label: "Monter le substrat à 25–28 °C constants (tapis chauffant ou dessus de box/chaudière) jusqu'à la levée, puis passer immédiatement au frais lumineux (18–20 °C)",
        ok: true,
        feedback:
          "Exact ! Poivron et aubergine exigent 25–28 °C pour déclencher la germination enzymatique ; à 19 °C, les graines peuvent stagner 4 semaines ou pourrir.",
      },
      {
        label: "Jeter tout le plateau : si rien n'est sorti en 10 jours, les graines sont mortes",
        ok: false,
        feedback:
          "Les graines dorment simplement faute de chaleur ! En passant à 26 °C, elles lèveront souvent en 5 à 8 jours.",
      },
    ],
  },
  {
    id: "sola-2",
    title: "Repiquage d'une tomate Cœur de Bœuf greffée",
    scene:
      "Vous venez d'acheter un superbe plant bio greffé sur porte-greffe vigoureux. Vous creusez un grand trou de 25 cm.",
    options: [
      {
        label: "Je maintiens impérativement le point de greffe à 4–5 cm AU-DESSUS du sol et je conduis le pied sur 2 tiges espacées à 65 cm",
        ok: true,
        feedback:
          "Geste d'expert ! Enterrer la greffe ferait raciner le greffon sensible au-dessus du porte-greffe, et la conduite en Y valorise la puissance racinaire sans excès de feuillage.",
      },
      {
        label: "J'enterre la tige 10 cm au-dessus du point de greffe comme une tomate normale",
        ok: false,
        feedback:
          "Dès que le greffon émet ses propres racines dans le sol, il perd toute sa résistance aux maladies telluriques (verticilliose, fusariose, nématodes).",
      },
    ],
  },
  {
    id: "sola-3",
    title: "20 août : vos tomates indéterminées atteignent 2,10 m et fleurissent encore",
    scene:
      "En climat tempéré, 5 beaux bouquets sont déjà chargés de tomates vertes et la tête continue de produire de nouvelles fleurs.",
    options: [
      {
        label: "Je pince (étête) la tige principale deux feuilles au-dessus du dernier bouquet déjà noué pour concentrer les sucres avant octobre",
        ok: true,
        feedback:
          "Parfait ! Les fleurs de fin août n'auront pas assez de chaleur automnale pour mûrir ; étêter accélère le mûrissement et la teneur en sucre des derniers bouquets.",
      },
      {
        label: "Je coupe toutes les feuilles du bas jusqu'au sommet et je laisse la tête pousser jusqu'à 3 m",
        ok: false,
        feedback:
          "Retirer les feuilles supprime les panneaux solaires qui fabriquent les sucres des fruits !",
      },
    ],
  },
  {
    id: "sola-4",
    title: "Prégermination des pommes de terre en mars",
    scene:
      "Vous préparez vos plants bio 5 semaines avant la plantation pour gagner en précocité face au mildiou d'été.",
    options: [
      {
        label: "En une seule couche en clayette, yeux vers le haut, dans une pièce fraîche (10–14 °C) et très lumineuse pour obtenir des germes trapus de 1–2 cm",
        ok: true,
        feedback:
          "Impeccable ! Des germes courts, solides et colorés vert-violet ne cassent pas à la plantation et font gagner 2 à 3 semaines sur la récolte.",
      },
      {
        label: "Dans un sac fermé au chaud dans le noir complet pour obtenir vite des germes blancs de 15 cm",
        ok: false,
        feedback:
          "Les longs germes blancs étiolés s'épuisent et cassent dès qu'on manipule le tubercule.",
      },
    ],
  },
  {
    id: "sola-5",
    title: "Pommes de terre sous paillis épais en parcelle à campagnols",
    scene:
      "Votre jardin abrite déjà des campagnols visibles sur les bordures. Faut-il choisir la culture sous 30 cm de paille ou le buttage classique en sillon ?",
    options: [
      {
        label: "Le buttage classique en sillon (en 2 passages, obscurité garantie) : une litière de 30 cm de paille offre un abri trop favorable aux campagnols et limaces",
        ok: true,
        feedback:
          "Lucidité agronomique ! La culture sous paille est fantastique en sol caillouteux sans rongeurs, mais le buttage reste plus sûr dès que les campagnols sont actifs.",
      },
      {
        label: "Poser les tubercules à même le sol avec seulement 5 cm de paille légère",
        ok: false,
        feedback:
          "5 cm de paille laissent passer la lumière : vos tubercules verdiront (accumulation de glycoalcaloïdes toxiques : α-solanine, α-chaconine) et seront dévorés par les rongeurs !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-solanacees",
  exerciseId: "atelier-solanacees",
  kicker: "Atelier Solanacées • Chapitre 10.1",
  heading: "5 décisions clés sur tomates, poivrons, aubergines & pommes de terre",
  tablistLabel: "Choisir une décision sur les Solanacées",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  passMessage: (s, t) => `Bravo (${s}/${t}) ! Vous pilotez vos Solanacées comme un maraîcher aguerri.`,
  failMessage: (s, t, m) => `${s}/${t} — revoyez la thermique, le greffage et la prégermination pour atteindre ${m}/${t}.`,
  cases: CASES,
});
