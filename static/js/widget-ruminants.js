import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-ruminants"]');

if (host) {
  const SPECIES = {
    chevre: {
      label: "Chèvre laitière (Alpine / Saanen)",
      ugb: 0.15,
      minAreaM2: 1500,
      milkLYear: 650,
      cheeseRatio: 7,
      woolKg: 0,
      hayKgWinter: 350,
      dailyMin: 35,
      treeDanger: true,
    },
    brebis_lait: {
      label: "Brebis laitière (Lacaune / Manech)",
      ugb: 0.15,
      minAreaM2: 1400,
      milkLYear: 220,
      cheeseRatio: 4.5,
      woolKg: 2.2,
      hayKgWinter: 320,
      dailyMin: 30,
      treeDanger: false,
    },
    mouton_laine: {
      label: "Mouton laine & éco-pâturage (Shropshire / Solognot)",
      ugb: 0.15,
      minAreaM2: 1200,
      milkLYear: 0,
      cheeseRatio: 1,
      woolKg: 3.0,
      hayKgWinter: 280,
      dailyMin: 12,
      treeDanger: false,
    },
    vache: {
      label: "Vache laitière rustique (Jersiaise / Bretonne)",
      ugb: 1.0,
      minAreaM2: 12000,
      milkLYear: 3200,
      cheeseRatio: 8.5,
      woolKg: 0,
      hayKgWinter: 3500,
      dailyMin: 75,
      treeDanger: false,
    },
  };

  let state = {
    species: "mouton_laine",
    count: 3,
    pastureM2: 5000,
    rotationalPaddocks: 4,
    treeGuards: true,
  };
  let done = isExerciseCompletedLocal("atelier-ruminants");
  let interactions = 0;

  function compute(s) {
    const sp = SPECIES[s.species];
    const totalUgb = Number((sp.ugb * s.count).toFixed(2));
    const neededM2 = sp.minAreaM2 * s.count;
    const milkYear = sp.milkLYear * s.count;
    const cheeseKg = sp.milkLYear > 0 ? Math.round(milkYear / sp.cheeseRatio) : 0;
    const woolKg = Number((sp.woolKg * s.count).toFixed(1));
    const woolMulchM2 = Math.round(woolKg * 2.5);
    const hayKg = sp.hayKgWinter * s.count;
    const dailyMin = sp.dailyMin + Math.max(0, s.count - 2) * 5;

    const alerts = [];
    let verdict = "ok";
    if (s.count < 2) {
      verdict = "warn";
      alerts.push("Espèce strictement grégaire : ne gardez jamais un ruminant seul (minimum 2 à 3 bêtes pour son bien-être).");
    }
    if (s.pastureM2 < neededM2) {
      verdict = "warn";
      alerts.push(`Surface insuffisante (${s.pastureM2.toLocaleString("fr-FR")} m² vs ${neededM2.toLocaleString("fr-FR")} m² conseillés) : risque fort de surpâturage, parasites et achat massif de foin.`);
    }
    if (s.rotationalPaddocks < 4) {
      verdict = "warn";
      alerts.push("Divisez en au moins 4 paddocks tournants (repos 25–40 j) pour laisser l'herbe repousser et couper le cycle des strongles.");
    }
    if (!s.treeGuards) {
      verdict = "warn";
      alerts.push(
        sp.treeDanger
          ? "Alerte verger : sans corsets grillagés rigides solidement tuteurés, les chèvres écorcent et tuent les jeunes arbres fruitiers !"
          : "Protection des fruitiers : même avec des brebis ou des vaches, protégez impérativement chaque jeune arbre avec un corset grillagé rigide à 3 piquets (frottements, branches basses)."
      );
    }
    if (sp.milkLYear > 0) {
      alerts.push("Production laitière = traite biquotidienne 6–10 mois/an + mise bas annuelle (gestion des chevreaux/agneaux/veaux à anticiper).");
    }
    alerts.push("Déclaration obligatoire dès le 1ᵉʳ animal à l'EDE (bouclage auriculaire + registre d'élevage — voir Ch. 21.6).");

    return { sp, totalUgb, neededM2, milkYear, cheeseKg, woolKg, woolMulchM2, hayKg, dailyMin, alerts, verdict };
  }

  function render() {
    const r = compute(state);
    host.innerHTML = `
      <div class="widget-head">
        <div>
          <h4>Simulateur ruminants : lait, laine & autonomie en herbe (UGB)</h4>
          <p class="muted">Testez la charge animale réelle, le foin d'hiver, la production et l'astreinte quotidienne.</p>
        </div>
        <span class="widget-status ${done ? "is-done" : ""}">${done ? "✓ Atelier validé" : "Simulateur interactif"}</span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Type d'élevage</span>
          <select class="season-select" data-s="species">
            ${Object.entries(SPECIES).map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Nombre d'animaux : <strong>${state.count}</strong></span>
          <input type="range" min="1" max="10" step="1" value="${state.count}" data-r="count" />
        </label>
        <label class="lab-field">
          <span>Surface de prairie : <strong>${state.pastureM2 >= 10000 ? `${(state.pastureM2 / 10000).toFixed(2).replace(".", ",")} ha` : `${state.pastureM2.toLocaleString("fr-FR")} m²`}</strong></span>
          <input type="range" min="1000" max="30000" step="500" value="${state.pastureM2}" data-r="pastureM2" />
        </label>
        <label class="lab-field">
          <span>Nombre de paddocks tournants : <strong>${state.rotationalPaddocks}</strong></span>
          <input type="range" min="1" max="8" step="1" value="${state.rotationalPaddocks}" data-r="rotationalPaddocks" />
        </label>
      </div>

      <div class="lab-checks-row" style="margin:0.75rem 0 1rem;">
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="treeGuards" ${state.treeGuards ? "checked" : ""} />
          <span>Corsets grillagés rigides installés autour de chaque jeune arbre fruitier</span>
        </label>
      </div>

      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Charge (UGB) & foin d'hiver</span>
          <strong class="calc-kpi-val">${r.totalUgb.toLocaleString("fr-FR")} UGB</strong>
          <small>Foin d'hiver : ~${r.hayKg.toLocaleString("fr-FR")} kg/an</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">${r.milkYear > 0 ? "Lait & potentiel fromage" : "Laine brute tondue"}</span>
          <strong class="calc-kpi-val">${r.milkYear > 0 ? `${r.milkYear.toLocaleString("fr-FR")} L / an` : `${r.woolKg.toLocaleString("fr-FR")} kg / an`}</strong>
          <small>${r.milkYear > 0 ? `≈ ${r.cheeseKg.toLocaleString("fr-FR")} kg de fromage fermier` : `Paille ~${r.woolMulchM2.toLocaleString("fr-FR")} m² au potager`}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Astreinte quotidienne</span>
          <strong class="calc-kpi-val">~${r.dailyMin} min / j</strong>
          <small>365 jours par an (eau, clôtures${r.milkYear > 0 ? ", traite" : ""})</small>
        </div>
      </div>

      <div class="lab-result ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;">
        <ul style="margin:0;padding-left:1.2rem;">
          ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
        </ul>
      </div>

      <div class="lab-footer-actions" style="margin-top:0.9rem;display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap;">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate">
          ${done ? "✓ Bilan ruminants validé" : "Valider mon bilan ruminants"}
        </button>
      </div>
    `;

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        render();
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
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
        recordExerciseComplete("atelier-ruminants", { species: state.species, count: state.count, interactions });
        render();
      }
    });
  }

  render();
}
