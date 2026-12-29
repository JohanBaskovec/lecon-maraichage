Comment cultiver un grand potager nourricier ou une parcelle isolée **sans compteur d'eau de ville ni ligne électrique EDF**… tout en sortant peu à peu de la dépendance aux plastiques jetables ? C'est tout l'enjeu de l'autonomie matérielle : coupler **physique simple** (énergie solaire au fil du soleil + gravité), **écologie épuratoire** (**phytoépuration** par les plantes aquatiques) et **pragmatisme sans dogmatisme** face aux matériaux plastiques.

## 1. Pomper et irriguer hors-réseau : le duo « solaire au fil du soleil + château d'eau »

Beaucoup de jardiniers hors-réseau commettent une erreur coûteuse : acheter de lourdes batteries lithium ou plomb pour alimenter une grosse pompe `230 V` dès qu'ils ouvrent le robinet. Les batteries coûtent cher, craignent le gel hivernal et doivent être remplacées tous les `4 à 7 ans` !

### La solution géniale sans batterie : stocker l'énergie sous forme d'eau en hauteur !

Une boucle de **pompage solaire au fil du soleil** transforme directement les photons en **énergie potentielle hydraulique**, avec une durée de vie de `15 à 25 ans` sans aucun accumulateur électrochimique :
1. **Un panneau photovoltaïque (`100 à 300 Wc`)** relié via un **contrôleur de pompage solaire dédié (*MPPT pompe* ou *Linear Current Booster / LCB*)** — et **non** un régulateur de charge de batterie classique, inutilisable sans batterie ! Ce contrôleur adapte l'intensité au démarrage même par ciel voilé pour lancer le moteur sans caler.
2. **Une pompe solaire DC (`24 V` ou `48 V`, parfois `12 V` pour petits besoins)** : choisissez une **pompe de surface à membrane** pour aspirer dans une citerne/mare à moins de **`6–7 m` de profondeur** (au-delà, la pression atmosphérique ne permet plus d'aspirer !), ou une **pompe immergée hélicoïdale/centrifuge DC** pour un puits ou forage profond (`10 à 50 m`, [Ch. 26.4](/cours/eau-potable-filtration-puits-sanitaire) et [Ch. 30.2](/cours/plomberie-hydraulique-raccords-pompes)). Elle est protégée par **deux capteurs vitaux** : une **sonde manque d'eau** dans la citerne basse (empêche la pompe de tourner à sec et de griller) et un **interrupteur à flotteur haut** dans la cuve surélevée.
3. **Dès que le soleil brille**, la pompe monte gratuitement l'eau vers une **cuve tampon surélevée** (un « mini château d'eau » de `1 à 3 m³` posé sur charpente bois massive ou en haut de la pente naturelle du terrain). **Une fois pleine, le flotteur coupe la pompe tout seul !**
4. **L'irrigation par gravité pure (`0 watt` !)** : rappel de physique essentiel (voir [Bases de physique-chimie](/bases-sciences)) — **`10 mètres` de hauteur d'eau = `1 bar` de pression**.

### Dimensionnement exact : HMT, puissance solaire & tableau pression gravitaire

Pour choisir la bonne pompe et le bon panneau sans tâtonner, calculez en trois lignes votre **Hauteur Manométrique Totale (`HMT`)** :
- **`HMT (m) = H_aspiration + H_refoulement + Pertes de charge (≈ +15–20 %)`** (frottements dans les tuyaux, coudes, clapet anti-retour).
- **Puissance électrique utile requise** : `P (W) ≈ (Débit [L/s] × HMT [m] × 9,81) / Rendement global (0,35 à 0,50)`.
- **Exemple chiffré concret** : pour monter **`2 000 L/jour`** (suffisant pour `400–600 m²` de potager paillé en plein été) sur **`12 m` de `HMT`** en **`4 h` de bon soleil** (`500 L/h = 0,14 L/s`), il suffit de `(0,14 × 12 × 9,81) / 0,40 ≈ 41 W` utiles — **un seul panneau solaire de `100 à 150 Wc`** suffit donc amplement, même avec un ciel légèrement voilé !

