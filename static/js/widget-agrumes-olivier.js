import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-agrumes-olivier"]');

if (host) {
  const SPECIES = {
    yuzu: {
      label: "Yuzu (Citrus junos)",
      minGround: -12,
      minPot: -7,
      rootstockGround: "Poncirus trifoliata (sol pH < 7,0) ou Citrange Carrizo/C-35 (calcaire léger)",
      rootstockPot: "Poncirus trifoliata ou Citrange C-35 (port compact, très rustique)",
      winter: "+2 à +10 °C en orangerie froide lumineuse (ou pleine terre abritée zones 8a–9b)",
      care: "Substrat drainant pH 6,0–6,5, eau de pluie anti-chlorose, nutrition organique mars–septembre, récolte nov.–déc.",
      alert: "Craint le calcaire actif sur Poncirus : surveillez les jeunes feuilles (jaune à nervures vertes = chlorose ferrique → eau de pluie + EDDHA).",
    },
    satsuma: {
      label: "Mandarinier Satsuma (Citrus unshiu)",
      minGround: -10,
      minPot: -5,
      rootstockGround: "Poncirus trifoliata (induit dormance et récolte précoce en oct.–nov.)",
      rootstockPot: "Poncirus trifoliata ou Flying Dragon (forme naine)",
      winter: "+3 à +10 °C lumineux (hors gel en pot ; pleine terre zones 8b–9b mur Sud)",
      care: "Grand atout : fruits mûrs dès oct.–nov. avant les fortes gelées ! Arrosage régulier l'été, arrêt azote fin sept.",
      alert: "Les fruits gèlent dès −2/−3 °C même si l'arbre tient −10/−12 °C : cueillez avant les grands froids.",
    },
    citronnier: {
      label: "Citronnier (Meyer ou 4 saisons)",
      minGround: -4,
      minPot: -2,
      rootstockGround: "Citrange Carrizo ou Bigaradier (pleine terre uniquement zone 9a/9b !)",
      rootstockPot: "Citrange C-35 ou Poncirus (évitez C. macrophylla si gel possible)",
      winter: "+5 à +10 °C en orangerie froide TRÈS lumineuse — JAMAIS de salon chauffé à 20 °C !",
      care: "Pot terre cuite + 20 % pouzzolane, eau de pluie obligatoire, rempotage tous les 2–3 ans au printemps, savon noir + huile colza contre cochenilles.",
      alert: "Le Meyer tolère jusqu'à −6/−7 °C en pleine terre abritée (zone 9a), le 4 saisons souffre dès −3/−4 °C.",
    },
    olivier: {
      label: "Olivier paysan (Aglandau, Picholine, Bouteillan)",
      minGround: -11,
      minPot: -6,
      rootstockGround: "Bouture franche de pied ou greffé sur oléastre ; associer 2 variétés (pollinisation par le vent)",
      rootstockPot: "Bouture franche en très grand bac drainé (minimum 60–80 L)",
      winter: "Pleine terre zones 8b–9b (et 8a abrité) ; besoin de 200–400 h sous 7 °C pour induire la floraison !",
      care: "Drainage ABSOLU (planter sur butte en sol argileux), taille en gobelet aéré en mars-avril sur bois d'1 an, kaolin 30–50 g/L + pièges dès juin contre Bactrocera oleae.",
      alert: "L'olivier meurt plus souvent d'asphyxie racinaire hivernale que du gel sec !",
    },
    kaki: {
      label: "Kaki / Plaqueminier (Fuyu croquant ou Rojo Brillante)",
      minGround: -16,
      minPot: -10,
      rootstockGround: "Diospyros lotus (sols frais) ou Diospyros virginiana (plus rustique et tolérant au sec/argile)",
      rootstockPot: "Peu adapté au pot durable (préférez la pleine terre)",
      winter: "Pleine terre quasi partout en France (zones 7a–9b), hors poches de gel printanier extrême.",
      care: "Zéro traitement fongicide ! Variétés PCNA (Fuyu, Jiro) croquantes dès récolte ; astringentes à blettir avec des pommes.",
      alert: "Taillez peu en hiver : fructification sur les pousses de l'année issues de bourgeons terminaux du bois d'1 an.",
    },
    asiminier: {
      label: "Asiminier / Pawpaw (Asimina triloba)",
      minGround: -25,
      minPot: -15,
      rootstockGround: "Semis d'Asimina triloba (pivot profond) ; PLANTER 2 VARIÉTÉS GREFFÉES (ex. Sunflower + Overleese)",
      rootstockPot: "Racine pivotante longue : pleine terre indispensable après l'élevage en pot profond",
      winter: "Ultra-rustique (−25 °C) : zones 6a à 9a sans aucune protection hivernale !",
      care: "Sol profond, frais, neutre à légèrement acide (pH 5,8–7,0), paillis organique épais. OMBRAGE OBLIGATOIRE les 2–3 premiers étés !",
      alert: "Allogame strict (pollinisé par mouches/coléoptères) : un seul arbre isolé ne produit presque rien.",
    },
    feijoa: {
      label: "Feijoa / Goyavier du Brésil (Acca sellowiana)",
      minGround: -11,
      minPot: -6,
      rootstockGround: "Franc de pied / bouture ; associer 2 variétés (Coolidge + Mammoth ou Triumph) pour de gros fruits",
      rootstockPot: "Très joli arbuste persistant en grand bac (50–70 L), arrosage régulier en été",
      winter: "Pleine terre zones 8a–9b (résiste bien au vent marin) ; voile P30 si froid exceptionnel < −10 °C.",
      care: "Sol drainant légèrement acide à neutre ; pétales de fleurs comestibles en juin, ramassage des fruits au sol en oct.–nov.",
      alert: "Ne cueillez pas les fruits trop tôt sur l'arbre : ils atteignent leur parfum ananas-goyave lorsqu'ils se détachent d'un léger toucher.",
    },
  };

  const ZONES = {
    "7a": { label: "Zone 7a — Continental / Est / altitude (minimum −15 à −17 °C)", minT: -16 },
    "7b": { label: "Zone 7b — Bassin parisien, Centre, plaines froides (−12 à −15 °C)", minT: -13 },
    "8a": { label: "Zone 8a — Ouest intérieur, Rhône, Sud-Ouest intérieur (−9 à −12 °C)", minT: -10 },
    "8b": { label: "Zone 8b — Littoral Atlantique, Languedoc intérieur, Garonne (−6 à −9 °C)", minT: -7 },
    "9a": { label: "Zone 9a — Littoral méditerranéen, Roussillon, côtes abritées (−3 à −6 °C)", minT: -4 },
    "9b": { label: "Zone 9b — Côte d'Azur, Corse littorale (0 à −3 °C)", minT: -1 },
  };

  const BRINE_METHODS = {
    directe: {
      label: "Saumure lactofermentée directe (olives entières vertes ou noires)",
      saltGPerL: 90,
      waterRatio: 0.75,
      wait: "4 à 8 mois de lactofermentation douce à 15–20 °C (pH < 4,2)",
      tip: "Eau non chlorée + sel marin non iodé (90 g/L = 9 %). Maintenez 100 % des olives immergées sous un poids propre.",
    },
    cassees: {
      label: "Olives vertes cassées (bains d'eau 8–12 j puis saumure aromatisée)",
      saltGPerL: 70,
      waterRatio: 0.75,
      wait: "8–12 j de bains d'eau changée chaque jour, puis 2–4 semaines en saumure (70 g/L = 7 %) avec fenouil, laurier, zeste",
      tip: "Fendez au maillet sans casser le noyau. Goûtez à J8 : dès l'amertume adoucie, passez impérativement en saumure !",
    },
    cendre: {
      label: "Désamérisation traditionnelle à la cendre de bois (sans soude NaOH)",
      saltGPerL: 70,
      waterRatio: 0.75,
      ashGPerKg: 500,
      wait: "3–6 j en bain de cendre tamisée → 6–8 j de rinçages eau claire (2×/j) → saumure de garde (70 g/L)",
      tip: "Cendre de bois de feuillus 100 % non traité uniquement. Portez des gants et rincez jusqu'à disparition complète du goût alcalin.",
    },
    sel_sec: {
      label: "Olives noires au sel sec (façon Nyons / grecque)",
      saltGPerL: 0,
      drySaltPct: 0.18,
      wait: "4 à 6 semaines en panier/seau percé en brassant tous les 2–3 jours, puis rinçage rapide et enrobage à l'huile d'olive",
      tip: "Uniquement sur olives noires bien mûres et intactes ; le jus amer s'égoutte par le fond.",
    },
  };

  const state = {
    tab: "verger",
    species: "yuzu",
    zone: "8a",
    mode: "terre",
    olivesKg: 3,
    method: "cassees",
  };

  let done = isExerciseCompletedLocal("atelier-agrumes-olivier");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-agrumes-olivier", {
        species: state.species,
        zone: state.zone,
        mode: state.mode,
        method: state.method,
      });
    }
  }

  function renderVergerResults() {
    const sp = SPECIES[state.species];
    const z = ZONES[state.zone];
    const threshold = state.mode === "terre" ? sp.minGround : sp.minPot;
    const margin = z.minT - threshold;

    let status = "ok";
    let verdict = "";
    if (state.mode === "terre") {
      if (margin >= 2) {
        status = "ok";
        verdict = `Pleine terre très favorable en zone ${state.zone} (marge de sécurité ≈ +${margin} °C face aux minimums moyens de ${z.minT} °C).`;
      } else if (margin >= -1) {
        status = "warn";
        verdict = `Pleine terre limite en zone ${state.zone} : exige impérativement un microclimat abrité (mur sud, sol ultra-drainé) et un voile P30 doublé lors des vagues de froid !`;
      } else {
        status = "warn";
        verdict = `Pleine terre trop risquée en zone ${state.zone} (${z.minT} °C contre un seuil d'environ ${threshold} °C) : passez en culture en pot + orangerie froide lumineuse (+5/+10 °C) ou choisissez un sujet plus rustique (asiminier, kaki, yuzu sur Poncirus).`;
      }
    } else {
      status = sp.minGround <= -15 ? "warn" : "ok";
      verdict =
        sp.minGround <= -15
          ? `Culture en pot peu adaptée durablement pour ${sp.label} (enracinement puissant) : cette espèce préfère nettement la pleine terre, où elle tient jusqu'à ${sp.minGround} °C !`
          : `Culture en pot parfaitement adaptée en zone ${state.zone} : sortez le pot d'avril à octobre et rentrez-le en orangerie froide lumineuse dès que les nuits approchent ${Math.max(0, sp.minPot + 3)} °C.`;
    }

    const rootstock = state.mode === "terre" ? sp.rootstockGround : sp.rootstockPot;

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Rusticité adulte (${state.mode === "terre" ? "pleine terre" : "en pot"})</span>
          <strong class="calc-kpi-val">${threshold} °C</strong>
          <small>Minimum zone ${state.zone} : ≈ ${z.minT} °C</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Substrat / Sol cible</span>
          <strong class="calc-kpi-val">${state.species === "olivier" ? "Drainé · pH 6,5–8" : "Drainé · pH 6,0–6,5"}</strong>
          <small>${state.species === "olivier" ? "Zéro eau stagnante l'hiver" : "Eau de pluie recommandée"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Hivernage clé</span>
          <strong class="calc-kpi-val">${state.mode === "pot" ? "+5 à +10 °C" : "Hors gel racinaire"}</strong>
          <small>${state.mode === "pot" ? "Lumineux, jamais 20 °C !" : "Paillis sec au pied"}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${status === "ok" ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Diagnostic climatique :</strong> ${escapeHtml(verdict)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Porte-greffe / plants conseillés :</strong> ${escapeHtml(rootstock)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Hivernage &amp; froid :</strong> ${escapeHtml(sp.winter)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Plan d'entretien :</strong> ${escapeHtml(sp.care)}</p>
        <p style="margin:0;"><strong>Point de vigilance :</strong> ${escapeHtml(sp.alert)}</p>
      </div>
    `;
  }

  function renderSaumureResults() {
    const m = BRINE_METHODS[state.method];
    const isDry = state.method === "sel_sec";
    const waterL = isDry ? 0 : +(state.olivesKg * m.waterRatio).toFixed(2);
    const saltG = isDry ? Math.round(state.olivesKg * 1000 * m.drySaltPct) : Math.round(waterL * m.saltGPerL);
    const ashG = m.ashGPerKg ? Math.round(state.olivesKg * m.ashGPerKg) : 0;
    const ashWaterL = m.ashGPerKg ? +(state.olivesKg * 1.0).toFixed(1) : 0;

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">${isDry ? "Gros sel marin non iodé (18 %)" : `Sel marin non iodé (${m.saltGPerL} g/L)`}</span>
          <strong class="calc-kpi-val">${saltG} g</strong>
          <small>${isDry ? "En couches alternées (panier percé)" : `Concentration ${(m.saltGPerL / 10).toFixed(0)} % NaCl`}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">${isDry ? "Eau de saumure" : "Eau non chlorée de saumure"}</span>
          <strong class="calc-kpi-val">${isDry ? "0 L (sel sec)" : `${waterL.toFixed(2).replace(".", ",")} L`}</strong>
          <small>${isDry ? "Laisser s'écouler le jus amer" : "Compléter si besoin au même %"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">${ashG > 0 ? "Bain préalable de cendre tamisée" : "Volume de bocaux conseillé"}</span>
          <strong class="calc-kpi-val">${ashG > 0 ? `${ashG} g + ${ashWaterL} L` : `≈ ${(state.olivesKg * 1.6).toFixed(1).replace(".", ",")} L`}</strong>
          <small>${ashG > 0 ? "Feuillus non traités uniquement" : "Immersion totale sous poids"}</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Calendrier &amp; patience :</strong> ${escapeHtml(m.wait)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Gestes clés :</strong> ${escapeHtml(m.tip)}</p>
        <p style="margin:0;"><strong>Sécurité alimentaire :</strong> ne conservez jamais d'olives désamérisées dans l'eau claire non salée ; la saumure (6–10 %) et l'acidification lactique (pH &lt; 4,2) protègent durablement du botulisme.</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur interactif";
    }
    const olivesVal = host.querySelector("[data-v-olives]");
    if (olivesVal) olivesVal.textContent = `${state.olivesKg.toFixed(1).replace(".", ",")} kg`;
    host.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.mode === state.mode);
    });
    const out = host.querySelector("[data-results]");
    if (out) {
      out.innerHTML = state.tab === "verger" ? renderVergerResults() : renderSaumureResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const controls = host.querySelector("[data-controls]");
    if (!controls) return;

    if (state.tab === "verger") {
      controls.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Espèce fruitière</span>
            <select class="season-select" data-s="species">
              ${Object.entries(SPECIES)
                .map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Votre zone climatique USDA</span>
            <select class="season-select" data-s="zone">
              ${Object.entries(ZONES)
                .map(([k, v]) => `<option value="${k}" ${state.zone === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <div class="lab-field">
            <span>Mode de culture</span>
            <div class="choice-pills">
              <button type="button" class="pill-btn ${state.mode === "terre" ? "is-active" : ""}" data-mode="terre">Pleine terre</button>
              <button type="button" class="pill-btn ${state.mode === "pot" ? "is-active" : ""}" data-mode="pot">En pot / orangerie</button>
            </div>
          </div>
        </div>
      `;
    } else {
      controls.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Méthode naturelle (sans soude NaOH)</span>
            <select class="season-select" data-s="method">
              ${Object.entries(BRINE_METHODS)
                .map(([k, v]) => `<option value="${k}" ${state.method === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Poids d'olives saines récoltées : <strong data-v-olives>${state.olivesKg.toFixed(1).replace(".", ",")} kg</strong></span>
            <input type="range" min="0.5" max="15" step="0.5" value="${state.olivesKg}" data-r="olivesKg" />
          </label>
        </div>
      `;
    }

    controls.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        markInteracted();
        updateResults();
      });
    });

    controls.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        updateResults();
      });
    });

    controls.querySelectorAll("[data-r]").forEach((inp) => {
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
        <p class="lab-kicker">Arboriculture méditerranéenne &amp; orangerie • Chapitre 16.10</p>
        <h3>Guide Agrumes, Olivier &amp; Doseur de saumure naturelle d'olives</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="verger">1. Choix porte-greffe &amp; hivernage</button>
      <button type="button" class="pill-btn" data-tab="saumure">2. Doseur saumure d'olives (sans soude)</button>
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
