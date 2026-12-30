import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const CROPS = {
  tomate: {
    label: "Tomate (godet 7 × 7 ou 9 × 9 cm)",
    germC: "22–25 °C",
    growC: "18–20 °C jour / 14 °C nuit",
    weeks: "6–7 semaines",
    dliMin: 12,
    defaultContainer: "godet7",
  },
  aubergine: {
    label: "Aubergine / Poivron (chaleur élevée)",
    germC: "26–28 °C",
    growC: "20–22 °C jour / 16 °C nuit",
    weeks: "8–9 semaines",
    dliMin: 12,
    defaultContainer: "godet7",
  },
  laitue: {
    label: "Laitue / Chicorée (motte pressée)",
    germC: "16–20 °C (bloque > 25 °C !)",
    growC: "14–18 °C jour / 8–10 °C nuit",
    weeks: "4 semaines",
    dliMin: 10,
    defaultContainer: "motte4",
  },
  chou: {
    label: "Choux / Blettes / Betteraves",
    germC: "18–22 °C",
    growC: "15–18 °C jour / 8–10 °C nuit",
    weeks: "4–5 semaines",
    dliMin: 10,
    defaultContainer: "plaque104",
  },
  courge: {
    label: "Courgette / Melon / Concombre",
    germC: "24–26 °C",
    growC: "18–21 °C jour / 14 °C nuit",
    weeks: "3–4 semaines maximum",
    dliMin: 12,
    defaultContainer: "godet9",
  },
};

const CONTAINERS = {
  motte4: { label: "Mottes pressées 4 × 4 × 4 cm (0 plastique)", ml: 64, perTray: 60 },
  plaque104: { label: "Plaque alvéolée 104 trous", ml: 35, perTray: 104 },
  godet7: { label: "Godets carrés tronconiques 7 × 7 × 8 cm", ml: 270, perTray: 24 },
  godet9: { label: "Godets carrés tronconiques 9 × 9 × 9 cm", ml: 520, perTray: 15 },
};

