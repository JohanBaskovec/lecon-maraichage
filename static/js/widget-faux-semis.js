import { isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus } from "./widget-common.js";

function simulateStaleSeedbed(prep, depth, weather) {
  // Base weed pressure on a 4 m² carrot bed (percentage of initial surface stock)
  let weedsAfter = 100;
  let weedingMinutes = 90;
  let explanation = "";

  if (prep === "direct") {
    weedsAfter = 100;
    weedingMinutes = 95;
    explanation =
      "Sans faux-semis, les adventices germent en 5 jours alors que vos carottes mettent 18 jours à sortir : le rang est vite envahi et il faudra désherber à la main brin par brin.";
  } else if (depth === "profond") {
    weedsAfter = 92;
    weedingMinutes = 85;
    explanation =
      "Piège classique ! Vous avez bien fait lever la première vague, mais en creusant à 15 cm au lieu de 2 cm, vous avez remonté en pleine lumière des milliers de graines dormantes : tout est à recommencer !";
  } else if (weather === "pluie") {
    weedsAfter = 58;
    weedingMinutes = 52;
    explanation =
      "La profondeur de 2 cm était excellente, mais sarcler sur terre mouillée juste avant la pluie permet à la moitié des jeunes adventices de se repiquer toutes seules ! Choisissez un après-midi sec et ensoleillé.";
  } else {
    weedsAfter = 18;
    weedingMinutes = 16;
    explanation =
      "Faux-semis parfait ! La vague de surface a germé à J10, votre passage ultra-superficiel à 2 cm au soleil l'a grillée en deux heures sans remonter aucune graine profonde : vous divisez le désherbage par 5 !";
  }

  const success = prep === "faux" && depth === "surface" && weather === "sec";
  return { weedsAfter, weedingMinutes, explanation, success };
}

function mountFauxSemisWidget() {
  const host = document.querySelector('[data-widget="simulateur-faux-semis"]');
  if (!host) return;

  let prep = "direct";
  let depth = "profond";
  let weather = "pluie";
  let done = isExerciseCompletedLocal("simulateur-faux-semis");

  function render(focusSelector = null) {
    const res = simulateStaleSeedbed(prep, depth, weather);
    const isDirect = prep === "direct";
    if (res.success && !done) {
      done = true;
      recordExerciseComplete("simulateur-faux-semis", { weedsAfter: res.weedsAfter });
    }

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur • Planche de carottes (4 m²)</p>
          <h3>Divisez la pression des adventices par 5</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" id="faux-semis-badge" aria-live="polite">
          ${done ? "✓ Technique maîtrisée" : "Défi en cours"}
        </span>
      </div>

      <p class="lab-intro">
        <strong>Objectif :</strong> préparez votre planche de carottes pour faire tomber la levée d'adventices sous <strong>25 %</strong> (et le temps de désherbage à <strong>20 minutes ou moins</strong>).
      </p>

      <div class="water-control-group">
        <p class="water-control-label">1. Préparation avant le semis de carottes</p>
        <div class="choice-pills">
          <button type="button" class="pill-btn ${prep === "direct" ? "is-active" : ""}" aria-pressed="${prep === "direct" ? "true" : "false"}" data-prep="direct">
            Semer directement le jour même
          </button>
          <button type="button" class="pill-btn ${prep === "faux" ? "is-active" : ""}" aria-pressed="${prep === "faux" ? "true" : "false"}" data-prep="faux">
            Faux-semis : arroser à vide et attendre 14 jours
          </button>
        </div>
      </div>

      <div class="water-control-group" style="${isDirect ? "opacity:0.52;" : ""}">
        <p class="water-control-label">2. Profondeur du passage d'outil avant le vrai semis${isDirect ? " <em>(activez le faux-semis ci-dessus)</em>" : ""}</p>
        <div class="choice-pills">
          <button type="button" class="pill-btn ${depth === "profond" ? "is-active" : ""}" aria-pressed="${depth === "profond" ? "true" : "false"}" data-depth="profond" ${isDirect ? "disabled" : ""}>
            Travailler profond (15 cm) pour « nettoyer à fond »
          </button>
          <button type="button" class="pill-btn ${depth === "surface" ? "is-active" : ""}" aria-pressed="${depth === "surface" ? "true" : "false"}" data-depth="surface" ${isDirect ? "disabled" : ""}>
            Scalper au sarcloir oscillant à 2 cm maximum
          </button>
        </div>
      </div>

      <div class="water-control-group" style="${isDirect ? "opacity:0.52;" : ""}">
        <p class="water-control-label">3. Météo choisie le jour du sarclage${isDirect ? " <em>(activez le faux-semis ci-dessus)</em>" : ""}</p>
        <div class="choice-pills">
          <button type="button" class="pill-btn ${weather === "pluie" ? "is-active" : ""}" aria-pressed="${weather === "pluie" ? "true" : "false"}" data-weather="pluie" ${isDirect ? "disabled" : ""}>
            Temps humide / juste avant une averse
          </button>
          <button type="button" class="pill-btn ${weather === "sec" ? "is-active" : ""}" aria-pressed="${weather === "sec" ? "true" : "false"}" data-weather="sec" ${isDirect ? "disabled" : ""}>
            Après-midi sec, chaud et ensoleillé
          </button>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-card ${res.weedsAfter <= 25 ? "is-good" : "is-bad"}">
          <span>Pression d'adventices</span>
          <strong>${res.weedsAfter} %</strong>
        </div>
        <div class="kpi-card ${res.weedingMinutes <= 20 ? "is-good" : "is-bad"}">
          <span>Désherbage manuel / mois</span>
          <strong>~${res.weedingMinutes} min</strong>
        </div>
        <div class="kpi-card ${!isDirect && depth === "surface" ? "is-good" : "is-bad"}">
          <span>${isDirect ? "Stock de surface" : "Graines profondes"}</span>
          <strong>${
            isDirect
              ? "Non éliminé !"
              : depth === "surface"
                ? "Restent endormies"
                : "Réveillées !"
          }</strong>
        </div>
      </div>

      <div class="lab-diagnosis ${res.success ? "is-ok" : "is-warn"}" aria-live="polite">
        <p>${res.explanation}</p>
      </div>
    `;

    host.querySelectorAll("[data-prep]").forEach((btn) => {
      btn.addEventListener("click", () => {
        prep = btn.dataset.prep;
        render(`[data-prep="${prep}"]`);
      });
    });
    host.querySelectorAll("[data-depth]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        depth = btn.dataset.depth;
        render(`[data-depth="${depth}"]`);
      });
    });
    host.querySelectorAll("[data-weather]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        weather = btn.dataset.weather;
        render(`[data-weather="${weather}"]`);
      });
    });

    restoreFocus(host, focusSelector);
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountFauxSemisWidget);
