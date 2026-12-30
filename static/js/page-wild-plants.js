import { escapeHtml } from "./app.js";
import { MONTHS_FULL, MONTHS_SHORT, norm } from "./agronomy-math.js";

const GOAL_CHECK = {
  all: () => true,
  cuisine: (p) =>
    p.edibility !== "toxique" &&
    p.edibility !== "externe-utilitaire" &&
    (p.category === "comestible-feuilles" ||
      p.category === "fleurs-fruits-graines" ||
      p.slug === "mauve-sylvestre" ||
      p.slug === "souci-calendula" ||
      p.slug === "thym-serpolet" ||
      p.slug === "noyer-commun"),
  soin: (p) =>
    p.edibility !== "toxique" &&
    (p.category === "medicinal-soin" ||
      p.slug === "plantain-lanceole" ||
      p.slug === "tilleul" ||
      p.slug === "paquerette" ||
      p.slug === "reine-des-pres" ||
      p.slug === "aubepine"),
  vannerie: (p) =>
    p.edibility !== "toxique" &&
    ["saule-osier", "noisetier-sauvage", "ronce-commune", "clematite-vigne-blanche", "ortie-dioique", "tilleul"].includes(
      p.slug
    ),
  "feu-lessive": (p) =>
    p.edibility !== "toxique" &&
    [
      "amadouvier",
      "bouleau-verruqueux",
      "lierre-grimpant",
      "clematite-vigne-blanche",
      "saule-osier",
      "tilleul",
      "noisetier-sauvage",
      "noyer-commun",
      "chene-glands",
      "prele-des-champs",
      "ortie-dioique",
    ].includes(p.slug),
  toxiques: (p) => p.category === "toxiques-et-invasives" || p.edibility === "toxique",
};

const GOAL_ADVICE = {
  all: "Croisez toujours 3 critères botaniques indépendants (feuille, tige/pétiole, fleur ou odeur) et ne prélevez jamais plus de 20 à 30 % d'une station sauvage.",
  cuisine:
    "Pour la cueillette alimentaire, commencez par les espèces faciles sans sosie mortel (ortie, pissenlit, plantain, alliaire, stellaire, mauve, ronce) et cuisez à plus de 65 °C en zone d'échinococcose.",
  soin:
    "Séchez soigneusement les plantes destinées aux macérats huileux (l'eau fait moisir l'huile !) et respectez les précautions strictes : consoude en externe uniquement, millepertuis photosensibilisant et inducteur CYP450.",
  vannerie:
    "Coupez osier, noisetier, ronce et clématite en repos végétatif (novembre à février hors gel), puis laissez sécher avant trempage pour éviter que le panier ne prenne du jeu.",
  "feu-lessive":
    "Privilégiez toujours le bois mort sec (lierre, clématite, saule, amadouvier) et les pellicules externes déjà décollées du bouleau sans jamais blesser un arbre vivant.",
  toxiques:
    "Mémorisez ces 12 espèces toxiques, mortelles ou invasives AVANT toute cueillette : plusieurs (colchique, muguet, grande ciguë, digitale, sureau yèble) poussent dans les mêmes milieux que leurs sosies comestibles ! En cas d'ingestion suspecte, appelez immédiatement un centre antipoison (ou le 15 / 112) en conservant un échantillon.",
};

