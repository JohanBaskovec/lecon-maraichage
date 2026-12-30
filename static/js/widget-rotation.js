import {
  isExerciseCompletedLocal,
  loadGardenProfileLocal,
  recordExerciseComplete,
  saveGardenProfilePatch,
} from "./app.js";
import { restoreFocus } from "./widget-common.js";

const GROUPS = [
  {
    id: "fruits",
    label: "Fruits",
    short: "Fruits",
    family: "Solanacées / Cucurbitacées",
    example: "Tomate, courgette",
    cls: "rot-fruits",
  },
  {
    id: "racines",
    label: "Racines",
    short: "Racines",
    family: "Apiacées / Amaryllidacées (Allioïdées)",
    example: "Carotte, oignon",
    cls: "rot-racines",
  },
  {
    id: "feuilles",
    label: "Feuilles",
    short: "Feuilles",
    family: "Brassicacées / Astéracées / Amaranthacées",
    example: "Chou, laitue",
    cls: "rot-feuilles",
  },
  {
    id: "legum",
    label: "Légumineuses",
    short: "Légumineuses (+N)",
    family: "Fabacées",
    example: "Haricot, pois",
    cls: "rot-legum",
  },
];

const GROUP_IDS = GROUPS.map((g) => g.id);
const GROUP_MAP = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

// Initial grid with deliberate beginner mistakes (tomatoes repeated on Planche A, etc.)
function createInitialGrid() {
  return [
    ["fruits", "fruits", "feuilles", "legum"],
    ["racines", "feuilles", "legum", "racines"],
    ["feuilles", "legum", "fruits", "fruits"],
    ["legum", "fruits", "racines", "feuilles"],
  ];
}

function evaluateGrid(grid) {
  const rowErrors = [];
  const colErrors = [];
  const badCells = new Set();

  // Check each bed (row) over 4 years
  for (let r = 0; r < 4; r++) {
    const seen = new Map();
    for (let c = 0; c < 4; c++) {
      const val = grid[r][c];
      if (seen.has(val)) {
        badCells.add(`${r}-${c}`);
        badCells.add(`${r}-${seen.get(val)}`);
      } else {
        seen.set(val, c);
      }
    }
    if (seen.size < 4) {
      rowErrors.push(`Planche ${String.fromCharCode(65 + r)} : une famille revient plusieurs fois sur 4 ans.`);
    }
  }

  // Check each year (column) across the 4 beds
  for (let c = 0; c < 4; c++) {
    const seen = new Map();
    for (let r = 0; r < 4; r++) {
      const val = grid[r][c];
      if (seen.has(val)) {
        badCells.add(`${r}-${c}`);
        badCells.add(`${seen.get(val)}-${c}`);
      } else {
        seen.set(val, r);
      }
    }
    if (seen.size < 4) {
      colErrors.push(`Année ${c + 1} : il manque au moins une catégorie de légumes au panier.`);
    }
  }

  // Check if beds follow the ideal classic order (fruits->racines->feuilles->legum cyclic)
  let classicBeds = 0;
  for (let r = 0; r < 4; r++) {
    let isClassic = true;
    for (let c = 0; c < 3; c++) {
      const cur = GROUP_IDS.indexOf(grid[r][c]);
      const next = GROUP_IDS.indexOf(grid[r][c + 1]);
      if ((cur + 1) % 4 !== next) {
        isClassic = false;
        break;
      }
    }
    if (isClassic) classicBeds += 1;
  }

  const valid = rowErrors.length === 0 && colErrors.length === 0;
  return { valid, rowErrors, colErrors, badCells, classicBeds };
}

