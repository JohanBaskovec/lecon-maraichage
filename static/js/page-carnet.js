import {
  buildSyncPayload,
  clearLocalProgress,
  escapeHtml,
  isAuthenticated,
  loadGardenLogsLocal,
  loadGardenProfileLocal,
  loadLocalProgress,
  loadMasteredQuestionsLocal,
  recordRevisionAnswerLocal,
  saveGardenLogsLocal,
  saveGardenProfilePatch,
  saveLocalProgress,
  saveMasteredQuestionsLocal,
} from "./app.js";
import {
  DEFAULT_ROTATION_CYCLE,
  ROTATION_GROUPS,
  analyzeRotationPlan,
  buildDefaultRotationGrid,
  computeBedStats,
  computeStarterShoppingList,
  formatGardenLogsCsv,
} from "./agronomy-math.js";

const SOIL_ADVICE = {
  franc:
    "Sol franc équilibré : texture idéale ! Entretenez-le avec 0,5 à 1 cm de compost mûr par an (jusqu'à 2 cm en création / année 1 sur planches gourmandes) et un paillage vivant d'été.",
  argileux:
    "Sol argileux (lourd, collant) : grelinez à l'automne avant le gel, ne marchez jamais sur terre mouillée, formez des planches légèrement surélevées (10–15 cm) et recouvrez vos semis fins de compost tamisé.",
  sableux:
    "Sol sableux (léger, filtrant) : fractionnez vos apports de compost en plusieurs petites doses, paillez très épais en permanence et arrosez plus souvent par doses modestes.",
  limoneux:
    "Sol limoneux (sensible à la battance) : ne laissez jamais la terre nue sous la pluie pour éviter la croûte dure — compost en surface + paillage ou engrais verts toute l'année.",
};

const ACTION_LABELS = {
  semis: "Semis",
  plantation: "Plantation",
  paillage: "Paillage",
  compost: "Compost",
  arrosage: "Arrosage",
  soin: "Soin / entretien",
  recolte: "Récolte",
  observation: "Observation",
};

function fmtFr(n, decimals = 1) {
  return Number(n).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

function getCropsMap() {
  const dataEl = document.getElementById("dashboard-crops-data");
  if (!dataEl) return { crops: [], cropMap: {} };
  try {
    const crops = JSON.parse(dataEl.textContent || "[]");
    return {
      crops: Array.isArray(crops) ? crops : [],
      cropMap: Object.fromEntries((Array.isArray(crops) ? crops : []).map((c) => [c.slug, c])),
    };
  } catch {
    return { crops: [], cropMap: {} };
  }
}

/* ---------- 1. Mon Potager Profile + Advice + Saved Plans ---------- */

function initGardenProfileDashboard() {
  const form = document.getElementById("garden-profile-form");
  if (!form) return;

  const dataEl = document.getElementById("garden-profile-data");
  let initial = loadGardenProfileLocal();
  if (isAuthenticated() && dataEl) {
    try {
      const srv = JSON.parse(dataEl.textContent || "{}");
      if (srv && typeof srv === "object") {
        initial = { ...initial, ...srv };
        try {
          localStorage.setItem("maraichage_garden_profile_v1", JSON.stringify(initial));
        } catch {}
      }
    } catch {}
  }

  const soilEl = document.getElementById("gp-soil");
  const climEl = document.getElementById("gp-climate");
  const bedsEl = document.getElementById("gp-beds");
  const lenEl = document.getElementById("gp-length");
  const notesEl = document.getElementById("gp-notes");
  const surfaceEl = document.getElementById("gp-surface-readout");
  const adviceEl = document.getElementById("gp-advice-box");
  const plansEl = document.getElementById("gp-saved-plans");
  const statusEl = document.getElementById("gp-status");
  const printBtn = document.getElementById("print-garden-btn");

  if (soilEl) soilEl.value = initial.soil_type || "";
  if (climEl) climEl.value = initial.climate_zone || "tempere";
  if (bedsEl) bedsEl.value = String(initial.bed_count || 4);
  if (lenEl) lenEl.value = String(initial.bed_length_m || 4);
  if (notesEl) notesEl.value = initial.notes || "";

  function updateDerived() {
    const beds = Math.max(1, Math.min(50, Number(bedsEl?.value) || 4));
    const len = Math.max(1, Math.min(50, Number(lenEl?.value) || 4));
    const area = (beds * len * 0.8).toFixed(1).replace(".", ",");
    if (surfaceEl) surfaceEl.textContent = `Surface cultivée : ${area} m²`;

    if (adviceEl) {
      const soil = soilEl?.value || "";
      if (soil && SOIL_ADVICE[soil]) {
        adviceEl.innerHTML = `<p><strong>Conseil adapté à votre terre :</strong> ${escapeHtml(
          SOIL_ADVICE[soil]
        )}</p>`;
      } else {
        adviceEl.innerHTML = `<p>Pas encore testé votre sol ? Faites le <a href="/cours/le-sol-vivant#lab-test-bocal">test du bocal (Chapitre 1.2)</a> puis revenez sélectionner votre texture ici.</p>`;
      }
    }
  }

  function renderSavedPlans(gp) {
    if (!plansEl) return;
    const cards = [];

    if (gp.rotation_grid_json) {
      try {
        const grid = JSON.parse(gp.rotation_grid_json);
        if (Array.isArray(grid) && grid.length === 4) {
          const labels = {
            fruits: "Fruits (gourmands)",
            racines: "Racines / Bulbes",
            feuilles: "Feuilles",
            legum: "Légumineuses (+N)",
            fabacees: "Légumineuses (+N)",
          };
          const rows = grid
            .map(
              (row, i) =>
                `<tr><td><strong>Planche ${String.fromCharCode(65 + i)}</strong></td>${row
                  .map((k) => `<td>${escapeHtml(labels[k] || k)}</td>`)
                  .join("")}</tr>`
            )
            .join("");
          cards.push(`
            <div class="saved-plan-card">
              <div class="saved-plan-head">
                <h3>Ma rotation sur 4 ans</h3>
                <a class="no-print" href="/cours/grandes-familles-legumes#lab-simulateur-rotation">Modifier →</a>
              </div>
              <div class="dash-table-wrap"><table class="sheet-table"><thead><tr><th>Planche</th><th>An 1</th><th>An 2</th><th>An 3</th><th>An 4</th></tr></thead><tbody>${rows}</tbody></table></div>
            </div>`);
        }
      } catch {}
    }

    if (gp.garden_plan_json) {
      try {
        const plan = JSON.parse(gp.garden_plan_json);
        const bedIds = Array.isArray(plan?.beds)
          ? plan.beds
          : Array.isArray(plan?.slots)
          ? plan.slots
          : null;
        if (bedIds && bedIds.length > 0) {
          const names = {
            "tomates-rames": "Tomates tuteurées & haricots à rames (haute, 1,80 m)",
            "pommes-de-terre": "Pommes de terre buttées (moyenne, 60 cm)",
            "carottes-poireaux": "Carottes & poireaux alternés (moyenne, 40 cm)",
            "choux-betteraves": "Choux & betteraves sous filet (moyenne, 50 cm)",
            "laitues-fleurs": "Laitues, radis, aromatiques & œillets d'Inde (basse, 20 cm)",
            tomates: "Tomates tuteurées",
            haricots_rames: "Haricots à rames",
            carottes: "Carottes & poireaux",
            choux: "Choux sous filet",
            laitues: "Laitues & radis",
            aromatiques: "Aromatiques & fleurs",
          };
          const weedLabels = {
            "grelinette-extraction": "Extraction entière des rhizomes à la grelinette",
            motoculteur: "Motoculteur (à éviter — fragmente les rhizomes)",
            "tonte-rase": "Tonte rase seule (insuffisant contre le chiendent)",
          };
          const slotLabels =
            bedIds.length === 4
              ? ["Planche 1 (Nord)", "Planche 2 (Centre-Nord)", "Planche 3 (Centre-Sud)", "Planche 4 (Sud)"]
              : ["Planche Nord", "Planche Centre", "Planche Sud"];
          const rows = bedIds
            .map(
              (id, idx) =>
                `<li><strong>${slotLabels[idx] || `Planche ${idx + 1}`} :</strong> ${escapeHtml(
                  names[id] || id || "—"
                )}</li>`
            )
            .join("");
          const weedLine = plan?.weedStrategy
            ? `<p class="saved-plan-meta"><strong>Gestion du chiendent :</strong> ${escapeHtml(
                weedLabels[plan.weedStrategy] || plan.weedStrategy
              )}</p>`
            : "";
          cards.push(`
            <div class="saved-plan-card">
              <div class="saved-plan-head">
                <h3>Mon plan par strates (Nord → Sud)</h3>
                <a class="no-print" href="/cours/plan-potager-associations-vivaces#lab-plan-potager">Modifier →</a>
              </div>
              <ul class="saved-plan-list">${rows}</ul>
              ${weedLine}
            </div>`);
        }
      } catch {}
    }

    if (gp.season_plan_json) {
      try {
        const s = JSON.parse(gp.season_plan_json);
        if (s && (s.springName || s.spring)) {
          const sp = s.springName || s.spring;
          const su = s.summerName || s.summer || "—";
          const au = s.autumnName || s.autumn || "—";
          cards.push(`
            <div class="saved-plan-card">
              <div class="saved-plan-head">
                <h3>Ma succession annuelle (3 récoltes)</h3>
                <a class="no-print" href="/cours/calendrier-premiere-saison#lab-planificateur-saison">Modifier →</a>
              </div>
              <p><strong>Printemps :</strong> ${escapeHtml(sp)} → <strong>Été :</strong> ${escapeHtml(
            su
          )} → <strong>Automne-Hiver :</strong> ${escapeHtml(au)}</p>
            </div>`);
        }
      } catch {}
    }

    plansEl.innerHTML =
      cards.length > 0
        ? cards.join("")
        : `<p class="empty-state">Aucun plan enregistré pour le moment : validez vos plans dans les ateliers des chapitres <a href="/cours/grandes-familles-legumes#lab-simulateur-rotation">4.1</a>, <a href="/cours/plan-potager-associations-vivaces#lab-plan-potager">4.2</a> et <a href="/cours/calendrier-premiere-saison#lab-planificateur-saison">8.1</a> pour les retrouver ici.</p>`;
  }

  [soilEl, climEl, bedsEl, lenEl].forEach((el) => el?.addEventListener("input", updateDerived));
  [soilEl, climEl, bedsEl, lenEl].forEach((el) => el?.addEventListener("change", updateDerived));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById("gp-save-btn");
    if (saveBtn) saveBtn.disabled = true;
    const saved = await saveGardenProfilePatch({
      soil_type: soilEl?.value || "",
      climate_zone: climEl?.value || "tempere",
      bed_count: Math.max(1, Math.min(50, Number(bedsEl?.value) || 4)),
      bed_length_m: Math.max(1, Math.min(50, Number(lenEl?.value) || 4)),
      notes: notesEl?.value.trim() || "",
    });
    if (saveBtn) saveBtn.disabled = false;
    if (statusEl) {
      statusEl.textContent = isAuthenticated()
        ? "✓ Profil enregistré et synchronisé sur votre compte."
        : "✓ Profil enregistré sur cet appareil.";
    }
    renderSavedPlans(saved);
  });

  printBtn?.addEventListener("click", () => window.print());
  updateDerived();
  renderSavedPlans(initial);
}

