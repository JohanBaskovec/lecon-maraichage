L'électricité impressionne souvent les débutants — et c'est une **excellente chose**, car le respect du courant est la première assurance-vie de l'atelier. Pourtant, comprendre comment circule un courant dans une maison en **230 V alternatif (AC)** ou dans un petit système solaire autonome en **12 / 24 / 48 V continu (DC)** repose sur **deux formules élémentaires** (`U = R × I` et `P = U × I`), un code couleur universel et quelques réflexes de sécurité non négociables. Savoir lire un tableau électrique, calculer la section d'un câble solaire pour éviter l'incendie ou diagnostiquer une panne avec un multimètre à 25 € vous rendra autonome sur 90 % des petits dépannages ruraux — tout en sachant exactement où s'arrêter et faire appel à un électricien qualifié.

{{figure:electricite-tableau-multimetre-dc.webp|Planche 1 — L'atelier électrique en deux mondes complémentaires : à gauche, le tableau domestique 230 V AC (interrupteur différentiel, disjoncteurs divisionnaires et code couleur bleu/phase/vert-jaune) ; à droite, la batterie solaire DC avec son fusible au plus près de la borne positive ; devant, le multimètre, le tournevis isolé et la pince à sertir.|Tableau électrique domestique, batterie solaire DC avec fusible et multimètre sur établi}}

## 1. La règle d'or absolue : consignation & VAT avant de toucher un seul fil

En électricité domestique 230 V, le corps humain peut subir une fibrillation cardiaque mortelle dès **30 à 50 milliampères (0,03 à 0,05 A)** qui traversent le thorax — bien moins que ce que consomme une simple ampoule LED ! En courant continu basse tension (12 / 24 / 48 V), le risque d'électrocution est très faible, **mais le risque d'incendie et de brûlure par arc électrique est énorme** : une batterie LiFePO₄ ou plomb de 100 Ah en court-circuit peut débiter plus de **1 000 ampères**, faire fondre instantanément une bague en métal ou une clé plate tombée sur les bornes et enflammer l'atelier en quelques secondes.

:::attention Protocole vital avant TOUTE intervention (même pour changer une prise)
1. **Coupez le disjoncteur général d'abonné** (ou le disjoncteur de la ligne + l'interrupteur différentiel, idéalement le général en cas de doute) et **verrouillez ou signalez** la coupure (étiquette d'avertissement ou cadenas de consignation) pour que personne ne réenclenche pendant que vous avez les mains dans les fils.
2. **Réalisez une VAT (Vérification d'Absence de Tension)** : utilisez idéalement un **vérificateur d'absence de tension (VAT / DDT conforme NF EN 61243-3)** — seul appareil réglementairement reconnu pour la VAT selon la norme **NF C 18-510** (un multimètre réglé sur **V~ AC ≥ 600 V CAT III** reste un outil de diagnostic qui expose à une erreur de calibre ou de douille ; si vous n'avez qu'un multimètre en dépannage domestique, vérifiez doublement le calibre et les cordons). Contrôlez entre Phase–Neutre, Phase–Terre et Neutre–Terre, en testant l'appareil **juste avant ET juste après** sur une source sous tension connue (*test sur source sûre*) !
3. **Ne vous fiez JAMAIS à un tournevis testeur lumineux** (peu fiable, peut indiquer une tension fantôme ou rester éteint si vos semelles sont très isolantes) ni à la simple position d'un interrupteur mural.
4. **En 12/24/48 V DC** : retirez alliances, montre métallique et bracelets, coupez le coupe-circuit batterie, utilisez des outils à manche isolé (ou entourés de ruban isolant) et débranchez toujours la borne **négative (−)** en premier (et rebranchez-la en dernier) pour éviter tout court-circuit accidentel contre la carrosserie ou un châssis métallique.
:::

## 2. Comprendre vraiment l'électricité : l'analogie de l'eau et deux formules clés

Imaginez un réseau d'arrosage sous pression au jardin ([Ch. 34.3](/cours/plomberie-hydraulique-raccords-pompes)) :

- **La tension `U` (en volts, V)** correspond à la **pression** de l'eau dans le tuyau. C'est la force qui pousse les électrons (12 V dans une voiture ou un cabanon, 230 V dans une maison en France).
- **L'intensité `I` (en ampères, A)** correspond au **débit** d'eau qui passe réellement dans le tuyau chaque seconde. C'est l'intensité `I` qui fait chauffer les câbles par frottement interne (effet Joule) !
- **La résistance `R` (en ohms, Ω)** correspond au **frottement** dans un tuyau trop fin, trop long ou rouillé. Plus un fil de cuivre est mince ou long, plus sa résistance `R` est grande.
- **La puissance `P` (en watts, W)** correspond au **travail réellement fourni** par l'appareil (une pompe, un grille-pain, un éclairage).

De ces quatre grandeurs découlent les deux lois qui expliquent 100 % des dimensionnements électriques :

- **Loi de la puissance : `P = U × I`** (donc **`I = P / U`**).
- **Loi d'Ohm : `U = R × I`** — et la puissance dissipée en chaleur inutile dans un câble vaut **`P_perdue = R × I²`** !

Regardez ce carré sur l'intensité (`I²`) : il explique immédiatement **le piège numéro 1 des installations solaires et des vans aménagés** ([Ch. 32.4](/cours/produire-eau-electricite-autonomie)). Pour alimenter un appareil de **1 000 W** (une petite bouilloire, une pompe de forage ou un convertisseur) :

- En **230 V AC** : `I = 1 000 / 230 ≈ 4,3 A`. Un simple fil de **1,5 mm²** ou **2,5 mm²** suffit largement sans tiédir.
- En **48 V DC** : `I = 1 000 / 48 ≈ 20,8 A`. Il faut déjà du **6 à 10 mm²** selon la longueur.
- En **24 V DC** : `I = 1 000 / 24 ≈ 41,7 A`. On passe à du **16 à 25 mm²**.
- En **12 V DC** : `I = 1 000 / 12 ≈ 83,3 A` ! À puissance égale, le courant est **19 fois plus élevé** qu'en 230 V, et les pertes thermiques (`R × I²`) seraient **360 fois plus grandes** dans un même câble ! C'est pourquoi alimenter 1 000 W en 12 V sur quelques mètres exige des câbles en cuivre gros comme un pouce (**25 à 50 mm²**) — et c'est pourquoi on réserve le 12 V aux petits besoins (< 600–800 W), le 24 V aux installations moyennes et le **48 V** dès qu'on dépasse 2 000 à 3 000 W.

## 3. Les bases pratiques de la norme NF C 15-100 en 230 V domestique

En France, toute installation domestique 230 V AC obéit à la norme **NF C 15-100** (vérifiée par le **Consuel** sur une construction neuve ou une rénovation totale, voir [Ch. 33.3](/cours/se-raccorder-eau-electricite-assainissement)). Même si vous ne réalisez que des vérifications ou de petites réparations (remplacer une prise, ajouter un circuit d'atelier), quatre piliers ne souffrent aucune approximation :

### A. Le code couleur strict des conducteurs
- **Bleu clair** : **exclusivement le Neutre (N)**. On n'utilise jamais un fil bleu comme phase ou retour de lampe !
- **Vert / Jaune** : **exclusivement la Terre (PE — conducteur de protection)**. Il est strictement interdit de le réutiliser pour transporter du courant, même avec un bout de ruban adhésif coloré.
- **Rouge, marron ou noir** (et violet/orange pour les navettes d'interrupteurs) : **la Phase (L)**, le conducteur « actif » à 230 V par rapport à la terre.

### B. Différentiel 30 mA contre disjoncteur divisionnaire : deux rôles distincts
Beaucoup confondent les deux appareils côte à côte dans le tableau :
- **L'interrupteur différentiel 30 mA** protège **les humains** contre l'électrocution. Il compare en permanence le courant qui part par la phase et celui qui revient par le neutre. Si une différence de **30 mA** (0,03 A) apparaît — signe qu'une fuite s'échappe vers la terre, peut-être à travers votre corps ou la carcasse métallique d'un lave-linge défectueux — il coupe tout en quelques millisecondes !
  - **Type AC** : circuits ordinaires (éclairages, prises classiques, chauffage électrique).
  - **Type A** : obligatoire sur les circuits pouvant générer des fuites à composante continue (**plaques de cuisson, lave-linge, borne de recharge de véhicule électrique**, et recommandé sur les sorties d'onduleurs solaires).
  - Testez le bouton **« T »** de chaque différentiel une à deux fois par an pour éviter le grippage mécanique !
- **Le disjoncteur divisionnaire (10 A, 16 A, 20 A, 32 A)** protège **les câbles contre l'incendie** (surcharges et courts-circuits), **pas les personnes**. Son calibre maximal est dicté par la section du fil en cuivre qu'il protège :

| Circuit domestique (230 V AC) | Section cuivre minimale | Disjoncteur max | Repères NF C 15-100 pratiques |
| --- | --- | --- | --- |
| **Éclairage** | **1,5 mm²** | **16 A** (souvent 10 A) | 8 points lumineux max par circuit |
| **Prises confort (câblées en 1,5 mm²)** | **1,5 mm²** | **16 A** | **8 socles de prises max** par circuit |
| **Prises standard / atelier (recommandé)** | **2,5 mm²** | **20 A** | **12 socles de prises max** ; idéal pour l'atelier |
| **Circuit spécialisé (lave-linge, four, pompe, congélateur)** | **2,5 mm²** | **20 A** | 1 seul appareil dédié par disjoncteur (type A pour lave-linge) |
| **Plaques de cuisson / cuisinière** | **6 mm²** | **32 A** | Sur interrupteur différentiel **30 mA type A** |

### C. Terre, liaison équipotentielle et serrage franc des bornes
- **Prise de terre (`R ≤ 100 Ω`)** : indispensable pour qu'un défaut d'isolement sur une carcasse métallique (pompe, bétonnière, lave-linge) fasse déclencher le différentiel 30 mA *avant* même que vous ne touchiez l'appareil. En salle d'eau, une **liaison équipotentielle** relie les masses métalliques accessibles pour éliminer toute différence de potentiel mortelle pieds nus et mouillés (et aucun appareillage 230 V dans les volumes immédiats de la douche/baignoire !).
- **La cause n° 1 des incendies dans les vieux tableaux : les bornes desserrées !** Un fil mal serré crée une petite résistance locale `R_contact`. Sous 16 A, une résistance de seulement 0,5 Ω dissipe `P = R × I² = 0,5 × 16² = 128 W` concentrés sur 3 millimètres de laiton : le plastique fond, charbonne et prend feu ! Tirez toujours fermement sur chaque fil après serrage (ou utilisez des bornes automatiques à ressort type Wago adaptées à la section), et vérifiez le serrage d'un vieux tableau hors tension tous les 2–3 ans.

{{schema:tableau-electrique-chute-dc}}

## 4. Câbler sans risque en courant continu solaire / van (12 / 24 / 48 V DC)

Dans un atelier hors-réseau, une serre autonome ou un van aménagé, on manipule des tensions basses mais des **courants forts**. Une installation DC sûre et efficace repose sur quatre règles de mécanique électrique :

### A. Calculer la chute de tension (`ΔU ≤ 3 %`) et la section de câble
Tout câble oppose une résistance proportionnelle à sa longueur **aller-retour** (`2 × L`, car le courant part par le `+` et revient par le `−` !) et inversement proportionnelle à sa section `S` (en mm²). La résistivité du cuivre vaut `ρ ≈ 0,018 Ω·mm²/m` (jusqu'à `0,021` lorsque le câble est chaud). La formule exacte de la section minimale de cuivre pour limiter la chute de tension à `ΔU` volts est :

**`S (mm²) = (2 × ρ × L × I) / ΔU`**

Prenons un exemple réel d'atelier : vous alimentez une petite pompe d'irrigation 12 V de **180 W** (`I = 180 / 12 = 15 A`) située à **8 m** de la batterie (`L = 8 m`, soit 16 m aller-retour). On vise une chute maximale de **3 %**, soit `ΔU = 0,03 × 12 = 0,36 V` :
- `S = (2 × 0,018 × 8 × 15) / 0,36 = 4,32 / 0,36 = 12 mm²` → on choisit la section normalisée juste au-dessus : **16 mm²** !
- Si vous aviez posé du simple fil de **2,5 mm²**, la chute de tension dépasserait **1,7 V** (~14 % de perte !), la pompe tournerait au ralenti en surchauffant et le fil tiédirait dangereusement.
- Entre le régulateur MPPT et la batterie, ou entre la batterie et le convertisseur, on vise même **ΔU ≤ 1 à 2 %** (câbles les plus courts possibles, souvent < 1 à 1,5 m !).

### B. Fusibles DC, coupe-circuit et sertissage propre
1. **Un fusible sur CHAQUE départ positif (+), au plus près de la borne batterie (< 15 cm)** : le fusible protège **le câble** (son calibre en ampères doit être légèrement supérieur au courant normal de l'appareil, mais **inférieur** à l'intensité maximale admissible par le câble !). Utilisez de vrais fusibles DC prévus pour couper un arc continu : **fusibles plats auto (ATO/MIDI)** jusqu'à 40–100 A, **fusibles ANL / MEGA / Class-T** au-delà (surtout sur batteries lithium LiFePO₄ à très fort courant de court-circuit). **N'utilisez jamais un disjoncteur AC 230 V ordinaire en DC haute intensité** : contrairement au courant alternatif qui passe par zéro 100 fois par seconde, un arc continu ne s'éteint pas tout seul et soude les contacts !
2. **Un coupe-circuit rotatif DC** sur le positif principal pour isoler la batterie lors de tout bricolage ou hivernage.
3. **Câble souple multibrins en cuivre étamé** (type H07V-K ou câble solaire/marine) + **cosses serties à la vraie pince à sertir** (hexagonale pour fortes sections ≥ 10 mm², ou pince à cliquet isolée) protégées par de la **gaine thermorétractable**. Ne soudez pas à l'étain un gros câble de puissance soumis aux vibrations : l'étain rigidifie les brins qui cassent par fatigue et peut fondre en cas d'échauffement !

## 5. Utiliser un multimètre sans le griller (et diagnostiquer 80 % des pannes)

Un multimètre numérique de catégorie **CAT III 600 V** (25–45 €) remplace des heures de tâtonnement. Il suffit de maîtriser **trois positions** sur la molette centrale — en gardant toujours le cordon noir dans **`COM`** et le cordon rouge dans **`V / Ω`** (laissez la prise `10 A` tranquille tant que vous débutez, c'est là qu'on grille le fusible interne par erreur !) :

1. **Tension continue (`V⎓` ou `V DC`, calibre 20 V ou 200 V)** : se mesure **en parallèle**, circuit sous tension. Permet de lire l'état d'une batterie 12 V au repos (plomb-acide : ~12,7 V pleine, ~12,0 V déchargée à ~50 %, < 11,8 V en souffrance ; LiFePO₄ : ~13,3 V au repos, chute brutale sous 12,0 V), de vérifier qu'un panneau solaire débite ou qu'un chargeur monte bien vers 14,2–14,4 V.
2. **Tension alternative (`V~` ou `V AC`, calibre 600 V)** : se mesure **en parallèle**, pour contrôler une prise murale (~230 V entre phase et neutre, ~230 V entre phase et terre, ~0 à 2 V entre neutre et terre) ou effectuer un contrôle d'absence de tension après coupure.
3. **Continuité (« bip » sonore) & Résistance (`Ω`)** : **EXCLUSIVEMENT HORS TENSION** (batterie débranchée ou disjoncteur coupé !). Le mode continuité envoie un minuscule courant depuis la pile 9 V du multimètre : s'il bipe (`~0 Ω`), le conducteur est continu (fusible intact, interrupteur fermé, fil non coupé). Si l'écran affiche **`OL`** (*Over Limit*), le circuit est ouvert (fusible grillé, fil rompu, mauvais contact).

:::terrain Réflexe de dépannage en 3 minutes quand une prise ou une pompe ne marche plus
1. **Regardez le tableau** : un seul disjoncteur abaissé = surcharge ou court-circuit sur cette ligne ; l'interrupteur différentiel 30 mA abaissé = fuite à la terre sur un appareil (débranchez tout sur la rangée, réarmez, puis rebranchez un appareil à la fois pour trouver le coupable !).
2. **Mesurez la tension aux bornes de la source** (batterie ou sortie disjoncteur) : si vous mesurez 0 V en amont, le problème vient de l'alimentation ou d'un fusible amont.
3. **Suivez la tension étape par étape** jusqu'à l'appareil (ou coupez le courant et testez les fusibles/interrupteurs au « bip » de continuité) : la panne se trouve toujours entre le dernier point où la tension est bonne et le premier point où elle disparaît !
:::

:::retenir Les 5 règles d'or de l'électricité pratique
1. **Consignation + VAT systématique** : couper le disjoncteur et mesurer réellement `0 V` (test avant/après sur source sûre) avant d'approcher les doigts d'un fil 230 V.
2. **`I = P / U` commande tout en DC** : 1 000 W en 12 V = **83 A** (câbles énormes et pertes en `I²`) contre **4,3 A** en 230 V — passez en 24 V ou 48 V dès que la puissance grimpe.
3. **NF C 15-100 en un clin d'œil** : bleu = neutre, vert/jaune = terre, 1,5 mm² → 16 A (éclairage / 8 prises), 2,5 mm² → 20 A (12 prises / spécialisés), 6 mm² → 32 A (plaques), différentiel **30 mA type A** sur lave-linge et plaques.
4. **Sûreté DC anti-incendie** : formule `S = (2 × 0,018 × L × I) / ΔU` pour `ΔU ≤ 3 %`, fusible ANL/MIDI à **< 15 cm du (+) batterie**, cosses serties et coupe-circuit DC.
5. **Multimètre sans erreur** : `V~` et `V⎓` se mesurent sous tension en parallèle ; **continuité (bip) et résistance (`Ω`) UNIQUEMENT hors tension !**
:::

## Atelier pratique : calculateur de section de câble, chute de tension & protection

Testez différentes tensions (`12 V`, `24 V`, `48 V` DC ou `230 V` AC), puissances et longueurs de câble pour visualiser immédiatement l'intensité réelle, la section minimale de cuivre pour rester sous **3 % de chute de tension**, le calibre de protection recommandé et les alertes d'échauffement :

{{widget:atelier-electricite-dc|Calculateur électrique AC/DC : intensité, section cuivre, chute de tension & protection}}
