import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-levain-fermentations"]');

if (host) {
  const FLOURS = {
    ble_t80: {
      label: "Blé tendre semi-complet T80 (idéal levain quotidien)",
      recHydra: [68, 75],
      advice:
        "Équilibre parfait entre extensibilité du gluten et richesse minérale : autolyse 40 min + 3 à 4 rabats doux suffisent sans pétrissage mécanique.",
    },
    petit_epeautre: {
      label: "Petit épeautre / engrain (gluten fragile)",
      recHydra: [62, 68],
      advice:
        "Gluten très fragile : restez entre 62 et 68 % d'hydratation, évitez tout pétrissage brutal (2 rabats très doux) et préférez une cuisson en moule si la pâte s'étale.",
    },
    seigle_mix: {
      label: "Seigle majoritaire (60–100 % seigle)",
      recHydra: [75, 85],
      advice:
        "Le seigle est pauvre en gluten et très riche en amylases : le levain acide (pH < 4,5) est scientifiquement indispensable pour bloquer les amylases et éviter une mie gommeuse. Cuisson en moule recommandée.",
    },
    ble_integral: {
      label: "Blé intégral T110–T150 fraîchement moulu",
      recHydra: [74, 82],
      advice:
        "Le son absorbe davantage d'eau mais cisaille légèrement le gluten : montez l'hydratation vers 74–80 %, utilisez la farine dans les jours suivant la mouture (germe oxydable) et laissez bien agir la phytase grâce au levain.",
    },
  };

  const FERMENTS = {
    vinaigre: {
      label: "Vinaigre maison (cidre / vin)",
      kind: "liquide",
      unit: "L de cidre ou vin non sulfité (5–8 % d'alcool)",
      defaultQty: 2,
      minQty: 1,
      maxQty: 10,
      tempLabel: "Température de la pièce",
      defaultTemp: 24,
      minTemp: 12,
      maxTemp: 34,
      compute(qty, temp) {
        const starterMl = Math.round(qty * 150);
        const weeks = temp >= 24 && temp <= 30 ? "4 à 6 semaines" : temp >= 18 ? "6 à 10 semaines" : "10 à 16 semaines (très lent)";
        const alerts = [];
        let verdict = "ok";
        if (temp < 18) {
          verdict = "warn";
          alerts.push("Température trop fraîche (< 18 °C) : Acetobacter travaille très lentement. Placez le bocal vers 20–30 °C à l'ombre.");
        } else if (temp > 32) {
          verdict = "warn";
          alerts.push("Température excessive (> 32 °C) : risque d'évaporation de l'alcool et de stress des bactéries acétiques.");
        }
        alerts.push("Fermentation STRICTEMENT AÉROBIE (C₂H₅OH + O₂ → CH₃COOH + H₂O) : bocal large couvert d'un linge respirant anti-drosophiles, JAMAIS hermétique !");
        alerts.push("Sécurité pickles (Ch. 27.3) : un vinaigre artisanal titre souvent < 5 % d'acidité → pour les pickles conservés hors réfrigérateur, utilisez un vinaigre titré à ≥ 5–8 %.");
        return {
          kpis: [
            { label: "Base alcoolisée (5–8°)", val: `${qty} L`, sub: "Cidre ou vin non sulfité (zéro SO₂)" },
            { label: "Pied de cuve vivant", val: `${starterMl} mL`, sub: "Vinaigre non pasteurisé (+ mère si disponible)" },
            { label: "Durée estimée", val: weeks, sub: "À l'ombre, sans secouer la mère" },
          ],
          alerts,
          verdict,
        };
      },
    },
    kefir_fruits: {
      label: "Kéfir de fruits (tibicos)",
      kind: "liquide",
      unit: "L d'eau peu chlorée",
      defaultQty: 2,
      minQty: 1,
      maxQty: 6,
      tempLabel: "Température ambiante",
      defaultTemp: 21,
      minTemp: 14,
      maxTemp: 30,
      compute(qty, temp) {
        const grainsG = Math.round(qty * 35);
        const sugarG = Math.round(qty * 35);
        const figs = qty;
        const hours = temp >= 22 ? "24 à 36 h" : temp >= 18 ? "36 à 48 h" : "48 à 72 h";
        const alerts = [];
        let verdict = "ok";
        if (temp > 26) {
          verdict = "warn";
          alerts.push("Au-dessus de 26 °C, la fermentation s'emballe vite : goûtez dès 24 h et surveillez la pression lors de la mise en bouteille !");
        }
        alerts.push("Utilisez une eau peu chlorée et non déminéralisée (les grains ont besoin de calcium) + figue sèche et citron bio.");
        alerts.push("En 2ᵉ fermentation en bouteille mécanique (24 h), ouvrez au-dessus de l'évier pour maîtriser l'effervescence.");
        return {
          kpis: [
            { label: "Grains de kéfir", val: `${grainsG} g`, sub: "Symbiose bactéries lactiques + levures" },
            { label: "Sucre + fruits", val: `${sugarG} g de sucre`, sub: `+ ${figs} figue${figs > 1 ? "s" : ""} sèche${figs > 1 ? "s" : ""} & ${qty * 2} rondelles de citron bio` },
            { label: "1ʳᵉ fermentation", val: hours, sub: "Puis filtrage et 24 h en bouteille" },
          ],
          alerts,
          verdict,
        };
      },
    },
    hydromel: {
      label: "Hydromel (vin de miel)",
      kind: "liquide",
      unit: "L de moût final",
      defaultQty: 5,
      minQty: 2,
      maxQty: 20,
      tempLabel: "Température de fermentation",
      defaultTemp: 20,
      minTemp: 12,
      maxTemp: 28,
      compute(qty, temp) {
        const honeyKg = Number((qty * 0.25).toFixed(2));
        const waterL = Number((qty - honeyKg * 0.7).toFixed(2));
        const alerts = [];
        let verdict = "ok";
        if (temp < 16 || temp > 25) {
          verdict = "warn";
          alerts.push("Plage idéale des levures œnologiques : 18 à 22 °C (trop froid = arrêt de fermentation ; trop chaud = faux goûts alcoolisés).");
        }
        alerts.push("Fermentation ANAÉROBIE stricte en dame-jeanne munie d'un barboteur (lien Ch. 22.4).");
        alerts.push("Le miel est pauvre en azote assimilable : ajoutez une petite poignée de raisins secs bio ou un peu de pollen/nutriment levurien pour une fermentation propre.");
        return {
          kpis: [
            { label: "Miel brut", val: `${honeyKg.toLocaleString("fr-FR")} kg`, sub: "~250 g/L de moût → objectif ~11–12 % d'alcool" },
            { label: "Eau non chlorée", val: `${waterL.toLocaleString("fr-FR")} L`, sub: "Compléter jusqu'au volume cible" },
            { label: "Fermentation + garde", val: "4–8 semaines + 6 mois", sub: "Soutirages à l'abri de l'air" },
          ],
          alerts,
          verdict,
        };
      },
    },
    moutarde: {
      label: "Moutarde en grains maison",
      kind: "solide",
      unit: "× 100 g de graines de moutarde",
      defaultQty: 2,
      minQty: 1,
      maxQty: 5,
      tempLabel: "Température de l'eau de trempage",
      defaultTemp: 18,
      minTemp: 10,
      maxTemp: 75,
      compute(qty, temp) {
        const seedsG = qty * 100;
        const liquidMl = qty * 180;
        const saltG = qty * 8;
        const alerts = [];
        let verdict = "ok";
        let heatLevel = "Piquant franc (myrosinase pleinement active)";
        if (temp >= 60) {
          heatLevel = "Très douce (myrosinase détruite par la chaleur > 60 °C)";
          alerts.push("Astuce enzymatique : au-dessus de 60 °C, la myrosinase est dénaturée et ne libère plus les isothiocyanates piquants → résultat très doux !");
        } else if (temp >= 40) {
          heatLevel = "Piquant modéré (enzyme partiellement ralentie)";
        } else {
          alerts.push("À l'eau froide (< 30 °C), laissez reposer les graines broyées 10–15 min dans l'eau froide AVANT d'ajouter le vinaigre pour maximiser le piquant enzymatique (myrosinase).");
        }
        alerts.push("Conservation : en bocal propre au réfrigérateur (le vinaigre + sel stabilisent la moutarde plusieurs mois ; le piquant s'arrondit après 1 à 2 semaines).");
        return {
          kpis: [
            { label: "Graines (jaunes / brunes)", val: `${seedsG} g`, sub: "Plus de graines brunes = plus piquant" },
            { label: "Vinaigre + eau + sel", val: `${liquidMl} mL + ${saltG} g de sel`, sub: "Ex. moitié vinaigre de cidre, moitié eau" },
            { label: "Profil enzymatique", val: temp >= 60 ? "Douce" : temp >= 40 ? "Modérée" : "Piquante", sub: heatLevel },
          ],
          alerts,
          verdict,
        };
      },
    },
    fumage: {
      label: "Fumoir artisanal (froid ou chaud)",
      kind: "fumage",
      unit: "kg de produit (poisson / fromage / viande)",
      defaultQty: 2,
      minQty: 1,
      maxQty: 8,
      tempLabel: "Température dans le fumoir",
      defaultTemp: 20,
      minTemp: 10,
      maxTemp: 90,
      compute(qty, temp) {
        const saltDryG = Math.round(qty * 35);
        const alerts = [];
        let verdict = "ok";
        let mode = "Fumage à froid maîtrisé (< 25 °C)";
        let shelf = "Produit cru salé/séché + fumé : garde fraîche prolongée";

        if (temp <= 25) {
          mode = "Fumage à froid sûr (< 25 °C)";
          alerts.push("Zone idéale pour le fumage à froid (15–24 °C) : le produit DOIT avoir été préalablement salé (abaissement de l'activité de l'eau aw) puis séché au frais jusqu'à former une pellicule sèche.");
        } else if (temp > 25 && temp < 65) {
          verdict = "warn";
          mode = "ZONE INTERDITE / DANGEREUSE (26–64 °C)";
          shelf = "Risque microbiologique + fonte des graisses";
          alerts.push("ALERTE SÉCURITÉ : entre 26 et 64 °C, la température est trop chaude pour un fumage à froid (les graisses fondent et les bactéries prolifèrent !) et trop basse pour cuire l'aliment. Redescendez sous 25 °C ou montez à 65–85 °C !");
        } else if (temp <= 85) {
          mode = "Fumage à chaud (65–85 °C)";
          shelf = "Produit cuit et fumé : consommer sous 3–5 jours au frais";
          alerts.push("Fumage à chaud (65–85 °C) : vérifiez la cuisson à cœur au thermomètre sonde et placez un bac récupérateur de graisses pour éviter les flambées et les HAP.");
        } else {
          verdict = "warn";
          mode = "Trop chaud (> 85 °C) : dessèchement + HAP";
          shelf = "Réduisez la braise vers 65–80 °C";
          alerts.push("Au-delà de 85 °C, les protéines durcissent et la combustion excessive génère davantage d'hydrocarbures aromatiques polycycliques (HAP).");
        }
        alerts.push("Bois autorisés UNIQUEMENT : feuillus secs non traités (hêtre, chêne, pommier, aulne) donnant une fumée fine bleutée — JAMAIS de résineux, bois peint ni palettes traitées !");
        return {
          kpis: [
            { label: "Régime thermique", val: `${temp} °C`, sub: mode },
            { label: "Repère salaison sèche (~3,5 %)", val: `${saltDryG} g de sel`, sub: "Sans additifs + séchage au frais avant fumage" },
            { label: "Tenue & sécurité", val: temp <= 25 ? "Froid" : temp >= 65 && temp <= 85 ? "Chaud" : "À corriger", sub: shelf },
          ],
          alerts,
          verdict,
        };
      },
    },
  };

  let state = {
    tab: "pain", // pain | ferment
    flourType: "ble_t80",
    flourG: 600,
    hydrationPct: 72,
    starterPct: 18,
    saltPct: 1.9,
    roomTemp: 22,
    fermentKey: "vinaigre",
    fermentQty: 2,
    fermentTemp: 24,
  };

  let done = isExerciseCompletedLocal("atelier-levain-fermentations");
  let interactions = 0;

  function computeBread(s) {
    const fl = FLOURS[s.flourType];
    const waterG = Math.round((s.flourG * s.hydrationPct) / 100);
    const starterG = Math.round((s.flourG * s.starterPct) / 100);
    const saltG = Number(((s.flourG * s.saltPct) / 100).toFixed(1));
    const doughG = Math.round(s.flourG + waterG + starterG + saltG);
    const bakedG = Math.round(doughG * 0.85);

    // Estimation indicative de la durée de pointage à température ambiante (pour 18 % levain à 22 °C ≈ 4 h)
    const tempFactor = Math.pow(1.13, 22 - s.roomTemp);
    const starterFactor = 18 / s.starterPct;
    const bulkHours = Math.max(1.5, Math.min(12, Number((4.0 * tempFactor * starterFactor).toFixed(1))));

    const alerts = [];
    let verdict = "ok";
    const [minH, maxH] = fl.recHydra;
    if (s.hydrationPct < minH) {
      verdict = "warn";
      alerts.push(`Hydratation un peu ferme (${s.hydrationPct} %) pour cette farine : visez ${minH}–${maxH} % pour une mie alvéolée.`);
    } else if (s.hydrationPct > maxH) {
      verdict = "warn";
      alerts.push(`Hydratation élevée (${s.hydrationPct} %) pour cette farine (repère ${minH}–${maxH} %) : pâte collante difficile à façonner sans banneton ou moule.`);
    }
    if (s.roomTemp < 18) {
      alerts.push("Cuisine fraîche (< 18 °C) : fermentation lente, utilisez de l'eau légèrement tiède (~26–28 °C) pour viser une pâte autour de 24 °C.");
    } else if (s.roomTemp > 26) {
      verdict = "warn";
      alerts.push("Cuisine chaude (> 26 °C) : fermentation très rapide, surveillez le pointage pour éviter la surfermentation (ou passez en pointage froid à 4 °C).");
    }
    alerts.push(fl.advice);
    alerts.push("Cuisson vapeur : préchauffez une cocotte en fonte à 240–250 °C, cuisez 20 min couvercle fermé puis 20–25 min découvert (grignage à 45° juste avant d'enfourner).");

    return { fl, waterG, starterG, saltG, doughG, bakedG, bulkHours, alerts, verdict };
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur interactif";
    }
    const valBtn = host.querySelector('[data-action="validate"]');
    if (valBtn) {
      valBtn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      valBtn.textContent = done ? "✓ Atelier fermentations validé" : "Valider mes calculs de fermentation";
    }

    const setTxt = (sel, txt) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setTxt("[data-v-flourG]", `${state.flourG} g`);
    setTxt("[data-v-hydrationPct]", `${state.hydrationPct} %`);
    setTxt("[data-v-starterPct]", `${state.starterPct} %`);
    setTxt("[data-v-saltPct]", `${state.saltPct.toFixed(1).replace(".", ",")} %`);
    setTxt("[data-v-roomTemp]", `${state.roomTemp} °C`);
    setTxt("[data-v-fermentQty]", String(state.fermentQty));
    setTxt("[data-v-fermentTemp]", `${state.fermentTemp} °C`);

    const resEl = host.querySelector("[data-results]");
    if (!resEl) return;

    if (state.tab === "pain") {
      const b = computeBread(state);
      resEl.innerHTML = `
        <div class="calc-kpi-grid" style="margin-top:0.85rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Recette exacte (pour ${state.flourG} g de farine)</span>
            <strong class="calc-kpi-val">${b.waterG} g d'eau • ${b.starterG} g de levain</strong>
            <small>Sel non raffiné : ${b.saltG.toLocaleString("fr-FR")} g</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Poids pâte / pain cuit</span>
            <strong class="calc-kpi-val">${b.doughG.toLocaleString("fr-FR")} g → ~${b.bakedG.toLocaleString("fr-FR")} g</strong>
            <small>Perte d'eau au four ≈ 15 %</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Pointage estimé à ${state.roomTemp} °C</span>
            <strong class="calc-kpi-val">~${b.bulkHours.toLocaleString("fr-FR")} h</strong>
            <small>Ou 12–16 h au froid à 4 °C après rabats</small>
          </div>
        </div>

        <div class="lab-diagnosis ${b.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${b.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    } else {
      const f = FERMENTS[state.fermentKey];
      const res = f.compute(state.fermentQty, state.fermentTemp);
      resEl.innerHTML = `
        <div class="calc-kpi-grid" style="margin-top:0.85rem;">
          ${res.kpis
            .map(
              (k) => `
            <div class="calc-kpi">
              <span class="calc-kpi-label">${escapeHtml(k.label)}</span>
              <strong class="calc-kpi-val">${escapeHtml(k.val)}</strong>
              <small>${escapeHtml(k.sub)}</small>
            </div>`
            )
            .join("")}
        </div>

        <div class="lab-diagnosis ${res.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${res.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      const active = btn.dataset.tab === state.tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;

    if (state.tab === "pain") {
      ctrl.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Céréale / type de farine</span>
            <select class="season-select" data-s="flourType">
              ${Object.entries(FLOURS)
                .map(([k, v]) => `<option value="${k}" ${state.flourType === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Masse de farine (100 %) : <strong data-v-flourG>${state.flourG} g</strong></span>
            <input type="range" min="300" max="2000" step="50" value="${state.flourG}" data-r="flourG" />
          </label>
          <label class="lab-field">
            <span>Hydratation (eau) : <strong data-v-hydrationPct>${state.hydrationPct} %</strong></span>
            <input type="range" min="60" max="85" step="1" value="${state.hydrationPct}" data-r="hydrationPct" />
          </label>
          <label class="lab-field">
            <span>Taux de levain actif : <strong data-v-starterPct>${state.starterPct} %</strong></span>
            <input type="range" min="10" max="25" step="1" value="${state.starterPct}" data-r="starterPct" />
          </label>
          <label class="lab-field">
            <span>Taux de sel : <strong data-v-saltPct>${state.saltPct.toFixed(1).replace(".", ",")} %</strong></span>
            <input type="range" min="1.5" max="2.2" step="0.1" value="${state.saltPct}" data-r="saltPct" />
          </label>
          <label class="lab-field">
            <span>Température ambiante : <strong data-v-roomTemp>${state.roomTemp} °C</strong></span>
            <input type="range" min="16" max="28" step="1" value="${state.roomTemp}" data-r="roomTemp" />
          </label>
        </div>
      `;
    } else {
      const f = FERMENTS[state.fermentKey];
      ctrl.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Atelier fermentation / conservation</span>
            <select class="season-select" data-s="fermentKey">
              ${Object.entries(FERMENTS)
                .map(([k, v]) => `<option value="${k}" ${state.fermentKey === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Quantité (${escapeHtml(f.unit)}) : <strong data-v-fermentQty>${state.fermentQty}</strong></span>
            <input type="range" min="${f.minQty}" max="${f.maxQty}" step="1" value="${state.fermentQty}" data-r="fermentQty" />
          </label>
          <label class="lab-field">
            <span>${escapeHtml(f.tempLabel)} : <strong data-v-fermentTemp>${state.fermentTemp} °C</strong></span>
            <input type="range" min="${f.minTemp}" max="${f.maxTemp}" step="1" value="${state.fermentTemp}" data-r="fermentTemp" />
          </label>
        </div>
      `;
    }

    ctrl.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const key = sel.dataset.s;
        state[key] = sel.value;
        interactions += 1;
        if (key === "fermentKey") {
          const f = FERMENTS[state.fermentKey];
          state.fermentQty = f.defaultQty;
          state.fermentTemp = f.defaultTemp;
          renderControls();
        } else {
          updateResults();
        }
      });
    });

    ctrl.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        updateResults();
      });
    });

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Calculateur Boulangerie &amp; Fermentations • Chapitre 28.2</p>
        <h3>Pain au levain (pourcentages boulangers), vinaigre, boissons &amp; fumage</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="lab-tabs" role="tablist" aria-label="Choisir un calculateur">
      <button type="button" class="pill-btn is-active" data-tab="pain" role="tab" aria-selected="true">
        Pain au levain (boulanger)
      </button>
      <button type="button" class="pill-btn" data-tab="ferment" role="tab" aria-selected="false">
        Vinaigre, boissons, moutarde &amp; fumage
      </button>
    </div>

    <div data-controls></div>
    <div data-results></div>

    <div class="lab-actions-row">
      <button type="button" class="btn btn-primary" data-action="validate"></button>
    </div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      interactions += 1;
      renderControls();
    });
  });

  host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
    if (!done) {
      done = true;
      recordExerciseComplete("atelier-levain-fermentations", {
        tab: state.tab,
        flourType: state.flourType,
        fermentKey: state.fermentKey,
        interactions,
      });
      updateResults();
    }
  });

  renderControls();
}
