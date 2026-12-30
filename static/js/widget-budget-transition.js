import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-budget-transition"]');

if (host) {
  const AUTO_PROFILES = {
    debutant: {
      label: "Démarrage (potager 60 m² + pain/compost)",
      baseSavingYear: 950,
      baseHoursYear: 190,
      equip5y: 2500,
    },
    intermediaire: {
      label: "Structuré (potager 160 m² + conserves + pain/savon)",
      baseSavingYear: 2600,
      baseHoursYear: 390,
      equip5y: 5500,
    },
    avance: {
      label: "Complet (potager 240 m² + verger + bois + 5 poules)",
      baseSavingYear: 4100,
      baseHoursYear: 560,
      equip5y: 8500,
    },
    maximal: {
      label: "Poussé (grand potager + verger + bois + poules + atelier)",
      baseSavingYear: 5200,
      baseHoursYear: 690,
      equip5y: 11500,
    },
  };

  // Multiplicateur économies selon taille du foyer (base 2 personnes = 1,00)
  const HOUSEHOLD_MULT = { 1: 0.72, 2: 1.0, 3: 1.14, 4: 1.25, 5: 1.34 };
  // Montée en puissance réaliste de l'autoproduction An 1 -> An 5
  const RAMP = [0.4, 0.65, 0.85, 0.95, 1.0];

  const PRESETS = {
    securise: {
      household: 2,
      fixedMonthly: 2100,
      incomeMonthly: 2500,
      autoLevel: "avance",
      savings: 60000,
      worksBudget: 24000,
    },
    rupture: {
      household: 2,
      fixedMonthly: 2200,
      incomeMonthly: 900,
      autoLevel: "maximal",
      savings: 45000,
      worksBudget: 40000,
    },
    famille: {
      household: 4,
      fixedMonthly: 2700,
      incomeMonthly: 2900,
      autoLevel: "intermediaire",
      savings: 75000,
      worksBudget: 32000,
    },
  };

  const state = { ...PRESETS.securise };

  let done = isExerciseCompletedLocal("atelier-budget-transition");
  let interactions = 0;

  function fmtEur(n) {
    const rounded = Math.round(n) || 0;
    return `${rounded.toLocaleString("fr-FR").replace("-", "−")} €`;
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-budget-transition", {
        household: state.household,
        fixedMonthly: state.fixedMonthly,
        incomeMonthly: state.incomeMonthly,
        autoLevel: state.autoLevel,
      });
    }
  }

  function compute() {
    const prof = AUTO_PROFILES[state.autoLevel] || AUTO_PROFILES.avance;
    const hMult = HOUSEHOLD_MULT[state.household] || 1.0;

    // Économies annuelles nettes en régime de croisière (plafonnées réalistement à 6 200 €/an)
    const annualAutoCruise = Math.min(6200, Math.round(prof.baseSavingYear * hMult));
    const monthlyAutoCruise = annualAutoCruise / 12;
    const monthlyAutoY1 = (annualAutoCruise * RAMP[0]) / 12;

    const hoursYear = Math.round(prof.baseHoursYear * (0.85 + 0.08 * state.household));
    const hoursWeekAvg = hoursYear / 52;
    const hoursWeekPeak = hoursWeekAvg * 1.65;
    const eurPerHour = annualAutoCruise / Math.max(1, hoursYear);

    // Budget travaux réel incluant +25 % de marge d'imprévus
    const worksReal = Math.round(state.worksBudget * 1.25);
    const worksY1 = Math.round(worksReal * 0.7);
    const worksY2 = worksReal - worksY1;

    // Équipements potager/verger/eau/atelier étalés sur 5 ans
    const equipYearly = [0.28, 0.24, 0.2, 0.15, 0.13].map((w) => Math.round(prof.equip5y * w));

    // Solde mensuel réel (croisière An 5 vs An 1)
    const monthlyBalanceCruise = state.incomeMonthly + monthlyAutoCruise - state.fixedMonthly;
    const monthlyBalanceY1 = state.incomeMonthly + monthlyAutoY1 - state.fixedMonthly;

    // Coussin liquide après financement travaux réels (+25 % imprévus) et équipements An 1
    const postWorksCash = state.savings - worksReal - equipYearly[0];
    const bufferMonths = postWorksCash / Math.max(1, state.fixedMonthly);

    // Trajectoire de trésorerie cumulée An 0 -> An 5
    const years = [{ label: "An 0", cash: state.savings }];
    let cum = state.savings;
    let minCash = cum;

    for (let y = 0; y < 5; y += 1) {
      const autoY = annualAutoCruise * RAMP[y];
      const operatingNet = (state.incomeMonthly - state.fixedMonthly) * 12 + autoY;
      const capex = (y === 0 ? worksY1 : y === 1 ? worksY2 : 0) + equipYearly[y];
      cum += operatingNet - capex;
      if (cum < minCash) minCash = cum;
      years.push({ label: `An ${y + 1}`, cash: cum, operatingNet, capex });
    }

    const endCash = years[5].cash;
    const endBufferMonths = endCash / Math.max(1, state.fixedMonthly);

    // Diagnostic de viabilité
    const alerts = [];
    if (bufferMonths < 0) {
      alerts.push(
        `Épargne insuffisante pour les travaux et équipements An 1 : avec +25 % d'imprévus (${fmtEur(worksReal)}) + ${fmtEur(equipYearly[0])} d'équipements An 1, il manque ${fmtEur(Math.abs(postWorksCash))} avant même le coussin de sécurité !`
      );
    } else if (bufferMonths < 6) {
      alerts.push(
        `Coussin critique (${bufferMonths.toFixed(1).replace(".", ",")} mois après travaux et équipements An 1) : très loin du seuil vital de 12 mois (${fmtEur(state.fixedMonthly * 12)}). Différez une tranche de travaux ou augmentez votre épargne An 0.`
      );
    } else if (bufferMonths < 12) {
      alerts.push(
        `Coussin inférieur à 12 mois (${bufferMonths.toFixed(1).replace(".", ",")} mois après travaux +25 % imprévus et équipements An 1) : sécurisez ${fmtEur(state.fixedMonthly * 12 - postWorksCash)} supplémentaires ou étalez les finitions sur An 2–3.`
      );
    }

    if (monthlyBalanceY1 < 0) {
      alerts.push(
        `Déficit mensuel dès l'An 1 (${fmtEur(monthlyBalanceY1)}/mois) : vos revenus extérieurs (${fmtEur(state.incomeMonthly)}/mois) ne couvrent pas vos charges incompressibles (${fmtEur(state.fixedMonthly)}/mois). Maintenez un temps partiel 60–80 % !`
      );
    }

    if (hoursWeekPeak > 20 && state.worksBudget >= 25000) {
      alerts.push(
        `Risque élevé de surcharge : viser ${hoursWeekPeak.toFixed(0)} h/semaine de terrain en été tout en menant ${fmtEur(state.worksBudget)} de travaux expose au burn-out dès l'An 1. Démarrez par 40–80 m² de potager en An 1 !`
      );
    }

    let diagClass = "is-ok";
    let diagTitle = "Transition robuste et viable sur 5 ans";
    let diagLead = `Votre combinaison pluriactivité (${fmtEur(state.incomeMonthly)}/mois) + autoproduction progressive (${fmtEur(annualAutoCruise)}/an en croisière) protège votre trésorerie (point bas : ${fmtEur(minCash)} ; solde An 5 : ${fmtEur(endCash)}, soit ${endBufferMonths.toFixed(1).replace(".", ",")} mois de charges fixes).`;

    if (minCash < 0 || bufferMonths < 6 || monthlyBalanceCruise < 0) {
      diagClass = "is-warn";
      diagTitle = "Alerte rouge : trajectoire fragile ou découvert sur 5 ans";
      diagLead = `En intégrant +25 % d'imprévus travaux (${fmtEur(worksReal)}) et la montée progressive réelle du potager/verger, votre trésorerie descend à ${fmtEur(minCash)} (solde An 5 : ${fmtEur(endCash)}). Ajustez le niveau de pluriactivité (60–80 %), réduisez l'ampleur des travaux An 1 ou renforcez votre épargne An 0.`;
    } else if (bufferMonths < 12 || monthlyBalanceY1 < 0 || alerts.length > 0) {
      diagClass = "is-warn";
      diagTitle = "Transition faisable mais sous tension (ajustements recommandés)";
      diagLead = `Le bilan à 5 ans reste positif (${fmtEur(endCash)}), mais la phase An 1–2 présente une marge trop étroite (point bas : ${fmtEur(minCash)}). Lissez vos travaux et gardez un matelas liquide proche de 12 mois (${fmtEur(state.fixedMonthly * 12)}).`;
    }

    return {
      prof,
      annualAutoCruise,
      monthlyAutoCruise,
      monthlyBalanceCruise,
      monthlyBalanceY1,
      hoursYear,
      hoursWeekAvg,
      hoursWeekPeak,
      eurPerHour,
      worksReal,
      equipY1: equipYearly[0],
      postWorksCash,
      bufferMonths,
      years,
      minCash,
      endCash,
      diagClass,
      diagTitle,
      diagLead,
      alerts,
    };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur 5 ans";
    }

    const setTxt = (k, val) => {
      const el = host.querySelector(`[data-v-${k}]`);
      if (el) el.textContent = val;
    };
    setTxt("household", `${state.household} personne${state.household > 1 ? "s" : ""}`);
    setTxt("fixedMonthly", `${fmtEur(state.fixedMonthly)}/mois`);
    setTxt("incomeMonthly", `${fmtEur(state.incomeMonthly)}/mois`);
    setTxt("savings", fmtEur(state.savings));
    setTxt("worksBudget", fmtEur(state.worksBudget));

    const r = compute();
    const maxAbs = Math.max(10000, ...r.years.map((y) => Math.abs(y.cash)));

    const barsHtml = r.years
      .map((y) => {
        const pct = Math.min(100, Math.round((Math.abs(y.cash) / maxAbs) * 100));
        const isNeg = y.cash < 0;
        const isLow = !isNeg && y.cash < state.fixedMonthly * 12;
        const barColor = isNeg ? "var(--terracotta)" : isLow ? "var(--ochre)" : "var(--forest)";
        const kVal = ((Math.round(y.cash / 100) / 10) || 0).toString().replace(".", ",").replace("-", "−");
        return `
          <div style="display:flex;flex-direction:column;align-items:center;gap:0.25rem;min-width:0;">
            <span style="font-size:0.76rem;font-weight:700;color:${isNeg ? "var(--terracotta)" : "var(--ink)"};white-space:nowrap;">${kVal} k€</span>
            <div style="height:90px;width:100%;display:flex;align-items:flex-end;justify-content:center;background:var(--paper);border:1px solid var(--rule);border-radius:6px;padding:4px;">
              <div style="width:72%;height:${Math.max(8, pct)}%;background:${barColor};border-radius:4px;opacity:0.88;transition:height 0.15s ease;"></div>
            </div>
            <span style="font-size:0.78rem;color:var(--ink-muted);">${escapeHtml(y.label)}</span>
          </div>
        `;
      })
      .join("");

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Solde mensuel réel (croisière An 3–5)</span>
            <strong class="calc-kpi-val" style="color:${r.monthlyBalanceCruise < 0 ? "var(--terracotta)" : "var(--forest-deep)"};">${r.monthlyBalanceCruise >= 0 ? "+" : ""}${fmtEur(r.monthlyBalanceCruise)}/mois</strong>
            <small>An 1 (autoproduction 40 %) : ${r.monthlyBalanceY1 >= 0 ? "+" : ""}${fmtEur(r.monthlyBalanceY1)}/mois</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Coussin sécurité après travaux (+25 %) &amp; équip. An 1</span>
            <strong class="calc-kpi-val" style="color:${r.bufferMonths < 12 ? "var(--terracotta)" : "var(--forest-deep)"};">${r.bufferMonths.toFixed(1).replace(".", ",")} mois</strong>
            <small>Objectif vital : ≥ 12 mois (${fmtEur(state.fixedMonthly * 12)}) · Travaux ${fmtEur(r.worksReal)} + équip. An 1 ${fmtEur(r.equipY1)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Économies nettes d'autoproduction</span>
            <strong class="calc-kpi-val">${fmtEur(r.annualAutoCruise)}/an</strong>
            <small>Soit ${fmtEur(r.monthlyAutoCruise)}/mois nets (~${r.eurPerHour.toFixed(1).replace(".", ",")} €/h valorisés)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Temps terrain requis</span>
            <strong class="calc-kpi-val">${r.hoursWeekAvg.toFixed(1).replace(".", ",")} h/sem.</strong>
            <small>${r.hoursYear} h/an · Pic mai–août : ~${r.hoursWeekPeak.toFixed(0)} h/sem.</small>
          </div>
        </div>

        <div class="lab-subpanel">
          <h4>Trajectoire de trésorerie liquide sur 5 ans (en k€ · vert ≥ 12 mois, ocre &lt; 12 mois, rouge = découvert)</h4>
          <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:0.45rem;">
            ${barsHtml}
          </div>
          <p style="margin:0.55rem 0 0;font-size:0.84rem;color:var(--ink-muted);">
            Intègre travaux majorés de +25 % (${fmtEur(r.worksReal)} sur An 1–2), équipements étalés (${fmtEur(r.prof.equip5y)} sur 5 ans) et montée progressive du jardin/verger (40 % An 1 → 100 % An 5).
          </p>
        </div>

        <div class="lab-diagnosis ${r.diagClass}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.4rem;"><strong>${escapeHtml(r.diagTitle)}</strong></p>
          <p style="margin:0 0 ${r.alerts.length ? "0.45rem" : "0"};">${escapeHtml(r.diagLead)}</p>
          ${r.alerts.map((a) => `<p style="margin:0 0 0.3rem;">• ${escapeHtml(a)}</p>`).join("")}
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Budget domestique &amp; pluriactivité • Chapitre 26.8</p>
        <h3>Simulateur Transition de vie sur 5 ans : charges fixes, coussin &amp; temps réel</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" role="group" aria-label="Scénarios prédéfinis" style="margin-bottom:0.9rem;">
      <button type="button" class="pill-btn is-active" data-preset="securise">Transition sécurisée (pluriactivité 80 %)</button>
      <button type="button" class="pill-btn" data-preset="rupture">Rupture brutale + gros chantier</button>
      <button type="button" class="pill-btn" data-preset="famille">Famille 4 pers. progressive</button>
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Taille du foyer : <strong data-v-household></strong></span>
        <input type="range" min="1" max="5" step="1" value="${state.household}" data-r="household" />
      </label>
      <label class="lab-field">
        <span>Charges mensuelles incompressibles (hors autoproduction) : <strong data-v-fixedMonthly></strong></span>
        <input type="range" min="1000" max="4000" step="100" value="${state.fixedMonthly}" data-r="fixedMonthly" />
      </label>
      <label class="lab-field">
        <span>Revenu mensuel net pluriactivité / temps partiel : <strong data-v-incomeMonthly></strong></span>
        <input type="range" min="0" max="4800" step="100" value="${state.incomeMonthly}" data-r="incomeMonthly" />
      </label>
      <label class="lab-field">
        <span>Niveau d'autoproduction visé (potager, verger, bois, poules)</span>
        <select class="season-select" data-s="autoLevel">
          ${Object.entries(AUTO_PROFILES)
            .map(
              ([k, v]) =>
                `<option value="${k}" ${state.autoLevel === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`
            )
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Épargne liquide disponible avant travaux : <strong data-v-savings></strong></span>
        <input type="range" min="5000" max="120000" step="2500" value="${state.savings}" data-r="savings" />
      </label>
      <label class="lab-field">
        <span>Devis travaux envisagés (+25 % imprévus appliqués) : <strong data-v-worksBudget></strong></span>
        <input type="range" min="0" max="90000" step="2500" value="${state.worksBudget}" data-r="worksBudget" />
      </label>
    </div>

    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      Object.assign(state, p);
      host.querySelectorAll("[data-r]").forEach((inp) => {
        inp.value = String(state[inp.dataset.r]);
      });
      host.querySelectorAll("[data-s]").forEach((sel) => {
        sel.value = String(state[sel.dataset.s]);
      });
      host.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("is-active", b === btn));
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      host.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("is-active"));
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      host.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("is-active"));
      markInteracted();
      update();
    });
  });

  update();
}