/* ---------- 2. Bed Calculator + Starter Shopping List ---------- */

function initBedCalculatorAndShoppingList() {
  const { crops, cropMap } = getCropsMap();
  const outEl = document.getElementById("bed-calc-output");
  const listOutEl = document.getElementById("starter-list-output");
  if (!outEl || crops.length === 0) return;

  const bedsInput = document.getElementById("gp-beds");
  const lenInput = document.getElementById("gp-length");
  const soilInput = document.getElementById("gp-soil");
  const climInput = document.getElementById("gp-climate");
  const cropSel = document.getElementById("calc-crop-select");
  const bedsLabel = document.getElementById("calc-beds-label");
  const copyBtn = document.getElementById("copy-starter-list-btn");

  let latestListText = "";

  function renderAll() {
    const crop = cropMap[cropSel?.value] || crops[0];
    const stats = computeBedStats(bedsInput?.value, lenInput?.value, crop);

    if (bedsLabel) {
      bedsLabel.textContent = `${stats.beds} planche${stats.beds > 1 ? "s" : ""} × ${fmtFr(
        stats.len
      )} m (${fmtFr(stats.totalArea)} m²)`;
    }

    const unit = crop?.unit_label || "plants";
    outEl.innerHTML = `
      <div class="bed-calc-tile">
        <span class="bed-calc-label">Compost d'entretien (~0,7 cm / 4 kg/m²)</span>
        <strong class="bed-calc-val">${fmtFr(stats.compostMaintL, 0)} L</strong>
        <span class="bed-calc-note">≈ ${fmtFr(stats.compostMaintB)} brouette${stats.compostMaintB >= 2 ? "s" : ""} de 60 L (dose annuelle sobre sans surcharge en P₂O₅)</span>
      </div>
      <div class="bed-calc-tile">
        <span class="bed-calc-label">Compost de création / An 1 (2 cm)</span>
        <strong class="bed-calc-val">${fmtFr(stats.compostCreateL, 0)} L</strong>
        <span class="bed-calc-note">≈ ${fmtFr(stats.compostCreateB)} brouette${stats.compostCreateB >= 2 ? "s" : ""} de 60 L — création de planche ou 1 fois tous les 4 ans sur sol pauvre</span>
      </div>
      <div class="bed-calc-tile">
        <span class="bed-calc-label">Eau en été (paillé)</span>
        <strong class="bed-calc-val">${fmtFr(stats.waterMulch, 0)} L / sem.</strong>
        <span class="bed-calc-note">Contre ~${fmtFr(stats.waterBare, 0)} L sur sol nu (soit ~${fmtFr(
      stats.waterSaved,
      0
    )} L économisés / sem.)</span>
      </div>
      <div class="bed-calc-tile is-highlight">
        <span class="bed-calc-label">${escapeHtml(crop.name)}</span>
        <strong class="bed-calc-val">${fmtFr(stats.perBed, 0)} ${escapeHtml(unit)} / planche</strong>
        <span class="bed-calc-note">${fmtFr(stats.totalPlants, 0)} ${escapeHtml(
      unit
    )} sur ${stats.beds} planche${stats.beds > 1 ? "s" : ""} · ${escapeHtml(crop.rows_per_bed)}</span>
      </div>
    `;

    if (listOutEl) {
      const shopping = computeStarterShoppingList(
        bedsInput?.value,
        lenInput?.value,
        soilInput?.value || "",
        climInput?.value || "tempere"
      );
      listOutEl.innerHTML = shopping.items
        .map(
          (it) => `
        <li>
          <strong>${escapeHtml(it.label)} :</strong> ${escapeHtml(it.qty)}
          <span class="starter-note"> — ${escapeHtml(it.note)}</span>
        </li>`
        )
        .join("");
      latestListText =
        `Liste de démarrage potager (${stats.beds} planche${stats.beds > 1 ? "s" : ""} × ${fmtFr(stats.len)} m = ${fmtFr(
          stats.totalArea
        )} m²)\n` +
        shopping.items.map((it) => `- ${it.label} : ${it.qty} (${it.note})`).join("\n");
    }
  }

  copyBtn?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(latestListText);
      const prev = copyBtn.textContent;
      copyBtn.textContent = "✓ Liste copiée";
      setTimeout(() => {
        copyBtn.textContent = prev;
      }, 2000);
    } catch {}
  });

  [bedsInput, lenInput, soilInput, climInput, cropSel].forEach((el) => {
    el?.addEventListener("input", renderAll);
    el?.addEventListener("change", renderAll);
  });

  renderAll();
}

/* ---------- 3. Journal de terrain (Season Log CRUD + CSV export) ---------- */

