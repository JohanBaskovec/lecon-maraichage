import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-tri-familles"]');

if (host) {
  const EXERCISE_ID = "atelier-tri-familles";
  const MIN_PASS = 9;

  const FAMILIES = [
    { id: "solanacees", name: "Solanacées", color: "#c44d34", icon: "🍅", clue: "Fleur en étoile • gourmandes" },
    { id: "brassicacees", name: "Brassicacées", color: "#2f7a4d", icon: "🥦", clue: "Fleur en croix • ex-Crucifères (choux)" },
    { id: "apiacees", name: "Apiacées", color: "#d4842a", icon: "🥕", clue: "Fleur en ombelle • aromatiques" },
    { id: "alliacees", name: "Allioïdées (Amaryllidacées)", color: "#7e57a8", icon: "🧅", clue: "Ex-Alliacées • bulbe ou fût soufré" },
    { id: "fabacees", name: "Fabacées", color: "#2e856e", icon: "🫘", clue: "Gousses • fixent l'azote" },
    { id: "cucurbitacees", name: "Cucurbitacées", color: "#b59226", icon: "🎃", clue: "Coureuses à vrilles • compost" },
    { id: "amaranthacees", name: "Amaranthacées", color: "#a83c5e", icon: "🥬", clue: "Ex-Chénopodiacées • besoins moyens" },
  ];

  const FAMILY_MAP = Object.fromEntries(FAMILIES.map((f) => [f.id, f]));

  const VEGETABLES = [
    {
      id: "pomme-de-terre",
      name: "Pomme de terre",
      emoji: "🥔",
      teaser: "Tubercule souterrain, feuillage riche en glycoalcaloïdes (solanine).",
      family: "solanacees",
      rotationClue:
        "Même famille que la tomate et l'aubergine : elles partagent doryphores, maladies du sol (verticilliose, alternariose) et repousses de tubercules porteuses de mildiou — jamais l'une après l'autre !",
    },
    {
      id: "radis",
      name: "Radis",
      emoji: "🔴",
      teaser: "Petite racine croquante récoltée en 21 à 30 jours.",
      family: "brassicacees",
      rotationClue:
        "Cousin express des choux et du navet : partage les altises et la hernie du chou, évitez de le semer juste avant ou après un chou.",
    },
    {
      id: "fenouil",
      name: "Fenouil",
      emoji: "🌿",
      teaser: "Faux-bulbe croquant (gaines foliaires charnues) au goût anisé et feuillage plumeux.",
      family: "apiacees",
      rotationClue:
        "Même famille que la carotte, le céleri et le persil : plante à ombelle qui attire les insectes auxiliaires, à alterner avec d'autres familles.",
    },
    {
      id: "poireau",
      name: "Poireau",
      emoji: "🥬",
      teaser: "Long fût blanc surmonté de feuilles plates en éventail.",
      family: "alliacees",
      rotationClue:
        "Cousin de l'oignon, de l'ail et de l'échalote : ne les faites jamais suivre sur la même planche pour couper le cycle de la pourriture blanche, des nématodes et de la mouche mineuse.",
    },
    {
      id: "betterave",
      name: "Betterave",
      emoji: "🟣",
      teaser: "Organe souterrain rond et sucré (racine/hypocotyle) au feuillage à nervures pourpres.",
      family: "amaranthacees",
      rotationClue:
        "Même famille que l'épinard et la blette (ex-Chénopodiacées) : besoins moyens, à placer ensemble en année 3 pour ne faire revenir les Amaranthacées qu'une fois tous les 4 ans.",
    },
    {
      id: "feve",
      name: "Fève",
      emoji: "🫛",
      teaser: "Grandes gousses charnues semées dès la fin de l'hiver.",
      family: "fabacees",
      rotationClue:
        "Légumineuse fixatrice d'azote atmosphérique via ses nodosités : un excellent précédent qui enrichit le sol avant choux, courges ou tomates !",
    },
    {
      id: "courgette",
      name: "Courgette",
      emoji: "🥒",
      teaser: "Grandes feuilles découpées, fleurs jaune d'or comestibles.",
      family: "cucurbitacees",
      rotationClue:
        "Grande gourmande en compost mûr comme les potimarrons et concombres : parfaite en tête de rotation (année 1) sur une planche bien nourrie.",
    },
    {
      id: "aubergine",
      name: "Aubergine",
      emoji: "🍆",
      teaser: "Fruit violet brillant, très frileux, fleur étoilée mauve.",
      family: "solanacees",
      rotationClue:
        "Cousine de la tomate, du poivron et de la pomme de terre : attendez 3 à 4 ans avant de remettre une Solanacée au même endroit (verticilliose, alternariose, nématodes).",
    },
    {
      id: "navet",
      name: "Navet",
      emoji: "⚪",
      teaser: "Racine ronde bicolore blanc et violet, feuillage un peu rêche.",
      family: "brassicacees",
      rotationClue:
        "Racine de la famille des choux : sensible aux altises et à la mouche du chou, donc jamais en succession avec radis, roquette ou brocoli.",
    },
    {
      id: "carotte",
      name: "Carotte",
      emoji: "🥕",
      teaser: "Racine pivotante profonde au feuillage finement découpé.",
      family: "apiacees",
      rotationClue:
        "Déteste le fumier frais (qui fait fourcher sa racine) : placez-la en 2ᵉ année après une culture gourmande, loin du céleri et du panais.",
    },
    {
      id: "epinard",
      name: "Épinard",
      emoji: "🍃",
      teaser: "Feuilles vert sombre tendres, culture fraîche de printemps ou d'automne.",
      family: "amaranthacees",
      rotationClue:
        "Cousin direct de la betterave et de la blette : parfait en culture dérobée d'intersaison, en évitant de succéder à une autre Amaranthacée.",
    },
    {
      id: "echalote",
      name: "Échalote",
      emoji: "🧅",
      teaser: "Touffe de bulbes cuivrés récoltés au cœur de l'été.",
      family: "alliacees",
      rotationClue:
        "Même famille que l'ail, l'oignon et le poireau : aime les sols sobres sans fumier ni compost frais (qui favorisent les pourritures du collet et la mouche de l'oignon) — idéale en année 2 après une culture gourmande.",
    },
  ];

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  let deck = shuffle(VEGETABLES);
  let idx = 0;
  let score = 0;
  let streak = 0;
  let bestStreak = 0;
  let chosenFamily = null; // null while waiting for answer
  let history = []; // { veg, chosen, ok }
  let completed = isExerciseCompletedLocal(EXERCISE_ID);

  function selectFamily(familyId) {
    if (chosenFamily !== null || idx >= deck.length) return;
    const veg = deck[idx];
    const ok = familyId === veg.family;
    chosenFamily = familyId;
    if (ok) {
      score += 1;
      streak += 1;
      if (streak > bestStreak) bestStreak = streak;
    } else {
      streak = 0;
    }
    history.push({ veg, chosen: familyId, ok });
    render();
    const nextBtn = host.querySelector("[data-next]");
    if (nextBtn) nextBtn.focus();
  }

  async function nextCard() {
    if (chosenFamily === null) return;
    idx += 1;
    chosenFamily = null;
    if (idx >= deck.length && score >= MIN_PASS) {
      completed = true;
      await recordExerciseComplete(EXERCISE_ID, { score, total: deck.length, bestStreak });
    }
    render();
    const stage = host.querySelector("[data-sort-stage]");
    if (stage) stage.focus();
  }

  function resetGame() {
    deck = shuffle(VEGETABLES);
    idx = 0;
    score = 0;
    streak = 0;
    bestStreak = 0;
    chosenFamily = null;
    history = [];
    render();
    const stage = host.querySelector("[data-sort-stage]");
    if (stage) stage.focus();
  }

  // Scoped keyboard navigation when user is interacting inside the widget
  host.addEventListener("keydown", (ev) => {
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (idx >= deck.length) {
      if (ev.key === "Enter") {
        const replay = host.querySelector("[data-replay]");
        if (replay && document.activeElement !== replay) {
          ev.preventDefault();
          resetGame();
        }
      }
      return;
    }
    if (chosenFamily === null) {
      const n = Number(ev.key);
      if (n >= 1 && n <= FAMILIES.length) {
        ev.preventDefault();
        selectFamily(FAMILIES[n - 1].id);
      }
    } else if (ev.key === "Enter" || ev.key === "ArrowRight") {
      ev.preventDefault();
      nextCard();
    }
  });

  function renderFinish() {
    const total = deck.length;
    const passed = score >= MIN_PASS;

    const recapRows = history
      .map((item) => {
        const fam = FAMILY_MAP[item.veg.family];
        const picked = FAMILY_MAP[item.chosen];
        return `
          <div style="
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:0.6rem;
            padding:0.48rem 0.7rem;
            border-radius:var(--radius-sm);
            background:${item.ok ? "var(--forest-tint)" : "var(--terracotta-tint)"};
            border:1px solid ${item.ok ? "var(--forest-border)" : "var(--terracotta-border)"};
            font-size:0.86rem;
          ">
            <span>
              <strong>${item.ok ? "✓" : "✕"} ${escapeHtml(item.veg.name)}</strong>
              ${
                !item.ok
                  ? `<small style="display:block;color:var(--ink-soft);">Votre choix : ${escapeHtml(picked.name)}</small>`
                  : ""
              }
            </span>
            <span style="display:inline-flex;align-items:center;gap:0.35rem;font-weight:700;color:var(--ink);white-space:nowrap;">
              <span style="width:9px;height:9px;border-radius:999px;background:${fam.color};display:inline-block;"></span>
              ${escapeHtml(fam.name)}
            </span>
          </div>
        `;
      })
      .join("");

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Jeu de tri express • Chapitre 4.1</p>
          <h3>Bilan botanique : ${score} / ${total} légume${score > 1 ? "s" : ""} bien classé${score > 1 ? "s" : ""}</h3>
        </div>
        <span class="lab-badge ${completed ? "is-done" : ""}" aria-live="polite">
          ${completed ? "✓ Familles maîtrisées" : `${MIN_PASS} / ${total} requis`}
        </span>
      </div>

      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Score final</span>
          <strong class="calc-kpi-val">${score} / ${total}</strong>
          <small>${Math.round((score / total) * 100)} % de réussite</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Meilleure série</span>
          <strong class="calc-kpi-val">🔥 ${bestStreak}</strong>
          <small>Bonne${bestStreak > 1 ? "s" : ""} réponse${bestStreak > 1 ? "s" : ""} d'affilée</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Statut rotation</span>
          <strong class="calc-kpi-val">${passed ? "Prêt !" : "À affiner"}</strong>
          <small>${passed ? "Seuil ≥ 9/12 atteint" : "Visez au moins 9/12"}</small>
        </div>
      </div>

      <div class="lab-feedback ${passed ? "is-ok" : "is-warn"}" role="status">
        ${
          score === total
            ? "Sans faute ! Vous connaissez les 7 grandes familles potagères sur le bout des doigts : impossible de planter une pomme de terre juste après une tomate ou un navet après un chou."
            : passed
              ? `Bravo (${score}/${total}) ! Vous avez validé l'atelier : gardez un œil sur les quelques cousins pièges en rouge ci-dessous pour blinder vos rotations.`
              : `Bon entraînement (${score}/${total}) ! Relisez les familles en rouge ci-dessous (les grands pièges sont souvent Radis/Navet en Brassicacées, Pomme de terre en Solanacées et Betterave/Épinard en Amaranthacées), puis retentez pour décrocher 9/12 !`
        }
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0.5rem;margin:1rem 0;">
        ${recapRows}
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-replay>Rejouer (nouvel ordre)</button>
      </div>
    `;

    host.querySelector("[data-replay]")?.addEventListener("click", resetGame);
  }

  function render() {
    if (idx >= deck.length) {
      renderFinish();
      return;
    }

    const veg = deck[idx];
    const total = deck.length;
    const pct = Math.round(((idx + (chosenFamily ? 1 : 0)) / total) * 100);
    const rightFam = FAMILY_MAP[veg.family];
    const isOk = chosenFamily === veg.family;

    const famButtonsHtml = FAMILIES.map((fam, i) => {
      const isPicked = chosenFamily === fam.id;
      const isRight = chosenFamily !== null && fam.id === veg.family;
      const isWrongPicked = isPicked && !isRight;

      let border = "var(--rule-strong)";
      let bg = "var(--card)";
      let opacity = "1";
      if (isRight) {
        border = "var(--forest)";
        bg = "var(--forest-tint)";
      } else if (isWrongPicked) {
        border = "var(--terracotta)";
        bg = "var(--terracotta-tint)";
      } else if (chosenFamily !== null) {
        opacity = "0.55";
      }

      return `
        <button
          type="button"
          data-fam="${fam.id}"
          ${chosenFamily !== null ? "disabled" : ""}
          style="
            text-align:left;
            padding:0.62rem 0.78rem;
            border-radius:var(--radius-sm);
            border:1.5px solid ${border};
            background:${bg};
            color:var(--ink);
            opacity:${opacity};
            cursor:${chosenFamily !== null ? "default" : "pointer"};
            font-family:inherit;
            transition:all 0.14s ease;
            display:flex;
            align-items:flex-start;
            gap:0.55rem;
          "
        >
          <span style="
            width:12px;
            height:12px;
            border-radius:999px;
            background:${fam.color};
            flex-shrink:0;
            margin-top:0.25rem;
            box-shadow:0 0 0 2px var(--paper);
          "></span>
          <span style="flex:1;min-width:0;">
            <strong style="display:flex;align-items:center;justify-content:space-between;gap:0.35rem;font-size:0.93rem;color:var(--ink);">
              <span>${fam.icon} ${escapeHtml(fam.name)}</span>
              <span style="font-size:0.72rem;font-weight:700;color:var(--ink-muted);padding:0.05rem 0.35rem;border-radius:4px;background:var(--paper-warm);">${i + 1}</span>
            </strong>
            <small style="display:block;font-size:0.78rem;color:var(--ink-soft);margin-top:0.12rem;">${escapeHtml(fam.clue)}</small>
          </span>
        </button>
      `;
    }).join("");

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Jeu de tri express • Chapitre 4.1</p>
          <h3>Jeu de tri express : classez 12 légumes dans leur famille botanique !</h3>
        </div>
        <span class="lab-badge ${completed ? "is-done" : ""}" aria-live="polite">
          ${completed ? "✓ Atelier validé" : `Objectif : ≥ ${MIN_PASS} / ${total}`}
        </span>
      </div>

      <!-- HUD: progress, score & live streak -->
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;margin-bottom:0.5rem;font-size:0.88rem;">
        <strong style="color:var(--ink);">Carte ${idx + 1} / ${total}</strong>
        <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;">
          <span style="padding:0.2rem 0.6rem;border-radius:999px;background:var(--paper-warm);color:var(--ink);font-weight:700;">
            Score : ${score} / ${idx + (chosenFamily ? 1 : 0)}
          </span>
          <span style="
            padding:0.2rem 0.65rem;
            border-radius:999px;
            background:${streak >= 2 ? "var(--ochre-tint)" : "var(--paper-warm)"};
            border:1px solid ${streak >= 2 ? "var(--ochre-border)" : "var(--rule)"};
            color:${streak >= 2 ? "var(--ink)" : "var(--ink-soft)"};
            font-weight:700;
          ">
            ${streak >= 2 ? "🔥" : "🌱"} Série : ${streak}
          </span>
        </div>
      </div>

      <div class="gauge-bar" style="height:8px;margin-bottom:1.1rem;" aria-hidden="true">
        <div class="gauge-fill" style="width:${pct}%;"></div>
      </div>

      <!-- Active vegetable flashcard -->
      <div
        data-sort-stage
        tabindex="-1"
        style="
          padding:1.2rem 1.3rem;
          border-radius:var(--radius-md);
          background:var(--paper);
          border:1.5px solid ${chosenFamily ? (isOk ? "var(--forest)" : "var(--terracotta)") : "var(--rule-strong)"};
          text-align:center;
          margin-bottom:1.05rem;
          outline:none;
        "
      >
        <div style="font-size:2.3rem;line-height:1.1;margin-bottom:0.35rem;" aria-hidden="true">${veg.emoji}</div>
        <div style="font-family:var(--font-serif);font-size:1.55rem;font-weight:700;color:var(--ink);line-height:1.2;">
          ${escapeHtml(veg.name)}
        </div>
        <p style="margin:0.35rem 0 0;font-size:0.9rem;color:var(--ink-soft);">
          ${escapeHtml(veg.teaser)}
        </p>
      </div>

      <!-- 7 botanical family choices -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:0.55rem;margin-bottom:0.85rem;">
        ${famButtonsHtml}
      </div>

      ${
        chosenFamily !== null
          ? `<div class="lab-feedback ${isOk ? "is-ok" : "is-warn"}" role="status" aria-live="polite">
              <strong>${
                isOk
                  ? `✓ Bravo ! ${escapeHtml(veg.name)} appartient bien aux ${escapeHtml(rightFam.name)}.`
                  : `✕ Piège classique ! ${escapeHtml(veg.name)} fait partie des ${escapeHtml(rightFam.name)}.`
              }</strong>
              <div style="margin-top:0.25rem;">${escapeHtml(veg.rotationClue)}</div>
            </div>
            <div class="lab-actions-row">
              <button type="button" class="btn btn-primary" data-next>
                ${idx + 1 < total ? "Légume suivant →" : "Voir le bilan →"}
              </button>
              <span style="font-size:0.82rem;color:var(--ink-muted);">Astuce clavier : touches 1–7 puis Entrée</span>
            </div>`
          : `<p style="margin:0.25rem 0 0;font-size:0.82rem;color:var(--ink-muted);">Cliquez sur la bonne famille (ou appuyez sur les touches <strong>1</strong> à <strong>7</strong>).</p>`
      }
    `;

    host.querySelectorAll("[data-fam]").forEach((btn) => {
      btn.addEventListener("click", () => selectFamily(btn.dataset.fam));
    });

    host.querySelector("[data-next]")?.addEventListener("click", nextCard);
  }

  render();
}
