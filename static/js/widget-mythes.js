import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "myt-1",
    title: "« Il ne faut jamais semer ses carottes un jour fleur du calendrier lunaire ! »",
    scene:
      "Votre terre est enfin ressuyée, douce (16 °C), et une petite pluie fine est annoncée demain… mais le calendrier lunaire indique un « jour fleur ».",
    options: [
      {
        label: "Mythe : je sème aujourd'hui ! Température du sol, terre ressuyée et pluie douce écrasent tout effet lunaire non démontré",
        ok: true,
        feedback:
          "Exact ! Les essais comparatifs contrôlés ne montrent aucune différence statistique reproductible liée à la Lune ; rater une fenêtre météo idéale coûte bien plus cher.",
      },
      {
        label: "Science prouvée : j'attends 10 jours même si une semaine d'orages détrempe la planche entre-temps",
        ok: false,
        feedback:
          "Attendre un « jour racine » au prix d'un sol collant ou trop sec est le meilleur moyen de rater la levée.",
      },
    ],
  },
  {
    id: "myt-2",
    title: "« Le marc de café pur sur le semis protège des limaces et stimule les jeunes pousses »",
    scene:
      "Vous récupérez 2 kg de marc de café au bureau et hésitez entre le répandre en couche épaisse sur votre sillon de radis ou le mettre au compost.",
    options: [
      {
        label: "Mythe : la caféine freine la germination (allélopathie) et les limaces passent dessus dès la pluie — direction le compost !",
        ok: true,
        feedback:
          "Bravo ! Dans le tas de compost, le marc de café (C/N ≈ 20) devient un excellent matériau azoté digéré sans danger par les micro-organismes.",
      },
      {
        label: "Science prouvée : j'en mets 3 cm purs directement sur mes graines de carottes et radis",
        ok: false,
        feedback:
          "En couche épaisse directe, le marc frais croûte, retient mal l'eau une fois sec et inhibe la germination de nombreuses graines.",
      },
    ],
  },
  {
    id: "myt-3",
    title: "« Le purin de consoude dilué à 10 % est un engrais potassique concentré qui suffit aux tomates »",
    scene:
      "Un voisin vous propose un arrosoir d'extrait fermenté de consoude bien brassé (sans odeur d'égout), dilué à 10 % (1 L d'extrait + 9 L d'eau), pour remplacer tout apport au pied de vos tomates.",
    options: [
      {
        label: "Plutôt faux (très nuancé) : les feuilles en paillis sont riches en potassium, mais dilué à 10 % l'extrait n'apporte que des traces (~0,05–0,10 g K⁺/L) — coup de pouce doux au ratio K/N élevé, pas un vrai engrais",
        ok: true,
        feedback:
          "Juste ! Ce n'est ni de la magie ni du vent : à 10 %, l'extrait apporte des traces de K⁺ et un effet biostimulant doux, tandis que le vrai apport potassique vient du sol vivant, du compost mûr ou d'un paillis de feuilles de consoude.",
      },
      {
        label: "Mythe total : les feuilles de consoude ne contiennent aucun potassium et l'extrait bien fermenté tue les tomates",
        ok: false,
        feedback:
          "Au contraire, les feuilles de consoude sont naturellement riches en potassium (~5–6 % de la matière sèche en paillis), même si l'extrait liquide dilué à 10 % reste très faiblement dosé ; seule une fermentation anaérobie putride (odeur d'œuf pourri) est phytotoxique.",
      },
    ],
  },
  {
    id: "myt-4",
    title: "« Des coquilles d'œufs broyées au pied des tomates guérissent le cul noir en 48 h »",
    scene:
      "Vos premières tomates ont une tache noire sèche au bout du fruit. On vous conseille d'enterrer des coquilles d'œufs pour apporter du calcium.",
    options: [
      {
        label: "Mythe : le carbonate de calcium des coquilles met des années à se dissoudre — le cul noir vient d'un arrosage irrégulier",
        ok: true,
        feedback:
          "Parfait ! Le sol contient presque toujours déjà assez de calcium : c'est la régularité de l'eau (paillis + arrosage constant) qui débloque son transport par la sève.",
      },
      {
        label: "Science prouvée : les coquilles se dissolvent instantanément et réparent même les tomates déjà noircies",
        ok: false,
        feedback:
          "La coquille d'œuf est quasiment insoluble à court terme dans un sol neutre, et une nécrose apicale existante ne disparaît jamais — on sauve les bouquets suivants en régularisant l'eau.",
      },
    ],
  },
  {
    id: "myt-5",
    title: "« Les hautes buttes de 70 cm éliminent tout besoin d'arrosage en climat sec »",
    scene:
      "Vous créez votre potager en sol limono-sableux avec des étés chauds et secs. Faut-il monter de hautes buttes ou des planches plates paillées ?",
    options: [
      {
        label: "Mythe : une haute butte augmente la surface exposée au vent et au soleil et sèche plus vite — la planche plate paillée gagne !",
        ok: true,
        feedback:
          "Physique implacable : sauf terrain argileux inondable en hiver (où une légère butte de 15 cm draine), les planches plates paillées économisent bien plus d'eau.",
      },
      {
        label: "Science prouvée : plus une butte est haute et pentue, plus elle reste humide sous la canicule",
        ok: false,
        feedback:
          "Les flancs pentus perdent l'eau par évaporation et ruissellement : beaucoup de jardiniers en climat sec rasent leurs hautes buttes après deux étés.",
      },
    ],
  },
  {
    id: "myt-6",
    title: "« Pour savoir si une astuce marche chez moi, je laisse toujours une demi-planche témoin »",
    scene:
      "Vous avez envie de tester un nouveau paillis de feuilles broyées par rapport à la paille habituelle sur vos haricots.",
    options: [
      {
        label: "Science pure ! Comparer deux moitiés côte à côte la même année neutralise la météo et donne une réponse fiable",
        ok: true,
        feedback:
          "C'est la base de toute agronomie rigoureuse ! Sans témoin simultané, on attribue trop souvent à une « recette » ce qui venait simplement d'un printemps plus doux.",
      },
      {
        label: "Inutile : si ça marche bien cette année sur tout le jardin, c'est forcément grâce au nouveau paillis",
        ok: false,
        feedback:
          "Sans témoin, impossible de séparer l'effet du paillis de celui de la météo, de la variété ou du compost de l'année.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-mythes",
  exerciseId: "atelier-mythes",
  kicker: "Atelier esprit critique • Chapitre 15.1",
  heading: "6 affirmations de jardinage : Science ou Mythe ?",
  tablistLabel: "Choisir une affirmation",
  tabPrefix: "Cas",
  nextLabel: "Affirmation suivante →",
  resetLabel: "Recommencer les 6 cas",
  minPassScore: 5,
  passMessage: "Bravo ! Vous avez l'œil scientifique pour démêler l'agronomie réelle du folklore.",
  failMessage: "Relisez les explications scientifiques et retentez pour décrocher au moins 5/6 !",
  cases: CASES,
});
