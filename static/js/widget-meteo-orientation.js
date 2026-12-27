import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-meteo-orientation"]');

if (host) {
  const CLOUDS = {
    clair: {
      label: "Ciel parfaitement dégagé (sans nuages)",
      tag: "Ciel clair",
      outlook: "Temps sec en journée ; fort rayonnement nocturne si le vent tombe.",
      stormRisk: false,
      frontRisk: false,
      clearSky: true,
    },
    cirrus_halo: {
      label: "Cirrus s'épaississant en cirrostratus (halo solaire/lunaire)",
      tag: "Précurseur de front chaud",
      outlook: "Dégradation probable sous 24 à 36 h (altostratus puis pluie régulière).",
      stormRisk: false,
      frontRisk: true,
      clearSky: false,
    },
    cumulus_humilis: {
      label: "Cumulus humilis (petits nuages plats à base horizontale)",
      tag: "Beau temps convectif stable",
      outlook: "Journée calme et lumineuse, idéale pour sarcler ou récolter au sec.",
      stormRisk: false,
      frontRisk: false,
      clearSky: false,
    },
    cumulonimbus: {
      label: "Cumulonimbus à sommet en enclume",
      tag: "ALERTE orage, rafales & grêle",
      outlook: "Rafales descendantes brutales, foudre, pluies intenses et risque de grêle imminent.",
      stormRisk: true,
      frontRisk: true,
      clearSky: false,
    },
  };

  const CITIES = {
    brest: { label: "Brest (4,5° Ouest)", lon: -4.49 },
    nantes: { label: "Nantes (1,6° Ouest)", lon: -1.55 },
    paris: { label: "Paris / Centre (2,3° Est)", lon: 2.35 },
    lyon: { label: "Lyon / Rhône (4,8° Est)", lon: 4.84 },
    strasbourg: { label: "Strasbourg (7,8° Est)", lon: 7.75 },
  };

  let state = {
    mode: "meteo", // meteo | soleil
    cloud: "cirrus_halo",
    baroDelta: -4.5, // hPa / 3h
    tempEvening: 8, // °C
    dewPoint: -1, // °C
    calmWind: true,
    seasonOffset: 2, // 2 = été UTC+2, 1 = hiver UTC+1
    city: "paris",
    legalHour: 14.5, // 14h30
  };

  let done = isExerciseCompletedLocal("atelier-meteo-orientation");
  let interactions = 0;

  function formatHours(h) {
    const norm = ((h % 24) + 24) % 24;
    let hrs = Math.floor(norm);
    let mins = Math.round((norm - hrs) * 60);
    if (mins === 60) {
      hrs = (hrs + 1) % 24;
      mins = 0;
    }
    return `${String(hrs).padStart(2, "0")} h ${String(mins).padStart(2, "0")}`;
  }

  function computeMeteo(s) {
    const c = CLOUDS[s.cloud];
    const alerts = [];
    let verdict = "ok";

    let baroText = "Pression stable";
    let baroDetail = "Persistance probable du temps actuel.";
    if (s.baroDelta <= -4) {
      verdict = "warn";
      baroText = `Chute rapide (${s.baroDelta.toFixed(1).replace(".", ",")} hPa / 3 h)`;
      baroDetail = "Perturbation active / coup de vent imminent !";
      alerts.push("Alerte barométrique (> 4 hPa de chute en 3 h) : arrimez tunnels, châssis, bâches et tuteurs dès maintenant.");
    } else if (s.baroDelta <= -1.5) {
      baroText = `Baisse modérée (${s.baroDelta.toFixed(1).replace(".", ",")} hPa / 3 h)`;
      baroDetail = "Approche d'un front dans les 12–24 h.";
      alerts.push("Baisse barométrique modérée : profitez de la fenêtre avant la pluie pour repiquer ou semer en pleine terre.");
    } else if (s.baroDelta >= 1.5) {
      baroText = `Hausse (+${s.baroDelta.toFixed(1).replace(".", ",")} hPa / 3 h)`;
      baroDetail = s.baroDelta >= 4 ? "Hausse rapide : traîne venteuse possible avant accalmie." : "Amélioration durable (dorsale anticyclonique).";
      if (s.baroDelta >= 4) {
        alerts.push("Hausse barométrique rapide : attention aux rafales résiduelles et averses de ciel de traîne avant le vrai calme.");
      }
    }

    if (c.stormRisk) {
      verdict = "warn";
      alerts.push("Cumulonimbus à enclume : protégez les cultures sensibles avant le front de rafales et rentrez en dur dès que l'écart éclair–tonnerre passe sous 30 s (~10 km).");
    } else if (c.frontRisk) {
      alerts.push("Cirrus → cirrostratus avec halo : front chaud attendu sous 24–36 h (pluies continues probables).");
    }

    // Radiative frost risk estimation
    let frostLevel = "Faible";
    let frostDetail = "Couverture nuageuse ou air doux limitant le refroidissement.";
    if (s.dewPoint > s.tempEvening) {
      frostLevel = "Saisie incohérente";
      frostDetail = "Note physique : le point de rosée ne dépasse jamais la température de l'air (saturation / brouillard à 100 % HR). Ajustez vos curseurs.";
      verdict = "warn";
      alerts.push("Cohérence physique : le point de rosée est toujours inférieur ou égal à la température de l'air (lorsqu'ils sont égaux, l'air est saturé à 100 % HR : rosée ou brouillard).");
    } else if (c.clearSky && s.calmWind && s.dewPoint <= 0 && s.tempEvening <= 12) {
      frostLevel = "Élevé (gelée radiative)";
      frostDetail = `Point de rosée à ${s.dewPoint} °C sous ciel clair sans vent : gel blanc probable avant l'aube.`;
      verdict = "warn";
      alerts.push("Risque élevé de gelée radiative avant l'aube : posez un voile P17 dès 17–18 h pour piéger la chaleur du sol (double épaisseur sur jeunes pousses gélives).");
    } else if (c.clearSky && (s.dewPoint <= 2 || s.tempEvening <= 8)) {
      frostLevel = "Modéré (surveiller)";
      frostDetail = s.calmWind
        ? `Refroidissement marqué au ras du sol (point de rosée ${s.dewPoint} °C).`
        : "Le vent brasse l'air, mais attention s'il tombe en seconde partie de nuit !";
      alerts.push("Nuit fraîche sous ciel clair : surveillez particulièrement les points bas du terrain (« trous à gel ») où l'air froid s'accumule.");
    }

    if (alerts.length === 0) {
      alerts.push("Conditions calmes et lisibles : profitez de cette stabilité pour vos travaux au sec (sarclage, paillage, semis ou récolte de graines).");
    }

    return { c, baroText, baroDetail, frostLevel, frostDetail, alerts, verdict };
  }

  function computeSun(s) {
    const city = CITIES[s.city];
    const lonHours = city.lon / 15; // +4 min per ° East = +1h per 15°
    const solarHour = s.legalHour - s.seasonOffset + lonHours;
    const solarNorm = ((solarHour % 24) + 24) % 24;

    // Approximate solar azimuth (Northern hemisphere, 12h solar = 180° South, 15°/h)
    const sunAzimuth = ((180 + (solarNorm - 12) * 15) % 360 + 360) % 360;
    const shadowAzimuth = (sunAzimuth + 180) % 360;

    // Watch dial: 12h = 0°, 3h = 90°, 6h = 180°, 9h = 270°
    const dialHour = solarNorm % 12;
    const handAngleDeg = dialHour * 30;
    // Bisector between solar hour hand and 12 (taking the half-arc to/from noon)
    const southDialDeg = solarNorm < 12 ? (handAngleDeg + 360) / 2 : handAngleDeg / 2;
    const southOnDialHours = ((southDialDeg / 30) % 12);
    const displayDialH = southOnDialHours < 1 ? southOnDialHours + 12 : southOnDialHours;

    let zoneMsg = "Méthode pleinement applicable en journée ensoleillée.";
    let verdict = "ok";
    if (solarNorm < 6 || solarNorm > 18.5) {
      verdict = "warn";
      zoneMsg = "Soleil très bas ou couché : de nuit, utilisez plutôt la Grande Ourse (5 × Mérak → Dubhé) pour viser l'Étoile Polaire (Nord vrai à < 1°).";
    }

    const offsetMin = Math.round((lonHours - s.seasonOffset) * 60);
    const offsetSign = offsetMin >= 0 ? "+" : "−";
    const absOff = Math.abs(offsetMin);
    const offStr = `${offsetSign}${Math.floor(absOff / 60)} h ${String(absOff % 60).padStart(2, "0")}`;

    return {
      city,
      solarNorm,
      solarStr: formatHours(solarNorm),
      legalStr: formatHours(s.legalHour),
      sunAzimuth: Math.round(sunAzimuth),
      shadowAzimuth: Math.round(shadowAzimuth),
      handAngleDeg,
      southDialDeg,
      southOnDialLabel: formatHours(displayDialH).replace(/^0/, ""),
      offStr,
      zoneMsg,
      verdict,
    };
  }

  function renderWatchSvg(sun) {
    // Rotate dial so the hour hand points UP (toward Sun) — visual intuition!
    // On a flat watch where hour hand points toward the Sun (top of SVG = Sun),
    // the angle of "12" relative to top is -handAngleDeg, and South is at (southDialDeg - handAngleDeg).
    const toRad = (deg) => ((deg - 90) * Math.PI) / 180;
    const handRad = toRad(sun.handAngleDeg);
    const southRad = toRad(sun.southDialDeg);
    const cx = 85;
    const cy = 85;
    const hx = cx + 38 * Math.cos(handRad);
    const hy = cy + 38 * Math.sin(handRad);
    const sx = cx + 58 * Math.cos(southRad);
    const sy = cy + 58 * Math.sin(southRad);

    return `
      <svg viewBox="0 0 170 170" width="160" height="160" role="img" aria-label="Schéma du cadran de montre en heure solaire indiquant la bissectrice du Sud" style="display:block;margin:0 auto;max-width:100%;">
        <circle cx="${cx}" cy="${cy}" r="66" fill="var(--paper)" stroke="var(--rule-strong)" stroke-width="2" />
        <text x="${cx}" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">12</text>
        <text x="139" y="${cy + 4}" text-anchor="middle" font-size="11" fill="var(--ink-soft)">3</text>
        <text x="${cx}" y="144" text-anchor="middle" font-size="11" fill="var(--ink-soft)">6</text>
        <text x="31" y="${cy + 4}" text-anchor="middle" font-size="11" fill="var(--ink-soft)">9</text>
        <line x1="${cx}" y1="${cy}" x2="${cx}" y2="39" stroke="var(--ink-soft)" stroke-width="1.5" stroke-dasharray="3 3" />
        <line x1="${cx}" y1="${cy}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="var(--amber, #c97a2b)" stroke-width="3.5" stroke-linecap="round" />
        <line x1="${cx}" y1="${cy}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" stroke="var(--forest)" stroke-width="3" stroke-linecap="round" />
        <circle cx="${cx}" cy="${cy}" r="4" fill="var(--ink)" />
        <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="4.5" fill="var(--amber, #c97a2b)" />
        <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="5" fill="var(--forest)" />
      </svg>
    `;
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Station & boussole solaire";
    }

    host.querySelectorAll("[data-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tab === state.mode);
    });

    const paneMeteo = host.querySelector('[data-pane="meteo"]');
    const paneSoleil = host.querySelector('[data-pane="soleil"]');
    if (paneMeteo) paneMeteo.hidden = state.mode !== "meteo";
    if (paneSoleil) paneSoleil.hidden = state.mode !== "soleil";

    const vBaro = host.querySelector("[data-v-baroDelta]");
    if (vBaro) vBaro.textContent = `${state.baroDelta > 0 ? "+" : ""}${state.baroDelta.toFixed(1).replace(".", ",")} hPa / 3 h`;
    const vTemp = host.querySelector("[data-v-tempEvening]");
    if (vTemp) vTemp.textContent = `${state.tempEvening} °C`;
    const vDew = host.querySelector("[data-v-dewPoint]");
    if (vDew) vDew.textContent = `${state.dewPoint} °C`;
    const vHour = host.querySelector("[data-v-legalHour]");
    if (vHour) vHour.textContent = formatHours(state.legalHour);

    const out = host.querySelector("[data-output]");
    if (out) {
      if (state.mode === "meteo") {
        const m = computeMeteo(state);
        out.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi">
              <span class="calc-kpi-label">Tendance barométrique</span>
              <strong class="calc-kpi-val">${escapeHtml(m.baroText)}</strong>
              <small>${escapeHtml(m.baroDetail)}</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Lecture du ciel</span>
              <strong class="calc-kpi-val">${escapeHtml(m.c.tag)}</strong>
              <small>${escapeHtml(m.c.outlook)}</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Risque de gelée radiative</span>
              <strong class="calc-kpi-val">${escapeHtml(m.frostLevel)}</strong>
              <small>${escapeHtml(m.frostDetail)}</small>
            </div>
          </div>

          <div class="lab-diagnosis ${m.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
            <ul style="margin:0;padding-left:1.2rem;">
              ${m.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
            </ul>
          </div>
        `;
      } else {
        const sun = computeSun(state);
        out.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi">
              <span class="calc-kpi-label">Heure solaire locale</span>
              <strong class="calc-kpi-val">${escapeHtml(sun.solarStr)}</strong>
              <small>Décalage total vs montre (${escapeHtml(sun.city.label)}) : ${escapeHtml(sun.offStr)}</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Repère bissectrice (Sud)</span>
              <strong class="calc-kpi-val">Repère ${escapeHtml(sun.southOnDialLabel)} sur cadran</strong>
              <small>Pointez la petite aiguille (${escapeHtml(sun.solarStr)}) vers le Soleil : le Sud est à mi-chemin du 12.</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Azimut Soleil &amp; bâton d'ombre</span>
              <strong class="calc-kpi-val">Soleil ${sun.sunAzimuth}° · Ombre ${sun.shadowAzimuth}°</strong>
              <small>180° = plein Sud · L'ombre se déplace toujours d'Ouest (t₀) vers Est (t₀ + 30 min).</small>
            </div>
          </div>

          <div class="lab-diagnosis ${sun.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;display:flex;flex-wrap:wrap;gap:1rem;align-items:center;" aria-live="polite">
            <div style="flex:1 1 240px;">
              <p style="margin:0 0 0.45rem;"><strong>Mode opératoire à ${escapeHtml(sun.legalStr)} légales :</strong></p>
              <ul style="margin:0;padding-left:1.2rem;">
                <li>Réglez mentalement la petite aiguille (en orange) sur <strong>${escapeHtml(sun.solarStr)}</strong> et pointez-la vers le Soleil.</li>
                <li>La flèche verte (bissectrice entre l'aiguille solaire et le <strong>12</strong>) indique le <strong>Sud vrai</strong>.</li>
                <li>${escapeHtml(sun.zoneMsg)}</li>
              </ul>
            </div>
            <div style="flex:0 0 160px;margin:0 auto;">${renderWatchSvg(sun)}</div>
          </div>
        `;
      }
    }

    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Atelier météo & orientation validé" : "Valider mon atelier météo & orientation";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier de terrain • Chapitre 25.1</p>
          <h3>Lire nuages/baromètre &amp; calculer le Sud solaire en France</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:1rem;">
        <button type="button" class="pill-btn is-active" data-tab="meteo">1. Nuages, baromètre &amp; gel radiatif</button>
        <button type="button" class="pill-btn" data-tab="soleil">2. Heure solaire &amp; montre (Sud en France)</button>
      </div>

      <div data-pane="meteo">
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Aspect du ciel observé</span>
            <select class="season-select" data-s="cloud">
              ${Object.entries(CLOUDS).map(([k, v]) => `<option value="${k}" ${state.cloud === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Tendance barométrique (sur 3 h) : <strong data-v-baroDelta></strong></span>
            <input type="range" min="-8" max="6" step="0.5" value="${state.baroDelta}" data-r="baroDelta" />
          </label>
          <label class="lab-field">
            <span>Température en fin d'après-midi : <strong data-v-tempEvening></strong></span>
            <input type="range" min="2" max="24" step="1" value="${state.tempEvening}" data-r="tempEvening" />
          </label>
          <label class="lab-field">
            <span>Point de rosée estimé : <strong data-v-dewPoint></strong></span>
            <input type="range" min="-4" max="16" step="1" value="${state.dewPoint}" data-r="dewPoint" />
          </label>
        </div>
        <div class="lab-checks-row" style="margin:0.75rem 0 1rem;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
            <input type="checkbox" data-c="calmWind" ${state.calmWind ? "checked" : ""} />
            <span>Vent nul ou quasi nul annoncé pour la nuit (aucun brassage d'air)</span>
          </label>
        </div>
      </div>

      <div data-pane="soleil" hidden>
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Saison / heure légale française</span>
            <select class="season-select" data-n="seasonOffset">
              <option value="2" ${state.seasonOffset === 2 ? "selected" : ""}>Heure d'été (fin mars → fin oct., UTC+2 : −2 h)</option>
              <option value="1" ${state.seasonOffset === 1 ? "selected" : ""}>Heure d'hiver (fin oct. → fin mars, UTC+1 : −1 h)</option>
            </select>
          </label>
          <label class="lab-field">
            <span>Longitude repère en France</span>
            <select class="season-select" data-s="city">
              ${Object.entries(CITIES).map(([k, v]) => `<option value="${k}" ${state.city === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Heure affichée sur votre montre : <strong data-v-legalHour></strong></span>
            <input type="range" min="7" max="20" step="0.5" value="${state.legalHour}" data-r="legalHour" />
          </label>
        </div>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    update();

    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.tab;
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-n]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.n] = Number(sel.value);
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.c] = chk.checked;
        interactions += 1;
        update();
      });
    });
    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-meteo-orientation", {
          mode: state.mode,
          cloud: state.cloud,
          city: state.city,
          interactions,
        });
        update();
      }
    });
  }

  init();
}
