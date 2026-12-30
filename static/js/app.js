import { textMatchesQuery } from "./lexicon-query.js";

const STORAGE_KEY = "maraichage_local_progress_v1";
const GARDEN_PROFILE_KEY = "maraichage_garden_profile_v1";
const GARDEN_DIRTY_KEY = "maraichage_garden_dirty_v1";
const GARDEN_LOGS_KEY = "maraichage_garden_logs_v1";
const SRS_KEY = "maraichage_srs_mastered_v1";

export function isAuthenticated() {
  return document.body.dataset.authenticated === "true";
}

export function loadGardenLogsLocal() {
  try {
    const raw = localStorage.getItem(GARDEN_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGardenLogsLocal(logs) {
  try {
    localStorage.setItem(GARDEN_LOGS_KEY, JSON.stringify(Array.isArray(logs) ? logs : []));
  } catch {}
}

export function loadMasteredQuestionsLocal() {
  try {
    const raw = localStorage.getItem(SRS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMasteredQuestionsLocal(arr) {
  try {
    localStorage.setItem(SRS_KEY, JSON.stringify(Array.isArray(arr) ? arr : []));
  } catch {}
}

export function recordRevisionAnswerLocal(chapterSlug, questionId, correct) {
  const key = `${chapterSlug}::${questionId}`;
  const set = new Set(loadMasteredQuestionsLocal());
  if (correct) set.add(key);
  else set.delete(key);
  const arr = Array.from(set);
  try {
    localStorage.setItem(SRS_KEY, JSON.stringify(arr));
  } catch {}
  return arr;
}

export function loadGardenProfileLocal() {
  try {
    const raw = localStorage.getItem(GARDEN_PROFILE_KEY);
    if (!raw) {
      return {
        soil_type: "",
        climate_zone: "tempere",
        bed_count: 4,
        bed_length_m: 4,
        rotation_grid_json: "",
        season_plan_json: "",
        garden_plan_json: "",
        notes: "",
      };
    }
    const parsed = JSON.parse(raw);
    return {
      soil_type: typeof parsed.soil_type === "string" ? parsed.soil_type : "",
      climate_zone: typeof parsed.climate_zone === "string" ? parsed.climate_zone : "tempere",
      bed_count: Number(parsed.bed_count) || 4,
      bed_length_m: Number(parsed.bed_length_m) || 4,
      rotation_grid_json: typeof parsed.rotation_grid_json === "string" ? parsed.rotation_grid_json : "",
      season_plan_json: typeof parsed.season_plan_json === "string" ? parsed.season_plan_json : "",
      garden_plan_json: typeof parsed.garden_plan_json === "string" ? parsed.garden_plan_json : "",
      notes: typeof parsed.notes === "string" ? parsed.notes : "",
    };
  } catch {
    return {
      soil_type: "",
      climate_zone: "tempere",
      bed_count: 4,
      bed_length_m: 4,
      rotation_grid_json: "",
      season_plan_json: "",
      garden_plan_json: "",
      notes: "",
    };
  }
}

export function hasLocalGardenProfile() {
  try {
    if (!localStorage.getItem(GARDEN_PROFILE_KEY)) return false;
  } catch {
    return false;
  }
  const gp = loadGardenProfileLocal();
  return Boolean(
    gp.soil_type ||
      (gp.climate_zone && gp.climate_zone !== "tempere") ||
      gp.bed_count !== 4 ||
      gp.bed_length_m !== 4 ||
      gp.rotation_grid_json ||
      gp.season_plan_json ||
      gp.garden_plan_json ||
      gp.notes
  );
}

export async function saveGardenProfilePatch(patch) {
  const merged = { ...loadGardenProfileLocal(), ...patch };
  try {
    localStorage.setItem(GARDEN_PROFILE_KEY, JSON.stringify(merged));
  } catch {}

  if (isAuthenticated()) {
    try {
      const res = await fetch("/api/v1/garden/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json();
        try {
          localStorage.removeItem(GARDEN_DIRTY_KEY);
        } catch {}
        if (data.profile) {
          try {
            localStorage.setItem(GARDEN_PROFILE_KEY, JSON.stringify(data.profile));
          } catch {}
          return data.profile;
        }
      } else {
        try {
          localStorage.setItem(GARDEN_DIRTY_KEY, "1");
        } catch {}
      }
    } catch {
      // Keep local fallback and mark dirty for auto-sync when back online.
      try {
        localStorage.setItem(GARDEN_DIRTY_KEY, "1");
      } catch {}
    }
  }
  return merged;
}

export function loadLocalProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { read_chapters: [], completed_exercises: [], completed_missions: [], quizzes: {} };
    }
    const parsed = JSON.parse(raw);
    return {
      read_chapters: Array.isArray(parsed.read_chapters) ? parsed.read_chapters : [],
      completed_exercises: Array.isArray(parsed.completed_exercises) ? parsed.completed_exercises : [],
      completed_missions: Array.isArray(parsed.completed_missions) ? parsed.completed_missions : [],
      quizzes: parsed.quizzes && typeof parsed.quizzes === "object" ? parsed.quizzes : {},
    };
  } catch {
    return { read_chapters: [], completed_exercises: [], completed_missions: [], quizzes: {} };
  }
}

export function saveLocalProgress(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted browsing modes.
  }
}

export function hasLocalProgress() {
  const p = loadLocalProgress();
  return (
    p.read_chapters.length > 0 ||
    p.completed_exercises.length > 0 ||
    p.completed_missions.length > 0 ||
    Object.keys(p.quizzes).length > 0 ||
    loadMasteredQuestionsLocal().length > 0
  );
}

export function buildSyncPayload() {
  const p = loadLocalProgress();
  const quizzes = Object.entries(p.quizzes).map(([slug, q]) => {
    const lastScore = Number(q.last_score ?? q.best_score ?? 0);
    const bestScore = Number(q.best_score ?? lastScore);
    return {
      chapter_slug: slug,
      score: lastScore,
      best_score: Math.max(bestScore, lastScore),
      total: Number(q.total ?? 0),
      missed_ids: Array.isArray(q.last_missed_ids) ? q.last_missed_ids : [],
    };
  });
  return {
    read_chapters: p.read_chapters,
    completed_exercises: p.completed_exercises,
    completed_missions: p.completed_missions,
    quizzes,
    mastered_questions: loadMasteredQuestionsLocal(),
  };
}

export function clearLocalProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SRS_KEY);
  } catch {}
}

