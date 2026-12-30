Chaque année en France, des millions de perceuses, bouilloires, chargeurs solaires, aspirateurs, pompes et outils sans fil partent à la benne pour un **cordon coupé à 2 cm de la poignée**, un **fusible thermique à 1 €**, un **condensateur bombé à 0,50 €** ou une **paire de charbons usés à 8 €**. Apprendre à diagnostiquer une panne calmement, à réaliser une soudure à l'étain propre et à gérer en sécurité les batteries modernes (`Li-ion` et `LiFePO₄`) prolonge de dix ans la vie de tout votre matériel tout en évitant deux accidents graves : l'électrocution sur condensateur chargé et l'incendie de batterie lithium. Ce chapitre prolonge les bases électriques du [Ch. 30.1](/cours/electricite-pratique-tableau-solaire-dc) et de la mécanique ([Ch. 30.4](/cours/mecanique-legere-moteurs-velo-soudure)).

{{figure:electronique-reparation-soudure-bms.webp|Planche 1 — Poste de réparation électronique : fer à souder thermostaté, tresse à dessouder, condensateur bombé sur carte, charbons de moteur et pack batterie LiFePO₄ avec BMS|Illustration détaillée d'un poste de dépannage électronique avec fer à souder thermostaté, tresse à dessouder, carte électronique à condensateur bombé, charbons moteur et pack LiFePO₄ avec BMS}}

## 1. Démarche méthodique de dépannage : 80 % des pannes sont simples !

Avant de sortir le fer à souder, un bon réparateur observe, protège sa vie, puis suit l'énergie depuis la prise jusqu'au moteur ou à la carte électronique.

:::attention DANGER MORTEL : débrancher du 230 V ET vérifier les condensateurs haute tension !
1. **Débranchez toujours physiquement la prise secteur** avant d'ouvrir un appareil (ne faites jamais confiance à un interrupteur !).
2. **Condensateurs chargés** : même prise débranchée depuis plusieurs minutes, le gros condensateur primaire d'une **alimentation à découpage** (chargeur, téléviseur, onduleur, carte lave-linge) conserve **`325 V` continus** (`230 × √2`). Pire, celui d'un **four à micro-ondes** stocke **`2 000 à 2 200 V`** à forte énergie, **mortels instantanément** : **n'ouvrez JAMAIS le compartiment haute tension d'un micro-ondes !**
3. Sur toute carte reliée au secteur, mesurez d'abord la tension continue (`V=`) aux bornes des gros condensateurs au multimètre avant d'y poser les doigts ; s'il reste une tension, déchargez lentement via une **résistance de décharge isolée (`1 à 10 kΩ / 5 W`)** — jamais en court-circuitant au tournevis (arc électrique destructeur).
:::

### Étape 1 : l'inspection visuelle et olfactive (la moitié du diagnostic !)

Ouvrez l'appareil hors tension sous un bon éclairage (loupe ou zoom de smartphone) et recherchez dans l'ordre ces **cinq classiques** :
1. **Cordon secteur et presse-étoupe** : dans 30 % des outils électroportatifs (perceuse, meuleuse, aspirateur), un conducteur de cuivre s'est cassé à l'intérieur de la gaine par flexions répétées juste à la sortie de la poignée !
2. **Fusible grillé** (verre ou céramique) ou piste fusible fondue : s'il est noirci à l'intérieur, un court-circuit franc existe en aval — ne remplacez **jamais** un fusible par un calibre supérieur ni par un fil de cuivre, et cherchez la cause avant remise sous tension.
3. **Condensateur électrolytique bombé ou fuyard** : panne n° 1 des cartes d'alimentation de 5 à 10 ans (chargeurs, régulateurs, électroménager). Son dessus métallique rainuré en croix doit être **rigoureusement plat** ; s'il est bombé, gonflé ou souillé d'une croûte brune, son électrolyte a séché. Remplacez-le par un modèle de **même capacité (`µF`)**, de **tension égale ou supérieure (`≥ V`)**, en respectant la **polarité** (bande claire = borne `−`) et en choisissant la qualité **`105 °C Low ESR`**.
4. **Soudure sèche / fissurée** : un fin anneau sombre craquelé autour de la patte d'un composant lourd ou chaud (relais, transformateur, prise d'alimentation) coupe le contact par intermittence — il suffit souvent de la refondre proprement avec un peu d'étain neuf !
5. **Trace noire, composant éclaté ou oxydation** : varistance d'entrée explosée après un orage, insecte court-circuitant deux pistes, ou connecteur déclipsé par les vibrations.

### Étape 2 : les 5 contrôles décisifs au multimètre

Un multimètre numérique fiable à 25–40 € (catégorie `CAT III 600 V`, [Ch. 30.1](/cours/electricite-pratique-tableau-solaire-dc)) résout la quasi-totalité des pannes courantes :

| Organe testé | Réglage multimètre | Condition du test | Valeur normale ou composant HS |
| --- | --- | --- | --- |
| **Cordon, interrupteur, fusible thermique** | Continuité (`bip` / `Ω`) | **Hors tension**, appareil débranché. | `< 1 Ω` (bip franc) = bon ; `OL` (circuit ouvert) = coupé ! *Note :* un **fusible thermique** (`150–240 °C` sur bouilloire/cafetière) se remplace par **sertissage à manchon**, **jamais soudé au fer** (la chaleur le déclenche !). |
| **Résistance chauffante** (bouilloire, four, lave-linge) | Ohmmètre (`Ω`) puis calibre `MΩ` | **Hors tension**, au moins une cosse débranchée. | `R ≈ U² / P` (par ex. `2 000 W` sous `230 V` → `≈ 26 Ω`). `OL` = résistance coupée. Entre broches et masse/terre : doit afficher `OL` infini (sinon fuite à la terre faisant sauter le différentiel `30 mA` !). |
| **Charbons (balais moteur)** (perceuse, meuleuse, lave-linge) | Contrôle visuel + continuité collecteur | **Hors tension**, capots porte-balais ouverts. | Longueur graphite `> 6 mm`, coulissant librement sous ressort. Usés (`< 5 mm`) ou bloqués → étincelles bleues, moteur muet ou intermittent ; remplacer la paire (`5–12 €`) ! |
| **Alimentation DC / bloc secteur** | Voltmètre continu (`V=`) | Sous tension (côté basse tension uniquement). | Tension conforme à l'étiquette (`5 V`, `12 V`, `24 V` à `±5 %`). `0 V` ou tension instable = bloc ou condensateur secondaire HS. |
| **Diode / pont redresseur** | Test diode (`→\|+`) | **Hors tension**, idéalement une patte dessoudée. | `0,5–0,7 V` en sens passant (`0,2–0,4 V` pour une diode Schottky) et `OL` en sens inverse. `0,00 V` dans les deux sens = diode en **court-circuit** ! |

## 2. Soudure à l'étain propre : réussir un brasage électronique durable

Une mauvaise soudure ne tient pas mécaniquement et crée des faux contacts impossibles à tracer. Réussir une soudure d'aspect professionnel repose sur **quatre règles thermiques simples**.

### Le poste de soudure juste & les consommables

- **Fer à souder thermostaté (`45` à `70 W`)** réglé entre **`320 °C` et `360 °C`** : fuyez les fers non régulés premier prix qui surchauffent à 450 °C et décollent les pistes de cuivre ! Préférez une **panne biseautée ou burin plat (`1,6` à `2,4 mm`)** : sa surface plate transfère trois fois mieux la chaleur qu'une pointe aiguille ultra-fine.
- **Fil d'étain électronique à âme décapante (flux colophane)** : diamètre **`0,8` ou `1,0 mm`**, alliage sans plomb **`Sn99Cu1`** ou `SAC305` (fusion ~`217–227 °C`, idéal à `345–360 °C` ; l'ancien alliage au plomb `Sn60Pb40` fondait à 183 °C mais est restreint pour toxicité — aérez toujours la pièce pour évacuer les fumées de flux et lavez-vous les mains après séance !). N'utilisez **JAMAIS** de pâte décapante acide de plomberie en électronique : elle ronge les pistes de cuivre en quelques semaines !
- **Laine de laiton** (nettoie la panne sans choc thermique contrairement à l'éponge détrempée), **flux électronique en seringue/stylo**, **tresse à dessouder** imprégnée de flux, **pompe à dessouder** et **gaine thermorétractable** (pensez toujours à l'enfiler sur le fil **AVANT** de souder !).

