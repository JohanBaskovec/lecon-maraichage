import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "low-1",
    title: "Construire une chambre froide maison de 2 × 2 m pour vos paniers hebdomadaires",
    scene:
      "Vous installez votre caisson isolé dans un appentis sur dalle béton. Comment éviter qu'elle ne consomme trop d'électricité ?",
    options: [
      {
        label: "Isoler les 6 faces (y compris le sol !), poser un pare-vapeur côté chaud/extérieur + joint étanche et rideau à lanières, placer l'unité extérieure à l'ombre ventilée et réguler à 4 °C avec double sonde antigivre",
        ok: true,
        feedback:
          "Installation modèle ! Une chambre froide bien étanche (R ≥ 4,5 m²·K/W + pare-vapeur extérieur contre la condensation dans l'isolant) de 8 m³ ne consomme souvent que 1 à 2 kWh par jour en plein été.",
      },
      {
        label: "Poser 3 cm d'isolant seulement sur les murs, laisser le béton nu au sol et mettre l'unité extérieure en plein soleil au Sud",
        ok: false,
        feedback:
          "Les ponts thermiques du sol et la surchauffe du condenseur au soleil vont tripler la consommation et faire surchauffer le compresseur !",
      },
    ],
  },
  {
    id: "low-2",
    title: "Trier vos récoltes du vendredi avant le marché du samedi matin",
    scene:
      "Vous rentrez des caisses de laitues, carottes en bottes, radis, tomates mûres, basilic frais et courges butternut.",
    options: [
      {
        label: "Mettre laitues essorées, carottes et radis en bacs fermés (90 % HR) dans la chambre froide à 4 °C, et garder tomates, basilic et courges au cellier frais ventilé à 13–15 °C",
        ok: true,
        feedback:
          "Parfait ! Les bacs fermés/doublés compensent la déshumidification du climatiseur (65–80 % HR en salle) pour garder feuilles et racines croquantes, sans noircir le basilic ni casser les arômes des tomates !",
      },
      {
        label: "Tout ranger ensemble dans la chambre froide à 2 °C toute la nuit",
        ok: false,
        feedback:
          "À 2 °C, le basilic noircit en 6 heures et les tomates perdent définitivement leurs arômes volatils !",
      },
    ],
  },
  {
    id: "low-3",
    title: "Concevoir votre table de lavage pour 10 ans sans mal de dos",
    scene:
      "Vous mesurez 1,78 m et préparez 15 kg de légumes racines et feuilles chaque semaine.",
    options: [
      {
        label: "Plateau à claire-voie (mélèze/douglas ou grille inox) réglé vers 90 cm de haut (hauteur des poignets), sous un auvent à l'ombre, avec récupération de l'eau terreuse vers décantation",
        ok: true,
        feedback:
          "Ergonomie 10/10 ! Le dos reste droit, la boue s'évacue immédiatement à travers la grille et les feuilles restent fraîches à l'ombre.",
      },
      {
        label: "Une table basse de 60 cm en plein soleil avec plateau plein en contreplaqué",
        ok: false,
        feedback:
          "Dos cassé garanti, eau boueuse qui stagne sur le plateau plein et salades qui fanent en 10 minutes au soleil !",
      },
    ],
  },
  {
    id: "low-4",
    title: "Aérer une chenille maraîchère un matin ensoleillé de mai (28 °C prévus)",
    scene:
      "À 9 h 30, il fait déjà 30 °C sous votre chenille maraîchère de 15 m où poussent tomates et laitues.",
    options: [
      {
        label: "Relever la bâche latérale des deux côtés entre les cordes de maintien dès 9 h et ouvrir les pignons pour créer un flux d'air doux",
        ok: true,
        feedback:
          "Exact ! C'est tout l'avantage de la bâche non enterrée sur cordes : en 2 minutes, la chenille devient un simple toit parapluie parfaitement ventilé.",
      },
      {
        label: "Attendre 14 h pour ouvrir un tout petit coin de porte de 30 cm",
        ok: false,
        feedback:
          "À 14 h sous une bâche fermée, la température grimpe à 48 °C : les laitues montent en graine et les fleurs de tomates avortent !",
      },
    ],
  },
  {
    id: "low-5",
    title: "Conserver 80 kg de racines d'hiver au jardin familial sans consommer 1 watt",
    scene:
      "Vous n'avez pas d'électricité au jardin, mais vous voulez garder carottes, betteraves et céleris-raves d'octobre à mars.",
    options: [
      {
        label: "Enterrer un grand fût alimentaire ou aménager un silo/caveau enterré à l'ombre côté Nord avec couvercle isolé (paille/liège) et grille anti-rongeurs",
        ok: true,
        feedback:
          "Génie low-tech ! La terre profonde tamponne naturellement le gel et maintient 8–10 °C et une bonne humidité gratuitement tout l'hiver.",
      },
      {
        label: "Entreposer toutes les racines en cagettes dans un grenier sec sous les tuiles",
        ok: false,
        feedback:
          "Un grenier passe de +20 °C à −5 °C avec un air très sec : les racines flétrissent puis gèlent au premier coup de froid.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-lowtech",
  exerciseId: "atelier-lowtech",
  kicker: "Atelier low-tech • Chapitre 23.1",
  heading: "Concevoir abris, poste de lavage et chambre froide économes",
  tablistLabel: "Choisir une infrastructure",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : vous savez bâtir des infrastructures durables, sobres et ergonomiques pour une fraction du prix professionnel !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant l'isolation des 6 faces, la sonde antigivre et la zone à 13 °C pour tomates/courges.`,
});