function saveLocalExercise(exerciseId) {
  const local = loadLocalProgress();
  if (!local.completed_exercises.includes(exerciseId)) {
    local.completed_exercises.push(exerciseId);
    saveLocalProgress(local);
  }
  return local;
}

function saveLocalQuiz(slug, score, total, missedIds) {
  const local = loadLocalProgress();
  const prev = local.quizzes[slug];
  local.quizzes[slug] = {
    chapter_slug: slug,
    best_score: prev ? Math.max(Number(prev.best_score) || 0, score) : score,
    total,
    attempts: prev ? (Number(prev.attempts) || 0) + 1 : 1,
    last_score: score,
    last_missed_ids: missedIds,
    last_attempt_at: new Date().toISOString(),
  };
  saveLocalProgress(local);
  return local;
}

export async function setChapterRead(slug, completed) {
  if (isAuthenticated()) {
    const res = await fetch(`/api/v1/chapters/${encodeURIComponent(slug)}/read`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });
    if (!res.ok) throw new Error("Impossible d'enregistrer la lecture.");
    return (await res.json()).progress;
  } else {
    const local = loadLocalProgress();
    const set = new Set(local.read_chapters);
    if (completed) set.add(slug);
    else set.delete(slug);
    local.read_chapters = Array.from(set);
    saveLocalProgress(local);
    return local;
  }
}

export async function setMissionCompleted(slug, completed) {
  if (isAuthenticated()) {
    const res = await fetch(`/api/v1/chapters/${encodeURIComponent(slug)}/mission`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });
    if (!res.ok) throw new Error("Impossible d'enregistrer la mission.");
    return (await res.json()).progress;
  } else {
    const local = loadLocalProgress();
    const set = new Set(local.completed_missions);
    if (completed) set.add(slug);
    else set.delete(slug);
    local.completed_missions = Array.from(set);
    saveLocalProgress(local);
    return local;
  }
}

export async function addGardenLogQuick(entry) {
  const payload = {
    log_date: entry.log_date || new Date().toISOString().slice(0, 10),
    bed_number: Number(entry.bed_number) || 0,
    crop_slug: entry.crop_slug || "",
    action_kind: entry.action_kind || "observation",
    note: entry.note || "",
  };
  if (isAuthenticated()) {
    const res = await fetch("/api/v1/garden/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Impossible d'enregistrer dans le journal.");
    return (await res.json()).log;
  }
  const cur = loadGardenLogsLocal();
  const created = { id: Date.now(), ...payload, created_at: new Date().toISOString() };
  saveGardenLogsLocal([created, ...cur].slice(0, 500));
  return created;
}

export async function recordQuizAttempt(slug, score, total, missedIds) {
  if (isAuthenticated()) {
    try {
      const res = await fetch(`/api/v1/quizzes/${encodeURIComponent(slug)}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score, total, missed_ids: missedIds }),
      });
      if (res.ok) {
        return (await res.json()).progress;
      }
      // Fallback to localStorage if session expired (401) or transient server error so progress is not lost.
      saveLocalQuiz(slug, score, total, missedIds);
      return null;
    } catch {
      saveLocalQuiz(slug, score, total, missedIds);
      return null;
    }
  } else {
    return saveLocalQuiz(slug, score, total, missedIds);
  }
}

export async function recordExerciseComplete(exerciseId, details = {}) {
  if (isAuthenticated()) {
    try {
      const res = await fetch(`/api/v1/exercises/${encodeURIComponent(exerciseId)}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ details }),
      });
      if (!res.ok) {
        // Fallback locally so work isn't lost if session expired.
        saveLocalExercise(exerciseId);
        return null;
      }
      // Update in-DOM server list ONLY after server confirmation.
      const shell = document.querySelector("[data-completed-exercises]");
      if (shell) {
        try {
          const list = JSON.parse(shell.dataset.completedExercises || "[]");
          if (Array.isArray(list) && !list.includes(exerciseId)) {
            list.push(exerciseId);
            shell.dataset.completedExercises = JSON.stringify(list);
          }
        } catch {}
      }
      return (await res.json()).progress;
    } catch {
      saveLocalExercise(exerciseId);
      return null;
    }
  } else {
    return saveLocalExercise(exerciseId);
  }
}

/**
 * Checks whether an exercise is already completed, both for anonymous visitors (localStorage)
 * and authenticated users (server-rendered data-completed-exercises attribute on the chapter shell).
 */
export function isExerciseCompletedLocal(exerciseId) {
  if (isAuthenticated()) {
    const shell = document.querySelector("[data-completed-exercises]");
    if (shell) {
      try {
        const list = JSON.parse(shell.dataset.completedExercises || "[]");
        if (Array.isArray(list) && list.includes(exerciseId)) return true;
      } catch {}
    }
  }
  return loadLocalProgress().completed_exercises.includes(exerciseId);
}

/* ---------- Page Initializers ---------- */

function initPrintButton() {
  const btn = document.getElementById("print-sheets-btn");
  if (!btn) return;
  btn.addEventListener("click", () => window.print());
}

function initLogoutButtons() {
  const ids = ["logout-btn", "auth-page-logout-btn"];
  for (const id of ids) {
    const btn = document.getElementById(id);
    if (!btn) continue;
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      try {
        await fetch("/api/v1/auth/logout", { method: "POST" });
      } catch {
        // Redirect anyway so UI refreshes session state cleanly.
      }
      window.location.href = "/";
    });
  }
}

