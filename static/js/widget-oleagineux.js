import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-oleagineux"]');

if (host) {
  // oilLPerKg = litres d'huile extraite à froid par kg de matière première prête à presser (ou en coque/fruit selon libellé)
  const OILS = {
    noix: {
      label: "Noix (cerneaux décortiqués secs — arbre vivace ★)",
      inputNote: "cerneaux secs (~44 % du poids des noix en coque)",
      kgPerM2: 0.16, // cerneaux secs / m² de projection couronne d'un noyer adulte
      oilLPerKg: 0.46,
      cakeRatio: 0.54,
      smokeC: 160,
      use: "Cru uniquement (salades, finition) — riche en oméga-3",
      storage: "3–6 mois · verre ambré AU RÉFRIGÉRATEUR",
      cakeUse: "Farine de noix pâtissière (gâteaux, pains) ou volaille",
      pressNote: "Moulin collectif (meule + presse) idéal dès 30–50 kg de cerneaux, ou presse manuelle à vis sans préchauffe excessive. Zéro labour annuel !",
      fragile: true,
    },
    noisette: {
      label: "Noisette (amandons secs — arbuste vivace ★)",
      inputNote: "amandons secs (~42 % du poids en coque)",
      kgPerM2: 0.13,
      oilLPerKg: 0.48,
      cakeRatio: 0.52,
      smokeC: 205,
      use: "Cru gastronomique & cuisson douce (riche en acide oléique)",
      storage: "6–9 mois · verre ambré au frais (< 12 °C)",
      cakeUse: "Farine de noisette (biscuits, brioches) ou pâtée volaille",
      pressNote: "Très riche en acide oléique mono-insaturé (plus stable que la noix). Arbre/haie fruitière rustique en sol vivant.",
      fragile: false,
    },
    tournesol_oleique: {
      label: "Tournesol oléique (graines noires sèches à 8 % H₂O)",
      inputNote: "graines sèches propres (avec ou sans coque fine)",
      kgPerM2: 0.22,
      oilLPerKg: 0.30,
      cakeRatio: 0.70,
      smokeC: 215,
      use: "Cuisson quotidienne, poêle & friture douce (acide oléique > 80 %)",
      storage: "9–12 mois · verre ambré, cave fraîche et sombre",
      cakeUse: "Complément protéiné volaille (20–30 % de protéines) ou engrais azoté",
      pressNote: "Attention aux oiseaux (mésanges, chardonnerets) à la maturité ! Protégez les capitules avec des sacs de tulle ou récoltez dès que le dos jaunit.",
      fragile: false,
    },
    colza: {
      label: "Colza (graines sèches à 8 % H₂O)",
      inputNote: "graines noires criblées très propres",
      kgPerM2: 0.24,
      oilLPerKg: 0.33,
      cakeRatio: 0.67,
      smokeC: 190,
      use: "Assaisonnement à froid (bon ratio oméga-6/oméga-3) ; éviter friture vive",
      storage: "6–8 mois · verre ambré au frais (réfrigérateur conseillé après ouverture)",
      cakeUse: "Alimentation animale ou engrais organique azoté",
      pressNote: "Vigilance en bio sans insecticides : très sensible aux altises à l'automne et aux méligèthes au printemps — plus délicat que la cameline.",
      fragile: true,
    },
    cameline: {
      label: "Cameline (graines dorées — ultra-rustique ★)",
      inputNote: "graines minuscules séchées à 7–8 % H₂O",
      kgPerM2: 0.15,
      oilLPerKg: 0.27,
      cakeRatio: 0.73,
      smokeC: 155,
      use: "CRU STRICTEMENT (~35 % oméga-3 ALA — ne JAMAIS chauffer !)",
      storage: "3–5 mois · petit flacon ambré AU RÉFRIGÉRATEUR dès décantation",
      cakeUse: "Volaille (enrichit les œufs en oméga-3 !) ou engrais azoté",
      pressNote: "Championne du zéro intrant : pousse sur sol pauvre, résiste aux ravageurs et sert de tuteur naturel aux lentilles (Ch. 17.3) !",
      fragile: true,
    },
    pavot: {
      label: "Pavot / œillette (graines sèches)",
      inputNote: "graines sèches mûres (sans latex vert)",
      kgPerM2: 0.11,
      oilLPerKg: 0.35,
      cakeRatio: 0.65,
      smokeC: 175,
      use: "Cru gastronomique, pâtisserie & peinture/entretien bois",
      storage: "4–6 mois · verre ambré au frais (riche en oméga-6)",
      cakeUse: "Pâtisserie (graines déshuilées) ou volaille",
      pressNote: "Huile claire et fine, très prisée autrefois dans le Nord de la France. Vérifier les variétés alimentaires autorisées (Papaver somniferum œillette).",
      fragile: true,
    },
    olive: {
      label: "Olive (fruits frais — zone méditerranéenne)",
      inputNote: "olives fraîches pressées sous 48 h (moulin collectif)",
      kgPerM2: 0.55,
      oilLPerKg: 0.17,
      cakeRatio: 0.80,
      smokeC: 210,
      use: "Cru, cuisson quotidienne & savonnerie à froid (SAP 0,134, Ch. 29.5)",
      storage: "12–18 mois · bidon inox ou verre ambré à 14–18 °C (hors réfrigérateur)",
      cakeUse: "Grignons compostés (attention acidité/polyphénols : composter 6+ mois)",
      pressNote: "Ne se presse pas dans une petite presse à vis sèche (Piteba) : exige un moulin à huile (broyage + malaxage + presse ou décanteur).",
      fragile: false,
    },
  };

  const state = {
    species: "noix",
    mode: "kg",
    qty: 20,
  };

  let done = isExerciseCompletedLocal("atelier-oleagineux");
  let interactions = 0;

  function compute() {
    const o = OILS[state.species];
    const kgRaw = state.mode === "kg" ? state.qty : state.qty * o.kgPerM2;
    const areaEq = state.mode === "m2" ? state.qty : state.qty / o.kgPerM2;
    const oilL = kgRaw * o.oilLPerKg;
    const cakeKg = kgRaw * o.cakeRatio;
    // 1 adulte ≈ 20 L d'huile / an (~55 g lipides ajoutés/j)
    const adultYearPct = Math.round((oilL / 20) * 100);
    const bottles75 = (oilL / 0.75).toFixed(1).replace(".", ",");
    const alerts = [
      `Matière première : ${kgRaw.toFixed(1).replace(".", ",")} kg de ${o.inputNote} (surface équivalente ≈ ${Math.round(areaEq)} m²).`,
      `Point de fumée ≈ ${o.smokeC} °C → ${o.use}.`,
      `Conservation impérative : ${o.storage} (décantation 7–15 jours au calme avant soutirage ; jamais de bouteille transparente en plein jour !).`,
      `Valorisation du tourteau (~${cakeKg.toFixed(1).replace(".", ",")} kg) : ${o.cakeUse}.`,
      o.pressNote,
    ];
    return { o, kgRaw, areaEq, oilL, cakeKg, adultYearPct, bottles75, alerts };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur pressage";
    }
    const qtyInput = host.querySelector('[data-r="qty"]');
    const qtyLabel = host.querySelector("[data-l-qty]");
    const vQty = host.querySelector("[data-v-qty]");
    if (qtyInput && qtyLabel && vQty) {
      if (state.mode === "kg") {
        qtyInput.min = "2";
        qtyInput.max = "100";
        qtyInput.step = "2";
        if (state.qty > 100) state.qty = 20;
        qtyInput.value = String(state.qty);
        qtyLabel.textContent = "Poids récolté : ";
        vQty.textContent = `${state.qty} kg`;
      } else {
        qtyInput.min = "20";
        qtyInput.max = "600";
        qtyInput.step = "10";
        if (state.qty < 20) state.qty = 100;
        qtyInput.value = String(state.qty);
        qtyLabel.textContent = "Surface dédiée : ";
        vQty.textContent = `${state.qty} m²`;
      }
    }

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Huile vierge pressée à froid</span>
            <strong class="calc-kpi-val">${r.oilL.toFixed(2).replace(".", ",")} L</strong>
            <small>≈ ${r.bottles75} bouteille${r.oilL / 0.75 >= 2 ? "s" : ""} de 75 cL (${r.adultYearPct} % du besoin annuel d'un adulte)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Tourteau valorisable</span>
            <strong class="calc-kpi-val">${r.cakeKg.toFixed(1).replace(".", ",")} kg</strong>
            <small>Riche en protéines &amp; résidu lipidique</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Point de fumée &amp; garde</span>
            <strong class="calc-kpi-val">≈ ${r.o.smokeC} °C</strong>
            <small>${r.o.fragile ? "⚠ Polyinsaturée (oméga-3/6) / cru + au frais" : "✓ Stable / cuisson possible"}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.o.fragile ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-oleagineux", { species: state.species, mode: state.mode, qty: state.qty });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Oléagineux &amp; pressage à froid • Chapitre 17.4</p>
        <h3>Calculateur de pressage d'huile : rendement en litres, tourteau, point de fumée &amp; garde</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Espèce oléagineuse</span>
        <select class="season-select" data-s="species">
          ${Object.entries(OILS).map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Mode de calcul</span>
        <select class="season-select" data-s="mode">
          <option value="kg" selected>À partir d'un poids récolté (kg)</option>
          <option value="m2">À partir d'une surface cultivée (m²)</option>
        </select>
      </label>
      <label class="lab-field">
        <span><span data-l-qty>Poids récolté : </span><strong data-v-qty></strong></span>
        <input type="range" min="2" max="100" step="2" value="${state.qty}" data-r="qty" />
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      if (sel.dataset.s === "mode") {
        state.qty = state.mode === "kg" ? 20 : 120;
      }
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
