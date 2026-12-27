import { escapeHtml, loadGardenProfileLocal } from "./app.js";
import { norm } from "./agronomy-math.js";

const THEME_KEY = "maraichage_theme_v1";
const FONT_SIZE_KEY = "maraichage_font_large_v1";

/* ---------- 1. Reading Preferences (Dark Mode "Lecture du soir" + Text Size) ---------- */

export function initReadingPreferences() {
  const root = document.documentElement;
  const themeBtn = document.getElementById("theme-toggle-btn");
  const fontBtn = document.getElementById("font-size-btn");

  const applyTheme = (mode) => {
    const isDark = mode === "dark";
    root.dataset.theme = isDark ? "dark" : "light";
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", isDark ? "true" : "false");
      themeBtn.textContent = isDark ? "☀" : "☾";
      themeBtn.title = isDark ? "Revenir au papier clair" : "Mode lecture du soir";
    }
  };

  const applyFont = (large) => {
    root.dataset.fontScale = large ? "large" : "normal";
    if (fontBtn) {
      fontBtn.setAttribute("aria-pressed", large ? "true" : "false");
      fontBtn.classList.toggle("is-active", large);
    }
  };

  let savedTheme = "light";
  let savedLarge = false;
  try {
    savedTheme = localStorage.getItem(THEME_KEY) || "light";
    savedLarge = localStorage.getItem(FONT_SIZE_KEY) === "1";
  } catch {}

  applyTheme(savedTheme);
  applyFont(savedLarge);

  themeBtn?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
  });

  fontBtn?.addEventListener("click", () => {
    const next = root.dataset.fontScale !== "large";
    applyFont(next);
    try {
      localStorage.setItem(FONT_SIZE_KEY, next ? "1" : "0");
    } catch {}
  });
}

/* ---------- 2. Global Instant Search (Ctrl+K / /) ---------- */

export function initGlobalSearch() {
  const triggerBtn = document.getElementById("open-search-btn");
  if (!triggerBtn) return;

  let indexCache = null;
  let lastFocused = null;
  let activeResultIdx = 0;

  const modal = document.createElement("div");
  modal.className = "search-backdrop";
  modal.id = "search-modal";
  modal.hidden = true;
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Recherche globale dans le cours");
  modal.innerHTML = `
    <div class="search-dialog">
      <div class="search-input-row">
        <span class="search-icon" aria-hidden="true">⌕</span>
        <input type="search" id="global-search-input" class="global-search-input" placeholder="Rechercher un chapitre, un légume, un fruit, un animal, un diagnostic (ex. figuier, poule, mildiou, pH…)" autocomplete="off">
        <button type="button" class="search-close-btn" id="close-search-btn" aria-label="Fermer la recherche">Échap</button>
      </div>
      <div class="search-results" id="global-search-results" role="listbox" aria-label="Résultats de recherche"></div>
      <div class="search-footer">
        <span>↑↓ naviguer · ↵ ouvrir · Échap fermer</span>
        <span id="global-search-count"></span>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const input = modal.querySelector("#global-search-input");
  const resultsEl = modal.querySelector("#global-search-results");
  const countEl = modal.querySelector("#global-search-count");
  const closeBtn = modal.querySelector("#close-search-btn");

  async function ensureIndex() {
    if (indexCache) return indexCache;
    try {
      const res = await fetch("/search-index.json");
      if (res.ok) {
        const data = await res.json();
        indexCache = Array.isArray(data)
          ? data.map((item) => ({
              ...item,
              _hay: norm(`${item.title} ${item.snippet} ${item.badge} ${item.keywords || ""}`),
              _titleNorm: norm(item.title),
            }))
          : [];
      }
    } catch {
      indexCache = [];
    }
    return indexCache || [];
  }

  function renderResults(query) {
    const list = indexCache || [];
    const q = norm(query.trim());
    let matches;
    if (!q) {
      matches = list.filter((x) => x.kind === "chapitre" || x.kind === "fiche" || x.kind === "agenda").slice(0, 8);
    } else {
      const terms = q.split(/\s+/).filter(Boolean);
      matches = list
        .filter((item) => terms.every((t) => item._hay.includes(t)))
        .sort((a, b) => {
          const aTitle = a._titleNorm.includes(q) ? 0 : 1;
          const bTitle = b._titleNorm.includes(q) ? 0 : 1;
          return aTitle - bTitle;
        })
        .slice(0, 14);
    }

    activeResultIdx = 0;
    if (countEl) {
      countEl.textContent = q
        ? `${matches.length} résultat${matches.length > 1 ? "s" : ""}`
        : `${list.length} entrées indexées`;
    }

    if (matches.length === 0) {
      resultsEl.innerHTML = `<p class="search-empty">Aucun résultat pour « ${escapeHtml(
        query.trim()
      )} ». Essayez un mot plus simple (ex. compost, carotte, mildiou, pH).</p>`;
      return;
    }

    resultsEl.innerHTML = matches
      .map(
        (item, idx) => `
      <a class="search-result-item ${idx === 0 ? "is-active" : ""}" role="option" aria-selected="${
          idx === 0 ? "true" : "false"
        }" href="${escapeHtml(item.url)}" data-search-idx="${idx}">
        <span class="search-kind-badge kind-${escapeHtml(item.kind)}">${escapeHtml(item.badge)}</span>
        <strong class="search-result-title">${escapeHtml(item.title)}</strong>
        <span class="search-result-snippet">${escapeHtml(item.snippet)}</span>
      </a>`
      )
      .join("");
  }

  async function openModal() {
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("lightbox-open");
    input.value = "";
    resultsEl.innerHTML = `<p class="search-empty">Chargement de l'index…</p>`;
    input.focus();
    await ensureIndex();
    renderResults("");
  }

  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove("lightbox-open");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
  }

  function updateActiveOption(nextIdx) {
    const items = Array.from(resultsEl.querySelectorAll(".search-result-item"));
    if (items.length === 0) return;
    activeResultIdx = (nextIdx + items.length) % items.length;
    items.forEach((el, idx) => {
      const active = idx === activeResultIdx;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-selected", active ? "true" : "false");
      if (active) el.scrollIntoView({ block: "nearest" });
    });
  }

  triggerBtn.addEventListener("click", openModal);
  closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  input.addEventListener("input", () => renderResults(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      updateActiveOption(activeResultIdx + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      updateActiveOption(activeResultIdx - 1);
    } else if (e.key === "Enter") {
      const active = resultsEl.querySelector(".search-result-item.is-active");
      if (active) {
        e.preventDefault();
        window.location.href = active.getAttribute("href");
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (!modal.hidden) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openModal();
      return;
    }
    if (
      e.key === "/" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName || "")
    ) {
      e.preventDefault();
      openModal();
    }
  });
}

