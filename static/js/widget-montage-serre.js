import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-montage-serre"]');

if (host) {
  const ROTATION_PLANS = {
    oceanique: {
      label: "Océanique / Doux (hivers cléments, été tempéré)",
      beds: [
        {
          group: "Planche A — Solanacées",
          s3: ["Mâche / Épinard d'hiver (oct–mars)", "Tomates indéterminées palissées + basilic (avr–oct)", "Laitues d'hiver / Claytone (oct–mars)"],
          s4: ["Épinard d'hiver (oct–fév)", "Radis / Navets primeurs (fév–avr)", "Tomates palissées — couchage (avr–oct)", "Mâche / Laitues d'hiver (oct–fév)"],
        },
        {
          group: "Planche B — Cucurbitacées",
          s3: ["Laitues d'hiver / Roquette (oct–mars)", "Concombres palissés / Melons (avr–sept)", "Épinards d'automne / Navets (sept–mars)"],
          s4: ["Laitues d'hiver / Roquette (oct–fév)", "Carottes primeurs botte (fév–avr)", "Concombres palissés / Melons (mai–sept)", "Mâche / Épinard / Mesclun (oct–fév)"],
        },
        {
          group: "Planche C — Légumineuses & Racines",
          s3: ["Oignons blancs botte / Poireaux primeurs (oct–mars)", "Haricots verts précoces fixateurs N₂ (avr–juil)", "Fenouil bulbeux / Salades d'automne (août–nov)"],
          s4: ["Oignons blancs / Poireaux primeurs (oct–mars)", "Haricots verts précoces (avr–juil)", "Fenouil / Radis d'hiver / Laitues (août–nov)", "Engrais vert avoine-vesce ou Mâche (nov–fév)"],
        },
      ],
      tip: "Climat idéal pour récolter 12 mois sur 12 avec un simple voile P17 en renfort lors des rares gelées à −5 °C. Priorité à la ventilation matinale contre le botrytis !",
    },
    continental: {
      label: "Continental / Frais (hivers rigoureux, gelées tardives)",
      beds: [
        {
          group: "Planche A — Solanacées",
          s3: ["Mâche / Épinard sous double voile P30 (oct–mars)", "Tomates palissées (mi-avr/mai–oct)", "Laitues d'hiver rustiques (oct–mars)"],
          s4: ["Mâche / Claytone sous P30 (oct–fév)", "Radis 18 jours / Épinard express (mars–fin avr)", "Tomates palissées — couchage (mai–oct)", "Épinards / Mâche hivernale (oct–fév)"],
        },
        {
          group: "Planche B — Cucurbitacées",
          s3: ["Épinard / Roquette sous P30 (oct–mars)", "Concombres palissés / Courgettes précoces (mai–sept)", "Navets primeurs / Salades d'automne (sept–nov)"],
          s4: ["Laitues d'hiver rustiques sous P30 (oct–mars)", "Mesclun asiatique / Radis (mars–fin avr)", "Concombres palissés (mai–sept)", "Mâche / Épinards d'automne (sept–fév)"],
        },
        {
          group: "Planche C — Légumineuses & Racines",
          s3: ["Poireaux primeurs / Oignons blancs (oct–avr)", "Haricots verts précoces (mai–juil)", "Choux chinois / Fenouil / Salades (août–nov)"],
          s4: ["Oignons blancs botte (oct–mars)", "Carottes primeurs / Radis (mars–mai)", "Haricots verts / Poivrons (mai–sept)", "Engrais vert seigle (oct–mars)"],
        },
      ],
      tip: "En climat froid ou > 500 m d'altitude, réduisez le pas des arceaux à 1,00–1,50 m (charge neige) et prévoyez impérativement la double couverture interne P30 pour sécuriser l'hiver !",
    },
    mediterraneen: {
      label: "Méditerranéen / Chaud (mistral/tramontane, étés > 35 °C)",
      beds: [
        {
          group: "Planche A — Solanacées",
          s3: ["Laitues / Épinards / Fèves primeurs (nov–mars)", "Tomates précoces palissées sous ombrage 40 % (mars–sept)", "Salades / Radis d'automne (oct–nov)"],
          s4: ["Épinards / Roquette (nov–fév)", "Radis / Navets très précoces (fév–mars)", "Tomates / Poivrons palissés (fin mars–sept)", "Haricots d'automne ou Salades (sept–nov)"],
        },
        {
          group: "Planche B — Cucurbitacées",
          s3: ["Carottes / Navets d'hiver (nov–mars)", "Concombres / Melons précoces (avr–août)", "Engrais vert ou Solarisation ciblée + Salades (août–nov)"],
          s4: ["Laitues d'hiver / Fenouil (nov–fév)", "Mesclun / Carottes botte (fév–avr)", "Concombres / Melons sous filet 40 % (avr–août)", "Mâche / Épinards / Blettes (sept–fév)"],
        },
        {
          group: "Planche C — Légumineuses & Racines",
          s3: ["Petits pois / Fèves d'hiver (nov–mars)", "Haricots précoces / Aubergines (avr–août)", "Choux-fleurs / Fenouil / Salades (sept–nov)"],
          s4: ["Petits pois primeurs (nov–mars)", "Haricots verts précoces (mars–juin)", "Courgettes / Basilic / Solarisation si besoin (juin–août)", "Oignons blancs / Laitues (sept–fév)"],
        },
      ],
      tip: "Pignon face au mistral/tramontane obligatoire, film EVA 200 µm DIFFUSANT + ouvrants latéraux à manivelle + filet d'ombrage 40 % extérieur dès juin pour éviter la coulure florale (> 32–35 °C).",
    },
  };

  const state = {
    tab: "structure",
    width: 4.5,
    length: 12,
    spacing: 1.5,
    anchorType: "tranchee",
    filmType: "diffusant",
    cropType: "tomate",
    conduite: "1tige",
    climate: "oceanique",
    intensity: "4series",
  };

  let done = isExerciseCompletedLocal("atelier-montage-serre");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-montage-serre", {
        tab: state.tab,
        width: state.width,
        length: state.length,
        anchorType: state.anchorType,
      });
    }
  }

  function fmt(n, d = 1) {
    return Number(n).toFixed(d).replace(".", ",");
  }

  function computeGeometry() {
    const W = state.width;
    const L = state.length;
    const groundArea = +(W * L).toFixed(1);
    // Realistic maraîcher tunnel ridge height according to width (2.1 m at 3 m width → 3.6 m at 9 m width)
    const height = +Math.min(3.7, Math.max(2.1, 1.35 + 0.25 * W)).toFixed(2);
    // Developed arch perimeter over hoop (straight low walls + arch curve ≈ 1.48 × W)
    const archDev = +(W * 1.48).toFixed(2);
    const nbArches = Math.ceil(L / state.spacing) + 1;

    // Sheet dimensions:
    // - Buried trench 40×40 cm: +0.85 m margin on EACH side (+1.70 m total width)
    // - Roll-up vents: main roof sheet clipped at ~1.3 m height + 2 roll-up skirts + 2 buried bottom aprons
    const roofSheetW =
      state.anchorType === "tranchee"
        ? +(archDev + 1.7).toFixed(1)
        : +(Math.max(archDev - 2.0, W * 0.95) + 0.6).toFixed(1);
    const roofSheetL = +(L + 1.2).toFixed(1); // +0.6 m overhang/return at each gable
    const roofArea = roofSheetW * roofSheetL;
    const sideVentsArea = state.anchorType === "vrilles" ? 2 * 2.2 * (L + 0.6) : 0; // 2 sides × (1.5 m roll-up + 0.7 m buried skirt)
    const gablesArea = 2 * (W * height * 0.85 + 2.0); // 2 gables with clipping margin
    const totalFilmM2 = Math.ceil(roofArea + sideVentsArea + gablesArea);

    const foamTapeM = Math.ceil(nbArches * archDev);
    const trenchLenM = L * 2; // les deux longueurs latérales (tranchée principale ou jupe enterrée)
    const trenchVolM3 = state.anchorType === "tranchee" ? +(L * 2 * 0.4 * 0.4).toFixed(1) : +(L * 2 * 0.25 * 0.25).toFixed(1);
    const anchorsCount = nbArches * 2;

    // Beds of 80 cm + 35 cm paths + side clearance under curve
    const nbBeds = Math.max(2, Math.floor((W - 0.25) / 1.15));
    const bedLen = Math.max(3, L - 1.0); // 0.5 m maneuvering clearance at each door
    const usableM2 = +(nbBeds * 0.8 * bedLen).toFixed(1);

    // Trellis rows: 2 rows on inner beds + 1 row on each outer curved bed (where height is lower)
    const trellisRows = nbBeds <= 2 ? 2 : (nbBeds - 2) * 2 + 2;

    return {
      W,
      L,
      groundArea,
      height,
      archDev,
      nbArches,
      roofSheetW,
      roofSheetL,
      totalFilmM2,
      foamTapeM,
      trenchLenM,
      trenchVolM3,
      anchorsCount,
      nbBeds,
      bedLen,
      usableM2,
      trellisRows,
    };
  }

  function renderSharedDimControls() {
    return `
      <label class="lab-field">
        <span>Largeur du tunnel : <strong data-v-width>${fmt(state.width, 1)} m</strong></span>
        <input type="range" min="3" max="9" step="0.5" value="${state.width}" data-r="width" />
      </label>
      <label class="lab-field">
        <span>Longueur du tunnel : <strong data-v-length>${state.length} m</strong></span>
        <input type="range" min="6" max="30" step="2" value="${state.length}" data-r="length" />
      </label>
    `;
  }

  function renderStructureControls() {
    return `
      <div class="lab-controls-grid">
        ${renderSharedDimControls()}
        <label class="lab-field">
          <span>Pas entre arceaux galvanisés</span>
          <select class="season-select" data-s="spacing">
            <option value="2" ${state.spacing === 2 ? "selected" : ""}>2,00 m (plaine abritée, peu de neige)</option>
            <option value="1.5" ${state.spacing === 1.5 ? "selected" : ""}>1,50 m (standard durable recommandé)</option>
            <option value="1" ${state.spacing === 1 ? "selected" : ""}>1,00 m (montagne &gt; 500 m / vent fort)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Système d'ancrage &amp; d'aération latérale</span>
          <select class="season-select" data-s="anchorType">
            <option value="tranchee" ${state.anchorType === "tranchee" ? "selected" : ""}>Tranchée enterrée 40×40 cm (bâche enterrée des 2 côtés)</option>
            <option value="vrilles" ${state.anchorType === "vrilles" ? "selected" : ""}>Vrilles hélicoïdales + ouvrants latéraux à manivelle</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Choix du film PE thermique EVA 200 µm</span>
          <select class="season-select" data-s="filmType">
            <option value="diffusant" ${state.filmType === "diffusant" ? "selected" : ""}>EVA 200 µm diffusant (opalescent — anti-brûlures)</option>
            <option value="cristal" ${state.filmType === "cristal" ? "selected" : ""}>EVA 200 µm cristal (transparent — hiver/nord)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderStructureResults() {
    const g = computeGeometry();
    const legal =
      g.height <= 1.8
        ? "Dispense totale (≤ 1,80 m, art. R.421-2 g) · vérifier PLU"
        : g.height <= 4.0 && g.groundArea <= 2000
        ? "Déclaration préalable (DP, art. R.421-9 e · délai 1 mois) · vérifier PLU/ABF"
        : "Permis de construire (PC, > 4 m ou > 2 000 m²)";

    const warnVent = g.L >= 10 && state.anchorType === "tranchee";
    const warnWide = g.W >= 6 && state.spacing >= 2;
    const isWarn = warnVent || warnWide;

    const notes = [];
    if (warnVent) {
      notes.push(`⚠ Tunnel de ${g.L} m sans ouvrants latéraux : au-delà de 8–10 m, deux portes aux pignons ne suffisent plus en été (> 40 °C, coulure des tomates !). Passez aux ouvrants latéraux à manivelle + vrilles hélicoïdales.`);
    }
    if (warnWide) {
      notes.push(`⚠ Portée de ${fmt(g.W, 1)} m avec pas de 2,00 m : préférez un pas de 1,50 m en acier Ø 40–60 mm (1,5–2 mm d'épaisseur) avec 4 croix de contreventement pour encaisser vent et neige.`);
    }
    notes.push(
      state.anchorType === "tranchee"
        ? `Ancrage tranchée 40×40 cm : creusez ${g.trenchLenM} ml (≈ ${fmt(g.trenchVolM3, 1)} m³ de terre), enterrez la bâche en L vers l'extérieur (côté au vent en premier !) et tassez en plusieurs passes.`
        : `Ancrage mécanique : posez ${g.anchorsCount} vrilles hélicoïdales (60–80 cm) sur les pieds d'arceaux + 2 réducteurs à manivelle + tubes Ø 25–32 mm + sangles anti-battement tous les 2 m.`
    );
    notes.push(
      `Pose EVA 200 µm (${state.filmType}) : collez ${g.foamTapeM} m de bande mousse thermique blanche sur les arceaux, vérifiez la FACE ANTI-GOUTTE À L'INTÉRIEUR et bâchez impérativement par 15–22 °C sans vent (< 10 km/h) !`
    );

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Film EVA 200 µm (toit + pignons${state.anchorType === "vrilles" ? " + latéraux" : ""})</span>
          <strong class="calc-kpi-val">≈ ${g.totalFilmM2} m²</strong>
          <small>Nappe de toit : ${fmt(g.roofSheetW, 1)} × ${fmt(g.roofSheetL, 1)} m (développé ${fmt(g.archDev, 1)} m)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Ossature galvanisée &amp; mousse</span>
          <strong class="calc-kpi-val">${g.nbArches} arceaux</strong>
          <small>Hauteur ≈ ${fmt(g.height, 2)} m · 4 croix de contreventement · ${g.foamTapeM} m mousse</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Emprise au sol &amp; urbanisme</span>
          <strong class="calc-kpi-val">${fmt(g.groundArea, 0)} m²</strong>
          <small>${escapeHtml(legal)}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${isWarn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        ${notes.map((n, i) => `<p style="margin:${i === notes.length - 1 ? "0" : "0 0 0.45rem 0"};">${escapeHtml(n)}</p>`).join("")}
      </div>
    `;
  }

  function renderPalissageControls() {
    return `
      <div class="lab-controls-grid">
        ${renderSharedDimControls()}
        <label class="lab-field">
          <span>Culture palissée d'été principale</span>
          <select class="season-select" data-s="cropType">
            <option value="tomate" ${state.cropType === "tomate" ? "selected" : ""}>Tomates indéterminées (crochets bobines + couchage / layering)</option>
            <option value="concombre" ${state.cropType === "concombre" ? "selected" : ""}>Concombres palissés (parapluie ou descente douce)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Mode de conduite sur le rang</span>
          <select class="season-select" data-s="conduite" ${state.cropType === "concombre" ? "disabled" : ""}>
            ${
              state.cropType === "concombre"
                ? `<option value="1tige" selected>1 tige unique (parapluie ou descente douce · écart 50 cm)</option>`
                : `<option value="1tige" ${state.conduite === "1tige" ? "selected" : ""}>1 tige / pied (écart 40 cm · 1 crochet/pied)</option>
                   <option value="2tiges" ${state.conduite === "2tiges" ? "selected" : ""}>2 tiges en V / pied (écart 55 cm · 2 crochets/pied)</option>`
            }
          </select>
        </label>
      </div>
    `;
  }

  function renderPalissageResults() {
    const g = computeGeometry();
    const plantSpacing = state.cropType === "concombre" ? 0.5 : state.conduite === "1tige" ? 0.4 : 0.55;
    const plantsPerRow = Math.max(4, Math.floor(g.bedLen / plantSpacing));
    const totalPlants = plantsPerRow * g.trellisRows;
    const hooks = state.cropType === "tomate" && state.conduite === "2tiges" ? totalPlants * 2 : totalPlants;
    const wireLenM = Math.ceil(g.trellisRows * (g.L + 2.5)); // +2.5 m per row for independent end anchors
    const peakLoadKg = Math.round(g.trellisRows * g.bedLen * (state.cropType === "tomate" ? 10 : 7.5));
    const yieldMin =
      state.cropType === "tomate"
        ? Math.round(totalPlants * (state.conduite === "2tiges" ? 10.5 : 7.5))
        : Math.round(totalPlants * 18);
    const yieldMax =
      state.cropType === "tomate"
        ? Math.round(totalPlants * (state.conduite === "2tiges" ? 15.5 : 11.5))
        : Math.round(totalPlants * 28);
    const weeklyMin = Math.max(10, Math.round((hooks / 60) * 20));

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Planches permanentes de 80 cm</span>
          <strong class="calc-kpi-val">${g.nbBeds} planches</strong>
          <small>Surface cultivée utile : ${fmt(g.usableM2, 1)} m² (longueur utile ${fmt(g.bedLen, 1)} m)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Plants &amp; crochets bobines (${g.trellisRows} rangs)</span>
          <strong class="calc-kpi-val">${totalPlants} plants · ${hooks} crochets</strong>
          <small>Fil galvanisé Ø 3 mm à tendre : ≈ ${wireLenM} m · bobines 10–15 m</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Charge suspendue max &amp; récolte</span>
          <strong class="calc-kpi-val">≈ ${peakLoadKg} kg suspendus</strong>
          <small>Récolte estivale : ${yieldMin}–${yieldMax} ${state.cropType === "tomate" ? "kg de tomates" : "concombres"}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${peakLoadKg >= 350 ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Architecture des rangs :</strong> ${g.nbBeds <= 2 ? "1 rang palissé par planche" : `2 rangs en quinconce sur les ${g.nbBeds - 2} planche${g.nbBeds - 2 > 1 ? "s" : ""} centrale${g.nbBeds - 2 > 1 ? "s" : ""} + 1 rang côté allée sur les 2 planches de bordure (hauteur réduite sous la courbe)`}. ${peakLoadKg >= 350 ? `⚠ Avec ≈ ${peakLoadKg} kg en juillet, ancrez IMPÉRATIVEMENT les fils Ø 3 mm sur des piquets obliques indépendants derrière les pignons !` : "Fixez les fils sur barres de culture à 2,00–2,20 m de haut avec tendeurs."}</p>
        <p style="margin:0;"><strong>Routine hebdomadaire (≈ ${weeklyMin} min/semaine, le matin par temps sec) :</strong> ${state.cropType === "tomate" ? "ébourgeonnage, clipsage, effeuillage sous le bouquet mûr (garder 12–15 feuilles actives) et descente/décalage de 40–50 cm (layering)." : "suppression des fleurs sous 40 cm au démarrage, enroulement sur ficelle puis conduite en parapluie au fil."}</p>
      </div>
    `;
  }

  function renderRotationsControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Zone climatique de votre tunnel</span>
          <select class="season-select" data-s="climate">
            ${Object.entries(ROTATION_PLANS)
              .map(([id, c]) => `<option value="${id}" ${state.climate === id ? "selected" : ""}>${escapeHtml(c.label)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Intensité annuelle sous abri</span>
          <select class="season-select" data-s="intensity">
            <option value="3series" ${state.intensity === "3series" ? "selected" : ""}>3 séries / an (autonomie sereine &amp; repos hivernal)</option>
            <option value="4series" ${state.intensity === "4series" ? "selected" : ""}>4 séries / an (bio-intensif 12 mois sur 12)</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderRotationsResults() {
    const g = computeGeometry();
    const plan = ROTATION_PLANS[state.climate] || ROTATION_PLANS.oceanique;
    const key = state.intensity === "4series" ? "s4" : "s3";
    const leachLiters = Math.round(g.usableM2 * 120); // 120 L/m² avg (100–150 L/m²)
    const compostLiters = Math.round(g.usableM2 * 8); // 0.8 cm = 8 L/m²
    const twoBedNote =
      g.nbBeds <= 2
        ? `<p style="margin:0 0 0.45rem 0;"><strong>Tunnel étroit (${g.nbBeds} planches) :</strong> divisez vos 2 planches en <strong>3 ou 4 zones longitudinales</strong> (ex. demi-planches) pour conserver une vraie rotation triennale A → B → C sans ramener de Solanacées trop tôt au même endroit.</p>`
        : "";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Planches de 80 cm à faire tourner</span>
          <strong class="calc-kpi-val">${g.nbBeds} planches (${fmt(g.usableM2, 1)} m²)</strong>
          <small>${g.nbBeds <= 2 ? "Découper en 3 zones longitudinales A → B → C" : "Rotation annuelle A → B → C (≥ 3 ans entre Solanacées)"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Lessivage hivernal des sels</span>
          <strong class="calc-kpi-val">${leachLiters.toLocaleString("fr-FR")} L d'eau</strong>
          <small>100–150 L/m² en 4–6 passes lentes (déc.–fév.)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Dose sobre de compost mûr / an</span>
          <strong class="calc-kpi-val">≈ ${compostLiters} L/an</strong>
          <small>0,5–1 cm/an seulement (la chaleur double la minéralisation)</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        ${twoBedNote}
        ${plan.beds
          .map(
            (b) =>
              `<p style="margin:0 0 0.45rem 0;"><strong>${escapeHtml(b.group)} :</strong> ${b[key].map((s) => escapeHtml(s)).join(" → ")}</p>`
          )
          .join("")}
        <p style="margin:0 0 0.45rem 0;"><strong>Conseil climatique :</strong> ${escapeHtml(plan.tip)}</p>
        <p style="margin:0;"><strong>Solarisation raisonnée :</strong> uniquement en dernier recours contre nématodes/sclérotinia (sol saturé d'eau sous film PE fin 30–50 µm pendant 4–6 sem. en juillet–août), suivie immédiatement de compost vivant et d'un engrais vert.</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Dimensionneur 3-en-1";
    }
    const vW = host.querySelector("[data-v-width]");
    if (vW) vW.textContent = `${fmt(state.width, 1)} m`;
    const vL = host.querySelector("[data-v-length]");
    if (vL) vL.textContent = `${state.length} m`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "structure"
          ? renderStructureResults()
          : state.tab === "palissage"
          ? renderPalissageResults()
          : renderRotationsResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "structure"
        ? renderStructureControls()
        : state.tab === "palissage"
        ? renderPalissageControls()
        : renderRotationsControls();

    ctrl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const key = sel.dataset.s;
        state[key] = key === "spacing" ? Number(sel.value) : sel.value;
        markInteracted();
        if (key === "cropType") renderControls();
        else updateResults();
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
        <p class="lab-kicker">Serre tunnel &amp; conduite intensive • Chapitre 13.3</p>
        <h3>Dimensionneur Bâche EVA, Ancrage, Palissage Pro &amp; Rotations 4 Saisons</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="structure">Bâche EVA &amp; Ancrage</button>
      <button type="button" class="pill-btn" data-tab="palissage">Planches 80 cm &amp; Palissage</button>
      <button type="button" class="pill-btn" data-tab="rotations">Rotations 3–4 séries/an</button>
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
