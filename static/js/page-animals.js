import { escapeHtml } from "./app.js";
import { MONTHS_FULL, MONTHS_SHORT, norm } from "./agronomy-math.js";

const SCALE_RANK = {
  "balcon-petit": 1,
  jardin: 2,
  "verger-terrain": 3,
  microferme: 4,
};

const SCALE_ADVICE = {
  "balcon-petit":
    "Sur un balcon ou une petite cour, privilégiez l'accueil gratuit des pollinisateurs et auxiliaires (fleurs en pots, fagots d'osmies, zéro insecticide) ; en petit jardin clos, seules des cailles du Japon femelles restent vraiment silencieuses et compactes (les mâles chantent fort !).",
  jardin:
    "Sur un potager familial de 80 à 500 m², la combinaison la plus efficace associe faune sauvage gratuite (hérisson, crapaud, carabe, mésanges, vers de terre) et, si vous avez du temps chaque matin, 2 à 3 poules ou un trio de canards coureurs.",
  "verger-terrain":
    "Avec 500 à 3 000 m² (verger ou grand terrain), vous pouvez associer basse-cour et auxiliaires, et — à partir de 2 000 à 3 000 m² de prairie ou verger haute-tige — un éco-pâturage tournant (oies ou 2–3 brebis, voire 2 chèvres avec clôtures renforcées et corsets d'arbres).",
  microferme:
    "Sur une micro-ferme disposant d'au moins 0,8 à 1,5 ha de prairie attenante, la polyculture-élevage (fumier bovin/équin, traction douce à l'âne ou au cheval, rucher raisonné et verger pâturé) boucle le cycle de fertilité — tout en exigeant une vraie organisation quotidienne.",
};

const GOAL_SLUGS = {
  "anti-limaces": new Set([
    "canard-coureur-indien",
    "carabe-dore",
    "herisson",
    "crapaud-commun",
    "lezard-orvet",
    "nematode",
  ]),
  "anti-ravageurs": new Set([
    "coccinelle",
    "syrphe",
    "chrysope",
    "perce-oreille",
    "mesange",
    "pipistrelle",
    "nematode",
    "pintade-fermiere",
    "dinde-fermiere",
    "chouette-effraie-buse",
    "lezard-orvet",
    "taupe-europe",
  ]),
  pollinisation: new Set([
    "osmie-rousse",
    "bourdon-terrestre",
    "abeille-domestique",
    "syrphe",
  ]),
  production: new Set([
    "poule-pondeuse",
    "canard-coureur-indien",
    "caille-japon",
    "dinde-fermiere",
    "pintade-fermiere",
    "lapin-fermier",
    "porc-plein-air",
    "chevre-laitiere",
    "brebis-mouton",
    "vache-laitiere",
    "abeille-domestique",
    "carpe-tanche-etang",
    "truite-gardon",
  ]),
  fertilite: new Set([
    "ver-de-terre-anecique",
    "mouche-soldat-noire",
    "poule-pondeuse",
    "lapin-fermier",
    "pigeon-fermier",
    "caille-japon",
    "porc-plein-air",
    "brebis-mouton",
    "chevre-laitiere",
    "vache-laitiere",
    "cheval-de-trait",
    "ane-maraicher",
  ]),
  "tonte-traction": new Set([
    "oie-fermiere",
    "brebis-mouton",
    "chevre-laitiere",
    "ane-maraicher",
    "cheval-de-trait",
  ]),
};

