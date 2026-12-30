import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-reglementation-habitat"]');

if (host) {
  const state = {
    zone: "U", // U | AU | A | N | STECAL
    habitat: "maison", // maison | cabane | tiny | yourte | rml | van
    surface: 80,
    durationMonths: 12,
    protectedArea: false,
  };

  let done = isExerciseCompletedLocal("atelier-reglementation-habitat");
  let interactions = 0;

  function evaluate() {
    const steps = [];
    let status = "ok";
    let headline = "Projet envisageable sous réserve du PLU communal";

    if (state.habitat === "van") {
      headline = "Homologation routière VASP & stationnement sobre";
      steps.push("Aménagements fixes d'habitation (assises/table, couchage, rangements, coin cuisson fixe, avec ou sans gaz) → reclassement obligatoire en VASP caravane (DREAL + EN 1646-1, et Qualigaz EN 1949 si gaz).");
      steps.push("Aménagement 100 % amovible et sanglé sans gaz fixe → reste en utilitaire CTTE.");
      steps.push("Stationnement sur voie publique : roues au sol sans cales, auvent ni table dehors (sinon = camping interdit).");
      steps.push("Domiciliation administrative possible via CCAS ou association agréée.");
      return { status: "ok", headline, permit: "VASP / Code de la route", steps };
    }

    if (state.habitat === "rml") {
      status = "warn";
      headline = "Mobile home (RML) interdit sur terrain privé !";
      steps.push("Une résidence mobile de loisirs (mobile home) n'est autorisée qu'en camping, PRL ou village de vacances.");
      steps.push("Même en zone constructible U, poser un mobile home en résidence principale sur terrain privé est illégal.");
      return { status, headline, permit: "Interdit hors PRL/camping", steps };
    }

    if (state.habitat === "tiny" || state.habitat === "yourte") {
      if (state.durationMonths <= 3 && !state.protectedArea && state.zone !== "N") {
        status = "ok";
        headline = "Installation temporaire ≤ 3 mois/an";
        if (state.habitat === "tiny") {
          steps.push("Si la tiny house conserve roues, freins, timon et immatriculation : stationnement autorisé jusqu'à 3 mois/an (consécutifs ou cumulés) sans DP (R.421-23 d), hors arrêté municipal contraire ou site classé.");
          steps.push("Aucune fondation ni terrasse bétonnée fixée. Poids routier impératif ≤ 3,5 t PTAC (largeur ≤ 2,55 m).");
        } else {
          steps.push("Yourte / tente démontable sans fondations : installation temporaire ≤ 3 mois/an généralement dispensée hors secteurs interdits (site classé, rivage, arrêté municipal strict) et dans les limites du camping privé.");
          steps.push("Au-delà de 3 mois/an ou en résidence principale (≥ 8 mois/an), une autorisation d'urbanisme (et une pastille STECAL en zone A/N) devient obligatoire.");
        }
        return { status, headline, permit: "Sans DP (≤ 3 mois/an)", steps };
      }
      if (state.zone === "STECAL") {
        const perm =
          state.surface <= 20
            ? "Déclaration préalable (DP)"
            : state.surface <= 40
              ? "PC (1 résidence > 20 m²) ou DP (terrain ≥ 2 résidences ≤ 40 m²)"
              : "Permis de construire / Permis d'aménager";
        headline = `Possible en pastille STECAL — ${perm}`;
        steps.push("La pastille STECAL du PLU autorise explicitement les résidences démontables permanentes (loi ALUR, R.111-51). Pour 1 seule résidence démontable : DP de 5 à 20 m², PC au-delà de 20 m² ; le seuil spécifique de 40 m² (DP / Permis d'aménager, R.421-23 l & R.421-19 m) concerne un terrain accueillant au moins 2 résidences démontables.");
        if (state.protectedArea) {
          steps.push("Secteur protégé (ABF / monument historique < 500 m) : avis obligatoire de l'Architecte des Bâtiments de France, matériaux/teintes imposés et délais rallongés.");
        }
        steps.push("Consuel (si raccordement électrique) et SPANC obligatoires pour les eaux grises même avec toilettes sèches.");
        return { status: "ok", headline, permit: perm, steps };
      }
      if (state.zone === "A" || state.zone === "N") {
        status = "warn";
        headline = "Bloqué hors pastille STECAL (> 3 mois/an)";
        steps.push(`En zone ${state.zone}, vivre plus de 3 mois/an dans une yourte, roulotte ou tiny house est généralement refusé sans pastille STECAL au PLU.`);
        steps.push("Demandez un CUb en mairie avant tout achat de terrain et explorez les terrains U ou les communes ayant ouvert des zones STECAL.");
        return { status, headline, permit: "STECAL requis (> 3 mois)", steps };
      }
    }

    // Fixed buildings (or tiny/yourte > 3 mois en zone U/AU)
    if (state.zone === "STECAL") {
      status = "warn";
      headline = "STECAL : construction fixe strictement encadrée par le règlement du PLU";
      steps.push("Une pastille STECAL en zone A ou N n'est pas une zone constructible ordinaire : le PLU y définit strictement la nature (souvent résidences démontables ou petits équipements), l'emprise et la hauteur autorisées.");
      steps.push("Pour une maison ou une cabane sur fondations durables, vérifiez le règlement exact du STECAL via un Certificat d'Urbanisme opérationnel (CUb) avant tout achat.");
      return { status, headline, permit: "Selon le règlement STECAL (CUb)", steps };
    }

    if (state.zone === "A" || state.zone === "N") {
      status = "warn";
      headline = `Construction résidentielle très restreinte en zone ${state.zone}`;
      steps.push("En zone A (agricole), un logement neuf n'est admis qu'en lien strict avec une exploitation agricole viable nécessitant présence permanente.");
      steps.push("En zone N (naturelle), le principe est l'inconstructibilité absolue (hors pastille STECAL explicite ou règles très encadrées sur bâti existant).");
      return { status, headline, permit: "Refus de principe", steps };
    }

    if (state.zone === "AU") {
      status = "warn";
      headline = "Zone AU : vérifier si 1AU (ouvrable) ou 2AU (gelée)";
      steps.push("Déposez un Certificat d'Urbanisme opérationnel (CUb) pour savoir si la parcelle est constructible immédiatement ou gelée jusqu'à modification/révision du PLU.");
    }

    let permit = "Permis de construire (PC)";
    if (state.surface <= 5 && !state.protectedArea) {
      permit = "Dispense (hors ABF/PLU)";
      steps.push("Surface ≤ 5 m² et hauteur ≤ 12 m hors secteur protégé : pas d'autorisation, mais respect impératif du PLU.");
    } else if (state.surface <= 20) {
      permit = "Déclaration préalable (DP)";
      steps.push("Surface entre 5 et 20 m² (ou ≤ 5 m² en secteur protégé ABF) : Déclaration préalable (délai ~1 mois).");
    } else if (state.surface <= 150) {
      permit = state.surface >= 50 ? "PC + RE2020 complète" : "PC (+ RE2020 simplifiée si logement)";
      steps.push("Surface entre 20 et 150 m² : Permis de construire obligatoire (délai ~2 mois) + RE2020 si logement neuf (exigences complètes dès ≥ 50 m², simplifiées en dessous).");
    } else {
      permit = "PC + Architecte obligatoire";
      steps.push("Surface de plancher > 150 m² : recours légalement obligatoire à un architecte inscrit à l'Ordre + RE2020 !");
    }

    if (state.habitat === "tiny" || state.habitat === "yourte") {
      steps.push("Attention en zone U : le règlement du PLU impose souvent des règles d'aspect extérieur (toiture, matériaux, hauteur) pouvant bloquer une yourte ou un bardage atypique — vérifiez avant dépôt !");
    }

    if (state.protectedArea) {
      steps.push("Secteur protégé (ABF / monument historique < 500 m) : avis obligatoire de l'Architecte des Bâtiments de France, matériaux/teintes imposés, délais rallongés.");
    }
    steps.push("Conformités avant emménagement : étude de sol ELAN G1 (zone argileuse), Consuel (électricité NF C 15-100), SPANC (assainissement autonome / eaux grises).");
    steps.push("Revente après autoconstruction : responsabilité décennale personnelle pendant 10 ans.");
    return { status, headline, permit, steps };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Assistant indicatif";
    }
    const vSurf = host.querySelector("[data-v-surface]");
    if (vSurf) vSurf.textContent = `${state.surface} m²`;
    const vDur = host.querySelector("[data-v-durationMonths]");
    if (vDur) vDur.textContent = `${state.durationMonths} mois/an`;

    const r = evaluate();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Démarche principale</span>
            <strong class="calc-kpi-val">${escapeHtml(r.permit)}</strong>
            <small>Cadre indicatif France</small>
          </div>
          <div class="calc-kpi" style="grid-column: span 2;">
            <span class="calc-kpi-label">Diagnostic du projet</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;">${escapeHtml(r.headline)}</strong>
            <small>Vérifier systématiquement le PLU et un CUb en mairie</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.status === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-reglementation-habitat", { zone: state.zone, habitat: state.habitat });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Assistant urbanisme • Chapitre 29.3</p>
        <h3>Vérifier les démarches légales selon votre zone PLU, habitat et surface</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Type d'habitat</span>
        <select class="season-select" data-s="habitat">
          <option value="maison">Maison fixe</option>
          <option value="cabane">Cabane en bois / atelier clos</option>
          <option value="tiny">Tiny house sur remorque</option>
          <option value="yourte">Yourte / roulotte démontable</option>
          <option value="rml">Mobile home (RML)</option>
          <option value="van">Camionnette / van aménagé</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Zone PLU du terrain</span>
        <select class="season-select" data-s="zone">
          <option value="U">Zone U (urbaine / constructible)</option>
          <option value="AU">Zone AU (à urbaniser)</option>
          <option value="STECAL">Pastille STECAL (habitats démontables)</option>
          <option value="A">Zone A (agricole)</option>
          <option value="N">Zone N (naturelle)</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Surface de plancher : <strong data-v-surface></strong></span>
        <input type="range" min="4" max="200" step="2" value="${state.surface}" data-r="surface" />
      </label>
      <label class="lab-field">
        <span>Présence sur le terrain : <strong data-v-durationMonths></strong></span>
        <input type="range" min="1" max="12" step="1" value="${state.durationMonths}" data-r="durationMonths" />
      </label>
    </div>
    <label style="display:inline-flex;align-items:center;gap:0.5rem;margin-top:0.65rem;font-size:0.92rem;cursor:pointer;">
      <input type="checkbox" data-c="protectedArea" />
      <span>Secteur protégé (ABF / monument historique à &lt; 500 m)</span>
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
  const chk = host.querySelector('[data-c="protectedArea"]');
  if (chk) {
    chk.addEventListener("change", () => {
      state.protectedArea = chk.checked;
      markInteracted();
      update();
    });
  }

  update();
}
