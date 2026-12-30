import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-fermentations-pro"]');

if (host) {
  const RECIPES = {
    tofu: { label: "Tofu maison (soja jaune + nigari MgCl₂)", unit: "g de soja sec", min: 200, max: 2000, step: 100, def: 500 },
    tempeh: { label: "Tempeh (Rhizopus oligosporus sur soja / pois chiches)", unit: "g de légumineuses sèches", min: 250, max: 2000, step: 250, def: 500 },
    miso_doux: { label: "Miso jeune / doux (3–4 mois, sel 6 %)", unit: "g de légumineuses sèches", min: 250, max: 3000, step: 250, def: 1000 },
    miso_garde: { label: "Miso de garde paysan (12–18 mois, sel 11 %)", unit: "g de légumineuses sèches", min: 250, max: 3000, step: 250, def: 1000 },
    kefir: { label: "Kéfir d'eau / tibicos (boisson pétillante)", unit: "L d'eau minéralisée", min: 1, max: 10, step: 1, def: 2 },
    kombucha: { label: "Kombucha au thé (SCOBY)", unit: "L d'infusion de thé", min: 1, max: 10, step: 1, def: 3 },
    biere: { label: "Bière paysanne tout-grain (BIAB)", unit: "L de bière visés", min: 5, max: 30, step: 5, def: 15 },
  };

  const state = {
    recipe: "tempeh",
    qty: 500,
  };

  let done = isExerciseCompletedLocal("atelier-fermentations-pro");
  let interactions = 0;

  function compute() {
    const q = state.qty;
    let temp = "";
    let duration = "";
    let keyRatio = "";
    let status = "ok";
    const weights = [];
    const safety = [];

    if (state.recipe === "tofu") {
      const waterL = (q * 7.5) / 1000;
      const nigariG = Math.round(q * 0.018 * 10) / 10;
      const lemonMl = Math.round(q * 0.12);
      const yieldG = Math.round(q * 1.45);
      temp = "Cuisson 100 °C → Coagulation 75–80 °C";
      duration = "Trempage 12–16 h + 45 min";
      keyRatio = `${nigariG.toString().replace(".", ",")} g de nigari (MgCl₂) · ou ${lemonMl} mL de citron`;
      weights.push(`Soja jaune sec bio : ${q} g (trempé 12–16 h) + ${waterL.toFixed(1).replace(".", ",")} L d'eau totale pour broyage/extraction.`);
      weights.push(`Coagulant : ${nigariG.toString().replace(".", ",")} g de nigari (MgCl₂) dilués dans ${Math.round(q * 0.3)} mL d'eau tiède — ou ${lemonMl} mL de jus de citron/vinaigre.`);
      weights.push(`Rendement estimé : ~${yieldG} g de tofu ferme (+ ~${Math.round(q * 1.1)} g d'okara valorisable en cuisine).`);
      safety.push("Faire bouillir le lait de soja 10 à 15 min impérativement pour détruire les facteurs antitrypsiques et déplier les protéines.");
      safety.push("Coaguler hors du feu entre 75 et 80 °C, reposer 12–15 min sans remuer puis presser ; conserver au frais dans l'eau renouvelée (4–5 j maximum).");
    } else if (state.recipe === "tempeh") {
      const cookedG = Math.round(q * 2.1);
      const vinegarMl = Math.round((cookedG / 1000) * 20);
      const starterG = Math.max(1.5, Math.round((cookedG / 1000) * 2.5 * 10) / 10);
      temp = "30–32 °C (attention surchauffe > 38 °C)";
      duration = "36 à 48 h (aérobie)";
      keyRatio = `${vinegarMl} mL de vinaigre + ${starterG.toString().replace(".", ",")} g de ragi`;
      weights.push(`Légumineuses sèches (soja, pois chiches ou lupin) : ${q} g → ~${cookedG} g cuites al dente et intégralement décortiquées.`);
      weights.push(`Acidification : ${vinegarMl} mL de vinaigre (5 %) sur graines refroidies (< 35 °C) et parfaitement séchées en surface.`);
      weights.push(`Inoculum : ${starterG.toString().replace(".", ",")} g de ferment Rhizopus oligosporus (ragi tempeh), en galettes de 2–3 cm maximum dans sacs perforés tous les 2 cm.`);
      safety.push("Couper/baisser le chauffage vers 18–24 h : la thermogenèse du mycélium peut faire grimper le cœur au-dessus de 40 °C.");
      safety.push("✓ Bon : feutre blanc cotonneux ferme, odeur de champignon (légères taches gris-noir = sporulation normale). ✗ JETER si odeur d'ammoniaque, texture gluante ou taches roses/vertes/orange ! Toujours cuire avant consommation.");
    } else if (state.recipe === "miso_doux" || state.recipe === "miso_garde") {
      const isLong = state.recipe === "miso_garde";
      const cookedLegG = Math.round(q * 2.2);
      const kojiG = Math.round(isLong ? cookedLegG * 0.9 : cookedLegG * 1.4);
      const baseMass = cookedLegG + kojiG;
      const saltPct = isLong ? 0.11 : 0.06;
      const saltG = Math.round(baseMass * saltPct);
      const totalG = baseMass + saltG;
      temp = "15–22 °C (cave / placard stable)";
      duration = isLong ? "12 à 18 mois" : "2 à 4 mois";
      keyRatio = `${Math.round(saltPct * 100)} % de sel marin (${saltG} g) · lest ~${(totalG / 1000).toFixed(1).replace(".", ",")} kg`;
      weights.push(`Légumineuses sèches (pois chiches, fèves, haricots ou soja) : ${q} g → ~${cookedLegG} g cuites très tendres et écrasées.`);
      weights.push(`Koji (riz ou orge ensemencé d'Aspergillus oryzae) : ${kojiG} g.`);
      weights.push(`Sel marin non iodé : ${saltG} g (${Math.round(saltPct * 100)} % de la masse) + un peu d'eau de cuisson si pâte trop sèche.`);
      weights.push(`Masse totale en jarre : ~${(totalG / 1000).toFixed(2).replace(".", ",")} kg → poser un lest propre d'environ ${(totalG / 1000).toFixed(1).replace(".", ",")} kg pour faire remonter le tamari.`);
      safety.push("Tasser vigoureusement par boules sans aucune poche d'air ; saupoudrer un fin voile de sel en bordure de surface.");
      safety.push(isLong ? "Sel à 11 % = haute stabilité longue garde ; écumer si fine levure blanche Kahm en surface." : "Sel à 6 % = miso doux rapide : dès 2–4 mois, stocker au réfrigérateur pour éviter qu'il ne s'acidifie ou moisisse.");
    } else if (state.recipe === "kefir") {
      const sugarG = q * 50;
      const grainsG = q * 40;
      temp = "20–25 °C (pH final < 4,2)";
      duration = "F1 : 24–48 h · F2 : 24–48 h";
      keyRatio = `${sugarG} g de sucre (5 %) + ${grainsG} g de grains`;
      weights.push(`Eau non chlorée et minéralisée : ${q} L (le calcium nourrit les grains — éviter l'eau osmosée pure).`);
      weights.push(`Sucre (blond/canne) : ${sugarG} g · Grains de kéfir (tibicos) : ${grainsG} g · ${q} rondelle(s) de citron bio + ${q} figue(s) sèche(s).`);
      safety.push("⚠ F2 uniquement en bouteilles rondes épaisses résistantes à la pression (bouchon mécanique bière/limonade — JAMAIS bouteille carrée ni verre fin !).");
      safety.push("Réfrigérer dès la prise de mousse ; rappeler la présence naturelle de 0,5 à 1,5 % vol. d'alcool résiduel.");
    } else if (state.recipe === "kombucha") {
      const teaG = q * 6;
      const sugarG = q * 70;
      const starterMl = q * 150;
      temp = "20–26 °C (aérobie sous tissu)";
      duration = "F1 : 7–14 jours · F2 : 2–4 jours";
      keyRatio = `${sugarG} g de sucre (7 %) + ${starterMl} mL de ferment acide`;
      weights.push(`Eau infusée : ${q} L + ${teaG} g de vrai thé noir/vert (sans huiles essentielles) + ${sugarG} g de sucre dissous.`);
      weights.push(`Refroidir sous 28 °C, puis ajouter impérativement ${starterMl} mL de kombucha mature (15 % de ferment pour pH initial < 4,5) + 1 mère SCOBY.`);
      safety.push("Couvrir d'un linge respirant maintenu à l'élastique (les bactéries acétiques exigent O₂) ; pH cible final 2,8–3,5.");
      safety.push("✗ Toute moisissure sèche/poilue (verte, bleue, noire) en surface = tout jeter (mère + liquide). ⚠ F2 en bouteille pression uniquement ; alcool résiduel 0,5–2 % vol.");
    } else {
      // biere
      const maltKg = Math.round(q * 0.24 * 10) / 10;
      const mashWaterL = Math.round(q * 1.35 * 10) / 10;
      const hopsG = Math.round(q * 2.5);
      const primeSugarG = q * 6;
      temp = "Empâtage 65–68 °C · Fermentation 18–22 °C";
      duration = "Brassage 4 h · Fermentation 2–3 semaines";
      keyRatio = `${maltKg.toString().replace(".", ",")} kg de malt · resucrage strict ${primeSugarG} g (6 g/L)`;
      weights.push(`Malt d'orge concassé (Pale/Pilsner) : ${maltKg.toString().replace(".", ",")} kg dans ~${mashWaterL.toString().replace(".", ",")} L d'eau (méthode BIAB, empâtage 60 min à 65–68 °C).`);
      weights.push(`Houblon : ~${hopsG} g au total (ex. 60 % à 60 min d'ébullition pour amertume/antisepsie, 40 % à 10 min pour arômes).`);
      weights.push(`Levure de bière (Saccharomyces cerevisiae) : 1 sachet réhydraté après refroidissement rapide < 25 °C · Resucrage à l'embouteillage : strictement ${primeSugarG} g de sucre (6 g/L maximum).`);
      safety.push("Ne jamais dépasser 75 °C à l'empâtage (dénaturation des amylases) et refroidir vite sous 25 °C avant d'ensemencer sous barboteur.");
      safety.push("⚠ Vérifier une densité stable 3 jours avant d'embouteiller et ne jamais dépasser 6–7 g/L de sucre (risque d'explosion). Brassage domestique sans vente uniquement ; l'abus d'alcool est dangereux pour la santé.");
    }

    return { temp, duration, keyRatio, status, weights, safety };
  }

  function syncSlider() {
    const rec = RECIPES[state.recipe];
    const slider = host.querySelector('[data-r="qty"]');
    const unitEl = host.querySelector("[data-unit-label]");
    if (slider) {
      slider.min = String(rec.min);
      slider.max = String(rec.max);
      slider.step = String(rec.step);
      slider.value = String(state.qty);
    }
    if (unitEl) unitEl.textContent = rec.unit;
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Formulateur biochimique";
    }
    const rec = RECIPES[state.recipe];
    const vQty = host.querySelector("[data-v-qty]");
    if (vQty) vQty.textContent = `${state.qty} ${rec.unit}`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Fenêtre thermique</span>
            <strong class="calc-kpi-val" style="font-size:0.98rem;">${escapeHtml(r.temp)}</strong>
            <small>Température critique du procédé</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Durée repère</span>
            <strong class="calc-kpi-val" style="font-size:0.98rem;">${escapeHtml(r.duration)}</strong>
            <small>Temps actif d'incubation / affinage</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Dosage clé</span>
            <strong class="calc-kpi-val" style="font-size:0.98rem;">${escapeHtml(r.keyRatio)}</strong>
            <small>Verrouillage chimique / biologique</small>
          </div>
        </div>
        <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
          <strong>Formulation exacte de votre tournée :</strong>
          <ul style="margin:0.4rem 0 0.65rem;padding-left:1.2rem;">
            ${r.weights.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}
          </ul>
          <strong>Points de contrôle &amp; sécurité sanitaire :</strong>
          <ul style="margin:0.4rem 0 0;padding-left:1.2rem;">
            ${r.safety.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-fermentations-pro", { recipe: state.recipe, qty: state.qty });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Fermentations &amp; protéines • Chapitre 27.4</p>
        <h3>Formulateur de tournée : masses exactes, sel/coagulant, températures &amp; contrôles de sécurité</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Préparation choisie</span>
        <select class="season-select" data-s="recipe">
          ${Object.entries(RECIPES).map(([k, v]) => `<option value="${k}" ${state.recipe === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Taille de tournée (<span data-unit-label></span>) : <strong data-v-qty></strong></span>
        <input type="range" min="250" max="2000" step="250" value="${state.qty}" data-r="qty" />
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state.recipe = sel.value;
      state.qty = RECIPES[state.recipe].def;
      syncSlider();
      markInteracted();
      update();
    });
  });
  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state.qty = Number(inp.value);
      markInteracted();
      update();
    });
  });

  syncSlider();
  update();
}
