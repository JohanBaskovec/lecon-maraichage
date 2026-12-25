import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "bio-1",
    title: "Oïdium naissant (poudre blanche) sur vos courgettes fin juillet",
    scene:
      "Quelques taches poudreuses blanches apparaissent sur les vieilles feuilles de courgettes. Il fait 31 °C à midi et 19 °C le soir.",
    options: [
      {
        label: "Retirer les 2–3 feuilles les plus atteintes, puis pulvériser le soir à la fraîche (< 22 °C) 4 g/L de bicarbonate de potassium + 2 mL/L de savon noir mouillant",
        ok: true,
        feedback:
          "Impeccable ! Le bicarbonate de potassium relève le pH en surface et stoppe l'oïdium sans saliniser le sol ni brûler les feuilles (grâce à la fraîcheur du soir).",
      },
      {
        label: "Pulvériser du soufre mouillable à 14 h sous 31 °C en plein soleil",
        ok: false,
        feedback:
          "Au-dessus de 25–28 °C, le soufre brûle violemment le feuillage des courgettes et les détruit plus vite que l'oïdium !",
      },
    ],
  },
  {
    id: "bio-2",
    title: "Une colonie de pucerons noirs sur fèves… avec 12 larves de coccinelles dedans !",
    scene:
      "Vous observez un foyer de pucerons noirs à la cime des fèves, mais de nombreuses larves gris-orangé de coccinelles et de petites larves de syrphes sont déjà en train de festoyer.",
    options: [
      {
        label: "Ne RIEN pulvériser (même pas de savon noir !) : pincer juste l'extrémité très infestée si besoin et laisser les auxiliaires nettoyer tout en 5–7 jours",
        ok: true,
        feedback:
          "Réflexe d'agroécologue ! Une seule larve de coccinelle dévore 50 à 100 pucerons par jour : pulvériser du savon noir ou du pyrèthre tuerait vos alliés !",
      },
      {
        label: "Traiter tout le rang au pyrèthre naturel + savon noir pour éradiquer jusqu'au dernier puceron",
        ok: false,
        feedback:
          "Le pyrèthre est un insecticide à large spectre qui décime vos coccinelles, syrphes et abeilles — et les pucerons reviennent deux fois plus vite ensuite !",
      },
    ],
  },
  {
    id: "bio-3",
    title: "Jeunes chenilles vertes de piéride qui criblent vos choux non protégés",
    scene:
      "Vous n'avez pas posé de filet et des dizaines de petites chenilles de 6 mm commencent à perforer les feuilles de brocolis.",
    options: [
      {
        label: "Ramasser les grappes d'œufs jaunes sous les feuilles et appliquer le soir au coucher du soleil du Bacillus thuringiensis (Btk) sous le feuillage",
        ok: true,
        feedback:
          "Ciblage chirurgical ! Le Btk appliqué le soir (hors UV) élimine les jeunes chenilles par ingestion tout en respectant à 100 % abeilles, oiseaux et coccinelles.",
      },
      {
        label: "Pulvériser de la bouillie bordelaise (cuivre) en plein midi sur les chenilles",
        ok: false,
        feedback:
          "Le cuivre est un fongicide (et un métal lourd persistant), absolument inefficace contre les insectes et chenilles !",
      },
    ],
  },
  {
    id: "bio-4",
    title: "Protéger vos semis de radis et jeunes choux des altises (puces sauteuses)",
    scene:
      "Chaque printemps, des centaines de minuscules coléoptères noirs criblent vos jeunes feuilles de petits trous ronds dès la levée.",
    options: [
      {
        label: "Poser un filet anti-insectes maille très fine 0,4–0,6 mm sur arceaux dès le jour du semis (bords lestés tout autour) et garder le sol frais par bassinage léger",
        ok: true,
        feedback:
          "Efficacité proche de 100 % ! La maille très fine 0,4–0,6 mm bloque physiquement l'altise (une maille 0,8 mm laisse passer les petites altises !) et la fraîcheur du sol la fait fuir naturellement.",
      },
      {
        label: "Attendre que les feuilles soient criblées puis planter un fil de cuivre dans les tiges",
        ok: false,
        feedback:
          "Le fil de cuivre dans la tige est un pur mythe inefficace, et attendre les dégâts laisse l'altise détruire les cotylédons en 48 h !",
      },
    ],
  },
  {
    id: "bio-5",
    title: "Utiliser le purin d'ortie sans affaiblir vos tomates en juillet",
    scene:
      "Vos tomates sont déjà très vigoureuses avec un feuillage vert foncé exubérant et de beaux bouquets en formation. Faut-il leur donner encore du purin d'ortie ?",
    options: [
      {
        label: "Non ! Réserver le purin d'ortie (riche en azote) au démarrage printanier et aux légumes feuilles/choux ; sur tomates déjà vigoureuses, privilégier le purin de consoude (potasse) ou rien",
        ok: true,
        feedback:
          "Parfait ! Un excès d'azote en plein été fait pousser des feuilles tendres gorgées d'eau qui attirent pucerons et mildiou au détriment des fruits.",
      },
      {
        label: "Arroser les tomates au purin d'ortie pur chaque semaine jusqu'en septembre",
        ok: false,
        feedback:
          "Le purin d'ortie pur brûle tissus et racines par sa forte concentration en acides organiques et sels minéraux, et des apports azotés répétés fragilisent les tomates face aux maladies et pucerons !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-pnpp",
  exerciseId: "atelier-pnpp",
  kicker: "Atelier biocontrôle & PNPP • Chapitre 18.3",
  heading: "Choisir le bon levier biologique prouvé face aux ravageurs",
  tablistLabel: "Choisir un scénario de biocontrôle",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : vous maîtrisez le biocontrôle fondé sur les preuves, sans chimie ni mythes !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant le créneau du soir pour le Btk, le respect des auxiliaires et les dangers cachés du cuivre/soufre.`,
});