function initAnimalsDirectory() {
  const root = document.getElementById("animals-root");
  const dataEl = document.getElementById("animals-data");
  if (!root || !dataEl) return;

  let animals = [];
  try {
    animals = JSON.parse(dataEl.textContent || "[]");
  } catch {
    return;
  }

  const animalMap = Object.fromEntries(animals.map((a) => [a.slug, a]));
  const currentMonth = new Date().getMonth() + 1;

  let activeCat = "all";
  let activeOrigin = "all";
  let activeScale = "all";
  let activeDiff = "all";

  const catBtns = Array.from(root.querySelectorAll("[data-animal-cat]"));
  const originBtns = Array.from(root.querySelectorAll("[data-animal-origin]"));
  const scaleBtns = Array.from(root.querySelectorAll("[data-animal-scale]"));
  const diffBtns = Array.from(root.querySelectorAll("[data-animal-diff]"));
  const searchInput = document.getElementById("animals-search");
  const countEl = document.getElementById("animals-count");
  const emptyEl = document.getElementById("animals-empty");
  const cards = Array.from(root.querySelectorAll(".animal-card"));

  // 1. Render 12-month visual activity strips
  for (const card of cards) {
    const slug = card.dataset.animalSlug;
    const animal = animalMap[slug];
    if (!animal) continue;
    const bar = card.querySelector(`[data-animal-months-bar="${CSS.escape(slug)}"]`);
    if (!bar) continue;

    const activeSet = new Set(animal.active_months || []);
    const peakSet = new Set(animal.peak_months || []);
    const restSet = new Set(animal.rest_months || []);

    bar.innerHTML = MONTHS_SHORT.map((letter, idx) => {
      const m = idx + 1;
      const isNow = m === currentMonth;
      const marks = [];
      if (activeSet.has(m)) marks.push('<i class="cal-dot is-sow" title="Présence / activité"></i>');
      if (peakSet.has(m)) marks.push('<i class="cal-dot is-harvest" title="Pic (ponte, chasse, butinage)"></i>');
      if (restSet.has(m)) marks.push('<i class="cal-dot is-rest" title="Repos / hivernage"></i>');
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
    const maxScaleRank = activeScale === "all" ? 99 : SCALE_RANK[activeScale] || 99;
    let visible = 0;

    for (const card of cards) {
      const cat = card.dataset.category || "";
      const origin = card.dataset.origin || "";
      const scale = card.dataset.scale || "";
      const diff = card.dataset.difficulty || "";
      const hay = norm(card.dataset.search || "");

      const okCat = activeCat === "all" || cat === activeCat;
      const okOrigin = activeOrigin === "all" || origin === activeOrigin;
      const okScale = activeScale === "all" || (SCALE_RANK[scale] || 1) <= maxScaleRank;
      const okDiff = activeDiff === "all" || diff === activeDiff;
      const okQ = !q || q.split(/\s+/).every((tok) => hay.includes(tok));

      const show = okCat && okOrigin && okScale && okDiff && okQ;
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
    activeOrigin = "all";
    activeScale = "all";
    activeDiff = "all";
    if (searchInput) searchInput.value = "";
    syncPillGroup(catBtns, "data-animal-cat", "all");
    syncPillGroup(originBtns, "data-animal-origin", "all");
    syncPillGroup(scaleBtns, "data-animal-scale", "all");
    syncPillGroup(diffBtns, "data-animal-diff", "all");
    applyFilters();
  }

  catBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.getAttribute("data-animal-cat") || "all";
      syncPillGroup(catBtns, "data-animal-cat", activeCat);
      applyFilters();
    });
  });

  originBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeOrigin = btn.getAttribute("data-animal-origin") || "all";
      syncPillGroup(originBtns, "data-animal-origin", activeOrigin);
      applyFilters();
    });
  });

  scaleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeScale = btn.getAttribute("data-animal-scale") || "all";
      syncPillGroup(scaleBtns, "data-animal-scale", activeScale);
      applyFilters();
    });
  });

  diffBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeDiff = btn.getAttribute("data-animal-diff") || "all";
      syncPillGroup(diffBtns, "data-animal-diff", activeDiff);
      applyFilters();
    });
  });

  searchInput?.addEventListener("input", applyFilters);

  // 2. Interactive "Quels animaux accueillir selon mon terrain ?" guide
  const scaleSel = document.getElementById("animal-guide-scale");
  const goalSel = document.getElementById("animal-guide-goal");
  const guideOut = document.getElementById("animal-guide-output");
  const presetBtns = Array.from(root.querySelectorAll("[data-animal-preset]"));

  function renderGuide() {
    if (!scaleSel || !goalSel || !guideOut) return;
    const scale = scaleSel.value || "jardin";
    const goal = goalSel.value || "all";
    const maxRank = SCALE_RANK[scale] || 2;
    const goalSet = GOAL_SLUGS[goal] || null;

    const matching = animals.filter((a) => {
      if (a.category === "ravageurs") return false;
      const rankOk = (SCALE_RANK[a.scale] || 1) <= maxRank;
      const goalOk = !goalSet || goalSet.has(a.slug);
      return rankOk && goalOk;
    });

    const wildList = matching.filter((a) => a.origin === "sauvage");
    const farmList = matching.filter((a) => a.origin === "elevage");

    const chipsHtml = (list) =>
      list
        .map(
          (a) =>
            `<a class="animal-rec-chip" href="#animal-${escapeHtml(a.slug)}">${escapeHtml(
              a.name.replace(/\s*\([^)]*\)/g, "")
            )}</a>`
        )
        .join("");

    guideOut.innerHTML = `
      <div class="animal-guide-result">
        <div class="animal-guide-top">
          <strong>${matching.length} espèce${matching.length > 1 ? "s" : ""} compatible${matching.length > 1 ? "s" : ""} avec votre configuration</strong>
          <button type="button" class="btn-secondary btn-sm" id="animal-guide-apply-btn">Filtrer la grille sur ce terrain</button>
        </div>
        <p class="animal-guide-advice">${escapeHtml(SCALE_ADVICE[scale] || "")}</p>
        ${
          matching.length === 0
            ? `<p class="animal-guide-note">Aucune espèce ne correspond à cet objectif sur cette surface : l'éco-pâturage, le fumier abondant ou la traction animale exigent davantage de terrain (choisissez une surface plus grande ou un objectif adapté).</p>`
            : `${
                wildList.length
                  ? `<div class="animal-rec-group"><span class="animal-rec-label">Faune sauvage gratuite à accueillir (${wildList.length}) :</span><div class="animal-rec-chips">${chipsHtml(wildList)}</div></div>`
                  : ""
              }${
                farmList.length
                  ? `<div class="animal-rec-group"><span class="animal-rec-label">${farmList.length > 1 ? "Élevages adaptés" : "Élevage adapté"} (${farmList.length}) :</span><div class="animal-rec-chips">${chipsHtml(farmList)}</div></div>`
                  : `<p class="animal-guide-note">Aucun élevage domestique requis pour cet objectif sur cette surface : la faune sauvage alliée suffit à elle seule !</p>`
              }`
        }
      </div>
    `;

    guideOut.querySelector("#animal-guide-apply-btn")?.addEventListener("click", () => {
      activeScale = scale;
      syncPillGroup(scaleBtns, "data-animal-scale", activeScale);
      applyFilters();
      document.getElementById("animals-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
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

  scaleSel?.addEventListener("change", renderGuide);
  goalSel?.addEventListener("change", renderGuide);

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const [sc, gl] = (btn.getAttribute("data-animal-preset") || "jardin,all").split(",");
      if (scaleSel && sc) scaleSel.value = sc;
      if (goalSel && gl) goalSel.value = gl;
      presetBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      renderGuide();
    });
  });

  // Ensure clicking a companion link unhides the target card if filtered out
  root.addEventListener("click", (e) => {
    const link = e.target.closest(".comp-link");
    if (!link) return;
    const targetId = (link.getAttribute("href") || "").replace(/^#/, "");
    const target = targetId ? document.getElementById(targetId) : null;
    if (target && target.hidden) {
      resetFilters();
    }
  });

  // Reveal target card if page opened directly via #animal-<slug>
  if (window.location.hash && window.location.hash.startsWith("#animal-")) {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) {
      target.classList.add("is-hash-highlight");
    }
  }

  renderGuide();
  applyFilters();
}

initAnimalsDirectory();
