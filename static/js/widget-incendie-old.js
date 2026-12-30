import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-incendie-old"]');

if (host) {
  const CHECK_ITEMS = [
    {
      id: "dtu_dist",
      group: "Fumisterie DTU 24.1",
      label: "Conduit conforme DTU 24.1 (simple paroi ≥ 3×D, minimum 37,5 cm, isolé ≥ 8 cm, +40 cm au-dessus du faîtage)",
      critical: true,
      points: 18,
      fix: "Faire contrôler d'urgence l'écart au feu, la traversée de plancher ventilée (plaque coupe-feu + coquille A1/M0) et le dépassement de 40 cm au faîtage par un fumiste RGE Qualibois.",
    },
    {
      id: "ramonage",
      group: "Fumisterie DTU 24.1",
      label: "Ramonage mécanique professionnel certifié à jour (1 à 2×/an, hérisson nylon sur inox, jamais juste une bûche chimique)",
      critical: true,
      points: 16,
      fix: "Planifier un ramonage mécanique certifié (attestation exigée par l'assurance) avant toute nouvelle flambée.",
    },
    {
      id: "detectors",
      group: "Détection & Extinction",
      label: "Détecteur de fumée DAAF (EN 14604, obligatoire) + détecteur de CO (EN 50291) testés + arrivée d'air frais libre",
      critical: true,
      points: 16,
      fix: "Installer au moins 1 DAAF par étage (plafond palier chambres) et 1 détecteur CO à piles à 1–3 m de l'appareil ; ne jamais boucher l'amenée d'air frais.",
    },
    {
      id: "extinguisher",
      group: "Détection & Extinction",
      label: "Couverture anti-feu (EN 1869) en cuisine + extincteur 6 L Eau+additif ABF (ou 6 kg ABC au garage)",
      critical: false,
      points: 10,
      fix: "Placer une couverture anti-feu près des plaques (feu d'huile F — zéro eau !) et un extincteur 6 L ABF vérifié.",
    },
    {
      id: "old_clear",
      group: "Feux de forêt & OLD",
      label: "Zone OLD entretenue (50 m autour du bâti + 10 m accès, houppiers espacés 3 m, élagage 2 m, grillages anti-brandons ≤ 2 mm)",
      critical: false,
      points: 16,
      fix: "Couper les continuités horizontale et verticale du combustible sur 50 m (et 10 m des voies d'accès pompiers) et poser des grillages maille ≤ 2 mm sur les aérations.",
    },
    {
      id: "wood_dist",
      group: "Feux de forêt & OLD",
      label: "Tas de bois bûches, gaz et haies résineuses (cyprès/thuyas) écartés à plus de 10 m des façades & gouttières vidées",
      critical: false,
      points: 12,
      fix: "Déplacer tout tas de bois ou réserve de carburant à plus de 10 m des murs avant l'été et vider les aiguilles/feuilles sèches des gouttières.",
    },
    {
      id: "ppri_ready",
      group: "Inondation & Ruissellement",
      label: "Risque PPRI vérifié sur Géorisques, biens électriques/polluants hors d'eau et règle des 30 cm d'eau connue de toute la famille",
      critical: false,
      points: 12,
      fix: "Consulter georisques.gouv.fr, ne jamais obstruer un axe d'écoulement, surélever batteries/carburants et rappeler la règle absolue : 30 cm d'eau en mouvement = demi-tour impératif.",
    },
  ];

  const state = {
    heating: "poele_buches",
    woodMoisture: 18,
    zoneOld: "oui",
    zonePpri: "modere",
    checked: new Set(["ramonage", "detectors", "ppri_ready"]),
  };

  let done = isExerciseCompletedLocal("atelier-incendie-old");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && (interactions >= 2 || state.checked.size >= 5)) {
      done = true;
      recordExerciseComplete("atelier-incendie-old", {
        heating: state.heating,
        woodMoisture: state.woodMoisture,
        zoneOld: state.zoneOld,
        checkedCount: state.checked.size,
      });
    }
  }

  function compute() {
    let score = 0;
    const criticals = [];
    const actions = [];

    for (const item of CHECK_ITEMS) {
      const isOldCrit = item.group === "Feux de forêt & OLD" && state.zoneOld === "oui";
      const isWoodSkipped = state.heating === "aucun" && (item.id === "dtu_dist" || item.id === "ramonage");

      if (isWoodSkipped || state.checked.has(item.id)) {
        score += item.points;
      } else {
        if (item.critical || isOldCrit) {
          criticals.push(item.fix);
        } else {
          actions.push(item.fix);
        }
      }
    }

    if (state.heating !== "aucun" && state.woodMoisture > 20) {
      score = Math.max(0, score - 15);
      criticals.unshift(
        `Humidité du bois trop élevée (${state.woodMoisture} % > 20 %) : risque majeur de bistre et feu de cheminée ! Prolongez le séchage sous abri ventilé (18–24 mois) et bannissez tout feu couvé.`
      );
    }

    if (state.zonePpri === "fort" && !state.checked.has("ppri_ready")) {
      criticals.push(
        "Zone PPRI forte exposée : préparez des batardeaux amovibles, un clapet anti-retour eaux usées et un plan de mise à l'abri à l'étage (jamais en sous-sol ni en voiture sur route inondée !)."
      );
    }

    let level = "ok";
    let verdict = "Habitat bien sécurisé — maintenez le calendrier annuel !";
    if (criticals.length > 0) {
      level = "danger";
      verdict = `${criticals.length} point${criticals.length > 1 ? "s" : ""} critique${criticals.length > 1 ? "s" : ""} à corriger prioritairement !`;
    } else if (score < 60) {
      level = "danger";
      verdict = "Score insuffisant (< 60 %) — plusieurs mesures préventives importantes restent à activer !";
    } else if (score < 85) {
      level = "warn";
      verdict = "Base saine, mais quelques points de protection restent à verrouiller.";
    }

    return { score: Math.min(100, score), criticals, actions, level, verdict };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Audit validé" : "Auditeur Incendie & OLD";
    }

    const vMoist = host.querySelector("[data-v-moist]");
    if (vMoist) vMoist.textContent = `${state.woodMoisture} %`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (!out) return;

    out.innerHTML = `
      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Score sécurité global</span>
          <strong class="calc-kpi-val ${r.level === "danger" ? "is-danger" : ""}">${r.score} / 100</strong>
          <small>${escapeHtml(r.verdict)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Combustible bois</span>
          <strong class="calc-kpi-val ${state.heating !== "aucun" && state.woodMoisture > 20 ? "is-danger" : ""}">${state.heating === "aucun" ? "Sans bois" : `${state.woodMoisture} % H₂O`}</strong>
          <small>${state.heating === "aucun" ? "Vigilance DAAF / cuisine F" : state.woodMoisture <= 20 ? "✓ Sec (≤ 20 % = faible bistre)" : "⚠ Trop humide (> 20 % = bistre !)"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Exposition OLD &amp; PPRI</span>
          <strong class="calc-kpi-val" style="font-size:1.05rem;">${state.zoneOld === "oui" ? "OLD 50 m" : "Hors OLD"} · ${state.zonePpri === "fort" ? "PPRI fort" : state.zonePpri === "modere" ? "Ruissellement" : "Hors crue"}</strong>
          <small>Vérifiable sur georisques.gouv.fr</small>
        </div>
      </div>

      <div style="margin-top:0.85rem;padding:0.75rem 0.9rem;border:1px solid var(--border);border-radius:10px;background:var(--surface);">
        <p style="margin:0 0 0.5rem 0;font-weight:700;">Points de conformité déjà en place chez vous :</p>
        <div style="display:grid;gap:0.45rem;">
          ${CHECK_ITEMS.map((c) => {
            const disabled = state.heating === "aucun" && (c.id === "dtu_dist" || c.id === "ramonage");
            return `
              <label style="display:flex;gap:0.5rem;align-items:flex-start;cursor:${disabled ? "not-allowed" : "pointer"};opacity:${disabled ? "0.55" : "1"};font-size:0.93rem;">
                <input type="checkbox" data-chk="${c.id}" ${state.checked.has(c.id) || disabled ? "checked" : ""} ${disabled ? "disabled" : ""} style="margin-top:0.2rem;" />
                <span><strong>[${escapeHtml(c.group)}]</strong> ${escapeHtml(c.label)}</span>
              </label>`;
          }).join("")}
        </div>
      </div>

      <div class="lab-diagnosis ${r.level === "ok" ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
        ${
          r.criticals.length
            ? `<p style="margin:0 0 0.4rem 0;"><strong>⚠ Non-conformités critiques (priorité immédiate) :</strong></p>` +
              r.criticals.map((c) => `<p style="margin:0 0 0.35rem 0;">• ${escapeHtml(c)}</p>`).join("")
            : `<p style="margin:0 0 0.4rem 0;"><strong>✓ Aucune non-conformité critique détectée !</strong></p>`
        }
        ${
          r.actions.length
            ? `<p style="margin:0.5rem 0 0.3rem 0;"><strong>Améliorations recommandées :</strong></p>` +
              r.actions.map((a) => `<p style="margin:0 0 0.3rem 0;">• ${escapeHtml(a)}</p>`).join("")
            : ""
        }
        <p style="margin:0.5rem 0 0 0;font-size:0.9rem;"><strong>Numéros d'urgence :</strong> 18 (Pompiers) · 112 (Urgences Europe) · 15 (SAMU) · 114 (SMS sourds/malentendants).</p>
      </div>
    `;

    out.querySelectorAll("[data-chk]").forEach((cb) => {
      cb.addEventListener("change", () => {
        if (cb.checked) state.checked.add(cb.dataset.chk);
        else state.checked.delete(cb.dataset.chk);
        markInteracted();
        update();
      });
    });
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Sécurité Incendie, OLD &amp; Crues • Chapitre 35.5</p>
        <h3>Auditeur Sécurité Incendie, Fumisterie DTU 24.1, Zone OLD &amp; Inondation</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Chauffage au bois installé</span>
        <select class="season-select" data-s="heating">
          <option value="poele_buches" ${state.heating === "poele_buches" ? "selected" : ""}>Poêle à bûches / insert / cuisinière bois</option>
          <option value="poele_masse" ${state.heating === "poele_masse" ? "selected" : ""}>Poêle de masse / chaudière bûches</option>
          <option value="aucun" ${state.heating === "aucun" ? "selected" : ""}>Aucun chauffage au bois</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Humidité du bois brûlé : <strong data-v-moist></strong></span>
        <input type="range" min="12" max="35" step="1" value="${state.woodMoisture}" data-r="woodMoisture" />
      </label>
      <label class="lab-field">
        <span>Commune exposée feux de forêt (OLD 50 m)</span>
        <select class="season-select" data-s="zoneOld">
          <option value="oui" ${state.zoneOld === "oui" ? "selected" : ""}>Oui — à moins de 200 m d'un bois/garrigue/lande</option>
          <option value="non" ${state.zoneOld === "non" ? "selected" : ""}>Non — hors zone OLD réglementaire</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Exposition inondation / ruissellement (PPRI)</span>
        <select class="season-select" data-s="zonePpri">
          <option value="aucun" ${state.zonePpri === "aucun" ? "selected" : ""}>Faible / hors zone inondable</option>
          <option value="modere" ${state.zonePpri === "modere" ? "selected" : ""}>Modérée (ruissellement de coteau / zone bleue)</option>
          <option value="fort" ${state.zonePpri === "fort" ? "selected" : ""}>Forte (proximité cours d'eau / crue éclair)</option>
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

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });

  update();
}
