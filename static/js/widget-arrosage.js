import { isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus } from "./widget-common.js";

const MULCH_OPTS = [
  { id: "nu", label: "Sol nu (0 cm)", cm: 0 },
  { id: "fin", label: "Paillis fin (2 cm)", cm: 2 },
  { id: "epais", label: "Foin / paille (8 cm)", cm: 8 },
];

const WATER_OPTS = [
  { id: "quotidien", label: "Petit filet chaque jour (3,5 L/m²)" },
  { id: "profond", label: "Copieux tous les 4 j au pied (8 L/m²)" },
  { id: "aspersion", label: "Aspersion sur les feuilles (7 L/m² tous les 2 j)" },
];

const TIME_OPTS = [
  { id: "midi", label: "Plein midi (14 h)" },
  { id: "matin", label: "Matin tôt (7 h)" },
  { id: "soir", label: "Tard le soir (21 h)" },
];

function simulateWeek(mulch, water, time) {
  // Soil temperature at 5 cm depth under 32°C summer sun
  const soilTemp = mulch === "epais" ? 22 : mulch === "fin" ? 31 : 44;

  // Water applied over 7 days (L/m²): deep mulched watering saves substantial water
  const waterUsed = water === "profond" ? 16 : water === "quotidien" ? 24.5 : 28;

  // Effective retention factor (midi pénalise surtout l'aspersion et le sol nu, moins un arrosage au pied sous paillis épais)
  const evapPenalty =
    time === "midi"
      ? water === "profond" && mulch === "epais"
        ? 0.84
        : water === "aspersion" || mulch === "nu"
          ? 0.58
          : 0.72
      : time === "matin"
        ? 0.94
        : 0.92;
  const mulchRetention = mulch === "epais" ? 1.0 : mulch === "fin" ? 0.72 : 0.44;
  const depthFactor = water === "profond" ? 1.0 : water === "aspersion" ? 0.78 : 0.62;

  const moisture = Math.max(
    14,
    Math.min(92, Math.round(90 * evapPenalty * mulchRetention * depthFactor))
  );

  // Root depth (cm)
  let rootDepth = 6;
  if (water === "profond") {
    rootDepth = mulch === "epais" ? 24 : mulch === "fin" ? 18 : 13;
  } else if (water === "aspersion") {
    rootDepth = mulch === "epais" ? 14 : 10;
  } else {
    rootDepth = mulch === "epais" ? 9 : 6;
  }

  // Mildew & nocturnal humidity / slugs risk
  let mildew = "Faible";
  let mildewLevel = "ok";
  if (water === "aspersion" && time === "soir") {
    mildew = "Très élevé !";
    mildewLevel = "bad";
  } else if (water === "aspersion" || (water === "quotidien" && time === "soir")) {
    mildew = "Élevé";
    mildewLevel = "warn";
  } else if (time === "soir" && mulch === "nu") {
    mildew = "Modéré (éclaboussures / alternariose)";
    mildewLevel = "warn";
  } else if (time === "soir") {
    mildew = "Modéré (nuit humide)";
    mildewLevel = "warn";
  }

  const success =
    moisture >= 65 &&
    soilTemp <= 25 &&
    rootDepth >= 18 &&
    mildewLevel === "ok" &&
    waterUsed <= 20 &&
    time === "matin";

  let summary = "";
  if (success) {
    summary =
      "Combinaison championne ! Sous 8 cm de paillis, l'arrosage copieux au pied le matin garde la terre fraîche (22 °C), pousse les racines en profondeur, économise l'eau (16 L/m² seulement) et laisse le feuillage parfaitement sec contre le mildiou et l'alternariose.";
  } else if (time === "soir" && water === "profond" && mulch === "epais") {
    summary =
      "Presque parfait ! Le paillis de 8 cm et l'arrosage copieux au pied sont idéaux, mais arroser à 21 h entretient une humidité nocturne qui favorise les limaces et les maladies cryptogamiques (mildiou — un oomycète — et alternariose). Arrosez tôt le matin (7 h) !";
  } else if (mildewLevel !== "ok") {
    summary =
      "Alerte maladies & limaces : mouiller les feuilles favorise les spores aéroportées du mildiou, tandis que les éclaboussures de sol nu projettent alternariose et septoriose et que l'humidité du soir attire les limaces. Préférez tôt le matin, au pied sur sol paillé !";
  } else if (mulch !== "epais") {
    summary =
      "Votre sol chauffe trop et s'évapore vite ! Posez un vrai tapis de 8 cm de foin ou de paille pour protéger la réserve d'eau et les racines.";
  } else if (time === "midi") {
    summary =
      water === "profond" && mulch === "epais"
        ? "Sous 8 cm de paillis au pied, la perte immédiate reste bien moindre qu'en aspersion sur sol nu (jusqu'à 40 %), mais arroser tôt le matin (7 h) reste optimal pour limiter l'évaporation et hydrater la plante avant les heures chaudes !"
        : "Arroser à 14 h en plein soleil (surtout sur sol nu ou en pluie fine) évapore jusqu'à 40 % de votre eau avant même qu'elle n'atteigne les racines. Essayez tôt le matin !";
  } else {
    summary =
      "Les petits arrosages quotidiens consomment davantage d'eau tout en gardant les racines prisonnières des premiers centimètres. Espacez et versez copieusement au pied pour les faire plonger !";
  }

  return { soilTemp, waterUsed, moisture, rootDepth, mildew, mildewLevel, success, summary };
}

