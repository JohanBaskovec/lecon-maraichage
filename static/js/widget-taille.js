import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "roma",
    title: "Cas 1 — Vos pieds de tomates « Roma » (port déterminé) font plein de pousses latérales",
    scene:
      "Fin juin, vos tomates Roma buissonnantes émettent de nombreuses tiges latérales déjà couvertes de boutons floraux.",
    options: [
      {
        label: "Ne pas supprimer leurs gourmands et soutenir simplement le buisson avec un tuteur court ou une cage",
        ok: true,
        feedback:
          "Exact ! Sur une variété à port déterminé, la tige principale s'arrête tôt : les gourmands portent la majeure partie des fleurs et des fruits.",
      },
      {
        label: "Supprimer tous les gourmands au sécateur pour ne garder qu'une seule tige droite de 1,80 m",
        ok: false,
        feedback:
          "Attention : sur une tomate déterminée, tailler sur une tige supprime jusqu'aux trois quarts de votre récolte de la saison !",
      },
      {
        label: "Couper immédiatement le sommet de la tige principale afin de stopper la floraison",
        ok: false,
        feedback:
          "Étêter en juin une tomate déjà déterminée la bloque complètement avant même qu'elle n'ait produit ses bouquets.",
      },
    ],
  },
  {
    id: "pdt",
    title: "Cas 2 — Des pommes de terre affleurent à la surface et commencent à verdir",
    scene:
      "Après un gros orage de juin, la terre s'est tassée autour de vos pieds de pommes de terre et deux tubercules dépassent au soleil.",
    options: [
      {
        label: "Les recouvrir aussitôt d'une bonne butte de terre meuble et de paillis opaque (et écarter tout tubercule déjà vert)",
        ok: true,
        feedback:
          "Parfait ! La lumière déclenche parallèlement le verdissement (chlorophylle) et l'accumulation de glycoalcaloïdes toxiques (α-solanine, α-chaconine), thermostables à la cuisson. Le buttage protège tous les tubercules suivants.",
      },
      {
        label: "Les laisser au soleil pour qu'ils mûrissent plus vite et prennent une peau plus épaisse",
        ok: false,
        feedback:
          "Surtout pas : une pomme de terre qui verdit au soleil devient impropre à la consommation (les glycoalcaloïdes résistent à la cuisson).",
      },
      {
        label: "Arracher immédiatement tout le rang même si les plants sont encore en pleine floraison",
        ok: false,
        feedback:
          "Inutile de sacrifier toute la culture : il suffit de rebutter généreusement et de ne pas manger les tubercules déjà verdis.",
      },
    ],
  },
  {
    id: "attache",
    title: "Cas 3 — Comment attacher une tomate Cœur de Bœuf au piquet en châtaignier ?",
    scene:
      "Votre pied de tomate atteint déjà 70 cm et les premiers bouquets de fruits commencent à peser sur la tige principale.",
    options: [
      {
        label: "Croiser la ficelle de jute en « 8 » entre la tige et le piquet en laissant deux doigts de jeu",
        ok: true,
        feedback:
          "Juste ! Le nœud en « 8 » évite que la tige ne frotte contre le bois et laisse l'espace nécessaire pour qu'elle grossisse sans s'étrangler.",
      },
      {
        label: "Serrer la tige fermement contre le bois avec du fil de fer fin pour qu'elle ne bouge plus au vent",
        ok: false,
        feedback:
          "Le fil de fer fin serré cisaille la tige en quelques semaines dès qu'elle s'épaissit, coupant la circulation de la sève.",
      },
      {
        label: "Attacher uniquement le sommet tendre de la plante pour qu'elle pende librement vers le bas",
        ok: false,
        feedback:
          "L'apex est la partie la plus fragile : on place toujours les attaches sous une feuille solide ou sous un bouquet, tous les 30 cm.",
      },
    ],
  },
  {
    id: "gravitaire",
    title: "Cas 4 — Votre goutte-à-goutte branché sur la cuve d'eau de pluie ne coule presque pas",
    scene:
      "Vous avez installé une cuve de 500 L posée à même le sol et raccordé des goutteurs autorégulants prévus pour le robinet du jardin.",
    options: [
      {
        label: "Surélever la cuve de 60 à 100 cm et utiliser un kit basse pression (gravitaire) avec un filtre à tamis",
        ok: true,
        feedback:
          "Exact ! Une cuve surélevée donne 0,06–0,1 bar : il faut impérativement des goutteurs gravitaires basse pression et un petit filtre en sortie.",
      },
      {
        label: "Remplir la cuve avec de l'eau chaude pour fluidifier le débit dans les goutteurs",
        ok: false,
        feedback:
          "Le problème n'est pas la température mais la pression : les goutteurs autorégulants exigent souvent 1 bar minimum pour s'ouvrir.",
      },
      {
        label: "Percer de gros trous au couteau dans le tuyau principal pour que toute la cuve se vide en 5 minutes",
        ok: false,
        feedback:
          "Le début de la ligne serait noyé tandis que le fond de la planche resterait sec : un goutte-à-goutte basse pression répartit l'eau uniformément.",
      },
    ],
  },
  {
    id: "feuilles",
    title: "Cas 5 — Mi-juillet, vos tomates indéterminées ont un feuillage très dense",
    scene:
      "Quelques feuilles tout en bas touchent la paille humide, tandis que les belles grappes de tomates vertes sont bien abritées sous les feuilles du milieu.",
    options: [
      {
        label: "Retirer uniquement les feuilles basses (25–30 cm) par matinée sèche et conserver celles autour des grappes",
        ok: true,
        feedback:
          "Bravo ! Dégager le bas coupe les éclaboussures de sol (alternariose, septoriose) et améliore la ventilation contre le mildiou, tandis que les feuilles autour des grappes fabriquent les sucres et protègent du soleil.",
      },
      {
        label: "Effeuiller entièrement les trois quarts du pied pour exposer tous les fruits en plein soleil",
        ok: false,
        feedback:
          "Sans feuilles, plus de photosynthèse (fruits fades) et risque immédiat d'échaudure (brûlures blanches) sur la peau des tomates.",
      },
      {
        label: "Couper toutes les feuilles un soir d'orage pour profiter de la fraîcheur de la pluie",
        ok: false,
        feedback:
          "Tailler par temps humide ouvre des plaies fraîches juste au moment où les spores de mildiou germent : on taille toujours par temps sec.",
      },
    ],
  },
];

document.addEventListener("DOMContentLoaded", () => {
  mountCaseQuizWidget({
    widgetId: "atelier-taille",
    exerciseId: "atelier-taille",
    kicker: "Atelier pratique • Entretien d'été & irrigation",
    heading: "Quel geste d'entretien choisir ?",
    tablistLabel: "Situations d'entretien d'été",
    tabPrefix: "Cas",
    nextLabel: "Cas suivant →",
    resetLabel: "Recommencer les 5 cas",
    minPassScore: 4,
    passMessage: (s, t) => `Bravo : ${s} / ${t} — vos gestes d'été sont sûrs et économes !`,
    failMessage: (s, t, m) => `Score : ${s} / ${t} — visez au moins ${m} / ${t} pour valider l'atelier.`,
    cases: CASES,
  });
});
