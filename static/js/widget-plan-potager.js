import {
  escapeHtml,
  isExerciseCompletedLocal,
  loadGardenProfileLocal,
  recordExerciseComplete,
  saveGardenProfilePatch,
} from "./app.js";
import { restoreFocus } from "./widget-common.js";

const ZONE_OPTIONS = [
  {
    id: "tomates-rames",
    label: "Tomates tuteurées & haricots à rames",
    height: "haute",
    family: "Solanacées / Fabacées",
    heightLabel: "Haute (1,80 m)",
    cls: "rot-fruits",
  },
  {
    id: "pommes-de-terre",
    label: "Pommes de terre buttées",
    height: "moyenne",
    family: "Solanacées",
    heightLabel: "Moyenne (60 cm)",
    cls: "rot-fruits",
  },
  {
    id: "carottes-poireaux",
    label: "Carottes & poireaux alternés",
    height: "moyenne",
    family: "Apiacées / Amaryllidacées (Allioïdées)",
    heightLabel: "Moyenne (40 cm)",
    cls: "rot-racines",
  },
  {
    id: "choux-betteraves",
    label: "Choux & betteraves sous filet",
    height: "moyenne",
    family: "Brassicacées / Amaranthacées",
    heightLabel: "Moyenne (50 cm)",
    cls: "rot-feuilles",
  },
  {
    id: "laitues-fleurs",
    label: "Laitues, radis, aromatiques & œillets d'Inde",
    height: "basse",
    family: "Astéracées / Fleurs auxiliaires",
    heightLabel: "Basse (20 cm)",
    cls: "rot-legum",
  },
];

const WEED_STRATEGIES = [
  {
    id: "motoculteur",
    label: "Passer un coup de motoculteur pour tout hacher vite",
    ok: false,
    note: "Piège ! Chaque morceau de rhizome de chiendent redonne une plante : vous multipliez le problème par dix.",
  },
  {
    id: "grelinette-extraction",
    label: "Soulever à la grelinette sur sol ressuyé et extraire les rhizomes entiers à la main",
    ok: true,
    note: "Exact ! En soulevant sans trancher puis en retirant les filaments blancs entiers (évacués hors planche et séchés à mort sur dalle/bâche, jamais laissés sur terre humide), vous assainissez durablement la planche.",
  },
  {
    id: "tonte-rase",
    label: "Simplement tondre très ras une seule fois puis semer directement",
    ok: false,
    note: "Le chiendent repart immédiatement en quelques jours depuis ses rhizomes intacts et étouffe vos semis.",
  },
];

const OPTION_MAP = Object.fromEntries(ZONE_OPTIONS.map((o) => [o.id, o]));

function evaluateLayout(beds, weedStrategy) {
  const north = OPTION_MAP[beds[0]];
  const mid1 = OPTION_MAP[beds[1]];
  const mid2 = OPTION_MAP[beds[2]];
  const south = OPTION_MAP[beds[3]];
  const chosen = [north, mid1, mid2, south];

  const issues = [];
  const bonuses = [];

  // Check unique choices
  const uniqueIds = new Set(beds);
  const allDistinct = uniqueIds.size === 4;
  if (!allDistinct) {
    issues.push("Variez vos 4 planches pour cultiver des légumes complémentaires.");
  }

  // Check North-South shading (tall must be in bed 0 = North, never south of lower beds)
  const heightRank = { haute: 3, moyenne: 2, basse: 1 };
  let shadingOk = true;
  for (let i = 0; i < 3; i++) {
    if (heightRank[chosen[i].height] < heightRank[chosen[i + 1].height]) {
      shadingOk = false;
    }
  }
  if (!shadingOk) {
    issues.push(
      "Ombrage : placez toujours les cultures les plus hautes au Nord (Planche 1) et les plus basses au Sud (Planche 4)."
    );
  } else {
    bonuses.push("Étagement Nord → Sud parfait : zéro ombre portée sur les légumes bas.");
  }

  // Check tomato next to potato (same blight)
  let blightConflict = false;
  for (let i = 0; i < 3; i++) {
    const pair = new Set([beds[i], beds[i + 1]]);
    if (pair.has("tomates-rames") && pair.has("pommes-de-terre")) {
      blightConflict = true;
    }
  }
  if (blightConflict) {
    issues.push(
      "Risque mildiou : évitez de coller les pommes de terre juste à côté des tomates (même famille Solanacées)."
    );
  }

  const hasFlowers = beds.includes("laitues-fleurs");
  if (!hasFlowers) {
    issues.push("Ajoutez une bordure basse de laitues, aromatiques et fleurs auxiliaires (au Sud).");
  } else if (beds[3] === "laitues-fleurs") {
    bonuses.push("Bordure fleurie et aromatiques au Sud : idéal pour les pollinisateurs et les syrphes.");
  }

  const weedObj = WEED_STRATEGIES.find((w) => w.id === weedStrategy) || WEED_STRATEGIES[0];
  if (!weedObj.ok) {
    issues.push(`Chiendent : ${weedObj.note}`);
  } else {
    bonuses.push("Gestion du chiendent maîtrisée sans fragmentation des rhizomes.");
  }

  const valid = allDistinct && shadingOk && !blightConflict && hasFlowers && weedObj.ok;
  return { valid, shadingOk, blightConflict, weedOk: weedObj.ok, issues, bonuses, chosen };
}

