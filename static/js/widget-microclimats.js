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
        background: var(--forest-solid);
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
        "Parfait ! Le mur en pierre plein Sud agit comme un accumulateur de chaleur (+2 à +4 °C la nuit) : idéal pour avancer les tomates, poivrons et aubergines de 2 à 3 semaines (pensez simplement à décaler la planche de 40–50 cm et à bien pailler/arroser contre l'effet parapluie et les coups de chaud estivaux).",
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
      short: "Creux gel −3 °C / tourbillons",
      desc: "Poche de gel par nuit claire sans vent (−3 °C) : l'air froid s'accumule en amont du mur plein qui fait barrage ; par temps venteux, un mur plein crée aussi des tourbillons violents.",
      expected: "mare",
      svgX: 650,
      svgY: 274,
      okFeedback:
        "Bien vu ! Par nuit claire et calme, l'air froid plus dense dévale la pente et reste piégé en amont du mur plein (−3 °C) ; par temps venteux, un mur plein engendre en outre des turbulences brutales : on y place une mare ou des arbustes très rustiques, jamais des frileuses !",
      errFeedback:
        "Danger de gel tardif par nuit calme (−3 °C contre le barrage du mur plein) et de turbulences par temps venteux ! Il faut absolument y éviter les légumes frileux et réserver ce creux à une mare ou des arbustes rustiques.",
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

  const PIN_POS = {
    E: { left: 16, top: 38, zone: "Crête NO" },
    A: { left: 34, top: 50, zone: "Mur Sud" },
    B: { left: 55, top: 43, zone: "Mi-pente" },
    C: { left: 72, top: 68, zone: "Creux gel" },
    D: { left: 85, top: 34, zone: "Zone 1" },
  };

  function renderMapSvg() {
    const hasHedgeAtE = placements.E === "haie";
    const windSpeed = hasHedgeAtE ? "13 km/h (−60 % en zone abritée 3–5× H)" : "32 km/h (non abrité)";
    const frostWarnInC = placements.C === "frileux" || placements.C === "planches";

    const pinsHtml = SLOTS.map((s) => {
      const assigned = getItem(placements[s.id]);
      const isOk = checked && placements[s.id] === s.expected;
      const isErr = checked && placements[s.id] !== s.expected;
      const pos = PIN_POS[s.id];
      const stateCls = isOk
        ? "is-correct"
        : isErr
        ? "is-wrong"
        : assigned
        ? "is-placed"
        : selectedItemId
        ? "is-target"
        : "";
      const badgeLabel = isOk ? `✓ ${s.id}` : isErr ? `✕ ${s.id}` : s.id;
      const subLabel = assigned ? `${assigned.icon} ${assigned.shortLabel}` : pos.zone;

      return `
        <button
          type="button"
          class="micro-pin ${stateCls}"
          style="left:${pos.left}%;top:${pos.top}%;"
          data-svg-slot="${s.id}"
          aria-label="${escapeHtml(s.title)}${assigned ? ` — contient : ${escapeHtml(assigned.label)}` : " — vide"}"
        >
          <span class="micro-pin-badge">${badgeLabel}</span>
          <span class="micro-pin-label">${escapeHtml(subLabel)}</span>
        </button>
      `;
    }).join("");

    return `
      <div class="micro-hud-strip" aria-live="polite">
        <span class="micro-hud-pill ${hasHedgeAtE ? "is-ok" : "is-warn"}">
          💨 Vent B : <strong>${escapeHtml(windSpeed)}</strong>
        </span>
        <span class="micro-hud-pill is-warm">
          ☀ Mur Sud A : <strong>+2 à +4 °C</strong>
        </span>
        <span class="micro-hud-pill ${frostWarnInC ? "is-danger" : "is-cold"}">
          ❄ Creux C : <strong>−3 °C ${frostWarnInC ? "⚠ GEL !" : "(nuit)"}</strong>
        </span>
      </div>
      <div class="micro-watercolor-stage">
        <img
          src="/static/img/atelier-microclimats-terrain.webp"
          alt="Coupe panoramique aquarelle d'un terrain en pente avec crête Nord-Ouest, mur en pierre Sud, mi-pente ensoleillée, creux de gel et porte de cuisine"
          width="1300"
          height="726"
          loading="lazy"
          decoding="async"
        />
        ${pinsHtml}
      </div>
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
          <p class="lab-kicker">Carte tactique interactive • Chapitre 1.5</p>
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
          <strong class="calc-kpi-val ${hasHedgeAtE ? "" : "is-danger"}">${hasHedgeAtE ? "−60 % (zone 3–5× H)" : "Exposé"}</strong>
          <small>${hasHedgeAtE ? "Haie semi-perméable en E : pic à 3–5× H, abri jusqu'à 10–15× H" : "Placez la haie vive côté Nord-Ouest (E)"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Gain thermique mur Sud (A)</span>
          <strong class="calc-kpi-val">+2 à +4 °C</strong>
          <small>${placements.A === "frileux" ? "Tomates & poivrons profitent du rayonnement nocturne" : "Inertie de la pierre idéale pour les frileuses"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Poche de gel bas de pente (C)</span>
          <strong class="calc-kpi-val ${placements.C === "frileux" || placements.C === "planches" ? "is-danger" : ""}">−3 °C la nuit</strong>
          <small>${placements.C === "mare" ? "Valorisé sans risque par mare / arbustes rustiques" : "Air froid piégé en amont du mur par nuit calme (turbulences par vent fort)"}</small>
        </div>
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-micro-check ${placedCount === 0 ? "disabled" : ""}>
          Vérifier mon aménagement (${placedCount}/5 placé${placedCount > 1 ? "s" : ""})
        </button>
        <button type="button" class="btn btn-secondary" data-micro-reset>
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

    // Bind clickable map pin buttons
    host.querySelectorAll("[data-svg-slot]").forEach((el) => {
      el.addEventListener("click", () => placeInSlot(el.dataset.svgSlot));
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
