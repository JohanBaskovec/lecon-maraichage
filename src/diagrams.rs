/// Registry of French-annotated Deyrolle / Delachaux & Niestlé watercolor didactic plates
/// replacing all former inline SVG diagrams across chapters.
#[derive(Debug, Clone, Copy)]
pub struct DiagramPlate {
    pub id: &'static str,
    pub file: &'static str,
    pub title: &'static str,
    pub caption: &'static str,
    pub alt: &'static str,
}

pub fn lookup_diagram(id: &str) -> Option<DiagramPlate> {
    DIAGRAMS.iter().copied().find(|d| d.id == id)
}

pub fn all_diagrams() -> &'static [DiagramPlate] {
    DIAGRAMS
}

const DIAGRAMS: &[DiagramPlate] = &[
    DiagramPlate {
        id: "beche-vs-grelinette",
        file: "schema-beche-vs-grelinette.webp",
        title: "Comparaison entre le bêchage qui retourne le sol et la grelinette qui l'aère",
        caption: "Schéma 1.1 — Pourquoi l'aération à la grelinette respecte les étages biologiques du sol vivant, contrairement au retournement classique.",
        alt: "Planche didactique aquarelle comparant le retournement à la bêche (couches inversées, graines d'adventices réveillées, vie de surface asphyxiée, semelle compactée) et l'aération douce à la grelinette sous paillis protecteur (vie aérobie 0–10 cm préservée, air et eau pénétrant dans le sol fissuré, galeries de vers intactes).",
    },
    DiagramPlate {
        id: "complexe-argilo-humique",
        file: "schema-complexe-argilo-humique.webp",
        title: "Le complexe argilo-humique : le garde-manger magnétique du sol vivant",
        caption: "Schéma 1.2 — Le complexe argilo-humique retient les éléments minéraux nutritifs à la portée des racines tout en formant des grumeaux aérés.",
        alt: "Planche didactique aquarelle du complexe argilo-humique : feuillets d'argile chargés négativement reliés à l'humus par des ponts calcium (Ca²⁺), retenant potassium (K⁺), ammonium (NH₄⁺) et magnésium (Mg²⁺) à portée des poils absorbants des racines, tandis que les nitrates (NO₃⁻) sont lessivés sur sol nu.",
    },
    DiagramPlate {
        id: "photosynthese-seve",
        file: "schema-photosynthese-seve.webp",
        title: "Comment pousse une plante : photosynthèse, sève brute et sève élaborée",
        caption: "Schéma 1.3 — La plante construit l'essentiel de son corps avec le carbone du CO₂ de l'air et l'eau du sol, en utilisant les minéraux comme outils chimiques indispensables.",
        alt: "Planche didactique aquarelle d'un pied de tomate montrant l'énergie solaire, l'entrée du CO₂ par les stomates, la photosynthèse fabriquant des sucres et libérant O₂ et vapeur d'eau, la montée de la sève brute par le xylème et la descente de la sève élaborée par le phloème vers les fruits et la vie du sol.",
    },
    DiagramPlate {
        id: "graine-coupe",
        file: "schema-graine-coupe.webp",
        title: "Anatomie interne d'une graine de haricot",
        caption: "Schéma 1.4 — Une graine n'est pas inerte : c'est un embryon en vie ralentie accompagné de son propre stock de nourriture. C'est pourquoi une petite graine (laitue) ne peut jamais être enfouie profondément.",
        alt: "Coupe aquarelle annotée d'une graine de haricot : tégument protecteur, cotylédon rempli de réserves nutritives, micropyle d'entrée d'eau, et embryon composé de la gemmule (futures feuilles), la tigelle (future tige) et la radicule (future racine).",
    },
    DiagramPlate {
        id: "haie-brise-vent",
        file: "schema-haie-brise-vent.webp",
        title: "Aérodynamique au jardin : mur plein contre haie brise-vent perméable",
        caption: "Schéma 1.5 — Pourquoi une haie arbustive mélangée protège beaucoup mieux et plus loin qu'un mur plein, tout en hébergeant oiseaux et insectes auxiliaires.",
        alt: "Planche comparative aquarelle montrant un mur imperméable créant de violents tourbillons destructeurs derrière lui face à une haie vive perméable filtrant 50 % du vent et abritant les cultures sur dix fois sa hauteur tout en accueillant les auxiliaires.",
    },
    DiagramPlate {
        id: "posture-dos",
        file: "schema-posture-dos.webp",
        title: "Ergonomie au jardin : posture dos rond avec manche court contre posture dos droit avec manche long",
        caption: "Schéma 2.1 — Règle d'or de l'ergonomie manuelle : adapter la longueur du manche à sa taille et utiliser le poids du corps plutôt que les lombaires.",
        alt: "Planche ergonomique aquarelle comparant un jardinier courbé avec manche trop court (lombaires en tension, fatigue rapide) et un jardinier au dos droit tenant les deux manches longs d'une grelinette à hauteur d'épaule en utilisant le poids du corps puis les bras en levier.",
    },
    DiagramPlate {
        id: "angle-affutage-biseau",
        file: "schema-angle-affutage-biseau.webp",
        title: "Angle d'affûtage d'une lame de sarcloir ou de binette (25 à 30 degrés)",
        caption: "Schéma 2.2 — Un outil de terre n'a pas besoin d'un fil de rasoir : un biseau franc à 25–30° reste tranchant longtemps même en sol caillouteux.",
        alt: "Planche technique aquarelle comparant une lame émoussée écrasant les tiges, un biseau idéal à 25–30° affûté à la lime plate (tranchant net et robuste) et un biseau trop fin à 10° qui s'ébrèche sur le premier caillou.",
    },
    DiagramPlate {
        id: "occultation-chronologie",
        file: "schema-occultation-chronologie.webp",
        title: "Transformer une pelouse en planche permanente en 4 étapes sans motoculteur",
        caption: "Schéma 3.1 — L'occultation supprime l'herbe par privation de lumière tout en conservant la chaleur, l'humidité et les vers de terre actifs sous la couverture.",
        alt: "Planche en 4 étapes aquarelle : 1. Tonte rase et arrosage ; 2. Occultation opaque 6 à 12 semaines (carton, paille et vers de terre actifs dessous) ; 3. Apport de compost mûr et grelinette ; 4. Planche permanente de 80 cm encadrée de passe-pieds de 30 cm.",
    },
    DiagramPlate {
        id: "calendrier-faux-semis",
        file: "schema-calendrier-faux-semis.webp",
        title: "Chronologie du faux-semis sur 15 jours pour diviser le désherbage par cinq",
        caption: "Schéma 3.2 — Indispensable avant les semis lents comme la carotte ou le panais : les adventices lèvent avant le légume, puis disparaissent en 2 minutes au sarcloir.",
        alt: "Planche en 4 étapes aquarelle du faux-semis : Jour 0 lit fin et arrosage, Jours 8 à 12 levée des adventices de surface (0–2 cm), Jour 14 scalpage au sarcloir à 2 cm au stade fil blanc en laissant les graines profondes endormies, Jour 15 semis de carottes avec 80 % d'adventices en moins.",
    },
    DiagramPlate {
        id: "profondeur-semis-echelle",
        file: "schema-profondeur-semis-echelle.webp",
        title: "Profondeur de semis à l'échelle selon la taille de la graine",
        caption: "Schéma 4.1 — Plus la graine est petite, plus elle doit rester proche de la lumière ; plus elle est grosse, plus elle profite de l'humidité stable en profondeur.",
        alt: "Coupe de sol aquarelle graduée de 0 à 50 mm présentant la règle des 2 à 3 fois l'épaisseur de la graine : laitue à 2–3 mm, carotte à 5 mm, radis à 10 mm, haricot à 30 mm et courge à 40 mm.",
    },
    DiagramPlate {
        id: "etapes-godet-endurcissage",
        file: "schema-etapes-godet-endurcissage.webp",
        title: "Les 4 phases de réussite d'un plant en godet jusqu'à la plantation",
        caption: "Schéma 4.2 — Réussir ses plants en godets repose sur deux transitions : baisser la température dès la levée (pour garder un plant trapu) et habituer progressivement aux UV avant de planter.",
        alt: "Planche aquarelle en 4 étapes : 1. Germination au chaud (20–24 °C), 2. Lumière maximale et fraîcheur (15–18 °C pour éviter le filage), 3. Endurcissage progressif sur 7 jours dehors, 4. Repiquage au jardin après les dernières gelées.",
    },
    DiagramPlate {
        id: "rotation-quatre-ans",
        file: "schema-rotation-quatre-ans.webp",
        title: "Cycle de rotation des cultures sur 4 ans sur une même planche",
        caption: "Schéma 5.1 — En faisant tourner 4 grands groupes sur 4 ans, on répartit l'usage des minéraux, on profite de l'azote fixé par les légumineuses et on casse le cycle des maladies du sol.",
        alt: "Cycle circulaire aquarelle sur 4 ans : Année 1 légumes-fruits gourmands sur 3–4 cm de compost mûr, Année 2 racines et bulbes sans compost frais, Année 3 légumes-feuilles sur compost léger, Année 4 légumineuses fixatrices d'azote (+N₂).",
    },
    DiagramPlate {
        id: "plan-orientation-strates",
        file: "schema-plan-orientation-strates.webp",
        title: "Étagement Nord-Sud des strates végétales et racines complémentaires",
        caption: "Schéma 5.2 — Plan en strates aériennes et souterraines : associer des hauteurs et des profondeurs de racines différentes maximise la récolte par m².",
        alt: "Coupe Nord-Sud aquarelle de 3 planches de 80 cm sous le soleil au Sud : planche Nord haute (tomates et haricots grimpants, racines profondes), planche Centre moyenne (choux, carottes, poireaux, racines intermédiaires), planche Sud basse (laitues, radis, thym et soucis auxiliaires, racines superficielles).",
    },
    DiagramPlate {
        id: "paillage-thermique-eau",
        file: "schema-paillage-thermique-eau.webp",
        title: "Effet thermique et hydrique du paillage en plein été comparé à un sol nu",
        caption: "Schéma 6.1 — Le paillage agit exactement comme la litière d'une forêt : il coupe l'évaporation, amortit les chocs thermiques et nourrit la vie du sol par le dessus.",
        alt: "Planche comparative aquarelle sous un soleil d'été à 32 °C : à gauche sol nu fissuré à 42–50 °C perdant 70 % d'eau par évaporation avec vie du sol en dormance ; à droite sol paillé sur 8–10 cm restant frais à 20–23 °C avec humidité conservée, vers de terre et humus actifs.",
    },
    DiagramPlate {
        id: "taille-et-irrigation",
        file: "schema-taille-et-irrigation.webp",
        title: "Dimensionner l'irrigation économe au potager : arrosoir, oyas et goutte-à-goutte gravitaire",
        caption: "Schéma 6.2 — Comparatif des trois méthodes d'irrigation manuelle sur sol vivant selon la surface et l'autonomie recherchée.",
        alt: "Planche comparative aquarelle des 3 modes d'irrigation sur sol paillé : 1. Arrosoir (< 30 m², zéro installation, idéal au démarrage), 2. Oyas en terre cuite (petites surfaces et bacs, −50 % d'évaporation, autonomie 4 à 7 jours), 3. Goutte-à-goutte gravitaire (> 40 m², cuve surélevée sans électricité, feuillage sec).",
    },
    DiagramPlate {
        id: "equilibre-proie-predateur",
        file: "schema-equilibre-proie-predateur.webp",
        title: "Courbe écologique proies et prédateurs au potager",
        caption: "Schéma 7.1 — Les prédateurs arrivent toujours après leurs proies. Agir trop vite avec un insecticide casse cet équilibre et déclenche souvent une pullulation encore plus forte.",
        alt: "Graphique naturaliste aquarelle montrant la courbe des pucerons montant d'abord sur 2 semaines, suivie avec 10 à 15 jours de décalage naturel par celle des auxiliaires (coccinelles, larves et syrphes) qui ramènent les pucerons sous le seuil de tolérance de la plante.",
    },
    DiagramPlate {
        id: "triangle-maladie",
        file: "schema-triangle-maladie.webp",
        title: "Le triangle de la maladie en agronomie et comment briser un de ses côtés",
        caption: "Schéma 7.2 — Le triangle de la maladie : la prophylaxie agit sur le microclimat, les foyers et la vigueur plutôt que de traiter au cuivre.",
        alt: "Planche didactique aquarelle du triangle de la maladie reliant Microclimat humide (à briser en aérant, espaçant et arrosant au pied le matin), Pathogène présent (à briser par rotations de 4 ans et retrait des feuilles malades) et Hôte sensible (à briser par sol vivant et variétés tolérantes).",
    },
    DiagramPlate {
        id: "calendrier-premiere-annee",
        file: "schema-calendrier-premiere-annee.webp",
        title: "Calendrier repère de semis et récoltes de première année (mars à novembre)",
        caption: "Schéma 8.1 — Dès le mois de mars on sème les cultures résistantes au frais (radis, pois, épinard), puis après les dernières gelées on installe haricots et courgettes, et dès août on prépare déjà l'hiver.",
        alt: "Calendrier aquarelle illustré de mars à novembre pour 8 légumes faciles (radis, laitue, petit pois, carotte, haricot nain, courgette, épinard, mâche) distinguant fenêtres de semis/plantation et récoltes autour de la ligne des dernières gelées de mi-mai.",
    },
    DiagramPlate {
        id: "abris-thermiques",
        file: "schema-abris-thermiques.webp",
        title: "Gains thermiques comparés du voile P17, du mini-tunnel nantais et du châssis froid",
        caption: "Schéma 8.2 — Trois abris passifs sans chauffage : plus l'effet de serre est puissant la nuit, plus l'aération matinale est cruciale au soleil.",
        alt: "Planche aquarelle comparant 3 abris froids : 1. Voile P17 sur arceaux (+2 à +3 °C, perméable, faible risque de surchauffe), 2. Mini-tunnel nantais (+3 à +5 °C, ouvrir dès 15 °C au soleil), 3. Châssis froid vitré (+4 à +6 °C, idéal pépinière et hiver, aération matinale indispensable).",
    },
    DiagramPlate {
        id: "petits-fruits-taille",
        file: "schema-petits-fruits-taille.webp",
        title: "Taille des framboisiers non remontants et remontants en deux gestes simples",
        caption: "Schéma 9.1 — Reconnaître d'un coup d'œil quelle canne tailler en hiver selon le type de framboisier.",
        alt: "Planche botanique aquarelle comparant la taille hivernale du framboisier non remontant (couper à ras les vieilles cannes sèches de 2 ans, conserver les jeunes cannes vertes) et du framboisier remontant (raccourcir le sommet ayant fructifié en automne pour récolter dès juin sur les bourgeons du bas).",
    },
    DiagramPlate {
        id: "motte-pressee-air-pruning",
        file: "schema-motte-pressee-air-pruning.webp",
        title: "Comparaison entre godet plastique (chignon racinaire) et motte pressée (auto-cernage à l'air)",
        caption: "Schéma 9.2 — Pourquoi l'auto-cernage à l'air supprime le chignon racinaire et accélère la reprise en pleine terre.",
        alt: "Coupe aquarelle comparant une laitue en godet plastique dont les racines tournent en spirale contre la paroi étanche (chignon, reprise ralentie) et une laitue en motte pressée sur plateau à claire-voie où la lame d'air stoppe les pointes racinaires et stimule une ramification en brosse dense.",
    },
    DiagramPlate {
        id: "mythes-vs-science",
        file: "schema-mythes-vs-science.webp",
        title: "Méthode de la demi-planche témoin pour tester une pratique au jardin",
        caption: "Schéma 9.3 — Le réflexe scientifique au potager : ne tester qu'une seule variable à la fois face à un témoin simultané.",
        alt: "Vue aquarelle d'une planche permanente de 80 cm × 4 m séparée au milieu par un cordeau : moitié A témoin inchangé (même variété, sol et arrosage) face à la moitié B où une seule variable est testée, avec carnet de terrain et panier pour comparer objectivement levée, santé et récolte.",
    },
    DiagramPlate {
        id: "duree-germinative",
        file: "schema-duree-germinative.webp",
        title: "Durée germinative moyenne des graines potagères et test de germination sur essuie-tout",
        caption: "Schéma 10.1 — Toutes les graines ne vieillissent pas au même rythme : avant de semer un vieux sachet, 10 graines sur essuie-tout humide donnent la vérité en 5 jours.",
        alt: "Graphique aquarelle gradué de 0 à 6 ans comparant la longévité germinative (panais et oignon 1 à 2 ans ; carotte, poireau, persil 3 ans ; haricot, pois, radis, laitue 4 ans ; tomate, courge, chou 5 à 6 ans) accompagné d'un test pratique sur essuie-tout humide montrant 8 graines germées sur 10 (80 %).",
    },
    DiagramPlate {
        id: "reflexes-aleas",
        file: "schema-reflexes-aleas.webp",
        title: "Les 4 réflexes face aux aléas climatiques : canicule, gelée tardive, grêle et pluies continues",
        caption: "Schéma 10.2 — Face aux extrêmes météorologiques, l'anticipation mécanique (voile, ombrage, abri) et le calme après l'événement sauvent l'essentiel de la saison.",
        alt: "Planche aquarelle en 4 vignettes illustrant les bons réflexes climatiques : canicule (voile d'ombrage 30–50 %, paillis 10 cm, arrosage soir ou matin), gelée tardive (double voile P17 sur arceaux, sol humide), orage de grêle (coupe propre des tiges brisées, zéro azote, semis rapide de radis) et pluies continues (ne pas marcher sur sol saturé, abri parapluie aéré).",
    },
    DiagramPlate {
        id: "cuve-pluie",
        file: "schema-cuve-pluie.webp",
        title: "Système de récupération d'eau de pluie au potager et formule de dimensionnement",
        caption: "Schéma 10.3 — Une simple toiture de cabanon ou d'abri de 30 m² capte déjà plus de 15 000 L d'eau douce non chlorée par an sous un climat tempéré.",
        alt: "Coupe aquarelle d'un cabanon de jardin collectant la pluie par gouttière équipée d'un filtre crapaudine vers une cuve opaque surélevée avec trop-plein et robinet alimentant un goutte-à-goutte gravitaire sur planche paillée, accompagnée de la formule Eau récupérable (L) = Surface toiture (m²) × Pluie (mm) × 0,85.",
    },
    DiagramPlate {
        id: "lactofermentation",
        file: "schema-lactofermentation.webp",
        title: "Principe microbiologique de la lactofermentation en bocal",
        caption: "Schéma 10.4 — Zéro cuisson, zéro électricité : le sel sélectionne les bactéries lactiques qui abaissent le pH sous 4,5 et stabilisent les légumes pour des mois.",
        alt: "Coupe aquarelle d'un bocal à joint caoutchouc laissant échapper le CO₂, contenant des légumes immergés sous un poids dans une saumure à 2–3 % de sel (anaérobiose), avec zoom sur les bactéries lactiques Lactobacillus transformant les sucres en acide lactique jusqu'à pH < 4,5 en 7 à 14 jours à 18–22 °C.",
    },
    DiagramPlate {
        id: "chronique-annee",
        file: "schema-chronique-annee.webp",
        title: "Chronique d'une première saison réelle sur 4 planches permanentes de mars à février",
        caption: "Schéma 11.1 — Quatre planches de 4 m suffisent pour enchaîner cultures primeurs, légumes d'été, vacances sereines et récoltes d'hiver sans laisser la terre nue.",
        alt: "Frise chronologique aquarelle sur 4 saisons (printemps, été, automne, hiver) répartissant les cultures de 4 planches permanentes : fruits (radis puis tomates-basilic puis feuilles mortes), graines (pois ramés puis haricots avec oyas puis moutarde), racines (faux-semis carottes et poireaux sous filet 0,8 mm récoltés l'hiver) et feuilles (laitues, ombrage d'été, mâche et épinards sous P17).",
    },
    DiagramPlate {
        id: "analyse-sol-labo",
        file: "schema-analyse-sol-labo.webp",
        title: "Lire les 4 indicateurs clés d'une analyse de sol en maraîchage",
        caption: "Schéma 11.2 — pH, matière organique (MO %), rapport C/N et CEC racontent l'état de fertilité réel d'une parcelle avant de s'installer ou d'agrandir.",
        alt: "Planche aquarelle graduée présentant quatre jauges agronomiques : pH eau (optimal 6,2–7,0 ; acide < 5,8 ; calcaire > 7,8 risque chlorose), matière organique (idéal potager 4–8 %), rapport C/N du sol (équilibré 9–12 ; > 14 faim d'azote) et CEC du complexe argilo-humique (faible < 10 sable, moyenne 10–20, élevée > 20 argile + humus).",
    },
];
