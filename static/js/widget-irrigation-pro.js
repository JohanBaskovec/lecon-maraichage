import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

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
    ttape20: { label: "Gaine T-Tape 20 cm (5 L/h/m · 0,8–1 bar)", lhPerM: 5.0, isSprinkler: false, pressure: "0,8 à 1,0 bar (régulateur obligatoire)" },
    ttape30: { label: "Gaine T-Tape 30 cm (3,3 L/h/m · 0,8–1 bar)", lhPerM: 3.3, isSprinkler: false, pressure: "0,8 à 1,0 bar (régulateur obligatoire)" },
    microasp: { label: "Micro-asperseurs semis (12 mm/h · 2–2,5 bars)", mmPerH: 12.0, isSprinkler: true, pressure: "2,0 à 2,5 bars (sans réducteur 1 bar)" },
  };

  function compute(s) {
    const m = MODES[s.mode];
    const bedAreaM2 = s.bedLengthM * 0.8;
    const totalAreaM2 = bedAreaM2 * s.bedsOnZone;
    const mulchFactor = s.mulched && !m.isSprinkler ? 0.68 : 1.0;
    const targetMm = Number((s.etpMmDay * s.daysBetween * mulchFactor).toFixed(1));

    let mmPerHour;
    let zoneFlowLh;
    if (m.isSprinkler) {
      mmPerHour = m.mmPerH;
      zoneFlowLh = Math.round(totalAreaM2 * mmPerHour);
    } else {
      const lhPerLinearM = m.lhPerM * s.linesPerBed;
      mmPerHour = Number((lhPerLinearM / 0.8).toFixed(1));
      zoneFlowLh = Math.round(lhPerLinearM * s.bedLengthM * s.bedsOnZone);
    }

    const minutes = Math.max(1, Math.round((targetMm / mmPerHour) * 60));
    const totalLiters = Math.round(totalAreaM2 * targetMm);
    const usableFlow = Math.round(s.sourceFlowLh * 0.85);
    const flowOk = zoneFlowLh <= usableFlow;
    const maxBedsSafe = Math.max(1, Math.floor((usableFlow * s.bedsOnZone) / Math.max(1, zoneFlowLh)));

    return { m, totalAreaM2: Number(totalAreaM2.toFixed(1)), targetMm, mmPerHour, zoneFlowLh, minutes, totalLiters, usableFlow, flowOk, maxBedsSafe };
  }

  function render() {
    const r = compute(state);
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calculateur hydraulique • Chapitre 16.2</p>
          <h3>Calibrez votre secteur d'irrigation &amp; sa durée exacte en minutes</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Réseau calibré" : `${r.minutes} min / cycle`}
        </span>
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

        ${
          !r.m.isSprinkler
            ? `
          <label class="lab-field">
            <span>Lignes par planche de 80 cm : <strong>${state.linesPerBed} ligne${state.linesPerBed > 1 ? "s" : ""}</strong></span>
            <input type="range" min="1" max="4" step="1" value="${state.linesPerBed}" data-r="linesPerBed" />
          </label>`
            : ""
        }

        <label class="lab-field">
          <span>Longueur d'une planche : <strong>${state.bedLengthM} m</strong></span>
          <input type="range" min="5" max="30" step="5" value="${state.bedLengthM}" data-r="bedLengthM" />
        </label>

        <label class="lab-field">
          <span>Planches ouvertes sur cette vanne : <strong>${state.bedsOnZone} planche${state.bedsOnZone > 1 ? "s" : ""}</strong></span>
          <input type="range" min="1" max="12" step="1" value="${state.bedsOnZone}" data-r="bedsOnZone" />
        </label>

        <label class="lab-field">
          <span>Débit mesuré à votre source : <strong>${state.sourceFlowLh} L/h</strong></span>
          <input type="range" min="600" max="4000" step="200" value="${state.sourceFlowLh}" data-r="sourceFlowLh" />
        </label>

        <label class="lab-field">
          <span>Climat / ETP du moment : <strong>${state.etpMmDay} mm/jour</strong></span>
          <input type="range" min="2" max="7" step="1" value="${state.etpMmDay}" data-r="etpMmDay" />
        </label>

        <label class="lab-field">
          <span>Intervalle entre 2 arrosages : <strong>${state.daysBetween === 1 ? "tous les jours" : `tous les ${state.daysBetween} jours`}</strong></span>
          <input type="range" min="1" max="4" step="1" value="${state.daysBetween}" data-r="daysBetween" />
        </label>

        ${
          !r.m.isSprinkler
            ? `
          <label class="lab-field lab-checkbox-field">
            <input type="checkbox" ${state.mulched ? "checked" : ""} data-b="mulched" />
            <span>Planches paillées (8–10 cm : −32 % d'évaporation)</span>
          </label>`
            : ""
        }
      </div>

      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Durée d'ouverture de la vanne</span>
          <strong class="calc-kpi-val">${r.minutes} min</strong>
          <small>Pour apporter ${String(r.targetMm).replace(".", ",")} mm (${r.totalLiters} L au total)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Pluviométrie du réseau</span>
          <strong class="calc-kpi-val">${String(r.mmPerHour).replace(".", ",")} mm/h</strong>
          <small>Sur ${String(r.totalAreaM2).replace(".", ",")} m² cultivés</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Débit instantané appelé</span>
          <strong class="calc-kpi-val ${r.flowOk ? "" : "is-danger"}">${r.zoneFlowLh} L/h</strong>
          <small>Capacité utile : ${r.usableFlow} L/h (${r.flowOk ? "OK" : "Surcharge !"})</small>
        </div>
      </div>

      <div class="lab-feedback ${r.flowOk ? "is-ok" : "is-warn"}" role="status">
        <strong>Pression conseillée :</strong> ${escapeHtml(r.m.pressure)} + filtre à disques/tamis 130 µm.<br />
        ${
          r.flowOk
            ? `<strong>Hydraulique conforme :</strong> votre source (${state.sourceFlowLh} L/h) alimente aisément ${state.bedsOnZone > 1 ? `ces ${state.bedsOnZone} planches simultanément` : "cette planche"} avec une pression uniforme.`
            : `<strong>Alerte zonage :</strong> ce secteur appelle ${r.zoneFlowLh} L/h alors que votre source n'assure que ${r.usableFlow} L/h utiles ! Divisez en deux vannes (maximum ${r.maxBedsSafe} planche${r.maxBedsSafe > 1 ? "s" : ""} simultanée${r.maxBedsSafe > 1 ? "s" : ""}).`
        }
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-validate ${r.flowOk ? "" : "disabled"}>
          ${done ? "✓ Calcul hydraulique validé" : r.flowOk ? "Valider ce dimensionnement hydraulique" : "Corrigez le zonage avant de valider"}
        </button>
      </div>
    `;

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        render();
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        render();
      });
    });
    host.querySelectorAll("[data-b]").forEach((cb) => {
      cb.addEventListener("change", () => {
        state[cb.dataset.b] = cb.checked;
        render();
      });
    });
    host.querySelector("[data-validate]")?.addEventListener("click", async () => {
      if (!r.flowOk) return;
      done = true;
      await recordExerciseComplete("atelier-irrigation-pro");
      render();
    });
  }

  render();
}
