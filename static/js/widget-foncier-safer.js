import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-foncier-safer"]');

if (host) {
  const PROJECTS = {
    loisir: { label: "Potager vivrier / jardin de loisir (non professionnel)" },
    microferme: { label: "Installation maraîchère professionnelle (vente directe)" },
    habitat_jardin: { label: "Habitat + grand jardin ou micro-ferme sur place" },
  };

  const state = {
    project: "microferme",
    budgetK: 25, // k€ disponibles pour le foncier
    surfaceM2: 4000, // m² visés
    hasBprea: true,
  };

  let done = isExerciseCompletedLocal("atelier-foncier-safer");
  let interactions = 0;

  function evaluate() {
    const ha = state.surfaceM2 / 10000;
    const estAgriPriceK = Math.max(3, Math.round(ha * 9)); // ~9 k€/ha moyen avec frais
    let vehicle = "";
    let secondary = "";
    let status = "ok";
    const checks = [];

    if (state.project === "loisir") {
      if (state.surfaceM2 <= 1500 && state.budgetK >= 10) {
        vehicle = "Achat direct petite parcelle (hors préemption prioritaire) ou location amiable";
        secondary = "Attention : vérifiez le PLU — zéro logement autorisé en zone A ou N !";
      } else {
        vehicle = "Jardin partagé, location simple ou achat petit terrain zone U/N";
        secondary = "Au-delà de 2 000–3 000 m² en zone agricole, la SAFER peut préempter au profit d'un agriculteur !";
        status = "warn";
      }
      checks.push("Consulter le PLU (zone A/N inconstructible) : un simple jardin de loisir ne permet ni cabane habitée ni hangar agricole.");
      checks.push("Si prêt gratuit (commodat) : ne jamais investir dans un forage, une serre ancrée ou un verger coûteux.");
      checks.push("Vérifier l'eau disponible l'été (puits, récupération pluie ou réseau) et l'accès légal non enclavé.");
      checks.push("Sonder le sol à la tarière (60 cm) et consulter Géorisques / BASIAS (anciens remblais ou vergers au cuivre).");
    } else if (state.project === "microferme") {
      if (state.budgetK < 15) {
        vehicle = "Espace-Test RENETA (1–3 ans) ou Bail rural 9 ans / BRE";
        secondary = "Gardez votre trésorerie pour les serres, l'irrigation et le fonds de roulement !";
      } else if (state.budgetK < estAgriPriceK + 20) {
        vehicle = "Bail rural (9 ans / long terme) ou Portage collectif (GFA / Terre de Liens)";
        secondary = "Dissociez le foncier de l'outil de production : fermage encadré (~80–300 €/ha/an) ou BRE bio.";
      } else {
        vehicle = state.hasBprea
          ? "Candidature SAFER (rétrocession) ou Achat direct avec bail rural transitoire"
          : "Bail rural 9 ans / BRE + préparation dossier installation (ou GFA)";
        secondary = state.hasBprea
          ? "Votre profil structuré renforce votre priorité face à la SAFER (délai de préemption 2 mois)."
          : "Sans diplôme agricole ni expérience validée, la SAFER ou le contrôle des structures peuvent freiner un achat seul.";
      }
      checks.push("Prendre contact en amont avec la SAFER (dossier de projet 3–5 pages) et vérifier si le contrôle des structures s'applique.");
      checks.push("Exiger un bail rural écrit (9 ans minimum, état des lieux contradictoire) ou un BRE (clauses bio/haies) — jamais de serre lourde sur un commodat !");
      checks.push("Vérifier le débit d'eau en plein mois d'août (borne ASA, forage déclaré ou droit d'eau) + analyse potabilité.");
      checks.push("Effectuer 3–4 sondages à la tarière (profondeur ≥ 40–50 cm, absence de taches rouille/bleu d'hydromorphie) + audit Géorisques / BASIAS / dérives phytosanitaires.");
      checks.push("Inscrire en condition suspensive chez le notaire : CUb positif, accès utilitaire notarié, absence de PPRI bloquant et non-préemption SAFER.");
    } else {
      // habitat_jardin
      if (state.budgetK < 80) {
        status = "warn";
        vehicle = "Location d'un corps de ferme avec bail rural + habitation, ou portage Terre de Liens / GFA";
        secondary = "En zone A, bâtir un logement neuf est quasi impossible hors exploitation agricole viable prouvée (CDPENAF).";
      } else {
        vehicle = "Achat d'un bâti déjà à usage d'habitation (zone U ou hameau) + terres attenantes en bail rural ou achat";
        secondary = "Toujours acheter un logement déjà légalement existant plutôt que de parier sur un changement de destination en zone A !";
      }
      checks.push("Exiger un certificat d'urbanisme opérationnel (CUb) en condition suspensive confirmant la destination officielle d'habitation du bâti.");
      checks.push("Si terres agricoles jointes : anticiper la notification SAFER (2 mois) et la possible préemption partielle sur les parcelles nues.");
      checks.push("Vérifier l'assainissement autonome (SPANC), la servitude d'accès notariée, le PPRI (inondation) et le microclimat (poche de gel).");
      checks.push("Sonder le sol à la tarière, tester le débit d'eau d'été et vérifier l'historique polluant BASIAS / BASOL sur Géorisques.");
    }

    return { ha, estAgriPriceK, vehicle, secondary, status, checks };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Conseiller foncier";
    }
    const vBud = host.querySelector("[data-v-budgetK]");
    if (vBud) vBud.textContent = `${state.budgetK} k€`;
    const vSurf = host.querySelector("[data-v-surfaceM2]");
    if (vSurf) {
      vSurf.textContent = state.surfaceM2 >= 10000
        ? `${(state.surfaceM2 / 10000).toFixed(2).replace(".", ",")} ha (${state.surfaceM2.toLocaleString("fr-FR")} m²)`
        : `${state.surfaceM2.toLocaleString("fr-FR")} m²`;
    }

    const r = evaluate();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi" style="grid-column: span 2;">
            <span class="calc-kpi-label">Véhicule juridique recommandé</span>
            <strong class="calc-kpi-val" style="font-size:1.02rem;">${escapeHtml(r.vehicle)}</strong>
            <small>${escapeHtml(r.secondary)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Repère terre agricole nue</span>
            <strong class="calc-kpi-val">~${r.estAgriPriceK} k€</strong>
            <small>Ordre de grandeur (~4–12 k€/ha hors bâti)</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.status === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <strong>Vérifications obligatoires avant toute signature :</strong>
          <ul style="margin:0.45rem 0 0;padding-left:1.2rem;">
            ${r.checks.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-foncier-safer", {
        project: state.project,
        budgetK: state.budgetK,
        surfaceM2: state.surfaceM2,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Foncier &amp; droit rural • Chapitre 22.1</p>
        <h3>Choisir son montage foncier (SAFER, bail rural, BRE, GFA) &amp; auditer la parcelle</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Type de projet</span>
        <select class="season-select" data-s="project">
          ${Object.entries(PROJECTS).map(([k, v]) => `<option value="${k}" ${state.project === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Surface cultivée visée : <strong data-v-surfaceM2></strong></span>
        <input type="range" min="500" max="30000" step="500" value="${state.surfaceM2}" data-r="surfaceM2" />
      </label>
      <label class="lab-field">
        <span>Budget foncier mobilisable : <strong data-v-budgetK></strong></span>
        <input type="range" min="0" max="200" step="5" value="${state.budgetK}" data-r="budgetK" />
      </label>
    </div>
    <label style="display:inline-flex;align-items:center;gap:0.5rem;margin-top:0.65rem;font-size:0.92rem;cursor:pointer;">
      <input type="checkbox" data-c="hasBprea" checked />
      <span>Parcours agricole structuré (BPREA, stage parrainage, espace-test ou expérience validée)</span>
    </label>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      update();
    });
  });
  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });
  const chk = host.querySelector('[data-c="hasBprea"]');
  if (chk) {
    chk.addEventListener("change", () => {
      state.hasBprea = chk.checked;
      markInteracted();
      update();
    });
  }

  update();
}
