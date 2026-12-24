import {
  buildSyncPayload,
  clearLocalProgress,
  escapeHtml,
  isAuthenticated,
  loadGardenProfileLocal,
  loadLocalProgress,
  saveGardenProfilePatch,
  saveLocalProgress,
} from "./app.js";

const MONTHS_SHORT = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MONTHS_FULL = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

function norm(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function shiftMonths(months, shift) {
  if (!shift) return months;
  return Array.from(
    new Set(
      months.map((m) => {
        const next = ((m - 1 + shift) % 12 + 12) % 12 + 1;
        return next;
      })
    )
  );
}

/* ---------- 1. Global Instant Search (Ctrl+K / /) ---------- */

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
        <input type="search" id="global-search-input" class="global-search-input" placeholder="Rechercher un chapitre, un légume, une notion (ex. mildiou, carotte, pH, P17…)" autocomplete="off">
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
      // Show helpful quick-start suggestions across categories
      matches = list.filter((x) => x.kind === "chapitre" || x.kind === "fiche").slice(0, 8);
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

/* ---------- 2. Inline Glossary Tooltips inside Chapters ---------- */

export function initInlineGlossaryTooltips() {
  const prose = document.querySelector(".chapter-article .prose");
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
    <p id="gp-pop-def"></p>
    <div class="glossary-popover-links">
      <a id="gp-pop-gloss" href="/glossaire">Voir au glossaire →</a>
      <a id="gp-pop-ch" href="/"></a>
    </div>
  `;
  document.body.appendChild(popover);

  let activeBtn = null;

  function closePop() {
    popover.hidden = true;
    if (activeBtn) {
      activeBtn.setAttribute("aria-expanded", "false");
      activeBtn = null;
    }
  }

  function openFor(btn) {
    if (activeBtn === btn && !popover.hidden) {
      closePop();
      return;
    }
    if (activeBtn) activeBtn.setAttribute("aria-expanded", "false");
    activeBtn = btn;
    btn.setAttribute("aria-expanded", "true");

    popover.querySelector("#gp-pop-term").textContent = btn.dataset.glossaryTerm || "";
    popover.querySelector("#gp-pop-def").textContent = btn.dataset.glossaryDef || "";
    popover.querySelector("#gp-pop-gloss").href = `/glossaire#terme-${encodeURIComponent(
      btn.dataset.glossarySlug || ""
    )}`;
    const chLink = popover.querySelector("#gp-pop-ch");
    const chSlug = btn.dataset.glossaryChapter || "";
    const chNum = btn.dataset.glossaryChNum || "";
    const currentSlug = document.querySelector("[data-chapter-page]")?.dataset.chapterPage || "";
    if (chSlug && chSlug !== currentSlug) {
      chLink.hidden = false;
      chLink.href = `/cours/${encodeURIComponent(chSlug)}`;
      chLink.textContent = `Chapitre ${chNum} →`;
    } else {
      chLink.hidden = true;
    }

    popover.hidden = false;
    const rect = btn.getBoundingClientRect();
    const popW = Math.min(340, window.innerWidth - 24);
    popover.style.width = `${popW}px`;
    const popH = popover.offsetHeight || 160;

    let left = rect.left + window.scrollX;
    if (left + popW > window.scrollX + window.innerWidth - 12) {
      left = window.scrollX + window.innerWidth - popW - 12;
    }
    left = Math.max(window.scrollX + 12, left);

    let top = rect.bottom + window.scrollY + 8;
    if (rect.bottom + popH + 16 > window.innerHeight && rect.top > popH + 16) {
      top = rect.top + window.scrollY - popH - 8;
    }
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }

  prose.addEventListener("click", (e) => {
    const btn = e.target.closest(".glossary-inline-term");
    if (!btn) return;
    e.stopPropagation();
    openFor(btn);
  });

  popover.querySelector(".glossary-popover-close").addEventListener("click", closePop);
  document.addEventListener("click", (e) => {
    if (!popover.hidden && !popover.contains(e.target) && !e.target.closest(".glossary-inline-term")) {
      closePop();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !popover.hidden) {
      const btn = activeBtn;
      closePop();
      btn?.focus({ preventScroll: true });
    }
  });
}

/* ---------- 3. Crop Directory (/legumes) with Climate Shift ---------- */

export function initCropsDirectory() {
  const root = document.getElementById("crops-root");
  if (!root) return;

  let crops = [];
  let climates = [];
  try {
    crops = JSON.parse(document.getElementById("crops-data")?.textContent || "[]");
    climates = JSON.parse(document.getElementById("climates-data")?.textContent || "[]");
  } catch {
    return;
  }
  const climateMap = Object.fromEntries(climates.map((c) => [c.id, c]));
  const cropMap = Object.fromEntries(crops.map((c) => [c.slug, c]));

  const savedProfile = loadGardenProfileLocal();
  let activeClimate = climateMap[savedProfile.climate_zone] ? savedProfile.climate_zone : "tempere";
  let activeMonthFilter = "all";
  let activeDiff = "all";

  const currentMonthNum = new Date().getMonth() + 1;
  const nowBtn = document.getElementById("crop-month-now-btn");
  if (nowBtn) {
    nowBtn.textContent = `À faire en ${MONTHS_FULL[currentMonthNum - 1]}`;
  }

  const searchInput = document.getElementById("crops-search");
  const countEl = document.getElementById("crops-count");
  const emptyEl = document.getElementById("crops-empty");
  const cards = Array.from(document.querySelectorAll(".crop-card"));
  const climateTitle = document.getElementById("crops-climate-title");
  const climateDesc = document.getElementById("crops-climate-desc");

  function renderCalendars() {
    const cl = climateMap[activeClimate] || climates[0];
    const shift = cl ? Number(cl.spring_shift_months) || 0 : 0;

    if (cl && climateTitle && climateDesc) {
      climateTitle.textContent = `${cl.label} — Fin des gelées : ${cl.frost_end}`;
      climateDesc.textContent = `${cl.summary} ${cl.spring_note}`;
    }

    document.querySelectorAll("[data-climate-select]").forEach((btn) => {
      const active = btn.dataset.climateSelect === activeClimate;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    for (const c of crops) {
      const bar = document.querySelector(`[data-months-bar="${CSS.escape(c.slug)}"]`);
      if (!bar) continue;
      const sow = new Set(shiftMonths(c.sow_months || [], shift));
      const plant = new Set(shiftMonths(c.plant_months || [], shift));
      const harvest = new Set(shiftMonths(c.harvest_months || [], shift));

      bar.innerHTML = MONTHS_SHORT.map((letter, idx) => {
        const m = idx + 1;
        const isNow = m === currentMonthNum;
        const s = sow.has(m);
        const p = plant.has(m);
        const h = harvest.has(m);
        return `
          <span class="crop-m-cell ${isNow ? "is-now" : ""}" title="${MONTHS_FULL[idx]} : ${
            [s && "Semis", p && "Plantation", h && "Récolte"].filter(Boolean).join(", ") || "Repos"
          }">
            <span class="crop-m-lbl">${letter}</span>
            <span class="crop-m-dots">
              ${s ? '<i class="cal-dot is-sow"></i>' : ""}
              ${p ? '<i class="cal-dot is-plant"></i>' : ""}
              ${h ? '<i class="cal-dot is-harvest"></i>' : ""}
            </span>
          </span>`;
      }).join("");
    }
  }

  function applyFilters() {
    const cl = climateMap[activeClimate];
    const shift = cl ? Number(cl.spring_shift_months) || 0 : 0;
    const q = norm(searchInput?.value.trim() || "");
    let shown = 0;

    for (const card of cards) {
      const slug = card.dataset.cropSlug;
      const crop = cropMap[slug];
      if (!crop) continue;

      const diffOk = activeDiff === "all" || crop.difficulty === activeDiff;
      const searchOk = !q || norm(card.dataset.search).includes(q);

      const sow = shiftMonths(crop.sow_months || [], shift);
      const plant = shiftMonths(crop.plant_months || [], shift);
      const activeSet = new Set([...sow, ...plant]);

      let monthOk = true;
      if (activeMonthFilter === "now") {
        monthOk = activeSet.has(currentMonthNum);
      } else if (activeMonthFilter === "spring") {
        monthOk = [3, 4, 5].some((m) => activeSet.has(m));
      } else if (activeMonthFilter === "summer") {
        monthOk = [6, 7, 8].some((m) => activeSet.has(m));
      } else if (activeMonthFilter === "autumn") {
        monthOk = [9, 10, 11, 12, 1, 2].some((m) => activeSet.has(m));
      }

      const visible = diffOk && searchOk && monthOk;
      card.hidden = !visible;
      if (visible) shown += 1;
    }

    if (countEl) {
      countEl.textContent = `${shown} fiche${shown > 1 ? "s" : ""} affichée${shown > 1 ? "s" : ""}`;
    }
    if (emptyEl) emptyEl.hidden = shown > 0;
  }

  document.querySelectorAll("[data-climate-select]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeClimate = btn.dataset.climateSelect;
      saveGardenProfilePatch({ climate_zone: activeClimate });
      renderCalendars();
      applyFilters();
    });
  });

  document.querySelectorAll("[data-crop-month]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeMonthFilter = btn.dataset.cropMonth;
      document.querySelectorAll("[data-crop-month]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  document.querySelectorAll("[data-crop-diff]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeDiff = btn.dataset.cropDiff;
      document.querySelectorAll("[data-crop-diff]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  searchInput?.addEventListener("input", applyFilters);

  renderCalendars();
  applyFilters();
}

/* ---------- 4. Sheets Climate Switcher (/fiches) ---------- */

export function initSheetsClimate() {
  const dataEl = document.getElementById("sheets-climates-data");
  if (!dataEl) return;
  let climates = [];
  try {
    climates = JSON.parse(dataEl.textContent || "[]");
  } catch {
    return;
  }
  const map = Object.fromEntries(climates.map((c) => [c.id, c]));
  const saved = loadGardenProfileLocal();
  let active = map[saved.climate_zone] ? saved.climate_zone : "tempere";

  function applyClimate(id) {
    const cl = map[id] || climates[0];
    if (!cl) return;
    active = cl.id;
    document.querySelectorAll("[data-sheet-climate]").forEach((b) => {
      const isAct = b.dataset.sheetClimate === active;
      b.classList.toggle("is-active", isAct);
      b.setAttribute("aria-pressed", isAct ? "true" : "false");
    });
    const box = document.getElementById("sheet-climate-box");
    if (box) {
      box.innerHTML = `<strong>${escapeHtml(cl.label)}</strong> — Fin habituelle des gelées : <em>${escapeHtml(
        cl.frost_end
      )}</em>. ${escapeHtml(cl.summary)}`;
    }
    const sp = document.getElementById("sheet-cl-spring");
    const su = document.getElementById("sheet-cl-summer");
    const au = document.getElementById("sheet-cl-autumn");
    if (sp) sp.textContent = `Repère régional : ${cl.spring_note}`;
    if (su) su.textContent = `Repère régional : ${cl.summer_note}`;
    if (au) au.textContent = `Repère régional : ${cl.autumn_note}`;
  }

  document.querySelectorAll("[data-sheet-climate]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyClimate(btn.dataset.sheetClimate);
      saveGardenProfilePatch({ climate_zone: btn.dataset.sheetClimate });
    });
  });

  applyClimate(active);
}

/* ---------- 5. Dashboard "Mon Potager" Profile & Saved Plans ---------- */

const SOIL_ADVICE = {
  franc:
    "Sol franc équilibré : conservez sa structure précieuse en ne le retournant jamais, avec 2–3 cm de compost mûr par an et un paillage permanent.",
  argileux:
    "Sol argileux : aérez à la grelinette à l'automne (le gel émiette les mottes), formez des planches légèrement surélevées, ne travaillez JAMAIS mouillé et semez les petites graines sous un voile de compost tamisé.",
  sableux:
    "Sol sableux : fractionnez vos apports de compost en plusieurs petites doses, gardez un paillage épais toute l'année et arrosez plus régulièrement en doses modérées pour éviter le lessivage.",
  limoneux:
    "Sol limoneux : très fertile mais sensible à la croûte de battance ! Ne laissez jamais la terre nue sous la pluie (paillis ou engrais vert obligatoire).",
};

const CLIMATE_SHORT_ADVICE = {
  oceanique: "Climat océanique : printemps doux, mais vigilance accrue sur les limaces et l'aération des tomates contre le mildiou.",
  tempere: "Climat tempéré : attendez la mi-mai (Saints de Glace) pour tomates, courgettes et haricots en pleine terre.",
  continental: "Climat continental / montagne : décalez de 2–3 semaines au printemps et misez sur voile P17, châssis froid et variétés précoces.",
  mediterraneen: "Climat méditerranéen : avancez les semis de 3–4 semaines au printemps, paillez très épais (10–12 cm) l'été et profitez d'une grande seconde saison à l'automne.",
};

export function initGardenProfileDashboard() {
  const form = document.getElementById("garden-profile-form");
  if (!form) return;

  const serverDataEl = document.getElementById("garden-profile-data");
  let profile = loadGardenProfileLocal();
  if (isAuthenticated() && serverDataEl) {
    try {
      const serverProfile = JSON.parse(serverDataEl.textContent || "{}");
      if (serverProfile && typeof serverProfile === "object") {
        profile = {
          ...profile,
          ...serverProfile,
          rotation_grid_json: serverProfile.rotation_grid_json || profile.rotation_grid_json || "",
          season_plan_json: serverProfile.season_plan_json || profile.season_plan_json || "",
          garden_plan_json: serverProfile.garden_plan_json || profile.garden_plan_json || "",
        };
      }
    } catch {}
  }

  const soilSel = document.getElementById("gp-soil");
  const climateSel = document.getElementById("gp-climate");
  const bedsInput = document.getElementById("gp-beds");
  const lenInput = document.getElementById("gp-length");
  const notesInput = document.getElementById("gp-notes");
  const surfaceEl = document.getElementById("gp-surface-readout");
  const adviceEl = document.getElementById("gp-advice-box");
  const plansEl = document.getElementById("gp-saved-plans");
  const statusEl = document.getElementById("gp-status");

  if (soilSel) soilSel.value = profile.soil_type || "";
  if (climateSel) climateSel.value = profile.climate_zone || "tempere";
  if (bedsInput) bedsInput.value = String(profile.bed_count || 4);
  if (lenInput) lenInput.value = String(profile.bed_length_m || 4);
  if (notesInput) notesInput.value = profile.notes || "";

  function renderAdviceAndPlans() {
    const beds = Math.max(1, Math.min(50, Number(bedsInput?.value) || 4));
    const len = Math.max(1, Math.min(50, Number(lenInput?.value) || 4));
    const area = Math.round(beds * 0.8 * len * 10) / 10;
    if (surfaceEl) {
      surfaceEl.textContent = `Surface cultivée : ${String(area).replace(".", ",")} m² (${beds} × 0,8 m × ${len} m)`;
    }

    const soil = soilSel?.value || "";
    const climate = climateSel?.value || "tempere";
    const tips = [];
    if (SOIL_ADVICE[soil]) tips.push(SOIL_ADVICE[soil]);
    else tips.push("Faites le test du bocal (Chapitre 1.1) pour connaître la texture de votre sol et obtenir des conseils ciblés.");
    if (CLIMATE_SHORT_ADVICE[climate]) tips.push(CLIMATE_SHORT_ADVICE[climate]);

    if (adviceEl) {
      adviceEl.innerHTML = `
        <p class="garden-advice-title">Conseils personnalisés pour votre terrain</p>
        <ul>${tips.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
      `;
    }

    if (plansEl) {
      const cards = [];
      if (profile.rotation_grid_json) {
        try {
          const grid = JSON.parse(profile.rotation_grid_json);
          if (Array.isArray(grid) && grid.length === 4) {
            const labels = { fruits: "Fruits", racines: "Racines", feuilles: "Feuilles", legum: "Légumineuses" };
            cards.push(`
              <div class="saved-plan-box">
                <h3>Ma rotation sur 4 ans (Ch. 5.1)</h3>
                <table class="sheet-table">
                  <thead><tr><th>Planche</th><th>An 1</th><th>An 2</th><th>An 3</th><th>An 4</th></tr></thead>
                  <tbody>
                    ${grid
                      .map(
                        (row, i) =>
                          `<tr><td><strong>Planche ${String.fromCharCode(65 + i)}</strong></td>${row
                            .map((cell) => `<td>${escapeHtml(labels[cell] || cell)}</td>`)
                            .join("")}</tr>`
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>`);
          }
        } catch {}
      }
      if (profile.garden_plan_json) {
        try {
          const gp = JSON.parse(profile.garden_plan_json);
          if (Array.isArray(gp.beds) && gp.beds.length === 4) {
            const names = {
              "tomates-rames": "Tomates tuteurées & haricots à rames (Haute)",
              "pommes-de-terre": "Pommes de terre buttées (Moyenne)",
              "carottes-poireaux": "Carottes & poireaux alternés (Moyenne)",
              "choux-betteraves": "Choux & betteraves sous filet (Moyenne)",
              "laitues-fleurs": "Laitues, radis, aromatiques & fleurs (Basse)",
            };
            cards.push(`
              <div class="saved-plan-box">
                <h3>Mon plan par strates Nord → Sud (Ch. 5.2)</h3>
                <ol class="saved-plan-list">
                  ${gp.beds
                    .map((id, i) => `<li><strong>Planche ${i + 1} :</strong> ${escapeHtml(names[id] || id)}</li>`)
                    .join("")}
                </ol>
              </div>`);
          }
        } catch {}
      }
      if (profile.season_plan_json) {
        try {
          const sp = JSON.parse(profile.season_plan_json);
          if (sp.springName && sp.summerName && sp.autumnName) {
            cards.push(`
              <div class="saved-plan-box">
                <h3>Ma succession annuelle (Ch. 8.1)</h3>
                <p><strong>Printemps :</strong> ${escapeHtml(sp.springName)} → <strong>Été :</strong> ${escapeHtml(
                  sp.summerName
                )} → <strong>Automne-Hiver :</strong> ${escapeHtml(sp.autumnName)}</p>
              </div>`);
          }
        } catch {}
      }

      plansEl.innerHTML =
        cards.length > 0
          ? `<div class="saved-plans-grid">${cards.join("")}</div>`
          : `<p class="empty-state">Aucun plan enregistré pour l'instant : cliquez sur « Enregistrer dans Mon Potager » depuis les ateliers des chapitres 5.1, 5.2 ou 8.1 pour les retrouver et les imprimer ici.</p>`;
    }
  }

  [soilSel, climateSel, bedsInput, lenInput].forEach((el) => {
    el?.addEventListener("change", renderAdviceAndPlans);
    el?.addEventListener("input", renderAdviceAndPlans);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const patch = {
      soil_type: soilSel?.value || "",
      climate_zone: climateSel?.value || "tempere",
      bed_count: Number(bedsInput?.value) || 4,
      bed_length_m: Number(lenInput?.value) || 4,
      notes: notesInput?.value.trim() || "",
    };
    const saveBtn = document.getElementById("gp-save-btn");
    if (saveBtn) saveBtn.disabled = true;
    try {
      profile = await saveGardenProfilePatch(patch);
      if (statusEl) {
        statusEl.textContent = isAuthenticated()
          ? "✓ Profil enregistré et synchronisé sur votre compte."
          : "✓ Profil enregistré sur cet appareil.";
      }
      renderAdviceAndPlans();
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  });

  document.getElementById("print-garden-btn")?.addEventListener("click", () => window.print());

  renderAdviceAndPlans();
}

/* ---------- 6. Express Cross-Chapter Revision Quiz (/carnet) ---------- */

function shuffle(arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function initExpressReview() {
  const startBtn = document.getElementById("start-express-review-btn");
  const mount = document.getElementById("express-review-mount");
  const bankEl = document.getElementById("revision-bank");
  if (!startBtn || !mount || !bankEl) return;

  let bank = [];
  try {
    bank = JSON.parse(bankEl.textContent || "[]");
  } catch {
    return;
  }
  // Keep choice & boolean questions for fast crisp revision drills
  const eligible = bank.filter((q) => q.kind === "choice" || q.kind === "boolean");
  if (eligible.length === 0) return;

  function pickQuestions() {
    const local = loadLocalProgress();
    const readSlugs = new Set(local.read_chapters);
    document.querySelectorAll("tr[data-dash-slug]").forEach((tr) => {
      if (tr.querySelector("[data-dash-read] .tag-ok")) {
        readSlugs.add(tr.dataset.dashSlug);
      }
    });
    const missedIds = new Set();
    for (const q of Object.values(local.quizzes || {})) {
      for (const id of q.last_missed_ids || []) missedIds.add(id);
    }

    const tierMissed = shuffle(eligible.filter((q) => missedIds.has(q.id)));
    const tierRead = shuffle(
      eligible.filter((q) => !missedIds.has(q.id) && readSlugs.has(q.chapter_slug))
    );
    const tierRest = shuffle(
      eligible.filter((q) => !missedIds.has(q.id) && !readSlugs.has(q.chapter_slug))
    );
    return [...tierMissed, ...tierRead, ...tierRest].slice(0, 8);
  }

  function startSession() {
    const questions = pickQuestions();
    let idx = 0;
    let score = 0;
    let answered = false;

    mount.hidden = false;

    function renderStep() {
      if (idx >= questions.length) {
        const pct = Math.round((score / questions.length) * 100);
        mount.innerHTML = `
          <div class="express-card">
            <p class="lab-kicker">Révision terminée</p>
            <h3>Score : ${score} / ${questions.length} (${pct} %)</h3>
            <p>${
              score === questions.length
                ? "Carton plein ! Vos réflexes agronomiques sont bien ancrés."
                : "Belle session ! Relancez une nouvelle série pour ancrer encore plus vite les notions clés."
            }</p>
            <div class="lab-actions-row">
              <button type="button" class="btn btn-primary" id="express-restart">Nouvelle série de 8 questions</button>
              <button type="button" class="btn btn-secondary" id="express-close">Fermer</button>
            </div>
          </div>`;
        mount.querySelector("#express-restart")?.addEventListener("click", startSession);
        mount.querySelector("#express-close")?.addEventListener("click", () => {
          mount.hidden = true;
        });
        return;
      }

      const q = questions[idx];
      answered = false;
      const opts =
        q.kind === "choice"
          ? shuffle(q.options.map((text, orig) => ({ label: text, ok: orig === q.correct_index })))
          : [
              { label: "Vrai", ok: q.answer === true },
              { label: "Faux", ok: q.answer === false },
            ];

      mount.innerHTML = `
        <div class="express-card">
          <div class="express-head">
            <span class="lab-kicker">Question ${idx + 1} / ${questions.length} · Chapitre ${escapeHtml(
        q.chapter_number
      )}</span>
            <span class="express-score-pill">Score : ${score} / ${idx}</span>
          </div>
          <h3>${escapeHtml(q.prompt)}</h3>
          <div class="aux-options">
            ${opts
              .map(
                (o, oIdx) =>
                  `<button type="button" class="aux-opt-btn" data-exp-opt="${oIdx}">${escapeHtml(o.label)}</button>`
              )
              .join("")}
          </div>
          <div id="express-feedback" aria-live="polite"></div>
          <div class="lab-actions-row">
            <button type="button" class="btn btn-primary" id="express-next" hidden>${
              idx + 1 < questions.length ? "Question suivante →" : "Voir mon bilan →"
            }</button>
            <a class="btn btn-secondary btn-sm" href="/cours/${encodeURIComponent(
              q.chapter_slug
            )}">Relire le ch. ${escapeHtml(q.chapter_number)}</a>
          </div>
        </div>
      `;

      mount.querySelectorAll("[data-exp-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const picked = Number(btn.dataset.expOpt);
          const isOk = opts[picked]?.ok === true;
          if (isOk) score += 1;

          mount.querySelectorAll("[data-exp-opt]").forEach((b, bIdx) => {
            b.disabled = true;
            if (bIdx === picked) b.classList.add(isOk ? "is-correct" : "is-wrong");
            else if (opts[bIdx]?.ok) b.classList.add("is-reveal");
          });

          const fb = mount.querySelector("#express-feedback");
          if (fb) {
            fb.innerHTML = `<div class="lab-diagnosis ${isOk ? "is-ok" : "is-warn"}"><p><strong>${
              isOk ? "✓ Bonne réponse !" : "✕ À retenir :"
            }</strong> ${escapeHtml(q.explanation)}</p></div>`;
          }
          const nextBtn = mount.querySelector("#express-next");
          if (nextBtn) {
            nextBtn.hidden = false;
            nextBtn.focus({ preventScroll: true });
          }
        });
      });

      mount.querySelector("#express-next")?.addEventListener("click", () => {
        idx += 1;
        renderStep();
      });
    }

    renderStep();
    mount.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  startBtn.addEventListener("click", startSession);
}