function mountRotationWidget() {
  const host = document.querySelector('[data-widget="simulateur-rotation"]');
  if (!host) return;

  let grid = createInitialGrid();
  const saved = loadGardenProfileLocal();
  if (saved.rotation_grid_json) {
    try {
      const parsed = JSON.parse(saved.rotation_grid_json);
      if (
        Array.isArray(parsed) &&
        parsed.length === 4 &&
        parsed.every((row) => Array.isArray(row) && row.length === 4 && row.every((cell) => GROUP_MAP[cell]))
      ) {
        grid = parsed;
      }
    } catch {}
  }

  let done = isExerciseCompletedLocal("simulateur-rotation");
  let savedNote = "";

  function render(focusSelector = null) {
    const res = evaluateGrid(grid);
    const conflicts = [...res.rowErrors, ...res.colErrors];
    if (res.valid && !done) {
      done = true;
      recordExerciseComplete("simulateur-rotation", { classicBeds: res.classicBeds });
    }

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier interactif • Plan de rotation 4 × 4</p>
          <h3>Organisez 4 planches sur 4 années sans conflit</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" id="rot-badge" aria-live="polite">
          ${done ? "✓ Rotation validée" : "Défi en cours"}
        </span>
      </div>

      <p class="lab-intro">
        Cliquez sur n'importe quelle case pour changer le groupe de légumes.
        <strong>Deux règles d'or :</strong> chaque planche doit accueillir les <strong>4 groupes différents</strong> en 4 ans,
        et vous devez récolter chaque année les <strong>4 catégories</strong> sur vos 4 planches !
      </p>

      <div class="rot-legend" aria-label="Légende des 4 groupes">
        ${GROUPS.map(
          (g) => `
          <span class="rot-pill ${g.cls}">
            <strong>${g.label}</strong> · ${g.example}
          </span>`
        ).join("")}
      </div>

      <div class="rot-table-wrap">
        <table class="rot-grid" aria-label="Grille de rotation 4 planches sur 4 ans">
          <thead>
            <tr>
              <th scope="col">Planche</th>
              <th scope="col">Année 1</th>
              <th scope="col">Année 2</th>
              <th scope="col">Année 3</th>
              <th scope="col">Année 4</th>
            </tr>
          </thead>
          <tbody>
            ${grid
              .map(
                (row, r) => `
              <tr>
                <th scope="row">Planche ${String.fromCharCode(65 + r)}</th>
                ${row
                  .map((gid, c) => {
                    const g = GROUP_MAP[gid];
                    const isBad = res.badCells.has(`${r}-${c}`);
                    return `
                    <td>
                      <button type="button"
                        class="rot-cell ${g.cls} ${isBad ? "is-conflict" : ""}"
                        data-r="${r}" data-c="${c}"
                        aria-label="Planche ${String.fromCharCode(65 + r)}, Année ${c + 1} : ${g.label}. Cliquer pour changer.">
                        <span class="rot-cell-title">${g.short}</span>
                        <span class="rot-cell-sub">${g.example}</span>
                      </button>
                    </td>`;
                  })
                  .join("")}
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>

      <div class="lab-diagnosis ${res.valid ? "is-ok" : "is-warn"}" id="rot-diagnosis" aria-live="polite">
        ${
          res.valid
            ? `<p><strong>Bravo ! Votre rotation sur 4 ans est parfaitement équilibrée.</strong></p>
               <p>Aucune famille ne revient avant 4 ans sur la même planche et vous récoltez fruits, racines, feuilles et légumineuses chaque année.${
                 res.classicBeds === 4
                   ? " Bonus agronome : vos 4 planches suivent en plus l'enchaînement classique optimal (Fruits → Racines → Feuilles → Légumineuses) !"
                   : " Astuce bonus : l'enchaînement Fruits → Racines → Feuilles → Légumineuses optimise encore mieux le compost et l'azote fixé !"
               }</p>`
            : `<p><strong>Conflits détectés (${conflicts.length}) :</strong></p>
               <ul class="rot-error-list">
                 ${conflicts.slice(0, 4).map((e) => `<li>${e}</li>`).join("")}
                 ${
                   conflicts.length > 4
                     ? `<li>… et ${conflicts.length - 4} autre${conflicts.length - 4 > 1 ? "s" : ""} conflit${conflicts.length - 4 > 1 ? "s" : ""}</li>`
                     : ""
                 }
               </ul>`
        }
      </div>

      <div class="lab-actions-row no-print">
        <button type="button" class="btn btn-secondary" id="rot-reset">Réinitialiser la grille</button>
        <button type="button" class="btn btn-primary" id="rot-save">Enregistrer dans Mon Potager</button>
        <button type="button" class="btn btn-secondary" id="rot-print">Imprimer ce plan</button>
      </div>
      ${savedNote ? `<p class="plan-saved-note" role="status">${savedNote}</p>` : ""}
    `;

    host.querySelectorAll(".rot-cell").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = Number(btn.dataset.r);
        const c = Number(btn.dataset.c);
        const idx = GROUP_IDS.indexOf(grid[r][c]);
        grid[r][c] = GROUP_IDS[(idx + 1) % GROUP_IDS.length];
        savedNote = "";
        render(`.rot-cell[data-r="${r}"][data-c="${c}"]`);
      });
    });

    host.querySelector("#rot-reset")?.addEventListener("click", () => {
      grid = createInitialGrid();
      savedNote = "";
      render("#rot-reset");
    });

    host.querySelector("#rot-save")?.addEventListener("click", async () => {
      await saveGardenProfilePatch({ rotation_grid_json: JSON.stringify(grid) });
      savedNote = "✓ Rotation enregistrée dans votre Carnet (« Mon Potager »).";
      render("#rot-save");
    });

    host.querySelector("#rot-print")?.addEventListener("click", () => window.print());

    restoreFocus(host, focusSelector);
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountRotationWidget);
