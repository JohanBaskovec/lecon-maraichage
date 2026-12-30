import { escapeHtml, loadGardenProfileLocal, saveGardenProfilePatch } from "./app.js";
import { MONTHS_FULL, MONTHS_SHORT, norm, shiftCropMonths } from "./agronomy-math.js";

const SCALE_RANK = {
  "balcon-pot": 1,
  "petit-jardin": 2,
  verger: 3,
  "grand-verger": 4,
};

const CLIMATE_MIN_TEMP = {
  oceanique: -8,
  tempere: -15,
  continental: -20,
  mediterraneen: -5,
};

const SCALE_ADVICE = {
  "balcon-pot":
    "En pots profonds (30 à 60 L percés et drainés), misez sur les petits fruits compacts, les agrumes à hiverner au frais (4–10 °C) et les variétés naines autofertiles : arrosage régulier et apport de compost chaque printemps font toute la différence.",
  "petit-jardin":
    "Dans un petit jardin, privilégiez les porte-greffes nanisants ou semi-nanisants (M9, Gisela 5, Saint-Julien, cognassier), les formes palissées le long d'un mur et une bande de petits fruits qui produisent dès la 1ʳᵉ ou 2ᵉ année.",
  verger:
    "Sur 200 à 1 000 m², combinez arbres demi-tige orientés Nord–Sud, lianes sur pergola et haie fruitière brise-vent côté vent dominant (noisetier, sureau, amélanchier, argousier) pour étaler les récoltes de mai à décembre.",
  "grand-verger":
    "Au-delà de 1 000 m², vous pouvez associer verger haute-tige (éco-pâturage possible sous les arbres), grands fruitiers à coque (noyer en lisière Nord, châtaignier en sol acide) et strates arbustives nourricières.",
};

function soilMatches(fruitSoil, selectedSoil) {
  if (selectedSoil === "all") return true;
  if (fruitSoil === "tout-sol") return true;
  if (selectedSoil === "neutre") return fruitSoil === "neutre";
  return fruitSoil === selectedSoil;
}

function climateHardinessOk(fruit, climateId, scale) {
  // Potted citrus & passionfruit can be overwintered indoors in any climate
  if (fruit.scale === "balcon-pot" && (fruit.category === "agrumes" || fruit.slug === "passiflore")) {
    return true;
  }
  const minRequired = CLIMATE_MIN_TEMP[climateId] ?? -15;
  return Number(fruit.hardiness_min) <= minRequired;
}

