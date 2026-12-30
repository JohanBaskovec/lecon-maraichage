import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-occultation"]');

if (host) {
  const EXERCISE_ID = "atelier-occultation";

  const SCENARIOS = {
    pelouse: {
      id: "pelouse",
      tabLabel: "Défi 1 : Pelouse classique au printemps",
      title: "Pelouse classique au printemps (ray-grass, trèfle, pissenlits)",
      context:
        "Vous créez votre première planche sur une pelouse dense (ray-grass, trèfle, quelques pissenlits) en mars–avril (sol frais ~12 °C). Objectif : obtenir un sol propre, meuble et grouillant de vers sans jamais sortir le motoculteur (note : en sol frais, le carton paillé isole du soleil et demande ~12 semaines contre ~8 sous bâche noire qui réchauffe le sol).",
      minWeeksCarton: 12,
      minWeeksBache: 8,
      hasRhizomes: false,
    },
    friche: {
      id: "friche",
      tabLabel: "Défi 2 : Friche chiendent & liseron en été",
      title: "Friche envahie de chiendent & liseron en été",
      context:
        "Parcelle colonisée par des vivaces traçantes : chiendent rampant (rhizomes superficiels à 5–15 cm) et liseron des champs (Convolvulus arvensis, racines traçantes profondes). Attention : leurs pousses percent le carton ramolli et chaque fragment se bouture ×5 sous les fraises d'un motoculteur !",
      minWeeksCarton: 99,
      minWeeksBache: 14,
      hasRhizomes: true,
    },
  };

  const METHODS = [
    {
      id: "carton_paille",
      label: "Carton brun mouillé + 15 cm de paille/compost",
      tag: "Organique & nourrissant",
    },
    {
      id: "bache_noire",
      label: "Bâche d'ensilage noire opaque lestée",
      tag: "Occultation totale",
    },
    {
      id: "carton_sec",
      label: "Carton sec posé seul sans eau ni paillis",
      tag: "Erreur fréquente",
    },
    {
      id: "motoculteur",
      label: "Passer un motoculteur",
      tag: "Destructeur",
    },
  ];

  function injectStyles() {
    if (document.getElementById("style-widget-occultation")) return;
    const style = document.createElement("style");
    style.id = "style-widget-occultation";
    style.textContent = `
      .occ-tabs { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.85rem; }
      .occ-context {
        background: var(--paper);
        border: 1px solid var(--rule);
        border-left: 3px solid var(--forest);
        border-radius: var(--radius-md);
        padding: 0.8rem 1rem;
        margin-bottom: 1rem;
        font-size: 0.92rem;
        color: var(--ink-soft);
      }
      .occ-context strong { color: var(--ink); }
      .occ-methods-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 0.55rem;
        margin: 0.45rem 0 0.9rem;
      }
      .occ-method-btn {
        text-align: left;
        padding: 0.65rem 0.8rem;
        border-radius: var(--radius-md);
        border: 1.5px solid var(--rule-strong);
        background: var(--paper);
        color: var(--ink);
        font-family: inherit;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .occ-method-btn:hover { border-color: var(--forest); }
      .occ-method-btn.is-active {
        background: var(--forest-tint);
        border-color: var(--forest);
        box-shadow: 0 0 0 1px var(--forest);
      }
      .occ-method-btn.is-active.is-danger {
        background: var(--terracotta-tint);
        border-color: var(--terracotta);
        box-shadow: 0 0 0 1px var(--terracotta);
      }
      .occ-method-btn strong { display: block; font-size: 0.88rem; line-height: 1.3; }
      .occ-method-btn small { display: block; font-size: 0.77rem; color: var(--ink-soft); margin-top: 0.18rem; }
      .occ-stage {
        border-radius: var(--radius-md);
        border: 1px solid var(--rule-strong);
        background: var(--paper);
        overflow: hidden;
        margin: 0.85rem 0 1rem;
      }
      .occ-stage svg { display: block; width: 100%; height: auto; }
      .occ-stage-caption {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.5rem;
        padding: 0.5rem 0.85rem;
        border-top: 1px solid var(--rule);
        background: var(--paper-warm);
        font-size: 0.82rem;
        color: var(--ink-soft);
      }
      .occ-toggle {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        padding: 0.65rem 0.85rem;
        border-radius: var(--radius-md);
        background: var(--paper);
        border: 1px solid var(--rule-strong);
        cursor: pointer;
        font-size: 0.92rem;
        font-weight: 600;
        color: var(--ink);
      }
      .occ-toggle input { width: 18px; height: 18px; accent-color: var(--forest); cursor: pointer; flex-shrink: 0; }
      .occ-result {
        padding: 0.85rem 1rem;
        border-radius: var(--radius-md);
        border: 1px solid var(--forest-border);
        background: var(--forest-tint);
        color: var(--ink);
        font-size: 0.93rem;
        line-height: 1.5;
        margin-top: 0.85rem;
      }
      .occ-result.is-warn {
        background: var(--ochre-tint);
        border-color: var(--ochre);
      }
      .occ-result.is-danger {
        background: var(--terracotta-tint);
        border-color: var(--terracotta);
      }
    `;
    document.head.appendChild(style);
  }

  let done = isExerciseCompletedLocal(EXERCISE_ID);
  let state = {
    scenario: "pelouse",
    method: "carton_paille",
    weeks: 6,
    prep: false,
    solved: {
      pelouse: done,
      friche: done,
    },
  };

  function simulate(s) {
    const sc = SCENARIOS[s.scenario];
    const w = s.weeks;

    if (s.method === "motoculteur") {
      return {
        grassState: sc.hasRhizomes ? "Rhizomes multipliés ×5 !" : "Faussement propre → repousse rapide",
        grassTone: "danger",
        wormsState: "Effondrée (−75 %)",
        wormsTone: "danger",
        ready: false,
        readyLabel: "✗ Non — sol détruit",
        readyTone: "danger",
        progress: 0,
        humusLevel: 0.08,
        wormCount: 1,
        verdictTone: "is-danger",
        msg: sc.hasRhizomes
          ? "Catastrophe agronomique ! Les fraises du motoculteur découpent chaque rhizome de chiendent et chaque racine traçante de liseron en dizaines de boutures qui repartent ×5 dès la semaine 3, tout en créant une semelle de labour compacte et en détruisant les vers de terre."
          : "Piège classique : la pelouse paraît disparue la première semaine, mais le motoculteur pulvérise les agrégats, tue la majorité des vers de terre et remonte des milliers de graines dormantes qui germent dès la première pluie !",
      };
    }

    if (s.method === "carton_sec") {
      return {
        grassState: "Herbe vivace — perce partout",
        grassTone: "danger",
        wormsState: "Faible (sol sec sous carton)",
        wormsTone: "warn",
        ready: false,
        readyLabel: "✗ Non — occultation ratée",
        readyTone: "danger",
        progress: 0.15,
        humusLevel: 0.12,
        wormCount: 2,
        verdictTone: "is-danger",
        msg: "Un carton sec posé sans eau ni paillis se gondole au soleil, s'envole au premier coup de vent et bloque la pluie : les vers de terre ne remontent pas et la lumière passe sur les bords, relançant la pelouse !",
      };
    }

    if (s.method === "carton_paille" && sc.hasRhizomes) {
      const pierced = w >= 6;
      return {
        grassState: pierced ? "Liseron & chiendent percent le carton !" : "En sursis (vivaces intactes)",
        grassTone: "danger",
        wormsState: s.prep ? "Élevée (mais vivaces présentes)" : "Moyenne (manque d'eau)",
        wormsTone: s.prep ? "ok" : "warn",
        ready: false,
        readyLabel: "✗ Non — vivaces actives",
        readyTone: "danger",
        progress: Math.min(0.55, w / 16),
        humusLevel: s.prep ? 0.55 : 0.3,
        wormCount: s.prep ? 6 : 3,
        verdictTone: "is-warn",
        msg: "Sur une friche à chiendent et liseron, le carton ramollit au bout de 5 à 7 semaines : les pointes acérées des pousses le transpercent ! Utilisez plutôt une bâche d'ensilage noire opaque lestée pendant 14 à 16 semaines en saison chaude (efficace sur les rhizomes superficiels du chiendent rampant ; pour le liseron des champs aux racines traçantes profondes, comptez 12–24 mois ou un arrachage suivi des repousses).",
      };
    }

    const targetWeeks = s.method === "carton_paille" ? sc.minWeeksCarton : sc.minWeeksBache;
    const effectiveWeeks = s.prep ? w : Math.round(w * 0.65);
    const ratio = Math.min(1, effectiveWeeks / targetWeeks);

    if (!s.prep) {
      return {
        grassState: ratio >= 0.8 ? "Décomposition inégale (poches d'air)" : "Jaunie mais encore vivante",
        grassTone: "warn",
        wormsState: "Moyenne (sol trop sec en surface)",
        wormsTone: "warn",
        ready: false,
        readyLabel: "⏳ Préparation manquante",
        readyTone: "warn",
        progress: ratio * 0.72,
        humusLevel: 0.2 + ratio * 0.35,
        wormCount: 3,
        verdictTone: "is-warn",
        msg: sc.hasRhizomes
          ? "Activez « Tondre ras + arroser généreusement avant pose » ! L'humidité chaude sous la bâche noire pousse les rhizomes de chiendent (et affaiblit les pousses de liseron) à germer dans le noir pour épuiser leurs réserves."
          : "Activez « Tondre ras + arroser généreusement avant pose » ! Tondre évite les poches d'air sous la couverture et arroser lance immédiatement le festin des vers de terre et micro-organismes.",
      };
    }

    if (w < targetWeeks) {
      const missing = targetWeeks - w;
      return {
        grassState:
          ratio < 0.45
            ? "Jaunie / étiolée (repartira vite)"
            : sc.hasRhizomes
              ? "Feuillage mort, organes souterrains encore vifs"
              : "En cours de décomposition",
        grassTone: "warn",
        wormsState: ratio < 0.4 ? "En hausse (remontée)" : "Forte (travail en cours)",
        wormsTone: "ok",
        ready: false,
        readyLabel: `⏳ Trop tôt (+${missing} semaine${missing > 1 ? "s" : ""})`,
        readyTone: "warn",
        progress: ratio,
        humusLevel: 0.25 + ratio * 0.55,
        wormCount: Math.max(3, Math.round(3 + ratio * 5)),
        verdictTone: "is-warn",
        msg: sc.hasRhizomes
          ? `À ${w} semaines, le feuillage a disparu mais les rhizomes de chiendent (5–15 cm) et les racines traçantes du liseron ont encore des réserves : patientez au moins ${targetWeeks}–16 semaines en saison chaude sous bâche noire opaque.`
          : `À ${w} semaines, la pelouse commence à se décomposer mais les racines repartiraient dès le retour de la lumière. Laissez couvert au moins ${targetWeeks} semaines pour une planche impeccablement propre !`,
      };
    }

    const isSummerPlastic = sc.hasRhizomes && s.method === "bache_noire";
    return {
      grassState: sc.hasRhizomes ? "Chiendent épuisé (liseron très affaibli)" : "Pelouse transformée en humus !",
      grassTone: "ok",
      wormsState: isSummerPlastic
        ? "En profondeur l'été (recolonisation rapide après retrait)"
        : "Très élevée (turricules & galeries)",
      wormsTone: "ok",
      ready: true,
      readyLabel: "✓ Prêt à planter !",
      readyTone: "ok",
      progress: 1,
      humusLevel: isSummerPlastic ? 0.78 : 1,
      wormCount: isSummerPlastic ? 5 : 9,
      verdictTone: "is-ok",
      msg: sc.hasRhizomes
        ? `Défi 2 réussi ! Après ${w} semaines sous bâche d'ensilage opaque en saison chaude sur sol humide et ras, les rhizomes superficiels du chiendent rampant (5–15 cm) ont épuisé leurs réserves. Sous plastique noir en plein été, les vers descendent au frais en profondeur ; dès la bâche retirée avec 1 à 2 cm de compost mûr et un paillis frais, ils remontent vite ! Pour le liseron des champs (racines traçantes très profondes), tirez régulièrement les rares repousses à la main (ou prolongez 12–24 mois sur foyer très dense).`
        : `Défi 1 réussi ! En ${w} semaines (${s.method === "carton_paille" ? "carton mouillé digéré sur place + paille/compost, plus long en sol frais car le paillis isole du soleil" : "bâche d'ensilage opaque qui réchauffe le sol au printemps"} sur pelouse tondue et arrosée), les vers de terre ont aéré et digéré le gazon en un lit sombre et grumeleux, sans motoculteur (extrayez simplement les rares pivots profonds de pissenlit s'il en reste).`,
    };
  }

  const METHOD_PLATES = {
    carton_paille: {
      file: "occultation-carton-paille.webp",
      alt: "Planche aquarelle montrant l'occultation par carton brun mouillé couvert de paille et compost",
      caption: "Carton brun mouillé + 15 cm de paille & compost",
    },
    carton_sec: {
      file: "occultation-carton-paille.webp",
      alt: "Planche aquarelle d'une occultation au carton mal humidifié et non lesté",
      caption: "Carton sec gondolé : la lumière et l'air passent dessous",
    },
    bache_noire: {
      file: "liseron-chiendent-bache-occultation.webp",
      alt: "Planche aquarelle montrant une bâche d'ensilage noire opaque lestée étouffant chiendent et liseron",
      caption: "Bâche d'ensilage noire 100 % opaque + sacs de lest",
    },
    motoculteur: {
      file: "glossaire-motoculteur.webp",
      alt: "Planche aquarelle d'un motoculteur à fraises rotatives",
      caption: "Fraises rotatives : semelle de labour + rhizomes bouturés ×5",
    },
  };

  function renderSoilSvg(s, r) {
    const plate = METHOD_PLATES[s.method] || METHOD_PLATES.carton_paille;
    const isDanger = r.verdictTone === "is-danger";
    const isWarn = r.verdictTone === "is-warn";
    const pillTone = r.ready ? "is-ok" : isDanger ? "is-danger" : isWarn ? "is-warn" : "";
    const progressPct = Math.round(Math.max(0, Math.min(1, r.progress)) * 100);
    const wormPct = Math.round(Math.max(0, Math.min(1, r.wormCount / 9)) * 100);
    const grassBarTone = r.ready ? "is-ok" : isDanger ? "is-danger" : "is-warn";
    const wormBarTone = r.wormsTone === "danger" ? "is-danger" : r.wormsTone === "warn" ? "is-warn" : "is-ok";
    const imgFilterClass = s.method === "carton_sec" ? "is-dry" : s.method === "motoculteur" ? "is-moto" : "";

    return `
      <div class="occ-watercolor-box">
        <div class="occ-watercolor-frame ${imgFilterClass}">
          <img
            src="/static/img/${plate.file}"
            alt="${escapeHtml(plate.alt)}"
            loading="lazy"
            decoding="async"
          />
          <span class="occ-week-pill ${pillTone}">
            Semaine ${s.weeks} / 20 • ${escapeHtml(r.readyLabel)}
          </span>
          <span class="occ-method-pill ${pillTone}">
            ${escapeHtml(r.ready ? "✓ Humus noir grumeleux prêt à planter" : plate.caption)}
          </span>
        </div>

        <div class="occ-meters-grid">
          <div class="occ-meter">
            <div class="occ-meter-head">
              <span>Étouffement de l'herbe</span>
              <strong>${progressPct} %</strong>
            </div>
            <div class="occ-meter-track" role="progressbar" aria-valuenow="${progressPct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progression de l'étouffement de l'herbe">
              <div class="occ-meter-fill ${grassBarTone}" style="width:${progressPct}%;"></div>
            </div>
          </div>

          <div class="occ-meter">
            <div class="occ-meter-head">
              <span>Activité des vers de terre</span>
              <strong>${r.wormCount} / 9</strong>
            </div>
            <div class="occ-meter-track" role="progressbar" aria-valuenow="${wormPct}" aria-valuemin="0" aria-valuemax="100" aria-label="Activité des vers de terre">
              <div class="occ-meter-fill ${wormBarTone}" style="width:${wormPct}%;"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function checkAutoComplete(r) {
    if (r.ready && !state.solved[state.scenario]) {
      state.solved[state.scenario] = true;
    }
    if (state.solved.pelouse && state.solved.friche && !done) {
      done = true;
      recordExerciseComplete(EXERCISE_ID, { solved: 2 });
    }
  }

  function mount() {
    injectStyles();
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur d'occultation • Chapitre 3.1</p>
          <h3>Simulateur d'occultation : transformer une pelouse en planche sans motoculteur</h3>
        </div>
        <span class="lab-badge" data-occ-badge aria-live="polite"></span>
      </div>

      <div class="occ-tabs" role="tablist" aria-label="Scénarios d'occultation" data-occ-tabs></div>
      <div class="occ-context" data-occ-context></div>

      <div class="lab-field">
        <span><strong>Méthode choisie :</strong></span>
        <div class="occ-methods-grid" data-occ-methods></div>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Durée avant retrait : <strong data-occ-weeks-val>${state.weeks} semaines</strong></span>
          <input type="range" min="2" max="20" step="1" value="${state.weeks}" data-range="weeks" />
          <small style="color:var(--ink-soft);">Faites glisser de 2 à 20 semaines pour observer l'évolution du sol.</small>
        </label>

        <label class="occ-toggle">
          <input type="checkbox" data-check="prep" ${state.prep ? "checked" : ""} />
          <span>Tondre ras + arroser généreusement avant pose</span>
        </label>
      </div>

      <div class="occ-stage" data-occ-stage></div>
      <div class="calc-kpi-grid" data-occ-kpis></div>
      <div data-occ-result></div>
    `;

    host.querySelector('[data-range="weeks"]')?.addEventListener("input", (e) => {
      state.weeks = Number(e.target.value);
      update();
    });

    host.querySelector('[data-check="prep"]')?.addEventListener("change", (e) => {
      state.prep = e.target.checked;
      update();
    });

    update();
  }

  function switchScenario(nextId) {
    state.scenario = nextId;
    if (!state.solved[state.scenario]) {
      state.weeks = 6;
      state.method = "carton_paille";
      state.prep = false;
      const rangeEl = host.querySelector('[data-range="weeks"]');
      const checkEl = host.querySelector('[data-check="prep"]');
      if (rangeEl) rangeEl.value = String(state.weeks);
      if (checkEl) checkEl.checked = state.prep;
    }
    update();
  }

  function update() {
    const sc = SCENARIOS[state.scenario];
    const r = simulate(state);
    checkAutoComplete(r);
    const solvedCount = (state.solved.pelouse ? 1 : 0) + (state.solved.friche ? 1 : 0);

    const badge = host.querySelector("[data-occ-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ 2 / 2 défis réussis" : `${solvedCount} / 2 défis résolus`;
    }

    const weeksVal = host.querySelector("[data-occ-weeks-val]");
    if (weeksVal) weeksVal.textContent = `${state.weeks} semaines`;

    const tabs = host.querySelector("[data-occ-tabs]");
    if (tabs) {
      tabs.innerHTML = Object.values(SCENARIOS)
        .map((item) => {
          const active = state.scenario === item.id;
          const isSolved = state.solved[item.id];
          return `
            <button type="button" role="tab" aria-selected="${active ? "true" : "false"}"
              class="preset-btn ${active ? "is-active" : ""}" data-scenario="${item.id}">
              ${isSolved ? "✓ " : ""}${escapeHtml(item.tabLabel)}
            </button>
          `;
        })
        .join("");
      tabs.querySelectorAll("[data-scenario]").forEach((btn) => {
        btn.addEventListener("click", () => switchScenario(btn.dataset.scenario));
      });
    }

    const ctx = host.querySelector("[data-occ-context]");
    if (ctx) {
      ctx.innerHTML = `<strong>${escapeHtml(sc.title)} :</strong> ${escapeHtml(sc.context)}`;
    }

    const methodsEl = host.querySelector("[data-occ-methods]");
    if (methodsEl) {
      methodsEl.innerHTML = METHODS.map((m) => {
        const active = state.method === m.id;
        const isBad = m.id === "motoculteur" || m.id === "carton_sec";
        return `
          <button type="button" class="occ-method-btn ${active ? "is-active" : ""} ${isBad ? "is-danger" : ""}" data-method="${m.id}">
            <strong>${escapeHtml(m.label)}</strong>
            <small>${escapeHtml(m.tag)}</small>
          </button>
        `;
      }).join("");
      methodsEl.querySelectorAll("[data-method]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.method = btn.dataset.method;
          update();
        });
      });
    }

    const stage = host.querySelector("[data-occ-stage]");
    if (stage) {
      stage.innerHTML = `
        ${renderSoilSvg(state, r)}
        <div class="occ-stage-caption">
          <span>${
            r.ready
              ? state.method === "bache_noire"
                ? "Bâche retirée : sol sombre et grumeleux prêt à recevoir compost et plants !"
                : "Carton digéré sur place : écartez légèrement le paillis restant pour planter !"
              : `Observation en coupe à la semaine ${state.weeks}`
          }</span>
          <span>${sc.hasRhizomes ? "Présence initiale : chiendent (rhizomes superficiels) & liseron (racines traçantes profondes)" : "Présence initiale : pelouse annuelle/vivace classique"}</span>
        </div>
      `;
    }

    const kpis = host.querySelector("[data-occ-kpis]");
    if (kpis) {
      kpis.innerHTML = `
        <div class="calc-kpi">
          <span class="calc-kpi-label">État de l'herbe</span>
          <strong class="calc-kpi-val ${r.grassTone === "danger" ? "is-danger" : ""}" style="font-size:1.02rem;">${escapeHtml(r.grassState)}</strong>
          <small>${sc.hasRhizomes ? "Cible : épuisement du chiendent & affaiblissement fort du liseron" : "Cible : digestion complète du gazon"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Activité des vers de terre</span>
          <strong class="calc-kpi-val ${r.wormsTone === "danger" ? "is-danger" : ""}" style="font-size:1.02rem;">${escapeHtml(r.wormsState)}</strong>
          <small>${r.wormCount} ver${r.wormCount > 1 ? "s" : ""} actif${r.wormCount > 1 ? "s" : ""} sur la coupe</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Prêt à planter ?</span>
          <strong class="calc-kpi-val ${r.readyTone === "danger" ? "is-danger" : ""}" style="font-size:1.02rem;">${escapeHtml(r.readyLabel)}</strong>
          <small>${r.ready ? "Sol propre, vivant & non tassé" : "Ajustez méthode, durée ou préparation"}</small>
        </div>
      `;
    }

    const resEl = host.querySelector("[data-occ-result]");
    if (resEl) {
      resEl.innerHTML = `
        <div class="lab-result occ-result ${r.verdictTone}" role="status" aria-live="polite">
          <p style="margin:0;">${escapeHtml(r.msg)}</p>
          ${
            r.ready && state.scenario === "pelouse" && !state.solved.friche
              ? `<div style="margin-top:0.65rem;">
                  <button type="button" class="btn btn-primary" data-next-scenario="friche">Passer au Défi 2 (chiendent &amp; liseron) →</button>
                </div>`
              : r.ready && state.scenario === "friche" && !state.solved.pelouse
                ? `<div style="margin-top:0.65rem;">
                    <button type="button" class="btn btn-primary" data-next-scenario="pelouse">Résoudre aussi le Défi 1 (pelouse) →</button>
                  </div>`
                : ""
          }
        </div>
      `;
      resEl.querySelectorAll("[data-next-scenario]").forEach((btn) => {
        btn.addEventListener("click", () => switchScenario(btn.dataset.nextScenario));
      });
    }
  }

  mount();
}
