Avant de planter un verger, de creuser une mare, de tracer une baissière ou de signer un compromis d'achat rural ([Ch. 26.1](/cours/foncier-rural-safer-bail-diagnostics)), une compétence évite dix ans d'erreurs coûteuses : **savoir lire le relief, le cadastre et les données cartographiques publiques**. Une parcelle qui paraît « presque plate » à l'œil nu peut afficher une pente de `6 %` capable d'éroder un sol nu au premier orage, occuper un thalweg gélif, recouvrir une ancienne mare comblée dans les années 1960 ou se trouver en zone d'aléa fort argiles.

De la **carte topographique IGN au 1:25 000** et de la **boussole à plaquette** — fiables sans réseau ni batterie — aux **portails publics français gratuits**, à **QGIS** enrichi du **LIDAR HD IGN** et aux outils **100 % hors ligne** sur le terrain, voici la boîte à outils complète du cartographe paysan.

{{figure:carte-topographique-ign-boussole.webp|Planche 1 — Outils du cartographe paysan : extrait de carte topographique à courbes de niveau montrant crêtes et thalwegs, boussole à plaquette transparente alignée sur le Nord, règle-rapporteur et carnet de relevés de pente|Illustration naturaliste aquarelle d'une carte topographique avec courbes de niveau, boussole à plaquette transparente et carnet de terrain}}

## 1. Lire une carte topographique IGN au 1:25 000 comme un topographe

En France, la **carte IGN Série Bleue / TOP 25** au **`1:25 000`** condense tout ce qui gouverne l'eau, les microclimats et l'accès d'un terrain : altitude, pentes, sources, fossés, haies, chemins ruraux et occupation du sol.

### 1.1. Échelles et conversions immédiates

Au **`1:25 000`**, `1 cm` sur la carte égale **`25 000 cm` = `250 m`** sur le terrain (`4 cm = 1 km`, `1 mm = 25 m`). Voici les cinq échelles utiles de la région au carré potager ([Ch. 20.1](/cours/design-global-terrain-masterplan-flux)) :

| Échelle | `1 cm` sur la carte | `1 mm` | Usage concret sur le terrain |
| --- | --- | --- | --- |
| **`1:100 000`** | **`1 000 m` (`1 km`)** | `100 m` | Déplacements locaux, grands bassins versants. |
| **`1:25 000`** *(IGN TOP 25)* | **`250 m`** | `25 m` | Orientation, forêts, sources, bassins versants, recherche foncière. |
| **`1:5 000`** | **`50 m`** | `5 m` | Plan global d'une ferme (`5–30 ha`), haies, chemins, parcs. |
| **`1:1 000`** *(plan de ferme)* | **`10 m`** | `1 m` | Masterplan de micro-ferme (`0,5–3 ha`), verger, mare, réseau PEHD. |
| **`1:500`** *(plan de masse)* | **`5 m`** | `0,5 m` | Planches permanentes de `80 cm`, serres, dossiers d'urbanisme. |

### 1.2. Courbes de niveau, courbes maîtresses et équidistance

Les **courbes de niveau** (isohypses, en bistre sur carte IGN) relient tous les points de **même altitude** (système NGF).
- **Équidistance** : dénivelé constant séparant deux courbes normales consécutives — **`5 m`** en plaine et collines douces, **`10 m`** en montagne (toujours indiquée dans la légende !).
- **Courbes maîtresses** : une courbe sur cinq est épaissie et cotée (tous les `25 m` ou `50 m`). **Repère instantané** : sur les cartes IGN, les chiffres d'altitude sont orientés **le haut des chiffres vers l'amont (le sommet)** !
- **Densité = pente** : courbes **serrées** → pente raide ; courbes **espacées** → plateau ou pente douce. Des courbes concentriques fermées indiquent un **sommet** (ou une **cuvette fermée / doline** gélive si de petits tirets pointent vers l'intérieur).

### 1.3. Calcul exact de la pente (% et degrés) et aptitude agronomique

Ne confondez jamais pourcentage de pente et degrés :
- **`pente (%) = (dénivelé Δh en m / distance horizontale D en m) × 100`**
- **`angle (°) = arctan(dénivelé Δh / distance horizontale D)`**

**Exemple concret au `1:25 000` (équidistance `5 m`)** : `2,4 cm` sur la carte donnent `D = 2,4 × 250 = 600 m` horizontaux ; `6` intervalles donnent `Δh = 30 m`. La pente vaut `(30 / 600) × 100 = 5,0 %` (`2,9°`). Retenez le repère physique absolu : **une pente de `100 %` égale `45°`** (`1 m` vertical / `1 m` horizontal), jamais un mur vertical de `90°` !

| Classe de pente | Angle | Comportement hydrologique & mécanique | Vocations agronomiques recommandées |
| --- | --- | --- | --- |
| **`< 2 %`** | `< 1,1°` | Écoulement très lent ; risque hydromorphe en argile l'hiver. | Maraîchage sur planches légèrement bombées, fossés doux (`0,5–1 %`). |
| **`2 à 5 %`** | `1,1–2,9°` | Drainage naturel optimal et faible érosion sous couvert. | **Zone reine** du maraîchage bio, planches en courbes de niveau, serres. |
| **`5 à 10 %`** | `2,9–5,7°` | Ravinement rapide sur sol nu ou travaillé dans le sens de la pente ! | **Idéal pour baissières (*swales*) et keyline** ([Ch. 19.4](/cours/hydrologie-keyline-mares-sources)), verger enherbé. |
| **`10 à 15 %`** | `5,7–8,5°` | Dévers délicat pour les engins ; érosion sévère à nu. | Petites terrasses manuelles, verger haute-tige, petits fruits paillés, pâturage. |
| **`15 à 25 %`** | `8,5–14°` | Risque de glissement d'une baissière profonde en argile. | Terrasses pierre sèche ou fascines, agroforesterie enherbée, ovins/caprins. |
| **`> 25 %`** | `> 14°` | Instable et non mécanisable en sécurité. | **Forêt paysanne, trognes, châtaigneraie** ([Ch. 19.1](/cours/sylviculture-paysanne-trognes-bois)) et biodiversité. |

### 1.4. Distinguer crête et thalweg et tracer un bassin versant

La **règle du « V » des courbes de niveau** décode instantanément le trajet de l'eau et de l'air froid :
- **Thalweg (vallon d'écoulement)** : le **V (ou U) des courbes pointe toujours vers l'AMONT** (altitudes élevées). L'eau s'y concentre, le sol y est plus frais mais l'air froid nocturne y glisse (poches de gel).
- **Crête / croupe (ligne de partage des eaux)** : le **U ou V pointe vers l'AVAL** (altitudes basses). Les eaux divergent ; le sol y est plus sec, ventilé et moins gélif.

**Délimiter un bassin versant en 4 gestes** (mares, baissières, fossés — [Ch. 19.4](/cours/hydrologie-keyline-mares-sources)) :
1. Pointez l'**exutoire** (emplacement exact de la future mare ou du fossé).
2. Remontez des deux côtés **perpendiculairement aux courbes de niveau** (l'eau suit toujours la ligne de plus grande pente, orthogonale aux isohypses).
3. Suivez les **lignes de crête** encadrant le vallon jusqu'au point haut qui referme le périmètre.
4. Calculez le ruissellement d'orage : **`Volume ruisselé (L) = Surface (m²) × Pluie (mm) × Coefficient C`**. Sur prairie/forêt filtrante (`C ≈ 0,10–0,15`), un orage de `50 mm` sur `1 ha` (`10 000 m²`) apporte **`50–75 m³`** ; sur argile saturée ou sol cultivé (`C ≈ 0,30–0,40`), **`150–200 m³`** dévalent à l'exutoire — imposant un **déversoir de trop-plein large et enherbé** !

{{schema:courbes-niveau-bassin-versant}}

## 2. Boussole à plaquette, azimut, déclinaison magnétique et triangulation

Complément indispensable de l'orientation solaire et stellaire ([orientation sans GPS](/cours/meteo-terrain-orientation-sans-gps)), la **boussole à plaquette transparente** relie la carte papier au terrain réel en toutes conditions. Elle comprend : la **plaquette graduée** avec sa **flèche de direction** fixe, le **cadran mobile (`0°–360°`)** portant les **lignes méridiennes parallèles** et la **flèche d'orientation rouge (« garage »)**, et l'**aiguille aimantée** (pointe rouge vers le Nord magnétique).

### 2.1. Mesurer un azimut carte et le suivre sur le terrain (3 gestes exacts)

1. **Plaquette sur carte** : posez le bord long reliant le départ `A` à l'objectif `B`, **flèche de direction pointée vers `B`** (à l'envers = erreur de `180°` !).
2. **Cadran vers le Nord carte** : **sans regarder l'aiguille**, tournez le cadran jusqu'à aligner ses lignes méridiennes sur les verticales Nord-Sud de la carte (« garage » rouge vers le haut). Lisez l'**azimut carte** face au repère.
3. **Suivi sur le terrain** : tenez la boussole à plat loin de tout métal et **pivotez sur vous-même** jusqu'à superposer la pointe rouge de l'aiguille dans le « garage ». La flèche de direction vise `B` ! Choisissez un repère visuel dans cet axe, avancez jusqu'à lui, puis répétez. *(En sens inverse **terrain → carte** : visez un amer, alignez le garage sur l'aiguille, posez le bord sur votre position et pivotez toute la plaquette jusqu'à aligner les lignes du cadran sur le Nord carte).*

### 2.2. Déclinaison magnétique et triangulation simple

L'écart angulaire entre le Nord géographique (carte) et le Nord magnétique (aiguille) s'appelle la **déclinaison magnétique**. En France métropolitaine (2025–2027), elle reste faible, allant d'environ **`0°`** (pointe bretonne, autour de `−0,5°` à `0°`) à **`+4° Est`** (Alsace, Alpes, Corse), en dérivant d'environ `+0,15° à +0,20°/an` vers l'Est *(elle atteint `10°–20°` ailleurs dans le monde)*.
- **Formule exacte (Est `+`, Ouest `−`)** : **`Azimut carte = Azimut magnétique + Déclinaison`**, donc pour passer de la **carte au terrain** : **`Azimut magnétique = Azimut carte − Déclinaison`** (ex. `120°` carte avec `+2° Est` → suivre **`118°`** à la boussole). À `3°`, l'oublier décale votre arrivée de **`52 m` par kilomètre** !
- **Piège métallique** : clôture fer, smartphone, sécateur, montre aimantée ou voiture dévient l'aiguille de **`15° à 90°`** — tenez-vous toujours à `3–5 m` de tout métal.
- **Triangulation (relèvement)** : visez **2 ou 3 amers** identifiés sur carte (clocher, château d'eau, sommet, écartés de `60°–120°`), convertissez en azimut carte (`+ Déclinaison`), calculez le **contre-azimut** (`± 180°`) et tracez les droites depuis chaque amer : leur intersection (« chapeau ») donne votre position !

## 3. Les 4 portails publics français gratuits : audit complet avant tout projet

La France met librement en ligne des données géographiques de premier ordre. Croiser ces quatre portails gratuits résout 90 % des questions foncières, agronomiques et réglementaires :

| Portail public gratuit | Couches et fonctions clés | Utilité concrète pour votre parcelle |
| --- | --- | --- |
| **Géoportail IGN** (`geoportail.gouv.fr`) & **Remonter le temps** (`remonterletemps.ign.fr`) | Orthophotos `20 cm`, carte TOP 25, cadastre, courbes de niveau, **RPG** (cultures agricoles voisines), **photos aériennes 1950–1965**, carte d'État-Major (1820–1866), Cassini. | Déceler d'**anciennes mares/sources comblées**, haies arrachées, chemins ruraux, remblais récents et connaître les cultures conventionnelles ou bio voisines. |
| **Cadastre** (`cadastre.gouv.fr`) | Feuilles cadastrales, références (`commune / section / n°`), surfaces fiscales au m², mesures et export PDF à l'échelle. | Vérifier l'accès à la voie publique, identifier une parcelle (mairie / publicité foncière), préparer un bail rural ou dossier d'urbanisme ([Ch. 33.2](/cours/reglementations-habitat-urbanisme)). |
| **InfoTerre — BRGM** (`infoterre.brgm.fr`) | Cartes **géologiques `1:50 000`**, **Banque du Sous-Sol (BSS)** (coupes réelles des forages voisins !), nappes et cavités. | Connaître la **roche-mère** (calcaire, granite, argile → pH et drainage) et la **profondeur de la nappe** avant tout projet de puits ([Ch. 31.1](/cours/eau-potable-filtration-puits-sanitaire)). |
| **Géorisques** (`georisques.gouv.fr`) | **PPRI** (inondation), **RGA** (Retrait-Gonflement des Argiles), **OLD** (Obligations Légales de Débroussaillement `50 m`, [Ch. 35.5](/cours/securite-incendie-ramonage-old-inondations)), sismicité, radon, **BASOL / CASIAS** (anciens sites industriels). | Écarter un terrain inondable, un sol argileux à fondations coûteuses, une lourde contrainte OLD ou une ancienne friche polluée. |

:::attention Cadastre fiscal ≠ bornage juridique de propriété !
Ne plantez jamais une clôture ou des fruitiers en vous fiant uniquement au trait rouge de Géoportail ou `cadastre.gouv.fr`. **Le plan cadastral est un document fiscal** qui peut présenter **`0,50 m` à `3 m` d'écart** en zone rurale ancienne ! En droit français, **seul le bornage contradictoire par un géomètre-expert** (matérialisé par des bornes physiques) fixe juridiquement la limite séparative. Contrôlez toujours servitudes de passage, zones humides et risques Géorisques avant toute signature.
:::

## 4. Initiation pratique à QGIS (SIG libre) et au MNT LIDAR HD gratuit

Dès que votre terrain dépasse quelques milliers de mètres carrés, **QGIS** (`qgis.org`, logiciel libre et gratuit) permet d'assembler un **fond de plan de ferme précis au décimètre** en 5 étapes simples :

1. **Choisissez la bonne projection : `EPSG:2154` (RGF93 / Lambert-93)** : projection métrique officielle en France métropolitaine permettant des mesures exactes en mètres et en m² (évitez de mesurer des surfaces en degrés `WGS84 / EPSG:4326`).
2. **Chargez les flux gratuits de la Géoplateforme IGN (`data.geopf.fr`)** : ajoutez le flux WMTS public dans le panneau Explorateur pour afficher orthophotos `20 cm`, cadastre vectoriel et carte TOP 25.
3. **Exploitez le MNT LIDAR HD gratuit de l'IGN (`cartes.gouv.fr` / `geoservices.ign.fr`)** : le balayage laser aéroporté **LIDAR HD** traverse même la canopée forestière et fournit gratuitement un **Modèle Numérique de Terrain (MNT) à résolution `0,50 m` ou `1 m`** ! Dans QGIS :
   - **`Raster → Extraction → Courbes de niveau`** à équidistance **`0,5 m` ou `1 m`** (au lieu de `5 m` sur la carte papier !) pour tracer baissières, mares et micro-thalwegs ;
   - **`Raster → Analyse → Ombrage` (*Hillshade*)** et **`Pente`** pour révéler anciens talus, murets enfouis et rigoles invisibles sur photo aérienne.
4. **Numérisez vos couches en GeoPackage (`.gpkg`)** : créez une couche **Polygones** (blocs de planches, vergers, parcs avec calcul automatique des surfaces), une couche **Lignes** (clôtures, tuyaux PEHD, chemins avec longueurs automatiques) et une couche **Points** (arbres avec variété/porte-greffe, vannes, sondages de sol).
5. **Exportez pour le terrain** : imprimez un plan PDF à l'échelle **`1:500` ou `1:1 000`** (avec barre d'échelle et flèche Nord) et exportez vos repères en **`.gpx`** pour votre téléphone hors ligne.

## 5. Usage terrain 100 % hors ligne et résilience papier

En zone blanche ou lors d'une panne réseau ([Ch. 35.6](/cours/resilience-coupures-crise-radio-autonomie)), une panoplie cartographique fiable associe logiciel libre et secours papier :
- **OsmAnd** (très complet : cartes OpenStreetMap hors ligne, courbes de niveau, cartes de pentes, import/enregistrement natif de fichiers **GPX**) et **Organic Maps** (léger, rapide, sans pistage, idéal en secours). Téléchargez toujours votre région en Wi-Fi **avant** de partir !
- **Précision réelle du GPS smartphone (`3 à 8 m`)** : même en captant GPS + Galileo + GLONASS, un téléphone offre `3–8 m` de précision horizontale en champ libre (`10–25 m` sous forêt humide ou vallée encaissée). Parfait pour cartographier une parcelle ou retrouver une source ; **insuffisant pour implanter une borne ou la pente de `0,5 %` d'une baissière** (qui se piquette au niveau à eau transparent, optique ou laser).
- **Autonomie et secours papier** : activez le **mode avion** sur le terrain — la puce GNSS est un récepteur passif qui fonctionne parfaitement en mode avion en économisant **`60–70 %` de batterie** ! Emportez une batterie externe et **toujours une sauvegarde papier imprimée** (carte IGN `1:25 000` ou plan QGIS `1:1 000`) en **porte-carte étanche** avec votre boussole à plaquette.

:::terrain Mini-audit cartographique en 45 minutes avant toute visite de terrain
1. **15 min sur Géoportail + « Remonter le temps »** : comparez l'orthophoto actuelle, le cadastre et les courbes de niveau avec les **photos de 1950–1965** et la carte d'État-Major (anciennes mares, haies, sources, remblais).
2. **10 min sur Cadastre + Géorisques** : relevez les numéros de parcelles et vérifiez les 4 points de vigilance (**PPRI inondation**, **RGA argiles**, **OLD `50 m` incendie** et **CASIAS/BASOL pollution**).
3. **10 min sur InfoTerre BRGM** : identifiez la roche-mère et consultez les forages voisins dans la **Banque du Sous-Sol (BSS)** pour estimer la profondeur de la nappe.
4. **10 min de préparation hors ligne** : chargez la région dans **OsmAnd / Organic Maps**, importez votre contour **GPX** (ou extrait LIDAR HD QGIS) et imprimez un plan papier A4 en pochette étanche avec la boussole.
:::

:::retenir Les 5 clés de la cartographie paysanne IGN, cadastre & hors ligne
1. **IGN `1:25 000` & pente exacte** : `1 cm = 250 m`, équidistance `5 m` (plaine) ou `10 m` (montagne), **`pente (%) = (Δh / D) × 100`** (`100 % = 45°`, jamais `90°` !).
2. **Crête, thalweg & bassin versant** : dans un **thalweg**, le V des courbes pointe vers l'**AMONT** ; sur une **crête**, vers l'**AVAL**. Remontez perpendiculairement aux courbes puis suivez les crêtes pour tracer un bassin versant (`Volume = S × Pluie × C`).
3. **Boussole & déclinaison** : plaquette de `A` vers `B`, cadran aligné sur le Nord carte sans l'aiguille, puis **`Azimut magnétique = Azimut carte − Déclinaison Est`** (`0° à +4° Est` en France métropolitaine), toujours à `3–5 m` de tout métal.
4. **Quatuor public gratuit** : **Géoportail / Remonter le temps** (historique 1950 + RPG), **Cadastre** (fiscal ≠ bornage géomètre !), **InfoTerre BRGM** (géologie + BSS) et **Géorisques** (PPRI, RGA, OLD, sites pollués).
5. **QGIS (`EPSG:2154`) + LIDAR HD + hors ligne** : extrayez gratuitement des courbes à `0,5–1 m` depuis le MNT LIDAR HD IGN, exportez en **GPX** dans **OsmAnd / Organic Maps** (mode avion) et gardez toujours un **secours papier étanche + boussole**.
:::

## Atelier pratique : calculateur topographique (échelle IGN, pente %, bassin versant & azimut)

Convertissez vos mesures sur carte en **distance réelle, pente % / degrés et aptitude agronomique**, dimensionnez le **volume d'eau ruisselé sur un bassin versant** lors d'un orage, et calculez votre **azimut corrigé de déclinaison** (avec contre-azimut de triangulation) :

{{widget:atelier-cartographie-ign|Calculateur topographique : pente %, échelle IGN, bassin versant & azimut}}