function initGardenJournal() {
  const form = document.getElementById("garden-log-form");
  const listEl = document.getElementById("garden-logs-list");
  if (!form || !listEl) return;

  const { cropMap } = getCropsMap();
  const dataEl = document.getElementById("garden-logs-data");
  const dateInput = document.getElementById("log-date");
  const bedInput = document.getElementById("log-bed");
  const actionInput = document.getElementById("log-action");
  const cropInput = document.getElementById("log-crop");
  const noteInput = document.getElementById("log-note");
  const statusEl = document.getElementById("log-status");
  const csvBtn = document.getElementById("export-logs-csv-btn");
  const filterBtns = Array.from(document.querySelectorAll("[data-log-filter]"));

  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().slice(0, 10);
  }

  let logs = [];
  if (isAuthenticated() && dataEl) {
    try {
      logs = JSON.parse(dataEl.textContent || "[]");
    } catch {
      logs = [];
    }
  } else {
    logs = loadGardenLogsLocal();
  }

  let activeFilter = "all";

  function renderLogs() {
    const filtered =
      activeFilter === "all" ? logs : logs.filter((l) => l.action_kind === activeFilter);
    if (filtered.length === 0) {
      listEl.innerHTML = `<p class="empty-state">Aucune entrée ${
        activeFilter === "all" ? "dans votre journal de terrain pour le moment" : "pour ce filtre"
      }. Notez vos premiers semis ou observations ci-dessus !</p>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((l) => {
        const cropName = l.crop_slug ? cropMap[l.crop_slug]?.name || l.crop_slug : "";
        const bedLabel = Number(l.bed_number) > 0 ? `Planche ${l.bed_number}` : "Tout le potager";
        const actLabel = ACTION_LABELS[l.action_kind] || l.action_kind;
        return `
        <article class="log-entry" data-log-id="${escapeHtml(l.id)}">
          <div class="log-entry-meta">
            <time datetime="${escapeHtml(l.log_date)}">${escapeHtml(l.log_date)}</time>
            <span class="tag tag-ok">${escapeHtml(actLabel)}</span>
            <span class="tag tag-muted">${escapeHtml(bedLabel)}</span>
            ${cropName ? `<span class="log-crop-pill">${escapeHtml(cropName)}</span>` : ""}
            <button type="button" class="btn-link log-del-btn no-print" data-delete-log="${escapeHtml(
              l.id
            )}" aria-label="Supprimer cette entrée">Supprimer</button>
          </div>
          ${l.note ? `<p class="log-entry-note">${escapeHtml(l.note)}</p>` : ""}
        </article>`;
      })
      .join("");
  }

  listEl.addEventListener("click", async (e) => {
    const delBtn = e.target.closest("[data-delete-log]");
    if (!delBtn) return;
    const rawId = delBtn.dataset.deleteLog;
    delBtn.disabled = true;

    if (isAuthenticated()) {
      try {
        const res = await fetch(`/api/v1/garden/logs/${encodeURIComponent(rawId)}`, {
          method: "DELETE",
        });
        if (res.ok) {
          logs = logs.filter((l) => String(l.id) !== String(rawId));
          renderLogs();
          if (statusEl) statusEl.textContent = "Entrée supprimée.";
        } else {
          delBtn.disabled = false;
          if (statusEl) statusEl.textContent = "Impossible de supprimer cette entrée.";
        }
      } catch {
        delBtn.disabled = false;
      }
    } else {
      logs = logs.filter((l) => String(l.id) !== String(rawId));
      saveGardenLogsLocal(logs);
      renderLogs();
      if (statusEl) statusEl.textContent = "Entrée supprimée.";
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      log_date: dateInput?.value || new Date().toISOString().slice(0, 10),
      bed_number: Math.max(0, Math.min(50, Number(bedInput?.value) || 0)),
      action_kind: actionInput?.value || "observation",
      crop_slug: cropInput?.value || "",
      note: (noteInput?.value || "").trim(),
    };
    if (!payload.note && !payload.crop_slug) {
      if (statusEl) statusEl.textContent = "Indiquez au moins une culture ou une observation.";
      return;
    }

    const addBtn = document.getElementById("log-add-btn");
    if (addBtn) addBtn.disabled = true;
    try {
      let saved = false;
      if (isAuthenticated()) {
        const res = await fetch("/api/v1/garden/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.log) logs = [data.log, ...logs];
          saved = true;
          if (statusEl) statusEl.textContent = "✓ Entrée ajoutée et synchronisée.";
        } else {
          if (statusEl) statusEl.textContent = "Erreur lors de l'enregistrement.";
        }
      } else {
        const entry = {
          id: Date.now(),
          ...payload,
          created_at: new Date().toISOString(),
        };
        logs = [entry, ...logs].slice(0, 500);
        saveGardenLogsLocal(logs);
        saved = true;
        if (statusEl) statusEl.textContent = "✓ Entrée ajoutée au journal local.";
      }
      if (saved) {
        if (noteInput) noteInput.value = "";
        renderLogs();
      }
    } catch {
      if (statusEl) statusEl.textContent = "Erreur réseau lors de l'enregistrement.";
    } finally {
      if (addBtn) addBtn.disabled = false;
    }
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.logFilter || "all";
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      renderLogs();
    });
  });

  csvBtn?.addEventListener("click", () => {
    const csv = "\uFEFF" + formatGardenLogsCsv(logs, cropMap);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const day = new Date().toISOString().slice(0, 10);
    const a = document.createElement("a");
    a.href = url;
    a.download = `journal-potager-${day}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (statusEl) statusEl.textContent = "✓ Journal exporté au format CSV.";
  });

  renderLogs();
}

/* ---------- 4. Révision Express Transversale (SRS Persisted!) ---------- */

function initExpressReview() {
  const startBtn = document.getElementById("start-express-review-btn");
  const mount = document.getElementById("express-review-mount");
  const bankEl = document.getElementById("revision-bank");
  const serverProgEl = document.getElementById("server-progress-data");
  if (!startBtn || !mount || !bankEl) return;

  let bank = [];
  try {
    bank = JSON.parse(bankEl.textContent || "[]");
  } catch {
    return;
  }
  const eligible = bank.filter((q) => q.kind === "choice" || q.kind === "boolean");
  if (eligible.length === 0) return;

  let serverProgress = null;
  if (isAuthenticated() && serverProgEl) {
    try {
      serverProgress = JSON.parse(serverProgEl.textContent || "null");
    } catch {}
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getActiveProgressState() {
    if (isAuthenticated() && serverProgress && typeof serverProgress === "object") {
      return {
        readChapters: Array.isArray(serverProgress.read_chapters) ? serverProgress.read_chapters : [],
        quizzes: serverProgress.quizzes && typeof serverProgress.quizzes === "object" ? serverProgress.quizzes : {},
        mastered: Array.isArray(serverProgress.mastered_questions) ? serverProgress.mastered_questions : [],
        srsItems: Array.isArray(serverProgress.srs_items) ? serverProgress.srs_items : [],
      };
    }
    const local = loadLocalProgress();
    return {
      readChapters: local.read_chapters || [],
      quizzes: local.quizzes || {},
      mastered: loadMasteredQuestionsLocal(),
      srsItems: [],
    };
  }

  function pickQuestions() {
    const state = getActiveProgressState();
    const nowIso = new Date().toISOString();
    const srsMap = new Map();
    for (const item of state.srsItems) {
      if (item && item.chapter_slug && item.question_id) {
        srsMap.set(`${item.chapter_slug}::${item.question_id}`, item);
      }
    }

    const masteredFreshSet = new Set();
    const dueSrsKeys = new Set();
    for (const key of state.mastered) {
      const item = srsMap.get(key);
      if (item && item.next_review_at && item.next_review_at <= nowIso) {
        dueSrsKeys.add(key);
      } else {
        masteredFreshSet.add(key);
      }
    }
    for (const [key, item] of srsMap.entries()) {
      if (item.status === "review" || (item.next_review_at && item.next_review_at <= nowIso)) {
        dueSrsKeys.add(key);
      }
    }

    const missedKeys = new Set();
    for (const [slug, q] of Object.entries(state.quizzes || {})) {
      for (const id of q.last_missed_ids || []) {
        const key = `${slug}::${id}`;
        if (!masteredFreshSet.has(key)) missedKeys.add(key);
      }
    }
    const readSet = new Set(state.readChapters);

    const prioritySet = new Set([...missedKeys, ...dueSrsKeys]);
    const missedPool = shuffle(eligible.filter((q) => missedKeys.has(`${q.chapter_slug}::${q.id}`)));
    const duePool = shuffle(
      eligible.filter(
        (q) => !missedKeys.has(`${q.chapter_slug}::${q.id}`) && dueSrsKeys.has(`${q.chapter_slug}::${q.id}`)
      )
    );
    const readPool = shuffle(
      eligible.filter(
        (q) => !prioritySet.has(`${q.chapter_slug}::${q.id}`) && readSet.has(q.chapter_slug)
      )
    );
    const otherPool = shuffle(
      eligible.filter(
        (q) => !prioritySet.has(`${q.chapter_slug}::${q.id}`) && !readSet.has(q.chapter_slug)
      )
    );
    return [...missedPool, ...duePool, ...readPool, ...otherPool].slice(0, 8);
  }

  async function persistSrsAnswer(q, isOk) {
    if (isAuthenticated()) {
      try {
        const res = await fetch("/api/v1/revision/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chapter_slug: q.chapter_slug,
            question_id: q.id,
            correct: isOk,
          }),
        });
        if (res.ok) {
          const body = await res.json().catch(() => ({}));
          if (body && body.progress) {
            serverProgress = body.progress;
          }
        }
      } catch {
        recordRevisionAnswerLocal(q.chapter_slug, q.id, isOk);
      }
    } else {
      recordRevisionAnswerLocal(q.chapter_slug, q.id, isOk);
    }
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
            <p class="lab-kicker">Révision terminée &amp; enregistrée</p>
            <h3>Score : ${score} / ${questions.length} (${pct} %)</h3>
            <p>${
              score === questions.length
                ? "Carton plein ! Vos réflexes agronomiques sont mémorisés et vos erreurs résolues ont été retirées de la liste de révision."
                : "Belle session ! Vos bonnes réponses sont validées en mémorisation espacée. Relancez une série pour ancrer les points restants."
            }</p>
            <div class="lab-actions-row">
              <button type="button" class="btn btn-primary" id="express-restart">Nouvelle série de 8 questions</button>
              <button type="button" class="btn btn-secondary" id="express-close">Fermer &amp; actualiser</button>
            </div>
          </div>`;
        mount.querySelector("#express-restart")?.addEventListener("click", startSession);
        mount.querySelector("#express-close")?.addEventListener("click", () => {
          window.location.reload();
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
      const imgHtml = q.image
        ? `<figure class="quiz-q-figure"><img src="/static/img/${escapeHtml(
            q.image
          )}" alt="Illustration associée à la question" loading="lazy"></figure>`
        : "";

      mount.innerHTML = `
        <div class="express-card">
          <div class="express-head">
            <span class="lab-kicker">Question ${idx + 1} / ${questions.length} · Chapitre ${escapeHtml(
        q.chapter_number
      )}</span>
            <span class="express-score-pill">Score : ${score} / ${idx}</span>
          </div>
          <h3>${escapeHtml(q.prompt)}</h3>
          ${imgHtml}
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
        btn.addEventListener("click", async () => {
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
              isOk ? "✓ Bonne réponse ! (Maîtrise enregistrée)" : "✕ À retenir (programmée en révision) :"
            }</strong> ${escapeHtml(q.explanation)}</p></div>`;
          }
          const nextBtn = mount.querySelector("#express-next");
          if (nextBtn) {
            nextBtn.hidden = false;
            nextBtn.focus({ preventScroll: true });
          }
          await persistSrsAnswer(q, isOk);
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

