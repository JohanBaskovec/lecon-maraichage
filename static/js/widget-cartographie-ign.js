import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-cartographie-ign"]');

if (host) {
  const CARDINALS = [
    "N", "NNE", "NE", "ENE",
    "E", "ESE", "SE", "SSE",
    "S", "SSO", "SO", "OSO",
    "O", "ONO", "NO", "NNO",
  ];

  function toCardinal(deg) {
    const norm = ((deg % 360) + 360) % 360;
    const idx = Math.round(norm / 22.5) % 16;
    return CARDINALS[idx];
  }

  function normDeg(deg) {
    return +(((deg % 360) + 360) % 360).toFixed(1);
  }

  const state = {
    tab: "pente",
    scale: 25000,
    mapCm: 2.5,
    elevM: 30,
    basinM2: 10000,
    rainMm: 50,
    runoffC: 0.25,
    azMode: "carte_vers_terrain",
    azDeg: 120,
    declDeg: 2.0,
    walkM: 1000,
  };

  let done = isExerciseCompletedLocal("atelier-cartographie-ign");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-cartographie-ign", {
        tab: state.tab,
        scale: state.scale,
        basinM2: state.basinM2,
        azDeg: state.azDeg,
      });
    }
  }

  function renderPenteControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Échelle de la carte ou du plan</span>
          <select class="season-select" data-s="scale">
            <option value="25000" ${Number(state.scale) === 25000 ? "selected" : ""}>IGN TOP 25 — 1:25 000 (1 cm = 250 m)</option>
            <option value="5000" ${Number(state.scale) === 5000 ? "selected" : ""}>Plan parcellaire / ferme — 1:5 000 (1 cm = 50 m)</option>
            <option value="1000" ${Number(state.scale) === 1000 ? "selected" : ""}>Plan cadastral / masterplan — 1:1 000 (1 cm = 10 m)</option>
            <option value="500" ${Number(state.scale) === 500 ? "selected" : ""}>Plan de masse détaillé — 1:500 (1 cm = 5 m)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Distance mesurée à la règle sur la carte : <strong data-v-mapCm>${state.mapCm.toFixed(1).replace(".", ",")} cm</strong></span>
          <input type="range" min="0.5" max="20" step="0.5" value="${state.mapCm}" data-r="mapCm" />
        </label>
        <label class="lab-field">
          <span>Dénivelé Δh lu sur les courbes de niveau : <strong data-v-elevM>${state.elevM} m</strong></span>
          <input type="range" min="0" max="200" step="1" value="${state.elevM}" data-r="elevM" />
        </label>
      </div>
    `;
  }

  function renderPenteResults() {
    const scale = Number(state.scale) || 25000;
    const horizM = (state.mapCm * scale) / 100;
    const slopeDistM = Math.hypot(horizM, state.elevM);
    const pct = horizM > 0 ? (state.elevM / horizM) * 100 : 0;
    const deg = horizM > 0 ? (Math.atan(state.elevM / horizM) * 180) / Math.PI : 0;
    const eq5 = +(state.elevM / 5).toFixed(1);
    const eq10 = +(state.elevM / 10).toFixed(1);

    let verdict;
    if (pct < 2) {
      verdict = {
        cls: "is-ok",
        title: "Terrain très plat (< 2 %)",
        text: "Excellent pour le maraîchage et les serres, mais surveillez l'évacuation hivernale en sol argileux (planches bombées, fossés de drainage doux à 0,5–1 %). Vérifiez que la parcelle n'est pas une cuvette fermée ou un point bas gélif.",
      };
    } else if (pct < 5) {
      verdict = {
        cls: "is-ok",
        title: "Pente douce idéale (2–5 %)",
        text: "Zone reine du maraîchage bio-intensif : drainage naturel fiable et faible risque d'érosion. Tracez vos planches permanentes perpendiculairement à la pente (en courbes de niveau) et captez les eaux des chemins vers vos haies.",
      };
    } else if (pct < 10) {
      verdict = {
        cls: "is-ok",
        title: "Pente modérée — idéale pour baissières & keyline (5–10 %)",
        text: "Excellente configuration pour ralentir et infiltrer l'eau par baissières (swales) en courbes de niveau, verger enherbé et planches permanentes paillées. Ne laissez JAMAIS ce sol nu ou labouré dans le sens de la pente (ravinement rapide !).",
      };
    } else if (pct < 15) {
      verdict = {
        cls: "is-warn",
        title: "Pente soutenue (10–15 %) — prudence mécanique & terrasses",
        text: "La mécanisation devient risquée (dévers) et tout sol nu s'érode gravement. Privilégiez les petites terrasses manuelles, le verger haute-tige enherbé, les petits fruits paillés ou le pâturage tournant.",
      };
    } else if (pct <= 25) {
      verdict = {
        cls: "is-warn",
        title: "Pente forte (15–25 %) — terrasses soutenues ou agroforesterie",
        text: "Évitez les baissières profondes en sol argileux (risque de glissement du talus gorgé d'eau !). Misez sur des murets/terrasses en pierre sèche, fascines, verger rustique enherbé ou pâturage ovin/caprin.",
      };
    } else {
      verdict = {
        cls: "is-warn",
        title: "Pente très forte (> 25 %) — vocation forestière",
        text: "Pente trop raide et instable pour la culture potagère ou les engins : consacrez ce versant à la forêt paysanne, aux arbres têtards (trognes), à la châtaigneraie ou à une zone refuge de biodiversité.",
      };
    }

    const fmtDistM = (m) => (m < 100 ? m.toFixed(1).replace(".", ",") : String(Math.round(m)));
    const distStr =
      horizM >= 1000
        ? `${(horizM / 1000).toFixed(2).replace(".", ",")} km (${Math.round(horizM)} m)`
        : `${fmtDistM(horizM)} m`;

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Distance horizontale réelle (1:${scale.toLocaleString("fr-FR")})</span>
          <strong class="calc-kpi-val">${distStr}</strong>
          <small>Distance réelle inclinée au sol : ${fmtDistM(slopeDistM)} m</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Pente calculée (% et angle °)</span>
          <strong class="calc-kpi-val">${pct.toFixed(1).replace(".", ",")} % (${deg.toFixed(1).replace(".", ",")}°)</strong>
          <small>Repère physique : 100 % = 45° (jamais 90°)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Intervalles de courbes IGN (Δh = ${state.elevM} m)</span>
          <strong class="calc-kpi-val">${eq5.toString().replace(".", ",")} (éq. 5 m) · ${eq10.toString().replace(".", ",")} (éq. 10 m)</strong>
          <small>Dans QGIS + LIDAR HD : ${state.elevM} courbes à 1 m !</small>
        </div>
      </div>

      <div class="lab-diagnosis ${verdict.cls}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>${escapeHtml(verdict.title)} :</strong> ${escapeHtml(verdict.text)}</p>
        <p style="margin:0;"><strong>Formule vérifiée :</strong> pente = (${state.elevM} m / ${fmtDistM(horizM)} m) × 100 = <strong>${pct.toFixed(1).replace(".", ",")} %</strong>. Pour piqueter un ouvrage hydraulique (baissière à 0–0,5 %) sur le terrain, utilisez un niveau à eau ou un niveau optique (jamais le seul GPS smartphone).</p>
      </div>
    `;
  }

  function renderBassinControls() {
    const ha = (state.basinM2 / 10000).toFixed(2).replace(".", ",");
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface du bassin versant amont (délimitée par les crêtes) : <strong data-v-basinM2>${state.basinM2.toLocaleString("fr-FR")} m² (${ha} ha)</strong></span>
          <input type="range" min="500" max="50000" step="500" value="${state.basinM2}" data-r="basinM2" />
        </label>
        <label class="lab-field">
          <span>Épisode pluvieux de dimensionnement (24 h) : <strong data-v-rainMm>${state.rainMm} mm</strong></span>
          <input type="range" min="10" max="120" step="5" value="${state.rainMm}" data-r="rainMm" />
        </label>
        <label class="lab-field">
          <span>Occupation du sol &amp; coefficient de ruissellement C</span>
          <select class="season-select" data-s="runoffC">
            <option value="0.12" ${Number(state.runoffC) === 0.12 ? "selected" : ""}>Forêt ou prairie perméable épaisse (C ≈ 0,12)</option>
            <option value="0.25" ${Number(state.runoffC) === 0.25 ? "selected" : ""}>Prairie argileuse saturée ou verger en pente (C ≈ 0,25)</option>
            <option value="0.40" ${Number(state.runoffC) === 0.40 ? "selected" : ""}>Sol cultivé / labouré ou limons battants (C ≈ 0,40)</option>
            <option value="0.80" ${Number(state.runoffC) === 0.80 ? "selected" : ""}>Toitures, cours et chemins empierrés (C ≈ 0,80)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderBassinResults() {
    const c = Number(state.runoffC) || 0.25;
    const totalL = state.basinM2 * state.rainMm;
    const totalM3 = totalL / 1000;
    const runoffL = Math.round(totalL * c);
    const runoffM3 = runoffL / 1000;
    const ponds50 = +(runoffM3 / 50).toFixed(1);

    const overflowWarn =
      runoffM3 >= 120
        ? "⚠ Volume de pointe élevé ! Dimensionnez impérativement un déversoir de trop-plein très large, enherbé ou empierré (pente douce vers un exutoire sûr) pour éviter toute rupture de digue en cas d'orage cévenol ou estival."
        : runoffM3 >= 30
        ? "✓ Apport très intéressant pour alimenter une mare naturelle ou un réseau de baissières : prévoyez toujours un trop-plein large enherbé de niveau (30–50 cm sous la crête de digue)."
        : "✓ Micro-bassin modeste et facile à maîtriser : l'eau ruisselée s'infiltre aisément dans une petite mare familiale ou une noue végétalisée.";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Pluie totale reçue sur le bassin</span>
          <strong class="calc-kpi-val">${totalM3 < 10 ? totalM3.toFixed(1).replace(".", ",") : totalM3.toFixed(0)} m³</strong>
          <small>${Math.round(totalL).toLocaleString("fr-FR")} L pour ${state.rainMm} mm de pluie</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Volume ruisselé à l'exutoire (C = ${c.toFixed(2).replace(".", ",")})</span>
          <strong class="calc-kpi-val">${runoffM3.toFixed(1).replace(".", ",")} m³</strong>
          <small>Soit ${runoffL.toLocaleString("fr-FR")} L arrivant au point bas</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Équivalent mares de 50 m³</span>
          <strong class="calc-kpi-val">${ponds50.toString().replace(".", ",")} × mare 50 m³</strong>
          <small>Règle : V = Surface (m²) × Pluie (mm) × C</small>
        </div>
      </div>

      <div class="lab-diagnosis ${runoffM3 >= 120 ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Dimensionnement hydraulique :</strong> ${overflowWarn}</p>
        <p style="margin:0;"><strong>Rappel topographique :</strong> dans un <strong>thalweg</strong>, le V des courbes pointe vers l'<strong>AMONT</strong>. Tracez le contour exact de votre bassin sur le MNT <strong>LIDAR HD IGN</strong> (courbes à 0,5–1 m dans QGIS) et croisez avec <strong>Géorisques (PPRI)</strong> avant tout terrassement.</p>
      </div>
    `;
  }

  function renderAzimutControls() {
    const declSign = state.declDeg > 0 ? `+${state.declDeg.toFixed(1).replace(".", ",")}° Est` : state.declDeg < 0 ? `${state.declDeg.toFixed(1).replace(".", ",")}° Ouest` : "0,0° (nulle)";
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Sens de conversion</span>
          <select class="season-select" data-s="azMode">
            <option value="carte_vers_terrain" ${state.azMode === "carte_vers_terrain" ? "selected" : ""}>Carte IGN → Boussole terrain (suivre un cap)</option>
            <option value="terrain_vers_carte" ${state.azMode === "terrain_vers_carte" ? "selected" : ""}>Boussole terrain → Carte IGN (reporter une visée / triangulation)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>${state.azMode === "carte_vers_terrain" ? "Azimut géographique lu sur la carte" : "Azimut magnétique visé à la boussole"} : <strong data-v-azDeg>${state.azDeg}° (${toCardinal(state.azDeg)})</strong></span>
          <input type="range" min="0" max="359" step="1" value="${state.azDeg}" data-r="azDeg" />
        </label>
        <label class="lab-field">
          <span>Déclinaison magnétique locale (France métro ≈ 0° à +4° Est) : <strong data-v-declDeg>${declSign}</strong></span>
          <input type="range" min="-15" max="15" step="0.5" value="${state.declDeg}" data-r="declDeg" />
        </label>
        <label class="lab-field">
          <span>Distance de visée / marche (pour calculer la dérive) : <strong data-v-walkM>${state.walkM} m</strong></span>
          <input type="range" min="100" max="5000" step="100" value="${state.walkM}" data-r="walkM" />
        </label>
      </div>
    `;
  }

  function renderAzimutResults() {
    const isToField = state.azMode === "carte_vers_terrain";
    // Az_geo = Az_mag + Decl (East positive)
    const converted = isToField ? normDeg(state.azDeg - state.declDeg) : normDeg(state.azDeg + state.declDeg);
    const backAz = normDeg(converted + 180);
    const driftM = Math.round(state.walkM * Math.sin((Math.abs(state.declDeg) * Math.PI) / 180));
    const formulaTxt = isToField
      ? `Azimut magnétique = ${state.azDeg}° − (${state.declDeg >= 0 ? "+" : ""}${state.declDeg.toFixed(1).replace(".", ",")}°) = ${converted.toFixed(1).replace(".", ",")}°`
      : `Azimut carte = ${state.azDeg}° + (${state.declDeg >= 0 ? "+" : ""}${state.declDeg.toFixed(1).replace(".", ",")}°) = ${converted.toFixed(1).replace(".", ",")}°`;

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">${isToField ? "Cap magnétique à suivre à la boussole" : "Azimut géographique à tracer sur la carte"}</span>
          <strong class="calc-kpi-val">${converted.toFixed(1).replace(".", ",")}° (${toCardinal(converted)})</strong>
          <small>${escapeHtml(formulaTxt)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Contre-azimut (± 180° · retour / triangulation)</span>
          <strong class="calc-kpi-val">${backAz.toFixed(1).replace(".", ",")}° (${toCardinal(backAz)})</strong>
          <small>${isToField ? "Cap boussole de retour vers votre point de départ" : "Droite depuis l'amer vers vous sur la carte"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Erreur latérale évitée sur ${state.walkM} m</span>
          <strong class="calc-kpi-val">${driftM} m</strong>
          <small>Décalage si on ignorait ${Math.abs(state.declDeg).toFixed(1).replace(".", ",")}° de déclinaison</small>
        </div>
      </div>

      <div class="lab-diagnosis ${driftM >= 50 ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Geste boussole à plaquette :</strong> ${isToField ? `réglez le cadran sur <strong>${converted.toFixed(1).replace(".", ",")}°</strong>, tenez la boussole à plat loin de tout métal et pivotez sur vous-même jusqu'à superposer la pointe rouge de l'aiguille dans le « garage », puis suivez la flèche de direction.` : `pour trianguler votre position, tracez sur la carte la droite partant de l'amer visé selon le contre-azimut <strong>${backAz.toFixed(1).replace(".", ",")}°</strong>, puis répétez avec un 2ᵉ et un 3ᵉ amer.`}</p>
        <p style="margin:0;"><strong>Vigilance métal :</strong> tenez la boussole à plus de 3–5 m des clôtures en fer, smartphones, outils et véhicules (déviation instantanée de 15° à 90° !).</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur 3-en-1";
    }
    const vCm = host.querySelector("[data-v-mapCm]");
    if (vCm) vCm.textContent = `${state.mapCm.toFixed(1).replace(".", ",")} cm`;
    const vElev = host.querySelector("[data-v-elevM]");
    if (vElev) vElev.textContent = `${state.elevM} m`;
    const vBasin = host.querySelector("[data-v-basinM2]");
    if (vBasin) vBasin.textContent = `${state.basinM2.toLocaleString("fr-FR")} m² (${(state.basinM2 / 10000).toFixed(2).replace(".", ",")} ha)`;
    const vRain = host.querySelector("[data-v-rainMm]");
    if (vRain) vRain.textContent = `${state.rainMm} mm`;
    const vAz = host.querySelector("[data-v-azDeg]");
    if (vAz) vAz.textContent = `${state.azDeg}° (${toCardinal(state.azDeg)})`;
    const vDecl = host.querySelector("[data-v-declDeg]");
    if (vDecl) {
      vDecl.textContent =
        state.declDeg > 0
          ? `+${state.declDeg.toFixed(1).replace(".", ",")}° Est`
          : state.declDeg < 0
          ? `${state.declDeg.toFixed(1).replace(".", ",")}° Ouest`
          : "0,0° (nulle)";
    }
    const vWalk = host.querySelector("[data-v-walkM]");
    if (vWalk) vWalk.textContent = `${state.walkM} m`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "pente"
          ? renderPenteResults()
          : state.tab === "bassin"
          ? renderBassinResults()
          : renderAzimutResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "pente"
        ? renderPenteControls()
        : state.tab === "bassin"
        ? renderBassinControls()
        : renderAzimutControls();

    ctrl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const key = sel.dataset.s;
        state[key] = key === "scale" || key === "runoffC" ? Number(sel.value) : sel.value;
        markInteracted();
        if (key === "azMode") renderControls();
        else updateResults();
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
        <p class="lab-kicker">Cartographie IGN &amp; topographie • Chapitre 20.3</p>
        <h3>Calculateur topographique : pente %, échelle IGN, bassin versant &amp; azimut</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="pente">1. Échelle IGN &amp; Pente %</button>
      <button type="button" class="pill-btn" data-tab="bassin">2. Bassin versant &amp; eau</button>
      <button type="button" class="pill-btn" data-tab="azimut">3. Azimut &amp; déclinaison</button>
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
