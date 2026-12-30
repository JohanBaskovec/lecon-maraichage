import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-ecoles-agro"]');

if (host) {
  const SCHOOLS = {
    permaculture: {
      name: "Permaculture (design)",
      soil: "Élevé (zones, haies, eau)",
      water: "Faible à modérée",
      labor: "Fort au design, modéré ensuite",
      evidence: "Élevé (design) · Faible (mythes)",
      proven: [
        "Zonage par fréquence d'usage (Zones 0–5) réduisant les déplacements et les oublis.",
        "Gestion hydrologique de la parcelle (infiltration, haies brise-vent, microclimats).",
        "Multifonctionnalité des aménagements (haie = vent + auxiliaires + broyat + fruits).",
      ],
      limits: [
        "Souvent caricaturée en « buttes hautes » qui assèchent le sol en été hors terrain marécageux.",
        "Un potager productif n'est jamais « sans travail » : semis et récoltes restent quotidiens.",
      ],
      bestFit: "Méthode cadre idéale pour concevoir l'organisation globale de n'importe quel jardin ou ferme.",
    },
    syntropie: {
      name: "Agriculture syntropique",
      soil: "Exceptionnel (bois + mycorhizes)",
      water: "Très faible à maturité",
      labor: "Élevé en taille de biomasse",
      evidence: "Solide (agroforesterie) · Jeune en tempéré",
      proven: [
        "Stratification verticale optimisant la photosynthèse totale par mètre carré.",
        "Succession écologique (pionnières → arbustes → fruitiers) accélérant la régénération.",
        "Taille de biomasse (pruning pulse) apportant lumière + paillis ligneux + dynamique fongique.",
      ],
      limits: [
        "En climat tempéré frais, il faut écarter les lignes d'arbres (4–8 m) pour garder la lumière printanière.",
        "Courbe d'apprentissage exigeante et montée en puissance de la biomasse sur 3 à 5 ans.",
      ],
      bestFit: "Grands terrains dégradés, vergers-potagers et climats chauds ou secs à reboiser.",
    },
    msv: {
      name: "MSV (Sol Vivant)",
      soil: "Très élevé (humus, vers, champignons)",
      water: "Très faible (paillis 10–25 cm)",
      labor: "Peu de désherbage · Manutention paillis",
      evidence: "Solide (conservation des sols)",
      proven: [
        "Zéro travail mécanique préservant mycorhizes, agrégats et galeries de vers anéciques.",
        "Couverture carbonée permanente coupant l'évaporation et la battance des pluies.",
        "Forte résilience face aux canicules et aux orages intenses.",
      ],
      limits: [
        "Réchauffement printanier retardé (−2 à −4 °C sous paille claire) et forte pression limaces en climat humide.",
        "Dépendance à d'importants volumes de biomasse extérieure tant que les couverts in situ ne suffisent pas.",
      ],
      bestFit: "Sols secs, battants ou argilo-limoneux disposant d'un gisement local de broyat, foin ou feuilles.",
    },
    biointensif: {
      name: "Bio-intensif / No-Dig",
      soil: "Élevé (compost surface, 0 labour)",
      water: "Modérée (séries serrées)",
      labor: "Rythmé · Très haute productivité €/h",
      evidence: "Très solide et chiffré",
      proven: [
        "Planches standardisées (75–80 cm) rendant voiles, filets et irrigation 100 % interchangeables.",
        "Enchaînement de 2 à 4 récoltes/an grâce à la pépinière en mottes pressées.",
        "Réchauffement rapide au printemps (compost noir) et maîtrise propre des limaces.",
      ],
      limits: [
        "Surveiller les excès de phosphore (P) et potassium (K) après plusieurs années d'apports massifs de compost.",
        "Demande une organisation rigoureuse du calendrier de semis et de pépinière.",
      ],
      bestFit: "Potagers très productifs et micro-fermes commerciales manuelles (500 à 5 000 m²).",
    },
    biodynamie: {
      name: "Biodynamie",
      soil: "Élevé (socle bio + composts soignés)",
      water: "Modérée",
      labor: "Élevé (soins, composts, préparations)",
      evidence: "Solide (socle bio) · Nul (500/501 & astres)",
      proven: [
        "Qualité remarquable des composts, rotations longues et polyculture-élevage (essai suisse DOK).",
        "Exigence d'observation quotidienne fine des plantes et abandon total des intrants de synthèse.",
      ],
      limits: [
        "Les essais contrôlés face à un témoin bio identique ne montrent aucun effet reproductible des préparations 500/501 ni de l'astrologie (Maria Thun).",
        "Risque d'attribuer au folklore ce qui provient en réalité de l'excellence agronomique du compost et des soins.",
      ],
      bestFit: "S'inspirer du soin des composts et de l'observation, en laissant de côté les affirmations ésotériques.",
    },
    hydroponie: {
      name: "Hydroponie / Aéroponie",
      soil: "Nul (hors-sol total, 0 carbone)",
      water: "Ultra-faible (−70 à −90 % en clos)",
      labor: "Technique (EC, pH, maintenance)",
      evidence: "Très solide (physiologie) · Faible autonomie",
      proven: [
        "Recirculation fermée divisant par 5 à 10 la consommation d'eau comparé au plein champ nu.",
        "Production rapide de feuilles propres sans contact avec un sol urbain contaminé.",
      ],
      limits: [
        "Dépendance absolue à l'électricité (panne de pompe fatale en été) et aux sels minéraux industriels.",
        "Non certifiable en Agriculture Biologique en Europe (règlement lié au sol vivant) et impasse pour les légumes caloriques.",
      ],
      bestFit: "Zones désertiques extrêmes ou recherche contrôlée — peu pertinent pour l'autonomie écologique.",
    },
  };

  const SURFACES = {
    petit: "Balcon, cour ou < 30 m²",
    familial: "Potager familial (30–300 m²)",
    microferme: "Grand jardin / micro-ferme (300–5 000 m²)",
    domaine: "Grand terrain dégradé (> 5 000 m²)",
  };

  const CLIMATES = {
    humide: "Océanique / frais & humide (limaces)",
    tempere: "Tempéré équilibré",
    sec: "Sec / méditerranéen (sécheresse)",
    urbain_hors_sol: "Intérieur / toit sans sol exploitable",
  };

  const GOALS = {
    autonomie: "Autonomie familiale & biodiversité",
    productivite: "Productivité maximale / revenu €/h",
    regeneration: "Régénérer un sol épuisé / zéro arrosage",
    rapide: "Feuilles ultra-rapides hors-sol",
  };

  const state = {
    school: "msv",
    surface: "familial",
    climate: "tempere",
    goal: "autonomie",
  };

  let done = isExerciseCompletedLocal("atelier-ecoles-agro");
  let interactions = 0;

  function recommendHybrid() {
    if (state.climate === "urbain_hors_sol" && state.goal === "rapide") {
      return {
        primary: "Hydroponie douce (ou micropousses sur substrat)",
        secondary: "Bacs vivants Bio-intensif sur balcon",
        advice:
          "Sans sol disponible, les bacs profonds de terreau vivant (chap. 14.3) et les micropousses sur substrat (chap. 14.4) offrent bien plus de résilience qu'une hydroponie 100 % dépendante d'une pompe électrique.",
      };
    }
    if (state.surface === "domaine" || state.goal === "regeneration") {
      return {
        primary: "Agriculture syntropique (adaptée tempéré) + Permaculture",
        secondary: "MSV (couverture carbonée & engrais verts)",
        advice:
          "Commencez par le design hydrologique et brise-vent (permaculture), implantez des lignes arborées espacées de 5–8 m orientées Nord–Sud pour générer votre propre broyat (syntropie) et gardez le sol 100 % couvert (MSV).",
      };
    }
    if (state.surface === "microferme" || state.goal === "productivite") {
      return {
        primary: "Maraîchage Bio-intensif / No-Dig (planches 80 cm)",
        secondary: state.climate === "sec" ? "MSV en paillage estival + agroforesterie" : "Design Permaculture (zones & eau)",
        advice:
          state.climate === "humide"
            ? "En climat frais/humide, les planches standardisées de 80 cm avec compost sombre de surface (No-Dig) réchauffent vite le sol et évitent le piège des limaces du MSV pur, tout en intégrant des engrais verts à l'automne."
            : "Standardisez vos planches de 80 cm avec pépinière en mottes (bio-intensif), puis basculez sous épais paillage (MSV) dès fin mai dès que le sol dépasse 18 °C pour diviser l'arrosage estival.",
      };
    }
    return {
      primary: "Hybride Bio-intensif (planches plates) + MSV saisonnier",
      secondary: "Zonage Permaculture (Zone 1 près de la cuisine)",
      advice:
        state.climate === "sec"
          ? "En climat sec, oubliez les hautes buttes : tracez des planches plates (ou légèrement creusées) près de la maison (Zone 1), démarrez sur compost mûr puis couvrez de 10 cm de paillis (MSV) avant les chaleurs."
          : "La combinaison gagnante au potager familial : organisation en zones (permaculture), planches permanentes plates de 80 cm sans labour (bio-intensif), paillage ajusté à la température du sol (MSV) et essais en demi-planche témoin.",
    };
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-ecoles-agro", {
        school: state.school,
        surface: state.surface,
        climate: state.climate,
      });
    }
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Comparateur scientifique";
    }

    host.querySelectorAll("[data-school-tab]").forEach((btn) => {
      const active = btn.dataset.schoolTab === state.school;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const s = SCHOOLS[state.school];
    const rec = recommendHybrid();
    const out = host.querySelector("[data-output]");
    if (!out) return;

    out.innerHTML = `
      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Sol vivant &amp; carbone</span>
          <strong class="calc-kpi-val">${escapeHtml(s.soil)}</strong>
          <small>Eau : ${escapeHtml(s.water)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Niveau de preuve scientifique</span>
          <strong class="calc-kpi-val">${escapeHtml(s.evidence)}</strong>
          <small>Travail : ${escapeHtml(s.labor)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Meilleur terrain d'emploi</span>
          <strong class="calc-kpi-val" style="font-size:0.95rem;line-height:1.3;">${escapeHtml(s.bestFit)}</strong>
        </div>
      </div>

      <div class="lab-subpanel" style="margin-top:0.85rem;">
        <h4>Fiche critique : ${escapeHtml(s.name)}</h4>
        <p style="margin:0.35rem 0 0.2rem;font-weight:700;">✓ Ce qui est scientifiquement ou empiriquement solide :</p>
        <ul style="margin:0 0 0.6rem;padding-left:1.2rem;">
          ${s.proven.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
        <p style="margin:0.35rem 0 0.2rem;font-weight:700;">⚠ Limites réelles ou dogmes à écarter :</p>
        <ul style="margin:0;padding-left:1.2rem;">
          ${s.limits.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p><strong>Combinaison hybride recommandée pour votre contexte :</strong> ${escapeHtml(rec.primary)} <em>+ ${escapeHtml(rec.secondary)}</em>.</p>
        <p>${escapeHtml(rec.advice)}</p>
      </div>
    `;
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Esprit critique &amp; agronomie • Chapitre 15.2</p>
        <h3>Comparateur scientifique des 6 écoles &amp; conseiller hybride</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="lab-tabs" role="group" aria-label="Choisir une école agronomique à inspecter" style="margin-bottom:0.8rem;">
      ${Object.entries(SCHOOLS)
        .map(
          ([k, v]) =>
            `<button type="button" class="pill-btn ${state.school === k ? "is-active" : ""}" data-school-tab="${k}">${escapeHtml(v.name)}</button>`
        )
        .join("")}
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Votre surface</span>
        <select class="season-select" data-s="surface">
          ${Object.entries(SURFACES)
            .map(([k, v]) => `<option value="${k}" ${state.surface === k ? "selected" : ""}>${escapeHtml(v)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Votre climat / situation</span>
        <select class="season-select" data-s="climate">
          ${Object.entries(CLIMATES)
            .map(([k, v]) => `<option value="${k}" ${state.climate === k ? "selected" : ""}>${escapeHtml(v)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Objectif prioritaire</span>
        <select class="season-select" data-s="goal">
          ${Object.entries(GOALS)
            .map(([k, v]) => `<option value="${k}" ${state.goal === k ? "selected" : ""}>${escapeHtml(v)}</option>`)
            .join("")}
        </select>
      </label>
    </div>

    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-school-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.school = btn.dataset.schoolTab;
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

  update();
}
