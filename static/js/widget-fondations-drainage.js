import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-fondations-drainage"]');

if (host) {
  const ZONES = {
    littoral: { label: "Plaine océanique / littoral Sud", baseCm: 50 },
    tempere: { label: "Intérieur tempéré / Bassin parisien / Centre", baseCm: 65 },
    continental: { label: "Est continental (Alsace, Lorraine, Bourgogne, Jura)", baseCm: 80 },
    montagne: { label: "Zone froide / piémont alpin ou pyrénéen", baseCm: 90 },
  };

  const state = {
    tab: "fondations",
    lengthM: 6,
    widthM: 4,
    zone: "tempere",
    altitudeM: 250,
    rga: "moyen",
    foundType: "plots250", // plots200 | plots250 | plots300 | pieux
    // Tab 2: drainage & securite
    wallType: "neuf", // neuf | ancien
    trenchDepthM: 0.9,
    pipeType: "rigide100", // rigide100 | agricole
    geoPos: "massif", // massif | tuyau | aucun
    slopePct: 1.5,
    dtDict: "oui", // oui | non
  };

  let done = isExerciseCompletedLocal("atelier-fondations-drainage");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-fondations-drainage", {
        tab: state.tab,
        lengthM: state.lengthM,
        widthM: state.widthM,
        zone: state.zone,
        foundType: state.foundType,
      });
    }
  }

  function computeHorsGelCm() {
    const base = ZONES[state.zone].baseCm;
    const altExtra = state.altitudeM > 200 ? Math.ceil((state.altitudeM - 200) / 200) * 5 : 0;
    return Math.min(140, base + altExtra);
  }

  function renderFondationsControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Longueur bâtiment (L) : <strong data-v-lengthM>${state.lengthM.toFixed(1).replace(".", ",")} m</strong></span>
          <input type="range" min="2" max="16" step="0.5" value="${state.lengthM}" data-r="lengthM" />
        </label>
        <label class="lab-field">
          <span>Largeur bâtiment (l) : <strong data-v-widthM>${state.widthM.toFixed(1).replace(".", ",")} m</strong></span>
          <input type="range" min="2" max="12" step="0.5" value="${state.widthM}" data-r="widthM" />
        </label>
        <label class="lab-field">
          <span>Zone climatique (hors-gel)</span>
          <select class="season-select" data-s="zone">
            ${Object.entries(ZONES)
              .map(([k, v]) => `<option value="${k}" ${state.zone === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Altitude du terrain : <strong data-v-altitudeM>${state.altitudeM} m</strong></span>
          <input type="range" min="0" max="1600" step="50" value="${state.altitudeM}" data-r="altitudeM" />
        </label>
        <label class="lab-field">
          <span>Aléa RGA (Géorisques)</span>
          <select class="season-select" data-s="rga">
            <option value="faible" ${state.rga === "faible" ? "selected" : ""}>Faible ou nul</option>
            <option value="moyen" ${state.rga === "moyen" ? "selected" : ""}>Moyen (argiles gonflantes)</option>
            <option value="fort" ${state.rga === "fort" ? "selected" : ""}>Fort (retrait-gonflement élevé)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Type de fondation légère</span>
          <select class="season-select" data-s="foundType">
            <option value="plots200" ${state.foundType === "plots200" ? "selected" : ""}>Plots béton coffrés Ø 200 mm</option>
            <option value="plots250" ${state.foundType === "plots250" ? "selected" : ""}>Plots béton coffrés Ø 250 mm (standard atelier)</option>
            <option value="plots300" ${state.foundType === "plots300" ? "selected" : ""}>Plots béton coffrés Ø 300 mm (lourd)</option>
            <option value="pieux" ${state.foundType === "pieux" ? "selected" : ""}>Pieux vissés acier galvanisé (zéro béton)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderFondationsResults() {
    const L = state.lengthM;
    const W = state.widthM;
    const diagM = Math.hypot(L, W);
    const diagMm = Math.round(diagM * 1000);
    const horsGelCm = computeHorsGelCm();
    const rgaMinCm = state.rga === "fort" ? 120 : state.rga === "moyen" ? 80 : 0;
    const targetDepthCm = Math.max(horsGelCm, state.rga === "faible" ? horsGelCm : Math.min(rgaMinCm, 120));

    // Grille de plots/pieux : entraxe max 2,5 m
    const cols = Math.max(2, Math.ceil(L / 2.5) + 1);
    const rows = Math.max(2, Math.ceil(W / 2.5) + 1);
    const count = cols * rows;
    const stepL = (L / (cols - 1)).toFixed(2).replace(".", ",");
    const stepW = (W / (rows - 1)).toFixed(2).replace(".", ",");

    let volBlock = "";
    if (state.foundType === "pieux") {
      const pileLenM = Math.max(1.2, +((targetDepthCm + 40) / 100).toFixed(1));
      volBlock = `
        <div class="calc-kpi">
          <span class="calc-kpi-label">Pieux vissés galvanisés (grille ${cols} × ${rows})</span>
          <strong class="calc-kpi-val">${count} pieux · 0 L béton</strong>
          <small>Longueur mini ≈ ${pileLenM.toFixed(1).replace(".", ",")} m · entraxe ${stepL} × ${stepW} m</small>
        </div>`;
    } else {
      const diamM = state.foundType === "plots200" ? 0.2 : state.foundType === "plots250" ? 0.25 : 0.3;
      const heightM = (targetDepthCm + 20) / 100; // +20 cm hors sol
      const volOneL = Math.PI * (diamM / 2) ** 2 * heightM * 1000;
      const volTotalL = Math.round(volOneL * count * 1.1); // +10% marge / fond de fouille
      const volTotalM3 = (volTotalL / 1000).toFixed(2).replace(".", ",");
      const bags35 = Math.ceil(volTotalL / 17.5);
      volBlock = `
        <div class="calc-kpi">
          <span class="calc-kpi-label">Plots béton (grille ${cols} × ${rows} · +20 cm hors sol)</span>
          <strong class="calc-kpi-val">${count} plots · ${volTotalM3} m³</strong>
          <small>≈ ${volTotalL} L (+10 % marge) ≈ ${bags35} sacs de 35 kg (béton prêt à l'emploi) · entraxe ${stepL} × ${stepW} m</small>
        </div>`;
    }

    const eqMult = Math.min(L, W) >= 8 ? 2 : 1;
    const notes = [];
    let isWarn = false;
    notes.push(
      `Équerre 3-4-5 : tracez ${3 * eqMult} m sur la façade et ${4 * eqMult} m sur le retour → l'hypoténuse doit tomber exactement à ${5 * eqMult} m, puis vérifiez que les DEUX diagonales mesurent exactement ${diagM.toFixed(3).replace(".", ",")} m (${diagMm.toLocaleString("fr-FR")} mm, tolérance ≤ 5 mm).`
    );
    if (state.rga !== "faible") {
      isWarn = true;
      notes.push(
        `Aléa RGA ${state.rga} : profondeur d'ancrage recommandée portée à ${targetDepthCm} cm (hors-gel pur : ${horsGelCm} cm). Pour un bâtiment habité ou maçonné, l'étude géotechnique G2 AVP/PRO est indispensable (une G1 de vente ne dimensionne pas les fondations !).`
      );
    } else {
      notes.push(
        `Profondeur hors-gel retenue : ${horsGelCm} cm sous terrain fini (altitude ${state.altitudeM} m). Décapage préalable de toute la terre végétale obligatoire !`
      );
    }
    if (state.foundType === "pieux") {
      notes.push(
        "Pieux vissés : contrôlez la portance réelle par le test de couple (N·m) au vissage. Réversibles, zéro déblai, mais prévoir pré-forage en cas de roche affleurante."
      );
    } else {
      notes.push(
        "Plots coffrés en tube carton : armez chaque plot (cage 4 HA10 ou 2 épingles, enrobage ≥ 3–4 cm), béton dosé à 350 kg/m³ et platines métalliques galvanisées gardant le bois à ≥ 15–20 cm du sol."
      );
    }

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Diagonale exacte d'équerrage (${L.toFixed(1).replace(".", ",")} × ${W.toFixed(1).replace(".", ",")} m)</span>
          <strong class="calc-kpi-val">${diagM.toFixed(3).replace(".", ",")} m</strong>
          <small>${diagMm.toLocaleString("fr-FR")} mm · Surface ${(L * W).toFixed(1).replace(".", ",")} m² · Chaises à +1,2 m hors emprise</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Ancrage mini (Hors-gel / RGA)</span>
          <strong class="calc-kpi-val">${targetDepthCm} cm</strong>
          <small>Hors-gel climatique seul : ${horsGelCm} cm · niveau à eau ±2 mm</small>
        </div>
        ${volBlock}
      </div>

      <div class="lab-diagnosis ${isWarn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <ul style="margin:0;padding-left:1.2rem;">
          ${notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  function renderDrainageControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Type de bâtiment à drainer</span>
          <select class="season-select" data-s="wallType">
            <option value="neuf" ${state.wallType === "neuf" ? "selected" : ""}>Bâti neuf sur semelle béton armé</option>
            <option value="ancien" ${state.wallType === "ancien" ? "selected" : ""}>Vieux mur en pierre / terre (sans semelle béton)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Profondeur de la tranchée : <strong data-v-trenchDepthM>${state.trenchDepthM.toFixed(2).replace(".", ",")} m</strong></span>
          <input type="range" min="0.4" max="2.2" step="0.1" value="${state.trenchDepthM}" data-r="trenchDepthM" />
        </label>
        <label class="lab-field">
          <span>Tuyau de drainage choisi</span>
          <select class="season-select" data-s="pipeType">
            <option value="rigide100" ${state.pipeType === "rigide100" ? "selected" : ""}>Tuyau drain rigide perforé à fond plat Ø 100 mm</option>
            <option value="agricole" ${state.pipeType === "agricole" ? "selected" : ""}>Drain agricole annelé souple en couronne</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Position du géotextile anticontaminant</span>
          <select class="season-select" data-s="geoPos">
            <option value="massif" ${state.geoPos === "massif" ? "selected" : ""}>Enveloppant TOUT le massif de gravier lavé 20/40</option>
            <option value="tuyau" ${state.geoPos === "tuyau" ? "selected" : ""}>Enroulé directement autour du tuyau (« chaussette »)</option>
            <option value="aucun" ${state.geoPos === "aucun" ? "selected" : ""}>Aucun géotextile (terre directe sur graviers)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Pente de la cunette étanche : <strong data-v-slopePct>${state.slopePct.toFixed(1).replace(".", ",")} %</strong></span>
          <input type="range" min="0" max="3" step="0.5" value="${state.slopePct}" data-r="slopePct" />
        </label>
        <label class="lab-field">
          <span>Déclaration DT-DICT (reseaux-et-canalisations.ineris.fr)</span>
          <select class="season-select" data-s="dtDict">
            <option value="oui" ${state.dtDict === "oui" ? "selected" : ""}>Déposée et récépissés reçus avant creusement</option>
            <option value="non" ${state.dtDict === "non" ? "selected" : ""}>Non faite (terrain privé)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderDrainageResults() {
    const errors = [];
    const okPoints = [];

    if (state.dtDict === "non") {
      errors.push("⛔ ARRÊT CHANTIER : la déclaration DT-DICT gratuite est OBLIGATOIRE avant tout coup de godet, même sur terrain privé (risque mortel gaz / électricité HTA 20 000 V) !");
    } else {
      okPoints.push("✓ DT-DICT anticipée : vérifiez le marquage au sol et approchez les réseaux sensibles exclusivement à la main.");
    }

    if (state.trenchDepthM > 1.3) {
      errors.push(`⛔ DANGER MORTEL D'ÉBOULEMENT (${state.trenchDepthM.toFixed(2).replace(".", ",")} m > 1,30 m) : 1 m³ de terre pèse 1,6 à 2 tonnes ! Descente INTERDITE sans blindage étayé ou talutage large ≤ 45° (≤ 33° / 1:1,5 en sol meuble ou humide) + déblais reculés à ≥ 50 cm du bord.`);
    } else if (state.trenchDepthM >= 1.0) {
      okPoints.push(`⚠ Tranchée de ${state.trenchDepthM.toFixed(2).replace(".", ",")} m : en sol sableux, remblayé ou détrempé, talutez (≤ 33–45°) ou blindez dès 1,00 m et gardez les déblais à ≥ 50 cm du bord.`);
    } else {
      okPoints.push(`✓ Profondeur modérée (${state.trenchDepthM.toFixed(2).replace(".", ",")} m) : déposez tout de même les déblais à ≥ 40–50 cm du bord de fouille.`);
    }

    if (state.wallType === "ancien") {
      okPoints.push("⚠ VIGILANCE BÂTI ANCIEN EN PIERRE : NE JAMAIS creuser au pied ni sous la base du mur (risque de déchaussement et d'effondrement) ! Décalez impérativement la tranchée de 1,00 à 1,50 m du mur et ne posez aucun film étanche/bitume contre la pierre à la chaux.");
    } else {
      okPoints.push("✓ Bâti neuf béton : fil d'eau du drain au niveau (jamais plus bas) de la sous-face de semelle, décalé de 1,5–2 m si sol RGA fort.");
    }

    if (state.pipeType === "agricole") {
      errors.push("✗ ERREUR MATÉRIEL : proscrivez le drain agricole annelé souple autour d'un bâtiment ! Il s'écrase, crée des contre-pentes et ne peut pas être hydrocuré. Remplacez par un drain rigide perforé à fond plat Ø 100 mm.");
    } else {
      okPoints.push("✓ Tuyau drain rigide perforé Ø 100 mm conforme (fentes vers le haut, curage possible via regards aux angles).");
    }

    if (state.geoPos === "tuyau") {
      errors.push("✗ ERREUR FATALE DE COLMATAGE : ne JAMAIS enrouler le géotextile directement sur le tuyau ! Enveloppez TOUT le massif de gravier lavé 20/40 (en chausson contre les parois de terre).");
    } else if (state.geoPos === "aucun") {
      errors.push("✗ Sans géotextile autour du massif de gravier 20/40, les fines argilo-limoneuses migrent dans les cailloux et bouchent le drainage.");
    } else {
      okPoints.push("✓ Géotextile ≥ 150 g/m² enveloppant le massif de gravier lavé 20/40 : filtration durable sans colmatage.");
    }

    if (state.slopePct < 1.0) {
      errors.push(`✗ Pente insuffisante (${state.slopePct.toFixed(1).replace(".", ",")} %) : risque de stagnation et d'envasement. Réglez la cunette étanche entre 1 % et 2 % (1 à 2 cm/m).`);
    } else if (state.slopePct > 2.0) {
      okPoints.push(`⚠ Pente forte (${state.slopePct.toFixed(1).replace(".", ",")} % > 2 %) : privilégiez 1 à 2 % sur cunette étanche et prévoyez des regards de visite aux angles + exutoire gravitaire séparé des gouttières.`);
    } else {
      okPoints.push(`✓ Cunette étanche à ${state.slopePct.toFixed(1).replace(".", ",")} % (plage idéale 1–2 %) + regards aux angles + exutoire libre avec grille anti-rongeurs (gouttières séparées !).`);
    }

    const isCrit = errors.length > 0;
    return `
      <div class="lab-diagnosis ${isCrit ? "is-warn" : "is-ok"}" style="margin-top:0.9rem;" aria-live="polite">
        <p style="margin:0 0 0.5rem 0;"><strong>${isCrit ? `Audit : ${errors.length} alerte${errors.length > 1 ? "s" : ""} critique${errors.length > 1 ? "s" : ""} à corriger avant de creuser` : "✓ Configuration de tranchée drainante conforme et sécurisée !"}</strong></p>
        <ul style="margin:0;padding-left:1.2rem;">
          ${errors.map((e) => `<li><strong>${escapeHtml(e)}</strong></li>`).join("")}
          ${okPoints.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur Chantier";
    }
    const vL = host.querySelector("[data-v-lengthM]");
    if (vL) vL.textContent = `${state.lengthM.toFixed(1).replace(".", ",")} m`;
    const vW = host.querySelector("[data-v-widthM]");
    if (vW) vW.textContent = `${state.widthM.toFixed(1).replace(".", ",")} m`;
    const vAlt = host.querySelector("[data-v-altitudeM]");
    if (vAlt) vAlt.textContent = `${state.altitudeM} m`;
    const vDepth = host.querySelector("[data-v-trenchDepthM]");
    if (vDepth) vDepth.textContent = `${state.trenchDepthM.toFixed(2).replace(".", ",")} m`;
    const vSlope = host.querySelector("[data-v-slopePct]");
    if (vSlope) vSlope.textContent = `${state.slopePct.toFixed(1).replace(".", ",")} %`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML = state.tab === "fondations" ? renderFondationsResults() : renderDrainageResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML = state.tab === "fondations" ? renderFondationsControls() : renderDrainageControls();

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
        <p class="lab-kicker">Terrassement &amp; Fondations • Chapitre 33.4</p>
        <h3>Calculateur Diagonale 3-4-5, Hors-gel, Plots / Pieux &amp; Audit Drainage</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="fondations">1. Implantation, hors-gel &amp; plots</button>
      <button type="button" class="pill-btn" data-tab="drainage">2. Audit drainage &amp; sécurité tranchée</button>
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
