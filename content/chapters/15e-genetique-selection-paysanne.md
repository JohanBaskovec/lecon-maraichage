Passer de la simple conservation d'une variété existante à la **création de ses propres lignées adaptées à son sol et à son climat** : voilà le dernier grand pas vers l'autonomie potagère. Contrairement à une idée tenace, la sélection végétale n'appartient ni aux laboratoires de haute technologie ni aux grandes firmes semencières. Pendant dix mille ans, des paysans sans microscope ont domestiqué le maïs, les courges et des milliers de tomates. Avec quelques bases limpides de **génétique mendélienne**, un ruban de masquage pour croiser deux fleurs à l'aube, la méthode de **dé-hybridation d'une F1** et la création de populations locales (**landraces**), tout jardinier peut devenir sélectionneur sur quelques planches.

{{figure:genetique-pollinisation-selection-paysanne.webp|Planche 1 — Pollinisation manuelle contrôlée de courge (ligature florale, transfert au pinceau), épis de maïs diversifiés (landrace) et générations de tomates|Illustration naturaliste botanique montrant la pollinisation manuelle contrôlée de fleurs de courge ligaturées, des épis de maïs diversifiés issus d'une population landrace et la ségrégation des générations F1, F2 et F7 de tomates}}

## 1. Génétique de terrain sans jargon obscur : Mendel au potager

Comprendre ce qui se passe dans une graine tient en six mots simples :
- **Gène** : une « recette » biologique codant un caractère (ex. la couleur du fruit chez la tomate, la forme de la feuille ou la hauteur du pois).
- **Allèle** : une *version* précise de ce gène (ex. version **rouge `R`** ou version **jaune `r`** ; feuille **normale `C`** ou feuille **« pomme de terre » `c`**). Chez la plupart des légumes diploïdes, chaque plante porte **deux allèles** pour chaque gène : un reçu de l'ovule (mère), un reçu du pollen (père).
- **Homozygote (`RR` ou `rr`)** : les deux copies sont identiques. Une plante homozygote sur ses caractères principaux est dite **fixée** : ses graines autofécondées reproduisent fidèlement la plante mère.
- **Hétérozygote (`Rr`)** : les deux copies sont différentes ; c'est un **hybride** pour ce gène.
- **Dominant vs récessif** : si l'allèle `R` (rouge) domine `r` (jaune), une plante `RR` et une plante `Rr` produiront toutes deux des tomates rouges. Le caractère récessif jaune n'apparaît que chez l'homozygote `rr`.
- **Phénotype vs génotype** : le **phénotype** est ce que vous voyez dans le panier (tomate rouge) ; le **génotype** est le duo d'allèles caché dans l'ADN (`RR` ou `Rr`). Notez que de nombreux traits agronomiques (saveur, précocité, résistance au sec) sont **polygéniques** (contrôlés par plusieurs gènes à la fois) et influencés par l'environnement.

{{schema:mendel-dehybridation-f1-landrace}}

### Lire un échiquier de Punnett (ratios 3 : 1 et 9 : 3 : 3 : 1)

Supposez que vous croisiez une tomate rouge fixée (`RR`) avec une tomate jaune fixée (`rr`). À la première génération (**F1**), chaque plant reçoit un `R` de la mère et un `r` du père : **100 % des F1 sont `Rr`** et donc **100 % rouges et identiques**.

Mais si vous resemez les graines de cette F1 (qui s'autoféconde : `Rr × Rr`), chaque parent produit 50 % de gamètes `R` et 50 % de gamètes `r`. L'**échiquier de Punnett** prédit aussitôt la génération **F2** :

| Gamètes mère \ père | **`R` (50 %)** | **`r` (50 %)** |
| --- | --- | --- |
| **`R` (50 %)** | **`RR`** (25 %) — Rouge **fixé** | **`Rr`** (25 %) — Rouge hybride |
| **`r` (50 %)** | **`Rr`** (25 %) — Rouge hybride | **`rr`** (25 %) — Jaune **fixé** |

Vous obtenez la proportion mendélienne célèbre **3 : 1** (**75 % rouges** — dont 1/3 déjà fixées `RR` et 2/3 encore hybrides `Rr` — pour **25 % jaunes `rr`**, immédiatement fixées !).

Si vous suivez **deux caractères indépendants** en même temps (ex. couleur `R/r` et forme de feuille `C/c`, soit `RrCc × RrCc`), la grille comporte **16 cases** et donne le ratio **9 : 3 : 3 : 1** :
- `9/16` (56,25 %) rouges à feuille normale (`R_C_`) ;
- `3/16` (18,75 %) rouges à feuille pomme de terre (`R_cc`) ;
- `3/16` (18,75 %) jaunes à feuille normale (`rrC_`) ;
- **`1/16` (6,25 %) seulement** jaunes à feuille pomme de terre (`rrcc`) — déjà **100 % homozygotes** sur les deux caractères dès la F2 !

## 2. Hétérosis & dé-hybridation d'une F1 : de F1 à F7

Un **hybride F1** du commerce résulte du croisement contrôlé de deux lignées parentales très consanguines (`AAbb × aaBB` → 100 % `AaBb`). Il bénéficie de l'**hétérosis** (vigueur hybride) : sur chaque gène, l'allèle performant d'un parent masque les faiblesses récessives de l'autre, donnant des plants vigoureux et ultra-homogènes.

:::retenir Non, les graines d'hybrides F1 ne sont PAS stériles !
Contrairement à un mythe tenace, **plus de 95 % des légumes hybrides F1** (tomates, courges, poivrons, aubergines, melons — hors rares pastèques triploïdes sans pépins ou choux/oignons à stérilité mâle CMS non restaurée) produisent des graines **parfaitement fertiles**. Si les semenciers déconseillent de les ressemer, c'est uniquement parce que la descendance **F2 se disloque** selon les lois de Mendel : elle ne reproduit plus à l'identique la F1… mais elle devient un **trésor pour le jardinier sélectionneur** !
:::

### Protocole pas à pas pour dé-hybrider et fixer une F1 (ex. tomate)

Chez une espèce autogame (tomate, haricot, pois, laitue), chaque génération d'autofécondation **divise exactement par deux la part d'hétérozygotes** sur chaque gène indépendant. Le taux théorique d'homozygotie à la génération `Fn` vaut `1 − (1/2)^(n−1)` :

| Génération | Homozygotie théorique | Ce que vous observez au jardin | Geste précis de sélection |
| --- | --- | --- | --- |
| **F1** | **0 %** *(sur gènes croisés)* | 100 % des plants identiques, forte vigueur hybride. | Récoltez les graines d'un fruit bien mûr et sain (ex. une excellente tomate cerise F1 comme *Sungold*). |
| **F2** | **50 %** | **Explosion de diversité !** Couleurs, tailles, ports, saveurs et résistances se recombinent dans tous les sens. | **Semez le plus de plants possible** (idéal **20 à 50 pieds** si vous avez la place) ; goûtez tout et ne gardez les graines séparément que des **2 à 4 meilleurs plants**. |
| **F3** | **75 %** | Chaque descendance ressemble déjà à son parent F2, avec encore 25 % de variations sur certains traits. | Semez 6–10 pieds par lignée sélectionnée ; éliminez les hors-types et récoltez sur le meilleur pied de chaque lignée. |
| **F4 – F5** | **87,5 % → 93,75 %** | Homogénéité déjà très bonne ; rares réapparitions récessives. | Continuez à choisir les pieds les plus sains, précoces et savoureux en cultivant dans vos conditions réelles. |
| **F6 – F7** | **96,9 % → 98,4 %** | **Variété stabilisée (fixée) !** Les semis reproduisent fidèlement la plante mère. | Mélangez les graines de **10–15 pieds conformes** pour fonder votre nouvelle variété paysanne reproductible ! |

## 3. Pollinisation manuelle contrôlée : réussir ses propres croisements

Plutôt que d'attendre le hasard des abeilles, vous pouvez croiser délibérément deux variétés complémentaires — par exemple une courge très goûteuse mais tardive avec une courge ultra-précoce, ou une tomate savoureuse sensible au mildiou avec une tomate cerise rustique.

### Protocole 1 : Pollinisation manuelle des courges (*Cucurbita*)

Rappel botanique essentiel ([Ch. 15.2](/cours/produire-semences-paysannes)) : les courges cultivées appartiennent surtout à **trois espèces distinctes** qui ne se croisent quasi pas entre elles — ***C. pepo*** (courgettes, pâtissons, spaghettis, citrouilles), ***C. maxima*** (potimarrons, potirons, Kabocha, Bleu de Hongrie) et ***C. moschata*** (Butternut, Musquée de Provence, Longue de Nice). Les croisements réussissent aisément **à l'intérieur d'une même espèce** :

1. **La veille au soir (18 h – 20 h)** : repérez sur vos deux variétés parentales des boutons floraux prêts à s'ouvrir le lendemain matin (pétales gonflés virant au jaune vif). Choisissez **1 fleur femelle** sur la variété Mère (reconnaissable au **mini-fruit renflé** sous le bouton) et **2 à 3 fleurs mâles** sur la variété Père (tige fine droite sans renflement). Fermez délicatement la pointe de leurs pétales avec un bout de **ruban de masquage papier** (ou une pince à linge légère) pour empêcher les bourdons d'entrer à l'aube.
2. **Le lendemain tôt le matin (6 h 30 – 9 h)** : le pollen de courge perd vite sa viabilité sous la chaleur ! Cueillez les fleurs mâles ligaturées, retirez leurs pétales pour dégager la colonne d'étamines couverte de pollen jaune.
3. **Transfert du pollen** : ôtez le ruban de la fleur femelle et **frottez délicatement les étamines** (ou transférez au pinceau fin) sur les trois lobes charnus du **stigmate** central. Utiliser **2 à 3 fleurs mâles** assure une fécondation complète et des graines bien pleines.
4. **Fermeture et marquage** : refermez aussitôt la fleur femelle avec un ruban de masquage (les pétales faneront le soir même, signe qu'aucune abeille n'a pu contaminer le croisement), nouez une **ficelle colorée** autour du pédoncule avec une étiquette indélébile (`Mère × Père + date`), puis laissez le fruit **mûrir jusqu'à pédoncule sec + 3 à 4 semaines de post-maturation** à l'abri avant d'extraire les graines !

### Protocole 2 : Castration et croisement dirigé de la tomate

La fleur de tomate est hermaphrodite et s'autoféconde souvent avant même son plein épanouissement. Pour forcer un croisement propre `Mère A × Père B` :
1. **Choisir le bon stade sur la Mère** : repérez un bouton floral **encore clos**, aux pétales vert-jaune pâle (1 à 2 jours avant ouverture, lorsque ses propres anthères ne libèrent pas encore de pollen).
2. **Castration (émasculation)** : avec une pince à épiler fine désinfectée à l'alcool à 70°, écartez doucement les pétales et **retirez tout le cône d'étamines jaunes** sans blesser le **pistil vert fin** au centre.
3. **Pollinisation (immédiatement ou 24 h plus tard)** : prélevez une fleur bien ouverte et jaune vif sur le Père, tapotez ses anthères au-dessus d'un ongle propre ou d'une lame de verre sombre pour recueillir la fine poussière de pollen blanc-crème, puis **trempez doucement la pointe du stigmate castré** dans ce pollen (répétez le lendemain pour doubler les chances).
4. **Protection et preuve génétique** : glissez la grappe dans un petit sachet organza anti-bourdons et étiquetez (`Mère × Père`).

:::terrain L'astuce imparable du marqueur récessif chez la tomate
Comment savoir avec 100 % de certitude au printemps suivant que votre croisement a réussi (et qu'il n'y a pas eu autofécondation accidentelle de la mère) ? Choisissez autant que possible une **Mère portant un caractère récessif visible dès la plantule** — par exemple une tomate à **feuille pomme de terre (`cc`)** — et pollinisez-la par un **Père à feuille découpée normale (`CC`)**. Dès les 2ᵉ–3ᵉ vraies feuilles en godet, tous les vrais hybrides F1 (`Cc`) afficheront une feuille découpée normale : éliminez les rares plantules à feuille pomme de terre (autofécondations ratées) !
:::

## 4. Créer des *grex* et des *landraces* : sélectionner pour son propre terrain

Stabiliser une lignée pure en F7 est gratifiant, mais demande 7 ans et produit des plantes génétiquement uniformes : si un été caniculaire ou une nouvelle souche de mildiou survient, toute la lignée souffre en même temps. Une autre école de sélection paysanne — très ancienne en agriculture vivrière et popularisée pour les jardiniers par l'agronome américain **Joseph Lofthouse** — prend le chemin inverse : bâtir des **populations diversifiées localement adaptées**, ou ***landraces***.

### Comment bâtir une *landrace* en 3 étapes (courges, maïs, melons, haricots, tomates)

1. **Assembler un *grex* (creuset génétique)** : choisissez **5 à 20 variétés différentes** d'une même espèce, réputées pour des qualités complémentaires (précocité, résistance au froid, tolérance à la sécheresse, conservation, saveur). Plantez-les **mélangées côte à côte** pour maximiser les croisements spontanés entre elles (chez la tomate, incluez des lignées à **stigmate exserté** qui dépasse du cône d'étamines et favorise la pollinisation croisée par les bourdons !).
2. **Appliquer une sélection environnementale franche (« zéro béquille »)** : semez abondamment directement dans votre sol réel, **sans fongicides, sans engrais solubles et avec un arrosage minimal** (voire zéro arrosage après reprise sur courges *C. maxima* ou melons si c'est votre objectif !). Acceptez que 30 à 60 % des plants les plus fragiles échouent ou ne fructifient pas : c'est votre climat qui trie à votre place.
3. **Ressemer uniquement les gagnants savoureux** : parmi les survivants productifs, goûtez chaque fruit et ne conservez les graines que des plus délicieux, en mélangeant les graines d'au moins 15 à 30 individus.

En **3 à 5 saisons**, le résultat surprend tous les jardiniers qui l'essaient : votre population n'est pas uniforme visuellement (épis de maïs multicolores, courges de formes variées), mais elle germe en sol frais, résiste mieux aux à-coups météo et s'adapte en continu aux aléas climatiques ([Ch. 10.2](/cours/aleas-climatiques-resilience)) car sa richesse génétique reste ouverte !

## 5. Génétique des populations : éviter la consanguinité & animer une grainothèque

Garder les graines d'un unique pied de tomate fonctionne très bien sur une saison ; faire la même chose avec **un seul pied de maïs ou deux choux** provoque un effondrement biologique spectaculaire appelé **dépression de consanguinité**. Chez les plantes **allogames** (à fécondation croisée), chaque individu porte à l'état masqué (`Aa`) des dizaines de petits allèles récessifs défavorables : forcer la reproduction entre trop peu d'individus met ces défauts en double (`aa`), faisant chuter germination, taille, fertilité et résistance aux maladies.

Pour préserver la vitalité d'une variété sur le long terme, respectez l'**effectif efficace (`Ne`) minimal** de porte-graines (en mélangeant un nombre égal de graines par plant pour éviter qu'un seul pied géant ne domine tout le lot !) :

| Mode de fécondation | Espèces potagères types | Effectif minimal absolu *(survie court terme)* | Effectif recommandé *(conservation durable)* | Sensibilité à la consanguinité |
| --- | --- | --- | --- | --- |
| **Autogames stricts** | Haricot, pois, laitue, tomate (fleur fermée), blé | **6 à 10 plantes** | **15 à 25 plantes** | **Très faible** (supportent naturellement l'autofécondation). |
| **Allogames modérés / entomophiles** | Courges (*Cucurbita*), melons, concombres, fèves, poivrons, aubergines | **6 à 12 plantes** | **20 à 30 plantes** | **Faible à modérée** (les cucurbitacées tolèrent bien les petits effectifs, mais la diversité enrichit la vigueur). |
| **Allogames stricts (insectes ou vent)** | Choux, navets, radis, carottes, oignons, poireaux, betteraves, blettes, épinards | **20 à 40 plantes** | **60 à 100 plantes** | **Élevée** (baisse nette de vigueur en 2–3 générations sous 20 pieds). |
| **Anémophile très sensible** | **Maïs (*Zea mays*)**, seigle | **50 à 80 plantes** | **150 à 200 plantes** | **Extrême** (effondrement rapide sous 50 pieds : épis chétifs, plants albinos ou nains). |

### Résoudre l'espace grâce aux grainothèques et collectifs semenciers

Rares sont les jardins familiaux pouvant accueillir 200 pieds de maïs ou 80 porte-graines de carottes en fleur ! La solution paysanne est **collective** : un réseau local de **8 à 15 jardiniers** ou une **grainothèque** de médiathèque/association permet à chacun de ne multiplier qu'**une seule espèce allogame bien isolée** par an (ex. 25 carottes chez chacun × 4 jardins = 100 porte-graines mélangés à parts égales !).

Pour qu'une grainothèque reste qualitative (et évite les graines vieilles, non étiquetées ou croisées par erreur avec des courges ornementales toxiques !), adoptez une **fiche-sachet standardisée** indiquant toujours :
1. **Espèce (nom français + latin)** et **variété** (ou mention explicite *Landrace / Grex*).
2. **Année et lieu de récolte** (commune / climat) + **nombre de plantes porte-graines** (`Ne`).
3. **Mode de pollinisation** (isolée par distance/ensachage, pollinisée à la main, ou pollinisation libre).
4. **Test de germination rapide** (sur 10–20 graines sur papier humide avant dépôt si le lot a > 2 ans).

:::attention Rappel sécurité & cadre légal semences en France
- **Danger courges amères (cucurbitacines)** : ne mettez jamais en grainothèque des graines de *Cucurbita pepo* (courgettes, pâtissons, citrouilles) issues de pollinisation libre si des coloquintes ornementales poussent à moins de 500 m — le croisement produit des fruits toxiques très amers !
- **Cadre légal** : en France et en Europe, produire, échanger ou donner gratuitement ses semences reproductibles entre jardiniers amateurs (grainothèques, trocs) est parfaitement libre ; la vente professionnelle de semences reste encadrée par la réglementation semencière (Catalogue / semences paysannes cédées à des utilisateurs non professionnels, [Ch. 15.2](/cours/produire-semences-paysannes)).
:::

:::retenir Les 5 clés du jardinier sélectionneur
1. **Maîtriser Mendel sur le terrain** : `Rr × Rr` → **3 : 1** en F2 ; 2 caractères → **9 : 3 : 3 : 1** (`1/16` de doubles récessifs déjà fixés !).
2. **Dé-hybrider sans peur** : les F1 potagères sont fertiles ; semez large en **F2** (explosion de diversité), puis autofécondez et sélectionnez jusqu'en **F6–F7** (**97–98,4 %** homozygote fixé).
3. **Croiser proprement à la main** : courges ligaturées la veille et pollinisées à l'aube ; tomates castrées au bouton fermé (en utilisant un marqueur récessif comme la feuille pomme de terre côté mère).
4. **Oser les *grex* et *landraces*** : mélanger 5–20 variétés et laisser votre sol/climat trier les survivantes les plus goûteuses en 3–5 saisons.
5. **Protéger l'effectif `Ne`** : 10–20 pieds pour autogames, 60–100 pour choux/carottes/oignons, **150–200 pour le maïs** — à atteindre ensemble en grainothèque locale !
:::

## Atelier pratique : laboratoire de génétique potagère, dé-hybridation & effectif `Ne`

Explorez trois simulateurs interactifs : testez un **échiquier de Punnett** à 1 ou 2 caractères (ratios `3:1` et `9:3:3:1`), simulez la **fixation d'une F1 de F1 à F7** et vérifiez votre **effectif minimal anti-consanguinité** selon l'espèce :

{{widget:atelier-genetique-paysanne|Laboratoire de génétique potagère : échiquier de Punnett, dé-hybridation F1→F7 & effectif anti-consanguinité}}