const ARROSAGE_PLATES = {
  nu: {
    file: "atelier-arrosage-sec.webp",
    alt: "Coupe aquarelle d'un sol nu fissuré et sec avec racines superficielles sous un plant de tomate",
  },
  fin: {
    file: "atelier-arrosage-fin.webp",
    alt: "Coupe aquarelle d'un plant de tomate sous paillis fin de 2 cm avec humidité et racines moyennes",
  },
  epais: {
    file: "atelier-arrosage-paille.webp",
    alt: "Coupe aquarelle d'un plant de tomate sous 8 cm de paillis de foin avec sol humide profond et racines plongeantes",
  },
};

function renderSoilSvg(mulch, res) {
  const plate = ARROSAGE_PLATES[mulch] || ARROSAGE_PLATES.nu;
  const tempTone = res.soilTemp <= 25 ? "is-ok" : res.soilTemp <= 32 ? "is-warn" : "is-danger";
  const rootTone = res.rootDepth >= 18 ? "is-ok" : res.rootDepth >= 12 ? "is-warn" : "is-danger";
  const moistTone = res.moisture >= 65 ? "is-ok" : res.moisture >= 45 ? "is-warn" : "is-danger";
  const rootPct = Math.min(100, Math.round((res.rootDepth / 25) * 100));

  return `
    <div class="atelier-plate-stage" role="img" aria-label="Coupe du sol et des racines : racines à ${res.rootDepth} cm, sol à ${res.soilTemp} degrés">
      <img
        src="/static/img/${plate.file}"
        alt="${plate.alt}"
        width="900"
        height="672"
        loading="lazy"
        decoding="async"
      />
      <div class="atelier-plate-pills is-top">
        <span class="atelier-pill ${tempTone}">🌡 Sol 5 cm : ${res.soilTemp} °C</span>
        <span class="atelier-pill ${rootTone}">🌱 Racines : ${res.rootDepth} cm</span>
      </div>
      <div class="atelier-plate-pills is-bottom">
        <span class="atelier-pill ${moistTone}">💧 Humidité J+7 : ${res.moisture} %</span>
        <span class="atelier-pill ${res.mildewLevel === "ok" ? "is-ok" : "is-danger"}">Mildiou : ${res.mildew}</span>
      </div>
    </div>
    <div class="occ-meters-grid" style="margin-top:0.55rem;border-radius:var(--radius-md);border:1px solid var(--rule);">
      <div class="occ-meter">
        <div class="occ-meter-head">
          <span>Profondeur d'enracinement (cible ≥ 18 cm)</span>
          <strong>${res.rootDepth} cm</strong>
        </div>
        <div class="occ-meter-track">
          <div class="occ-meter-fill ${rootTone}" style="width:${rootPct}%;"></div>
        </div>
      </div>
      <div class="occ-meter">
        <div class="occ-meter-head">
          <span>Réserve d'humidité à J+7 (cible ≥ 65 %)</span>
          <strong>${res.moisture} %</strong>
        </div>
        <div class="occ-meter-track">
          <div class="occ-meter-fill ${moistTone}" style="width:${res.moisture}%;"></div>
        </div>
      </div>
    </div>
  `;
}

