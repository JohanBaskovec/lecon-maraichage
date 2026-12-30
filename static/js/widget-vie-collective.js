import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-vie-collective"]');

if (host) {
  const SCALES = {
    voisinage: {
      label: "Niveau 1 — Entraide de voisinage (3–6 foyers)",
      legal: "Informel (zéro structure lourde)",
      legalSub: "Confiance locale, troc & relais vacances",
      gov: "Accord simple entre voisins",
      govSub: "Groupe de discussion + calendrier de coups de main",
    },
    cuma_atelier: {
      label: "Niveau 2 — Atelier / pressoir / CUMA mutualisé",
      legal: "Association loi 1901 ou CUMA",
      legalSub: "Partage de matériel coûteux (autoclave, broyeur, pressoir)",
      gov: "Collégiale + règlement d'usage",
      govSub: "Charte d'entretien, carnet de prêt & cotisation",
    },
    habitat_part: {
      label: "Niveau 3 — Habitat participatif (3–8 foyers)",
      legal: "Coopérative d'habitants (ALUR) ou SCI variable",
      legalSub: "Logements 100 % privés + communs choisis",
      gov: "Consentement (sociocratie) + cercles",
      govSub: "1 personne = 1 voix · mandats budgétaires clairs",
    },
    ecolieu_ferme: {
      label: "Niveau 4 — Écolieu / ferme collective",
      legal: "GFA / Foncière + GAEC ou SCIC séparés",
      legalSub: "Séparation stricte entre foncier et exploitation !",
      gov: "Consentement + cercles + médiateur",
      govSub: "Séparer les décisions ferme, bâti et vie quotidienne",
    },
  };

  const state = {
    scale: "habitat_part",
    funding: "separe",
    charter: "complete",
  };

  let done = isExerciseCompletedLocal("atelier-vie-collective");
  let interactions = 0;

  function compute() {
    const s = SCALES[state.scale];
    const heavyScale = state.scale === "habitat_part" || state.scale === "ecolieu_ferme";
    const redFlags = [];
    const strengths = [];

    if (heavyScale && state.funding === "indivision") {
      redFlags.push(
        "ALERTE ROUGE JURIDIQUE : l'achat en indivision simple expose le collectif à l'art. 815 du Code civil (une seule personne en conflit peut forcer la vente judiciaire du lieu !). Passez impérativement en SCI/GFA à statuts solides ou en coopérative d'habitants."
      );
    } else if (heavyScale && state.funding === "commun") {
      redFlags.push(
        "Point de vigilance : sans séparer le foncier (terres/murs) de l'usage économique, le départ d'un membre ou une difficulté agricole peut fragiliser l'ensemble du lieu."
      );
    } else {
      strengths.push(
        heavyScale
          ? "Architecture saine : séparer foncier (GFA, SCI variable ou coopérative anti-spéculative) et usage/exploitation protège le lieu sur 20–30 ans."
          : "Échelle sobre et progressive : idéal pour tester le travail concret ensemble sur 12 mois avant tout investissement immobilier lourd !"
      );
    }

    if (heavyScale && state.charter === "aucune") {
      redFlags.push(
        "ALERTE ROUGE HUMAINE : « on est amis, pas besoin d'écrire » est la cause n° 1 des ruptures entre l'an 2 et l'an 5 ! Rédigez les 6 clauses AVANT tout achat (frontière privé/collectif, argent, travail visible & invisible, essai 6–12 mois, clause de sortie chiffrée, transmission)."
      );
    } else if (heavyScale && state.charter === "partielle") {
      redFlags.push(
        "Clause de sortie manquante : ne remettez jamais à plus tard la formule exacte de valorisation et le délai de remboursement des parts (12–36 mois échelonnés) ni la période d'essai obligatoire de 6 à 12 mois pour tout nouvel entrant."
      );
    } else if (!heavyScale && state.charter === "aucune") {
      if (state.scale === "cuma_atelier") {
        redFlags.push(
          "Règlement d'usage manquant : dès que du matériel coûteux ou un atelier est mutualisé (association / CUMA), un cadre purement informel crée vite des frictions sur l'entretien, la casse et les cotisations — rédigez au moins une charte courte d'entretien et un carnet de prêt."
        );
      } else {
        strengths.push(
          "Entraide de voisinage souple : l'informel convient pour des coups de main ponctuels, mais posez par écrit dès que des achats communs ou prêts réguliers d'outils dépassent quelques centaines d'euros."
        );
      }
    } else if (!heavyScale && state.charter === "partielle") {
      strengths.push(
        "Base écrite adaptée à l'échelle : une charte d'usage et d'entretien (qui répare, qui paie les consommables, carnet de prêt) suffit à sécuriser une mutualisation locale sans lourdeur."
      );
    } else {
      strengths.push(
        "Cadre humain solide : règles écrites à froid, souveraineté de l'espace privé, reconnaissance du travail invisible, période d'essai 6–12 mois et clause de sortie claire."
      );
    }

    strengths.push(
      "Hygiène de gouvernance : utilisez la décision par consentement (« est-ce suffisamment sûr pour essayer ? ») plutôt que l'unanimité paralysante ou le vote 51/49, avec tours de météo réguliers et recours assumé à un médiateur externe avant l'enlisement."
    );

    const score =
      redFlags.length === 0
        ? "Solide (cap 20 ans ✓)"
        : redFlags.some((f) => f.includes("ALERTE ROUGE"))
          ? "ALERTE ROUGE — Risque de rupture"
          : "À consolider avant achat";

    return {
      ok: redFlags.length === 0,
      legal: s.legal,
      legalSub: s.legalSub,
      gov: s.gov,
      govSub: s.govSub,
      score,
      scoreSub: redFlags.length === 0 ? "0 drapeau rouge détecté" : `${redFlags.length} point${redFlags.length > 1 ? "s" : ""} critique${redFlags.length > 1 ? "s" : ""} à corriger`,
      items: [...redFlags, ...strengths],
    };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Concepteur collectif";
    }

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Structure juridique conseillée</span>
            <strong class="calc-kpi-val">${escapeHtml(r.legal)}</strong>
            <small>${escapeHtml(r.legalSub)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Mode de gouvernance</span>
            <strong class="calc-kpi-val">${escapeHtml(r.gov)}</strong>
            <small>${escapeHtml(r.govSub)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Audit de robustesse à 20 ans</span>
            <strong class="calc-kpi-val">${escapeHtml(r.score)}</strong>
            <small>${escapeHtml(r.scoreSub)}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.ok ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.items.map((it) => `<li>${escapeHtml(it)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-vie-collective", { scale: state.scale, charter: state.charter });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Gouvernance &amp; transmission • Chapitre 36.2</p>
        <h3>Concepteur de projet collectif : statuts, sociocratie &amp; audit anti-rupture</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Échelle du projet collectif</span>
        <select class="season-select" data-s="scale">
          ${Object.entries(SCALES)
            .map(([k, v]) => `<option value="${k}" ${state.scale === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Montage foncier / financier</span>
        <select class="season-select" data-s="funding">
          <option value="separe" selected>Foncier séparé de l'usage (GFA/SCI/coopérative)</option>
          <option value="commun">Achat en société unique sans séparation</option>
          <option value="indivision">Achat direct entre amis en indivision simple</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Charte, essai &amp; clause de sortie</span>
        <select class="season-select" data-s="charter">
          <option value="complete" selected>6 clauses écrites + essai 6–12 mois + sortie chiffrée</option>
          <option value="partielle">Valeurs communes, clause de sortie « à voir plus tard »</option>
          <option value="aucune">Informel (« on est amis, pas besoin d'écrire »)</option>
        </select>
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      update();
    });
  });

  update();
}