| Hauteur de la cuve au-dessus des planches | Pression statique obtenue | Tuyau principal PEHD recommandé (`≤ 50 m`) | Matériel d'irrigation compatible |
| --- | --- | --- | --- |
| **`1,0 m`** | **`0,1 bar`** | `Ø 32 mm` (pertes de charge minimales) | Arrosoirs (remplissage rapide), oyas à alimentation gravitaire continue. |
| **`2,0 m`** | **`0,2 bar`** | **`Ø 25 à 32 mm`** | **Gaines basse pression gravitaires** (type *T-Tape* basse pression `0,2–0,4 bar`) ou goutteurs gravitaires gros passage + filtre **`130 µm`**. |
| **`3,0 à 4,0 m`** | **`0,3 à 0,4 bar`** | **`Ø 25 à 32 mm`** | Gaine *T-Tape* très homogène sur planches de `15–30 m` (voir [Ch. 21.2](/cours/irrigation-technique-reseau)). |
| **`10 m` (pente naturelle)** | **`1,0 bar`** | `Ø 25 mm` | Tous goutteurs classiques autorégulants (`1–2 bars`) et petits micro-asperseurs ! |

### Budget, câblage & hivernage hors-gel de la station solaire

Pour une parcelle nourricière de `300 à 1 000 m²`, une boucle complète au fil du soleil reste étonnamment accessible : **`120 à 180 €`** pour un panneau `150 Wc`, **`180 à 350 €`** pour une pompe DC `24 V` + contrôleur `MPPT/LCB`, **`40 à 70 €`** pour les deux interrupteurs à flotteur (citerne basse et cuve haute) et **`150 à 300 €`** de cuve IBC + tuyau PEHD `Ø 32 mm` (total **`500 à 900 €`**, sans aucun remplacement de batterie sur `15` ans !). Utilisez du câble solaire double isolation (`4 mm²` minimum entre panneau et contrôleur pour limiter la chute de tension en basse tension DC, [Ch. 30.1](/cours/electricite-pratique-tableau-solaire-dc)) et prévoyez une **vanne de vidange basse** afin de purger totalement pompe, filtre et tuyaux avant les gelées de novembre (`< −2 °C` : l'eau gelée fend le corps de pompe en une nuit !).

:::attention Attention au choix du tuyau & règle de sécurité structurelle (1 m³ = 1 tonne !)
- **Jamais de goutteurs autorégulants classiques (`1–2 bars`) à `0,2 bar`** : ils ne coulent presque pas ! Utilisez impérativement des **gaines basse pression gravitaires** et un tuyau principal de **gros diamètre (`Ø 25–32 mm`, voire `40 mm` au-delà de `50 m`)** avec un filtre à tamis `130 µm` nettoyable.
- **`1 000 litres` d'eau pèsent `1 tonne` entière !** Ne posez **JAMAIS** une cuve IBC pleine sur 4 parpaings empilés à sec : construisez une charpente massive contreventée (poteaux `15 × 15 cm`, jambes de force en diagonale, semelles béton) ou profitez simplement du **point haut naturel de votre terrain** (solution gratuite, esthétique et 100 % sûre) !
:::

{{schema:eau-hors-reseau}}

## 2. Recycler l'eau de lavage des légumes par phytoépuration

Laver `30 kg` de légumes racines et de salades consomme `80 à 150 litres` d'eau par séance : une eau « grise » très peu polluée (juste chargée de terre fine, de débris végétaux et d'un peu d'azote organique — **zéro détergent ni eau de Javel !**). Au lieu de créer une flaque boueuse malodorante ou de gaspiller cette eau, faites-la passer dans une **mini-phytoépuration** (épuration biologique par les plantes aquatiques et les bactéries de leurs racines) :

1. **Bac de décantation amovible (piège à boue)** : un simple premier seau ou regard de `50 L` sous la table de lavage où le sable et la grosse terre tombent au fond (on le vide tous les mois directement sur le compost !). Sans décantation préalable, la boue colmate les graviers en quelques semaines !
2. **Bassin planté à écoulement horizontal (`1 à 2 m²` suffisent pour un potager familial)** : une **cuve rigide enterrée** (vieille baignoire/bac PEHD) ou une **bâche EPDM épaisse (`≥ 1 mm`) doublée d'un géotextile anti-poinçonnement** *(attention : les rhizomes pointus de Phragmites et Typha peuvent percer une bâche fine !)*, remplie sur `40 cm` de **graviers roulés lavés (calibre `8–16 mm`)** avec une légère pente (`2 %`), plantée de **plantes hélophytes**. En filtre horizontal saturé, le massif de graviers reste majoritairement **anoxique**, mais les tiges creuses (**aérenchymes**) de ces plantes transfèrent de l'oxygène jusqu'à leurs racines et créent autour d'elles des **micro-zones aérobies** qui, combinées aux bactéries anoxiques du massif, assurent une épuration biologique efficace :
   - **Roseau commun** (*Phragmites australis*) ou **massette** (*Typha*),
   - **Iris des marais jaune** (*Iris pseudacorus*),
   - **Menthe aquatique** (*Mentha aquatica*) et **salicaire** (*Lythrum salicaria*).
3. **Sortie vers une noue fruitière ou des haies** : en sortie d'un filtre horizontal sous-gravier, l'eau ressort **clarifiée** (peu oxygénée, sauf si on l'aère via une petite cascade sur pierres) et **riche en nutriments** — idéale pour irriguer **une noue fruitière ou des haies**, mais **à ne pas rejeter directement dans une mare stagnante à grenouilles** (risque d'eutrophisation et de prolifération d'algues !).

:::terrain Cadre réglementaire SPANC : lavage de légumes vs eaux usées de maison
La mini-phytoépuration décrite ici concerne **exclusivement les eaux claires terreuses de rinçage de légumes** (sans savon, sans détergent ni produit chimique). Pour les eaux usées domestiques de votre habitation (cuisine, douche, WC), une filière d'assainissement non collectif réglementaire — titulaire d'un agrément ministériel pour les filtres plantés — et contrôlée par le **SPANC** est légalement obligatoire ([Ch. 29.7](/cours/phytoepuration-habitat-eaux-grises-spanc)).
:::

{{figure:pompage-solaire-phytopurification.webp|Planche 1 — Boucle d'eau autonome au jardin : citerne enterrée, panneau solaire alimentant une pompe 12 V vers un réservoir bois surélevé, table de lavage s'écoulant vers un bassin filtrant planté d'iris jaunes, roseaux et menthe aquatique avant d'irriguer une noue fruitière ou des haies.|Illustration aquarelle d'une boucle d'eau hors-réseau avec pompage solaire, château d'eau et bassin de phytoépuration}}

{{figure:cuve-pluie-filtre-phytoepuration.webp|Planche 2 — Cycle autonome de l'eau à la ferme : récupérateur d'eau de toiture filtré sur cuve surélevée, panneau solaire alimentant une petite pompe, et bassin planté de phytoépuration à iris et roseaux filtrant les eaux de lavage.|Illustration aquarelle d'un système autonome de récupération d'eau de pluie, pompage solaire et bassin de phytoépuration}}

## 3. Réduire le plastique au maraîchage : bilan réel, UV, ADIVALOR & alternatives

Le maraîchage bio moderne utilise souvent beaucoup de plastiques : bâches de serre, toiles tissées, paillages plastiques jetables, plaques alvéolées fines, gaines goutte-à-goutte, ficelles polypropylène. Comment réduire de **`70 à 85 %`** son empreinte plastique **sans s'épuiser ni perdre sa rentabilité** ? En comprenant d'abord le mécanisme de dégradation — les **rayons UV solaires** qui photo-oxydent les chaînes polymères (`PE`, `PP`) et les transforment en milliers de confettis de microplastiques — puis en hiérarchisant rationnellement chaque usage :

| Catégorie | Exemples & durée de vie réelle | Stratégie réaliste & alternatives éprouvées |
| --- | --- | --- |
| **1. Plastiques jetables à bannir EN PREMIER** *(gain écologique maximal, coût faible !)* | Films de paillage noir fins `20–30 µm` (`1` saison, se délitent en microplastiques !), plaques alvéolées fines (`1` an), **ficelles polypropylène** (finissent hachées dans le compost !), clips jetables. | Remplacer par : **paillis organiques locaux** (foin, paille, compost mûr, feuilles, tontes), **mottes pressées zéro godet** ([Ch. 9.2](/cours/mottes-pressees-et-pepiniere)), **ficelles 100 % sisal, lin ou chanvre** compostables avec les fanes, tuteurs en bambou/châtaignier, **carton brun brut sans scotch** pour occultation ponctuelle. |
| **2. Plastiques épais réutilisables à faire durer `8 à 20 ans`** *(impact annuel très bas si protégés des UV)* | **Toile tissée hors-sol épaisse `130 g/m²`** (`8–10 ans` sur fraisiers/pépinières vs bâche fine jetable), **bâche d'ensilage `150 µm`** (`8–12 ans` si pliée à l'ombre), **filets anti-insectes** (`8–10 ans`), **tuyaux PEHD** (`20+ ans`), **caisses de récolte** rigides. | Investir dans la **qualité épaisse traitée anti-UV**, **plier et stocker immédiatement au sec et à l'obscurité** dès la fin d'usage (ce simple geste multiplie la durée de vie par **`2 à 3`** !), réparer les accrocs au ruban adhésif spécial serre. |
| **3. Plastiques difficiles à remplacer sous climat frais** *(à limiter & recycler proprement)* | **Film thermique de serre `200 µm`** (`6–8 ans`), **voiles de forçage P17/P30** (`3–5 ans` si pliés proprement). | Ne **jamais** laisser se déliter en lambeaux dans la terre ni **jamais brûler** (émission de dioxines, furanes et HAP toxiques, strictement illégal !). En petit jardin, préférez des **châssis vitrés en verre trempé de récupération + bois durable** (`30+ ans` sans plastique !). |

### Bilan concret sur 10 ans : pourquoi le durable bat le jetable (même sur le portefeuille !)

Sur `100 m²` de fraisiers, de tomates ou de pépinière, la différence chiffrée sur une décennie est édifiante :
- **Film de paillage noir jetable (`25 µm`)** : `10` achats successifs (`~300 €` cumulés), **`25 kg` de plastique souillé** quasiment impossible à recycler proprement, et des centaines de lambeaux arrachés qui contaminent durablement le sol en microplastiques !
- **Toile tissée professionnelle (`130 g/m²`, trous cautérisés au chalumeau)** : `1` seul achat (`~150 €`), **`8 à 10` saisons** sur place si l'on nettoie et enroule au sec dès la fin de culture, zéro lambeau dans la terre — utile en transition sur vivaces ou forte pression de chiendent/liseron.
- **Paillis organique vivant (foin/paille/compost + carton brun brut non imprimé en démarrage)** : **`0 g` de microplastique**, nourrit directement vers de terre et humus, rafraîchit le sol de `5–8 °C` l'été et reste gratuit ou local !

### Fin de vie propre : la filière agricole de recyclage ADIVALOR

Dès qu'une bâche de serre, un film d'ensilage ou un filet arrive en fin de vie (avant qu'il ne devienne cassant et poussiéreux !), **ne le jetez pas au tout-venant et ne le brûlez jamais** :
- En France, l'éco-organisme agricole **ADIVALOR** organise des collectes régulières (via coopératives agricoles, chambres d'agriculture et distributeurs partenaires) pour recycler les films agricoles usagés (`FAU`), bâches de serre, ficelles et filets en nouveaux granulés industriels.
- **Condition d'acceptation** : secouez la terre sèche, séparez les familles de matières (film PE souple ≠ toile tissée PP ≠ tuyau PEHD) et roulez/pliez proprement au sec avant dépôt ; pour un petit potager particulier, renseignez-vous aussi auprès d'un maraîcher voisin ou de la déchetterie locale équipée d'une benne plastiques rigides/films.

:::retenir Les 5 clés de l'autonomie eau hors-réseau & zéro plastique jetable
1. **Stocker l'eau en hauteur plutôt que dans des batteries** : panneau solaire (`100–150 Wc`) + contrôleur `MPPT` pompe + pompe DC `24/48 V` + sécurité manque d'eau + flotteur haut = `15–25 ans` de fiabilité.
2. **Gravité = gros tuyaux + gaines basse pression** : `2 m` de hauteur donnent `0,2 bar` → tuyau `Ø 25–32 mm`, filtre `130 µm`, gaines gravitaires (*T-Tape* basse pression) et socle calculé pour **`1 tonne par m³`**.
3. **Boucler l'eau de lavage des légumes** : bac de décantation amovible (terre au compost) → bassin de graviers `8–16 mm` sur EPDM + géotextile planté de roseaux/iris/menthe → arrosage d'une noue fruitière ou haies (jamais directement dans une mare stagnante).
4. **Éliminer 80 % de la pollution plastique dès l'An 1** : zéro film de paillage fin jetable, zéro ficelle polypropylène, zéro godet fragile → place aux **paillis organiques, sisal/chanvre et mottes pressées**.
5. **Protéger ses durables des UV & recycler proprement** : ranger filets et bâches épaisses à l'ombre multiplie leur vie par `2–3` ; filière **ADIVALOR** en fin de vie, **jamais de brûlage** !
:::

## 4. Résumé opérationnel : l'autonomie pas à pas

1. **Stocker l'eau en hauteur**, pas dans des batteries : panneau solaire + contrôleur MPPT pompe + pompe DC + cuve tampon à `≥ 2 m` + goutte-à-goutte basse pression.
2. **Boucler le cycle de l'eau de lavage** : décantation de la terre → bassin de graviers planté d'iris & roseaux → arrosage des haies et d'une noue fruitière (pas directement dans une mare stagnante).
3. **Zéro plastique jetable au contact du sol** : sisal/chanvre + mottes pressées + paillis vivants ; faire durer `10 ans` ses filets et bâches épaisses en les protégeant des UV et les recycler via ADIVALOR !

{{widget:atelier-hors-reseau|Atelier autonomie : pompage solaire, phytoépuration et sortie du plastique}}
