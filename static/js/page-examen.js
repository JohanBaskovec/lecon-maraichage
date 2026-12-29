import { escapeHtml } from "./app.js";

const EXAM_BEST_KEY = "maraichage_exam_best_v1";
const EXAM_NAME_KEY = "maraichage_exam_name_v1";
const EXAM_LENGTH = 32;
const passScoreFor = (total) => Math.ceil(Math.max(1, Number(total) || EXAM_LENGTH) * 0.8);

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getModuleNumber(q) {
  const raw = String(q.chapter_number || "1.1").split(".")[0];
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : 1;
}

function pickBalancedExamQuestions(bank) {
  const eligible = bank.filter((q) => q.kind === "choice" || q.kind === "boolean");
  const byModule = new Map();
  for (const q of eligible) {
    const mod = getModuleNumber(q);
    if (!byModule.has(mod)) byModule.set(mod, []);
    byModule.get(mod).push(q);
  }

  // Shuffle questions inside each module once
  const queues = new Map();
  for (const [mod, list] of byModule.entries()) {
    queues.set(mod, shuffle(list));
  }

  const chosen = [];
  const target = Math.min(EXAM_LENGTH, eligible.length);
  const modules = Array.from(queues.keys()).sort((a, b) => a - b);

  // Round 1: pick 1 question from every module so all 32 modules are covered
  for (const mod of modules) {
    const list = queues.get(mod);
    if (list && list.length > 0 && chosen.length < target) {
      chosen.push(list.shift());
    }
  }

  // Round 2+: fill remaining slots evenly via round-robin across shuffled modules
  let added = true;
  while (chosen.length < target && added) {
    added = false;
    for (const mod of shuffle(modules)) {
      if (chosen.length >= target) break;
      const list = queues.get(mod);
      if (list && list.length > 0) {
        chosen.push(list.shift());
        added = true;
      }
    }
  }

  return shuffle(chosen);
}

function loadBestExam() {
  try {
    const raw = JSON.parse(localStorage.getItem(EXAM_BEST_KEY) || "null");
    if (!raw || typeof raw !== "object") return null;
    const score = Number(raw.score);
    const total = Number(raw.total);
    if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0) return null;
    return { score, total, date: typeof raw.date === "string" ? raw.date : "" };
  } catch {
    return null;
  }
}

function saveBestExam(entry) {
  try {
    const prev = loadBestExam();
    if (!prev || entry.score >= prev.score) {
      localStorage.setItem(EXAM_BEST_KEY, JSON.stringify(entry));
    }
  } catch {}
}

function getMention(score, total) {
  const pct = total > 0 ? (score / total) * 100 : 0;
  if (pct >= 93) return "Mention Très Bien avec félicitations";
  if (pct >= 86) return "Mention Bien";
  if (pct >= 80) return "Certifié — Maître du Sol Vivant";
  return "En progression";
}