function initFruitsDirectory() {
  const root = document.getElementById("fruits-root");
  const dataEl = document.getElementById("fruits-data");
  const climatesEl = document.getElementById("fruits-climates-data");
  if (!root || !dataEl || !climatesEl) return;

  let fruits = [];
  let climates = [];
  try {
    fruits = JSON.parse(dataEl.textContent || "[]");
    climates = JSON.parse(climatesEl.textContent || "[]");
  } catch {
    return;
  }

  const climateMap = Object.fromEntries(climates.map((c) => [c.id, c]));
  const fruitMap = Object.fromEntries(fruits.map((f) => [f.slug, f]));
  const currentMonth = new Date().getMonth() + 1;

  const nowBtn = document.getElementById("fruit-period-now-btn");
  if (nowBtn) {
    nowBtn.textContent = `À faire en ${MONTHS_FULL[currentMonth - 1]}`;
  }

  let activeClimate = loadGardenProfileLocal().climate_zone || "tempere";
  if (!climateMap[activeClimate]) activeClimate = "tempere";
  let activeCat = "all";
  let activePeriod = "all";
  let activeScale = "all";
  let activeTrait = "all";
  let activeDiff = "all";

  const climateBtns = Array.from(root.querySelectorAll("[data-fruit-climate]"));
  const catBtns = Array.from(root.querySelectorAll("[data-fruit-cat]"));
  const periodBtns = Array.from(root.querySelectorAll("[data-fruit-period]"));
  const scaleBtns = Array.from(root.querySelectorAll("[data-fruit-scale]"));
  const traitBtns = Array.from(root.querySelectorAll("[data-fruit-trait]"));
  const diffBtns = Array.from(root.querySelectorAll("[data-fruit-diff]"));
  const searchInput = document.getElementById("fruits-search");
  const countEl = document.getElementById("fruits-count");
  const emptyEl = document.getElementById("fruits-empty");
  const cards = Array.from(root.querySelectorAll(".fruit-card"));
  const climTitleEl = document.getElementById("fruits-climate-title");
  const climDescEl = document.getElementById("fruits-climate-desc");

  function getClimateShifts() {
    const cl = climateMap[activeClimate] || climates[0];
    return {
      cl,
      springShift: cl ? Number(cl.spring_shift_months) || 0 : 0,
      autumnShift: cl ? Number(cl.autumn_shift_months) || 0 : 0,
    };
  }

  function shiftFruitSpan(months, springShift, autumnShift) {
    const raw = Array.isArray(months) ? months.map(Number) : [];
    const shifted = new Set(shiftCropMonths(raw, springShift, autumnShift));
    if (springShift < 0 && raw.includes(6) && raw.includes(7)) shifted.add(6);
    if (autumnShift > 0 && raw.includes(7) && raw.includes(8)) shifted.add(8);
    return Array.from(shifted).sort((a, b) => a - b);
  }

  function shiftedFruitMonths(fruit, springShift, autumnShift) {
    return {
      plant: shiftFruitSpan(fruit.plant_months, springShift, autumnShift),
      prune: shiftFruitSpan(fruit.prune_months, springShift, autumnShift),
      harvest: shiftFruitSpan(fruit.harvest_months, springShift, autumnShift),
    };
  }

  function renderCalendars() {
    const { cl, springShift, autumnShift } = getClimateShifts();
    if (climTitleEl && cl) {
      climTitleEl.textContent = `${cl.label} — fin des gelées : ${cl.frost_end}`;
    }
    if (climDescEl && cl) {
      climDescEl.textContent = cl.summary;
    }

    for (const card of cards) {
      const slug = card.dataset.fruitSlug;
      const fruit = fruitMap[slug];
      if (!fruit) continue;
      const bar = card.querySelector(`[data-fruit-months-bar="${CSS.escape(slug)}"]`);
      if (!bar) continue;

      const { plant, prune, harvest } = shiftedFruitMonths(fruit, springShift, autumnShift);
      const plantSet = new Set(plant);
      const pruneSet = new Set(prune);
      const harvestSet = new Set(harvest);

      bar.innerHTML = MONTHS_SHORT.map((letter, idx) => {
        const m = idx + 1;
        const isNow = m === currentMonth;
        const marks = [];
        if (plantSet.has(m)) marks.push('<i class="cal-dot is-plant" title="Plantation"></i>');
        if (pruneSet.has(m)) marks.push('<i class="cal-dot is-prune" title="Taille"></i>');
        if (harvestSet.has(m)) marks.push('<i class="cal-dot is-harvest" title="Récolte"></i>');
        return `<span class="crop-m-cell ${isNow ? "is-now" : ""}" title="${MONTHS_FULL[idx]}"><em>${letter}</em><span class="crop-m-dots">${marks.join("")}</span></span>`;
      }).join("");
    }
  }

  function periodMatches(fruit, springShift, autumnShift) {
    if (activePeriod === "all") return true;
    const { plant, prune, harvest } = shiftedFruitMonths(fruit, springShift, autumnShift);
    if (activePeriod === "now") {
      return plant.includes(currentMonth) || prune.includes(currentMonth) || harvest.includes(currentMonth);
    }
    if (activePeriod === "harvest-early") return [5, 6, 7].some((m) => harvest.includes(m));
    if (activePeriod === "harvest-summer") return [8, 9].some((m) => harvest.includes(m));
    if (activePeriod === "harvest-late") return [10, 11, 12, 1, 2, 3, 4].some((m) => harvest.includes(m));
    return true;
  }

  function traitMatches(card) {
    if (activeTrait === "all") return true;
    const poll = card.dataset.pollination || "";
    const soil = card.dataset.soil || "";
    const hardiness = Number(card.dataset.hardiness || 0);
    if (activeTrait === "autofertile") return poll === "autofertile";
    if (activeTrait === "croisee") return poll === "croisee" || poll === "partiel";
    if (activeTrait === "calcaire") return soil === "calcaire" || soil === "tout-sol";
    if (activeTrait === "acide") return soil === "acide" || soil === "tout-sol";
    if (activeTrait === "rustique") return hardiness <= -20;
    return true;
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
    const { springShift, autumnShift } = getClimateShifts();
    const maxScaleRank = activeScale === "all" ? 99 : SCALE_RANK[activeScale] || 99;
    let shown = 0;

    for (const card of cards) {
      const slug = card.dataset.fruitSlug;
      const fruit = fruitMap[slug];
      const okCat = activeCat === "all" || card.dataset.category === activeCat;
      const okScale = activeScale === "all" || (SCALE_RANK[card.dataset.scale] || 1) <= maxScaleRank;
      const okTrait = traitMatches(card);
      const okDiff = activeDiff === "all" || card.dataset.difficulty === activeDiff;
      const okPeriod = fruit ? periodMatches(fruit, springShift, autumnShift) : true;
      const hay = norm(card.dataset.search || "");
      const okQ = !q || q.split(/\s+/).every((tok) => hay.includes(tok));

      const visible = okCat && okScale && okTrait && okDiff && okPeriod && okQ;
      card.hidden = !visible;
      if (visible) shown += 1;
    }

    if (countEl) {
      countEl.textContent = `${shown} fiche${shown > 1 ? "s" : ""} affichée${shown > 1 ? "s" : ""}`;
    }
    if (emptyEl) {
      emptyEl.hidden = shown > 0;
    }
  }

  function resetFilters() {
    activeCat = "all";
    activePeriod = "all";
    activeScale = "all";
    activeTrait = "all";
    activeDiff = "all";
    if (searchInput) searchInput.value = "";
    syncPillGroup(catBtns, "data-fruit-cat", "all");
    syncPillGroup(periodBtns, "data-fruit-period", "all");
    syncPillGroup(scaleBtns, "data-fruit-scale", "all");
    syncPillGroup(traitBtns, "data-fruit-trait", "all");
    syncPillGroup(diffBtns, "data-fruit-diff", "all");
    applyFilters();
  }

  let renderGuideFn = () => {};

  climateBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeClimate = btn.getAttribute("data-fruit-climate") || "tempere";
      syncPillGroup(climateBtns, "data-fruit-climate", activeClimate);
      saveGardenProfilePatch({ climate_zone: activeClimate });
      renderCalendars();
      applyFilters();
      renderGuideFn();
    });
  });

  catBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.getAttribute("data-fruit-cat") || "all";
      syncPillGroup(catBtns, "data-fruit-cat", activeCat);
      applyFilters();
    });
  });

  periodBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activePeriod = btn.getAttribute("data-fruit-period") || "all";
      syncPillGroup(periodBtns, "data-fruit-period", activePeriod);
      applyFilters();
    });
  });

  scaleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeScale = btn.getAttribute("data-fruit-scale") || "all";
      syncPillGroup(scaleBtns, "data-fruit-scale", activeScale);
      applyFilters();
    });
  });

  traitBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTrait = btn.getAttribute("data-fruit-trait") || "all";
      syncPillGroup(traitBtns, "data-fruit-trait", activeTrait);
      applyFilters();
    });
  });

  diffBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeDiff = btn.getAttribute("data-fruit-diff") || "all";
      syncPillGroup(diffBtns, "data-fruit-diff", activeDiff);
      applyFilters();
    });
  });

  searchInput?.addEventListener("input", applyFilters);

  // Interactive orchard & harvest coverage guide
  const scaleSelect = document.getElementById("fruit-guide-scale");
  const soilSelect = document.getElementById("fruit-guide-soil");
  const pollSelect = document.getElementById("fruit-guide-poll");
  const guideOut = document.getElementById("fruit-guide-output");
  const presetBtns = Array.from(root.querySelectorAll("[data-fruit-preset]"));

  function renderGuide() {
    if (!scaleSelect || !soilSelect || !pollSelect || !guideOut) return;
    const scale = scaleSelect.value || "petit-jardin";
    const soil = soilSelect.value || "all";
    const poll = pollSelect.value || "all";
    const maxRank = SCALE_RANK[scale] || 2;
    const { springShift, autumnShift } = getClimateShifts();

    const matched = fruits.filter((f) => {
      const okScale = (SCALE_RANK[f.scale] || 1) <= maxRank;
      const okSoil = soilMatches(f.soil_ph, soil);
      const okPoll = poll === "all" || f.pollination === "autofertile";
      const okClim = climateHardinessOk(f, activeClimate, scale);
      return okScale && okSoil && okPoll && okClim;
    });

    const monthCounts = new Array(12).fill(0);
    const shiftedHarvest = new Map();
    for (const f of matched) {
      const { harvest } = shiftedFruitMonths(f, springShift, autumnShift);
      shiftedHarvest.set(f.slug, harvest);
      for (const m of new Set(harvest)) {
        if (m >= 1 && m <= 12) monthCounts[m - 1] += 1;
      }
    }
    const coveredMonths = monthCounts.filter((c) => c > 0).length;

    const isWinter = (h) => h.some((m) => m === 12 || m <= 3);
    const early = matched.filter((f) => {
      const h = shiftedHarvest.get(f.slug) || [];
      return !isWinter(h) && h.some((m) => m >= 4 && m <= 7);
    });
    const mid = matched.filter((f) => {
      const h = shiftedHarvest.get(f.slug) || [];
      return !isWinter(h) && !h.some((m) => m >= 4 && m <= 7) && h.some((m) => m === 8 || m === 9) && !h.some((m) => m >= 10);
    });
    const late = matched.filter((f) => {
      const h = shiftedHarvest.get(f.slug) || [];
      return isWinter(h) || (!h.some((m) => m >= 4 && m <= 7) && h.some((m) => m >= 10));
    });

    const chipHtml = (list) =>
      list
        .map(
          (f) =>
            `<a class="animal-rec-chip" href="#fruit-${encodeURIComponent(f.slug)}">${escapeHtml(f.name.split("(")[0].trim())}</a>`
        )
        .join("");

    const monthStripHtml = MONTHS_SHORT.map((letter, idx) => {
      const count = monthCounts[idx];
      const covered = count > 0;
      return `<span class="fruit-cov-cell ${covered ? "is-covered" : ""}" title="${MONTHS_FULL[idx]} : ${count} fruitier${count > 1 ? "s" : ""} en récolte"><em>${letter}</em><strong>${count}</strong></span>`;
    }).join("");

    const pollTip =
      poll === "autofertile"
        ? "Toutes les espèces affichées fructifient seules (1 seul plant suffit)."
        : "Pour les fruitiers à pollinisation croisée (pommier, poirier, baie de mai, châtaignier, noisetier), associez 2 variétés fleurissant en même temps (et pour le kiwi, espèce dioïque, 1 pied mâle + 1 pied femelle ou une variété autofertile).";

    guideOut.innerHTML = `
      <div class="animal-guide-result">
        <div class="animal-guide-top">
          <strong>${matched.length} fruitier${matched.length > 1 ? "s" : ""} adapté${matched.length > 1 ? "s" : ""} · Récoltes possibles sur ${coveredMonths} mois / 12</strong>
          <button type="button" class="btn btn-secondary btn-sm" id="fruit-guide-apply-btn">Filtrer la grille ci-dessous</button>
        </div>
        <p class="animal-guide-advice">${escapeHtml(SCALE_ADVICE[scale] || "")}</p>
        <div class="fruit-coverage-strip" aria-label="Nombre de fruitiers en récolte par mois">
          <span class="fruit-cov-label">Étalement des récoltes (nombre d'espèces / mois) :</span>
          <div class="fruit-cov-months">${monthStripHtml}</div>
        </div>
        ${
          early.length
            ? `<div class="animal-rec-group"><span class="animal-rec-label">Printemps &amp; début d'été (mai–juil.) :</span><div class="animal-rec-chips">${chipHtml(early)}</div></div>`
            : ""
        }
        ${
          mid.length
            ? `<div class="animal-rec-group"><span class="animal-rec-label">Plein été (août–sept.) :</span><div class="animal-rec-chips">${chipHtml(mid)}</div></div>`
            : ""
        }
        ${
          late.length
            ? `<div class="animal-rec-group"><span class="animal-rec-label">Automne &amp; garde / agrumes d'hiver :</span><div class="animal-rec-chips">${chipHtml(late)}</div></div>`
            : ""
        }
        <p class="animal-guide-note">${escapeHtml(pollTip)}</p>
      </div>
    `;

    const applyBtn = document.getElementById("fruit-guide-apply-btn");
    applyBtn?.addEventListener("click", () => {
      activeScale = scale;
      syncPillGroup(scaleBtns, "data-fruit-scale", activeScale);
      if (poll === "autofertile") {
        activeTrait = "autofertile";
      } else if (soil === "calcaire" || soil === "acide") {
        activeTrait = soil;
      } else {
        activeTrait = "all";
      }
      syncPillGroup(traitBtns, "data-fruit-trait", activeTrait);
      activeCat = "all";
      syncPillGroup(catBtns, "data-fruit-cat", "all");
      activePeriod = "all";
      syncPillGroup(periodBtns, "data-fruit-period", "all");
      applyFilters();
      document.getElementById("fruits-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  renderGuideFn = renderGuide;
  scaleSelect?.addEventListener("change", renderGuide);
  soilSelect?.addEventListener("change", renderGuide);
  pollSelect?.addEventListener("change", renderGuide);

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const [sc, so, po] = (btn.getAttribute("data-fruit-preset") || "petit-jardin,all,all").split(",");
      if (scaleSelect) scaleSelect.value = sc;
      if (soilSelect) soilSelect.value = so;
      if (pollSelect) pollSelect.value = po;
      presetBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      renderGuide();
    });
  });

  // Smooth jump and highlight when clicking companion links or URL hashes (#fruit-...)
  function focusHashCard() {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith("#fruit-")) return;
    const target = document.getElementById(hash.slice(1));
    if (!target || !target.classList.contains("fruit-card")) return;
    if (target.hidden) resetFilters();
    cards.forEach((c) => c.classList.remove("is-hash-highlight"));
    target.classList.add("is-hash-highlight");
    target.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  window.addEventListener("hashchange", focusHashCard);
  root.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#fruit-"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    const target = document.getElementById(id);
    if (target && target.hidden) resetFilters();
  });

  syncPillGroup(climateBtns, "data-fruit-climate", activeClimate);
  renderCalendars();
  applyFilters();
  renderGuide();
  focusHashCard();
}

document.addEventListener("DOMContentLoaded", initFruitsDirectory);
