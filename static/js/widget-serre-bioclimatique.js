import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-serre-bioclimatique"]');

if (host) {
  const LATITUDES = {
    43.3: { label: "43,3° N — Midi / Toulouse / Marseille", lat: 43.3 },
    45.5: { label: "45,5° N — Lyon / Bordeaux / Grenoble", lat: 45.5 },
    48.5: { label: "48,5° N — Paris / Strasbourg / Rennes", lat: 48.5 },
    50.6: { label: "50,6° N — Lille / Hauts-de-France / Belgique", lat: 50.6 },
  };

  const TYPES = {
    adossee: {
      label: "Serre adossée bioclimatique (mur Nord isolé R ≥ 3)",
      glazedRatio: 1.35, // m² vitrage par m² au sol
      northIsoRatio: 1.15, // m² paroi Nord isolée par m² au sol
      uNorth: 0.30,
      infilPerM2: 0.75,
      soilGain: 1.0,
      note: "Meilleure architecture hivernale : la face Nord isolée coupe ~50 % des déperditions et reflète la lumière diffuse.",
    },
    verre: {
      label: "Serre horticole 4 faces vitrées",
      glazedRatio: 2.35,
      northIsoRatio: 0,
      uNorth: 0,
      infilPerM2: 1.1,
      soilGain: 0.65,
      note: "Très lumineuse toute l'année, mais pertes nocturnes élevées sur la moitié Nord non isolée : prévoyez un voile P30 interne lors des nuits < −3 °C.",
    },
    tunnel: {
      label: "Tunnel maraîcher classique (arceaux)",
      glazedRatio: 1.95,
      northIsoRatio: 0,
      uNorth: 0,
      infilPerM2: 1.35,
      soilGain: 0.55,
      note: "Économique et lumineux, mais quasi zéro inertie de l'enveloppe : le double tunnel P30 nocturne est indispensable pour le hors-gel.",
    },
    walipini: {
      label: "Walipini (fosse semi-enterrée 2 m en terrain plat)",
      glazedRatio: 1.15,
      northIsoRatio: 0.9,
      uNorth: 0.65, // terre humide non isolée conduit la chaleur
      infilPerM2: 0.65,
      soilGain: 0.45,
      note: "ALERTE EUROPE TEMPÉRÉE : fosse de 2 m en terrain plat fortement ombrée en hiver + risques élevés d'eau souterraine et de Botrytis !",
    },
  };

  const GLAZINGS = {
    pc16: { label: "Polycarbonate alvéolaire 16 mm (U ≈ 2,1 · PAR 68 %)", u: 2.1, par: "62–72 %", hail: "Quasi incassable" },
    pc10: { label: "Polycarbonate alvéolaire 10 mm (U ≈ 3,0 · PAR 76 %)", u: 3.0, par: "72–80 %", hail: "Très bonne" },
    verre4: { label: "Verre trempé Sécurit 4 mm (U ≈ 5,8 · PAR 90 %)", u: 5.8, par: "88–91 %", hail: "Bonne (verre trempé)" },
    pe200: { label: "Film PE thermique 200 µm simple (U ≈ 6,2 · PAR 88 %)", u: 6.2, par: "85–90 %", hail: "Souple (4–7 ans)" },
    dv: { label: "Double vitrage 4/16/4 réemploi (U ≈ 1,8 · PAR 74 %)", u: 1.8, par: "70–78 %", hail: "Très élevée" },
  };

  const state = {
    latKey: "48.5",
    type: "adossee",
    glazing: "pc16",
    areaM2: 18,
    waterL: 1000,
    wallM2: 10,
  };

  let done = isExerciseCompletedLocal("atelier-serre-bioclimatique");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-serre-bioclimatique", {
        lat: state.latKey,
        type: state.type,
        glazing: state.glazing,
        waterL: state.waterL,
      });
    }
  }

  function compute() {
    const lat = LATITUDES[state.latKey].lat;
    const t = TYPES[state.type];
    const g = GLAZINGS[state.glazing];

    // Solar altitude at winter solstice (Dec 21, declination -23.44°)
    const sunWinterDeg = 90 - lat - 23.44;
    const optTiltMin = Math.round(Math.min(66, Math.max(54, lat + 11)));
    const optTiltMax = Math.round(Math.min(68, optTiltMin + 4));

    // Shadow cast by a 2.0 m deep Walipini south edge at winter solstice
    const walipiniShadowM = 2.0 / Math.tan((sunWinterDeg * Math.PI) / 180);

    // Thermal loss coefficient UA (W/K)
    const glazedArea = state.areaM2 * t.glazedRatio;
    const northArea = state.areaM2 * t.northIsoRatio;
    const ua = glazedArea * g.u + northArea * t.uNorth + state.areaM2 * t.infilPerM2;

    // Usable diurnal stored heat (Wh) for ΔT_mass = +7 K on sunny winter day:
    // Water: 1.16 Wh/(L·K) * 7 K
    // Masonry wall (15 cm active depth): ~0.15 m³ * 580 Wh/(m³·K) ≈ 87 Wh/(m²·K) * 5 K
    // Soil floor active layer (top 10 cm): ~40 Wh/(m²·K) * 4 K * soilGain
    const eWaterWh = state.waterL * 1.16 * 7;
    const eWallWh = state.wallM2 * 87 * 5;
    const eSoilWh = state.areaM2 * 40 * 4 * t.soilGain;
    const totalStoredKwh = (eWaterWh + eWallWh + eSoilWh) / 1000;

    // 14-hour winter night average ΔT holdable above outside air (keeping inside >= +1 °C)
    const nightHours = 14;
    const avgPowerW = (totalStoredKwh * 1000) / nightHours;
    const holdableDeltaT = Math.min(18, avgPowerW / ua);
    const minOutTempFrostFree = Math.round((1 - holdableDeltaT) * 10) / 10;

    const waterPerM2Glazed = state.waterL / glazedArea;
    const ventAreaM2 = state.areaM2 * 0.22;

    let status = "ok";
    const warnings = [];
    if (state.type === "walipini") {
      status = "warn";
      warnings.push(
        `Alerte Walipini à ${lat.toFixed(1).replace(".", ",")}° N : le 21 décembre (soleil à ${sunWinterDeg.toFixed(1).replace(".", ",")}°), une fosse de 2 m de profondeur projette ${walipiniShadowM.toFixed(1).replace(".", ",")} m d'ombre sur le fond ! Seule une implantation en coteau pentu plein Sud (sortie de plain-pied + drainage gravitaire) fonctionne en France.`
      );
    }
    if (waterPerM2Glazed < 35 && state.wallM2 < state.areaM2 * 0.4) {
      status = "warn";
      warnings.push(
        `Masse thermique faible (${Math.round(waterPerM2Glazed)} L/m² de vitrage) : visez 50 à 100 L d'eau sombre par m² de vitrage Sud (soit ≈ ${Math.round(glazedArea * 60)} L ici) pour lisser vraiment les nuits de gel.`
      );
    }
    if (g.u >= 5.5 && state.type !== "adossee") {
      status = "warn";
      warnings.push(
        `Enveloppe peu isolante (${Math.round(ua)} W/K) : par nuit claire sans vent, posez un voile P30 sur arceaux internes pour sécuriser +3 à +4 °C au niveau des plantes.`
      );
    }

    return {
      lat,
      t,
      g,
      sunWinterDeg,
      optTiltMin,
      optTiltMax,
      walipiniShadowM,
      glazedArea,
      ua,
      totalStoredKwh,
      holdableDeltaT,
      minOutTempFrostFree,
      ventAreaM2,
      status,
      warnings,
    };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur thermique de serre";
    }

    const r = compute();
    const setTxt = (sel, txt) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setTxt("[data-v-area]", `${state.areaM2} m²`);
    setTxt("[data-v-water]", `${state.waterL.toLocaleString("fr-FR")} L`);
    setTxt("[data-v-wall]", `${state.wallM2} m²`);

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Angle optimal du vitrage sud (hiver)</span>
            <strong class="calc-kpi-val">${r.optTiltMin}–${r.optTiltMax}°</strong>
            <small>Soleil le 21 décembre à ${r.sunWinterDeg.toFixed(1).replace(".", ",")}° (latitude ${r.lat.toFixed(1).replace(".", ",")}° N)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Pertes nocturnes globales (UA)</span>
            <strong class="calc-kpi-val ${r.ua > 160 ? "is-danger" : ""}">≈ ${Math.round(r.ua)} W/K</strong>
            <small>Stockage diurne utile ≈ ${r.totalStoredKwh.toFixed(1).replace(".", ",")} kWh</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Hors-gel passif (nuit 14 h, après jour clair)</span>
            <strong class="calc-kpi-val ${r.minOutTempFrostFree > -2 ? "is-danger" : ""}">jusqu'à ${r.minOutTempFrostFree.toFixed(1).replace(".", ",").replace("-", "−")} °C</strong>
            <small>Écart moyen maintenu : +${r.holdableDeltaT.toFixed(1).replace(".", ",")} °C par rapport à l'extérieur</small>
          </div>
        </div>

        <div class="lab-diagnosis ${r.status === "ok" ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          ${
            r.warnings.length
              ? r.warnings.map((w) => `<p style="margin:0 0 0.5rem 0;"><strong>⚠ Attention :</strong> ${escapeHtml(w)}</p>`).join("")
              : `<p style="margin:0 0 0.5rem 0;"><strong>✓ Bilan bioclimatique cohérent :</strong> l'enveloppe et la masse thermique s'équilibrent pour sécuriser les nuits froides après journée ensoleillée (hors série de 5+ jours sans soleil).</p>`
          }
          <p style="margin:0 0 0.45rem 0;"><strong>Architecture :</strong> ${escapeHtml(r.t.note)}</p>
          <p style="margin:0 0 0.45rem 0;"><strong>Vitrage :</strong> transmission PAR ${escapeHtml(r.g.par)} · résistance à la grêle : ${escapeHtml(r.g.hail)} · surface vitrée estimée ≈ ${Math.round(r.glazedArea)} m².</p>
          <p style="margin:0;"><strong>Aération anti-surchauffe (≥ 22 % de la surface au sol) :</strong> prévoir au moins <strong>${r.ventAreaM2.toFixed(1).replace(".", ",")} m²</strong> d'ouvrants hauts + bas (idéalement avec vérins à cire automatiques).</p>
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Thermique &amp; architecture solaire • Chapitre 13.4</p>
        <h3>Calculateur de serre bioclimatique : angle solaire, pertes W/K, masse &amp; verdict Walipini</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Latitude de votre terrain</span>
        <select class="season-select" data-s="latKey">
          ${Object.entries(LATITUDES)
            .map(([k, v]) => `<option value="${k}" ${state.latKey === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Architecture de serre</span>
        <select class="season-select" data-s="type">
          ${Object.entries(TYPES)
            .map(([k, v]) => `<option value="${k}" ${state.type === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Matériau de couverture</span>
        <select class="season-select" data-s="glazing">
          ${Object.entries(GLAZINGS)
            .map(([k, v]) => `<option value="${k}" ${state.glazing === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Surface au sol : <strong data-v-area></strong></span>
        <input type="range" min="8" max="45" step="2" value="${state.areaM2}" data-r="areaM2" />
      </label>
      <label class="lab-field">
        <span>Masse thermique d'eau (fûts sombres) : <strong data-v-water></strong></span>
        <input type="range" min="0" max="2500" step="100" value="${state.waterL}" data-r="waterL" />
      </label>
      <label class="lab-field">
        <span>Mur maçonné / pierre au soleil : <strong data-v-wall></strong></span>
        <input type="range" min="0" max="30" step="2" value="${state.wallM2}" data-r="wallM2" />
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });

  update();
}
