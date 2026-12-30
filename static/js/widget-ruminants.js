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
      hayKgWinter: 3200,
      dailyMin: 70,
      treeDanger: false,
    },
  };

  let state = {
    species: "mouton_laine",
    count: 3,
    pastureM2: 5000,
    rotationalPaddocks: 8,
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
    const perExtraMin = s.species === "vache" ? 28 : sp.milkLYear > 0 ? 12 : 4;
    const dailyMin = sp.dailyMin + Math.max(0, s.count - 2) * perExtraMin;

    const alerts = [];
    let verdict = "ok";
    if (s.count < 2) {
      verdict = "warn";
      alerts.push("Espèce strictement grégaire : ne gardez jamais un ruminant seul (minimum 2 à 3 bêtes pour son bien-être).");
    }
    if (s.pastureM2 < neededM2) {
      verdict = "warn";
      alerts.push(`Surface insuffisante (${s.pastureM2.toLocaleString("fr-FR")} m² contre ${neededM2.toLocaleString("fr-FR")} m² conseillés) : risque fort de surpâturage, parasites et achat massif de foin.`);
    }
    if (s.rotationalPaddocks < 8) {
      verdict = "warn";
      const minRest = (s.rotationalPaddocks - 1) * 3;
      const maxRest = (s.rotationalPaddocks - 1) * 4;
      const restDetail =
        s.rotationalPaddocks === 1
          ? "avec 1 seul parc en pâturage continu, l'herbe n'a aucun temps de repos au lieu des 25–40 jours souhaités pour sa repousse"
          : `avec ${s.rotationalPaddocks} paddocks et 3–4 jours de séjour, le repos n'est que de ${minRest}–${maxRest} jours au lieu des 25–40 jours souhaités pour la repousse de l'herbe`;
      alerts.push(`Divisez idéalement en 8 à 12 paddocks tournants (${restDetail}) ; pour vraiment couper le cycle des strongles, laissez au moins 6–8 cm d'herbe au départ et combinez avec ≥ 60–90 jours de repos sec en été, une fauche à foin ou une alternance bovins/équidés (ovins et caprins partagent les mêmes strongles).`);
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
    if (s.species === "brebis_lait" || s.species === "mouton_laine") {
      alerts.push("Urgence ovins — CUIVRE LÉTAL : ne donnez jamais de pierre à lécher pour bovins/caprins ni d'herbe sous bouillie bordelaise aux moutons (intoxication mortelle au cuivre).");
    }
    alerts.push("Urgences létales au jardin : évitez trèfle/luzerne jeunes et mouillés (météorisation), pain/grains/fruits tombés en excès (acidose/entérotoxémie) et toute taille d'if, laurier-cerise, rhododendron ou thuya.");
    alerts.push("Déclaration obligatoire dès le 1ᵉʳ animal à l'EDE (bouclage auriculaire + registre d'élevage — voir Ch. 25.10).");

    return { sp, totalUgb, neededM2, milkYear, cheeseKg, woolKg, woolMulchM2, hayKg, dailyMin, alerts, verdict };
  }

  function update() {
    const r = compute(state);
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur interactif";
    }
    const vCount = host.querySelector("[data-v-count]");
    if (vCount) vCount.textContent = `${state.count}`;
    const vPast = host.querySelector("[data-v-pastureM2]");
    if (vPast) {
      vPast.textContent =
        state.pastureM2 >= 10000
          ? `${(state.pastureM2 / 10000).toFixed(2).replace(".", ",")} ha`
          : `${state.pastureM2.toLocaleString("fr-FR")} m²`;
    }
    const vPad = host.querySelector("[data-v-rotationalPaddocks]");
    if (vPad) vPad.textContent = `${state.rotationalPaddocks}`;

    const prodSmall =
      r.milkYear > 0
        ? `≈ ${r.cheeseKg.toLocaleString("fr-FR")} kg de fromage fermier${r.woolKg > 0 ? ` + ${r.woolKg.toLocaleString("fr-FR")} kg de laine` : ""}`
        : `Couvre ~${r.woolMulchM2.toLocaleString("fr-FR")} m² en paillage`;

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Charge (UGB) &amp; foin d'hiver</span>
            <strong class="calc-kpi-val">${r.totalUgb.toLocaleString("fr-FR")} UGB</strong>
            <small>Foin d'hiver : ~${r.hayKg.toLocaleString("fr-FR")} kg/an</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">${r.milkYear > 0 ? "Lait &amp; potentiel fromage" : "Laine brute tondue"}</span>
            <strong class="calc-kpi-val">${r.milkYear > 0 ? `${r.milkYear.toLocaleString("fr-FR")} L / an` : `${r.woolKg.toLocaleString("fr-FR")} kg / an`}</strong>
            <small>${prodSmall}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Astreinte quotidienne</span>
            <strong class="calc-kpi-val">~${r.dailyMin} min / jour</strong>
            <small>365 jours par an (eau, clôtures${r.milkYear > 0 ? ", traite" : ""})</small>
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
      btn.textContent = done ? "✓ Bilan ruminants validé" : "Valider mon bilan ruminants";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur ruminants • Chapitre 25.3</p>
          <h3>Simulateur ruminants : lait, laine &amp; autonomie en herbe (UGB)</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Type d'élevage</span>
          <select class="season-select" data-s="species">
            ${Object.entries(SPECIES).map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Nombre d'animaux : <strong data-v-count>${state.count}</strong></span>
          <input type="range" min="1" max="10" step="1" value="${state.count}" data-r="count" />
        </label>
        <label class="lab-field">
          <span>Surface de prairie : <strong data-v-pastureM2>${state.pastureM2.toLocaleString("fr-FR")} m²</strong></span>
          <input type="range" min="1000" max="30000" step="500" value="${state.pastureM2}" data-r="pastureM2" />
        </label>
        <label class="lab-field">
          <span>Nombre de paddocks tournants : <strong data-v-rotationalPaddocks>${state.rotationalPaddocks}</strong></span>
          <input type="range" min="1" max="12" step="1" value="${state.rotationalPaddocks}" data-r="rotationalPaddocks" />
        </label>
      </div>

      <div class="lab-checks-row" style="margin:0.75rem 0 1rem;">
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="treeGuards" ${state.treeGuards ? "checked" : ""} />
          <span>Corsets grillagés rigides installés autour de chaque jeune arbre fruitier</span>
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
        recordExerciseComplete("atelier-ruminants", { species: state.species, count: state.count, interactions });
        update();
      }
    });
  }

  init();
}
