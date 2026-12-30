import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-cultures-specialisees"]');

if (host) {
  const state = {
    tab: "lin",
    flaxM2: 15,
    hopPlants: 3,
    saffronBulbs: 200,
    trufflePh: 7.9,
    truffleDrain: "bon",
    truffleSummer: "arrose",
    truffleHistory: "prairie",
  };

  let done = isExerciseCompletedLocal("atelier-cultures-specialisees");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-cultures-specialisees", {
        tab: state.tab,
        flaxM2: state.flaxM2,
        hopPlants: state.hopPlants,
        saffronBulbs: state.saffronBulbs,
      });
    }
  }

  function renderLinControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface semée en lin textile (variété fibre) : <strong data-v-flaxM2>${state.flaxM2} m²</strong></span>
          <input type="range" min="5" max="100" step="5" value="${state.flaxM2}" data-r="flaxM2" />
        </label>
      </div>
    `;
  }

  function renderLinResults() {
    const seedG = Math.round(state.flaxM2 * 13.5);
    const strawMin = +(state.flaxM2 * 0.6).toFixed(1);
    const strawMax = +(state.flaxM2 * 0.8).toFixed(1);
    const fiberMin = +(state.flaxM2 * 0.1).toFixed(2);
    const fiberMax = +(state.flaxM2 * 0.13).toFixed(2);
    const clothMin = +(state.flaxM2 * 0.2).toFixed(1);
    const clothMax = +(state.flaxM2 * 0.3).toFixed(1);
    const hoursMin = Math.round(state.flaxM2 * 4);
    const hoursMax = Math.round(state.flaxM2 * 6);

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Semences nécessaires (1 800–2 000 graines/m²)</span>
          <strong class="calc-kpi-val">${seedG} g</strong>
          <small>≈ 13,5 g/m² · variété fibre pure (rotation 6–7 ans)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Filasse totale (long brin + étoupe)</span>
          <strong class="calc-kpi-val">${fiberMin.toFixed(1).replace(".", ",")}–${fiberMax.toFixed(1).replace(".", ",")} kg</strong>
          <small>Depuis ${strawMin}–${strawMax} kg de paille sèche arrachée</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Toile de lin tissée estimée</span>
          <strong class="calc-kpi-val">${clothMin.toFixed(1).replace(".", ",")}–${clothMax.toFixed(1).replace(".", ",")} m²</strong>
          <small>Travail 100 % manuel complet : ≈ ${hoursMin}–${hoursMax} h</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Séquence exacte :</strong> semis serré mars–avril (1–2 cm) → <strong>arrachage avec racine</strong> à ~100 jours (JAMAIS fauchage) → égrugeage des graines → <strong>rouissage à terre 3–6 semaines</strong> (pectinolyse) → broyage → teillage → sérançage.</p>
        <p style="margin:0;"><strong>Rappel légal chanvre (France) :</strong> la culture du chanvre textile est réservée aux agriculteurs actifs (catalogue UE &lt; 0,3 % THC, semences certifiées, déclaration) ; au jardin familial, choisissez le <strong>lin textile</strong> !</p>
      </div>
    `;
  }

  function renderHoublonControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Nombre de pieds FEMELLES adultes (an 3+) : <strong data-v-hopPlants>${state.hopPlants} pied${state.hopPlants > 1 ? "s" : ""}</strong></span>
          <input type="range" min="1" max="15" step="1" value="${state.hopPlants}" data-r="hopPlants" />
        </label>
      </div>
    `;
  }

  function renderHoublonResults() {
    const dryMin = Math.round(state.hopPlants * 400);
    const dryMax = Math.round(state.hopPlants * 900);
    const freshMin = +((dryMin * 4) / 1000).toFixed(1);
    const freshMax = +((dryMax * 4) / 1000).toFixed(1);
    const brewsMin = Math.round(dryMin / 80);
    const brewsMax = Math.round(dryMax / 60);

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Cônes secs récoltés (8–10 % HR)</span>
          <strong class="calc-kpi-val">${(dryMin / 1000).toFixed(2).replace(".", ",")}–${(dryMax / 1000).toFixed(2).replace(".", ",")} kg</strong>
          <small>Soit ${freshMin}–${freshMax} kg de cônes frais (fin août–septembre)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Brassins de 20 L couverts (~60–80 g/brassin)</span>
          <strong class="calc-kpi-val">${brewsMin}–${brewsMax} brassins</strong>
          <small>Soit ${brewsMin * 20} à ${brewsMax * 20} L de bière paysanne</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Séchage maximal lupuline</span>
          <strong class="calc-kpi-val">40–45 °C maximum</strong>
          <small>Tige centrale cassante → sous vide à −18 °C</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Architecture :</strong> prévoyez ${state.hopPlants}×(1,2 m) = <strong>${(state.hopPlants * 1.2).toFixed(1).replace(".", ",")} m linéaires</strong> sous câble tendu à <strong>4–6 m de haut</strong>, avec ficelles en coco (enroulement sens horaire).</p>
        <p style="margin:0;"><strong>Conduite anti-mildiou :</strong> gardez uniquement <strong>3–4 lianes/pied</strong> après suppression des pousses de taureau, effeuillez la base sur 80–100 cm en juin et éliminez tout pied mâle sauvage proche.</p>
      </div>
    `;
  }

  function renderSafranControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Nombre de cormes (calibre 8/9+ plantés à 15 cm) : <strong data-v-saffronBulbs>${state.saffronBulbs} bulbes</strong></span>
          <input type="range" min="50" max="2000" step="50" value="${state.saffronBulbs}" data-r="saffronBulbs" />
        </label>
      </div>
    `;
  }

  function renderSafranResults() {
    // Year 2-3 mature beds: ~1.5 flowers/bulb avg → 175 flowers per dry gram
    const flowersMin = Math.round(state.saffronBulbs * 1.1);
    const flowersMax = Math.round(state.saffronBulbs * 2.0);
    const dryMin = +(flowersMin / 190).toFixed(1);
    const dryMax = +(flowersMax / 160).toFixed(1);
    const hoursMin = +((flowersMin / 120) * 1.0).toFixed(1); // picking + pruning ~120 flowers/h
    const hoursMax = +((flowersMax / 100) * 1.0).toFixed(1);
    const areaM2 = +(state.saffronBulbs / 35).toFixed(1);

    const saffronMsg =
      state.saffronBulbs <= 300
        ? "✓ Échelle idéale pour un foyer : autonomie totale en safran gastronomique sans surcharge en octobre !"
        : state.saffronBulbs <= 1000
        ? "✓ Échelle intermédiaire (partage / petit complément) : prévoyez 30 à 90 min chaque matin d'octobre pour la cueillette et l'émondage le jour même."
        : "⚠ Attention au pic de main-d'œuvre : au-delà de 1 000 cormes, la cueillette matinale et l'émondage le jour même mobilisent plusieurs heures CHAQUE jour pendant 2–3 semaines !";

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Safran sec estimé (an 2–3 · 150–200 fleurs/g)</span>
          <strong class="calc-kpi-val">${dryMin.toFixed(1).replace(".", ",")}–${dryMax.toFixed(1).replace(".", ",")} g</strong>
          <small>Pour ${flowersMin} à ${flowersMax} fleurs en octobre</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Travail concentré sur 15–20 jours d'octobre</span>
          <strong class="calc-kpi-val">≈ ${hoursMin}–${hoursMax} h</strong>
          <small>Cueillette à l'aube + émondage des 3 stigmates le jour même</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Surface de planche drainante</span>
          <strong class="calc-kpi-val">≈ ${areaM2.toFixed(1).replace(".", ",")} m²</strong>
          <small>~35 cormes/m² · grille anti-campagnols conseillée</small>
        </div>
      </div>

      <div class="lab-diagnosis ${state.saffronBulbs > 1000 ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Séchage &amp; affinage :</strong> séchez à <strong>45–50 °C (20–40 min)</strong> jusqu'à 80 % de perte de poids, puis laissez <strong>affiner 1 à 2 mois</strong> en bocal hermétique opaque pour développer le safranal.</p>
        <p style="margin:0;">${saffronMsg}</p>
      </div>
    `;
  }

  function renderTruffeControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>pH eau mesuré du sol : <strong data-v-trufflePh>pH ${state.trufflePh.toFixed(1).replace(".", ",")}</strong></span>
          <input type="range" min="5.5" max="8.6" step="0.1" value="${state.trufflePh}" data-r="trufflePh" />
        </label>
        <label class="lab-field">
          <span>Drainage &amp; structure du sol</span>
          <select class="season-select" data-s="truffleDrain">
            <option value="bon" ${state.truffleDrain === "bon" ? "selected" : ""}>Grumeleux, caillouteux, très drainant</option>
            <option value="moyen" ${state.truffleDrain === "moyen" ? "selected" : ""}>Limono-argileux moyen</option>
            <option value="mauvais" ${state.truffleDrain === "mauvais" ? "selected" : ""}>Argile lourde compacte / eau stagnante l'hiver</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Eau en juillet–août</span>
          <select class="season-select" data-s="truffleSummer">
            <option value="arrose" ${state.truffleSummer === "arrose" ? "selected" : ""}>Orages d'été ou arrosage d'appoint possible</option>
            <option value="sec" ${state.truffleSummer === "sec" ? "selected" : ""}>Sécheresse absolue sans point d'eau</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Précédent cultural de la parcelle</span>
          <select class="season-select" data-s="truffleHistory">
            <option value="prairie" ${state.truffleHistory === "prairie" ? "selected" : ""}>Ancienne prairie, vigne ou terre agricole ouverte</option>
            <option value="foret" ${state.truffleHistory === "foret" ? "selected" : ""}>Ancienne forêt / bois récemment défriché</option>
          </select>
        </label>
      </div>
    `;
  }

  function renderTruffeResults() {
    let score = 0;
    const issues = [];
    const badPh = state.trufflePh < 7.2 || state.trufflePh > 8.5;
    const badDrain = state.truffleDrain === "mauvais";
    const disqualified = badPh || badDrain;

    if (state.trufflePh >= 7.5 && state.trufflePh <= 8.3) score += 3;
    else if (!badPh) {
      score += 1;
      issues.push("pH limite : Tuber melanosporum exige idéalement pH 7,5–8,3 avec calcaire actif naturel (un chaulage artificiel ne corrige pas durablement un sol acide profond).");
    } else {
      issues.push("⛔ pH INCOMPATIBLE (< 7,2 ou > 8,5) : n'investissez PAS dans une truffière à Tuber melanosporum sur ce terrain !");
    }

    if (state.truffleDrain === "bon") score += 3;
    else if (state.truffleDrain === "moyen") {
      score += 1;
      issues.push("Drainage moyen : risque d'asphyxie du mycélium en hiver pluvieux.");
    } else {
      issues.push("⛔ Sol argileux compact / hydromorphe : éliminatoire pour la truffe noire !");
    }

    if (state.truffleSummer === "arrose") score += 2;
    else issues.push("⚠ Sans orages réguliers ni possibilité d'irrigation estivale (juillet–août), les jeunes truffettes avortent lors des canicules.");

    if (state.truffleHistory === "prairie") score += 2;
    else issues.push("⚠ Précédent forestier récent : sol déjà colonisé par d'autres champignons ectomycorhiziens concurrents (risque élevé d'échec).");

    const verdict = disqualified
      ? { cls: "is-warn", title: "Terrain NON adapté à la truffe noire (critère éliminatoire)", text: "N'engagez pas d'argent dans des plants truffiers sur ce sol : un pH hors plage (< 7,2 ou > 8,5) ou un sol hydromorphe est rédhibitoire malgré les autres critères. Orientez-vous vers des champignons cultivés sûrs (shiitakés, strophaires, chap. 18.2) ou un verger classique !" }
      : score >= 8
      ? { cls: "is-ok", title: "Terrain compatible (score " + score + "/10)", text: "Votre profil répond aux exigences strictes de Tuber melanosporum. Faites confirmer le calcaire actif par analyse de laboratoire, achetez UNIQUEMENT des plants certifiés CTIFL/INRAE, comptez 7–12 ans d'attente et un rendement réaliste moyen de 10–30 kg/ha/an (30–50 % d'arbres producteurs)." }
      : score >= 5
      ? { cls: "is-warn", title: "Terrain fragile / risqué (score " + score + "/10)", text: "Plusieurs facteurs limitent fortement la réussite. Ne plantez pas à grande échelle sans analyse pédologique complète (pH, calcaire actif, texture, C/N) et sans solution d'arrosage estival." }
      : { cls: "is-warn", title: "Terrain NON adapté à la truffe noire (score " + score + "/10)", text: "N'engagez pas d'argent dans des plants truffiers sur ce sol : 90 % des échecs viennent d'un sol trop acide, trop lourd ou déjà forestier. Orientez-vous vers des champignons cultivés sûrs (shiitakés, strophaires, chap. 18.2) ou un verger classique !" };

    return `
      <div class="lab-diagnosis ${verdict.cls}" style="margin-top:0.9rem;" aria-live="polite">
        <p style="margin:0 0 0.5rem 0;"><strong>${escapeHtml(verdict.title)} :</strong> ${escapeHtml(verdict.text)}</p>
        ${issues.map((i) => `<p style="margin:0 0 0.35rem 0;">• ${escapeHtml(i)}</p>`).join("")}
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur 4-en-1";
    }
    const vFlax = host.querySelector("[data-v-flaxM2]");
    if (vFlax) vFlax.textContent = `${state.flaxM2} m²`;
    const vHop = host.querySelector("[data-v-hopPlants]");
    if (vHop) vHop.textContent = `${state.hopPlants} pied${state.hopPlants > 1 ? "s" : ""}`;
    const vSaf = host.querySelector("[data-v-saffronBulbs]");
    if (vSaf) vSaf.textContent = `${state.saffronBulbs} bulbes`;
    const vPh = host.querySelector("[data-v-trufflePh]");
    if (vPh) vPh.textContent = `pH ${state.trufflePh.toFixed(1).replace(".", ",")}`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "lin"
          ? renderLinResults()
          : state.tab === "houblon"
          ? renderHoublonResults()
          : state.tab === "safran"
          ? renderSafranResults()
          : renderTruffeResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "lin"
        ? renderLinControls()
        : state.tab === "houblon"
        ? renderHoublonControls()
        : state.tab === "safran"
        ? renderSafranControls()
        : renderTruffeControls();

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
        <p class="lab-kicker">Cultures spécialisées paysannes • Chapitre 18.5</p>
        <h3>Calculateur Lin textile, Houblonnière, Safran &amp; Audit sol truffier</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="lin">Lin textile</button>
      <button type="button" class="pill-btn" data-tab="houblon">Houblonnière</button>
      <button type="button" class="pill-btn" data-tab="safran">Safran</button>
      <button type="button" class="pill-btn" data-tab="truffe">Audit sol truffier</button>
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
