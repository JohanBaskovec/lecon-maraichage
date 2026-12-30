import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-micro-elevages"]');

if (host) {
  const state = {
    tab: "bsf",
    // BSF
    bsfWasteKg: 12,
    bsfTemp: 27,
    bsfSubstrate: "vegetal",
    // Escargots
    snailM2: 6,
    snailSpecies: "petit-gris",
    snailFence: "elec",
    // Lombriculture
    wormM2: 1.5,
    teaLiters: 20,
    // Spiruline
    spiroM2: 4,
    spiroZone: "sud-ouest",
    spiroHeating: "passif",
  };

  let done = isExerciseCompletedLocal("atelier-micro-elevages");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-micro-elevages", {
        tab: state.tab,
        bsfWasteKg: state.bsfWasteKg,
        snailM2: state.snailM2,
        spiroM2: state.spiroM2,
      });
    }
  }

  function fmt(num, digits = 1) {
    return Number(num).toFixed(digits).replace(".", ",");
  }

  // --- ONGLET 1 : BSF ---
  function renderBsfControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Biodéchets végétaux propres / semaine : <strong data-v-bsfWasteKg>${state.bsfWasteKg} kg/sem</strong></span>
          <input type="range" min="2" max="50" step="1" value="${state.bsfWasteKg}" data-r="bsfWasteKg" />
        </label>
        <label class="lab-field">
          <span>Température moyenne du digesteur : <strong data-v-bsfTemp>${state.bsfTemp} °C</strong></span>
          <input type="range" min="10" max="38" step="1" value="${state.bsfTemp}" data-r="bsfTemp" />
        </label>
        <label class="lab-field">
          <span>Nature du substrat distribué aux larves</span>
          <select class="season-select" data-s="bsfSubstrate">
            <option value="vegetal" ${state.bsfSubstrate === "vegetal" ? "selected" : ""}>Végétaux propres (écarts maraîchers, drêches, son)</option>
            <option value="carne" ${state.bsfSubstrate === "carne" ? "selected" : ""}>Restes de table carnés / viande / poisson / fumier</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderBsfResults() {
    // Rendement optimal (25-30 °C) : ~150 g pré-nymphes fraîches par kg de végétaux frais
    let thermalFactor = 1.0;
    let tempMsg = "✓ Plage thermique optimale (25–30 °C) : conversion rapide (14–18 j) et auto-récolte active sur rampe à 35–40°.";
    let tempWarn = false;

    if (state.bsfTemp < 15) {
      thermalFactor = 0.05;
      tempMsg = "⛔ Température trop basse (< 15 °C) : larves en léthargie, risque de mortalité sous 10–12 °C. Hors saison sans serre isolée !";
      tempWarn = true;
    } else if (state.bsfTemp < 22) {
      thermalFactor = 0.45;
      tempMsg = "⚠ Température fraîche (15–21 °C) : digestion ralentie de plus de moitié, cycle rallongé. Placez le digesteur au soleil abrité du vent.";
      tempWarn = true;
    } else if (state.bsfTemp > 33) {
      thermalFactor = 0.55;
      tempMsg = "⚠ Surchauffe (> 33 °C) : les larves fuient prématurément et meurent au-delà de 40 °C ! Ombrez et ventilez immédiatement le bac.";
      tempWarn = true;
    }

    const larvaeMinG = Math.round(state.bsfWasteKg * 120 * thermalFactor);
    const larvaeMaxG = Math.round(state.bsfWasteKg * 180 * thermalFactor);
    const larvaeAvgG = (larvaeMinG + larvaeMaxG) / 2;
    // Complément raisonnable : 20 g frais / poule / jour = 140 g / poule / semaine (5-15 % ration)
    const hensMin = Math.max(0, Math.floor(larvaeMinG / 150));
    const hensMax = Math.max(0, Math.round(larvaeMaxG / 130));
    const hensLabel =
      hensMax === 0
        ? "0 poule (trop froid)"
        : hensMin === hensMax
        ? `${hensMax} poule${hensMax > 1 ? "s" : ""}`
        : `${hensMin}–${hensMax} poule${hensMax > 1 ? "s" : ""}`;
    const frassKg = +(state.bsfWasteKg * 0.27 * thermalFactor).toFixed(1);

    const legalAlert = state.bsfSubstrate === "carne";
    const diagCls = legalAlert || tempWarn ? "is-warn" : "is-ok";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Pré-nymphes fraîches auto-récoltées</span>
          <strong class="calc-kpi-val">${larvaeMinG}–${larvaeMaxG} g/sem</strong>
          <small>≈ ${Math.round(larvaeAvgG * 0.34)} g sec/sem (~40 % prot. · ~30 % lip. · Ca/P 2,5–4:1)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Poules pondeuses complémentées</span>
          <strong class="calc-kpi-val">${hensLabel}</strong>
          <small>À raison de 15–25 g frais/poule/j (5–15 % ration max)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Frass produit (à composter 4–6 sem.)</span>
          <strong class="calc-kpi-val">≈ ${fmt(frassKg)} kg/sem</strong>
          <small>Riche en azote organique et chitine stimulante</small>
        </div>
      </div>

      <div class="lab-diagnosis ${diagCls}" style="margin-top:0.85rem;" aria-live="polite">
        ${
          legalAlert
            ? `<p style="margin:0 0 0.45rem 0;"><strong>⛔ ALERTE RÉGLEMENTAIRE UE (CE 1069/2009) :</strong> il est <strong>strictement interdit</strong> en Union européenne de nourrir des insectes d'élevage destinés à des animaux de rente avec des déchets de cuisine/table (même végétaux), viande, poisson ou fumier ! Utilisez uniquement des <strong>matières premières végétales propres</strong> (écarts de tri, drêches, son) pour éviter odeurs, rongeurs et risques sanitaires.</p>`
            : `<p style="margin:0 0 0.45rem 0;"><strong>Conformité UE (CE 1069/2009) :</strong> ✓ Substrats végétaux propres (hors déchets de table/cuisine) conformes. Maintenez 65–75 % d'humidité (drainage de fond ouvert) et une rampe inclinée à <strong>35–40°</strong>.</p>`
        }
        <p style="margin:0;">${escapeHtml(tempMsg)}</p>
      </div>
    `;
  }

  // --- ONGLET 2 : ESCARGOTS ---
  function renderSnailControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface du parc clos herbeux : <strong data-v-snailM2>${state.snailM2} m²</strong></span>
          <input type="range" min="2" max="30" step="1" value="${state.snailM2}" data-r="snailM2" />
        </label>
        <label class="lab-field">
          <span>Sous-espèce élevée (<em>Cornu aspersum</em>, ex-<em>Helix aspersa</em>)</span>
          <select class="season-select" data-s="snailSpecies">
            <option value="petit-gris" ${state.snailSpecies === "petit-gris" ? "selected" : ""}>Petit-Gris (8–12 g · 100 sujets/m² · rustique)</option>
            <option value="gros-gris" ${state.snailSpecies === "gros-gris" ? "selected" : ""}>Gros-Gris (18–25 g · 70 sujets/m² · rapide)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Dispositif anti-fuite en haut de clôture</span>
          <select class="season-select" data-s="snailFence">
            <option value="elec" ${state.snailFence === "elec" ? "selected" : ""}>Filet à bavette + double fil électrique 6–9 V DC</option>
            <option value="cuivre" ${state.snailFence === "cuivre" ? "selected" : ""}>Paroi lisse + bavette + ruban de cuivre ≥ 4 cm propre</option>
            <option value="aucun" ${state.snailFence === "aucun" ? "selected" : ""}>Simple grillage ou bordure bois sans barrière</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderSnailResults() {
    const isPetit = state.snailSpecies === "petit-gris";
    const density = isPetit ? 100 : 70;
    const avgWeightG = isPetit ? 10 : 21;
    const naissains = Math.round(state.snailM2 * density);
    // Taux de survie/bordage réaliste ~80 %
    const harvested = Math.round(naissains * 0.8);
    const dozens = Math.round(harvested / 12);
    const liveKg = +((harvested * avgWeightG) / 1000).toFixed(1);
    // Besoin CaCO3 : ~200 g par 100 Petit-Gris ou ~320 g par 100 Gros-Gris sur la saison
    const calciumKg = +((naissains / 100) * (isPetit ? 0.2 : 0.32)).toFixed(2);
    const shelters = Math.max(2, Math.round(state.snailM2 * 1.2));

    const fenceBad = state.snailFence === "aucun";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Naissains à implanter (avril–mai)</span>
          <strong class="calc-kpi-val">${naissains} sujets</strong>
          <small>Récolte bordée estimée (~80 %) : ${harvested} escargots (${dozens} douzaines · ≈ ${fmt(liveKg)} kg vifs)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Apport calcaire (CaCO₃) saison</span>
          <strong class="calc-kpi-val">≈ ${fmt(calciumKg, 2)} kg</strong>
          <small>Craie broyée, lithothamne ou coquilles d'œufs pulvérisées (indispensable !)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Abris en planches inclinées (45°)</span>
          <strong class="calc-kpi-val">${shelters} planches</strong>
          <small>Bois brut non traité + brumisation 15–20 min le soir (80–90 % HR)</small>
        </div>
      </div>

      <div class="lab-diagnosis ${fenceBad ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        ${
          fenceBad
            ? `<p style="margin:0 0 0.45rem 0;"><strong>⛔ Risque d'évasion massive :</strong> un simple grillage ou une planche nue ne retient PAS les escargots ! Ajoutez impérativement une <strong>bavette rabattue vers l'intérieur + double fil électrique 6–9 V DC (ou ruban de cuivre ≥ 4 cm propre)</strong> et un filet anti-oiseaux.</p>`
            : `<p style="margin:0 0 0.45rem 0;"><strong>Enceinte validée :</strong> complétez par un enfouissement de 15 cm (anti-rongeurs), un filet anti-oiseaux au-dessus et un couvert semé de <strong>trèfle blanc, colza et chou fourrager</strong>.</p>`
        }
        <p style="margin:0;"><strong>Hygiène obligatoire avant cuisine :</strong> récolte uniquement des sujets <strong>bordés</strong> → <strong>jeûne / purgation 5–7 jours</strong> en caisse grillagée sèche et ventilée → lavage soigné → ébouillantage et cuisson au court-bouillon <strong>≥ 1 h</strong>.</p>
      </div>
    `;
  }

  // --- ONGLET 3 : LOMBRICULTURE ---
  function renderWormControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface active de lit lombricole (<em>Eisenia</em>) : <strong data-v-wormM2>${fmt(state.wormM2)} m²</strong></span>
          <input type="range" min="0.5" max="6" step="0.5" value="${state.wormM2}" data-r="wormM2" />
        </label>
        <label class="lab-field">
          <span>Volume de lombrithé oxygéné (AACT) à préparer : <strong data-v-teaLiters>${state.teaLiters} L</strong></span>
          <input type="range" min="10" max="100" step="10" value="${state.teaLiters}" data-r="teaLiters" />
        </label>
      </div>
    `;
  }

  function renderWormResults() {
    const feedMin = +(state.wormM2 * 3).toFixed(1);
    const feedMax = +(state.wormM2 * 5).toFixed(1);
    const wormsMinG = Math.round(state.wormM2 * 150);
    const wormsMaxG = Math.round(state.wormM2 * 300);
    const compostL = +(state.teaLiters * 0.08).toFixed(1); // ~1.6 L pour 20 L
    const molassesMl = Math.round(state.teaLiters * 1.25); // ~25 mL pour 20 L
    const pumpLpm = Math.max(15, Math.round(state.teaLiters * 0.9));

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Biomasse protéique récoltable</span>
          <strong class="calc-kpi-val">${wormsMinG}–${wormsMaxG} g/sem</strong>
          <small>Vers frais (55–65 % protéines sur MS) · pour ${fmt(feedMin)}–${fmt(feedMax)} kg substrat/sem</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Recette lombrithé oxygéné (${state.teaLiters} L)</span>
          <strong class="calc-kpi-val">${fmt(compostL)} L lombricompost</strong>
          <small>+ ${molassesMl} mL mélasse non soufrée dans eau déchlorée (filet 400 µm)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Aération minimale obligatoire</span>
          <strong class="calc-kpi-val">≥ ${pumpLpm} L/min d'air</strong>
          <small>Bullage continu 18–24 h (O₂ &gt; 6 mg/L) → emploi en &lt; 4 h !</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Règle d'or AACT vs jus de percolation :</strong> le jus du robinet inférieur est un lixiviat hypoxique à utiliser <strong>uniquement dilué au 1/10ᵉ au sol</strong>. Le vrai lombrithé oxygéné doit sentir le <strong>sous-bois frais</strong> (toute odeur acide = anaérobie, à jeter).</p>
        <p style="margin:0;"><strong>Sécurité du substrat :</strong> pré-compostez toujours le fumier 2–3 semaines (sans pic thermique &gt; 35 °C) et <strong>n'utilisez JAMAIS de fumier d'animaux vermifugés récemment à l'ivermectine</strong> !</p>
      </div>
    `;
  }

  // --- ONGLET 4 : SPIRULINE ---
  const SPIRO_ZONES = {
    med: { label: "Sud méditerranéen (Var, Gard, Hérault...)", months: 6.5, dailyG: 9.0, winterKwhPerM2: 420 },
    "sud-ouest": { label: "Sud-Ouest / vallée du Rhône", months: 5.5, dailyG: 7.8, winterKwhPerM2: 580 },
    centre: { label: "Centre / façade océanique tempérée", months: 4.5, dailyG: 6.8, winterKwhPerM2: 760 },
    nord: { label: "Nord, Est & zone fraîche / montagne", months: 3.5, dailyG: 5.8, winterKwhPerM2: 980 },
  };

  function renderSpiroControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface du bassin sous serre (profondeur 20 cm) : <strong data-v-spiroM2>${state.spiroM2} m²</strong></span>
          <input type="range" min="2" max="30" step="1" value="${state.spiroM2}" data-r="spiroM2" />
        </label>
        <label class="lab-field">
          <span>Zone climatique en France</span>
          <select class="season-select" data-s="spiroZone">
            ${Object.entries(SPIRO_ZONES)
              .map(([k, v]) => `<option value="${k}" ${state.spiroZone === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Stratégie thermique hivernale</span>
          <select class="season-select" data-s="spiroHeating">
            <option value="passif" ${state.spiroHeating === "passif" ? "selected" : ""}>Saisonnier solaire passif (hivernage souche mère 20–50 L)</option>
            <option value="chauffe" ${state.spiroHeating === "chauffe" ? "selected" : ""}>Chauffage électrique du bassin toute l'année à 28 °C</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderSpiroResults() {
    const z = SPIRO_ZONES[state.spiroZone] || SPIRO_ZONES["sud-ouest"];
    const dailyG = Math.round(state.spiroM2 * z.dailyG);
    const activeDays = Math.round(z.months * 28);
    const annualKg = +((dailyG * activeDays) / 1000).toFixed(2);
    const volumeL = state.spiroM2 * 200; // 20 cm de profondeur
    const bicarbKg = +((volumeL * 12) / 1000).toFixed(1); // ~12 g/L NaHCO3

    const heated = state.spiroHeating === "chauffe";
    const winterKwh = Math.round(state.spiroM2 * z.winterKwhPerM2);
    const winterCostEur = Math.round(winterKwh * 0.22); // ~0,22 €/kWh repère
    const extraWinterKg = +((state.spiroM2 * 3.5 * ((12 - z.months) * 28)) / 1000).toFixed(2); // lumière faible en hiver !
    const eurPerExtraKg = extraWinterKg > 0 ? Math.round(winterCostEur / extraWinterKg) : 0;

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Fenêtre solaire productive</span>
          <strong class="calc-kpi-val">${fmt(z.months)} mois/an</strong>
          <small>Eau 25–35 °C sous serre ventilée (pH 9,5–10,8, opt. 9,5–10,5 · tamis 30–50 µm)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Spiruline sèche récoltée / jour</span>
          <strong class="calc-kpi-val">≈ ${dailyG} g/jour</strong>
          <small>Soit ≈ ${fmt(annualKg, 2)} kg secs/saison (séchage doux 40–45 °C)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">${heated ? "Surcoût chauffage hivernal estimé" : "Charge initiale milieu (20 cm)"}</span>
          <strong class="calc-kpi-val ${heated ? "is-danger" : ""}">${heated ? `≈ ${winterKwh} kWh (${winterCostEur} €)` : `${volumeL} L · ${fmt(bicarbKg)} kg NaHCO₃`}</strong>
          <small>${heated ? `Pour seulement ~${fmt(extraWinterKg, 2)} kg hivernaux (~${eurPerExtraKg} €/kg rien qu'en électricité !)` : "Filtrat alcalin recyclé au bassin après tamisage"}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${heated ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        ${
          heated
            ? `<p style="margin:0 0 0.45rem 0;"><strong>⛔ BILAN ÉNERGÉTIQUE IRRÉALISTE :</strong> en hiver, la faible durée du jour limite la photosynthèse même si l'eau est chauffée ! Dépenser ≈ <strong>${winterKwh} kWh (${winterCostEur} €)</strong> pour récolter ≈ ${fmt(extraWinterKg, 2)} kg est un gouffre énergétique et financier. Passez en <strong>culture saisonnière passive</strong> avec dormance d'une souche mère (20–50 L à 15–18 °C) !</p>`
            : `<p style="margin:0 0 0.45rem 0;"><strong>✓ Conduite saisonnière sobre et réaliste :</strong> ≈ ${fmt(annualKg, 2)} kg secs couvrent ${Math.round((annualKg * 1000) / (4 * 365))} personne(s) toute l'année (à 4 g/j) avec un brassage doux à faible consommation et zéro chauffage hivernal.</p>`
        }
        <p style="margin:0;"><strong>Sécurité sanitaire impérative :</strong> souche certifiée + contrôle au microscope (risque <strong>microcystines</strong> si pH &lt; 9,5), eau potable sans plomb/zinc/cuivre, bâche contact alimentaire et sels purs (zéro engrais agricole chargé en <strong>métaux lourds</strong>).</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur 4-en-1";
    }
    const mapText = [
      ["[data-v-bsfWasteKg]", `${state.bsfWasteKg} kg/sem`],
      ["[data-v-bsfTemp]", `${state.bsfTemp} °C`],
      ["[data-v-snailM2]", `${state.snailM2} m²`],
      ["[data-v-wormM2]", `${fmt(state.wormM2)} m²`],
      ["[data-v-teaLiters]", `${state.teaLiters} L`],
      ["[data-v-spiroM2]", `${state.spiroM2} m²`],
    ];
    mapText.forEach(([sel, txt]) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    });

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "bsf"
          ? renderBsfResults()
          : state.tab === "escargots"
          ? renderSnailResults()
          : state.tab === "lombri"
          ? renderWormResults()
          : renderSpiroResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "bsf"
        ? renderBsfControls()
        : state.tab === "escargots"
        ? renderSnailControls()
        : state.tab === "lombri"
        ? renderWormControls()
        : renderSpiroControls();

    ctrl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        updateResults();
      });
    });

    ctrl.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        markInteracted();
        updateResults();
      });
    });

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Micro-élevages circulaires • Chapitre 22.3</p>
        <h3>Simulateur BSF, Héliciculture, Lombriculture &amp; Spiruline</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="bsf">Mouche soldat noire</button>
      <button type="button" class="pill-btn" data-tab="escargots">Escargots</button>
      <button type="button" class="pill-btn" data-tab="lombri">Lombriculture</button>
      <button type="button" class="pill-btn" data-tab="spiruline">Spiruline</button>
    </div>

    <div data-controls></div>
    <div data-results></div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      markInteracted();
      renderControls();
    });
  });

  renderControls();
}
