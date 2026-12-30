import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-basse-cour"]');

if (host) {
  let state = {
    hens: 4,
    ducks: 0,
    rabbits: 0,
    yardM2: 120,
    hasFence: true,
    hasHolidayRelay: true,
  };
  let done = isExerciseCompletedLocal("atelier-basse-cour");
  let interactions = 0;

  function compute(s) {
    const totalBirds = s.hens + s.ducks;
    const totalAnimals = totalBirds + s.rabbits;
    const eggsYear = s.hens * 185 + s.ducks * 140;
    const manureKgYear = Math.round(s.hens * 38 + s.ducks * 42 + s.rabbits * 45);
    const grainCostYear = Math.round(s.hens * 52 + s.ducks * 58 + s.rabbits * 32);
    const minYardM2 = s.hens * 15 + s.ducks * 35 + s.rabbits * 6;
    const dailyMin =
      totalAnimals === 0
        ? 0
        : Math.round(
            6 +
              (s.hens > 0 ? 5 + s.hens * 0.7 : 0) +
              (s.ducks > 0 ? 8 + s.ducks * 1.2 : 0) +
              (s.rabbits > 0 ? 7 + s.rabbits * 1.5 : 0)
          );

    const alerts = [];
    let verdict = "ok";

    if (totalAnimals === 0) {
      verdict = "warn";
      alerts.push("Ajoutez au moins un type d'animal ci-dessus pour dimensionner votre basse-cour.");
    }
    if (s.hens === 1 || s.ducks === 1) {
      verdict = "warn";
      alerts.push("Poules et canards sont grégaires : accueillez toujours au minimum 2 à 3 individus de la même espèce.");
    }
    if (s.yardM2 < minYardM2 && minYardM2 > 0) {
      verdict = "warn";
      alerts.push(`Parcours trop petit (${s.yardM2} m² contre environ ${minYardM2} m² conseillés) : l'herbe disparaîtra vite, créant boue, odeurs et parasitisme.`);
    }
    if (!s.hasFence && totalBirds > 0) {
      verdict = "warn";
      alerts.push(
        s.hens > 0
          ? "Sans séparation physique (ou tracteur mobile post-récolte), les poules détruiront vos semis et paillis en quelques minutes !"
          : "Sans protection temporaire autour des jeunes semis tendres (laitues, pois), les canards coureurs risquent de les grignoter !"
      );
    }
    if (!s.hasHolidayRelay && totalAnimals > 0) {
      verdict = "warn";
      alerts.push("Astreinte 365 j/an : identifiez un voisin ou proche fiable avant l'arrivée des animaux pour l'eau, la nourriture et la fermeture nocturne.");
    }
    if (s.hens > 0) {
      alerts.push("Poules : mettez toujours à disposition eau fraîche, grit siliceux (pour le gésier) et coquilles broyées (calcium de ponte).");
    }
    if (s.ducks > 0) {
      alerts.push("Canards coureurs : prévoyez un bassin profond de 15–20 cm renouvelé chaque jour sur caillebotis (jamais de mare naturelle à amphibiens !) et une proportion de 1 mâle pour 3 à 5 femelles (ou uniquement des femelles).");
    }
    if (s.rabbits > 0) {
      alerts.push("Lapins : foin sec à volonté et INTERDICTION absolue de tontes de pelouse (fermentation rapide mortelle) ; distinguez crottes sèches pures (directes en surface) et litière urinée (à composter).");
    }

    return { totalBirds, totalAnimals, eggsYear, manureKgYear, grainCostYear, minYardM2, dailyMin, alerts, verdict };
  }

  function render() {
    const r = compute(state);
    const weeklyEggs = Math.round(r.eggsYear / 52);
    const manureNote = r.totalAnimals === 0
      ? "Aucun animal sélectionné"
      : r.totalBirds === 0
        ? "Crottes sèches de lapin utilisables en surface (litière urinée à composter)"
        : state.rabbits > 0
          ? "Fientes & litière urinée à composter 6 mois (crottes sèches de lapin directes)"
          : "Fientes à composter 6 mois avec paille/feuilles";
    const vHens = host.querySelector("[data-v-hens]");
    if (vHens) vHens.textContent = `${state.hens}`;
    const vDucks = host.querySelector("[data-v-ducks]");
    if (vDucks) vDucks.textContent = `${state.ducks}`;
    const vRabbits = host.querySelector("[data-v-rabbits]");
    if (vRabbits) vRabbits.textContent = `${state.rabbits}`;
    const vYard = host.querySelector("[data-v-yardM2]");
    if (vYard) vYard.textContent = `${state.yardM2} m²`;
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
            <span class="calc-kpi-label">Production d'œufs estimée</span>
            <strong class="calc-kpi-val">~${r.eggsYear.toLocaleString("fr-FR")} / an</strong>
            <small>≈ ${weeklyEggs.toLocaleString("fr-FR")} ${weeklyEggs >= 2 ? "œufs" : "œuf"} par semaine (races rustiques)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Fumier &amp; fientes produits</span>
            <strong class="calc-kpi-val">~${r.manureKgYear.toLocaleString("fr-FR")} kg / an</strong>
            <small>${escapeHtml(manureNote)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Budget grain bio &amp; temps</span>
            <strong class="calc-kpi-val">~${r.grainCostYear.toLocaleString("fr-FR")} € / an</strong>
            <small>~${r.dailyMin} min/jour · surface minimale : ${r.minYardM2.toLocaleString("fr-FR")} m²</small>
          </div>
        </div>

        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          ${r.verdict === "ok" ? `<p style="margin:0 0 0.45rem;"><strong>✓ Équilibre cohérent :</strong> parcours suffisant, potager protégé et charge réaliste pour un foyer.</p>` : ""}
          ${r.alerts.length ? `<ul style="margin:0;padding-left:1.2rem;">${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul>` : ""}
        </div>
      `;
    }
    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Projet basse-cour validé" : "Valider mon dimensionnement basse-cour";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur basse-cour • Chapitre 25.2</p>
          <h3>Dimensionneur de basse-cour au potager</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Poules pondeuses (races rustiques) : <strong data-v-hens>${state.hens}</strong></span>
          <input type="range" min="0" max="15" step="1" value="${state.hens}" data-r="hens" />
        </label>
        <label class="lab-field">
          <span>Canards coureurs indiens (anti-limaces) : <strong data-v-ducks>${state.ducks}</strong></span>
          <input type="range" min="0" max="8" step="1" value="${state.ducks}" data-r="ducks" />
        </label>
        <label class="lab-field">
          <span>Lapins fermiers (clapier mobile) : <strong data-v-rabbits>${state.rabbits}</strong></span>
          <input type="range" min="0" max="10" step="1" value="${state.rabbits}" data-r="rabbits" />
        </label>
        <label class="lab-field">
          <span>Surface de parcours herbeux : <strong data-v-yardM2>${state.yardM2} m²</strong></span>
          <input type="range" min="20" max="500" step="10" value="${state.yardM2}" data-r="yardM2" />
        </label>
      </div>

      <div class="lab-checks-row" style="display:flex;flex-wrap:wrap;gap:0.75rem 1.25rem;margin:0.8rem 0 1rem;">
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="hasFence" ${state.hasFence ? "checked" : ""} />
          <span>Potager clôturé (ou tracteur mobile uniquement post-récolte)</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="hasHolidayRelay" ${state.hasHolidayRelay ? "checked" : ""} />
          <span>Relais voisinage prévu pour les week-ends &amp; vacances</span>
        </label>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    render();

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        render();
      });
    });
    host.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.c] = chk.checked;
        interactions += 1;
        render();
      });
    });
    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-basse-cour", { hens: state.hens, ducks: state.ducks, rabbits: state.rabbits, interactions });
        render();
      }
    });
  }

  init();
}
