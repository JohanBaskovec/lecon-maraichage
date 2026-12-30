import { escapeHtml, loadGardenProfileLocal, saveGardenProfilePatch } from "./app.js";
import { MONTHS_FULL, MONTHS_SHORT, norm, shiftCropMonths } from "./agronomy-math.js";

function initCropsDirectory() {
  const root = document.getElementById("crops-root");
  const cropsDataEl = document.getElementById("crops-data");
  const climatesDataEl = document.getElementById("climates-data");
  if (!root || !cropsDataEl || !climatesDataEl) return;

  let crops = [];
  let climates = [];
  try {
    crops = JSON.parse(cropsDataEl.textContent || "[]");
    climates = JSON.parse(climatesDataEl.textContent || "[]");
  } catch {
    return;
  }

  const climateMap = Object.fromEntries(climates.map((c) => [c.id, c]));
  const cropMap = Object.fromEntries(crops.map((c) => [c.slug, c]));

  const currentMonth = new Date().getMonth() + 1;
  const nowBtn = document.getElementById("crop-month-now-btn");
  if (nowBtn) {
    nowBtn.textContent = `À faire en ${MONTHS_FULL[currentMonth - 1]}`;
  }

  let activeClimate = loadGardenProfileLocal().climate_zone || "tempere";
  if (!climateMap[activeClimate]) activeClimate = "tempere";
  let activePeriod = "all";
  let activeCat = "all";
  let activeDiff = "all";
  let activeFamily = "all";

  const climateBtns = Array.from(root.querySelectorAll("[data-climate-select]"));
  const monthBtns = Array.from(root.querySelectorAll("[data-crop-month]"));
  const catBtns = Array.from(root.querySelectorAll("[data-crop-cat]"));
  const diffBtns = Array.from(root.querySelectorAll("[data-crop-diff]"));
  const familyBtns = Array.from(root.querySelectorAll("[data-crop-family]"));
  const searchInput = document.getElementById("crops-search");
  const countEl = document.getElementById("crops-count");
  const emptyEl = document.getElementById("crops-empty");
  const cards = Array.from(root.querySelectorAll(".crop-card"));
  const climTitleEl = document.getElementById("crops-climate-title");
  const climDescEl = document.getElementById("crops-climate-desc");

  function getClimateShifts() {
    const cl = climateMap[activeClimate] || climates[0];
    return {
      cl,
      springShift: cl ? Number(cl.spring_shift_months) || 0 : 0,
      autumnShift: cl ? Number(cl.autumn_shift_months) || 0 : 0,
    };
  }

  function renderCalendars() {
    const { cl, springShift, autumnShift } = getClimateShifts();

    if (climTitleEl && cl) {
      climTitleEl.textContent = `${cl.label} — fin des gelées : ${cl.frost_end}`;
    }
    if (climDescEl && cl) {
      climDescEl.textContent = cl.summary;
    }

    for (const card of cards) {
      const slug = card.dataset.cropSlug;
      const crop = cropMap[slug];
      if (!crop) continue;
      const bar = card.querySelector(`[data-months-bar="${CSS.escape(slug)}"]`);
      if (!bar) continue;

      const sow = new Set(shiftCropMonths(crop.sow_months || [], springShift, autumnShift));
      const plant = new Set(shiftCropMonths(crop.plant_months || [], springShift, autumnShift));
      const harvest = new Set(shiftCropMonths(crop.harvest_months || [], springShift, autumnShift));

      bar.innerHTML = MONTHS_SHORT.map((letter, idx) => {
        const m = idx + 1;
        const isNow = m === currentMonth;
        const marks = [];
        if (sow.has(m)) marks.push('<i class="cal-dot is-sow" title="Semis"></i>');
        if (plant.has(m)) marks.push('<i class="cal-dot is-plant" title="Plantation"></i>');
        if (harvest.has(m)) marks.push('<i class="cal-dot is-harvest" title="Récolte"></i>');
        return `<span class="crop-m-cell ${isNow ? "is-now" : ""}" title="${MONTHS_FULL[idx]}"><em>${letter}</em><span class="crop-m-dots">${marks.join("")}</span></span>`;
      }).join("");
    }
  }

  function periodMatches(crop, springShift, autumnShift) {
    if (activePeriod === "all") return true;
    const sow = shiftCropMonths(crop.sow_months || [], springShift, autumnShift);
    const plant = shiftCropMonths(crop.plant_months || [], springShift, autumnShift);
    const harvest = shiftCropMonths(crop.harvest_months || [], springShift, autumnShift);
    const activeSet = new Set([...sow, ...plant, ...harvest]);

    if (activePeriod === "now") return activeSet.has(currentMonth);
    if (activePeriod === "spring") return [3, 4, 5].some((m) => sow.includes(m) || plant.includes(m));
    if (activePeriod === "summer") return [6, 7, 8].some((m) => sow.includes(m) || plant.includes(m) || harvest.includes(m));
    if (activePeriod === "autumn") return [9, 10, 11, 12, 1, 2].some((m) => activeSet.has(m));
    return true;
  }

  function categoryMatches(cat) {
    if (activeCat === "all") return true;
    if (activeCat === "racine") return cat === "racine" || cat === "bulbe";
    if (activeCat === "feuille") return cat === "feuille";
    if (activeCat === "fruit") return cat === "fruit" || cat === "graine";
    if (activeCat === "vivace") return cat === "vivace" || cat === "aromatique";
    return true;
  }

  function familyMatches(fam) {
    if (activeFamily === "all") return true;
    if (activeFamily === "autres") return fam === "autres" || fam === "vivaces";
    return fam === activeFamily;
  }

  function applyFilters() {
    const q = norm(searchInput?.value.trim() || "");
    const { springShift, autumnShift } = getClimateShifts();
    let shown = 0;

    for (const card of cards) {
      const slug = card.dataset.cropSlug;
      const crop = cropMap[slug];
      const diffOk = activeDiff === "all" || card.dataset.difficulty === activeDiff;
      const catOk = categoryMatches(card.dataset.category || "");
      const famOk = familyMatches(card.dataset.family || "");
      const textOk = !q || norm(card.dataset.search).includes(q);
      const perOk = crop ? periodMatches(crop, springShift, autumnShift) : true;
      const visible = diffOk && catOk && famOk && textOk && perOk;
      card.hidden = !visible;
      if (visible) shown += 1;
    }

    if (countEl) {
      countEl.textContent = `${shown} fiche${shown > 1 ? "s" : ""} affichée${shown > 1 ? "s" : ""}`;
    }
    if (emptyEl) emptyEl.hidden = shown > 0;
  }

  function syncClimateButtons() {
    climateBtns.forEach((b) => {
      const active = b.dataset.climateSelect === activeClimate;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  climateBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeClimate = btn.dataset.climateSelect;
      syncClimateButtons();
      saveGardenProfilePatch({ climate_zone: activeClimate });
      renderCalendars();
      applyFilters();
    });
  });

  monthBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activePeriod = btn.dataset.cropMonth;
      monthBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  catBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.dataset.cropCat;
      catBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  diffBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeDiff = btn.dataset.cropDiff;
      diffBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  familyBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFamily = btn.dataset.cropFamily;
      familyBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  searchInput?.addEventListener("input", applyFilters);

  syncClimateButtons();
  renderCalendars();
  applyFilters();

  const highlightHash = () => {
    cards.forEach((c) => c.classList.remove("is-highlighted"));
    const hash = window.location.hash;
    if (hash && hash.startsWith("#legume-")) {
      const target = document.getElementById(hash.slice(1));
      if (target && target.classList.contains("crop-card")) {
        target.hidden = false;
        target.classList.add("is-highlighted");
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };
  window.addEventListener("hashchange", highlightHash);
  highlightHash();

  initCompanionMatrix(crops, cropMap);
}

const TOKEN_STOPWORDS = new Set(["les", "des", "une", "aux", "par", "sur", "pour", "avec", "sans", "dans", "vert", "doux", "rouge", "blanc", "noir", "jaune", "nain", "petit", "gros", "garde", "hiver", "printemps", "ete", "automne", "feuille", "feuilles", "fleur", "jets", "pomme", "terre", "douce", "annuelles", "vivaces", "non", "coureuse", "coureur", "tous", "mois", "cuba"]);
const INVARIANT_S = new Set(["mais", "radis", "pois", "cassis", "panais"]);
const XERIC_CROPS = new Set(["pois-chiche-lentille", "aromatiques-vivaces"]);
const WATER_HUNGRY_CROPS = new Set(["celeri", "courgette", "courge-potimarron", "concombre", "carotte", "laitue", "epinard", "poireau", "fraise", "chou-fleur", "chou-pomme-kale", "chou-bruxelles"]);

function baseBotanicalFamilies(crop) {
  const raw = norm(crop.family || "").split("(")[0];
  return raw
    .split("/")
    .map((f) => f.replace(/[^a-z0-9]+/g, " ").trim())
    .filter((f) => f.length >= 5);
}

function cropTokens(crop) {
  const base = norm(crop.name.split("(")[0]).trim();
  const slugWords = norm(crop.slug.replace(/-/g, " ")).trim();
  const tokens = [base, slugWords];
  const isPoisChiche = crop.slug === "pois-chiche-lentille";
  for (const part of base.split(/[,/&]+|\bet\b/)) {
    const t = part.replace(/-/g, " ").trim();
    if (t.length >= 3) tokens.push(t);
    if (t.endsWith("s") && t.length >= 4 && !INVARIANT_S.has(t)) tokens.push(t.slice(0, -1));
    for (const w of t.split(/\s+/)) {
      if (w.length >= 3 && !TOKEN_STOPWORDS.has(w)) {
        // Prevent "pois chiche" from matching bare "pois" (garden pea)
        if (isPoisChiche && w === "pois") continue;
        tokens.push(w);
        if (w.endsWith("s") && w.length >= 4 && !INVARIANT_S.has(w)) tokens.push(w.slice(0, -1));
      }
    }
  }
  return Array.from(new Set(tokens.filter(Boolean)));
}

function listMentionsCrop(list, crop) {
  if (!Array.isArray(list) || !list.length) return false;
  const hay = ` ${norm(list.join(" | ")).replace(/[^a-z0-9]+/g, " ")} `;
  const fams = baseBotanicalFamilies(crop);
  if (crop.family_key === "alliacees") fams.push("alliacees", "allioidees");
  for (const fam of fams) {
    if (fam.length >= 6 && hay.includes(` ${fam} `)) return true;
  }
  return cropTokens(crop).some((tok) => {
    const clean = tok.replace(/[^a-z0-9]+/g, " ").trim();
    if (!clean) return false;
    return hay.includes(` ${clean} `) || hay.includes(` ${clean}s `) || hay.includes(` ${clean}x `);
  });
}

function evaluatePair(a, b) {
  const avoidAB = listMentionsCrop(a.avoid, b) || listMentionsCrop(b.avoid, a);
  const compAB = listMentionsCrop(a.companions, b) || listMentionsCrop(b.companions, a);
  const famsA = baseBotanicalFamilies(a);
  const famsB = baseBotanicalFamilies(b);
  const sharedFamily = famsA.find((f) => famsB.includes(f)) || null;
  // Don't flag mixed dual-family herb sheet ("persil-ciboulette") as strict conflict unless explicitly avoided
  const sameStrictFamily = Boolean(sharedFamily) && famsA.length === 1 && famsB.length === 1;
  const waterMismatch =
    (XERIC_CROPS.has(a.slug) && WATER_HUNGRY_CROPS.has(b.slug)) ||
    (XERIC_CROPS.has(b.slug) && WATER_HUNGRY_CROPS.has(a.slug));

  const reasons = [];
  let status = "neutral"; // good | neutral | warn
  let badge = "Association neutre / compatible";

  if (compAB && !avoidAB) {
    status = "good";
    badge = "Synergie recommandée";
    if (a.companions_reason && listMentionsCrop(a.companions, b)) reasons.push(a.companions_reason);
    if (b.companions_reason && listMentionsCrop(b.companions, a) && b.companions_reason !== a.companions_reason) {
      reasons.push(b.companions_reason);
    }
    if (waterMismatch) {
      reasons.push(
        "Astuce d'implantation : placez l'aromatique méditerranéenne en bordure plus sèche et drainée de la planche pour ne pas noyer ses racines."
      );
    }
  } else if (a.slug === "fenouil" || b.slug === "fenouil") {
    status = "warn";
    badge = "À éloigner (forte concurrence)";
    reasons.push(
      "Le fenouil bulbeux exerce une forte concurrence racinaire, hydrique et spatiale qui freine de nombreux légumes voisins : cultivez-le de préférence en bordure isolée."
    );
  } else if (avoidAB || sameStrictFamily || waterMismatch) {
    status = "warn";
    badge = sameStrictFamily
      ? `À éviter (même famille : ${a.family})`
      : waterMismatch && !avoidAB
        ? "À éloigner (besoins en eau opposés)"
        : "À éloigner (incompatibilité)";
    if (sameStrictFamily) {
      reasons.push(
        `Même famille botanique (${a.family}) : partage des maladies/ravageurs spécialisés et même profil de prélèvement minéral.`
      );
    }
    if (waterMismatch) {
      reasons.push(
        "Besoins hydriques incompatibles : une culture sobre de terrain sec (pois chiche/lentille ou aromatique méditerranéenne) souffre d'asphyxie et de pourriture à côté d'une culture exigeante en eau."
      );
    }
    if (a.avoid_reason && listMentionsCrop(a.avoid, b)) reasons.push(a.avoid_reason);
    if (b.avoid_reason && listMentionsCrop(b.avoid, a) && b.avoid_reason !== a.avoid_reason) {
      reasons.push(b.avoid_reason);
    }
  }

  // Add concrete agronomic synergies (strata, nitrogen fixation, catch-crop)
  const fams = new Set([a.family_key, b.family_key]);
  const cats = new Set([a.category, b.category]);
  if (status !== "warn") {
    if (fams.has("fabacees")) {
      if (status === "neutral") {
        status = "good";
        badge = "Complémentarité azote";
      }
      reasons.push(
        "Les Fabacées fixent le diazote (N₂) grâce à leurs nodosités racinaires et laissent le sol enrichi pour le voisin ou la culture suivante."
      );
      if (fams.has("alliacees")) {
        reasons.push(
          "Nuance pratique avec les Amaryllidacées (Allioïdées) : veillez simplement à ne pas ombrer ni arroser excessivement les bulbes en fin de maturation estivale."
        );
      }
    }
    if (
      (cats.has("racine") || cats.has("bulbe")) &&
      (cats.has("feuille") || cats.has("fruit")) &&
      reasons.length === 0
    ) {
      reasons.push(
        "Exploration complémentaire du sol et de la lumière (racines profondes ou bulbe face au feuillage de surface) : faible concurrence directe."
      );
    }
    if (reasons.length === 0) {
      reasons.push(
        "Familles botaniques distinctes sans incompatibilité démontrée : vérifiez simplement que le légume le plus haut (placé au nord) n'ombre pas son voisin."
      );
    }
  }

  return { a, b, status, badge, reasons: Array.from(new Set(reasons)) };
}

function initCompanionMatrix(crops, cropMap) {
  const s1 = document.getElementById("comp-select-1");
  const s2 = document.getElementById("comp-select-2");
  const s3 = document.getElementById("comp-select-3");
  const out = document.getElementById("companion-output");
  if (!s1 || !s2 || !s3 || !out) return;

  const presetBtns = Array.from(document.querySelectorAll("[data-comp-preset]"));

  function render() {
    const selectedSlugs = [s1.value, s2.value, s3.value].filter(Boolean);
    const unique = [];
    for (const sl of selectedSlugs) {
      if (cropMap[sl] && !unique.includes(sl)) unique.push(sl);
    }

    if (unique.length < 2) {
      out.innerHTML =
        '<p class="companion-hint">Sélectionnez au moins <strong>deux légumes différents</strong> pour analyser leur compatibilité agronomique.</p>';
      return;
    }

    const chosen = unique.map((sl) => cropMap[sl]);
    const pairs = [];
    for (let i = 0; i < chosen.length; i++) {
      for (let j = i + 1; j < chosen.length; j++) {
        pairs.push(evaluatePair(chosen[i], chosen[j]));
      }
    }

    const hasWarn = pairs.some((p) => p.status === "warn");
    const allGood = pairs.every((p) => p.status === "good");
    const overallClass = hasWarn ? "is-warn" : allGood ? "is-good" : "is-neutral";
    const overallTitle = hasWarn
      ? "Attention : incompatibilité détectée dans cette combinaison"
      : allGood
        ? "Excellente association complémentaire !"
        : "Combinaison compatible (sans conflit majeur)";

    out.innerHTML = `
      <div class="companion-verdict ${overallClass}">
        <strong>${escapeHtml(overallTitle)}</strong>
        <div class="companion-jump-links">
          ${chosen
            .map(
              (c) =>
                `<a href="#legume-${encodeURIComponent(c.slug)}" class="companion-jump">Fiche ${escapeHtml(c.name.split("(")[0].trim())} ↓</a>`
            )
            .join("")}
        </div>
      </div>
      <div class="companion-pairs-grid">
        ${pairs
          .map(
            (p) => `
          <div class="companion-pair is-${p.status}">
            <div class="companion-pair-head">
              <strong>${escapeHtml(p.a.name.split("(")[0].trim())} + ${escapeHtml(p.b.name.split("(")[0].trim())}</strong>
              <span class="companion-badge is-${p.status}">${escapeHtml(p.badge)}</span>
            </div>
            <p>${escapeHtml(p.reasons.join(" "))}</p>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  [s1, s2, s3].forEach((sel) => sel.addEventListener("change", render));
  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const parts = (btn.dataset.compPreset || "").split(",");
      s1.value = parts[0] || "";
      s2.value = parts[1] || "";
      s3.value = parts[2] || "";
      presetBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      render();
    });
  });

  render();
}

document.addEventListener("DOMContentLoaded", initCropsDirectory);
