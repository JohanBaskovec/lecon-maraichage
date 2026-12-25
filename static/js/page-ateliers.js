import { isAuthenticated, loadLocalProgress } from "./app.js";
import { norm } from "./agronomy-math.js";

function initAteliersDirectory() {
  const root = document.getElementById("ateliers-root");
  if (!root) return;

  const cards = Array.from(root.querySelectorAll(".atelier-dir-card"));
  const themeBtns = Array.from(root.querySelectorAll("[data-atelier-theme]"));
  const statusBtns = Array.from(root.querySelectorAll("[data-atelier-status]"));
  const searchInput = document.getElementById("ateliers-search");
  const countEl = document.getElementById("ateliers-count");
  const emptyEl = document.getElementById("ateliers-empty");
  const progressText = document.getElementById("ateliers-progress-text");
  const progressBar = document.getElementById("ateliers-progress-bar");

  // Merge server completed exercises with anonymous localStorage when not signed in.
  const doneSet = new Set();
  try {
    const serverList = JSON.parse(root.dataset.completedExercises || "[]");
    if (Array.isArray(serverList)) {
      serverList.forEach((id) => doneSet.add(id));
    }
  } catch {}

  if (!isAuthenticated()) {
    const local = loadLocalProgress();
    (local.completed_exercises || []).forEach((id) => doneSet.add(id));
  }

  let doneCount = 0;
  for (const card of cards) {
    const id = card.dataset.exerciseId;
    const isDone = doneSet.has(id);
    if (isDone) doneCount += 1;
    card.dataset.done = isDone ? "true" : "false";
    card.classList.toggle("is-done", isDone);
    const pill = card.querySelector("[data-status-pill]");
    if (pill) {
      pill.textContent = isDone ? "✓ Validé" : "À pratiquer";
      pill.classList.toggle("is-done", isDone);
    }
  }

  if (progressText) {
    progressText.textContent = `${doneCount} / ${cards.length} ateliers validés`;
  }
  if (progressBar && cards.length > 0) {
    progressBar.style.width = `${Math.round((doneCount / cards.length) * 100)}%`;
  }

  let activeTheme = "all";
  let activeStatus = "all";

  function applyFilters() {
    const q = norm(searchInput?.value.trim() || "");
    let shown = 0;
    for (const card of cards) {
      const themeOk = activeTheme === "all" || card.dataset.theme === activeTheme;
      const isDone = card.dataset.done === "true";
      const statusOk =
        activeStatus === "all" ||
        (activeStatus === "done" && isDone) ||
        (activeStatus === "todo" && !isDone);
      const textOk = !q || norm(card.dataset.search || "").includes(q);
      const visible = themeOk && statusOk && textOk;
      card.hidden = !visible;
      if (visible) shown += 1;
    }
    if (countEl) {
      countEl.textContent = `${shown} atelier${shown > 1 ? "s" : ""} affiché${shown > 1 ? "s" : ""}`;
    }
    if (emptyEl) emptyEl.hidden = shown > 0;
  }

  themeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTheme = btn.dataset.atelierTheme || "all";
      themeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  statusBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStatus = btn.dataset.atelierStatus || "all";
      statusBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  searchInput?.addEventListener("input", applyFilters);
  applyFilters();
}

document.addEventListener("DOMContentLoaded", initAteliersDirectory);
