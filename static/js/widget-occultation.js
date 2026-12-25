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
        "Vous créez votre première planche sur une pelouse dense en mars–avril (sol frais ~12 °C). Objectif : obtenir un sol propre, meuble et grouillant de vers sans jamais sortir le motoculteur.",
      minWeeksCarton: 8,
      minWeeksBache: 8,
      hasRhizomes: false,
    },
    friche: {
      id: "friche",
      tabLabel: "Défi 2 : Friche chiendent & liseron en été",
      title: "Friche envahie de chiendent & liseron en été",
      context:
        "Parcelle colonisée par des vivaces à rhizomes traçants profonds (chiendent rampant, liseron). Attention : ces rhizomes percent le carton ramolli et se bouturent ×5 sous les fraises d'un motoculteur !",
      minWeeksCarton: 99,
      minWeeksBache: 14,
      hasRhizomes: true,
    },
  };

  const METHODS = [
    {
      id: "carton_paille",
      label: "Carton brun mouillé + 15 cm paille/compost",
      tag: "Organique & nourrissant",
    },
    {
      id: "bache_noire",
      label: "Bâche ensilage noire opaque lestée",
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
          ? "Catastrophe agronomique ! Les fraises du motoculteur découpent chaque rhizome de chiendent et de liseron en dizaines de boutures qui repartent ×5 dès la semaine 3, tout en créant une semelle de labour compacte et en détruisant les vers de terre."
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
        grassState: pierced ? "Liseron & chiendent percent le carton !" : "En sursis (rhizomes intacts)",
        grassTone: "danger",
        wormsState: s.prep ? "Élevée (mais vivaces présentes)" : "Moyenne (manque d'eau)",
        wormsTone: s.prep ? "ok" : "warn",
        ready: false,
        readyLabel: "✗ Non — rhizomes actifs",
        readyTone: "danger",
        progress: Math.min(0.55, w / 16),
        humusLevel: s.prep ? 0.55 : 0.3,
        wormCount: s.prep ? 6 : 3,
        verdictTone: "is-warn",
        msg: "Sur une friche à chiendent et liseron, le carton ramollit au bout de 5 à 7 semaines : les pointes acérées des rhizomes le transpercent ! Utilisez plutôt une bâche d'ensilage noire opaque lestée pendant au moins 14 semaines.",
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
          ? "Activez « Tondre ras + arroser généreusement avant pose » ! L'humidité chaude sous la bâche noire pousse les rhizomes de chiendent et liseron à germer dans le noir jusqu'à épuisement complet de leurs réserves."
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
              ? "Feuillage mort, rhizomes encore vifs"
              : "En cours de décomposition",
        grassTone: "warn",
        wormsState: ratio < 0.4 ? "En hausse (remontée)" : "Forte (travail en cours)",
        wormsTone: "ok",
        ready: false,
        readyLabel: `⏳ Trop tôt (+${missing} sem.)`,
        readyTone: "warn",
        progress: ratio,
        humusLevel: 0.25 + ratio * 0.55,
        wormCount: Math.max(3, Math.round(3 + ratio * 5)),
        verdictTone: "is-warn",
        msg: sc.hasRhizomes
          ? `À ${w} semaines, le feuillage a disparu mais les rhizomes profonds de chiendent et liseron ont encore des réserves d'amidon : patientez au moins ${targetWeeks} semaines sous bâche noire opaque.`
          : `À ${w} semaines, la pelouse commence à se décomposer mais les racines repartiraient dès le retour de la lumière. Laissez couvert au moins ${targetWeeks} semaines pour une planche impeccablement propre !`,
      };
    }

    return {
      grassState: sc.hasRhizomes ? "Rhizomes épuisés & digérés !" : "Pelouse transformée en humus !",
      grassTone: "ok",
      wormsState: "Très élevée (turricules & galeries)",
      wormsTone: "ok",
      ready: true,
      readyLabel: "✓ Prêt à planter !",
      readyTone: "ok",
      progress: 1,
      humusLevel: 1,
      wormCount: 9,
      verdictTone: "is-ok",
      msg: sc.hasRhizomes
        ? `Défi 2 réussi ! Après ${w} semaines sous bâche ensilage opaque sur sol humide et ras, les rhizomes de chiendent et liseron ont épuisé leurs réserves. Retirez la bâche, apportez 2 cm de compost mûr : la terre est grumeleuse et prête à planter !`
        : `Défi 1 réussi ! En ${w} semaines (${s.method === "carton_paille" ? "carton mouillé + paille/compost" : "bâche ensilage opaque"} sur pelouse tondue et arrosée), les vers de terre ont aéré et digéré le gazon en un lit sombre et grumeleux, sans un seul coup de motoculteur !`,
    };
  }

  function renderSoilSvg(s, r) {
    const sc = SCENARIOS[s.scenario];
    const p = r.progress;
    const isMoto = s.method === "motoculteur";
    const isDry = s.method === "carton_sec";
    const isCarton = s.method === "carton_paille";
    const isBache = s.method === "bache_noire";

    const rCol = Math.round(138 - r.humusLevel * 68);
    const gCol = Math.round(104 - r.humusLevel * 54);
    const bCol = Math.round(70 - r.humusLevel * 38);
    const topsoilFill = isMoto ? "#b49772" : `rgb(${rCol},${gCol},${bCol})`;

    const grassCount = 26;
    let grassSvg = "";
    for (let i = 0; i < grassCount; i++) {
      const x = 28 + i * 23;
      const seed = (i * 37) % 11;
      if (isMoto) {
        const h = sc.hasRhizomes ? 24 + (seed % 16) : 14 + (seed % 12);
        const col = sc.hasRhizomes ? "#4e8d38" : "#6c9a42";
        grassSvg += `<path d="M${x} 112 Q${x - 6} ${112 - h * 0.6} ${x - 10} ${112 - h}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`;
        grassSvg += `<path d="M${x} 112 Q${x + 6} ${112 - h * 0.55} ${x + 9} ${112 - h * 0.9}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/>`;
      } else if (r.ready) {
        if (i % 2 === 0) {
          grassSvg += `<circle cx="${x}" cy="110" r="${2.2 + (seed % 2)}" fill="#463222" opacity="0.85"/>`;
        }
      } else if (isDry || (isCarton && sc.hasRhizomes && s.weeks >= 6)) {
        if (i % 2 === 0) {
          const h = 28 + (seed % 14);
          grassSvg += `<path d="M${x} 112 Q${x + (i % 4 === 0 ? -7 : 7)} ${112 - h * 0.5} ${x + (i % 4 === 0 ? -4 : 6)} ${112 - h}" fill="none" stroke="#5b9a3d" stroke-width="2.4" stroke-linecap="round"/>`;
        }
      } else {
        const h = Math.max(3, Math.round((1 - p * 0.85) * (s.prep ? 12 : 24)));
        const col = p < 0.35 ? "#8fa644" : p < 0.7 ? "#b9a148" : "#6b5536";
        grassSvg += `<path d="M${x} 112 Q${x + 4} ${112 - h * 0.5} ${x + 9} ${112 - h * 0.4}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" opacity="${(1 - p * 0.6).toFixed(2)}"/>`;
      }
    }

    let coverSvg = "";
    if (isCarton) {
      const cartonOpacity = Math.max(0.28, 1 - p * 0.68).toFixed(2);
      coverSvg = `
        <rect x="18" y="96" width="604" height="14" rx="3" fill="#a87c4f" opacity="${cartonOpacity}" stroke="#7b5834" stroke-width="1"/>
        <rect x="18" y="75" width="604" height="22" rx="6" fill="#d8b566" stroke="#b38c3c" stroke-width="1.2"/>
        ${Array.from({ length: 18 }, (_, k) => `<line x1="${30 + k * 33}" y1="${81 + (k % 3) * 4}" x2="${52 + k * 33}" y2="${85 + ((k + 1) % 3) * 3}" stroke="#9a7228" stroke-width="1.6" stroke-linecap="round"/>`).join("")}
        <text x="320" y="90" text-anchor="middle" font-size="11.5" font-weight="700" fill="#433010">Carton mouillé + 15 cm paille &amp; compost</text>
      `;
    } else if (isBache) {
      coverSvg = `
        <rect x="16" y="92" width="608" height="16" rx="4" fill="#23272b" stroke="#0f1214" stroke-width="1.5"/>
        <rect x="34" y="80" width="44" height="13" rx="5" fill="#9a8f7e" stroke="#6c6356" stroke-width="1.2"/>
        <rect x="562" y="80" width="44" height="13" rx="5" fill="#9a8f7e" stroke="#6c6356" stroke-width="1.2"/>
        <text x="320" y="103" text-anchor="middle" font-size="11" font-weight="700" fill="#e8ece9">Bâche ensilage noire 100 % opaque + sacs de lest</text>
      `;
    } else if (isDry) {
      coverSvg = `
        <path d="M22 98 Q180 105 320 97 Q470 104 612 82 L616 93 Q470 112 320 107 Q180 113 22 108 Z" fill="#c6a074" stroke="#8a6842" stroke-width="1.2"/>
        <text x="320" y="74" text-anchor="middle" font-size="11.5" font-weight="700" fill="#9e3d24">Carton sec gondolé : air &amp; lumière passent dessous !</text>
      `;
    } else if (isMoto) {
      coverSvg = `
        <rect x="18" y="156" width="604" height="12" fill="#8b7355" opacity="0.9"/>
        <text x="320" y="165" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff5e6">Semelle de labour compactée par les fraises</text>
        <text x="320" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#9e3d24">Sol pulvérisé → battance + explosion de repousses !</text>
      `;
    }

    let rhizomeSvg = "";
    if (sc.hasRhizomes) {
      if (isMoto) {
        rhizomeSvg = Array.from({ length: 14 }, (_, k) => {
          const rx = 36 + k * 42;
          const ry = 124 + (k % 3) * 11;
          return `<path d="M${rx} ${ry} q10 -6 20 2" fill="none" stroke="#f0e4b8" stroke-width="3" stroke-linecap="round"/>
                  <path d="M${rx + 10} ${ry - 2} L${rx + 10} 106" fill="none" stroke="#d8e39d" stroke-width="2" stroke-dasharray="3 2"/>`;
        }).join("");
      } else {
        const rhizOpacity = r.ready ? 0.14 : Math.max(0.25, 1 - p * 0.85);
        rhizomeSvg = `
          <g opacity="${rhizOpacity.toFixed(2)}">
            <path d="M40 138 Q120 128 210 142 T390 136 T590 142" fill="none" stroke="#efe2b6" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M75 154 Q180 146 285 158 T520 150" fill="none" stroke="#e5d5a1" stroke-width="2.5" stroke-linecap="round"/>
          </g>
        `;
      }
    }

    const wormCoords = [
      [74, 152], [148, 134], [218, 165], [292, 130], [362, 156],
      [430, 128], [496, 162], [556, 136], [260, 182],
    ];
    const wormsSvg = wormCoords
      .slice(0, r.wormCount)
      .map(([wx, wy], idx) => {
        const lift = r.ready ? -12 : isDry ? 18 : Math.round(-p * 10);
        const y = Math.min(205, Math.max(118, wy + lift));
        return `
          <g>
            <path d="M${wx - 12} ${y + 4} Q${wx - 4} ${y - 5} ${wx + 4} ${y + 2} T${wx + 18} ${y - 2}" fill="none" stroke="#d97b6c" stroke-width="3.2" stroke-linecap="round"/>
            <circle cx="${wx + (idx % 2 === 0 ? 3 : -2)}" cy="${y}" r="1.4" fill="#f3b6aa"/>
          </g>
        `;
      })
      .join("");

    const readySprouts = r.ready
      ? [110, 220, 320, 420, 530]
          .map(
            (sx) => `
          <g>
            <path d="M${sx} 112 V94" stroke="#2f7d44" stroke-width="2.4" stroke-linecap="round"/>
            <ellipse cx="${sx - 6}" cy="93" rx="6" ry="3.2" transform="rotate(-22 ${sx - 6} 93)" fill="#4ca962"/>
            <ellipse cx="${sx + 6}" cy="93" rx="6" ry="3.2" transform="rotate(22 ${sx + 6} 93)" fill="#4ca962"/>
          </g>`
          )
          .join("")
      : "";

    const moistureSvg =
      s.prep && !isMoto && !isDry
        ? [95, 195, 315, 435, 545]
            .map((mx) => `<circle cx="${mx}" cy="119" r="2.4" fill="#5ca4d6" opacity="0.75"/>`)
            .join("")
        : "";

    return `
      <svg viewBox="0 0 640 230" role="img" aria-label="Coupe du sol après ${s.weeks} semaines">
        <defs>
          <linearGradient id="occ-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#cde4f4"/>
            <stop offset="100%" stop-color="#eef5f8"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="640" height="112" fill="url(#occ-sky)"/>
        <circle cx="585" cy="34" r="18" fill="#f5c654" opacity="0.9"/>

        <rect x="0" y="112" width="640" height="62" fill="${topsoilFill}"/>
        <rect x="0" y="174" width="640" height="56" fill="#7c6348"/>

        ${Array.from({ length: 24 }, (_, k) => {
          const sx = 18 + ((k * 53) % 605);
          const sy = 120 + ((k * 29) % 48);
          return `<circle cx="${sx}" cy="${sy}" r="${1.5 + (k % 3) * 0.6}" fill="#2b1e14" opacity="${(0.15 + r.humusLevel * 0.35).toFixed(2)}"/>`;
        }).join("")}

        ${rhizomeSvg}
        ${moistureSvg}
        ${wormsSvg}
        ${!r.ready ? coverSvg : ""}
        ${grassSvg}
        ${readySprouts}

        <text x="12" y="128" font-size="10.5" font-weight="700" fill="#fff8ec" opacity="0.9">0–15 cm · Horizon vivant</text>
        <text x="12" y="191" font-size="10.5" font-weight="600" fill="#f3e6d0" opacity="0.85">15–30 cm · Sous-sol &amp; galeries</text>
        <rect x="12" y="12" width="142" height="24" rx="12" fill="#213826" opacity="0.88"/>
        <text x="83" y="28" text-anchor="middle" font-size="11.5" font-weight="700" fill="#f4f8f4">Semaine ${s.weeks} / 20</text>
      </svg>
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
          <span>${r.ready ? "Couverture retirée : humus noir grumeleux prêt à recevoir vos plants !" : `Observation en coupe à la semaine ${state.weeks}`}</span>
          <span>${sc.hasRhizomes ? "Présence initiale : chiendent & liseron (rhizomes profonds)" : "Présence initiale : pelouse annuelle/vivace classique"}</span>
        </div>
      `;
    }

    const kpis = host.querySelector("[data-occ-kpis]");
    if (kpis) {
      kpis.innerHTML = `
        <div class="calc-kpi">
          <span class="calc-kpi-label">État de l'herbe</span>
          <strong class="calc-kpi-val ${r.grassTone === "danger" ? "is-danger" : ""}" style="font-size:1.02rem;">${escapeHtml(r.grassState)}</strong>
          <small>${sc.hasRhizomes ? "Cible : épuisement total des rhizomes" : "Cible : digestion complète du gazon"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Activité des vers de terre</span>
          <strong class="calc-kpi-val ${r.wormsTone === "danger" ? "is-danger" : ""}" style="font-size:1.02rem;">${escapeHtml(r.wormsState)}</strong>
          <small>${r.wormCount} vers actifs sur la coupe</small>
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
