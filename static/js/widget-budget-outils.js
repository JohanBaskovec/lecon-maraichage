import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-budget-outils"]');

if (host) {
  const EXERCISE_ID = "atelier-budget-outils";
  const BUDGET_MAX = 180;

  const SOILS = [
    {
      id: "argileux",
      label: "Sol argileux lourd",
      hint: "Terre dense et collante : privilégiez un bon bras de levier (4 dents max) pour préserver le dos et l'acier.",
    },
    {
      id: "franc",
      label: "Sol franc équilibré",
      hint: "Terre souple et polyvalente : la grelinette 4 dents ou 5 dents passe aisément, restez vigilant sur le budget Jour 1 !",
    },
    {
      id: "sableux",
      label: "Sol sableux léger",
      hint: "Terre légère et filtrante : facile à aérer sans effort, mais arrosage doux indispensable pour éviter le lessivage.",
    },
  ];

  const GESTURES = [
    { id: "aerer", label: "Aérer" },
    { id: "niveler", label: "Niveler" },
    { id: "desherber", label: "Désherber" },
    { id: "repiquer", label: "Repiquer" },
    { id: "aligner", label: "Aligner" },
    { id: "arroser", label: "Arroser" },
  ];

  const TOOLS = [
    {
      id: "grelinette4",
      name: "Grelinette 4 dents (acier forgé)",
      price: 75,
      gestures: ["aerer"],
      tag: "Tous sols · Idéale argile",
      tone: "good",
      desc: "Décompacte sans retourner les couches vivantes. Parfaite en terre argileuse lourde comme en sol franc ou sableux.",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M9 5v15M27 5v15M8 20h20M11 20v11M15.7 20v11M20.3 20v11M25 20v11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    },
    {
      id: "grelinette5",
      name: "Grelinette 5 dents large",
      price: 89,
      gestures: ["aerer"],
      tag: "Sol franc / sableux",
      tone: "neutral",
      clayWarn: true,
      desc: "Rendement rapide en sol meuble, mais trop large et fatigante en sol argileux lourd (risque de tordre les dents).",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M7 5v15M29 5v15M6 20h24M8.5 20v11M13.2 20v11M18 20v11M22.8 20v11M27.5 20v11" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>`,
    },
    {
      id: "sarcloir",
      name: "Sarcloir oscillant à étrier",
      price: 34,
      gestures: ["desherber"],
      tag: "Désherbage debout",
      tone: "good",
      desc: "Tranche les jeunes adventices à 1–2 cm sous terre en aller-retour, dos droit et sans remonter de graines dormantes.",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M18 4v18M11 22l2 8h10l2-8M11 22h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    },
    {
      id: "rateau",
      name: "Râteau droit 14 dents acier",
      price: 28,
      gestures: ["niveler"],
      tag: "Lit de semence",
      tone: "good",
      desc: "Émiette le compost en surface, nivelle la planche et trace les sillons droits avec le dos ou le manche.",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M18 4v18M6 22h24M8 22v7M12 22v7M16 22v7M20 22v7M24 22v7M28 22v7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>`,
    },
    {
      id: "arrosoir",
      name: "Arrosoir 11 L à pomme fine orientée haut",
      price: 22,
      gestures: ["arroser"],
      tag: "Arrosage doux",
      tone: "good",
      desc: "La pomme tournée vers le haut crée une pluie fine qui ne tasse pas la terre et ne déplace pas les graines fines.",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M10 16h12v13H10zM22 22l7-8M27 12l4 3M10 18c-4 0-5 5-2 8M13 16c0-4 6-4 6 0" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    },
    {
      id: "plantoir",
      name: "Plantoir en bois en T",
      price: 12,
      gestures: ["repiquer"],
      tag: "Repiquage précis",
      tone: "good",
      desc: "Robuste, gradué si besoin, parfait pour ouvrir un avant-trou propre et borgner les mottes sans écraser les racines.",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M10 9h16M18 9v16l-2.5 6h5L18 25" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    },
    {
      id: "cordeau",
      name: "Cordeau maison (2 piquets + ficelle)",
      price: 0,
      gestures: ["aligner"],
      tag: "0 € · Récup' maline",
      tone: "good",
      desc: "Deux bâtons de noisetier et une ficelle de chanvre tendue : des rangs droits facilitent ensuite tout le sarclage !",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M8 10v19M28 10v19M8 16h20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="0"/><circle cx="18" cy="16" r="2" fill="currentColor"/></svg>`,
    },
    {
      id: "beche",
      name: "Bêche plate classique",
      price: 35,
      gestures: [],
      tag: "Piège sol vivant",
      tone: "trap",
      trap: true,
      trapMsg:
        "Bêche plate : utilisée pour bêcher les planches, elle retourne les horizons (bactéries aérobies étouffées en profondeur, anaérobies exposées à l'air) et sectionne les vers de terre !",
      desc: "Outil de terrassement : utile pour planter un arbre, mais à éviter pour préparer les planches potagères.",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M18 4v14M12 18h12v10l-6 4-6-4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
    },
    {
      id: "motobineuse",
      name: "Motobineuse thermique premier prix",
      price: 390,
      gestures: [],
      tag: "Piège sol & budget",
      tone: "trap",
      trap: true,
      trapMsg:
        "Motobineuse thermique (390 €) : elle pulvérise les grumeaux (croûte de battance), hache les vers de terre, bouture le chiendent ×5 et explose à elle seule le budget Jour 1 !",
      desc: "Bruyante, lourde, destructrice pour la structure grumeleuse et la pédofaune, hors budget.",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M7 10l9 6h9v7H14M11 26a5 5 0 1 0 10 0 5 5 0 1 0-10 0M24 26a4 4 0 1 0 8 0 4 4 0 1 0-8 0" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    },
    {
      id: "kit_plastique",
      name: "Kit 3 mini-outils plastique fragile",
      price: 14,
      gestures: [],
      tag: "Piège qualité",
      tone: "trap",
      trap: true,
      trapMsg:
        "Kit plastique premier prix : casse dès le premier caillou ou terre sèche, et oblige à jardiner courbé ou à genoux — une fausse économie.",
      desc: "Manches courts et plastique cassant : inconfortable pour le dos et vite à la poubelle.",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M10 8v20M18 8v20M26 8v20M8 22l4 6M16 22l4 6M24 22l4 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 2"/></svg>`,
    },
    {
      id: "bonus_seau",
      name: "Seau + sécateur de poche (bonus malin)",
      price: 19,
      gestures: [],
      tag: "Bonus optionnel",
      tone: "bonus",
      bonus: true,
      desc: "Pratique pour récolter et tailler, mais non indispensable Jour 1 si votre panier frôle déjà les 180 €.",
      icon: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><path d="M10 14h16l-2 15H12zM12 14c0-5 12-5 12 0" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    },
  ];

  function injectStyles() {
    if (document.getElementById("style-widget-budget-outils")) return;
    const style = document.createElement("style");
    style.id = "style-widget-budget-outils";
    style.textContent = `
      .bo-soil-row { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.6rem 0 0.5rem; }
      .bo-soil-hint { margin: 0 0 1rem; font-size: 0.88rem; color: var(--ink-soft); }
      .bo-meter-card {
        background: var(--paper);
        border: 1px solid var(--rule);
        border-radius: var(--radius-md);
        padding: 0.9rem 1.05rem;
        margin-bottom: 1rem;
      }
      .bo-meter-head { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.45rem; font-size: 0.92rem; }
      .bo-meter-track {
        position: relative;
        height: 14px;
        border-radius: 999px;
        background: var(--paper-warm);
        border: 1px solid var(--rule);
        overflow: hidden;
      }
      .bo-meter-fill {
        height: 100%;
        border-radius: 999px;
        background: var(--forest);
        transition: width 0.25s ease, background-color 0.2s ease;
      }
      .bo-meter-fill.is-over { background: var(--terracotta); }
      .bo-meter-fill.is-warn { background: var(--ochre); }
      .bo-gestures {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(115px, 1fr));
        gap: 0.45rem;
        margin-top: 0.8rem;
      }
      .bo-gesture-pill {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.38rem 0.62rem;
        border-radius: 999px;
        font-size: 0.83rem;
        font-weight: 600;
        border: 1px solid var(--rule);
        background: var(--card);
        color: var(--ink-soft);
        transition: all 0.18s ease;
      }
      .bo-gesture-pill.is-covered {
        background: var(--forest-tint);
        border-color: var(--forest-border);
        color: var(--forest);
      }
      .bo-shop-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(235px, 1fr));
        gap: 0.7rem;
        margin: 1rem 0;
      }
      .bo-tool-card {
        position: relative;
        text-align: left;
        display: flex;
        flex-direction: column;
        gap: 0.4rem;
        padding: 0.82rem 0.9rem;
        border-radius: var(--radius-md);
        border: 1.5px solid var(--rule-strong);
        background: var(--paper);
        color: var(--ink);
        font-family: inherit;
        cursor: pointer;
        transition: transform 0.12s ease, border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
      }
      .bo-tool-card:hover {
        border-color: var(--forest);
        transform: translateY(-1px);
      }
      .bo-tool-card.is-selected {
        background: var(--forest-tint);
        border-color: var(--forest);
        box-shadow: 0 0 0 1px var(--forest);
      }
      .bo-tool-card.is-selected.is-trap {
        background: var(--terracotta-tint);
        border-color: var(--terracotta);
        box-shadow: 0 0 0 1px var(--terracotta);
      }
      .bo-tool-card.is-selected.is-clay-warn {
        background: var(--ochre-tint);
        border-color: var(--ochre);
        box-shadow: 0 0 0 1px var(--ochre);
      }
      .bo-tool-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.5rem; }
      .bo-tool-icon {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: var(--card);
        border: 1px solid var(--rule);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--forest);
        flex-shrink: 0;
      }
      .bo-tool-card.is-trap .bo-tool-icon { color: var(--terracotta); }
      .bo-tool-price {
        font-weight: 800;
        font-size: 0.96rem;
        padding: 0.18rem 0.55rem;
        border-radius: 999px;
        background: var(--card);
        border: 1px solid var(--rule);
        color: var(--ink);
        white-space: nowrap;
      }
      .bo-tool-card.is-selected .bo-tool-price {
        background: var(--forest);
        border-color: var(--forest);
        color: #fff;
      }
      .bo-tool-card.is-selected.is-trap .bo-tool-price {
        background: var(--terracotta);
        border-color: var(--terracotta);
        color: #fff;
      }
      .bo-tool-card.is-selected.is-clay-warn .bo-tool-price {
        background: var(--ochre);
        border-color: var(--ochre);
        color: #fff;
      }
      .bo-tool-name { font-weight: 700; font-size: 0.94rem; line-height: 1.28; color: var(--ink); }
      .bo-tool-desc { font-size: 0.82rem; line-height: 1.4; color: var(--ink-soft); }
      .bo-tool-tags { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: auto; padding-top: 0.25rem; }
      .bo-tag {
        font-size: 0.74rem;
        font-weight: 700;
        padding: 0.14rem 0.5rem;
        border-radius: 999px;
        background: var(--paper-warm);
        color: var(--ink-soft);
      }
      .bo-tag.is-good { background: var(--forest-tint); color: var(--forest); }
      .bo-tag.is-trap { background: var(--terracotta-tint); color: var(--terracotta); }
      .bo-tag.is-warn { background: var(--ochre-tint); color: var(--ochre); }
      .bo-alert {
        padding: 0.8rem 1rem;
        border-radius: var(--radius-md);
        border: 1px solid var(--forest-border);
        background: var(--forest-tint);
        color: var(--ink);
        font-size: 0.92rem;
        line-height: 1.5;
        margin: 0.75rem 0;
      }
      .bo-alert.is-warn {
        background: var(--ochre-tint);
        border-color: var(--ochre);
      }
      .bo-alert.is-danger {
        background: var(--terracotta-tint);
        border-color: var(--terracotta);
      }
      .bo-alert ul { margin: 0.35rem 0 0; padding-left: 1.15rem; }
    `;
    document.head.appendChild(style);
  }

  let state = {
    soil: "argileux",
    selected: new Set(["cordeau"]),
    attempted: false,
    validationMsg: "",
    validationTone: "",
  };
  let done = isExerciseCompletedLocal(EXERCISE_ID);

  function evaluate() {
    const picked = TOOLS.filter((t) => state.selected.has(t.id));
    const total = picked.reduce((sum, t) => sum + t.price, 0);
    const covered = new Set();
    picked.forEach((t) => t.gestures.forEach((g) => covered.add(g)));

    const traps = picked.filter((t) => t.trap);
    const clayMismatch = state.soil === "argileux" && state.selected.has("grelinette5");
    const duplicateGrelinette = state.selected.has("grelinette4") && state.selected.has("grelinette5");
    const missingGestures = GESTURES.filter((g) => !covered.has(g.id));
    const overBudget = total > BUDGET_MAX;

    const isValid =
      missingGestures.length === 0 &&
      !overBudget &&
      traps.length === 0 &&
      !clayMismatch &&
      !duplicateGrelinette;

    const alerts = [];
    traps.forEach((t) => alerts.push({ level: "danger", text: t.trapMsg }));
    if (clayMismatch) {
      alerts.push({
        level: "warn",
        text: "Alerte compatibilité sol argileux : la grelinette 5 dents large demande trop d'effort en terre lourde et risque de plier ou de fatiguer le dos. Passez sur la grelinette 4 dents (75 €) !",
      });
    }
    if (duplicateGrelinette) {
      alerts.push({
        level: "warn",
        text: "Doublon inutile : une seule grelinette suffit amplement le Jour 1 !",
      });
    }
    if (overBudget) {
      alerts.push({
        level: "danger",
        text: `Budget dépassé de ${total - BUDGET_MAX} € (${total} € / ${BUDGET_MAX} €). Retirez les doublons, les pièges ou les options non urgentes (la grelinette 4 dents à 75 € vous laisse de la marge !).`,
      });
    }

    return {
      picked,
      total,
      covered,
      traps,
      clayMismatch,
      duplicateGrelinette,
      missingGestures,
      overBudget,
      isValid,
      alerts,
    };
  }

  function render() {
    injectStyles();
    const ev = evaluate();
    const soilObj = SOILS.find((s) => s.id === state.soil) || SOILS[0];
    const pct = Math.min(100, Math.round((ev.total / BUDGET_MAX) * 100));
    const meterClass = ev.overBudget ? "is-over" : ev.total > 160 ? "is-warn" : "";

    let liveTone = "is-ok";
    if (ev.alerts.some((a) => a.level === "danger")) liveTone = "is-danger";
    else if (ev.alerts.length > 0) liveTone = "is-warn";

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier d'équipement • Chapitre 2.1</p>
          <h3>Composez votre panoplie d'outils Jour 1 (budget ${BUDGET_MAX} €)</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Panoplie validée" : `${ev.covered.size} / ${GESTURES.length} gestes · ${ev.total} €`}
        </span>
      </div>

      <div class="lab-field">
        <span><strong>1. Choisissez votre type de sol :</strong></span>
        <div class="bo-soil-row" role="group" aria-label="Profil de sol">
          ${SOILS.map(
            (s) => `
            <button type="button" class="preset-btn ${state.soil === s.id ? "is-active" : ""}" data-soil="${s.id}">
              ${escapeHtml(s.label)}
            </button>`
          ).join("")}
        </div>
        <p class="bo-soil-hint">${escapeHtml(soilObj.hint)}</p>
      </div>

      <div class="bo-meter-card">
        <div class="bo-meter-head">
          <span><strong>Budget utilisé :</strong> <strong style="color:${ev.overBudget ? "var(--terracotta)" : "var(--forest)"}">${ev.total} € / ${BUDGET_MAX} €</strong></span>
          <span style="color:var(--ink-soft);font-size:0.86rem;">
            ${
              ev.overBudget
                ? `Dépassement : +${ev.total - BUDGET_MAX} €`
                : `Reste disponible : ${BUDGET_MAX - ev.total} €`
            }
          </span>
        </div>
        <div class="bo-meter-track" role="progressbar" aria-valuenow="${ev.total}" aria-valuemin="0" aria-valuemax="${BUDGET_MAX}">
          <div class="bo-meter-fill ${meterClass}" style="width:${pct}%;"></div>
        </div>
        <div class="bo-gestures" aria-label="Couverture des 6 gestes essentiels">
          ${GESTURES.map((g) => {
            const ok = ev.covered.has(g.id);
            return `<span class="bo-gesture-pill ${ok ? "is-covered" : ""}">
              <span aria-hidden="true">${ok ? "✓" : "○"}</span> ${escapeHtml(g.label)}
            </span>`;
          }).join("")}
        </div>
      </div>

      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Outils sélectionnés</span>
          <strong class="calc-kpi-val">${ev.picked.length}</strong>
          <small>${ev.traps.length === 0 ? "Aucun outil piège" : `${ev.traps.length} outil(s) piège à retirer !`}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Gestes couverts</span>
          <strong class="calc-kpi-val">${ev.covered.size} / 6</strong>
          <small>${ev.missingGestures.length === 0 ? "Tous les gestes clés sont couverts" : `Manque : ${ev.missingGestures.map((g) => g.label).join(", ")}`}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Compatibilité sol</span>
          <strong class="calc-kpi-val ${ev.clayMismatch || ev.traps.length ? "is-danger" : ""}">
            ${ev.traps.length ? "Sol en danger" : ev.clayMismatch ? "Inadapté argile" : "Sol respecté"}
          </strong>
          <small>${escapeHtml(soilObj.label)}</small>
        </div>
      </div>

      <p style="margin:0.8rem 0 0.35rem;font-size:0.92rem;font-weight:600;color:var(--ink);">
        2. Cliquez sur les outils du râtelier pour remplir votre panier :
      </p>

      <div class="bo-shop-grid">
        ${TOOLS.map((t) => {
          const sel = state.selected.has(t.id);
          const isClayWarn = Boolean(t.clayWarn && state.soil === "argileux");
          const cardClasses = [
            "bo-tool-card",
            sel ? "is-selected" : "",
            t.trap ? "is-trap" : "",
            isClayWarn ? "is-clay-warn" : "",
          ]
            .filter(Boolean)
            .join(" ");
          const tagTone = t.trap ? "is-trap" : isClayWarn ? "is-warn" : t.tone === "good" ? "is-good" : "";
          return `
            <button type="button" class="${cardClasses}" data-tool="${t.id}" aria-pressed="${sel ? "true" : "false"}">
              <div class="bo-tool-top">
                <span class="bo-tool-icon">${t.icon}</span>
                <span class="bo-tool-price">${t.price === 0 ? "0 €" : `${t.price} €`}</span>
              </div>
              <span class="bo-tool-name">${escapeHtml(t.name)}</span>
              <span class="bo-tool-desc">${escapeHtml(t.desc)}</span>
              <div class="bo-tool-tags">
                <span class="bo-tag ${tagTone}">${escapeHtml(t.tag)}</span>
                ${
                  t.gestures.length
                    ? `<span class="bo-tag">Geste : ${escapeHtml(GESTURES.find((g) => g.id === t.gestures[0])?.label || "")}</span>`
                    : ""
                }
                ${sel ? `<span class="bo-tag ${t.trap ? "is-trap" : "is-good"}">${t.trap ? "⚠ Dans le panier" : "✓ Choisi"}</span>` : ""}
              </div>
            </button>
          `;
        }).join("")}
      </div>

      ${
        ev.alerts.length > 0
          ? `<div class="lab-result bo-alert ${liveTone}" role="status" aria-live="polite">
              <strong>Points d'attention sur votre panoplie :</strong>
              <ul>${ev.alerts.map((a) => `<li>${escapeHtml(a.text)}</li>`).join("")}</ul>
            </div>`
          : `<div class="lab-result bo-alert" role="status" aria-live="polite">
              <strong>Panoplie respectueuse du sol vivant :</strong>
              ${
                ev.missingGestures.length === 0
                  ? `Tous les 6 gestes essentiels sont couverts pour ${ev.total} € (≤ ${BUDGET_MAX} €) et adaptés à votre « ${escapeHtml(soilObj.label)} » ! Vous pouvez valider.`
                  : `Aucun piège dans votre panier. Il reste à couvrir : <strong>${escapeHtml(ev.missingGestures.map((g) => g.label).join(", "))}</strong>.`
              }
            </div>`
      }

      ${
        state.validationMsg
          ? `<div class="lab-feedback ${state.validationTone === "ok" ? "" : "is-warn"}" role="status" aria-live="polite">
              ${escapeHtml(state.validationMsg)}
            </div>`
          : ""
      }

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate">
          ${done ? "✓ Panoplie Jour 1 validée" : "Valider ma panoplie"}
        </button>
        <button type="button" class="preset-btn" data-action="reset">Réinitialiser le panier</button>
      </div>
    `;

    host.querySelectorAll("[data-soil]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.soil = btn.dataset.soil;
        state.validationMsg = "";
        render();
      });
    });

    host.querySelectorAll("[data-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.tool;
        if (state.selected.has(id)) state.selected.delete(id);
        else state.selected.add(id);
        state.validationMsg = "";
        render();
      });
    });

    host.querySelector('[data-action="reset"]')?.addEventListener("click", () => {
      state.selected = new Set(["cordeau"]);
      state.validationMsg = "";
      render();
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", async () => {
      const check = evaluate();
      state.attempted = true;
      if (!check.isValid) {
        const reasons = [];
        if (check.traps.length > 0) reasons.push(`retirez les outils pièges (${check.traps.map((t) => t.name).join(", ")})`);
        if (check.clayMismatch) reasons.push("remplacez la grelinette 5 dents par la 4 dents pour ce sol argileux");
        if (check.duplicateGrelinette) reasons.push("ne gardez qu'une seule grelinette");
        if (check.missingGestures.length > 0)
          reasons.push(`couvrez les gestes manquants (${check.missingGestures.map((g) => g.label).join(", ")})`);
        if (check.overBudget) reasons.push(`revenez sous ${BUDGET_MAX} € (actuellement ${check.total} €)`);
        state.validationTone = "warn";
        state.validationMsg = `Panoplie incomplète ou hors critères : ${reasons.join(" ; ")}.`;
        render();
        return;
      }

      done = true;
      state.validationTone = "ok";
      state.validationMsg = `Bravo ! Votre panoplie Jour 1 (${check.total} € / ${BUDGET_MAX} €) couvre les 6 gestes essentiels sans outil destructeur et respecte parfaitement votre ${soilObj.label.toLowerCase()}.`;
      await recordExerciseComplete(EXERCISE_ID, {
        soil: state.soil,
        total: check.total,
        tools: Array.from(state.selected),
      });
      render();
    });
  }

  render();
}
