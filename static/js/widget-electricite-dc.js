import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-electricite-dc"]');

if (host) {
  const STANDARD_SECTIONS = [
    { mm2: 1.5, maxA: 16 },
    { mm2: 2.5, maxA: 20 },
    { mm2: 4, maxA: 28 },
    { mm2: 6, maxA: 36 },
    { mm2: 10, maxA: 55 },
    { mm2: 16, maxA: 75 },
    { mm2: 25, maxA: 105 },
    { mm2: 35, maxA: 135 },
    { mm2: 50, maxA: 170 },
    { mm2: 70, maxA: 215 },
    { mm2: 95, maxA: 260 },
    { mm2: 120, maxA: 305 },
  ];

  const FUSE_CALIBERS = [10, 16, 20, 25, 32, 40, 50, 60, 80, 100, 125, 150, 200, 250, 300];

  const VOLTAGES = [
    { v: 12, label: "12 V DC (van / cabanon)" },
    { v: 24, label: "24 V DC (atelier solaire)" },
    { v: 48, label: "48 V DC (maison autonome)" },
    { v: 230, label: "230 V AC (secteur NF C 15-100)" },
  ];

  const state = {
    voltage: 12,
    powerW: 600,
    lengthM: 5,
    maxDropPct: 3,
  };

  let done = isExerciseCompletedLocal("atelier-electricite-dc");
  let interactions = 0;

  function fmt(n, digits = 1) {
    return n.toFixed(digits).replace(".", ",");
  }

  function compute() {
    const rho = 0.018; // Cuivre Ω·mm²/m
    const I = state.powerW / state.voltage;
    const isAC = state.voltage === 230;
    const maxDeltaU = (state.maxDropPct / 100) * state.voltage;
    const rawS = (2 * rho * state.lengthM * I) / maxDeltaU;

    // Select smallest standard section satisfying voltage drop, safe ampacity, AND admitting a standard fuse <= maxA
    const minByAmpacity = isAC && I > 16 ? 2.5 : 1.5;
    let chosen = STANDARD_SECTIONS.find(
      (s) =>
        s.mm2 >= rawS &&
        s.maxA >= I * 1.15 &&
        s.mm2 >= minByAmpacity &&
        FUSE_CALIBERS.some((c) => c >= I * 1.15 && c <= s.maxA)
    );
    const extremeLoad = !chosen;
    if (!chosen) chosen = STANDARD_SECTIONS[STANDARD_SECTIONS.length - 1];

    const realDeltaU = (2 * rho * state.lengthM * I) / chosen.mm2;
    const realDropPct = (realDeltaU / state.voltage) * 100;
    const powerLossW = realDeltaU * I;

    // Recommended fuse/breaker: >= 1.2 * I (or >= 1.15 * I) and STRICTLY <= chosen.maxA
    let protectionA =
      FUSE_CALIBERS.find((c) => c >= I * 1.2 && c <= chosen.maxA) ||
      FUSE_CALIBERS.find((c) => c >= I * 1.15 && c <= chosen.maxA) ||
      chosen.maxA;
    if (isAC) {
      if (chosen.mm2 === 1.5) protectionA = Math.min(protectionA, 16);
      else if (chosen.mm2 === 2.5) protectionA = Math.min(protectionA, 20);
      else if (chosen.mm2 === 6) protectionA = Math.min(protectionA, 32);
    }

    const alerts = [];
    let isWarn = false;

    if (extremeLoad) {
      isWarn = true;
      alerts.push(
        `ALERTE INCENDIE / SURINTENSITÉ : ${fmt(I, 1)} A en ${state.voltage} V dépasse la capacité d'un câble courant (il faudrait ${fmt(rawS, 0)} mm² !). Passez impérativement en 24 V, 48 V ou 230 V, ou raccourcissez la distance !`
      );
    } else if (!isAC && I >= 60) {
      isWarn = true;
      alerts.push(
        `Fort courant continu (${fmt(I, 1)} A) : risque majeur d'échauffement sur bornes mal serties ! Utilisez des cosses cuivre serties à la pince hexagonale, un fusible ANL / MEGA ${protectionA} A à moins de 15 cm du (+) batterie et envisagez du 24 V ou 48 V.`
      );
    } else if (isAC) {
      alerts.push(
        `Circuit 230 V AC : disjoncteur divisionnaire ${protectionA} A sur câble ${chosen.mm2.toString().replace(".", ",")} mm² cuivre + interrupteur différentiel 30 mA en tête (type A pour lave-linge, plaques ou onduleur) et terre ≤ 100 Ω.`
      );
    } else {
      alerts.push(
        `Circuit ${state.voltage} V DC sain : câble cuivre multibrin ${chosen.mm2.toString().replace(".", ",")} mm² protégé par un fusible DC ${protectionA} A (ATO/MIDI/ANL) à moins de 15 cm de la borne (+) batterie + coupe-circuit DC.`
      );
    }

    if (realDropPct > state.maxDropPct) {
      isWarn = true;
      alerts.push(
        `Chute de tension réelle de ${fmt(realDropPct, 1)} % (${fmt(realDeltaU, 2)} V perdus, soit ${fmt(powerLossW, 0)} W dissipés en chaleur dans le câble !) — au-dessus de votre cible de ${state.maxDropPct} %.`
      );
    } else {
      alerts.push(
        `Chute de tension maîtrisée : ${fmt(realDropPct, 2)} % (${fmt(realDeltaU, 2)} V, pertes ≈ ${fmt(powerLossW, 1)} W sur ${state.lengthM * 2} m aller-retour).`
      );
    }

    alerts.push(
      `Rappel vital : coupez l'alimentation et effectuez une VAT (Vérification d'Absence de Tension) avant toute manipulation ; n'utilisez jamais le mode continuité (Ω) sous tension.`
    );

    return { I, rawS, chosen, realDeltaU, realDropPct, protectionA, isAC, isWarn, alerts };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur AC/DC";
    }
    const vP = host.querySelector("[data-v-power]");
    if (vP) vP.textContent = `${state.powerW} W`;
    const vL = host.querySelector("[data-v-length]");
    if (vL) vL.textContent = `${state.lengthM} m (aller simple)`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Intensité (I = P / U)</span>
            <strong class="calc-kpi-val ${!r.isAC && r.I >= 60 ? "is-danger" : ""}">${fmt(r.I, 1)} A</strong>
            <small>Sous ${state.voltage} V ${r.isAC ? "AC" : "DC"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Section cuivre minimale</span>
            <strong class="calc-kpi-val">${r.chosen.mm2.toString().replace(".", ",")} mm²</strong>
            <small>Calcul brut : ${fmt(r.rawS, 1)} mm² (ΔU ≤ ${state.maxDropPct} %)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">${r.isAC ? "Disjoncteur maximal" : "Fusible DC (+)"}</span>
            <strong class="calc-kpi-val">${r.protectionA} A</strong>
            <small>Chute réelle : ${fmt(r.realDropPct, 2)} %</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.isWarn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-electricite-dc", {
        voltage: state.voltage,
        powerW: state.powerW,
        lengthM: state.lengthM,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Électricité pratique • Chapitre 30.1</p>
        <h3>Calculateur AC / DC : intensité, section de câble cuivre &amp; protection</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Tension du circuit</span>
        <select class="season-select" data-s="voltage">
          ${VOLTAGES.map((item) => `<option value="${item.v}" ${state.voltage === item.v ? "selected" : ""}>${escapeHtml(item.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Puissance de l'appareil : <strong data-v-power></strong></span>
        <input type="range" min="50" max="3600" step="50" value="${state.powerW}" data-r="powerW" />
      </label>
      <label class="lab-field">
        <span>Distance batterie/tableau → appareil : <strong data-v-length></strong></span>
        <input type="range" min="1" max="30" step="1" value="${state.lengthM}" data-r="lengthM" />
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = Number(sel.value);
      markInteracted();
      update();
    });
  });
  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });

  update();
}