function formatTodayFr(isoDate) {
  const d = isoDate ? new Date(isoDate) : new Date();
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

(function initExamPage() {
  const mount = document.getElementById("exam-mount");
  const bankEl = document.getElementById("exam-bank-data");
  const userNameEl = document.getElementById("exam-user-name");
  if (!mount || !bankEl) return;

  let bank = [];
  try {
    bank = JSON.parse(bankEl.textContent || "[]");
  } catch {
    mount.innerHTML = `<p class="empty-state">Impossible de charger la banque de questions.</p>`;
    return;
  }

  let defaultName = "";
  try {
    defaultName = JSON.parse(userNameEl?.textContent || '""') || "";
  } catch {}
  try {
    defaultName = localStorage.getItem(EXAM_NAME_KEY) || defaultName;
  } catch {}

  let mode = "intro"; // "intro" | "running" | "results"
  let questions = [];
  let index = 0;
  let answers = []; // { q, ok, pickedLabel, correctLabel }
  let recipientName = defaultName;
  let showOnlySavedDiploma = false;

  function buildOptions(q) {
    if (q.kind === "boolean") {
      return [
        { label: "Vrai", ok: q.answer === true },
        { label: "Faux", ok: q.answer === false },
      ];
    }
    const opts = (q.options || []).map((label, idx) => ({
      label,
      ok: idx === q.correct_index,
    }));
    return shuffle(opts);
  }

  let currentOptions = [];
  let currentPicked = null;

  function startExam() {
    questions = pickBalancedExamQuestions(bank);
    if (questions.length === 0) return;
    index = 0;
    answers = [];
    currentPicked = null;
    currentOptions = questions.length > 0 ? buildOptions(questions[0]) : [];
    showOnlySavedDiploma = false;
    mode = "running";
    render();
  }

  function renderDiplomaBlock(score, total, dateIso) {
    const displayName = (recipientName || "").trim() || "Jardinier·ère du Sol Vivant";
    const mention = getMention(score, total);
    const pct = Math.round((score / Math.max(1, total)) * 100);
    return `
      <div class="diploma-controls no-print">
        <label class="diploma-name-field">
          <span>Nom affiché sur votre diplôme :</span>
          <input type="text" id="diploma-name-input" maxlength="80" value="${escapeHtml(recipientName)}" placeholder="Prénom Nom" />
        </label>
        <button type="button" class="btn btn-primary" id="print-diploma-btn">Imprimer / Enregistrer en PDF (A4)</button>
      </div>

      <article class="diploma-card" id="diploma-card" aria-label="Diplôme Maître du Sol Vivant">
        <div class="diploma-inner">
          <div class="diploma-seal" aria-hidden="true">
            <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
              <circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3"/>
              <circle cx="32" cy="32" r="21" stroke="currentColor" stroke-width="1.5"/>
              <path d="M32 45V24M32 33c-7-1-11-6-11-12 7 0 11 4 11 12Zm0-4c7-1 11-6 11-12-7 0-11 4-11 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <p class="diploma-eyebrow">L'Atelier du Sol Vivant · Cours complet de maraîchage biologique manuel</p>
          <h2 class="diploma-title">Diplôme de Maîtrise</h2>
          <p class="diploma-subtitle">« Maître du Sol Vivant »</p>
          <p class="diploma-lead">Décerné avec honneur à</p>
          <p class="diploma-recipient" id="diploma-recipient-display">${escapeHtml(displayName)}</p>
          <p class="diploma-body">
            Pour avoir validé avec succès le Grand Examen Final couvrant les <strong>32 modules</strong> et <strong>131 chapitres</strong> du programme : pédologie vivante, botanique, semis &amp; pépinière, arboriculture &amp; viticulture bio, jardin-forêt, cultures vivrières &amp; autonomie calorique, greffage, biocontrôle fondé sur les preuves, micro-ferme, foncier &amp; droit rural, forêt, clôtures &amp; hydrologie, élevage paysan &amp; reproduction, cueillette &amp; mycologie sûre, artisanat utilitaire, habitat autonome &amp; phytoépuration, atelier pratique, résilience de crise et vie collective.
          </p>
          <div class="diploma-meta">
            <div><span>Score obtenu</span><strong>${score} / ${total} (${pct} %)</strong></div>
            <div><span>Distinction</span><strong>${escapeHtml(mention)}</strong></div>
            <div><span>Délivré le</span><strong>${escapeHtml(formatTodayFr(dateIso))}</strong></div>
          </div>
          <div class="diploma-footer">
            <span>maraichage.johanbaskovec.fr</span>
            <span>Formation libre &amp; agroécologique</span>
          </div>
        </div>
      </article>
    `;
  }

  function bindDiplomaEvents() {
    const input = document.getElementById("diploma-name-input");
    const display = document.getElementById("diploma-recipient-display");
    const printBtn = document.getElementById("print-diploma-btn");
    input?.addEventListener("input", () => {
      recipientName = input.value;
      try {
        localStorage.setItem(EXAM_NAME_KEY, recipientName);
      } catch {}
      if (display) {
        display.textContent = recipientName.trim() || "Jardinier·ère du Sol Vivant";
      }
    });
    printBtn?.addEventListener("click", () => {
      document.body.classList.add("printing-diploma");
      window.addEventListener(
        "afterprint",
        () => document.body.classList.remove("printing-diploma"),
        { once: true }
      );
      window.print();
    });
  }

  function render() {
    const best = loadBestExam();

    if (mode === "intro") {
      mount.innerHTML = `
        <div class="exam-intro-card no-print">
          <div class="exam-rules-grid">
            <div class="exam-rule"><strong>32 questions</strong><span>1 question par module (32 modules)</span></div>
            <div class="exam-rule"><strong>Seuil : 26 / 32</strong><span>80 % requis pour obtenir le diplôme</span></div>
            <div class="exam-rule"><strong>PDF A4 imprimable</strong><span>Certificat nominatif « Maître du Sol Vivant »</span></div>
          </div>
          ${
            best
              ? `<p class="exam-best-pill">Meilleur score enregistré sur cet appareil : <strong>${best.score} / ${best.total}</strong> (${escapeHtml(getMention(best.score, best.total))}) le ${escapeHtml(formatTodayFr(best.date))}</p>`
              : ""
          }
          <div class="exam-intro-actions">
            <button type="button" class="btn btn-primary" id="start-exam-btn">Commencer l'examen (32 questions)</button>
            ${
              best && best.score >= passScoreFor(best.total)
                ? `<button type="button" class="btn btn-secondary" id="view-saved-diploma-btn">Afficher / Imprimer mon diplôme</button>`
                : ""
            }
          </div>
        </div>
        ${
          showOnlySavedDiploma && best && best.score >= passScoreFor(best.total)
            ? renderDiplomaBlock(best.score, best.total, best.date)
            : ""
        }
      `;

      document.getElementById("start-exam-btn")?.addEventListener("click", startExam);
      document.getElementById("view-saved-diploma-btn")?.addEventListener("click", () => {
        showOnlySavedDiploma = true;
        render();
        document.getElementById("diploma-card")?.scrollIntoView({ behavior: "smooth" });
      });
      if (showOnlySavedDiploma) bindDiplomaEvents();
      return;
    }

    if (mode === "running") {
      const q = questions[index];
      const modNum = getModuleNumber(q);
      const pct = Math.round(((index + (currentPicked !== null ? 1 : 0)) / questions.length) * 100);
      const scoreSoFar = answers.filter((a) => a.ok).length;

      mount.innerHTML = `
        <div class="exam-q-card">
          <div class="exam-progress-head">
            <span class="tag tag-ok">Question ${index + 1} / ${questions.length}</span>
            <span class="tag tag-muted">Module ${modNum} · Ch. ${escapeHtml(q.chapter_number || "")}</span>
            <span class="exam-score-live">Score actuel : <strong>${scoreSoFar}</strong></span>
          </div>
          <div class="exam-progress-track" aria-hidden="true">
            <div class="exam-progress-fill" style="width:${pct}%"></div>
          </div>

          ${
            q.image
              ? `<div class="exam-q-media"><img src="/static/img/${escapeHtml(q.image)}" alt="" loading="lazy" /></div>`
              : ""
          }

          <h2 class="exam-q-prompt">${escapeHtml(q.prompt)}</h2>

          <div class="aux-options">
            ${currentOptions
              .map((opt, idx) => {
                let cls = "";
                if (currentPicked !== null) {
                  if (idx === currentPicked) cls = opt.ok ? "is-correct" : "is-wrong";
                  else if (opt.ok) cls = "is-reveal";
                }
                return `
                  <button type="button" class="aux-opt-btn ${cls}" data-exam-opt="${idx}" ${
                    currentPicked !== null ? "disabled" : ""
                  }>
                    ${escapeHtml(opt.label)}
                  </button>`;
              })
              .join("")}
          </div>

          <div aria-live="polite">
            ${
              currentPicked !== null
                ? `<div class="lab-diagnosis ${currentOptions[currentPicked]?.ok ? "is-ok" : "is-warn"}">
                     <p><strong>${currentOptions[currentPicked]?.ok ? "✓ Exact !" : "✗ À revoir :"}</strong> ${escapeHtml(q.explanation || "")}</p>
                   </div>`
                : ""
            }
          </div>

          <div class="lab-actions-row">
            ${
              currentPicked !== null
                ? `<button type="button" class="btn btn-primary" id="exam-next-btn">${
                    index < questions.length - 1 ? "Question suivante →" : "Voir mes résultats & mon diplôme →"
                  }</button>`
                : ""
            }
            <button type="button" class="btn btn-secondary" id="exam-quit-btn">Abandonner</button>
          </div>
        </div>
      `;

      mount.querySelectorAll("[data-exam-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (currentPicked !== null) return;
          const idx = Number(btn.dataset.examOpt);
          currentPicked = idx;
          const picked = currentOptions[idx];
          const correct = currentOptions.find((o) => o.ok);
          answers.push({
            q,
            ok: Boolean(picked?.ok),
            pickedLabel: picked?.label || "",
            correctLabel: correct?.label || "",
          });
          render();
          document.getElementById("exam-next-btn")?.focus({ preventScroll: true });
        });
      });

      document.getElementById("exam-next-btn")?.addEventListener("click", () => {
        if (index < questions.length - 1) {
          index += 1;
          currentPicked = null;
          currentOptions = buildOptions(questions[index]);
          render();
        } else {
          const score = answers.filter((a) => a.ok).length;
          saveBestExam({ score, total: questions.length, date: new Date().toISOString() });
          mode = "results";
          render();
        }
      });

      document.getElementById("exam-quit-btn")?.addEventListener("click", () => {
        mode = "intro";
        render();
      });
      return;
    }

    // Results screen
    const total = answers.length;
    const score = answers.filter((a) => a.ok).length;
    const passThreshold = passScoreFor(total);
    const passed = score >= passThreshold;
    const missed = answers.filter((a) => !a.ok);
    const todayIso = new Date().toISOString();

    mount.innerHTML = `
      <div class="exam-results-card no-print">
        <div class="challenge-score-hero">
          <div class="challenge-score-circle">
            <strong>${score}</strong>
            <span>/ ${total}</span>
          </div>
          <div>
            <p class="eyebrow">${passed ? "Certification validée !" : "Encore un petit effort !"}</p>
            <h2>${escapeHtml(getMention(score, total))}</h2>
            <p>${
              passed
                ? "Bravo ! Vous maîtrisez l'ensemble du programme de maraîchage biologique manuel. Personnalisez votre nom ci-dessous et imprimez ou enregistrez votre diplôme A4."
                : `Vous avez obtenu ${score} / ${total}. Le diplôme est débloqué à partir de ${passThreshold} / ${total} (80 %). Révisez les chapitres signalés ci-dessous puis retentez votre chance !`
            }</p>
          </div>
        </div>

        <div class="exam-intro-actions">
          <button type="button" class="btn btn-primary" id="retry-exam-btn">Repasser un nouvel examen (30 nouvelles questions)</button>
          <a class="btn btn-secondary" href="/carnet">Retour au carnet de bord</a>
        </div>

        ${
          missed.length > 0
            ? `<details class="challenge-recap-details" open>
                 <summary>Points à réviser (${missed.length} question${missed.length > 1 ? "s" : ""})</summary>
                 <ol class="challenge-recap-list">
                   ${missed
                     .map(
                       (m) => `
                       <li>
                         <strong>Ch. ${escapeHtml(m.q.chapter_number || "")} — ${escapeHtml(m.q.prompt)}</strong>
                         <p>Bonne réponse : <strong>${escapeHtml(m.correctLabel)}</strong></p>
                         <p>${escapeHtml(m.q.explanation || "")} <a href="/cours/${escapeHtml(m.q.chapter_slug)}">Relire le chapitre →</a></p>
                       </li>`
                     )
                     .join("")}
                 </ol>
               </details>`
            : ""
        }
      </div>

      ${passed ? renderDiplomaBlock(score, total, todayIso) : ""}
    `;

    document.getElementById("retry-exam-btn")?.addEventListener("click", startExam);
    if (passed) bindDiplomaEvents();
  }

  render();
})();