/* ---------- 7. Interactive SOS Potager Diagnostic Tree (/diagnostic) ---------- */

export function initDiagnosticTree() {
  const root = document.getElementById("diagnostic-root");
  if (!root) return;

  const catBtns = Array.from(root.querySelectorAll("[data-diag-cat]"));
  const kindBtns = Array.from(root.querySelectorAll("[data-diag-kind]"));
  const searchInput = document.getElementById("diag-search");
  const countEl = document.getElementById("diag-count");
  const emptyEl = document.getElementById("diag-empty");
  const resetBtn = document.getElementById("diag-reset-btn");
  const cards = Array.from(root.querySelectorAll(".diag-card"));

  let activeCat = "all";
  let activeKind = "all";

  function applyFilters() {
    const q = norm(searchInput?.value.trim() || "");
    let shown = 0;

    for (const card of cards) {
      const catOk = activeCat === "all" || card.dataset.diagCat === activeCat;
      const kindOk = activeKind === "all" || card.dataset.diagKind === activeKind;
      const textOk = !q || norm(card.dataset.diagText).includes(q);
      const visible = catOk && kindOk && textOk;
      card.hidden = !visible;
      if (visible) shown += 1;
    }

    if (countEl) {
      countEl.textContent = `${shown} fiche${shown > 1 ? "s" : ""} de diagnostic`;
    }
    if (emptyEl) emptyEl.hidden = shown > 0;
    if (resetBtn) {
      resetBtn.hidden = activeCat === "all" && activeKind === "all" && !q;
    }
  }

  catBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.diagCat;
      activeCat = activeCat === target ? "all" : target;
      catBtns.forEach((b) => {
        const active = b.dataset.diagCat === activeCat;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  kindBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeKind = btn.dataset.diagKind || "all";
      kindBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  searchInput?.addEventListener("input", applyFilters);

  resetBtn?.addEventListener("click", () => {
    activeCat = "all";
    activeKind = "all";
    if (searchInput) searchInput.value = "";
    catBtns.forEach((b) => {
      b.classList.remove("is-active");
      b.setAttribute("aria-pressed", "false");
    });
    kindBtns.forEach((b) => {
      const isAll = b.dataset.diagKind === "all";
      b.classList.toggle("is-active", isAll);
      b.setAttribute("aria-pressed", isAll ? "true" : "false");
    });
    applyFilters();
  });

  // Highlight deep-linked case from global search (/diagnostic#cas-...)
  const highlightHash = () => {
    cards.forEach((c) => c.classList.remove("is-highlighted"));
    const hash = window.location.hash;
    if (hash && hash.startsWith("#cas-")) {
      const target = document.getElementById(hash.slice(1));
      if (target && target.classList.contains("diag-card")) {
        target.hidden = false;
        target.classList.add("is-highlighted");
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };
  window.addEventListener("hashchange", highlightHash);
  applyFilters();
  highlightHash();
}

/* ---------- 8. Bed Calculator in /carnet ("Mon Potager") ---------- */

export function initBedCalculator() {
  const box = document.getElementById("bed-calc-box");
  const dataEl = document.getElementById("dashboard-crops-data");
  const outEl = document.getElementById("bed-calc-output");
  if (!box || !dataEl || !outEl) return;

  let crops = [];
  try {
    crops = JSON.parse(dataEl.textContent || "[]");
  } catch {
    return;
  }
  if (!Array.isArray(crops) || crops.length === 0) return;

  const cropMap = Object.fromEntries(crops.map((c) => [c.slug, c]));
  const bedsInput = document.getElementById("gp-beds");
  const lenInput = document.getElementById("gp-length");
  const cropSel = document.getElementById("calc-crop-select");
  const bedsLabel = document.getElementById("calc-beds-label");

  const fmtFr = (n, decimals = 1) =>
    Number(n).toLocaleString("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    });

  function renderCalc() {
    const beds = Math.max(1, Math.min(50, Number(bedsInput?.value) || 4));
    const len = Math.max(1, Math.min(50, Number(lenInput?.value) || 4));
    const bedArea = 0.8 * len;
    const totalArea = beds * bedArea;

    if (bedsLabel) {
      bedsLabel.textContent = `${beds} planche${beds > 1 ? "s" : ""} × ${fmtFr(len)} m (${fmtFr(
        totalArea
      )} m²)`;
    }

    // 2 cm = 20 L/m² (entretien courant), 4 cm = 40 L/m² (cultures gourmandes). 1 brouette ≈ 60 L.
    const compost2L = Math.round(totalArea * 20);
    const compost2B = compost2L / 60;
    const compost4L = Math.round(totalArea * 40);
    const compost4B = compost4L / 60;

    // Summer water: ~12 L/m²/week mulched (1-2 deep waterings) vs ~25 L/m²/week bare soil.
    const waterMulch = Math.round(totalArea * 12);
    const waterBare = Math.round(totalArea * 25);
    const waterSaved = Math.max(0, waterBare - waterMulch);

    const crop = cropMap[cropSel?.value] || crops[0];
    const density = Number(crop?.plants_per_m2) || 4;
    const perBed = Math.max(1, Math.round(bedArea * density));
    const totalPlants = Math.max(1, Math.round(totalArea * density));
    const unit = crop?.unit_label || "plants";

    outEl.innerHTML = `
      <div class="bed-calc-tile">
        <span class="bed-calc-label">Compost d'entretien (2 cm)</span>
        <strong class="bed-calc-val">${fmtFr(compost2L, 0)} L</strong>
        <span class="bed-calc-note">≈ ${fmtFr(compost2B)} brouettes de 60 L (feuilles, racines, entretien annuel)</span>
      </div>
      <div class="bed-calc-tile">
        <span class="bed-calc-label">Compost gourmands (4 cm)</span>
        <strong class="bed-calc-val">${fmtFr(compost4L, 0)} L</strong>
        <span class="bed-calc-note">≈ ${fmtFr(compost4B)} brouettes de 60 L (tomates, courges, choux, pommes de terre)</span>
      </div>
      <div class="bed-calc-tile">
        <span class="bed-calc-label">Eau en été (paillé)</span>
        <strong class="bed-calc-val">${fmtFr(waterMulch, 0)} L / sem.</strong>
        <span class="bed-calc-note">Contre ~${fmtFr(waterBare, 0)} L sur sol nu (soit ~${fmtFr(
      waterSaved,
      0
    )} L économisés / sem.)</span>
      </div>
      <div class="bed-calc-tile is-highlight">
        <span class="bed-calc-label">${escapeHtml(crop.name)}</span>
        <strong class="bed-calc-val">${fmtFr(perBed, 0)} ${escapeHtml(unit)} / planche</strong>
        <span class="bed-calc-note">${fmtFr(totalPlants, 0)} ${escapeHtml(
      unit
    )} sur ${beds} planche${beds > 1 ? "s" : ""} · ${escapeHtml(crop.rows_per_bed)}</span>
      </div>
    `;
  }

  [bedsInput, lenInput, cropSel].forEach((el) => {
    el?.addEventListener("input", renderCalc);
    el?.addEventListener("change", renderCalc);
  });

  renderCalc();
}

/* ---------- 9. Carnet JSON Export / Import (/carnet) ---------- */

export function initCarnetBackup() {
  const exportBtn = document.getElementById("export-carnet-btn");
  const importInput = document.getElementById("import-carnet-input");
  const statusEl = document.getElementById("backup-status");
  if (!exportBtn || !importInput) return;

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  exportBtn.addEventListener("click", async () => {
    exportBtn.disabled = true;
    try {
      let progress = loadLocalProgress();
      let gardenProfile = loadGardenProfileLocal();

      if (isAuthenticated()) {
        try {
          const [progRes, gpRes] = await Promise.all([
            fetch("/api/v1/progress"),
            fetch("/api/v1/garden/profile"),
          ]);
          if (progRes.ok) {
            const pData = await progRes.json();
            if (pData && pData.progress) progress = pData.progress;
          }
          if (gpRes.ok) {
            const gData = await gpRes.json();
            if (gData && gData.profile) gardenProfile = gData.profile;
          }
        } catch {
          // Fall back to local data if temporarily offline.
        }
      }

      const payload = {
        version: 1,
        app: "atelier-du-sol-vivant",
        exported_at: new Date().toISOString(),
        progress,
        garden_profile: gardenProfile,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const day = new Date().toISOString().slice(0, 10);
      const a = document.createElement("a");
      a.href = url;
      a.download = `carnet-atelier-sol-vivant-${day}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("✓ Sauvegarde JSON téléchargée.");
    } catch {
      setStatus("Impossible de générer la sauvegarde JSON.");
    } finally {
      exportBtn.disabled = false;
    }
  });

  importInput.addEventListener("change", async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setStatus("Fichier trop volumineux (maximum 512 Ko).");
      importInput.value = "";
      return;
    }

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data || typeof data !== "object" || (!data.progress && !data.garden_profile)) {
        setStatus("Fichier JSON non reconnu : aucun carnet ni profil potager trouvé.");
        importInput.value = "";
        return;
      }

      if (data.progress && typeof data.progress === "object") {
        const cur = loadLocalProgress();
        const readSet = new Set(cur.read_chapters);
        if (Array.isArray(data.progress.read_chapters)) {
          for (const s of data.progress.read_chapters) {
            if (typeof s === "string" && s.length > 0 && s.length < 120) readSet.add(s);
          }
        }
        const exSet = new Set(cur.completed_exercises);
        if (Array.isArray(data.progress.completed_exercises)) {
          for (const id of data.progress.completed_exercises) {
            if (typeof id === "string" && id.length > 0 && id.length < 120) exSet.add(id);
          }
        }
        const mergedQuizzes = { ...(cur.quizzes || {}) };
        if (data.progress.quizzes && typeof data.progress.quizzes === "object") {
          for (const [slug, q] of Object.entries(data.progress.quizzes)) {
            if (q && typeof q === "object") {
              const prev = mergedQuizzes[slug];
              const best = Math.max(Number(prev?.best_score) || 0, Number(q.best_score) || 0);
              mergedQuizzes[slug] = {
                chapter_slug: slug,
                best_score: best,
                total: Number(q.total) || Number(prev?.total) || 0,
                attempts: Math.max(Number(prev?.attempts) || 0, Number(q.attempts) || 1),
                last_score: Number(q.last_score ?? best),
                last_missed_ids: Array.isArray(q.last_missed_ids) ? q.last_missed_ids : [],
                last_attempt_at: q.last_attempt_at || new Date().toISOString(),
              };
            }
          }
        }
        saveLocalProgress({
          read_chapters: Array.from(readSet),
          completed_exercises: Array.from(exSet),
          quizzes: mergedQuizzes,
        });

        if (isAuthenticated()) {
          try {
            const res = await fetch("/api/v1/sync", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(buildSyncPayload()),
            });
            if (res.ok) {
              const body = await res.json().catch(() => ({}));
              if (body.synced !== false) clearLocalProgress();
            }
          } catch {}
        }
      }

      if (data.garden_profile && typeof data.garden_profile === "object") {
        const gp = data.garden_profile;
        await saveGardenProfilePatch({
          soil_type: typeof gp.soil_type === "string" ? gp.soil_type : "",
          climate_zone: typeof gp.climate_zone === "string" ? gp.climate_zone : "tempere",
          bed_count: Number(gp.bed_count) || 4,
          bed_length_m: Number(gp.bed_length_m) || 4,
          rotation_grid_json: typeof gp.rotation_grid_json === "string" ? gp.rotation_grid_json : "",
          season_plan_json: typeof gp.season_plan_json === "string" ? gp.season_plan_json : "",
          garden_plan_json: typeof gp.garden_plan_json === "string" ? gp.garden_plan_json : "",
          notes: typeof gp.notes === "string" ? gp.notes : "",
        });
      }

      setStatus("✓ Sauvegarde importée ! Actualisation du carnet…");
      setTimeout(() => window.location.reload(), 650);
    } catch {
      setStatus("Erreur de lecture : vérifiez qu'il s'agit bien d'un fichier JSON valide.");
    } finally {
      importInput.value = "";
    }
  });
}

