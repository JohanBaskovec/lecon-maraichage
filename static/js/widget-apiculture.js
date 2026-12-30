import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-apiculture"]');

if (host) {
  let state = {
    hives: 2,
    zone: "rural", // urbain | periurbain | rural
    hasHedge2m: true,
    hasWater: true,
    hasTraining: true,
    hasFlora9m: true,
  };
  let done = isExerciseCompletedLocal("atelier-apiculture");
  let interactions = 0;

  function compute(s) {
    const zoneFactor = s.zone === "urbain" ? 0.85 : s.zone === "periurbain" ? 0.95 : 1.0;
    const honeyPerHive = Math.round((s.hasFlora9m ? 18 : 11) * zoneFactor);
    const honeyKg = s.hives * honeyPerHive;
    // La cire d'opercules représente environ 1,3–1,5 % du poids du miel extrait (~14 g/kg)
    const waxG = Math.round(honeyKg * 14);
    const capex = 320 + s.hives * 240;

    const alerts = [];
    let verdict = "ok";

    if (!s.hasTraining) {
      verdict = "warn";
      alerts.push("Formation indispensable : suivez d'abord 1 saison en rucher-école ou avec un parrain avant d'installer vos premières colonies.");
    }
    if (s.zone === "urbain" && s.hives > 2) {
      verdict = "warn";
      alerts.push("Zone urbaine dense : limiter à 1–2 ruches maximum pour éviter la compétition alimentaire avec les abeilles sauvages solitaires.");
    }
    if (!s.hasHedge2m) {
      verdict = "warn";
      alerts.push("Sans mur, haie ou palissade continue ≥ 2 m de haut séparant les ruches des voisins/voies publiques et dépassant d'au moins 2 m de chaque côté (art. L. 211-7 CRPM), vous devez respecter les distances préfectorales (souvent 10–20 m des propriétés/routes et 50–100 m des écoles/hôpitaux).");
    }
    if (!s.hasWater) {
      verdict = "warn";
      alerts.push("Ajoutez un abreuvoir à galets proche de la ruche dès mars, sinon les abeilles iront boire dans la piscine ou les arrosoirs des voisins.");
    }
    if (!s.hasFlora9m) {
      alerts.push("Plantez une trame mellifère 9 mois (saule, phacélie, bourrache, trèfle, thym, lierre) pour éviter les disettes d'août et soutenir tous les pollinisateurs.");
    }
    alerts.push("Obligatoire dès la 1ʳᵉ ruche : déclaration annuelle NAPI (sept.–déc.) et protocole sanitaire bio contre Varroa destructor.");
    alerts.push("Sécurité alimentaire (ANSES / OMS) : ne JAMAIS donner de miel aux nourrissons de moins d'un an (risque de botulisme infantile).");

    return { honeyKg, waxG, capex, alerts, verdict };
  }

  function update() {
    const r = compute(state);
    const vHives = host.querySelector("[data-v-hives]");
    if (vHives) vHives.textContent = `${state.hives}`;
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur interactif";
    }
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Récolte douce estimée (hausse)</span>
            <strong class="calc-kpi-val">~${r.honeyKg.toLocaleString("fr-FR")} kg de miel / an</strong>
            <small>En laissant les réserves hivernales dans le corps</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Cire d'opercules</span>
            <strong class="calc-kpi-val">~${r.waxG.toLocaleString("fr-FR")} g / an</strong>
            <small>Baume outils bois/acier &amp; mastic de greffage</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Budget matériel de départ</span>
            <strong class="calc-kpi-val">~${r.capex.toLocaleString("fr-FR")} €</strong>
            <small>Ruches, essaims, combinaison, enfumoir (hors extracteur)</small>
          </div>
        </div>

        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Projet apicole évalué" : "Valider mon évaluation apicole";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur apicole • Chapitre 22.4</p>
          <h3>Évaluateur d'implantation apicole &amp; équilibre pollinisateurs</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Nombre de ruches envisagées : <strong data-v-hives>${state.hives}</strong></span>
          <input type="range" min="1" max="8" step="1" value="${state.hives}" data-r="hives" />
        </label>
        <label class="lab-field">
          <span>Environnement du terrain</span>
          <select class="season-select" data-s="zone">
            <option value="rural" ${state.zone === "rural" ? "selected" : ""}>Campagne / bocage / verger-potager</option>
            <option value="periurbain" ${state.zone === "periurbain" ? "selected" : ""}>Bourg / jardin périurbain</option>
            <option value="urbain" ${state.zone === "urbain" ? "selected" : ""}>Centre urbain dense</option>
          </select>
        </label>
      </div>

      <div class="lab-checks-row" style="display:flex;flex-wrap:wrap;gap:0.7rem 1.2rem;margin:0.8rem 0 1rem;">
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.93rem;cursor:pointer;">
          <input type="checkbox" data-c="hasTraining" ${state.hasTraining ? "checked" : ""} />
          <span>Formation en rucher-école ou parrainage</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.93rem;cursor:pointer;">
          <input type="checkbox" data-c="hasHedge2m" ${state.hasHedge2m ? "checked" : ""} />
          <span>Haie ou palissade continue ≥ 2 m</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.93rem;cursor:pointer;">
          <input type="checkbox" data-c="hasWater" ${state.hasWater ? "checked" : ""} />
          <span>Abreuvoir permanent à galets</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.93rem;cursor:pointer;">
          <input type="checkbox" data-c="hasFlora9m" ${state.hasFlora9m ? "checked" : ""} />
          <span>Bande fleurie mellifère 9 mois</span>
        </label>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    update();

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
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
        recordExerciseComplete("atelier-apiculture", { hives: state.hives, zone: state.zone, interactions });
        update();
      }
    });
  }

  init();
}
