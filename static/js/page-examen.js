import { escapeHtml } from "./app.js";

const EXAM_BEST_KEY = "maraichage_exam_best_v1";
const EXAM_TRACKS_BEST_KEY = "maraichage_exam_tracks_best_v2";
const EXAM_NAME_KEY = "maraichage_exam_name_v1";

const EXAM_TRACKS = [
  {
    id: "express",
    shortLabel: "Express (32 q.)",
    title: "Examen Express — « Maître du Sol Vivant »",
    diplomaTitle: "Diplôme de Maîtrise",
    diplomaSubtitle: "« Maître du Sol Vivant »",
    length: 32,
    modules: null, // All 32 modules (1/module)
    badge: "32 modules",
    desc: "1 question équilibrée par module sur les 32 modules du cours. Idéal pour un premier bilan complet en ~15 minutes.",
    diplomaBody:
      "Pour avoir validé avec succès l'Examen Express couvrant les <strong>32 modules</strong> et <strong>150 chapitres</strong> du programme : sol vivant, botanique, maraîchage 4 saisons, génétique paysanne, verger &amp; agrumes, vivrier, micro-ferme &amp; trésorerie, forêt, élevage paysan, pêche, cueillette, mycologie, artisanat, habitat, atelier et sécurité rurale.",
  },
  {
    id: "grand",
    shortLabel: "Grand Examen (64 q.)",
    title: "Grand Examen Encyclopédique — « Grand Maître du Sol Vivant »",
    diplomaTitle: "Grand Diplôme Encyclopédique",
    diplomaSubtitle: "« Grand Maître du Sol Vivant »",
    length: 64,
    modules: null, // All 32 modules (2/module)
    badge: "Épreuve intégrale",
    desc: "L'épreuve reine : 2 questions tirées dans chacun des 32 modules (64 questions au total, seuil 52 / 64). Pour valider une maîtrise complète des 150 chapitres.",
    diplomaBody:
      "Pour avoir réussi le <strong>Grand Examen Encyclopédique (64 questions — 2 par module)</strong> couvrant l'intégralité des <strong>32 modules</strong> et <strong>150 chapitres</strong> de L'Atelier du Sol Vivant : agronomie, climat 2050, génétique, arboriculture, vivrier, économie agricole, forêt, élevage, savoir-faire, écoconstruction, électronique, sécurité incendie/OLD et gouvernance collective.",
  },
  {
    id: "spec-maraichage",
    shortLabel: "Spé. Maraîchage (20 q.)",
    title: "Diplôme de Spécialité — Maraîchage Bio-Intensif & Sol Vivant",
    diplomaTitle: "Diplôme de Spécialité",
    diplomaSubtitle: "« Spécialiste Maraîchage Bio-Intensif & Sol Vivant »",
    length: 20,
    modules: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19, 20, 21, 22],
    badge: "Cycles 1–3 · Potager & Pro",
    desc: "Sol vivant, planches permanentes, semis, pépinière, greffage, serre bioclimatique, génétique paysanne, climat 2050, micro-ferme, BFR et commercialisation.",
    diplomaBody:
      "Pour avoir validé la spécialité <strong>Maraîchage Bio-Intensif &amp; Sol Vivant</strong> (Modules 1 à 15 et 18 à 22) : pédologie, outillage manuel, rotations, pépinière, biocontrôle, serre froide et bioclimatique, génétique paysanne, climat 2050, pilotage financier (BFR/EBE) et commercialisation en circuits courts.",
  },
  {
    id: "spec-verger",
    shortLabel: "Spé. Verger & Vivrier (20 q.)",
    title: "Diplôme de Spécialité — Verger, Vigne, Vivrier & Forêt",
    diplomaTitle: "Diplôme de Spécialité",
    diplomaSubtitle: "« Spécialiste Verger, Vivrier & Agroforesterie »",
    length: 20,
    modules: [15, 16, 17, 18, 24],
    badge: "Arbres & Calories",
    desc: "Porte-greffes, taille douce, greffage ligneux, vigne PIWI, agrumes/olivier, jardin-forêt, céréales, légumineuses, nutrition hivernale, haies, trognes et hydrologie.",
    diplomaBody:
      "Pour avoir validé la spécialité <strong>Verger, Vivrier &amp; Agroforesterie</strong> (Modules 15, 16, 17, 18 et 24) : arboriculture fruitière bio, taille et greffage, viticulture naturelle, agrumes et olivier, autonomie calorique et micronutritionnelle (nixtamalisation), cultures spécialisées, forêt paysanne et gestion hydrologique.",
  },
  {
    id: "spec-elevage",
    shortLabel: "Spé. Élevage & Pêche (20 q.)",
    title: "Diplôme de Spécialité — Élevage Paysan, Apiculture & Pêche",
    diplomaTitle: "Diplôme de Spécialité",
    diplomaSubtitle: "« Spécialiste Élevage Paysan & Apiculture »",
    length: 20,
    modules: [24, 25],
    badge: "Cycle 4 · Animaux",
    desc: "Fumiers, basse-cour, volailles rustiques, ruminants, porc plein air, chiens de troupeau, apiculture, reproduction, réglementation sanitaire et pêche durable.",
    diplomaBody:
      "Pour avoir validé la spécialité <strong>Élevage Paysan, Apiculture &amp; Pêche Durable</strong> (Modules 24 et 25) : conduite sanitaire et bien-être des volailles et ruminants, pâturage tournant, apiculture et lutte anti-Varroa, chiens de travail, gestion d'étang, protocole ikejime et cadres réglementaires agricoles.",
  },
  {
    id: "spec-savoirfaire",
    shortLabel: "Spé. Cueillette & Artisanat (20 q.)",
    title: "Diplôme de Spécialité — Cueillette, Cuisine & Artisanat Rural",
    diplomaTitle: "Diplôme de Spécialité",
    diplomaSubtitle: "« Spécialiste Savoir-faire, Conserves & Artisanat »",
    length: 20,
    modules: [10, 23, 27, 28],
    badge: "Transformation & Mains",
    desc: "Lactofermentation, stérilisation pH 4,6, four à pain, fumage, laiterie, levain, cueillette sauvage, mycologie sûre, herboristerie galénique, vannerie, couture, bois & métal.",
    diplomaBody:
      "Pour avoir validé la spécialité <strong>Savoir-faire Alimentaires, Cueillette &amp; Artisanat</strong> (Modules 10, 23, 27 et 28) : sécurité pH 4,6, fermentations, four à bois et fumage à froid, fromagerie, levain, botanique et mycologie sûres, galénique, droguerie chimique, vannerie, couture/cuir et atelier bois/métal manuel.",
  },
  {
    id: "spec-habitat",
    shortLabel: "Spé. Habitat & Sécurité (20 q.)",
    title: "Diplôme de Spécialité — Habitat Autonome, Atelier & Sécurité",
    diplomaTitle: "Diplôme de Spécialité",
    diplomaSubtitle: "« Spécialiste Habitat Autonome, Atelier & Sécurité »",
    length: 20,
    modules: [26, 29, 30, 31, 32],
    badge: "Cycle 5 · Bâti & Résilience",
    desc: "Feu & bois sec, solaire DC/AC, eau/phytoépuration, écoconstruction, chaux & couverture, électronique & BMS LiFePO₄, DTU 24.1, OLD 50 m, secours PSC et collectif.",
    diplomaBody:
      "Pour avoir validé la spécialité <strong>Habitat Autonome, Atelier &amp; Sécurité Rurale</strong> (Modules 26 et 29 à 32) : énergie sobre, hydraulique, phytoépuration, isolation perspirante, maçonnerie à la chaux et toiture, réparation électronique et sécurité LiFePO₄/BMS, fumisterie DTU 24.1, défense contre les feux de forêt (OLD), premiers secours et résilience collective.",
  },
];

