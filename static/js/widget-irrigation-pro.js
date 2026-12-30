import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { computeIrrigationMinutes } from "./agronomy-math.js";

const host = document.querySelector('[data-widget="atelier-irrigation-pro"]');

if (host) {
  let state = {
    mode: "ttape20", // ttape20 | ttape30 | microasp
    linesPerBed: 3,
    bedLengthM: 15,
    bedsOnZone: 4,
    etpMmDay: 5,
    daysBetween: 2,
    mulched: true,
    sourceFlowLh: 1800,
  };
  let done = isExerciseCompletedLocal("atelier-irrigation-pro");

  const MODES = {
    ttape20: { label: "Gaine T-Tape 20 cm (5 L/h/m · 0,55–0,8 bar)", lhPerM: 5.0, isSprinkler: false, pressure: "0,55 à 0,8 bar (maximum 1,0 bar, régulateur obligatoire)" },
    ttape30: { label: "Gaine T-Tape 30 cm (3,3 L/h/m · 0,55–0,8 bar)", lhPerM: 3.3, isSprinkler: false, pressure: "0,55 à 0,8 bar (maximum 1,0 bar, régulateur obligatoire)" },
    microasp: { label: "Micro-asperseurs semis (12 mm/h · 2–2,5 bars)", mmPerH: 12.0, isSprinkler: true, pressure: "2,0 à 2,5 bars (sans réducteur 1 bar)" },
  };

  function compute(s) {
    const m = MODES[s.mode];
    const calc = computeIrrigationMinutes({
      isSprinkler: m.isSprinkler,
      lhPerM: m.lhPerM || 5.0,
      sprinklerMmPerH: m.mmPerH || 12.0,
      linesPerBed: s.linesPerBed,
      bedLengthM: s.bedLengthM,
      bedsOnZone: s.bedsOnZone,
      etpMmDay: s.etpMmDay,
      daysBetween: s.daysBetween,
      mulched: s.mulched,
      sourceFlowLh: s.sourceFlowLh,
    });

    const usableFlow = calc.usableFlowLh;
    const maxBedsSafe = Math.floor((usableFlow * s.bedsOnZone) / Math.max(1, calc.zoneFlowLh));
    const valvesNeeded = maxBedsSafe > 0 ? Math.ceil(s.bedsOnZone / maxBedsSafe) : 0;

    return { m, ...calc, usableFlow, maxBedsSafe, valvesNeeded };
  }

  function update() {
    const r = compute(state);
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Réseau calibré" : `${r.minutes} min / cycle`;
    }
    const setV = (k, t) => {
      const el = host.querySelector(`[data-v-${k}]`);
      if (el) el.textContent = t;
    };
    setV("linesPerBed", `${state.linesPerBed} ligne${state.linesPerBed > 1 ? "s" : ""}`);
    setV("bedLengthM", `${state.bedLengthM} m`);
    setV("bedsOnZone", `${state.bedsOnZone} planche${state.bedsOnZone > 1 ? "s" : ""}`);
    setV("sourceFlowLh", `${state.sourceFlowLh.toLocaleString("fr-FR")} L/h`);
    setV("etpMmDay", `${state.etpMmDay} mm/jour`);
    setV("daysBetween", state.daysBetween === 1 ? "tous les jours" : `tous les ${state.daysBetween} jours`);

    host.querySelectorAll("[data-drip-only]").forEach((el) => {
      el.hidden = Boolean(r.m.isSprinkler);
    });

    const overloadAdvice =
      r.maxBedsSafe < 1
        ? "Même 1 seule planche dépasse votre débit utile : réduisez le nombre de lignes ou la longueur de planche, ou passez en gaine 30 cm (3,3 L/h/m)."
        : `Divisez en ${r.valvesNeeded} vannes (maximum ${r.maxBedsSafe} planche${r.maxBedsSafe > 1 ? "s" : ""} simultanée${r.maxBedsSafe > 1 ? "s" : ""}).`;

    const out = host.querySelector("[data-output]");
    if (out) {
      const effPct = Math.round(r.efficiency * 100);
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Durée d'ouverture de la vanne</span>
            <strong class="calc-kpi-val">${r.minutes} min</strong>
            <small>Dose brute ${String(r.targetMm).replace(".", ",")} mm (efficience ${effPct} % · ${r.totalLiters.toLocaleString("fr-FR")} L)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Pluviométrie du réseau</span>
            <strong class="calc-kpi-val">${String(r.mmPerHour).replace(".", ",")} mm/h</strong>
            <small>${
              r.m.isSprinkler
                ? `Sur ${String(r.wettedAreaM2).replace(".", ",")} m² mouillés (planches + passe-pieds 0,4 m · ${String(r.totalAreaM2).replace(".", ",")} m² cultivés)`
                : `Sur ${String(r.totalAreaM2).replace(".", ",")} m² cultivés`
            }</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Débit instantané appelé</span>
            <strong class="calc-kpi-val ${r.flowOk ? "" : "is-danger"}">${r.zoneFlowLh.toLocaleString("fr-FR")} L/h</strong>
            <small>Capacité utile : ${r.usableFlow.toLocaleString("fr-FR")} L/h (${r.flowOk ? "conforme" : "Surcharge !"})</small>
          </div>
        </div>

        <div class="lab-feedback ${r.flowOk ? "is-ok" : "is-warn"}" role="status">
          <strong>Pression conseillée :</strong> ${escapeHtml(r.m.pressure)} + filtre à disques/tamis 130 µm.<br />
          ${
            r.flowOk
              ? `<strong>Hydraulique conforme :</strong> votre source (${state.sourceFlowLh.toLocaleString("fr-FR")} L/h) alimente aisément ${state.bedsOnZone > 1 ? `ces ${state.bedsOnZone} planches simultanément` : "cette planche"} avec une pression uniforme.`
              : `<strong>Alerte zonage :</strong> ce secteur appelle ${r.zoneFlowLh.toLocaleString("fr-FR")} L/h alors que votre source n'assure que ${r.usableFlow.toLocaleString("fr-FR")} L/h utiles ! ${overloadAdvice}`
          }<br />
          <small>Calcul basé sur un couvert développé (Kc = 1,0) et une efficience d'apport de ${effPct} %${r.m.isSprinkler ? " ; pour des semis en levée sous micro-aspersion, retenez plutôt Kc ≈ 0,5 (durée réduite de moitié, apports plus fréquents)" : ""}.</small>
        </div>
      `;
    }
    const btn = host.querySelector("[data-validate]");
    if (btn) {
      btn.disabled = !r.flowOk;
      btn.textContent = done
        ? "✓ Calcul hydraulique validé"
        : r.flowOk
          ? "Valider ce dimensionnement hydraulique"
          : "Corrigez le zonage avant de valider";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calculateur hydraulique • Chapitre 24.4</p>
          <h3>Calibrez votre secteur d'irrigation &amp; sa durée exacte en minutes</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Type d'émetteur sur ce secteur</span>
          <select class="season-select" data-s="mode">
            ${Object.entries(MODES)
              .map(([k, v]) => `<option value="${k}" ${state.mode === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>

        <label class="lab-field" data-drip-only>
          <span>Lignes par planche de 80 cm : <strong data-v-linesPerBed>${state.linesPerBed} lignes</strong></span>
          <input type="range" min="1" max="4" step="1" value="${state.linesPerBed}" data-r="linesPerBed" />
        </label>

        <label class="lab-field">
          <span>Longueur d'une planche : <strong data-v-bedLengthM>${state.bedLengthM} m</strong></span>
          <input type="range" min="5" max="30" step="5" value="${state.bedLengthM}" data-r="bedLengthM" />
        </label>

        <label class="lab-field">
          <span>Planches ouvertes sur cette vanne : <strong data-v-bedsOnZone>${state.bedsOnZone} planches</strong></span>
          <input type="range" min="1" max="12" step="1" value="${state.bedsOnZone}" data-r="bedsOnZone" />
        </label>

        <label class="lab-field">
          <span>Débit disponible à pression de service : <strong data-v-sourceFlowLh>${state.sourceFlowLh.toLocaleString("fr-FR")} L/h</strong></span>
          <input type="range" min="600" max="4000" step="200" value="${state.sourceFlowLh}" data-r="sourceFlowLh" />
        </label>

        <label class="lab-field">
          <span>Climat / ETP du moment : <strong data-v-etpMmDay>${state.etpMmDay} mm/jour</strong></span>
          <input type="range" min="2" max="7" step="1" value="${state.etpMmDay}" data-r="etpMmDay" />
        </label>

        <label class="lab-field">
          <span>Intervalle entre 2 arrosages : <strong data-v-daysBetween>tous les ${state.daysBetween} jours</strong></span>
          <input type="range" min="1" max="4" step="1" value="${state.daysBetween}" data-r="daysBetween" />
        </label>

        <label class="lab-field lab-checkbox-field" data-drip-only>
          <input type="checkbox" ${state.mulched ? "checked" : ""} data-b="mulched" />
          <span>Planches paillées (8–10 cm : −20 % d'ETc sous couvert développé)</span>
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
    host.querySelectorAll("[data-b]").forEach((cb) => {
      cb.addEventListener("change", () => {
        state[cb.dataset.b] = cb.checked;
        update();
      });
    });
    host.querySelector("[data-validate]")?.addEventListener("click", async () => {
      const r = compute(state);
      if (!r.flowOk) return;
      if (!done) {
        done = true;
        await recordExerciseComplete("atelier-irrigation-pro");
        update();
      }
    });
  }

  init();
}
