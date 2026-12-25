import { escapeHtml, loadGardenProfileLocal, saveGardenProfilePatch } from "./app.js";
import { buildCalendarIcs, shiftCropMonths } from "./agronomy-math.js";

function initAgendaPage() {
  const root = document.getElementById("agenda-root");
  const calEl = document.getElementById("agenda-calendar-data");
  const cropsEl = document.getElementById("agenda-crops-data");
  const climEl = document.getElementById("agenda-climates-data");
  if (!root || !calEl || !cropsEl || !climEl) return;

  let months = [];
  let crops = [];
  let climates = [];
  try {
    months = JSON.parse(calEl.textContent || "[]");
    crops = JSON.parse(cropsEl.textContent || "[]");
    climates = JSON.parse(climEl.textContent || "[]");
  } catch {
    return;
  }

  const climateMap = Object.fromEntries(climates.map((c) => [c.id, c]));
  const monthMap = Object.fromEntries(months.map((m) => [m.number, m]));

  const urlParams = new URLSearchParams(window.location.search);
  const urlMonth = Number(urlParams.get("mois"));
  let activeMonth = Number.isInteger(urlMonth) && urlMonth >= 1 && urlMonth <= 12 ? urlMonth : new Date().getMonth() + 1;
  let activeClimate = loadGardenProfileLocal().climate_zone || "tempere";
  if (!climateMap[activeClimate]) activeClimate = "tempere";

  const climateBtns = Array.from(root.querySelectorAll("[data-agenda-climate]"));
  const monthBtns = Array.from(root.querySelectorAll("[data-agenda-month]"));
  const titleEl = document.getElementById("agenda-title");
  const climTitleEl = document.getElementById("agenda-climate-title");
  const climDescEl = document.getElementById("agenda-climate-desc");
  const seasonEl = document.getElementById("agenda-season-badge");
  const headlineEl = document.getElementById("agenda-headline");
  const summaryEl = document.getElementById("agenda-summary-text");
  const tasksEl = document.getElementById("agenda-tasks-list");
  const chapterLinkEl = document.getElementById("agenda-chapter-link");
  const exportIcsBtn = document.getElementById("agenda-export-ics-btn");

  const sowList = document.getElementById("ag-sow-list");
  const plantList = document.getElementById("ag-plant-list");
  const harvestList = document.getElementById("ag-harvest-list");
  const sowCount = document.getElementById("ag-sow-count");
  const plantCount = document.getElementById("ag-plant-count");
  const harvestCount = document.getElementById("ag-harvest-count");

  function renderCropMiniList(listEl, countEl, items, emptyText) {
    if (countEl) countEl.textContent = `(${items.length})`;
    if (!listEl) return;
    if (items.length === 0) {
      listEl.innerHTML = `<p class="agenda-empty-col">${escapeHtml(emptyText)}</p>`;
      return;
    }
    listEl.innerHTML = items
      .map((c) => {
        const imgSrc = c.image_url || (c.image ? `/static/img/${encodeURIComponent(c.image)}` : "");
        const thumbHtml = imgSrc
          ? `<img class="agenda-crop-thumb" src="${escapeHtml(imgSrc)}" alt="" loading="lazy" decoding="async" />`
          : "";
        return `
      <a class="agenda-crop-item agenda-crop-item-with-thumb" href="/legumes#legume-${encodeURIComponent(c.slug)}">
        ${thumbHtml}
        <div class="agenda-crop-meta">
          <strong>${escapeHtml(c.name)}</strong>
          <span>${escapeHtml(c.family)} · ${escapeHtml(c.mode)}</span>
        </div>
      </a>`;
      })
      .join("");
  }

  function render() {
    const cl = climateMap[activeClimate] || climates[0];
    const springShift = cl ? Number(cl.spring_shift_months) || 0 : 0;
    const autumnShift = cl ? Number(cl.autumn_shift_months) || 0 : 0;
    const guide = monthMap[activeMonth] || months[0];

    climateBtns.forEach((b) => {
      const active = b.dataset.agendaClimate === activeClimate;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });

    monthBtns.forEach((b) => {
      const active = Number(b.dataset.agendaMonth) === activeMonth;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });

    if (climTitleEl && cl) climTitleEl.textContent = `${cl.label} — fin des gelées : ${cl.frost_end}`;
    if (climDescEl && cl) climDescEl.textContent = cl.summary;

    if (guide) {
      if (titleEl) titleEl.textContent = `${guide.name} au potager`;
      if (seasonEl) seasonEl.textContent = `${guide.season} · Mois ${guide.number}/12`;
      if (headlineEl) headlineEl.textContent = guide.headline;
      if (summaryEl) summaryEl.textContent = guide.summary;
      if (tasksEl) {
        tasksEl.innerHTML = guide.tasks.map((t) => `<li>${escapeHtml(t)}</li>`).join("");
      }
      if (chapterLinkEl) {
        chapterLinkEl.href = `/cours/${encodeURIComponent(guide.chapter_slug)}`;
        chapterLinkEl.textContent = `Lire le Chapitre ${guide.chapter_number} →`;
      }
    }

    const toSow = [];
    const toPlant = [];
    const toHarvest = [];

    for (const crop of crops) {
      const sow = shiftCropMonths(crop.sow_months || [], springShift, autumnShift);
      const plant = shiftCropMonths(crop.plant_months || [], springShift, autumnShift);
      const harvest = shiftCropMonths(crop.harvest_months || [], springShift, autumnShift);
      if (sow.includes(activeMonth)) toSow.push(crop);
      if (plant.includes(activeMonth)) toPlant.push(crop);
      if (harvest.includes(activeMonth)) toHarvest.push(crop);
    }

    renderCropMiniList(
      sowList,
      sowCount,
      toSow,
      "Pas de semis prioritaire en pleine terre ce mois-ci : profitez-en pour préparer vos planches et outils."
    );
    renderCropMiniList(
      plantList,
      plantCount,
      toPlant,
      "Aucune plantation indispensable ce mois-ci dans cette zone climatique."
    );
    renderCropMiniList(
      harvestList,
      harvestCount,
      toHarvest,
      "Période de repos hivernal : on profite des légumes de garde (courges, pommes de terre, oignons)."
    );
  }

  climateBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeClimate = btn.dataset.agendaClimate;
      saveGardenProfilePatch({ climate_zone: activeClimate });
      render();
    });
  });

  monthBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeMonth = Number(btn.dataset.agendaMonth);
      render();
    });
  });

  if (exportIcsBtn) {
    exportIcsBtn.addEventListener("click", () => {
      const cl = climateMap[activeClimate] || climates[0];
      const year = new Date().getFullYear();
      const ics = buildCalendarIcs(months, crops, cl, year);
      const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `agenda-potager-${cl ? cl.id : "tempere"}-${year}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  render();
}

document.addEventListener("DOMContentLoaded", initAgendaPage);