/* ---------- 5. Offline PWA Course Downloader ---------- */

function initOfflineDownload() {
  const btn = document.getElementById("offline-download-btn");
  const statusEl = document.getElementById("offline-status");
  const urlsEl = document.getElementById("offline-urls-data");
  if (!btn || !urlsEl) return;

  btn.addEventListener("click", async () => {
    if (!("caches" in window)) {
      if (statusEl) statusEl.textContent = "Le stockage hors ligne n'est pas disponible dans ce navigateur.";
      return;
    }
    let urls = [];
    try {
      urls = JSON.parse(urlsEl.textContent || "[]");
    } catch {
      return;
    }
    if (!Array.isArray(urls) || urls.length === 0) return;

    btn.disabled = true;
    let okCount = 0;
    try {
      const keys = await caches.keys();
      const targetName = keys.find((k) => k.startsWith("maraichage-")) || "maraichage-offline-v1";
      const cache = await caches.open(targetName);
      for (let i = 0; i < urls.length; i++) {
        const u = urls[i];
        try {
          const resp = await fetch(u, { credentials: "same-origin" });
          if (resp.ok) {
            await cache.put(u, resp.clone());
            okCount += 1;
          }
        } catch {}
        if (statusEl) {
          statusEl.textContent = `Téléchargement hors ligne : ${i + 1} / ${urls.length} ressources…`;
        }
      }
      if (statusEl) {
        statusEl.textContent = `✓ ${okCount} ressource${okCount > 1 ? "s" : ""} (pages et ateliers) enregistrée${okCount > 1 ? "s" : ""} sur cet appareil pour le mode hors ligne au jardin !`;
      }
    } catch {
      if (statusEl) statusEl.textContent = "Impossible d'enregistrer le cache hors ligne.";
    } finally {
      btn.disabled = false;
    }
  });
}

/* ---------- 6. Carnet JSON Export / Import (Fixed /api/v1/progress + Logs!) ---------- */

