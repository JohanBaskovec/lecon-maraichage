import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-engrais-verts"]');

if (host) {
  let state = {
    season: "automne_tot",
    nextFamily: "fruits",
    soilIssue: "compacte",
    climate: "tempere",
    surfaceM2: 12.8,
  };
  let done = isExerciseCompletedLocal("atelier-engrais-verts");

  function recommend(s) {
    const avoidBrassica = s.nextFamily === "choux";
    const avoidLegume = s.nextFamily === "legumineuses";
    const mildWinter = s.climate === "oceanique" || s.climate === "mediterraneen";

    let mixName = "";
    let species = [];
    let destruction = "";
    let waitNote = "Attendez 2 à 3 semaines avant un semis fin (carotte/radis), ou 7–10 jours avant un repiquage en motte.";

    if (s.season === "ete") {
      mixName = "Mélange express d'interculture (6–8 semaines)";
      species = [
        { name: "Sarrasin (blé noir)", gPerM2: 4.5, role: "Couverture éclair en 10 j, bloque adventices" },
        { name: "Phacélie", gPerM2: 0.4, role: "Chevelu fin, mellifère, 100 % neutre en rotation" },
      ];
      destruction =
        "Fauchage manuel au ras vers 5 semaines (7 à 10 jours après le début de floraison du sarrasin, qui démarre dès 3–4 semaines en été, avant toute graine mûre !), puis laisser en paillis sur place.";
    } else if (s.season === "automne_tardif") {
      mixName = avoidLegume
        ? "Couvert rustique d'hiver sans Fabacées (seigle + céréale d'hiver)"
        : "Biomax rustique d'hiver (seigle + légumineuse)";
      if (avoidLegume) {
        species = [
          { name: "Seigle d'hiver", gPerM2: 10.0, role: "Chevelu racinaire dense, résiste à −20 °C" },
          { name: "Avoine d'hiver (ou orge d'hiver)", gPerM2: 6.0, role: "Couverture hivernale rustique sans légumineuse (résiste à −10/−12 °C)" },
        ];
      } else {
        species = [
          { name: "Seigle d'hiver", gPerM2: 9.0, role: "Tuteur vertical & carbone structurant (humus)" },
          { name: "Vesce velue (ou trèfle incarnat : ~1,2 g/m²)", gPerM2: 3.0, role: "Fixe N₂ atmosphérique (+80 à 120 uN/ha)" },
        ];
      }
      destruction =
        "Espèces non gélives : en avril-mai à la floraison/épiaison, fauchez au ras ou couchez à la planche, puis posez une bâche d'occultation opaque 3 semaines (zéro repousse) !";
    } else {
      // automne_tot (fin août - sept)
      if (s.soilIssue === "compacte" && !avoidBrassica && !avoidLegume) {
        mixName = "Biomax décompactant profond (pivots + chevelu)";
        species = [
          { name: "Féverole de printemps (ou pois fourrager de printemps)", gPerM2: 9.0, role: "Pivot puissant + fixation d'azote N₂ (gélif sous −7/−8 °C ; la féverole d'hiver tient jusqu'à −12/−15 °C)" },
          { name: "Radis fourrager (daïkon)", gPerM2: 0.5, role: "Fissure la semelle compactée jusqu'à 45 cm" },
          { name: "Phacélie", gPerM2: 0.3, role: "Agrégation grumeleuse de surface" },
        ];
      } else if (avoidBrassica) {
        mixName = "Biomax hivernal sans Brassicacées (spécial avant Choux)";
        species = [
          { name: "Avoine de printemps", gPerM2: 6.0, role: "Chevelu dense, gélif sous −6 °C" },
          { name: "Pois fourrager de printemps (ou vesce de printemps : ~3,5 g/m²)", gPerM2: 8.0, role: "Apport d'azote pour les futurs choux gourmands, gélif sous −6 °C" },
          { name: "Phacélie", gPerM2: 0.4, role: "Neutre vis-à-vis des choux (zéro risque hernie)" },
        ];
      } else if (avoidLegume) {
        mixName = "Couvert piège à nitrates sans Fabacées (avant Haricots/Pois)";
        species = [
          { name: "Avoine de printemps", gPerM2: 7.0, role: "Structure les grumeaux et capte les nitrates" },
          { name: "Moutarde blanche", gPerM2: 0.6, role: "Levée éclair 4 j + pompe à nitrates (CIPAN)" },
          { name: "Phacélie", gPerM2: 0.4, role: "Neutre et mellifère" },
        ];
      } else {
        mixName = "Biomax gélif « zéro effort » pour printemps précoce";
        species = [
          { name: "Avoine de printemps", gPerM2: 7.0, role: "Chevelu dense anti-battance" },
          { name: "Moutarde blanche (ou radis fourrager)", gPerM2: 0.5, role: "Pompe à nitrates d'automne" },
          { name: "Phacélie", gPerM2: 0.4, role: "Humus fin et fleurs d'automne" },
        ];
      }
      destruction = mildWinter
        ? "Attention climat doux (océanique/méditerranéen) : le gel risque de ne pas tout tuer ! Prévoyez un fauchage à la floraison suivi d'une bâche opaque 3 semaines si le couvert repart en mars."
        : "Destruction naturelle par le gel hivernal (−5 à −7 °C) : au printemps, écartez simplement le paillis sec couché pour semer ou planter. En hiver doux (> −7/−8 °C, surtout avec la féverole), fauchez à la floraison ou occultez 3 semaines au printemps.";
    }

    const speciesWithGrams = species.map((sp) => ({
      ...sp,
      grams: Math.max(1, Math.round(s.surfaceM2 * sp.gPerM2)),
    }));
    const doseGPerM2 = Number(species.reduce((acc, sp) => acc + sp.gPerM2, 0).toFixed(1));
    const totalGrams = speciesWithGrams.reduce((acc, sp) => acc + sp.grams, 0);
    return { mixName, species: speciesWithGrams, doseGPerM2, totalGrams, destruction, waitNote };
  }

  function update() {
    const rec = recommend(state);
    const vSurf = host.querySelector("[data-v-surfaceM2]");
    if (vSurf) vSurf.textContent = `${state.surfaceM2.toFixed(1).replace(".", ",")} m²`;
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Formule validée" : "Simulateur biomax";
    }
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="lab-diagnosis is-ok" aria-live="polite">
          <p><strong>${escapeHtml(rec.mixName)}</strong> — Dose totale : <strong>${rec.totalGrams} g de graines</strong> (${String(rec.doseGPerM2).replace(".", ",")} g/m²)</p>
          <ul>
            ${rec.species
              .map(
                (sp) =>
                  `<li><strong>${escapeHtml(sp.name)} (${String(sp.gPerM2).replace(".", ",")} g/m² · ${sp.grams} g)</strong> — ${escapeHtml(sp.role)}</li>`
              )
              .join("")}
          </ul>
          <p><strong>Destruction manuelle recommandée :</strong> ${escapeHtml(rec.destruction)}</p>
          <p><small>${escapeHtml(rec.waitNote)}</small></p>
        </div>
      `;
    }
    const btn = host.querySelector('[data-action="save"]');
    if (btn) {
      btn.textContent = done ? "✓ Formule d'engrais vert validée" : "Valider ma formule d'engrais vert";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Formulateur biomax • Chapitre 12.1</p>
          <h3>Concevoir votre couvert végétal &amp; sa destruction manuelle</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Fenêtre de semis</span>
          <select class="season-select" data-f="season">
            <option value="ete" ${state.season === "ete" ? "selected" : ""}>Interculture d'été (juin–août, 6–8 semaines)</option>
            <option value="automne_tot" ${state.season === "automne_tot" ? "selected" : ""}>Fin d'été / début automne (fin août–septembre)</option>
            <option value="automne_tardif" ${state.season === "automne_tardif" ? "selected" : ""}>Automne tardif (octobre → plantation mai)</option>
          </select>
        </label>

        <label class="lab-field">
          <span>Culture suivante prévue</span>
          <select class="season-select" data-f="nextFamily">
            <option value="fruits" ${state.nextFamily === "fruits" ? "selected" : ""}>Fruits gourmands (tomate, courgette, courge)</option>
            <option value="racines" ${state.nextFamily === "racines" ? "selected" : ""}>Racines / feuilles (carotte, laitue, poireau)</option>
            <option value="choux" ${state.nextFamily === "choux" ? "selected" : ""}>Brassicacées (choux, brocolis, radis)</option>
            <option value="legumineuses" ${state.nextFamily === "legumineuses" ? "selected" : ""}>Fabacées (haricots, petits pois)</option>
          </select>
        </label>

        <label class="lab-field">
          <span>État prioritaire de la planche</span>
          <select class="season-select" data-f="soilIssue">
            <option value="equilibre" ${state.soilIssue === "equilibre" ? "selected" : ""}>Sol déjà vivant (entretien)</option>
            <option value="compacte" ${state.soilIssue === "compacte" ? "selected" : ""}>Sol lourd / compacté à décompacter</option>
          </select>
        </label>

        <label class="lab-field">
          <span>Climat hivernal</span>
          <select class="season-select" data-f="climate">
            <option value="tempere" ${state.climate === "tempere" ? "selected" : ""}>Tempéré (gels −6 à −10 °C)</option>
            <option value="continental" ${state.climate === "continental" ? "selected" : ""}>Continental / Montagne (gels forts)</option>
            <option value="oceanique" ${state.climate === "oceanique" ? "selected" : ""}>Océanique (hivers doux)</option>
            <option value="mediterraneen" ${state.climate === "mediterraneen" ? "selected" : ""}>Méditerranéen (hivers très doux)</option>
          </select>
        </label>

        <label class="lab-field">
          <span>Surface à couvrir : <strong data-v-surfaceM2>${state.surfaceM2.toFixed(1).replace(".", ",")} m²</strong></span>
          <input type="range" min="3.2" max="100" step="3.2" value="${state.surfaceM2}" data-f="surfaceM2" />
        </label>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-action="save"></button>
      </div>
    `;

    update();

    host.querySelectorAll("[data-f]").forEach((el) => {
      const ev = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(ev, () => {
        const key = el.dataset.f;
        state[key] = key === "surfaceM2" ? Number(el.value) : el.value;
        update();
      });
    });

    host.querySelector('[data-action="save"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        const rec = recommend(state);
        recordExerciseComplete("atelier-engrais-verts", { ...state, mixName: rec.mixName });
        update();
      }
    });
  }

  init();
}
