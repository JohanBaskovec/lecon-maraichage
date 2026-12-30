import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

/**
 * Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Restore keyboard focus cleanly after a widget re-render.
 */
export function restoreFocus(host, selector) {
  if (!selector) return;
  const target = host.querySelector(selector);
  if (target && !target.disabled) {
    target.focus({ preventScroll: true });
  }
}

/**
 * Reusable accessible tabbed case-diagnosis workshop engine.
 * Used by widget-entretien, widget-auxiliaires, widget-taille, and widget-maladies.
 */
export function mountCaseQuizWidget({
  widgetId,
  exerciseId = widgetId,
  kicker = "",
  heading = "",
  tablistLabel = "Choisir un cas",
  tabPrefix = "Cas",
  nextLabel = "Cas suivant →",
  resetLabel = "Recommencer",
  minPassScore,
  passMessage,
  failMessage,
  cases,
}) {
  const effectiveMinPass =
    typeof minPassScore === "number" ? minPassScore : Math.max(1, cases.length - 1);
  const host = document.querySelector(`[data-widget="${widgetId}"]`);
  if (!host) return;

  let current = 0;
  let answers = new Map();
  let shuffledOptions = new Map();
  let done = isExerciseCompletedLocal(exerciseId);

  function buildShuffledOptions() {
    shuffledOptions = new Map();
    for (const item of cases) {
      shuffledOptions.set(item.id, shuffleArray(item.options));
    }
  }

  buildShuffledOptions();

  function render(focusSelector = null) {
    const c = cases[current];
    const opts = shuffledOptions.get(c.id) || c.options;
    const picked = answers.get(c.id);
    let score = 0;
    for (const item of cases) {
      const idx = answers.get(item.id);
      const itemOpts = shuffledOptions.get(item.id) || item.options;
      if (idx !== undefined && itemOpts[idx]?.ok) score += 1;
    }

    if (answers.size === cases.length && score >= effectiveMinPass && !done) {
      done = true;
      recordExerciseComplete(exerciseId, { score, total: cases.length });
    }

    const panelId = `${widgetId}-panel`;
    const activeTabId = `${widgetId}-tab-${current}`;

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">${escapeHtml(kicker)}</p>
          <h3>${escapeHtml(heading)}</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Atelier validé" : `${score} / ${cases.length} juste${score > 1 ? "s" : ""}`}
        </span>
      </div>

      <div class="case-tabs" role="tablist" aria-label="${escapeHtml(tablistLabel)}">
        ${cases
          .map((item, idx) => {
            const ans = answers.get(item.id);
            const itemOpts = shuffledOptions.get(item.id) || item.options;
            const cls =
              ans === undefined ? "" : itemOpts[ans]?.ok ? "is-solved" : "is-wrong";
            const isSelected = idx === current;
            return `
              <button
                type="button"
                id="${widgetId}-tab-${idx}"
                role="tab"
                aria-selected="${isSelected ? "true" : "false"}"
                aria-controls="${panelId}"
                tabindex="${isSelected ? "0" : "-1"}"
                class="case-tab ${isSelected ? "is-active" : ""} ${cls}"
                data-case="${idx}"
              >
                ${escapeHtml(tabPrefix)} ${idx + 1}
              </button>`;
          })
          .join("")}
      </div>

      <div class="aux-card" id="${panelId}" role="tabpanel" aria-labelledby="${activeTabId}">
        <h4>${escapeHtml(c.title)}</h4>
        <p class="aux-scene">${escapeHtml(c.scene)}</p>

        <div class="aux-options">
          ${opts
            .map((opt, idx) => {
              let stateCls = "";
              if (picked !== undefined) {
                if (idx === picked) stateCls = opt.ok ? "is-correct" : "is-wrong";
                else if (opt.ok) stateCls = "is-reveal";
              }
              return `
                <button type="button" class="aux-opt-btn ${stateCls}" data-opt="${idx}" ${
                  picked !== undefined ? "disabled" : ""
                }>
                  ${escapeHtml(opt.label)}
                </button>`;
            })
            .join("")}
        </div>

        <div aria-live="polite">
          ${
            picked !== undefined
              ? `<div class="lab-diagnosis ${opts[picked]?.ok ? "is-ok" : "is-warn"}">
                   <p>${escapeHtml(opts[picked]?.feedback || "")}</p>
                 </div>`
              : ""
          }
        </div>
      </div>

      <div class="lab-actions-row">
        ${
          current < cases.length - 1
            ? `<button type="button" class="btn btn-primary" data-action="next">${escapeHtml(nextLabel)}</button>`
            : ""
        }
        ${
          answers.size === cases.length || current === cases.length - 1
            ? `<button type="button" class="btn btn-secondary" data-action="reset">${escapeHtml(resetLabel)}</button>`
            : ""
        }
        ${
          answers.size === cases.length
            ? `<span class="aux-score-note" aria-live="polite">${escapeHtml(
                score >= effectiveMinPass
                  ? typeof passMessage === "function"
                    ? passMessage(score, cases.length)
                    : passMessage
                  : typeof failMessage === "function"
                    ? failMessage(score, cases.length, effectiveMinPass)
                    : failMessage
              )}</span>`
            : ""
        }
      </div>
    `;

    const tabs = Array.from(host.querySelectorAll('[role="tab"]'));
    tabs.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        current = idx;
        render(`#${widgetId}-tab-${idx}`);
      });
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const dir = e.key === "ArrowRight" ? 1 : -1;
          current = (idx + dir + cases.length) % cases.length;
          render(`#${widgetId}-tab-${current}`);
        }
      });
    });

    host.querySelectorAll("[data-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (answers.has(c.id)) return;
        answers.set(c.id, Number(btn.dataset.opt));
        const nextFocus =
          current < cases.length - 1 ? '[data-action="next"]' : '[data-action="reset"]';
        render(nextFocus);
      });
    });

    host.querySelector('[data-action="next"]')?.addEventListener("click", () => {
      current = Math.min(cases.length - 1, current + 1);
      render(`#${widgetId}-tab-${current}`);
    });

    host.querySelector('[data-action="reset"]')?.addEventListener("click", () => {
      answers = new Map();
      current = 0;
      buildShuffledOptions();
      render(`#${widgetId}-tab-0`);
    });

    restoreFocus(host, focusSelector);
  }

  render();
}
