import { escapeHtml } from "./app.js";
import { norm } from "./agronomy-math.js";

const PLANT_GROUPS = [
  { id: "tomate-solanacees", label: "Tomate, pomme de terre, poivron, aubergine" },
  { id: "courges", label: "Courgette, courge, potimarron, concombre" },
  { id: "choux-radis", label: "Chou, brocoli, radis, navet, roquette" },
  { id: "feuilles-salades", label: "Laitue, épinard, mâche, blette" },
  { id: "racines-bulbes", label: "Carotte, poireau, oignon, ail, panais" },
  { id: "legumineuses", label: "Haricot, petit pois, fève" },
  { id: "petits-fruits", label: "Fraisier, framboisier, petits fruits" },
  { id: "verger-fruitiers", label: "Arbres fruitiers (pommier, poirier, pêcher, cerisier…)" },
  { id: "vigne", label: "Vigne (feuilles, grappes, sarments)" },
  { id: "elevage-animaux", label: "Basse-cour, lapins & ruminants (poules, chèvres, brebis…)" },
  { id: "ruches-abeilles", label: "Ruches & abeilles (couvain, varroa, frelon)" },
  { id: "sol-compost", label: "Sol, planches & tas de compost" },
  { id: "conserves-fermentations", label: "Conserves, bocaux, levain, fromages, cidre & séchage" },
  { id: "habitat-energie-eau", label: "Habitat, poêle à bois, eau/surpresseur, phytoépuration & solaire" },
  { id: "toutes", label: "Je ne sais pas / plusieurs plantes / un insecte" },
];

const ZONE_LABELS = {
  feuilles: "Feuilles (taches, trous, jaunissement)",
  fruits: "Fruits, fleurs ou têtes/tiges (taches, pourriture, coulure, cœur creux)",
  "jeunes-plants": "Jeunes plants, semis ou racines",
  animaux: "Insecte ou petite bête observée",
  verger: "Arbres fruitiers & petits fruits (cloque, tavelure, carpocapse, momies…)",
  elevage: "Élevage, basse-cour & ruches",
  "sol-compost": "Sol, compost & déséquilibres agronomiques",
  "conserves-fermentations": "Conserves, fermentations, pain, fromagerie & boissons",
  "habitat-energie-eau": "Habitat, bâti, poêle à bois, eau, phytoépuration & solaire",
};

function initDiagnosticPage() {
  const root = document.getElementById("diagnostic-root");
  if (!root) return;

  let casesData = [];
  try {
    const el = document.getElementById("diagnostics-data");
    if (el) casesData = JSON.parse(el.textContent || "[]");
  } catch {}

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

  function jumpToCase(caseId) {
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
    cards.forEach((c) => c.classList.remove("is-highlighted"));
    const target = document.getElementById(`cas-${caseId}`);
    if (target) {
      target.hidden = false;
      target.classList.add("is-highlighted");
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  /* ---------- Guided 3-step decision tree wizard ---------- */
  const wizMount = document.getElementById("diag-wizard-steps");
  const wizReset = document.getElementById("diag-wiz-reset");
  let wizPlant = null;
  let wizZone = null;

  function renderWizard() {
    if (!wizMount) return;
    if (wizReset) wizReset.hidden = !wizPlant && !wizZone;

    if (!wizPlant) {
      wizMount.innerHTML = `
        <p class="wiz-step-label"><strong>Étape 1 / 3 :</strong> Quelle culture, quel animal ou quelle zone du jardin est concerné ?</p>
        <div class="wiz-btn-grid">
          ${PLANT_GROUPS.map(
            (p) =>
              `<button type="button" class="wiz-opt-btn" data-wiz-plant="${escapeHtml(p.id)}">${escapeHtml(
                p.label
              )}</button>`
          ).join("")}
        </div>
      `;
      wizMount.querySelectorAll("[data-wiz-plant]").forEach((btn) => {
        btn.addEventListener("click", () => {
          wizPlant = btn.dataset.wizPlant;
          wizZone = null;
          renderWizard();
        });
      });
      return;
    }

    const plantMatches = casesData.filter((c) => {
      const list = Array.isArray(c.plants) ? c.plants : [];
      if (wizPlant === "toutes") return true;
      return list.includes(wizPlant) || list.includes("toutes");
    });

    if (!wizZone) {
      const availableZones = Array.from(new Set(plantMatches.map((c) => c.category)));
      const plantLabel = PLANT_GROUPS.find((p) => p.id === wizPlant)?.label || wizPlant;
      wizMount.innerHTML = `
        <p class="wiz-crumb">Domaine choisi : <strong>${escapeHtml(plantLabel)}</strong></p>
        <p class="wiz-step-label"><strong>Étape 2 / 3 :</strong> Où observez-vous le problème ?</p>
        <div class="wiz-btn-grid">
          ${availableZones
            .map(
              (z) =>
                `<button type="button" class="wiz-opt-btn" data-wiz-zone="${escapeHtml(z)}">${escapeHtml(
                  ZONE_LABELS[z] || z
                )}</button>`
            )
            .join("")}
        </div>
      `;
      wizMount.querySelectorAll("[data-wiz-zone]").forEach((btn) => {
        btn.addEventListener("click", () => {
          wizZone = btn.dataset.wizZone;
          renderWizard();
        });
      });
      return;
    }

    const finalMatches = plantMatches.filter((c) => c.category === wizZone);
    const plantLabel = PLANT_GROUPS.find((p) => p.id === wizPlant)?.label || wizPlant;
    wizMount.innerHTML = `
      <p class="wiz-crumb">
        ${escapeHtml(plantLabel)} → <strong>${escapeHtml(ZONE_LABELS[wizZone] || wizZone)}</strong>
      </p>
      <p class="wiz-step-label"><strong>Étape 3 / 3 :</strong> Choisissez ce qui ressemble le plus à votre observation (${finalMatches.length} piste${
      finalMatches.length > 1 ? "s" : ""
    }) :</p>
      <div class="wiz-results-list">
        ${finalMatches
          .map(
            (c) => `
          <button type="button" class="wiz-result-btn kind-${escapeHtml(c.kind)}" data-wiz-pick="${escapeHtml(
              c.id
            )}">
            <span class="diag-badge kind-${escapeHtml(c.kind)}">${escapeHtml(c.kind_label)}</span>
            <strong>${escapeHtml(c.quick_check || c.symptom)}</strong>
            <span class="wiz-result-sub">→ ${escapeHtml(c.diagnosis)}</span>
          </button>`
          )
          .join("")}
      </div>
    `;

    wizMount.querySelectorAll("[data-wiz-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        jumpToCase(btn.dataset.wizPick);
      });
    });
  }

  wizReset?.addEventListener("click", () => {
    wizPlant = null;
    wizZone = null;
    renderWizard();
  });

  renderWizard();

  /* ---------- Full Grid Filters ---------- */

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

document.addEventListener("DOMContentLoaded", initDiagnosticPage);