function initCarnetBackup() {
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
      let progress = {
        ...loadLocalProgress(),
        mastered_questions: loadMasteredQuestionsLocal(),
      };
      let gardenProfile = loadGardenProfileLocal();
      let gardenLogs = loadGardenLogsLocal();

      if (isAuthenticated()) {
        try {
          const [progRes, gpRes, logsRes] = await Promise.all([
            fetch("/api/v1/progress"),
            fetch("/api/v1/garden/profile"),
            fetch("/api/v1/garden/logs"),
          ]);
          if (progRes.ok) {
            const pData = await progRes.json();
            if (pData && pData.progress) progress = pData.progress;
          }
          if (gpRes.ok) {
            const gData = await gpRes.json();
            if (gData && gData.profile) gardenProfile = gData.profile;
          }
          if (logsRes.ok) {
            const lData = await logsRes.json();
            if (lData && Array.isArray(lData.logs)) gardenLogs = lData.logs;
          }
        } catch {
          // Fallback to local data if offline.
        }
      }

      const payload = {
        version: 4,
        app: "atelier-du-sol-vivant",
        exported_at: new Date().toISOString(),
        progress,
        garden_profile: gardenProfile,
        garden_logs: gardenLogs,
        plot_plan: loadJsonLocal("maraichage_plot_plan_v1", null),
        seedbank: loadJsonLocal(SEEDBANK_KEY, []),
        orchard: loadJsonLocal(ORCHARD_KEY, []),
        autonomy_project: loadJsonLocal(AUTONOMY_KEY, null),
        flashcards_mastered: loadJsonLocal(FLASHCARD_MASTERED_KEY, []),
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
      setStatus("✓ Sauvegarde JSON complète téléchargée (progression, SRS, profil, plan 4 ans, journal, grainothèque, verger & flashcards).");
    } catch {
      setStatus("Impossible de générer la sauvegarde JSON.");
    } finally {
      exportBtn.disabled = false;
    }
  });

  importInput.addEventListener("change", async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setStatus("Fichier trop volumineux (maximum 1 Mo).");
      importInput.value = "";
      return;
    }

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (
        !data ||
        typeof data !== "object" ||
        (!data.progress && !data.garden_profile && !Array.isArray(data.garden_logs) && !Array.isArray(data.seedbank) && !Array.isArray(data.orchard) && !Array.isArray(data.plot_plan) && !Array.isArray(data.flashcards_mastered))
      ) {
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
        const missionSet = new Set(cur.completed_missions || []);
        if (Array.isArray(data.progress.completed_missions)) {
          for (const slug of data.progress.completed_missions) {
            if (typeof slug === "string" && slug.length > 0 && slug.length < 120) missionSet.add(slug);
          }
        }
        if (Array.isArray(data.progress.mastered_questions)) {
          const masteredSet = new Set(loadMasteredQuestionsLocal());
          for (const k of data.progress.mastered_questions) {
            if (typeof k === "string" && k.includes("::") && k.length < 200) masteredSet.add(k);
          }
          saveMasteredQuestionsLocal(Array.from(masteredSet));
        }
        saveLocalProgress({
          read_chapters: Array.from(readSet),
          completed_exercises: Array.from(exSet),
          completed_missions: Array.from(missionSet),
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

      if (Array.isArray(data.garden_logs) && data.garden_logs.length > 0) {
        if (isAuthenticated()) {
          const seen = new Set();
          try {
            const existingRes = await fetch("/api/v1/garden/logs");
            if (existingRes.ok) {
              const existingData = await existingRes.json();
              const existing = Array.isArray(existingData) ? existingData : existingData?.logs;
              if (Array.isArray(existing)) {
                for (const l of existing) {
                  seen.add(
                    `${l.log_date || ""}|${Number(l.bed_number) || 0}|${l.crop_slug || ""}|${l.action_kind || ""}|${l.note || ""}`
                  );
                }
              }
            }
          } catch {}
          for (const item of data.garden_logs.slice(0, 500)) {
            if (!item || typeof item !== "object") continue;
            const payload = {
              log_date: typeof item.log_date === "string" ? item.log_date.slice(0, 32) : "",
              bed_number: Math.max(0, Math.min(50, Math.round(Number(item.bed_number) || 0))),
              crop_slug: typeof item.crop_slug === "string" ? item.crop_slug.slice(0, 64) : "",
              action_kind: typeof item.action_kind === "string" ? item.action_kind.slice(0, 32) : "observation",
              note: typeof item.note === "string" ? item.note.slice(0, 2000) : "",
            };
            const sig = `${payload.log_date}|${payload.bed_number}|${payload.crop_slug}|${payload.action_kind}|${payload.note}`;
            if (seen.has(sig)) continue;
            seen.add(sig);
            try {
              await fetch("/api/v1/garden/logs", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
            } catch {}
          }
        } else {
          const curLogs = loadGardenLogsLocal();
          const seen = new Set(
            curLogs.map(
              (l) =>
                `${l.log_date || ""}|${l.bed_number || 0}|${l.crop_slug || ""}|${l.action_kind || ""}|${l.note || ""}`
            )
          );
          const cleanIncoming = [];
          for (const item of data.garden_logs.slice(0, 500)) {
            if (!item || typeof item !== "object") continue;
            const entry = {
              id:
                typeof item.id === "number" || typeof item.id === "string"
                  ? item.id
                  : `imp-${Date.now()}-${cleanIncoming.length}`,
              log_date: typeof item.log_date === "string" ? item.log_date.slice(0, 32) : "",
              bed_number: Math.max(0, Math.min(50, Math.round(Number(item.bed_number) || 0))),
              crop_slug: typeof item.crop_slug === "string" ? item.crop_slug.slice(0, 64) : "",
              action_kind: typeof item.action_kind === "string" ? item.action_kind.slice(0, 32) : "observation",
              note: typeof item.note === "string" ? item.note.slice(0, 500) : "",
            };
            const sig = `${entry.log_date}|${entry.bed_number}|${entry.crop_slug}|${entry.action_kind}|${entry.note}`;
            if (!seen.has(sig)) {
              seen.add(sig);
              cleanIncoming.push(entry);
            }
          }
          saveGardenLogsLocal([...cleanIncoming, ...curLogs].slice(0, 500));
        }
      }

      if (Array.isArray(data.plot_plan) && data.plot_plan.length > 0 && Array.isArray(data.plot_plan[0])) {
        saveJsonLocal("maraichage_plot_plan_v1", data.plot_plan.slice(0, 12));
      }
      if (Array.isArray(data.seedbank)) {
        saveJsonLocal(SEEDBANK_KEY, data.seedbank.slice(0, 300));
      }
      if (Array.isArray(data.orchard)) {
        saveJsonLocal(ORCHARD_KEY, data.orchard.slice(0, 200));
      }
      if (data.autonomy_project && typeof data.autonomy_project === "object") {
        saveJsonLocal(AUTONOMY_KEY, data.autonomy_project);
      }
      if (Array.isArray(data.flashcards_mastered)) {
        const fcSet = new Set(loadJsonLocal(FLASHCARD_MASTERED_KEY, []));
        for (const id of data.flashcards_mastered) {
          if (typeof id === "string" && id.length > 0 && id.length < 160) fcSet.add(id);
        }
        saveJsonLocal(FLASHCARD_MASTERED_KEY, Array.from(fcSet));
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

/* ---------- 7. Completion Certificate ---------- */

function initCompletionCertificate() {
  const cert = document.getElementById("course-certificate");
  const readCountEl = document.getElementById("dash-read-count");
  const printCertBtn = document.getElementById("print-certificate-btn");
  if (!cert || !readCountEl) return;

  const check = () => {
    const m = (readCountEl.textContent || "").match(/(\d+)\s*\/\s*(\d+)/);
    if (m && Number(m[2]) > 0 && Number(m[1]) >= Number(m[2])) {
      cert.hidden = false;
    }
  };
  printCertBtn?.addEventListener("click", () => window.print());
  setTimeout(check, 50);
  check();
}

/* ---------- 8. Interactive 4-Year Visual Plot Planner ---------- */

function initPlotPlanner() {
  const tbody = document.getElementById("plot-planner-body");
  const scoreEl = document.getElementById("plot-score-pill");
  const warnEl = document.getElementById("plot-warnings");
  const legendEl = document.getElementById("plot-legend");
  const autoBtn = document.getElementById("plot-autofill-btn");
  const addBtn = document.getElementById("plot-add-bed-btn");
  const remBtn = document.getElementById("plot-rem-bed-btn");
  const profileBedsInput = document.getElementById("gp-beds");
  if (!tbody || !scoreEl || !warnEl) return;

  const STORAGE_KEY = "maraichage_plot_plan_v1";
  const groupMap = Object.fromEntries(ROTATION_GROUPS.map((g) => [g.id, g]));

  if (legendEl) {
    legendEl.innerHTML = ROTATION_GROUPS.map(
      (g) => `<span class="plot-legend-item" title="${escapeHtml(g.examples)}"><span class="plot-dot" style="background:${g.color}"></span>${escapeHtml(g.short)}</span>`
    ).join("");
  }

  function loadGrid() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (Array.isArray(parsed) && parsed.length > 0 && Array.isArray(parsed[0])) {
        return parsed;
      }
    } catch {}
    const initialBeds = Math.max(2, Math.min(12, Number(profileBedsInput?.value) || 4));
    return buildDefaultRotationGrid(initialBeds);
  }

  function saveGrid(grid) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(grid));
    } catch {}
  }

  let grid = loadGrid();

  function render() {
    const analysis = analyzeRotationPlan(grid);
    const conflictSet = new Set(analysis.warnings.map((w) => `${w.bed}-${w.year}`));

    scoreEl.textContent = analysis.ok
      ? `✓ Rotation optimale (${analysis.scorePct} %)`
      : `⚠ ${analysis.warnings.length} point${analysis.warnings.length > 1 ? "s" : ""} à ajuster (${analysis.scorePct} %)`;
    scoreEl.classList.toggle("is-warn", !analysis.ok);

    tbody.innerHTML = grid
      .map((years, bedIdx) => {
        const bedNum = bedIdx + 1;
        const cells = years
          .map((groupId, yIdx) => {
            const grp = groupMap[groupId] || ROTATION_GROUPS[0];
            const hasConflict = conflictSet.has(`${bedNum}-${yIdx + 1}`);
            return `
              <td>
                <select
                  class="plot-cell-select ${hasConflict ? "has-conflict" : ""}"
                  style="--cell-accent:${grp.color}"
                  data-plot-bed="${bedIdx}"
                  data-plot-year="${yIdx}"
                  aria-label="Planche ${bedNum}, Année ${yIdx + 1}"
                >
                  ${ROTATION_GROUPS.map(
                    (g) =>
                      `<option value="${g.id}" ${g.id === groupId ? "selected" : ""}>${escapeHtml(g.short)}</option>`
                  ).join("")}
                </select>
              </td>`;
          })
          .join("");
        return `<tr><td class="plot-bed-label">Planche ${bedNum}</td>${cells}</tr>`;
      })
      .join("");

    if (analysis.warnings.length === 0) {
      warnEl.innerHTML = `<p class="plot-warning-item is-ok">✓ Aucune répétition ni retour trop rapide d'une même famille sensible : votre assolement sur 4 ans est équilibré !</p>`;
    } else {
      warnEl.innerHTML = analysis.warnings
        .map(
          (w) =>
            `<p class="plot-warning-item is-${w.severity}">⚠ ${escapeHtml(w.message)}</p>`
        )
        .join("");
    }

    tbody.querySelectorAll(".plot-cell-select").forEach((sel) => {
      sel.addEventListener("change", () => {
        const b = Number(sel.dataset.plotBed);
        const y = Number(sel.dataset.plotYear);
        if (grid[b]) {
          grid[b][y] = sel.value;
          saveGrid(grid);
          render();
        }
      });
    });

    if (remBtn) remBtn.disabled = grid.length <= 1;
    if (addBtn) addBtn.disabled = grid.length >= 20;
  }

  autoBtn?.addEventListener("click", () => {
    grid = buildDefaultRotationGrid(grid.length);
    saveGrid(grid);
    render();
  });

  addBtn?.addEventListener("click", () => {
    if (grid.length >= 20) return;
    const b = grid.length;
    grid.push([0, 1, 2, 3].map((y) => DEFAULT_ROTATION_CYCLE[(b + y) % 4]));
    saveGrid(grid);
    render();
  });

  remBtn?.addEventListener("click", () => {
    if (grid.length <= 1) return;
    grid.pop();
    saveGrid(grid);
    render();
  });

  render();
}

/* ---------- 9. Shared LocalStorage Helpers + CSV Export ---------- */

const SEEDBANK_KEY = "maraichage_seedbank_v1";
const ORCHARD_KEY = "maraichage_orchard_v1";
const AUTONOMY_KEY = "maraichage_autonomy_v1";
const FLASHCARD_MASTERED_KEY = "maraichage_flashcards_mastered_v1";

function loadJsonLocal(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "null");
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}

function saveJsonLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function downloadCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(";"), ...rows.map((r) => r.map(esc).join(";"))];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- 10. Ma Grainothèque Personnelle ---------- */

