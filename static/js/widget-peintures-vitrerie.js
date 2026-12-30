import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-peintures-vitrerie"]');

if (host) {
  const LIME_TYPES = {
    badigeon: {
      label: "Badigeon couvrant (mat velouté)",
      m2PerL: 6.0,
      waterPerKgLime: 1.75, // L d'eau / kg de CL 90 poudre
      yieldLPerKgLime: 2.25, // ~2,25 L de badigeon final par kg de chaux CL 90
      note: "Finition couvrante veloutée idéale en 2 couches fines croisées sur enduits chaux, pierre ou terre.",
    },
    eau_forte: {
      label: "Eau-forte (semi-transparente / patinée)",
      m2PerL: 8.0,
      waterPerKgLime: 3.0,
      yieldLPerKgLime: 3.5,
      note: "Laisse transparaître les nuances du support ou de la couche précédente pour un effet patiné vivant.",
    },
    lait: {
      label: "Lait de chaux / chaulage (très fluide)",
      m2PerL: 10.5,
      waterPerKgLime: 4.5,
      yieldLPerKgLime: 5.0,
      note: "Voile lumineux léger ou chaulage économique et assainissant (caves, granges, poulaillers).",
    },
  };

  const LIME_FIXERS = {
    alun: {
      label: "Sel d'alun de potassium (3–5 % du poids de chaux)",
      pct: 0.04,
      unit: "g",
      tip: "Dissoudre le sel d'alun dans un peu d'eau chaude avant incorporation. Polyvalent intérieur & extérieur.",
    },
    caseine: {
      label: "Caséine en poudre (4 % du poids de chaux) ou 15 % lait écrémé",
      pct: 0.04,
      unit: "g",
      tip: "Forme un caséinate de calcium très résistant au frottement en intérieur (utiliser sous 24–48 h).",
    },
    huile_lin: {
      label: "Huile de lin + savon noir (3 % huile + 1 % savon — façade)",
      pct: 0.03,
      unit: "mL",
      tip: "Renforce l'hydrofugation en façade exposée à la pluie (à éviter sur un blanc pur qu'elle jaunit légèrement).",
    },
  };

  const GLASS_TYPES = {
    recuit: {
      label: "Verre recuit (float, verre horticole, vitre ancienne)",
      cuttable: true,
      verdict: "✓ DÉCOUPABLE À LA MAIN (molette carbure lubrifiée)",
      cls: "is-ok",
      detail:
        "Refroidi lentement sans contrainte interne : c'est le SEUL verre qui se coupe proprement en une passe continue au « chant » régulier puis rupture immédiate.",
    },
    trempe: {
      label: "Verre trempé (Securit, ESG, porte de douche, table, frigo)",
      cuttable: false,
      verdict: "⛔ STRICTEMENT INDÉCOUPABLE — RISQUE D'EXPLOSION !",
      cls: "is-warn",
      detail:
        "Sa peau en compression et son cœur en tension le font EXPLOSER instantanément en milliers de grains dès le premier coup de molette ou de foret ! Ne tentez jamais de le recouper (récupérez-le uniquement tel quel si ses dimensions correspondent).",
    },
    feuillete: {
      label: "Verre feuilleté (33.2 / 44.2 — deux verres + film PVB)",
      cuttable: false,
      verdict: "⚠ NON DÉCOUPABLE EN UNE PASSE SIMPLE (film PVB central)",
      cls: "is-warn",
      detail:
        "Exige deux coupes recto-verso parfaitement superposées, rupture des deux faces puis chauffe/coupe du film plastique PVB. Délicat en atelier amateur : privilégiez le verre recuit 4 mm pour châssis et fenêtres !",
    },
  };

  const state = {
    tab: "suedoise",
    // Peinture suédoise
    swM2: 40,
    swCoats: 2,
    swWood: "brut", // brut | rabote | peint
    swTone: "ocre", // ocre (FeSO4) | blanc (ZnSO4)
    // Badigeon chaux CL 90
    limeM2: 35,
    limeType: "badigeon",
    limeCoats: 2,
    limePigmentPct: 6,
    limeFixer: "alun",
    // Huile de lin & bois
    oilM2: 18,
    oilUse: "exterieur", // exterieur | alimentaire | humide_goudron
    // Vitrerie
    glassType: "recuit",
    glassMm: 4,
    rebateW: 80,
    rebateH: 120,
  };

  let done = isExerciseCompletedLocal("atelier-peintures-vitrerie");
  let interactions = 0;

  function fmt(num, dec = 1) {
    return Number(num).toFixed(dec).replace(".", ",");
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-peintures-vitrerie", {
        tab: state.tab,
        swM2: state.swM2,
        limeType: state.limeType,
        glassType: state.glassType,
      });
    }
  }

  function renderSuedoiseControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface bois à peindre : <strong data-v-swM2>${state.swM2} m²</strong></span>
          <input type="range" min="5" max="150" step="5" value="${state.swM2}" data-r="swM2" />
        </label>
        <label class="lab-field">
          <span>Nombre de couches</span>
          <select class="season-select" data-s="swCoats">
            <option value="2" ${Number(state.swCoats) === 2 ? "selected" : ""}>2 couches (bois neuf — 1ʳᵉ diluée 10–15 % + 2ᵉ pure)</option>
            <option value="1" ${Number(state.swCoats) === 1 ? "selected" : ""}>1 couche (entretien après 8–15 ans sur brossage sec)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>État du support bois</span>
          <select class="season-select" data-s="swWood">
            <option value="brut" ${state.swWood === "brut" ? "selected" : ""}>Bois brut scié non raboté (ou vieux bois grisé brossé)</option>
            <option value="rabote" ${state.swWood === "rabote" ? "selected" : ""}>Bois raboté lisse neuf</option>
            <option value="peint" ${state.swWood === "peint" ? "selected" : ""}>Bois déjà peint, verni ou lasuré</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Teinte &amp; sel antifongique</span>
          <select class="season-select" data-s="swTone">
            <option value="ocre" ${state.swTone === "ocre" ? "selected" : ""}>Ocre rouge / terre / brun / noir → Sulfate de fer (FeSO₄)</option>
            <option value="blanc" ${state.swTone === "blanc" ? "selected" : ""}>Blanc / jaune très clair → Sulfate de zinc (ZnSO₄)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderSuedoiseResults() {
    // 10 L couvre ~37,5 m² en 1 couche (35–40 m²). La 2e couche consomme ~75 % de la 1re.
    const coatsFactor = Number(state.swCoats) === 2 ? 1.75 : 1.0;
    const liters = +((state.swM2 / 37.5) * 10 * coatsFactor).toFixed(1);
    const ratio = liters / 10;

    const waterG = Math.round(8000 * ratio);
    const flourG = Math.round(700 * ratio);
    const pigmentG = Math.round(2000 * ratio);
    const sulfateG = Math.round(280 * ratio);
    const oilG = Math.round(850 * ratio); // ~0,9 L huile de lin
    const soapMl = Math.round(100 * ratio);
    const costMin = Math.round(liters * 1.6);
    const costMax = Math.round(liters * 2.4);

    const sulfateLabel =
      state.swTone === "ocre" ? "Sulfate de fer (FeSO₄)" : "Sulfate de zinc (ZnSO₄)";

    let diagCls = "is-ok";
    let woodMsg =
      "✓ Support IDÉAL : sur bois brut scié non raboté, la peinture suédoise s'ancre dans les fibres ouvertes, laisse le bois respirer, ne s'écaille JAMAIS et tient 8–12 ans au Sud et ~15 ans au Nord !";
    if (state.swWood === "rabote") {
      diagCls = "is-warn";
      woodMsg =
        "⚠ Bois raboté trop lisse : l'accroche sera fragile dès la première pluie ! Laissez griser le bois 6 à 12 mois aux intempéries ou ouvrez ses pores par ponçage gros grain (40–60) / brossage avant d'appliquer.";
    } else if (state.swWood === "peint") {
      diagCls = "is-warn";
      woodMsg =
        "⛔ INCOMPATIBLE en l'état : la peinture suédoise ne tient PAS sur un bois peint, verni ou lasuré (film fermé). Décapez intégralement jusqu'au bois brut ou changez de finition.";
    }

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Volume total à cuire (${state.swCoats} couche${Number(state.swCoats) > 1 ? "s" : ""})</span>
          <strong class="calc-kpi-val">${fmt(liters)} L</strong>
          <small>Coût estimé maison : <strong>${costMin} à ${costMax} €</strong> (~1,6–2,4 €/L !)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Eau + Farine (blé ou seigle)</span>
          <strong class="calc-kpi-val">${waterG} g · ${flourG} g</strong>
          <small>Soit ${fmt(waterG / 1000)} L d'eau (dont 1/8ᵉ froide pour délayer la farine)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Pigments ocres/terres + ${escapeHtml(sulfateLabel)}</span>
          <strong class="calc-kpi-val">${pigmentG} g · ${sulfateG} g</strong>
          <small>Cuire 15 min après ajout (gants + lunettes + masque poussières à la pesée)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Huile de lin + Savon noir liquide</span>
          <strong class="calc-kpi-val">${oilG} g · ${soapMl} mL</strong>
          <small>Huile cuite 10–15 min → savon noir incorporé feu coupé (émulsion)</small>
        </div>
      </div>

      <div class="lab-diagnosis ${diagCls}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;">${woodMsg}</p>
        <p style="margin:0;"><strong>Application :</strong> hors gel et hors plein soleil (10–25 °C), uniquement sur surfaces verticales/inclinées (jamais sur terrasse horizontale piétinée). Conserver le reste ≤ 1–2 semaines en seau fermé au frais.</p>
      </div>
    `;
  }

  function renderChauxControls() {
    const typeOptions = Object.entries(LIME_TYPES)
      .map(
        ([k, v]) =>
          `<option value="${escapeHtml(k)}" ${state.limeType === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`
      )
      .join("");
    const fixerOptions = Object.entries(LIME_FIXERS)
      .map(
        ([k, v]) =>
          `<option value="${escapeHtml(k)}" ${state.limeFixer === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`
      )
      .join("");

    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface murale à badigeonner : <strong data-v-limeM2>${state.limeM2} m²</strong></span>
          <input type="range" min="5" max="150" step="5" value="${state.limeM2}" data-r="limeM2" />
        </label>
        <label class="lab-field">
          <span>Type de formulation à la chaux CL 90</span>
          <select class="season-select" data-s="limeType">${typeOptions}</select>
        </label>
        <label class="lab-field">
          <span>Nombre de couches fines croisées : <strong data-v-limeCoats>${state.limeCoats} couche${state.limeCoats > 1 ? "s" : ""}</strong></span>
          <input type="range" min="1" max="3" step="1" value="${state.limeCoats}" data-r="limeCoats" />
        </label>
        <label class="lab-field">
          <span>Taux de pigments minéraux alcali-résistants : <strong data-v-limePigmentPct>${state.limePigmentPct} %</strong></span>
          <input type="range" min="0" max="12" step="1" value="${state.limePigmentPct}" data-r="limePigmentPct" />
        </label>
        <label class="lab-field">
          <span>Fixateur naturel anti-farinage</span>
          <select class="season-select" data-s="limeFixer">${fixerOptions}</select>
        </label>
      </div>
    `;
  }

  function renderChauxResults() {
    const lt = LIME_TYPES[state.limeType] || LIME_TYPES.badigeon;
    const fx = LIME_FIXERS[state.limeFixer] || LIME_FIXERS.alun;
    const fixerShortLabel =
      state.limeFixer === "alun"
        ? "sel d'alun"
        : state.limeFixer === "caseine"
        ? "caséine"
        : "huile de lin";
    const totalM2 = state.limeM2 * state.limeCoats;
    const mixLiters = +(totalM2 / lt.m2PerL).toFixed(1);
    const limeKg = +(mixLiters / lt.yieldLPerKgLime).toFixed(2);
    const waterL = +(limeKg * lt.waterPerKgLime).toFixed(1);
    const pigmentMaxG = Math.round(limeKg * 1000 * 0.1);
    const pigmentChosenG = Math.round(limeKg * 1000 * (state.limePigmentPct / 100));
    const fixerQty = Math.round(limeKg * 1000 * fx.pct);

    const overPigment = state.limePigmentPct > 10;
    const highPigment = state.limePigmentPct >= 8 && state.limePigmentPct <= 10;
    const diagCls = overPigment ? "is-warn" : "is-ok";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Chaux aérienne CL 90 (poudre)</span>
          <strong class="calc-kpi-val">${fmt(limeKg)} kg</strong>
          <small>Pour ≈ ${fmt(mixLiters)} L de mélange (${totalM2} m² cumulés)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Eau de gâchage</span>
          <strong class="calc-kpi-val">${fmt(waterL)} L</strong>
          <small>Ratio ${fmt(lt.waterPerKgLime, 2)} L eau / kg CL 90 · gants + lunettes (pH 12,4 !)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Pigments minéraux (plafond max 10 %)</span>
          <strong class="calc-kpi-val">${pigmentChosenG} g</strong>
          <small>Plafond absolu anti-farinage : <strong>≤ ${pigmentMaxG} g</strong> (8–10 % max)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Fixateur naturel (${fixerShortLabel})</span>
          <strong class="calc-kpi-val">${fixerQty} ${escapeHtml(fx.unit)}</strong>
          <small>${state.limeFixer === "huile_lin" ? `+ ${Math.round(limeKg * 10)} mL savon noir émulsifiant` : "Anti-poudrage / accroche renforcée"}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${diagCls}" style="margin-top:0.85rem;" aria-live="polite">
        ${
          overPigment
            ? `<p style="margin:0 0 0.45rem 0;"><strong>⛔ SURDOSAGE PIGMENT (${state.limePigmentPct} % &gt; 10 %) :</strong> votre badigeon va FARINER au moindre frôlement ! Redescendez impérativement sous 8–10 % du poids de chaux (≤ ${pigmentMaxG} g).</p>`
            : highPigment
            ? `<p style="margin:0 0 0.45rem 0;"><strong>⚠ Teinte soutenue (${state.limePigmentPct} %) :</strong> proche de la saturation (10 % max). Soignez l'incorporation du fixateur et validez toujours la teinte sèche sur carton au sèche-cheveux (2–3 tons plus claire qu'humide !).</p>`
            : `<p style="margin:0 0 0.45rem 0;"><strong>✓ Dosage équilibré :</strong> ${escapeHtml(lt.note)}</p>`
        }
        <p style="margin:0 0 0.4rem 0;"><strong>Fixateur :</strong> ${escapeHtml(fx.tip)}</p>
        <p style="margin:0;"><strong>Règle impérative de carbonatation :</strong> <strong>humidifiez le support la veille au soir</strong> (puis légèrement 1 h avant pose, mur mat sans ruissellement) et protégez du soleil direct, du vent sec et du gel pendant 48–72 h.</p>
      </div>
    `;
  }

  function renderHuileControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface bois à nourrir : <strong data-v-oilM2>${state.oilM2} m²</strong></span>
          <input type="range" min="2" max="60" step="2" value="${state.oilM2}" data-r="oilM2" />
        </label>
        <label class="lab-field">
          <span>Usage &amp; exposition du bois</span>
          <select class="season-select" data-s="oilUse">
            <option value="exterieur" ${state.oilUse === "exterieur" ? "selected" : ""}>Boiseries, volets, établis, manches (3 passes dégressives huile de lin)</option>
            <option value="alimentaire" ${state.oilUse === "alimentaire" ? "selected" : ""}>Contact alimentaire (planche à découper, plan de travail cuisine)</option>
            <option value="humide_goudron" ${state.oilUse === "humide_goudron" ? "selected" : ""}>Bois en milieu très humide / bas de châssis (mélange goudron de pin)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderHuileResults() {
    // Rendement moyen ~10 m²/L par couche ; 3 passes cumulées ≈ 0,24 L/m²
    const totalL = +(state.oilM2 * 0.24).toFixed(2);
    let col1Label = "Huile de lin pure";
    let col1Val = `${fmt(totalL * 0.72, 2)} L`;
    let col2Label = "Essence agrumes / térébenthine";
    let col2Val = `${fmt(totalL * 0.28, 2)} L`;
    let protocol =
      "Passe 1 : 50 % huile + 50 % essence → Passe 2 (24–48 h) : 75 % huile + 25 % essence → Passe 3 : 100 % huile tiédie au bain-marie (50–60 °C). Essuyage impératif de tout excédent à 20–30 min !";

    if (state.oilUse === "alimentaire") {
      col1Label = "Huile de lin crue bio / noix / tung PURE";
      col1Val = `${fmt(totalL, 2)} L`;
      col2Label = "Solvant / siccatif";
      col2Val = "0 mL (STRICTEMENT PUR)";
      protocol =
        "Aucun solvant ni siccatif métallique ! Tiédissez l'huile crue pure au bain-marie (50 °C) pour fluidifier la pénétration en 2–3 passes, puis essuyez soigneusement après 20 min.";
    } else if (state.oilUse === "humide_goudron") {
      const partL = +(totalL / 3).toFixed(2);
      col1Label = "Goudron de pin (Norvège) + Huile de lin";
      col1Val = `${fmt(partL, 2)} L + ${fmt(partL, 2)} L`;
      col2Label = "Essence de térébenthine gemme";
      col2Val = `${fmt(partL, 2)} L`;
      protocol =
        "Formule marine « 1/3 – 1/3 – 1/3 » (goudron de pin + huile de lin + térébenthine), appliquée tiédie en plein air. Protection fongicide exceptionnelle pour châssis potagers, bardeaux et bois humides.";
    }

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Volume total estimé (${state.oilM2} m² · 3 passes)</span>
          <strong class="calc-kpi-val">${fmt(totalL, 2)} L</strong>
          <small>Option teinte bois nu : brou de noix (30–100 g/L) AVANT huilage</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">${escapeHtml(col1Label)}</span>
          <strong class="calc-kpi-val">${escapeHtml(col1Val)}</strong>
          <small>Nourrit les fibres en profondeur sans film qui s'écaille</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">${escapeHtml(col2Label)}</span>
          <strong class="calc-kpi-val">${escapeHtml(col2Val)}</strong>
          <small>Travailler toujours en espace bien ventilé</small>
        </div>
      </div>

      <div class="lab-diagnosis is-warn" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Protocole :</strong> ${escapeHtml(protocol)}</p>
        <p style="margin:0;"><strong>🔥 SÉCURITÉ INCENDIE VITALE (auto-inflammation exothermique) :</strong> ne jetez JAMAIS un chiffon ou papier imbibé d'huile de lin en boule dans une poubelle (embrasement spontané en 2 à 8 h !). <strong>Étendez-le immédiatement à plat dehors (24–48 h) OU immergez-le totalement dans un récipient métallique fermé rempli d'eau !</strong></p>
      </div>
    `;
  }

  function renderVitrerieControls() {
    const glassOpts = Object.entries(GLASS_TYPES)
      .map(
        ([k, v]) =>
          `<option value="${escapeHtml(k)}" ${state.glassType === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`
      )
      .join("");

    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Type de verre identifié</span>
          <select class="season-select" data-s="glassType">${glassOpts}</select>
        </label>
        <label class="lab-field">
          <span>Épaisseur du verre</span>
          <select class="season-select" data-s="glassMm">
            <option value="3" ${Number(state.glassMm) === 3 ? "selected" : ""}>3 mm (petites fenêtres — fragile grêle)</option>
            <option value="4" ${Number(state.glassMm) === 4 ? "selected" : ""}>4 mm (standard idéal châssis froid, serre &amp; fenêtre)</option>
            <option value="6" ${Number(state.glassMm) === 6 ? "selected" : ""}>6 mm (grand panneau lourd — feuillure profonde)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Largeur fond de feuillure : <strong data-v-rebateW>${state.rebateW} cm</strong></span>
          <input type="range" min="25" max="150" step="5" value="${state.rebateW}" data-r="rebateW" />
        </label>
        <label class="lab-field">
          <span>Hauteur fond de feuillure : <strong data-v-rebateH>${state.rebateH} cm</strong></span>
          <input type="range" min="25" max="180" step="5" value="${state.rebateH}" data-r="rebateH" />
        </label>
      </div>
    `;
  }

  function renderVitrerieResults() {
    const g = GLASS_TYPES[state.glassType] || GLASS_TYPES.recuit;
    const mm = Number(state.glassMm);
    const clearanceMm = mm >= 6 ? 6 : 5; // 2,5 à 3 mm de jeu par bord → 5 à 6 mm retirés
    const cutWmm = state.rebateW * 10 - clearanceMm;
    const cutHmm = state.rebateH * 10 - clearanceMm;
    const perimeterM = +((2 * (state.rebateW + state.rebateH)) / 100).toFixed(2);
    const areaM2 = +((cutWmm * cutHmm) / 1_000_000).toFixed(2);
    // Masse verre ≈ 2,5 kg/m² par mm d'épaisseur
    const weightKg = +(areaM2 * mm * 2.5).toFixed(1);
    // Mastic à l'huile de lin : ~135 g par mètre linéaire de feuillure (lit + solin 45°)
    const puttyG = Math.round(perimeterM * 135);
    const pointsCount = Math.max(8, Math.ceil(perimeterM / 0.17));
    const minRebateDepth = mm + 8;

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Découpe à la main (molette carbure)</span>
          <strong class="calc-kpi-val">${g.cuttable ? "OUI — Verre recuit" : "NON — Ne pas entailler"}</strong>
          <small>Masse vitre (${mm} mm) : ≈ ${fmt(weightKg)} kg (${fmt(areaM2, 2)} m²)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Cotes EXACTES de coupe (jeu −${clearanceMm} mm)</span>
          <strong class="calc-kpi-val">${cutWmm} × ${cutHmm} mm</strong>
          <small>Jeu dilatation 2,5–3 mm/bord · feuillure min. ≥ ${minRebateDepth} mm</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Mastic à l'huile de lin &amp; pointes</span>
          <strong class="calc-kpi-val">≈ ${puttyG} g · ${pointsCount} pointes</strong>
          <small>Périmètre ${fmt(perimeterM, 2)} m (~135 g/m · 1 pointe tous les 15–20 cm)</small>
        </div>
      </div>

      <div class="lab-diagnosis ${g.cls}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>${escapeHtml(g.verdict)} :</strong> ${escapeHtml(g.detail)}</p>
        ${
          g.cuttable
            ? `<p style="margin:0 0 0.4rem 0;"><strong>Geste de coupe :</strong> gants + lunettes, table plane sans poussière, molette carbure lubrifiée au pétrole/huile fine, <strong>1 SEULE passe continue</strong> au « chant » cristallin (JAMAIS repasser 2 fois !), rupture immédiate et émoussage des arêtes.</p>`
            : ""
        }
        <p style="margin:0;"><strong>Pose durable au mastic :</strong> imprégnez impérativement la feuillure bois d'<strong>huile de lin</strong> avant masticage, posez sur lit fin + pointes glissées à plat, lissez le solin à <strong>45°</strong>, attendez <strong>15–30 jours</strong> de séchage en peau puis peignez en débordant de <strong>1–2 mm sur le verre</strong>.</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Formulateur 4-en-1";
    }
    const vSw = host.querySelector("[data-v-swM2]");
    if (vSw) vSw.textContent = `${state.swM2} m²`;
    const vLime = host.querySelector("[data-v-limeM2]");
    if (vLime) vLime.textContent = `${state.limeM2} m²`;
    const vLCoats = host.querySelector("[data-v-limeCoats]");
    if (vLCoats) vLCoats.textContent = `${state.limeCoats} couche${state.limeCoats > 1 ? "s" : ""}`;
    const vLPig = host.querySelector("[data-v-limePigmentPct]");
    if (vLPig) vLPig.textContent = `${state.limePigmentPct} %`;
    const vOil = host.querySelector("[data-v-oilM2]");
    if (vOil) vOil.textContent = `${state.oilM2} m²`;
    const vRW = host.querySelector("[data-v-rebateW]");
    if (vRW) vRW.textContent = `${state.rebateW} cm`;
    const vRH = host.querySelector("[data-v-rebateH]");
    if (vRH) vRH.textContent = `${state.rebateH} cm`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "suedoise"
          ? renderSuedoiseResults()
          : state.tab === "chaux"
          ? renderChauxResults()
          : state.tab === "huile"
          ? renderHuileResults()
          : renderVitrerieResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "suedoise"
        ? renderSuedoiseControls()
        : state.tab === "chaux"
        ? renderChauxControls()
        : state.tab === "huile"
        ? renderHuileControls()
        : renderVitrerieControls();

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
        <p class="lab-kicker">Finitions naturelles &amp; vitrerie • Chapitre 30.7</p>
        <h3>Formulateur Peinture suédoise, Badigeon de chaux CL 90, Huile bois &amp; Vitrerie</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="suedoise">Peinture suédoise</button>
      <button type="button" class="pill-btn" data-tab="chaux">Badigeon chaux CL 90</button>
      <button type="button" class="pill-btn" data-tab="huile">Huile de lin &amp; bois</button>
      <button type="button" class="pill-btn" data-tab="vitrerie">Vitrerie &amp; mastic</button>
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
