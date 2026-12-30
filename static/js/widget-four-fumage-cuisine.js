import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-four-fumage-cuisine"]');

if (host) {
  const SMOKE_PROFILES = {
    saumon_froid: {
      label: "Saumon / truite (fumage à froid < 25 °C)",
      mode: "Froid strict (18–24 °C maximum)",
      salt: "Salage sec 2,8–3 % (ou 2/3 sel + 1/3 sucre) 8–12 h au frais (< 4 °C), rinçage rapide.",
      pellicle: "Séchage ventilé 12–18 h à 8–12 °C jusqu'à surface mate légèrement collante.",
      wood: "Aulne (référence poisson), hêtre ou pommier — JAMAIS de résineux !",
      cycles: "1 à 2 cycles de 4–6 h (repos 12 h entre cycles), puis 24–48 h de maturation au frais sous papier.",
      safety: "Congelez le poisson sauvage à −20 °C (≥ 24 h à cœur en congélateur pro ou ≥ 7 jours en congélateur domestique 4 étoiles, ANSES — parasites Anisakis / Diphyllobothrium) et gardez < 4 °C.",
    },
    magret_froid: {
      label: "Magret / poitrine / jambon (fumage à froid < 25 °C)",
      mode: "Froid strict (15–22 °C maximum)",
      salt: "Salage sec 2,8–3,2 % au frais (selon épaisseur, chap. 25.8) + séchage préalable.",
      pellicle: "Séchage 24–48 h à 10–12 °C (70–75 % HR) : indispensable pour éviter le goût acide.",
      wood: "Hêtre, chêne bien sec ou cerisier/prunier en sciure fine non traitée.",
      cycles: "2 à 4 passes de 4–6 h espacées de 12–24 h d'aération, puis affinage 2–3 semaines à 10–14 °C.",
      safety: "Ne dépassez JAMAIS 25 °C (fonte du gras + risque microbien) ; lèchefrite anti-gouttes obligatoire.",
    },
    fromage_froid: {
      label: "Fromage pâte pressée (fumage à froid < 20 °C)",
      mode: "Très froid (< 20 °C impératif !)",
      salt: "Fromage déjà salé et affiné (surface sèche).",
      pellicle: "Ressuyer 2–4 h hors réfrigérateur à 12 °C pour éviter toute condensation.",
      wood: "Pommier, cerisier ou hêtre très léger (fumée bleue fine).",
      cycles: "1 seul passage court de 2 à 4 h, puis repos 5–10 jours emballé au frais pour adoucir la fumée.",
      safety: "Au-dessus de 22 °C le fromage transpire son gras et prend un goût âcre.",
    },
    volaille_chaud: {
      label: "Truite entière / volaille / tofu (fumage à chaud 65–80 °C)",
      mode: "Chaud (cuisson + fumage 65–80 °C)",
      salt: "Saumure 5–6 % (50–60 g/L) pendant 4–8 h au frais, puis égouttage.",
      pellicle: "Séchage 2–6 h au frais ventilé avant enfumage.",
      wood: "Hêtre, aulne ou fruitiers en copeaux secs + lèchefrite obligatoire.",
      cycles: "1 h 30 à 3 h 30 jusqu'à température à cœur sûre (≥ 63 °C poisson, ≥ 74 °C volaille !).",
      safety: "Produit cuit humide : conservation COURTE au réfrigérateur (< 4 °C, 3–5 jours maximum) !",
    },
  };

  const MALT_STYLES = {
    pilsner: {
      label: "Malt pâle / Pilsner (base enzymatique maximale)",
      dry1: "45–50 °C (10–12 h) jusqu'à grain sec en surface",
      dry2: "65–70 °C (3–4 h)",
      cure: "80–85 °C pendant 1 h 30 – 2 h",
      enzymes: "Maximales (100 % du grain d'un brassin possible)",
      notes: "Notes de céréales fraîches, miel léger ; dégermer les radicelles sèches amères.",
    },
    munich: {
      label: "Malt ambré / Munich (biscuité, enzymatique)",
      dry1: "45–50 °C (10–12 h) avec ventilation modérée",
      dry2: "70–80 °C (3–4 h)",
      cure: "100–110 °C pendant 1 h 30 – 2 h",
      enzymes: "Moyennes à bonnes (jusqu'à 50–80 % du brassin)",
      notes: "Arômes de pain grillé, croûte de pain, noisette douce (réaction de Maillard).",
    },
    chocolat: {
      label: "Malt chocolat / torréfié (aromatique, sans enzyme)",
      dry1: "Partir d'un malt pâle DÉJÀ sec",
      dry2: "Montée progressive à 140–160 °C en remuant",
      cure: "175–200 °C pendant 25–45 min (surveiller couleur !)",
      enzymes: "Nulles (utiliser en appoint : 3 à 10 % maximum d'un brassin)",
      notes: "Cacao, café torréfié (ou pur pour café d'orge sans caféine !).",
    },
  };

  const state = {
    tab: "four",
    domeH: 45,
    ovenDiam: 90,
    smokeType: "saumon_froid",
    shoyuDryKg: 1.0,
    maltKg: 4,
    maltStyle: "pilsner",
  };

  let done = isExerciseCompletedLocal("atelier-four-fumage-cuisine");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-four-fumage-cuisine", {
        tab: state.tab,
        domeH: state.domeH,
        smokeType: state.smokeType,
        shoyuDryKg: state.shoyuDryKg,
      });
    }
  }

  function renderFourControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Hauteur intérieure de voûte : <strong data-v-domeH>${state.domeH} cm</strong></span>
          <input type="range" min="35" max="60" step="1" value="${state.domeH}" data-r="domeH" />
        </label>
        <label class="lab-field">
          <span>Diamètre intérieur de la sole : <strong data-v-ovenDiam>${state.ovenDiam} cm</strong></span>
          <input type="range" min="65" max="120" step="5" value="${state.ovenDiam}" data-r="ovenDiam" />
        </label>
      </div>
    `;
  }

  function renderFourResults() {
    const doorH = Math.round(state.domeH * 0.63);
    const doorW = Math.round(Math.max(36, Math.min(52, state.ovenDiam * 0.45)));
    const areaM2 = Math.PI * Math.pow(state.ovenDiam / 200, 2);
    const loaves = Math.max(2, Math.round(areaM2 * 10));
    const woodKg = Math.round(areaM2 * 14 + 4);

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Hauteur de porte (règle 63 %)</span>
          <strong class="calc-kpi-val">${doorH} cm</strong>
          <small>Largeur conseillée : ≈ ${doorW} cm</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Capacité par fournée</span>
          <strong class="calc-kpi-val">≈ ${loaves} pains (1 kg)</strong>
          <small>Surface sole : ${areaM2.toFixed(2).replace(".", ",")} m²</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Bois sec de chauffe (&lt; 18 % HR)</span>
          <strong class="calc-kpi-val">≈ ${woodKg} kg</strong>
          <small>Feuillus fendus fin · 1 h 30–2 h 30 jusqu'à voûte blanche</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Plan des 5 fournées dégressives (1 seule chauffe !) :</strong></p>
        <p style="margin:0 0 0.3rem 0;">1. <strong>350–400 °C</strong> (pyrolyse blanche, braises sur le côté) : pizzas &amp; tartes flambées (2 min).</p>
        <p style="margin:0 0 0.3rem 0;">2. <strong>240–260 °C</strong> (décendré, test farine dorée en 15–20 s + buée) : ${loaves} pains au levain (45–55 min).</p>
        <p style="margin:0 0 0.3rem 0;">3. <strong>190–210 °C</strong> : brioches, tartes aux fruits, gratins (30–40 min).</p>
        <p style="margin:0 0 0.3rem 0;">4. <strong>130–160 °C</strong> : rôtis lents, terrines, cassoulet en cocotte fonte (2–4 h).</p>
        <p style="margin:0;">5. <strong>60–90 °C</strong> (lendemain, porte entrebâillée) : meringues, séchage fruits/herbes/chicorée ou yaourts. <em>Pensez aux 10–15 cm d'isolation SOUS la sole !</em></p>
      </div>
    `;
  }

  function renderFumageControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Produit &amp; type de fumage</span>
          <select class="season-select" data-s="smokeType">
            ${Object.entries(SMOKE_PROFILES)
              .map(([k, v]) => `<option value="${k}" ${state.smokeType === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
      </div>
    `;
  }

  function renderFumageResults() {
    const p = SMOKE_PROFILES[state.smokeType];
    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Plage thermique cible</span>
          <strong class="calc-kpi-val">${escapeHtml(p.mode.split("(")[0].trim())}</strong>
          <small>${escapeHtml(p.mode)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Couleur de fumée anti-HAP</span>
          <strong class="calc-kpi-val">Bleue fine</strong>
          <small>Jamais blanche/noire stagnante · feuillus purs</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Règle bois interdit</span>
          <strong class="calc-kpi-val">0 % résineux</strong>
          <small>Pas de pin, sapin, palette MB ni bois peint</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.4rem 0;"><strong>1. Salage :</strong> ${escapeHtml(p.salt)}</p>
        <p style="margin:0 0 0.4rem 0;"><strong>2. Pellicule de séchage :</strong> ${escapeHtml(p.pellicle)}</p>
        <p style="margin:0 0 0.4rem 0;"><strong>3. Essence &amp; cycles :</strong> ${escapeHtml(p.wood)} — ${escapeHtml(p.cycles)}</p>
        <p style="margin:0;"><strong>Sécurité sanitaire :</strong> ${escapeHtml(p.safety)}</p>
      </div>
    `;
  }

  function renderShoyuControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Poids total de grains secs (50 % soja/légumineuse + 50 % blé) : <strong data-v-shoyuDryKg>${state.shoyuDryKg.toFixed(1).replace(".", ",")} kg</strong></span>
          <input type="range" min="0.5" max="5" step="0.5" value="${state.shoyuDryKg}" data-r="shoyuDryKg" />
        </label>
      </div>
    `;
  }

  function renderShoyuResults() {
    const soyG = Math.round(state.shoyuDryKg * 500);
    const wheatG = Math.round(state.shoyuDryKg * 500);
    const sporesG = +(state.shoyuDryKg * 2.5).toFixed(1);
    const waterL = +(state.shoyuDryKg * 2.2).toFixed(2);
    // ~240 g sel / L d'eau = saumure 19,4 % m/m -> ~15,8 % dans la phase liquide du moromi (avec eau du koji)
    const saltG = Math.round(waterL * 240);
    const yieldL = +(state.shoyuDryKg * 1.9).toFixed(1);
    const jarL = Math.ceil(state.shoyuDryKg * 4.5);

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Grains secs + spores</span>
          <strong class="calc-kpi-val">${soyG} g + ${wheatG} g</strong>
          <small>Soja/pois chiches + blé torréfié concassé + ${sporesG.toFixed(1).replace(".", ",")} g A. oryzae</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Saumure moromi (~19,4 % m/m)</span>
          <strong class="calc-kpi-val">${waterL.toFixed(2).replace(".", ",")} L + ${saltG} g de sel</strong>
          <small>Eau non chlorée · salinité liquide finale ~15–16 % · jarre ≥ ${jarL} L</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Shoyu pressé estimé (6–12 mois)</span>
          <strong class="calc-kpi-val">≈ ${yieldL.toFixed(1).replace(".", ",")} L</strong>
          <small>+ résidu pressé séché (condiment umami)</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Koji (44–48 h à 28–32 °C) :</strong> cuisez le soja tendre, torréfiez le blé entier jusqu'à brun-noisette puis concassez-le, mélangez et inoculez avec <em>Aspergillus oryzae</em> (brasser à 18 h et 30 h).</p>
        <p style="margin:0;"><strong>Moromi (6–12 mois) :</strong> noyez le koji dans la saumure 19–20 % m/m (~240 g sel/L d'eau, donnant ~15–16 % de sel dans la phase liquide du moût contre les pathogènes), brassez tous les jours le 1ᵉʳ mois puis 1×/semaine, pressez en toile de lin et pasteurisez 20 min à 70–75 °C (ou gardez cru au frais).</p>
      </div>
    `;
  }

  function renderMaltControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Poids d'orge vêtue (2 rangs) ou blé à malter : <strong data-v-maltKg>${state.maltKg} kg</strong></span>
          <input type="range" min="1" max="15" step="1" value="${state.maltKg}" data-r="maltKg" />
        </label>
        <label class="lab-field">
          <span>Style de touraillage souhaité</span>
          <select class="season-select" data-s="maltStyle">
            ${Object.entries(MALT_STYLES)
              .map(([k, v]) => `<option value="${k}" ${state.maltStyle === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
      </div>
    `;
  }

  function renderMaltResults() {
    const ms = MALT_STYLES[state.maltStyle];
    const maltOut = +(state.maltKg * 0.82).toFixed(1);
    const beerL = Math.round(maltOut * 4.2);

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Malt sec dégermé obtenu (~82 %)</span>
          <strong class="calc-kpi-val">≈ ${maltOut.toFixed(1).replace(".", ",")} kg</strong>
          <small>Perte radicelles + respiration germination</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Potentiel bière paysanne (si base)</span>
          <strong class="calc-kpi-val">≈ ${beerL} L</strong>
          <small>${escapeHtml(ms.enzymes)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Arrêt de germination exact</span>
          <strong class="calc-kpi-val">Plumule 75–100 %</strong>
          <small>4–5 j à 15–18 °C (après 48 h trempage 8 h/8 h)</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.4rem 0;"><strong>1. Séchage doux (jamais chaud sur grain humide !) :</strong> ${escapeHtml(ms.dry1)}.</p>
        <p style="margin:0 0 0.4rem 0;"><strong>2. Montée &amp; coup de feu :</strong> ${escapeHtml(ms.dry2)} → <strong>${escapeHtml(ms.cure)}</strong>.</p>
        <p style="margin:0;"><strong>Profil &amp; finition :</strong> ${escapeHtml(ms.notes)}</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Atelier 4-en-1";
    }
    const vDome = host.querySelector("[data-v-domeH]");
    if (vDome) vDome.textContent = `${state.domeH} cm`;
    const vDiam = host.querySelector("[data-v-ovenDiam]");
    if (vDiam) vDiam.textContent = `${state.ovenDiam} cm`;
    const vShoyu = host.querySelector("[data-v-shoyuDryKg]");
    if (vShoyu) vShoyu.textContent = `${state.shoyuDryKg.toFixed(1).replace(".", ",")} kg`;
    const vMalt = host.querySelector("[data-v-maltKg]");
    if (vMalt) vMalt.textContent = `${state.maltKg} kg`;

    const resEl = host.querySelector("[data-results]");
    if (resEl) {
      resEl.innerHTML =
        state.tab === "four"
          ? renderFourResults()
          : state.tab === "fumage"
          ? renderFumageResults()
          : state.tab === "shoyu"
          ? renderShoyuResults()
          : renderMaltResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrlEl = host.querySelector("[data-controls]");
    if (!ctrlEl) return;
    ctrlEl.innerHTML =
      state.tab === "four"
        ? renderFourControls()
        : state.tab === "fumage"
        ? renderFumageControls()
        : state.tab === "shoyu"
        ? renderShoyuControls()
        : renderMaltControls();

    ctrlEl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        updateResults();
      });
    });

    ctrlEl.querySelectorAll("[data-r]").forEach((inp) => {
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
        <p class="lab-kicker">Cuisine d'autonomie &amp; transformation • Chapitre 28.3</p>
        <h3>Pilote de four à pain (règle 63 %) &amp; calculateur fumage / shoyu / maltage</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="four">Four à pain (63 %)</button>
      <button type="button" class="pill-btn" data-tab="fumage">Fumage sûr</button>
      <button type="button" class="pill-btn" data-tab="shoyu">Doseur Shoyu</button>
      <button type="button" class="pill-btn" data-tab="malt">Maltage maison</button>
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