/* ---------- 3. Inline Glossary Tooltips inside Chapters ---------- */

export function initInlineGlossaryTooltips() {
  const prose = document.querySelector(".chapter-article .prose, .science-page, .crops-page, .fruits-page, .animals-page, .wild-plants-page, .diagnostic-page");
  if (!prose) return;

  const popover = document.createElement("div");
  popover.className = "glossary-popover";
  popover.id = "glossary-popover";
  popover.hidden = true;
  popover.setAttribute("role", "dialog");
  popover.setAttribute("aria-label", "Définition du glossaire");
  popover.innerHTML = `
    <div class="glossary-popover-head">
      <strong id="gp-pop-term"></strong>
      <button type="button" class="glossary-popover-close" aria-label="Fermer la définition">✕</button>
    </div>
    <img id="gp-pop-img" class="glossary-popover-thumb" alt="" loading="lazy" decoding="async" hidden>
    <p id="gp-pop-def"></p>
    <div class="glossary-popover-links">
      <a id="gp-pop-glossary-link" href="/glossaire">Voir dans le glossaire →</a>
      <a id="gp-pop-chapter-link" href="/" hidden></a>
    </div>
  `;
  document.body.appendChild(popover);

  const termEl = popover.querySelector("#gp-pop-term");
  const imgEl = popover.querySelector("#gp-pop-img");
  const defEl = popover.querySelector("#gp-pop-def");
  const linkEl = popover.querySelector("#gp-pop-glossary-link");
  const chLinkEl = popover.querySelector("#gp-pop-chapter-link");
  const closeBtn = popover.querySelector(".glossary-popover-close");
  let activeTrigger = null;
  let openScrollY = 0;

  function closePopover() {
    popover.hidden = true;
    if (activeTrigger) {
      activeTrigger.setAttribute("aria-expanded", "false");
      activeTrigger = null;
    }
  }

  function openPopover(btn) {
    if (activeTrigger === btn && !popover.hidden) {
      closePopover();
      return;
    }
    if (activeTrigger) activeTrigger.setAttribute("aria-expanded", "false");
    activeTrigger = btn;
    openScrollY = window.scrollY;
    btn.setAttribute("aria-expanded", "true");

    const termLabel = btn.dataset.glossaryTerm || btn.textContent;
    termEl.textContent = termLabel;
    const imgSrc = btn.dataset.glossaryImg || "";
    if (imgSrc) {
      imgEl.src = imgSrc;
      imgEl.alt = termLabel;
      imgEl.hidden = false;
    } else {
      imgEl.hidden = true;
      imgEl.removeAttribute("src");
      imgEl.alt = "";
    }
    defEl.textContent = btn.dataset.glossaryDef || "";
    linkEl.href = `/glossaire#terme-${encodeURIComponent(btn.dataset.glossarySlug || "")}`;

    const targetSlug = btn.dataset.glossaryChapter || "";
    const targetNum = btn.dataset.glossaryChNum || "";
    const currentPath = window.location.pathname;
    if (targetSlug && currentPath !== `/cours/${targetSlug}`) {
      chLinkEl.href = `/cours/${encodeURIComponent(targetSlug)}`;
      chLinkEl.textContent = targetNum ? `Expliqué au Ch. ${targetNum} →` : "Voir le chapitre →";
      chLinkEl.hidden = false;
    } else {
      chLinkEl.hidden = true;
    }

    popover.hidden = false;
    const isMobileSheet = window.innerWidth <= 640;
    if (isMobileSheet) {
      popover.style.width = "";
      popover.style.left = "";
      popover.style.top = "";
      return;
    }

    const rect = btn.getBoundingClientRect();
    const popW = Math.min(360, window.innerWidth - 24);
    popover.style.width = `${popW}px`;
    const popH = popover.offsetHeight || 160;
    const left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.left + rect.width / 2 - popW / 2));
    const spaceBelow = window.innerHeight - rect.bottom;
    const rawTop = spaceBelow > popH + 16 ? rect.bottom + 8 : rect.top - popH - 8;
    const top = Math.max(12, Math.min(window.innerHeight - popH - 12, rawTop));
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }

  prose.addEventListener("click", (e) => {
    const btn = e.target.closest(".glossary-inline-term");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    openPopover(btn);
  });

  closeBtn.addEventListener("click", () => {
    const prev = activeTrigger;
    closePopover();
    prev?.focus({ preventScroll: true });
  });

  document.addEventListener("click", (e) => {
    if (!popover.hidden && !popover.contains(e.target) && !e.target.closest(".glossary-inline-term")) {
      closePopover();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !popover.hidden) {
      const prev = activeTrigger;
      closePopover();
      prev?.focus({ preventScroll: true });
    }
  });
  window.addEventListener(
    "scroll",
    () => {
      if (!popover.hidden && Math.abs(window.scrollY - openScrollY) > 65) {
        closePopover();
      }
    },
    { passive: true }
  );
}

