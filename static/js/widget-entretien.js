import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "sarcloir-emousse",
    title: "Outil 1 — Le sarcloir oscillant glisse sans couper les herbes",
    scene:
      "Après un mois d'usage en sol gravillonneux, les bords de la lame sont arrondis et demandent beaucoup d'effort pour couper les jeunes pousses.",
    options: [
      {
        label:
          "Limer les deux biseaux (avant et arrière) à 25–30° à la lime plate demi-douce, en poussant dans un seul sens",
        ok: true,
        feedback:
          "Impeccable ! Sur un sarcloir oscillant à double tranchant, quelques passes en poussant à la lime demi-douce redonnent un fil net qui résiste bien aux petits graviers sans détremper l'acier.",
      },
      {
        label: "Passer la lame à la meuleuse électrique jusqu'à ce qu'elle bleuisse",
        ok: false,
        feedback:
          "À éviter ! Si l'acier bleuit, il perd sa trempe, devient mou et s'émousse presque instantanément.",
      },
      {
        label: "Limer un angle ultra-fin de 10° comme un rasoir",
        ok: false,
        feedback:
          "Trop fin pour un outil de terre : le premier gravier va ébrécher et tordre le fil !",
      },
    ],
  },
  {
    id: "manche-gris",
    title: "Outil 2 — Manche en frêne rêche et gris avec petites échardes",
    scene:
      "Votre grelinette a passé l'été au soleil : le bois du manche est devenu terne, sec et commence à accrocher la paume.",
    options: [
      {
        label: "Poncer finement puis frotter au chiffon avec de l'huile de lin",
        ok: true,
        feedback:
          "Exact ! Le ponçage ôte les échardes et l'huile de lin nourrit les fibres du frêne sans créer de vernis glissant.",
      },
      {
        label: "Appliquer deux couches épaisses de vernis marin brillant",
        ok: false,
        feedback:
          "Le vernis s'écaille au soleil et rend le manche glissant avec la transpiration — garanti pour attraper des ampoules !",
      },
      {
        label: "Laisser tremper les manches dans un seau d'eau toute la nuit",
        ok: false,
        feedback:
          "L'eau fait gonfler puis fendre les fibres du bois au séchage. Le bois aime l'huile, jamais le trempage !",
      },
    ],
  },
  {
    id: "transplantoir-boue",
    title: "Outil 3 — Fin de séance : transplantoir et plantoir pleins de terre humide",
    scene:
      "Il est 19 h, vous rangez vos outils dans la cabane après avoir repiqué vos laitues sur une terre fraîche.",
    options: [
      {
        label:
          "Brosser la terre, décaper 2–3 fois dans un seau de sable sec puis essuyer au chiffon d'huile non siccative (camélia ou huile minérale)",
        ok: true,
        feedback:
          "Le réflexe en 20 secondes ! Le sable sec décape la terre sans s'agglomérer, puis l'huile non siccative dépose un film protecteur contre la rouille (on réserve l'huile de lin aux manches en bois).",
      },
      {
        label: "Les ranger tels quels dans l'abri : la terre sèche tombera toute seule demain",
        ok: false,
        feedback:
          "La boue humide garde l'eau plaquée contre l'acier et déclenche la rouille dès la première nuit !",
      },
      {
        label: "Verser de l'huile de lin directement dans le seau de sable pour tout faire en un geste",
        ok: false,
        feedback:
          "Mauvaise idée : en polymérisant à l'air, l'huile de lin finit par figer le sable en bloc dur ! Décapez au sable sec seul, puis essuyez l'acier avec un chiffon d'huile non siccative.",
      },
    ],
  },
  {
    id: "secateur-mildiou",
    title: "Outil 4 — Sécateur utilisé sur des feuilles de tomates tachées de mildiou",
    scene:
      "Vous venez de couper trois feuilles basses suspectes sur un pied de tomate et vous passez au plant voisin parfaitement sain.",
    options: [
      {
        label:
          "Nettoyer la lame à l'eau savonneuse puis bien la sécher (ou eau de Javel diluée aussitôt rincée et huilée — jamais à la flamme !) avant de continuer",
        ok: true,
        feedback:
          "Bravo ! Les sporanges de mildiou étant très sensibles au savon et à la dessiccation, un lavage minutieux suivi d'un séchage complet suffit ici sans détremper l'acier comme le ferait une flamme (en revanche, en cas de suspicion de virus ou de spores fongiques résistantes, il faut impérativement compléter par un trempage à l'eau de Javel diluée à ~0,5–0,6 % de chlore actif, immédiatement rincée puis huilée). Pensez aussi à vous laver les mains !",
      },
      {
        label: "Passer la lame à la flamme d'un briquet puis l'essuyer sur son pantalon",
        ok: false,
        feedback:
          "Double erreur ! La flamme chauffe le fil fin de la lame et fait perdre sa trempe à l'acier (sans inactiver fiablement les spores résistantes en un bref passage), et l'essuyage à sec laisse des agents pathogènes sur le métal !",
      },
      {
        label: "Tremper le sécateur dans de la terre humide",
        ok: false,
        feedback:
          "La terre contient des agents pathogènes telluriques (alternariose, fusariose, bactéries) et abîme le pivot du sécateur : nettoyez toujours soigneusement la lame à l'eau savonneuse suivie d'un séchage complet (sans jamais la passer à la flamme).",
      },
    ],
  },
  {
    id: "chiffon-lin",
    title: "Outil 5 — Chiffon bien imbibé d'huile de lin après entretien des manches",
    scene:
      "Vous venez d'huiler tous vos manches en frêne : que faites-vous du chiffon en coton saturé d'huile de lin ?",
    options: [
      {
        label:
          "L'étendre bien à plat dehors sur un support incombustible jusqu'à séchage complet, ou l'immerger entièrement dans un bocal/bidon métallique hermétique rempli d'eau",
        ok: true,
        feedback:
          "Réflexe sécurité incendie parfait ! L'huile de lin polymérise par oxydation exothermique : étendu en une seule épaisseur dehors la chaleur se dissipe sans risque, et immergé totalement en récipient fermé rempli d'eau il est privé d'oxygène. Attention : un simple rinçage ou chiffon humide mis en tas ne suffit pas (l'huile est hydrophobe et peut s'enflammer en séchant) !",
      },
      {
        label: "Le rouler en boule serrée au fond d'une poubelle fermée dans l'abri en bois",
        ok: false,
        feedback:
          "Danger réel d'auto-inflammation ! En boule, la chaleur d'oxydation de l'huile de lin s'accumule jusqu'à embraser le coton. Étendez-le toujours à plat dehors ou immergez-le totalement dans un récipient métallique fermé rempli d'eau.",
      },
      {
        label: "Le jeter au tas de compost potager",
        ok: false,
        feedback:
          "Un chiffon imbibé d'huile de lin ne va jamais au compost (ni en tas humide) : faites-le polymériser bien à plat dehors sur une pierre ou du métal avant de le jeter, ou immergez-le en boîte métallique fermée remplie d'eau jusqu'à la déchetterie.",
      },
    ],
  },
];

document.addEventListener("DOMContentLoaded", () => {
  mountCaseQuizWidget({
    widgetId: "atelier-entretien",
    exerciseId: "atelier-entretien",
    kicker: "Atelier pratique • Soin des outils manuels",
    heading: "Quel est le bon geste d'atelier ?",
    tablistLabel: "Situations d'entretien",
    tabPrefix: "Outil",
    nextLabel: "Outil suivant →",
    resetLabel: "Recommencer les 5 diagnostics",
    minPassScore: 4,
    passMessage: (s, t) => `Bravo : ${s} / ${t} — vos outils vous remercient !`,
    failMessage: (s, t, m) =>
      `Score : ${s} / ${t} — visez au moins ${m} / ${t} pour valider l'atelier.`,
    cases: CASES,
  });
});
