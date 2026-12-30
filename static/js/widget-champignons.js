import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "myc-1",
    title: "Choisir le bois pour inoculer 8 bûches de shiitaké en février",
    scene:
      "Un voisin vous propose des bûches de pin fraîchement coupées, du chêne abattu il y a 2 ans déjà moussu, et du chêne/charme tout juste abattu il y a 2 semaines avec écorce intacte.",
    options: [
      {
        label: "Prendre les bûches de chêne/charme abattues il y a 2 semaines avec écorce intacte, percer, inoculer et sceller chaque trou à la cire fondue",
        ok: true,
        feedback:
          "Choix parfait ! Bois feuillu sain, frais (2 à 4 semaines maximum) et écorce intacte garantissent une colonisation sans rivaux pendant 5 ans.",
      },
      {
        label: "Prendre le pin frais ou le vieux chêne abattu il y a 2 ans",
        ok: false,
        feedback:
          "Le pin (résineux) bloque le mycélium, et un chêne coupé depuis 2 ans est déjà entièrement colonisé par d'autres champignons sauvages !",
      },
    ],
  },
  {
    id: "myc-2",
    title: "Ensemencer les allées ombragées du potager en strophaire rouge-vin",
    scene:
      "Vos passe-pieds entre les planches de légumes font 40 cm de large et restent frais. Comment monter votre lit ?",
    options: [
      {
        label: "Carton humide au fond + 8 cm de copeaux de feuillus frais arrosés + mycélium émietté + 8–10 cm de copeaux + fine couche de paille",
        ok: true,
        feedback:
          "Exact ! Le carton bloque l'herbe, les copeaux de feuillus nourrissent le mycélium et la fine paille maintient la fraîcheur de surface.",
      },
      {
        label: "Mélanger le mycélium dans du gravier calcaire sec en plein soleil",
        ok: false,
        feedback:
          "Le strophaire a besoin de lignocellulose (bois/paille) et d'humidité constante : dans du gravier sec au soleil, il meurt en 48 h.",
      },
    ],
  },
  {
    id: "myc-3",
    title: "Vos pleurotes en seau font de longues tiges filiformes avec de minuscules chapeaux",
    scene:
      "Le seau placé au fond d'un placard fermé est bien blanc et des pousses sortent des trous, mais les chapeaux restent minuscules sur de longs pieds pâles.",
    options: [
      {
        label: "Sortir le seau dans un appentis frais, lumineux (lumière diffuse) et bien ventilé : les longues tiges signalent un manque d'air frais (excès de CO₂) et de lumière !",
        ok: true,
        feedback:
          "Diagnostic 10/10 ! Le champignon respire de l'O₂ et rejette du CO₂ : dans un placard fermé, il s'étire pour chercher de l'air frais et de la lumière.",
      },
      {
        label: "Fermer encore plus hermétiquement le placard dans le noir complet à 28 °C",
        ok: false,
        feedback:
          "Le confinement et la chaleur aggravent l'asphyxie au CO₂ et favorisent les moisissures vertes !",
      },
    ],
  },
  {
    id: "myc-4",
    title: "Déclencher une nouvelle récolte sur vos bûches de shiitaké après 12 mois",
    scene:
      "Les extrémités des bûches montrent un beau mycélium blanc dense. Rien ne sort encore malgré un automne doux et sec.",
    options: [
      {
        label: "Plonger les bûches 24 h dans une cuve d'eau froide puis les replacer à l'ombre abritée du vent : les shiitakés pointeront sous 7–10 jours",
        ok: true,
        feedback:
          "Geste de mycoculteur ! Le trempage froid réhydrate le bois à cœur et déclenche le signal naturel de fructification.",
      },
      {
        label: "Découper les bûches en rondelles de 2 cm pour « aérer le mycélium »",
        ok: false,
        feedback:
          "Découper la bûche détruit son armure d'écorce et dessèche instantanément le mycélium !",
      },
    ],
  },
  {
    id: "myc-5",
    title: "Valoriser un bloc de paille à pleurotes après sa 3ᵉ volée",
    scene:
      "Votre seau a donné 3 superbes récoltes et ne fructifie presque plus. Que faire du bloc blanc ?",
    options: [
      {
        label: "L'émietter en paillis nutritif directement sur une planche de légumes (ou au compost) : c'est un festin d'humus prédigéré pour les vers de terre !",
        ok: true,
        feedback:
          "Boucle parfaite ! La mycoculture boucle le cycle carbone-humus du jardin en transformant la paille en sol vivant ultra-fertile.",
      },
      {
        label: "Le brûler dans un incinérateur pour éviter qu'il ne « contamine » les carottes",
        ok: false,
        feedback:
          "Le pleurote est un saprotrophe (il ne mange que du végétal mort) : il n'attaque jamais les plantes vivantes et enrichit formidablement le sol !",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-champignons",
  exerciseId: "atelier-champignons",
  kicker: "Atelier mycoculture • Chapitre 18.2",
  heading: "Réussir strophaires, pleurotes et shiitakés au potager",
  tablistLabel: "Choisir un cas de mycoculture",
  tabPrefix: "Cas",
  nextLabel: "Cas suivant →",
  resetLabel: "Recommencer les 5 cas",
  minPassScore: 4,
  cases: CASES,
  passMessage: (score, total) =>
    `${score}/${total} : vos allées de copeaux et vos bûches ombragées vont produire champignons et humus forestier !`,
  failMessage: (score, total, min) =>
    `${score}/${total} — visez ${min}/${total} en révisant le choix des feuillus sains, l'aération des pleurotes et le bain froid des shiitakés.`,
});
