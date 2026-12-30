import { escapeHtml } from "./app.js";
import { norm } from "./agronomy-math.js";

function initTreesDirectory() {
  const root = document.getElementById("trees-root");
  const dataEl = document.getElementById("trees-data");
  if (!root || !dataEl) return;

  let trees = [];
  try {
    trees = JSON.parse(dataEl.textContent || "[]");
  } catch {
    return;
  }

  let activeCat = "all";
  let activeDur = "all";

  const catBtns = Array.from(root.querySelectorAll("[data-tree-cat]"));
  const durBtns = Array.from(root.querySelectorAll("[data-tree-dur]"));
  const searchInput = document.getElementById("tree-search");
  const countEl = document.getElementById("tree-count");
  const emptyEl = document.getElementById("tree-empty");
  const resetBtn = document.getElementById("tree-reset");
  const cards = Array.from(root.querySelectorAll(".tree-card"));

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
      const dur = card.dataset.durability || "";
      const hay = norm(card.dataset.search || "");
      const okCat = activeCat === "all" || cat === activeCat;
      const okDur = activeDur === "all" || dur === activeDur;
      const okQ = !q || q.split(/\s+/).every((tok) => hay.includes(tok));
      const show = okCat && okDur && okQ;
      card.hidden = !show;
      if (show) visible += 1;
    }
    if (countEl) {
      countEl.textContent = `${visible} essence${visible > 1 ? "s" : ""} affichée${visible > 1 ? "s" : ""}`;
    }
    if (emptyEl) emptyEl.hidden = visible > 0;
  }

  function resetFilters() {
    activeCat = "all";
    activeDur = "all";
    if (searchInput) searchInput.value = "";
    syncPillGroup(catBtns, "data-tree-cat", "all");
    syncPillGroup(durBtns, "data-tree-dur", "all");
    applyFilters();
  }

  catBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      activeCat = btn.getAttribute("data-tree-cat") || "all";
      syncPillGroup(catBtns, "data-tree-cat", activeCat);
      applyFilters();
    })
  );
  durBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      activeDur = btn.getAttribute("data-tree-dur") || "all";
      syncPillGroup(durBtns, "data-tree-dur", activeDur);
      applyFilters();
    })
  );
  searchInput?.addEventListener("input", applyFilters);
  resetBtn?.addEventListener("click", resetFilters);

  // Interactive selector assistant
  const durSel = document.getElementById("tree-guide-dur");
  const catSel = document.getElementById("tree-guide-cat");
  const needSel = document.getElementById("tree-guide-need");
  const outEl = document.getElementById("tree-guide-output");
  const presetBtns = Array.from(root.querySelectorAll("[data-tree-preset]"));

  function matchesNeed(t, need) {
    if (need === "all") return true;
    const blob = norm(
      `${t.uses?.join(" ") || ""} ${t.soil_climate || ""} ${t.ecological_role || ""} ${t.management || ""} ${t.pci_label || ""}`
    );
    if (need === "piquet") return blob.includes("piquet") || t.durability_class === "classe-4";
    if (need === "chauffage") return blob.includes("chauffage") || blob.includes("2 0") || blob.includes("2 1") || blob.includes("2 2");
    if (need === "fourrage") return blob.includes("fourrag");
    if (need === "azote") return blob.includes("azote") || blob.includes("frankia") || blob.includes("nodosit");
    if (need === "humide") return blob.includes("humide") || blob.includes("berge") || blob.includes("ripisylve") || blob.includes("hydromorph");
    if (need === "sec") return blob.includes("sec") || blob.includes("secheresse") || blob.includes("calcaire");
    if (need === "vannerie") return blob.includes("vannerie") || blob.includes("osier") || blob.includes("manche") || blob.includes("plessage");
    return true;
  }

  function renderGuide() {
    if (!outEl) return;
    const dur = durSel?.value || "all";
    const cat = catSel?.value || "all";
    const need = needSel?.value || "all";

    const matched = trees.filter((t) => {
      if (dur !== "all" && t.durability_class !== dur) return false;
      if (cat !== "all" && t.category !== cat) return false;
      if (!matchesNeed(t, need)) return false;
      return true;
    });

    if (!matched.length) {
      outEl.innerHTML = `<p class="muted">Aucune essence ne combine exactement ces critères. Assouplissez un filtre pour élargir les options adaptées à votre sol.</p>`;
      return;
    }

    const pills = matched
      .map((t) => {
        const cls =
          t.category === "vigilance-toxique"
            ? "badge-danger"
            : t.durability_class === "classe-4"
              ? "badge-info"
              : "";
        return `<a class="pill-link ${cls}" href="#arbre-${escapeHtml(t.slug)}">${escapeHtml(t.name)}</a>`;
      })
      .join(" ");

    const tip =
      dur === "toxique-invasive" || cat === "vigilance-toxique"
        ? "⚠ L'if commun (Taxus baccata) est foudroyant pour les chevaux et l'humain (50–100 g d'aiguilles suffisent), et l'ailante glanduleux est une espèce exotique envahissante à ne jamais planter ni couper sans protocole adapté."
        : dur === "classe-4"
          ? "✓ Les 3 champions de classe 4 naturelle (robinier, châtaignier, chêne) tiennent 15 à 40 ans en terre sans aucun traitement chimique — à condition de fendre le bois et d'ôter l'aubier !"
          : "✓ Plantez toujours vos jeunes arbres en racines nues de novembre à février (hors gel), avec pralinage, paillage épais et protection anti-chevreuil (≥ 1,20 m).";

    outEl.innerHTML = `
      <p><strong>${matched.length} essence${matched.length > 1 ? "s" : ""} correspondante${matched.length > 1 ? "s" : ""} :</strong></p>
      <div class="pill-links-row">${pills}</div>
      <p class="small-note">${escapeHtml(tip)}</p>
    `;
  }

  function highlightFromHash() {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith("#arbre-")) return;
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
    const link = e.target.closest('a[href^="#arbre-"]');
    if (!link) return;
    const targetId = link.getAttribute("href").slice(1);
    const target = document.getElementById(targetId);
    if (target && target.hidden) resetFilters();
    if (target) {
      cards.forEach((c) => c.classList.remove("is-highlighted"));
      target.classList.add("is-highlighted");
    }
  });

  durSel?.addEventListener("change", () => {
    syncPresetState(null);
    renderGuide();
  });
  catSel?.addEventListener("change", () => {
    syncPresetState(null);
    renderGuide();
  });
  needSel?.addEventListener("change", () => {
    syncPresetState(null);
    renderGuide();
  });
  presetBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      const [dur, cat] = (btn.getAttribute("data-tree-preset") || "all,all").split(",");
      if (durSel) durSel.value = dur;
      if (catSel) catSel.value = cat;
      if (needSel) needSel.value = "all";
      syncPresetState(btn);
      renderGuide();
    })
  );

  window.addEventListener("hashchange", highlightFromHash);
  renderGuide();
  highlightFromHash();
}

initTreesDirectory();
