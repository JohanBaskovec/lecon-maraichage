import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-profondeur-repiquage"]');

if (host) {
  const EXERCISE_ID = "atelier-profondeur-repiquage";
  const MIN_SOLVED = 4;

  // Soil surface Y coordinate in SVG (viewBox 0 0 360 290) for levels 1..5
  const LEVEL_META = {
    5: {
      soilY: 108,
      short: "Très profond (+10–12 cm)",
      desc: "Jusqu'à la base des feuilles vertes (au plantoir)",
    },
    4: {
      soilY: 142,
      short: "Tige enterrée (+5–8 cm)",
      desc: "Jusqu'aux cotylédons / premières vraies feuilles",
    },
    3: {
      soilY: 178,
      short: "Ras exact du collet (0 cm)",
      desc: "Cœur / bourgeon central juste au niveau du sol",
    },
    2: {
      soilY: 196,
      short: "Collet hors sol (+0,5–1 cm)",
      desc: "Motte légèrement surélevée, collet bien dégagé",
    },
    1: {
      soilY: 228,
      short: "Trop haut (−2 cm)",
      desc: "Haut de la motte et racines exposés à l'air libre",
    },
  };

  const CROPS = [
    {
      id: "tomate",
      name: "Tomate",
      badge: "Solanacée",
      startLevel: 2,
      ideal: 4,
      hint: "Observez sa tige (souvent marquée de petites bosses basales) : elle cache un précieux super-pouvoir racinaire.",
      idealLabel: "Jusqu'aux premières vraies feuilles (+6–8 cm)",
      okMsg:
        "Parfait ! Enterrée profondément jusqu'aux premières vraies feuilles (en retirant les cotylédons), la tige de la tomate émet un deuxième étage de racines adventives depuis ses tissus internes et petites bosses basales (les poils de surface sont des trichomes épidermiques, pas des ébauches racinaires), ce qui double son ancrage et sa résistance à la sécheresse.",
      shallowMsg:
        "Pas assez profond ! Plantée trop haut, la tomate reste dépendante de sa petite motte initiale : vous perdez son atout n° 1 — les racines adventives qui poussent le long de la tige enterrée.",
      deepMsg:
        "Trop profond ! À cette hauteur, vous enterrez le feuillage actif et le bourgeon terminal : les feuilles humides pourrissent au contact de la terre et le plant étouffe.",
      callouts: [
        { y: 78, label: "Bourgeon apical" },
        { y: 136, label: "1ʳᵉˢ vraies feuilles" },
        { y: 158, label: "Cotylédons" },
        { y: 184, label: "Collet" },
        { y: 222, label: "Motte & racines" },
      ],
    },
    {
      id: "laitue",
      name: "Laitue",
      badge: "Astéracée",
      startLevel: 4,
      ideal: 2,
      hint: "Son collet est très sensible à l'humidité stagnante et aux champignons de surface.",
      idealLabel: "Collet strictement au-dessus du sol (motte affleurante / légèrement surélevée)",
      okMsg:
        "Exact ! Chez la laitue, on laisse la motte affleurer voire dépasser de 0,5 à 1 cm : le collet reste au sec et bien ventilé, ce qui évite la pourriture grise (Botrytis) et la sclérotiniose (Sclerotinia).",
      shallowMsg:
        "Trop haut ! Les racines de la motte sont carrément à l'air libre : elles vont sécher en quelques heures au premier coup de vent ou de soleil.",
      deepMsg:
        "Danger de pourriture ! Si le collet et la base des feuilles touchent la terre humide, la pourriture grise (Botrytis) s'installe rapidement et fait fondre la salade.",
      callouts: [
        { y: 120, label: "Rosette de feuilles" },
        { y: 176, label: "Collet fragile" },
        { y: 204, label: "Haut de la motte" },
        { y: 236, label: "Racines fines" },
      ],
    },
    {
      id: "poireau",
      name: "Poireau",
      badge: "Amaryllidacée (Allioïdée)",
      startLevel: 2,
      ideal: 5,
      hint: "Que recherche-t-on dans un beau poireau ? Un long fût blanc, tendre et protégé de la lumière !",
      idealLabel: "Enfoncé au plantoir sur 10–12 cm (jusqu'à la base des feuilles vertes)",
      okMsg:
        "Impeccable ! Enfoncé sur 10–12 cm dans un trou au plantoir (sans tasser la terre dedans : un arrosage au goulot fait couler la terre fine sur les racines), le fût reste à l'obscurité et blanchit sur toute sa hauteur.",
      shallowMsg:
        "Trop superficiel ! Exposée à la lumière du jour, la base du poireau verdit et durcit : vous récolterez un fût très court et fibreux avec peu de blanc.",
      deepMsg: "",
      callouts: [
        { y: 74, label: "Feuilles vertes" },
        { y: 108, label: "Base du « V » vert" },
        { y: 150, label: "Fût à blanchir" },
        { y: 204, label: "Plateau racinaire" },
        { y: 238, label: "Racines habillées" },
      ],
    },
    {
      id: "chou",
      name: "Chou",
      badge: "Brassicacée",
      startLevel: 2,
      ideal: 4,
      hint: "Un chou adulte pèse lourd et offre une forte prise au vent : pensez à la stabilité de sa tige.",
      idealLabel: "Tige enterrée jusqu'aux cotylédons / premières feuilles",
      okMsg:
        "Bien joué ! Enterrer la tige du chou jusqu'aux cotylédons / premières feuilles stabilise solidement le plant contre le vent, évite le déchaussement et limite le balancement qui blesse le collet.",
      shallowMsg:
        "Pas assez enterré ! Avec une tige grêle exposée, le chou se couche au premier coup de vent ou bascule sous le poids de sa future pomme.",
      deepMsg:
        "Trop profond ! Ne recouvrez jamais le bourgeon central (le cœur) du chou : enseveli sous la terre humide, il devient borgne et ne pourra plus former de pomme.",
      callouts: [
        { y: 96, label: "Cœur (à dégager)" },
        { y: 138, label: "1ʳᵉˢ feuilles" },
        { y: 154, label: "Cotylédons" },
        { y: 184, label: "Collet" },
        { y: 224, label: "Motte & racines" },
      ],
    },
    {
      id: "fraisier",
      name: "Fraisier",
      badge: "Rosacée",
      startLevel: 5,
      ideal: 3,
      hint: "Tout se joue au millimètre autour de son cœur (le bourgeon central d'où partent les feuilles).",
      idealLabel: "Cœur (bourgeon central) au ras exact du sol",
      okMsg:
        "Au millimètre près ! Le fraisier a les racines totalement en terre et son cœur (bourgeon central) posé exactement au ras du sol : il respire sans sécher ni pourrir.",
      shallowMsg:
        "Trop haut ! Les racines supérieures sont à l'air libre : le fraisier sèche très vite, végète et ne produit presque pas de fruits.",
      deepMsg:
        "Trop profond ! Le cœur (bourgeon central) est recouvert de terre : dès les premiers arrosages ou pluies, il étouffe et pourrit.",
      callouts: [
        { y: 112, label: "Feuilles trifoliées" },
        { y: 176, label: "Cœur / bourgeon" },
        { y: 204, label: "Collet racinaire" },
        { y: 238, label: "Chevelu racinaire" },
      ],
    },
  ];

  let activeIdx = 0;
  const levels = Object.fromEntries(CROPS.map((c) => [c.id, c.startLevel]));
  const feedbackByCrop = {}; // { [id]: { ok: boolean, msg: string } }
  let completed = isExerciseCompletedLocal(EXERCISE_ID);
  const solved = new Set(completed ? CROPS.map((c) => c.id) : []);

  const CROP_SOIL_HEIGHTS = {
    tomate: { 1: 12, 2: 24, 3: 38, 4: 60, 5: 76 },
    laitue: { 1: 22, 2: 39, 3: 50, 4: 62, 5: 74 },
    poireau: { 1: 15, 2: 26, 3: 39, 4: 50, 5: 61 },
    chou: { 1: 18, 2: 33, 3: 43, 4: 53, 5: 68 },
    fraisier: { 1: 18, 2: 29, 3: 41, 4: 54, 5: 68 },
  };

  function renderPlantSvg(crop, level) {
    const heights = CROP_SOIL_HEIGHTS[crop.id] || CROP_SOIL_HEIGHTS.tomate;
    const hPct = heights[level] ?? 38;
    const fb = feedbackByCrop[crop.id];
    const lineColor = fb ? (fb.ok ? "var(--forest)" : "var(--terracotta)") : "var(--ochre)";
    const tagBg = fb ? (fb.ok ? "var(--forest-solid)" : "#9f3322") : "#7a5410";
    const showAdvRoots = crop.id === "tomate" && level >= 4;

    return `
      <div class="rep-watercolor-stage" role="img" aria-label="Plant de ${escapeHtml(crop.name)} repiqué au niveau ${level} sur 5 (${escapeHtml(LEVEL_META[level].short)})">
        <span class="rep-air-tag" aria-hidden="true">AIR &amp; LUMIÈRE</span>
        <img
          src="/static/img/repiquage-${crop.id}.webp"
          alt="Étude botanique aquarelle d'un jeune plant de ${escapeHtml(crop.name)} racines nues ou en motte"
          width="900"
          height="672"
          loading="lazy"
          decoding="async"
        />
        <div class="rep-soil-curtain" style="height:${hPct}%;border-top-color:${lineColor};">
          <span class="rep-soil-tag" style="background:${tagBg};">Niveau du sol · ${level}/5</span>
          ${
            showAdvRoots
              ? `<span class="rep-adv-badge">+ Racines adventives sur la tige enterrée</span>`
              : ""
          }
          <span class="rep-ground-tag" aria-hidden="true">TERRE / SOL</span>
        </div>
      </div>
    `;
  }

  function render() {
    const crop = CROPS[activeIdx];
    const level = levels[crop.id];
    const fb = feedbackByCrop[crop.id] || null;
    const solvedCount = solved.size;

    const tabsHtml = CROPS.map((c, i) => {
      const isActive = i === activeIdx;
      const isSolved = solved.has(c.id);
      return `
        <button
          type="button"
          class="preset-btn ${isActive ? "is-active" : ""}"
          role="tab"
          data-tab="${i}"
          aria-selected="${isActive ? "true" : "false"}"
        >
          ${isSolved ? "✓ " : ""}${escapeHtml(c.name)}
        </button>
      `;
    }).join("");

    // Stacked depth stops from 5 (top) down to 1 (bottom) matching soil surface movement
    const depthButtonsHtml = [5, 4, 3, 2, 1]
      .map((lv) => {
        const meta = LEVEL_META[lv];
        const active = lv === level;
        return `
          <button
            type="button"
            data-level="${lv}"
            style="
              text-align:left;
              padding:0.55rem 0.78rem;
              border-radius:var(--radius-sm);
              border:1.5px solid ${active ? "var(--forest)" : "var(--rule-strong)"};
              background:${active ? "var(--forest-tint)" : "var(--paper)"};
              color:${active ? "var(--forest-deep)" : "var(--ink)"};
              cursor:pointer;
              font-family:inherit;
              transition:all 0.14s ease;
              display:flex;
              justify-content:space-between;
              align-items:center;
              gap:0.5rem;
            "
            aria-pressed="${active ? "true" : "false"}"
          >
            <span>
              <strong style="display:block;font-size:0.88rem;">${lv}. ${escapeHtml(meta.short)}</strong>
              <small style="display:block;font-size:0.78rem;color:var(--ink-soft);">${escapeHtml(meta.desc)}</small>
            </span>
            <span style="font-weight:700;font-size:0.85rem;color:${active ? "var(--forest)" : "var(--ink-muted)"};white-space:nowrap;">
              ${active ? "◀ Sol" : ""}
            </span>
          </button>
        `;
      })
      .join("");

    const nextUnsolvedIdx = CROPS.findIndex((c, idx) => idx !== activeIdx && !solved.has(c.id));

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier interactif • Chapitre 5.2</p>
          <h3>Atelier repiquage : à quelle hauteur enterrer la tige ?</h3>
        </div>
        <span class="lab-badge ${completed ? "is-done" : ""}" aria-live="polite">
          ${completed ? `✓ Maîtrisé (${solvedCount}/${CROPS.length})` : `${solvedCount} / ${CROPS.length} plante${solvedCount > 1 ? "s" : ""} réussie${solvedCount > 1 ? "s" : ""}`}
        </span>
      </div>

      <div class="lab-tabs" role="tablist" aria-label="Choisir un légume à repiquer">
        ${tabsHtml}
      </div>

      <div style="display:flex;flex-direction:column;gap:1.05rem;">
        <div>
          <div data-svg-slot>${renderPlantSvg(crop, level)}</div>
          <p style="margin:0.6rem 0 0;font-size:0.88rem;color:var(--ink-soft);text-align:center;">
            <strong>${escapeHtml(crop.name)}</strong> (${escapeHtml(crop.badge)}) — ${escapeHtml(crop.hint)}
          </p>
        </div>

        <div style="display:flex;flex-direction:column;gap:0.65rem;">
          <label class="lab-field" style="margin-bottom:0.1rem;">
            <span>Régler la hauteur du sol : <strong data-level-val>Niveau ${level} / 5</strong></span>
            <input type="range" min="1" max="5" step="1" value="${level}" data-depth-range aria-label="Profondeur de repiquage de 1 trop haut à 5 très profond" />
          </label>
          <div data-depth-buttons style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:0.5rem;">
            ${depthButtonsHtml}
          </div>
        </div>
      </div>

      <div data-feedback-slot>
      ${
        fb
          ? `<div class="lab-feedback ${fb.ok ? "is-ok" : "is-warn"}" role="status" aria-live="polite">
              <strong>${fb.ok ? "✓ Excellent repiquage !" : "✕ Ajustez la profondeur !"}</strong>
              ${escapeHtml(fb.msg)}
              ${
                fb.ok
                  ? `<div style="margin-top:0.35rem;font-size:0.86rem;color:var(--ink-soft);"><em>Repère à retenir : ${escapeHtml(crop.idealLabel)}</em></div>`
                  : ""
              }
            </div>`
          : ""
      }
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${solved.has(crop.id) ? "btn-completed" : "btn-primary"}" data-plant>
          ${solved.has(crop.id) ? "✓ Repiquage réussi — Retester" : `Planter ce légume (${escapeHtml(crop.name)}) !`}
        </button>
        ${
          fb && fb.ok && nextUnsolvedIdx !== -1
            ? `<button type="button" class="btn btn-secondary" data-next-crop="${nextUnsolvedIdx}">Légume suivant (${escapeHtml(CROPS[nextUnsolvedIdx].name)}) →</button>`
            : ""
        }
      </div>
    `;

    function syncDepthUI(newLevel) {
      const svgSlot = host.querySelector("[data-svg-slot]");
      if (svgSlot) svgSlot.innerHTML = renderPlantSvg(crop, newLevel);
      const lvlVal = host.querySelector("[data-level-val]");
      if (lvlVal) lvlVal.textContent = `Niveau ${newLevel} / 5`;
      const fbSlot = host.querySelector("[data-feedback-slot]");
      if (fbSlot) fbSlot.innerHTML = "";
      host.querySelectorAll("[data-level]").forEach((btn) => {
        const active = Number(btn.dataset.level) === newLevel;
        btn.setAttribute("aria-pressed", active ? "true" : "false");
        btn.style.borderColor = active ? "var(--forest)" : "var(--rule-strong)";
        btn.style.background = active ? "var(--forest-tint)" : "var(--paper)";
        btn.style.color = active ? "var(--forest-deep)" : "var(--ink)";
        const indicator = btn.lastElementChild;
        if (indicator) {
          indicator.textContent = active ? "◀ Sol" : "";
          indicator.style.color = active ? "var(--forest)" : "var(--ink-muted)";
        }
      });
    }

    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeIdx = Number(btn.dataset.tab);
        render();
      });
    });

    const rangeEl = host.querySelector("[data-depth-range]");
    if (rangeEl) {
      rangeEl.addEventListener("input", () => {
        const val = Number(rangeEl.value);
        levels[crop.id] = val;
        delete feedbackByCrop[crop.id];
        syncDepthUI(val);
      });
    }

    host.querySelectorAll("[data-level]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = Number(btn.dataset.level);
        levels[crop.id] = val;
        delete feedbackByCrop[crop.id];
        if (rangeEl) rangeEl.value = String(val);
        syncDepthUI(val);
      });
    });

    host.querySelector("[data-plant]")?.addEventListener("click", async () => {
      const chosen = levels[crop.id];
      const ok = chosen === crop.ideal;
      const msg = ok ? crop.okMsg : chosen < crop.ideal ? crop.shallowMsg : crop.deepMsg;
      feedbackByCrop[crop.id] = { ok, msg };
      if (ok) {
        solved.add(crop.id);
        if (solved.size >= MIN_SOLVED && !completed) {
          completed = true;
          await recordExerciseComplete(EXERCISE_ID, { solved: solved.size, total: CROPS.length });
        } else if (solved.size === CROPS.length) {
          await recordExerciseComplete(EXERCISE_ID, { solved: solved.size, total: CROPS.length });
        }
      }
      render();
    });

    host.querySelector("[data-next-crop]")?.addEventListener("click", (ev) => {
      activeIdx = Number(ev.currentTarget.dataset.nextCrop);
      render();
    });
  }

  render();
}
