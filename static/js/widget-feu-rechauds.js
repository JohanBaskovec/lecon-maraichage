import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-feu-rechauds"]');

if (host) {
  const METHODS = {
    archet: {
      label: "Friction — Archet (bow drill)",
      tempLabel: "~380–420 °C (sciure)",
      kind: "friction",
      baseProb: 82,
      difficulty: "Moyenne (technique)",
    },
    drille: {
      label: "Friction — Drille à main (hand drill)",
      tempLabel: "~380–420 °C (sciure)",
      kind: "friction",
      baseProb: 45,
      difficulty: "Élevée (endurance)",
    },
    silex_acier: {
      label: "Percussion — Silex + acier au carbone",
      tempLabel: "~800–1 000 °C",
      kind: "spark_med",
      baseProb: 88,
      difficulty: "Accessible avec bon amadou",
    },
    silex_pyrite: {
      label: "Percussion — Silex + marcassite / pyrite (FeS₂)",
      tempLabel: "~600–800 °C",
      kind: "spark_low",
      baseProb: 68,
      difficulty: "Technique (préhistorique)",
    },
    silex_silex: {
      label: "Percussion — Silex sur silex",
      tempLabel: "0 °C utile (triboluminescence)",
      kind: "myth",
      baseProb: 0,
      difficulty: "Impossible physiquement",
    },
    ferro: {
      label: "Grattage — Barre de ferrocérium (firesteel)",
      tempLabel: "~3 000 °C",
      kind: "spark_high",
      baseProb: 96,
      difficulty: "Très accessible",
    },
    solaire: {
      label: "Optique — Loupe / miroir parabolique",
      tempLabel: "> 450 °C (point focal)",
      kind: "solar",
      baseProb: 90,
      difficulty: "Très simple au soleil",
    },
  };

  const TINDERS = {
    saule_sec: {
      label: "Couple bois sec non résineux (saule, tilleul, lierre, clématite)",
      forFriction: "ideal",
      forSpark: "none",
      forSolar: "mid",
    },
    pin_resineux: {
      label: "Bois résineux sec (pin / épicéa — non adapté à la friction)",
      forFriction: "fail_resin",
      forSpark: "high_only",
      forSolar: "low",
    },
    char_cloth: {
      label: "Tissu 100 % coton carbonisé (char cloth) + nid sec",
      forFriction: "wrong_tool",
      forSpark: "ideal",
      forSolar: "ideal",
    },
    amadouvier: {
      label: "Amadouvier (trama battue / traitée à la cendre)",
      forFriction: "wrong_tool",
      forSpark: "ideal",
      forSolar: "ideal",
    },
    bouleau: {
      label: "Écorce de bouleau grattée (bétuline) / bois gras",
      forFriction: "wrong_tool",
      forSpark: "high_only",
      forSolar: "low",
    },
    papier_blanc: {
      label: "Papier blanc lisse ou bois/herbe humide",
      forFriction: "wrong_tool",
      forSpark: "none",
      forSolar: "fail_white",
    },
  };

  const WEATHERS = {
    sec_soleil: { label: "Temps sec & plein soleil", sun: true, wet: false, wind: false },
    couvert_vent: { label: "Temps couvert & vent soutenu", sun: false, wet: false, wind: true },
    humide_pluie: { label: "Bruine / air très humide", sun: false, wet: true, wind: false },
  };

  const STOVES = {
    feu_ouvert: {
      label: "Feu ouvert sur 3 pierres",
      eff: 0.14,
      fuel: "bois",
      smoke: "Forte",
      biochar: "Non (cendres complètes)",
      note: "Très peu efficient (85 % de pertes thermiques), forte consommation de bois et fumée abondante.",
    },
    tlud: {
      label: "Réchaud gazéificateur à bois (TLUD)",
      eff: 0.36,
      fuel: "bois",
      smoke: "Très faible (double combustion)",
      biochar: "Oui, si éteint en fin de flammes",
      note: "L'air secondaire préchauffé brûle les gaz de pyrolyse : économie de bois ×2,5 à ×3 et quasi absence de fumée.",
    },
    rocket: {
      label: "Rocket Stove (poêle-fusée isolé)",
      eff: 0.4,
      fuel: "bois",
      smoke: "Très faible",
      biochar: "Faible (combustion complète)",
      note: "Chambre en L isolée à fort tirage : idéal au jardin pour de grosses marmites avec de simples brindilles sèches.",
    },
    alcool: {
      label: "Réchaud à alcool (éthanol dénaturé ≥ 90°)",
      eff: 0.45,
      fuel: "alcool",
      smoke: "Nulle (zéro suie)",
      biochar: "Non",
      note: "Léger et silencieux. Évitez le méthanol (très toxique). SÉCURITÉ CRITIQUE : flamme quasi invisible au soleil — ne JAMAIS recharger à chaud !",
    },
  };

  let state = {
    tab: "allumage", // allumage | rechaud
    method: "archet",
    tinder: "saule_sec",
    weather: "sec_soleil",
    threeCalibers: true,
    stove: "tlud",
    waterL: 1.5,
    startTempC: 15,
    forestNear: false,
  };

  let done = isExerciseCompletedLocal("atelier-feu-rechauds");
  let interactions = 0;

  function computeIgnition(s) {
    const m = METHODS[s.method];
    const t = TINDERS[s.tinder];
    const w = WEATHERS[s.weather];
    const notes = [];
    let prob = m.baseProb;
    let verdict = "ok";

    if (m.kind === "myth") {
      prob = 0;
      verdict = "warn";
      notes.push("Mythe physique : frapper silex sur silex ne crée qu'une faible triboluminescence froide (la silice SiO₂ est déjà oxydée). Remplacez par silex + acier au carbone ou silex + marcassite/pyrite (FeS₂).");
    } else if (m.kind === "friction") {
      if (t.forFriction === "ideal") {
        notes.push("Couple d'essences adapté : bois sec, tendre et non résineux. Veillez à découper une encoche en V nette et à lubrifier uniquement le creux de la paumelle.");
      } else if (t.forFriction === "fail_resin") {
        prob = 5;
        verdict = "warn";
        notes.push("Échec quasi certain : la résine des conifères fond sous la friction et « glace » la cupule (ou l'humidité bloque la température à 100 °C). Choisissez saule, tilleul, lierre ou clématite secs !");
      } else {
        prob = 10;
        verdict = "warn";
        notes.push("Pour la friction, sélectionnez d'abord un couple de bois sec non résineux (planchette + drille) : le char cloth ou l'écorce servent de récepteur/nid, pas de couple de friction.");
      }
      if (w.wet) {
        prob = Math.max(Math.min(prob, 5), prob - 40);
        verdict = "warn";
        notes.push("Par bruine ou air saturé d'humidité, la friction bois sur bois devient très difficile : abritez la planchette et fendez du bois mort pour prélever le cœur sec.");
      } else if (w.wind) {
        prob = Math.max(Math.min(prob, 10), prob - 15);
        notes.push("Protégez l'encoche en V du vent (corps ou abri) : un courant d'air refroidit la sciure avant les 380–420 °C d'auto-inflammation.");
      }
    } else if (m.kind === "spark_low" || m.kind === "spark_med") {
      if (t.forSpark === "ideal") {
        notes.push(
          m.kind === "spark_low"
            ? "Couple préhistorique cohérent : les étincelles de FeS₂ (~600–800 °C) sont brèves mais prennent sur un amadouvier (trama) bien sec ou du char cloth."
            : "Excellent couple historique : les micro-copeaux d'acier au carbone (~800–1 000 °C) enflamment immédiatement le tissu 100 % coton carbonisé ou l'amadouvier."
        );
      } else {
        prob = 8;
        verdict = "warn";
        notes.push("Étincelle trop brève pour ce support : silex + acier ou FeS₂ exigent impérativement du tissu carbonisé (char cloth) ou de l'amadouvier (trama) sec pour former une braise.");
      }
      if (w.wet) {
        prob = Math.max(Math.min(prob, 10), prob - 25);
        verdict = "warn";
        notes.push("Gardez absolument l'amadouvier ou le char cloth en boîte étanche : humide, il ne capte plus l'étincelle.");
      }
    } else if (m.kind === "spark_high") {
      if (t.forSpark === "ideal" || t.forSpark === "high_only") {
        notes.push("Combinaison très robuste : les étincelles à ~3 000 °C du ferrocérium enflamment directement l'écorce de bouleau grattée (bétuline), le bois gras ou le char cloth.");
      } else if (s.tinder === "saule_sec") {
        prob = 40;
        verdict = "warn";
        notes.push("Sur bois massif sec, grattez d'abord des copeaux très fins (hérisson / poussière de bois) ou ajoutez de l'écorce de bouleau pour capter les étincelles.");
      } else {
        prob = 15;
        verdict = "warn";
        notes.push("Un support humide ou lisse bloque la prise de flamme même avec un ferrocérium : grattez de l'écorce de bouleau ou préparez des copeaux fins de bois gras.");
      }
      if (w.wet) {
        const wetFloor = t.forSpark === "ideal" || t.forSpark === "high_only" ? 35 : 5;
        prob = Math.max(Math.min(prob, wetFloor), prob - 12);
        notes.push("Atout du ferrocérium : la barre fonctionne même mouillée, et la bétuline de l'écorce de bouleau reste inflammable sous la pluie.");
      }
    } else if (m.kind === "solar") {
      if (!w.sun) {
        prob = 0;
        verdict = "warn";
        notes.push("Impossible sans soleil franc : la focalisation optique exige un rayonnement direct non voilé.");
      } else if (t.forSolar === "ideal") {
        notes.push("Idéal : l'amadou sombre absorbe le rayonnement focalisé (> 450 °C) et produit une braise en quelques secondes sans effort.");
      } else if (t.forSolar === "fail_white") {
        prob = 10;
        verdict = "warn";
        notes.push("Le papier blanc réfléchit une grande partie de la lumière (ou l'herbe humide bloque à 100 °C) : préférez un amadou sombre (char cloth, bois noirci, amadouvier).");
      } else {
        prob = Math.max(Math.min(prob, 35), prob - 35);
        notes.push("Allumage plus lent sur bois clair ou résineux : noircissez le point visé au charbon ou utilisez du char cloth.");
      }
    }

    if (!s.threeCalibers && prob > 0) {
      prob = Math.max(Math.min(prob, 10), prob - 30);
      verdict = "warn";
      notes.push("Attention : sans vos 3 calibres de bois mort sec (« clac » net) préparés AVANT la première étincelle, votre braise risque de s'éteindre avant de nourrir une vraie flamme !");
    }

    return { m, prob: Math.round(prob), verdict, notes };
  }

  function computeStove(s) {
    const st = STOVES[s.stove];
    // Heat needed to warm water from startTempC to 100°C: Q = m * c * dT (c = 4.186 kJ/kg/K)
    const usefulKj = s.waterL * 4.186 * (100 - s.startTempC);
    const inputKj = usefulKj / st.eff;

    let fuelAmountLabel = "";
    let fuelSub = "";
    if (st.fuel === "bois") {
      // Dry wood PCI ~ 14.4 MJ/kg = 14.4 kJ/g
      const woodG = Math.round(inputKj / 14.4);
      const openWoodG = Math.round((usefulKj / STOVES.feu_ouvert.eff) / 14.4);
      const savedPct = s.stove === "feu_ouvert" ? 0 : Math.round((1 - woodG / openWoodG) * 100);
      fuelAmountLabel = `~${woodG.toLocaleString("fr-FR")} g de bois sec`;
      fuelSub = savedPct > 0 ? `Économie de ${savedPct} % par rapport au feu ouvert (~${openWoodG} g)` : "Référence feu ouvert (pertes ~86 %)";
    } else {
      // Ethanol 90° v/v (~86 % m/m, densité ~0,83 g/mL) : ~0,715 g d'éthanol pur/mL × 26,8 kJ/g ≈ 19,2 kJ/mL
      const ml = Math.round(inputKj / 19.2);
      fuelAmountLabel = `~${ml.toLocaleString("fr-FR")} mL d'éthanol ≥ 90°`;
      fuelSub = "Éthanol dénaturé uniquement (jamais de méthanol !)";
    }

    const alerts = [st.note];
    let verdict = "ok";
    if (s.stove === "alcool") {
      verdict = "warn";
      alerts.push("Règle vitale réchaud à alcool : flamme bleue quasi invisible au soleil — vérifiez l'extinction complète et attendez le refroidissement total avant toute recharge.");
    }
    if (s.forestNear) {
      verdict = "warn";
      alerts.push("ALERTE CODE FORESTIER : il est interdit d'allumer ou de porter du feu à moins de 200 m des bois, forêts, landes et garrigues (hors aménagements autorisés / arrêtés préfectoraux sécheresse).");
    } else {
      alerts.push("Hors zone forestière (< 200 m interdit) : vérifiez les arrêtés préfectoraux, dégagez le sol jusqu'à la terre minérale et noyez les cendres à cœur avant le départ.");
    }

    return { st, usefulKj: Math.round(usefulKj), fuelAmountLabel, fuelSub, alerts, verdict };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur interactif";
    }

    host.querySelectorAll("[data-tab-btn]").forEach((b) => {
      const active = b.dataset.tabBtn === state.tab;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });

    const pAllum = host.querySelector('[data-panel="allumage"]');
    const pRech = host.querySelector('[data-panel="rechaud"]');
    if (pAllum) pAllum.hidden = state.tab !== "allumage";
    if (pRech) pRech.hidden = state.tab !== "rechaud";

    const vWater = host.querySelector("[data-v-waterL]");
    if (vWater) vWater.textContent = `${state.waterL.toFixed(1).replace(".", ",")} L`;
    const vTemp = host.querySelector("[data-v-startTempC]");
    if (vTemp) vTemp.textContent = `${state.startTempC} °C`;

    const out = host.querySelector("[data-output]");
    if (out) {
      if (state.tab === "allumage") {
        const r = computeIgnition(state);
        out.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi">
              <span class="calc-kpi-label">Température d'amorçage</span>
              <strong class="calc-kpi-val">${escapeHtml(r.m.tempLabel)}</strong>
              <small>${escapeHtml(r.m.difficulty)}</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Chance d'obtenir une flamme</span>
              <strong class="calc-kpi-val">${r.prob} %</strong>
              <small>${r.prob >= 70 ? "Combinaison fiable" : r.prob >= 30 ? "Délicat / à ajuster" : "Échec quasi certain"}</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Préparation 3 calibres</span>
              <strong class="calc-kpi-val">${state.threeCalibers ? "Prête" : "Manquante"}</strong>
              <small>${state.threeCalibers ? "Brindilles « clac » + moyen + bûchettes" : "Risque d'extinction après la braise"}</small>
            </div>
          </div>
          <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
            <ul style="margin:0;padding-left:1.2rem;">
              ${r.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
            </ul>
          </div>
        `;
      } else {
        const r = computeStove(state);
        out.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi">
              <span class="calc-kpi-label">Combustible pour ébullition</span>
              <strong class="calc-kpi-val">${escapeHtml(r.fuelAmountLabel)}</strong>
              <small>${escapeHtml(r.fuelSub)}</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Rendement thermique utile</span>
              <strong class="calc-kpi-val">${Math.round(r.st.eff * 100)} %</strong>
              <small>Chaleur dans l'eau : ${r.usefulKj.toLocaleString("fr-FR")} kJ</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Fumée &amp; biochar</span>
              <strong class="calc-kpi-val">${escapeHtml(r.st.smoke)}</strong>
              <small>Biochar : ${escapeHtml(r.st.biochar)}</small>
            </div>
          </div>
          <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
            <ul style="margin:0;padding-left:1.2rem;">
              ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
            </ul>
          </div>
        `;
      }
    }

    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Atelier Feu & Réchauds validé" : "Valider mon atelier Feu & Réchauds";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur feu &amp; cuisson • Chapitre 32.1</p>
          <h3>Simulateur Feu &amp; Réchauds : allumage, amadou et rendement</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-tabs" role="tablist" aria-label="Mode du simulateur feu et réchauds" style="margin-bottom:0.9rem;">
        <button type="button" class="pill-btn is-active" role="tab" aria-selected="true" data-tab-btn="allumage">1. Allumage &amp; couple bois/amadou</button>
        <button type="button" class="pill-btn" role="tab" aria-selected="false" data-tab-btn="rechaud">2. Rendement des réchauds autonomes</button>
      </div>

      <div data-panel="allumage">
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Méthode d'allumage</span>
            <select class="season-select" data-s="method">
              ${Object.entries(METHODS).map(([k, v]) => `<option value="${k}" ${state.method === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Bois de friction ou amadou</span>
            <select class="season-select" data-s="tinder">
              ${Object.entries(TINDERS).map(([k, v]) => `<option value="${k}" ${state.tinder === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Conditions météo</span>
            <select class="season-select" data-s="weather">
              ${Object.entries(WEATHERS).map(([k, v]) => `<option value="${k}" ${state.weather === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
        </div>
        <div class="lab-checks-row" style="margin:0.75rem 0 0.9rem;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
            <input type="checkbox" data-c="threeCalibers" ${state.threeCalibers ? "checked" : ""} />
            <span>Les 3 calibres de bois mort sec (« clac » net) sont préparés avant la 1ʳᵉ étincelle</span>
          </label>
        </div>
      </div>

      <div data-panel="rechaud" hidden>
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Type de réchaud</span>
            <select class="season-select" data-s="stove">
              ${Object.entries(STOVES).map(([k, v]) => `<option value="${k}" ${state.stove === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Volume d'eau à bouillir : <strong data-v-waterL>${state.waterL.toFixed(1).replace(".", ",")} L</strong></span>
            <input type="range" min="0.5" max="5" step="0.5" value="${state.waterL}" data-r="waterL" />
          </label>
          <label class="lab-field">
            <span>Température initiale de l'eau : <strong data-v-startTempC>${state.startTempC} °C</strong></span>
            <input type="range" min="5" max="25" step="1" value="${state.startTempC}" data-r="startTempC" />
          </label>
        </div>
        <div class="lab-checks-row" style="margin:0.75rem 0 0.9rem;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
            <input type="checkbox" data-c="forestNear" ${state.forestNear ? "checked" : ""} />
            <span>Emplacement situé à moins de 200 m d'un bois, d'une forêt ou d'une garrigue</span>
          </label>
        </div>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    update();

    host.querySelectorAll("[data-tab-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.tabBtn;
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.c] = chk.checked;
        interactions += 1;
        update();
      });
    });
    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-feu-rechauds", {
          method: state.method,
          stove: state.stove,
          interactions,
        });
        update();
      }
    });
  }

  init();
}
