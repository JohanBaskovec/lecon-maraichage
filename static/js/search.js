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

/* ---------- 3. Inline Lexicon Tooltips (Glossary, Crops, Fruits, Animals & Wild Plants) with Infinite Stacking ---------- */

export function initInlineGlossaryTooltips() {
  if (!document.querySelector(".glossary-inline-term")) return;

  let lexiconCache = null;
  let lexiconPromise = null;
  const stack = [];
  let baseScrollY = 0;

  async function loadLexicon() {
    if (lexiconCache) return lexiconCache;
    if (!lexiconPromise) {
      lexiconPromise = fetch("/lexique-index.json")
        .then((res) => (res.ok ? res.json() : {}))
        .then((data) => {
          lexiconCache = data && typeof data === "object" ? data : {};
          return lexiconCache;
        })
        .catch(() => {
          lexiconCache = {};
          return lexiconCache;
        });
    }
    return lexiconPromise;
  }

  function closeTop() {
    const item = stack.pop();
    if (!item) return;
    item.el.remove();
    if (item.trigger) {
      item.trigger.setAttribute("aria-expanded", "false");
    }
    updateStackVisuals();
    if (item.trigger && typeof item.trigger.focus === "function" && document.contains(item.trigger)) {
      item.trigger.focus({ preventScroll: true });
    }
  }

  function closeAbove(index) {
    while (stack.length > index + 1) {
      const item = stack.pop();
      item.el.remove();
      if (item.trigger) item.trigger.setAttribute("aria-expanded", "false");
    }
    updateStackVisuals();
  }

  function closeAll() {
    const firstTrigger = stack[0]?.trigger || null;
    while (stack.length > 0) {
      const item = stack.pop();
      item.el.remove();
      if (item.trigger) item.trigger.setAttribute("aria-expanded", "false");
    }
    if (firstTrigger && typeof firstTrigger.focus === "function" && document.contains(firstTrigger)) {
      firstTrigger.focus({ preventScroll: true });
    }
  }

  function updateStackVisuals() {
    stack.forEach((item, idx) => {
      const isTop = idx === stack.length - 1;
      item.el.style.zIndex = String(1050 + idx * 4);
      item.el.classList.toggle("is-top-popover", isTop);
      item.el.classList.toggle("is-under-popover", !isTop);
      const closeAllBtn = item.el.querySelector(".glossary-popover-close-all");
      if (closeAllBtn) closeAllBtn.hidden = stack.length < 2;
      const depthEl = item.el.querySelector(".glossary-popover-depth");
      if (depthEl) {
        depthEl.hidden = stack.length < 2;
        depthEl.textContent = `Fenêtre ${idx + 1}/${stack.length}`;
      }
    });
  }

  function positionPopover(popover, triggerBtn, parentPopover, depth) {
    const isMobileSheet = window.innerWidth <= 640;
    if (isMobileSheet) {
      popover.style.width = "";
      popover.style.left = "";
      popover.style.top = "";
      const lift = Math.min(depth * 10, 60);
      popover.style.bottom = `${14 + lift}px`;
      return;
    }

    const popW = Math.min(390, window.innerWidth - 24);
    popover.style.width = `${popW}px`;
    const popH = Math.min(popover.offsetHeight || 220, window.innerHeight - 24);

    let left;
    let top;
    if (parentPopover) {
      const pRect = parentPopover.getBoundingClientRect();
      const step = 22;
      left = pRect.left + step;
      top = pRect.top + step;
      if (left + popW > window.innerWidth - 12) {
        left = Math.max(12, 24 + ((depth * 18) % Math.max(40, window.innerWidth - popW - 48)));
      }
      if (top + popH > window.innerHeight - 12) {
        top = Math.max(12, 24 + ((depth * 18) % Math.max(40, window.innerHeight - popH - 48)));
      }
    } else {
      const rect = triggerBtn.getBoundingClientRect();
      left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.left + rect.width / 2 - popW / 2));
      const spaceBelow = window.innerHeight - rect.bottom;
      const rawTop = spaceBelow > popH + 16 ? rect.bottom + 8 : rect.top - popH - 8;
      top = Math.max(12, Math.min(window.innerHeight - popH - 12, rawTop));
    }

    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
    popover.style.bottom = "";
  }

  function resolveEntrySyncFallback(btn) {
    if (!btn.dataset.glossaryTerm && !btn.dataset.glossaryDef) return null;
    const slug = btn.dataset.glossarySlug || "";
    return {
      kind: "glossary",
      kind_label: "Glossaire",
      slug,
      title: btn.dataset.glossaryTerm || btn.textContent,
      image_url: btn.dataset.glossaryImg || "",
      body_html: escapeHtml(btn.dataset.glossaryDef || ""),
      detail_url: `/glossaire#terme-${encodeURIComponent(slug)}`,
      detail_label: "Voir dans le glossaire →",
      chapter_slug: btn.dataset.glossaryChapter || "",
      chapter_number: btn.dataset.glossaryChNum || "",
    };
  }

  async function openForTrigger(btn) {
    const parentEl = btn.closest(".glossary-popover");
    const parentIdx = parentEl ? stack.findIndex((s) => s.el === parentEl) : -1;

    // Toggle off if clicking the exact active trigger of the top popover
    if (stack.length > 0 && stack[stack.length - 1].trigger === btn) {
      closeTop();
      return;
    }

    if (parentIdx === -1) {
      // Triggered from the main page: reset stack
      while (stack.length > 0) {
        const old = stack.pop();
        old.el.remove();
        if (old.trigger) old.trigger.setAttribute("aria-expanded", "false");
      }
      baseScrollY = window.scrollY;
    } else {
      // Triggered inside an existing popover: stack on top of that popover
      closeAbove(parentIdx);
    }

    const refKind = btn.dataset.refKind || "glossary";
    const refSlug = btn.dataset.refSlug || btn.dataset.glossarySlug || "";
    const key = `${refKind}:${refSlug}`;

    let entry = lexiconCache?.[key] || null;
    if (!entry && refSlug) {
      const index = await loadLexicon();
      entry = index[key] || null;
    }
    if (!entry) {
      entry = resolveEntrySyncFallback(btn);
    }
    if (!entry) return;

    const depth = stack.length;
    const popover = document.createElement("div");
    popover.className = `glossary-popover glossary-popover-kind-${entry.kind || "glossary"}`;
    popover.setAttribute("role", "dialog");
    popover.setAttribute("aria-label", entry.title || "Définition");

    const currentPath = window.location.pathname;
    const showChapterLink =
      entry.chapter_slug && currentPath !== `/cours/${entry.chapter_slug}`;
    const chLabel = entry.chapter_number
      ? `Expliqué au Ch. ${escapeHtml(entry.chapter_number)} →`
      : "Voir le chapitre →";

    popover.innerHTML = `
      <div class="glossary-popover-meta">
        <span class="glossary-popover-badge badge-kind-${escapeHtml(entry.kind || "glossary")}">${escapeHtml(entry.kind_label || "Glossaire")}</span>
        <span class="glossary-popover-depth" hidden></span>
        <div class="glossary-popover-controls">
          <button type="button" class="glossary-popover-close-all" title="Fermer toutes les fenêtres" hidden>Tout fermer</button>
          <button type="button" class="glossary-popover-close" aria-label="Fermer cette fenêtre">✕</button>
        </div>
      </div>
      <div class="glossary-popover-scroll">
        <div class="glossary-popover-head">
          <strong>${escapeHtml(entry.title || btn.textContent || "")}</strong>
        </div>
        ${
          entry.image_url
            ? `<img class="glossary-popover-thumb" src="${escapeHtml(entry.image_url)}" alt="${escapeHtml(entry.title || "")}" loading="lazy" decoding="async">`
            : ""
        }
        <div class="glossary-popover-body">${entry.body_html || ""}</div>
      </div>
      <div class="glossary-popover-links">
        ${
          entry.detail_url
            ? `<a href="${escapeHtml(entry.detail_url)}">${escapeHtml(entry.detail_label || "Voir la fiche →")}</a>`
            : ""
        }
        ${
          showChapterLink
            ? `<a href="/cours/${encodeURIComponent(entry.chapter_slug)}">${chLabel}</a>`
            : ""
        }
      </div>
    `;

    document.body.appendChild(popover);
    btn.setAttribute("aria-expanded", "true");
    stack.push({ el: popover, trigger: btn, key });
    updateStackVisuals();
    positionPopover(popover, btn, parentIdx >= 0 ? stack[parentIdx].el : null, depth);

    popover.querySelector(".glossary-popover-close")?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const idx = stack.findIndex((s) => s.el === popover);
      if (idx === stack.length - 1) {
        closeTop();
      } else if (idx >= 0) {
        closeAbove(idx - 1);
      }
    });

    popover.querySelector(".glossary-popover-close-all")?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      closeAll();
    });

    const scrollEl = popover.querySelector(".glossary-popover-scroll");
    scrollEl?.addEventListener(
      "wheel",
      (ev) => {
        ev.stopPropagation();
      },
      { passive: true }
    );
    scrollEl?.addEventListener(
      "touchmove",
      (ev) => {
        ev.stopPropagation();
      },
      { passive: true }
    );
  }

  // Prefetch lexicon on first hover/focus over any inline term for instant first click
  let prefetched = false;
  const prefetchOnce = (e) => {
    if (prefetched) return;
    if (e.target && e.target.closest && e.target.closest(".glossary-inline-term")) {
      prefetched = true;
      loadLexicon();
    }
  };
  document.addEventListener("pointerenter", prefetchOnce, true);
  document.addEventListener("focusin", prefetchOnce, true);

  document.addEventListener("click", (e) => {
    const btn = e.target.closest?.(".glossary-inline-term");
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      openForTrigger(btn);
      return;
    }

    if (stack.length === 0) return;

    const clickedPopover = e.target.closest?.(".glossary-popover");
    if (!clickedPopover) {
      closeAll();
      return;
    }

    // Clicking inside a lower popover brings it back to top by closing windows above it
    const idx = stack.findIndex((s) => s.el === clickedPopover);
    if (idx >= 0 && idx < stack.length - 1) {
      closeAbove(idx);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && stack.length > 0) {
      e.preventDefault();
      closeTop();
    }
  });

  window.addEventListener(
    "scroll",
    () => {
      if (stack.length === 1 && Math.abs(window.scrollY - baseScrollY) > 120) {
        closeAll();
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