function initHomeProgress() {
  const summaryBox = document.getElementById("home-progress-summary");
  if (!summaryBox || isAuthenticated()) return;

  const publishedCount = Number(summaryBox.dataset.publishedCount || 0);
  const progressText = document.getElementById("home-progress-text");
  const progressBar = document.getElementById("home-progress-bar");
  const heroCta = document.getElementById("hero-start-cta");

  const local = loadLocalProgress();
  const readSet = new Set(local.read_chapters);
  let readCount = 0;
  let firstUnread = null;

  document.querySelectorAll(".chapter-card.is-published").forEach((card) => {
    const slug = card.dataset.chapterSlug;
    const num = card.dataset.chapterNumber;
    const badge = card.querySelector("[data-status-badge]");
    if (readSet.has(slug)) {
      if (badge) badge.textContent = "✓ Lu";
      readCount += 1;
    } else if (!firstUnread) {
      firstUnread = { slug, num };
    }
  });

  if (progressText) {
    progressText.textContent = `${readCount} / ${publishedCount} chapitres lus`;
  }
  if (progressBar && publishedCount > 0) {
    progressBar.style.width = `${Math.round((readCount / publishedCount) * 100)}%`;
  }
  if (heroCta && readCount > 0) {
    if (firstUnread) {
      heroCta.href = `/cours/${encodeURIComponent(firstUnread.slug)}`;
      heroCta.textContent = `Reprendre : Chapitre ${firstUnread.num}`;
    } else {
      heroCta.href = "/carnet";
      heroCta.textContent = "Voir mon carnet (100 % lu)";
    }
  }
}

function initChapterReadToggle() {
  const btn = document.getElementById("toggle-read-btn");
  if (!btn) return;
  const slug = btn.dataset.chapterSlug;
  const tocStatus = document.getElementById("toc-read-status");
  const hint = document.getElementById("completion-hint");
  const tocQuizScore = document.getElementById("toc-quiz-score");

  function applyState(completed) {
    btn.dataset.completed = completed ? "true" : "false";
    btn.textContent = completed ? "✓ Chapitre lu" : "Marquer ce chapitre comme lu";
    btn.classList.toggle("btn-completed", completed);
    btn.classList.toggle("btn-primary", !completed);
    if (tocStatus) {
      tocStatus.textContent = completed
        ? "✓ Chapitre marqué comme lu"
        : "En cours de lecture";
    }
    if (hint) {
      hint.textContent = completed
        ? "Bravo ! Ce chapitre est enregistré dans votre carnet de bord."
        : "Une fois la lecture et les exercices terminés, marquez ce chapitre comme lu pour suivre votre progression.";
    }
  }

  // Hydrate anonymous local state on page load
  if (!isAuthenticated()) {
    const local = loadLocalProgress();
    if (local.read_chapters.includes(slug)) {
      applyState(true);
    }
    if (local.quizzes[slug] && tocQuizScore) {
      const q = local.quizzes[slug];
      tocQuizScore.textContent = `Meilleur score : ${Number(q.best_score) || 0} / ${Number(q.total) || 0}`;
    }
  }

  btn.addEventListener("click", async () => {
    const next = btn.dataset.completed !== "true";
    btn.disabled = true;
    try {
      await setChapterRead(slug, next);
      applyState(next);
    } catch (err) {
      if (hint) {
        hint.textContent = err.message || "Erreur lors de l'enregistrement. Réessayez.";
      }
    } finally {
      btn.disabled = false;
    }
  });
}

function initFieldMission() {
  const toggleBtn = document.getElementById("toggle-mission-btn");
  const logBtn = document.getElementById("log-mission-btn");
  if (!toggleBtn) return;

  const slug = toggleBtn.dataset.chapterSlug;
  const pill = document.getElementById("mission-status-pill");
  const feedback = document.getElementById("mission-log-feedback");

  function applyMissionState(done) {
    toggleBtn.dataset.missionDone = done ? "true" : "false";
    toggleBtn.textContent = done ? "✓ Mission réalisée" : "Valider ma mission terrain";
    toggleBtn.classList.toggle("btn-completed", done);
    toggleBtn.classList.toggle("btn-primary", !done);
    if (pill) {
      pill.textContent = done ? "✓ Mission accomplie" : "À faire sur le terrain";
      pill.classList.toggle("is-done", done);
    }
  }

  if (!isAuthenticated()) {
    const local = loadLocalProgress();
    if (Array.isArray(local.completed_missions) && local.completed_missions.includes(slug)) {
      applyMissionState(true);
    }
  }

  toggleBtn.addEventListener("click", async () => {
    const next = toggleBtn.dataset.missionDone !== "true";
    toggleBtn.disabled = true;
    try {
      await setMissionCompleted(slug, next);
      applyMissionState(next);
    } catch (err) {
      if (feedback) feedback.textContent = err.message || "Erreur lors de l'enregistrement.";
    } finally {
      toggleBtn.disabled = false;
    }
  });

  if (logBtn) {
    logBtn.addEventListener("click", async () => {
      logBtn.disabled = true;
      try {
        const title = logBtn.dataset.missionTitle || "Mission terrain";
        const actionKind = logBtn.dataset.logAction || "observation";
        const cropSlug = logBtn.dataset.logCrop || "";
        await addGardenLogQuick({
          action_kind: actionKind,
          crop_slug: cropSlug,
          note: `Mission terrain : ${title}`,
        });
        if (toggleBtn.dataset.missionDone !== "true") {
          await setMissionCompleted(slug, true);
          applyMissionState(true);
        }
        if (feedback) {
          feedback.innerHTML =
            'Consigné dans votre <a href="/carnet#dash-journal-heading">Journal de terrain</a> ✓';
        }
      } catch (err) {
        if (feedback) feedback.textContent = err.message || "Impossible de consigner.";
      } finally {
        logBtn.disabled = false;
      }
    });
  }
}

