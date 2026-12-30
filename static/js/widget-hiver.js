import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-hiver"]');

if (host) {
  let state = {
    zone: "tempere",
    shelter: "p17",
  };
  let done = isExerciseCompletedLocal("atelier-hiver");

  const ZONES = {
    nord: {
      label: "Nord / Belgique / Est (49–51°N)",
      persephoneStart: "29 oct.",
      persephoneEnd: "13 févr.",
      darkWeeks: 15,
      shiftDays: -12,
      minWinter: -10,
    },
    tempere: {
      label: "Tempéré plaine / Ouest / Centre (46–48°N)",
      persephoneStart: "1ᵉʳ nov.",
      persephoneEnd: "10 févr.",
      darkWeeks: 14,
      shiftDays: 0,
      minWinter: -7,
    },
    sud: {
      label: "Sud-Ouest / Vallée du Rhône (44–45°N)",
      persephoneStart: "6 nov.",
      persephoneEnd: "6 févr.",
      darkWeeks: 13,
      shiftDays: 10,
      minWinter: -5,
    },
    med: {
      label: "Méditerranéen littoral (43°N)",
      persephoneStart: "9 nov.",
      persephoneEnd: "3 févr.",
      darkWeeks: 12,
      shiftDays: 18,
      minWinter: -2,
    },
  };

  const SHELTERS = {
    plein: { label: "Plein champ (paillis au sol)", gainC: 0, extraDays: 0 },
    p17: { label: "Arceaux + voile P17/P30", gainC: 2, extraDays: 7 },
    tunnel: { label: "Tunnel froid + voile interne P17", gainC: 4, extraDays: 15 },
  };

  // Base cutoff dates in days from July 1 (day 1 = 1 juil, 32 = 1 août, 63 = 1 sept, 93 = 1 oct)
  const CROPS = [
    { name: "Carotte de garde (Colmar)", baseDay: 10, hardyC: -8, harvest: "Nov. → Mars", note: "Couvrir de 20 cm de feuilles dès novembre" },
    { name: "Chicorée scarole / Pain de sucre", baseDay: 22, hardyC: -6, harvest: "Oct. → Janv.", note: "Blanchir au sec ou sous cloche" },
    { name: "Navet boule d'or / Radis noir", baseDay: 42, hardyC: -6, harvest: "Oct. → Févr.", note: "Filet anti-altise indispensable à la levée" },
    { name: "Épinard Géant d'Hiver", baseDay: 72, hardyC: -12, harvest: "Nov. → Avril", note: "Semer au frais en fin de journée" },
    { name: "Mâche Coquille de Louviers", baseDay: 78, hardyC: -15, harvest: "Nov. → Mars", note: "Sol très ferme, graine juste plombée" },
    { name: "Claytone de Cuba (Pourpier d'hiver)", baseDay: 80, hardyC: -10, harvest: "Déc. → Mars", note: "Repousse 3 à 4 fois même en janvier" },
    { name: "Roquette sauvage / Mizuna", baseDay: 70, hardyC: -8, harvest: "Oct. → Mars", note: "Coupe haute à 3 cm, hors gel" },
    { name: "Laitue d'hiver (Brune / Val d'Orge)", baseDay: 75, hardyC: -6, harvest: "Févr. → Avril", note: "Hiverne en rosette, explose dès 10 h de jour" },
  ];

  function formatDayFromJuly1(d) {
    const months = [
      { name: "juin", days: 30, start: -29 },
      { name: "juil.", days: 31, start: 1 },
      { name: "août", days: 31, start: 32 },
      { name: "sept.", days: 30, start: 63 },
      { name: "oct.", days: 31, start: 93 },
    ];
    for (const m of months) {
      if (d >= m.start && d < m.start + m.days) {
        const dayNum = d - m.start + 1;
        return `${dayNum === 1 ? "1ᵉʳ" : dayNum} ${m.name}`;
      }
    }
    return d < -29 ? "Fin mai" : "Fin oct.";
  }

  function render() {
    const z = ZONES[state.zone];
    const sh = SHELTERS[state.shelter];
    const effectiveMin = z.minWinter + sh.gainC;

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calculateur Perséphone • Chapitre 13.1</p>
          <h3>Dates butoirs de semis d'hiver avant les jours courts (&lt; 10 h)</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Plan d'hiver validé" : `${z.darkWeeks} semaines de Perséphone`}
        </span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Latitude &amp; climat de votre jardin</span>
          <select class="season-select" data-f="zone">
            ${Object.entries(ZONES)
              .map(([k, v]) => `<option value="${k}" ${state.zone === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>

        <label class="lab-field">
          <span>Niveau d'abri hivernal</span>
          <select class="season-select" data-f="shelter">
            ${Object.entries(SHELTERS)
              .map(([k, v]) => `<option value="${k}" ${state.shelter === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
      </div>

      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Fenêtre de Perséphone (&lt; 10 h/j)</span>
          <strong class="calc-kpi-val">${z.persephoneStart} → ${z.persephoneEnd}</strong>
          <small>${z.darkWeeks} semaines de croissance stoppée</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Froid typique ressenti sous abri</span>
          <strong class="calc-kpi-val">${effectiveMin > 0 ? "+" : effectiveMin < 0 ? "−" : ""}${Math.abs(effectiveMin)} °C</strong>
          <small>Minimum extérieur ${z.minWinter < 0 ? "−" : ""}${Math.abs(z.minWinter)} °C + abri (+${sh.gainC} °C)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Marge de semis gagnée</span>
          <strong class="calc-kpi-val">${z.shiftDays + sh.extraDays > 0 ? "+" : z.shiftDays + sh.extraDays < 0 ? "−" : ""}${Math.abs(z.shiftDays + sh.extraDays)} jour${Math.abs(z.shiftDays + sh.extraDays) >= 2 ? "s" : ""}</strong>
          <small>Par rapport au plein champ tempéré</small>
        </div>
      </div>

      <div class="dash-table-wrap">
        <table class="sheet-table">
          <thead>
            <tr>
              <th>Culture d'hiver</th>
              <th>Dernier semis viable</th>
              <th>Tenue au froid</th>
              <th>Récolte</th>
              <th>Conseil clé</th>
            </tr>
          </thead>
          <tbody>
            ${CROPS.map((c) => {
              const cutoff = formatDayFromJuly1(c.baseDay + z.shiftDays + sh.extraDays);
              const safe = c.hardyC <= effectiveMin;
              return `
                <tr>
                  <td><strong>${escapeHtml(c.name)}</strong></td>
                  <td><strong>${escapeHtml(cutoff)}</strong></td>
                  <td><span class="badge-pill ${safe ? "badge-ok" : "badge-warn"}">${safe ? "Sûr" : state.shelter === "p17" ? "Doubler P30 / tunnel si vague" : "Voile P30 si vague"} (−${Math.abs(c.hardyC)} °C)</span></td>
                  <td>${escapeHtml(c.harvest)}</td>
                  <td>${escapeHtml(c.note)}</td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-validate>
          ${done ? "✓ Calendrier d'hiver enregistré" : "Valider mon calendrier Perséphone"}
        </button>
      </div>
    `;

    host.querySelectorAll("[data-f]").forEach((el) => {
      el.addEventListener("change", () => {
        state[el.dataset.f] = el.value;
        render();
      });
    });

    host.querySelector("[data-validate]")?.addEventListener("click", async () => {
      done = true;
      await recordExerciseComplete("atelier-hiver");
      render();
    });
  }

  render();
}