function mountArrosageWidget() {
  const host = document.querySelector('[data-widget="simulateur-arrosage"]');
  if (!host) return;

  let mulch = "nu";
  let water = "quotidien";
  let time = "soir";
  let done = isExerciseCompletedLocal("simulateur-arrosage");

  function render(focusSelector = null) {
    const res = simulateWeek(mulch, water, time);
    if (res.success && !done) {
      done = true;
      recordExerciseComplete("simulateur-arrosage", { mulch, water, time });
    }

    const waterText = String(res.waterUsed).replace(".", ",");
    const cansText = (res.waterUsed / 10).toFixed(1).replace(".", ",");
    const cansPlural = res.waterUsed >= 20 ? "s" : "";

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur d'été • 7 jours à 32 °C sur tomates</p>
          <h3>Gardez vos plants frais avec moins de 20 L/m²</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" id="arrosage-badge" aria-live="polite">
          ${done ? "✓ Défi réussi" : "Défi en cours"}
        </span>
      </div>

      <p class="lab-intro">
        <strong>Objectif :</strong> après 7 jours de soleil d'été, obtenez une humidité du sol <strong>≥ 65 %</strong>,
        une température <strong>≤ 25 °C</strong>, des racines profondes (<strong>≥ 18 cm</strong>), un risque mildiou <strong>faible</strong>, une consommation <strong>≤ 20 L/m²</strong> et un arrosage <strong>tôt le matin</strong>.
      </p>

      <div class="water-sim-grid">
        <div class="water-sim-visual">
          ${renderSoilSvg(mulch, res)}
        </div>

        <div class="water-sim-controls">
          <div class="water-control-group">
            <p class="water-control-label">1. Couverture de la planche</p>
            <div class="choice-pills">
              ${MULCH_OPTS.map(
                (o) => `
                <button type="button" class="pill-btn ${mulch === o.id ? "is-active" : ""}" aria-pressed="${mulch === o.id ? "true" : "false"}" data-mulch="${o.id}">
                  ${o.label}
                </button>`
              ).join("")}
            </div>
          </div>

          <div class="water-control-group">
            <p class="water-control-label">2. Stratégie d'arrosage</p>
            <div class="choice-pills">
              ${WATER_OPTS.map(
                (o) => `
                <button type="button" class="pill-btn ${water === o.id ? "is-active" : ""}" aria-pressed="${water === o.id ? "true" : "false"}" data-water="${o.id}">
                  ${o.label}
                </button>`
              ).join("")}
            </div>
          </div>

          <div class="water-control-group">
            <p class="water-control-label">3. Heure d'arrosage</p>
            <div class="choice-pills">
              ${TIME_OPTS.map(
                (o) => `
                <button type="button" class="pill-btn ${time === o.id ? "is-active" : ""}" aria-pressed="${time === o.id ? "true" : "false"}" data-time="${o.id}">
                  ${o.label}
                </button>`
              ).join("")}
            </div>
          </div>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-card ${res.soilTemp <= 25 ? "is-good" : "is-bad"}">
          <span>Température du sol</span>
          <strong>${res.soilTemp} °C</strong>
        </div>
        <div class="kpi-card ${res.moisture >= 65 ? "is-good" : "is-bad"}">
          <span>Humidité J+7</span>
          <strong>${res.moisture} %</strong>
        </div>
        <div class="kpi-card ${res.rootDepth >= 18 ? "is-good" : "is-bad"}">
          <span>Racines</span>
          <strong>${res.rootDepth} cm</strong>
        </div>
        <div class="kpi-card ${res.mildewLevel === "ok" ? "is-good" : "is-bad"}">
          <span>Risque mildiou</span>
          <strong>${res.mildew}</strong>
        </div>
        <div class="kpi-card ${time === "matin" ? "is-good" : "is-bad"}">
          <span>Horaire</span>
          <strong>${time === "matin" ? "Tôt le matin" : time === "midi" ? "14 h (évaporation)" : "21 h (humide)"}</strong>
        </div>
      </div>

      <div class="lab-diagnosis ${res.success ? "is-ok" : "is-warn"}" aria-live="polite">
        <p>${res.summary}</p>
        <p class="lab-meta">Eau totale utilisée sur 7 jours : <strong>${waterText} L/m²</strong> (soit ~${cansText} arrosoir${cansPlural} de 10 L par m²).</p>
      </div>
    `;

    host.querySelectorAll("[data-mulch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mulch = btn.dataset.mulch;
        render(`[data-mulch="${mulch}"]`);
      });
    });
    host.querySelectorAll("[data-water]").forEach((btn) => {
      btn.addEventListener("click", () => {
        water = btn.dataset.water;
        render(`[data-water="${water}"]`);
      });
    });
    host.querySelectorAll("[data-time]").forEach((btn) => {
      btn.addEventListener("click", () => {
        time = btn.dataset.time;
        render(`[data-time="${time}"]`);
      });
    });

    restoreFocus(host, focusSelector);
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountArrosageWidget);
