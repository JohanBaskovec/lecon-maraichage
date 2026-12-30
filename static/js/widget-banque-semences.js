import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-banque-semences"]');

if (host) {
  const BIENNIALS = {
    carotte: {
      name: "Carotte (Daucus carota)",
      minFam: 30,
      minPro: 60,
      isolation: "800 m – 1,5 km (insectes : syrphes, mouches)",
      wildTrap: "CRITIQUE : carotte sauvage (Daucus carota) omniprésente ! Cage filet ≤ 1 mm + pupes de mouches vertes quasi obligatoire.",
      vernal: "1–6 °C sur 8–10 semaines (gel critique : −4 à −6 °C)",
      winter: "Arrachage avant gel, fanes taillées à 2–3 cm SANS blesser le cœur, non lavées, en sable frais (1–4 °C, 85–90 % HR). Replantation en bloc en mars–avril (collet à −1 cm, tuteurage obligatoire).",
      baseYears: 3,
      seedOrder: "Ombelles primaires et secondaires uniquement (ébarbage entre gants en cuir).",
    },
    oignon: {
      name: "Oignon (Allium cepa)",
      minFam: 20,
      minPro: 50,
      isolation: "500 m – 1 km (insectes : abeilles, diptères)",
      wildTrap: "Croise avec l'échalote et tous les autres oignons (jaune, rouge, blanc), mais PAS avec le poireau.",
      vernal: "2–8 °C (opt. 5 °C) sur 8–12 semaines (attention : > 25–30 °C dévernalise !)",
      winter: "JAMAIS en sable humide ! Séchage d'été complet puis stockage AU SEC sur clayettes fraîches (1–5 °C, 65–70 % HR). Replantation février–mars en bloc, pointe affleurante.",
      baseYears: 1.5,
      seedOrder: "Couper les boules dès 10–20 % de capsules ouvertes sur graines noires ; sécher 2–3 sem. sur drap.",
    },
    poireau: {
      name: "Poireau (Allium ampeloprasum)",
      minFam: 20,
      minPro: 50,
      isolation: "500 m – 1 km (insectes : bourdons, abeilles)",
      wildTrap: "Croise avec le poireau perpétuel et l'ail éléphant, mais PAS avec l'oignon ni la ciboule.",
      vernal: "1–7 °C sur 8–10 semaines (très rustique : −12 à −15 °C)",
      winter: "Hivernage directement en pleine terre ! Regrouper les plus beaux fûts sains en bloc carré (25 × 40 cm) en automne ou fin d'hiver, vert raccourci d'un tiers.",
      baseYears: 1.5,
      seedOrder: "Couper dès 10–20 % d'ouverture des capsules ; battre après 2–3 sem. de séchage à l'ombre.",
    },
    chou: {
      name: "Chou (Brassica oleracea)",
      minFam: 20,
      minPro: 60,
      isolation: "800 m – 1,5 km (insectes ; auto-incompatibilité stricte)",
      wildTrap: "ATTENTION : cabus, Milan, kale, brocoli, chou-fleur, Bruxelles et chou-rave sont la MÊME espèce et se croisent tous ! Une seule variété en fleur par jardin.",
      vernal: "1–7 °C sur 8–12 semaines (gel critique : −6 à −10 °C selon type)",
      winter: "En place en climat doux (> −6 °C) sous paillis sec ; en climat froid, arrachage avec motte et jauge inclinée à 45° tête au nord sous paille/châssis. En mars, incision en croix (2 cm) sur pommes serrées.",
      baseYears: 4.5,
      seedOrder: "Récolter à 75–80 % de siliques jaune paille avant éclatement au soleil.",
    },
    betterave: {
      name: "Betterave (Beta vulgaris)",
      minFam: 40,
      minPro: 80,
      isolation: "1,5 – 3 km (pollen très léger transporté par le VENT !)",
      wildTrap: "CRITIQUE : même espèce que la BLETTE (poirée) et les betteraves fourragères/sucrières ! Un filet anti-insectes ne bloque PAS le pollen anémophile.",
      vernal: "2–7 °C sur 8–12 semaines (très gélive : −3 à −5 °C)",
      winter: "Arrachage avant gel, fanes tordues à 3–4 cm (évite les saignements de sève), non lavées en sable frais (1–4 °C). Replantation en bloc en mars–avril, collet affleurant.",
      baseYears: 4.5,
      seedOrder: "Récolter les hampes lorsque les glomérules virent au brun sec ; battre sur bâche.",
    },
    celeri: {
      name: "Céleri-rave (Apium graveolens)",
      minFam: 20,
      minPro: 40,
      isolation: "500 m – 1 km (insectes : petits diptères)",
      wildTrap: "Croise avec le céleri branche, le céleri à couper et l'ache des marais sauvage.",
      vernal: "2–8 °C sur 6–10 semaines (très gélif : −2 à −3 °C)",
      winter: "Arrachage précoce avant les premières gelées ; ôter les feuilles externes en gardant intact le bouquet central (3–4 cm), hiverner en jauge serrée de sable frais hors gel (1–3 °C). Replantation fin mars–avril.",
      baseYears: 3,
      seedOrder: "Récolte échelonnée des ombelles primaires et secondaires brunies (graines minuscules, tamis fin).",
    },
  };

  const HARRINGTON_PROFILES = {
    allium: { label: "Vie courte : Oignon, Poireau, Panais, Persil", base20_10: 1.5, capFridge: 14, capFreeze: 25 },
    apiacee: { label: "Vie moyenne : Carotte, Céleri, Laitue, Épinard", base20_10: 3.0, capFridge: 20, capFreeze: 35 },
    brassica: { label: "Bonne garde : Choux, Navet, Betterave, Haricot", base20_10: 4.5, capFridge: 25, capFreeze: 45 },
    solanacee: { label: "Longue garde : Tomate, Courges, Concombre", base20_10: 6.0, capFridge: 30, capFreeze: 50 },
  };

  const state = {
    tab: "bisannuelles",
    species: "carotte",
    plannedPlants: 30,
    profile: "apiacee",
    storageTemp: 5,
    seedMoisture: 6,
    seedMassG: 120,
    initHumidity: "normal",
    targetMode: "freeze",
  };

  let done = isExerciseCompletedLocal("atelier-banque-semences");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-banque-semences", {
        tab: state.tab,
        species: state.species,
        storageTemp: state.storageTemp,
        seedMoisture: state.seedMoisture,
      });
    }
  }

  function fmtDec(n, digits = 1) {
    return Number(n).toFixed(digits).replace(".", ",");
  }

  function fmtTemp(t) {
    return t < 0 ? `−${Math.abs(t)} °C` : `${t} °C`;
  }

  function renderBisannuellesControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Espèce bisannuelle porte-graines</span>
          <select class="season-select" data-s="species">
            ${Object.entries(BIENNIALS)
              .map(([id, sp]) => `<option value="${id}" ${state.species === id ? "selected" : ""}>${escapeHtml(sp.name)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Objectif de pieds en fleurs au printemps 2 : <strong data-v-plannedPlants>${state.plannedPlants} pieds</strong></span>
          <input type="range" min="4" max="100" step="2" value="${state.plannedPlants}" data-r="plannedPlants" />
        </label>
      </div>
    `;
  }

  function renderBisannuellesResults() {
    const sp = BIENNIALS[state.species] || BIENNIALS.carotte;
    const toStore = Math.ceil(state.plannedPlants * 1.3);
    const geneticOk = state.plannedPlants >= sp.minFam;
    const geneticPro = state.plannedPlants >= sp.minPro;

    const geneticDiag = geneticPro
      ? `✓ Effectif de conservation durable (≥ ${sp.minPro} pieds) : diversité génétique préservée sur le long terme sans consanguinité.`
      : geneticOk
      ? `✓ Effectif familial suffisant (≥ ${sp.minFam} pieds) : mélangez équitablement les graines de tous les pieds et échangez un lot tous les 3–4 cycles.`
      : `⚠ Risque élevé de dépression de consanguinité ! Visez au minimum ${sp.minFam} porte-graines en fleurs pour ${sp.name.split("(")[0].trim().toLowerCase()} (ou mutualisez entre 2–3 jardiniers).`;

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Population minimale recommandée</span>
          <strong class="calc-kpi-val">${sp.minFam}–${sp.minPro} pieds</strong>
          <small>Familial (${sp.minFam}) · Durable / grainothèque (${sp.minPro})</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Sujets à hiverner (marge +30 %)</span>
          <strong class="calc-kpi-val">${toStore} sujets</strong>
          <small>Pour sécuriser ${state.plannedPlants} pieds en fleurs au printemps 2</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Isolement plein air requis</span>
          <strong class="calc-kpi-val" style="font-size:1.05rem;">${escapeHtml(sp.isolation.split("(")[0].trim())}</strong>
          <small>${escapeHtml(sp.isolation.includes("(") ? sp.isolation.slice(sp.isolation.indexOf("(") + 1, -1) : "")}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${geneticOk ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Diagnostic génétique :</strong> ${escapeHtml(geneticDiag)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Vernalisation :</strong> ${escapeHtml(sp.vernal)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Protocole d'hivernage :</strong> ${escapeHtml(sp.winter)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Récolte &amp; battage :</strong> ${escapeHtml(sp.seedOrder)}</p>
        <p style="margin:0;"><strong>Risque de croisement :</strong> ${escapeHtml(sp.wildTrap)}</p>
      </div>
    `;
  }

  function renderHarringtonControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Famille / profil de longévité intrinsèque</span>
          <select class="season-select" data-s="profile">
            ${Object.entries(HARRINGTON_PROFILES)
              .map(([id, p]) => `<option value="${id}" ${state.profile === id ? "selected" : ""}>${escapeHtml(p.label)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Température de stockage : <strong data-v-storageTemp>${fmtTemp(state.storageTemp)}</strong></span>
          <input type="range" min="-18" max="30" step="1" value="${state.storageTemp}" data-r="storageTemp" />
        </label>
        <label class="lab-field">
          <span>Humidité interne des graines (H₂O) : <strong data-v-seedMoisture>${fmtDec(state.seedMoisture, 1)} %</strong></span>
          <input type="range" min="4" max="14" step="0.5" value="${state.seedMoisture}" data-r="seedMoisture" />
        </label>
      </div>
    `;
  }

  function renderHarringtonResults() {
    const prof = HARRINGTON_PROFILES[state.profile] || HARRINGTON_PROFILES.apiacee;
    const T = state.storageTemp;
    const H = state.seedMoisture;

    // Reference baseline: 20 °C and 10 % seed moisture
    const effTemp = Math.max(0, T);
    const effH = Math.max(5, H);
    const tempFactor = Math.pow(2, (20 - effTemp) / 5);
    const humidFactor = Math.pow(2, 10 - effH);
    const rawFactor = tempFactor * humidFactor * (T <= -15 ? 2.5 : T < 0 ? 1.4 : 1);

    const freezeKill = T < 0 && H >= 7.0;
    const freezeBorder = T < 0 && H >= 6.5 && H < 7.0;
    const tooDry = H < 5.0;
    const tooWet = H > 12.0;

    let estYears;
    let verdictCls = "is-ok";
    let diagMsg = "";

    if (freezeKill) {
      estYears = 0;
      verdictCls = "is-warn";
      diagMsg = `⛔ DANGER LÉTAL DE CONGÉLATION : à ${fmtTemp(T)} avec ${fmtDec(H, 1)} % d'humidité interne (≥ 7 %), l'eau libre intracellulaire forme des cristaux de glace qui déchirent les membranes et tuent 70 à 100 % des embryons ! Séchez d'abord les graines à 5–6 % au gel de silice (ratio 1:1) avant toute mise sous 0 °C.`;
    } else if (tooWet) {
      estYears = Math.min(2.0, Math.max(0.2, +(prof.base20_10 * humidFactor * Math.min(2, tempFactor)).toFixed(1)));
      verdictCls = "is-warn";
      diagMsg = `⚠ Humidité interne critique (${fmtDec(H, 1)} % > 12 %) : risque élevé de moisissures de stockage, d'échauffement respiratoire et de chute rapide du taux de germination. Passez immédiatement au préséchage (< 30 °C) puis au gel de silice.`;
    } else if (tooDry) {
      const cap = T <= -15 ? prof.capFreeze : prof.capFridge;
      estYears = Math.min(cap * 0.7, +(prof.base20_10 * Math.pow(rawFactor, 0.55)).toFixed(1));
      verdictCls = "is-warn";
      diagMsg = `⚠ Ultra-dessiccation (${fmtDec(H, 1)} % < 5 %) : descendre sous 4–5 % d'eau interne commence à fragiliser l'eau de constitution des membranes lipidiques et fissurer certains téguments. Visez la zone d'or exacte : 5 à 7 % H₂O.`;
    } else {
      // Realistic biological damping beyond pure Harrington power law
      const cap = T <= -15 ? prof.capFreeze : prof.capFridge;
      const damped = prof.base20_10 * (rawFactor <= 4 ? rawFactor : 4 + Math.log2(rawFactor / 4) * 3.8);
      estYears = Math.max(0.3, Math.min(cap, +damped.toFixed(1)));
      if (freezeBorder) {
        verdictCls = "is-warn";
        diagMsg = `⚠ Zone limite de congélation (${fmtDec(H, 1)} % H₂O à ${fmtTemp(T)}) : pour une marge de sécurité absolue à −18 °C, visez plutôt 5,0–6,0 % H₂O au silicagel, un flacon 100 % étanche et une décongélation de 12–24 h flacon FERMÉ.`;
      } else if (T > 22 || H > 10) {
        verdictCls = "is-warn";
        diagMsg = `⚠ Conditions tièdes ou humides (${fmtTemp(T)} / ${fmtDec(H, 1)} % H₂O) : la graine vieillit rapidement. En abaissant vers 5–10 °C et 6 % H₂O (bocal hermétique + silicagel), vous multipliez sa durée de vie par 4 à 10 !`;
      } else if (T <= -15) {
        diagMsg = `✓ Protocole banque de gènes validé (${fmtTemp(T)} / ${fmtDec(H, 1)} % H₂O) : conservation multi-décennale de sauvegarde ! Utilisez un flacon verre à joint ou sachet aluminium thermosoudé, et décongelez impérativement 12–24 h flacon FERMÉ avant toute ouverture.`;
      } else {
        diagMsg = `✓ Excellente zone de conservation active (${fmtTemp(T)} / ${fmtDec(H, 1)} % H₂O) : idéal pour votre grainothèque quotidienne en bocal hermétique à l'abri de la lumière. Programmez un test de germination (20–50 graines) tous les 2–3 ans.`;
      }
    }

    const factorDisplay = freezeKill
      ? "Létal (glace)"
      : rawFactor >= 10
      ? `×${Math.round(rawFactor)}`
      : `×${fmtDec(rawFactor, 1)}`;

    const lifeDisplay = freezeKill
      ? "Perte du lot !"
      : estYears >= 15
      ? `${Math.round(estYears * 0.8)}–${Math.round(estYears)} ans`
      : estYears >= 2
      ? `${fmtDec(estYears * 0.8, 1)}–${fmtDec(estYears, 1)} ans`
      : `${Math.max(2, Math.round(estYears * 12))} mois`;

    // Approximate equilibrium RH from seed moisture (rough sorption isotherm for orthodox seeds)
    const approxRh = Math.max(10, Math.min(88, Math.round((H - 3.2) * 8.2)));
    const harringtonSum = Math.round(T * 1.8 + 32 + approxRh);

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Facteur Harrington (vs 20 °C · 10 %)</span>
          <strong class="calc-kpi-val">${factorDisplay}</strong>
          <small>−5 °C = ×2 · −1 % H₂O = ×2 (entre 0–50 °C &amp; 5–14 %)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Longévité réaliste estimée (≥ 75 % germ.)</span>
          <strong class="calc-kpi-val">${lifeDisplay}</strong>
          <small>Base à 20 °C / 10 % H₂O : ≈ ${fmtDec(prof.base20_10, 1)} ans</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Indice « Somme &lt; 100 » (°F + % HR)</span>
          <strong class="calc-kpi-val">${T < 0 ? "Congélation" : `${harringtonSum} ${harringtonSum < 100 ? "✓" : "⚠"}`}</strong>
          <small>${T < 0 ? "Validé uniquement si H₂O < 7 %" : `HR d'équilibre estimée ≈ ${approxRh} %`}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${verdictCls}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0;">${escapeHtml(diagMsg)}</p>
      </div>
    `;
  }

  function renderSiliceControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Masse de graines préséchées à l'air : <strong data-v-seedMassG>${state.seedMassG} g</strong></span>
          <input type="range" min="10" max="1000" step="10" value="${state.seedMassG}" data-r="seedMassG" />
        </label>
        <label class="lab-field">
          <span>Humidité de départ (après préséchage &lt; 30 °C)</span>
          <select class="season-select" data-s="initHumidity">
            <option value="sec" ${state.initHumidity === "sec" ? "selected" : ""}>Été sec / local ventilé (~9–10 % H₂O)</option>
            <option value="normal" ${state.initHumidity === "normal" ? "selected" : ""}>Standard ambiant (~11 % H₂O)</option>
            <option value="humide" ${state.initHumidity === "humide" ? "selected" : ""}>Automne humide / grosses graines (~12–13 % H₂O)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Destination du lot de semences</span>
          <select class="season-select" data-s="targetMode">
            <option value="fridge" ${state.targetMode === "fridge" ? "selected" : ""}>Bocal hermétique au frais 4–12 °C (cible 6–7 % H₂O)</option>
            <option value="freeze" ${state.targetMode === "freeze" ? "selected" : ""}>Congélation sauvegarde −18 °C (cible 5–6 % H₂O)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderSiliceResults() {
    let ratio = 1.0;
    if (state.initHumidity === "humide") ratio += 0.4;
    else if (state.initHumidity === "sec") ratio -= 0.1;
    if (state.targetMode === "freeze") ratio += 0.15;
    ratio = Math.max(0.9, Math.min(1.6, +ratio.toFixed(2)));

    const silicaG = Math.round(state.seedMassG * ratio);
    const jarL = Math.max(0.5, +((state.seedMassG + silicaG) / 280).toFixed(1));
    const days = state.targetMode === "freeze" ? "7 à 10 jours" : "5 à 7 jours";
    const targetText = state.targetMode === "freeze" ? "5–6 % H₂O (15–20 % HR)" : "6–7 % H₂O (20–25 % HR)";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Gel de silice orange à peser</span>
          <strong class="calc-kpi-val">${silicaG} g</strong>
          <small>Ratio massique ${fmtDec(ratio, 2)}:1 (sans cobalt)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Durée en bocal hermétique (18–22 °C)</span>
          <strong class="calc-kpi-val">${days}</strong>
          <small>Équilibre visé : ${targetText}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Volume minimal du bocal à joint</span>
          <strong class="calc-kpi-val">≈ ${fmtDec(jarL, 1)} L</strong>
          <small>Graines en enveloppes papier kraft perméables</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Protocole exact :</strong> placez vos ${state.seedMassG} g de graines préséchées (&lt; 30 °C) en sachets papier kraft au-dessus de <strong>${silicaG} g de perles de silicagel orange</strong> dans un bocal à joint caoutchouc pendant <strong>${days}</strong>, puis retirez le silicagel pour ne pas descendre sous 4–5 % H₂O.</p>
        <p style="margin:0;"><strong>Régénération infinie :</strong> dès que les perles virent au vert foncé, étalez-les au four à <strong>110–120 °C pendant 1–2 h</strong> jusqu'au retour à l'orange vif, puis laissez refroidir dans un bocal fermé.</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Laboratoire 3-en-1";
    }
    const vPl = host.querySelector("[data-v-plannedPlants]");
    if (vPl) vPl.textContent = `${state.plannedPlants} pieds`;
    const vT = host.querySelector("[data-v-storageTemp]");
    if (vT) vT.textContent = fmtTemp(state.storageTemp);
    const vM = host.querySelector("[data-v-seedMoisture]");
    if (vM) vM.textContent = `${fmtDec(state.seedMoisture, 1)} %`;
    const vG = host.querySelector("[data-v-seedMassG]");
    if (vG) vG.textContent = `${state.seedMassG} g`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "bisannuelles"
          ? renderBisannuellesResults()
          : state.tab === "harrington"
          ? renderHarringtonResults()
          : renderSiliceResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "bisannuelles"
        ? renderBisannuellesControls()
        : state.tab === "harrington"
        ? renderHarringtonControls()
        : renderSiliceControls();

    ctrl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        updateResults();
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
        <p class="lab-kicker">Porte-graines bisannuels &amp; grainothèque • Chapitre 12.4</p>
        <h3>Calculateur Bisannuelles, Loi de Harrington &amp; Dessiccation Silicagel</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="bisannuelles">Porte-graines bisannuels</button>
      <button type="button" class="pill-btn" data-tab="harrington">Loi de Harrington &amp; −18 °C</button>
      <button type="button" class="pill-btn" data-tab="silice">Dosage gel de silice (1:1)</button>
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
