import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-mecanisation"]');

if (host) {
  let state = {
    areaM2: 2000,
    tunnelCount: 2,
    slope: "plat", // plat | pente
    focus: "equilibre", // budget | confort | debit
    hasTensiometer: true,
    hasWaxVents: true,
    hasAutoIrrigation: true,
  };
  let done = isExerciseCompletedLocal("atelier-mecanisation");
  let interactions = 0;

  function compute(s) {
    const ha = s.areaM2 / 10000;
    let tierKey = "manuel";
    let tierName = "Palier 1 — Manuel de précision";
    let capex = 1800;
    let annualMaint = 90;
    let soilScore = 98;
    let soilLabel = "Excellent (0 % compaction, vie du sol intacte)";
    let hoursSaved = 110;
    let equipment = [
      "Grelinette 5 dents, houe maraîchère à lame oscillante et semoir manuel de précision",
      "Brouette 2 roues ergonomique et bâches d'occultation standardisées",
    ];

    if (s.areaM2 >= 10000 || (s.areaM2 >= 7000 && s.focus === "debit")) {
      tierKey = "tracteur";
      tierName = "Palier 4 — Tracteur maraîcher en voies fixes (CTF)";
      capex = s.focus === "budget" ? 26000 : 48000;
      annualMaint = s.focus === "budget" ? 3100 : 5100; // carburant, assurance, révisions, pneus
      soilScore = s.slope === "pente" ? 74 : 80;
      soilLabel = "Bon si voies fixes strictes + pneus radiaux à pression adaptée (0,8–1 bar arrière en champ ; pression renforcée à l'avant si chargeur frontal chargé) et zéro passage humide";
      hoursSaved = Math.round(420 + ha * 160);
      equipment = [
        "Tracteur 35–50 ch à voie fixe calée sur vos planches (1,20 m pour planches de 80 cm, ou 1,50–1,80 m pour planches de 1,10–1,30 m) + chargeur frontal (pneus avant gonflés selon charge)",
        "Herse rotative superficielle (3–5 cm), broyeur à fléaux et décompacteur à dents droites",
        "Partage en CUMA recommandé pour les outils ponctuels (arracheuse, dérouleuse)",
      ];
    } else if (s.areaM2 >= 3500 || (s.areaM2 >= 2500 && s.focus === "debit")) {
      tierKey = "porte_outils";
      tierName = "Palier 3 — Motoculteur porte-outils + batterie";
      capex = s.focus === "budget" ? 5800 : 9200;
      annualMaint = 620;
      soilScore = 88;
      soilLabel = "Très bon avec herse verticale superficielle (sans fraise rotative profonde !)";
      hoursSaved = Math.round(240 + (s.areaM2 / 1000) * 35);
      equipment = [
        "Motoculteur porte-outils (type BCS / Grillo) + herse rotative verticale (3 cm) + broyeur à fléaux",
        "Brouette électrique sur batterie pour le transport du compost dans les tunnels",
        "Semoir manuel de précision et houe maraîchère pour l'entretien fin entre les rangs",
      ];
    } else if (s.areaM2 >= 800 || s.slope === "pente" || s.focus === "confort") {
      tierKey = "batterie";
      tierName = "Palier 2 — Manuel de précision + électrique léger sur batterie";
      capex = s.slope === "pente" ? 3600 : 2800;
      annualMaint = 220;
      soilScore = 96;
      soilLabel = "Excellent (zéro tassement des planches, zéro gaz d'échappement en serre)";
      hoursSaved = Math.round(145 + (s.areaM2 / 1000) * 28 + (s.slope === "pente" ? 45 : 0));
      equipment = [
        "Houe maraîchère, semoir manuel de précision et grelinette 5 dents",
        "Brouette assistée sur batterie (indispensable en pente ou pour le compost) + pulvérisateur sur batterie",
        "Location ponctuelle (2 jours/an) ou partage entre voisins pour le gros broyeur BRF",
      ];
    }

    // Add practical automation layers
    let autoCapex = 0;
    let autoHours = 0;
    const autoList = [];
    if (s.hasWaxVents && s.tunnelCount > 0) {
      const ventCost = s.tunnelCount >= 3 ? s.tunnelCount * 750 : s.tunnelCount * 110;
      autoCapex += ventCost;
      autoHours += s.tunnelCount * 35;
      autoList.push(
        s.tunnelCount >= 3
          ? `Ouvrants motorisés thermostatés sur ${s.tunnelCount} tunnels (~${ventCost} €)`
          : `Vérins thermiques à cire minérale (paraffine) 0 W sur ouvrants/châssis (~${ventCost} €)`
      );
    }
    if (s.hasAutoIrrigation) {
      const irrCost = s.areaM2 >= 3000 ? 380 : 140;
      autoCapex += irrCost;
      autoHours += Math.round(55 + (s.areaM2 / 1000) * 14);
      autoList.push(`Programmateur + électrovannes multi-zones à l'aube (~${irrCost} €)`);
    }
    if (s.hasTensiometer) {
      autoCapex += 95;
      autoHours += 15;
      autoList.push("Tensiomètre à bougie poreuse (évite l'arrosage inutile après pluie, ~95 €)");
    }

    const totalCapex = capex + autoCapex;
    const amortYears = tierKey === "tracteur" ? 10 : 7;
    const annualFullCost = Math.round(totalCapex / amortYears + annualMaint);
    const totalHoursSaved = hoursSaved + autoHours;
    const costPerHourSaved = totalHoursSaved > 0 ? Number((annualFullCost / totalHoursSaved).toFixed(1)) : 0;

    const costFmt = costPerHourSaved.toLocaleString("fr-FR");
    let verdict = "ok";
    let msg = `Dimensionnement cohérent : ~${costFmt} € de coût complet par heure économisée (bien en dessous d'une heure de travail maraîcher valorisée à 15–30 €/h).`;
    if (costPerHourSaved > 14) {
      verdict = "warn";
      msg = `Investissement lourd pour cette surface (${costFmt} € par heure économisée) : privilégiez la location ponctuelle, l'occasion révisée ou la mutualisation en CUMA avant d'acheter neuf.`;
    } else if (tierKey === "tracteur") {
      msg = `Sur ${(s.areaM2 / 10000).toFixed(2).replace(".", ",")} ha, le tracteur en voies fixes est cohérent (~${costFmt} € par heure gagnée) à condition stricte de ne jamais rouler sur les planches ni sur sol humide.`;
    }

    return {
      tierName,
      totalCapex,
      annualFullCost,
      amortYears,
      totalHoursSaved,
      costPerHourSaved,
      costFmt,
      soilScore,
      soilLabel,
      equipment,
      autoList,
      verdict,
      msg,
    };
  }

  function update() {
    const r = compute(state);
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : `${r.costFmt} € / h économisée`;
    }
    const vArea = host.querySelector("[data-v-areaM2]");
    if (vArea) {
      vArea.textContent =
        state.areaM2 >= 10000
          ? `${(state.areaM2 / 10000).toFixed(2).replace(".", ",")} ha`
          : `${state.areaM2.toLocaleString("fr-FR")} m²`;
    }
    const vTun = host.querySelector("[data-v-tunnelCount]");
    if (vTun) vTun.textContent = `${state.tunnelCount}`;

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Palier recommandé</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;">${escapeHtml(r.tierName)}</strong>
            <small>Préservation du sol : ${r.soilScore}/100</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Investissement / Coût annuel complet</span>
            <strong class="calc-kpi-val">${r.totalCapex.toLocaleString("fr-FR")} €</strong>
            <small>~${r.annualFullCost.toLocaleString("fr-FR")} € / an (amortissement ${r.amortYears} ans + entretien)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Temps économisé / Ratio</span>
            <strong class="calc-kpi-val">~${r.totalHoursSaved} h / an</strong>
            <small>${r.costFmt} € par heure gagnée</small>
          </div>
        </div>

        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.5rem;"><strong>Diagnostic :</strong> ${escapeHtml(r.msg)}</p>
          <p style="margin:0 0 0.4rem;"><strong>Impact sur le sol vivant :</strong> ${escapeHtml(r.soilLabel)}</p>
          <ul style="margin:0.35rem 0 0;padding-left:1.2rem;">
            ${r.equipment.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
            ${r.autoList.map((item) => `<li><strong>Automatisation :</strong> ${escapeHtml(item)}</li>`).join("")}
          </ul>
        </div>
      `;
    }

    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Scénario d'équipement validé" : "Valider mon scénario d'équipement";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur d'équipement &amp; rentabilité • Chapitre 21.6</p>
          <h3>Calibrez votre niveau de mécanisation et d'automatisation</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Surface cultivée : <strong data-v-areaM2>${state.areaM2.toLocaleString("fr-FR")} m²</strong></span>
          <input type="range" min="200" max="20000" step="100" value="${state.areaM2}" data-r="areaM2" />
        </label>

        <label class="lab-field">
          <span>Nombre de tunnels / serres froides : <strong data-v-tunnelCount>${state.tunnelCount}</strong></span>
          <input type="range" min="0" max="6" step="1" value="${state.tunnelCount}" data-r="tunnelCount" />
        </label>

        <label class="lab-field">
          <span>Relief &amp; portage</span>
          <select class="season-select" data-s="slope">
            <option value="plat" ${state.slope === "plat" ? "selected" : ""}>Terrain plat, accès compost proche</option>
            <option value="pente" ${state.slope === "pente" ? "selected" : ""}>Terrain en pente ou longues distances de brouette</option>
          </select>
        </label>

        <label class="lab-field">
          <span>Priorité de pilotage</span>
          <select class="season-select" data-s="focus">
            <option value="budget" ${state.focus === "budget" ? "selected" : ""}>Sobriété budgétaire maximale (occasion / mutualisation)</option>
            <option value="equilibre" ${state.focus === "equilibre" ? "selected" : ""}>Équilibre coût / confort / sol vivant</option>
            <option value="confort" ${state.focus === "confort" ? "selected" : ""}>Préserver le dos (assistance batterie prioritaire)</option>
            <option value="debit" ${state.focus === "debit" ? "selected" : ""}>Débit de chantier maximal (grandes séries)</option>
          </select>
        </label>
      </div>

      <div class="lab-checks-row" style="display:flex;flex-wrap:wrap;gap:0.75rem 1.25rem;margin:0.85rem 0 1rem;">
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.95rem;cursor:pointer;">
          <input type="checkbox" data-c="hasWaxVents" ${state.hasWaxVents ? "checked" : ""} />
          <span>Ouvrants automatiques (vérins à cire / thermostat)</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.95rem;cursor:pointer;">
          <input type="checkbox" data-c="hasAutoIrrigation" ${state.hasAutoIrrigation ? "checked" : ""} />
          <span>Programmateur + électrovannes d'arrosage</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.95rem;cursor:pointer;">
          <input type="checkbox" data-c="hasTensiometer" ${state.hasTensiometer ? "checked" : ""} />
          <span>Tensiomètre de sol (zéro surarrosage)</span>
        </label>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
        <span class="muted" style="font-size:0.9rem;">Testez au moins deux surfaces (ex. 1 500 m² puis 1,2 ha) pour observer le saut d'amortissement.</span>
      </div>
    `;

    update();

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        update();
      });
    });

    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        interactions += 1;
        update();
      });
    });

    host.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.c] = chk.checked;
        interactions += 1;
        update();
      });
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        const r = compute(state);
        recordExerciseComplete("atelier-mecanisation", {
          areaM2: state.areaM2,
          tier: r.tierName,
          interactions,
        });
        update();
      }
    });
  }

  init();
}
