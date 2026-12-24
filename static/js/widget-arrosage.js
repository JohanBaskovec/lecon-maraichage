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

  // Effective retention factor
  const evapPenalty = time === "midi" ? 0.58 : time === "matin" ? 0.94 : 0.92;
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
    mildew = "Modéré (éclaboussures)";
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
      "Combinaison championne ! Sous 8 cm de paillis, l'arrosage copieux au pied le matin garde la terre fraîche (22 °C), pousse les racines en profondeur, économise l'eau (16 L/m² seulement) et laisse le feuillage parfaitement sec contre le mildiou.";
  } else if (time === "soir" && water === "profond" && mulch === "epais") {
    summary =
      "Presque parfait ! Le paillis de 8 cm et l'arrosage copieux au pied sont idéaux, mais arroser à 21 h laisse une humidité nocturne qui favorise les limaces et les spores de mildiou. Passez au matin tôt (7 h) !";
  } else if (mildewLevel !== "ok") {
    summary =
      "Alerte maladies & limaces : mouiller les feuilles ou arroser tard le soir crée une humidité nocturne idéale pour le mildiou et les limaces. Préférez le matin tôt, directement au pied !";
  } else if (mulch !== "epais") {
    summary =
      "Votre sol chauffe trop et s'évapore vite ! Posez un vrai tapis de 8 cm de foin ou de paille pour protéger la réserve d'eau et les racines.";
  } else if (time === "midi") {
    summary =
      "Arroser à 14 h en plein soleil évapore près de 40 % de votre arrosoir avant même qu'il n'atteigne les racines. Essayez le matin tôt !";
  } else {
    summary =
      "Les petits arrosages quotidiens consomment davantage d'eau tout en gardant les racines prisonnières des premiers centimètres. Espacez et versez copieusement au pied pour les faire plonger !";
  }

  return { soilTemp, waterUsed, moisture, rootDepth, mildew, mildewLevel, success, summary };
}

function renderSoilSvg(mulch, res) {
  const mulchH = mulch === "epais" ? 22 : mulch === "fin" ? 8 : 0;
  const soilY = 76;
  const moistH = Math.round((res.moisture / 100) * 110);
  const rootPx = Math.round(res.rootDepth * 4.2);
  const depthLabelY = soilY + Math.max(18, Math.round(rootPx / 2));

  return `
    <svg viewBox="0 0 360 215" class="water-sim-svg" role="img" aria-label="Coupe du sol et des racines : racines à ${res.rootDepth} cm, sol à ${res.soilTemp} degrés">
      <rect x="0" y="0" width="360" height="76" fill="#F4F1E8"/>
      <!-- Tomato stem & leaves -->
      <path d="M 180 76 L 180 18" stroke="#2F5938" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="155" cy="38" rx="22" ry="9" fill="#4E7C4D" transform="rotate(-18 155 38)"/>
      <ellipse cx="205" cy="34" rx="22" ry="9" fill="#4E7C4D" transform="rotate(18 205 34)"/>
      <circle cx="166" cy="52" r="7" fill="#C44D34"/>
      <circle cx="195" cy="48" r="6.5" fill="#C44D34"/>

      <!-- Soil background (dry base) -->
      <rect x="0" y="${soilY}" width="360" height="139" fill="#B5936D"/>
      <!-- Moist zone -->
      <rect x="0" y="${soilY}" width="360" height="${Math.min(139, moistH + 14)}" fill="#5E4632" opacity="${Math.max(0.25, res.moisture / 100)}"/>

      <!-- Mulch layer -->
      ${
        mulchH > 0
          ? `<rect x="0" y="${soilY - mulchH}" width="360" height="${mulchH}" fill="#DEC176" stroke="#B59347" stroke-width="1"/>`
          : ""
      }

      <!-- Roots scaled to rootDepth -->
      <g stroke="#F7ECD6" stroke-width="2.2" fill="none" stroke-linecap="round">
        <path d="M 180 ${soilY} Q 176 ${soilY + rootPx * 0.5} 180 ${soilY + rootPx}"/>
        <path d="M 180 ${soilY + 10} Q 154 ${soilY + rootPx * 0.5} ${130 - rootPx * 0.25} ${soilY + rootPx * 0.85}"/>
        <path d="M 180 ${soilY + 10} Q 206 ${soilY + rootPx * 0.5} ${230 + rootPx * 0.25} ${soilY + rootPx * 0.85}"/>
        <path d="M 180 ${soilY + 18} Q 165 ${soilY + rootPx * 0.7} 152 ${soilY + rootPx * 0.95}"/>
        <path d="M 180 ${soilY + 18} Q 196 ${soilY + rootPx * 0.7} 210 ${soilY + rootPx * 0.95}"/>
      </g>

      <!-- Depth indicator with high-contrast pill -->
      <line x1="296" y1="${soilY}" x2="296" y2="${soilY + rootPx}" stroke="#2A1E14" stroke-width="2.6" stroke-dasharray="3 3" opacity="0.5"/>
      <line x1="296" y1="${soilY}" x2="296" y2="${soilY + rootPx}" stroke="#FFFDF8" stroke-width="1.6" stroke-dasharray="3 3"/>
      <rect x="302" y="${depthLabelY - 12}" width="50" height="18" rx="4" fill="rgba(42, 30, 20, 0.86)"/>
      <text x="327" y="${depthLabelY + 1}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#FFFDF8">${res.rootDepth} cm</text>

      <!-- Soil temp pill with high WCAG contrast even over dry soil -->
      <rect x="8" y="189" width="128" height="20" rx="4" fill="rgba(42, 30, 20, 0.86)"/>
      <text x="15" y="203" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#FFFDF8">Sol à 5 cm : ${res.soilTemp} °C</text>
    </svg>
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
        une température <strong>≤ 25 °C</strong>, des racines profondes (<strong>≥ 18 cm</strong>), un risque mildiou <strong>faible</strong> et une consommation <strong>≤ 20 L/m²</strong>.
      </p>

      <div class="water-sim-grid">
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

        <div class="water-sim-visual">
          ${renderSoilSvg(mulch, res)}
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-card ${res.soilTemp <= 25 ? "is-good" : "is-bad"}">
          <span>Temp. du sol</span>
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