function initChapterReadingUX() {
  const tocDetails = document.getElementById("toc-details");
  if (tocDetails && window.matchMedia && window.matchMedia("(max-width: 960px)").matches) {
    tocDetails.open = false;
  }

  const bar = document.getElementById("reading-progress-bar");
  const article = document.querySelector(".chapter-article");
  if (bar && article) {
    let rafPending = false;
    const updateBar = () => {
      rafPending = false;
      const rect = article.getBoundingClientRect();
      const total = Math.max(1, article.offsetHeight - window.innerHeight * 0.75);
      const passed = Math.max(0, -rect.top);
      const pct = Math.min(100, Math.round((passed / total) * 100));
      bar.style.width = `${pct}%`;
    };
    const schedule = () => {
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(updateBar);
      }
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    updateBar();
  }

  // Highlight active heading in sidebar TOC
  const tocLinks = Array.from(document.querySelectorAll(".toc-list a[href^='#']"));
  if (tocLinks.length > 0 && "IntersectionObserver" in window) {
    const targets = tocLinks
      .map((a) => ({ link: a, el: document.getElementById(a.getAttribute("href").slice(1)) }))
      .filter((item) => item.el);

    if (targets.length > 0) {
      const setActive = (id) => {
        for (const item of targets) {
          const active = item.el.id === id;
          item.link.classList.toggle("is-active", active);
          if (active) item.link.setAttribute("aria-current", "location");
          else item.link.removeAttribute("aria-current");
        }
      };

      const obs = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible.length > 0) {
            setActive(visible[0].target.id);
          }
        },
        { rootMargin: "-14% 0px -70% 0px", threshold: 0 }
      );
      targets.forEach((item) => obs.observe(item.el));
    }
  }
}

