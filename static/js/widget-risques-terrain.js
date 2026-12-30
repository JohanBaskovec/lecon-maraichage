import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "tique-mollet",
    title: "Cas 1 — Tique accrochée derrière le genou après un débroussaillage",
    scene:
      "Le soir sous la douche, vous repérez une petite tique brune solidement fixée dans le pli du genou.",
    options: [
      {
        label:
          "La retirer sans attendre avec un crochet tire-tique en tournant doucement sans pincer l'abdomen ni mettre de produit, désinfecter, noter la date et surveiller la peau 30 jours",
        ok: true,
        feedback:
          "Exact ! Le retrait rapide par rotation douce évite la régurgitation bactérienne (Borrelia / Lyme). Si un anneau rouge qui s'agrandit (érythème migrant) apparaît dans les 3 à 30 jours, consultez aussitôt un médecin.",
      },
      {
        label: "L'imbiber d'éther ou d'huile d'olive pour l'étouffer avant de l'écraser à la pince à épiler",
        ok: false,
        feedback:
          "Mauvais réflexe ! L'éther, l'huile, l'alcool ou la compression font régurgiter le contenu salivaire et intestinal de la tique directement dans la plaie, augmentant nettement le risque de maladie de Lyme.",
      },
      {
        label: "Attendre 48 h qu'elle se gorge et tombe d'elle-même pour ne pas casser le rostre",
        ok: false,
        feedback:
          "À éviter absolument : le risque de transmission bactérienne grimpe fortement après 12 à 24 h de fixation ! Retirez-la le plus vite possible au tire-tique.",
      },
    ],
  },
  {
    id: "clou-fumier",
    title: "Cas 2 — Coupure profonde à la main en manipulant du fumier de cheval",
    scene:
      "Un fil de fer rouillé caché dans une botte de fumier vous entaille profondément la paume. Votre dernier rappel vaccinal DTP date d'il y a 24 ans.",
    options: [
      {
        label:
          "Laver abondamment à l'eau et au savon, désinfecter à la chlorhexidine et consulter un médecin dès aujourd'hui pour vérifier le statut tétanos (rappel / sérovaccination)",
        ok: true,
        feedback:
          "Parfait ! Les spores de Clostridium tetani abondent dans la terre et les fumiers d'herbivores (indépendamment de la rouille). Un rappel DTP est recommandé à 25, 45, 65 ans puis tous les 10 ans : après 24 ans sur une plaie souillée, un avis médical rapide s'impose.",
      },
      {
        label: "Rincer rapidement au jet du jardin : si le fil n'était pas rouillé, il n'y aurait aucun risque",
        ok: false,
        feedback:
          "Mythe dangereux ! Le tétanos ne vient pas de la rouille mais des spores présentes dans la terre et le fumier. Un lavage soigneux au savon + vérification médicale de votre rappel DTP sont indispensables.",
      },
      {
        label: "Mettre de l'argile verte sèche sur la plaie profonde pour absorber les toxines",
        ok: false,
        feedback:
          "Jamais d'argile ni de terre sur une plaie profonde ! Cela prive encore plus la plaie d'oxygène et crée les conditions anaérobies idéales pour la germination des spores tétaniques.",
      },
    ],
  },
  {
    id: "grange-campagnols",
    title: "Cas 3 — Nettoyage d'une vieille grange remplie de crottes de rongeurs",
    scene:
      "Vous ouvrez un cabanon à bois resté fermé tout l'hiver : le sol poussiéreux est couvert de déjections sèches de campagnols/souris.",
    options: [
      {
        label:
          "Ouvrir grand et aérer 30 min, porter un masque FFP2/FFP3 et des gants, humidifier copieusement (eau + un peu de Javel diluée) puis nettoyer à la serpillière humide",
        ok: true,
        feedback:
          "Réflexe anti-hantavirus exemplaire ! Humidifier empêche les aérosols viraux de voler dans l'air, et le masque FFP2 protège vos poumons.",
      },
      {
        label: "Donner un coup de balai sec rapide en retenant sa respiration",
        ok: false,
        feedback:
          "Interdit ! Le balayage à sec soulève un nuage de poussières contaminées par l'hantavirus (Puumala) qui reste en suspension dans l'air et peut provoquer une infection rénale/pulmonaire sévère.",
      },
      {
        label: "Passer un aspirateur ménager classique fenêtres fermées",
        ok: false,
        feedback:
          "Un aspirateur ordinaire rejette les particules virales ultrafines par sa sortie d'air ! Aérez 30 min et nettoyez toujours par voie humide avec masque FFP2.",
      },
    ],
  },
  {
    id: "guepe-gorge",
    title: "Cas 4 — Piqûre de guêpe suivie d'un gonflement des lèvres et de vertiges",
    scene:
      "Dix minutes après une simple piqûre de guêpe au bras, un ami se sent étourdi, sa voix devient rauque et ses paupières commencent à gonfler.",
    options: [
      {
        label:
          "Urgence vitale (choc anaphylactique) : appeler le 15 / 112 immédiatement, l'installer en position confortable (demi-assise si gêne respiratoire) et injecter son stylo d'adrénaline prescrit s'il en a un",
        ok: true,
        feedback:
          "Réflexe qui sauve une vie ! Gonflement du visage/gorge, voix rauque, gêne respiratoire ou malaise après une piqûre sont des signes d'anaphylaxie nécessitant le 15 / 112 sans une seconde d'hésitation.",
      },
      {
        label: "Lui donner un grand verre d'eau et attendre une heure à l'ombre que ça passe",
        ok: false,
        feedback:
          "Danger mortel ! Un œdème de Quincke ou un choc anaphylactique peut évoluer en quelques minutes vers une détresse respiratoire ou circulatoire : appelez le 15 / 112 immédiatement !",
      },
      {
        label: "Approcher un briquet chaud près de la piqûre pour détruire le venin",
        ok: false,
        feedback:
          "Inutile face à une réaction allergique généralisée déjà déclenchée, et dangereux (risque de brûlure). C'est une urgence médicale absolue → 15 / 112 !",
      },
    ],
  },
  {
    id: "vipere-cheville",
    title: "Cas 5 — Morsure de vipère à la cheville près d'un muret en pierres",
    scene:
      "En déplaçant une pierre chaude, votre compagnon ressent deux piqûres vives à la cheville et voit une petite vipère s'éloigner.",
    options: [
      {
        label:
          "Le calmer et l'allonger, retirer bagues/montre/chaussure serrée avant l'œdème, immobiliser la jambe sans comprimer, désinfecter doucement et appeler le 15 / 112",
        ok: true,
        feedback:
          "Conduite 100 % conforme aux recommandations médicales ! Le calme ralentit la circulation du venin et l'hôpital évalue tranquillement s'il y a envenimation (environ 30 % des morsures sont sèches).",
      },
      {
        label: "Poser un garrot serré sous le genou, inciser au couteau et aspirer avec une pompe Aspivenin",
        ok: false,
        feedback:
          "Triple geste dangereux et formellement proscrit ! Garrot, incision et succion/Aspivenin n'extraient pas le venin, nécrosent les tissus et aggravent le choc à la levée du garrot.",
      },
      {
        label: "Lui faire courir 1 km jusqu'à la voiture puis lui donner un verre d'alcool fort contre la douleur",
        ok: false,
        feedback:
          "La course et l'alcool accélèrent le rythme cardiaque et la vasodilatation, diffusant le venin beaucoup plus vite dans l'organisme ! Gardez-le calme, allongé et alertez le 15 / 112.",
      },
    ],
  },
  {
    id: "panais-soleil",
    title: "Cas 6 — Sève de panais ou de figuier sur les avant-bras en plein soleil",
    scene:
      "Vous venez de couper des fanes de panais (ou des branches de figuier) en manches courtes sous un soleil éclatant de juillet, et vos bras sont couverts de sève collante.",
    options: [
      {
        label:
          "Passer aussitôt à l'ombre, laver soigneusement les bras à l'eau froide et au savon, puis couvrir et éviter tout soleil pendant au moins 48 heures",
        ok: true,
        feedback:
          "Parfait ! Les furocoumarines de la sève (panais, figuier, céleri, berce) ne provoquent une brûlure à cloques (phytophotodermatite) que sous l'action des rayons UV : savonner tout de suite et couper le soleil 48 h l'évite totalement.",
      },
      {
        label: "Laisser sécher la sève au soleil pour qu'elle s'effrite toute seule en fin de journée",
        ok: false,
        feedback:
          "Garantie d'une brûlure douloureuse au 2ᵉ degré avec cloques dans les 24–48 h ! La sève phototoxique réagit chimiquement avec les UV directement dans l'épiderme.",
      },
      {
        label: "Frotter la peau avec du jus de citron frais en restant au soleil",
        ok: false,
        feedback:
          "Pire encore : le citron et la bergamote contiennent eux-mêmes des furocoumarines phototoxiques ! Lavez uniquement à l'eau froide + savon à l'ombre et couvrez 48 h.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-risques-terrain",
  exerciseId: "atelier-risques-terrain",
  kicker: "Risques biologiques ruraux • Chapitre 35.2",
  heading: "6 situations réelles du terrain : quel est le réflexe médical juste ?",
  tablistLabel: "Situations de risques biologiques",
  tabPrefix: "Cas",
  nextLabel: "Situation suivante →",
  resetLabel: "Recommencer les 6 situations",
  minPassScore: 5,
  passMessage: (s, t) => `Excellent : ${s} / ${t} — vous maîtrisez les bons réflexes de terrain !`,
  failMessage: (s, t, m) =>
    `Score : ${s} / ${t} — visez au moins ${m} / ${t} pour valider l'atelier.`,
  cases: CASES,
});
