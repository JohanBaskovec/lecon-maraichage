import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-economie"]');

if (host) {
  let state = {
    openFieldM2: 1800,
    tunnelM2: 400,
    channel: "mixte", // amap | marche | mixte
    strategy: "equilibre", // haute_marge | equilibre | stockage
    weeksWorked: 44,
    yearPhase: "croisiere", // an1 | croisiere
  };
  let done = isExerciseCompletedLocal("atelier-economie");

  const CHANNELS = {
    amap: { label: "AMAP / Paniers abonnés (trésorerie sûre, zéro invendu)", priceMult: 0.94, hoursMult: 0.92 },
    mixte: { label: "Mixte : 60 % Paniers/Ferme + 40 % Marché (recommandé)", priceMult: 1.04, hoursMult: 1.0 },
    marche: { label: "Marchés plein vent (forte marge, logistique plus lourde)", priceMult: 1.12, hoursMult: 1.12 },
  };

  const STRATEGIES = {
    haute_marge: { label: "Haute marge horaire (mesclun, radis, herbes, primeurs, tomates)", caPerM2Open: 16.5, caPerM2Tunnel: 48, hPer100M2: 1.45 },
    equilibre: { label: "Gamme équilibrée 18 espèces (paniers + marché)", caPerM2Open: 13.0, caPerM2Tunnel: 42, hPer100M2: 1.25 },
    stockage: { label: "Gros volumes de stockage (pommes de terre, courges, oignons)", caPerM2Open: 7.5, caPerM2Tunnel: 32, hPer100M2: 0.95 },
  };

  function compute(s) {
    const ch = CHANNELS[s.channel];
    const st = STRATEGIES[s.strategy];
    const phaseFactor = s.yearPhase === "an1" ? 0.62 : 1.0;

    const totalM2 = s.openFieldM2 + s.tunnelM2;
    const rawCa = (s.openFieldM2 * st.caPerM2Open + s.tunnelM2 * st.caPerM2Tunnel) * ch.priceMult * phaseFactor;
    const ca = Math.round(rawCa / 100) * 100;

    // Charges d'exploitation + amortissements (~24 % variables + fixes), puis cotisations MSA (~38 % du bénéfice agricole net = 0,38 / 1,38 ≈ 27,5 % du résultat avant MSA, cotisation minimale ~3 800 €/an hors exonérations début d'activité)
    const fixedCharges = 4200 + Math.round(s.tunnelM2 * 3.5);
    const variableCharges = Math.round(ca * 0.24);
    const opCharges = fixedCharges + variableCharges;
    const grossProfit = ca - opCharges;
    const msa = grossProfit > 0 ? Math.max(3800, Math.round(grossProfit * (0.38 / 1.38))) : 3800;
    const totalCharges = opCharges + msa;
    const netAnnual = ca - totalCharges;
    const netMonthly = Math.round(netAnnual / 12);

    // Le pic estival dépend de la surface et de la gamme (indépendant de la pause hivernale) ; les semaines d'hiver au-delà de 44 ajoutent une charge légère d'entretien/vente.
    const baseWeeklyHours = ((s.openFieldM2 / 100) * st.hPer100M2 + (s.tunnelM2 / 100) * (st.hPer100M2 * 1.6)) * ch.hoursMult + 8;
    const peakSummerHours = Math.round(baseWeeklyHours * 1.24);
    const annualHours = Math.round(baseWeeklyHours * Math.min(44, s.weeksWorked) + Math.max(0, s.weeksWorked - 44) * 18);
    const avgWeeklyHours = Math.round(annualHours / s.weeksWorked);
    const hourlyNet = annualHours > 0 ? Number((netAnnual / annualHours).toFixed(1)) : 0;

    const basketsEq = Math.round(ca / (22 * Math.min(42, s.weeksWorked - 2)));

    let verdict = "ok";
    let msg = `Modèle équilibré et durable : ~${basketsEq} paniers/semaine équivalents, ${netMonthly.toLocaleString("fr-FR")} € nets/mois (après charges, amortissements et MSA) et ${52 - s.weeksWorked} semaines de coupure hivernale !`;
    if (netAnnual <= 0) {
      verdict = "warn";
      msg = `DÉFICIT D'EXPLOITATION (${netMonthly.toLocaleString("fr-FR")} €/mois, soit ${netAnnual.toLocaleString("fr-FR")} €/an après charges et MSA ~${msa.toLocaleString("fr-FR")} €) ! Augmentez la surface sous tunnels, optez pour une gamme à forte marge horaire ou sécurisez une trésorerie/aide au démarrage (ARE, DJA).`;
    } else if (peakSummerHours > 58) {
      verdict = "warn";
      msg = `RISQUE D'ÉPUISEMENT (${peakSummerHours} h/semaine en pic d'été pour 1 personne) ! Réduisez la surface cultivée, embauchez un saisonnier d'été ou basculez vers une gamme à plus haute marge horaire.`;
    } else if (s.weeksWorked >= 50) {
      verdict = "warn";
      msg = `Attention : seulement ${52 - s.weeksWorked} semaine${52 - s.weeksWorked > 1 ? "s" : ""} de pause par an ! Bloquez au moins 4 à 6 semaines sans vente en hiver (Perséphone) pour tenir sur 10 ans.`;
    } else if (netMonthly < 1100) {
      verdict = "warn";
      msg =
        s.yearPhase === "an1"
          ? `Démarrage prudent en année 1 (${netMonthly.toLocaleString("fr-FR")} € nets/mois après MSA) : prévoyez une trésorerie de sécurité ou un complément de revenu le temps d'atteindre le régime de croisière.`
          : `Revenu modeste (${netMonthly.toLocaleString("fr-FR")} € nets/mois en croisière après MSA) : augmentez la part de tunnels froids (très haute valeur au m²) ou orientez la gamme vers les cultures à forte marge horaire (mesclun, primeurs, herbes).`;
    }

    return { totalM2, ca, opCharges, msa, totalCharges, netAnnual, netMonthly, avgWeeklyHours, peakSummerHours, hourlyNet, basketsEq, verdict, msg };
  }

  function render() {
    const r = compute(state);
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur économique • Chapitre 26.3</p>
          <h3>Évaluez la viabilité financière et humaine d'une micro-ferme (1 UTH)</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface plein champ cultivée : <strong data-v-openFieldM2>${state.openFieldM2.toLocaleString("fr-FR")} m²</strong></span>
          <input type="range" min="400" max="3500" step="100" value="${state.openFieldM2}" data-r="openFieldM2" />
        </label>

        <label class="lab-field">
          <span>Surface sous tunnels froids : <strong data-v-tunnelM2>${state.tunnelM2} m²</strong></span>
          <input type="range" min="0" max="700" step="50" value="${state.tunnelM2}" data-r="tunnelM2" />
        </label>

        <label class="lab-field">
          <span>Semaines travaillées / an : <strong data-v-weeksWorked>${state.weeksWorked} semaines</strong> <span data-v-pause>(${52 - state.weeksWorked} semaine${52 - state.weeksWorked > 1 ? "s" : ""} de pause)</span></span>
          <input type="range" min="38" max="51" step="1" value="${state.weeksWorked}" data-r="weeksWorked" />
        </label>

        <label class="lab-field">
          <span>Stratégie culturale</span>
          <select class="season-select" data-s="strategy">
            ${Object.entries(STRATEGIES)
              .map(([k, v]) => `<option value="${k}" ${state.strategy === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>

        <label class="lab-field">
          <span>Circuit de vente</span>
          <select class="season-select" data-s="channel">
            ${Object.entries(CHANNELS)
              .map(([k, v]) => `<option value="${k}" ${state.channel === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>

        <label class="lab-field">
          <span>Horizon du projet</span>
          <select class="season-select" data-s="yearPhase">
            <option value="an1" ${state.yearPhase === "an1" ? "selected" : ""}>Année 1 (démarrage prudent ~62 %)</option>
            <option value="croisiere" ${state.yearPhase === "croisiere" ? "selected" : ""}>Années 3–5 (régime de croisière)</option>
          </select>
        </label>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-validate></button>
      </div>
    `;

    update();

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        update();
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        update();
      });
    });
    host.querySelector("[data-validate]")?.addEventListener("click", async () => {
      if (!done) {
        done = true;
        await recordExerciseComplete("atelier-economie");
        update();
      }
    });
  }

  function update() {
    const r = compute(state);
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Scénario validé" : `${r.netMonthly.toLocaleString("fr-FR")} € nets / mois`;
    }
    const vOpen = host.querySelector("[data-v-openFieldM2]");
    if (vOpen) vOpen.textContent = `${state.openFieldM2.toLocaleString("fr-FR")} m²`;
    const vTun = host.querySelector("[data-v-tunnelM2]");
    if (vTun) vTun.textContent = `${state.tunnelM2} m²`;
    const vWk = host.querySelector("[data-v-weeksWorked]");
    if (vWk) vWk.textContent = `${state.weeksWorked} semaines`;
    const vPause = host.querySelector("[data-v-pause]");
    if (vPause) vPause.textContent = `(${52 - state.weeksWorked} semaine${52 - state.weeksWorked > 1 ? "s" : ""} de pause)`;

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Chiffre d'affaires estimé</span>
            <strong class="calc-kpi-val">${r.ca.toLocaleString("fr-FR")} €</strong>
            <small>~${r.basketsEq} paniers/semaine (${r.totalM2.toLocaleString("fr-FR")} m² utiles)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Revenu net mensuel (après charges &amp; MSA)</span>
            <strong class="calc-kpi-val ${r.netAnnual <= 0 ? "is-danger" : ""}">${r.netMonthly.toLocaleString("fr-FR")} € / mois</strong>
            <small>Charges ${r.opCharges.toLocaleString("fr-FR")} € + MSA ${r.msa.toLocaleString("fr-FR")} €/an (${String(r.hourlyNet).replace(".", ",")} €/h net)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Temps de travail moyen / pic été</span>
            <strong class="calc-kpi-val ${r.peakSummerHours > 58 ? "is-danger" : ""}">${r.avgWeeklyHours} h / ${r.peakSummerHours} h</strong>
            <small>${52 - state.weeksWorked} semaine${52 - state.weeksWorked > 1 ? "s" : ""} de coupure hivernale</small>
          </div>
        </div>

        <div class="lab-feedback ${r.verdict === "ok" ? "is-ok" : "is-warn"}" role="status">
          ${escapeHtml(r.msg)}
        </div>
      `;
    }
    const btn = host.querySelector("[data-validate]");
    if (btn) {
      btn.textContent = done ? "✓ Modèle économique validé" : "Valider ce modèle de micro-ferme";
    }
  }

  render();
}