(function initPepiniereProWidget() {
  const host = document.querySelector('[data-widget="atelier-pepiniere-pro"]');
  if (!host) return;

  let state = {
    crop: "tomate",
    qty: 60,
    container: "godet7",
    ppfd: 220,
    hours: 16,
  };
  let done = isExerciseCompletedLocal("atelier-pepiniere-pro");

  function render() {
    const crop = CROPS[state.crop];
    const cont = CONTAINERS[state.container];
    const safetyQty = Math.ceil(state.qty * 1.15);
    const trays = Math.ceil(safetyQty / cont.perTray);
    const mixLiters = ((safetyQty * cont.ml) / 1000).toFixed(1).replace(".", ",");
    const dli = Number(((state.ppfd * state.hours * 3600) / 1_000_000).toFixed(1));

    let dliStatus = "is-ok";
    let dliMsg = `DLI optimal (${String(dli).replace(".", ",")} mol/m²/j ≥ ${crop.dliMin}) : plants trapus, nœuds serrés et feuillage vert foncé !`;
    if (state.hours > 18) {
      dliStatus = "is-warn";
      dliMsg = `Photopériode trop longue (${state.hours} h) : laissez au moins 6–8 h de nuit noire pour éviter le stress foliaire et la chlorose !`;
    } else if (dli < crop.dliMin) {
      dliStatus = "is-warn";
      dliMsg = `DLI insuffisant (${String(dli).replace(".", ",")} mol/m²/j < ${crop.dliMin}) : risque élevé de filage ! Rapprochez la rampe LED à 15–20 cm (augmente le PPFD) ou passez à 15–16 h/jour.`;
    }

    const badge = host.querySelector("[data-pep-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulation interactive";
    }
    const selCont = host.querySelector('select[data-field="container"]');
    if (selCont && selCont.value !== state.container) selCont.value = state.container;
    const vQty = host.querySelector("[data-v-qty]");
    if (vQty) vQty.textContent = `${state.qty}`;
    const vSafe = host.querySelector("[data-v-safety]");
    if (vSafe) vSafe.textContent = `${safetyQty}`;
    const vPpfd = host.querySelector("[data-v-ppfd]");
    if (vPpfd) vPpfd.textContent = `${state.ppfd} µmol/m²/s`;
    const vHours = host.querySelector("[data-v-hours]");
    if (vHours) vHours.textContent = `${state.hours} h / jour`;

    const kpis = host.querySelector("[data-pep-kpis]");
    if (kpis) {
      kpis.innerHTML = `
        <div class="calc-kpi"><span>Terreau nécessaire</span><strong>${String(mixLiters).replace(".", ",")} L</strong></div>
        <div class="calc-kpi"><span>Plaques / caisses</span><strong>${trays}</strong></div>
        <div class="calc-kpi"><span>Germination (terreau)</span><strong>${escapeHtml(crop.germC)}</strong></div>
        <div class="calc-kpi"><span>Après levée</span><strong>${escapeHtml(crop.growC)}</strong></div>
        <div class="calc-kpi"><span>Durée en pépinière</span><strong>${escapeHtml(crop.weeks)}</strong></div>
        <div class="calc-kpi"><span>DLI calculé</span><strong>${String(dli).replace(".", ",")} mol/m²/j</strong></div>
      `;
    }
    const diag = host.querySelector("[data-pep-diag]");
    if (diag) {
      diag.className = `lab-diagnosis ${dliStatus}`;
      diag.innerHTML = `<p>${escapeHtml(dliMsg)}</p>`;
    }
    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.textContent = done
        ? "✓ Plan de pépinière validé"
        : "Valider ce réglage de pépinière";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calculateur de pépinière professionnelle • Chapitre 19.1</p>
          <h3>Dimensionner vos semis, votre terreau et votre dose de lumière (DLI)</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-pep-badge aria-live="polite">
          ${done ? "✓ Atelier validé" : "Simulation interactive"}
        </span>
      </div>

      <div class="calc-grid">
        <label class="calc-field">
          <span>Espèce à élever</span>
          <select data-field="crop">
            ${Object.entries(CROPS)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${state.crop === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`
              )
              .join("")}
          </select>
        </label>

        <label class="calc-field">
          <span>Contenant choisi</span>
          <select data-field="container">
            ${Object.entries(CONTAINERS)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${state.container === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`
              )
              .join("")}
          </select>
        </label>

        <label class="calc-field">
          <span>Nombre de plants souhaités : <strong data-v-qty>${state.qty}</strong> (+15 % marge = <span data-v-safety></span>)</span>
          <input type="range" min="10" max="250" step="5" value="${state.qty}" data-field="qty" />
        </label>

        <label class="calc-field">
          <span>Intensité LED au niveau des feuilles (PPFD) : <strong data-v-ppfd>${state.ppfd} µmol/m²/s</strong></span>
          <input type="range" min="60" max="360" step="10" value="${state.ppfd}" data-field="ppfd" />
        </label>

        <label class="calc-field">
          <span>Durée d'éclairage quotidien : <strong data-v-hours>${state.hours} h / jour</strong></span>
          <input type="range" min="8" max="22" step="1" value="${state.hours}" data-field="hours" />
        </label>
      </div>

      <div class="calc-kpis" data-pep-kpis></div>
      <div class="lab-diagnosis" data-pep-diag aria-live="polite"></div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-action="validate">
          ${done ? "✓ Plan de pépinière validé" : "Valider ce réglage de pépinière"}
        </button>
      </div>
    `;

    render();

    host.querySelectorAll("[data-field]").forEach((el) => {
      const ev = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(ev, () => {
        const key = el.dataset.field;
        if (key === "crop") {
          state.crop = el.value;
          state.container = CROPS[el.value].defaultContainer;
        } else if (key === "container") {
          state.container = el.value;
        } else {
          state[key] = Number(el.value);
        }
        render();
      });
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      const crop = CROPS[state.crop];
      const dli = Number(((state.ppfd * state.hours * 3600) / 1e6).toFixed(1));
      if (dli >= crop.dliMin && state.hours <= 18) {
        if (!done) {
          done = true;
          recordExerciseComplete("atelier-pepiniere-pro", { dli, crop: state.crop });
        }
        render();
      } else {
        const diag = host.querySelector("[data-pep-diag]");
        if (diag) {
          const minPpfd16 = Math.ceil((crop.dliMin * 1e6) / (16 * 3600) / 10) * 10;
          diag.className = "lab-diagnosis is-warn";
          diag.innerHTML =
            state.hours > 18
              ? `<p>Réduisez la photopériode à 18 h/jour maximum (idéalement 14–16 h/jour) : au-delà, les plants manquent de nuit réparatrice et risquent une chlorose foliaire (désynchronisation circadienne et surcharge en amidon).</p>`
              : `<p>Ajustez d'abord le PPFD (≥ ${minPpfd16} µmol/m²/s pour 16 h/jour) afin d'atteindre un DLI sain d'au moins ${crop.dliMin} mol/m²/j avant de valider !</p>`;
        }
      }
    });
  }

  init();
})();
