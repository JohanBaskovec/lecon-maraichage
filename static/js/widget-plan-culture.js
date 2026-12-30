import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-plan-culture"]');

if (host) {
  let state = {
    baskets: 12,
    bedLength: 15,
    marginPct: 15,
    rotations: 2.2,
  };
  let done = isExerciseCompletedLocal("atelier-plan-culture");

  // Per weekly family CSA basket (~4.7 kg/week over a ~36-week harvest season ≈ 170 kg/year)
  const CROPS = [
    { name: "Laitues pommées (en séries)", mlPerBasket: 3.5, series: 8, plugsPerMl: 9, yieldKgPerMl: 2.5 },
    { name: "Radis, navets & betteraves", mlPerBasket: 3.5, series: 5, plugsPerMl: 0, yieldKgPerMl: 2.8 },
    { name: "Mesclun, épinards & blettes (coupes)", mlPerBasket: 3.2, series: 4, plugsPerMl: 0, yieldKgPerMl: 2.5 },
    { name: "Carottes & racines de garde (panais, radis d'hiver)", mlPerBasket: 7.0, series: 3, plugsPerMl: 0, yieldKgPerMl: 3.2 },
    { name: "Tomates palissées (serre + plein champ)", mlPerBasket: 4.0, series: 2, plugsPerMl: 2.5, yieldKgPerMl: 9.0 },
    { name: "Courgettes, concombres & poivrons", mlPerBasket: 3.5, series: 2, plugsPerMl: 1.5, yieldKgPerMl: 5.5 },
    { name: "Haricots verts, petits pois & fèves", mlPerBasket: 5.0, series: 3, plugsPerMl: 0, yieldKgPerMl: 1.3 },
    { name: "Poireaux, choux, céleri-rave & courges (mottes) + pommes de terre (plants)", mlPerBasket: 15.0, series: 2, plugsPerMl: 5.5, yieldKgPerMl: 4.0 },
  ];

  function compute(s) {
    const rows = CROPS.map((c) => {
      const mlYear = Math.max(2, Math.round(c.mlPerBasket * s.baskets));
      const mlPerSeries = Number((mlYear / c.series).toFixed(1));
      const plugs = c.plugsPerMl > 0 ? Math.ceil(mlYear * c.plugsPerMl * (1 + s.marginPct / 100)) : 0;
      const kg = Math.round(mlYear * c.yieldKgPerMl);
      return { ...c, mlYear, mlPerSeries, plugs, kg };
    });
    const totalMlCultivated = rows.reduce((acc, r) => acc + r.mlYear, 0);
    const physicalMlNeeded = Math.ceil(totalMlCultivated / s.rotations);
    const bedsNeeded = Math.max(1, Math.ceil(physicalMlNeeded / s.bedLength));
    const cultivatedAreaM2 = Math.round(bedsNeeded * s.bedLength * 0.8);
    const grossAreaM2 = Math.round(bedsNeeded * s.bedLength * 1.15); // incl. 35 cm pathways
    const totalKg = rows.reduce((acc, r) => acc + r.kg, 0);
    const kgPerBasketWeek = Number((totalKg / (s.baskets * 36)).toFixed(1));
    const totalPlugs = rows.reduce((acc, r) => acc + r.plugs, 0);
    return { rows, totalMlCultivated, physicalMlNeeded, bedsNeeded, cultivatedAreaM2, grossAreaM2, totalKg, kgPerBasketWeek, totalPlugs };
  }

  function renderResults(r) {
    const badge = host.querySelector("[data-pc-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done
        ? "✓ Plan calibré"
        : `${r.bedsNeeded} planche${r.bedsNeeded > 1 ? "s" : ""} de ${state.bedLength} m`;
    }
    const vBaskets = host.querySelector("[data-v-baskets]");
    if (vBaskets) vBaskets.textContent = `${state.baskets} panier${state.baskets > 1 ? "s" : ""} / semaine`;
    const vBed = host.querySelector("[data-v-bedLength]");
    if (vBed) vBed.textContent = `${state.bedLength} m`;
    const vMargin = host.querySelector("[data-v-marginPct]");
    if (vMargin) vMargin.textContent = `+${state.marginPct} %`;
    const vRot = host.querySelector("[data-v-rotations]");
    if (vRot) vRot.textContent = `${state.rotations.toLocaleString("fr-FR")}`;

    const out = host.querySelector("[data-pc-output]");
    if (!out) return;
    out.innerHTML = `
      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Planches physiques (80 cm)</span>
          <strong class="calc-kpi-val">${r.bedsNeeded} planche${r.bedsNeeded > 1 ? "s" : ""}</strong>
          <small>${r.cultivatedAreaM2.toLocaleString("fr-FR")} m² cultivés (${r.grossAreaM2.toLocaleString("fr-FR")} m² avec allées)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Mètres linéaires cultivés / an</span>
          <strong class="calc-kpi-val">${r.totalMlCultivated} ml</strong>
          <small>Sur ${r.physicalMlNeeded} ml de sol grâce aux rotations</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Production annuelle estimée</span>
          <strong class="calc-kpi-val">~${r.totalKg.toLocaleString("fr-FR")} kg</strong>
          <small>≈ ${String(r.kgPerBasketWeek).replace(".", ",")} kg/panier/semaine (36 semaines) · ${r.totalPlugs.toLocaleString("fr-FR")} mottes (+${state.marginPct} %)</small>
        </div>
      </div>

      <div class="dash-table-wrap">
        <table class="sheet-table">
          <thead>
            <tr>
              <th>Pôle cultural</th>
              <th>Séries / an</th>
              <th>Longueur / série</th>
              <th>Total annuel</th>
              <th>Mottes pépinière (+${state.marginPct} %)</th>
              <th>Récolte estimée</th>
            </tr>
          </thead>
          <tbody>
            ${r.rows
              .map(
                (row) => `
              <tr>
                <td><strong>${escapeHtml(row.name)}</strong></td>
                <td>${row.series}</td>
                <td>${row.mlPerSeries.toLocaleString("fr-FR")} m</td>
                <td>${row.mlYear} ml</td>
                <td>${row.plugs > 0 ? `${row.plugs.toLocaleString("fr-FR")} plants` : "Semis direct"}</td>
                <td>~${row.kg.toLocaleString("fr-FR")} kg</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    const btn = host.querySelector("[data-validate]");
    if (btn) {
      btn.textContent = done ? "✓ Plan de culture validé" : "Valider ce dimensionnement annuel";
    }
  }

  function init() {
    const r = compute(state);
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Planificateur bio-intensif • Chapitre 21.1</p>
          <h3>Dimensionnez vos planches, séries et mottes de pépinière</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-pc-badge aria-live="polite">
          ${done ? "✓ Plan calibré" : `${r.bedsNeeded} planche${r.bedsNeeded > 1 ? "s" : ""} de ${state.bedLength} m`}
        </span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Objectif hebdomadaire : <strong data-v-baskets>${state.baskets} panier${state.baskets > 1 ? "s" : ""} / semaine</strong></span>
          <input type="range" min="1" max="50" step="1" value="${state.baskets}" data-r="baskets" />
        </label>
        <label class="lab-field">
          <span>Longueur standard d'une planche : <strong data-v-bedLength>${state.bedLength} m</strong></span>
          <select class="season-select" data-s="bedLength">
            <option value="5" ${state.bedLength === 5 ? "selected" : ""}>5 m (potager familial)</option>
            <option value="10" ${state.bedLength === 10 ? "selected" : ""}>10 m (grand potager)</option>
            <option value="15" ${state.bedLength === 15 ? "selected" : ""}>15 m (micro-ferme standard)</option>
            <option value="30" ${state.bedLength === 30 ? "selected" : ""}>30 m (ferme maraîchère)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Marge de sécurité pépinière : <strong data-v-marginPct>+${state.marginPct} %</strong></span>
          <input type="range" min="10" max="25" step="5" value="${state.marginPct}" data-r="marginPct" />
        </label>
        <label class="lab-field">
          <span>Rotations moyennes / planche / an : <strong data-v-rotations>${state.rotations.toLocaleString("fr-FR")}</strong></span>
          <input type="range" min="1.5" max="2.8" step="0.1" value="${state.rotations}" data-r="rotations" />
        </label>
      </div>

      <div data-pc-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-validate>
          ${done ? "✓ Plan de culture validé" : "Valider ce dimensionnement annuel"}
        </button>
      </div>
    `;

    renderResults(r);

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        renderResults(compute(state));
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = Number(sel.value);
        renderResults(compute(state));
      });
    });
    host.querySelector("[data-validate]")?.addEventListener("click", async () => {
      done = true;
      await recordExerciseComplete("atelier-plan-culture");
      renderResults(compute(state));
    });
  }

  init();
}
