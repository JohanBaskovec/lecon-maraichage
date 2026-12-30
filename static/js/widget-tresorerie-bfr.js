import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-tresorerie-bfr"]');

if (host) {
  const MONTHS = ["Janv.", "Fév.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];
  const MONTHS_FULL = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  // Saisonnalité ventes directes hors AMAP (total = 1.00)
  const DIRECT_WEIGHTS = [0.02, 0.02, 0.03, 0.06, 0.11, 0.15, 0.16, 0.15, 0.12, 0.09, 0.05, 0.04];
  // Saisonnalité prépaiements AMAP (échéances trimestrielles / lissées, total = 1.00)
  const AMAP_WEIGHTS = [0.11, 0.07, 0.07, 0.11, 0.07, 0.07, 0.11, 0.07, 0.07, 0.11, 0.07, 0.07];
  // Saisonnalité achats directs (semences, terreau, bâches concentrés Jan-Avr, total = 1.00)
  const INPUT_WEIGHTS = [0.13, 0.19, 0.21, 0.16, 0.10, 0.06, 0.04, 0.03, 0.03, 0.02, 0.02, 0.01];

  const state = {
    ca: 48000,
    amapPct: 20,
    startCash: 5000,
    fixedAndMsa: 16000,
    loanAnnuity: 3000,
    privateDrawMonth: 1300,
    hoursYear: 1900,
  };

  let done = isExerciseCompletedLocal("atelier-tresorerie-bfr");
  let interactions = 0;

  function fmtEur(n) {
    return `${Math.round(n).toLocaleString("fr-FR").replace("-", "−")} €`;
  }

  function compute() {
    const varRate = 0.17;
    const totalInputs = state.ca * varRate;
    const amapCa = state.ca * (state.amapPct / 100);
    const directCa = state.ca - amapCa;
    const monthlyFixedOut = (state.fixedAndMsa + state.loanAnnuity) / 12 + state.privateDrawMonth;

    let cum = state.startCash;
    let minCash = cum;
    let minMonth = MONTHS_FULL[0];
    let maxCash = cum;
    const series = [];

    for (let i = 0; i < 12; i += 1) {
      const inflow = directCa * DIRECT_WEIGHTS[i] + amapCa * AMAP_WEIGHTS[i];
      const inputOut = totalInputs * INPUT_WEIGHTS[i];
      const outflow = inputOut + monthlyFixedOut;
      const net = inflow - outflow;
      cum += net;
      if (cum < minCash) {
        minCash = cum;
        minMonth = MONTHS_FULL[i];
      }
      if (cum > maxCash) maxCash = cum;
      series.push({ month: MONTHS[i], inflow, outflow, net, cum });
    }

    const ebe = state.ca - totalInputs - state.fixedAndMsa;
    const disposable = ebe - state.loanAnnuity;
    const netHourly = disposable / state.hoursYear;
    const breakEvenCa = (state.fixedAndMsa + state.loanAnnuity + state.privateDrawMonth * 12) / (1 - varRate);
    const bfrGap = minCash < 0 ? Math.abs(minCash) : 0;
    const deMonth = /^[aeiouyâàéèêëîïôùûü]/i.test(minMonth) ? `d'${minMonth}` : `de ${minMonth}`;

    let diagClass = "is-ok";
    let diagTitle = "Trésorerie sécurisée toute l'année";
    let diagMsg = `Votre réserve de départ (${fmtEur(state.startCash)}) et votre part AMAP (${state.amapPct} %) suffisent à absorber le creux ${deMonth} (point bas : ${fmtEur(minCash)}).`;

    if (minCash < 0) {
      diagClass = "is-warn";
      diagTitle = `Alerte découvert en ${minMonth} (${fmtEur(minCash)})`;
      diagMsg = `Même si l'année finit à ${fmtEur(series[11].cum)}, le creux de trésorerie printanier crée un manque de ${fmtEur(bfrGap)} en ${minMonth}. Solutions concrètes : renforcer l'apport liquide de départ d'au moins ${fmtEur(bfrGap + 1500)}, monter la part AMAP prépayée à 35–45 % ou négocier un crédit de campagne avant janvier.`;
    } else if (disposable < state.privateDrawMonth * 12) {
      diagClass = "is-warn";
      diagTitle = "Attention : prélèvement privé supérieur au revenu disponible";
      diagMsg = `Votre revenu disponible annuel (${fmtEur(disposable)}) est inférieur à vos prélèvements privés (${fmtEur(state.privateDrawMonth * 12)}/an) : la trésorerie s'érode sur l'année. Visez un CA d'au moins ${fmtEur(breakEvenCa)} HT (seuil de rentabilité).`;
    }

    return { series, minCash, minMonth, maxCash, ebe, disposable, netHourly, breakEvenCa, bfrGap, diagClass, diagTitle, diagMsg };
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-tresorerie-bfr", {
        ca: state.ca,
        amapPct: state.amapPct,
        startCash: state.startCash,
      });
    }
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur BFR 12 mois";
    }

    const setTxt = (k, val) => {
      const el = host.querySelector(`[data-v-${k}]`);
      if (el) el.textContent = val;
    };
    setTxt("ca", fmtEur(state.ca));
    setTxt("amapPct", `${state.amapPct} %`);
    setTxt("startCash", fmtEur(state.startCash));
    setTxt("fixedAndMsa", fmtEur(state.fixedAndMsa));
    setTxt("loanAnnuity", fmtEur(state.loanAnnuity));
    setTxt("privateDrawMonth", `${fmtEur(state.privateDrawMonth)}/mois`);
    setTxt("hoursYear", `${state.hoursYear} h/an`);

    const r = compute();
    const absMax = Math.max(2000, Math.abs(r.minCash), Math.abs(r.maxCash));

    const barsHtml = r.series
      .map((m) => {
        const pct = Math.min(100, Math.round((Math.abs(m.cum) / absMax) * 100));
        const isNeg = m.cum < 0;
        const barColor = isNeg ? "#b91c1c" : "var(--forest)";
        return `
          <div style="display:flex;flex-direction:column;align-items:center;gap:0.25rem;min-width:0;">
            <span style="font-size:0.72rem;font-weight:700;color:${isNeg ? "#b91c1c" : "var(--ink)"};white-space:nowrap;">${(Math.round(m.cum / 100) / 10).toString().replace(".", ",").replace("-", "−")}k</span>
            <div style="height:86px;width:100%;display:flex;align-items:flex-end;justify-content:center;background:var(--paper);border:1px solid var(--rule);border-radius:6px;padding:3px;">
              <div style="width:100%;height:${Math.max(8, pct)}%;background:${barColor};border-radius:4px;opacity:${isNeg ? "0.9" : "0.85"};transition:height 0.15s ease;"></div>
            </div>
            <span style="font-size:0.74rem;color:var(--ink-muted);">${escapeHtml(m.month)}</span>
          </div>
        `;
      })
      .join("");

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Creux de trésorerie (${escapeHtml(r.minMonth)})</span>
            <strong class="calc-kpi-val" style="color:${r.minCash < 0 ? "#b91c1c" : "var(--forest-deep)"};">${fmtEur(r.minCash)}</strong>
            <small>${r.minCash < 0 ? "Découvert critique à couvrir !" : "Solde positif toute l'année"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">EBE annuel estimé</span>
            <strong class="calc-kpi-val">${fmtEur(r.ebe)}</strong>
            <small>${Math.round((r.ebe / state.ca) * 100)} % du CA HT (avant banques)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Revenu disponible &amp; horaire</span>
            <strong class="calc-kpi-val">${fmtEur(r.disposable)}/an</strong>
            <small>${r.netHourly.toFixed(2).replace(".", ",")} €/h net sur ${state.hoursYear} h</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Seuil de rentabilité (point mort)</span>
            <strong class="calc-kpi-val">${fmtEur(r.breakEvenCa)}</strong>
            <small>${state.ca >= r.breakEvenCa ? "✓ CA supérieur au point mort" : "⚠ CA inférieur au point mort"}</small>
          </div>
        </div>

        <div class="lab-subpanel">
          <h4>Évolution de la trésorerie cumulée sur 12 mois (en k€, rouge = découvert)</h4>
          <div style="display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:0.3rem;">
            ${barsHtml}
          </div>
          <p style="margin:0.55rem 0 0;font-size:0.84rem;color:var(--ink-muted);">
            Solde au 31 décembre : <strong>${fmtEur(r.series[11].cum)}</strong> (à conserver comme matelas de démarrage pour l'hiver suivant).
          </p>
        </div>

        <div class="lab-diagnosis ${r.diagClass}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.35rem;"><strong>${escapeHtml(r.diagTitle)}</strong></p>
          <p style="margin:0;">${escapeHtml(r.diagMsg)}</p>
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Pilotage financier &amp; BFR • Chapitre 26.6</p>
        <h3>Simulateur de trésorerie mensuelle (BFR), EBE &amp; seuil de rentabilité sur 12 mois</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="choice-pills" role="group" aria-label="Scénarios prédéfinis">
      <button type="button" class="pill-btn" data-preset="fragile">Débutant sans AMAP (alerte avril)</button>
      <button type="button" class="pill-btn" data-preset="amap">Micro-ferme équilibrée (40 % AMAP)</button>
      <button type="button" class="pill-btn" data-preset="invest">Gros emprunt + forte structure</button>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Chiffre d'affaires annuel HT : <strong data-v-ca></strong></span>
        <input type="range" min="25000" max="90000" step="2500" value="${state.ca}" data-r="ca" />
      </label>
      <label class="lab-field">
        <span>Part du CA prépayée en AMAP : <strong data-v-amapPct></strong></span>
        <input type="range" min="0" max="70" step="5" value="${state.amapPct}" data-r="amapPct" />
      </label>
      <label class="lab-field">
        <span>Trésorerie liquide au 1ᵉʳ janvier : <strong data-v-startCash></strong></span>
        <input type="range" min="1000" max="20000" step="500" value="${state.startCash}" data-r="startCash" />
      </label>
      <label class="lab-field">
        <span>Charges fixes annuelles + MSA : <strong data-v-fixedAndMsa></strong></span>
        <input type="range" min="8000" max="30000" step="500" value="${state.fixedAndMsa}" data-r="fixedAndMsa" />
      </label>
      <label class="lab-field">
        <span>Annuités d'emprunt / an : <strong data-v-loanAnnuity></strong></span>
        <input type="range" min="0" max="12000" step="500" value="${state.loanAnnuity}" data-r="loanAnnuity" />
      </label>
      <label class="lab-field">
        <span>Prélèvement privé mensuel : <strong data-v-privateDrawMonth></strong></span>
        <input type="range" min="800" max="2400" step="100" value="${state.privateDrawMonth}" data-r="privateDrawMonth" />
      </label>
      <label class="lab-field">
        <span>Heures travaillées / an : <strong data-v-hoursYear></strong></span>
        <input type="range" min="1400" max="2600" step="100" value="${state.hoursYear}" data-r="hoursYear" />
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  const PRESETS = {
    fragile: { ca: 48000, amapPct: 0, startCash: 4000, fixedAndMsa: 15500, loanAnnuity: 3000, privateDrawMonth: 1300, hoursYear: 1950 },
    amap: { ca: 52000, amapPct: 40, startCash: 9000, fixedAndMsa: 17500, loanAnnuity: 4000, privateDrawMonth: 1500, hoursYear: 1900 },
    invest: { ca: 62000, amapPct: 15, startCash: 5000, fixedAndMsa: 22000, loanAnnuity: 8500, privateDrawMonth: 1600, hoursYear: 2200 },
  };

  host.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      Object.assign(state, p);
      host.querySelectorAll("[data-r]").forEach((inp) => {
        inp.value = String(state[inp.dataset.r]);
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

  update();
}
