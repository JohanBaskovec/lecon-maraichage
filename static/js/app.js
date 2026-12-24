const STORAGE_KEY = "maraichage_local_progress_v1";

export function isAuthenticated() {
  return document.body.dataset.authenticated === "true";
}

export function loadLocalProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { read_chapters: [], completed_exercises: [], quizzes: {} };
    }
    const parsed = JSON.parse(raw);
    return {
      read_chapters: Array.isArray(parsed.read_chapters) ? parsed.read_chapters : [],
      completed_exercises: Array.isArray(parsed.completed_exercises) ? parsed.completed_exercises : [],
      quizzes: parsed.quizzes && typeof parsed.quizzes === "object" ? parsed.quizzes : {},
    };
  } catch {
    return { read_chapters: [], completed_exercises: [], quizzes: {} };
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
    Object.keys(p.quizzes).length > 0
  );
}

export function buildSyncPayload() {
  const p = loadLocalProgress();
  const quizzes = Object.entries(p.quizzes).map(([slug, q]) => ({
    chapter_slug: slug,
    score: Number(q.last_score ?? q.best_score ?? 0),
    total: Number(q.total ?? 0),
    missed_ids: Array.isArray(q.last_missed_ids) ? q.last_missed_ids : [],
  }));
  return {
    read_chapters: p.read_chapters,
    completed_exercises: p.completed_exercises,
    quizzes,
  };
}

export function clearLocalProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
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

export async function recordQuizAttempt(slug, score, total, missedIds) {
  if (isAuthenticated()) {
    const res = await fetch(`/api/v1/quizzes/${encodeURIComponent(slug)}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ score, total, missed_ids: missedIds }),
    });
    if (!res.ok) throw new Error("Impossible d'enregistrer le contrôle.");
    return (await res.json()).progress;
  } else {
    const local = loadLocalProgress();
    const prev = local.quizzes[slug];
    local.quizzes[slug] = {
      chapter_slug: slug,
      best_score: prev ? Math.max(prev.best_score, score) : score,
      total,
      attempts: prev ? prev.attempts + 1 : 1,
      last_score: score,
      last_missed_ids: missedIds,
      last_attempt_at: new Date().toISOString(),
    };
    saveLocalProgress(local);
    return local;
  }
}

export async function recordExerciseComplete(exerciseId, details = {}) {
  if (isAuthenticated()) {
    // Also update the in-DOM server list so same-page re-renders stay accurate.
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
    const res = await fetch(`/api/v1/exercises/${encodeURIComponent(exerciseId)}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ details }),
    });
    if (!res.ok) return null;
    return (await res.json()).progress;
  } else {
    const local = loadLocalProgress();
    if (!local.completed_exercises.includes(exerciseId)) {
      local.completed_exercises.push(exerciseId);
      saveLocalProgress(local);
    }
    return local;
  }
}

/**
 * Checks whether an exercise is already completed, both for anonymous visitors (localStorage)
 * and authenticated users (server-rendered data-completed-exercises attribute on the chapter shell).
 */
export function isExerciseCompletedLocal(exerciseId) {
  if (isAuthenticated()) {
    const shell = document.querySelector("[data-completed-exercises]");
    if (!shell) return false;
    try {
      const list = JSON.parse(shell.dataset.completedExercises || "[]");
      return Array.isArray(list) && list.includes(exerciseId);
    } catch {
      return false;
    }
  }
  return loadLocalProgress().completed_exercises.includes(exerciseId);
}

/* ---------- Page Initializers ---------- */

function initLogoutButtons() {
  const ids = ["logout-btn", "auth-page-logout-btn"];
  for (const id of ids) {
    const btn = document.getElementById(id);
    if (!btn) continue;
    btn.addEventListener("click", async () => {
      await fetch("/api/v1/auth/logout", { method: "POST" });
      window.location.href = "/";
    });
  }
}

