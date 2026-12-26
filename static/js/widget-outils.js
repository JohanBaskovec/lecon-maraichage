import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus, shuffleArray } from "./widget-common.js";

const TOOLS = [
  { id: "grelinette", name: "Grelinette", hint: "Aération profonde" },
  { id: "rateau", name: "Râteau droit", hint: "Nivelage & surface" },
  { id: "sarcloir", name: "Sarcloir oscillant", hint: "Désherbage fin" },
  { id: "plantoir", name: "Plantoir en T", hint: "Repiquage précis" },
  { id: "cordeau", name: "Cordeau", hint: "Alignement" },
  { id: "arrosoir", name: "Arrosoir à pomme", hint: "Pluie douce" },
];

const SCENARIOS = [
  {
    prompt:
      "Votre planche est légèrement tassée après les pluies d'hiver. Vous voulez l'aérer sur 20 cm avant le printemps sans déranger les étages de vie du sol.",
    answer: "grelinette",
    explain:
      "La grelinette fissure et soulève la terre verticalement sans retourner les couches et en préservant l'essentiel du réseau de galeries des vers de terre.",
  },
  {
    prompt:
      "Dix jours après un semis de carottes, des centaines de minuscules herbes de 1 cm pointent entre vos rangs. Vous voulez les couper en 3 minutes sans vous baisser.",
    answer: "sarcloir",
    explain:
      "Le sarcloir oscillant tranche ces plantules au stade cotylédons (juste après le stade « fil blanc ») juste sous la surface, en travaillant debout d'un léger mouvement de va-et-vient.",
  },
  {
    prompt:
      "Vous venez de semer de toutes petites graines de laitue à 2–3 mm de profondeur. Il faut mouiller la terre sans déplacer les graines ni former de croûte.",
    answer: "arrosoir",
    explain:
      "L'arrosoir équipé de sa pomme fine (trous orientés vers le haut !) dépose une pluie douce qui respecte les graines les plus légères.",
  },
  {
    prompt:
      "Après le passage de la grelinette, la planche présente encore de petites mottes et des creux. Il faut la rendre bien plane avant de semer.",
    answer: "rateau",
    explain:
      "Le râteau droit en acier rigide casse les mottes de surface, écarte les cailloux et prépare un lit de semence parfaitement nivelé.",
  },
  {
    prompt:
      "Vous avez 30 petits plants de poireaux à racines nues à repiquer proprement à 10 cm de profondeur le long de votre rang.",
    answer: "plantoir",
    explain:
      "Le plantoir en T ouvre d'un seul geste un trou profond et régulier adapté aux poireaux, puis permet de ramener délicatement la terre contre les racines.",
  },
];

const MIN_PASS_SCORE = 4;

function mountOutilsWidget() {
  const host = document.querySelector('[data-widget="outils-gestes"]');
  if (!host) return;

  let index = 0;
  let score = 0;
  let answered = false;
  let completed = isExerciseCompletedLocal("outils-gestes");

  function render(focusSelector = null) {
    if (index >= SCENARIOS.length) {
      renderFinish(focusSelector);
      return;
    }

    const sc = SCENARIOS[index];
    const shuffledTools = shuffleArray(TOOLS);
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier interactif • Mises en situation terrain</p>
          <h3>Quel outil choisissez-vous ?</h3>
        </div>
        <span class="lab-badge ${completed ? "is-done" : ""}" aria-live="polite">
          ${completed ? "✓ Atelier validé" : `Situation ${index + 1} / ${SCENARIOS.length}`}
        </span>
      </div>

      <p class="scenario-progress">Score actuel : ${score} / ${SCENARIOS.length} (minimum ${MIN_PASS_SCORE} / ${SCENARIOS.length} pour valider)</p>
      <blockquote class="scenario-prompt">${escapeHtml(sc.prompt)}</blockquote>

      <div class="tool-choices">
        ${shuffledTools
          .map(
            (t) => `
          <button type="button" class="tool-choice-btn" data-tool="${t.id}">
            <strong>${escapeHtml(t.name)}</strong>
            <small>${escapeHtml(t.hint)}</small>
          </button>`
          )
          .join("")}
      </div>

      <div class="scenario-feedback" id="outils-feedback" aria-live="polite" hidden></div>
      <div id="outils-next-wrap" hidden>
        <button type="button" class="btn btn-primary btn-sm" id="outils-next-btn">
          ${index + 1 < SCENARIOS.length ? "Situation suivante →" : "Voir mon bilan →"}
        </button>
      </div>
    `;

    answered = false;

    host.querySelectorAll(".tool-choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        const chosen = btn.dataset.tool;
        const ok = chosen === sc.answer;
        if (ok) score += 1;

        host.querySelectorAll(".tool-choice-btn").forEach((b) => {
          b.disabled = true;
          if (b.dataset.tool === sc.answer) b.classList.add("is-correct");
          else if (b.dataset.tool === chosen && !ok) b.classList.add("is-wrong");
        });

        const fb = host.querySelector("#outils-feedback");
        fb.hidden = false;
        fb.className = `scenario-feedback ${ok ? "is-ok" : "is-err"}`;
        const rightName = TOOLS.find((t) => t.id === sc.answer)?.name || sc.answer;
        fb.innerHTML = ok
          ? `<strong>✓ Exact — ${escapeHtml(rightName)} !</strong> ${escapeHtml(sc.explain)}`
          : `<strong>✕ Pas tout à fait : le bon réflexe est « ${escapeHtml(rightName)} ».</strong> ${escapeHtml(sc.explain)}`;

        const nextWrap = host.querySelector("#outils-next-wrap");
        nextWrap.hidden = false;
        host.querySelector("#outils-next-btn").addEventListener("click", () => {
          index += 1;
          render(index < SCENARIOS.length ? ".tool-choice-btn" : "#outils-replay-btn");
        });
        restoreFocus(host, "#outils-next-btn");
      });
    });

    restoreFocus(host, focusSelector);
  }

  function renderFinish(focusSelector = null) {
    const passed = score >= MIN_PASS_SCORE;
    if (passed && !completed) {
      completed = true;
      recordExerciseComplete("outils-gestes", { score, total: SCENARIOS.length });
    }
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier interactif • Bilan</p>
          <h3>Réflexes d'outillage : ${score} / ${SCENARIOS.length}</h3>
        </div>
        <span class="lab-badge ${completed ? "is-done" : ""}" aria-live="polite">
          ${completed ? "✓ Atelier validé" : `${MIN_PASS_SCORE} / ${SCENARIOS.length} requis`}
        </span>
      </div>
      <p style="margin:0 0 1.2rem;color:var(--ink-soft);" aria-live="polite">
        ${
          score === SCENARIOS.length
            ? "Sans faute ! Vous savez déjà choisir le bon outil traditionnel pour chaque geste clé au potager."
            : passed
              ? "Bien joué ! Cet atelier est validé dans votre carnet de bord. Vous pouvez le rejouer à tout moment pour viser le sans-faute."
              : `Il faut obtenir au moins ${MIN_PASS_SCORE} / ${SCENARIOS.length} pour valider cet atelier. Relisez le rôle de chaque outil et retentez votre chance !`
        }
      </p>
      <button type="button" class="btn btn-secondary btn-sm" id="outils-replay-btn">Rejouer les 5 situations</button>
    `;
    host.querySelector("#outils-replay-btn").addEventListener("click", () => {
      index = 0;
      score = 0;
      render(".tool-choice-btn");
    });

    restoreFocus(host, focusSelector);
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountOutilsWidget);
