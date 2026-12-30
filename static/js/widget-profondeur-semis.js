import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-profondeur-semis"]');

if (host) {
  const EXERCISE_ID = "atelier-profondeur-semis";
  const BED_WIDTH_CM = 80;

  const SEEDS = [
    {
      id: "carotte",
      name: "Carotte",
      diamLabel: "~1,5 mm",
      diamMm: 1.5,
      evalDay: "J+18",
      minDepth: 0.4,
      maxDepth: 1.0,
      minRows: 3,
      maxRows: 5,
      needsFineRain: true,
      seedColor: "#9c7e4e",
      canopyRadius: 7.5,
      tip: "Graine minuscule (~1,5 mm) à levée lente (14–21 jours) : enfouissement très superficiel (0,4–1 cm), plombage léger et humidité constante en pluie fine (voire toile de jute humide jusqu'à la levée), sur 3 à 5 rangs sur 80 cm !",
      initDepth: 2.5,
      initRows: 2,
    },
    {
      id: "radis",
      name: "Radis",
      diamLabel: "~2,5–3 mm",
      diamMm: 3,
      evalDay: "J+5",
      minDepth: 0.8,
      maxDepth: 1.5,
      minRows: 4,
      maxRows: 6,
      needsFineRain: true,
      seedColor: "#b85c3a",
      canopyRadius: 6.2,
      tip: "Levée éclair en 3–5 jours ! À 0,8–1,5 cm de profondeur sur 4 à 6 rangs par planche de 80 cm, il forme vite de belles racines croquantes sans filer.",
      initDepth: 3.5,
      initRows: 2,
    },
    {
      id: "laitue",
      name: "Laitue",
      diamLabel: "< 1 mm, fine",
      diamMm: 1.5,
      evalDay: "J+10",
      minDepth: 0.1,
      maxDepth: 0.2,
      minRows: 3,
      maxRows: 3,
      needsFineRain: true,
      seedColor: "#d9cfa8",
      canopyRadius: 14,
      tip: "Graine très fine et photosensible : à peine couverte (0,1–0,2 cm, soit 1 à 2 mm — au-delà, la terre bloque la lumière nécessaire à sa germination) et arrosée en pluie fine. Sur 80 cm, 3 rangs (~27 cm d'entre-rang) laissent chaque pomme s'épanouir sans pourriture.",
      initDepth: 3.0,
      initRows: 5,
    },
    {
      id: "haricot",
      name: "Haricot nain",
      diamLabel: "~12 × 6 mm",
      diamMm: 12,
      evalDay: "J+10",
      minDepth: 2.5,
      maxDepth: 4.0,
      minRows: 2,
      maxRows: 3,
      needsFineRain: false,
      seedColor: "#6d3b2b",
      canopyRadius: 13.5,
      tip: "Grosse graine riche en réserves (longueur ~12 mm, épaisseur 6 mm) : semée entre 2,5 et 4 cm pour rester au frais et hors de portée des oiseaux, sur 2 à 3 rangs aérés sur 80 cm.",
      initDepth: 1.0,
      initRows: 5,
    },
    {
      id: "feve",
      name: "Fève",
      diamLabel: "~20 × 8 mm",
      diamMm: 20,
      evalDay: "J+14",
      minDepth: 4.0,
      maxDepth: 6.0,
      minRows: 2,
      maxRows: 2,
      needsFineRain: false,
      seedColor: "#8a6d43",
      canopyRadius: 19,
      tip: "Très grosse graine pleine de réserves (longueur ~20 mm, épaisseur 8 mm) : semée entre 4 et 6 cm sur 2 rangs bien espacés (40 cm d'entre-rang) pour ancrer solidement ses hautes tiges face au vent.",
      initDepth: 1.5,
      initRows: 4,
    },
  ];

  function injectStyles() {
    if (document.getElementById("style-widget-profondeur-semis")) return;
    const style = document.createElement("style");
    style.id = "style-widget-profondeur-semis";
    style.textContent = `
      .ps-seed-tabs { display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 0.95rem; }
      .ps-seed-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem 1.2rem;
        align-items: center;
        padding: 0.65rem 0.9rem;
        border-radius: var(--radius-md);
        background: var(--paper);
        border: 1px solid var(--rule);
        font-size: 0.9rem;
        color: var(--ink-soft);
        margin-bottom: 0.95rem;
      }
      .ps-seed-meta strong { color: var(--ink); }
      .ps-visuals-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 0.95rem;
        margin: 0.9rem 0 1rem;
      }
      .ps-viz-card {
        border-radius: var(--radius-md);
        border: 1px solid var(--rule-strong);
        background: var(--paper);
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .ps-viz-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.5rem 0.8rem;
        background: var(--paper-warm);
        border-bottom: 1px solid var(--rule);
        font-size: 0.82rem;
        font-weight: 700;
        color: var(--ink);
      }
      .ps-viz-card svg { display: block; width: 100%; height: auto; }
      .ps-checks-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 0.65rem;
        margin: 0.5rem 0 0.9rem;
      }
      .ps-toggle {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        padding: 0.6rem 0.8rem;
        border-radius: var(--radius-md);
        background: var(--paper);
        border: 1px solid var(--rule-strong);
        cursor: pointer;
        font-size: 0.9rem;
        font-weight: 600;
        color: var(--ink);
      }
      .ps-toggle input { width: 17px; height: 17px; accent-color: var(--forest); cursor: pointer; flex-shrink: 0; }
      .ps-result {
        padding: 0.85rem 1rem;
        border-radius: var(--radius-md);
        border: 1px solid var(--forest-border);
        background: var(--forest-tint);
        color: var(--ink);
        font-size: 0.93rem;
        line-height: 1.5;
        margin-top: 0.9rem;
      }
      .ps-result.is-warn { background: var(--ochre-tint); border-color: var(--ochre); }
      .ps-result.is-danger { background: var(--terracotta-tint); border-color: var(--terracotta); }
      .ps-result ul { margin: 0.35rem 0 0; padding-left: 1.15rem; }
    `;
    document.head.appendChild(style);
  }

  function fmtCm(val) {
    return String(val).replace(".", ",");
  }

  let done = isExerciseCompletedLocal(EXERCISE_ID);
  let state = {
    seedId: "carotte",
    depth: 2.5,
    rows: 2,
    plombage: false,
    fineRain: false,
    tested: false,
    mastered: new Set(done ? SEEDS.map((s) => s.id) : []),
  };

  function getSeed() {
    return SEEDS.find((s) => s.id === state.seedId) || SEEDS[0];
  }

  function evaluate(seed, s) {
    const interRow = Math.round(BED_WIDTH_CM / s.rows);
    const depthTooShallow = s.depth < seed.minDepth;
    const depthTooDeep = s.depth > seed.maxDepth;
    const depthOk = !depthTooShallow && !depthTooDeep;

    const rowsTooFew = s.rows < seed.minRows;
    const rowsTooMany = s.rows > seed.maxRows;
    const rowsOk = !rowsTooFew && !rowsTooMany;

    const plombageOk = s.plombage;
    const rainOk = !seed.needsFineRain || s.fineRain;

    const issues = [];
    if (depthTooDeep) {
      issues.push(
        `Profondeur trop grande (${fmtCm(s.depth)} cm pour ${seed.diamLabel}) : la tigelle épuise ses réserves dans le noir avant d'atteindre la lumière !`
      );
    } else if (depthTooShallow) {
      issues.push(
        `Semis trop superficiel (${fmtCm(s.depth)} cm pour ${seed.diamLabel}) : la graine sèche au soleil ou se fait picorer par les oiseaux.`
      );
    }
    if (!plombageOk) {
      issues.push(
        "Sillon non plombé : des poches d'air isolent la graine de l'humidité du sol (mauvaise capillarité, levée très irrégulière)."
      );
    }
    if (!rainOk) {
      issues.push(
        "Jet trop fort sur petite graine : les graines sont déplacées en paquets et la terre forme une croûte de battance !"
      );
    }
    if (rowsTooMany) {
      issues.push(
        `Trop de rangs sur 80 cm (${s.rows} rangs → ${interRow} cm d'entre-rang) : les feuillages se chevauchent, la concurrence et l'humidité favorisent les maladies.`
      );
    } else if (rowsTooFew) {
      issues.push(
        `Trop peu de rangs sur 80 cm (${s.rows} rang${s.rows > 1 ? "s" : ""} → ${interRow} cm) : beaucoup de terre nue laissée aux adventices !`
      );
    }

    const success = depthOk && rowsOk && plombageOk && rainOk;
    // Modèle physiologique multiplicatif : l'espacement des rangs joue sur la croissance ultérieure, pas sur la germination à J+12.
    let depthFactor = 1.0;
    if (depthTooDeep) {
      const excessRatio = (s.depth - seed.maxDepth) / Math.max(0.5, seed.maxDepth);
      depthFactor = excessRatio >= 2.2 ? 0 : Math.max(0, 1 - excessRatio * 0.48);
    } else if (depthTooShallow) {
      depthFactor = Math.max(0.15, 0.3 + 0.55 * (s.depth / Math.max(0.2, seed.minDepth)));
    }
    const plombageFactor = plombageOk ? 1.0 : 0.52;
    const rainFactor = rainOk ? 1.0 : 0.42;
    const germinationRate = Math.round(96 * depthFactor * plombageFactor * rainFactor);

    return {
      interRow,
      depthOk,
      depthTooShallow,
      depthTooDeep,
      rowsOk,
      rowsTooFew,
      rowsTooMany,
      plombageOk,
      rainOk,
      issues,
      success,
      germinationRate,
    };
  }

  function renderDepthSvg(seed, s, ev) {
    const surfaceY = 64;
    const cmPx = 28;
    const seedY = surfaceY + s.depth * cmPx;
    const seedRx = Math.max(4, Math.min(13, 3.2 + Math.sqrt(seed.diamMm) * 2.1));
    const seedRy = Math.max(3, seedRx * 0.72);

    let rulerSvg = "";
    for (let cm = 0; cm <= 7; cm++) {
      const y = surfaceY + cm * cmPx;
      rulerSvg += `
        <line x1="40" y1="${y}" x2="54" y2="${y}" stroke="${cm === 0 ? "#25201a" : "#efe6d4"}" stroke-width="${cm === 0 ? 2 : 1.3}"/>
        <text x="34" y="${y + 4}" text-anchor="end" font-size="10.5" font-weight="${cm === 0 ? 700 : 600}" fill="${cm === 0 ? "#25201a" : "#f4ead7"}">${cm} cm</text>
      `;
    }

    const idealBandSvg = s.tested
      ? `<rect x="54" y="${surfaceY + seed.minDepth * cmPx}" width="212" height="${Math.max(8, (seed.maxDepth - seed.minDepth) * cmPx)}" fill="#4ca962" opacity="0.26" stroke="#8de09f" stroke-dasharray="4 3" stroke-width="1.2"/>
         <text x="260" y="${surfaceY + seed.minDepth * cmPx + 11}" text-anchor="end" font-size="9.5" font-weight="700" fill="#d9f9df">Zone idéale ${fmtCm(seed.minDepth)}–${fmtCm(seed.maxDepth)} cm</text>`
      : "";

    const waterSvg = s.fineRain
      ? [96, 130, 162, 194, 226]
          .map(
            (wx, idx) =>
              `<circle cx="${wx}" cy="${24 + (idx % 2) * 14}" r="2.2" fill="#4f9ad1" opacity="0.85"/>
               <circle cx="${wx + 12}" cy="${42 + (idx % 2) * 8}" r="1.8" fill="#4f9ad1" opacity="0.7"/>`
          )
          .join("")
      : `<path d="M138 14 L152 60 M162 14 L168 60 M186 14 L182 60" stroke="#3b79ad" stroke-width="2.6" stroke-linecap="round" opacity="0.55"/>`;

    const contactSvg = s.plombage
      ? `<ellipse cx="160" cy="${seedY}" rx="${seedRx + 7}" ry="${seedRy + 6}" fill="#3b2919" opacity="0.55"/>`
      : `<ellipse cx="160" cy="${seedY}" rx="${seedRx + 9}" ry="${seedRy + 8}" fill="#d8c3a5" opacity="0.35" stroke="#efe2c8" stroke-dasharray="3 2" stroke-width="1"/>`;

    let sproutSvg = "";
    if (s.tested) {
      if (ev.depthOk && ev.plombageOk && ev.rainOk) {
        sproutSvg = `
          <path d="M160 ${seedY + seedRy} Q156 ${seedY + 22} 162 ${Math.min(258, seedY + 34)}" fill="none" stroke="#f0e4ca" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M160 ${seedY - seedRy} Q157 ${(seedY + surfaceY) / 2} 160 ${surfaceY - 26}" fill="none" stroke="#459d57" stroke-width="3" stroke-linecap="round"/>
          <ellipse cx="150" cy="${surfaceY - 26}" rx="10" ry="5" transform="rotate(-24 150 ${surfaceY - 26})" fill="#54b767"/>
          <ellipse cx="170" cy="${surfaceY - 26}" rx="10" ry="5" transform="rotate(24 170 ${surfaceY - 26})" fill="#54b767"/>
          <rect x="64" y="10" width="128" height="20" rx="10" fill="#214d2c" opacity="0.92"/>
          <text x="128" y="24" text-anchor="middle" font-size="10.5" font-weight="700" fill="#f3fbf4">${seed.evalDay} : Levée vigoureuse !</text>
        `;
      } else if (ev.depthTooDeep) {
        const reachY = Math.max(surfaceY + 6, Math.min(seedY - seedRy - 4, seedY - (seed.maxDepth + 1.2) * cmPx));
        sproutSvg = `
          <path d="M160 ${seedY - seedRy} Q152 ${(seedY + reachY) / 2} 165 ${reachY}" fill="none" stroke="#d9cf82" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="4 2"/>
          <circle cx="165" cy="${reachY}" r="4" fill="#d97059"/>
          <rect x="64" y="10" width="160" height="20" rx="10" fill="#8b3422" opacity="0.92"/>
          <text x="144" y="24" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff5f2">Réserves épuisées sous terre !</text>
        `;
      } else if (ev.depthTooShallow) {
        sproutSvg = `
          <text x="160" y="${surfaceY - 12}" text-anchor="middle" font-size="11" font-weight="700" fill="#9c3520">Graine desséchée / picorée !</text>
        `;
      } else if (!ev.rainOk) {
        sproutSvg = `
          <rect x="54" y="${surfaceY}" width="212" height="7" fill="#c9ad85"/>
          <path d="M160 ${seedY - seedRy} Q155 ${surfaceY + 12} 174 ${surfaceY + 11}" fill="none" stroke="#d5c66e" stroke-width="2.4" stroke-linecap="round"/>
          <rect x="64" y="10" width="166" height="20" rx="10" fill="#8b3422" opacity="0.92"/>
          <text x="147" y="24" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff5f2">Croûte / graines emportées !</text>
        `;
      } else {
        sproutSvg = `
          <path d="M160 ${seedY - seedRy} Q166 ${seedY - 14} 162 ${seedY - 22}" fill="none" stroke="#d5c66e" stroke-width="2.2" stroke-dasharray="3 2"/>
          <rect x="64" y="10" width="162" height="20" rx="10" fill="#8f6315" opacity="0.92"/>
          <text x="145" y="24" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fffaf0">Poche d'air : levée bloquée !</text>
        `;
      }
    }

    return `
      <svg viewBox="0 0 280 274" role="img" aria-label="Profondeur de semis : ${fmtCm(s.depth)} cm">
        <defs>
          <linearGradient id="ps-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#cfe6f7"/>
            <stop offset="100%" stop-color="#eef5f8"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="280" height="${surfaceY}" fill="url(#ps-sky)"/>
        <circle cx="248" cy="24" r="14" fill="#f4c552"/>
        ${waterSvg}

        <rect x="0" y="${surfaceY}" width="280" height="${274 - surfaceY}" fill="#6e523a"/>
        <rect x="0" y="${surfaceY}" width="54" height="${274 - surfaceY}" fill="#59412d"/>

        ${idealBandSvg}
        <line x1="0" y1="${surfaceY}" x2="280" y2="${surfaceY}" stroke="#3e2c1d" stroke-width="2"/>
        <line x1="54" y1="${seedY}" x2="266" y2="${seedY}" stroke="#fff4e0" stroke-width="1" stroke-dasharray="3 3" opacity="0.65"/>

        ${contactSvg}
        ${sproutSvg}

        <ellipse cx="160" cy="${seedY}" rx="${seedRx}" ry="${seedRy}" fill="${seed.seedColor}" stroke="#fff5e6" stroke-width="1.3"/>
        <text x="160" y="${Math.min(266, seedY + seedRy + 15)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff7ea">
          ${escapeHtml(seed.name)} · ${fmtCm(s.depth)} cm
        </text>

        ${rulerSvg}
      </svg>
    `;
  }

  function renderBedSvg(seed, s, ev) {
    const bedX = 38;
    const bedW = 204;
    const stepX = bedW / s.rows;
    const rowXs = Array.from({ length: s.rows }, (_, i) => bedX + stepX * (i + 0.5));

    const canopyColor = ev.rowsOk ? "#4ba35d" : ev.rowsTooMany ? "#c76447" : "#c79a41";
    const canopyStroke = ev.rowsOk ? "#296938" : ev.rowsTooMany ? "#8f371e" : "#8b661c";

    const rowsSvg = rowXs
      .map((rx) => {
        const plants = [86, 128, 170, 212]
          .map(
            (py) =>
              `<circle cx="${rx.toFixed(1)}" cy="${py}" r="${seed.canopyRadius}" fill="${canopyColor}" fill-opacity="0.72" stroke="${canopyStroke}" stroke-width="1.3"/>
               <circle cx="${rx.toFixed(1)}" cy="${py}" r="2.2" fill="#fff8ec" opacity="0.8"/>`
          )
          .join("");
        return `
          <line x1="${rx.toFixed(1)}" y1="62" x2="${rx.toFixed(1)}" y2="236" stroke="#d8c5a3" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.75"/>
          ${plants}
        `;
      })
      .join("");

    let spacingSvg = "";
    if (rowXs.length >= 2) {
      const x1 = rowXs[0];
      const x2 = rowXs[1];
      const mid = (x1 + x2) / 2;
      spacingSvg = `
        <line x1="${x1.toFixed(1)}" y1="252" x2="${x2.toFixed(1)}" y2="252" stroke="#fff7ea" stroke-width="1.6"/>
        <circle cx="${x1.toFixed(1)}" cy="252" r="2.5" fill="#fff7ea"/>
        <circle cx="${x2.toFixed(1)}" cy="252" r="2.5" fill="#fff7ea"/>
        <text x="${mid.toFixed(1)}" y="267" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff7ea">${ev.interRow} cm</text>
      `;
    } else {
      spacingSvg = `<text x="140" y="264" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff7ea">1 seul rang centré (beaucoup de sol nu !)</text>`;
    }

    const statusBadgeText = ev.rowsOk
      ? `Densité équilibrée (${ev.interRow} cm)`
      : ev.rowsTooMany
        ? `Trop serré ! (${ev.interRow} cm)`
        : `Espace perdu (${ev.interRow} cm)`;
    const statusBadgeBg = ev.rowsOk ? "#214d2c" : ev.rowsTooMany ? "#8b3422" : "#8f6315";

    return `
      <svg viewBox="0 0 280 274" role="img" aria-label="Vue de dessus de la planche de 80 cm avec ${s.rows} rang${s.rows > 1 ? "s" : ""}">
        <rect x="0" y="0" width="280" height="274" fill="#a8987d"/>
        <text x="19" y="150" text-anchor="middle" font-size="10" font-weight="700" fill="#3a3126" transform="rotate(-90 19 150)">Passe-pieds</text>
        <text x="261" y="150" text-anchor="middle" font-size="10" font-weight="700" fill="#3a3126" transform="rotate(90 261 150)">Passe-pieds</text>

        <rect x="${bedX}" y="0" width="${bedW}" height="274" fill="#5e4632"/>
        <line x1="${bedX}" y1="0" x2="${bedX}" y2="274" stroke="#3c2a1d" stroke-width="2"/>
        <line x1="${bedX + bedW}" y1="0" x2="${bedX + bedW}" y2="274" stroke="#3c2a1d" stroke-width="2"/>

        <line x1="${bedX + 6}" y1="20" x2="${bedX + bedW - 6}" y2="20" stroke="#f5ebd8" stroke-width="1.6"/>
        <text x="140" y="14" text-anchor="middle" font-size="11" font-weight="700" fill="#fff7ea">← Planche permanente : 80 cm →</text>

        <rect x="52" y="30" width="176" height="20" rx="10" fill="${statusBadgeBg}" opacity="0.92"/>
        <text x="140" y="44" text-anchor="middle" font-size="10.2" font-weight="700" fill="#fff9f0">${escapeHtml(statusBadgeText)}</text>

        ${rowsSvg}
        ${spacingSvg}
      </svg>
    `;
  }

  function selectSeed(nextId) {
    const next = SEEDS.find((x) => x.id === nextId);
    if (!next) return;
    state.seedId = next.id;
    state.depth = next.initDepth;
    state.rows = next.initRows;
    state.tested = false;
    const dEl = host.querySelector('[data-range="depth"]');
    const rEl = host.querySelector('[data-range="rows"]');
    if (dEl) dEl.value = String(state.depth);
    if (rEl) rEl.value = String(state.rows);
    update();
  }

  function mount() {
    injectStyles();
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calibreur tactile de semis • Chapitre 5.1</p>
          <h3>Calibreur tactile de semis : profondeur, plombage &amp; rangs sur 80 cm</h3>
        </div>
        <span class="lab-badge" data-ps-badge aria-live="polite"></span>
      </div>

      <div class="ps-seed-tabs" role="tablist" aria-label="Choisir une espèce à semer" data-ps-tabs></div>
      <div class="ps-seed-meta" data-ps-meta></div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Profondeur du sillon : <strong data-ps-depth-val></strong></span>
          <input type="range" min="0.1" max="7.0" step="0.1" value="${state.depth}" data-range="depth" />
        </label>

        <label class="lab-field">
          <span>Nombre de rangs sur 80 cm : <strong data-ps-rows-val></strong></span>
          <input type="range" min="1" max="6" step="1" value="${state.rows}" data-range="rows" />
        </label>
      </div>

      <div class="ps-checks-grid">
        <label class="ps-toggle">
          <input type="checkbox" data-check="plombage" ${state.plombage ? "checked" : ""} />
          <span>Plomber légèrement le sillon (contact graine-terre)</span>
        </label>
        <label class="ps-toggle">
          <input type="checkbox" data-check="fineRain" ${state.fineRain ? "checked" : ""} />
          <span>Arrosage en pluie fine (pomme vers le haut)</span>
        </label>
      </div>

      <div class="ps-visuals-grid">
        <div class="ps-viz-card">
          <div class="ps-viz-head">
            <span>Coupe profondeur (0–7 cm)</span>
            <span data-ps-depth-chip></span>
          </div>
          <div data-ps-depth-svg></div>
        </div>
        <div class="ps-viz-card">
          <div class="ps-viz-head">
            <span>Planche 80 cm (vue de dessus)</span>
            <span data-ps-bed-chip></span>
          </div>
          <div data-ps-bed-svg></div>
        </div>
      </div>

      <div class="calc-kpi-grid" data-ps-kpis></div>
      <div class="lab-actions-row" data-ps-actions></div>
      <div data-ps-result></div>
    `;

    host.querySelectorAll("[data-range]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.range] = Number(inp.value);
        state.tested = false;
        update();
      });
    });

    host.querySelectorAll("[data-check]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.check] = chk.checked;
        state.tested = false;
        update();
      });
    });

    update();
  }

  function update() {
    const seed = getSeed();
    const ev = evaluate(seed, state);

    const badge = host.querySelector("[data-ps-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done
        ? `✓ Atelier validé (${state.mastered.size}/5)`
        : `${state.mastered.size} / 5 graine${state.mastered.size > 1 ? "s" : ""} réussie${state.mastered.size > 1 ? "s" : ""} (objectif : 4)`;
    }

    const tabs = host.querySelector("[data-ps-tabs]");
    if (tabs) {
      tabs.innerHTML = SEEDS.map((item) => {
        const active = item.id === state.seedId;
        const ok = state.mastered.has(item.id);
        return `
          <button type="button" role="tab" aria-selected="${active ? "true" : "false"}"
            class="preset-btn ${active ? "is-active" : ""}" data-seed="${item.id}">
            ${ok ? "✓ " : ""}${escapeHtml(item.name)} (${escapeHtml(item.diamLabel)})
          </button>
        `;
      }).join("");
      tabs.querySelectorAll("[data-seed]").forEach((btn) => {
        btn.addEventListener("click", () => selectSeed(btn.dataset.seed));
      });
    }

    const meta = host.querySelector("[data-ps-meta]");
    if (meta) {
      meta.innerHTML = `
        <span><strong>Graine sélectionnée :</strong> ${escapeHtml(seed.name)}</span>
        <span><strong>Taille réelle :</strong> ${escapeHtml(seed.diamLabel)}</span>
        <span><strong>Repère terrain :</strong> profondeur ≈ 2 à 3 × la taille de la graine (sa longueur pour les grosses graines)</span>
      `;
    }

    const dVal = host.querySelector("[data-ps-depth-val]");
    if (dVal) dVal.textContent = `${fmtCm(state.depth)} cm`;

    const rVal = host.querySelector("[data-ps-rows-val]");
    if (rVal) rVal.textContent = `${state.rows} rang${state.rows > 1 ? "s" : ""} (entre-rang ≈ ${ev.interRow} cm)`;

    const dChip = host.querySelector("[data-ps-depth-chip]");
    if (dChip) dChip.textContent = `${fmtCm(state.depth)} cm`;

    const bChip = host.querySelector("[data-ps-bed-chip]");
    if (bChip) bChip.textContent = `${state.rows} rang${state.rows > 1 ? "s" : ""} · ${ev.interRow} cm`;

    const dSvg = host.querySelector("[data-ps-depth-svg]");
    if (dSvg) dSvg.innerHTML = renderDepthSvg(seed, state, ev);

    const bSvg = host.querySelector("[data-ps-bed-svg]");
    if (bSvg) bSvg.innerHTML = renderBedSvg(seed, state, ev);

    const kpis = host.querySelector("[data-ps-kpis]");
    if (kpis) {
      kpis.innerHTML = `
        <div class="calc-kpi">
          <span class="calc-kpi-label">Profondeur choisie</span>
          <strong class="calc-kpi-val">${fmtCm(state.depth)} cm</strong>
          <small>Graine ${escapeHtml(seed.diamLabel)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Entre-rang sur 80 cm</span>
          <strong class="calc-kpi-val">${ev.interRow} cm</strong>
          <small>${state.rows > 1 ? `${state.rows} rangs parallèles` : "1 seul rang"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Taux de levée estimé (${seed.evalDay})</span>
          <strong class="calc-kpi-val ${state.tested && !ev.success ? "is-danger" : ""}">
            ${state.tested ? `${ev.germinationRate} %` : "À tester"}
          </strong>
          <small>${state.tested ? (ev.success ? "Levée homogène !" : "Réglages à corriger") : "Cliquez sur Semer ci-dessous"}</small>
        </div>
      `;
    }

    const actions = host.querySelector("[data-ps-actions]");
    if (actions) {
      actions.innerHTML = `
        <button type="button" class="btn ${state.tested && ev.success ? "btn-completed" : "btn-primary"}" data-action="sow">
          ${state.tested && ev.success ? `✓ Levée réussie pour : ${escapeHtml(seed.name)}` : `Semer & observer la levée (${seed.evalDay})`}
        </button>
        ${
          state.tested && ev.success && state.mastered.size < SEEDS.length
            ? `<button type="button" class="preset-btn" data-action="next-seed">Passer à la graine suivante →</button>`
            : ""
        }
      `;
      actions.querySelector('[data-action="sow"]')?.addEventListener("click", async () => {
        state.tested = true;
        const check = evaluate(getSeed(), state);
        if (check.success) {
          state.mastered.add(state.seedId);
          if (state.mastered.size >= 4 && !done) {
            done = true;
            await recordExerciseComplete(EXERCISE_ID, {
              mastered: Array.from(state.mastered),
            });
          }
        }
        update();
      });
      actions.querySelector('[data-action="next-seed"]')?.addEventListener("click", () => {
        const next = SEEDS.find((x) => !state.mastered.has(x.id)) || SEEDS[0];
        selectSeed(next.id);
      });
    }

    const resEl = host.querySelector("[data-ps-result]");
    if (resEl) {
      resEl.innerHTML = state.tested
        ? `<div class="lab-result ps-result ${ev.success ? "is-ok" : ev.issues.length >= 2 ? "is-danger" : "is-warn"}" role="status" aria-live="polite">
            ${
              ev.success
                ? `<p style="margin:0 0 0.35rem;"><strong>Bravo ! Semis réussi à ${seed.evalDay} (${ev.germinationRate} % de levée) :</strong> ${escapeHtml(seed.tip)}</p>
                   ${
                     !state.fineRain && !seed.needsFineRain
                       ? `<p style="margin:0;font-size:0.86rem;color:var(--ink-soft);">Astuce bonus : même sur grosse graine, la pomme orientée vers le haut évite de tasser la surface.</p>`
                       : ""
                   }`
                : `<p style="margin:0;"><strong>Bilan ${seed.evalDay} (${ev.germinationRate} % de levée) — ajustez vos réglages :</strong></p>
                   <ul>${ev.issues.map((msg) => `<li>${escapeHtml(msg)}</li>`).join("")}</ul>`
            }
          </div>`
        : "";
    }
  }

  mount();
}
