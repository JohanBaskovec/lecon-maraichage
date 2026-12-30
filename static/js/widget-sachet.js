import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus } from "./widget-common.js";

const PACKETS = [
  {
    id: "radis",
    name: "Radis de 18 jours",
    latin: "Raphanus sativus",
    seedSize: "Petite graine ronde (~2,5 mm)",
    tempMin: "5 °C (résiste aux nuits fraîches)",
    windowText: "Mars à septembre",
    validMonths: ["mars", "avril", "mai", "juin"],
    depthMin: 8,
    depthMax: 15,
    depthIdeal: "10 mm (1 cm)",
    spaceMin: 2,
    spaceMax: 6,
    spaceIdeal: "3 à 4 cm",
    harvest: "Levée en 4 jours • Récolte en 20–25 jours",
  },
  {
    id: "carotte",
    name: "Carotte Nantaise",
    latin: "Daucus carota",
    seedSize: "Minuscule graine striée (~1,5 mm)",
    tempMin: "8 °C",
    windowText: "Mars à juillet",
    validMonths: ["mars", "avril", "mai", "juin"],
    depthMin: 4,
    depthMax: 10,
    depthIdeal: "5 à 10 mm (terre très fine)",
    spaceMin: 3,
    spaceMax: 8,
    spaceIdeal: "4 à 5 cm après éclaircissage",
    harvest: "Levée lente (14–21 jours) • Garder frais !",
  },
  {
    id: "haricot",
    name: "Haricot nain vert",
    latin: "Phaseolus vulgaris",
    seedSize: "Grosse graine réniforme (~12 mm)",
    tempMin: "15 °C (gèle dès 0 °C !)",
    windowText: "Mi-mai à juillet (après les dernières gelées)",
    validMonths: ["mai", "juin"],
    depthMin: 25,
    depthMax: 40,
    depthIdeal: "30 à 40 mm (3–4 cm)",
    spaceMin: 5,
    spaceMax: 12,
    spaceIdeal: "6 à 8 cm sur le rang",
    harvest: "Levée en 8 jours • Récolte en 60 jours",
  },
  {
    id: "courge",
    name: "Potimarron (Courge)",
    latin: "Cucurbita maxima",
    seedSize: "Très grosse graine plate (~16 mm)",
    tempMin: "16 °C (très frileux)",
    windowText: "Mi-mai à juin en pleine terre",
    validMonths: ["mai", "juin"],
    depthMin: 20,
    depthMax: 40,
    depthIdeal: "20 à 35 mm (2–3,5 cm, sur la tranche ou pointe vers le bas)",
    spaceMin: 70,
    spaceMax: 120,
    spaceIdeal: "90 à 100 cm entre chaque pied",
    harvest: "Plante coureuse généreuse • Récolte à l'automne",
  },
];

const MONTHS = [
  { id: "mars", label: "Mars (frais)" },
  { id: "avril", label: "Avril (gelées possibles)" },
  { id: "mai", label: "Mi-mai (hors gel)" },
  { id: "juin", label: "Juin (sol chaud)" },
];

