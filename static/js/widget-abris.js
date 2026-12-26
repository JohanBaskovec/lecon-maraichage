import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus } from "./widget-common.js";

const SCENARIOS = [
  {
    id: "gel-avril",
    label: "Nuit claire d'avril (−1,5 °C dehors, jeunes laitues)",
    weather: "Ciel dégagé sans vent, gelée blanche prévue à l'aube (−1,5 °C dehors).",
    outsideTemp: -1.5,
    sunny: false,
    crop: "Jeunes laitues et radis en pleine terre (tolèrent jusqu'à −1 °C)",
    goal: "Maintenir la température sous abri au-dessus de 0 °C sans gaspiller d'effort.",
    bestTip:
      "Un voile P17 (+1,5 °C), un châssis vitré (+2,5 °C) ou un mini-tunnel à film thermique IR (+1,5 °C, ou doublé d'un P17 — attention : un film polyéthylène basique non thermique laisse fuir les infrarouges par nuit claire et peut subir une inversion thermique !) maintient la planche hors gel.",
    check: (shelter, vent) => {
      const t = computeTemp(-1.5, false, shelter, vent);
      return t >= 0;
    },
  },
  {
    id: "mars-soleil",
    label: "Midi ensoleillé de mars (+11 °C dehors, semis sous châssis)",
    weather: "Grand soleil de printemps à midi (+11 °C à l'ombre), vent faible.",
    outsideTemp: 11,
    sunny: true,
    crop: "Plants de laitues et choux en godets (stress thermique dès 28 °C, brûlure > 34 °C)",
    goal: "Rester dans la zone confortable (15 à 26 °C) sans cuire les jeunes plants !",
    bestTip: "Sous châssis froid ou mini-tunnel au soleil, il faut ouvrir/entrebâiller dès le matin !",
    check: (shelter, vent) => {
      const t = computeTemp(11, true, shelter, vent);
      return t >= 15 && t <= 26;
    },
  },
  {
    id: "vague-froid",
    label: "Nuit glaciale de janvier (−4,5 °C, jeunes scaroles & laitues d'automne)",
    weather: "Nuit claire et calme d'hiver (−4,5 °C à l'aube après une journée ensoleillée) : fort gel radiatif.",
    outsideTemp: -4.5,
    sunny: false,
    crop: "Jeunes scaroles et laitues d'automne tendres (feuillage abîmé sous −2 °C ; contrairement aux vraies laitues d'hiver ou pois d'hiver rustiques jusqu'à −8 °C)",
    goal: "Piéger la chaleur stockée dans le sol et remonter la température au-dessus de −2 °C.",
    bestTip: "Châssis froid fermé (+2,5 °C) ou double couverture mini-tunnel + voile interne P17 (+3,5 °C) — un simple P17 seul (+1,5 °C) reste trop juste à −4,5 °C.",
    check: (shelter, vent) => {
      const t = computeTemp(-4.5, false, shelter, vent);
      return t >= -2;
    },
  },
];

const SHELTERS = [
  { id: "aucun", label: "Plein air (aucun abri)" },
  { id: "p17", label: "Voile P17 (+1,5 °C nuit)" },
  { id: "tunnel", label: "Mini-tunnel nantais film IR (+1,5 °C nuit / air confiné)" },
  { id: "chassis", label: "Châssis froid vitré (+2,5 °C nuit / fort confinement solaire)" },
  { id: "double", label: "Mini-tunnel + voile interne P17 (+3,5 °C nuit)" },
];

const VENTS = [
  { id: "ferme", label: "Fermé hermétiquement" },
  { id: "ouvert", label: "Entrebâillé / aéré" },
];