function initHomeProgress() {
  const summaryBox = document.getElementById("home-progress-summary");
  if (!summaryBox) return;

  const publishedCount = Number(summaryBox.dataset.publishedCount || 0);
  const progressText = document.getElementById("home-progress-text");
  const progressBar = document.getElementById("home-progress-bar");
  const heroCta = document.getElementById("hero-start-cta");

  if (!isAuthenticated()) {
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
  } else {
    const text = progressText?.textContent || "0 / 1";
    const m = text.match(/(\d+)\s*\/\s*(\d+)/);
    if (m && progressBar) {
      const done = Number(m[1]);
      const tot = Number(m[2]);
      progressBar.style.width = tot > 0 ? `${Math.round((done / tot) * 100)}%` : "0%";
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
      tocQuizScore.textContent = `Meilleur score : ${q.best_score} / ${q.total}`;
    }
  }

  btn.addEventListener("click", async () => {
    const next = btn.dataset.completed !== "true";
    btn.disabled = true;
    try {
      await setChapterRead(slug, next);
      applyState(next);
    } catch (err) {
      alert(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      btn.disabled = false;
    }
  });
}

function initChapterReadingUX() {
  const bar = document.getElementById("reading-progress-bar");
  const article = document.querySelector(".chapter-article");
  if (bar && article) {
    const updateBar = () => {
      const rect = article.getBoundingClientRect();
      const total = Math.max(1, article.offsetHeight - window.innerHeight * 0.75);
      const passed = Math.max(0, -rect.top);
      const pct = Math.min(100, Math.round((passed / total) * 100));
      bar.style.width = `${pct}%`;
    };
    window.addEventListener("scroll", updateBar, { passive: true });
    window.addEventListener("resize", updateBar, { passive: true });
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
          item.link.classList.toggle("is-active", item.el.id === id);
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
  const figures = document.querySelectorAll(".plate-figure img, .diagram-figure svg.edu-svg");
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

  function close() {
    modal.hidden = true;
    stage.innerHTML = "";
    document.body.classList.remove("lightbox-open");
  }

  function openWith(el) {
    const figure = el.closest("figure");
    const captionText = figure?.querySelector("figcaption")?.textContent?.trim() || "";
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
    el.setAttribute("title", "Cliquer pour agrandir");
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
    if (e.key === "Escape" && !modal.hidden) close();
  });
}

function initAnonymousDashboard() {
  const root = document.getElementById("dashboard-root");
  if (!root || isAuthenticated()) return;

  const catalogEl = document.getElementById("dashboard-catalog");
  if (!catalogEl) return;
  const catalog = JSON.parse(catalogEl.textContent || "[]");
  const local = loadLocalProgress();
  const readSet = new Set(local.read_chapters);
  const exSet = new Set(local.completed_exercises);

  let readCount = 0;
  let exDoneTotal = 0;
  let exTotal = 0;
  const missedCards = [];

  for (const ch of catalog) {
    const tr = document.querySelector(`tr[data-dash-slug="${ch.slug}"]`);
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
        const cls = q.best_score === q.total ? "tag-ok" : "tag-warn";
        const plural = q.attempts > 1 ? "s" : "";
        quizCell.innerHTML = `<span class="tag ${cls}">${q.best_score} / ${q.total} (${q.attempts} essai${plural})</span>`;
      }
    }

    const q = local.quizzes[ch.slug];
    if (q && Array.isArray(q.last_missed_ids) && q.last_missed_ids.length > 0) {
      const qMap = new Map(ch.questions.map((item) => [item.id, item]));
      for (const missedId of q.last_missed_ids) {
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
  const missedEl = document.getElementById("dash-missed-count");
  if (readEl) readEl.textContent = `${readCount} / ${catalog.length}`;
  if (exEl) exEl.textContent = `${exDoneTotal} / ${exTotal}`;
  if (missedEl) missedEl.textContent = String(missedCards.length);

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
  if (regForm && loginForm) {
    const errorBox = document.getElementById("auth-error");
    const noticeBox = document.getElementById("local-sync-notice");

    if (hasLocalProgress() && noticeBox) {
      noticeBox.hidden = false;
      noticeBox.textContent =
        "Progression locale détectée sur cet appareil : elle sera importée automatiquement dans votre compte.";
    }

    function showError(msg) {
      if (!errorBox) return;
      errorBox.hidden = !msg;
      errorBox.textContent = msg || "";
    }

    document.querySelectorAll("[data-auth-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.authTab;
        document.querySelectorAll("[data-auth-tab]").forEach((t) => {
          const active = t.dataset.authTab === target;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", active ? "true" : "false");
        });
        regForm.hidden = target !== "register";
        loginForm.hidden = target !== "login";
        showError("");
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
        const res = await fetch("/api/v1/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username,
            display_name,
            password,
            local_progress: hasLocalProgress() ? buildSyncPayload() : null,
          }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          showError(body.error || "Impossible de créer le compte.");
          return;
        }
        clearLocalProgress();
        window.location.href = "/carnet";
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
        const res = await fetch("/api/v1/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username,
            password,
            local_progress: hasLocalProgress() ? buildSyncPayload() : null,
          }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          showError(body.error || "Connexion impossible.");
          return;
        }
        clearLocalProgress();
        window.location.href = "/carnet";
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
    const heading = document.getElementById("account-display-heading");
    const navName = document.getElementById("nav-display-name");
    if (heading) heading.textContent = body.user.display_name;
    if (navName) navName.textContent = body.user.display_name;
    setAccountMsg("Nom affiché mis à jour !", "");
  });

  passwordForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    setAccountMsg("", "");
    const current_password = passwordForm.current_password.value;
    const new_password = passwordForm.new_password.value;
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
    setAccountMsg("Mot de passe modifié avec succès !", "");
  });

  deleteForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    setAccountMsg("", "");
    const password = deleteForm.password.value;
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
    window.location.href = "/";
  });
}

function initGlossarySearch() {
  const input = document.getElementById("glossary-search");
  const cards = Array.from(document.querySelectorAll(".glossary-card"));
  const countEl = document.getElementById("glossary-count");
  const emptyEl = document.getElementById("glossary-empty");
  const catBtns = Array.from(document.querySelectorAll("[data-glossary-cat]"));
  if (!input || cards.length === 0) return;

  let activeCat = "all";

  function applyFilter() {
    const q = input.value
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    let shown = 0;

    for (const card of cards) {
      const cat = card.dataset.category || "";
      const hay = (card.dataset.search || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      const match = (activeCat === "all" || cat === activeCat) && (!q || hay.includes(q));
      card.hidden = !match;
      if (match) shown += 1;
    }

    if (countEl) {
      countEl.textContent = `${shown} notion${shown > 1 ? "s" : ""} affichée${shown > 1 ? "s" : ""}`;
    }
    if (emptyEl) emptyEl.hidden = shown > 0;
  }

  input.addEventListener("input", applyFilter);
  catBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.dataset.glossaryCat;
      catBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      applyFilter();
    });
  });
}

export function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

document.addEventListener("DOMContentLoaded", () => {
  initLogoutButtons();
  initHomeProgress();
  initChapterReadToggle();
  initChapterReadingUX();
  initLightbox();
  initAnonymousDashboard();
  initAuthForms();
  initGlossarySearch();
});
