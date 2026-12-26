import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { computeBrineSalt } from "./agronomy-math.js";
import { shuffleArray } from "./widget-common.js";

const host = document.querySelector('[data-widget="atelier-conservation"]');

if (host) {
  let mode = "dry"; // "dry" (2% poids légumes) ou "brine" (4% volume eau)
  let amount = 1000;
  let done = isExerciseCompletedLocal("atelier-conservation");

  const MATCHES = [
    {
      id: "m1",
      crop: "1,2 kg de chou blanc râpé d'octobre",
      options: [
        { label: "Lactofermentation salage à sec (2 % = 24 g de sel) en bocal à joint", ok: true },
        { label: "Séchage au soleil direct pendant 10 jours", ok: false },
      ],
      explanation: "Le chou râpé malaxé avec 2 % de sel rend son jus par osmose et fermente en choucroute croquante riche en vitamine C.",
    },
    {
      id: "m2",
      crop: "8 potimarrons mûrs récoltés avant le gel",
      options: [
        { label: "Affinage 15 j au chaud puis stockage au sec tempéré (12–16 °C)", ok: true },
        { label: "Enfouis dans une caisse de sable humide à 3 °C", ok: false },
      ],
      explanation: "Les courges pourrissent au froid humide : elles se gardent 4 à 8 mois au sec à température douce.",
    },
    {
      id: "m3",
      crop: "4 kg de carottes de garde brossées (non lavées)",
      options: [
        { label: "Caisse de sable légèrement humide au frais (1–5 °C) ou laissées sous feuilles mortes", ok: true },
        { label: "Suspendues en tresse dans un grenier sec à 16 °C", ok: false },
      ],
      explanation: "Au sec, la carotte flétrit vite ; en sable légèrement humide au frais (sans que les racines ne se touchent), elle reste croquante 4 à 6 mois.",
    },
    {
      id: "m4",
      crop: "Bocal de haricots verts (cuits 10 min + inoculant cru) & rondelles de radis en saumure à 4 %",
      options: [
        { label: "Immergés sous un poids, 7–14 j à 18–22 °C sans ouvrir, puis stockage au frais", ok: true },
        { label: "Bocal ouvert tous les matins pour remuer à la cuillère", ok: false },
      ],
      explanation: "Ouvrir le bocal laisse entrer l'oxygène (O₂) et favorise les moisissures ; le joint caoutchouc suffit à laisser sortir le CO₂.",
    },
  ];

  const picked = new Map();
  let matchOptions = Object.fromEntries(MATCHES.map((m) => [m.id, shuffleArray(m.options)]));

  function updateSaltDisplay() {
    const calc = computeBrineSalt(mode, amount);
    const labelEl = host.querySelector("[data-amount-label]");
    if (labelEl) {
      labelEl.innerHTML =
        mode === "dry"
          ? `Masse de légumes râpés : <strong>${amount} g</strong>`
          : `Volume d'eau potable (filtrée/reposée, jamais d'eau de pluie) : <strong>${String(amount).replace(".", ",")} L</strong>`;
    }
    const saltVal = host.querySelector("[data-salt-val]");
    if (saltVal) saltVal.textContent = `${calc.saltG} g`;
    const saltNote = host.querySelector("[data-salt-note]");
    if (saltNote) saltNote.textContent = calc.note;
  }

  function render() {
    const calc = computeBrineSalt(mode, amount);
    let score = 0;
    for (const m of MATCHES) {
      const idx = picked.get(m.id);
      if (idx !== undefined && matchOptions[m.id][idx]?.ok) score += 1;
    }

    if (picked.size === MATCHES.length && score >= 3 && !done) {
      done = true;
      recordExerciseComplete("atelier-conservation", { score, total: MATCHES.length });
    }

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier conservation • Chapitre 10.4</p>
          <h3>Calculateur de sel (lactofermentation) &amp; réflexes de garde</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Atelier validé" : `${score} / ${MATCHES.length} associations`}
        </span>
      </div>

      <div class="lab-subpanel">
        <h4>1. Doseur exact de sel (sans antiagglomérant)</h4>
        <div class="cuve-presets" role="group" aria-label="Méthode de salage">
          <button type="button" class="pill-btn ${mode === "dry" ? "is-active" : ""}" data-mode="dry">
            Salage à sec (légumes râpés — 2 %)
          </button>
          <button type="button" class="pill-btn ${mode === "brine" ? "is-active" : ""}" data-mode="brine">
            En saumure (légumes entiers — 4 %)
          </button>
        </div>

        <div class="lab-controls-grid">
          <label class="lab-field">
            <span data-amount-label>${
              mode === "dry"
                ? `Masse de légumes râpés : <strong>${amount} g</strong>`
                : `Volume d'eau potable (filtrée/reposée, jamais d'eau de pluie) : <strong>${String(amount).replace(".", ",")} L</strong>`
            }</span>
            <input
              type="range"
              min="${mode === "dry" ? 250 : 0.5}"
              max="${mode === "dry" ? 4000 : 5}"
              step="${mode === "dry" ? 50 : 0.25}"
              value="${amount}"
              data-amount="1"
            />
          </label>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Sel gris / de mer fin (sans additifs)</span>
            <strong class="calc-kpi-val" data-salt-val>${calc.saltG} g</strong>
            <small data-salt-note>${escapeHtml(calc.note)}</small>
          </div>
        </div>
      </div>

      <div class="lab-subpanel">
        <h4>2. Associez chaque récolte à sa méthode gagnante (${score}/${MATCHES.length})</h4>
        <div class="match-list">
          ${MATCHES.map((m) => {
            const ans = picked.get(m.id);
            return `
              <div class="aux-card">
                <p><strong>${escapeHtml(m.crop)}</strong></p>
                <div class="aux-options">
                  ${matchOptions[m.id]
                    .map((opt, idx) => {
                      let cls = "";
                      if (ans !== undefined) {
                        if (idx === ans) cls = opt.ok ? "is-correct" : "is-wrong";
                        else if (opt.ok) cls = "is-reveal";
                      }
                      return `
                        <button type="button" class="aux-opt-btn ${cls}" data-mid="${m.id}" data-oidx="${idx}" ${
                          ans !== undefined ? "disabled" : ""
                        }>
                          ${escapeHtml(opt.label)}
                        </button>`;
                    })
                    .join("")}
                </div>
                ${
                  ans !== undefined
                    ? `<div class="lab-diagnosis ${matchOptions[m.id][ans]?.ok ? "is-ok" : "is-warn"}"><p>${escapeHtml(
                        m.explanation
                      )}</p></div>`
                    : ""
                }
              </div>`;
          }).join("")}
        </div>
      </div>

      ${
        picked.size === MATCHES.length
          ? `<div class="lab-actions-row">
               <button type="button" class="btn btn-secondary" data-action="reset">Recommencer les associations</button>
               <span class="aux-score-note">${
                 score >= 3
                   ? `Bravo (${score}/${MATCHES.length}) ! Vous maîtrisez sel, anaérobiose et climats de conservation.`
                   : `${score}/${MATCHES.length} — révisez le tableau des températures de garde et retentez !`
               }</span>
             </div>`
          : ""
      }
    `;

    host.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.mode;
        amount = mode === "dry" ? 1000 : 1;
        render();
      });
    });

    host.querySelector("[data-amount]")?.addEventListener("input", (e) => {
      amount = Number(e.target.value);
      updateSaltDisplay();
    });

    host.querySelectorAll("[data-mid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mid = btn.dataset.mid;
        if (picked.has(mid)) return;
        picked.set(mid, Number(btn.dataset.oidx));
        render();
      });
    });

    host.querySelector('[data-action="reset"]')?.addEventListener("click", () => {
      picked.clear();
      matchOptions = Object.fromEntries(MATCHES.map((m) => [m.id, shuffleArray(m.options)]));
      render();
    });
  }

  render();
}