function initWildPlantsDirectory() {
  const root = document.getElementById("wild-plants-root");
  const dataEl = document.getElementById("wild-plants-data");
  if (!root || !dataEl) return;

  let plants = [];
  try {
    plants = JSON.parse(dataEl.textContent || "[]");
  } catch {
    return;
  }

  const plantMap = Object.fromEntries(plants.map((p) => [p.slug, p]));
  const currentMonth = new Date().getMonth() + 1;

  let activeCat = "all";
  let activeEdibility = "all";
  let activeDiff = "all";

  const catBtns = Array.from(root.querySelectorAll("[data-wild-cat]"));
  const edBtns = Array.from(root.querySelectorAll("[data-wild-edibility]"));
  const diffBtns = Array.from(root.querySelectorAll("[data-wild-diff]"));
  const searchInput = document.getElementById("wild-search");
  const countEl = document.getElementById("wild-count");
  const emptyEl = document.getElementById("wild-empty");
  const cards = Array.from(root.querySelectorAll(".wild-card"));

  // 1. Render 12-month visual harvest & flowering strips
  for (const card of cards) {
    const slug = card.dataset.wildSlug;
    const plant = plantMap[slug];
    if (!plant) continue;
    const bar = card.querySelector(`[data-wild-months-bar="${CSS.escape(slug)}"]`);
    if (!bar) continue;

    const harvestSet = new Set(plant.harvest_months || []);
    const flowerSet = new Set(plant.flower_months || []);
    const harvestTitle = plant.edibility === "toxique" ? "Risque / présence maximale" : "Récolte optimale";

    bar.innerHTML = MONTHS_SHORT.map((letter, idx) => {
      const m = idx + 1;
      const isNow = m === currentMonth;
      const marks = [];
      if (harvestSet.has(m)) marks.push(`<i class="cal-dot is-harvest" title="${harvestTitle}"></i>`);
      if (flowerSet.has(m)) marks.push('<i class="cal-dot is-sow" title="Floraison / repérage"></i>');
      return `<span class="crop-m-cell ${isNow ? "is-now" : ""}" title="${MONTHS_FULL[idx]}"><em>${letter}</em><span class="crop-m-dots">${marks.join("")}</span></span>`;
    }).join("");
  }

  function syncPillGroup(btns, attr, val) {
    for (const b of btns) {
      const active = b.getAttribute(attr) === val;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  function applyFilters() {
    const q = norm(searchInput?.value.trim() || "");
    let visible = 0;

    for (const card of cards) {
      const cat = card.dataset.category || "";
      const ed = card.dataset.edibility || "";
      const diff = card.dataset.difficulty || "";
      const hay = norm(card.dataset.search || "");

      const okCat = activeCat === "all" || cat === activeCat;
      const okEd = activeEdibility === "all" || ed === activeEdibility;
      const okDiff = activeDiff === "all" || diff === activeDiff;
      const okQ = !q || q.split(/\s+/).every((tok) => hay.includes(tok));

      const show = okCat && okEd && okDiff && okQ;
      card.hidden = !show;
      if (show) visible += 1;
    }

    if (countEl) {
      countEl.textContent = `${visible} fiche${visible > 1 ? "s" : ""} affichée${visible > 1 ? "s" : ""}`;
    }
    if (emptyEl) {
      emptyEl.hidden = visible > 0;
    }
  }

  function resetFilters() {
    activeCat = "all";
    activeEdibility = "all";
    activeDiff = "all";
    if (searchInput) searchInput.value = "";
    syncPillGroup(catBtns, "data-wild-cat", "all");
    syncPillGroup(edBtns, "data-wild-edibility", "all");
    syncPillGroup(diffBtns, "data-wild-diff", "all");
    applyFilters();
  }

  catBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.getAttribute("data-wild-cat") || "all";
      syncPillGroup(catBtns, "data-wild-cat", activeCat);
      applyFilters();
    });
  });

  edBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeEdibility = btn.getAttribute("data-wild-edibility") || "all";
      syncPillGroup(edBtns, "data-wild-edibility", activeEdibility);
      applyFilters();
    });
  });

  diffBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeDiff = btn.getAttribute("data-wild-diff") || "all";
      syncPillGroup(diffBtns, "data-wild-diff", activeDiff);
      applyFilters();
    });
  });

  searchInput?.addEventListener("input", applyFilters);

  // 2. Interactive "Quelle plante sauvage chercher ce mois-ci ?" guide
  const monthSel = document.getElementById("wild-guide-month");
  const goalSel = document.getElementById("wild-guide-goal");
  const safetySel = document.getElementById("wild-guide-safety");
  const guideOut = document.getElementById("wild-guide-output");
  const presetBtns = Array.from(root.querySelectorAll("[data-wild-preset]"));

  if (monthSel) {
    monthSel.value = String(currentMonth);
  }

  function renderGuide() {
    if (!monthSel || !goalSel || !safetySel || !guideOut) return;
    const monthVal = monthSel.value || "all";
    const monthNum = monthVal === "all" ? null : Number.parseInt(monthVal, 10);
    const goal = goalSel.value || "all";
    const safety = safetySel.value || "debutant";
    const goalFn = GOAL_CHECK[goal] || GOAL_CHECK.all;

    const matching = plants.filter((p) => {
      const mOk = monthNum === null || (p.harvest_months || []).includes(monthNum);
      const gOk = goalFn(p);
      // Sécurité absolue : ne jamais proposer de plante toxique en mode « Débutant sûr » (sauf révision explicite des toxiques)
      const sOk =
        goal === "toxiques"
          ? true
          : safety === "all"
            ? true
            : p.difficulty === "facile" && p.edibility !== "toxique";
      return mOk && gOk && sOk;
    });

    const edibleList = matching.filter((p) => p.edibility === "comestible" || p.edibility === "cuisson-obligatoire");
    const utilList = matching.filter((p) => p.edibility === "externe-utilitaire");
    const toxicList = matching.filter((p) => p.edibility === "toxique");

    const chipsHtml = (list, isToxic = false) =>
      list
        .map(
          (p) =>
            `<a class="animal-rec-chip${isToxic ? " wild-edibility-pill is-toxic" : ""}" href="#sauvage-${escapeHtml(p.slug)}">${
              isToxic ? "☠ " : ""
            }${escapeHtml(p.name.replace(/\s*\([^)]*\)/g, ""))}${!isToxic && p.difficulty === "vigilance" ? " ⚠" : ""}</a>`
        )
        .join("");

    const monthLabel = monthNum ? `en ${MONTHS_FULL[monthNum - 1].toLowerCase()}` : "sur l'ensemble de l'année";
    const headlineText =
      goal === "toxiques"
        ? `${matching.length} plante${matching.length > 1 ? "s" : ""} toxique${matching.length > 1 ? "s" : ""} / invasive${matching.length > 1 ? "s" : ""} à savoir identifier ${monthLabel}`
        : `${matching.length} espèce${matching.length > 1 ? "s" : ""} ${matching.length > 1 ? "repérées" : "repérée"} ${monthLabel}`;

    guideOut.innerHTML = `
      <div class="animal-guide-result">
        <div class="animal-guide-top">
          <strong>${escapeHtml(headlineText)}</strong>
          <button type="button" class="btn-secondary btn-sm" id="wild-guide-reset-btn">Afficher les ${plants.length} fiches</button>
        </div>
        <p class="animal-guide-advice">${escapeHtml(GOAL_ADVICE[goal] || "")}</p>
        ${
          matching.length === 0
            ? `<p class="animal-guide-note">Aucune espèce ne correspond exactement à ce filtre : élargissez au mode « Toutes espèces » ou choisissez « Toute l'année ».</p>`
            : `${
                edibleList.length
                  ? `<div class="animal-rec-group"><span class="animal-rec-label">Comestibles &amp; tisanes (${edibleList.length}) :</span><div class="animal-rec-chips">${chipsHtml(edibleList)}</div></div>`
                  : ""
              }${
                utilList.length
                  ? `<div class="animal-rec-group"><span class="animal-rec-label">Plantes utilitaires / usage externe uniquement (${utilList.length}) :</span><div class="animal-rec-chips">${chipsHtml(utilList)}</div></div>`
                  : ""
              }${
                toxicList.length
                  ? `<div class="animal-rec-group"><span class="animal-rec-label" style="color:#a62b22;">Plantes toxiques / invasives à savoir identifier (${toxicList.length}) :</span><div class="animal-rec-chips">${chipsHtml(toxicList, true)}</div></div>`
                  : ""
              }`
        }
      </div>
    `;

    guideOut.querySelector("#wild-guide-reset-btn")?.addEventListener("click", () => {
      resetFilters();
      document.getElementById("wild-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    guideOut.querySelectorAll(".animal-rec-chip").forEach((link) => {
      link.addEventListener("click", () => {
        const targetId = (link.getAttribute("href") || "").replace(/^#/, "");
        const card = targetId ? document.getElementById(targetId) : null;
        if (card && card.hidden) {
          resetFilters();
        }
      });
    });
  }

  monthSel?.addEventListener("change", renderGuide);
  goalSel?.addEventListener("change", renderGuide);
  safetySel?.addEventListener("change", renderGuide);

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const [m, g, s] = (btn.getAttribute("data-wild-preset") || "now,all,debutant").split(",");
      if (monthSel) monthSel.value = m === "now" ? String(currentMonth) : m;
      if (goalSel && g) goalSel.value = g;
      if (safetySel && s) safetySel.value = s;
      presetBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      renderGuide();
    });
  });

  if (window.location.hash && window.location.hash.startsWith("#sauvage-")) {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) {
      target.classList.add("is-hash-highlight");
    }
  }

  renderGuide();
  applyFilters();
}

initWildPlantsDirectory();
