import { loadGardenProfileLocal, saveGardenProfilePatch } from "./app.js";
import { MONTHS_FULL, MONTHS_SHORT, norm, shiftCropMonths } from "./agronomy-math.js";

function initCropsDirectory() {
  const root = document.getElementById("crops-root");
  const cropsDataEl = document.getElementById("crops-data");
  const climatesDataEl = document.getElementById("climates-data");
  if (!root || !cropsDataEl || !climatesDataEl) return;

  let crops = [];
  let climates = [];
  try {
    crops = JSON.parse(cropsDataEl.textContent || "[]");
    climates = JSON.parse(climatesDataEl.textContent || "[]");
  } catch {
    return;
  }

  const climateMap = Object.fromEntries(climates.map((c) => [c.id, c]));
  const cropMap = Object.fromEntries(crops.map((c) => [c.slug, c]));

  const currentMonth = new Date().getMonth() + 1;
  const nowBtn = document.getElementById("crop-month-now-btn");
  if (nowBtn) {
    nowBtn.textContent = `À faire en ${MONTHS_FULL[currentMonth - 1]}`;
  }

  let activeClimate = loadGardenProfileLocal().climate_zone || "tempere";
  if (!climateMap[activeClimate]) activeClimate = "tempere";
  let activePeriod = "all";
  let activeCat = "all";
  let activeDiff = "all";

  const climateBtns = Array.from(root.querySelectorAll("[data-climate-select]"));
  const monthBtns = Array.from(root.querySelectorAll("[data-crop-month]"));
  const catBtns = Array.from(root.querySelectorAll("[data-crop-cat]"));
  const diffBtns = Array.from(root.querySelectorAll("[data-crop-diff]"));
  const searchInput = document.getElementById("crops-search");
  const countEl = document.getElementById("crops-count");
  const emptyEl = document.getElementById("crops-empty");
  const cards = Array.from(root.querySelectorAll(".crop-card"));
  const climTitleEl = document.getElementById("crops-climate-title");
  const climDescEl = document.getElementById("crops-climate-desc");

  function getClimateShifts() {
    const cl = climateMap[activeClimate] || climates[0];
    return {
      cl,
      springShift: cl ? Number(cl.spring_shift_months) || 0 : 0,
      autumnShift: cl ? Number(cl.autumn_shift_months) || 0 : 0,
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
      const slug = card.dataset.cropSlug;
      const crop = cropMap[slug];
      if (!crop) continue;
      const bar = card.querySelector(`[data-months-bar="${CSS.escape(slug)}"]`);
      if (!bar) continue;

      const sow = new Set(shiftCropMonths(crop.sow_months || [], springShift, autumnShift));
      const plant = new Set(shiftCropMonths(crop.plant_months || [], springShift, autumnShift));
      const harvest = new Set(shiftCropMonths(crop.harvest_months || [], springShift, autumnShift));

      bar.innerHTML = MONTHS_SHORT.map((letter, idx) => {
        const m = idx + 1;
        const isNow = m === currentMonth;
        const marks = [];
        if (sow.has(m)) marks.push('<i class="cal-dot is-sow" title="Semis"></i>');
        if (plant.has(m)) marks.push('<i class="cal-dot is-plant" title="Plantation"></i>');
        if (harvest.has(m)) marks.push('<i class="cal-dot is-harvest" title="Récolte"></i>');
        return `<span class="crop-m-cell ${isNow ? "is-now" : ""}" title="${MONTHS_FULL[idx]}"><em>${letter}</em><span class="crop-m-dots">${marks.join("")}</span></span>`;
      }).join("");
    }
  }

  function periodMatches(crop, springShift, autumnShift) {
    if (activePeriod === "all") return true;
    const sow = shiftCropMonths(crop.sow_months || [], springShift, autumnShift);
    const plant = shiftCropMonths(crop.plant_months || [], springShift, autumnShift);
    const harvest = shiftCropMonths(crop.harvest_months || [], springShift, autumnShift);
    const activeSet = new Set([...sow, ...plant, ...harvest]);

    if (activePeriod === "now") return activeSet.has(currentMonth);
    if (activePeriod === "spring") return [3, 4, 5].some((m) => sow.includes(m) || plant.includes(m));
    if (activePeriod === "summer") return [6, 7, 8].some((m) => sow.includes(m) || plant.includes(m) || harvest.includes(m));
    if (activePeriod === "autumn") return [9, 10, 11, 12, 1, 2].some((m) => activeSet.has(m));
    return true;
  }

  function categoryMatches(cat) {
    if (activeCat === "all") return true;
    if (activeCat === "racine") return cat === "racine" || cat === "bulbe";
    if (activeCat === "feuille") return cat === "feuille";
    if (activeCat === "fruit") return cat === "fruit" || cat === "graine";
    if (activeCat === "vivace") return cat === "vivace" || cat === "aromatique";
    return true;
  }

  function applyFilters() {
    const q = norm(searchInput?.value.trim() || "");
    const { springShift, autumnShift } = getClimateShifts();
    let shown = 0;

    for (const card of cards) {
      const slug = card.dataset.cropSlug;
      const crop = cropMap[slug];
      const diffOk = activeDiff === "all" || card.dataset.difficulty === activeDiff;
      const catOk = categoryMatches(card.dataset.category || "");
      const textOk = !q || norm(card.dataset.search).includes(q);
      const perOk = crop ? periodMatches(crop, springShift, autumnShift) : true;
      const visible = diffOk && catOk && textOk && perOk;
      card.hidden = !visible;
      if (visible) shown += 1;
    }

    if (countEl) {
      countEl.textContent = `${shown} fiche${shown > 1 ? "s" : ""} affichée${shown > 1 ? "s" : ""}`;
    }
    if (emptyEl) emptyEl.hidden = shown > 0;
  }

  function syncClimateButtons() {
    climateBtns.forEach((b) => {
      const active = b.dataset.climateSelect === activeClimate;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  climateBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeClimate = btn.dataset.climateSelect;
      syncClimateButtons();
      saveGardenProfilePatch({ climate_zone: activeClimate });
      renderCalendars();
      applyFilters();
    });
  });

  monthBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activePeriod = btn.dataset.cropMonth;
      monthBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  catBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.dataset.cropCat;
      catBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  diffBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeDiff = btn.dataset.cropDiff;
      diffBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  searchInput?.addEventListener("input", applyFilters);

  syncClimateButtons();
  renderCalendars();
  applyFilters();

  const highlightHash = () => {
    cards.forEach((c) => c.classList.remove("is-highlighted"));
    const hash = window.location.hash;
    if (hash && hash.startsWith("#legume-")) {
      const target = document.getElementById(hash.slice(1));
      if (target && target.classList.contains("crop-card")) {
        target.hidden = false;
        target.classList.add("is-highlighted");
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };
  window.addEventListener("hashchange", highlightHash);
  highlightHash();
}

document.addEventListener("DOMContentLoaded", initCropsDirectory);