const SEED_LONGEVITY = {
  tomate: { label: "Tomate", years: 5 },
  courge: { label: "Courge / Courgette", years: 5 },
  chou: { label: "Chou / Radis / Navet", years: 4 },
  haricot: { label: "Haricot / Pois / Fève", years: 4 },
  laitue: { label: "Laitue / Mâche / Épinard", years: 3 },
  carotte: { label: "Carotte / Persil / Céleri", years: 3 },
  oignon: { label: "Oignon / Poireau", years: 2 },
  panais: { label: "Panais", years: 1 },
  aromatique: { label: "Aromatique / Fleur", years: 2 },
  autre: { label: "Autre espèce", years: 3 },
};

function initSeedBank() {
  const form = document.getElementById("seedbank-form");
  const listEl = document.getElementById("seedbank-list");
  const summaryEl = document.getElementById("sb-summary");
  const exportBtn = document.getElementById("export-seedbank-csv-btn");
  if (!form || !listEl) return;

  const currentYear = new Date().getFullYear();
  const sbYearInit = document.getElementById("sb-year");
  if (sbYearInit) sbYearInit.value = String(currentYear);
  let filter = "all";
  let items = loadJsonLocal(SEEDBANK_KEY, []);
  if (!Array.isArray(items)) items = [];

  function evaluateLot(lot) {
    const info = SEED_LONGEVITY[lot.species] || SEED_LONGEVITY.autre;
    const age = Math.max(0, currentYear - (Number(lot.year) || currentYear));
    const germ = lot.germ !== "" && lot.germ !== null && lot.germ !== undefined ? Number(lot.germ) : null;
    if ((germ !== null && germ < 50) || age > info.years) {
      return { status: "expired", badge: "✗ À renouveler / tester", cls: "tag-warn" };
    }
    if ((germ !== null && germ < 75) || age >= info.years) {
      return { status: "test", badge: "⚠ Test essuie-tout conseillé", cls: "tag-warn" };
    }
    return { status: "ok", badge: `✓ Viable (~${Math.max(1, info.years - age)} an${info.years - age > 1 ? "s" : ""})`, cls: "tag-ok" };
  }

  function render() {
    const alertsCount = items.filter((l) => evaluateLot(l).status !== "ok").length;
    if (summaryEl) {
      summaryEl.textContent = `${items.length} lot${items.length > 1 ? "s" : ""} en grainothèque · ${alertsCount} à tester ou renouveler`;
    }
    const visible = items.filter((l) => filter === "all" || evaluateLot(l).status !== "ok");
    if (visible.length === 0) {
      listEl.innerHTML = `<p class="empty-state">${
        items.length === 0
          ? "Votre grainothèque est vide. Ajoutez vos sachets et graines maison ci-dessus pour suivre leur durée germinative."
          : "Aucun lot en alerte : toutes vos semences sont dans leur fenêtre de viabilité !"
      }</p>`;
      return;
    }
    listEl.innerHTML = visible
      .map((lot) => {
        const info = SEED_LONGEVITY[lot.species] || SEED_LONGEVITY.autre;
        const ev = evaluateLot(lot);
        const germTxt = lot.germ !== "" && lot.germ !== null && lot.germ !== undefined ? ` · Germination : ${lot.germ} %` : "";
        return `
          <article class="log-entry-row">
            <div>
              <span class="tag ${ev.cls}">${escapeHtml(ev.badge)}</span>
              <strong>${escapeHtml(info.label)} — ${escapeHtml(lot.variety)}</strong>
              <span class="dash-mod-sub">Récolte/achat ${escapeHtml(lot.year)}${escapeHtml(germTxt)}${lot.notes ? ` · ${escapeHtml(lot.notes)}` : ""}</span>
            </div>
            <button type="button" class="btn-link no-print" data-sb-del="${escapeHtml(lot.id)}">Supprimer</button>
          </article>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-sb-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        items = items.filter((x) => String(x.id) !== String(btn.dataset.sbDel));
        saveJsonLocal(SEEDBANK_KEY, items);
        render();
      });
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const species = document.getElementById("sb-species")?.value || "autre";
    const variety = (document.getElementById("sb-variety")?.value || "").trim();
    const year = Number(document.getElementById("sb-year")?.value) || currentYear;
    const germRaw = (document.getElementById("sb-germ")?.value || "").trim();
    const notes = (document.getElementById("sb-notes")?.value || "").trim();
    if (!variety) return;
    items.unshift({
      id: `sb-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      species,
      variety,
      year,
      germ: germRaw === "" ? "" : Math.max(0, Math.min(100, Number(germRaw) || 0)),
      notes,
    });
    saveJsonLocal(SEEDBANK_KEY, items.slice(0, 300));
    form.reset();
    const yEl = document.getElementById("sb-year");
    if (yEl) yEl.value = String(currentYear);
    render();
  });

  document.querySelectorAll("[data-sb-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      filter = btn.dataset.sbFilter || "all";
      document.querySelectorAll("[data-sb-filter]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      render();
    });
  });

  exportBtn?.addEventListener("click", () => {
    downloadCsv(
      `grainotheque-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Espece", "Variete", "Annee", "Germination_pct", "Statut", "Notes"],
      items.map((l) => [
        (SEED_LONGEVITY[l.species] || SEED_LONGEVITY.autre).label,
        l.variety,
        l.year,
        l.germ,
        evaluateLot(l).badge,
        l.notes,
      ])
    );
  });

  render();
}

/* ---------- 11. Mon Carnet de Verger ---------- */

function initOrchardLog() {
  const form = document.getElementById("orchard-form");
  const listEl = document.getElementById("orchard-list");
  const summaryEl = document.getElementById("or-summary");
  const exportBtn = document.getElementById("export-orchard-csv-btn");
  if (!form || !listEl) return;

  const currentYear = new Date().getFullYear();
  const orYearInit = document.getElementById("or-year");
  if (orYearInit) orYearInit.value = String(currentYear);
  let trees = loadJsonLocal(ORCHARD_KEY, []);
  if (!Array.isArray(trees)) trees = [];

  function render() {
    if (summaryEl) {
      const m = new Date().getMonth() + 1;
      const tip =
        m <= 2 || m === 12
          ? "Saison hivernale : taille pépins hors gel, prélèvement de greffons dormants et pralinage des plantations racines nues."
          : m <= 4
            ? "Printemps : greffes ligneuses (fente/couronne/anglaise), taille tardive vigne et surveillance gelées radiatives."
            : m <= 8
              ? "Été : éclaircissage des fruits, taille en vert des noyaux, greffe en écusson (juillet–août) et arrosage jeunes arbres."
              : "Automne : récoltes de garde, récolte olives/safran, retrait des fruits momifiés et plantations Sainte-Catherine.";
      summaryEl.textContent = `${trees.length} sujet${trees.length > 1 ? "s" : ""} enregistré${trees.length > 1 ? "s" : ""} · Repère du mois : ${tip}`;
    }

    if (trees.length === 0) {
      listEl.innerHTML = `<p class="empty-state">Aucun arbre ou cep enregistré. Notez vos variétés et porte-greffes ci-dessus dès la plantation pour ne jamais les perdre.</p>`;
      return;
    }

    listEl.innerHTML = trees
      .map((t) => {
        const age = Math.max(0, currentYear - (Number(t.year) || currentYear));
        return `
          <article class="log-entry-row">
            <div>
              <span class="tag tag-ok">${escapeHtml(t.species)}</span>
              <strong>${escapeHtml(t.variety)}</strong>
              <span class="dash-mod-sub">Porte-greffe : ${escapeHtml(t.rootstock || "non précisé")} · Planté en ${escapeHtml(t.year)} (${age} an${age > 1 ? "s" : ""})${t.notes ? ` · ${escapeHtml(t.notes)}` : ""}</span>
            </div>
            <button type="button" class="btn-link no-print" data-or-del="${escapeHtml(t.id)}">Supprimer</button>
          </article>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-or-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        trees = trees.filter((x) => String(x.id) !== String(btn.dataset.orDel));
        saveJsonLocal(ORCHARD_KEY, trees);
        render();
      });
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const species = document.getElementById("or-species")?.value || "Pommier";
    const variety = (document.getElementById("or-variety")?.value || "").trim();
    const rootstock = (document.getElementById("or-rootstock")?.value || "").trim();
    const year = Number(document.getElementById("or-year")?.value) || currentYear;
    const notes = (document.getElementById("or-notes")?.value || "").trim();
    if (!variety) return;
    trees.unshift({
      id: `or-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      species,
      variety,
      rootstock,
      year,
      notes,
    });
    saveJsonLocal(ORCHARD_KEY, trees.slice(0, 200));
    form.reset();
    const yEl = document.getElementById("or-year");
    if (yEl) yEl.value = String(currentYear);
    render();
  });

  exportBtn?.addEventListener("click", () => {
    downloadCsv(
      `carnet-verger-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Espece", "Variete", "Porte_greffe", "Annee_plantation", "Notes"],
      trees.map((t) => [t.species, t.variety, t.rootstock, t.year, t.notes])
    );
  });

  render();
}

