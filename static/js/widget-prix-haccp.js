import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-prix-haccp"]');

if (host) {
  const PRODUCT_TYPES = {
    legumes_vrac: { label: "Légumes frais en vrac (marché / ferme)", unit: "kg" },
    bocal_vegetal: { label: "Bocal végétal stérilisé (coulis, confiture, pickles)", unit: "bocal" },
    produit_frais: { label: "Produit transformé frais (soupe, jus cru, pesto)", unit: "pot" },
    contient_animal: { label: "Préparation contenant un ingrédient animal (œufs, crème…)", unit: "unité" },
  };

  const state = {
    productType: "bocal_vegetal",
    batchUnits: 100,
    directCosts: 260, // € matières premières + bocaux + énergie + quote-part fixes
    laborHours: 14, // heures totales (champ/lavage/transfo/étiquetage/vente)
    hourlyRate: 24, // € HT/h chargé visé
    lossPct: 10, // % invendus / casse / tri
    hasAllergens: true,
    directLocalOnly: true,
  };

  let done = isExerciseCompletedLocal("atelier-prix-haccp");
  let interactions = 0;

  function compute() {
    const prod = PRODUCT_TYPES[state.productType];
    const soldUnits = Math.max(1, Math.round(state.batchUnits * (1 - state.lossPct / 100)));
    const laborCost = state.laborHours * state.hourlyRate;
    const totalCost = state.directCosts + laborCost;
    const breakEven = totalCost / soldUnits;
    const recommendedMin = breakEven * 1.15; // +15 % marge de sécurité / réinvestissement
    const recommendedMax = breakEven * 1.25;

    const checklist = [];
    if (state.productType === "legumes_vrac") {
      checklist.push("Affichage étal obligatoire : dénomination, variété (si espèce normée : tomates, laitues, pommes…), catégorie, « Origine : France » (caractères ≥ taille du prix) et prix TTC au kg (ou pièce autorisée).");
      checklist.push("Balance homologuée métrologie légale (classe III, CE + M) avec vignette verte vérifiée tous les 2 ans.");
      checklist.push("Marché de plein vent : attestation MSA (ou carte de commerçant ambulant obligatoire dès le moindre achat-revente).");
    } else {
      checklist.push("8 mentions obligatoires INCO : dénomination exacte, liste des ingrédients par ordre décroissant, quantité nette (+ poids net égoutté si liquide), nom & adresse du producteur, conditions de conservation, numéro de lot (ex. L260814).");
      if (state.hasAllergens) {
        checklist.push("⚠ Présence d'allergène majeur : mettre obligatoirement en GRAS (ou MAJUSCULES/souligné) tout ingrédient issu des 14 allergènes majeurs (céleri, moutarde, gluten, soja, lait, œufs, fruits à coque, sésame, sulfites…).");
      } else {
        checklist.push("Vérifier l'absence totale des 14 allergènes majeurs (y compris épices composées, moutarde, céleri ou traces contaminantes).");
      }
      if (state.productType === "bocal_vegetal") {
        checklist.push("Date : DDM (« À consommer de préférence avant le… ») pour une conserve stérilisée stable + contrôle pH < 4,5 ou barème autoclave ≥ 115–121 °C (sécurité anti-botulisme).");
      } else {
        checklist.push("Date : DLC impérative (« À consommer jusqu'au JJ/MM/AAAA ») + respect strict de la chaîne du froid (0 à +4 °C, relevé quotidien dans le PMS).");
      }
      if (state.directLocalOnly) {
        checklist.push("Tableau nutritionnel : exemption artisanale INCO (Annexe V, point 19) en vente directe locale, UNIQUEMENT si aucune allégation (« sans sucre », « riche en… ») ne figure sur l'étiquette.");
      } else {
        checklist.push("Vente hors circuit artisanal local / grande distribution : tableau nutritionnel complet (énergie, glucides, lipides, protéines, sel) obligatoire.");
      }
      if (state.productType === "contient_animal") {
        checklist.push("⚠ Ingrédient d'origine animale : déclaration obligatoire DDPP (Cerfa 13984) + respect strict des dérogations vente directe (ou agrément sanitaire CE).");
      }
    }
    checklist.push("Hygiène & assurance : marche en avant (espace ou temps), eau potable, traçabilité des lots et contrat RC professionnelle / Exploitation actif.");

    return { prod, soldUnits, totalCost, breakEven, recommendedMin, recommendedMax, checklist };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur prix & INCO";
    }
    const setTxt = (attr, val) => {
      const el = host.querySelector(`[data-v-${attr}]`);
      if (el) el.textContent = val;
    };
    setTxt("batchUnits", `${state.batchUnits} unités`);
    setTxt("directCosts", `${state.directCosts} €`);
    setTxt("laborHours", `${state.laborHours} h`);
    setTxt("hourlyRate", `${state.hourlyRate} €/h`);
    setTxt("lossPct", `${state.lossPct} %`);

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Prix de revient réel (équilibre)</span>
            <strong class="calc-kpi-val">${r.breakEven.toFixed(2).replace(".", ",")} € / ${escapeHtml(r.prod.unit)}</strong>
            <small>${r.totalCost.toLocaleString("fr-FR")} € ÷ ${r.soldUnits} vendus</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Prix de vente conseillé (+15–25 %)</span>
            <strong class="calc-kpi-val">${r.recommendedMin.toFixed(2).replace(".", ",")}–${r.recommendedMax.toFixed(2).replace(".", ",")} €</strong>
            <small>Inclut marge de sécurité &amp; réinvestissement</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Part main-d'œuvre</span>
            <strong class="calc-kpi-val">${Math.round(((state.laborHours * state.hourlyRate) / r.totalCost) * 100)} %</strong>
            <small>${(state.laborHours * state.hourlyRate).toLocaleString("fr-FR")} € sur ${r.totalCost.toLocaleString("fr-FR")} €</small>
          </div>
        </div>
        <div class="lab-diagnosis ${state.productType === "contient_animal" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <strong>Liste de contrôle légale (étiquetage INCO, DGCCRF &amp; HACCP) :</strong>
          <ul style="margin:0.45rem 0 0;padding-left:1.2rem;">
            ${r.checklist.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-prix-haccp", {
        productType: state.productType,
        batchUnits: state.batchUnits,
        hourlyRate: state.hourlyRate,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Gestion &amp; conformité • Chapitre 22.3</p>
        <h3>Calculer son vrai prix de revient &amp; générer sa liste de contrôle étiquetage / HACCP</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Type de produit vendu</span>
        <select class="season-select" data-s="productType">
          ${Object.entries(PRODUCT_TYPES).map(([k, v]) => `<option value="${k}" ${state.productType === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Volume produit (lot) : <strong data-v-batchUnits></strong></span>
        <input type="range" min="10" max="300" step="10" value="${state.batchUnits}" data-r="batchUnits" />
      </label>
      <label class="lab-field">
        <span>Charges directes + quote-part fixes : <strong data-v-directCosts></strong></span>
        <input type="range" min="20" max="1000" step="10" value="${state.directCosts}" data-r="directCosts" />
      </label>
      <label class="lab-field">
        <span>Heures totales (récolte + lavage + vente) : <strong data-v-laborHours></strong></span>
        <input type="range" min="1" max="50" step="1" value="${state.laborHours}" data-r="laborHours" />
      </label>
      <label class="lab-field">
        <span>Taux horaire chargé visé : <strong data-v-hourlyRate></strong></span>
        <input type="range" min="14" max="40" step="1" value="${state.hourlyRate}" data-r="hourlyRate" />
      </label>
      <label class="lab-field">
        <span>Taux de pertes / invendus : <strong data-v-lossPct></strong></span>
        <input type="range" min="0" max="30" step="1" value="${state.lossPct}" data-r="lossPct" />
      </label>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:1rem;margin-top:0.65rem;font-size:0.92rem;">
      <label style="display:inline-flex;align-items:center;gap:0.45rem;cursor:pointer;">
        <input type="checkbox" data-c="hasAllergens" checked />
        <span>Contient un allergène majeur (ex. céleri, moutarde, gluten, soja…)</span>
      </label>
      <label style="display:inline-flex;align-items:center;gap:0.45rem;cursor:pointer;">
        <input type="checkbox" data-c="directLocalOnly" checked />
        <span>Vente directe locale artisanale sans allégation nutritionnelle</span>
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
  host.querySelectorAll("[data-c]").forEach((chk) => {
    chk.addEventListener("change", () => {
      state[chk.dataset.c] = chk.checked;
      markInteracted();
      update();
    });
  });

  update();
}