function mountPlanPotagerWidget() {
  const host = document.querySelector('[data-widget="plan-potager"]');
  if (!host) return;

  // Restore saved plan if present in garden profile
  let beds = ["laitues-fleurs", "pommes-de-terre", "tomates-rames", "carottes-poireaux"];
  let weedStrategy = "motoculteur";
  const savedProfile = loadGardenProfileLocal();
  if (savedProfile.garden_plan_json) {
    try {
      const parsed = JSON.parse(savedProfile.garden_plan_json);
      if (Array.isArray(parsed.beds) && parsed.beds.length === 4 && parsed.beds.every((id) => OPTION_MAP[id])) {
        beds = parsed.beds;
      }
      if (parsed.weedStrategy && WEED_STRATEGIES.some((w) => w.id === parsed.weedStrategy)) {
        weedStrategy = parsed.weedStrategy;
      }
    } catch {}
  }

  let done = isExerciseCompletedLocal("plan-potager");
  let checkedOnce = false;
  let savedFeedback = "";

  function render(focusSelector = null) {
    const res = evaluateLayout(beds, weedStrategy);
    const slotLabels = [
      { title: "Planche 1 — Tout au Nord", hint: "Idéal pour les cultures hautes (1,5–2 m)" },
      { title: "Planche 2 — Centre-Nord", hint: "Strate moyenne, bien ventilée" },
      { title: "Planche 3 — Centre-Sud", hint: "Strate moyenne, éloignée des tomates en cas de pommes de terre" },
      { title: "Planche 4 — Bordure Sud", hint: "Plein soleil rasant : légumes bas, aromatiques et fleurs" },
    ];

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier interactif • Conception de 4 planches Nord → Sud</p>
          <h3>Composez votre plan de potager par strates</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Plan validé" : "Défi en cours"}
        </span>
      </div>

      <p class="lab-intro">
        Placez <strong>4 cultures différentes</strong> du Nord (haut) au Sud (bas) sans créer d'ombre portée ni coller tomates et pommes de terre,
        puis choisissez la bonne méthode pour nettoyer une bordure envahie de <strong>chiendent</strong>.
      </p>

      <div class="plan-compass-bar" aria-hidden="true">
        <span>⬆ NORD (arrière du potager)</span>
        <span>☀ SUD (soleil en face)</span>
      </div>

      <div class="plan-beds-stack">
        ${beds
          .map((selectedId, idx) => {
            const opt = OPTION_MAP[selectedId];
            return `
            <div class="plan-bed-row ${opt.cls}">
              <div class="plan-bed-meta">
                <strong>${slotLabels[idx].title}</strong>
                <small>${slotLabels[idx].hint}</small>
              </div>
              <div class="plan-bed-control">
                <select id="plan-bed-${idx}" class="season-select" data-bed-idx="${idx}" aria-label="${slotLabels[idx].title}">
                  ${ZONE_OPTIONS.map(
                    (o) =>
                      `<option value="${o.id}" ${o.id === selectedId ? "selected" : ""}>${escapeHtml(
                        o.label
                      )} — ${o.heightLabel}</option>`
                  ).join("")}
                </select>
                <span class="plan-bed-fam">${escapeHtml(opt.family)}</span>
              </div>
            </div>`;
          })
          .join("")}
      </div>

      <div class="plan-weed-box">
        <p class="plan-weed-title"><strong>Terrain en bordure :</strong> une touffe de chiendent (rhizomes blancs) s'invite sur la Planche 1. Comment l'enlever ?</p>
        <div class="plan-weed-choices" role="radiogroup" aria-label="Méthode contre le chiendent">
          ${WEED_STRATEGIES.map(
            (w) => `
            <label class="plan-weed-opt ${weedStrategy === w.id ? "is-selected" : ""}">
              <input type="radio" name="plan_weed_strategy" value="${w.id}" ${
                weedStrategy === w.id ? "checked" : ""
              }>
              <span>${escapeHtml(w.label)}</span>
            </label>`
          ).join("")}
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-card ${res.shadingOk ? "is-good" : "is-bad"}">
          <span>Lumière &amp; strates</span>
          <strong>${res.shadingOk ? "✓ Sans ombre" : "✗ Auto-ombrage"}</strong>
        </div>
        <div class="kpi-card ${!res.blightConflict ? "is-good" : "is-bad"}">
          <span>Santé Solanacées</span>
          <strong>${!res.blightConflict ? "✓ Séparées" : "✗ Risque mildiou"}</strong>
        </div>
        <div class="kpi-card ${res.weedOk ? "is-good" : "is-bad"}">
          <span>Gestion du chiendent</span>
          <strong>${res.weedOk ? "✓ Rhizomes entiers" : "✗ Repousse"}</strong>
        </div>
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" id="plan-validate-btn">Valider mon plan</button>
        <button type="button" class="btn btn-secondary" id="plan-save-btn">Enregistrer dans Mon Potager</button>
        <button type="button" class="btn btn-secondary no-print" id="plan-print-btn">Imprimer ce plan</button>
      </div>
      ${savedFeedback ? `<p class="plan-saved-note" role="status">${escapeHtml(savedFeedback)}</p>` : ""}

      <div aria-live="polite">
        ${
          checkedOnce
            ? `<div class="lab-diagnosis ${res.valid ? "is-ok" : "is-warn"}">
                 ${
                   res.valid
                     ? `<p><strong>Superbe plan de potager !</strong> Vos strates Nord → Sud optimisent la lumière, vos Solanacées sont isolées et le chiendent est extrait proprement.</p>
                        <ul class="rot-error-list">${res.bonuses
                          .map((b) => `<li>${escapeHtml(b)}</li>`)
                          .join("")}</ul>`
                     : `<p><strong>Quelques ajustements à apporter :</strong></p>
                        <ul class="rot-error-list">${res.issues
                          .map((i) => `<li>${escapeHtml(i)}</li>`)
                          .join("")}</ul>`
                 }
               </div>`
            : ""
        }
      </div>
    `;

    host.querySelectorAll("[data-bed-idx]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const idx = Number(sel.dataset.bedIdx);
        beds[idx] = e.target.value;
        savedFeedback = "";
        render(`#plan-bed-${idx}`);
      });
    });

    host.querySelectorAll('input[name="plan_weed_strategy"]').forEach((radio) => {
      radio.addEventListener("change", (e) => {
        weedStrategy = e.target.value;
        savedFeedback = "";
        render(`input[name="plan_weed_strategy"][value="${CSS.escape(weedStrategy)}"]`);
      });
    });

    host.querySelector("#plan-validate-btn")?.addEventListener("click", () => {
      checkedOnce = true;
      const latest = evaluateLayout(beds, weedStrategy);
      if (latest.valid && !done) {
        done = true;
        recordExerciseComplete("plan-potager", { beds, weedStrategy });
      }
      render("#plan-validate-btn");
    });

    host.querySelector("#plan-save-btn")?.addEventListener("click", async () => {
      const payload = JSON.stringify({ beds, weedStrategy });
      await saveGardenProfilePatch({ garden_plan_json: payload });
      savedFeedback = "✓ Plan enregistré dans votre Carnet (« Mon Potager »).";
      render("#plan-save-btn");
    });

    host.querySelector("#plan-print-btn")?.addEventListener("click", () => {
      window.print();
    });

    restoreFocus(host, focusSelector);
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountPlanPotagerWidget);
