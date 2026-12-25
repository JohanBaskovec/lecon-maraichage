import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus } from "./widget-common.js";

const host = document.querySelector('[data-widget="atelier-serre"]');

if (host) {
  const SCENARIOS = [
    {
      id: "gel",
      title: "Nuit claire de janvier (−6 °C dehors)",
      summary: "Vos laitues d'hiver et épinards sont en place. Le ciel est dégagé et sans vent : forte perte radiative attendue avant l'aube.",
      extTemp: -6,
      extHr: 75,
      target: "Limiter la chute nocturne (+3 à +5 °C en double couverture passive) pour protéger vos cultures d'hiver sans chauffage ni humidité excessive.",
      check: (cfg) => cfg.vents === "closed" && cfg.p17 === true && !cfg.shade && cfg.watering !== "evening",
      evalText: (cfg) => {
        const tempIn = -6 + (cfg.vents === "closed" ? 1 : 0) + (cfg.p17 ? 2.5 : 0) - (cfg.shade ? 1 : 0);
        const hr = cfg.vents === "closed" ? (cfg.watering === "evening" ? 95 : 82) : 76;
        const ok = cfg.vents === "closed" && cfg.p17 && !cfg.shade && cfg.watering !== "evening";
        return {
          tempIn: Number(tempIn.toFixed(1)),
          hr,
          ok,
          msg: ok
            ? "Bravo ! Tunnel fermé (+1 °C) + double couverture interne P17 (+2,5 °C) offrent un gain passif réaliste de +3,5 °C (≈ −2,5 °C au ras des feuilles en air calme) : vos laitues d'hiver et épinards passent −6 °C sans brûlure ni botrytis."
            : cfg.shade
              ? "Retirez l'ombrage en janvier ! Il coupe le précieux gain solaire de la journée et empêche le sol de recharger sa chaleur pour la nuit."
              : cfg.vents !== "closed" || !cfg.p17
                ? "Trop froid au ras des cultures ! Fermez les portes pour la nuit ET ajoutez des arceaux + voile P17 pour obtenir un gain passif de +3 à +5 °C."
                : "Attention : arroser le soir en hiver fait grimper l'humidité à 95 % et déclenche le botrytis sous le voile !",
        };
      },
    },
    {
      id: "printemps",
      title: "Matinée fraîche et humide de mars (+8 °C dehors, 92 % HR dedans)",
      summary: "De grosses gouttes de condensation tombent du plafond sur vos jeunes laitues et fraisiers. Le soleil perce à 9 h.",
      extTemp: 8,
      extHr: 70,
      target: "Faire descendre l'hygrométrie sous 75 % et éviter le botrytis tout en gardant de la douceur le soir.",
      check: (cfg) => cfg.vents === "day" && cfg.watering === "morning" && !cfg.shade && !cfg.p17,
      evalText: (cfg) => {
        const tempIn = cfg.vents === "closed" ? 24 : cfg.vents === "day" ? 17 : 11;
        const hr = cfg.vents === "closed" ? 94 : cfg.watering === "evening" ? 86 : cfg.p17 ? 84 : 66;
        const ok = cfg.vents === "day" && cfg.watering === "morning" && !cfg.shade && !cfg.p17;
        return {
          tempIn,
          hr,
          ok,
          msg: ok
            ? "Pilotage idéal ! Aérer dès le matin sans voile P17 chasse la condensation (66 % HR), l'arrosage matinal au pied laisse le sol sec avant la nuit, et refermer 1 h avant le coucher du soleil garde la chaleur."
            : cfg.vents === "closed"
              ? "Serre confinée à 94 % HR : le botrytis va ravager vos laitues en 48 h ! Ouvrez les pignons dès le matin."
              : cfg.watering === "evening"
                ? "Jamais d'arrosage le soir sous tunnel : la vapeur d'eau se condense toute la nuit sur les feuilles."
                : cfg.p17
                  ? "Retirez le voile P17 pendant l'aération de journée ! Par 92 % HR, il piège l'humidité au ras des feuilles et augmente le risque de botrytis."
                  : cfg.shade
                    ? "Pas besoin d'ombrage en mars : vos plants ont besoin de chaque photon printanier !"
                    : cfg.vents !== "day"
                      ? "En mars, laisser ouvert toute la nuit refroidit inutilement le sol : préférez l'aération de journée (fermeture 1 h avant la nuit)."
                      : "Sélectionnez l'arrosage le matin au pied pour nourrir vos laitues et fraisiers tout en laissant le sol sec avant la nuit.",
        };
      },
    },
    {
      id: "canicule",
      title: "Forte chaleur de juillet (+30 °C dehors, tomates en pleine floraison)",
      summary: "Sans intervention, la serre fermée grimpe à 44 °C : les fleurs de tomates coulent (pollen stérile dès > 32–35 °C) et les fruits brûlent.",
      extTemp: 30,
      extHr: 42,
      target: "Ramener la serre au plus près de l'air extérieur (≤ 33 °C) pour préserver la fertilité du pollen et éviter le cul noir.",
      check: (cfg) => cfg.vents === "24h" && cfg.shade === true && cfg.watering === "morning" && !cfg.p17,
      evalText: (cfg) => {
        let tempIn = 44;
        if (cfg.vents === "day") tempIn -= 4;
        if (cfg.vents === "24h") tempIn -= 7;
        if (cfg.shade) tempIn -= 6;
        if (cfg.p17) tempIn += 4;
        const hr = cfg.vents === "24h" ? 52 : 70;
        const ok = tempIn <= 33 && cfg.watering === "morning" && !cfg.p17;
        return {
          tempIn,
          hr,
          ok,
          msg: ok
            ? "Impeccable ! Ouverture intégrale 24 h/24 (pignons + côtés relevés) + filet d'ombrage/blanc horticole extérieur ramènent la serre à ~31 °C (à peine +1 °C au-dessus de l'extérieur) : cela préserve l'essentiel de la fertilité du pollen (seuil critique > 32–35 °C) !"
            : tempIn > 33
              ? `Il fait encore ${tempIn} °C sous la bâche (> 32–35 °C = stérilité pollinique !). Ouvrez 24 h/24 ET posez l'ombrage par l'extérieur (sans voile P17).`
              : "Pensez à arroser généreusement le matin au pied pour que les tomates affrontent la transpiration de midi sans stress hydrique.",
        };
      },
    },
  ];

  let idx = 0;
  let cfg = { vents: "closed", p17: false, shade: false, watering: "evening" };
  let done = isExerciseCompletedLocal("atelier-serre");
  let solved = new Set(done ? SCENARIOS.map((s) => s.id) : []);

  const fmtTemp = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString("fr-FR")} °C`;

  function render(focusSelector = null) {
    const sc = SCENARIOS[idx];
    const res = sc.evalText(cfg);
    if (res.ok) {
      solved.add(sc.id);
      if (solved.size === SCENARIOS.length && !done) {
        done = true;
        recordExerciseComplete("atelier-serre");
      }
    }

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur serre froide • Chapitre 14.2</p>
          <h3>Pilotez l'aération, l'ombrage et la double couverture (${solved.size}/${SCENARIOS.length} validés)</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Pilote de serre validé" : `Scénario ${idx + 1}/${SCENARIOS.length}`}
        </span>
      </div>

      <div class="lab-tabs" role="tablist" aria-label="Scénarios de serre froide">
        ${SCENARIOS.map(
          (s, i) => `
          <button type="button" role="tab" aria-selected="${i === idx ? "true" : "false"}" class="btn ${i === idx ? "btn-primary" : "btn-secondary"}" data-tab="${i}">
            ${solved.has(s.id) ? "✓ " : ""}${i + 1}. ${escapeHtml(s.title.split("(")[0].trim())}
          </button>`
        ).join("")}
      </div>

      <div class="lab-scenario-box">
        <h4>${escapeHtml(sc.title)}</h4>
        <p>${escapeHtml(sc.summary)}</p>
        <p class="muted"><strong>Objectif :</strong> ${escapeHtml(sc.target)}</p>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Ouverture portes &amp; latéraux</span>
          <select class="season-select" data-c="vents">
            <option value="closed" ${cfg.vents === "closed" ? "selected" : ""}>Fermé 24 h/24</option>
            <option value="day" ${cfg.vents === "day" ? "selected" : ""}>Ouvert le matin (8 h 30), fermé 1 h avant la nuit</option>
            <option value="24h" ${cfg.vents === "24h" ? "selected" : ""}>Ouvert intégralement 24 h/24 (pignons + côtés)</option>
          </select>
        </label>

        <label class="lab-field">
          <span>Horaire d'arrosage</span>
          <select class="season-select" data-c="watering">
            <option value="morning" ${cfg.watering === "morning" ? "selected" : ""}>Le matin au pied (sol sec avant la nuit)</option>
            <option value="evening" ${cfg.watering === "evening" ? "selected" : ""}>Le soir par aspersion</option>
            <option value="none" ${cfg.watering === "none" ? "selected" : ""}>Pas d'arrosage (repos / gel)</option>
          </select>
        </label>

        <label class="lab-field lab-checkbox-field">
          <input type="checkbox" ${cfg.p17 ? "checked" : ""} data-b="p17" />
          <span>Arceaux internes + voile P17/P30 (double couverture)</span>
        </label>

        <label class="lab-field lab-checkbox-field">
          <input type="checkbox" ${cfg.shade ? "checked" : ""} data-b="shade" />
          <span>Filet d'ombrage 40 % ou blanc horticole (EXTÉRIEUR)</span>
        </label>
      </div>

      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Température aux plantes</span>
          <strong class="calc-kpi-val">${fmtTemp(res.tempIn)}</strong>
          <small>Extérieur : ${fmtTemp(sc.extTemp)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Hygrométrie interne</span>
          <strong class="calc-kpi-val">${res.hr} % HR</strong>
          <small>${res.hr > 85 ? "⚠ Risque botrytis / clado" : "Air sain & équilibré"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Verdict agronomique</span>
          <strong class="calc-kpi-val">${res.ok ? "✓ Optimal" : "À ajuster"}</strong>
          <small>${solved.size}/${SCENARIOS.length} scénarios maîtrisés</small>
        </div>
      </div>

      <div class="lab-feedback ${res.ok ? "is-ok" : "is-warn"}" role="status">
        ${escapeHtml(res.msg)}
      </div>
    `;

    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        idx = Number(btn.dataset.tab);
        render(`[data-tab="${idx}"]`);
      });
    });
    host.querySelectorAll("[data-c]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const key = sel.dataset.c;
        cfg[key] = sel.value;
        render(`[data-c="${key}"]`);
      });
    });
    host.querySelectorAll("[data-b]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const key = cb.dataset.b;
        cfg[key] = cb.checked;
        render(`[data-b="${key}"]`);
      });
    });
    restoreFocus(host, focusSelector);
  }

  render();
}
