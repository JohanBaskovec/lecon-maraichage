import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-eau-potable-puits"]');

if (host) {
  const SOURCES = {
    pluie: {
      label: "Eau de pluie (toit tuile/ardoise + first flush)",
      turbidity: false,
      protozoa: true,
      bacteria: true,
      virus: false,
      voc: true,
      nitrates: false,
      note: "Peu minéralisée, mais fientes d'oiseaux et poussières apportent bactéries/protozoaires. En France : jamais raccordée sur le réseau d'eau potable public (disconnexion totale).",
    },
    ruisseau: {
      label: "Ruisseau trouble en zone pâturée",
      turbidity: true,
      protozoa: true,
      bacteria: true,
      virus: true,
      voc: true,
      nitrates: false,
      note: "Forte turbidité + risque microbiologique complet (Giardia, Cryptosporidium, bactéries, virus) : exige clarification + filtration + désinfection finale !",
    },
    puits_agri: {
      label: "Puits peu profond près de cultures (risque nitrates)",
      turbidity: false,
      protozoa: true,
      bacteria: true,
      virus: true,
      voc: true,
      nitrates: true,
      note: "En zone agricole intensive, les nitrates et certains pesticides dissous traversent les filtres classiques et l'ébullition : analyse ARS indispensable, et seule la distillation solaire les retire en low-tech.",
    },
    saumatre: {
      label: "Eau saumâtre ou suspecte de métaux lourds",
      turbidity: true,
      protozoa: true,
      bacteria: true,
      virus: false,
      voc: false,
      nitrates: true,
      note: "Sels et métaux lourds non volatils : ni bio-sable, ni charbon actif, ni céramique, ni ébullition ne les éliminent — seule la distillation solaire les sépare en low-tech.",
    },
  };

  let state = {
    tab: "potabilisation", // potabilisation | puits
    // Potabilisation
    source: "ruisseau",
    stepDecant: true,
    stepBiosand: false,
    stepCarbon: true,
    stepCeramic: true,
    stepBoil: true,
    stepSodis: false,
    stepDistill: false,
    highAltitude: false,
    // Puits, pompe & sanitaire
    wellDepthM: 9,
    septicDistM: 40,
    ramFlowLMin: 15,
    ramHeadM: 2,
    ramLiftM: 12,
    householdSize: 3,
  };

  let done = isExerciseCompletedLocal("atelier-eau-potable-puits");
  let interactions = 0;

  function computePurification(s) {
    const src = SOURCES[s.source];
    const alerts = [];
    let verdict = "ok";

    const clearOk = !src.turbidity || s.stepDecant || s.stepBiosand || s.stepDistill;
    const ceramicOk = s.stepCeramic && (!src.turbidity || s.stepDecant || s.stepBiosand);
    const protoOk = !src.protozoa || s.stepBiosand || ceramicOk || s.stepBoil || s.stepDistill;
    const bactOk = !src.bacteria || s.stepBiosand || ceramicOk || s.stepBoil || (s.stepSodis && clearOk) || s.stepDistill;
    const virusOk = !src.virus || s.stepBoil || (s.stepSodis && clearOk) || s.stepDistill;
    const vocOk = !src.voc || s.stepCarbon;
    const nitratesOk = !src.nitrates || s.stepDistill;

    if (src.turbidity && !s.stepDecant && !s.stepBiosand && (s.stepCeramic || s.stepCarbon || s.stepSodis)) {
      verdict = "warn";
      alerts.push("Erreur critique : sans décantation / pré-filtration préalable sur une eau trouble, le filtre céramique/charbon se colmate et la désinfection SODIS est inefficace (> 30 NTU) !");
    }
    if (src.protozoa && s.stepSodis && !s.stepBiosand && !ceramicOk && !s.stepBoil && !s.stepDistill) {
      verdict = "warn";
      alerts.push("Limite SODIS sur Cryptosporidium : en climat frais (eau < 45–50 °C), les oocystes de Cryptosporidium résistent à SODIS seul. Couplez toujours SODIS avec une filtration céramique ou bio-sable (ou une ébullition) !");
    }
    if (s.stepCarbon && !s.stepCeramic && !s.stepBiosand && !s.stepBoil && !s.stepSodis && !s.stepDistill) {
      verdict = "warn";
      alerts.push("DÉMYSTIFICATION VITALE : le charbon actif seul NE bloque NI les bactéries NI les virus (il peut même devenir un nid bactérien s'il n'est pas remplacé) et NE retire PAS les nitrates !");
    }
    if (src.virus && !virusOk) {
      verdict = "warn";
      alerts.push("Virus non éliminés (0,02–0,1 µm) : un filtre céramique / microfiltration (0,1–0,2 µm) ou bio-sable laisse passer les virus (seule une véritable ultrafiltration à 0,01–0,02 µm les retient) ! Ajoutez une désinfection finale (ébullition franche ou SODIS sur eau limpide).");
    }
    if (!bactOk || !protoOk) {
      verdict = "warn";
      alerts.push("Risque microbiologique majeur (bactéries et/ou protozoaires Giardia & Cryptosporidium encore présents) : ajoutez filtration fine + désinfection !");
    }
    if (src.nitrates && !nitratesOk) {
      verdict = "warn";
      alerts.push("ALERTE CHIMIQUE (nitrates, sels ou métaux lourds) : ni le bio-sable, ni le charbon actif, ni la céramique, ni l'ébullition (qui les concentre !) ne les retirent. En low-tech, seule la distillation solaire (~1–3 L/m²/j) les élimine.");
    }
    if (s.stepBoil) {
      alerts.push(
        s.highAltitude
          ? "Altitude > 2 000 m (eau bout vers ~93 °C) : maintenez l'ébullition franche pendant 3 minutes complètes."
          : "Ébullition franche : 1 minute à gros bouillons suffit sous 2 000 m d'altitude pour détruire bactéries, protozoaires et virus."
      );
    }
    if (s.stepSodis) {
      alerts.push("Protocole SODIS : bouteille PET transparente ≤ 2 L (jamais verre épais !), eau limpide (< 30 NTU), 6 h en plein soleil sur tôle ondulée ou support sombre (ou 2 jours consécutifs par temps couvert).");
    }
    if (s.stepDistill) {
      alerts.push("Distillation solaire : rendement modeste (~1–3 L/m²/j) et eau déminéralisée — ajoutez si possible du charbon actif pour les COV volatils et reminéralisez légèrement pour un usage prolongé.");
    }
    if (!vocOk) {
      alerts.push("Option confort/chimie : un passage sur charbon actif propre améliorerait les goûts, odeurs et adsorberait d'éventuels composés organiques volatils.");
    }

    const checks = [
      { label: "Turbidité (< 30 NTU)", ok: clearOk },
      { label: "Protozoaires (4–15 µm)", ok: protoOk },
      { label: "Bactéries (0,5–5 µm)", ok: bactOk },
      { label: "Virus (0,02–0,1 µm)", ok: virusOk },
      { label: "Nitrates / sels / métaux", ok: nitratesOk },
      { label: "Goûts / COV", ok: vocOk },
    ];
    const safeCount = checks.filter((c) => c.ok).length;
    if (safeCount < 5) verdict = "warn";

    alerts.unshift(src.note);

    return { checks, safeCount, verdict, alerts };
  }

  function computeWell(s) {
    const suctionPossible = s.wellDepthM <= 7.5;
    const pumpChoice = suctionPossible
      ? "Pompe à bras aspirante adaptée"
      : "Pompe immergée à tringle ou pompe à corde obligatoire";

    // Hydraulic ram pump: efficiency ~60% -> Q_out = Q_in * (H_drive / H_lift) * 0.60, capped at 20%
    const rawRatio = (s.ramHeadM / s.ramLiftM) * 0.6;
    const ramOutLMin = s.ramLiftM >= s.ramHeadM * 2 ? Number((s.ramFlowLMin * Math.min(0.2, rawRatio)).toFixed(2)) : 0;
    const ramDayL = Math.round(ramOutLMin * 60 * 24);

    // TLB + Urine valorization
    const waterSavedLYear = s.householdSize * 35 * 365;
    const urineLDay = Number((s.householdSize * 1.4).toFixed(1));
    const dilutedFertLDay = Math.round(urineLDay * 15); // dilution 1:15

    const alerts = [];
    let verdict = "ok";

    if (!suctionPossible) {
      verdict = "warn";
      alerts.push(`Nappe à ${s.wellDepthM} m > 7–8 m pratiques : une pompe à bras aspirante de surface NE FONCTIONNERA PAS (limite physique de la pression atmosphérique = 10,33 m théoriques). Installez une pompe immergée à tringle/piston ou une pompe à corde.`);
    } else {
      alerts.push(`Nappe à ${s.wellDepthM} m (≤ 7,5 m) : une pompe à bras aspirante fonctionne, à condition que la nappe ne descende pas sous 7–8 m en fin d'été.`);
    }

    if (s.septicDistM < 35) {
      verdict = "warn";
      alerts.push(`NON CONFORME (${s.septicDistM} m < 35 m) : un puits doit impérativement être implanté à ≥ 35 m de toute fosse septique, épandage d'assainissement, fumière ou bâtiment d'élevage !`);
    } else {
      alerts.push(`Distance sanitaire conforme (${s.septicDistM} m ≥ 35 m). Protégez la tête de puits : margelle surélevée + dalle béton en pente extérieure + argile étanche sur les 2 premiers mètres.`);
    }

    alerts.push("SÉCURITÉ VITALE CREUSEMENT : risque MORTEL d'éboulement au-delà de 1,3 m sans blindage/cuvelage (buses descendues par havage), et risque d'asphyxie CO₂/H₂S au fond (ventilation forcée + détecteur multigaz).");
    alerts.push("Loi France : déclaration obligatoire Cerfa 13837*03 (ou téléservice DUPLOS) en mairie ≥ 1 mois avant travaux (+ achèvement) ; analyse en laboratoire agréé ARS obligatoire pour tout usage alimentaire. Ne vous fiez jamais à la radiesthésie/baguette (prouvée équivalente au hasard en double aveugle) : consultez le BRGM.");
    alerts.push(`Cycle sanitaire TLB (${s.householdSize} personne${s.householdSize > 1 ? "s" : ""}) : compostage 18–24 mois sur aire étanche réservé aux fruitiers/haies ; urine (~${urineLDay.toLocaleString("fr-FR")} L/j) diluée 1:10 à 1:20 (≈ ${dilutedFertLDay} L/j d'arrosage nutritif au pied des cultures gourmandes, arrêt 3–4 semaines avant récolte, hors traitements médicamenteux lourds).`);

    return { suctionPossible, pumpChoice, ramOutLMin, ramDayL, waterSavedLYear, urineLDay, dilutedFertLDay, alerts, verdict };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Concepteur interactif";
    }

    host.querySelectorAll("[data-tab-btn]").forEach((b) => {
      const active = b.dataset.tabBtn === state.tab;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });

    const pPot = host.querySelector('[data-panel="potabilisation"]');
    const pPuits = host.querySelector('[data-panel="puits"]');
    if (pPot) pPot.hidden = state.tab !== "potabilisation";
    if (pPuits) pPuits.hidden = state.tab !== "puits";

    const setTxt = (sel, txt) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setTxt("[data-v-wellDepthM]", `${state.wellDepthM} m`);
    setTxt("[data-v-septicDistM]", `${state.septicDistM} m`);
    setTxt("[data-v-ramFlowLMin]", `${state.ramFlowLMin} L/min`);
    setTxt("[data-v-ramHeadM]", `${state.ramHeadM.toFixed(1).replace(".", ",")} m`);
    setTxt("[data-v-ramLiftM]", `${state.ramLiftM} m`);
    setTxt("[data-v-householdSize]", `${state.householdSize} personne${state.householdSize > 1 ? "s" : ""}`);

    const out = host.querySelector("[data-output]");
    if (out) {
      if (state.tab === "potabilisation") {
        const r = computePurification(state);
        out.innerHTML = `
          <div class="calc-kpi-grid">
            ${r.checks
              .map(
                (c) => `
              <div class="calc-kpi">
                <span class="calc-kpi-label">${escapeHtml(c.label)}</span>
                <strong class="calc-kpi-val">${c.ok ? "✓ Maîtrisé" : "✗ Passe encore"}</strong>
                <small>${c.ok ? "Barrière active" : "Risque non couvert"}</small>
              </div>
            `
              )
              .join("")}
          </div>
          <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
            <ul style="margin:0;padding-left:1.2rem;">
              ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
            </ul>
          </div>
        `;
      } else {
        const r = computeWell(state);
        out.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi">
              <span class="calc-kpi-label">Pompe sans électricité (${state.wellDepthM} m)</span>
              <strong class="calc-kpi-val">${escapeHtml(r.pumpChoice)}</strong>
              <small>Limite aspiration : ~7–8 m pratiques (10,33 m atm.)</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Bélier hydraulique (24 h/24)</span>
              <strong class="calc-kpi-val">~${r.ramDayL.toLocaleString("fr-FR")} L / jour</strong>
              <small>Soit ~${r.ramOutLMin.toFixed(2).replace(".", ",")} L/min remontés à ${state.ramLiftM} m</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">TLB &amp; urine (${state.householdSize} pers.)</span>
              <strong class="calc-kpi-val">${Math.round(r.waterSavedLYear / 1000).toLocaleString("fr-FR")} m³ d'eau / an</strong>
              <small>Urine diluée 1:15 : ~${r.dilutedFertLDay} L/j d'arrosage azoté</small>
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
      btn.textContent = done ? "✓ Concepteur Eau potable & Puits validé" : "Valider mon diagnostic Eau & Puits";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Concepteur eau &amp; sanitaire • Chapitre 31.1</p>
          <h3>Concepteur Eau potable &amp; Puits : chaîne de filtration, diagnostic contaminants &amp; pompe</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-tabs" role="tablist" aria-label="Onglets eau potable et puits" style="margin-bottom:0.9rem;">
        <button type="button" class="pill-btn is-active" role="tab" aria-selected="true" data-tab-btn="potabilisation">1. Chaîne de potabilisation &amp; contaminants</button>
        <button type="button" class="pill-btn" role="tab" aria-selected="false" data-tab-btn="puits">2. Puits, pompage sans électricité &amp; TLB</button>
      </div>

      <div data-panel="potabilisation">
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Ressource d'eau brute à traiter</span>
            <select class="season-select" data-s="source">
              ${Object.entries(SOURCES).map(([k, v]) => `<option value="${k}" ${state.source === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
        </div>

        <div class="lab-checks-row" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:0.45rem 0.9rem;margin:0.85rem 0 1rem;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.92rem;cursor:pointer;">
            <input type="checkbox" data-c="stepDecant" ${state.stepDecant ? "checked" : ""} />
            <span>1. Décantation &amp; pré-filtre tissu/gravier</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.92rem;cursor:pointer;">
            <input type="checkbox" data-c="stepBiosand" ${state.stepBiosand ? "checked" : ""} />
            <span>2. Filtre bio-sable (schmutzdecke)</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.92rem;cursor:pointer;">
            <input type="checkbox" data-c="stepCarbon" ${state.stepCarbon ? "checked" : ""} />
            <span>3. Charbon actif (goûts, chlore, COV)</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.92rem;cursor:pointer;">
            <input type="checkbox" data-c="stepCeramic" ${state.stepCeramic ? "checked" : ""} />
            <span>4. Céramique / microfiltration (0,1–0,2 µm)</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.92rem;cursor:pointer;">
            <input type="checkbox" data-c="stepBoil" ${state.stepBoil ? "checked" : ""} />
            <span>5. Ébullition franche (1 min / 3 min &gt; 2 000 m)</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.92rem;cursor:pointer;">
            <input type="checkbox" data-c="stepSodis" ${state.stepSodis ? "checked" : ""} />
            <span>5 bis. SODIS (PET ≤ 2 L, 6 h plein soleil)</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.92rem;cursor:pointer;">
            <input type="checkbox" data-c="stepDistill" ${state.stepDistill ? "checked" : ""} />
            <span>6. Distillation solaire (~1–3 L/m²/j)</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.92rem;cursor:pointer;">
            <input type="checkbox" data-c="highAltitude" ${state.highAltitude ? "checked" : ""} />
            <span>Zone de montagne (altitude &gt; 2 000 m)</span>
          </label>
        </div>
      </div>

      <div data-panel="puits" hidden>
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Profondeur de la nappe en été : <strong data-v-wellDepthM>${state.wellDepthM} m</strong></span>
            <input type="range" min="2" max="25" step="1" value="${state.wellDepthM}" data-r="wellDepthM" />
          </label>
          <label class="lab-field">
            <span>Distance fosse septique / fumière : <strong data-v-septicDistM>${state.septicDistM} m</strong></span>
            <input type="range" min="10" max="60" step="5" value="${state.septicDistM}" data-r="septicDistM" />
          </label>
          <label class="lab-field">
            <span>Bélier — Débit ruisseau : <strong data-v-ramFlowLMin>${state.ramFlowLMin} L/min</strong></span>
            <input type="range" min="5" max="40" step="5" value="${state.ramFlowLMin}" data-r="ramFlowLMin" />
          </label>
          <label class="lab-field">
            <span>Bélier — Hauteur de chute : <strong data-v-ramHeadM>${state.ramHeadM.toFixed(1).replace(".", ",")} m</strong></span>
            <input type="range" min="1" max="3" step="0.5" value="${state.ramHeadM}" data-r="ramHeadM" />
          </label>
          <label class="lab-field">
            <span>Bélier — Hauteur de remontée : <strong data-v-ramLiftM>${state.ramLiftM} m</strong></span>
            <input type="range" min="6" max="25" step="1" value="${state.ramLiftM}" data-r="ramLiftM" />
          </label>
          <label class="lab-field">
            <span>Foyer (TLB &amp; urine) : <strong data-v-householdSize>${state.householdSize} pers.</strong></span>
            <input type="range" min="1" max="8" step="1" value="${state.householdSize}" data-r="householdSize" />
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
        recordExerciseComplete("atelier-eau-potable-puits", {
          source: state.source,
          wellDepthM: state.wellDepthM,
          interactions,
        });
        update();
      }
    });
  }

  init();
}