function mountSachetWidget() {
  const host = document.querySelector('[data-widget="sachet-graines"]');
  if (!host) return;

  let activeIdx = 0;
  let month = "mars";
  let depth = 15;
  let spacing = 10;
  const solved = new Set();
  let done = isExerciseCompletedLocal("sachet-graines");

  function render(focusSelector = null) {
    const p = PACKETS[activeIdx];
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier interactif • Lecture de sachet &amp; semis</p>
          <h3>Réglez votre semis d'après le sachet</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" id="sachet-badge" aria-live="polite">
          ${done ? "✓ Atelier validé" : `${solved.size} / ${PACKETS.length} réussi${solved.size > 1 ? "s" : ""} (3 pour valider)`}
        </span>
      </div>

      <div class="bocal-presets" role="group" aria-label="Choisir un sachet de graines">
        ${PACKETS.map(
          (item, i) =>
            `<button type="button" class="preset-btn ${i === activeIdx ? "is-active" : ""}" aria-pressed="${i === activeIdx ? "true" : "false"}" data-packet-idx="${i}">
              ${solved.has(item.id) ? "✓ " : ""}${escapeHtml(item.name)}
            </button>`
        ).join("")}
      </div>

      <div class="sachet-grid">
        <div class="seed-packet-card">
          <p class="packet-ab">Semences Bio Reproductibles</p>
          <h4>${escapeHtml(p.name)}</h4>
          <p class="packet-latin"><em>${escapeHtml(p.latin)}</em></p>
          <dl class="packet-specs">
            <div><dt>Graine</dt><dd>${escapeHtml(p.seedSize)}</dd></div>
            <div><dt>Période</dt><dd>${escapeHtml(p.windowText)}</dd></div>
            <div><dt>Sol minimum</dt><dd>${escapeHtml(p.tempMin)}</dd></div>
            <div><dt>Cycle</dt><dd>${escapeHtml(p.harvest)}</dd></div>
          </dl>
        </div>

        <div class="bocal-controls">
          <div class="field">
            <label for="sachet-month">1. Quand semez-vous en pleine terre ?</label>
            <select id="sachet-month" class="select-input">
              ${MONTHS.map(
                (m) =>
                  `<option value="${m.id}" ${m.id === month ? "selected" : ""}>${escapeHtml(
                    m.label
                  )}</option>`
              ).join("")}
            </select>
          </div>

          <div class="slider-row">
            <label for="sachet-depth">
              <span>2. Profondeur du sillon</span>
              <strong id="sachet-depth-val">${depth} mm</strong>
            </label>
            <input id="sachet-depth" type="range" min="2" max="50" value="${depth}">
          </div>

          <div class="slider-row">
            <label for="sachet-space">
              <span>3. Espacement final sur le rang</span>
              <strong id="sachet-space-val">${spacing} cm</strong>
            </label>
            <input id="sachet-space" type="range" min="2" max="120" value="${spacing}">
          </div>

          <button type="button" class="btn btn-primary btn-sm" id="sachet-check-btn">
            Tester ce semis →
          </button>
        </div>
      </div>

      <div class="scenario-feedback" id="sachet-feedback" aria-live="polite" hidden></div>
    `;

    const selMonth = host.querySelector("#sachet-month");
    const slDepth = host.querySelector("#sachet-depth");
    const slSpace = host.querySelector("#sachet-space");

    selMonth.addEventListener("change", () => {
      month = selMonth.value;
    });
    slDepth.addEventListener("input", () => {
      depth = Number(slDepth.value);
      host.querySelector("#sachet-depth-val").textContent = `${depth} mm`;
    });
    slSpace.addEventListener("input", () => {
      spacing = Number(slSpace.value);
      host.querySelector("#sachet-space-val").textContent = `${spacing} cm`;
    });

    host.querySelectorAll("[data-packet-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeIdx = Number(btn.dataset.packetIdx);
        month = "mars";
        depth = 15;
        spacing = 10;
        render(`[data-packet-idx="${activeIdx}"]`);
      });
    });

    host.querySelector("#sachet-check-btn").addEventListener("click", () => {
      const issues = [];
      if (!p.validMonths.includes(month)) {
        issues.push(
          `Trop tôt en pleine terre : le ${p.name.toLowerCase()} est sensible au froid (${p.windowText}).`
        );
      }
      if (depth < p.depthMin) {
        issues.push(
          `Trop en surface (${depth} mm) : la graine risque de sécher. Visez environ ${p.depthIdeal}.`
        );
      } else if (depth > p.depthMax) {
        issues.push(
          `Trop profond (${depth} mm) : la graine risque d'épuiser ses réserves avant d'atteindre la lumière ! Visez ${p.depthIdeal}.`
        );
      }
      if (spacing < p.spaceMin) {
        issues.push(
          `Trop serré (${spacing} cm) : les plants vont se concurrencer. Laissez ${p.spaceIdeal}.`
        );
      } else if (spacing > p.spaceMax) {
        issues.push(
          `Un peu trop espacé (${spacing} cm) : vous perdez de la place sur la planche. Visez ${p.spaceIdeal}.`
        );
      }

      const fb = host.querySelector("#sachet-feedback");
      fb.hidden = false;

      if (issues.length === 0) {
        solved.add(p.id);
        fb.className = "scenario-feedback is-ok";
        fb.innerHTML = `<strong>✓ Semis réussi pour « ${escapeHtml(p.name)} » !</strong> Bon calendrier, profondeur juste (${depth} mm) et bon espacement (${spacing} cm).`;
        if (!done && solved.size >= 3) {
          done = true;
          recordExerciseComplete("sachet-graines", { solved: Array.from(solved) });
        }
        const badge = host.querySelector("#sachet-badge");
        if (badge) {
          badge.classList.toggle("is-done", done);
          badge.textContent = done
            ? "✓ Atelier validé"
            : `${solved.size} / ${PACKETS.length} réussi${solved.size > 1 ? "s" : ""} (3 pour valider)`;
        }
        const activeBtn = host.querySelector(`[data-packet-idx="${activeIdx}"]`);
        if (activeBtn && !activeBtn.textContent.trim().startsWith("✓")) {
          activeBtn.textContent = `✓ ${p.name}`;
        }
      } else {
        fb.className = "scenario-feedback is-err";
        fb.innerHTML = `<strong>✕ À ajuster avant de semer :</strong><ul style="margin:0.4rem 0 0;padding-left:1.2rem;">${issues
          .map((msg) => `<li>${escapeHtml(msg)}</li>`)
          .join("")}</ul>`;
      }
    });

    restoreFocus(host, focusSelector);
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountSachetWidget);