### Le geste exact en 4 secondes (et les défauts à reconnaître)

1. **Nettoyer et étamer la panne** : plongez la panne chaude dans la laine de laiton puis déposez un très mince film d'étain frais — c'est ce film liquide qui crée le pont thermique.
2. **Chauffer pastille ET patte simultanément (`1–2 s`)** : plaquez la face plate de la panne contre la pastille cuivre du circuit ET contre la patte du composant. **Erreur fatale du débutant : fondre une boule d'étain sur la panne du fer puis essayer de la « coller » sur une patte froide !** Le flux s'évapore avant le contact et l'étain ne mouille pas le métal.
3. **Apporter le fil d'étain côté opposé (`1 s`)** : touchez la jonction chaude (pas seulement la panne) avec le fil d'étain ; le métal liquide file instantanément à 360° par capillarité.
4. **Retirer le fil puis le fer, et ne pas bouger (`2–3 s`)** : toute vibration pendant la solidification crée une soudure cristallisée fragile.

- **Soudure réussie** : beau ménisque concave en **petit volcan lisse et brillant** (ou satiné homogène en sans-plomb), enveloppant toute la patte sans boursouflure.
- **Soudure froide / sèche** : boule grise, mate, grumeleuse ou collée d'un seul côté qui casse à la moindre vibration → ajoutez une pointe de flux et refondez proprement 2 secondes !
- **Dessouder sans arracher les pistes** : ajoutez paradoxalement un **soupçon d'étain neuf** (qui apporte du flux frais et fluidifie la fusion), puis aspirez d'un coup sec à la **pompe à dessouder** ou plaquez la **tresse à dessouder** sous la panne pour pomper l'étain par capillarité. Ne tirez jamais sur un composant tant que ses pattes ne bougent pas librement dans les trous !