const TRACK_BY_ID = Object.fromEntries(EXAM_TRACKS.map((t) => [t.id, t]));
const passScoreFor = (total) => Math.ceil(Math.max(1, Number(total) || 32) * 0.8);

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

function pickBalancedExamQuestions(bank, track) {
  const allowedMods = Array.isArray(track.modules) ? new Set(track.modules) : null;
  const eligible = bank.filter((q) => {
    if (q.kind !== "choice" && q.kind !== "boolean") return false;
    if (allowedMods && !allowedMods.has(getModuleNumber(q))) return false;
    return true;
  });

  const byModule = new Map();
  for (const q of eligible) {
    const mod = getModuleNumber(q);
    if (!byModule.has(mod)) byModule.set(mod, []);
    byModule.get(mod).push(q);
  }

  const queues = new Map();
  for (const [mod, list] of byModule.entries()) {
    queues.set(mod, shuffle(list));
  }

  const chosen = [];
  const target = Math.min(track.length, eligible.length);
  const modules = Array.from(queues.keys()).sort((a, b) => a - b);

  // Round 1 (+ Round 2 for 64q): cover every target module evenly first
  const minRounds = target >= modules.length * 2 ? 2 : 1;
  for (let r = 0; r < minRounds; r++) {
    for (const mod of modules) {
      const list = queues.get(mod);
      if (list && list.length > 0 && chosen.length < target) {
        chosen.push(list.shift());
      }
    }
  }

  // Remaining slots via shuffled round-robin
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

function loadTrackBests() {
  const map = {};
  try {
    const rawV2 = JSON.parse(localStorage.getItem(EXAM_TRACKS_BEST_KEY) || "{}");
    if (rawV2 && typeof rawV2 === "object") {
      Object.assign(map, rawV2);
    }
  } catch {}
  // Migrate legacy v1 express score if present (only 32-question express runs)
  if (!map.express) {
    try {
      const legacy = JSON.parse(localStorage.getItem(EXAM_BEST_KEY) || "null");
      if (legacy && Number.isFinite(Number(legacy.score)) && Number(legacy.total) === 32) {
        map.express = {
          score: Number(legacy.score),
          total: Number(legacy.total),
          date: typeof legacy.date === "string" ? legacy.date : "",
        };
      }
    } catch {}
  }
  return map;
}

function saveTrackBest(trackId, entry) {
  const map = loadTrackBests();
  const prev = map[trackId];
  const prevPct = prev && prev.total > 0 ? prev.score / prev.total : -1;
  const nextPct = entry.total > 0 ? entry.score / entry.total : 0;
  if (!prev || nextPct >= prevPct) {
    map[trackId] = entry;
    try {
      localStorage.setItem(EXAM_TRACKS_BEST_KEY, JSON.stringify(map));
      if (trackId === "express") {
        localStorage.setItem(EXAM_BEST_KEY, JSON.stringify(entry));
      }
    } catch {}
  }
}

function getMention(score, total) {
  const pct = total > 0 ? (score / total) * 100 : 0;
  if (pct >= 93) return "Mention Très Bien avec félicitations";
  if (pct >= 86) return "Mention Bien";
  if (pct >= 80) return "Certifié — Validation officielle";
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

  let selectedTrackId = "express";
  let mode = "intro"; // "intro" | "running" | "results"
  let questions = [];
  let index = 0;
  let answers = [];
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

  function currentTrack() {
    return TRACK_BY_ID[selectedTrackId] || EXAM_TRACKS[0];
  }

  function startExam() {
    const track = currentTrack();
    questions = pickBalancedExamQuestions(bank, track);
    if (questions.length === 0) return;
    index = 0;
    answers = [];
    currentPicked = null;
    currentOptions = questions.length > 0 ? buildOptions(questions[0]) : [];
    showOnlySavedDiploma = false;
    mode = "running";
    render();
  }

  function renderDiplomaBlock(track, score, total, dateIso) {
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

      <article class="diploma-card" id="diploma-card" aria-label="${escapeHtml(track.diplomaTitle)}">
        <div class="diploma-inner">
          <div class="diploma-seal" aria-hidden="true">
            <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
              <circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3"/>
              <circle cx="32" cy="32" r="21" stroke="currentColor" stroke-width="1.5"/>
              <path d="M32 45V24M32 33c-7-1-11-6-11-12 7 0 11 4 11 12Zm0-4c7-1 11-6 11-12-7 0-11 4-11 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <p class="diploma-eyebrow">L'Atelier du Sol Vivant · Cours complet de maraîchage biologique &amp; autonomie</p>
          <h2 class="diploma-title">${escapeHtml(track.diplomaTitle)}</h2>
          <p class="diploma-subtitle">${escapeHtml(track.diplomaSubtitle)}</p>
          <p class="diploma-lead">Décerné avec honneur à</p>
          <p class="diploma-recipient" id="diploma-recipient-display">${escapeHtml(displayName)}</p>
          <p class="diploma-body">${track.diplomaBody}</p>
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
    const track = currentTrack();
    const bestMap = loadTrackBests();
    const best = bestMap[track.id] || null;
    const passReq = passScoreFor(track.length);

    if (mode === "intro") {
      const earnedCount = EXAM_TRACKS.filter((t) => {
        const b = bestMap[t.id];
        return b && b.score >= passScoreFor(b.total);
      }).length;

      mount.innerHTML = `
        <div class="exam-intro-card no-print">
          <div class="lab-header" style="margin-bottom:.75rem;">
            <div>
              <p class="eyebrow" style="margin:0 0 .2rem;">Choisissez votre épreuve (${earnedCount} / ${EXAM_TRACKS.length} diplômes validés sur cet appareil)</p>
              <h2 style="margin:0;">${escapeHtml(track.title)}</h2>
            </div>
          </div>

          <div class="choice-pills" role="group" aria-label="Choix du mode d'examen" style="margin-bottom:1rem;">
            ${EXAM_TRACKS.map((t) => {
              const b = bestMap[t.id];
              const ok = b && b.score >= passScoreFor(b.total);
              return `<button type="button" class="pill-btn ${t.id === selectedTrackId ? "is-active" : ""}" data-exam-track="${t.id}" aria-pressed="${t.id === selectedTrackId ? "true" : "false"}">${ok ? "✓ " : ""}${escapeHtml(t.shortLabel)}</button>`;
            }).join("")}
          </div>

          <p style="margin:0 0 1rem;color:var(--ink-soft);">${escapeHtml(track.desc)}</p>

          <div class="exam-rules-grid">
            <div class="exam-rule"><strong>${track.length} questions</strong><span>${escapeHtml(track.badge)}</span></div>
            <div class="exam-rule"><strong>Seuil : ${passReq} / ${track.length}</strong><span>80 % requis pour obtenir le diplôme</span></div>
            <div class="exam-rule"><strong>PDF A4 imprimable</strong><span>${escapeHtml(track.diplomaSubtitle)}</span></div>
          </div>

          ${
            best
              ? `<p class="exam-best-pill">Meilleur score sur cette épreuve : <strong>${best.score} / ${best.total}</strong> (${escapeHtml(getMention(best.score, best.total))}) le ${escapeHtml(formatTodayFr(best.date))}</p>`
              : ""
          }
          <div class="exam-intro-actions">
            <button type="button" class="btn btn-primary" id="start-exam-btn">Commencer l'épreuve (${track.length} questions)</button>
            ${
              best && best.score >= passScoreFor(best.total)
                ? `<button type="button" class="btn btn-secondary" id="view-saved-diploma-btn">Afficher / Imprimer mon diplôme</button>`
                : ""
            }
          </div>
        </div>
        ${
          showOnlySavedDiploma && best && best.score >= passScoreFor(best.total)
            ? renderDiplomaBlock(track, best.score, best.total, best.date)
            : ""
        }
      `;

      mount.querySelectorAll("[data-exam-track]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedTrackId = btn.dataset.examTrack;
          showOnlySavedDiploma = false;
          render();
        });
      });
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
            <span class="tag tag-ok">${escapeHtml(track.shortLabel)} · Question ${index + 1} / ${questions.length}</span>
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
            <button type="button" class="btn btn-secondary" id="exam-quit-btn">Changer d'épreuve</button>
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
          saveTrackBest(track.id, { score, total: questions.length, date: new Date().toISOString() });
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
            <p class="eyebrow">${escapeHtml(track.title)} · ${passed ? "Certification validée !" : "Encore un petit effort !"}</p>
            <h2>${escapeHtml(getMention(score, total))}</h2>
            <p>${
              passed
                ? `Bravo ! Vous avez obtenu le titre ${track.diplomaSubtitle}. Personnalisez votre nom ci-dessous et imprimez ou enregistrez votre diplôme A4.`
                : `Vous avez obtenu ${score} / ${total}. Le diplôme est débloqué à partir de ${passThreshold} / ${total} (80 %). Révisez les chapitres signalés ci-dessous puis retentez votre chance !`
            }</p>
          </div>
        </div>

        <div class="exam-intro-actions">
          <button type="button" class="btn btn-primary" id="retry-exam-btn">Repasser cette épreuve (${track.length} nouvelles questions)</button>
          <button type="button" class="btn btn-secondary" id="switch-exam-btn">Choisir une autre certification</button>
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

      ${passed ? renderDiplomaBlock(track, score, total, todayIso) : ""}
    `;

    document.getElementById("retry-exam-btn")?.addEventListener("click", startExam);
    document.getElementById("switch-exam-btn")?.addEventListener("click", () => {
      mode = "intro";
      render();
    });
    if (passed) bindDiplomaEvents();
  }

  render();
})();
