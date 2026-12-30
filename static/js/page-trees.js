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

  const NEED_SLUGS = {
    piquet: new Set([
      "robinier-faux-acacia",
      "chataignier-commun",
      "chene-pedoncule-sessile",
    ]),
    chauffage: new Set([
      "charme-commun",
      "chene-pedoncule-sessile",
      "robinier-faux-acacia",
      "hetre-commun",
      "frene-commun",
      "erable-champetre",
      "chataignier-commun",
      "bouleau-verruqueux",
      "aubepine-monogyne",
      "prunellier-epine-noire",
    ]),
    fourrage: new Set([
      "frene-commun",
      "murier-blanc-fourrager",
      "orme-champetre",
      "saule-blanc-osier",
      "tilleul-petites-feuilles",
      "peuplier-noir-tremble",
      "erable-champetre",
    ]),
    azote: new Set([
      "aulne-glutineux",
      "eleagnus-chalef",
      "argousier-littoral",
      "robinier-faux-acacia",
    ]),
    humide: new Set([
      "aulne-glutineux",
      "saule-blanc-osier",
      "frene-commun",
      "peuplier-noir-tremble",
      "chene-pedoncule-sessile",
    ]),
    sec: new Set([
      "robinier-faux-acacia",
      "murier-blanc-fourrager",
      "cormier-alisier",
      "erable-champetre",
      "aubepine-monogyne",
      "prunellier-epine-noire",
      "cornouiller-male-sanguin",
      "eleagnus-chalef",
      "argousier-littoral",
      "pin-sylvestre",
      "tamaris-halotolerant",
      "chene-pedoncule-sessile",
    ]),
    vannerie: new Set([
      "saule-blanc-osier",
      "noisetier-commun-haie",
      "frene-commun",
      "cormier-alisier",
      "cornouiller-male-sanguin",
      "aubepine-monogyne",
      "erable-champetre",
      "orme-champetre",
      "charme-commun",
      "chataignier-commun",
      "murier-blanc-fourrager",
      "hetre-commun",
      "tilleul-petites-feuilles",
    ]),
  };

  function matchesNeed(t, need) {
    if (need === "all") return true;
    if (t.category === "vigilance-toxique" || t.durability_class === "toxique-invasive") {
      return false;
    }
    const allowed = NEED_SLUGS[need];
    return allowed ? allowed.has(t.slug) : true;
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
      outEl.innerHTML = `<div class="animal-guide-result"><p class="muted">Aucune essence ne combine exactement ces critères. Assouplissez un filtre pour élargir les options adaptées à votre sol.</p></div>`;
      return;
    }

    const safeList = matched.filter((t) => t.category !== "vigilance-toxique");
    const toxicList = matched.filter((t) => t.category === "vigilance-toxique");

    const chipsHtml = (list, isToxic = false) =>
      list
        .map(
          (t) =>
            `<a class="animal-rec-chip${isToxic ? " wild-edibility-pill is-toxic" : ""}" href="#arbre-${escapeHtml(t.slug)}">${
              isToxic ? "⚠ " : ""
            }${escapeHtml(t.name)}</a>`
        )
        .join("");

    const tip =
      dur === "toxique-invasive" || cat === "vigilance-toxique"
        ? "⚠ L'if commun (Taxus baccata) est foudroyant pour les chevaux et l'humain (50–100 g d'aiguilles suffisent), et l'ailante glanduleux est une espèce exotique envahissante à ne jamais planter ni couper sans protocole adapté."
        : dur === "classe-4" || need === "piquet"
          ? "✓ Pour des piquets au sol durables 15 à 40 ans sans traitement chimique : le robinier faux-acacia (seule essence européenne classe 4 naturelle NF EN 335 / durabilité 1), ainsi que le châtaignier et le chêne (durabilité 2, usage sol traditionnel) — toujours fendus et purgés de leur aubier !"
          : "✓ Plantez vos jeunes arbres en racines nues de novembre à février (hors gel), avec pralinage, paillage épais et corset rigide anti-chevreuil (hauteur ≥ 1,50 m).";

    outEl.innerHTML = `
      <div class="animal-guide-result">
        <div class="animal-guide-top">
          <strong>${matched.length} essence${matched.length > 1 ? "s" : ""} correspondante${matched.length > 1 ? "s" : ""}</strong>
        </div>
        <p class="animal-guide-advice">${escapeHtml(tip)}</p>
        ${
          safeList.length
            ? `<div class="animal-rec-group"><span class="animal-rec-label">Essences recommandées (${safeList.length}) :</span><div class="animal-rec-chips">${chipsHtml(safeList)}</div></div>`
            : ""
        }
        ${
          toxicList.length
            ? `<div class="animal-rec-group"><span class="animal-rec-label">⚠ Vigilance — toxiques ou invasives (${toxicList.length}) :</span><div class="animal-rec-chips">${chipsHtml(toxicList, true)}</div></div>`
            : ""
        }
      </div>
    `;
  }

  function highlightFromHash() {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith("#arbre-")) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    if (target.hidden) resetFilters();
    cards.forEach((c) => c.classList.remove("is-hash-highlight"));
    target.classList.add("is-hash-highlight");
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
      cards.forEach((c) => c.classList.remove("is-hash-highlight"));
      target.classList.add("is-hash-highlight");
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
