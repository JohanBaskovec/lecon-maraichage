import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-genetique-paysanne"]');

if (host) {
  const GENO_1 = {
    RR: { label: "RR (Rouge fixé — homozygote dominant)", alleles: ["R", "R"] },
    Rr: { label: "Rr (Rouge hybride F1 — hétérozygote)", alleles: ["R", "r"] },
    rr: { label: "rr (Jaune fixé — homozygote récessif)", alleles: ["r", "r"] },
  };

  const SPECIES_NE = {
    tomate: {
      label: "Tomate (fleur fermée — autogame)",
      minAbs: 6,
      rec: 15,
      mode: "Autogame strict",
      risk: "Très faible sensibilité à la consanguinité : 10 à 20 pieds suffisent largement pour maintenir une variété paysanne saine.",
    },
    haricot: {
      label: "Haricot / Pois / Laitue (autogames)",
      minAbs: 10,
      rec: 20,
      mode: "Autogame strict",
      risk: "Très faible sensibilité ; mélangez un nombre égal de graines de 15–20 pieds pour conserver la plasticité de la variété.",
    },
    courge: {
      label: "Courge / Potiron / Melon (Cucurbitacées — entomophiles)",
      minAbs: 6,
      rec: 20,
      mode: "Allogame modéré (insectes)",
      risk: "Tolère bien 6–10 pieds en jardin individuel (pollinisation manuelle contrôlée !), idéalement 20+ pieds en collectif ou landrace.",
    },
    chou: {
      label: "Chou / Navet / Radis / Carotte / Oignon",
      minAbs: 25,
      rec: 80,
      mode: "Allogame strict (insectes)",
      risk: "Forte dépression de consanguinité sous 20–25 pieds : chute de germination et de vigueur dès la 2ᵉ–3ᵉ génération !",
    },
    mais: {
      label: "Maïs (Zea mays — anémophile)",
      minAbs: 60,
      rec: 180,
      mode: "Allogame strict (vent)",
      risk: "Sensibilité EXTRÊME : sous 50 pieds, effondrement rapide (épis chétifs, plants nains). Visez 150–200 pieds en bloc carré ou en grainothèque collective !",
    },
  };

  const state = {
    tab: "punnett", // punnett | dehybrid | pop
    modeTraits: 1, // 1 or 2
    p1: "Rr",
    p2: "Rr",
    gen: 2, // F1..F8
    traitsCount: 2,
    species: "mais",
    plants: 40,
  };

  let done = isExerciseCompletedLocal("atelier-genetique-paysanne");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-genetique-paysanne", {
        tab: state.tab,
        gen: state.gen,
        species: state.species,
      });
    }
  }

  function normPair(a, b) {
    return a === a.toUpperCase() ? a + b : b + a;
  }

  function renderPunnettControls() {
    if (state.modeTraits !== 1) return "";
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Parent 1 (Mère)</span>
          <select class="season-select" data-s="p1">
            ${Object.entries(GENO_1)
              .map(([k, v]) => `<option value="${k}" ${state.p1 === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Parent 2 (Père)</span>
          <select class="season-select" data-s="p2">
            ${Object.entries(GENO_1)
              .map(([k, v]) => `<option value="${k}" ${state.p2 === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
      </div>
    `;
  }

  function renderPunnettResults() {
    if (state.modeTraits === 1) {
      const g1 = GENO_1[state.p1].alleles;
      const g2 = GENO_1[state.p2].alleles;
      const cells = [];
      const counts = { RR: 0, Rr: 0, rr: 0 };
      for (const a of g1) {
        const row = [];
        for (const b of g2) {
          const g = normPair(a, b);
          counts[g] += 1;
          row.push(g);
        }
        cells.push(row);
      }
      const redPct = ((counts.RR + counts.Rr) / 4) * 100;
      const yelPct = (counts.rr / 4) * 100;
      const fixedPct = ((counts.RR + counts.rr) / 4) * 100;

      return `
        <div class="calc-kpi-grid" style="margin-top:0.85rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Phénotype Rouge (R_)</span>
            <strong class="calc-kpi-val">${redPct} %</strong>
            <small>${counts.RR * 25} % RR fixés · ${counts.Rr * 25} % Rr hybrides</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Phénotype Jaune (rr)</span>
            <strong class="calc-kpi-val">${yelPct} %</strong>
            <small>${yelPct > 0 ? "100 % déjà fixé dès cette génération !" : "Aucun jaune dans cette descendance"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Part homozygote (fixée)</span>
            <strong class="calc-kpi-val">${fixedPct} %</strong>
            <small>Ratio phénotypique : ${counts.RR + counts.Rr} : ${counts.rr}</small>
          </div>
        </div>

        <div class="lab-subpanel" style="margin-top:0.85rem;overflow-x:auto;">
          <h4>Échiquier de Punnett (1 caractère : Rouge R dominant / jaune r récessif)</h4>
          <table style="width:100%;max-width:420px;border-collapse:collapse;margin-top:0.5rem;text-align:center;">
            <thead>
              <tr>
                <th style="padding:0.45rem;border:1px solid var(--border);background:var(--surface);">Mère \\ Père</th>
                <th style="padding:0.45rem;border:1px solid var(--border);background:var(--surface);">${g2[0]}</th>
                <th style="padding:0.45rem;border:1px solid var(--border);background:var(--surface);">${g2[1]}</th>
              </tr>
            </thead>
            <tbody>
              ${cells
                .map(
                  (row, i) => `
                <tr>
                  <th style="padding:0.45rem;border:1px solid var(--border);background:var(--surface);">${g1[i]}</th>
                  ${row
                    .map((g) => {
                      const isYel = g === "rr";
                      return `<td style="padding:0.55rem;border:1px solid var(--border);font-weight:700;">
                        ${g}<br><small style="font-weight:400;color:var(--muted);">${isYel ? "Jaune (fixé)" : g === "RR" ? "Rouge (fixé)" : "Rouge (hybride)"}</small>
                      </td>`;
                    })
                    .join("")}
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    // 2 independent traits: RrCc × RrCc -> 16 cells (9:3:3:1)
    const gametes = ["RC", "Rc", "rC", "rc"];
    const rowsHtml = gametes
      .map((gm) => {
        const tds = gametes
          .map((gp) => {
            const rPart = normPair(gm[0], gp[0]);
            const cPart = normPair(gm[1], gp[1]);
            const isRed = rPart.includes("R");
            const isNorm = cPart.includes("C");
            const isDoubleRec = !isRed && !isNorm;
            const phen = `${isRed ? "Rouge" : "Jaune"} · ${isNorm ? "F. norm." : "F. PdT"}`;
            return `<td style="padding:0.4rem;border:1px solid var(--border);font-size:0.84rem;${isDoubleRec ? "outline:2px solid var(--accent);font-weight:700;" : ""}">
              <strong>${rPart}${cPart}</strong><br><span style="color:var(--muted);">${phen}</span>
            </td>`;
          })
          .join("");
        return `<tr><th style="padding:0.4rem;border:1px solid var(--border);background:var(--surface);">${gm}</th>${tds}</tr>`;
      })
      .join("");

    return `
      <div class="calc-kpi-grid" style="margin-top:0.5rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Ratio mendélien F2 (RrCc × RrCc)</span>
          <strong class="calc-kpi-val">9 : 3 : 3 : 1</strong>
          <small>16 combinaisons équiprobables</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Rouge · feuille pomme de terre / Jaune · normale</span>
          <strong class="calc-kpi-val">18,75 % chacun</strong>
          <small>3 cases sur 16 pour chaque recombinaison</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Double récessif (rrcc — déjà fixé !)</span>
          <strong class="calc-kpi-val">6,25 % (1 / 16)</strong>
          <small>Jaune + feuille pomme de terre : semez ≥ 47 pieds F2 (95 % de succès) !</small>
        </div>
      </div>

      <div class="lab-subpanel" style="margin-top:0.85rem;overflow-x:auto;">
        <h4>Échiquier 16 cases (RrCc × RrCc : Couleur R/r × Feuille C/c)</h4>
        <table style="width:100%;border-collapse:collapse;margin-top:0.5rem;text-align:center;">
          <thead>
            <tr>
              <th style="padding:0.4rem;border:1px solid var(--border);background:var(--surface);">Mère \\ Père</th>
              ${gametes.map((g) => `<th style="padding:0.4rem;border:1px solid var(--border);background:var(--surface);">${g}</th>`).join("")}
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  function renderDehybridControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Génération en cours : <strong data-v-gen>F${state.gen}</strong></span>
          <input type="range" min="1" max="8" step="1" value="${state.gen}" data-r="gen" />
        </label>
        <label class="lab-field">
          <span>Caractères indépendants visés : <strong data-v-traitsCount>${state.traitsCount}</strong></span>
          <input type="range" min="1" max="4" step="1" value="${state.traitsCount}" data-r="traitsCount" />
        </label>
      </div>
    `;
  }

  function renderDehybridResults() {
    const homoSingle = (1 - Math.pow(0.5, state.gen - 1)) * 100;
    const homoAll = Math.pow(1 - Math.pow(0.5, state.gen - 1), state.traitsCount) * 100;
    const f2Prob = Math.pow(0.25, state.traitsCount);
    // Exact sample size for 95% probability of observing >= 1 multi-recessive individual: ceil(ln(0.05) / ln(1 - p))
    const f2MinPlants = Math.ceil(Math.log(0.05) / Math.log(1 - f2Prob));

    let stageMsg = "";
    let ok = false;
    if (state.gen === 1) {
      stageMsg = "Génération F1 : 100 % uniforme (vigueur hybride). Récoltez simplement les graines d'un fruit bien mûr pour ouvrir la boîte à surprises F2 !";
    } else if (state.gen === 2) {
      stageMsg = `Génération F2 (explosion de diversité) : c'est l'année clé ! Pour cumuler ${state.traitsCount} caractère(s) récessif(s) visé(s) (probabilité ${(f2Prob * 100).toFixed(2).replace(".", ",")} %), semez idéalement ≈ ${f2MinPlants} plants (95 % de chances d'obtenir au moins un individu conforme) et ne gardez les graines que des 2 à 4 perles rares.`;
    } else if (state.gen <= 5) {
      stageMsg = `Génération F${state.gen} (stabilisation en cours) : semez 6 à 12 pieds par lignée issue de vos meilleurs F${state.gen - 1}, éliminez les hors-types et gardez la lignée la plus savoureuse et saine.`;
    } else {
      ok = true;
      stageMsg = `Génération F${state.gen} (variété paysanne fixée !) : ${homoSingle.toFixed(1).replace(".", ",")} % d'homozygotie par gène (${homoAll.toFixed(1).replace(".", ",")} % simultanément sur ${state.traitsCount} gènes). Mélangez les graines de 10–15 pieds conformes et baptisez votre variété !`;
    }

    return `
      <div class="calc-kpi-grid" style="margin-top:0.85rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Homozygotie par gène (autogamie)</span>
          <strong class="calc-kpi-val">${homoSingle.toFixed(1).replace(".", ",")} %</strong>
          <small>Formule : 1 − (1/2)<sup>n−1</sup> (F1 = 0 %, F7 = 98,4 %)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Fixation simultanée (${state.traitsCount} gènes)</span>
          <strong class="calc-kpi-val">${homoAll.toFixed(1).replace(".", ",")} %</strong>
          <small>Probabilité qu'un plant soit fixé sur les ${state.traitsCount} traits</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Effectif conseillé en F2 (95 % de succès)</span>
          <strong class="calc-kpi-val">≈ ${f2MinPlants} pieds</strong>
          <small>Probabilité combinée récessive en F2 : 1 / ${Math.round(1 / f2Prob)}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${ok ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0;"><strong>Conduite à tenir en F${state.gen} :</strong> ${escapeHtml(stageMsg)}</p>
      </div>
    `;
  }

  function renderPopControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Espèce multipliée pour ses graines</span>
          <select class="season-select" data-s="species">
            ${Object.entries(SPECIES_NE)
              .map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Nombre de pieds porte-graines : <strong data-v-plants>${state.plants} pieds</strong></span>
          <input type="range" min="1" max="220" step="1" value="${state.plants}" data-r="plants" />
        </label>
      </div>
    `;
  }

  function renderPopResults() {
    const sp = SPECIES_NE[state.species];
    let verdict = "ok";
    let msg = `Effectif confortable (${state.plants} pieds ≥ ${sp.rec} recommandés) : la diversité génétique de votre lot de semences est bien préservée sur le long terme ! Récoltez un nombre similaire de graines sur chaque pied.`;
    if (state.plants < sp.minAbs) {
      verdict = "danger";
      const gardeners = Math.ceil(sp.rec / Math.max(1, state.plants));
      msg = `ALERTE dépression de consanguinité (${state.plants} pieds < seuil minimal ${sp.minAbs}) ! En 2–3 générations, la vigueur et la germination vont chuter. Solution grainothèque : réunissez ≈ ${gardeners} jardiniers cultivant chacun ${state.plants} pieds de la même variété et mélangez les graines !`;
    } else if (state.plants < sp.rec) {
      verdict = "warn";
      msg = `Zone tampon (${state.plants} pieds : au-dessus du minimum ${sp.minAbs}, mais sous l'optimum ${sp.rec}) : acceptable sur 1–2 saisons, mais introduisez régulièrement des graines d'un autre jardinier (ou créez une landrace diversifiée) pour éviter l'érosion génétique.`;
    }

    return `
      <div class="calc-kpi-grid" style="margin-top:0.85rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Régime de reproduction</span>
          <strong class="calc-kpi-val" style="font-size:1.05rem;">${escapeHtml(sp.mode)}</strong>
          <small>Cible durable : ≥ ${sp.rec} plantes</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Votre effectif Ne</span>
          <strong class="calc-kpi-val ${verdict === "danger" ? "is-danger" : ""}">${state.plants} pieds</strong>
          <small>Seuil minimal absolu : ${sp.minAbs} pieds</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Statut génétique</span>
          <strong class="calc-kpi-val ${verdict === "danger" ? "is-danger" : ""}">${verdict === "ok" ? "✓ Sain" : verdict === "warn" ? "Modéré" : "⚠ Risque élevé"}</strong>
          <small>Mélanger des parts égales par pied</small>
        </div>
      </div>

      <div class="lab-diagnosis ${verdict === "ok" ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Diagnostic population :</strong> ${escapeHtml(msg)}</p>
        <p style="margin:0;"><strong>Biologie de l'espèce :</strong> ${escapeHtml(sp.risk)}</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Laboratoire de génétique potagère";
    }
    const vGen = host.querySelector("[data-v-gen]");
    if (vGen) vGen.textContent = `F${state.gen}`;
    const vTraits = host.querySelector("[data-v-traitsCount]");
    if (vTraits) vTraits.textContent = String(state.traitsCount);
    const vPlants = host.querySelector("[data-v-plants]");
    if (vPlants) vPlants.textContent = `${state.plants} pieds`;

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML =
        state.tab === "punnett"
          ? renderPunnettResults()
          : state.tab === "dehybrid"
          ? renderDehybridResults()
          : renderPopResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      const active = btn.dataset.tab === state.tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const sub = host.querySelector("[data-sub-traits]");
    if (sub) {
      sub.style.display = state.tab === "punnett" ? "" : "none";
      sub.querySelectorAll("[data-traits]").forEach((btn) => {
        const active = Number(btn.dataset.traits) === state.modeTraits;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML =
      state.tab === "punnett"
        ? renderPunnettControls()
        : state.tab === "dehybrid"
        ? renderDehybridControls()
        : renderPopControls();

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
        <p class="lab-kicker">Génétique &amp; sélection paysanne • Chapitre 12.5</p>
        <h3>Laboratoire génétique : Punnett, dé-hybridation F1→F7 &amp; effectif anti-consanguinité</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="choice-pills" role="group" aria-label="Module génétique" style="margin-bottom:0.75rem;">
      <button type="button" class="pill-btn" data-tab="punnett">1. Échiquier de Punnett</button>
      <button type="button" class="pill-btn" data-tab="dehybrid">2. Dé-hybridation F1 → F7</button>
      <button type="button" class="pill-btn" data-tab="pop">3. Effectif anti-consanguinité (Ne)</button>
    </div>
    <div data-sub-traits style="margin-bottom:0.75rem;">
      <div class="choice-pills" role="group" aria-label="Nombre de caractères">
        <button type="button" class="pill-btn" data-traits="1">1 caractère (ratio 3 : 1)</button>
        <button type="button" class="pill-btn" data-traits="2">2 caractères (16 cases · 9 : 3 : 3 : 1)</button>
      </div>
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

  host.querySelectorAll("[data-traits]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.modeTraits = Number(btn.dataset.traits);
      markInteracted();
      renderControls();
    });
  });

  renderControls();
}
