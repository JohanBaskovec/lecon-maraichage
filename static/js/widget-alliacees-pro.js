import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-alliacees-pro"]');

if (host) {
  const state = {
    tab: "oignons",
    // Tab 1: Oignons
    onionBedLen: 4,
    onionMode: "multisemis",
    onionCalibre: "10-16",
    onionTiming: "fev-mars",
    // Tab 2: Poireaux
    leekBedLen: 4,
    leekSeries: "hiver",
    leekPressure: "forte",
    // Tab 3: Ail / Échalote & Conservation
    alliumType: "ail-rose",
    alliumBedLen: 4,
    alliumSoil: "argileux",
    storageTemp: 16,
  };

  let done = isExerciseCompletedLocal("atelier-alliacees-pro");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-alliacees-pro", {
        tab: state.tab,
        onionMode: state.onionMode,
        leekSeries: state.leekSeries,
        alliumType: state.alliumType,
        storageTemp: state.storageTemp,
      });
    }
  }

  function fmt(num, digits = 1) {
    return Number(num).toFixed(digits).replace(".", ",");
  }

  function renderOignonsControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Longueur de planche permanente (80 cm, 3 rangs) : <strong data-v-onionBedLen>${state.onionBedLen} m</strong></span>
          <input type="range" min="1" max="20" step="1" value="${state.onionBedLen}" data-r="onionBedLen" />
        </label>
        <label class="lab-field">
          <span>Technique d'implantation</span>
          <select class="season-select" data-s="onionMode">
            <option value="multisemis" ${state.onionMode === "multisemis" ? "selected" : ""}>Multi-semis en mini-mottes (4–5 graines / motte)</option>
            <option value="bulbilles" ${state.onionMode === "bulbilles" ? "selected" : ""}>Bulbilles plantés au printemps</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Fenêtre de semis / plantation</span>
          <select class="season-select" data-s="onionTiming">
            <option value="fev-mars" ${state.onionTiming === "fev-mars" ? "selected" : ""}>Février – début mars (recommandé jours longs &gt; 14 h)</option>
            <option value="debut-avril" ${state.onionTiming === "debut-avril" ? "selected" : ""}>Début avril (fenêtre limite)</option>
            <option value="fin-avril" ${state.onionTiming === "fin-avril" ? "selected" : ""}>Fin avril – mai (tardif)</option>
          </select>
        </label>
        ${
          state.onionMode === "bulbilles"
            ? `
        <label class="lab-field">
          <span>Calibre des bulbilles achetés</span>
          <select class="season-select" data-s="onionCalibre">
            <option value="10-16" ${state.onionCalibre === "10-16" ? "selected" : ""}>10–16 mm triés (calibre garde anti-vernalisation)</option>
            <option value="thermique" ${state.onionCalibre === "thermique" ? "selected" : ""}>Bulbilles traités thermiquement (étuve bio)</option>
            <option value="18-22" ${state.onionCalibre === "18-22" ? "selected" : ""}>18–22 mm non triés (gros calibres)</option>
          </select>
        </label>`
            : ""
        }
      </div>
    `;
  }

  function renderOignonsResults() {
    const linearRowM = state.onionBedLen * 3; // 3 rangs espacés de 25 cm
    const areaM2 = +(state.onionBedLen * 0.8).toFixed(1);

    let unitsLabel = "";
    let unitsVal = "";
    let unitsSub = "";
    let bulbsMin = 0;
    let bulbsMax = 0;
    let kgMin = 0;
    let kgMax = 0;

    if (state.onionMode === "multisemis") {
      const tufts = Math.round(linearRowM / 0.25); // 25 cm sur le rang
      bulbsMin = tufts * 4;
      bulbsMax = tufts * 5;
      unitsLabel = "Mini-mottes à élever (25 × 25 cm)";
      unitsVal = `${tufts} mottes`;
      unitsSub = `${linearRowM} m linéaires de rang (${bulbsMin}–${bulbsMax} bulbes en touffe)`;
    } else {
      const sets = Math.round(linearRowM / 0.11); // ~11 cm sur le rang
      bulbsMin = Math.round(sets * 0.9);
      bulbsMax = sets;
      unitsLabel = "Bulbilles nécessaires (11 cm × 25 cm)";
      unitsVal = `${sets} bulbilles`;
      unitsSub = `${linearRowM} m linéaires de rang · surface ${fmt(areaM2)} m²`;
    }

    // Facteur photopériode et vernalisation
    let sizeFactor = 1.0;
    const warnings = [];
    if (state.onionTiming === "debut-avril") {
      sizeFactor *= state.onionMode === "multisemis" ? 0.72 : 0.88;
      warnings.push("Fenêtre limite : un semis d'avril manque souvent de temps pour bâtir 10–12 feuilles avant le seuil photopériodique de 14–15 h (mai–juin).");
    } else if (state.onionTiming === "fin-avril") {
      sizeFactor *= 0.45;
      warnings.push("⛔ Risque photopériode (> 14 h) : implantés fin avril, les plants n'ont que 3–5 feuilles au solstice du 21 juin et forment de minuscules bulbes ! Réservez cette date aux poireaux d'hiver.");
    }

    if (state.onionMode === "bulbilles" && state.onionCalibre === "18-22") {
      sizeFactor *= 0.65;
      warnings.push("⛔ Alerte vernalisation : tout bulbille > 18–20 mm soumis à 2–10 °C au printemps monte à fleur (hampe dure, conservation impossible). Triez les 10–16 mm pour la garde et mangez les gros en oignons frais de mai !");
    }

    const avgWeightMin = state.onionMode === "multisemis" ? 0.11 : 0.13;
    const avgWeightMax = state.onionMode === "multisemis" ? 0.16 : 0.19;
    kgMin = +(bulbsMin * avgWeightMin * sizeFactor).toFixed(1);
    kgMax = +(bulbsMax * avgWeightMax * sizeFactor).toFixed(1);

    const boltingRisk =
      state.onionMode === "multisemis"
        ? "Quasi nul (< 1 %)"
        : state.onionCalibre === "18-22"
        ? "TRÈS ÉLEVÉ (30–60 % !)"
        : state.onionCalibre === "thermique"
        ? "Très faible (< 3 %)"
        : "Faible (5–10 %)";

    const isWarn = warnings.length > 0;

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">${escapeHtml(unitsLabel)}</span>
          <strong class="calc-kpi-val">${escapeHtml(unitsVal)}</strong>
          <small>${escapeHtml(unitsSub)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Récolte estimée (après curing)</span>
          <strong class="calc-kpi-val">${fmt(kgMin)}–${fmt(kgMax)} kg</strong>
          <small>Sur ${fmt(areaM2)} m² · garde 6–9 mois à 0–4 °C sec</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Risque de montée à fleur (vernalisation)</span>
          <strong class="calc-kpi-val ${state.onionMode === "bulbilles" && state.onionCalibre === "18-22" ? "is-danger" : ""}">${escapeHtml(boltingRisk)}</strong>
          <small>${state.onionMode === "multisemis" ? "4–5 graines/motte dès fév." : "Seuil critique : calibre > 18 mm"}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${isWarn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Protocole terrain :</strong> faux-semis 14 j avant, compost très mûr modéré (1–2 kg/m², zéro fumier frais), arrêt de l'eau 3 semaines avant récolte, <strong>curing 10–15 jours à l'ombre ventilée</strong> puis stockage à <strong>0–4 °C sec (65–70 % HR)</strong>.</p>
        ${
          warnings.length
            ? warnings.map((w) => `<p style="margin:0 0 0.3rem 0;">• ${escapeHtml(w)}</p>`).join("")
            : `<p style="margin:0;">✓ Configuration optimale : vos plants disposeront de 10–12 feuilles avant le 21 juin (seuil &gt; 14 h) avec un risque de montaison minimal.</p>`
        }
      </div>
    `;
  }

  const LEEK_DATA = {
    ete: {
      label: "Poireau d'été (primeur)",
      varieties: "Gros Jaune du Poitou, Electra, King Richard",
      sow: "Fin janvier – février (abri 16–20 °C)",
      transplant: "Mi-avril – mai",
      netWindow: "Pose immédiate au repiquage (mi-avril) → fin récolte (septembre)",
      hilling: "1 buttage léger en juin (sillon initial 12 cm)",
      harvest: "Juillet – septembre (gélif à −2 °C)",
      spacingCm: 12,
      weightKg: [0.16, 0.22],
    },
    automne: {
      label: "Poireau d'automne",
      varieties: "Carentan 2, Malabare, Monstrueux d'Elbeuf",
      sow: "Mars – début avril (châssis froid sous filet 0,8 mm)",
      transplant: "Juin",
      netWindow: "Pose le jour du repiquage (juin) → mi-novembre (fin du 2ᵉ vol mineuse)",
      hilling: "2 buttages progressifs (fin août et fin septembre)",
      harvest: "Octobre – décembre (rustique jusqu'à −6 °C)",
      spacingCm: 14,
      weightKg: [0.22, 0.32],
    },
    hiver: {
      label: "Poireau d'hiver (longue tenue)",
      varieties: "Bleu de Solaise, Saint-Victor, Bandit",
      sow: "Avril – début mai (pépinière protégée sous filet 0,8 mm)",
      transplant: "Fin juin – juillet",
      netWindow: "Pose le jour du repiquage (juillet) → fin novembre (premiers vrais froids)",
      hilling: "2 à 3 buttages progressifs (septembre – mi-octobre) → 20–25 cm de blanc",
      harvest: "Décembre – avril (rustique jusqu'à −12/−15 °C)",
      spacingCm: 15,
      weightKg: [0.2, 0.3],
    },
  };

  function renderPoireauxControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Série variétale de poireaux</span>
          <select class="season-select" data-s="leekSeries">
            <option value="ete" ${state.leekSeries === "ete" ? "selected" : ""}>Été / primeur (récolte juil.–sept.)</option>
            <option value="automne" ${state.leekSeries === "automne" ? "selected" : ""}>Automne (récolte oct.–déc.)</option>
            <option value="hiver" ${state.leekSeries === "hiver" ? "selected" : ""}>Hiver rustique (récolte déc.–avril)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Longueur de planche (80 cm, 3 rangs) : <strong data-v-leekBedLen>${state.leekBedLen} m</strong></span>
          <input type="range" min="1" max="20" step="1" value="${state.leekBedLen}" data-r="leekBedLen" />
        </label>
        <label class="lab-field">
          <span>Pression mouche mineuse (Phytomyza gymnostoma)</span>
          <select class="season-select" data-s="leekPressure">
            <option value="forte" ${state.leekPressure === "forte" ? "selected" : ""}>Présente ou inconnue (majorité de la France)</option>
            <option value="faible" ${state.leekPressure === "faible" ? "selected" : ""}>Zone isolée historiquement épargnée</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderPoireauxResults() {
    const info = LEEK_DATA[state.leekSeries];
    const linearRowM = state.leekBedLen * 3;
    const plants = Math.round(linearRowM / (info.spacingCm / 100));
    const kgMin = +(plants * info.weightKg[0]).toFixed(1);
    const kgMax = +(plants * info.weightKg[1]).toFixed(1);
    const netLength = +(state.leekBedLen + 1.2).toFixed(1);
    const hoops = Math.max(3, Math.ceil(state.leekBedLen / 1.5) + 1);

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Plants calibre crayon (Ø 5–7 mm)</span>
          <strong class="calc-kpi-val">${plants} plants</strong>
          <small>${linearRowM} m linéaires (3 rangs à ${info.spacingCm} cm · ${fmt(kgMin)}–${fmt(kgMax)} kg)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Filet anti-mineuse 0,8 mm exact</span>
          <strong class="calc-kpi-val">2,20 m × ${fmt(netLength)} m</strong>
          <small>${hoops} arceaux hauts (70–90 cm) · ZÉRO contact feuilles</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Fenêtre de récolte prévue</span>
          <strong class="calc-kpi-val">${escapeHtml(info.harvest.split("(")[0].trim())}</strong>
          <small>${escapeHtml(info.varieties)}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${state.leekPressure === "forte" ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.4rem 0;"><strong>Calendrier (${escapeHtml(info.label)}) :</strong> semis pépinière <strong>${escapeHtml(info.sow)}</strong> → repiquage <strong>${escapeHtml(info.transplant)}</strong> dans un sillon de 12–15 cm (gardez ≈ 80 % des racines, rafraîchissez seulement les pointes &gt; 6–8 cm, bornez à l'eau au goulot) → ${escapeHtml(info.hilling)}.</p>
        <p style="margin:0 0 0.4rem 0;"><strong>Pose du filet 0,8 mm :</strong> ${escapeHtml(info.netWindow)}. Si le filet touche les pointes des feuilles, <em>Phytomyza gymnostoma</em> pond directement à travers la maille !</p>
        ${
          state.leekPressure === "faible"
            ? `<p style="margin:0;">⚠ Même en zone réputée épargnée, la mineuse progresse vite et la teigne (<em>Acrolepiopsis assectella</em>) reste omniprésente : le filet 0,8 mm protège simultanément contre les deux sans aucun traitement.</p>`
            : `<p style="margin:0;">✓ Double protection : la maille 0,8 mm tendue sans contact stoppe à 100 % la mouche mineuse ET la teigne du poireau (ne retirez jamais avant la fin novembre !).</p>`
        }
      </div>
    `;
  }

  const STORAGE_DATA = {
    "ail-automne": {
      label: "Ail blanc / violet d'automne (Thermidrôme, Messidrôme, Germidour)",
      plantWindow: "Octobre – décembre (besoin de 4–6 sem. < 10 °C pour caïeuter)",
      spacingCm: 14,
      unit: "gros caïeux extérieurs",
      yieldPerUnitKg: [0.055, 0.08],
      harvest: "Juin",
      guardMonths: "4–6 mois",
      family: "ail",
      optimalTempText: "15–18 °C sec (60–70 % HR)",
    },
    "ail-rose": {
      label: "Ail rose de printemps (Printanor, Flavor, Rose de Lautrec)",
      plantWindow: "Février – début mars (esquive l'eau d'hiver, garde longue)",
      spacingCm: 14,
      unit: "gros caïeux extérieurs",
      yieldPerUnitKg: [0.05, 0.075],
      harvest: "Juillet",
      guardMonths: "8–10 mois",
      family: "ail",
      optimalTempText: "15–18 °C sec (60–70 % HR)",
    },
    "echalote-trad": {
      label: "Échalote traditionnelle végétative (Jermor, Longor, Mikor)",
      plantWindow: "Février – mars (bulbe certifié affleurant sur butte)",
      spacingCm: 18,
      unit: "bulbes mères certifiés",
      yieldPerUnitKg: [0.18, 0.28],
      harvest: "Juillet",
      guardMonths: "6–8 mois",
      family: "oignon",
      optimalTempText: "0–4 °C sec (65–70 % HR)",
    },
    "echalote-semis": {
      label: "Échalote de semis en multi-mottes (Zebrune, Conservor)",
      plantWindow: "Semis fév.–mars (3–4 graines/motte), repiquage avril à 22 cm",
      spacingCm: 22,
      unit: "mini-mottes (touffes)",
      yieldPerUnitKg: [0.22, 0.34],
      harvest: "Juillet – août",
      guardMonths: "7–9 mois",
      family: "oignon",
      optimalTempText: "0–4 °C sec (65–70 % HR)",
    },
    "oignon-garde": {
      label: "Oignon de garde (Sturon, Jaune Paille des Vertus, Red Baron)",
      plantWindow: "Multi-semis fév.–mars ou bulbilles 10–16 mm en mars",
      spacingCm: 25,
      unit: "touffes multi-semis",
      yieldPerUnitKg: [0.48, 0.72],
      harvest: "Juillet – août",
      guardMonths: "6–9 mois",
      family: "oignon",
      optimalTempText: "0–4 °C sec (65–70 % HR)",
    },
  };

  function renderConservationControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Culture &amp; type variétal</span>
          <select class="season-select" data-s="alliumType">
            <option value="ail-automne" ${state.alliumType === "ail-automne" ? "selected" : ""}>Ail blanc / violet (automne)</option>
            <option value="ail-rose" ${state.alliumType === "ail-rose" ? "selected" : ""}>Ail rose (printemps, longue garde)</option>
            <option value="echalote-trad" ${state.alliumType === "echalote-trad" ? "selected" : ""}>Échalote traditionnelle (bulbes certifiés)</option>
            <option value="echalote-semis" ${state.alliumType === "echalote-semis" ? "selected" : ""}>Échalote de semis (sans virus)</option>
            <option value="oignon-garde" ${state.alliumType === "oignon-garde" ? "selected" : ""}>Oignon de garde (comparatif stockage)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Longueur de planche (80 cm, 3 rangs) : <strong data-v-alliumBedLen>${state.alliumBedLen} m</strong></span>
          <input type="range" min="1" max="15" step="1" value="${state.alliumBedLen}" data-r="alliumBedLen" />
        </label>
        <label class="lab-field">
          <span>Drainage hivernal de votre sol</span>
          <select class="season-select" data-s="alliumSoil">
            <option value="drainant" ${state.alliumSoil === "drainant" ? "selected" : ""}>Sableux / limoneux très drainant</option>
            <option value="argileux" ${state.alliumSoil === "argileux" ? "selected" : ""}>Limono-argileux / argile humide l'hiver</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Température de votre local de stockage : <strong data-v-storageTemp>${state.storageTemp} °C</strong></span>
          <input type="range" min="0" max="22" step="1" value="${state.storageTemp}" data-r="storageTemp" />
        </label>
      </div>
    `;
  }

  function renderConservationResults() {
    const cfg = STORAGE_DATA[state.alliumType];
    const linearRowM = state.alliumBedLen * 3;
    const units = Math.round(linearRowM / (cfg.spacingCm / 100));
    const kgMin = +(units * cfg.yieldPerUnitKg[0]).toFixed(1);
    const kgMax = +(units * cfg.yieldPerUnitKg[1]).toFixed(1);

    let storageOk = false;
    let storageBadge = "";
    let storageAdvice = "";

    if (cfg.family === "ail") {
      if (state.storageTemp >= 14 && state.storageTemp <= 19) {
        storageOk = true;
        storageBadge = "OPTIMAL (ail sec)";
        storageAdvice = `✓ Parfait pour l'ail (${state.storageTemp} °C) : hors de sa zone de vernalisation/germination (4–10 °C), en local sec (60–70 % HR) et ventilé, votre ail se conservera ${cfg.guardMonths}.`;
      } else if (state.storageTemp >= 12 && state.storageTemp <= 13) {
        storageOk = true;
        storageBadge = "Limite fraîche (12–13 °C)";
        storageAdvice = `Acceptable si parfaitement sec (60–65 % HR) et ventilé, mais la moindre baisse sous 11 °C déclenche la germination : idéalement, montez l'ail vers 15–18 °C sec.`;
      } else if (state.storageTemp >= 4 && state.storageTemp <= 11) {
        storageOk = false;
        storageBadge = "⛔ GERMINATION RAPIDE";
        storageAdvice = `⛔ PIÈGE CLASSIQUE : à ${state.storageTemp} °C (plage 4–10 °C), la dormance de l'ail se lève brutalement et les caïeux germent en quelques semaines ! Montez l'ail dans un local sec tempéré à 15–18 °C (ou chambre froide pro exacte −1 à 0 °C).`;
      } else if (state.storageTemp < 4) {
        storageOk = state.storageTemp <= 1;
        storageBadge = state.storageTemp <= 1 ? "Pro (−1 à 0 °C)" : "Limite froid";
        storageAdvice = state.storageTemp <= 1
          ? `Stockage froid pro (proche de 0 °C) : viable uniquement si le local est parfaitement sec (60–65 % HR) et sans fluctuation vers 5–8 °C. En habitat domestique, préférez 15–18 °C sec.`
          : `⚠ À ${state.storageTemp} °C, le moindre réchauffement vers 5–8 °C réveille la germination de l'ail : préférez un cellier ou garde-manger sec à 15–18 °C.`;
      } else {
        storageOk = false;
        storageBadge = "Trop chaud (dessèchement)";
        storageAdvice = `⚠ Au-dessus de 19–20 °C, les caïeux se dessèchent et se vident plus vite. Visez 15–18 °C sec et ventilé.`;
      }
    } else {
      // Oignon & Échalote
      if (state.storageTemp >= 0 && state.storageTemp <= 5) {
        storageOk = true;
        storageBadge = "OPTIMAL (0–4 °C sec)";
        storageAdvice = `✓ Idéal pour oignons et échalotes (${state.storageTemp} °C) : dormance bloquée durablement (${cfg.guardMonths}), à condition impérative d'un local SEC (65–70 % HR) et ventilé (jamais en cave humide !).`;
      } else if (state.storageTemp >= 10 && state.storageTemp <= 15) {
        storageOk = false;
        storageBadge = "⛔ PIC DE GERMINATION";
        storageAdvice = `⛔ DANGER GERMINATION : entre 10 et 15 °C, oignons et échalotes atteignent leur pic de levée de dormance ! Déplacez-les vers un local plus frais hors gel (0–4 °C sec) et séparez-les de l'ail (qui aime 15–18 °C).`;
      } else if (state.storageTemp > 5 && state.storageTemp < 10) {
        storageOk = true;
        storageBadge = "Correct (un peu doux)";
        storageAdvice = `Acceptable à court/moyen terme si très sec (65 % HR), mais la garde sera nettement prolongée entre 0 et 4 °C sec.`;
      } else {
        storageOk = false;
        storageBadge = "Trop chaud (> 15 °C)";
        storageAdvice = `⚠ Au-dessus de 15–16 °C, la respiration augmente et les bulbes ramollissent ou germent plus vite. Visez un local sec hors gel à 0–4 °C.`;
      }
    }

    const soilNote =
      state.alliumSoil === "argileux" && state.alliumType === "ail-automne"
        ? "⚠ Sol argileux humide : montez obligatoirement des ados drainants de 12–15 cm OU basculez sur l'ail rose de février–mars qui esquive les pluies hivernales !"
        : state.alliumSoil === "argileux"
        ? "Conseil sol argileux : façonnez de légers ados/buttes de 10–12 cm pour drainer parfaitement les plateaux racinaires."
        : "Sol drainant idéal pour les Allioïdées : respectez la rotation 4–5 ans (8–10 ans si foyer de pourriture blanche Sclerotium cepivorum).";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Implantation (${linearRowM} m linéaires · 3 rangs)</span>
          <strong class="calc-kpi-val">${units} ${escapeHtml(cfg.unit)}</strong>
          <small>Récolte ${escapeHtml(cfg.harvest)} · ≈ ${fmt(kgMin)}–${fmt(kgMax)} kg secs</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Stockage cible (après curing 10–15 j)</span>
          <strong class="calc-kpi-val">${escapeHtml(cfg.optimalTempText)}</strong>
          <small>Garde attendue : ${escapeHtml(cfg.guardMonths)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Verdict de votre local (${state.storageTemp} °C)</span>
          <strong class="calc-kpi-val ${storageOk ? "" : "is-danger"}">${escapeHtml(storageBadge)}</strong>
          <small>${cfg.family === "ail" ? "Zone danger ail : 4–10 °C" : "Zone danger oignon/échalote : 10–15 °C"}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${storageOk && !(state.alliumSoil === "argileux" && state.alliumType === "ail-automne") ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.4rem 0;"><strong>${escapeHtml(cfg.label)} :</strong> ${escapeHtml(cfg.plantWindow)}.</p>
        <p style="margin:0 0 0.4rem 0;">${escapeHtml(storageAdvice)}</p>
        <p style="margin:0;"><strong>Sol &amp; prophylaxie :</strong> ${escapeHtml(soilNote)}</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur 3-en-1";
    }
    const vOnionLen = host.querySelector("[data-v-onionBedLen]");
    if (vOnionLen) vOnionLen.textContent = `${state.onionBedLen} m`;
    const vLeekLen = host.querySelector("[data-v-leekBedLen]");
    if (vLeekLen) vLeekLen.textContent = `${state.leekBedLen} m`;
    const vAlliumLen = host.querySelector("[data-v-alliumBedLen]");
    if (vAlliumLen) vAlliumLen.textContent = `${state.alliumBedLen} m`;
    const vTemp = host.querySelector("[data-v-storageTemp]");
    if (vTemp) vTemp.textContent = `${state.storageTemp} °C`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "oignons"
          ? renderOignonsResults()
          : state.tab === "poireaux"
          ? renderPoireauxResults()
          : renderConservationResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "oignons"
        ? renderOignonsControls()
        : state.tab === "poireaux"
        ? renderPoireauxControls()
        : renderConservationControls();

    ctrl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const key = sel.dataset.s;
        state[key] = sel.value;
        markInteracted();
        if (key === "onionMode") {
          renderControls();
        } else {
          updateResults();
        }
      });
    });

    ctrl.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        markInteracted();
        updateResults();
      });
    });

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Maîtrise des Allioïdées (Amaryllidacées) • Chapitre 10.3</p>
        <h3>Planificateur Alliacées pro : calendriers, calibres, filets 0,8 mm &amp; conservation</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="oignons">Oignons (multi-semis / bulbilles)</button>
      <button type="button" class="pill-btn" data-tab="poireaux">Poireaux (séries &amp; filet 0,8 mm)</button>
      <button type="button" class="pill-btn" data-tab="conservation">Ail / Échalote &amp; conservation</button>
    </div>

    <div data-controls></div>
    <div data-results></div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      markInteracted();
      renderControls();
    });
  });

  renderControls();
}