/* ---------- 12. Tableau de bord « Mon Projet d'Autonomie » ---------- */

function initAutonomyDashboard() {
  const out = document.getElementById("autonomy-output");
  const peopleEl = document.getElementById("au-people");
  const vegEl = document.getElementById("au-veg-m2");
  const treesEl = document.getElementById("au-trees");
  const waterEl = document.getElementById("au-water-l");
  const woodEl = document.getElementById("au-wood");
  const pantryEl = document.getElementById("au-pantry");
  if (!out || !peopleEl) return;

  const saved = loadJsonLocal(AUTONOMY_KEY, null);
  if (saved && typeof saved === "object") {
    if (saved.people) peopleEl.value = String(saved.people);
    if (saved.vegM2 !== undefined) vegEl.value = String(saved.vegM2);
    if (saved.trees !== undefined) treesEl.value = String(saved.trees);
    if (saved.waterL !== undefined) waterEl.value = String(saved.waterL);
    if (saved.energyPct !== undefined) woodEl.value = String(saved.energyPct);
    if (saved.pantryWeeks !== undefined) pantryEl.value = String(saved.pantryWeeks);
  }

  function render() {
    const people = Math.max(1, Number(peopleEl.value) || 2);
    const vegM2 = Math.max(0, Number(vegEl.value) || 0);
    const trees = Math.max(0, Number(treesEl.value) || 0);
    const waterL = Math.max(0, Number(waterEl.value) || 0);
    const energyPct = Math.max(0, Math.min(100, Number(woodEl.value) || 0));
    const pantryWeeks = Math.max(0, Number(pantryEl.value) || 0);

    saveJsonLocal(AUTONOMY_KEY, { people, vegM2, trees, waterL, energyPct, pantryWeeks });

    // Realistic agronomic benchmarks (Ch. 17.1 & 32.2):
    // ~50 m² net/person covers ~100% fresh vegetables; ~4 mature fruit trees/person covers fresh/stored fruit;
    // ~60 L/m² rainfall buffer for summer watering; ~12 weeks pantry = strong seasonal buffer.
    const vegPct = Math.min(100, Math.round((vegM2 / (people * 50)) * 100));
    const fruitPct = Math.min(100, Math.round((trees / (people * 4)) * 100));
    const targetWater = Math.max(1000, vegM2 * 60);
    const waterPct = Math.min(100, Math.round((waterL / targetWater) * 100));
    const pantryPct = Math.min(100, Math.round((pantryWeeks / 12) * 100));
    const globalPct = Math.round(vegPct * 0.28 + fruitPct * 0.17 + waterPct * 0.2 + energyPct * 0.18 + pantryPct * 0.17);

    const actions = [];
    if (waterPct < 60) {
      actions.push({
        label: `Augmenter le stockage d'eau de pluie vers ${fmtFr(targetWater, 0)} L + paillage 10 cm`,
        href: "/cours/autonomie-eau-biodiversite",
        ch: "Ch. 10.3 & 26.4",
      });
    }
    if (vegPct < 60) {
      actions.push({
        label: `Étendre ou intensifier vers ~${people * 50} m² nets (cultures d'hiver sous tunnel + garde)`,
        href: "/cours/maraichage-hiver-persephone",
        ch: "Ch. 14.1 & 17.1",
      });
    }
    if (pantryPct < 50) {
      actions.push({
        label: "Sécuriser 6 à 12 semaines de réserves sèches/lactofermentées + nutrition hivernale",
        href: "/cours/nutrition-hivernale-antinutriments-nixtamalisation",
        ch: "Ch. 10.4 & 17.5",
      });
    }
    if (fruitPct < 50) {
      actions.push({
        label: "Planter dès cet automne des fruitiers résistants & petits fruits adaptés au climat 2050",
        href: "/cours/adaptation-changement-climatique-invasives",
        ch: "Ch. 10.5 & 16.1",
      });
    }
    if (energyPct < 45) {
      actions.push({
        label: "Consolider sobriété thermique, bois sec (< 20 %), DTU 24.1 et secours LiFePO₄",
        href: "/cours/securite-incendie-ramonage-old-inondations",
        ch: "Ch. 26.2 & 31.5",
      });
    }

    out.innerHTML = `
      <div class="calc-kpi-grid">
        <div class="calc-kpi"><span class="calc-kpi-label">Légumes frais</span><strong>${vegPct} %</strong></div>
        <div class="calc-kpi"><span class="calc-kpi-label">Fruits &amp; verger</span><strong>${fruitPct} %</strong></div>
        <div class="calc-kpi"><span class="calc-kpi-label">Eau d'arrosage</span><strong>${waterPct} %</strong></div>
        <div class="calc-kpi"><span class="calc-kpi-label">Chaleur / Énergie</span><strong>${energyPct} %</strong></div>
        <div class="calc-kpi"><span class="calc-kpi-label">Cellier (${pantryWeeks} sem.)</span><strong>${pantryPct} %</strong></div>
        <div class="calc-kpi"><span class="calc-kpi-label">Indice global réaliste</span><strong>${globalPct} %</strong></div>
      </div>
      <div class="lab-diagnosis ${globalPct >= 65 ? "is-ok" : "is-warn"}" style="margin-top:.8rem;">
        <p style="margin:0 0 .4rem;"><strong>Priorités les plus rentables pour votre lieu (${people} pers.) :</strong></p>
        ${
          actions.length > 0
            ? `<ul style="margin:0;padding-left:1.2rem;">${actions
                .slice(0, 3)
                .map((a) => `<li>${escapeHtml(a.label)} — <a href="${a.href}">${escapeHtml(a.ch)} →</a></li>`)
                .join("")}</ul>`
            : `<p style="margin:0;">Équilibre remarquable sur tous les piliers ! Pensez à la mutualisation d'outils et à l'entraide de voisinage (<a href="/cours/vie-collective-ecolieux-gouvernance-partage">Ch. 32.3 →</a>).</p>`
        }
      </div>
    `;
  }

  [peopleEl, vegEl, treesEl, waterEl, woodEl, pantryEl].forEach((el) => el?.addEventListener("input", render));
  render();
}

/* ---------- 13. Mode Flashcards d'Identification Visuelle ---------- */

