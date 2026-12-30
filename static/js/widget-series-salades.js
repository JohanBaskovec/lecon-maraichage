import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-series-salades"]');

if (host) {
  let state = {
    household: 3,
    intervalWeeks: 3,
    climate: "tempere",
    includeBeans: true,
  };
  let done = isExerciseCompletedLocal("atelier-series-salades");

  const MONTHS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

  function buildPlan(s) {
    const shiftSpring = s.climate === "mediterraneen" ? -1 : s.climate === "continental" ? 1 : 0;
    const plantsPerSeries = Math.max(6, Math.round(s.household * s.intervalWeeks * 1.1));
    const bedMetersPerSeries = Number((plantsPerSeries / 9).toFixed(1)); // ~9 laitues / mètre linéaire (3 rangs)

    const series = [
      {
        num: 1,
        name: "Printemps précoce (Laitue beurre / Appia)",
        sowMonth: Math.max(2, 3 + shiftSpring),
        harvestMonth: Math.max(4, 5 + shiftSpring),
        tip: "Semis en mottes sous châssis ou P17",
      },
      {
        num: 2,
        name: "Fin printemps (Feuille de chêne / Batavia)",
        sowMonth: Math.max(3, 4 + shiftSpring),
        harvestMonth: Math.max(5, 6 + shiftSpring),
        tip: "Repiquage en plein air + paillis fin",
      },
      {
        num: 3,
        name: "Été 1 (Batavia Reine des Glaces + Mesclun)",
        sowMonth: s.climate === "continental" ? 6 : s.climate === "mediterraneen" ? 4 : 5,
        harvestMonth: s.climate === "continental" ? 8 : s.climate === "mediterraneen" ? 6 : 7,
        tip: "Germination au frais (< 20 °C) puis voile d'ombrage",
      },
      {
        num: 4,
        name: "Été 2 (Romaine / Sucrine + semis de scarole d'automne)",
        sowMonth: s.climate === "continental" ? 7 : 6,
        harvestMonth: s.climate === "continental" ? 9 : 8,
        tip: "Astuce réfrigérateur 24 h si > 25 °C ; la scarole semée en juillet se récolte d'octobre à décembre",
      },
      {
        num: 5,
        name: "Automne (Feuille de chêne rouge + Batavia d'automne)",
        sowMonth: s.climate === "mediterraneen" ? 9 : 8,
        harvestMonth: s.climate === "mediterraneen" ? 11 : 10,
        tip: "Croissance douce hors canicule ; blanchissez au sec les scaroles semées en juillet",
      },
      {
        num: 6,
        name: "Hiver (Mâche + Épinard Géant d'Hiver)",
        sowMonth: s.climate === "continental" ? 8 : s.climate === "mediterraneen" ? 10 : 9,
        harvestMonth: 12,
        directSow: true,
        tip:
          s.climate === "continental"
            ? "Sol ferme plombé + voile P17 dès octobre (avant la période de Perséphone)"
            : s.climate === "oceanique"
              ? "Semis impératif en septembre avant les jours courts (< 10 h début novembre), récolte de décembre à février"
              : "Sol ferme plombé + voile P17 dès novembre",
      },
    ];

    const beanSeries = s.includeBeans
      ? [
          {
            label: "Série Haricot 1 (Nain précoce)",
            window:
              s.climate === "continental"
                ? "Fin mai → Récolte fin juillet"
                : s.climate === "mediterraneen"
                  ? "Début mai (sol ≥ 15 °C) → Récolte fin juin"
                  : "Mi-mai (sol ≥ 15 °C) → Récolte en juillet",
          },
          { label: "Série Haricot 2 (À rames sur tipi)", window: "Début juin → Récolte continue août–octobre" },
          {
            label: "Série Haricot 3 (Nain tardif)",
            window:
              s.climate === "continental"
                ? "Début juillet → Récolte en septembre"
                : s.climate === "oceanique" || s.climate === "mediterraneen"
                  ? "Fin juillet → Récolte septembre–novembre"
                  : "Mi-juillet → Récolte septembre–octobre",
          },
        ]
      : [];

    const seriesPerYear = Math.round(36 / s.intervalWeeks);
    const totalSaladsYear = plantsPerSeries * seriesPerYear;
    return { plantsPerSeries, bedMetersPerSeries, series, seriesPerYear, beanSeries, totalSaladsYear };
  }

  function renderResults(p) {
    const badge = host.querySelector("[data-sal-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Calendrier validé" : `${p.totalSaladsYear} salades / an`;
    }
    const hhVal = host.querySelector("[data-val-household]");
    if (hhVal) hhVal.textContent = `${state.household} personne${state.household > 1 ? "s" : ""}`;
    const intVal = host.querySelector("[data-val-interval]");
    if (intVal) intVal.textContent = `toutes les ${state.intervalWeeks} semaines`;

    const out = host.querySelector("[data-sal-output]");
    if (!out) return;
    out.innerHTML = `
      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Taille idéale d'une série</span>
          <strong class="calc-kpi-val">${p.plantsPerSeries} plants</strong>
          <small>Jamais 50 d'un coup !</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Longueur de planche / série</span>
          <strong class="calc-kpi-val">${p.bedMetersPerSeries.toLocaleString("fr-FR")} m</strong>
          <small>Sur planche 80 cm (3 rangs)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Récolte annuelle estimée</span>
          <strong class="calc-kpi-val">~${p.totalSaladsYear} salades</strong>
          <small>${p.seriesPerYear} séries sur 36 semaines de semis pour ~40 semaines de récoltes (6 créneaux types)</small>
        </div>
      </div>

      <div class="dash-table-wrap">
        <table class="sheet-table">
          <thead>
            <tr>
              <th>Fenêtre</th>
              <th>Variété / Type</th>
              <th>Semis</th>
              <th>Récolte</th>
              <th>Geste clé</th>
            </tr>
          </thead>
          <tbody>
            ${p.series
              .map(
                (sr) => `
              <tr>
                <td><strong>S${sr.num}</strong></td>
                <td>${escapeHtml(sr.name)} (${
                  sr.directSow
                    ? `${p.bedMetersPerSeries.toLocaleString("fr-FR")} m de semis direct dense`
                    : `${p.plantsPerSeries} plants`
                })</td>
                <td>${MONTHS[sr.sowMonth - 1]}</td>
                <td>${MONTHS[sr.harvestMonth - 1]}</td>
                <td>${escapeHtml(sr.tip)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>

      ${
        p.beanSeries.length > 0
          ? `<div class="lab-diagnosis is-ok">
               <p><strong>Relais Fabacées (zéro compost frais, nodosités actives) :</strong></p>
               <ul>
                 ${p.beanSeries
                   .map((b) => `<li><strong>${escapeHtml(b.label)} :</strong> ${escapeHtml(b.window)}</li>`)
                   .join("")}
               </ul>
             </div>`
          : ""
      }
    `;
    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.textContent = done
        ? "✓ Calendrier de séries validé"
        : "Valider mon calendrier de séries";
    }
  }

  function init() {
    const p = buildPlan(state);
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Planificateur de séries • Chapitre 13.4</p>
          <h3>Produire des salades &amp; haricots sans trou : 36 semaines de semis pour ~40 semaines de récoltes</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-sal-badge aria-live="polite">
          ${done ? "✓ Calendrier validé" : `${p.totalSaladsYear} salades / an`}
        </span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Taille du foyer : <strong data-val-household>${state.household} personne${state.household > 1 ? "s" : ""}</strong></span>
          <input type="range" min="1" max="8" step="1" value="${state.household}" data-f="household" />
        </label>

        <label class="lab-field">
          <span>Rythme des séries : <strong data-val-interval>toutes les ${state.intervalWeeks} semaines</strong></span>
          <input type="range" min="2" max="4" step="1" value="${state.intervalWeeks}" data-f="intervalWeeks" />
        </label>

        <label class="lab-field">
          <span>Zone climatique</span>
          <select class="season-select" data-f="climate">
            <option value="tempere" ${state.climate === "tempere" ? "selected" : ""}>Tempéré de plaine</option>
            <option value="oceanique" ${state.climate === "oceanique" ? "selected" : ""}>Océanique</option>
            <option value="continental" ${state.climate === "continental" ? "selected" : ""}>Continental / Montagne</option>
            <option value="mediterraneen" ${state.climate === "mediterraneen" ? "selected" : ""}>Méditerranéen</option>
          </select>
        </label>

        <label class="lab-field lab-checkbox-field">
          <input type="checkbox" ${state.includeBeans ? "checked" : ""} data-f="includeBeans" />
          <span>Inclure 3 séries de haricots (nains + rames)</span>
        </label>
      </div>

      <div data-sal-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-action="validate">
          ${done ? "✓ Calendrier de séries validé" : "Valider mon calendrier de séries"}
        </button>
      </div>
    `;

    renderResults(p);

    host.querySelectorAll("[data-f]").forEach((el) => {
      const ev = el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(ev, () => {
        const k = el.dataset.f;
        state[k] = el.type === "checkbox" ? el.checked : k === "climate" ? el.value : Number(el.value);
        renderResults(buildPlan(state));
      });
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        const plan = buildPlan(state);
        recordExerciseComplete("atelier-series-salades", {
          ...state,
          plantsPerSeries: plan.plantsPerSeries,
        });
        renderResults(plan);
      }
    });
  }

  init();
}
