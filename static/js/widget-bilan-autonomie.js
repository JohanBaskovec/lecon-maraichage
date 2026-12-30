import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-bilan-autonomie"]');

if (host) {
  const PRACTICES = [
    {
      id: "potager",
      label: "Potager sol vivant (4 planches paillées) & outils",
      hours: 2.5,
      year: 1,
      leverage: "high",
      minSpace: 0,
      needs365: false,
      poolFactor: 0.9,
      step: "4 planches permanentes paillées + affûtage/huilage des 6 outils",
    },
    {
      id: "eau_cuisine",
      label: "Eau de pluie, pain au levain & marmite norvégienne",
      hours: 1.5,
      year: 1,
      leverage: "high",
      minSpace: 0,
      needs365: false,
      poolFactor: 0.85,
      step: "Cuve eau de pluie + filtration, pain au levain hebdomadaire & marmite norvégienne",
    },
    {
      id: "conserves",
      label: "Lactofermentation, conserves sûres (pH 4,6) & séchoir",
      hours: 1.5,
      year: 2,
      leverage: "high",
      minSpace: 0,
      needs365: false,
      poolFactor: 0.75,
      step: "Lactofermentation, conserves maîtrisant pH 4,6 (autoclave partagé) & séchoir solaire",
    },
    {
      id: "savon_cueillette",
      label: "Savon à froid, lessive cendre & 10 plantes sauvages sûres",
      hours: 1.0,
      year: 2,
      leverage: "high",
      minSpace: 0,
      needs365: false,
      poolFactor: 0.85,
      step: "Lot annuel de savon à froid (NaOH dans l'eau), lessive cendre & 10 plantes sûres",
    },
    {
      id: "bois_vannerie",
      label: "Bois sec (< 20 % humidité), plessis & manches d'outils",
      hours: 1.5,
      year: 2,
      leverage: "high",
      minSpace: 1,
      needs365: false,
      poolFactor: 0.75,
      step: "Stock bois sec 18–24 mois (< 20 % d'humidité), vannerie simple & manches en frêne",
    },
    {
      id: "vivaces_solaire",
      label: "Verger-potager, graines reproductibles & petit kit 12 V",
      hours: 1.5,
      year: 3,
      leverage: "high",
      minSpace: 1,
      needs365: false,
      poolFactor: 0.85,
      step: "Petits fruits/vivaces, graines reproductibles, petit solaire 12 V & four partagé",
    },
    {
      id: "petit_elevage",
      label: "Petit élevage choisi (3–6 poules ou 1–2 ruches)",
      hours: 2.0,
      year: 3,
      leverage: "medium",
      minSpace: 1,
      needs365: true,
      poolFactor: 0.85,
      step: "Basse-cour familiale ou 1–2 ruches (déclarations mairie/NAPI + relais vacances)",
    },
    {
      id: "autarcie_lourde",
      label: "Vache laitière seule, forge lourde & filage intégral",
      hours: 18.0,
      year: 3,
      leverage: "low",
      minSpace: 3,
      needs365: true,
      poolFactor: 0.65,
      step: "À éviter en solitaire : mutualiser avec des éleveurs/artisans locaux (ou acheter le lait cru au voisin !)",
    },
  ];

  const SPACES = {
    0: "Balcon ou petit jardin (< 100 m²)",
    1: "Jardin familial (100 à 600 m²)",
    2: "Grand terrain rural (600 à 3 000 m²)",
    3: "Micro-ferme / prairie (> 3 000 m²)",
  };

  let state = {
    weeklyBudget: 6, // hours/week
    spaceLevel: 1,
    presence: "relais", // absent | relais | permanent
    pooling: true,
    selected: {
      potager: true,
      eau_cuisine: true,
      conserves: true,
      savon_cueillette: true,
      bois_vannerie: false,
      vivaces_solaire: true,
      petit_elevage: false,
      autarcie_lourde: false,
    },
  };

  let done = isExerciseCompletedLocal("atelier-bilan-autonomie");
  let interactions = 0;

  function compute(s) {
    const chosen = PRACTICES.filter((p) => s.selected[p.id]);
    let rawHours = 0;
    let effectiveHours = 0;
    let highCount = 0;
    const roadmap = { 1: [], 2: [], 3: [] };
    const warnings = [];
    const tips = [];

    chosen.forEach((p) => {
      rawHours += p.hours;
      effectiveHours += s.pooling ? p.hours * p.poolFactor : p.hours;
      if (p.leverage === "high") highCount += 1;
      roadmap[p.year].push(p.step);

      if (s.spaceLevel < p.minSpace) {
        warnings.push(`Surface trop réduite pour « ${p.label} » (${SPACES[s.spaceLevel]}) : privilégiez la mutualisation ou un producteur local.`);
      }
      if (p.needs365 && s.presence === "absent") {
        warnings.push(`Présence incompatible pour « ${p.label} » : un élevage impose une astreinte 365 j/an (ne prenez pas d'animaux sans présence continue ou voisin formé).`);
      }
      if (p.id === "autarcie_lourde") {
        warnings.push("Piège de l'autarcie solitaire : une vache laitière seule (1–1,5 ha + 2 traites/jour), la forge lourde ou le filage intégral explosent votre budget temps (> 15–20 h/semaine à eux seuls). Mieux vaut acheter le lait cru à un voisin éleveur et pratiquer ces arts en atelier collectif !");
      }
    });

    const savedHours = Math.max(0, rawHours - effectiveHours);
    const loadRatio = s.weeklyBudget > 0 ? effectiveHours / s.weeklyBudget : 2;

    if (chosen.length === 0) {
      warnings.push("Cochez au moins deux piliers ci-dessus pour bâtir votre feuille de route sur 3 ans.");
    } else if (loadRatio > 1.15) {
      warnings.push(`Surcharge hebdomadaire (${effectiveHours.toFixed(1).replace(".", ",")} h/semaine estimées contre ${s.weeklyBudget} h disponibles) : étalez davantage vos chantiers ou décochez un poste lourd pour éviter l'épuisement !`);
    }

    if (s.pooling) {
      tips.push(`Entraide & mutualisation activées : partager four à pain, autoclave, pressoir, broyeur et surplus économise environ ${savedHours.toFixed(1).replace(".", ",")} h/semaine et divise l'investissement matériel.`);
    } else {
      tips.push("Activer un petit cercle d'entraide local (4–5 voisins, CUMA ou atelier partagé) réduit la charge et sécurise vos remplacements de vacances.");
    }

    if (s.selected.conserves) {
      tips.push("Ligne rouge sécurité conserves : au-dessus de pH 4,6 (légumes non acides, viandes), autoclave 116–121 °C obligatoire contre le botulisme.");
    }
    if (s.selected.savon_cueillette) {
      tips.push("Lignes rouges savon & cueillette : toujours verser la soude NaOH dans l'eau froide (gants/lunettes) ; cuire ≥ 60–70 °C les baies basses en zone d'échinococcose et zéro doute botanique.");
    }
    if (s.selected.bois_vannerie) {
      tips.push("Ligne rouge chauffage bois : bois < 20 % d'humidité, ramonage réglementaire, arrivée d'air neuf et détecteur de monoxyde de carbone (CO) obligatoire.");
    }

    let profileLabel = "Socle à construire";
    if (chosen.length > 0) {
      if (loadRatio > 1.15 || s.selected.autarcie_lourde) {
        profileLabel = "Risque d'épuisement autarcique";
      } else if (highCount >= 4 && s.pooling) {
        profileLabel = "Autonomie choisie & reliée (idéal)";
      } else if (highCount >= 3) {
        profileLabel = "Autonomie réaliste bien calibrée";
      } else {
        profileLabel = "Socle vital progressif";
      }
    }

    const verdict = warnings.length > 0 ? "warn" : "ok";
    return {
      chosen,
      effectiveHours,
      savedHours,
      loadRatio,
      highCount,
      profileLabel,
      roadmap,
      warnings,
      tips,
      verdict,
    };
  }

  function update() {
    const r = compute(state);

    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Plan 3 ans validé" : "Planificateur 3 ans";
    }

    const vBudget = host.querySelector("[data-v-weeklyBudget]");
    if (vBudget) vBudget.textContent = `${state.weeklyBudget} h / semaine`;

    const poolBtn = host.querySelector('[data-action="toggle-pooling"]');
    if (poolBtn) {
      poolBtn.classList.toggle("is-active", state.pooling);
      poolBtn.textContent = state.pooling
        ? "✓ Entraide & mutualisation locale activées (four partagé, autoclave, échanges)"
        : "Activer l'entraide & la mutualisation locale (recommandé)";
    }

    const out = host.querySelector("[data-output]");
    if (out) {
      const overloadClass = r.loadRatio > 1.15 ? "is-danger" : "";
      const renderYear = (yr, title, items) => `
        <div style="padding:0.7rem 0.85rem;border-radius:var(--radius-md);background:var(--paper);border:1px solid var(--rule);">
          <strong style="display:block;margin-bottom:0.35rem;color:var(--forest-deep);font-size:0.93rem;">${escapeHtml(title)}</strong>
          ${
            items.length > 0
              ? `<ul style="margin:0;padding-left:1.1rem;font-size:0.88rem;">${items.map((it) => `<li>${escapeHtml(it)}</li>`).join("")}</ul>`
              : `<p style="margin:0;font-size:0.86rem;color:var(--ink-soft);">Aucun pilier coché sur ce palier — vous gardez de la marge ou restez sur les acquis précédents.</p>`
          }
        </div>
      `;

      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Charge estimée face au temps libre</span>
            <strong class="calc-kpi-val ${overloadClass}">${r.effectiveHours.toFixed(1).replace(".", ",")} h / ${state.weeklyBudget} h</strong>
            <small>${r.loadRatio > 1.15 ? "Budget temps dépassé : allégez votre plan !" : "Rythme soutenable sur la durée"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Profil d'autonomie</span>
            <strong class="calc-kpi-val">${escapeHtml(r.profileLabel)}</strong>
            <small>${r.highCount} pilier(s) à fort levier sélectionné(s)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Gain de la mutualisation</span>
            <strong class="calc-kpi-val">${state.pooling ? `−${r.savedHours.toFixed(1).replace(".", ",")} h / semaine` : "0 h (en solitaire)"}</strong>
            <small>${state.pooling ? "Réseau local + prêt de gros outils" : "Activez l'entraide pour alléger la charge"}</small>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:0.75rem;margin-top:0.95rem;">
          ${renderYear(1, "Année 1 — Socle vital", r.roadmap[1])}
          ${renderYear(2, "Année 2 — Transformation & sobriété", r.roadmap[2])}
          ${renderYear(3, "Année 3 — Pérennité & réseau", r.roadmap[3])}
        </div>

        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.warnings.map((w) => `<li><strong>Vigilance :</strong> ${escapeHtml(w)}</li>`).join("")}
            ${r.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
          </ul>
        </div>
      `;
    }

    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Plan d'autonomie 3 ans validé" : "Valider mon plan d'autonomie sur 3 ans";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Planificateur bilan • Chapitre 32.2</p>
          <h3>Planificateur d'autonomie réaliste sur 3 ans</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Temps libre réel disponible : <strong data-v-weeklyBudget></strong></span>
          <input type="range" min="2" max="20" step="1" value="${state.weeklyBudget}" data-r="weeklyBudget" />
        </label>
        <label class="lab-field">
          <span>Surface &amp; cadre de vie</span>
          <select class="season-select" data-n="spaceLevel">
            ${Object.entries(SPACES).map(([k, v]) => `<option value="${k}" ${String(state.spaceLevel) === k ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Présence sur place à l'année</span>
          <select class="season-select" data-s="presence">
            <option value="absent" ${state.presence === "absent" ? "selected" : ""}>Déplacements fréquents / absences sans relais</option>
            <option value="relais" ${state.presence === "relais" ? "selected" : ""}>Présence régulière + voisins/relais pour les vacances</option>
            <option value="permanent" ${state.presence === "permanent" ? "selected" : ""}>Présence quasi permanente 365 j/an</option>
          </select>
        </label>
      </div>

      <div style="margin:0.85rem 0 0.65rem;">
        <p style="margin:0 0 0.45rem;font-size:0.9rem;font-weight:700;color:var(--ink);">Cochez les savoir-faire que vous souhaitez intégrer à votre feuille de route :</p>
        <div class="lab-checks-row" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:0.45rem 1rem;">
          ${PRACTICES.map(
            (p) => `
            <label style="display:inline-flex;align-items:flex-start;gap:0.45rem;font-size:0.9rem;cursor:pointer;">
              <input type="checkbox" data-p="${p.id}" ${state.selected[p.id] ? "checked" : ""} style="margin-top:0.2rem;" />
              <span>${escapeHtml(p.label)} <small style="color:var(--ink-soft);">(~${p.hours.toString().replace(".", ",")} h/sem.)</small></span>
            </label>
          `
          ).join("")}
        </div>
      </div>

      <div style="margin:0.85rem 0 1rem;">
        <button type="button" class="pill-btn ${state.pooling ? "is-active" : ""}" data-action="toggle-pooling"></button>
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
    host.querySelectorAll("[data-n]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.n] = Number(sel.value);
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
    host.querySelectorAll("[data-p]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state.selected[chk.dataset.p] = chk.checked;
        interactions += 1;
        update();
      });
    });
    host.querySelector('[data-action="toggle-pooling"]')?.addEventListener("click", () => {
      state.pooling = !state.pooling;
      interactions += 1;
      update();
    });
    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-bilan-autonomie", {
          weeklyBudget: state.weeklyBudget,
          spaceLevel: state.spaceLevel,
          pooling: state.pooling,
          selectedCount: Object.values(state.selected).filter(Boolean).length,
          interactions,
        });
        update();
      }
    });
  }

  init();
}
