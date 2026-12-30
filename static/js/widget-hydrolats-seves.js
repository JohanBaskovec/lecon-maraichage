import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-hydrolats-seves"]');

if (host) {
  const PROCESSES = {
    hydrolat: {
      label: "Hydrolat vapeur 1:1 (lavande, romarin, thym…)",
      unit: "kg de plantes fraîches",
      defaultQty: 5,
      min: 1,
      max: 40,
      step: 1,
    },
    seve_bouleau: {
      label: "Sève de bouleau fraîche (fin févr.–mars)",
      unit: "bouleaux adultes (Ø > 25 cm)",
      defaultQty: 2,
      min: 1,
      max: 10,
      step: 1,
    },
    sirop_erable: {
      label: "Sirop d'érable européen (sève ~1,5 %)",
      unit: "litres de sève brute",
      defaultQty: 60,
      min: 20,
      max: 200,
      step: 10,
    },
    sirop_pommes: {
      label: "Sirop de pommes / poires (sirop de Liège)",
      unit: "litres de jus pressé",
      defaultQty: 21,
      min: 7,
      max: 70,
      step: 7,
    },
    sirop_betterave: {
      label: "Sirop de betterave sucrière maison",
      unit: "kg de racines propres",
      defaultQty: 15,
      min: 5,
      max: 50,
      step: 5,
    },
    sel_stock: {
      label: "Réserve stratégique de sel marin (NaCl)",
      unit: "années d'autonomie visées",
      defaultQty: 3,
      min: 1,
      max: 10,
      step: 1,
    },
  };

  const state = {
    process: "hydrolat",
    qty: 5,
    household: 3,
    preserving: "standard",
  };

  let done = isExerciseCompletedLocal("atelier-hydrolats-seves");
  let interactions = 0;

  function fmt(n, digits = 1) {
    return n.toFixed(digits).replace(".", ",");
  }

  function compute() {
    const q = state.qty;
    const h = state.household;
    const intense = state.preserving === "intense";

    if (state.process === "hydrolat") {
      const hydroL = q * 1.0;
      const heMl = q * 8; // ordre de grandeur moyen lavande/romarin (~0,8 % = 8 mL/kg)
      return {
        ok: true,
        kpi1Label: "Hydrolat de qualité (ratio 1:1)",
        kpi1Val: `≈ ${fmt(hydroL, 1)} L`,
        kpi1Sub: `Trace d'HE en surface : ~${Math.round(heMl)} mL (1 L d'HE exige 50–300 kg !)`,
        kpi2Label: "Conditionnement & conservation",
        kpi2Val: "6–12 mois au réfrigérateur",
        kpi2Sub: "Verre teinté stérile rempli à ras (4–6 °C)",
        kpi3Label: "Cadre légal France (DGDDI)",
        kpi3Val: "Déclaration Douanes",
        kpi3Sub: "Zéro distillation d'alcool · zéro pression",
        notes: [
          `Arrêtez la collecte à ${fmt(hydroL, 1)} L pour ${q} kg de plantes fraîches (ratio 1:1) afin de garder un hydrolat parfumé et stable.`,
          "Légalité France (CGI art. 306) : toute acquisition ou détention d'un alambic impose une vérification/déclaration préalable auprès de votre bureau des Douanes (DGDDI). Distiller de l'alcool à domicile hors cadre légal est strictement interdit.",
          "Sécurité mécanique & hygiène : pression atmosphérique stricte (jamais de cuve verrouillée), inox alimentaire ou cuivre sans vert-de-gris, et jetez immédiatement tout flacon présentant filaments ou odeur aigre.",
        ],
      };
    }

    if (state.process === "seve_bouleau") {
      const dailyL = q * 1.5;
      const seasonL = Math.round(dailyL * 16);
      return {
        ok: true,
        kpi1Label: "Récolte respectueuse (16 j)",
        kpi1Val: `≈ ${seasonL} L / saison`,
        kpi1Sub: `Soit ~${fmt(dailyL, 1)} L/j maximum pour ${q} arbre(s) adulte(s)`,
        kpi2Label: "Perçage non traumatisant",
        kpi2Val: "1 trou Ø 6–8 mm",
        kpi2Sub: "Profondeur 3–4 cm maximum · rebouchage cheville bois",
        kpi3Label: "Conservation fraîche",
        kpi3Val: "3–5 j à 4 °C",
        kpi3Sub: "Ou lactofermentation douce naturelle",
        notes: [
          `Ne percez QUE des bouleaux vigoureux de diamètre > 25 cm (circonférence > 80 cm) avec l'accord du propriétaire ; jamais un jeune arbre !`,
          "Récoltez en fin février–mars avant le débourrement, dans un contenant ombragé fermé contre pluie et insectes, puis arrêtez dès que la sève se trouble ou que les feuilles percent.",
          "Rebouchez proprement avec une cheville de bois sec non traité arasée à l'écorce (jamais de mastic bitumineux) et laissez l'arbre reposer au moins 1 à 2 ans.",
        ],
      };
    }

    if (state.process === "sirop_erable") {
      const syrupL = q / 65; // moyenne érable européen (~1,5 % sucre)
      const woodKg = Math.round(q * 1.15);
      return {
        ok: false,
        kpi1Label: "Sirop obtenu (érable européen)",
        kpi1Val: `≈ ${fmt(syrupL, 2)} L`,
        kpi1Sub: `Ratio ~60–70 L de sève → 1 L (40 L sur érable à sucre)`,
        kpi2Label: "Bois sec consommé (foyer extérieur)",
        kpi2Val: `≈ ${woodKg} kg`,
        kpi2Sub: "Chaleur latente 0,63 kWh/L · rendement ~20 %",
        kpi3Label: "Verdict énergétique",
        kpi3Val: "Loisir / patrimoine",
        kpi3Sub: "Très énergivore face au miel ou au jus de pommes",
        notes: [
          `Évaporer ${q} L de sève d'érable européen (1–1,5 % sucre) donne seulement ~${fmt(syrupL, 2)} L de sirop pour ~${woodKg} kg de bois sec fendu !`,
          "Travaillez toujours en extérieur sous auvent ventilé (évaporation massive d'humidité qui ruinerait les plafonds d'une cuisine !) et filtrez à chaud avant mise en bocal stérile.",
          "Pour une vraie autonomie sucrée sobre en bois, privilégiez le miel local (0 bois) et les réductions de jus de pommes/poires ou raisin.",
        ],
      };
    }

    if (state.process === "sirop_pommes") {
      const syrupL = q / 7;
      const woodKg = Math.round((q - syrupL) * 1.0);
      return {
        ok: true,
        kpi1Label: "Sirop concentré obtenu",
        kpi1Val: `≈ ${fmt(syrupL, 1)} L`,
        kpi1Sub: `Ratio moyen 7 L de jus → 1 L (6× moins d'eau que la sève !)`,
        kpi2Label: "Bois sec estimé",
        kpi2Val: `≈ ${woodKg} kg`,
        kpi2Sub: "Bassine large à feu doux sans brûler",
        kpi3Label: "Conservation bocaux",
        kpi3Val: "1 à 2 ans",
        kpi3Sub: "Acidité naturelle pH 3,3–3,9 protectrice",
        notes: [
          `${q} L de jus de pommes/poires mûres (ou moût de raisin) donnent environ ${fmt(syrupL, 1)} L de sirop dense façon sirop de Liège, sans aucun sucre ajouté.`,
          "Utilisez une bassine large et peu profonde pour accélérer l'évaporation à feu doux sans caramélisation amère, et mettez en bocaux ébouillantés très chaud (> 85 °C).",
          "Excellent moyen de valoriser les fruits tombés ou abîmés du verger (pensez au pressoir mutualisé entre voisins !).",
        ],
      };
    }

    if (state.process === "sirop_betterave") {
      const syrupKg = q / 10;
      const waterEvap = Math.round(q * 0.9);
      return {
        ok: false,
        kpi1Label: "Mélasse / sirop sombre",
        kpi1Val: `≈ ${fmt(syrupKg, 1)} kg`,
        kpi1Sub: `Ratio ~10 kg de racines → 1 kg de sirop foncé`,
        kpi2Label: "Effort & énergie",
        kpi2Val: "Élevé",
        kpi2Sub: `Lavage, râpage, pressage + ~${waterEvap} L à évaporer`,
        kpi3Label: "Sucre blanc maison ?",
        kpi3Val: "Irréaliste",
        kpi3Sub: "Exige chaulage, carbonatation et centrifugation",
        notes: [
          `${q} kg de betteraves sucrières donnent environ ${fmt(syrupKg, 1)} kg de sirop brun rustique à saveur terreuse proche de la mélasse.`,
          "Il est pratiquement impossible de raffiner du sucre blanc cristallisé à la maison : voyez la betterave sucrière comme une expérience culinaire automnale plutôt qu'un substitut pratique au miel ou aux fruits.",
          "Conservez le sirop bien réduit (> 65 °Brix) en bocaux stériles au frais.",
        ],
      };
    }

    // sel_stock
    const perPersonYear = intense ? 3.5 : 2.5;
    const extraAnimals = intense ? 6 : 0;
    const annualKg = h * perPersonYear + extraAnimals;
    const totalKg = Math.ceil(annualKg * q);
    const buckets = Math.ceil(totalKg / 12);
    const costEur = Math.round(totalKg * 1.1);
    return {
      ok: true,
      kpi1Label: `Stock conseillé (${q} an${q > 1 ? "s" : ""})`,
      kpi1Val: `${totalKg} kg de sel pur`,
      kpi1Sub: `≈ ${fmt(annualKg, 1)} kg/an pour ${h} personne${h > 1 ? "s" : ""} (${intense ? "conserves + salaisons" : "cuisine + lactofermentation"})`,
      kpi2Label: "Budget & contenant",
      kpi2Val: `≈ ${costEur} € · ${buckets} seau${buckets > 1 ? "x" : ""}`,
      kpi2Sub: "Seaux PEHD alimentaires hermétiques hors sol",
      kpi3Label: "Durée de conservation",
      kpi3Val: "Infinie",
      kpi3Sub: "Sel marin 100 % pur, non iodé, sans E535/E536",
      notes: [
        `Pour ${h} personne(s) sur ${q} an(s), prévoyez ${totalKg} kg répartis en ~60 % gros sel gris marin et ~40 % sel marin fin non iodé sans anti-agglomérant (universel pour cuisine, lactofermentation, fromages et salaisons).`,
        "À l'intérieur des terres, l'autoproduction de sel (NaCl) est irréaliste et la cendre végétale (K₂CO₃) ne le remplace jamais — le stockage au sec est le levier d'autonomie le plus économique du cours (~1 €/kg).",
        "Pensez à couvrir vos apports normaux en iode au quotidien (petit pot de sel iodé à table ou algues, poissons, œufs et produits laitiers).",
      ],
    };
  }

  function syncQtyControl() {
    const p = PROCESSES[state.process];
    const inp = host.querySelector('[data-r="qty"]');
    const unitEl = host.querySelector("[data-qty-unit]");
    if (inp) {
      inp.min = String(p.min);
      inp.max = String(p.max);
      inp.step = String(p.step);
      inp.value = String(state.qty);
    }
    if (unitEl) unitEl.textContent = p.unit;
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur ressources";
    }
    const vQty = host.querySelector("[data-v-qty]");
    if (vQty) vQty.textContent = `${state.qty} ${PROCESSES[state.process].unit}`;
    const vH = host.querySelector("[data-v-household]");
    if (vH) vH.textContent = `${state.household} personne${state.household > 1 ? "s" : ""}`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">${escapeHtml(r.kpi1Label)}</span>
            <strong class="calc-kpi-val">${escapeHtml(r.kpi1Val)}</strong>
            <small>${escapeHtml(r.kpi1Sub)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">${escapeHtml(r.kpi2Label)}</span>
            <strong class="calc-kpi-val">${escapeHtml(r.kpi2Val)}</strong>
            <small>${escapeHtml(r.kpi2Sub)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">${escapeHtml(r.kpi3Label)}</span>
            <strong class="calc-kpi-val">${escapeHtml(r.kpi3Val)}</strong>
            <small>${escapeHtml(r.kpi3Sub)}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.ok ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-hydrolats-seves", { process: state.process, qty: state.qty });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Distillation, sèves &amp; garde-manger • Chapitre 29.3</p>
        <h3>Calculateur Hydrolats, sèves d'arbres, sirops locaux &amp; réserve de sel</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Filière évaluée</span>
        <select class="season-select" data-s="process">
          ${Object.entries(PROCESSES)
            .map(([k, v]) => `<option value="${k}" ${state.process === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Quantité (<span data-qty-unit></span>) : <strong data-v-qty></strong></span>
        <input type="range" min="1" max="40" step="1" value="${state.qty}" data-r="qty" />
      </label>
      <label class="lab-field">
        <span>Taille du foyer (pour le sel) : <strong data-v-household></strong></span>
        <input type="range" min="1" max="8" step="1" value="${state.household}" data-r="household" />
      </label>
      <label class="lab-field">
        <span>Intensité des transformations (sel)</span>
        <select class="season-select" data-s="preserving">
          <option value="standard" selected>Cuisine + lactofermentation courante</option>
          <option value="intense">Intense (fromages, salaisons, peaux)</option>
        </select>
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      const key = sel.dataset.s;
      state[key] = sel.value;
      if (key === "process") {
        state.qty = PROCESSES[state.process].defaultQty;
        syncQtyControl();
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

  syncQtyControl();
  update();
}
