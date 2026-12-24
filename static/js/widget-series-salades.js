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

  const MONTHS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sept", "Oct", "Nov", "Déc"];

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
        sowMonth: 5,
        harvestMonth: 7,
        tip: "Germination au frais (< 20 °C) puis voile d'ombrage",
      },
      {
        num: 4,
        name: "Été 2 (Romaine / Sucrine + Batavia blonde)",
        sowMonth: 6,
        harvestMonth: 8,
        tip: "Astuce frigo 24 h si > 25 °C + paillis 8 cm",
      },
      {
        num: 5,
        name: "Automne (Feuille de chêne rouge + Scarole)",
        sowMonth: 8,
        harvestMonth: 10,
        tip: "Blanchir la scarole au sec 12 j avant récolte",
      },
      {
        num: 6,
        name: "Hiver (Mâche + Épinard Géant d'Hiver)",
        sowMonth: s.climate === "continental" ? 8 : 9,
        harvestMonth: 12,
        tip: "Sol ferme plombé + voile P17 dès novembre",
      },
    ];

    const beanSeries = s.includeBeans
      ? [
          { label: "Série Haricot 1 (Nain précoce)", window: s.climate === "continental" ? "Fin mai → Récolte fin juil." : "Mi-mai (sol ≥ 15 °C) → Récolte juil." },
          { label: "Série Haricot 2 (À rames sur tipi)", window: "Début juin → Récolte continue août–oct." },
          { label: "Série Haricot 3 (Nain tardif)", window: "Mi-juillet → Récolte sept.–oct." },
        ]
      : [];

    const totalSaladsYear = plantsPerSeries * series.length;
    return { plantsPerSeries, bedMetersPerSeries, series, beanSeries, totalSaladsYear };
  }

  function render() {
    const p = buildPlan(state);
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Planificateur de séries • Chapitre 13.4</p>
          <h3>Produire des salades & haricots sans trou pendant 40 semaines</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Calendrier validé" : `${p.totalSaladsYear} salades / an`}
        </span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Taille du foyer : <strong>${state.household} personne${state.household > 1 ? "s" : ""}</strong></span>
          <input type="range" min="1" max="8" step="1" value="${state.household}" data-f="household" />
        </label>

        <label class="lab-field">
          <span>Rythme des séries : <strong>toutes les ${state.intervalWeeks} semaines</strong></span>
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

      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Taille idéale d'une série</span>
          <strong class="calc-kpi-val">${p.plantsPerSeries} plants</strong>
          <small>Jamais 50 d'un coup !</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Longueur de planche / série</span>
          <strong class="calc-kpi-val">${p.bedMetersPerSeries} m</strong>
          <small>Sur planche 80 cm (3 rangs)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Récolte annuelle estimée</span>
          <strong class="calc-kpi-val">~${p.totalSaladsYear} salades</strong>
          <small>6 séries étagées sans gaspi</small>
        </div>
      </div>

      <div class="dash-table-wrap">
        <table class="sheet-table">
          <thead>
            <tr>
              <th>Série</th>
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
                <td>${escapeHtml(sr.name)} (${p.plantsPerSeries} plants)</td>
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

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-action="validate">
          ${done ? "✓ Enregistrer ce calendrier de séries" : "Valider mon calendrier de séries"}
        </button>
      </div>
    `;

    host.querySelectorAll("[data-f]").forEach((el) => {
      const ev = el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(ev, () => {
        const k = el.dataset.f;
        state[k] = el.type === "checkbox" ? el.checked : k === "climate" ? el.value : Number(el.value);
        render();
      });
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      done = true;
      recordExerciseComplete("atelier-series-salades", {
        ...state,
        plantsPerSeries: p.plantsPerSeries,
      });
      render();
    });
  }

  render();
}