/* ---------- 4. Personalized "Mon Potager" Context Banner inside Chapters ---------- */

const SOIL_HINTS = {
  argileux: "Sol argileux : travaillez uniquement sur terre ressuyée, privilégiez les planches légèrement surélevées (10–15 cm) et recouvrez vos semis fins de compost tamisé.",
  sableux: "Sol sableux : fractionnez vos apports de compost dans la saison, maintenez un paillage épais permanent et arrosez plus régulièrement en doses modérées.",
  limoneux: "Sol limoneux : ne laissez jamais la terre nue sous la pluie (risque de croûte de battance) — un paillis léger ou engrais vert protège vos grumeaux.",
  franc: "Sol franc équilibré : vous avez une base idéale — conservez-la avec 0,5 à 1 cm de compost mûr par an (2 à 4 kg/m²) et un paillage estival.",
};

const CLIMATE_HINTS = {
  oceanique: "Climat océanique : surveillez les limaces au printemps et aérez bien les tomates face aux pluies fines.",
  continental: "Climat continental / montagne : décalez les semis de printemps de 2–3 semaines et utilisez P17 ou châssis froid.",
  mediterraneen: "Climat méditerranéen : avancez les semis de 3–4 semaines au printemps, paillez à 10–12 cm en été et profitez de la grande saison d'automne.",
};

export function initChapterGardenHint() {
  const banner = document.getElementById("chapter-garden-hint");
  if (!banner) return;

  const gp = loadGardenProfileLocal();
  const hasSoil = Boolean(gp.soil_type && SOIL_HINTS[gp.soil_type]);
  const hasClimate = Boolean(gp.climate_zone && CLIMATE_HINTS[gp.climate_zone]);
  if (!hasSoil && !hasClimate) return;

  const bedCount = Math.max(1, Math.min(50, Math.round(Number(gp.bed_count) || 4)));
  const bedLen = Math.max(1, Math.min(50, Number(gp.bed_length_m) || 4));
  const surface = (0.8 * bedCount * bedLen).toFixed(1).replace(".", ",");
  const lines = [];
  if (hasSoil) lines.push(SOIL_HINTS[gp.soil_type]);
  if (hasClimate) lines.push(CLIMATE_HINTS[gp.climate_zone]);

  banner.innerHTML = `
    <div class="cgh-head">
      <strong>Repère pour votre potager (${bedCount} planche${bedCount > 1 ? "s" : ""} · ${surface} m²)</strong>
      <a href="/carnet#dash-garden-heading">Modifier mon profil →</a>
    </div>
    <p>${escapeHtml(lines.join(" "))}</p>
  `;
  banner.hidden = false;
}
