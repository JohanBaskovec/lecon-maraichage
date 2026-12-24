import { escapeHtml, loadGardenProfileLocal, saveGardenProfilePatch } from "./app.js";

function initSheetsClimate() {
  const dataEl = document.getElementById("sheets-climates-data");
  const btns = Array.from(document.querySelectorAll("[data-sheet-climate]"));
  if (!dataEl || btns.length === 0) return;

  let climates = [];
  try {
    climates = JSON.parse(dataEl.textContent || "[]");
  } catch {
    return;
  }
  const map = Object.fromEntries(climates.map((c) => [c.id, c]));
  const summaryEl = document.getElementById("sheet-climate-summary");
  const springEl = document.getElementById("sheet-spring-note");
  const summerEl = document.getElementById("sheet-summer-note");
  const autumnEl = document.getElementById("sheet-autumn-note");

  function apply(id) {
    const cl = map[id] || climates[0];
    if (!cl) return;
    btns.forEach((b) => {
      const active = b.dataset.sheetClimate === cl.id;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (summaryEl) {
      summaryEl.innerHTML = `<strong>${escapeHtml(cl.label)}</strong> — Fin habituelle des gelées : <strong>${escapeHtml(
        cl.frost_end
      )}</strong>.`;
    }
    if (springEl) springEl.textContent = cl.spring_note;
    if (summerEl) summerEl.textContent = cl.summer_note;
    if (autumnEl) autumnEl.textContent = cl.autumn_note;
  }

  btns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.sheetClimate;
      saveGardenProfilePatch({ climate_zone: id });
      apply(id);
    });
  });

  apply(loadGardenProfileLocal().climate_zone || "tempere");
}

function initSingleSheetPrint() {
  const clearSinglePrint = () => {
    document.body.classList.remove("printing-single-sheet");
    document.querySelectorAll(".sheet-card.is-print-target").forEach((el) => {
      el.classList.remove("is-print-target");
    });
  };

  window.addEventListener("afterprint", clearSinglePrint);

  document.querySelectorAll("[data-print-sheet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      clearSinglePrint();
      const target = document.getElementById(btn.dataset.printSheet);
      if (!target) return;
      target.classList.add("is-print-target");
      document.body.classList.add("printing-single-sheet");
      window.print();
      setTimeout(clearSinglePrint, 500);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initSheetsClimate();
  initSingleSheetPrint();
});
