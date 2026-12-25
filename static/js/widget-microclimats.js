import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-microclimats"]');

if (host) {
  const EXERCISE_ID = "atelier-microclimats";
  const STYLE_ID = "widget-microclimats-styles";

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .micro-palette {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
        gap: 0.55rem;
        margin: 0.85rem 0 1rem;
      }
      .micro-item-btn {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.22rem;
        text-align: left;
        padding: 0.65rem 0.78rem;
        border-radius: var(--radius-sm, 6px);
        border: 1.5px solid var(--rule-strong);
        background: var(--paper);
        color: var(--ink);
        font-family: inherit;
        cursor: pointer;
        transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.12s ease;
      }
      .micro-item-btn:hover {
        border-color: var(--forest);
        background: var(--forest-tint);
      }
      .micro-item-btn.is-selected {
        border-color: var(--forest);
        background: var(--forest-tint);
        box-shadow: 0 0 0 2px var(--forest-border);
        transform: translateY(-1px);
      }
      .micro-item-btn.is-placed:not(.is-selected) {
        background: var(--paper-warm);
        border-color: var(--rule);
      }
      .micro-item-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        gap: 0.35rem;
        font-size: 0.88rem;
        font-weight: 700;
      }
      .micro-item-sub {
        font-size: 0.78rem;
        color: var(--ink-soft);
        line-height: 1.3;
      }
      .micro-placed-pill {
        flex-shrink: 0;
        font-size: 0.72rem;
        font-weight: 800;
        padding: 0.1rem 0.42rem;
        border-radius: 999px;
        background: var(--forest);
        color: #fff;
      }
      .micro-map-wrap {
        border-radius: var(--radius-md, 12px);
        border: 1px solid var(--rule-strong);
        background: var(--paper);
        overflow: hidden;
        margin-bottom: 1rem;
      }
      .micro-map-wrap svg {
        display: block;
        width: 100%;
        height: auto;
      }
      .micro-svg-slot {
        cursor: pointer;
        outline: none;
      }
      .micro-svg-slot:hover .micro-slot-ring,
      .micro-svg-slot:focus-visible .micro-slot-ring {
        stroke-width: 3;
      }
      .micro-slots-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 0.55rem;
        margin-bottom: 1rem;
      }
      .micro-slot-btn {
        text-align: left;
        padding: 0.65rem 0.78rem;
        border-radius: var(--radius-sm, 6px);
        border: 1.5px solid var(--rule-strong);
        background: var(--card);
        color: var(--ink);
        font-family: inherit;
        cursor: pointer;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      .micro-slot-btn:hover {
        border-color: var(--forest);
        background: var(--forest-tint);
      }
      .micro-slot-btn.is-correct {
        border-color: var(--forest);
        background: var(--forest-tint);
      }
      .micro-slot-btn.is-wrong {
        border-color: var(--terracotta);
        background: var(--terracotta-tint);
      }
      .micro-slot-title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.4rem;
        font-size: 0.86rem;
        font-weight: 800;
        color: var(--ink);
        margin-bottom: 0.2rem;
      }
      .micro-slot-desc {
        display: block;
        font-size: 0.78rem;
        color: var(--ink-soft);
        margin-bottom: 0.35rem;
        line-height: 1.3;
      }
      .micro-slot-assigned {
        display: inline-block;
        font-size: 0.8rem;
        font-weight: 700;
        padding: 0.14rem 0.5rem;
        border-radius: 999px;
        background: var(--paper-warm);
        border: 1px solid var(--rule);
        color: var(--ink);
      }
      .micro-slot-assigned.is-empty {
        font-weight: 500;
        color: var(--ink-soft);
        border-style: dashed;
      }
      .micro-feedback-list {
        list-style: none;
        margin: 0.75rem 0 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .micro-feedback-item {
        padding: 0.68rem 0.85rem;
        border-radius: var(--radius-sm, 6px);
        font-size: 0.89rem;
        line-height: 1.45;
        border: 1px solid var(--rule);
        background: var(--paper);
        color: var(--ink);
      }
      .micro-feedback-item.is-ok {
        background: var(--forest-tint);
        border-color: var(--forest-border);
      }
      .micro-feedback-item.is-err {
        background: var(--terracotta-tint);
        border-color: var(--terracotta);
      }
      .micro-result-banner {
        margin-top: 1rem;
        padding: 0.95rem 1.1rem;
        border-radius: var(--radius-md, 12px);
        border: 1px solid var(--forest-border);
        background: var(--forest-tint);
        color: var(--ink);
        font-size: 0.94rem;
      }
      .micro-result-banner.is-warn {
        border-color: var(--ochre);
        background: var(--ochre-tint);
      }
    `;
    document.head.appendChild(style);
  }

  const ITEMS = [
    {
      id: "frileux",
      icon: "🍅",
      shortLabel: "Tomates & poivrons",
      label: "Tomates & poivrons frileux",
      hint: "Exigent chaleur nocturne et abri",
    },
    {
      id: "haie",
      icon: "🌿",
      shortLabel: "Haie brise-vent",
      label: "Haie vive brise-vent",
      hint: "Filtre le vent sur 10× sa hauteur",
    },
    {
      id: "aromatiques",
      icon: "🥬",
      shortLabel: "Aromatiques & salades",
      label: "Aromatiques & salades à couper",
      hint: "Cueillette quotidienne (Zone 1)",
    },
    {
      id: "planches",
      icon: "🥕",
      shortLabel: "Planches printemps",
      label: "Planches principales de printemps",
      hint: "Soleil + pente drainée sans gel",
    },
    {
      id: "mare",
      icon: "💧",
      shortLabel: "Mare / rustiques",
      label: "Zone à éviter pour les frileuses / mare ou arbustes rustiques",
      hint: "Tolère le gel nocturne et les tourbillons",
    },
  ];

  const SLOTS = [
    {
      id: "A",
      num: 1,
      title: "Emplacement A — Mur en pierre plein Sud",
      short: "Mur pierre Sud (+2 à +4 °C)",
      desc: "Radiateur thermique : emmagasine le soleil le jour et restitue +2 à +4 °C la nuit.",
      expected: "frileux",
      svgX: 398,
      svgY: 194,
      okFeedback:
        "Parfait ! Le mur en pierre plein Sud agit comme un accumulateur de chaleur (+2 à +4 °C la nuit) : idéal pour avancer les tomates, poivrons et aubergines de 2 à 3 semaines.",
      errFeedback:
        "Ce mur en pierre exposé plein Sud est le point le plus chaud du terrain (+2 à +4 °C la nuit) : réservez-le aux cultures frileuses (tomates & poivrons) !",
    },
    {
      id: "B",
      num: 2,
      title: "Emplacement B — Mi-pente ensoleillée abritée",
      short: "Mi-pente ensoleillée (10× H)",
      desc: "Pente douce exposée Sud : l'air froid glisse plus bas (pas de poche de gel) et la haie freine le vent sur 10× sa hauteur.",
      expected: "planches",
      svgX: 524,
      svgY: 224,
      okFeedback:
        "Excellent ! En mi-pente ensoleillée et abritée du vent dominant, l'air froid s'écoule vers le bas sans stagner : c'est la meilleure zone pour vos planches principales de printemps.",
      errFeedback:
        "La mi-pente ensoleillée et ventilée sans poche de gel est l'emplacement idéal pour les planches principales de printemps.",
    },
    {
      id: "C",
      num: 3,
      title: "Emplacement C — Creux en bas de pente (mur plein)",
      short: "Creux gel −3 °C + tourbillons",
      desc: "Poche de gel nocturne (−3 °C) : l'air froid s'accumule derrière le mur plein, qui crée aussi des tourbillons violents.",
      expected: "mare",
      svgX: 650,
      svgY: 274,
      okFeedback:
        "Bien vu ! L'air froid plus dense dévale la pente et reste piégé derrière le mur plein (−3 °C + turbulences) : on y place une mare ou des arbustes très rustiques, jamais des frileuses !",
      errFeedback:
        "Danger de gel tardif (−3 °C) et tourbillons derrière le mur plein ! Il faut absolument y éviter les légumes frileux et réserver ce creux à une mare ou des arbustes rustiques.",
    },
    {
      id: "D",
      num: 4,
      title: "Emplacement D — Porte de la cuisine (Zone 1)",
      short: "Porte cuisine (Zone 1)",
      desc: "Abord immédiat de la maison : passage quotidien matin et soir, accès eau facile.",
      expected: "aromatiques",
      svgX: 242,
      svgY: 184,
      okFeedback:
        "Parfait ! En permaculture (Zone 1), les aromatiques et salades à couper placées à 5 pas de la cuisine sont récoltées et surveillées tous les jours sans effort.",
      errFeedback:
        "À deux pas de la porte de la cuisine (Zone 1), placez les cultures de cueillette quotidienne : aromatiques et salades à couper !",
    },
    {
      id: "E",
      num: 5,
      title: "Emplacement E — Bordure Nord-Ouest (vents dominants)",
      short: "Crête Nord-Ouest (vent)",
      desc: "Crête exposée aux vents dominants froids : position stratégique pour casser les rafales sans créer de tourbillons.",
      expected: "haie",
      svgX: 66,
      svgY: 132,
      okFeedback:
        "Exact ! Une haie vive semi-perméable (40–50 % de porosité) plantée en bordure Nord-Ouest filtre le vent sans tourbillons et protège les cultures sur 10× sa hauteur !",
      errFeedback:
        "Cette bordure Nord-Ouest reçoit de plein fouet les vents dominants : c'est ici qu'il faut installer la haie vive brise-vent pour abriter tout le potager en aval !",
    },
  ];

  let placements = { A: null, B: null, C: null, D: null, E: null };
  let selectedItemId = ITEMS[0].id;
  let checked = false;
  let done = isExerciseCompletedLocal(EXERCISE_ID);

  function getItem(id) {
    return ITEMS.find((it) => it.id === id) || null;
  }

  function findSlotOfItem(itemId) {
    return Object.keys(placements).find((slotId) => placements[slotId] === itemId) || null;
  }

  function nextUnplacedItemId() {
    const unplaced = ITEMS.find((it) => !findSlotOfItem(it.id));
    return unplaced ? unplaced.id : null;
  }

  function placeInSlot(slotId) {
    checked = false;
    if (!selectedItemId) {
      // If nothing selected and slot has an item, pick up that item
      if (placements[slotId]) {
        selectedItemId = placements[slotId];
        placements[slotId] = null;
      }
      render();
      return;
    }

    if (placements[slotId] === selectedItemId) {
      // Toggle off if clicking same slot
      placements[slotId] = null;
      render();
      return;
    }

    // Remove selectedItemId from any previous slot
    const prevSlot = findSlotOfItem(selectedItemId);
    if (prevSlot) placements[prevSlot] = null;

    placements[slotId] = selectedItemId;
    selectedItemId = nextUnplacedItemId();
    render();
  }

  function computeScore() {
    let score = 0;
    for (const s of SLOTS) {
      if (placements[s.id] === s.expected) score += 1;
    }
    return score;
  }

  function renderMapSvg() {
    const hasHedgeAtE = placements.E === "haie";
    const windSpeed = hasHedgeAtE ? "11 km/h (freiné 10× H)" : "32 km/h (non abrité)";
    const windColor = hasHedgeAtE ? "var(--forest)" : "var(--terracotta)";
    const frostWarnInC = placements.C === "frileux" || placements.C === "planches";

    const windStreamSvg = hasHedgeAtE
      ? `
        <!-- Vent fort avant la haie, puis flux doux filtré sur 10x hauteur -->
        <path d="M 8 82 L 50 82" fill="none" stroke="var(--terracotta)" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M 44 77 L 52 82 L 44 87" fill="none" stroke="var(--terracotta)" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M 118 86 Q 245 78, 395 104 T 580 132" fill="none" stroke="var(--forest)" stroke-width="2" stroke-dasharray="7 5" opacity="0.85"/>
        <path d="M 118 104 Q 260 100, 425 128 T 572 152" fill="none" stroke="var(--forest)" stroke-width="1.6" stroke-dasharray="5 5" opacity="0.65"/>
        <rect x="292" y="64" width="170" height="22" rx="11" fill="var(--forest-tint)" stroke="var(--forest-border)"/>
        <text x="377" y="79" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink)">✓ Zone abritée (10× hauteur)</text>
      `
      : `
        <!-- Rafales non filtrées balayant toute la pente -->
        <path d="M 8 82 Q 165 78, 330 106 T 592 148" fill="none" stroke="var(--terracotta)" stroke-width="2.2" stroke-dasharray="8 4" opacity="0.78"/>
        <path d="M 16 102 Q 175 102, 340 128 T 582 168" fill="none" stroke="var(--terracotta)" stroke-width="1.8" stroke-dasharray="6 4" opacity="0.6"/>
        <path d="M 582 142 L 593 148 L 581 154" fill="none" stroke="var(--terracotta)" stroke-width="2" stroke-linecap="round"/>
      `;

    const hedgeVisual = hasHedgeAtE
      ? `
        <!-- Haie vive semi-perméable poussée en E -->
        <g aria-hidden="true">
          <ellipse cx="44" cy="146" rx="16" ry="22" fill="#3B7A42" opacity="0.85"/>
          <ellipse cx="66" cy="138" rx="20" ry="26" fill="#2F6636" opacity="0.9"/>
          <ellipse cx="88" cy="146" rx="16" ry="20" fill="#4D8F52" opacity="0.85"/>
        </g>
      `
      : "";

    const slotsSvg = SLOTS.map((s) => {
      const assigned = getItem(placements[s.id]);
      const isOk = checked && placements[s.id] === s.expected;
      const isErr = checked && placements[s.id] !== s.expected;
      const ringStroke = isOk
        ? "var(--forest)"
        : isErr
        ? "var(--terracotta)"
        : assigned
        ? "var(--forest)"
        : selectedItemId
        ? "var(--ochre)"
        : "var(--rule-strong)";
      const boxFill = isOk
        ? "var(--forest-tint)"
        : isErr
        ? "var(--terracotta-tint)"
        : assigned
        ? "var(--card)"
        : "var(--paper)";

      const pillText = assigned ? `${assigned.icon} ${assigned.shortLabel}` : `Cliquer pour placer`;
      const badgeLabel = isOk ? `✓ ${s.id}` : isErr ? `✕ ${s.id}` : `${s.id}`;
      const badgeBg = isOk ? "var(--forest)" : isErr ? "var(--terracotta)" : assigned ? "var(--forest)" : "var(--ochre)";

      return `
        <g
          class="micro-svg-slot"
          data-svg-slot="${s.id}"
          tabindex="0"
          role="button"
          aria-label="${escapeHtml(s.title)}${assigned ? ` — contient : ${escapeHtml(assigned.label)}` : " — vide"}"
        >
          <rect
            class="micro-slot-ring"
            x="${s.svgX - 56}"
            y="${s.svgY - 23}"
            width="112"
            height="46"
            rx="10"
            fill="${boxFill}"
            stroke="${ringStroke}"
            stroke-width="${assigned ? "2.2" : "1.8"}"
            stroke-dasharray="${assigned ? "none" : "5 3"}"
          />
          <circle cx="${s.svgX - 42}" cy="${s.svgY - 11}" r="10.5" fill="${badgeBg}"/>
          <text x="${s.svgX - 42}" y="${s.svgY - 7.5}" text-anchor="middle" font-size="9.2" font-weight="800" fill="#fff">${badgeLabel}</text>
          <text x="${s.svgX + 8}" y="${s.svgY - 8}" text-anchor="middle" font-size="8.6" font-weight="700" fill="var(--ink-soft)">${escapeHtml(s.id === "A" ? "Mur Sud" : s.id === "B" ? "Mi-pente" : s.id === "C" ? "Creux gel" : s.id === "D" ? "Zone 1" : "Crête NO")}</text>
          <text x="${s.svgX}" y="${s.svgY + 12}" text-anchor="middle" font-size="9" font-weight="800" fill="var(--ink)">${escapeHtml(pillText)}</text>
        </g>
      `;
    }).join("");

    return `
      <svg viewBox="0 0 760 355" role="img" aria-label="Coupe interactive d'un terrain en pente avec 5 emplacements microclimatiques A à E">
        <!-- Ciel -->
        <rect x="0" y="0" width="760" height="355" fill="var(--paper-warm)"/>

        <!-- Repères cardinaux -->
        <text x="14" y="24" font-size="11" font-weight="800" fill="var(--ink-soft)">↖ NORD-OUEST (vent dominant)</text>
        <text x="486" y="24" font-size="11" font-weight="800" fill="var(--ochre)">☀ SUD / PLEIN SOLEIL</text>

        <!-- Soleil -->
        <circle cx="556" cy="52" r="17" fill="#F2C85B" stroke="#C48E24" stroke-width="2"/>
        <line x1="534" y1="65" x2="395" y2="164" stroke="#E5B642" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.65"/>
        <line x1="552" y1="72" x2="520" y2="192" stroke="#E5B642" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.65"/>

        <!-- Indicateurs météo/microclimat en direct (HUD) -->
        <rect x="602" y="12" width="148" height="76" rx="9" fill="var(--card)" stroke="var(--rule-strong)" stroke-width="1.3"/>
        <text x="612" y="30" font-size="9.5" font-weight="800" fill="var(--ink)">Microclimat en direct</text>
        <text x="612" y="47" font-size="9.1" font-weight="700" fill="${windColor}">Vent B : ${escapeHtml(windSpeed)}</text>
        <text x="612" y="62" font-size="9.1" font-weight="700" fill="var(--terracotta)">Mur A : +2 à +4 °C</text>
        <text x="612" y="77" font-size="9.1" font-weight="700" fill="#4B7BB5">Creux C : −3 °C ${frostWarnInC ? "⚠ GEL !" : "(nuit)"}</text>

        <!-- Vent -->
        ${windStreamSvg}

        <!-- Profil topographique en pente -->
        <path
          d="M 0 160 L 122 160 L 136 206 L 456 218 L 594 268 L 620 300 L 716 300 L 716 355 L 0 355 Z"
          fill="var(--paper)"
          stroke="var(--rule-strong)"
          stroke-width="2"
        />
        <path
          d="M 0 160 L 122 160 L 136 206 L 456 218 L 594 268 L 620 300 L 716 300 L 716 355 L 0 355 Z"
          fill="#7A5D41"
          opacity="0.16"
        />

        <!-- Haie vive si placée en E -->
        ${hedgeVisual}

        <!-- Maison & porte de la cuisine (gauche de D) -->
        <g>
          <rect x="134" y="142" width="44" height="64" fill="var(--card)" stroke="var(--rule-strong)" stroke-width="1.6"/>
          <polygon points="129,144 156,120 183,144" fill="var(--terracotta)" opacity="0.85"/>
          <rect x="160" y="176" width="14" height="30" rx="2" fill="var(--ochre)" stroke="var(--ink-soft)" stroke-width="1.2"/>
          <text x="156" y="159" text-anchor="middle" font-size="8.4" font-weight="800" fill="var(--ink)">Cuisine</text>
          <!-- Pas quotidiens vers D -->
          <line x1="176" y1="194" x2="186" y2="194" stroke="var(--forest)" stroke-width="2" stroke-dasharray="3 2"/>
        </g>

        <!-- Mur en pierre plein Sud (gauche de A) + ondes de chaleur -->
        <g>
          <rect x="306" y="148" width="18" height="66" rx="2" fill="#B5A68E" stroke="#5E5244" stroke-width="1.6"/>
          <line x1="306" y1="164" x2="324" y2="164" stroke="#5E5244" stroke-width="1"/>
          <line x1="306" y1="182" x2="324" y2="182" stroke="#5E5244" stroke-width="1"/>
          <line x1="306" y1="198" x2="324" y2="198" stroke="#5E5244" stroke-width="1"/>
          <!-- Ondes thermiques -->
          <path d="M 329 164 Q 335 172 329 180 M 335 160 Q 341 172 335 184" fill="none" stroke="var(--terracotta)" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
          <text x="315" y="141" text-anchor="middle" font-size="8.8" font-weight="800" fill="var(--terracotta)">+3 °C</text>
        </g>

        <!-- Flux d'air froid nocturne descendant vers le creux C -->
        <path d="M 456 226 Q 535 250, 598 282" fill="none" stroke="#4B86B4" stroke-width="2" stroke-dasharray="5 4" opacity="0.8"/>
        <path d="M 588 275 L 600 283 L 587 287" fill="none" stroke="#4B86B4" stroke-width="2" stroke-linecap="round"/>
        <!-- Poche de gel derrière le mur plein -->
        <ellipse cx="658" cy="296" rx="52" ry="18" fill="#4B86B4" opacity="0.22"/>
        <text x="650" y="326" text-anchor="middle" font-size="9.5" font-weight="800" fill="#4B7BB5">❄ Poche de gel (−3 °C)</text>

        <!-- Mur plein bloquant le bas de pente + tourbillon -->
        <rect x="716" y="234" width="18" height="121" fill="#8C8375" stroke="#4F4940" stroke-width="1.6"/>
        <text x="725" y="227" text-anchor="middle" font-size="8.4" font-weight="700" fill="var(--ink-soft)">Mur plein</text>
        <!-- Tourbillon -->
        <path d="M 686 240 C 704 230, 712 250, 694 256 C 682 258, 684 244, 696 246" fill="none" stroke="var(--terracotta)" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>

        <!-- 5 Emplacements cliquables A..E -->
        ${slotsSvg}
      </svg>
    `;
  }

  function render() {
    const placedCount = Object.values(placements).filter(Boolean).length;
    const score = computeScore();
    const hasHedgeAtE = placements.E === "haie";
    const selectedItem = getItem(selectedItemId);

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Carte tactique interactive • Chapitre 1.3</p>
          <h3>Placement tactique : gel, vent, chaleur et zones sur votre terrain</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Aménagement validé" : `Placés : ${placedCount} / 5`}
        </span>
      </div>

      <p style="margin:0 0 0.5rem;font-size:0.92rem;color:var(--ink-soft);">
        <strong>1.</strong> Sélectionnez un élément ci-dessous, puis <strong>2.</strong> cliquez directement sur un emplacement (<strong>A à E</strong>) sur la coupe du terrain ou sur les boutons sous la carte.
        ${selectedItem ? `<br>Sélection active : <strong style="color:var(--forest);">${selectedItem.icon} ${escapeHtml(selectedItem.label)}</strong>` : ""}
      </p>

      <div class="micro-palette" role="group" aria-label="Éléments à placer sur le terrain">
        ${ITEMS.map((item) => {
          const placedSlot = findSlotOfItem(item.id);
          const isSelected = selectedItemId === item.id;
          return `
            <button
              type="button"
              class="micro-item-btn ${isSelected ? "is-selected" : ""} ${placedSlot ? "is-placed" : ""}"
              aria-pressed="${isSelected ? "true" : "false"}"
              data-pick-item="${item.id}"
            >
              <span class="micro-item-head">
                <span>${item.icon} ${escapeHtml(item.label)}</span>
                ${placedSlot ? `<span class="micro-placed-pill">${placedSlot}</span>` : ""}
              </span>
              <span class="micro-item-sub">${escapeHtml(item.hint)}</span>
            </button>
          `;
        }).join("")}
      </div>

      <div class="micro-map-wrap">
        ${renderMapSvg()}
      </div>

      <div class="micro-slots-grid" role="group" aria-label="Emplacements accessibles A à E">
        ${SLOTS.map((s) => {
          const assigned = getItem(placements[s.id]);
          const isOk = checked && placements[s.id] === s.expected;
          const isErr = checked && placements[s.id] !== s.expected;
          return `
            <button
              type="button"
              class="micro-slot-btn ${isOk ? "is-correct" : ""} ${isErr ? "is-wrong" : ""}"
              data-slot-btn="${s.id}"
            >
              <span class="micro-slot-title">
                <span>${isOk ? "✓ " : isErr ? "✕ " : ""}${escapeHtml(s.title)}</span>
              </span>
              <span class="micro-slot-desc">${escapeHtml(s.desc)}</span>
              <span class="micro-slot-assigned ${assigned ? "" : "is-empty"}">
                ${assigned ? `${assigned.icon} ${escapeHtml(assigned.label)}` : "Vide — cliquer pour placer"}
              </span>
            </button>
          `;
        }).join("")}
      </div>

      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Protection contre le vent (mi-pente B)</span>
          <strong class="calc-kpi-val ${hasHedgeAtE ? "" : "is-danger"}">${hasHedgeAtE ? "−60 % (10× H)" : "Exposé"}</strong>
          <small>${hasHedgeAtE ? "Haie semi-perméable en E : air filtré sans tourbillons" : "Placez la haie vive côté Nord-Ouest (E)"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Gain thermique mur Sud (A)</span>
          <strong class="calc-kpi-val">+2 à +4 °C</strong>
          <small>${placements.A === "frileux" ? "Tomates & poivrons profitent du rayonnement nocturne" : "Inertie de la pierre idéale pour les frileuses"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Poche de gel bas de pente (C)</span>
          <strong class="calc-kpi-val ${placements.C === "frileux" || placements.C === "planches" ? "is-danger" : ""}">−3 °C la nuit</strong>
          <small>${placements.C === "mare" ? "Valorisé sans risque par mare / arbustes rustiques" : "Air froid piégé par le mur plein + tourbillons"}</small>
        </div>
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-micro-check ${placedCount === 0 ? "disabled" : ""}>
          Vérifier mon aménagement (${placedCount}/5 placés)
        </button>
        <button type="button" class="btn ${done ? "btn-completed" : "btn-secondary"}" data-micro-reset>
          ↺ Réinitialiser le terrain
        </button>
      </div>

      ${
        checked
          ? `
        <div class="lab-result micro-result-banner ${score >= 4 ? "" : "is-warn"}" role="status" aria-live="polite">
          <strong>${
            score === 5
              ? "✓ 5 / 5 — Aménagement microclimatique exemplaire !"
              : score >= 4
              ? `✓ ${score} / 5 — Atelier validé ! Très belle lecture du terrain.`
              : `${score} / 5 — Ajustez les emplacements signalés en rouge (objectif ≥ 4/5).`
          }</strong>
          <ul class="micro-feedback-list">
            ${SLOTS.map((s) => {
              const ok = placements[s.id] === s.expected;
              return `
                <li class="micro-feedback-item ${ok ? "is-ok" : "is-err"}">
                  <strong>${ok ? "✓" : "✕"} Emplacement ${s.id} (${escapeHtml(s.short)}) :</strong>
                  ${escapeHtml(ok ? s.okFeedback : s.errFeedback)}
                </li>
              `;
            }).join("")}
          </ul>
        </div>
      `
          : ""
      }
    `;

    // Bind item palette selection
    host.querySelectorAll("[data-pick-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.pickItem;
        selectedItemId = selectedItemId === id ? null : id;
        render();
      });
    });

    // Bind clickable SVG slots (mouse + keyboard Enter/Space)
    host.querySelectorAll("[data-svg-slot]").forEach((el) => {
      el.addEventListener("click", () => placeInSlot(el.dataset.svgSlot));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          placeInSlot(el.dataset.svgSlot);
        }
      });
    });

    // Bind accessible slot buttons below SVG
    host.querySelectorAll("[data-slot-btn]").forEach((btn) => {
      btn.addEventListener("click", () => placeInSlot(btn.dataset.slotBtn));
    });

    // Bind verify button
    host.querySelector("[data-micro-check]")?.addEventListener("click", () => {
      checked = true;
      const finalScore = computeScore();
      if (finalScore >= 4 && !done) {
        done = true;
        recordExerciseComplete(EXERCISE_ID, { score: finalScore });
      }
      render();
    });

    // Bind reset button
    host.querySelector("[data-micro-reset]")?.addEventListener("click", () => {
      placements = { A: null, B: null, C: null, D: null, E: null };
      selectedItemId = ITEMS[0].id;
      checked = false;
      render();
    });
  }

  render();
}
