import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-energie-cuisson"]');

if (host) {
  const WOODS = {
    dur: { label: "Feuillus durs (charme, chêne, hêtre, frêne)", kgPerStereDry: 510, kwhPerStereDry: 2100 },
    mi_dur: { label: "Feuillus tendres / mi-durs (bouleau, châtaignier)", kgPerStereDry: 420, kwhPerStereDry: 1700 },
    resineux: { label: "Résineux secs (épicéa, pin, sapin)", kgPerStereDry: 380, kwhPerStereDry: 1550 },
  };

  const DISHES = {
    legumineuses: { label: "Légumineuses trempées (pois chiches / haricots)", classicMin: 90, boilMin: 12, boxMin: 150, savePct: 68 },
    ragout: { label: "Ragoût / pot-au-feu / ratatouille", classicMin: 120, boilMin: 15, boxMin: 180, savePct: 65 },
    riz: { label: "Riz complet ou céréales", classicMin: 35, boilMin: 6, boxMin: 45, savePct: 58 },
    soupe: { label: "Soupe de légumes d'hiver", classicMin: 45, boilMin: 8, boxMin: 60, savePct: 60 },
  };

  let state = {
    tab: "bois", // bois | cuisson | solaire
    // Bois
    woodType: "dur",
    moisturePct: 18,
    woodKg: 20,
    // Cuisson & Zeer pot
    dish: "legumineuses",
    insulCm: 12,
    fillFull: true,
    airRhPct: 35,
    airTempC: 32,
    // Solaire 12 V
    ledHours: 4,
    phoneCharges: 2,
    pumpMin: 30,
    fridgeHours: 0,
    autonomyDays: 2,
    batteryType: "lifepo4", // lifepo4 | agm
    controller: "mppt", // mppt | pwm
    sunHoursEq: 3.5,
  };

  let done = isExerciseCompletedLocal("atelier-energie-cuisson");
  let interactions = 0;

  function computeWood(s) {
    const w = WOODS[s.woodType];
    const m = s.moisturePct / 100;
    // Formule EN ISO 18125 sur masse brute : PCI_brut = PCI_0 * (1 - H) - L_vap(25 °C) * H
    // PCI_0 ≈ 5,0 kWh/kg (bois anhydre), L_vap(25 °C) = 2 442 kJ/kg = 0,678 kWh/kg
    const pci = Math.max(0.5, 5.0 * (1 - m) - 0.678 * m);
    const pciRefDry = 5.0 * 0.82 - 0.678 * 0.18; // ~3,98 kWh/kg à 18 % H
    const waterKg = Number((s.woodKg * m).toFixed(1));
    const vapLossKwh = Number((waterKg * 0.678).toFixed(1));
    const usefulKwh = Number((s.woodKg * pci).toFixed(1));
    const ratioPct = Math.round((pci / pciRefDry) * 100);

    const alerts = [];
    let verdict = "ok";
    if (s.moisturePct > 20) {
      verdict = "warn";
      alerts.push(`Bois trop humide (H = ${s.moisturePct} % sur brut) : ${waterKg.toLocaleString("fr-FR")} kg d'eau partent en vapeur en gaspillant ${vapLossKwh.toLocaleString("fr-FR")} kWh (~2 442 kJ/kg d'eau à 25 °C) !`);
      alerts.push("Risque majeur de combustion incomplète, particules fines (PM₂,₅) et dépôts de bistre/créosote dans le conduit (feu de cheminée).");
      alerts.push("Séchage requis : fendre dès l'abattage, stocker 18–24 mois sur palettes ventilées, couvert sur le dessus uniquement.");
    } else {
      alerts.push(`Bois sec optimal (H = ${s.moisturePct} % < 20 % sur brut) : PCI ≈ ${pci.toFixed(2).replace(".", ",")} kWh/kg, combustion propre à haut rendement.`);
      alerts.push(`Repère essence : ${w.label} ≈ ${w.kwhPerStereDry.toLocaleString("fr-FR")} kWh par stère sec.`);
      alerts.push("Conseil pratique : allumez par le haut (top-down) pour réduire de 50 à 80 % les fumées au démarrage.");
    }
    return { pci, waterKg, vapLossKwh, usefulKwh, ratioPct, alerts, verdict };
  }

  function computeCooking(s) {
    const d = DISHES[s.dish];
    const insulFactor = s.insulCm >= 12 ? 1.0 : s.insulCm >= 10 ? 0.92 : 0.72;
    const effectiveSavePct = Math.round(d.savePct * insulFactor);
    const endTempC = Math.round(96 - (d.boxMin / 60) * (s.insulCm >= 12 ? 4.5 : s.insulCm >= 10 ? 6.5 : 13) - (s.fillFull ? 0 : 12));

    // Physique du Zeer pot : température de bulbe humide Tw via formule psychrométrique de Stull (2011)
    const T = s.airTempC;
    const RH = s.airRhPct;
    const tw =
      T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) +
      Math.atan(T + RH) -
      Math.atan(RH - 1.676331) +
      0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) -
      4.686035;
    const wetBulbDepression = Math.max(0, T - tw);
    // Efficacité évaporative réaliste (~68 % de l'écart T − Tw à l'ombre ventilée), bornée par le plancher thermodynamique Tw
    const zeerDropC = Number((wetBulbDepression * 0.68).toFixed(1));
    const zeerInsideC = Number(Math.max(tw, T - zeerDropC).toFixed(1));

    const alerts = [];
    let verdict = "ok";
    if (s.insulCm < 10) {
      verdict = "warn";
      alerts.push(`Isolation trop fine (${s.insulCm} cm) : prévoyez 10 à 15 cm de laine, foin tassé ou liège sur les 6 faces pour maintenir 80–95 °C.`);
    }
    if (endTempC < 63) {
      verdict = "warn";
      alerts.push(`Alerte sécurité alimentaire : température finale estimée ≈ ${endTempC} °C (< +63 °C) ! Ne laissez jamais un plat descendre sous +63 °C pendant plusieurs heures (zone de danger ANSES +4 à +63 °C : spores de Clostridium perfringens et Bacillus cereus). Augmentez l'isolation (≥ 10–12 cm) et remplissez la marmite au moins aux 2/3.`);
    } else if (!s.fillFull) {
      verdict = "warn";
      alerts.push(`Inertie thermique réduite (marmite remplie < 2/3, fin estimée ≈ ${endTempC} °C) : le volume d'air refroidit le plat plus vite et réduit la marge de sécurité au-dessus du seuil ANSES (+63 °C) si vous prolongez l'attente ou ouvrez le couvercle. Remplissez idéalement la marmite aux 2/3 ou utilisez une marmite plus petite.`);
    } else {
      alerts.push(`Cuisson sûre : la marmite reste autour de ${endTempC}–95 °C (hors zone de danger +4 à +63 °C) avec ${effectiveSavePct} % d'énergie économisée.`);
    }

    if (s.airRhPct > 70) {
      verdict = "warn";
      alerts.push(`Zeer pot inefficace à ${s.airRhPct} % HR (gain de seulement −${zeerDropC.toFixed(1).replace(".", ",")} °C, plancher bulbe humide ${tw.toFixed(1).replace(".", ",")} °C) : l'air est trop humide pour évaporer l'eau ! En climat humide, préférez un caveau enterré.`);
    } else if (s.airRhPct <= 40) {
      alerts.push(`Zeer pot très efficace à ${s.airRhPct} % HR : par air sec et ventilé à l'ombre, l'évaporation abaisse la température à ~${zeerInsideC.toFixed(1).replace(".", ",")} °C (−${zeerDropC.toFixed(1).replace(".", ",")} °C ; limite physique bulbe humide : ${tw.toFixed(1).replace(".", ",")} °C).`);
    } else {
      alerts.push(`Zeer pot modéré à ${s.airRhPct} % HR : gain estimé de −${zeerDropC.toFixed(1).replace(".", ",")} °C (~${zeerInsideC.toFixed(1).replace(".", ",")} °C ; placez-le impérativement à l'ombre dans un courant d'air).`);
    }

    return { d, effectiveSavePct, endTempC, zeerDropC, zeerInsideC, alerts, verdict };
  }

  function computeSolar(s) {
    // Loads in Wh/day
    const ledWh = s.ledHours * 10; // 10 W LED
    const phoneWh = s.phoneCharges * 18; // ~18 Wh per full phone charge with converter losses
    const pumpWh = (s.pumpMin / 60) * 30; // 30 W 12 V pump
    const fridgeWh = s.fridgeHours * 22; // average duty-cycle draw ~22 W for small 12 V compressor cooler
    const dailyWh = Math.round(ledWh + phoneWh + pumpWh + fridgeWh);

    const dod = s.batteryType === "lifepo4" ? 0.8 : 0.5;
    const effSys = 0.85;
    const totalWhAutonomy = dailyWh * s.autonomyDays;
    const battAh = Math.max(10, Math.ceil(totalWhAutonomy / (12 * dod * effSys)));

    // Panel sizing: MPPT ~0.82 real factor vs PWM ~0.65
    const ctrlFactor = s.controller === "mppt" ? 0.82 : 0.65;
    const panelWc = Math.max(20, Math.ceil((dailyWh / (s.sunHoursEq * ctrlFactor)) / 10) * 10);

    // Peak current estimate for main fuse near battery (+): max of active discharge loads and PV charge current
    const peakLoadW =
      (s.ledHours > 0 ? 10 : 0) +
      (s.phoneCharges > 0 ? 18 : 0) +
      (s.pumpMin > 0 ? 30 : 0) +
      (s.fridgeHours > 0 ? 45 : 0);
    const peakLoadA = peakLoadW / 12;
    const peakChargeA = panelWc / 12;
    const peakA = Math.max(peakLoadA, peakChargeA);
    const fuseA = Math.max(15, Math.ceil((peakA * 1.35) / 5) * 5);

    const alerts = [];
    let verdict = "ok";
    alerts.push(`Calculs de base : P = U × I, E = ${dailyWh} Wh/j → en 12 V avec ${s.autonomyDays} j d'autonomie (${s.batteryType === "lifepo4" ? "LiFePO₄ 80 % DoD, 3 000+ cycles" : "Plomb AGM/Gel 50 % DoD maximum, 400–800 cycles"}), il faut ~${battAh} Ah (panneau calibré sur ${s.sunHoursEq.toFixed(1).replace(".", ",")} h équivalent plein soleil/j).`);
    if (s.controller === "pwm" && panelWc > 100) {
      verdict = "warn";
      alerts.push(`Panneau de ${panelWc} Wc avec régulateur PWM : vous perdez 15 à 30 % de production ! Passez en régulateur MPPT au-dessus de 100 Wc.`);
    }
    if (s.batteryType === "agm" && dailyWh > 250) {
      alerts.push("Conseil longévité : avec cette consommation, une batterie LiFePO₄ (80 % DoD) évite de surdimensionner le poids du plomb et dure 4 à 6× plus longtemps.");
    }
    alerts.push(`SÉCURITÉ INCENDIE OBLIGATOIRE : posez un fusible de ~${fuseA} A à moins de 15 cm de la borne (+) de la batterie (calibré sur le maximum entre charges actives et courant de charge PV), avec câbles de section adaptée, et branchez toujours la batterie AVANT le panneau solaire.`);
    if (s.batteryType === "lifepo4") {
      alerts.push("Attention hiver (LiFePO₄) : ne rechargez jamais une batterie LiFePO₄ sous 0 °C (placage irréversible du lithium — choisissez un BMS à coupure basse température ou une batterie auto-chauffante).");
    }

    return { dailyWh, battAh, panelWc, fuseA, alerts, verdict };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur interactif";
    }

    host.querySelectorAll("[data-tab-btn]").forEach((b) => {
      const active = b.dataset.tabBtn === state.tab;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });

    ["bois", "cuisson", "solaire"].forEach((k) => {
      const p = host.querySelector(`[data-panel="${k}"]`);
      if (p) p.hidden = state.tab !== k;
    });

    const setTxt = (sel, txt) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setTxt("[data-v-moisturePct]", `H = ${state.moisturePct} %`);
    setTxt("[data-v-woodKg]", `${state.woodKg} kg`);
    setTxt("[data-v-insulCm]", `${state.insulCm} cm`);
    setTxt("[data-v-airRhPct]", `${state.airRhPct} % HR`);
    setTxt("[data-v-airTempC]", `${state.airTempC} °C`);
    setTxt("[data-v-ledHours]", `${state.ledHours} h/j`);
    setTxt("[data-v-phoneCharges]", `${state.phoneCharges} /j`);
    setTxt("[data-v-pumpMin]", `${state.pumpMin} min/j`);
    setTxt("[data-v-fridgeHours]", `${state.fridgeHours} h/j`);
    setTxt("[data-v-autonomyDays]", `${state.autonomyDays} j`);

    const out = host.querySelector("[data-output]");
    if (out) {
      if (state.tab === "bois") {
        const r = computeWood(state);
        out.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi">
              <span class="calc-kpi-label">Pouvoir calorifique (PCI)</span>
              <strong class="calc-kpi-val">${r.pci.toFixed(2).replace(".", ",")} kWh/kg</strong>
              <small>${r.ratioPct} % d'un bois sec à H = 18 %</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Énergie utile du lot (${state.woodKg} kg)</span>
              <strong class="calc-kpi-val">${r.usefulKwh.toLocaleString("fr-FR")} kWh</strong>
              <small>Eau évaporée : ${r.waterKg.toLocaleString("fr-FR")} kg</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Chaleur perdue en vapeur</span>
              <strong class="calc-kpi-val">−${r.vapLossKwh.toLocaleString("fr-FR")} kWh</strong>
              <small>Chaleur latente (25 °C) : 2 442 kJ/kg d'eau</small>
            </div>
          </div>
          <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
            <ul style="margin:0;padding-left:1.2rem;">
              ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
            </ul>
          </div>
        `;
      } else if (state.tab === "cuisson") {
        const r = computeCooking(state);
        out.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi">
              <span class="calc-kpi-label">Économie marmite norvégienne</span>
              <strong class="calc-kpi-val">−${r.effectiveSavePct} % d'énergie</strong>
              <small>${r.d.boilMin} min sur feu + ${r.d.boxMin} min en caisse isolée</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Température fin de cuisson</span>
              <strong class="calc-kpi-val">~${r.endTempC} °C</strong>
              <small>${r.endTempC < 63 ? "Sous le seuil sûr (+63 °C) !" : !state.fillFull ? "Marge réduite (< 2/3 rempli)" : "Sûr (≥ +63 °C)"}</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Zeer pot à ${state.airRhPct} % HR</span>
              <strong class="calc-kpi-val">−${r.zeerDropC.toFixed(1).replace(".", ",")} °C (~${r.zeerInsideC.toFixed(1).replace(".", ",")} °C)</strong>
              <small>${state.airRhPct <= 40 ? "Air sec : efficace" : state.airRhPct > 70 ? "Air humide : quasi nul !" : "Efficacité moyenne"}</small>
            </div>
          </div>
          <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
            <ul style="margin:0;padding-left:1.2rem;">
              ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
            </ul>
          </div>
        `;
      } else {
        const r = computeSolar(state);
        out.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi">
              <span class="calc-kpi-label">Besoin journalier (E = P × h)</span>
              <strong class="calc-kpi-val">${r.dailyWh.toLocaleString("fr-FR")} Wh / j</strong>
              <small>Autonomie visée : ${state.autonomyDays} jour(s)</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Batterie 12 V minimale</span>
              <strong class="calc-kpi-val">${r.battAh.toLocaleString("fr-FR")} Ah (12 V)</strong>
              <small>${state.batteryType === "lifepo4" ? "LiFePO₄ (80 % DoD)" : "Plomb AGM/Gel (50 % DoD)"}</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Panneau solaire &amp; fusible</span>
              <strong class="calc-kpi-val">${r.panelWc} Wc • Fusible ${r.fuseA} A</strong>
              <small>Régulateur ${state.controller.toUpperCase()} • Fusible &lt; 15 cm du (+)</small>
            </div>
          </div>
          <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
            <ul style="margin:0;padding-left:1.2rem;">
              ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
            </ul>
          </div>
        `;
      }
    }

    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Calculateur Énergie sobre validé" : "Valider mon bilan Énergie sobre";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calculateur sobriété énergétique • Chapitre 26.2</p>
          <h3>Calculateur Énergie sobre : bois sec ou vert, marmite norvégienne &amp; kit solaire 12 V</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-tabs" role="tablist" aria-label="Onglets du calculateur énergie sobre" style="margin-bottom:0.9rem;">
        <button type="button" class="pill-btn is-active" role="tab" aria-selected="true" data-tab-btn="bois">1. Bois sec ou bois vert</button>
        <button type="button" class="pill-btn" role="tab" aria-selected="false" data-tab-btn="cuisson">2. Marmite norvégienne &amp; Zeer pot</button>
        <button type="button" class="pill-btn" role="tab" aria-selected="false" data-tab-btn="solaire">3. Kit solaire 12 V</button>
      </div>

      <div data-panel="bois">
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Essence de bois</span>
            <select class="season-select" data-s="woodType">
              ${Object.entries(WOODS).map(([k, v]) => `<option value="${k}" ${state.woodType === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Humidité sur masse brute : <strong data-v-moisturePct>H = ${state.moisturePct} %</strong></span>
            <input type="range" min="12" max="55" step="1" value="${state.moisturePct}" data-r="moisturePct" />
          </label>
          <label class="lab-field">
            <span>Masse de bois brûlée : <strong data-v-woodKg>${state.woodKg} kg</strong></span>
            <input type="range" min="5" max="100" step="5" value="${state.woodKg}" data-r="woodKg" />
          </label>
        </div>
      </div>

      <div data-panel="cuisson" hidden>
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Plat en marmite norvégienne</span>
            <select class="season-select" data-s="dish">
              ${Object.entries(DISHES).map(([k, v]) => `<option value="${k}" ${state.dish === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Épaisseur isolant (6 faces) : <strong data-v-insulCm>${state.insulCm} cm</strong></span>
            <input type="range" min="4" max="18" step="2" value="${state.insulCm}" data-r="insulCm" />
          </label>
          <label class="lab-field">
            <span>Zeer pot — Humidité de l'air : <strong data-v-airRhPct>${state.airRhPct} % HR</strong></span>
            <input type="range" min="20" max="90" step="5" value="${state.airRhPct}" data-r="airRhPct" />
          </label>
          <label class="lab-field">
            <span>Zeer pot — Température extérieure : <strong data-v-airTempC>${state.airTempC} °C</strong></span>
            <input type="range" min="20" max="42" step="1" value="${state.airTempC}" data-r="airTempC" />
          </label>
        </div>
        <div class="lab-checks-row" style="margin:0.75rem 0 0.9rem;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
            <input type="checkbox" data-c="fillFull" ${state.fillFull ? "checked" : ""} />
            <span>Marmite remplie au moins aux 2/3 et jamais ouverte pendant la cuisson (inertie thermique)</span>
          </label>
        </div>
      </div>

      <div data-panel="solaire" hidden>
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Éclairage LED 10 W : <strong data-v-ledHours>${state.ledHours} h/j</strong></span>
            <input type="range" min="0" max="10" step="1" value="${state.ledHours}" data-r="ledHours" />
          </label>
          <label class="lab-field">
            <span>Recharges téléphone (18 Wh) : <strong data-v-phoneCharges>${state.phoneCharges} /j</strong></span>
            <input type="range" min="0" max="6" step="1" value="${state.phoneCharges}" data-r="phoneCharges" />
          </label>
          <label class="lab-field">
            <span>Petite pompe / ventilateur 30 W : <strong data-v-pumpMin>${state.pumpMin} min/j</strong></span>
            <input type="range" min="0" max="180" step="15" value="${state.pumpMin}" data-r="pumpMin" />
          </label>
          <label class="lab-field">
            <span>Glacière compression 12 V : <strong data-v-fridgeHours>${state.fridgeHours} h/j</strong></span>
            <input type="range" min="0" max="24" step="4" value="${state.fridgeHours}" data-r="fridgeHours" />
          </label>
          <label class="lab-field">
            <span>Jours d'autonomie sans soleil : <strong data-v-autonomyDays>${state.autonomyDays} j</strong></span>
            <input type="range" min="1" max="4" step="1" value="${state.autonomyDays}" data-r="autonomyDays" />
          </label>
          <label class="lab-field">
            <span>Technologie batterie 12 V</span>
            <select class="season-select" data-s="batteryType">
              <option value="lifepo4" ${state.batteryType === "lifepo4" ? "selected" : ""}>LiFePO₄ (80 % DoD, 3 000+ cycles)</option>
              <option value="agm" ${state.batteryType === "agm" ? "selected" : ""}>Plomb-acide AGM / Gel (50 % DoD maximum)</option>
            </select>
          </label>
          <label class="lab-field">
            <span>Régulateur solaire</span>
            <select class="season-select" data-s="controller">
              <option value="mppt" ${state.controller === "mppt" ? "selected" : ""}>MPPT (+15 à +30 % de rendement)</option>
              <option value="pwm" ${state.controller === "pwm" ? "selected" : ""}>PWM (économique ≤ 100 Wc)</option>
            </select>
          </label>
        </div>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    update();

    host.querySelectorAll("[data-tab-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.tabBtn;
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.c] = chk.checked;
        interactions += 1;
        update();
      });
    });
    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-energie-cuisson", {
          moisturePct: state.moisturePct,
          batteryType: state.batteryType,
          interactions,
        });
        update();
      }
    });
  }

  init();
}
