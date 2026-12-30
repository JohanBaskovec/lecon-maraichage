import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-paillis-cn"]');

if (host) {
  const EXERCISE_ID = "atelier-paillis-cn";
  const MIN_PASS = 4;

  const MULCHES = [
    {
      id: "sol-nu",
      name: "Attendre la levée (sol nu → voile 2–3 cm)",
      short: "Attendre la levée",
      cn: null,
      cnLabel: "Sans paillis épais",
      cnPct: 0,
      cnColor: "var(--ochre)",
      tempDelta: "+3 à +5 °C",
      waterSaved: "0 % (temporaire)",
      profile: "Laisse le soleil réchauffer la terre au printemps, puis voile fin (2–3 cm) après levée.",
    },
    {
      id: "tonte",
      name: "Tonte pré-séchée en couche fine (2–3 cm)",
      short: "Tonte C/N 15",
      cn: 15,
      cnLabel: "C/N 15 • Très azoté",
      cnPct: 15,
      cnColor: "#3e9b4f",
      tempDelta: "−2 °C",
      waterSaved: "25 %",
      profile: "Pré-séchée 24–48 h, coup de fouet azoté rapide (jamais en tas frais épais !).",
    },
    {
      id: "foin",
      name: "Foin sec épais (12–15 cm)",
      short: "Foin C/N 25",
      cn: 25,
      cnLabel: "C/N 25 • Équilibré",
      cnPct: 25,
      cnColor: "#5a9c42",
      tempDelta: "−8 °C",
      waterSaved: "55 %",
      profile: "Épais, clair et nutritif : protège de la canicule tout en nourrissant la vie du sol.",
    },
    {
      id: "feuilles",
      name: "Feuilles mortes (+ voile de tonte / engrais vert)",
      short: "Feuilles mortes C/N 50",
      cn: 50,
      cnLabel: "C/N 50 • Humus doux",
      cnPct: 50,
      cnColor: "#c28b2c",
      tempDelta: "−4 °C été / +2 à +4 °C gel",
      waterSaved: "45 %",
      profile: "Bouclier hivernal anti-battance qui nourrit les vers de terre de novembre à mars.",
    },
    {
      id: "paille",
      name: "Paille de blé épaisse (12–15 cm)",
      short: "Paille C/N 80",
      cn: 80,
      cnLabel: "C/N 80 • Carboné",
      cnPct: 80,
      cnColor: "#cc7a2b",
      tempDelta: "−9 °C",
      waterSaved: "60 %",
      profile: "Très forte réflexion solaire, garde le sol frais l'été et réduit l'évaporation de ~60 % (30 à 50 % d'arrosage économisé).",
    },
    {
      id: "brf",
      name: "BRF de feuillus en surface (5–8 cm)",
      short: "BRF C/N 65",
      cn: 65,
      cnLabel: "C/N 50–70 • Ligneux fongique",
      cnPct: 65,
      cnColor: "#9c5230",
      tempDelta: "−6 °C",
      waterSaved: "55 %",
      profile: "Broyat de jeunes rameaux jamais enfoui : nourrit les champignons du sol forestier.",
    },
  ];

  const MULCH_MAP = Object.fromEntries(MULCHES.map((m) => [m.id, m]));

  const SCENARIOS = [
    {
      id: "carottes-avril",
      tab: "1. Semis carottes (avril)",
      season: "Printemps • Sol argileux 9 °C",
      prompt:
        "Vous venez de semer des carottes début avril sur un sol argileux encore froid. Quel paillis poser immédiatement sur le rang ?",
      answers: ["sol-nu"],
      okMsg:
        "Exact ! En avril sur sol argileux froid, un paillis épais agit comme un isolant thermique qui maintient le sol glacé et empêche les minuscules graines de carotte de percer. On laisse le sol nu (ou juste un voile millimétrique de compost fin) jusqu'à la levée, puis on pose un paillis léger (2–3 cm) entre les rangs.",
      wrongHints: {
        paille:
          "12–15 cm de paille en avril isolent le sol du soleil : votre argile reste froide et les graines de carotte ne traverseront jamais cette épaisseur !",
        foin:
          "Un matelas épais de foin bloque le réchauffement printanier et étouffe la levée très fine des carottes.",
        brf:
          "Le BRF (C/N ≈ 65) refroidit le sol au printemps et peut induire une faim d'azote en surface sur un semis annuel délicat.",
        feuilles:
          "Les feuilles mortes forment une couverture opaque qui empêche la lumière et la chaleur d'atteindre le semis de carottes.",
        tonte:
          "Même fine, la tonte fraîche risque de croûter sur le semis et d'attirer les limaces sur les jeunes pousses de carottes.",
      },
    },
    {
      id: "tomates-juillet",
      tab: "2. Tomates & courges (juillet)",
      season: "Été • Canicule 35 °C",
      prompt:
        "Mi-juillet, le thermomètre grimpe à 35 °C au pied de vos tomates et courges bien installées. Quel manteau épais protège au mieux le sol et l'eau ?",
      answers: ["paille", "foin"],
      okMsg:
        "Parfait ! Un épais matelas clair de paille de blé ou de foin sec (12–15 cm) réfléchit le rayonnement solaire, abaisse la température du sol de 8 à 10 °C, assure une évaporation du sol réduite de 60–70 %, soit 30 à 50 % d'économie globale d'arrosage, et limite les éclaboussures de terre porteuses de spores telluriques (alternariose, septoriose) sur les feuilles basses.",
      wrongHints: {
        "sol-nu":
          "Laisser le sol nu sous 35 °C fait grimper la terre de surface au-delà de 45 °C : la vie du sol souffre et l'eau s'évapore en quelques heures !",
        tonte:
          "Une couche fine de 2–3 cm de tonte sèche disparaît trop vite en pleine canicule et protège insuffisamment contre 35 °C.",
        feuilles:
          "En plein été, les feuilles mortes sèches s'envolent ou chauffent plus qu'un gros matelas clair de paille ou de foin (12–15 cm).",
        brf:
          "Le BRF est idéal à l'automne pour les vivaces et petits fruits, mais en juillet sur annuelles gourmandes, un paillis épais de paille ou de foin est bien plus adapté.",
      },
    },
    {
      id: "tonte-fraiche",
      tab: "3. Tonte fraîche (pelouse)",
      season: "Printemps / Été • Ressource locale",
      prompt:
        "Votre bac de tondeuse déborde d'herbe verte fraîchement coupée et très humide. Comment l'utiliser au potager sans brûler vos légumes ?",
      answers: ["tonte"],
      okMsg:
        "Bravo ! Avec un C/N très bas (≈ 15) et 80 % d'eau, la tonte fraîche posée en couche épaisse (15 cm) fermente en croûte anaérobie brûlante, imperméable et malodorante. Pré-séchée 24–48 h au soleil puis étalée en fine couche (2–3 cm), elle nourrit remarquablement les cultures !",
      wrongHints: {
        "sol-nu":
          "Pas besoin de la jeter ! Bien gérée (pré-séchée 24–48 h en couche fine de 2–3 cm), la tonte est un excellent engrais azoté gratuit.",
        paille:
          "Ici on cherche la bonne façon d'employer votre tonte fraîche riche en azote (C/N 15) sans provoquer de fermentation anaérobie.",
        foin:
          "Le foin correspond à de l'herbe fauchée haute et longuement séchée, pas à une tonte de pelouse fraîchement coupée.",
        feuilles:
          "On peut mélanger un peu de tonte aux feuilles à l'automne, mais la règle d'or pour valoriser la tonte elle-même est de la pré-sécher puis de l'étaler finement.",
        brf:
          "Le BRF est du broyat de rameaux ligneux (C/N ≈ 65), tout l'opposé de la tonte d'herbe (C/N 15) !",
      },
    },
    {
      id: "framboisiers-automne",
      tab: "4. Framboisiers (automne)",
      season: "Automne • Petits fruits vivaces",
      prompt:
        "En octobre, vous voulez pailler durablement vos rangs de framboisiers et groseilliers pour recréer leur sol forestier d'origine. Que choisir ?",
      answers: ["brf"],
      okMsg:
        "Exact ! Framboisiers, groseilliers et cassissiers sont des plantes de lisière forestière qui s'épanouissent dans un humus riche en champignons. Le BRF de feuillus (C/N ≈ 65) posé en surface sur 5–8 cm — et jamais enfoui ! — nourrit les champignons saprotrophes lignivores (basidiomycètes), qui bâtissent un humus forestier très favorable aux mycorhizes sans créer de faim d'azote.",
      wrongHints: {
        "sol-nu":
          "Les petits fruits ont des racines superficielles qui détestent le sol nu : ils ont besoin d'un humus forestier permanent.",
        tonte:
          "La tonte (C/N 15) nourrit surtout les bactéries et disparaît en quelques semaines : elle ne crée pas l'humus fongique qu'adorent les petits fruits.",
        paille:
          "La paille protège l'humidité mais reste pauvre en lignine fraîche de feuillus : le BRF imite bien mieux la litière forestière pour des vivaces.",
        foin:
          "Le foin se dégrade vite et peut apporter des graines de graminées au milieu des tiges de framboisiers difficiles à désherber.",
        feuilles:
          "Les feuilles mortes aident en complément, mais le BRF de feuillus (5–8 cm en surface) reste le roi incontesté des petits fruits grâce à sa richesse en lignine, qui nourrit durablement les champignons saprotrophes du sol.",
      },
    },
    {
      id: "planche-hiver",
      tab: "5. Planche libre (hiver)",
      season: "Novembre à mars • Repos hivernal",
      prompt:
        "Une planche potagère est récoltée fin octobre et restera libre jusqu'en mars. Comment la protéger des pluies battantes tout l'hiver ?",
      answers: ["feuilles"],
      okMsg:
        "Impeccable ! Les feuilles mortes (C/N ≈ 50) forment un manteau protecteur contre la battance et le lessivage hivernal ; accompagnées d'une fine touche de tonte (azote) ou d'un engrais vert, elles sont digérées par les vers de terre et laissent un sol grumeleux au printemps.",
      wrongHints: {
        "sol-nu":
          "Un sol nu tout l'hiver subit la battance des pluies, se tasse en croûte et perd ses nitrates par lessivage !",
        tonte:
          "Seule, une fine couche de tonte se dégrade en 2 semaines et laisse la planche nue pour tout le reste de l'hiver.",
        paille:
          "Une grosse épaisseur de paille seule (C/N 80) se dégrade lentement l'hiver et risque d'être encore trop froide et encombrante pour les semis de printemps.",
        foin:
          "Un gros tas de foin de 15 cm en plein hiver met longtemps à se réchauffer au printemps et peut abriter beaucoup de limaces et campagnols.",
        brf:
          "Le BRF (C/N ≈ 65) est surtout précieux sur vivaces/petits fruits ou appliqué finement bien avant les cultures exigeantes ; sur une planche annuelle d'hiver, les feuilles mortes (+ azote / engrais vert) s'incorporent idéalement avant mars.",
      },
    },
  ];

  let activeIdx = 0;
  const selections = {}; // { [scenarioId]: mulchId }
  let completed = isExerciseCompletedLocal(EXERCISE_ID);
  const solved = new Set(completed ? SCENARIOS.map((s) => s.id) : []);

  function render() {
    const sc = SCENARIOS[activeIdx];
    const pickedId = selections[sc.id] || null;
    const isCorrect = pickedId ? sc.answers.includes(pickedId) : false;
    const pickedMulch = pickedId ? MULCH_MAP[pickedId] : null;
    const solvedCount = solved.size;

    const tabsHtml = SCENARIOS.map((s, i) => {
      const isActive = i === activeIdx;
      const isOk = solved.has(s.id);
      const hasAttempt = Boolean(selections[s.id]);
      const prefix = isOk ? "✓ " : hasAttempt ? "✕ " : "";
      return `
        <button
          type="button"
          class="preset-btn ${isActive ? "is-active" : ""}"
          role="tab"
          data-sc-tab="${i}"
          aria-selected="${isActive ? "true" : "false"}"
        >
          ${prefix}${escapeHtml(s.tab)}
        </button>
      `;
    }).join("");

    const mulchCardsHtml = MULCHES.map((m) => {
      const isPicked = pickedId === m.id;
      const showRight = isPicked && isCorrect;
      const showWrong = isPicked && !isCorrect;

      let border = "var(--rule-strong)";
      let bg = "var(--card)";
      if (showRight) {
        border = "var(--forest)";
        bg = "var(--forest-tint)";
      } else if (showWrong) {
        border = "var(--terracotta)";
        bg = "var(--terracotta-tint)";
      }

      return `
        <button
          type="button"
          data-mulch="${m.id}"
          aria-pressed="${isPicked ? "true" : "false"}"
          style="
            text-align:left;
            padding:0.8rem 0.9rem;
            border-radius:var(--radius-md);
            border:1.5px solid ${border};
            background:${bg};
            color:var(--ink);
            cursor:pointer;
            font-family:inherit;
            transition:all 0.14s ease;
            display:flex;
            flex-direction:column;
            gap:0.45rem;
          "
        >
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.4rem;">
            <strong style="font-size:0.93rem;line-height:1.25;color:var(--ink);">${escapeHtml(m.name)}</strong>
            ${showRight ? `<span style="color:var(--forest);font-weight:800;">✓</span>` : showWrong ? `<span style="color:var(--terracotta);font-weight:800;">✕</span>` : ""}
          </div>

          <!-- C/N Gauge Bar -->
          <div>
            <div style="display:flex;justify-content:space-between;font-size:0.76rem;font-weight:700;color:var(--ink-soft);margin-bottom:0.2rem;">
              <span>${escapeHtml(m.cnLabel)}</span>
              <span>${m.cn !== null ? `${m.cn} / 100` : "Sol nu"}</span>
            </div>
            <div class="gauge-bar" style="height:6px;">
              <div class="gauge-fill" style="width:${m.cn !== null ? m.cnPct : 6}%;background:${m.cnColor};"></div>
            </div>
          </div>

          <!-- Soil temp delta & water saved -->
          <div style="display:flex;flex-wrap:wrap;gap:0.35rem;font-size:0.77rem;">
            <span style="padding:0.14rem 0.48rem;border-radius:999px;background:var(--paper-warm);color:var(--ink-soft);font-weight:600;">
              🌡 Sol : ${escapeHtml(m.tempDelta)}
            </span>
            <span style="padding:0.14rem 0.48rem;border-radius:999px;background:var(--paper-warm);color:var(--ink-soft);font-weight:600;">
              💧 Évaporation réduite : ${escapeHtml(m.waterSaved)}
            </span>
          </div>
        </button>
      `;
    }).join("");

    const nextUnsolvedIdx = SCENARIOS.findIndex((s, i) => i !== activeIdx && !solved.has(s.id));

    let feedbackHtml = "";
    if (pickedMulch) {
      const msg = isCorrect ? sc.okMsg : sc.wrongHints[pickedMulch.id] || "Ce paillis n'est pas optimal pour cette situation.";
      feedbackHtml = `
        <div class="lab-feedback ${isCorrect ? "is-ok" : "is-warn"}" role="status" aria-live="polite">
          <strong>${
            isCorrect
              ? `✓ Excellent choix — ${escapeHtml(pickedMulch.short)} !`
              : `✕ Attention avec « ${escapeHtml(pickedMulch.short)} » !`
          }</strong>
          <div style="margin-top:0.25rem;">${escapeHtml(msg)}</div>
        </div>
      `;
    }

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Bar à paillis • Chapitre 6.1</p>
          <h3>Bar à paillis : choisissez le bon manteau selon la saison &amp; la culture</h3>
        </div>
        <span class="lab-badge ${completed ? "is-done" : ""}" aria-live="polite">
          ${completed ? `✓ Validé (${solvedCount}/${SCENARIOS.length})` : `${solvedCount} / ${SCENARIOS.length} réussi${solvedCount > 1 ? "s" : ""} (≥ ${MIN_PASS} requis)`}
        </span>
      </div>

      <div class="lab-tabs" role="tablist" aria-label="Scénarios de paillage">
        ${tabsHtml}
      </div>

      <!-- Scenario card -->
      <div style="
        padding:0.95rem 1.15rem;
        border-radius:var(--radius-md);
        background:var(--paper);
        border:1px solid var(--rule-strong);
        border-left:4px solid var(--forest);
        margin-bottom:1rem;
      ">
        <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--forest);margin-bottom:0.25rem;">
          ${escapeHtml(sc.season)}
        </div>
        <p style="margin:0;font-family:var(--font-serif);font-size:1.12rem;color:var(--ink);line-height:1.42;">
          ${escapeHtml(sc.prompt)}
        </p>
      </div>

      <!-- C/N Spectrum Legend -->
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;font-size:0.79rem;color:var(--ink-muted);margin-bottom:0.55rem;">
        <span><strong>Échelle C/N :</strong> 🟢 Bas (15–25) = azoté, dégradation rapide</span>
        <span>🟠 Haut (50–100) = carboné, protection longue &amp; champignons</span>
      </div>

      <!-- 6 Mulch Selector Cards -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:0.65rem;margin-bottom:0.95rem;">
        ${mulchCardsHtml}
      </div>

      ${
        pickedMulch
          ? `<div class="calc-kpi-grid" style="margin-top:0.2rem;">
              <div class="calc-kpi">
                <span class="calc-kpi-label">Rapport C/N</span>
                <strong class="calc-kpi-val">${pickedMulch.cn !== null ? `C/N ${pickedMulch.cn}` : "Sol nu"}</strong>
                <small>${escapeHtml(pickedMulch.profile)}</small>
              </div>
              <div class="calc-kpi">
                <span class="calc-kpi-label">Effet sur la température du sol</span>
                <strong class="calc-kpi-val">${escapeHtml(pickedMulch.tempDelta)}</strong>
                <small>${pickedMulch.id === "sol-nu" ? "Par rapport à un sol paillé au printemps" : "Par rapport à un sol nu"}</small>
              </div>
              <div class="calc-kpi">
                <span class="calc-kpi-label">Évaporation réduite</span>
                <strong class="calc-kpi-val">${escapeHtml(pickedMulch.waterSaved)}</strong>
                <small>Évaporation directe du sol</small>
              </div>
            </div>`
          : ""
      }

      ${feedbackHtml}

      <div class="lab-actions-row">
        ${
          isCorrect && nextUnsolvedIdx !== -1
            ? `<button type="button" class="btn btn-primary" data-next-sc="${nextUnsolvedIdx}">Scénario suivant →</button>`
            : ""
        }
        ${
          solvedCount === SCENARIOS.length
            ? `<span class="lab-badge is-done">✓ Les 5 scénarios maîtrisés !</span>`
            : ""
        }
      </div>
    `;

    host.querySelectorAll("[data-sc-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeIdx = Number(btn.dataset.scTab);
        render();
      });
    });

    host.querySelectorAll("[data-mulch]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const mulchId = btn.dataset.mulch;
        selections[sc.id] = mulchId;
        if (sc.answers.includes(mulchId)) {
          solved.add(sc.id);
          if (solved.size >= MIN_PASS && !completed) {
            completed = true;
            recordExerciseComplete(EXERCISE_ID, { score: solved.size, total: SCENARIOS.length });
          }
        }
        render();
      });
    });

    host.querySelector("[data-next-sc]")?.addEventListener("click", (ev) => {
      activeIdx = Number(ev.currentTarget.dataset.nextSc);
      render();
    });
  }

  render();
}
