import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-electronique-bms"]');

if (host) {
  const SYMPTOMS = {
    dead_power: {
      label: "Appareil 100 % muet (aucun voyant, aucune réaction)",
      steps: [
        "1. Vérifier la prise murale avec une lampe connue bonne ; débrancher physiquement l'appareil.",
        "2. Tester au multimètre (continuité bip / Ω) le cordon secteur en bougeant la zone du presse-étoupe (panne n° 1 sur outils/aspirateurs !).",
        "3. Contrôler le fusible interne (verre/céramique) et l'interrupteur marche/arrêt hors tension.",
        "4. Inspecter visuellement la carte alimentation (après contrôle 0 V aux bornes des gros condensateurs !) : fusible thermique coupé, condensateur bombé ou soudure sèche sur le connecteur d'entrée.",
      ],
      safety: "Ne jamais ouvrir la partie haute tension d'un micro-ondes (2 000 V mortels) ; décharger tout gros condensateur primaire par résistance isolée avant de toucher la carte.",
    },
    motor_sparks: {
      label: "Perceuse / meuleuse / lave-linge : étincelles, perte de couple ou démarrage en tapotant",
      steps: [
        "1. Débrancher du 230 V (ou retirer la batterie) et ouvrir les trappes porte-balais.",
        "2. Sortir les deux charbons (balais graphite) : s'ils mesurent < 5–6 mm, sont fissurés ou coincés par la poussière, remplacer la paire (5–12 €) !",
        "3. Souffler la poussière de graphite et nettoyer délicatement les lames du collecteur cuivre sans rayer.",
        "4. Si les charbons sont bons : tester la continuité de la gâchette/variateur et du câble au presse-étoupe.",
      ],
      safety: "Ne jamais lancer un essai moteur capot ouvert sous 230 V ; remonter entièrement le boîtier avant branchement.",
    },
    no_heat: {
      label: "Bouilloire / cafetière / four / fer : voyant ou ventilateur actif mais ne chauffe plus",
      steps: [
        "1. Débrancher du 230 V et laisser refroidir complètement.",
        "2. Tester la continuité du fusible thermique (cylindre pointu 150–240 °C) et du thermostat Klixon : OL = coupé !",
        "3. Débrancher une cosse de la résistance chauffante et mesurer sa résistance : attendue R ≈ U² / P (ex. ~26 Ω pour 2 000 W sous 230 V). OL = résistance grillée.",
        "4. Vérifier l'isolement résistance ↔ terre (calibre MΩ) : doit afficher OL infini (sinon fuite qui déclenche le différentiel 30 mA).",
      ],
      safety: "Remplacez TOUJOURS un fusible thermique par sertissage à manchon — JAMAIS au fer à souder (350 °C le détruit instantanément !).",
    },
    blinking_psu: {
      label: "Chargeur / TV / carte électronique : clignote, redémarre en boucle ou grésille",
      steps: [
        "1. Débrancher du 230 V, attendre et contrôler au voltmètre DC que le gros condensateur primaire (325 V) est tombé sous 5 V.",
        "2. Examiner chaque condensateur électrolytique du secondaire : dessus métallique bombé ou trace brunâtre = hors service !",
        "3. Examiner les soudures à la loupe autour des transformateurs, régulateurs et connecteurs (soudure sèche en anneau fissuré).",
        "4. Remplacer les condensateurs fatigués par un modèle de même capacité (µF), tension ≥ V, bonne polarité et qualité 105 °C Low ESR.",
      ],
      safety: "Aérer pendant la soudure (340–350 °C sans plomb Sn99Cu1), chauffer pastille + patte simultanément, jamais de flux acide de plomberie !",
    },
  };

  const CHEM = {
    lifepo4: {
      label: "LiFePO₄ (LFP — Solaire, station autonome)",
      vMin: 2.5,
      vLowWarn: 2.9,
      vNom: 3.2,
      vStoreMin: 3.27,
      vStoreMax: 3.30,
      vMax: 3.65,
      defaultS: 4,
      sOptions: [1, 4, 8, 15, 16],
      fireNote: "Chimie intrinsèquement stable (pas d'emballement explosif), 3 000–6 000+ cycles.",
    },
    liion: {
      label: "Li-ion NMC / NCA (Outils, vélo électrique, 18650)",
      vMin: 2.8,
      vLowWarn: 3.2,
      vNom: 3.65,
      vStoreMin: 3.70,
      vStoreMax: 3.82,
      vMax: 4.2,
      defaultS: 10,
      sOptions: [1, 3, 5, 7, 10, 13],
      fireNote: "⚠ Risque d'emballement thermique violent si surchargée, perforée ou gonflée : surveillance impérative à la charge !",
    },
  };

  const state = {
    tab: "bms",
    symptom: "dead_power",
    chem: "lifepo4",
    series: 4,
    packV: 13.1,
    tempC: 15,
  };

  let done = isExerciseCompletedLocal("atelier-electronique-bms");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-electronique-bms", {
        tab: state.tab,
        chem: state.chem,
        series: state.series,
        tempC: state.tempC,
      });
    }
  }

  function estimateSoc(chemKey, vCell) {
    if (chemKey === "lifepo4") {
      if (vCell <= 2.5) return 0;
      if (vCell <= 3.0) return Math.round(((vCell - 2.5) / 0.5) * 10);
      if (vCell <= 3.2) return Math.round(10 + ((vCell - 3.0) / 0.2) * 10);
      if (vCell <= 3.27) return Math.round(20 + ((vCell - 3.2) / 0.07) * 20);
      if (vCell <= 3.30) return Math.round(40 + ((vCell - 3.27) / 0.03) * 20);
      if (vCell <= 3.34) return Math.round(60 + ((vCell - 3.30) / 0.04) * 30);
      if (vCell <= 3.45) return Math.round(90 + ((vCell - 3.34) / 0.11) * 10);
      return 100;
    }
    if (vCell <= 3.0) return 0;
    if (vCell <= 3.5) return Math.round(((vCell - 3.0) / 0.5) * 15);
    if (vCell <= 3.7) return Math.round(15 + ((vCell - 3.5) / 0.2) * 25);
    if (vCell <= 3.82) return Math.round(40 + ((vCell - 3.7) / 0.12) * 20);
    if (vCell <= 4.0) return Math.round(60 + ((vCell - 3.82) / 0.18) * 20);
    if (vCell < 4.2) return Math.round(80 + ((vCell - 4.0) / 0.2) * 20);
    return 100;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Diagnostic & Simulateur BMS";
    }
    const vPack = host.querySelector("[data-v-packV]");
    if (vPack) vPack.textContent = `${state.packV.toFixed(1).replace(".", ",")} V`;
    const vTemp = host.querySelector("[data-v-tempC]");
    if (vTemp) vTemp.textContent = `${state.tempC} °C`;

    const res = host.querySelector("[data-results]");
    if (!res) return;

    if (state.tab === "bms") {
      const ch = CHEM[state.chem];
      const vCell = state.packV / state.series;
      const soc = estimateSoc(state.chem, vCell);

      let status = "ok";
      let bmsState = "Nominal — Charge & décharge autorisées";
      const alerts = [];

      if (vCell > ch.vMax) {
        status = "danger";
        bmsState = "COUPURE SURTENSION (OVP) !";
        alerts.push(`Tension par cellule (${vCell.toFixed(2).replace(".", ",")} V) supérieure au plafond absolu (${String(ch.vMax).replace(".", ",")} V) : chargeur inadapté ou cellule déséquilibrée — arrêtez immédiatement la charge !`);
      } else if (vCell < ch.vMin) {
        status = "danger";
        bmsState = "COUPURE DÉCHARGE PROFONDE (UVP) !";
        alerts.push(`Tension critique (${vCell.toFixed(2).replace(".", ",")} V/cellule < ${String(ch.vMin).replace(".", ",")} V) : dégradation chimique imminente. Si < 2,0 V, ne jamais forcer une charge rapide !`);
      } else if (vCell < ch.vLowWarn) {
        status = "warn";
        bmsState = "Batterie quasi vide — Recharger vite";
        alerts.push("Ne laissez jamais une batterie lithium stockée presque vide : l'autodécharge du BMS la tuerait définitivement.");
      }

      if (state.tempC <= 0) {
        status = status === "danger" ? "danger" : "warn";
        bmsState = status === "danger" ? bmsState : "BLOCAGE CHARGE GEL (≤ 0 °C) !";
        alerts.push(`⚠ ALERTE PLACAGE DU LITHIUM (LITHIUM PLATING, ${state.tempC} °C) : CHARGE STRICTEMENT INTERDITE sous 0 °C ! Déposez la batterie hors gel (> 5 °C) avant toute recharge (décharge modérée seule tolérée).`);
      } else if (state.tempC >= 45) {
        status = status === "danger" ? "danger" : "warn";
        alerts.push(`Température élevée (${state.tempC} °C) : vieillissement accéléré ; laissez refroidir avant charge et vérifiez la coupure thermique du BMS.`);
      }

      const goodStorage = vCell >= ch.vStoreMin && vCell <= ch.vStoreMax && state.tempC >= 10 && state.tempC <= 22;
      const nomPackV = +(ch.vNom * state.series).toFixed(1);
      const fullPackV = +(ch.vMax * state.series).toFixed(1);

      res.innerHTML = `
        <div class="calc-kpi-grid" style="margin-top:0.85rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Tension moyenne / cellule</span>
            <strong class="calc-kpi-val ${status === "danger" ? "is-danger" : ""}">${vCell.toFixed(2).replace(".", ",")} V</strong>
            <small>Plage sûre : ${String(ch.vMin).replace(".", ",")}–${String(ch.vMax).replace(".", ",")} V (pack ${String(nomPackV).replace(".", ",")} V / maximum ${String(fullPackV).replace(".", ",")} V)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">État de charge estimé (SoC)</span>
            <strong class="calc-kpi-val">≈ ${soc} %</strong>
            <small>${goodStorage ? "✓ Zone idéale de stockage longue durée !" : "Stockage idéal : 40–60 % SoC entre 10 et 22 °C"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Statut BMS</span>
            <strong class="calc-kpi-val ${status !== "ok" ? "is-danger" : ""}" style="font-size:1.02rem;">${escapeHtml(bmsState)}</strong>
            <small>Sonde NTC : ${state.tempC} °C</small>
          </div>
        </div>

        <div class="lab-diagnosis ${status === "ok" ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          ${
            alerts.length
              ? alerts.map((a) => `<p style="margin:0 0 0.45rem 0;"><strong>${escapeHtml(a)}</strong></p>`).join("")
              : `<p style="margin:0 0 0.45rem 0;"><strong>✓ Paramètres sains :</strong> tension et température dans la fenêtre nominale du BMS (équilibrage actif en fin de charge vers ${String(fullPackV).replace(".", ",")} V).</p>`
          }
          <p style="margin:0 0 0.4rem 0;"><strong>Stockage longue durée :</strong> viser <strong>40–60 % SoC</strong> (${(ch.vStoreMin * state.series).toFixed(1).replace(".", ",")}–${(ch.vStoreMax * state.series).toFixed(1).replace(".", ",")} V pour ce pack ${state.series}S) au sec à 10–22 °C.</p>
          <p style="margin:0;"><strong>Profil sécurité :</strong> ${escapeHtml(ch.fireNote)}</p>
        </div>
      `;
    } else {
      const sym = SYMPTOMS[state.symptom];
      res.innerHTML = `
        <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.5rem 0;"><strong>Protocole de diagnostic pas à pas (80 % des pannes résolues) :</strong></p>
          ${sym.steps.map((st) => `<p style="margin:0 0 0.35rem 0;">${escapeHtml(st)}</p>`).join("")}
        </div>
        <div class="lab-diagnosis is-warn" style="margin-top:0.7rem;">
          <p style="margin:0;"><strong>⚠ Verrou sécurité :</strong> ${escapeHtml(sym.safety)}</p>
        </div>
      `;
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });

    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;

    if (state.tab === "bms") {
      const ch = CHEM[state.chem];
      const vMinSlider = +(ch.vMin * 0.8 * state.series).toFixed(1);
      const vMaxSlider = +(ch.vMax * 1.1 * state.series).toFixed(1);
      if (state.packV < vMinSlider) state.packV = vMinSlider;
      if (state.packV > vMaxSlider) state.packV = vMaxSlider;

      ctrl.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Chimie de batterie</span>
            <select class="season-select" data-s="chem">
              ${Object.entries(CHEM)
                .map(([k, v]) => `<option value="${k}" ${state.chem === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Configuration série (nS)</span>
            <select class="season-select" data-s="series">
              ${ch.sOptions
                .map((s) => `<option value="${s}" ${state.series === s ? "selected" : ""}>${s}S (nominal ${(s * ch.vNom).toFixed(1).replace(".", ",")} V · maximum ${(s * ch.vMax).toFixed(1).replace(".", ",")} V)</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Tension pack mesurée : <strong data-v-packV>${state.packV.toFixed(1).replace(".", ",")} V</strong></span>
            <input type="range" min="${vMinSlider}" max="${vMaxSlider}" step="0.1" value="${state.packV}" data-r="packV" />
          </label>
          <label class="lab-field">
            <span>Température des cellules : <strong data-v-tempC>${state.tempC} °C</strong></span>
            <input type="range" min="-15" max="55" step="1" value="${state.tempC}" data-r="tempC" />
          </label>
        </div>
      `;

      ctrl.querySelectorAll("[data-s]").forEach((sel) => {
        sel.addEventListener("change", () => {
          if (sel.dataset.s === "chem") {
            state.chem = sel.value;
            const nextC = CHEM[state.chem];
            state.series = nextC.defaultS;
            state.packV = +(((nextC.vStoreMin + nextC.vStoreMax) / 2) * state.series).toFixed(1);
          } else if (sel.dataset.s === "series") {
            state.series = Number(sel.value);
            const curC = CHEM[state.chem];
            state.packV = +(((curC.vStoreMin + curC.vStoreMax) / 2) * state.series).toFixed(1);
          }
          markInteracted();
          renderControls();
        });
      });

      ctrl.querySelectorAll("[data-r]").forEach((inp) => {
        inp.addEventListener("input", () => {
          state[inp.dataset.r] = Number(inp.value);
          markInteracted();
          updateResults();
        });
      });
    } else {
      ctrl.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Symptôme observé sur votre appareil en panne</span>
            <select class="season-select" data-s="symptom">
              ${Object.entries(SYMPTOMS)
                .map(([k, v]) => `<option value="${k}" ${state.symptom === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
        </div>
      `;

      ctrl.querySelectorAll("[data-s]").forEach((sel) => {
        sel.addEventListener("change", () => {
          state.symptom = sel.value;
          markInteracted();
          updateResults();
        });
      });
    }

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Électronique &amp; Batteries • Chapitre 34.2</p>
        <h3>Arbre de diagnostic de panne &amp; simulateur sécurité/stockage batteries Li-ion / LiFePO₄</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="choice-pills" style="margin-bottom:0.85rem;">
      <button type="button" class="pill-btn is-active" data-tab="bms">Simulateur Batteries Li-ion / LiFePO₄ &amp; BMS</button>
      <button type="button" class="pill-btn" data-tab="diag">Arbre de diagnostic de panne d'appareil</button>
    </div>
    <div data-controls></div>
    <div data-results></div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      markInteracted();
      renderControls();
    });
  });

  renderControls();
}
