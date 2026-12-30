import { escapeHtml } from "./app.js";
import { MONTHS_FULL, MONTHS_SHORT, norm } from "./agronomy-math.js";

function initMushroomsDirectory() {
  const root = document.getElementById("mushrooms-root");
  const dataEl = document.getElementById("mushrooms-data");
  if (!root || !dataEl) return;

  let mushrooms = [];
  try {
    mushrooms = JSON.parse(dataEl.textContent || "[]");
  } catch {
    return;
  }

  const mushMap = Object.fromEntries(mushrooms.map((m) => [m.slug, m]));
  const currentMonth = new Date().getMonth() + 1;

  let activeCat = "all";
  let activeEdibility = "all";

  const catBtns = Array.from(root.querySelectorAll("[data-mush-cat]"));
  const edBtns = Array.from(root.querySelectorAll("[data-mush-edibility]"));
  const searchInput = document.getElementById("mush-search");
  const countEl = document.getElementById("mush-count");
  const emptyEl = document.getElementById("mush-empty");
  const resetBtn = document.getElementById("mush-reset");
  const cards = Array.from(root.querySelectorAll(".mush-card"));

  // 1. Render 12-month fruiting strip
  for (const card of cards) {
    const slug = card.dataset.mushSlug;
    const item = mushMap[slug];
    if (!item) continue;
    const bar = card.querySelector(`[data-mush-months-bar="${CSS.escape(slug)}"]`);
    if (!bar) continue;
    const seasonSet = new Set(item.season_months || []);
    bar.innerHTML = MONTHS_SHORT.map((letter, idx) => {
      const m = idx + 1;
      const isNow = m === currentMonth;
      const dot = seasonSet.has(m)
        ? '<i class="cal-dot is-harvest" title="Période de poussée"></i>'
        : "";
      return `<span class="crop-m-cell ${isNow ? "is-now" : ""}" title="${MONTHS_FULL[idx]}"><em>${letter}</em><span class="crop-m-dots">${dot}</span></span>`;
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
      const hay = norm(card.dataset.search || "");
      const okCat = activeCat === "all" || cat === activeCat;
      const okEd = activeEdibility === "all" || ed === activeEdibility;
      const okQ = !q || q.split(/\s+/).every((tok) => hay.includes(tok));
      const show = okCat && okEd && okQ;
      card.hidden = !show;
      if (show) visible += 1;
    }
    if (countEl) {
      countEl.textContent = `${visible} fiche${visible > 1 ? "s" : ""} affichée${visible > 1 ? "s" : ""}`;
    }
    if (emptyEl) emptyEl.hidden = visible > 0;
  }

  function resetFilters() {
    activeCat = "all";
    activeEdibility = "all";
    if (searchInput) searchInput.value = "";
    syncPillGroup(catBtns, "data-mush-cat", "all");
    syncPillGroup(edBtns, "data-mush-edibility", "all");
    applyFilters();
  }

  catBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      activeCat = btn.getAttribute("data-mush-cat") || "all";
      syncPillGroup(catBtns, "data-mush-cat", activeCat);
      applyFilters();
    })
  );
  edBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      activeEdibility = btn.getAttribute("data-mush-edibility") || "all";
      syncPillGroup(edBtns, "data-mush-edibility", activeEdibility);
      applyFilters();
    })
  );
  searchInput?.addEventListener("input", applyFilters);
  resetBtn?.addEventListener("click", resetFilters);

  // 2. Interactive field assistant
  const hymSel = document.getElementById("mush-guide-hym");
  const modeSel = document.getElementById("mush-guide-mode");
  const monthSel = document.getElementById("mush-guide-month");
  const outEl = document.getElementById("mush-guide-output");
  const presetBtns = Array.from(root.querySelectorAll("[data-mush-preset]"));

  function renderGuide() {
    if (!outEl) return;
    const hym = hymSel?.value || "all";
    const mode = modeSel?.value || "all";
    const monthVal = monthSel?.value || "all";
    const monthNum = monthVal === "all" ? null : Number(monthVal);

    const matched = mushrooms.filter((m) => {
      if (hym !== "all" && m.hymenium !== hym) return false;
      if (monthNum && !(m.season_months || []).includes(monthNum)) return false;
      if (mode === "debutant-sur") return m.category === "comestibles-surs" && m.difficulty === "facile";
      if (mode === "cultives") return m.category === "cultives";
      if (mode === "mortels") return m.edibility === "toxique-mortel";
      return true;
    });

    if (!matched.length) {
      outEl.innerHTML = `<p class="muted">Aucune espèce ne combine ces critères exacts. Élargissez le mois ou le type d'hyménium.</p>`;
      return;
    }

    const pills = matched
      .map((m) => {
        const cls = m.edibility === "toxique-mortel" ? "badge-danger" : m.category === "cultives" ? "badge-info" : "";
        return `<a class="pill-link ${cls}" href="#champignon-${escapeHtml(m.slug)}">${escapeHtml(m.name)}</a>`;
      })
      .join(" ");

    const tip =
      hym === "lames"
        ? "⚠ Les espèces à VRAIES LAMES concentrent la quasi-totalité des empoisonnements mortels (amanites, cortinaires, galère, entolome, paxille). Contrôlez toujours le pied entier (volve), l'anneau et la couleur de la sporée !"
        : mode === "mortels"
          ? "☠ Connaître parfaitement ces 8 espèces mortelles ou graves (amanites, cortinaire, entolome, paxille, gyromitre, galère) est le meilleur vaccin du cueilleur !"
          : "✓ Croisez toujours habitat (arbre hôte), dessous du chapeau, odeur et couleur de sporée — et faites contrôler vos premières cueillettes en pharmacie.";

    outEl.innerHTML = `
      <p><strong>${matched.length} espèce${matched.length > 1 ? "s" : ""} correspondante${matched.length > 1 ? "s" : ""} :</strong></p>
      <div class="pill-links-row">${pills}</div>
      <p class="small-note">${escapeHtml(tip)}</p>
    `;
  }

  function highlightFromHash() {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith("#champignon-")) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    if (target.hidden) resetFilters();
    cards.forEach((c) => c.classList.remove("is-highlighted"));
    target.classList.add("is-highlighted");
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function syncPresetState(activeBtn) {
    presetBtns.forEach((b) => {
      const isAct = b === activeBtn;
      b.classList.toggle("is-active", isAct);
      b.setAttribute("aria-pressed", isAct ? "true" : "false");
    });
  }

  outEl?.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#champignon-"]');
    if (!link) return;
    const targetId = link.getAttribute("href").slice(1);
    const target = document.getElementById(targetId);
    if (target && target.hidden) {
      resetFilters();
    }
    if (target) {
      cards.forEach((c) => c.classList.remove("is-highlighted"));
      target.classList.add("is-highlighted");
    }
  });

  hymSel?.addEventListener("change", () => {
    syncPresetState(null);
    renderGuide();
  });
  modeSel?.addEventListener("change", () => {
    syncPresetState(null);
    renderGuide();
  });
  monthSel?.addEventListener("change", () => {
    syncPresetState(null);
    renderGuide();
  });
  presetBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      const [hym, mode] = (btn.getAttribute("data-mush-preset") || "all,all").split(",");
      if (hymSel) hymSel.value = hym;
      if (modeSel) modeSel.value = mode;
      if (monthSel) monthSel.value = "all";
      syncPresetState(btn);
      renderGuide();
    })
  );

  window.addEventListener("hashchange", highlightFromHash);
  renderGuide();
  highlightFromHash();
}

initMushroomsDirectory();
