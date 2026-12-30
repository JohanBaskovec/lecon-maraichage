import { escapeHtml, recordQuizAttempt, setChapterRead } from "./app.js";

function deterministicShuffle(steps) {
  // Reorder steps predictably so they never start already solved.
  const indexed = steps.map((text, idx) => ({ text, origIdx: idx }));
  if (indexed.length >= 4) {
    return [indexed[2], indexed[0], indexed[3], indexed[1], ...indexed.slice(4)];
  }
  return indexed.slice().reverse();
}

function shuffleChoices(options) {
  const indexed = options.map((text, origIdx) => ({ text, origIdx }));
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  return indexed;
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function mountQuiz() {
  const mount = document.getElementById("quiz-mount");
  const dataEl = document.getElementById("quiz-data");
  if (!mount || !dataEl) return;

  let quiz;
  try {
    quiz = JSON.parse(dataEl.textContent || "null");
  } catch {
    return;
  }
  if (!quiz || !Array.isArray(quiz.questions) || quiz.questions.length === 0) return;

  const chapterSlug = mount.dataset.chapterSlug;
  const orderState = new Map();
  const choiceOrder = new Map();
  let submitted = false;

  // Bind delegated click handler ONCE on mount so resetting the quiz never duplicates listeners.
  mount.addEventListener("click", (e) => {
    if (submitted) return;
    const upBtn = e.target.closest("[data-move-up]");
    const downBtn = e.target.closest("[data-move-down]");
    if (!upBtn && !downBtn) return;

    const isUp = Boolean(upBtn);
    const qid = isUp ? upBtn.dataset.moveUp : downBtn.dataset.moveDown;
    const pos = Number((upBtn || downBtn).dataset.pos);
    const list = orderState.get(qid);
    if (!list) return;

    const swapWith = isUp ? pos - 1 : pos + 1;
    if (swapWith < 0 || swapWith >= list.length) return;
    [list[pos], list[swapWith]] = [list[swapWith], list[pos]];

    const ol = mount.querySelector(`[data-order-list="${CSS.escape(qid)}"]`);
    if (ol) {
      ol.innerHTML = renderOrderItems(qid, list);
      // Restore keyboard focus to the moved item's control (or sibling if it hit the edge).
      const dirAttr = isUp ? "data-move-up" : "data-move-down";
      const altAttr = isUp ? "data-move-down" : "data-move-up";
      const targetBtn =
        ol.querySelector(`[${dirAttr}="${CSS.escape(qid)}"][data-pos="${swapWith}"]:not([disabled])`) ||
        ol.querySelector(`[${altAttr}="${CSS.escape(qid)}"][data-pos="${swapWith}"]:not([disabled])`);
      targetBtn?.focus({ preventScroll: true });
    }
  });

  function resetQuestionState() {
    submitted = false;
    orderState.clear();
    choiceOrder.clear();
    for (const q of quiz.questions) {
      if (q.kind === "order") {
        orderState.set(q.id, deterministicShuffle(q.steps));
      } else if (q.kind === "choice") {
        choiceOrder.set(q.id, shuffleChoices(q.options));
      }
    }
  }

  function render() {
    resetQuestionState();
    const questionsHtml = quiz.questions
      .map((q, idx) => renderQuestion(q, idx))
      .join("");

    mount.innerHTML = `
      <div class="quiz-box">
        <p class="lab-kicker">Validation des acquis</p>
        <h2 id="quiz-heading">${escapeHtml(quiz.title)}</h2>
        <p class="quiz-intro">${escapeHtml(quiz.intro)}</p>
        <form id="quiz-form" novalidate>
          ${questionsHtml}
          <div id="quiz-validation-warn" class="form-alert" role="alert" hidden></div>
          <div class="quiz-actions">
            <button type="submit" class="btn btn-primary" id="quiz-submit-btn">Vérifier mes réponses</button>
            <button type="button" class="btn btn-secondary" id="quiz-reset-btn" hidden>Refaire le contrôle</button>
          </div>
          <div id="quiz-summary" aria-live="polite" hidden></div>
        </form>
      </div>
    `;

    attachFormListeners();
  }

  function renderQuestion(q, idx) {
    const num = idx + 1;
    const imgHtml = q.image
      ? `<figure class="quiz-q-figure"><img src="/static/img/${escapeHtml(
          q.image
        )}" alt="Planche botanique d'observation" loading="lazy" decoding="async"></figure>`
      : "";

    if (q.kind === "choice") {
      const shuffled = choiceOrder.get(q.id) || [];
      const body = `<div class="quiz-options">${shuffled
        .map(
          (item) => `
          <label class="quiz-option" data-orig-index="${item.origIdx}">
            <input type="radio" name="q_${escapeHtml(q.id)}" value="${item.origIdx}">
            <span>${escapeHtml(item.text)}</span>
          </label>`
        )
        .join("")}</div>`;
      return `
        <div class="quiz-question" data-question-id="${escapeHtml(q.id)}">
          <fieldset class="quiz-fieldset">
            <legend class="quiz-q-title">${num}. ${escapeHtml(q.prompt)}</legend>
            ${imgHtml}
            ${body}
          </fieldset>
          <div class="quiz-explanation" data-explanation="${escapeHtml(q.id)}" hidden></div>
        </div>
      `;
    }

    if (q.kind === "boolean") {
      const body = `
        <div class="quiz-bool-row">
          <label class="quiz-option" data-bool="true">
            <input type="radio" name="q_${escapeHtml(q.id)}" value="true">
            <span>Vrai</span>
          </label>
          <label class="quiz-option" data-bool="false">
            <input type="radio" name="q_${escapeHtml(q.id)}" value="false">
            <span>Faux</span>
          </label>
        </div>`;
      return `
        <div class="quiz-question" data-question-id="${escapeHtml(q.id)}">
          <fieldset class="quiz-fieldset">
            <legend class="quiz-q-title">${num}. ${escapeHtml(q.prompt)}</legend>
            ${imgHtml}
            ${body}
          </fieldset>
          <div class="quiz-explanation" data-explanation="${escapeHtml(q.id)}" hidden></div>
        </div>
      `;
    }

    const items = orderState.get(q.id) || [];
    const body = `<ol class="order-list" data-order-list="${escapeHtml(q.id)}">${renderOrderItems(
      q.id,
      items
    )}</ol>`;
    return `
      <div class="quiz-question" data-question-id="${escapeHtml(q.id)}">
        <p class="quiz-q-title">${num}. ${escapeHtml(q.prompt)}</p>
        ${imgHtml}
        ${body}
        <div class="quiz-explanation" data-explanation="${escapeHtml(q.id)}" hidden></div>
      </div>
    `;
  }

  function renderOrderItems(qid, items) {
    return items
      .map(
        (item, idx) => `
        <li class="order-item">
          <span class="order-num">${idx + 1}.</span>
          <span class="order-text">${escapeHtml(item.text)}</span>
          <span class="order-btns">
            <button type="button" class="order-move-btn" data-move-up="${escapeHtml(qid)}" data-pos="${idx}" aria-label="Monter l'étape ${idx + 1}" ${idx === 0 ? "disabled" : ""}>↑</button>
            <button type="button" class="order-move-btn" data-move-down="${escapeHtml(qid)}" data-pos="${idx}" aria-label="Descendre l'étape ${idx + 1}" ${idx === items.length - 1 ? "disabled" : ""}>↓</button>
          </span>
        </li>`
      )
      .join("");
  }

  function attachFormListeners() {
    const form = document.getElementById("quiz-form");
    const submitBtn = document.getElementById("quiz-submit-btn");
    const resetBtn = document.getElementById("quiz-reset-btn");
    const summaryEl = document.getElementById("quiz-summary");
    const warnEl = document.getElementById("quiz-validation-warn");
    if (!form) return;

    resetBtn?.addEventListener("click", () => {
      render();
      mount.scrollIntoView({ behavior: "auto", block: "start" });
    });

    form.addEventListener("change", (e) => {
      const qBox = e.target.closest(".quiz-question");
      if (qBox) qBox.classList.remove("is-unanswered");
      if (warnEl) warnEl.hidden = true;
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      // Check for unanswered choice / boolean questions before grading
      const missingBoxes = [];
      for (const q of quiz.questions) {
        const container = mount.querySelector(`[data-question-id="${CSS.escape(q.id)}"]`);
        if (!container) continue;
        container.classList.remove("is-unanswered");
        if (q.kind === "choice" || q.kind === "boolean") {
          const checked = form.querySelector(`input[name="q_${CSS.escape(q.id)}"]:checked`);
          if (!checked) {
            container.classList.add("is-unanswered");
            missingBoxes.push(container);
          }
        }
      }

      if (missingBoxes.length > 0) {
        if (warnEl) {
          const n = missingBoxes.length;
          warnEl.textContent =
            n === 1
              ? "Il reste 1 question sans réponse : complétez-la avant de vérifier."
              : `Il reste ${n} questions sans réponse : complétez-les avant de vérifier.`;
          warnEl.hidden = false;
        }
        missingBoxes[0].scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "center",
        });
        return;
      }

      if (warnEl) warnEl.hidden = true;
      submitted = true;

      let score = 0;
      const total = quiz.questions.length;
      const missedIds = [];
      const submittedAnswers = {};

      for (const q of quiz.questions) {
        const container = mount.querySelector(`[data-question-id="${CSS.escape(q.id)}"]`);
        const expEl = mount.querySelector(`[data-explanation="${CSS.escape(q.id)}"]`);
        if (!container || !expEl) continue;

        let isCorrect = false;
        let extraHtml = "";

        if (q.kind === "choice") {
          const checked = form.querySelector(`input[name="q_${CSS.escape(q.id)}"]:checked`);
          const selected = checked ? Number(checked.value) : -1;
          submittedAnswers[q.id] = selected;
          isCorrect = selected === q.correct_index;

          container.querySelectorAll(".quiz-option").forEach((lbl) => {
            const origIdx = Number(lbl.dataset.origIndex);
            lbl.classList.remove("is-correct", "is-wrong");
            if (origIdx === q.correct_index) lbl.classList.add("is-correct");
            else if (origIdx === selected) lbl.classList.add("is-wrong");
          });
        } else if (q.kind === "boolean") {
          const checked = form.querySelector(`input[name="q_${CSS.escape(q.id)}"]:checked`);
          const selected = checked ? checked.value === "true" : null;
          submittedAnswers[q.id] = selected;
          isCorrect = selected === q.answer;

          container.querySelectorAll(".quiz-option").forEach((lbl) => {
            const val = lbl.dataset.bool === "true";
            lbl.classList.remove("is-correct", "is-wrong");
            if (val === q.answer) lbl.classList.add("is-correct");
            else if (val === selected) lbl.classList.add("is-wrong");
          });
        } else if (q.kind === "order") {
          const list = orderState.get(q.id) || [];
          submittedAnswers[q.id] = list.map((item) => item.origIdx);
          isCorrect = list.every((item, idx) => item.origIdx === idx);
          const ol = container.querySelector(".order-list");
          if (ol) {
            ol.querySelectorAll(".order-item").forEach((li, idx) => {
              li.style.borderColor =
                list[idx]?.origIdx === idx ? "var(--forest)" : "var(--terracotta)";
            });
          }
          if (!isCorrect && Array.isArray(q.steps)) {
            extraHtml = `<ol class="quiz-expected-order">${q.steps
              .map((s) => `<li>${escapeHtml(s)}</li>`)
              .join("")}</ol>`;
          }
        }

        if (isCorrect) {
          score += 1;
        } else {
          missedIds.push(q.id);
        }

        expEl.hidden = false;
        expEl.className = `quiz-explanation ${isCorrect ? "is-ok" : "is-err"}`;
        expEl.innerHTML = `<strong>${isCorrect ? "✓ Bonne réponse." : "✕ À revoir."}</strong> ${escapeHtml(
          q.explanation
        )}${extraHtml}`;
      }

      // Disable inputs after submission until reset
      form.querySelectorAll("input, .order-move-btn").forEach((el) => {
        el.disabled = true;
      });
      if (submitBtn) submitBtn.hidden = true;
      if (resetBtn) resetBtn.hidden = false;

      // Authoritative server-side grading & persistence (falls back cleanly to localStorage if offline)
      let persistedByServer = false;
      try {
        const res = await fetch(`/api/v1/quizzes/${encodeURIComponent(chapterSlug)}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: submittedAnswers }),
        });
        if (res.ok) {
          const srv = await res.json();
          if (typeof srv.score === "number") score = srv.score;
          if (srv.progress) persistedByServer = true;
        }
      } catch {
        // Offline fallback below
      }

      if (summaryEl) {
        const perfect = score === total;
        const readBtn = document.getElementById("toggle-read-btn");
        const alreadyRead = readBtn?.dataset.completed === "true";
        const nextLink = document.querySelector(".chapter-pager .pager-next");
        const nextHref = nextLink?.getAttribute("href") || "";
        const nextIsChapter = nextHref.startsWith("/cours/");
        const nextTitle = nextLink?.querySelector("strong")?.textContent?.trim() || "";

        let actionRowHtml = "";
        if (!alreadyRead) {
          const ctaLabel = nextIsChapter
            ? "✓ Marquer comme lu et passer au chapitre suivant →"
            : "✓ Marquer ce chapitre comme lu";
          actionRowHtml = `<div class="quiz-next-row"><button type="button" class="btn btn-primary btn-sm" id="quiz-mark-next-btn">${escapeHtml(
            ctaLabel
          )}</button></div>`;
        } else if (nextHref) {
          actionRowHtml = `<div class="quiz-next-row"><a class="btn btn-primary btn-sm" href="${escapeHtml(
            nextHref
          )}">${nextIsChapter ? `Chapitre suivant : ${escapeHtml(nextTitle)} →` : "Ouvrir mon carnet de bord →"}</a></div>`;
        }

        summaryEl.hidden = false;
        summaryEl.className = `quiz-result-banner ${perfect ? "" : "needs-review"}`;
        summaryEl.innerHTML =
          (perfect
            ? `<strong>Score parfait : ${score} / ${total} !</strong> Toutes les notions clés de ce chapitre sont acquises.`
            : `<strong>Résultat : ${score} / ${total}.</strong> Relisez les explications ci-dessus — les questions à consolider sont enregistrées dans votre <a href="/carnet">carnet de bord</a>.`) +
          actionRowHtml;

        const markNextBtn = summaryEl.querySelector("#quiz-mark-next-btn");
        markNextBtn?.addEventListener("click", async () => {
          markNextBtn.disabled = true;
          try {
            await setChapterRead(chapterSlug, true);
            if (readBtn) {
              readBtn.dataset.completed = "true";
              readBtn.textContent = "✓ Chapitre lu";
              readBtn.classList.add("btn-completed");
              readBtn.classList.remove("btn-primary");
            }
            const tocStatus = document.getElementById("toc-read-status");
            if (tocStatus) tocStatus.textContent = "✓ Chapitre marqué comme lu";
            const hint = document.getElementById("completion-hint");
            if (hint) hint.textContent = "Bravo ! Ce chapitre est enregistré dans votre carnet de bord.";

            if (nextIsChapter && nextHref) {
              window.location.href = nextHref;
            } else {
              markNextBtn.textContent = "✓ Chapitre marqué comme lu";
            }
          } catch {
            markNextBtn.disabled = false;
          }
        });
      }

      const tocScore = document.getElementById("toc-quiz-score");
      if (tocScore) {
        const prevMatch = (tocScore.textContent || "").match(/(\d+)\s*\/\s*(\d+)/);
        const prevBest = prevMatch ? Number(prevMatch[1]) : -1;
        const best = Math.max(prevBest, score);
        tocScore.textContent = `Meilleur score : ${best} / ${total}`;
      }

      if (!persistedByServer) {
        try {
          await recordQuizAttempt(chapterSlug, score, total, missedIds);
        } catch {
          // Handled with localStorage fallback inside recordQuizAttempt.
        }
      }
    });
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountQuiz);