function initLightbox() {
  const figures = document.querySelectorAll(
    ".plate-figure img, .concept-plate img, .diagram-figure svg.edu-svg, .crop-card-thumb img, .diag-card-thumb img, .glossary-card-thumb img"
  );
  if (figures.length === 0) return;

  const modal = document.createElement("div");
  modal.className = "lightbox-backdrop";
  modal.hidden = true;
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Agrandissement de l'illustration");
  modal.innerHTML = `
    <div class="lightbox-dialog">
      <button type="button" class="lightbox-close" aria-label="Fermer l'agrandissement">✕ Fermer</button>
      <div class="lightbox-stage"></div>
      <p class="lightbox-caption"></p>
    </div>
  `;
  document.body.appendChild(modal);

  const stage = modal.querySelector(".lightbox-stage");
  const capEl = modal.querySelector(".lightbox-caption");
  const closeBtn = modal.querySelector(".lightbox-close");
  let lastFocused = null;

  function close() {
    modal.hidden = true;
    stage.innerHTML = "";
    document.body.classList.remove("lightbox-open");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
  }

  function openWith(el) {
    lastFocused = document.activeElement;
    const figure = el.closest("figure");
    const captionText =
      figure?.querySelector("figcaption")?.textContent?.trim() ||
      (el.tagName.toLowerCase() === "img" ? (el.alt || "").trim() : "");
    stage.innerHTML = "";

    if (el.tagName.toLowerCase() === "img") {
      const clone = document.createElement("img");
      clone.src = el.currentSrc || el.src;
      clone.alt = el.alt || "";
      clone.className = "lightbox-img";
      stage.appendChild(clone);
    } else {
      const clone = el.cloneNode(true);
      clone.classList.add("lightbox-svg");
      // Avoid duplicating SVG title/desc IDs already in the document.
      clone.removeAttribute("aria-labelledby");
      clone.querySelectorAll("[id]").forEach((node) => {
        node.setAttribute("id", `lb-${node.getAttribute("id")}`);
      });
      stage.appendChild(clone);
    }
    capEl.textContent = captionText;
    capEl.hidden = !captionText;
    modal.hidden = false;
    document.body.classList.add("lightbox-open");
    closeBtn.focus();
  }

  figures.forEach((el) => {
    el.classList.add("is-zoomable");
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.setAttribute("aria-haspopup", "dialog");
    el.setAttribute("title", "Cliquer pour agrandir");
    const fig = el.closest("figure");
    if (fig && !fig.querySelector(".zoom-hint")) {
      const badge = document.createElement("span");
      badge.className = "zoom-hint no-print";
      badge.setAttribute("aria-hidden", "true");
      badge.innerHTML = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="12 3 17 3 17 8"/><polyline points="8 17 3 17 3 12"/><line x1="17" y1="3" x2="11.5" y2="8.5"/><line x1="3" y1="17" x2="8.5" y2="11.5"/></svg>`;
      fig.classList.add("has-zoom-hint");
      fig.appendChild(badge);
    }
    el.addEventListener("click", () => openWith(el));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openWith(el);
      }
    });
  });

  closeBtn.addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      // Focus trap: keep keyboard focus inside the modal dialog.
      e.preventDefault();
      closeBtn.focus();
    }
  });
}

function initAnonymousDashboard() {
  const root = document.getElementById("dashboard-root");
  if (!root || isAuthenticated()) return;

  const catalogEl = document.getElementById("dashboard-catalog");
  if (!catalogEl) return;
  let catalog = [];
  try {
    catalog = JSON.parse(catalogEl.textContent || "[]");
  } catch {
    return;
  }
  if (!Array.isArray(catalog)) return;

  const local = loadLocalProgress();
  const readSet = new Set(local.read_chapters);
  const exSet = new Set(local.completed_exercises);
  const masteredSet = new Set(loadMasteredQuestionsLocal());

  let readCount = 0;
  let exDoneTotal = 0;
  let exTotal = 0;
  const missedCards = [];

  for (const ch of catalog) {
    const tr = document.querySelector(`tr[data-dash-slug="${CSS.escape(ch.slug)}"]`);
    const isRead = readSet.has(ch.slug);
    if (isRead) readCount++;

    const chExTotal = ch.exercises.length;
    const chExDone = ch.exercises.filter((id) => exSet.has(id)).length;
    exTotal += chExTotal;
    exDoneTotal += chExDone;

    if (tr) {
      const readCell = tr.querySelector("[data-dash-read]");
      if (readCell) {
        readCell.innerHTML = isRead
          ? `<span class="tag tag-ok">✓ Lu</span>`
          : `<span class="tag tag-muted">À lire</span>`;
      }
      const exCell = tr.querySelector("[data-dash-ex]");
      if (exCell && chExTotal > 0) {
        exCell.innerHTML =
          chExDone === chExTotal
            ? `<span class="tag tag-ok">✓ ${chExDone}/${chExTotal}</span>`
            : `<span class="tag tag-muted">${chExDone}/${chExTotal}</span>`;
      }
      const quizCell = tr.querySelector("[data-dash-quiz]");
      const q = local.quizzes[ch.slug];
      if (quizCell && q) {
        const best = Number(q.best_score) || 0;
        const total = Number(q.total) || Number(ch.quiz_total) || 0;
        const attempts = Number(q.attempts) || 1;
        const cls = best >= total && total > 0 ? "tag-ok" : "tag-warn";
        const plural = attempts > 1 ? "s" : "";
        quizCell.innerHTML = `<span class="tag ${cls}">${best} / ${total} (${attempts} essai${plural})</span>`;
      }
    }

    const q = local.quizzes[ch.slug];
    if (q && Array.isArray(q.last_missed_ids) && q.last_missed_ids.length > 0) {
      const qMap = new Map(ch.questions.map((item) => [item.id, item]));
      for (const missedId of q.last_missed_ids) {
        if (masteredSet.has(`${ch.slug}::${missedId}`)) continue;
        const info = qMap.get(missedId);
        if (info) {
          missedCards.push({
            chapter_slug: ch.slug,
            chapter_title: ch.title,
            prompt: info.prompt,
            explanation: info.explanation,
          });
        }
      }
    }
  }

  const readEl = document.getElementById("dash-read-count");
  const exEl = document.getElementById("dash-ex-count");
  const missionEl = document.getElementById("dash-mission-count");
  const missedEl = document.getElementById("dash-missed-count");
  if (readEl) readEl.textContent = `${readCount} / ${catalog.length}`;
  if (exEl) exEl.textContent = `${exDoneTotal} / ${exTotal}`;
  if (missionEl) {
    const missionSet = new Set(Array.isArray(local.completed_missions) ? local.completed_missions : []);
    const validSlugs = new Set(catalog.map((c) => c.slug));
    let mDone = 0;
    for (const s of missionSet) {
      if (validSlugs.has(s)) mDone += 1;
    }
    missionEl.textContent = `${mDone} / ${catalog.length}`;
  }
  if (missedEl) missedEl.textContent = String(missedCards.length);

  const challEl = document.getElementById("dash-challenge-summary");
  if (challEl) {
    try {
      const saved = JSON.parse(localStorage.getItem("maraichage_challenge_best_v1") || "null");
      if (saved && typeof saved.best_score === "number") {
        const attempts = Number(saved.attempts) || 1;
        challEl.innerHTML = `Meilleur score : <strong>${saved.best_score} / 100</strong> (${escapeHtml(
          saved.best_badge || ""
        )}) · ${attempts} saison${attempts > 1 ? "s" : ""} jouée${attempts > 1 ? "s" : ""}.`;
      }
    } catch {}
  }

  const listEl = document.getElementById("dash-missed-list");
  if (listEl && missedCards.length > 0) {
    const cardsHtml = missedCards
      .map(
        (item) => `
      <article class="review-card">
        <p class="review-chapter">${escapeHtml(item.chapter_title)}</p>
        <h3>${escapeHtml(item.prompt)}</h3>
        <p class="review-explanation">${escapeHtml(item.explanation)}</p>
        <a href="/cours/${encodeURIComponent(item.chapter_slug)}#controle-connaissances">Refaire le contrôle →</a>
      </article>`
      )
      .join("");
    listEl.innerHTML = `<div class="review-cards">${cardsHtml}</div>`;
  }
}

function initAuthForms() {
  const regForm = document.getElementById("register-form");
  const loginForm = document.getElementById("login-form");
  const recoverForm = document.getElementById("recover-form");

  if (regForm && loginForm) {
    const errorBox = document.getElementById("auth-error");
    const noticeBox = document.getElementById("local-sync-notice");
    const regRecoveryBox = document.getElementById("register-recovery-box");
    const regRecoveryCodeEl = document.getElementById("register-recovery-code");
    const copyRegRecoveryBtn = document.getElementById("copy-reg-recovery-btn");
    const printRegRecoveryBtn = document.getElementById("print-reg-recovery-btn");

    const hasProg = hasLocalProgress();
    const hasGarden = hasLocalGardenProfile();
    if ((hasProg || hasGarden) && noticeBox) {
      noticeBox.hidden = false;
      noticeBox.textContent =
        hasProg && hasGarden
          ? "Progression et profil potager détectés sur cet appareil : ils seront importés automatiquement dans votre compte."
          : hasGarden
          ? "Profil potager détecté sur cet appareil : il sera importé automatiquement dans votre compte."
          : "Progression locale détectée sur cet appareil : elle sera importée automatiquement dans votre compte.";
    }

    function showError(msg) {
      if (!errorBox) return;
      errorBox.hidden = !msg;
      errorBox.textContent = msg || "";
    }

    function revealOneTimeRecoveryCode(code) {
      if (!regRecoveryBox || !regRecoveryCodeEl || !code) {
        window.location.href = "/carnet";
        return;
      }
      regForm.hidden = true;
      loginForm.hidden = true;
      if (recoverForm) recoverForm.hidden = true;
      const tabBar = document.querySelector(".auth-tabs");
      if (tabBar) tabBar.hidden = true;
      if (noticeBox) noticeBox.hidden = true;
      regRecoveryCodeEl.textContent = code;
      regRecoveryBox.hidden = false;
      copyRegRecoveryBtn?.addEventListener("click", () => {
        navigator.clipboard?.writeText(code).then(() => {
          copyRegRecoveryBtn.textContent = "✓ Code copié";
        }).catch(() => {});
      });
      printRegRecoveryBtn?.addEventListener("click", () => window.print());
    }

    const tabs = Array.from(document.querySelectorAll("[data-auth-tab]"));
    function activateTab(target) {
      tabs.forEach((t) => {
        const active = t.dataset.authTab === target;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
        t.setAttribute("tabindex", active ? "0" : "-1");
      });
      regForm.hidden = target !== "register";
      loginForm.hidden = target !== "login";
      if (recoverForm) recoverForm.hidden = target !== "recover";
      showError("");
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activateTab(tab.dataset.authTab));
      tab.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const nextIdx = (idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
          activateTab(tabs[nextIdx].dataset.authTab);
          tabs[nextIdx].focus();
        }
      });
    });

    regForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      showError("");
      const username = regForm.username.value.trim();
      const display_name = regForm.display_name.value.trim();
      const password = regForm.password.value;
      const submitBtn = regForm.querySelector("button[type='submit']");
      submitBtn.disabled = true;

      try {
        const localLogs = loadGardenLogsLocal();
        const res = await fetch("/api/v1/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username,
            display_name,
            password,
            local_progress: hasLocalProgress() ? buildSyncPayload() : null,
            garden_profile: hasLocalGardenProfile() ? loadGardenProfileLocal() : null,
            garden_logs: localLogs.length > 0 ? localLogs : null,
          }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          showError(body.error || "Impossible de créer le compte.");
          return;
        }
        if (body.synced !== false) {
          clearLocalProgress();
          saveGardenLogsLocal([]);
          try {
            localStorage.removeItem(GARDEN_DIRTY_KEY);
          } catch {}
        }
        revealOneTimeRecoveryCode(body.recovery_code);
      } catch {
        showError("Erreur réseau. Réessayez dans un instant.");
      } finally {
        submitBtn.disabled = false;
      }
    });

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      showError("");
      const username = loginForm.username.value.trim();
      const password = loginForm.password.value;
      const submitBtn = loginForm.querySelector("button[type='submit']");
      submitBtn.disabled = true;

      try {
        const localLogs = loadGardenLogsLocal();
        const res = await fetch("/api/v1/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username,
            password,
            local_progress: hasLocalProgress() ? buildSyncPayload() : null,
            garden_profile: hasLocalGardenProfile() ? loadGardenProfileLocal() : null,
            garden_logs: localLogs.length > 0 ? localLogs : null,
          }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          showError(body.error || "Connexion impossible.");
          return;
        }
        if (body.synced !== false) {
          clearLocalProgress();
          saveGardenLogsLocal([]);
          try {
            localStorage.removeItem(GARDEN_DIRTY_KEY);
          } catch {}
        }
        window.location.href = "/carnet";
      } catch {
        showError("Erreur réseau. Réessayez dans un instant.");
      } finally {
        submitBtn.disabled = false;
      }
    });

    recoverForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      showError("");
      const username = recoverForm.username.value.trim();
      const recovery_code = recoverForm.recovery_code.value.trim();
      const new_password = recoverForm.new_password.value;
      const submitBtn = recoverForm.querySelector("button[type='submit']");
      submitBtn.disabled = true;
      try {
        const res = await fetch("/api/v1/auth/recover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, recovery_code, new_password }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          showError(body.error || "Impossible de réinitialiser le mot de passe.");
          return;
        }
        revealOneTimeRecoveryCode(body.recovery_code);
      } catch {
        showError("Erreur réseau. Réessayez dans un instant.");
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  // Account management forms when logged in
  const profileForm = document.getElementById("profile-form");
  const passwordForm = document.getElementById("password-form");
  const recoveryRegenForm = document.getElementById("recovery-regen-form");
  const deleteForm = document.getElementById("delete-account-form");
  const accErr = document.getElementById("account-error");
  const accOk = document.getElementById("account-success");

  function setAccountMsg(okMsg, errMsg) {
    if (accErr) {
      accErr.hidden = !errMsg;
      accErr.textContent = errMsg || "";
    }
    if (accOk) {
      accOk.hidden = !okMsg;
      accOk.textContent = okMsg || "";
    }
  }

  profileForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    setAccountMsg("", "");
    const display_name = profileForm.display_name.value.trim();
    const submitBtn = profileForm.querySelector("button[type='submit']");
    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await fetch("/api/v1/account/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAccountMsg("", body.error || "Impossible de mettre à jour le nom.");
        return;
      }
      const newName = body.user.display_name;
      const heading = document.getElementById("account-display-heading");
      const navName = document.getElementById("nav-display-name");
      const navInitial = document.querySelector(".user-initial");
      if (heading) heading.textContent = newName;
      if (navName) navName.textContent = newName;
      if (navInitial && newName) navInitial.textContent = Array.from(newName)[0];
      setAccountMsg("Nom affiché mis à jour !", "");
    } catch {
      setAccountMsg("", "Erreur réseau. Réessayez dans un instant.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  passwordForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    setAccountMsg("", "");
    const current_password = passwordForm.current_password.value;
    const new_password = passwordForm.new_password.value;
    const submitBtn = passwordForm.querySelector("button[type='submit']");
    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await fetch("/api/v1/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_password, new_password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAccountMsg("", body.error || "Impossible de modifier le mot de passe.");
        return;
      }
      passwordForm.reset();
      setAccountMsg("Mot de passe modifié ! Toutes les autres sessions ont été déconnectées.", "");
    } catch {
      setAccountMsg("", "Erreur réseau. Réessayez dans un instant.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  recoveryRegenForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    setAccountMsg("", "");
    const current_password = recoveryRegenForm.current_password.value;
    const submitBtn = recoveryRegenForm.querySelector("button[type='submit']");
    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await fetch("/api/v1/account/recovery-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAccountMsg("", body.error || "Impossible de renouveler le code de secours.");
        return;
      }
      recoveryRegenForm.reset();
      const box = document.getElementById("account-recovery-box");
      const val = document.getElementById("account-recovery-code");
      const copyBtn = document.getElementById("copy-account-recovery-btn");
      const printBtn = document.getElementById("print-account-recovery-btn");
      if (box && val && body.recovery_code) {
        val.textContent = body.recovery_code;
        box.hidden = false;
        if (copyBtn) {
          copyBtn.textContent = "Copier le code";
          copyBtn.onclick = () => {
            navigator.clipboard?.writeText(body.recovery_code).then(() => {
              copyBtn.textContent = "✓ Code copié";
            }).catch(() => {});
          };
        }
        if (printBtn) {
          printBtn.onclick = () => window.print();
        }
      }
      setAccountMsg("Nouveau code de secours généré ! Notez-le ou imprimez-le maintenant.", "");
    } catch {
      setAccountMsg("", "Erreur réseau. Réessayez dans un instant.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  deleteForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    setAccountMsg("", "");
    const password = deleteForm.password.value;
    const submitBtn = deleteForm.querySelector("button[type='submit']");
    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await fetch("/api/v1/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAccountMsg("", body.error || "Suppression impossible.");
        return;
      }
      clearLocalProgress();
      window.location.href = "/";
    } catch {
      setAccountMsg("", "Erreur réseau. Réessayez dans un instant.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

function initGlossarySearch() {
  const input = document.getElementById("glossary-search");
  const cards = Array.from(document.querySelectorAll(".glossary-card"));
  const countEl = document.getElementById("glossary-count");
  const emptyEl = document.getElementById("glossary-empty");
  const catBtns = Array.from(document.querySelectorAll("[data-glossary-cat]"));
  const alphaBtns = Array.from(document.querySelectorAll("[data-glossary-letter]"));
  if (!input || cards.length === 0) return;

  let activeCat = "all";
  let activeLetter = "all";

  function syncAlphaAvailability(q) {
    if (!alphaBtns.length) return;
    const available = new Set();
    for (const card of cards) {
      const cat = card.dataset.category || "";
      const hay = card.dataset.search || "";
      if ((activeCat === "all" || cat === activeCat) && (!q || textMatchesQuery(hay, q))) {
        if (card.dataset.letter) available.add(card.dataset.letter);
      }
    }
    alphaBtns.forEach((btn) => {
      const letter = btn.dataset.glossaryLetter;
      if (letter === "all") return;
      const hasAny = available.has(letter);
      btn.disabled = !hasAny;
      btn.classList.toggle("is-empty", !hasAny);
    });
  }

  function applyFilter() {
    const q = input.value
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    let shown = 0;

    for (const card of cards) {
      const cat = card.dataset.category || "";
      const letter = card.dataset.letter || "";
      const hay = card.dataset.search || "";
      const match =
        (activeCat === "all" || cat === activeCat) &&
        (activeLetter === "all" || letter === activeLetter) &&
        (!q || textMatchesQuery(hay, q));
      card.hidden = !match;
      if (match) shown += 1;
    }

    syncAlphaAvailability(q);

    if (countEl) {
      countEl.textContent = `${shown} notion${shown > 1 ? "s" : ""} affichée${shown > 1 ? "s" : ""}`;
    }
    if (emptyEl) emptyEl.hidden = shown > 0;
  }

  input.addEventListener("input", () => {
    if (activeLetter !== "all") {
      activeLetter = "all";
      alphaBtns.forEach((b) => {
        const active = b.dataset.glossaryLetter === "all";
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
    applyFilter();
  });

  catBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.dataset.glossaryCat;
      catBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      if (activeLetter !== "all") {
        activeLetter = "all";
        alphaBtns.forEach((b) => {
          const active = b.dataset.glossaryLetter === "all";
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
      }
      applyFilter();
    });
  });

  alphaBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeLetter = btn.dataset.glossaryLetter;
      alphaBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilter();
    });
  });

  applyFilter();
}

async function initAutoSync() {
  if (!isAuthenticated()) return;
  if (hasLocalProgress()) {
    try {
      const res = await fetch("/api/v1/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSyncPayload()),
      });
      if (res.ok) {
        const body = await res.json().catch(() => ({}));
        if (body.synced !== false) {
          clearLocalProgress();
        }
      }
    } catch {
      // Retry on next online page load.
    }
  }
  let gardenDirty = false;
  try {
    gardenDirty = localStorage.getItem(GARDEN_DIRTY_KEY) === "1";
  } catch {}
  if (gardenDirty && hasLocalGardenProfile()) {
    try {
      const res = await fetch("/api/v1/garden/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loadGardenProfileLocal()),
      });
      if (res.ok) {
        try {
          localStorage.removeItem(GARDEN_DIRTY_KEY);
        } catch {}
      }
    } catch {
      // Retry on next online page load.
    }
  }
}

function initBackToTop() {
  const btn = document.getElementById("back-to-top-btn");
  if (!btn) return;
  let raf = false;
  const update = () => {
    raf = false;
    btn.hidden = window.scrollY < 480;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!raf) {
        raf = true;
        window.requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  btn.addEventListener("click", () => {
    const reduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });
  update();
}

function initServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (window.location.protocol !== "https:") return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Ignore registration failures in restricted/private environments.
    });
  });
}

export function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function initMobileHeader() {
  const header = document.querySelector(".site-header");
  const burger = document.getElementById("nav-burger-btn");
  const nav = document.getElementById("main-nav");
  const mobileSearchBtn = document.getElementById("mobile-search-btn");
  if (!header) return;

  const setOpen = (open) => {
    header.classList.toggle("is-nav-open", open);
    if (burger) {
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    }
    if (open) header.classList.remove("is-hidden-mobile");
  };

  burger?.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(!header.classList.contains("is-nav-open"));
  });

  nav?.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("click", (e) => {
    if (header.classList.contains("is-nav-open") && !header.contains(e.target)) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.classList.contains("is-nav-open")) {
      setOpen(false);
      burger?.focus();
    }
  });

  mobileSearchBtn?.addEventListener("click", () => {
    setOpen(false);
    document.getElementById("open-search-btn")?.click();
  });

  // Auto-hide header on mobile, tablets & compact landscape when scrolling down, reveal on scroll up
  const touchTabletMq = window.matchMedia?.("(hover: none) and (pointer: coarse)");
  const shouldAutoHide = () =>
    window.innerWidth <= 1200 ||
    window.innerHeight <= 620 ||
    Boolean(touchTabletMq?.matches);

  header.addEventListener("focusin", () => {
    header.classList.remove("is-hidden-mobile");
  });

  let lastY = window.scrollY;
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const hasOpenDropdown = Boolean(header.querySelector(".nav-dropdown[open]"));
    if (!shouldAutoHide() || header.classList.contains("is-nav-open") || hasOpenDropdown) {
      header.classList.remove("is-hidden-mobile");
      lastY = window.scrollY;
      return;
    }
    const y = Math.max(0, window.scrollY);
    const delta = y - lastY;
    if (y < 64) {
      header.classList.remove("is-hidden-mobile");
    } else if (delta > 10) {
      header.classList.add("is-hidden-mobile");
    } else if (delta < -6) {
      header.classList.remove("is-hidden-mobile");
    }
    lastY = y;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", () => {
    if (window.innerWidth > 920) {
      setOpen(false);
    }
    if (!shouldAutoHide()) {
      header.classList.remove("is-hidden-mobile");
    }
  });
}

function initStarterPaths() {
  const tabs = Array.from(document.querySelectorAll("[data-starter-tab]"));
  const panels = Array.from(document.querySelectorAll("[data-starter-panel]"));
  if (!tabs.length || !panels.length) return;

  const activate = (key, focusTab = false) => {
    tabs.forEach((btn) => {
      const active = btn.dataset.starterTab === key;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
      if (active && focusTab) btn.focus();
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.starterPanel !== key;
    });
    try {
      sessionStorage.setItem("maraichage_starter_path", key);
    } catch {}
  };

  tabs.forEach((btn, idx) => {
    btn.addEventListener("click", () => activate(btn.dataset.starterTab));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = tabs[(idx + 1) % tabs.length];
        activate(next.dataset.starterTab, true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
        activate(prev.dataset.starterTab, true);
      }
    });
  });

  try {
    const saved = sessionStorage.getItem("maraichage_starter_path");
    if (saved && tabs.some((b) => b.dataset.starterTab === saved)) {
      activate(saved);
    }
  } catch {}
}

function initNavDropdowns() {
  const dropdowns = Array.from(document.querySelectorAll(".nav-dropdown"));
  if (!dropdowns.length) return;

  dropdowns.forEach((dd) => {
    dd.addEventListener("toggle", () => {
      if (dd.open) {
        dropdowns.forEach((other) => {
          if (other !== dd && other.open) other.open = false;
        });
      }
    });
  });

  document.addEventListener("click", (e) => {
    dropdowns.forEach((dd) => {
      if (dd.open && !dd.contains(e.target)) {
        dd.open = false;
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      dropdowns.forEach((dd) => {
        if (dd.open) dd.open = false;
      });
    }
  });
}

function initHomeCycleFilter() {
  const cycleBtns = Array.from(document.querySelectorAll("[data-cycle-filter]"));
  const profileBtns = Array.from(document.querySelectorAll("[data-profile-filter]"));
  const blocks = Array.from(document.querySelectorAll(".module-block[data-cycle]"));
  const banners = Array.from(document.querySelectorAll("[data-cycle-banner]"));
  const statusEl = document.getElementById("home-filter-status");
  if (!cycleBtns.length || !blocks.length) return;

  const PROFILE_MAP = {
    debutant: {
      label: "Parcours Débutant & Balcon",
      desc: "L'essentiel sans surcharge pour réussir sa première saison en pleine terre ou sur balcon.",
      modules: new Set([1, 2, 3, 4, 5, 6, 7, 8, 15]),
    },
    familial: {
      label: "Parcours Grand Potager & Verger familial",
      desc: "Potager 4 saisons, sols vivants, semences, serre froide, verger bio, conservation, cueillette et basse-cour.",
      modules: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 21, 27, 28, 29, 35]),
    },
    microferme: {
      label: "Parcours Projet Micro-ferme bio-intensive",
      desc: "Maîtrise agronomique complète, planification pro, irrigation, NPK, outillage, mécanisation, foncier, MSA, BFR et commercialisation.",
      modules: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 20, 24, 25, 26, 34, 35]),
    },
    autonomie: {
      label: "Parcours Autonomie rurale complète",
      desc: "L'encyclopédie intégrale : vivrier calorique, verger, forêt, élevage, apiculture, conservation, artisanat, habitat, eau, énergie, atelier et collectif.",
      modules: new Set(Array.from({ length: 36 }, (_, i) => i + 1)),
    },
  };

  let activeCycle = "all";
  let activeProfile = "all";

  const apply = () => {
    cycleBtns.forEach((b) => {
      const active = (b.dataset.cycleFilter || "all") === activeCycle;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
    profileBtns.forEach((b) => {
      const active = (b.dataset.profileFilter || "all") === activeProfile;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const profileDef = activeProfile !== "all" ? PROFILE_MAP[activeProfile] : null;
    const visibleCycles = new Set();
    let visibleModCount = 0;

    blocks.forEach((el) => {
      const modNum = Number.parseInt(el.dataset.moduleNum || "0", 10);
      const okCycle = activeCycle === "all" || el.dataset.cycle === activeCycle;
      const okProfile = !profileDef || profileDef.modules.has(modNum);
      const show = okCycle && okProfile;
      el.hidden = !show;
      if (show) {
        visibleModCount += 1;
        visibleCycles.add(el.dataset.cycle);
      }
    });

    banners.forEach((el) => {
      const c = el.dataset.cycleBanner;
      el.hidden = !visibleCycles.has(c);
    });

    if (statusEl) {
      if (profileDef && activeCycle === "all") {
        statusEl.textContent = `${profileDef.label} : ${visibleModCount} modules sélectionnés — ${profileDef.desc}`;
        statusEl.hidden = false;
      } else if (profileDef && activeCycle !== "all") {
        statusEl.textContent = `${profileDef.label} · Cycle ${activeCycle} : ${visibleModCount} module${visibleModCount > 1 ? "s" : ""} affiché${visibleModCount > 1 ? "s" : ""}.`;
        statusEl.hidden = false;
      } else {
        statusEl.hidden = true;
      }
    }
  };

  cycleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCycle = btn.dataset.cycleFilter || "all";
      apply();
    });
  });

  profileBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeProfile = btn.dataset.profileFilter || "all";
      if (activeProfile !== "all") activeCycle = "all";
      apply();
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  if (window.__maraichageBooted) return;
  window.__maraichageBooted = true;

  initMobileHeader();
  initNavDropdowns();
  initStarterPaths();
  initHomeCycleFilter();
  initPrintButton();
  initLogoutButtons();
  initHomeProgress();
  initChapterReadToggle();
  initFieldMission();
  initChapterReadingUX();
  initBackToTop();
  initLightbox();
  initAnonymousDashboard();
  initAuthForms();
  initGlossarySearch();
  initAutoSync();
  initServiceWorker();

  import("./search.js")
    .then((mod) => {
      mod.initReadingPreferences();
      mod.initGlobalSearch();
      mod.initInlineGlossaryTooltips();
      mod.initChapterGardenHint();
    })
    .catch(() => {});
});
