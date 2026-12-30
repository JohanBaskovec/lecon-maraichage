Une fois maîtrisées les bases du pompage solaire au fil du soleil ([Ch. 25.3](/cours/eau-hors-reseau-plastiques)), du petit kit 12 V d'atelier ([Ch. 32.2](/cours/cuisson-sobre-froid-et-bois-energie)) et de la potabilisation d'un puits ([Ch. 31.1](/cours/eau-potable-filtration-puits-sanitaire)), comment passer à **l'échelle d'un véritable habitat** — van 4 saisons, tiny house ou maison hors-réseau ? En production autonome, une règle d'or domine toutes les autres : **chaque kilowattheure économisé coûte 4 à 5 fois moins cher que chaque kilowattheure produit et stocké en batterie !**

{{figure:autonomie-solaire-eau-maison.webp|Planche 1 — Les quatre sources autonomes d'un habitat rural : toiture photovoltaïque reliée à un local technique (batteries + onduleur), récupérateur d'eau de pluie à séparateur de premières eaux vers une citerne enterrée, éolienne lointaine sur crête dégagée et petite roue micro-hydraulique sur ruisseau.|Habitat rural combinant solaire, citerne d'eau de pluie, éolien et hydroélectricité}}

## 1. Commencer par le bilan de consommation (la sobriété paie ×5)

Avant d'acheter le moindre panneau solaire, calculez votre **besoin journalier réel** (`E = P × h`, en Wh/jour). En site isolé, **bannissez absolument les appareils à effet Joule** alimentés par batterie (radiateur électrique, ballon d'eau chaude électrique, four 2 500 W, plaques à induction sur petit parc) : la chaleur se produit directement par **le bois**, **le gaz** ou **le solaire thermique**, jamais en convertissant le soleil en électricité, puis en stockage sur batterie, puis en chaleur !

| Profil d'habitat sobre | Appareils typiques (sans chauffage électrique) | Besoin journalier (`Wh/j`) | Tension système recommandée |
| --- | --- | --- | --- |
| **Van / tiny ultra-sobre** | LED, téléphones, ordinateur portable, pompe à eau, glacière à compression 12 V | **400 – 1 000 Wh/j** | **12 V** |
| **Tiny house / roulotte confortable** | Idem + petit réfrigérateur classe A, recharge vélo, pompe, outillage léger, box 4G | **1 200 – 2 500 Wh/j** | **24 V** (ou 12 V lourd) |
| **Maison autonome sobre (2–3 pers.)** | LED, réfrigérateur-congélateur sobre, lave-linge (eau chaude/froid), VMC double flux, surpresseur, informatique | **3 000 – 6 000 Wh/j** | **48 V** |
| **Maison française standard tout-électrique** | Chauffage + eau chaude + four + plaques + sèche-linge | **25 000 – 45 000 Wh/j** | *Irréaliste en site isolé !* |

*(Pourquoi monter en **24 V** ou **48 V** dès que la puissance dépasse 1–2 kW ? Parce que `P = U × I` : à 3 000 W, un système **12 V** fait circuler **250 A** — des câbles énormes et coûteux ! — tandis qu'en **48 V** l'intensité tombe à **62,5 A**, divisant les pertes par effet Joule par **16** !)*

## 2. Dimensionner son installation solaire photovoltaïque complète

{{schema:systeme-solaire-48v-maison}}

### Les 4 réalités physiques que les vendeurs oublient souvent
1. **Le piège brutal de l'hiver en France** : sous nos latitudes (43° à 50° N), un panneau de `1 000 Wc` (1 kWc) produit **~4,5 à 5,5 kWh/jour en juillet**, mais seulement **~0,7 à 1,3 kWh/jour en décembre** (soleil bas, jours courts, nuages persistants) — soit **4 à 6 fois moins** ! Dimensionner un site isolé sur la moyenne annuelle garantit des pannes de batterie dès novembre.
2. **Inclinaison optimale selon l'usage** :
   - **Raccordé au réseau (autoconsommation / revente)** : plein sud, **~30–35°** (maximise le total annuel).
   - **Site isolé habité l'hiver** : plein sud, **latitude + 10 à 15° (soit ~55 à 65° !)** — capte bien mieux le soleil bas de décembre, fait glisser la neige naturellement et écrête la surproduction inutile d'août !
3. **Stockage : `LiFePO₄` ou plomb AGM/Gel** : en usage quotidien cyclé, une batterie **LiFePO₄** (**80 % de décharge utile**, **3 000 à 6 000 cycles**, ~10–15 ans) revient nettement **moins cher sur la durée** qu'une batterie au plomb (**50 % de décharge maximale**, **400–800 cycles**). **Règle vitale** : placez les batteries dans un local hors gel (**> 5 °C**), car **charger une LiFePO₄ sous 0 °C l'endommage de façon irréversible** !
4. **Hors-réseau ≠ zéro secours** : au cœur d'une semaine grise de décembre, deux options réalistes existent : **surdimensionner massivement** (×4 panneaux + 5 jours de batteries = très cher), ou dimensionner sobrement pour 90 % de l'année avec un **petit groupe électrogène inverter d'appoint** (quelques heures par mois) — ou choisir l'**autoconsommation hybride raccordée au réseau** (confort total, zéro batterie obligatoire si souhaité, et secours immédiat l'hiver !).

### Sécurité électrique DC & AC non négociable
- **Côté DC (batteries)** : fusible principal calibré **à moins de 15 cm de la borne positive (+)** de la batterie, sectionneur DC entre panneaux et régulateur **MPPT**, parafoudre DC et câbles multibrins en cuivre sertis proprement (risque d'arc électrique et d'incendie !).
- **Côté AC (230 V)** : **onduleur pur sinus** (évite de griller moteurs et chargeurs), tableau conforme **NF C 15-100** (différentiel `30 mA`, disjoncteurs, mise à la terre **`R ≤ 100 Ω`** — attention : pour que le `30 mA` déclenche en site isolé, le neutre de sortie du convertisseur doit être mis à la terre selon le schéma `TT`/`TN` prévu par le fabricant, jamais improvisé !). *(Côté administratif : une pose en **toiture** exige une **DP** en mairie ; une installation au **sol < 3 kWc et ≤ 1,80 m**, hors secteur protégé, est dispensée d'autorisation. Dès que l'habitat est **raccordé au réseau**, une **convention CACSI** auprès d'Enedis est obligatoire, ainsi que le **Consuel** en cas de revente ou de batteries raccordées au tableau !)*

## 3. Micro-éolien et pico-hydroélectricité : ce qui marche vraiment (et les mythes)

| Source complémentaire | Loi physique clé | Réalité terrain honnête en France |
| --- | --- | --- |
| **Micro-éolien domestique** (< 12 m) | **`P ∝ v³`** *(puissance proportionnelle au cube de la vitesse du vent !)* | **Souvent très décevant en site bocager ou sur pignon de toit !** Les arbres et maisons créent des turbulences qui divisent la vitesse du vent par 2… et la puissance par **8** ! Une éolienne n'est pertinente que sur **mât haubané > 12 m** (permis de construire dès **12 m !**) en zone **côtière ou sur crête très dégagée** avec un vent moyen > 5 m/s. |
| **Pico-hydroélectricité** (ruisseau / source) | **`P (W) ≈ 9,81 × Q (L/s) × H (m) × η`** *(rendement η ≈ 0,5–0,7)* | **La reine absolue du 24 h/24** (complément parfait de l'hiver pluvieux !) : même un filet d'eau de **3 L/s** chutant de **10 m** génère en continu `~180 W` = **4,3 kWh/jour, nuit et jour !** *Mais attention : en France, le **droit d'eau** et la continuité écologique (DDT / police de l'eau) sont très strictement encadrés — jamais de barrage ni de dérivation sauvage !* |

## 4. Produire et sécuriser son eau à l'échelle d'une maison

En complément des techniques de potabilisation low-tech et de sécurité des puits détaillées au [Ch. 31.1](/cours/eau-potable-filtration-puits-sanitaire), passer d'un jardin à un **habitat complet** suppose de bien calibrer ses volumes :

- **Calcul réaliste de récupération d'eau de pluie** : `Volume collecté (L/an) = Surface projetée au sol de la toiture (m²) × Pluviométrie (mm/an) × 0,85`.
  - *Exemple concret* : une maison de **80 m²** en région tempérée recevant **750 mm/an** capte `80 × 750 × 0,85 =` **51 000 L/an (51 m³)**. Or une personne sobre avec **toilettes sèches** consomme **~40 à 70 L/jour** (contre **~145 L/j** en moyenne française !) — soit **~30 à 50 m³/an pour un couple** !
- **Volume de citerne** : pour couvrir les mois secs d'été (juin–août), comptez **10 à 20 m³** (cuve enterrée béton ou PEHD opaque à l'ombre fraîche, avec filtre panier + séparateur de premières eaux *first flush* + trop-plein siphonné). *Astuce : une cuve béton neutralise naturellement la légère acidité de l'eau de pluie grâce au calcaire !*
- **Distribution, traitement & cadre réglementaire en France** :
  - **Groupe surpresseur + ballon à vessie** (maintient 2,5–3 bars au robinet sans démarrer la pompe à chaque verre d'eau).
  - **Usages et traitement** : en France (Code de la santé publique, arrêté eau de pluie), l'eau de pluie est encadrée pour les **usages domestiques non alimentaires** (arrosage, WC, sols, linge avec traitement, en **disconnexion physique totale** du réseau public) et reste **déconseillée et non autorisée pour la boisson** dans les logements raccordables au réseau. En site véritablement isolé sans réseau public, toute eau destinée à la boisson exige une **chaîne multi-barrières rigoureuse** (préfiltration **20 µm → 5 µm** → **charbon actif bloc** → **ultrafiltration 0,02 µm ou lampe UV-C** sur eau ultra-limpide `< 1 NTU` avec remplacement annuel de l'ampoule) et des **analyses régulières en laboratoire agréé ARS**.
  - **Attention aux « générateurs d'eau atmosphérique » (AWG)** : condenser l'eau de l'air fonctionne en climat tropical humide mais consomme **~0,3 à 1 kWh par litre d'eau** (énorme en site isolé !) et chute drastiquement dès que l'air devient sec ou frais.

:::retenir Les 5 lois de l'autonomie eau & électricité à l'échelle d'une maison
1. **Sobriété d'abord** : zéro radiateur ou chauffe-eau résistif sur batteries (chaleur = bois / gaz / solaire thermique).
2. **Tension adaptée (puissance onduleur)** : **12 V** (< 1–1,5 kW) · **24 V** (1,5–2,5 kW) · **48 V** (≥ 3 kW) pour réduire drastiquement les courants et les sections de câbles.
3. **Hiver solaire** : en France, la production chute **÷ 4 à 6 en décembre** → inclinaison **55–65°** en site isolé, batteries **LiFePO₄** maintenues **> 0 °C** à la charge, et appoint lucide.
4. **Éolien ou hydroélectricité** : le micro-éolien en zone abritée produit presque rien (`P ∝ v³`) ; la **pico-hydro** est royale 24 h/24 mais soumise à un droit d'eau strict.
5. **Eau autonome** : **80 m² × 750 mm × 0,85 = 51 m³/an** ; viser **10–20 m³** enterrés + toilettes sèches + **filtration multi-étages + UV-C/UF** si boisson.
:::

## Atelier pratique : dimensionneur solaire & eau autonome d'habitat

Choisissez votre type d'habitat, vos équipements, votre région climatique et la surface de votre toiture pour dimensionner votre champ photovoltaïque (été contre décembre !), votre parc batteries `LiFePO₄`, la tension idéale et votre citerne d'eau de pluie :

{{widget:atelier-solaire-eau-maison|Dimensionneur complet : solaire autonome (12/24/48 V), batteries & citerne d'eau de pluie}}
