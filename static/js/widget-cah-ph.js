import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-cah-ph"]');

if (host) {
  const EXERCISE_ID = "atelier-cah-ph";
  const STYLE_ID = "widget-cah-ph-styles";

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .cah-layout {
        display: flex;
        flex-direction: column;
        gap: 1.05rem;
        margin: 1rem 0;
      }
      .cah-stage {
        border-radius: var(--radius-md, 12px);
        border: 1px solid var(--rule-strong);
        background: var(--paper);
        overflow: hidden;
        position: relative;
      }
      .cah-stage svg {
        display: block;
        width: 100%;
        height: auto;
      }
      .cah-panel {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }
      .cah-card {
        padding: 1rem 1.15rem;
        border-radius: var(--radius-md, 12px);
        background: var(--paper);
        border: 1px solid var(--rule);
      }
      .cah-card h4 {
        margin: 0 0 0.75rem;
        font-size: 1.02rem;
        color: var(--ink);
      }
      .cah-toggle-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        margin: 0.25rem 0 1rem;
        padding: 0.75rem 0.95rem;
        border-radius: var(--radius-md, 12px);
        background: var(--paper-warm);
        border: 1px solid var(--rule);
      }
      .cah-toggle-label {
        display: inline-flex;
        align-items: center;
        gap: 0.6rem;
        cursor: pointer;
        font-size: 0.94rem;
        font-weight: 600;
        color: var(--ink);
        user-select: none;
      }
      .cah-toggle-label input[type="checkbox"] {
        width: 1.15rem;
        height: 1.15rem;
        accent-color: var(--forest);
        cursor: pointer;
      }
      .cah-meter-list {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.8rem 1.2rem;
      }
      @media (max-width: 560px) {
        .cah-meter-list {
          grid-template-columns: 1fr;
        }
      }
      .cah-meter-head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 0.5rem;
        font-size: 0.88rem;
        margin-bottom: 0.22rem;
      }
      .cah-meter-name {
        font-weight: 700;
        color: var(--ink);
      }
      .cah-meter-status {
        font-size: 0.8rem;
        font-weight: 700;
      }
      .cah-meter-status.is-ok { color: var(--forest); }
      .cah-meter-status.is-mid { color: var(--ochre); }
      .cah-meter-status.is-low { color: var(--terracotta); }
      .cah-meter-track {
        height: 9px;
        border-radius: 999px;
        background: var(--paper-warm);
        border: 1px solid var(--rule);
        overflow: hidden;
      }
      .cah-meter-fill {
        height: 100%;
        border-radius: 999px;
        transition: width 0.24s ease, background-color 0.24s ease;
      }
      .cah-meter-fill.is-ok { background: var(--forest); }
      .cah-meter-fill.is-mid { background: var(--ochre); }
      .cah-meter-fill.is-low { background: var(--terracotta); }
      .cah-alert {
        margin-top: 0.8rem;
        padding: 0.65rem 0.85rem;
        border-radius: var(--radius-sm, 6px);
        font-size: 0.88rem;
        line-height: 1.45;
        background: var(--terracotta-tint);
        border: 1px solid var(--terracotta);
        color: var(--ink);
      }
      .cah-alert.is-ok {
        background: var(--forest-tint);
        border-color: var(--forest-border);
      }
      .cah-alert.is-mid {
        background: var(--ochre-tint);
        border-color: var(--ochre);
      }
      .cah-missions {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 0.65rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .cah-mission {
        display: flex;
        align-items: flex-start;
        gap: 0.6rem;
        padding: 0.65rem 0.8rem;
        border-radius: var(--radius-sm, 6px);
        border: 1px solid var(--rule);
        background: var(--card);
        font-size: 0.9rem;
        transition: border-color 0.2s ease, background-color 0.2s ease;
      }
      .cah-mission.is-done {
        background: var(--forest-tint);
        border-color: var(--forest-border);
      }
      .cah-mission-icon {
        flex-shrink: 0;
        width: 1.35rem;
        height: 1.35rem;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.78rem;
        font-weight: 800;
        margin-top: 0.08rem;
        border: 1.5px solid var(--rule-strong);
        color: var(--ink-soft);
        background: var(--paper);
      }
      .cah-mission.is-done .cah-mission-icon {
        background: var(--forest-solid);
        border-color: var(--forest-solid);
        color: #fff;
      }
      .cah-mission-body strong {
        display: block;
        color: var(--ink);
        font-size: 0.92rem;
      }
      .cah-mission-body small {
        display: block;
        color: var(--ink-soft);
        font-size: 0.82rem;
        margin-top: 0.12rem;
      }
      .cah-lab-result {
        margin-top: 1rem;
        padding: 0.95rem 1.1rem;
        border-radius: var(--radius-md, 12px);
        border: 1px solid var(--forest-border);
        background: var(--forest-tint);
        color: var(--ink);
        font-size: 0.94rem;
        line-height: 1.5;
      }
      .cah-lab-result.is-warn {
        border-color: var(--terracotta);
        background: var(--terracotta-tint);
      }
      .cah-lab-result.is-mid {
        border-color: var(--ochre);
        background: var(--ochre-tint);
      }
      @keyframes cahRainFall {
        0% { transform: translateY(-18px); opacity: 0; }
        25% { opacity: 0.9; }
        100% { transform: translateY(215px); opacity: 0; }
      }
      @keyframes cahWashDown {
        0% { transform: translateY(0); }
        100% { transform: translateY(84px); }
      }
      @keyframes cahRootPull {
        0% { transform: translateY(0) scale(1); }
        100% { transform: translateY(-44px) scale(0.92); }
      }
      .cah-raindrop {
        animation: cahRainFall 0.85s linear infinite;
      }
      .cah-no3-leach {
        animation: cahWashDown 1.25s ease-in forwards;
      }
      .cah-no3-trap {
        animation: cahRootPull 1.15s ease-out forwards;
      }
    `;
    document.head.appendChild(style);
  }

  const PRESETS = [
    { id: "calcaire", label: "Sol calcaire (pH 8,0 · 2 % humus)", ph: 8.0, humus: 2.0, coverCrop: false },
    { id: "acide", label: "Sol acide pauvre (pH 5,0 · 2 % humus)", ph: 5.0, humus: 2.0, coverCrop: false },
    { id: "nu-hiver", label: "Sol nu d'hiver (pH 6,7 · 3,5 % humus)", ph: 6.7, humus: 3.5, coverCrop: false },
  ];

  const CATION_SLOTS = [
    { x: 112, y: 158, label: "Ca²⁺", tone: "forest" },
    { x: 184, y: 146, label: "K⁺", tone: "ochre" },
    { x: 266, y: 150, label: "Mg²⁺", tone: "forest" },
    { x: 342, y: 162, label: "NH₄⁺", tone: "ochre" },
    { x: 100, y: 230, label: "K⁺", tone: "ochre" },
    { x: 166, y: 244, label: "Ca²⁺", tone: "forest" },
    { x: 254, y: 246, label: "NH₄⁺", tone: "ochre" },
    { x: 332, y: 234, label: "Mg²⁺", tone: "forest" },
    { x: 138, y: 130, label: "Mg²⁺", tone: "forest" },
    { x: 224, y: 126, label: "Ca²⁺", tone: "forest" },
    { x: 306, y: 132, label: "K⁺", tone: "ochre" },
    { x: 210, y: 262, label: "K⁺", tone: "ochre" },
    { x: 294, y: 258, label: "Ca²⁺", tone: "forest" },
    { x: 368, y: 196, label: "NH₄⁺", tone: "ochre" },
  ];

  const NITRATE_POSITIONS = [
    { x: 64, y: 142 },
    { x: 404, y: 148 },
    { x: 74, y: 204 },
    { x: 408, y: 214 },
  ];

  let state = {
    ph: 7.9,
    humus: 2.5,
    coverCrop: false,
    raining: false,
    lastShower: null, // null | "leached" | "trapped"
    showerNonce: 0,
    missions: {
      trapNitrates: false,
      unlockIron: false,
      fertilePantry: false,
    },
  };

  let done = isExerciseCompletedLocal(EXERCISE_ID);
  if (done) {
    state.missions = { trapNitrates: true, unlockIron: true, fertilePantry: true };
  }
  let rainTimer = null;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function computeNutrients(ph, humus) {
    const humusBonus = (humus - 2) * 1.8;

    // Azote (N): microbial activity optimal 6.0-7.5, boosted slightly by humus
    let n = 94;
    if (ph < 6.0) n -= (6.0 - ph) * 32;
    else if (ph > 7.5) n -= (ph - 7.5) * 24;
    n = Math.round(clamp(n + humusBonus * 0.6, 20, 100));

    // Phosphore (P): sweet spot 6.2-7.2, strong Al³⁺/Fe³⁺ fixation below 5.5, Ca²⁺ precipitation above 7.4
    let p = 96;
    if (ph < 6.2) {
      const below62 = 6.2 - ph;
      const sharp = ph < 5.5 ? (5.5 - ph) * 60 : 0;
      p -= below62 * 30 + sharp;
    } else if (ph > 7.2) {
      p -= (ph - 7.2) * 46;
    }
    p = Math.round(clamp(p + humusBonus * 0.35, 12, 100));

    // Potassium (K): high 6.0-7.8, declines in strongly acid soil (H⁺/Al³⁺ competition), helped by CAH humus retention
    let k = 90;
    if (ph < 6.0) k -= (6.0 - ph) * 34;
    else if (ph > 8.0) k -= (ph - 8.0) * 18;
    k = Math.round(clamp(k + (humus - 3) * 2.2, 24, 100));

    // Fer (Fe): high in acid/neutral soil, drops sharply above pH 7.5-7.6 -> chlorosis; humus chelates Fe modestly
    let fe = 92;
    if (ph > 7.0) {
      const mild = Math.min(0.6, ph - 7.0) * 34;
      const sharp = ph > 7.6 ? (ph - 7.6) * 115 : 0;
      fe -= mild + sharp;
    }
    const chelation = humus >= 4 ? (humus - 3.5) * 3.0 : 0;
    fe = Math.round(clamp(fe + chelation, 10, 100));

    return { n, p, k, fe };
  }

  function computeCecPhFactor(ph) {
    // La CEC variable de l'humus croît progressivement avec le pH (déprotonation des groupements -COOH dès pH 4,5–6,5 puis phénoliques -OH jusqu'à pH 8+).
    if (ph < 6.5) {
      return clamp(0.56 + ((ph - 4.5) / 2.0) * 0.34, 0.56, 0.9);
    }
    return clamp(0.9 + ((ph - 6.5) / 1.5) * 0.1, 0.9, 1.0);
  }

  function computeEffectiveCec(ph, humus) {
    return Math.round(clamp((18 + humus * 11) * computeCecPhFactor(ph), 18, 100));
  }

  function statusClass(val) {
    if (val >= 72) return "is-ok";
    if (val >= 48) return "is-mid";
    return "is-low";
  }

  function statusLabel(val) {
    if (val >= 72) return `${val} % · Optimal`;
    if (val >= 48) return `${val} % · Freiné`;
    return `${val} % · Bloqué !`;
  }

  function phDiagnosis(ph) {
    if (ph < 5.5) {
      return {
        label: "Sol très acide",
        cls: "is-warn",
        note: "Sous pH 5,5, les ions H⁺ protonent l'humus (réduisant sa CEC variable) tandis que l'aluminium toxique Al³⁺ se solubilise et sature les sites restants du CAH à la place de Ca²⁺, Mg²⁺ et K⁺ ; le phosphore (P) se bloque sur le fer et l'aluminium, et la vie bactérienne ralentit. Apportez du compost mûr et un amendement calcaire terrestre doux (calcaire broyé CaCO₃ ou dolomie si carence en Mg).",
      };
    }
    if (ph < 6.2) {
      return {
        label: "Légèrement acide",
        cls: "is-mid",
        note: "Correct pour pommes de terre et courges, mais un peu juste pour choux, Amaryllidacées (Allioïdées : oignons, poireaux, ail) et légumineuses. Un apport de compost mûr relève modestement un sol légèrement acide tandis que l'humus amortit les variations brutales de pH.",
      };
    }
    if (ph <= 7.2) {
      return {
        label: "Zone idéale (6,2–7,2)",
        cls: "is-ok",
        note: "Zone d'équilibre optimale : azote, phosphore, potassium et oligo-éléments (dont le fer) restent tous assimilables en même temps, et le CAH est stable.",
      };
    }
    if (ph <= 7.6) {
      return {
        label: "Légèrement calcaire",
        cls: "is-mid",
        note: "Le calcium stabilise bien le CAH, mais le fer et le phosphore commencent à devenir moins disponibles. Misez sur un humus abondant (≥ 5 %) pour chélater le fer.",
      };
    }
    return {
      label: "Calcaire alcalin · Risque chlorose",
      cls: "is-warn",
      note: "Au-dessus de pH 7,6 en sol calcaire, la solubilité du fer (Fe) chute sous le seuil assimilable et les bicarbonates (HCO₃⁻) bloquent son absorption racinaire : les jeunes feuilles jaunissent entre les nervures (chlorose ferrique). N'apportez jamais de chaux ni de cendre ; en sol très calcaire tamponné par CaCO₃, on ne fait pas chuter le pH durablement — on enrichit en humus chélateur (compost de feuilles, BRF) et on choisit des variétés ou porte-greffes tolérants !",
    };
  }

  function checkMissions(nuts) {
    let newlyCompleted = false;
    if (state.lastShower === "trapped") {
      state.missions.trapNitrates = true;
    }
    // Mission 2 : agir sur un sol calcaire (pH >= 7,5) par la chélation humique (>= 6 % d'humus) ou lever une chlorose ferrique (Fe >= 60 % à pH <= 7,5 après départ à 7,9)
    if (state.ph >= 7.5 && state.humus >= 6 && nuts.fe >= 48) {
      state.missions.unlockIron = true;
    } else if (state.ph > 7.2 && state.ph <= 7.5 && state.humus >= 5 && nuts.fe >= 68) {
      state.missions.unlockIron = true;
    }
    if (state.humus >= 5 && state.ph >= 6.2 && state.ph <= 7.2 && nuts.p >= 72 && nuts.fe >= 72) {
      state.missions.fertilePantry = true;
    }

    const count = Object.values(state.missions).filter(Boolean).length;
    if (count === 3 && !done) {
      done = true;
      newlyCompleted = true;
      recordExerciseComplete(EXERCISE_ID, { missions: 3 });
    }
    return { count, newlyCompleted };
  }

  function renderSvg() {
    const phFactor = computeCecPhFactor(state.ph);
    const rawCationCount = clamp(Math.round((2 + state.humus * 1.5) * phFactor), 3, CATION_SLOTS.length);
    const isAcid = state.ph < 5.5;
    const acidSlotCount = isAcid ? Math.min(Math.max(2, Math.round((5.5 - state.ph) * 3.5)), Math.max(2, rawCationCount - 1)) : 0;
    const activeCations = CATION_SLOTS.slice(0, rawCationCount).map((slot, idx) => {
      if (isAcid && idx >= rawCationCount - acidSlotCount) {
        return {
          ...slot,
          label: idx % 2 === 0 ? "Al³⁺" : "H⁺",
          tone: "acid",
        };
      }
      return slot;
    });
    const humusRatio = (state.humus - 1) / 7; // 0..1
    const humusRx = (42 + humusRatio * 24).toFixed(1);
    const humusRy = (26 + humusRatio * 14).toFixed(1);
    const soilOpacity = (0.08 + humusRatio * 0.22).toFixed(2);
    const isLeaching = state.lastShower === "leached";
    const isTrapped = state.lastShower === "trapped";

    const rainDropsSvg = state.raining
      ? Array.from({ length: 14 }, (_, i) => {
          const rx = 28 + i * 32;
          const delay = ((i * 0.13) % 0.78).toFixed(2);
          return `<line class="cah-raindrop" x1="${rx}" y1="12" x2="${rx - 6}" y2="28" stroke="#4B86B4" stroke-width="2.2" stroke-linecap="round" style="animation-delay:${delay}s"/>`;
        }).join("")
      : "";

    const coverCropSvg = state.coverCrop
      ? `
        <!-- Engrais vert : feuillage de surface -->
        <g aria-label="Couvert d'engrais vert">
          ${[48, 92, 138, 186, 236, 286, 336, 384, 428]
            .map(
              (x, idx) => `
              <path d="M ${x} 62 Q ${x - 10} 42 ${x - 16} 34 Q ${x - 4} 40 ${x} 52 Q ${x + 5} 36 ${x + 14} 30 Q ${x + 11} 45 ${x} 62 Z" fill="var(--forest)" opacity="${idx % 2 === 0 ? "0.95" : "0.82"}"/>
            `
            )
            .join("")}
          <!-- Racines pièges à nitrates -->
          ${[66, 130, 210, 290, 368, 408]
            .map(
              (x) => `
              <path d="M ${x} 62 C ${x - 6} 98, ${x + 8} 128, ${x - 4} 174 M ${x} 86 L ${x - 16} 112 M ${x + 2} 108 L ${x + 18} 138 M ${x - 2} 136 L ${x - 15} 162" fill="none" stroke="var(--forest)" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>
            `
            )
            .join("")}
        </g>
      `
      : `
        <text x="235" y="45" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--ink-soft)">Sol nu en surface (aucune racine active)</text>
      `;

    const cationsSvg = activeCations
      .map((c) => {
        const stroke = c.tone === "acid" ? "var(--terracotta)" : c.tone === "forest" ? "var(--forest)" : "var(--ochre)";
        const fill = c.tone === "acid" ? "var(--terracotta-tint)" : c.tone === "forest" ? "var(--forest-tint)" : "var(--ochre-tint)";
        // Attraction line toward CAH core center (235, 195)
        return `
          <line x1="${c.x}" y1="${c.y}" x2="235" y2="195" stroke="${stroke}" stroke-width="1.15" stroke-dasharray="3 3" opacity="0.55"/>
          <rect x="${c.x - 22}" y="${c.y - 11}" width="44" height="22" rx="11" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
          <text x="${c.x}" y="${c.y + 4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">${c.label}</text>
        `;
      })
      .join("");

    const nitratesSvg = NITRATE_POSITIONS.map((p, idx) => {
      const animClass = state.raining
        ? state.coverCrop
          ? "cah-no3-trap"
          : "cah-no3-leach"
        : "";
      const yOffset = !state.raining && isLeaching ? 78 : !state.raining && isTrapped ? -42 : 0;
      const strokeColor = isTrapped ? "var(--forest)" : "var(--terracotta)";
      const fillColor = isTrapped ? "var(--forest-tint)" : "var(--terracotta-tint)";
      const arrowSvg =
        isLeaching || (state.raining && !state.coverCrop)
          ? `<path d="M ${p.x} ${p.y + 14} L ${p.x} ${p.y + 38} M ${p.x - 5} ${p.y + 32} L ${p.x} ${p.y + 39} L ${p.x + 5} ${p.y + 32}" fill="none" stroke="var(--terracotta)" stroke-width="1.8" stroke-linecap="round"/>`
          : isTrapped || (state.raining && state.coverCrop)
          ? `<path d="M ${p.x} ${p.y - 14} L ${p.x} ${p.y - 36} M ${p.x - 5} ${p.y - 30} L ${p.x} ${p.y - 37} L ${p.x + 5} ${p.y - 30}" fill="none" stroke="var(--forest)" stroke-width="1.8" stroke-linecap="round"/>`
          : `<text x="${p.x + (p.x < 235 ? 30 : -30)}" y="${p.y + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--terracotta)">⇄</text>`;

      return `
        <g class="${animClass}" style="animation-delay:${(idx * 0.08).toFixed(2)}s" transform="translate(0 ${yOffset})">
          ${arrowSvg}
          <rect x="${p.x - 24}" y="${p.y - 11}" width="48" height="22" rx="11" fill="${fillColor}" stroke="${strokeColor}" stroke-width="1.6"/>
          <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">NO₃⁻</text>
        </g>
      `;
    }).join("");

    const waterTableFill = isLeaching ? "var(--terracotta-tint)" : "var(--forest-tint)";
    const waterTableStroke = isLeaching ? "var(--terracotta)" : "var(--forest-border)";
    const waterTableText = isLeaching
      ? "⚠ Lessivage ! Les nitrates (NO₃⁻) filent vers la nappe phréatique"
      : isTrapped
      ? "✓ Nappe protégée : les racines de l'engrais vert ont capté NO₃⁻ !"
      : "Nappe phréatique • Les ions NO₃⁻ (négatifs) sont repoussés par le CAH (−)";

    return `
      <svg viewBox="0 0 470 336" role="img" aria-label="Schéma interactif du Complexe Argilo-Humique : pH ${state.ph.toFixed(1)}, humus ${state.humus} %, ${state.coverCrop ? "avec" : "sans"} engrais vert">
        <!-- Ciel -->
        <rect x="0" y="0" width="470" height="62" fill="var(--paper-warm)"/>
        ${rainDropsSvg}

        <!-- Horizon de sol (teinte plus riche quand humus augmente) -->
        <rect x="0" y="62" width="470" height="224" fill="var(--paper)"/>
        <rect x="0" y="62" width="470" height="224" fill="#5D422B" opacity="${soilOpacity}"/>
        <line x1="0" y1="62" x2="470" y2="62" stroke="var(--rule-strong)" stroke-width="2"/>

        ${coverCropSvg}

        <!-- Cations retenus autour du CAH -->
        ${cationsSvg}

        <!-- Complexe Argilo-Humique central -->
        <g>
          <!-- Feuillets d'Argile(-) -->
          <rect x="132" y="176" width="76" height="12" rx="4" fill="#B6774E" stroke="#7A4929" stroke-width="1.5"/>
          <rect x="138" y="191" width="76" height="12" rx="4" fill="#A5663E" stroke="#7A4929" stroke-width="1.5"/>
          <rect x="132" y="206" width="76" height="12" rx="4" fill="#B6774E" stroke="#7A4929" stroke-width="1.5"/>
          <text x="170" y="170" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">Argile⁻</text>

          <!-- Pont calcique Ca²⁺ (ou oxydes Fe/Al en sol très acide) -->
          <line x1="208" y1="196" x2="262" y2="196" stroke="${isAcid ? "var(--terracotta)" : "var(--forest)"}" stroke-width="2.6"/>
          <circle cx="235" cy="196" r="17" fill="${isAcid ? "var(--terracotta)" : "var(--forest-solid)"}" stroke="var(--paper)" stroke-width="2"/>
          <text x="235" y="200" text-anchor="middle" font-size="10.2" font-weight="800" fill="#fff">${isAcid ? "Fe/Al" : "Ca²⁺"}</text>

          <!-- Colloïde Humus(-) dont la taille croît avec le % d'humus -->
          <ellipse cx="305" cy="196" rx="${humusRx}" ry="${humusRy}" fill="#5A3F2B" stroke="#3B2719" stroke-width="1.8" opacity="0.92"/>
          <text x="305" y="193" text-anchor="middle" font-size="11" font-weight="800" fill="#FAF7F0">Humus⁻</text>
          <text x="305" y="207" text-anchor="middle" font-size="9.5" font-weight="600" fill="#EFE4D0">${state.humus.toFixed(1).replace(".", ",")} %</text>

          <!-- Étiquette de formule du CAH -->
          <rect x="122" y="88" width="226" height="24" rx="12" fill="var(--card)" stroke="var(--rule-strong)" stroke-width="1.2"/>
          <text x="235" y="104" text-anchor="middle" font-size="10.8" font-weight="800" fill="var(--ink)">${isAcid ? "Argile⁻ — Fe/Al — Humus⁻ (acide)" : "Argile⁻ — Ca²⁺ — Humus⁻"}</text>
        </g>

        <!-- Anions NO₃⁻ repoussés -->
        ${nitratesSvg}

        <!-- Nappe phréatique en bas -->
        <rect x="0" y="286" width="470" height="50" fill="${waterTableFill}"/>
        <line x1="0" y1="286" x2="470" y2="286" stroke="${waterTableStroke}" stroke-width="2" stroke-dasharray="6 4"/>
        <text x="235" y="316" text-anchor="middle" font-size="11.2" font-weight="700" fill="var(--ink)">${escapeHtml(waterTableText)}</text>
      </svg>
    `;
  }

  function mountShell() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier interactif • Chapitre 1.1</p>
          <h3>Laboratoire du Complexe Argilo-Humique (CAH) &amp; du pH</h3>
        </div>
        <span class="lab-badge" data-cah-badge aria-live="polite"></span>
      </div>

      <div class="bocal-presets" role="group" aria-label="Sols de départ à tester">
        ${PRESETS.map(
          (p) =>
            `<button type="button" class="preset-btn" data-cah-preset="${p.id}">${escapeHtml(p.label)}</button>`
        ).join("")}
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>pH du sol : <strong data-cah-ph-val></strong></span>
          <input type="range" min="4.5" max="8.5" step="0.1" value="${state.ph}" data-cah-ph aria-label="pH du sol de 4,5 à 8,5" />
        </label>

        <label class="lab-field">
          <span>Matière organique / humus du sol : <strong data-cah-humus-val></strong></span>
          <input type="range" min="1" max="8" step="0.5" value="${state.humus}" data-cah-humus aria-label="Taux de matière organique et d'humus en pourcentage" />
        </label>
      </div>

      <div class="cah-toggle-row">
        <label class="cah-toggle-label">
          <input type="checkbox" data-cah-cover ${state.coverCrop ? "checked" : ""} />
          <span>Couvert d'engrais vert (piège à nitrates)</span>
        </label>
        <button type="button" class="btn btn-primary" data-cah-rain>
          🌧 Simuler une averse d'hiver
        </button>
      </div>

      <div class="cah-layout">
        <div class="cah-stage" data-cah-svg></div>

        <div class="cah-panel">
          <div class="cah-card">
            <h4>Disponibilité des nutriments selon le pH</h4>
            <div class="cah-meter-list" data-cah-meters></div>
            <div data-cah-ph-alert></div>
          </div>

          <div class="cah-card">
            <h4>Missions pratiques (<span data-cah-mission-count>0</span>/3)</h4>
            <ul class="cah-missions" data-cah-missions></ul>
          </div>
        </div>
      </div>

      <div class="calc-kpi-grid" data-cah-kpis></div>
      <div class="lab-result cah-lab-result" data-cah-result role="status" aria-live="polite"></div>
    `;

    const phInput = host.querySelector("[data-cah-ph]");
    const humusInput = host.querySelector("[data-cah-humus]");
    const coverInput = host.querySelector("[data-cah-cover]");
    const rainBtn = host.querySelector("[data-cah-rain]");

    phInput.addEventListener("input", () => {
      state.ph = Number(phInput.value);
      update();
    });

    humusInput.addEventListener("input", () => {
      state.humus = Number(humusInput.value);
      update();
    });

    coverInput.addEventListener("change", () => {
      state.coverCrop = coverInput.checked;
      state.lastShower = null;
      update();
    });

    rainBtn.addEventListener("click", () => {
      if (rainTimer) clearTimeout(rainTimer);
      state.raining = true;
      state.showerNonce += 1;
      state.lastShower = state.coverCrop ? "trapped" : "leached";
      update();
      rainTimer = setTimeout(() => {
        state.raining = false;
        update();
      }, 2200);
    });

    host.querySelectorAll("[data-cah-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = PRESETS.find((p) => p.id === btn.dataset.cahPreset);
        if (!preset) return;
        state.ph = preset.ph;
        state.humus = preset.humus;
        state.coverCrop = preset.coverCrop;
        state.lastShower = null;
        phInput.value = String(state.ph);
        humusInput.value = String(state.humus);
        coverInput.checked = state.coverCrop;
        update();
      });
    });
  }

  function update() {
    const nuts = computeNutrients(state.ph, state.humus);
    const { count } = checkMissions(nuts);
    const diag = phDiagnosis(state.ph);
    const cecScore = computeEffectiveCec(state.ph, state.humus);

    // Header badge
    const badge = host.querySelector("[data-cah-badge]");
    badge.className = `lab-badge ${done ? "is-done" : ""}`;
    badge.textContent = done ? "✓ Atelier validé" : `Missions : ${count} / 3`;

    // Presets active state
    host.querySelectorAll("[data-cah-preset]").forEach((btn) => {
      const p = PRESETS.find((item) => item.id === btn.dataset.cahPreset);
      const active =
        p &&
        Math.abs(state.ph - p.ph) < 0.05 &&
        Math.abs(state.humus - p.humus) < 0.1 &&
        state.coverCrop === p.coverCrop;
      btn.classList.toggle("is-active", Boolean(active));
    });

    // Control value labels
    host.querySelector("[data-cah-ph-val]").textContent = `${state.ph.toFixed(1).replace(".", ",")} (${diag.label})`;
    host.querySelector("[data-cah-humus-val]").textContent = `${state.humus.toFixed(1).replace(".", ",")} %`;

    // Rain button label
    const rainBtn = host.querySelector("[data-cah-rain]");
    rainBtn.textContent = state.raining ? "🌧 Averse en cours…" : "🌧 Simuler une averse d'hiver";

    // SVG
    host.querySelector("[data-cah-svg]").innerHTML = renderSvg();

    // Nutrient meters
    const metersData = [
      { name: "Azote (N)", val: nuts.n },
      { name: "Phosphore (P)", val: nuts.p },
      { name: "Potassium (K)", val: nuts.k },
      { name: "Fer (Fe)", val: nuts.fe },
    ];
    host.querySelector("[data-cah-meters]").innerHTML = metersData
      .map((m) => {
        const cls = statusClass(m.val);
        return `
          <div>
            <div class="cah-meter-head">
              <span class="cah-meter-name">${escapeHtml(m.name)}</span>
              <span class="cah-meter-status ${cls}">${escapeHtml(statusLabel(m.val))}</span>
            </div>
            <div class="cah-meter-track">
              <div class="cah-meter-fill ${cls}" style="width:${m.val}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    // pH specific warning synced directly with actual nutrient gauges (nuts.fe, nuts.p)
    const alertBox = host.querySelector("[data-cah-ph-alert]");
    if (nuts.fe < 48) {
      const extraP =
        nuts.p < 48
          ? ` Le phosphore est lui aussi bloqué (P à ${nuts.p} %) par précipitation en phosphates de calcium peu solubles.`
          : "";
      alertBox.innerHTML = `<div class="cah-alert"><strong>⚠ Alerte chlorose ferrique (Fer à ${nuts.fe} %) :</strong> au-dessus de pH 7,6 en sol calcaire, la solubilité du fer (Fe) devient trop faible et les bicarbonates (HCO₃⁻) bloquent son absorption.${extraP} Montez l'humus chélateur (≥ 6 %) et privilégiez un pH proche de 6,2–7,2 lorsque le sol n'est pas fortement calcaire.</div>`;
    } else if (state.ph > 7.6 && nuts.fe < 72) {
      alertBox.innerHTML = `<div class="cah-alert is-mid"><strong>⚠ Fer freiné en sol calcaire (${nuts.fe} %) :</strong> l'humus élevé chélate partiellement le fer et limite la chlorose aiguë, mais le pH alcalin reste contraignant pour les plantes acidophiles.</div>`;
    } else if (nuts.p < 48) {
      alertBox.innerHTML = `<div class="cah-alert"><strong>⚠ Blocage du phosphore (P à ${nuts.p} %) :</strong> ${
        state.ph < 5.5
          ? "en sol très acide (pH < 5,5), H⁺ et Al³⁺ saturent le CAH tandis que les ions et oxydes de fer (Fe) et d'aluminium (Al) immobilisent le phosphore."
          : "en sol très alcalin, le calcium précipite le phosphore en phosphates peu solubles."
      }</div>`;
    } else if (state.ph >= 6.2 && state.ph <= 7.2 && nuts.p >= 72 && nuts.fe >= 72) {
      alertBox.innerHTML = `<div class="cah-alert is-ok"><strong>✓ Fenêtre optimale (pH 6,2–7,2) :</strong> tous les éléments majeurs et le fer sont disponibles simultanément.</div>`;
    } else {
      alertBox.innerHTML = `<div class="cah-alert is-mid"><strong>Zone intermédiaire :</strong> la disponibilité reste correcte, mais se rapprocher de pH 6,2–7,2 avec un bon taux d'humus sécurise le fer, le phosphore et la CEC.</div>`;
    }

    // Missions list
    host.querySelector("[data-cah-mission-count]").textContent = String(count);
    const missionDefs = [
      {
        done: state.missions.trapNitrates,
        title: "1. Piéger les nitrates sous une pluie d'hiver",
        hint: "Activez le couvert d'engrais vert puis lancez l'averse d'hiver.",
      },
      {
        done: state.missions.unlockIron,
        title: "2. Limiter la chlorose en sol calcaire (pH ≥ 7,5)",
        hint: "En sol calcaire (pH ≥ 7,5), montez l'humus chélateur à ≥ 6 % pour remonter le Fer ≥ 48 % (ou ramenez vers pH 7,3–7,5 avec ≥ 5 % d'humus).",
      },
      {
        done: state.missions.fertilePantry,
        title: "3. Construire un garde-manger fertile",
        hint: "Atteignez ≥ 5 % d'humus et un pH dans la zone idéale (6,2–7,2) avec P et Fe optimaux (≥ 72 %).",
      },
    ];
    host.querySelector("[data-cah-missions]").innerHTML = missionDefs
      .map(
        (m) => `
          <li class="cah-mission ${m.done ? "is-done" : ""}">
            <span class="cah-mission-icon" aria-hidden="true">${m.done ? "✓" : "•"}</span>
            <div class="cah-mission-body">
              <strong>${escapeHtml(m.title)}</strong>
              <small>${escapeHtml(m.hint)}</small>
            </div>
          </li>
        `
      )
      .join("");

    // KPIs
    host.querySelector("[data-cah-kpis]").innerHTML = `
      <div class="calc-kpi">
        <span class="calc-kpi-label">Capacité du garde-manger (CEC effective)</span>
        <strong class="calc-kpi-val">${cecScore} / 100</strong>
        <small>${
          state.ph < 5.5
            ? "Sol très acide : H⁺ réduit la CEC variable de l'humus et Al³⁺ sature les sites"
            : state.ph < 6.2
            ? "Sol légèrement acide : CEC variable de l'humus un peu réduite"
            : state.humus >= 5
            ? "CAH riche : retient fortement Ca²⁺, K⁺, Mg²⁺, NH₄⁺"
            : "Humus modéré : augmentez le compost mûr"
        }</small>
      </div>
      <div class="calc-kpi">
        <span class="calc-kpi-label">Disponibilité du Fer (Fe)</span>
        <strong class="calc-kpi-val ${nuts.fe < 48 ? "is-danger" : ""}">${nuts.fe} %</strong>
        <small>${
          nuts.fe < 48
            ? "Risque élevé de chlorose sur jeunes feuilles"
            : nuts.fe < 72
            ? "Disponibilité freinée par le pH alcalin"
            : "Assimilation fluide par les racines"
        }</small>
      </div>
      <div class="calc-kpi">
        <span class="calc-kpi-label">Nitrates (NO₃⁻) sous pluie</span>
        <strong class="calc-kpi-val ${!state.coverCrop ? "is-danger" : ""}">${state.coverCrop ? "Piégés" : "Lessivés"}</strong>
        <small>${state.coverCrop ? "Captés par l'engrais vert et restitués au printemps" : "Repoussés par le CAH (−), entraînés en profondeur"}</small>
      </div>
    `;

    // Main feedback / result box
    const resEl = host.querySelector("[data-cah-result]");
    if (done && count === 3) {
      resEl.className = "lab-result cah-lab-result";
      resEl.innerHTML = `<strong>✓ Bravo ! Les 3 missions du laboratoire CAH &amp; pH sont réussies.</strong> Vous maîtrisez le rôle du CAH (piège à cations Ca²⁺, K⁺, Mg²⁺, NH₄⁺), la protection hivernale contre le lessivage de NO₃⁻, la chélation humique en sol calcaire et la fenêtre de pH 6,2–7,2.`;
    } else if (state.lastShower === "leached") {
      resEl.className = "lab-result cah-lab-result is-warn";
      resEl.innerHTML = `<strong>Observation de l'averse :</strong> sur sol nu, les anions <strong>NO₃⁻</strong> (chargés négativement comme le CAH) sont repoussés et lessivés vers la nappe phréatique ! Activez le couvert d'engrais vert et relancez l'averse pour voir les racines les piéger.`;
    } else if (state.lastShower === "trapped") {
      resEl.className = "lab-result cah-lab-result";
      resEl.innerHTML = `<strong>Bien joué !</strong> Le couvert d'engrais vert a pompé les ions <strong>NO₃⁻</strong> avant qu'ils ne quittent la zone racinaire. À sa destruction au printemps, cet azote organique nourrira vos légumes sans polluer la nappe.`;
    } else {
      resEl.className = `lab-result cah-lab-result ${diag.cls === "is-ok" ? "" : diag.cls}`;
      resEl.innerHTML = `<strong>Diagnostic du sol :</strong> ${escapeHtml(diag.note)}`;
    }
  }

  mountShell();
  update();
}
