import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-vigne-vinification"]');

if (host) {
  const TYPES = {
    piwi_blanc: {
      label: "PIWI Blanc de cuve (Solaris, Johanniter, Souvignier Gris, Floréal)",
      yieldMin: 0.65,
      yieldMax: 0.72,
      mode: "Pressurage direct dès la vendange → débourbage 12–24 h au frais → fermentation du jus clair seul.",
      temp: "18–22 °C (préserve les arômes fruités)",
      pruning: "Taille Guyot simple en rang (1 baguette 6–8 yeux + 1 courson 2 yeux) ou Cordon de Royat si sol vigoureux.",
      sprays: "0 à 1 traitement/an (résistance polygénique mildiou/oïdium) + effeuillage côté Est.",
    },
    piwi_rouge: {
      label: "PIWI Rouge de cuve (Regent, Artaban)",
      yieldMin: 0.68,
      yieldMax: 0.75,
      mode: "Égrappage + foulage + macération du jus et des peaux 5–10 jours avec pigeage 1–2×/jour (chapeau toujours immergé !), puis pressurage.",
      temp: "22–26 °C (jamais > 32 °C sinon arrêt des levures)",
      pruning: "Taille Guyot simple (6–8 yeux) pour équilibrer charge et concentration en anthocyanes.",
      sprays: "0 à 2 traitements/an maximum ; porte-greffe SO4, 3309C ou Fercal (calcaire) contre le phylloxéra.",
    },
    piwi_table: {
      label: "PIWI Raisin de table (Muscat Bleu — aussi vinifiable en rosé léger)",
      yieldMin: 0.62,
      yieldMax: 0.68,
      mode: "Consommation fraîche directe (ou pressurage direct pour un rosé fruité léger de soif).",
      temp: "18–20 °C si vinifié en rosé",
      pruning: "Cordon de Royat idéal sur treille, pergola ou mur Sud (bras permanent + coursons taillés courts à 2 yeux tous les 15–20 cm).",
      sprays: "0 traitement dans la majorité des jardins ; aération des grappes côté soleil levant.",
    },
    vinifera_classique: {
      label: "Vitis vinifera classique sensible (Chasselas, Chardonnay, Pinot…)",
      yieldMin: 0.66,
      yieldMax: 0.73,
      mode: "Selon couleur : pressurage direct (blanc) ou cuvaison 5–10 jours avec pigeage (rouge).",
      temp: "18–22 °C (blanc) / 22–26 °C (rouge)",
      pruning: "Guyot simple en rang ou Cordon de Royat ; travaux en vert (ébourgeonnage, relevage, rognage, effeuillage Est) vitaux.",
      sprays: "⚠ Très sensible au mildiou & à l'oïdium (8–15 traitements cuivre/soufre/an) : préférez un cépage PIWI au jardin bio !",
    },
  };

  const CHECKS = [
    { id: "tri", label: "Vendange triée grain par grain (0 % baie pourrie ou piquée par drosophiles)" },
    { id: "barboteur", label: "Barboteur hydraulique posé dès le début de fermentation en bonbonne (CO₂ sort, O₂ bloqué)" },
    { id: "soutirage", label: "Soutirage hors lies grossières dès densité stable (< 1000) pour éviter l'odeur d'œuf pourri (H₂S)" },
    { id: "ouillage", label: "Ouillage strict à ras bord (1–2 cm sous le bouchon) + cave fraîche 10–14 °C anti-Acetobacter" },
  ];

  const state = {
    type: "piwi_blanc",
    kg: 40,
    brix: 21.0,
    checked: new Set(["barboteur", "ouillage"]),
  };

  let done = isExerciseCompletedLocal("atelier-vigne-vinification");
  let interactions = 0;

  function compute() {
    const t = TYPES[state.type];
    const litersMin = state.kg * t.yieldMin;
    const litersMax = state.kg * t.yieldMax;
    const litersMid = (litersMin + litersMax) / 2;
    const bottles = Math.floor(litersMid / 0.75);
    // Approximate specific gravity from Brix: SG ≈ 1 + Brix / (258.6 - (Brix / 258.2) * 227.1)
    const sg = 1 + state.brix / (258.6 - (state.brix / 258.2) * 227.1);
    const density = Math.round(sg * 1000);
    const abv = state.brix * 0.58;

    let matStatus = "ok";
    let matMsg = `Maturité idéale (${state.brix.toFixed(1).replace(".", ",")} °Brix · densité ≈ ${density}) : degré potentiel ≈ ${abv.toFixed(1).replace(".", ",")} % vol. Vérifiez aussi des pépins brun noisette croquants !`;
    if (state.brix < 18.5) {
      matStatus = "warn";
      matMsg = `Raisins encore trop peu mûrs (${state.brix.toFixed(1).replace(".", ",")} °Brix · densité ≈ ${density} → ≈ ${abv.toFixed(1).replace(".", ",")} % vol.) : vin maigre et acide, patientez 7–12 jours de soleil si l'état sanitaire le permet.`;
    } else if (state.brix > 24.0) {
      matStatus = "warn";
      matMsg = `Sucre très élevé (${state.brix.toFixed(1).replace(".", ",")} °Brix · densité ≈ ${density} → ≈ ${abv.toFixed(1).replace(".", ",")} % vol.) : risque d'arrêt de fermentation et perte de fraîcheur ; vendangez vite tôt le matin !`;
    }
    const allSafe = state.checked.size === CHECKS.length;
    return { t, litersMin, litersMax, bottles, density, abv, matStatus, matMsg, allSafe };
  }

  function markInteracted() {
    interactions += 1;
    if (!done && (interactions >= 2 || state.checked.size === CHECKS.length)) {
      done = true;
      recordExerciseComplete("atelier-vigne-vinification", { type: state.type, kg: state.kg, brix: state.brix });
    }
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur vigne & cave";
    }
    const vKg = host.querySelector("[data-v-kg]");
    if (vKg) vKg.textContent = `${state.kg} kg`;
    const vBrix = host.querySelector("[data-v-brix]");
    if (vBrix) vBrix.textContent = `${state.brix.toFixed(1).replace(".", ",")} °Brix`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Jus / vin estimé (${Math.round(r.t.yieldMin * 100)}–${Math.round(r.t.yieldMax * 100)} %)</span>
            <strong class="calc-kpi-val">${r.litersMin.toFixed(0)}–${r.litersMax.toFixed(0)} L</strong>
            <small>≈ ${r.bottles} bouteilles de 75 cL (usage familial strict)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Alcool potentiel estimé</span>
            <strong class="calc-kpi-val">≈ ${r.abv.toFixed(1).replace(".", ",")} % vol.</strong>
            <small>Densité du moût ≈ ${r.density} g/L</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Fermentation cible</span>
            <strong class="calc-kpi-val">${escapeHtml(r.t.temp.split(" ")[0])} °C</strong>
            <small>${escapeHtml(r.t.temp)}</small>
          </div>
        </div>

        <div class="lab-diagnosis ${r.matStatus === "ok" && r.allSafe ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.5rem 0;"><strong>Maturité :</strong> ${escapeHtml(r.matMsg)}</p>
          <p style="margin:0 0 0.45rem 0;"><strong>Taille recommandée :</strong> ${escapeHtml(r.t.pruning)}</p>
          <p style="margin:0 0 0.45rem 0;"><strong>Vinification :</strong> ${escapeHtml(r.t.mode)}</p>
          <p style="margin:0;"><strong>Sanitaire &amp; PIWI :</strong> ${escapeHtml(r.t.sprays)}</p>
        </div>

        <div style="margin-top:0.85rem;padding:0.75rem 0.9rem;border:1px solid var(--border);border-radius:10px;background:var(--surface);">
          <p style="margin:0 0 0.5rem 0;font-weight:700;">Liste de contrôle anti-piqûre acétique (Acetobacter) : ${state.checked.size} / ${CHECKS.length}</p>
          <div style="display:grid;gap:0.4rem;">
            ${CHECKS.map(
              (c) => `
              <label style="display:flex;gap:0.5rem;align-items:flex-start;cursor:pointer;font-size:0.94rem;">
                <input type="checkbox" data-chk="${c.id}" ${state.checked.has(c.id) ? "checked" : ""} style="margin-top:0.2rem;" />
                <span>${escapeHtml(c.label)}</span>
              </label>`
            ).join("")}
          </div>
          <p style="margin:0.55rem 0 0 0;font-size:0.88rem;color:var(--muted);">
            ${
              r.allSafe
                ? "✓ Tous les verrous anti-vinaigre sont cochés ! Rappel légal France : consommation familiale stricte, aucune vente."
                : "⚠ Cochez les 4 verrous : une seule poche d'air après fermentation suffit à transformer votre vin en vinaigre !"
            }
          </p>
        </div>
      `;

      out.querySelectorAll("[data-chk]").forEach((cb) => {
        cb.addEventListener("change", () => {
          if (cb.checked) state.checked.add(cb.dataset.chk);
          else state.checked.delete(cb.dataset.chk);
          markInteracted();
          update();
        });
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Viticulture bio &amp; cave • Chapitre 16.7</p>
        <h3>Calculateur vigne &amp; vinification maison : rendement, °Brix/ABV, taille &amp; anti-piqûre</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Type de cépage</span>
        <select class="season-select" data-s="type">
          ${Object.entries(TYPES)
            .map(([k, v]) => `<option value="${k}" ${state.type === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Récolte pesée : <strong data-v-kg></strong></span>
        <input type="range" min="5" max="250" step="5" value="${state.kg}" data-r="kg" />
      </label>
      <label class="lab-field">
        <span>Sucre au réfractomètre : <strong data-v-brix></strong></span>
        <input type="range" min="15" max="26" step="0.5" value="${state.brix}" data-r="brix" />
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

  update();
}