{{schema:diagnostic-panne-soudure-etain-bms}}

## 3. Batteries modernes : `Li-ion (NMC/NCA)` et `LiFePO₄`, et rôle vital du BMS

Perceuses, lampes frontales, vélos électriques, stations solaires de secours ([Ch. 30.1](/cours/electricite-pratique-tableau-solaire-dc), [Ch. 31.4](/cours/resilience-coupures-crise-radio-autonomie)) : les batteries au lithium équipent désormais toute la vie quotidienne et l'autonomie énergétique. Or **deux grandes familles chimiques très différentes** coexistent, avec des tensions incompatibles et des niveaux de sécurité radicalement distincts.

### Tensions exactes par cellule et chimies comparées

Ne confondez jamais un chargeur `Li-ion` et un chargeur `LiFePO₄` : une surcharge de seulement `0,4 V` par cellule détruit la chimie ou déclenche un incendie !

| Critère technique | **`Li-ion` (`NMC` / `NCA`)** (cellules 18650/21700, outils, vélos, téléphones) | **`LiFePO₄` (LFP — Lithium Fer Phosphate)** (stockage solaire maison, stations autonomes) |
| --- | --- | --- |
| **Tension nominale / cellule** | **`3,6` à `3,7 V`** | **`3,2 V`** (courbe très plate entre 20 % et 80 % : `3,20–3,32 V`) |
| **Tension pleine charge (100 %)** | **`4,20 V`** (jamais `> 4,25 V` !) | **`3,60` à `3,65 V`** (repos ~`3,35–3,40 V` à 100 %) |
| **Tension coupure basse (0 %)** | **`2,8` à `3,0 V`** (destruction irréversible `< 2,5 V`) | **`2,50 V`** (coupure prudente d'usage : `2,8–3,0 V`) |
| **Densité énergétique** | Élevée (`180–260 Wh/kg`) : compacte et légère. | Modérée (`120–160 Wh/kg`) : un peu plus lourde. |
| **Durée de vie (cycles complets)** | `500` à `1 000 cycles` (à 80 % de capacité). | **`3 000` à `6 000+ cycles`** (10 à 15 ans en solaire !). |
| **Sécurité thermique (incendie)** | **Risque d'emballement thermique violent** si perforation, court-circuit ou surcharge (libère son propre `O₂` → feu auto-entretenu). | **Sécurité intrinsèque remarquable** : liaison chimique `P−O` très stable, pas d'explosion ni d'emballement en flammes à la perforation. |

En **assemblage série (`nS`)**, les tensions s'additionnent : un pack solaire « `12 V` » `LiFePO₄` comporte **`4S`** (`4 × 3,2 = 12,8 V` nominal, `14,6 V` max) ; un « `24 V` » `LiFePO₄` = **`8S`** (`25,6 V`) ; un « `48 V` » solaire = **`16S`** (`51,2 V`) ; un pack outil « `18 V` » `Li-ion` = **`5S`** (`18,5 V` nominal, `21,0 V` plein) ; un vélo « `36 V` » `Li-ion` = **`10S`** (`36–37 V` nominal, `42,0 V` plein).

### Le BMS (*Battery Management System*) : le garde du corps obligatoire

Aucune batterie lithium multi-cellules ne doit fonctionner sans **BMS** relié à chaque jonction de cellule. Ce circuit électronique assure **cinq fonctions vitales** :
1. **Coupure surtension (*OVP*)** dès qu'une seule cellule atteint `4,20 V` (`Li-ion`) ou `3,65 V` (`LiFePO₄`).
2. **Coupure sous-tension (*UVP*)** pour empêcher une décharge profonde destructrice.
3. **Protection surintensité & court-circuit** (interruption en quelques millisecondes).
4. **Équilibrage des cellules (*balancing*)** : si une cellule dérive plus haut que ses voisines, le BMS dissipe ou transfère son excès en fin de charge pour conserver 100 % de la capacité du pack.
5. **Protection thermique par sonde `NTC`**, en particulier la **coupure de charge sous `0 °C`** !

### Le tueur silencieux d'hiver : le *lithium plating* (charge sous `0 °C`)

Voici une règle physique trop souvent ignorée dans les ateliers non chauffés, cabanons et installations solaires de montagne : **ne chargez JAMAIS une batterie `LiFePO₄` (ni `Li-ion`) lorsque ses cellules sont à une température `≤ 0 °C` !**

En dessous de `0 °C`, la vitesse de diffusion des ions lithium dans l'anode en graphite chute brutalement : au lieu de s'intercaler proprement, les ions se déposent en surface sous forme de **lithium métallique pur (*lithium plating*)** formant des aiguilles microscopiques (**dendrites**). En un seul matin de gel ensoleillé sur un panneau solaire sans sonde de coupure, la batterie perd définitivement une grande partie de sa capacité et développe un risque de court-circuit interne ! Notez bien la nuance : **décharger** modérément par temps froid (`−10 °C`) reste généralement toléré ; c'est la **CHARGE sous `0 °C`** qui est strictement interdite ! Solution : installer vos batteries solaires dans un local isolé hors gel (`> 5 °C`) et exiger un BMS muni d'une **coupure basse température (`Low-Temp Charge Cut-off`)** testée.

### Stockage longue durée & conduite face à une batterie gonflée ou en feu

- **Stockage longue durée optimal (`40` à `60 %` de charge `SoC`)** : une batterie rangée tout l'hiver **à 100 %** (ou au chaud `> 30 °C`) vieillit chimiquement deux à trois fois plus vite ; rangée **à 0 %**, l'autodécharge du BMS la fait chuter sous `2,0 V/cellule`, la tuant définitivement ! Stockez vos packs outils, vélos et stations de secours à **`40–60 %` de charge** (`≈ 3,75–3,85 V/cell` en `Li-ion`, `≈ 3,28–3,32 V/cell` en `LiFePO₄`), au sec entre **`10` et `20 °C`**, avec un petit contrôle tous les 3 à 6 mois.

:::attention Batterie gonflée ou emballement thermique : réflexes absolus !
- **Batterie gonflée (cellule souple *pouch* de téléphone, drone, batterie externe *powerbank*)** : le gonflement provient de gaz inflammables et toxiques issus de la décomposition de l'électrolyte. **Ne la rechargez JAMAIS, ne la percez JAMAIS, ne l'écrasez JAMAIS !** Déposez-la calmement à l'extérieur (loin des matières combustibles, dans un seau métallique rempli de sable sec ou un récipient ininflammable) puis confiez-la à une déchèterie ou borne de recyclage batteries agréée.
- **Emballement thermique (`Li-ion NMC` qui siffle, fume blanc/gris ou s'enflamme)** : évacuez immédiatement la pièce (les fumées contiennent du **fluorure d'hydrogène `HF`**, gaz hautement toxique !), appelez le **`18` ou `112`**. Une petite batterie de téléphone peut être noyée dans un grand seau d'eau dehors (si accessible sans risque) ; sur un vélo électrique ou gros pack en feu, un extincteur domestique classique ne suffit pas car la chimie produit son propre oxygène — seul un **refroidissement massif à grande eau par les pompiers** stoppe la réaction ! Ne rechargez jamais une grosse batterie `Li-ion` la nuit sans surveillance dans une entrée qui bloque votre seule sortie.
:::

:::terrain Monter un poste de réparation électronique fiable pour moins de 90 €
Quatre achats sobres suffisent à réparer 80 % des pannes domestiques pendant vingt ans : (1) un **multimètre numérique `CAT III 600 V`** avec testeur de continuité sonore (~30 €) ; (2) un **fer à souder thermostaté `60 W`** à panne burin `2 mm` + laine de laiton (~30 €) ; (3) une bobine d'**étain sans plomb `Sn99Cu1` Ø `0,8 mm`** + tresse à dessouder + pompe + seringue de flux + assortiment de gaines thermorétractables (~20 €) ; (4) un jeu d'embouts de vissage de sécurité (`Torx` percés, `Tri-wing`, `Pozidriv`, ~10 €) pour ouvrir proprement les boîtiers sans casser leurs clips.
:::

:::retenir Les 5 règles d'or de l'électronique pratique & sécurité batteries
1. **Sécurité électrique absolue** : débrancher physiquement du `230 V`, **mesurer et décharger les gros condensateurs** (résistance isolée, jamais au tournevis) et **ne jamais ouvrir la haute tension d'un micro-ondes (`2 000 V`)**.
2. **80 % des pannes sont simples** : inspecter cordon/presse-étoupe, fusible, **condensateur bombé** (remplacer en `105 °C Low ESR`), soudure sèche ; tester continuité (fusible thermique **serti, jamais soudé**), résistance (`R = U²/P`) et **charbons moteur (`< 5 mm`)**.
3. **Soudure à l'étain propre (`320–360 °C`)** : panne burin étamée chauffant **pastille + patte simultanément**, étain amené côté opposé pour un **volcan lisse brillant** ; jamais de flux acide de plomberie ni de goutte collée à froid !
4. **`Li-ion (3,0–4,2 V)` contre `LiFePO₄ (2,5–3,65 V)` & BMS** : ne jamais mélanger chargeurs ni fonctionner sans BMS ; **zéro CHARGE sous `0 °C`** (*lithium plating* destructeur !) ; stockage longue durée à **`40–60 % SoC`** au frais.
5. **Risque incendie lithium** : préférer le **`LiFePO₄`** pour le stockage solaire fixe ; isoler dehors toute batterie gonflée (sans percer ni charger) et évacuer face aux fumées toxiques d'un emballement `Li-ion`.
:::

## Atelier pratique : arbre de diagnostic de panne & simulateur Batteries / BMS

Explorez notre **assistant de diagnostic d'appareil en panne** pour identifier les contrôles prioritaires hors tension, puis testez le **simulateur de sécurité et stockage des batteries `Li-ion` / `LiFePO₄`** (chimie, nombre de cellules `S`, tension mesurée et température) pour vérifier l'état de charge (`SoC`), les coupures BMS et les alertes gel/surtension :

{{widget:atelier-electronique-bms|Arbre de diagnostic de panne & simulateur sécurité/stockage batteries Li-ion et LiFePO₄}}
