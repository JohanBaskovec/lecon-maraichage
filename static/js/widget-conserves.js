import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "con-1",
    title: "Conserver 8 kg de haricots verts sans autoclave sous pression",
    scene:
      "Vous ne possédez qu'un grand faitout bain-marie (100 °C) et un congélateur. Quelle est la méthode 100 % sûre et savoureuse ?",
    options: [
      {
        label: "Blanchir les haricots 3 min à l'eau bouillante, les plonger aussitôt dans l'eau glacée, bien sécher sur torchon et congeler à plat (ou les cuire 10 min contre la phasine puis les lactofermenter en saumure à 4–5 % avec un inoculant cru)",
        ok: true,
        feedback:
          "Sécurité 100 % et croquant vert émeraude garanti toute l'année ! Jamais de haricots verts (pH 5,6) au simple bain-marie à 100 °C.",
      },
      {
        label: "Les mettre en bocaux à l'eau salée et faire bouillir 45 min au bain-marie à 100 °C",
        ok: false,
        feedback:
          "Dangereux ! À pH 5,6 (peu acide), 100 °C ne détruit pas les spores de Clostridium botulinum : il faut impérativement un autoclave à 116–121 °C pour appertiser des haricots verts !",
      },
    ],
  },
  {
    id: "con-2",
    title: "Faire 20 bocaux de coulis de tomates anciennes douces au bain-marie",
    scene:
      "Vos tomates Cœur de Bœuf et Ananas sont ultra-mûres et très douces. Vous stérilisez au bain-marie bouillant à 100 °C.",
    options: [
      {
        label: "Ajouter 1 c. à soupe de jus de citron du commerce (acidité standardisée 5 %) ou 1/4 c. à café d'acide citrique par bocal de 500 mL pour garantir pH < 4,3, puis stériliser 40 min à 100 °C",
        ok: true,
        feedback:
          "Réflexe de professionnel ! Certaines tomates anciennes très mûres frôlent pH 4,7 : le jus de citron du commerce standardisé à 5 % (ou l'acide citrique) garantit la zone acide sûre (< 4,6), contrairement au citron frais d'acidité variable !",
      },
      {
        label: "Mélanger 50 % d'oignons, d'aubergines et d'huile d'olive sans acidifier et ne chauffer qu'à 75 °C",
        ok: false,
        feedback:
          "Ajouter des légumes peu acides (aubergines, oignons) remonte fortement le pH au-dessus de 4,6 ; de plus, aucun barème domestique n'est validé à l'autoclave (pressure canner) pour les aubergines ni les préparations à l'huile d'olive : ce mélange doit être congelé !",
      },
    ],
  },
  {
    id: "con-3",
    title: "Sécher un gros bouquet de menthe, thym et basilic au séchoir",
    scene:
      "Vous réglez votre déshydrateur (ou séchoir solaire) pour garder un parfum intense tout l'hiver.",
    options: [
      {
        label: "Sécher à l'ombre très ventilée entre 32 et 38 °C jusqu'à ce que les feuilles s'effritent, puis conserver entières en bocal sombre hermétique",
        ok: true,
        feedback:
          "Parfait ! Sous 38 °C à l'abri des UV, les huiles essentielles volatiles restent intactes et les feuilles gardent leur belle couleur verte.",
      },
      {
        label: "Les passer 2 heures au four à 95 °C en plein soleil derrière une vitre",
        ok: false,
        feedback:
          "À 95 °C, toutes les huiles aromatiques s'évaporent et vos herbes ressortent brunes au goût de foin sec !",
      },
    ],
  },
  {
    id: "con-4",
    title: "Préparer des pickles croquants de radis, concombres et chou-fleur",
    scene:
      "Vous voulez des pickles 100 % sûrs et bien croquants à offrir ou déguster cet hiver.",
    options: [
      {
        label: "Utiliser au moins 50 % de vinaigre à ≥ 5 % d'acidité + 50 % d'eau + sel/épices (pH final ≈ 3,5), puis conserver au réfrigérateur ou traiter 10–15 min au bain-marie à 100 °C (ou pasteurisation douce 30 min strictement à 82–85 °C pour les cornichons/concombres)",
        ok: true,
        feedback:
          "Recette infaillible ! Le pH acide (< 4,0) verrouille toute sécurité sanitaire ; traiter 10–15 min au bain-marie à 100 °C (ou pasteurisation douce 30 min strictement à 82–85 °C pour les cornichons/concombres) garantit la conservation et préserve le croquant.",
      },
      {
        label: "Mettre 10 % de vinaigre seulement dans 90 % d'eau froide et stocker 1 an au placard chaud",
        ok: false,
        feedback:
          "Trop dilué ! Un mélange à 10 % de vinaigre ne descend pas assez le pH et finit par moisir ou présenter un risque sanitaire au placard.",
      },
    ],
  },
  {
    id: "con-5",
    title: "En janvier, un bocal de ratatouille maison n'a pas fait « plop » à l'ouverture",
    scene:
      "Le caoutchouc se détache sans résistance et de fines bulles perlent sur le bord, mais l'odeur semble presque normale.",
    options: [
      {
        label: "Ne PAS goûter ni vider à l'évier ! Avec des gants, refermer le bocal et le jeter entier en double sac fermé aux ordures ménagères (hors de portée des animaux/enfants), puis désinfecter la surface à l'eau de Javel diluée",
        ok: true,
        feedback:
          "Sécurité irréprochable ! En cas de vide rompu ou de couvercle bombé sur conserve peu acide, on ne goûte JAMAIS et on ne rince jamais le contenu cru dans l'évier (risque d'éclaboussure de toxine botulique : on jette le bocal entier fermé en double sac, ou on le détoxifie 30 min en immersion bouillante avant de le manipuler).",
      },
      {
        label: "Goûter une petite cuillère froide pour voir si c'est aigre avant de décider",
        ok: false,
        feedback:
          "Ne jamais goûter une conserve suspecte ! La toxine botulique est inodore et insipide : une demi-cuillère suffit à provoquer une intoxication grave.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-conserves",
  exerciseId: "atelier-conserves",
  kicker: "Atelier conservation sûre • Chapitre 23.3",
  heading: "Choisir la bonne technique et sécuriser vos conserves maison",
  tablistLabel: "Choisir une situation de conservation",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : vous maîtrisez la règle vitale du pH 4,6, le séchage solaire, le blanchiment et les pickles !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant le seuil du pH 4,6 (autoclave ou bain-marie) et le réflexe face à un bocal suspect.`,
});
