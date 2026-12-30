import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-traction-animale"]');

if (host) {
  let state = {
    vegAreaM2: 8000,
    pastureM2: 15000,
    experience: "debutant", // debutant | forme | confirme
    wantsDailyCare: true,
  };
  let done = isExerciseCompletedLocal("atelier-traction-animale");
  let interactions = 0;

  function compute(s) {
    let recommendation = "Manuel de précision + assistance batterie";
    let annualCost = 650;
    let manureTons = 0;
    let verdict = "ok";
    const notes = [];

    const contractorCost = Math.round(450 + (s.vegAreaM2 / 10000) * 850);

    if (s.vegAreaM2 < 3000) {
      recommendation = "Outillage manuel + prestataire ponctuel si besoin";
      annualCost = 450;
      notes.push("Sous 3 000 m² cultivés, le temps d'attelage/dételage (40 min) dépasse souvent le temps de travail réel : privilégiez grelinette, houe maraîchère et éventuellement un prestataire 2 fois/an.");
    } else if (!s.wantsDailyCare) {
      recommendation = s.vegAreaM2 >= 10000 ? "Tracteur CTF / CUMA ou prestataire traction animale" : "Porte-outils + batterie (ou prestataire traction animale)";
      annualCost = s.vegAreaM2 >= 10000 ? 4800 : Math.max(1400, contractorCost);
      notes.push("Sans envie durable d'assurer les soins 365 jours/an, ne prenez jamais d'équidé : recourez plutôt à un prestataire local en traction animale.");
    } else if (s.pastureM2 < 8000) {
      verdict = "warn";
      recommendation = "Prestataire traction animale (prairie insuffisante pour détenir un équidé)";
      annualCost = contractorCost;
      notes.push(`Prairie disponible trop réduite (${(s.pastureM2 / 10000).toFixed(2).replace(".", ",")} ha) : un âne + compagnon demande au moins 0,8–1 ha, un cheval + âne 1,5–2 ha et une paire de chevaux de trait 2–3 ha.`);
    } else if (s.vegAreaM2 < 8000) {
      recommendation = "Âne maraîcher (+ compagnon) + porte-outils léger";
      annualCost = 1450;
      manureTons = 4;
      notes.push("Surface cohérente pour un âne ou mulet maraîcher (binage, buttage, transport léger) complété par l'outillage manuel de précision.");
    } else if (s.pastureM2 < 15000) {
      verdict = "warn";
      recommendation = s.vegAreaM2 <= 10000
        ? "Âne maraîcher (+ compagnon) — prairie trop juste pour un cheval"
        : "Prestataire traction animale ou prairie ≥ 1,5 ha (insuffisante pour un cheval)";
      annualCost = s.vegAreaM2 <= 10000 ? 1450 : contractorCost;
      manureTons = s.vegAreaM2 <= 10000 ? 4 : 0;
      notes.push(`Prairie insuffisante (${(s.pastureM2 / 10000).toFixed(2).replace(".", ",")} ha) pour un cheval de trait + compagnon âne (1,5–2 ha ; 2–3 ha pour deux chevaux de trait) : orientez-vous vers un âne maraîcher (≤ 1 ha cultivé) ou un prestataire.`);
    } else {
      recommendation = "Cheval de trait léger (+ compagnon âne ; 2–3 ha pour une paire) + Kassine / porte-outils";
      annualCost = 2900;
      manureTons = 9;
      notes.push("Configuration adaptée à un cheval de trait léger (Comtois, Postier Breton, Cob Normand — ou petit cheval rustique type Fjord/Haflinger/Mérens ~450–550 kg) avec porte-outils sur roues travaillant uniquement dans les passe-pieds (prévoyez 2–3 ha si vous détenez deux chevaux de trait).");
    }

    if (s.experience === "debutant" && (recommendation.includes("Cheval") || recommendation.includes("Âne"))) {
      verdict = "warn";
      notes.push("Formation préalable indispensable : prévoyez 1 à 2 ans d'apprentissage du menage (stages Prommata / CS UCA) et un collier ajusté par un bourrelier.");
    }
    if (manureTons > 0) {
      notes.push(`Bonus sol vivant : ~${manureTons} tonnes/an de fumier pailleux valorisables après compostage (suivi parasitaire par coproscopie pour éviter l'ivermectine).`);
    }

    return { recommendation, annualCost, manureTons, notes, verdict };
  }

  function update() {
    const r = compute(state);
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur interactif";
    }
    const vVeg = host.querySelector("[data-v-vegAreaM2]");
    if (vVeg) {
      vVeg.textContent =
        state.vegAreaM2 >= 10000
          ? `${(state.vegAreaM2 / 10000).toFixed(2).replace(".", ",")} ha`
          : `${state.vegAreaM2.toLocaleString("fr-FR")} m²`;
    }
    const vPast = host.querySelector("[data-v-pastureM2]");
    if (vPast) vPast.textContent = `${(state.pastureM2 / 10000).toFixed(2).replace(".", ",")} ha`;

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Option la plus cohérente</span>
            <strong class="calc-kpi-val" style="font-size:1rem;">${escapeHtml(r.recommendation)}</strong>
            <small>Basé sur surface, prairie et charge 365 jours/an</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Coût annuel estimé</span>
            <strong class="calc-kpi-val">~${r.annualCost.toLocaleString("fr-FR")} € / an</strong>
            <small>Foin, parage/maréchal, vétérinaire, assurance ou matériel</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Fumier pailleux produit</span>
            <strong class="calc-kpi-val">${r.manureTons > 0 ? `~${r.manureTons} t / an` : "0 t (hors prestataire)"}</strong>
            <small>À composter avant épandage sur planches</small>
          </div>
        </div>

        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Comparatif traction validé" : "Valider mon comparatif traction";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Comparateur traction • Chapitre 21.7</p>
          <h3>Comparateur : traction animale, manuel, batterie ou tracteur</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface maraîchère : <strong data-v-vegAreaM2>${state.vegAreaM2.toLocaleString("fr-FR")} m²</strong></span>
          <input type="range" min="500" max="25000" step="500" value="${state.vegAreaM2}" data-r="vegAreaM2" />
        </label>
        <label class="lab-field">
          <span>Prairie dédiée disponible : <strong data-v-pastureM2>${(state.pastureM2 / 10000).toFixed(2).replace(".", ",")} ha</strong></span>
          <input type="range" min="0" max="30000" step="1000" value="${state.pastureM2}" data-r="pastureM2" />
        </label>
        <label class="lab-field">
          <span>Expérience en attelage / menage</span>
          <select class="season-select" data-s="experience">
            <option value="debutant" ${state.experience === "debutant" ? "selected" : ""}>Débutant complet avec les équidés</option>
            <option value="forme" ${state.experience === "forme" ? "selected" : ""}>Formé (stages Prommata / CS UCA)</option>
            <option value="confirme" ${state.experience === "confirme" ? "selected" : ""}>Meneur expérimenté en maraîchage</option>
          </select>
        </label>
      </div>

      <div class="lab-checks-row" style="margin:0.75rem 0 1rem;">
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="wantsDailyCare" ${state.wantsDailyCare ? "checked" : ""} />
          <span>Prêt à assurer soins, eau, foin et surveillance 365 jours/an (avec relais vacances)</span>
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
        const r = compute(state);
        recordExerciseComplete("atelier-traction-animale", { vegAreaM2: state.vegAreaM2, recommendation: r.recommendation, interactions });
        update();
      }
    });
  }

  init();
}
