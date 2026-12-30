import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-volailles-protection"]');

if (host) {
  const GOALS = [
    { id: "herbe", label: "Tondre & désherber (verger / fraisiers)" },
    { id: "insectes", label: "Anti-tiques, doryphores & sauterelles" },
    { id: "micro", label: "Œufs rapides sur micro-surface discrète" },
    { id: "colombine", label: "Engrais concentré (colombine) & chair fine" },
  ];

  const SURFACES = {
    micro: { label: "Micro-jardin (< 150 m²)", sqm: 80 },
    petit: { label: "Grand jardin / petit verger (300–1 500 m²)", sqm: 800 },
    moyen: { label: "Verger / prairie (2 000–6 000 m²)", sqm: 3500 },
    ferme: { label: "Ferme pastorale (> 1 hectare)", sqm: 15000 },
  };

  const DOG_NEEDS = {
    aucun: "Aucun chien de travail envisagé",
    conduite: "Déplacer / trier un troupeau (pâturage tournant)",
    protection: "Protéger un troupeau contre renards, chiens errants ou loups",
  };

  const state = {
    goals: new Set(["herbe", "insectes"]),
    surface: "moyen",
    neighborsClose: false,
    hasChickens: true,
    dogNeed: "protection",
  };

  let done = isExerciseCompletedLocal("atelier-volailles-protection");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-volailles-protection", {
        surface: state.surface,
        dogNeed: state.dogNeed,
        goals: Array.from(state.goals),
      });
    }
  }

  function evaluate() {
    const recs = [];
    const alerts = [];

    if (state.goals.has("herbe")) {
      if (state.surface === "micro") {
        alerts.push("Oies déconseillées sur < 150 m² : une oie a besoin de 150–250 m² d'herbe tournante, sinon elle transforme la pelouse en boue !");
      } else {
        const count = Math.max(2, Math.min(25, Math.floor(SURFACES[state.surface].sqm / 220)));
        const geese = Math.max(1, count - 1);
        recs.push({
          name: "Oies fermières (Toulouse sans bavette, Normande, Alsace)",
          qty: `${count} sujets (ex. 1 jars + ${geese} oie${geese > 1 ? "s" : ""})`,
          why: "Seule volaille vraie herbivore (80 % d'herbe). Tonte rase de verger et désherbage sélectif des fraisiers (sortir dès la floraison !).",
          rule: "Abreuvoir profond 15–20 cm obligatoire (rinçage des narines et des yeux) + rentrée en abri fermé chaque soir contre le renard.",
          warn: state.neighborsClose ? "Vigilance voisinage : les oies lancent des alarmes sonores fortes dès qu'un inconnu passe." : "",
        });
      }
    }

    if (state.goals.has("insectes")) {
      if (state.surface === "micro") {
        alerts.push("Dindes et pintades ont besoin d'espace pour chasser les insectes (≥ 300 m² minimum).");
      } else {
        recs.push({
          name: "Pintades fermières (grise, chamois)",
          qty: `${Math.max(4, Math.min(20, Math.floor(SURFACES[state.surface].sqm / 120)))} sujets`,
          why: "Redoutables chasseuses de tiques, doryphores et limaces ; grattent très peu les paillis.",
          rule: "Garder 3 semaines en volière close avant le 1ᵉʳ lâcher pour fixer le dortoir (vol très puissant !).",
          warn: state.neighborsClose ? "⚠ FORTEMENT DÉCONSEILLÉ près de voisins (< 150 m) : cris stridents très puissants !" : "",
        });

        recs.push({
          name: "Dindes rustiques (Noire de Sologne, Rouge des Ardennes)",
          qty: `${Math.max(3, Math.min(15, Math.floor(SURFACES[state.surface].sqm / 180)))} sujets`,
          why: "Grandes marcheuses mangeuses de sauterelles, criquets et insectes de prairie ; chair fermière réputée.",
          rule: "Garder les dindonneaux au sec strict + 26–28 % de protéines jusqu'à la « crise du rouge » (8–10 semaines).",
          warn: state.hasChickens
            ? "🚨 ALERTE SANITAIRE HISTOMONOSE : des poules sont présentes ! Séparation TOTALE obligatoire (parcours sans poules depuis 24–36 mois + changement de bottes), sinon mortalité de 50–90 % !"
            : "",
        });
      }
    }

    if (state.goals.has("micro")) {
      recs.push({
        name: "Cailles du Japon (Coturnix japonica)",
        qty: "6 à 12 femelles (ou 1 mâle pour 4–5 femelles)",
        why: "Zéro nuisance sonore (femelles seules), ponte dès 6–7 semaines (250–300 œufs/an) sur 1,5 à 2 m².",
        rule: "Volière basse à plafond SOUPLE (filet à 40–45 cm maximum contre les traumatismes liés à l'envol vertical) + maille ≤ 10 × 10 mm anti-rats/belettes + aliment à 20–24 % de protéines.",
        warn: "",
      });
    }

    if (state.goals.has("colombine")) {
      recs.push({
        name: "Pigeons de colombier (Carneau, Cauchois, Texan)",
        qty: "4 à 8 couples fidèles en pigeonnier + volière",
        why: "Pigeonneaux prêts en 28–30 jours + colombine ultra-concentrée (3–5 % N, 2 % P₂O₅, 1,5 % K₂O).",
        rule: "NE JAMAIS épandre la colombine fraîche (brûlure racinaire) : composter à chaud 4–6 mois avec 3–4 volumes de paille/broyat ! Vérifier les distances RSD/PLU.",
        warn: state.neighborsClose ? "Volière fermée obligatoire près des voisins pour éviter les fientes sur les toitures alentour." : "",
      });
    }

    // Évaluation chien de travail
    let dogStatus = "is-ok";
    let dogTitle = "Aucun chien de travail sélectionné";
    let dogBody = "Pour sécuriser une basse-cour ou un petit parcours, un filet électrifié haute puissance (≥ 4 500 V) + un poulailler étanche avec trappe crépusculaire automatique reste la solution la plus économique et la plus silencieuse.";
    let dogBudget = "0 €/an (ou ~350 € à l'achat : filet + trappe automatique)";

    if (state.dogNeed === "conduite") {
      dogBudget = "900–1 300 €/an + stages troupeau";
      if (state.surface === "micro" || state.surface === "petit") {
        dogStatus = "is-warn";
        dogTitle = "Surface trop petite pour justifier un chien de conduite";
        dogBody = "Un Border Collie ou Berger des Pyrénées a besoin d'un vrai travail quotidien sur troupeau (ovins/caprins/oies sur plusieurs milliers de m²). Sur une petite parcelle, un seau de grain suffit à déplacer vos animaux sans créer de frustration chez un chien hyperactif !";
      } else {
        dogStatus = "is-ok";
        dogTitle = "Chien de CONDUITE recommandé (Border Collie, Berger des Pyrénées, Kelpie)";
        dogBody = "Instinct de prédation canalisé sous vos ordres (voix/sifflet) pour déplacer et trier le troupeau en pâturage tournant sans stress. Prévoir impérativement une formation du binôme humain-chien en stage troupeau ; rappel : un chien de conduite NE protège PAS seul le troupeau la nuit !";
      }
    } else if (state.dogNeed === "protection") {
      dogBudget = "1 200–1 800 €/an (+ 800–1 400 € pour un chiot de lignée travail)";
      if (state.surface !== "ferme" || state.neighborsClose) {
        dogStatus = "is-warn";
        dogTitle = "⚠ Chien de protection (Patou / Montagne des Pyrénées) FORTEMENT DÉCONSEILLÉ ici !";
        dogBody = `${state.surface !== "ferme" ? "Surface inférieure à 1 hectare" : ""}${state.surface !== "ferme" && state.neighborsClose ? " et " : ""}${state.neighborsClose ? (state.surface !== "ferme" ? "voisinage proche (< 150 m)" : "Voisinage proche (< 150 m)") : ""} : les aboiements graves nocturnes d'un CPT déclenchent quasi toujours des conflits de voisinage, et son coût annuel (1 200–1 800 €/an) + la responsabilité civile intégrale (art. 1243 Code civil) sont disproportionnés. Privilégiez un filet électrifié performant + abri nocturne blindé !`;
      } else {
        dogStatus = "is-ok";
        dogTitle = "Chien de PROTECTION de troupeau (CPT : Montagne des Pyrénées, Berger d'Anatolie, Maremme)";
        dogBody = "Cadre adapté (> 1 ha, loin des voisins). Protocole obligatoire : chiot issu de LIGNÉE DE TRAVAIL introduit dès 8–10 semaines en parc clos avec le troupeau (jamais chien de canapé !), surveillance étroite du jeu brutal de 6 à 18 mois, maturité à 18–24 mois, extension RC professionnelle agricole (art. 1243 Code civil), clôtures étanches et panneaux pour les randonneurs.";
      }
    }

    return { recs, alerts, dogStatus, dogTitle, dogBody, dogBudget };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Sélecteur de volailles & chien";
    }

    host.querySelectorAll("[data-goal]").forEach((btn) => {
      btn.classList.toggle("is-active", state.goals.has(btn.dataset.goal));
    });

    const r = evaluate();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Espèces retenues</span>
            <strong class="calc-kpi-val">${r.recs.length} espèce${r.recs.length > 1 ? "s" : ""}</strong>
            <small>${escapeHtml(SURFACES[state.surface].label)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Alerte histomonose (poules)</span>
            <strong class="calc-kpi-val" style="color:${state.hasChickens && state.goals.has("insectes") ? "#b91c1c" : "var(--forest-deep)"};">${state.hasChickens && state.goals.has("insectes") ? "CRITIQUE" : "Maîtrisée"}</strong>
            <small>${state.hasChickens ? "Poules présentes sur le site" : "Aucune poule sur le parcours"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Budget chien / sécurité</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;">${escapeHtml(r.dogBudget)}</strong>
            <small>Hors clôtures &amp; abris</small>
          </div>
        </div>

        ${
          r.alerts.length
            ? `<div class="lab-diagnosis is-warn" style="margin-top:0.75rem;"><strong>Alertes de dimensionnement :</strong><ul style="margin:0.35rem 0 0;padding-left:1.2rem;">${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul></div>`
            : ""
        }

        <div class="lab-subpanel">
          <h4>Volailles rustiques recommandées pour votre profil</h4>
          ${
            r.recs.length === 0
              ? `<p style="color:var(--ink-muted);">Sélectionnez au moins un objectif compatible avec votre surface ci-dessus.</p>`
              : `<div class="match-list">${r.recs
                  .map(
                    (rec) => `
                  <div style="padding:0.85rem 1rem;background:var(--paper);border:1px solid ${rec.warn ? "#d97706" : "var(--rule)"};border-radius:var(--radius-sm);">
                    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.35rem;">
                      <strong>${escapeHtml(rec.name)}</strong>
                      <span style="font-size:0.84rem;color:var(--forest-deep);font-weight:700;">${escapeHtml(rec.qty)}</span>
                    </div>
                    <p style="margin:0 0 0.35rem;font-size:0.92rem;"><strong>Intérêt :</strong> ${escapeHtml(rec.why)}</p>
                    <p style="margin:0;font-size:0.9rem;color:var(--ink-soft);"><strong>Protocole clé :</strong> ${escapeHtml(rec.rule)}</p>
                    ${rec.warn ? `<p style="margin:0.45rem 0 0;font-size:0.88rem;color:#b45309;font-weight:700;">${escapeHtml(rec.warn)}</p>` : ""}
                  </div>`
                  )
                  .join("")}</div>`
          }
        </div>

        <div class="lab-diagnosis ${r.dogStatus}" style="margin-top:0.95rem;" aria-live="polite">
          <p style="margin:0 0 0.35rem;"><strong>Évaluation chien de travail : ${escapeHtml(r.dogTitle)}</strong></p>
          <p style="margin:0;">${escapeHtml(r.dogBody)}</p>
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Basse-cour diversifiée &amp; protection • Chapitre 25.11</p>
        <h3>Sélecteur de volailles rustiques &amp; évaluateur de chien de travail</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <p style="margin:0 0 0.35rem;font-size:0.9rem;font-weight:700;">1. Vos objectifs prioritaires (cliquez pour activer/désactiver) :</p>
    <div class="choice-pills">
      ${GOALS.map((g) => `<button type="button" class="pill-btn ${state.goals.has(g.id) ? "is-active" : ""}" data-goal="${g.id}">${escapeHtml(g.label)}</button>`).join("")}
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>2. Surface dédiée aux animaux</span>
        <select class="season-select" data-s="surface">
          ${Object.entries(SURFACES)
            .map(([k, v]) => `<option value="${k}" ${state.surface === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>3. Besoin éventuel en chien de travail</span>
        <select class="season-select" data-s="dogNeed">
          ${Object.entries(DOG_NEEDS)
            .map(([k, v]) => `<option value="${k}" ${state.dogNeed === k ? "selected" : ""}>${escapeHtml(v)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field lab-checkbox-field" style="cursor:pointer;">
        <input type="checkbox" data-c="hasChickens" ${state.hasChickens ? "checked" : ""} />
        <span>Des poules occupent (ou ont occupé) le terrain depuis &lt; 3 ans</span>
      </label>
      <label class="lab-field lab-checkbox-field" style="cursor:pointer;">
        <input type="checkbox" data-c="neighborsClose" ${state.neighborsClose ? "checked" : ""} />
        <span>Voisinage proche (&lt; 150 m) ou zone périurbaine</span>
      </label>
    </div>

    <div data-output style="margin-top:0.85rem;"></div>
  `;

  host.querySelectorAll("[data-goal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.goal;
      if (state.goals.has(id)) state.goals.delete(id);
      else state.goals.add(id);
      markInteracted();
      update();
    });
  });
  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      update();
    });
  });
  host.querySelectorAll("[data-c]").forEach((chk) => {
    chk.addEventListener("change", () => {
      state[chk.dataset.c] = chk.checked;
      markInteracted();
      update();
    });
  });

  update();
}