function computeTemp(outside, sunny, shelter, vent) {
  if (shelter === "aucun") return outside;
  if (shelter === "p17") {
    // Breathable fleece: modest greenhouse rise in sun, realistic +1.5 °C frost buffer at night.
    return Math.round((outside + (sunny ? 3.5 : 1.5)) * 10) / 10;
  }
  if (shelter === "chassis") {
    if (sunny) {
      return vent === "ferme" ? outside + 26 : outside + 9;
    }
    return Math.round((outside + (vent === "ferme" ? 2.5 : 1)) * 10) / 10;
  }
  if (shelter === "double") {
    if (sunny) {
      return vent === "ferme" ? outside + 28 : outside + 11;
    }
    return Math.round((outside + (vent === "ferme" ? 3.5 : 1.5)) * 10) / 10;
  }
  // tunnel
  if (sunny) {
    return vent === "ferme" ? outside + 22 : outside + 8;
  }
  return Math.round((outside + (vent === "ferme" ? 1.5 : 0.5)) * 10) / 10;
}

function mountAbrisWidget() {
  const host = document.querySelector('[data-widget="simulateur-abris"]');
  if (!host) return;

  let scenarioIdx = 0;
  let shelter = "aucun";
  let vent = "ferme";
  const solved = new Set();
  let done = isExerciseCompletedLocal("simulateur-abris");
  let interacted = false;

  function render(focusSelector = null) {
    const sc = SCENARIOS[scenarioIdx];
    const insideTemp = computeTemp(sc.outsideTemp, sc.sunny, shelter, vent);
    const ok = sc.check(shelter, vent);
    if (interacted && ok) {
      solved.add(sc.id);
      if (solved.size === SCENARIOS.length && !done) {
        done = true;
        recordExerciseComplete("simulateur-abris", { solved: solved.size });
      }
    }

    let statusText = "Zone idéale pour la culture";
    let statusCls = "is-ok";
    if (insideTemp >= 30) {
      statusText = "Surchauffe létale ! Ouvrez immédiatement l'abri.";
      statusCls = "is-warn";
    } else if (!ok && insideTemp < 0) {
      statusText = "Risque de gel : protection insuffisante pour cette nuit.";
      statusCls = "is-warn";
    } else if (!ok) {
      statusText = "Température hors zone optimale pour ce scénario.";
      statusCls = "is-warn";
    }

    // Map temperature -8..45°C to thermometer bar height 8..110
    const clamped = Math.max(-8, Math.min(45, insideTemp));
    const barH = Math.round(((clamped + 8) / 53) * 104) + 6;
    const barY = 122 - barH;
    const mercuryColor = insideTemp >= 30 ? "#B54A35" : insideTemp < 0 ? "#4C7394" : "#2F5938";

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur thermique • Quatre saisons sans chauffage</p>
          <h3>Protéger du gel sans cuire vos plants</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Atelier validé" : `${solved.size} / ${SCENARIOS.length} scénarios réussis`}
        </span>
      </div>

      <p class="lab-intro">
        Choisissez un scénario météo puis réglez le type d'abri et son aération.
        <strong>Défi :</strong> validez les 3 scénarios météo (gel d'avril, soleil de mars et froid de janvier).
      </p>

      <div class="case-tabs" role="tablist" aria-label="Scénarios météo">
        ${SCENARIOS.map((item, idx) => {
          const isSel = idx === scenarioIdx;
          const isSol = solved.has(item.id);
          return `
            <button
              type="button"
              id="abris-tab-${idx}"
              role="tab"
              aria-selected="${isSel ? "true" : "false"}"
              aria-controls="abris-panel"
              tabindex="${isSel ? "0" : "-1"}"
              class="case-tab ${isSel ? "is-active" : ""} ${isSol ? "is-solved" : ""}"
              data-scenario="${idx}"
            >
              Scénario ${idx + 1} ${isSol ? "✓" : ""}
            </button>`;
        }).join("")}
      </div>

      <div class="aux-card" id="abris-panel" role="tabpanel" aria-labelledby="abris-tab-${scenarioIdx}">
        <h4>${escapeHtml(sc.label)}</h4>
        <p class="aux-scene">${escapeHtml(sc.weather)} — <strong>Culture :</strong> ${escapeHtml(sc.crop)}.</p>

        <div class="water-controls" style="margin-top:0.8rem">
          <div class="water-group">
            <span class="water-group-label">1. Type d'abri</span>
            <div class="water-pills">
              ${SHELTERS.map(
                (s) => `
                  <button
                    type="button"
                    class="water-pill ${shelter === s.id ? "is-active" : ""}"
                    aria-pressed="${shelter === s.id ? "true" : "false"}"
                    data-shelter="${s.id}"
                  >${escapeHtml(s.label)}</button>`
              ).join("")}
            </div>
          </div>

          <div class="water-group">
            <span class="water-group-label">2. Aération (châssis / tunnel)</span>
            <div class="water-pills">
              ${VENTS.map(
                (v) => `
                  <button
                    type="button"
                    class="water-pill ${vent === v.id ? "is-active" : ""}"
                    aria-pressed="${vent === v.id ? "true" : "false"}"
                    data-vent="${v.id}"
                    ${shelter === "aucun" || shelter === "p17" ? "disabled" : ""}
                  >${escapeHtml(v.label)}</button>`
              ).join("")}
            </div>
          </div>
        </div>

        <div class="water-kpis" style="margin-top:0.9rem">
          <div class="water-kpi">
            <span>Extérieur</span>
            <strong>${sc.outsideTemp > 0 ? "+" : sc.outsideTemp < 0 ? "−" : ""}${Math.abs(sc.outsideTemp).toLocaleString("fr-FR")} °C</strong>
          </div>
          <div class="water-kpi ${ok ? "is-good" : "is-bad"}">
            <span>Sous l'abri</span>
            <strong>${insideTemp > 0 ? "+" : insideTemp < 0 ? "−" : ""}${Math.abs(insideTemp).toLocaleString("fr-FR")} °C</strong>
          </div>
          <div class="water-kpi">
            <span>Thermomètre</span>
            <svg viewBox="0 0 60 135" width="38" height="72" role="img" aria-label="Température sous abri ${insideTemp} degrés Celsius" style="display:block;margin:0.15rem auto 0">
              <rect x="22" y="10" width="16" height="114" rx="8" fill="#F2ECE0" stroke="#A69B8D" stroke-width="1.5"/>
              <rect x="25" y="${barY}" width="10" height="${barH}" rx="5" fill="${mercuryColor}"/>
              <circle cx="30" cy="122" r="10" fill="${mercuryColor}"/>
            </svg>
          </div>
        </div>

        <div class="lab-diagnosis ${statusCls}" aria-live="polite" style="margin-top:0.85rem">
          <p><strong>${escapeHtml(statusText)}</strong> ${ok ? escapeHtml(sc.bestTip) : escapeHtml(sc.goal)}</p>
        </div>
      </div>
    `;

    host.querySelectorAll("[data-scenario]").forEach((btn) => {
      btn.addEventListener("click", () => {
        scenarioIdx = Number(btn.dataset.scenario);
        shelter = "aucun";
        vent = "ferme";
        interacted = false;
        render(`#abris-tab-${scenarioIdx}`);
      });
      btn.addEventListener("keydown", (ev) => {
        if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
        ev.preventDefault();
        const dir = ev.key === "ArrowRight" ? 1 : -1;
        scenarioIdx = (scenarioIdx + dir + SCENARIOS.length) % SCENARIOS.length;
        shelter = "aucun";
        vent = "ferme";
        interacted = false;
        render(`#abris-tab-${scenarioIdx}`);
      });
    });

    host.querySelectorAll("[data-shelter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        shelter = btn.dataset.shelter;
        interacted = true;
        render(`[data-shelter="${shelter}"]`);
      });
    });

    host.querySelectorAll("[data-vent]").forEach((btn) => {
      btn.addEventListener("click", () => {
        vent = btn.dataset.vent;
        interacted = true;
        render(`[data-vent="${vent}"]`);
      });
    });

    restoreFocus(host, focusSelector);
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountAbrisWidget);