function initVisualFlashcards() {
  const mount = document.getElementById("flashcards-mount");
  if (!mount) return;

  const parseEl = (id) => {
    try {
      const parsed = JSON.parse(document.getElementById(id)?.textContent || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const cards = [];
  for (const c of parseEl("dashboard-crops-data")) {
    if (!c.image_url) continue;
    cards.push({
      id: `crop:${c.slug}`,
      deck: "crops",
      toxic: false,
      badge: `Légume · ${c.family}`,
      hint: `Mode : ${c.mode}`,
      title: c.name,
      sub: `${c.family} · Espacement ${c.spacing}`,
      detail: c.key_gesture,
      warning: c.main_issue,
      image: c.image_url,
      url: `/legumes#legume-${c.slug}`,
    });
  }
  for (const f of parseEl("dashboard-fruits-data")) {
    if (!f.image_url) continue;
    cards.push({
      id: `fruit:${f.slug}`,
      deck: "fruits",
      toxic: false,
      badge: `Fruit · ${f.category_label}`,
      hint: `Rusticité : ${f.hardiness_label} · ${f.pollination_label}`,
      title: f.name,
      sub: `${f.latin_name} · ${f.family}`,
      detail: f.key_gesture,
      warning: f.main_issue,
      image: f.image_url,
      url: `/fruits#fruit-${f.slug}`,
    });
  }
  for (const a of parseEl("dashboard-animals-data")) {
    if (!a.image_url) continue;
    cards.push({
      id: `animal:${a.slug}`,
      deck: "animals",
      toxic: false,
      badge: `Animal · ${a.category_label}`,
      hint: `Échelle : ${a.scale_label}`,
      title: a.name,
      sub: `${a.latin_name}`,
      detail: a.role_summary,
      warning: a.vigilance,
      image: a.image_url,
      url: `/animaux#animal-${a.slug}`,
    });
  }
  for (const w of parseEl("dashboard-wild-plants-data")) {
    if (!w.image_url) continue;
    const isTox = w.edibility === "toxique" || w.category === "toxiques-et-invasives";
    cards.push({
      id: `wild:${w.slug}`,
      deck: "wild",
      toxic: isTox,
      badge: isTox ? "☠ Plante toxique / invasive" : `Plante sauvage · ${w.category_label}`,
      hint: `Milieu : ${w.habitat}`,
      title: w.name,
      sub: `${w.latin_name} · ${w.edibility_label}`,
      detail: w.identification,
      warning: w.safety_warning,
      image: w.image_url,
      url: `/plantes-sauvages#sauvage-${w.slug}`,
    });
  }
  for (const m of parseEl("dashboard-mushrooms-data")) {
    if (!m.image_url) continue;
    const isTox = m.edibility === "toxique-mortel" || m.category === "toxiques-mortels";
    cards.push({
      id: `mush:${m.slug}`,
      deck: "mushrooms",
      toxic: isTox,
      badge: isTox ? "☠ Champignon toxique / mortel" : `Champignon · ${m.category_label}`,
      hint: `Sous le chapeau : ${m.hymenium_label} · Sporée : ${m.spore_color}`,
      title: m.name,
      sub: `${m.latin_name} · ${m.edibility_label}`,
      detail: m.identification,
      warning: m.safety_warning,
      image: m.image_url,
      url: `/champignons#champignon-${m.slug}`,
    });
  }
  for (const t of parseEl("dashboard-trees-data")) {
    if (!t.image_url) continue;
    const isTox = t.category === "vigilance-toxique" || t.durability_class === "toxique-invasive";
    cards.push({
      id: `tree:${t.slug}`,
      deck: "trees",
      toxic: isTox,
      badge: isTox ? "⚠ Essence toxique / invasive" : `Arbre · ${t.category_label}`,
      hint: `${t.durability_label} · ${t.pci_label}`,
      title: t.name,
      sub: `${t.latin_name} · ${t.family}`,
      detail: t.identification,
      warning: t.safety_warning,
      image: t.image_url,
      url: `/arbres#arbre-${t.slug}`,
    });
  }
  for (const d of parseEl("dashboard-diagnostics-data")) {
    if (!d.image_url) continue;
    cards.push({
      id: `diag:${d.id}`,
      deck: "diagnostics",
      toxic: false,
      badge: `SOS Diagnostic · ${d.kind_label}`,
      hint: `Symptôme : ${d.symptom}`,
      title: d.diagnosis,
      sub: d.kind_label,
      detail: d.action_now,
      warning: d.prevention,
      image: d.image_url,
      url: `/diagnostic#cas-${d.id}`,
    });
  }

  if (cards.length === 0) return;

  let mastered = new Set(loadJsonLocal(FLASHCARD_MASTERED_KEY, []));
  let activeDeck = "toxic";
  let revealed = false;
  let current = null;

  const DECKS = [
    { id: "toxic", label: `☠ Toxiques & Mortels (${cards.filter((c) => c.toxic).length})` },
    { id: "mushrooms", label: `Champignons (${cards.filter((c) => c.deck === "mushrooms").length})` },
    { id: "wild", label: `Plantes sauvages (${cards.filter((c) => c.deck === "wild").length})` },
    { id: "trees", label: `Arbres & Haies (${cards.filter((c) => c.deck === "trees").length})` },
    { id: "diagnostics", label: `SOS Diagnostics (${cards.filter((c) => c.deck === "diagnostics").length})` },
    { id: "crops", label: `Légumes (${cards.filter((c) => c.deck === "crops").length})` },
    { id: "fruits", label: `Fruits (${cards.filter((c) => c.deck === "fruits").length})` },
    { id: "animals", label: `Animaux (${cards.filter((c) => c.deck === "animals").length})` },
    { id: "all", label: `Toutes (${cards.length})` },
  ];

  function poolForDeck(deckId) {
    if (deckId === "all") return cards;
    if (deckId === "toxic") return cards.filter((c) => c.toxic);
    return cards.filter((c) => c.deck === deckId);
  }

  function pickNext() {
    const pool = poolForDeck(activeDeck);
    if (pool.length === 0) {
      current = null;
      return;
    }
    const unmastered = pool.filter((c) => !mastered.has(c.id) && (!current || c.id !== current.id));
    const source = unmastered.length > 0 ? unmastered : pool.filter((c) => !current || c.id !== current.id);
    const list = source.length > 0 ? source : pool;
    current = list[Math.floor(Math.random() * list.length)];
    revealed = false;
  }

  function render() {
    const pool = poolForDeck(activeDeck);
    const masteredInPool = pool.filter((c) => mastered.has(c.id)).length;
    if (!current || !pool.some((c) => c.id === current.id)) {
      pickNext();
    }

    mount.innerHTML = `
      <div class="choice-pills" role="group" aria-label="Choisir une famille de flashcards" style="margin-bottom:.85rem;">
        ${DECKS.map(
          (d) =>
            `<button type="button" class="pill-btn ${d.id === activeDeck ? "is-active" : ""}" data-fc-deck="${d.id}" aria-pressed="${d.id === activeDeck ? "true" : "false"}">${escapeHtml(d.label)}</button>`
        ).join("")}
      </div>
      <p class="plan-saved-note" style="margin:0 0 .85rem;">
        Maîtrisées dans ce paquet : <strong>${masteredInPool} / ${pool.length}</strong>
        ${masteredInPool > 0 ? ` · <button type="button" class="btn-link" id="fc-reset-deck">Réinitialiser ce paquet</button>` : ""}
      </p>
      ${
        current
          ? `<div class="flashcard-stage ${current.toxic && revealed ? "is-toxic-reveal" : ""}">
               <div class="flashcard-media">
                 <img src="${escapeHtml(current.image)}" alt="Planche d'identification à reconnaître" loading="lazy">
               </div>
               <div class="flashcard-body">
                 <span class="tag ${current.toxic && revealed ? "tag-warn" : "tag-muted"}">${escapeHtml(revealed ? current.badge : "Quelle espèce ou quel diagnostic ?")}</span>
                 <p class="flashcard-hint"><strong>Indice terrain :</strong> ${escapeHtml(current.hint)}</p>
                 ${
                   !revealed
                     ? `<div class="lab-actions-row">
                          <button type="button" class="btn btn-primary" id="fc-reveal-btn">Révéler la réponse</button>
                          <button type="button" class="btn btn-secondary" id="fc-skip-btn">Autre planche →</button>
                        </div>`
                     : `<div class="flashcard-answer">
                          <h3 style="margin:.4rem 0 .2rem;">${escapeHtml(current.title)}</h3>
                          <p class="animal-latin" style="margin:0 0 .5rem;"><em>${escapeHtml(current.sub)}</em></p>
                          <p style="margin:0 0 .45rem;"><strong>Critère / geste clé :</strong> ${escapeHtml(current.detail)}</p>
                          ${current.warning ? `<p style="margin:0 0 .7rem;font-size:.9rem;color:var(--ink-soft);"><strong>Vigilance :</strong> ${escapeHtml(current.warning)}</p>` : ""}
                          <div class="lab-actions-row">
                            <button type="button" class="btn btn-primary" id="fc-ok-btn">✓ Je reconnais sans hésiter</button>
                            <button type="button" class="btn btn-secondary" id="fc-again-btn">↻ À revoir plus tard</button>
                            <a class="btn btn-secondary btn-sm" href="${escapeHtml(current.url)}">Ouvrir la fiche →</a>
                          </div>
                        </div>`
                 }
               </div>
             </div>`
          : `<p class="empty-state">Aucune planche disponible pour ce filtre.</p>`
      }
    `;

    mount.querySelectorAll("[data-fc-deck]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeDeck = btn.dataset.fcDeck;
        pickNext();
        render();
      });
    });

    mount.querySelector("#fc-reset-deck")?.addEventListener("click", () => {
      for (const c of pool) mastered.delete(c.id);
      saveJsonLocal(FLASHCARD_MASTERED_KEY, Array.from(mastered));
      pickNext();
      render();
    });

    mount.querySelector("#fc-reveal-btn")?.addEventListener("click", () => {
      revealed = true;
      render();
    });

    mount.querySelector("#fc-skip-btn")?.addEventListener("click", () => {
      pickNext();
      render();
    });

    mount.querySelector("#fc-ok-btn")?.addEventListener("click", () => {
      if (current) {
        mastered.add(current.id);
        saveJsonLocal(FLASHCARD_MASTERED_KEY, Array.from(mastered));
      }
      pickNext();
      render();
    });

    mount.querySelector("#fc-again-btn")?.addEventListener("click", () => {
      if (current) {
        mastered.delete(current.id);
        saveJsonLocal(FLASHCARD_MASTERED_KEY, Array.from(mastered));
      }
      pickNext();
      render();
    });
  }

  render();
}

document.addEventListener("DOMContentLoaded", () => {
  initGardenProfileDashboard();
  initBedCalculatorAndShoppingList();
  initPlotPlanner();
  initGardenJournal();
  initSeedBank();
  initOrchardLog();
  initAutonomyDashboard();
  initVisualFlashcards();
  initExpressReview();
  initOfflineDownload();
  initCarnetBackup();
  initCompletionCertificate();
});
