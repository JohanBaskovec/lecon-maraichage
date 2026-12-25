import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-bacs-profondeur"]');

if (host) {
  const EXERCISE_ID = "atelier-bacs-profondeur";
  const BALCONY_LIMIT_KG_M2 = 350;

  const CROPS = [
    { id: "radis", name: "Radis", minDepth: 15, emoji: "🔴", type: "bulb" },
    { id: "laitue", name: "Laitue", minDepth: 20, emoji: "🥬", type: "rosette" },
    { id: "basilic", name: "Basilic", minDepth: 20, emoji: "🌿", type: "herb" },
    { id: "fraisier", name: "Fraisier", minDepth: 20, emoji: "🍓", type: "berry" },
    { id: "haricot", name: "Haricot nain", minDepth: 25, emoji: "🫘", type: "bush" },
    { id: "carotte", name: "Carotte longue", minDepth: 35, emoji: "🥕", type: "taproot" },
    { id: "tomate", name: "Tomate cerise", minDepth: 35, emoji: "🍅", type: "tall" },
    { id: "courgette", name: "Courgette", minDepth: 40, emoji: "🥒", type: "wide" },
  ];

  const state = {
    lengthCm: 120,
    widthCm: 60,
    depthCm: 25,
    onBalcony: true,
    selected: ["radis", "laitue", "carotte"],
  };

  let challenge1Done = false;
  let challenge2Done = false;
  let validateMsg = null; // { ok: boolean, text: string } | null
  let completed = isExerciseCompletedLocal(EXERCISE_ID);

  function computeMetrics() {
    const areaM2 = (state.lengthCm / 100) * (state.widthCm / 100);
    const volumeL = Math.round((state.lengthCm * state.widthCm * state.depthCm) / 1000);
    // Wet enriched potting mix + compost ≈ 0.85 kg/L + wooden box & drainage layer ≈ 20 kg/m²
    const totalWeightKg = Math.round(volumeL * 0.85 + areaM2 * 20);
    const loadKgM2 = Math.round(totalWeightKg / areaM2);
    const balconyOverload = state.onBalcony && loadKgM2 > BALCONY_LIMIT_KG_M2;
    const bags40L = Math.max(1, Math.ceil(volumeL / 40));

    const selectedCrops = CROPS.filter((c) => state.selected.includes(c.id));
    const fitting = selectedCrops.filter((c) => c.minDepth <= state.depthCm);
    const blocked = selectedCrops.filter((c) => c.minDepth > state.depthCm);

    // Track 2 live mini-challenges
    if (state.onBalcony && !balconyOverload && selectedCrops.length >= 3 && blocked.length === 0) {
      challenge1Done = true;
    }
    const hasDeepCropFitting = fitting.some((c) => c.id === "tomate" || c.id === "carotte");
    if (hasDeepCropFitting && blocked.length === 0) {
      challenge2Done = true;
    }

    return {
      areaM2,
      volumeL,
      totalWeightKg,
      loadKgM2,
      balconyOverload,
      bags40L,
      selectedCrops,
      fitting,
      blocked,
    };
  }

  function renderCropFoliage(crop, cx, soilY) {
    switch (crop.id) {
      case "radis":
        return `
          <path d="M ${cx} ${soilY} Q ${cx - 12} ${soilY - 22} ${cx - 16} ${soilY - 30} Q ${cx - 6} ${soilY - 22} ${cx} ${soilY - 8} Z" fill="#4f9447" />
          <path d="M ${cx} ${soilY} Q ${cx + 12} ${soilY - 22} ${cx + 16} ${soilY - 30} Q ${cx + 6} ${soilY - 22} ${cx} ${soilY - 8} Z" fill="#4f9447" />
          <path d="M ${cx} ${soilY} Q ${cx - 4} ${soilY - 26} ${cx} ${soilY - 34} Q ${cx + 4} ${soilY - 26} ${cx} ${soilY} Z" fill="#6ab05a" />
          <circle cx="${cx}" cy="${soilY + 6}" r="7.5" fill="#d14242" />
        `;
      case "laitue":
        return `
          <path d="M ${cx} ${soilY} C ${cx - 18} ${soilY - 2} ${cx - 24} ${soilY - 20} ${cx - 12} ${soilY - 26} C ${cx - 4} ${soilY - 34} ${cx + 4} ${soilY - 34} ${cx + 12} ${soilY - 26} C ${cx + 24} ${soilY - 20} ${cx + 18} ${soilY - 2} ${cx} ${soilY} Z" fill="#63a84f" />
          <path d="M ${cx} ${soilY - 2} C ${cx - 10} ${soilY - 8} ${cx - 10} ${soilY - 20} ${cx} ${soilY - 24} C ${cx + 10} ${soilY - 20} ${cx + 10} ${soilY - 8} ${cx} ${soilY - 2} Z" fill="#92cc72" />
        `;
      case "basilic":
        return `
          <line x1="${cx}" y1="${soilY}" x2="${cx}" y2="${soilY - 32}" stroke="#3f7c3c" stroke-width="2.5" />
          <ellipse cx="${cx - 10}" cy="${soilY - 14}" rx="9" ry="5.5" transform="rotate(-20 ${cx - 10} ${soilY - 14})" fill="#3b8740" />
          <ellipse cx="${cx + 10}" cy="${soilY - 14}" rx="9" ry="5.5" transform="rotate(20 ${cx + 10} ${soilY - 14})" fill="#3b8740" />
          <ellipse cx="${cx - 8}" cy="${soilY - 26}" rx="8" ry="5" transform="rotate(-25 ${cx - 8} ${soilY - 26})" fill="#55a356" />
          <ellipse cx="${cx + 8}" cy="${soilY - 26}" rx="8" ry="5" transform="rotate(25 ${cx + 8} ${soilY - 26})" fill="#55a356" />
          <ellipse cx="${cx}" cy="${soilY - 36}" rx="6" ry="8" fill="#6bbd68" />
        `;
      case "fraisier":
        return `
          <path d="M ${cx} ${soilY} Q ${cx - 14} ${soilY - 16} ${cx - 18} ${soilY - 24}" stroke="#447e3d" stroke-width="2" fill="none" />
          <path d="M ${cx} ${soilY} Q ${cx + 14} ${soilY - 16} ${cx + 18} ${soilY - 24}" stroke="#447e3d" stroke-width="2" fill="none" />
          <path d="M ${cx} ${soilY} L ${cx} ${soilY - 28}" stroke="#447e3d" stroke-width="2" />
          <circle cx="${cx - 16}" cy="${soilY - 24}" r="6.5" fill="#3f8540" />
          <circle cx="${cx}" cy="${soilY - 30}" r="7.5" fill="#4f994d" />
          <circle cx="${cx + 16}" cy="${soilY - 24}" r="6.5" fill="#3f8540" />
          <path d="M ${cx + 10} ${soilY - 11} Q ${cx + 14} ${soilY - 3} ${cx + 10} ${soilY - 1} Q ${cx + 6} ${soilY - 3} ${cx + 10} ${soilY - 11} Z" fill="#d93b3b" />
        `;
      case "haricot":
        return `
          <line x1="${cx}" y1="${soilY}" x2="${cx}" y2="${soilY - 40}" stroke="#3e7d3b" stroke-width="2.6" />
          <path d="M ${cx} ${soilY - 16} Q ${cx - 18} ${soilY - 24} ${cx - 18} ${soilY - 34} Q ${cx - 6} ${soilY - 32} ${cx} ${soilY - 22} Z" fill="#3e8442" />
          <path d="M ${cx} ${soilY - 16} Q ${cx + 18} ${soilY - 24} ${cx + 18} ${soilY - 34} Q ${cx + 6} ${soilY - 32} ${cx} ${soilY - 22} Z" fill="#3e8442" />
          <path d="M ${cx} ${soilY - 30} Q ${cx - 12} ${soilY - 46} ${cx} ${soilY - 50} Q ${cx + 12} ${soilY - 46} ${cx} ${soilY - 30} Z" fill="#56a154" />
          <path d="M ${cx + 8} ${soilY - 22} Q ${cx + 13} ${soilY - 12} ${cx + 9} ${soilY - 5}" stroke="#83c267" stroke-width="3" fill="none" stroke-linecap="round" />
        `;
      case "carotte":
        return `
          <g stroke="#468f45" stroke-width="2" fill="none" stroke-linecap="round">
            <path d="M ${cx} ${soilY} Q ${cx - 12} ${soilY - 22} ${cx - 20} ${soilY - 38}" />
            <path d="M ${cx} ${soilY} Q ${cx - 4} ${soilY - 28} ${cx - 6} ${soilY - 46}" />
            <path d="M ${cx} ${soilY} Q ${cx + 6} ${soilY - 26} ${cx + 8} ${soilY - 45}" />
            <path d="M ${cx} ${soilY} Q ${cx + 14} ${soilY - 20} ${cx + 21} ${soilY - 36}" />
          </g>
        `;
      case "tomate":
        return `
          <line x1="${cx}" y1="${soilY}" x2="${cx}" y2="${soilY - 58}" stroke="#397236" stroke-width="3" />
          <path d="M ${cx} ${soilY - 22} Q ${cx - 18} ${soilY - 30} ${cx - 22} ${soilY - 24} Q ${cx - 12} ${soilY - 18} ${cx} ${soilY - 18} Z" fill="#397538" />
          <path d="M ${cx} ${soilY - 34} Q ${cx + 20} ${soilY - 42} ${cx + 23} ${soilY - 35} Q ${cx + 12} ${soilY - 29} ${cx} ${soilY - 30} Z" fill="#397538" />
          <path d="M ${cx} ${soilY - 46} Q ${cx - 16} ${soilY - 56} ${cx - 18} ${soilY - 48} Q ${cx - 8} ${soilY - 42} ${cx} ${soilY - 43} Z" fill="#4f9149" />
          <circle cx="${cx + 11}" cy="${soilY - 22}" r="4.8" fill="#d94032" />
          <circle cx="${cx - 10}" cy="${soilY - 36}" r="4.8" fill="#d94032" />
          <circle cx="${cx + 8}" cy="${soilY - 46}" r="4.2" fill="#e55a45" />
        `;
      case "courgette":
        return `
          <path d="M ${cx} ${soilY} C ${cx - 26} ${soilY - 8} ${cx - 32} ${soilY - 34} ${cx - 16} ${soilY - 42} C ${cx - 6} ${soilY - 40} ${cx - 2} ${soilY - 20} ${cx} ${soilY} Z" fill="#2f7038" />
          <path d="M ${cx} ${soilY} C ${cx + 26} ${soilY - 8} ${cx + 32} ${soilY - 34} ${cx + 16} ${soilY - 42} C ${cx + 6} ${soilY - 40} ${cx + 2} ${soilY - 20} ${cx} ${soilY} Z" fill="#2f7038" />
          <path d="M ${cx} ${soilY - 4} C ${cx - 14} ${soilY - 24} ${cx - 12} ${soilY - 48} ${cx} ${soilY - 54} C ${cx + 12} ${soilY - 48} ${cx + 14} ${soilY - 24} ${cx} ${soilY - 4} Z" fill="#468d4a" />
          <circle cx="${cx + 7}" cy="${soilY - 20}" r="5.5" fill="#f0b631" />
        `;
      default:
        return "";
    }
  }

  function renderCropRoots(crop, cx, soilY, soilBottomY, pxPerCm) {
    const neededPx = crop.minDepth * pxPerCm;
    const availablePx = soilBottomY - soilY;
    const isBlocked = crop.minDepth > state.depthCm;
    const rootColor = isBlocked ? "#e05a3a" : "#e8d5b3";
    const tipY = Math.min(soilBottomY - 3, soilY + neededPx);

    if (crop.id === "carotte") {
      if (!isBlocked) {
        return `
          <path d="M ${cx - 7} ${soilY + 1} L ${cx + 7} ${soilY + 1} L ${cx + 1.5} ${tipY - 8} L ${cx - 1.5} ${tipY - 8} Z" fill="#e67e22" />
          <path d="M ${cx} ${tipY - 8} L ${cx} ${tipY}" stroke="#f2b880" stroke-width="1.6" />
        `;
      }
      // Blocked carrot visibly forks / bends against the bottom of the planter!
      const floorY = soilBottomY - 4;
      return `
        <path d="M ${cx - 7} ${soilY + 1} L ${cx + 7} ${soilY + 1} L ${cx + 3} ${floorY - 6} L ${cx - 3} ${floorY - 6} Z" fill="#d95a34" />
        <path d="M ${cx - 2} ${floorY - 7} Q ${cx - 10} ${floorY} ${cx - 18} ${floorY}" stroke="#ff8261" stroke-width="3.2" fill="none" stroke-linecap="round" />
        <path d="M ${cx + 2} ${floorY - 7} Q ${cx + 10} ${floorY} ${cx + 18} ${floorY}" stroke="#ff8261" stroke-width="3.2" fill="none" stroke-linecap="round" />
      `;
    }

    if (!isBlocked) {
      return `
        <g stroke="${rootColor}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.92">
          <path d="M ${cx} ${soilY + 2} Q ${cx - 4} ${soilY + neededPx * 0.55} ${cx} ${tipY}" />
          <path d="M ${cx - 2} ${soilY + 6} Q ${cx - 14} ${soilY + neededPx * 0.5} ${cx - 16} ${tipY - 5}" />
          <path d="M ${cx + 2} ${soilY + 6} Q ${cx + 14} ${soilY + neededPx * 0.5} ${cx + 16} ${tipY - 5}" />
          <path d="M ${cx - 1} ${soilY + neededPx * 0.35} Q ${cx - 10} ${soilY + neededPx * 0.72} ${cx - 8} ${tipY - 1}" />
          <path d="M ${cx + 1} ${soilY + neededPx * 0.35} Q ${cx + 10} ${soilY + neededPx * 0.72} ${cx + 8} ${tipY - 1}" />
        </g>
      `;
    }

    // Blocked roots hitting the bottom wall and curling sideways in terracotta warning color!
    const floorY = soilBottomY - 3.5;
    const midY = soilY + availablePx * 0.58;
    return `
      <g stroke="${rootColor}" stroke-width="2.2" fill="none" stroke-linecap="round">
        <path d="M ${cx} ${soilY + 2} L ${cx} ${floorY - 3} Q ${cx + 6} ${floorY} ${cx + 18} ${floorY}" />
        <path d="M ${cx - 2} ${soilY + 5} Q ${cx - 12} ${midY} ${cx - 12} ${floorY - 2} Q ${cx - 16} ${floorY} ${cx - 24} ${floorY}" />
        <path d="M ${cx + 2} ${soilY + 5} Q ${cx + 12} ${midY} ${cx + 12} ${floorY - 2} Q ${cx + 16} ${floorY} ${cx + 24} ${floorY}" />
      </g>
      <circle cx="${cx}" cy="${floorY}" r="3.5" fill="#ff9e80" stroke="#a62e17" stroke-width="1.2" />
    `;
  }

  function renderPlanterSvg(m) {
    const soilTopY = 92;
    const pxPerCm = 3.0;
    const soilHeight = state.depthCm * pxPerCm;
    const soilBottomY = soilTopY + soilHeight;
    const boxWidth = Math.round(230 + ((state.lengthCm - 60) / 90) * 220);
    const boxCenterX = 310;
    const boxLeft = Math.round(boxCenterX - boxWidth / 2);
    const boxRight = boxLeft + boxWidth;
    const wallT = 11;

    // Depth ruler ticks on left
    const rulerTicks = [0, 15, 25, 35, 50]
      .map((cm) => {
        const y = soilTopY + cm * pxPerCm;
        const active = cm === state.depthCm;
        return `
          <line x1="50" y1="${y}" x2="58" y2="${y}" stroke="${active ? "var(--forest)" : "var(--rule-strong)"}" stroke-width="${active ? 2 : 1}" />
          <text x="46" y="${y + 3.5}" text-anchor="end" font-size="10" font-weight="${active ? "700" : "500"}" fill="${active ? "var(--forest)" : "var(--ink-muted)"}">${cm} cm</text>
        `;
      })
      .join("");

    // Render crops evenly across the planter width
    const count = m.selectedCrops.length;
    const innerPad = 28;
    const usableW = Math.max(40, boxWidth - innerPad * 2);
    const cropsSvg =
      count === 0
        ? `<text x="${boxCenterX}" y="${soilTopY - 26}" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--ink-muted)">Cliquez sur des légumes ci-dessous pour les planter dans votre bac</text>`
        : m.selectedCrops
            .map((crop, i) => {
              const cx = count === 1 ? boxCenterX : Math.round(boxLeft + innerPad + (usableW * i) / (count - 1));
              const isBlocked = crop.minDepth > state.depthCm;
              return `
                <g>
                  ${renderCropRoots(crop, cx, soilTopY, soilBottomY, pxPerCm)}
                  ${renderCropFoliage(crop, cx, soilTopY)}
                  <rect x="${cx - 24}" y="12" width="48" height="17" rx="8.5" fill="${isBlocked ? "var(--terracotta)" : "var(--forest)"}" />
                  <text x="${cx}" y="23.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">
                    ${isBlocked ? "✕" : "✓"} ${crop.minDepth} cm
                  </text>
                </g>
              `;
            })
            .join("");

    // Wooden plank horizontal seams
    const plankCount = Math.max(2, Math.round(soilHeight / 34));
    let plankLines = "";
    for (let p = 1; p < plankCount; p += 1) {
      const py = Math.round(soilTopY + (soilHeight * p) / plankCount);
      plankLines += `
        <line x1="${boxLeft - wallT}" y1="${py}" x2="${boxLeft}" y2="${py}" stroke="#593a21" stroke-width="1.2" />
        <line x1="${boxRight}" y1="${py}" x2="${boxRight + wallT}" y2="${py}" stroke="#593a21" stroke-width="1.2" />
      `;
    }

    // Balcony slab indicator
    const slabY = soilBottomY + 14;
    const slabColor = m.balconyOverload ? "var(--terracotta)" : "var(--rule-strong)";
    const slabText = state.onBalcony
      ? m.balconyOverload
        ? `⚠ SURCHARGE BALCON : ${m.loadKgM2} kg/m² (limite 350 kg/m²)`
        : `Balcon / terrasse : ${m.loadKgM2} kg/m² ≤ 350 kg/m² (sûr)`
      : `Posé en pleine terre / jardin (${m.loadKgM2} kg/m² — sans limite de charge)`;

    return `
      <svg viewBox="0 0 560 286" width="100%" role="img" aria-label="Coupe du bac potager de ${state.lengthCm} cm par ${state.widthCm} cm et ${state.depthCm} cm de profondeur" style="display:block;border-radius:var(--radius-md);border:1px solid var(--rule-strong);background:var(--paper);">
        <!-- Vertical depth ruler -->
        <line x1="54" y1="${soilTopY}" x2="54" y2="${soilTopY + 50 * pxPerCm}" stroke="var(--rule-strong)" stroke-width="1.2" />
        ${rulerTicks}
        <!-- Active depth bracket -->
        <line x1="58" y1="${soilBottomY}" x2="${boxLeft - wallT - 4}" y2="${soilBottomY}" stroke="var(--forest)" stroke-width="1.5" stroke-dasharray="3 3" />

        <!-- Soil cutaway body -->
        <rect x="${boxLeft}" y="${soilTopY}" width="${boxWidth}" height="${soilHeight}" fill="#5c3f28" />
        <!-- Drainage bottom strip (billes d'argile / géotextile) -->
        <rect x="${boxLeft}" y="${soilBottomY - 6}" width="${boxWidth}" height="6" fill="#7c6855" opacity="0.85" />

        <!-- Subtle soil texture dots -->
        <g fill="#3a2515" opacity="0.4">
          <circle cx="${boxLeft + 26}" cy="${soilTopY + Math.min(20, soilHeight - 10)}" r="2" />
          <circle cx="${boxCenterX - 30}" cy="${soilTopY + soilHeight * 0.55}" r="2.2" />
          <circle cx="${boxCenterX + 45}" cy="${soilTopY + soilHeight * 0.35}" r="1.8" />
          <circle cx="${boxRight - 28}" cy="${soilTopY + soilHeight * 0.72}" r="2.4" />
        </g>

        <!-- Crops (roots + foliage) -->
        ${cropsSvg}

        <!-- Wooden planter walls (left, right, bottom) -->
        <rect x="${boxLeft - wallT}" y="${soilTopY - 6}" width="${wallT}" height="${soilHeight + 18}" rx="2" fill="#9b6a42" stroke="#634024" stroke-width="1.2" />
        <rect x="${boxRight}" y="${soilTopY - 6}" width="${wallT}" height="${soilHeight + 18}" rx="2" fill="#9b6a42" stroke="#634024" stroke-width="1.2" />
        <rect x="${boxLeft - wallT}" y="${soilBottomY}" width="${boxWidth + wallT * 2}" height="12" rx="2" fill="#845733" stroke="#593a21" stroke-width="1.2" />
        ${plankLines}

        <!-- Dimension pill inside bottom right of SVG -->
        <text x="${boxCenterX}" y="${soilBottomY + 9}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#faf3e8">
          ${state.lengthCm} × ${state.widthCm} cm • Profondeur : ${state.depthCm} cm
        </text>

        <!-- Balcony / ground support bar -->
        <rect x="64" y="${slabY + 4}" width="474" height="22" rx="6" fill="${m.balconyOverload ? "var(--terracotta-tint)" : "var(--paper-warm)"}" stroke="${slabColor}" stroke-width="1.2" />
        <text x="301" y="${slabY + 18.5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${m.balconyOverload ? "var(--terracotta)" : "var(--ink-soft)"}">
          ${escapeHtml(slabText)}
        </text>
      </svg>
    `;
  }

  function renderKpisHtml(m) {
    const compatOk = m.selectedCrops.length > 0 && m.blocked.length === 0;
    return `
      <div class="calc-kpi">
        <span class="calc-kpi-label">Volume de substrat</span>
        <strong class="calc-kpi-val">${m.volumeL.toLocaleString("fr-FR")} L</strong>
        <small>≈ ${m.bags40L} sac${m.bags40L > 1 ? "s" : ""} de 40 L (${m.areaM2.toFixed(2).replace(".", ",")} m²)</small>
      </div>
      <div class="calc-kpi">
        <span class="calc-kpi-label">Poids humide estimé</span>
        <strong class="calc-kpi-val ${m.balconyOverload ? "is-danger" : ""}">${m.totalWeightKg} kg</strong>
        <small>${m.loadKgM2} kg/m² ${state.onBalcony ? "(limite balcon : 350)" : "(sol / jardin)"}</small>
      </div>
      <div class="calc-kpi">
        <span class="calc-kpi-label">Compatibilité racinaire</span>
        <strong class="calc-kpi-val ${m.blocked.length > 0 ? "is-danger" : ""}">
          ${m.selectedCrops.length === 0 ? "0 culture" : `${m.fitting.length} / ${m.selectedCrops.length} OK`}
        </strong>
        <small>${
          m.selectedCrops.length === 0
            ? "Ajoutez des légumes au bac"
            : compatOk
              ? "Toutes les racines respirent !"
              : `${m.blocked.length} culture${m.blocked.length > 1 ? "s" : ""} bloquée${m.blocked.length > 1 ? "s" : ""} au fond`
        }</small>
      </div>
    `;
  }

  function renderChallengesHtml() {
    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:0.55rem;margin:0.85rem 0;">
        <div style="
          padding:0.65rem 0.8rem;
          border-radius:var(--radius-sm);
          background:${challenge1Done ? "var(--forest-tint)" : "var(--ochre-tint)"};
          border:1px solid ${challenge1Done ? "var(--forest-border)" : "var(--ochre-border)"};
          font-size:0.86rem;
          color:var(--ink);
        ">
          <strong>${challenge1Done ? "✓ Défi 1 réussi" : "🎯 Défi 1"}</strong> — Configurer un bac de balcon sûr (&lt; 350 kg/m²) accueillant au moins 3 légumes sans racines bloquées.
        </div>
        <div style="
          padding:0.65rem 0.8rem;
          border-radius:var(--radius-sm);
          background:${challenge2Done ? "var(--forest-tint)" : "var(--ochre-tint)"};
          border:1px solid ${challenge2Done ? "var(--forest-border)" : "var(--ochre-border)"};
          font-size:0.86rem;
          color:var(--ink);
        ">
          <strong>${challenge2Done ? "✓ Défi 2 réussi" : "🎯 Défi 2"}</strong> — Adapter la profondeur (≥ 35 cm) pour réussir des tomates cerises ou des carottes longues sans blocage.
        </div>
      </div>
    `;
  }

  function renderFeedbackHtml(m) {
    if (validateMsg) {
      return `<div class="lab-feedback ${validateMsg.ok ? "is-ok" : "is-warn"}" role="status" aria-live="polite">${escapeHtml(validateMsg.text)}</div>`;
    }
    if (m.balconyOverload) {
      return `
        <div class="lab-feedback is-warn" role="status">
          <strong>Alerte charge balcon (${m.loadKgM2} kg/m² &gt; 350 kg/m²) :</strong>
          un bac de ${state.depthCm} cm rempli de substrat gorgé d'eau dépasse la charge d'exploitation standard d'un balcon ! Réduisez la profondeur (≤ 35 cm), allégez le substrat (perlite / coco) ou placez le bac contre un mur porteur / en pleine terre.
        </div>
      `;
    }
    if (m.blocked.length > 0) {
      const names = m.blocked.map((c) => `${c.name} (${c.minDepth} cm)`).join(", ");
      return `
        <div class="lab-feedback is-warn" role="status">
          <strong>Racines à l'étroit :</strong> ${escapeHtml(names)} touche${m.blocked.length > 1 ? "nt" : ""} le fond du bac (${state.depthCm} cm). Augmentez la profondeur de terre ou choisissez des cultures à enracinement plus superficiel.
        </div>
      `;
    }
    if (m.selectedCrops.length > 0) {
      return `
        <div class="lab-feedback is-ok" role="status">
          <strong>Configuration équilibrée :</strong> vos ${m.selectedCrops.length} culture${m.selectedCrops.length > 1 ? "s ont" : " a"} tout l'espace racinaire nécessaire${
            state.onBalcony ? ` tout en restant sous la limite balcon (${m.loadKgM2} kg/m²).` : "."
          }
        </div>
      `;
    }
    return "";
  }

  function renderCropPaletteHtml() {
    return CROPS.map((crop) => {
      const active = state.selected.includes(crop.id);
      const blocked = active && crop.minDepth > state.depthCm;
      let bg = "var(--paper)";
      let border = "var(--rule-strong)";
      let color = "var(--ink)";
      if (blocked) {
        bg = "var(--terracotta-tint)";
        border = "var(--terracotta)";
        color = "var(--terracotta)";
      } else if (active) {
        bg = "var(--forest-tint)";
        border = "var(--forest)";
        color = "var(--forest-deep)";
      }
      return `
        <button
          type="button"
          data-crop="${crop.id}"
          aria-pressed="${active ? "true" : "false"}"
          style="
            padding:0.42rem 0.72rem;
            border-radius:999px;
            border:1.5px solid ${border};
            background:${bg};
            color:${color};
            font-family:inherit;
            font-size:0.84rem;
            font-weight:600;
            cursor:pointer;
            transition:all 0.14s ease;
          "
        >
          ${crop.emoji} ${escapeHtml(crop.name)} <span style="opacity:0.82;">(${crop.minDepth} cm)</span>
        </button>
      `;
    }).join("");
  }

  function updateLiveSlots() {
    const m = computeMetrics();
    const svgSlot = host.querySelector("[data-planter-svg]");
    if (svgSlot) svgSlot.innerHTML = renderPlanterSvg(m);
    const kpiSlot = host.querySelector("[data-planter-kpis]");
    if (kpiSlot) kpiSlot.innerHTML = renderKpisHtml(m);
    const chSlot = host.querySelector("[data-planter-challenges]");
    if (chSlot) chSlot.innerHTML = renderChallengesHtml();
    const fbSlot = host.querySelector("[data-planter-feedback]");
    if (fbSlot) fbSlot.innerHTML = renderFeedbackHtml(m);
    const palSlot = host.querySelector("[data-crop-palette]");
    if (palSlot) {
      palSlot.innerHTML = renderCropPaletteHtml();
      bindPaletteEvents();
    }
    const lenEl = host.querySelector("[data-val-length]");
    if (lenEl) lenEl.textContent = `${state.lengthCm} cm`;
    const widEl = host.querySelector("[data-val-width]");
    if (widEl) widEl.textContent = `${state.widthCm} cm`;
    const depEl = host.querySelector("[data-val-depth]");
    if (depEl) depEl.textContent = `${state.depthCm} cm`;
    const badgeEl = host.querySelector("[data-planter-badge]");
    if (badgeEl && !completed) {
      badgeEl.textContent = `${m.volumeL} L • ${m.loadKgM2} kg/m²`;
    }
  }

  function bindPaletteEvents() {
    host.querySelectorAll("[data-crop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.crop;
        validateMsg = null;
        if (state.selected.includes(id)) {
          state.selected = state.selected.filter((x) => x !== id);
        } else {
          state.selected = [...state.selected, id];
        }
        updateLiveSlots();
      });
    });
  }

  function render() {
    const m = computeMetrics();

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier interactif • Chapitre 5.2</p>
          <h3>Architecte de bac &amp; carré potager : profondeur, volume &amp; poids</h3>
        </div>
        <span class="lab-badge ${completed ? "is-done" : ""}" data-planter-badge aria-live="polite">
          ${completed ? "✓ Bac validé" : `${m.volumeL} L • ${m.loadKgM2} kg/m²`}
        </span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Longueur du bac : <strong data-val-length>${state.lengthCm} cm</strong></span>
          <input type="range" min="60" max="150" step="10" value="${state.lengthCm}" data-slider="lengthCm" />
        </label>

        <label class="lab-field">
          <span>Largeur du bac : <strong data-val-width>${state.widthCm} cm</strong></span>
          <input type="range" min="30" max="120" step="10" value="${state.widthCm}" data-slider="widthCm" />
        </label>

        <label class="lab-field">
          <span>Profondeur de terre : <strong data-val-depth>${state.depthCm} cm</strong></span>
          <input type="range" min="15" max="50" step="5" value="${state.depthCm}" data-slider="depthCm" />
        </label>

        <label class="lab-field lab-checkbox-field" style="align-self:end;">
          <input type="checkbox" ${state.onBalcony ? "checked" : ""} data-balcony />
          <span><strong>Posé sur balcon / terrasse</strong> (limite 350 kg/m²)</span>
        </label>
      </div>

      <div style="margin:0.85rem 0;">
        <p style="margin:0 0 0.45rem;font-size:0.88rem;font-weight:700;color:var(--ink-soft);">
          Palette de cultures (cliquez pour ajouter / retirer du bac — profondeur racinaire minimale indiquée) :
        </p>
        <div data-crop-palette style="display:flex;flex-wrap:wrap;gap:0.45rem;">
          ${renderCropPaletteHtml()}
        </div>
      </div>

      <div data-planter-svg style="margin:1rem 0;">
        ${renderPlanterSvg(m)}
      </div>

      <div class="calc-kpi-grid" data-planter-kpis>
        ${renderKpisHtml(m)}
      </div>

      <div data-planter-challenges>
        ${renderChallengesHtml()}
      </div>

      <div data-planter-feedback>
        ${renderFeedbackHtml(m)}
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${completed ? "btn-completed" : "btn-primary"}" data-validate-box>
          ${completed ? "✓ Bac validé — Re-vérifier" : "Valider mon bac"}
        </button>
      </div>
    `;

    host.querySelectorAll("[data-slider]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.slider] = Number(inp.value);
        validateMsg = null;
        updateLiveSlots();
      });
    });

    host.querySelector("[data-balcony]")?.addEventListener("change", (ev) => {
      state.onBalcony = ev.target.checked;
      validateMsg = null;
      updateLiveSlots();
    });

    bindPaletteEvents();

    host.querySelector("[data-validate-box]")?.addEventListener("click", async () => {
      const current = computeMetrics();
      if (current.selectedCrops.length < 3) {
        validateMsg = {
          ok: false,
          text: "Ajoutez au moins 3 légumes dans votre bac avant de le valider !",
        };
        updateLiveSlots();
        return;
      }
      if (current.blocked.length > 0) {
        const names = current.blocked.map((c) => c.name).join(", ");
        validateMsg = {
          ok: false,
          text: `Impossible de valider : ${names} manque${current.blocked.length > 1 ? "nt" : ""} de profondeur (${state.depthCm} cm). Augmentez la hauteur de terre ou adaptez les cultures.`,
        };
        updateLiveSlots();
        return;
      }
      if (current.balconyOverload) {
        validateMsg = {
          ok: false,
          text: `Attention sécurité : à ${current.loadKgM2} kg/m², ce bac dépasse les 350 kg/m² tolérés sur un balcon standard. Ramenez la profondeur à 35 cm max ou décochez l'option balcon pour un jardin en pleine terre.`,
        };
        updateLiveSlots();
        return;
      }

      completed = true;
      validateMsg = {
        ok: true,
        text: `Bravo ! Bac validé (${state.lengthCm} × ${state.widthCm} × ${state.depthCm} cm, ${current.volumeL} L, ${current.loadKgM2} kg/m²) avec ${current.selectedCrops.length} cultures parfaitement à l'aise !`,
      };
      await recordExerciseComplete(EXERCISE_ID, {
        lengthCm: state.lengthCm,
        widthCm: state.widthCm,
        depthCm: state.depthCm,
        onBalcony: state.onBalcony,
        crops: state.selected.slice(),
        challengesSolved: Number(challenge1Done) + Number(challenge2Done),
      });
      render();
    });
  }

  render();
}
