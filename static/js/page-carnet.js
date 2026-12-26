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
  paillage: "Paillage / compost",
  arrosage: "Arrosage / soin",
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
        : `<p class="empty-state">Aucun plan enregistré pour le moment : validez vos plans dans les ateliers des chapitres <a href="/cours/grandes-familles-legumes#lab-simulateur-rotation">5.1</a>, <a href="/cours/plan-potager-associations-vivaces#lab-plan-potager">5.2</a> et <a href="/cours/calendrier-premiere-saison#lab-planificateur-saison">8.1</a> pour les retrouver ici.</p>`;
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
        <span class="bed-calc-label">Compost création / An 1 (2 cm)</span>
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
      if (statusEl) statusEl.textContent = "Le stockage hors-ligne n'est pas disponible dans ce navigateur.";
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
          statusEl.textContent = `Téléchargement hors-ligne : ${i + 1} / ${urls.length} ressources…`;
        }
      }
      if (statusEl) {
        statusEl.textContent = `✓ ${okCount} pages et ateliers enregistrés dans cet appareil pour le mode hors-ligne au jardin !`;
      }
    } catch {
      if (statusEl) statusEl.textContent = "Impossible d'enregistrer le cache hors-ligne.";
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
      let progress = loadLocalProgress();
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
        version: 2,
        app: "atelier-du-sol-vivant",
        exported_at: new Date().toISOString(),
        progress,
        garden_profile: gardenProfile,
        garden_logs: gardenLogs,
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
      setStatus("✓ Sauvegarde JSON complète téléchargée (progression, profil & journal).");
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
      if (
        !data ||
        typeof data !== "object" ||
        (!data.progress && !data.garden_profile && !Array.isArray(data.garden_logs))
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
  // Check after app.js anonymous hydration finishes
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

document.addEventListener("DOMContentLoaded", () => {
  initGardenProfileDashboard();
  initBedCalculatorAndShoppingList();
  initPlotPlanner();
  initGardenJournal();
  initExpressReview();
  initOfflineDownload();
  initCarnetBackup();
  initCompletionCertificate();
});
