import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-transformation-fruits"]');

if (host) {
  const JAM_FRUITS = {
    coing: { label: "Coings / Groseilles / Cassis", pectin: "Très riche (prise rapide)", lemonPerKg: 10 },
    pomme_prune: { label: "Pommes / Prunes / Mirabelles", pectin: "Riche à moyenne", lemonPerKg: 15 },
    abricot: { label: "Abricots / Pêches", pectin: "Moyenne à faible", lemonPerKg: 25 },
    fraise_cerise: { label: "Fraises / Cerises / Poires mûres", pectin: "Pauvre (ajouter ½ pomme verte râpée + citron !)", lemonPerKg: 35 },
  };

  const state = {
    tab: "jus",
    kg: 60,
    ripeness: "croquante",
    di: 1052,
    df: 1004,
    ciderL: 30,
    jamFruit: "pomme_prune",
    jamKg: 2.0,
    sugarPct: 60,
  };

  let done = isExerciseCompletedLocal("atelier-transformation-fruits");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-transformation-fruits", { tab: state.tab });
    }
  }

  function updateHeader() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur verger";
    }
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.className = `btn ${btn.dataset.tab === state.tab ? "btn-primary" : "btn-ghost"}`;
    });
  }

  function updateOutput() {
    const out = host.querySelector("[data-calc-out]");
    if (!out) return;

    if (state.tab === "jus") {
      const vKg = host.querySelector("[data-v-kg]");
      if (vKg) vKg.textContent = `${state.kg} kg`;
      const yMap = { croquante: 0.65, moyenne: 0.58, blette: 0.45 };
      const juiceL = Math.round(state.kg * yMap[state.ripeness] * 10) / 10;
      const marcKg = Math.round((state.kg - juiceL * 1.04) * 10) / 10;
      const bottles = Math.floor(juiceL);

      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Jus pressé attendu</span>
            <strong class="calc-kpi-val">${juiceL.toFixed(1).replace(".", ",")} L</strong>
            <small>≈ ${bottles} bouteilles d'1 L (marc ≈ ${Math.max(0, marcKg).toFixed(0)} kg au compost/poules)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Pasteurisation cible</span>
            <strong class="calc-kpi-val">78–80 °C</strong>
            <small>2 à 3 min · jamais d'ébullition (100 °C = goût cuit)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Conservation</span>
            <strong class="calc-kpi-val">12–24 mois</strong>
            <small>Embouteillage brûlant à ras bord + coucher 5 min</small>
          </div>
        </div>
        <div class="lab-diagnosis ${state.ripeness === "blette" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            <li><strong>Sécurité patuline :</strong> écartez 100 % des fruits moisis ou pourris de brun — la patuline résiste à 80 °C comme à 100 °C !</li>
            <li><strong>Équilibre gustatif :</strong> assemblez ~65 % de pommes douces + 25–35 % de pommes acidulées pour un jus vif sans sucre ajouté.</li>
            ${state.ripeness === "blette" ? "<li>Des pommes devenues farineuses colmatent les toiles et perdent jusqu'à 20 points de rendement : pressez plus tôt ou mélangez avec des pommes fermes !</li>" : ""}
          </ul>
        </div>
      `;
    } else if (state.tab === "cidre") {
      const dfSafe = Math.min(state.df, state.di - 2);
      const abv = Math.max(0, (state.di - dfSafe) / 7.6);
      const brix = ((state.di - 1000) / 4).toFixed(1).replace(".", ",");
      const primeSugarG = Math.round(state.ciderL * 4.5);
      const bottles75 = Math.floor(state.ciderL / 0.75);
      const bombRisk = dfSafe > 1006;

      const vDi = host.querySelector("[data-v-di]");
      if (vDi) vDi.textContent = `${state.di} (~${brix} °Brix)`;
      const vDf = host.querySelector("[data-v-df]");
      if (vDf) vDf.textContent = `${dfSafe}`;
      const vL = host.querySelector("[data-v-ciderL]");
      if (vL) vL.textContent = `${state.ciderL} L`;

      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Alcool estimé (ABV)</span>
            <strong class="calc-kpi-val">≈ ${abv.toFixed(1).replace(".", ",")} % vol.</strong>
            <small>(${state.di} − ${dfSafe}) ÷ 7,6</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Sucre de prise de mousse</span>
            <strong class="calc-kpi-val">${bombRisk ? "0 g (⚠ risque !)" : `${primeSugarG} g`}</strong>
            <small>${bombRisk ? "Densité encore trop haute !" : "4,5 g/L sur cidre sec stabilisé"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Bouteilles champenoises</span>
            <strong class="calc-kpi-val">${bottles75} × 75 cL</strong>
            <small>Verre épais spécial pression + bouchon solide</small>
          </div>
        </div>
        <div class="lab-diagnosis ${bombRisk ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${bombRisk
              ? `<li><strong>⚠ DANGER BOUTEILLE-BOMBE :</strong> à densité ${dfSafe}, il reste beaucoup de sucres fermentescibles (~${(((dfSafe - 1000) * 2.6) / 4).toFixed(1).replace(".", ",")} bars potentiels !). Ne mettez en bouteille qu'après stabilisation vérifiée sur 7 jours (1000–1005) ou avec protocole de pasteurisation / chapeau brun maîtrisé !</li>`
              : `<li><strong>✓ Embouteillage sûr :</strong> vérifiez que la densité ${dfSafe} ne bouge plus sur 7 jours, ajoutez ${primeSugarG} g de sucre dissous pour ${state.ciderL} L et fermez en bouteilles épaisses à cidre.</li>`}
            <li><strong>Fermentation fraîche :</strong> 8–14 °C sous barboteur anaérobie (sans O₂ pour éviter la piqûre acétique / vinaigre) ; assemblage idéal ~40 % douces · 20 % acidulées · 40 % amères/tanniques.</li>
          </ul>
        </div>
      `;
    } else {
      const jf = JAM_FRUITS[state.jamFruit];
      const sugarG = Math.round(state.jamKg * 1000 * (state.sugarPct / 100));
      const lemonMl = Math.round(state.jamKg * jf.lemonPerKg);
      const jars = Math.max(1, Math.round(((state.jamKg * 1000 + sugarG) * 0.8) / 350));
      const lowSugar = state.sugarPct < 65;

      const vJkg = host.querySelector("[data-v-jamKg]");
      if (vJkg) vJkg.textContent = `${state.jamKg.toFixed(1).replace(".", ",")} kg`;
      const vSpct = host.querySelector("[data-v-sugarPct]");
      if (vSpct) vSpct.textContent = `${state.sugarPct} %`;

      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Sucre &amp; jus de citron</span>
            <strong class="calc-kpi-val">${sugarG} g de sucre</strong>
            <small>+ ~${lemonMl} mL de jus de citron (cible pH 2,8–3,3)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Cuisson &amp; pots 350 g</span>
            <strong class="calc-kpi-val">104–105 °C</strong>
            <small>≈ ${jars} pot${jars > 1 ? "s" : ""} (test de l'assiette froide)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Pectine naturelle</span>
            <strong class="calc-kpi-val" style="font-size:0.95rem;">${escapeHtml(jf.pectin)}</strong>
          </div>
        </div>
        <div class="lab-diagnosis ${lowSugar ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${lowSugar
              ? `<li><strong>⚠ Confiture allégée (${state.sugarPct} %) :</strong> délicieuse et très fruitée, mais l'activité de l'eau reste trop élevée pour le placard sans traitement → <strong>conservez impérativement au réfrigérateur (2–3 semaines) ou pasteurisez les pots fermés 20 min à 85–90 °C au bain-marie !</strong></li>`
              : `<li><strong>✓ Conservation longue :</strong> taux de sucre suffisant (~60–65 % de sucres totaux après évaporation) pour 12 à 24 mois au placard frais en pots ébouillantés remplis brûlants.</li>`}
            <li>Astuce bio anti-gaspillage : un petit nouet en gaze contenant pépins et trognons de pommes/coings libère gratuitement sa pectine pendant la cuisson !</li>
          </ul>
        </div>
      `;
    }
  }

  function mountControls() {
    const body = host.querySelector("[data-tab-body]");
    if (!body) return;
    if (state.tab === "jus") {
      body.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Masse de fruits sains triés : <strong data-v-kg></strong></span>
            <input type="range" min="10" max="250" step="5" value="${state.kg}" data-r="kg" />
          </label>
          <label class="lab-field">
            <span>État des pommes / poires</span>
            <select class="season-select" data-s="ripeness">
              <option value="croquante" ${state.ripeness === "croquante" ? "selected" : ""}>Croquantes à juste maturité (~65 %)</option>
              <option value="moyenne" ${state.ripeness === "moyenne" ? "selected" : ""}>Maturité avancée (~58 %)</option>
              <option value="blette" ${state.ripeness === "blette" ? "selected" : ""}>Trop mûres / farineuses (~45 %)</option>
            </select>
          </label>
        </div>
        <div data-calc-out style="margin-top:0.85rem;"></div>
      `;
    } else if (state.tab === "cidre") {
      body.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Densité initiale du moût : <strong data-v-di></strong></span>
            <input type="range" min="1040" max="1065" step="1" value="${state.di}" data-r="di" />
          </label>
          <label class="lab-field">
            <span>Densité à l'embouteillage : <strong data-v-df></strong></span>
            <input type="range" min="1000" max="1025" step="1" value="${state.df}" data-r="df" />
          </label>
          <label class="lab-field">
            <span>Volume en dame-jeanne : <strong data-v-ciderL></strong></span>
            <input type="range" min="5" max="100" step="5" value="${state.ciderL}" data-r="ciderL" />
          </label>
        </div>
        <div data-calc-out style="margin-top:0.85rem;"></div>
      `;
    } else {
      body.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Type de fruits préparés</span>
            <select class="season-select" data-s="jamFruit">
              ${Object.entries(JAM_FRUITS).map(([k, v]) => `<option value="${k}" ${state.jamFruit === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Fruits dénoyautés : <strong data-v-jamKg></strong></span>
            <input type="range" min="0.5" max="5" step="0.5" value="${state.jamKg}" data-r="jamKg" />
          </label>
          <label class="lab-field">
            <span>Taux de sucre ajouté : <strong data-v-sugarPct></strong></span>
            <input type="range" min="40" max="90" step="5" value="${state.sugarPct}" data-r="sugarPct" />
          </label>
        </div>
        <div data-calc-out style="margin-top:0.85rem;"></div>
      `;
    }

    body.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        markInteracted();
        updateHeader();
        updateOutput();
      });
    });
    body.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        updateHeader();
        updateOutput();
      });
    });
    updateOutput();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Récolte &amp; transformation • Chapitre 16.8</p>
        <h3>Calculateur de récolte : jus pasteurisé, cidre (densité/ABV) &amp; confiture</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-tabs" style="margin-bottom:0.85rem;">
      <button type="button" class="btn" data-tab="jus">1. Jus &amp; pasteurisation</button>
      <button type="button" class="btn" data-tab="cidre">2. Cidre (densité &amp; ABV)</button>
      <button type="button" class="btn" data-tab="confiture">3. Confiture (pectine &amp; sucre)</button>
    </div>
    <div data-tab-body></div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      markInteracted();
      updateHeader();
      mountControls();
    });
  });

  updateHeader();
  mountControls();
}
