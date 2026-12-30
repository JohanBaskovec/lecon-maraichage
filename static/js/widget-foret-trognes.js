import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-foret-trognes"]');

if (host) {
  const SPECIES = {
    robinier: {
      label: "Robinier faux-acacia",
      pci: 2150,
      durClass: "Durabilité EN 350 : Classe 1–2 (très durable — emploi cl. 4 en terre : 25–40 ans)",
      yieldFactor: 1.05,
      brfNote: "Très calorifique mais épineux : idéal surtout en piquets imputrescibles et bois de feu très dense.",
      trogneOk: true,
    },
    chataignier: {
      label: "Châtaignier",
      pci: 1750,
      durClass: "Durabilité EN 350 : Classe 2 (durable — emploi cl. 3–4 en terre : 15–25 ans, riche en tanins)",
      yieldFactor: 1.15,
      brfNote: "Éclate au feu ouvert (préférer poêle fermé), excellent en taillis, piquets, bardeaux et vannerie.",
      trogneOk: true,
    },
    chene: {
      label: "Chêne (cœur hors aubier)",
      pci: 2100,
      durClass: "Durabilité EN 350 : Classe 2 (duramen durable — emploi cl. 3.2–4 : 15–20 ans ; aubier cl. 5 périssable)",
      yieldFactor: 0.95,
      brfNote: "Séchage 24 mois minimum (pluie d'abord pour laver les tanins, puis abri ventilé).",
      trogneOk: true,
    },
    frene: {
      label: "Frêne commun",
      pci: 2050,
      durClass: "Durabilité EN 350 : Classe 5 (non durable en terre : 2–4 ans)",
      yieldFactor: 1.05,
      brfNote: "Roi des trognes : excellent bois de feu, manches d'outils, BRF équilibré et fourrage foliaire d'été !",
      trogneOk: true,
    },
    charme: {
      label: "Charme",
      pci: 2200,
      durClass: "Durabilité EN 350 : Classe 5 (non durable en terre : 2–3 ans)",
      yieldFactor: 1.0,
      brfNote: "Meilleur pouvoir calorifique de nos feuillus + BRF de très haute qualité mycorhizienne.",
      trogneOk: true,
    },
    saule: {
      label: "Saule blanc / osier",
      pci: 1350,
      durClass: "Durabilité EN 350 : Classe 5 (non durable en terre : 2–3 ans)",
      yieldFactor: 1.35,
      brfNote: "Croissance éclair en sol frais : champion des trognes de fond de vallée, vannerie, fourrage d'été et BRF.",
      trogneOk: true,
    },
    hetre: {
      label: "Hêtre",
      pci: 2000,
      durClass: "Durabilité EN 350 : Classe 5 (non durable — pourrit en 2–3 ans au sol)",
      yieldFactor: 1.0,
      brfNote: "Excellent bois de chauffage, mais rejette mal en trogne âgée : préférer la futaie irrégulière ou jardinée.",
      trogneOk: false,
    },
    resineux: {
      label: "Résineux (sapin / épicéa)",
      pci: 1550,
      durClass: "Durabilité EN 350 : Classe 4 (peu durable — 2–5 ans sans traitement ; mélèze/douglas cl. 3 hors sol)",
      yieldFactor: 1.25,
      brfNote: "Ne rejette pas de souche (zéro trogne), BRF à limiter (< 20 % du mélange) sur sol déjà acide.",
      trogneOk: false,
    },
  };

  // Facteurs officiels NF Bois de Chauffage : volume apparent occupé par 1 stère (1 m³ en bûches de 1 m)
  const LOG_FACTORS = {
    100: { label: "100 cm (1 m — référence)", factor: 1.0 },
    50: { label: "50 cm", factor: 0.8 },
    33: { label: "33 cm", factor: 0.7 },
    25: { label: "25 cm", factor: 0.6 },
  };

  const state = {
    mode: "woodlot",
    areaHa: 1.0,
    trognes: 20,
    species: "frene",
    logLen: "33",
    cycleYr: 7,
  };

  let done = isExerciseCompletedLocal("atelier-foret-trognes");
  let interactions = 0;

  function compute() {
    const sp = SPECIES[state.species];
    const lf = LOG_FACTORS[state.logLen];
    let annualSteres;
    let annualBrfM3;
    let annualHarvestCount = 0;

    if (state.mode === "woodlot") {
      // Accroissement biologique prudent en taillis feuillu : ~5 stères/ha/an modulé par l'essence
      annualSteres = state.areaHa * 5.0 * sp.yieldFactor;
      annualBrfM3 = annualSteres * 0.65;
    } else {
      // Une trogne mature recépée tous les 5–9 ans produit ~1,0 à 1,3 stère par coupe (~0,15 stère/an/arbre)
      annualHarvestCount = Math.max(1, Math.round(state.trognes / state.cycleYr));
      const steresPerTreePerCut = 1.05 * sp.yieldFactor * (state.cycleYr / 7);
      annualSteres = (state.trognes / state.cycleYr) * steresPerTreePerCut;
      annualBrfM3 = annualSteres * 1.1;
    }

    const apparentM3 = annualSteres * lf.factor;
    const kwhPerYear = annualSteres * sp.pci * 0.78; // rendement poêle performant ~78 %

    const notes = [];
    if (state.mode === "trognes" && !sp.trogneOk) {
      notes.push(`Attention : ${sp.label} ne convient pas ou très mal à la conduite en trogne (ne rejette pas de souche/tête). Choisissez frêne, charme, saule, chêne, châtaignier ou mûrier.`);
    } else if (state.mode === "trognes") {
      notes.push(`En échelonnant la coupe sur ${state.cycleYr} ans, vous recépez environ ${annualHarvestCount} trogne(s) chaque hiver (hors sève, novembre à février), en laissant toujours les autres abriter la faune et ombrager les bêtes.`);
    } else {
      notes.push(`Sur ${state.areaHa.toFixed(1).replace(".", ",")} ha gérés en douceur (prélèvement inférieur à l'accroissement biologique), vous pouvez récolter durablement sans appauvrir la forêt — en gardant au moins 5 à 10 arbres morts ou à cavités par hectare.`);
    }

    notes.push(`Piège du cubage : ${annualSteres.toFixed(1).replace(".", ",")} stères recoupés en ${state.logLen} cm occupent exactement ${apparentM3.toFixed(2).replace(".", ",")} m³ apparents rangés (facteur × ${lf.factor.toFixed(2).replace(".", ",")}), car des bûches plus courtes laissent moins de vides entre elles.`);
    notes.push(`Durabilité des piquets en terre : ${sp.durClass}. ${sp.brfNote}`);

    return { annualSteres, apparentM3, annualBrfM3, kwhPerYear, notes, warn: state.mode === "trognes" && !sp.trogneOk };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur sylvicole";
    }
    const vArea = host.querySelector("[data-v-areaHa]");
    if (vArea) vArea.textContent = `${state.areaHa.toFixed(1).replace(".", ",")} ha`;
    const vTrognes = host.querySelector("[data-v-trognes]");
    if (vTrognes) vTrognes.textContent = `${state.trognes} arbres`;
    const vCycle = host.querySelector("[data-v-cycleYr]");
    if (vCycle) vCycle.textContent = `${state.cycleYr} ans`;

    const areaWrap = host.querySelector("[data-wrap-area]");
    const trogneWrap = host.querySelector("[data-wrap-trognes]");
    const cycleWrap = host.querySelector("[data-wrap-cycle]");
    if (areaWrap) areaWrap.style.display = state.mode === "woodlot" ? "" : "none";
    if (trogneWrap) trogneWrap.style.display = state.mode === "trognes" ? "" : "none";
    if (cycleWrap) cycleWrap.style.display = state.mode === "trognes" ? "" : "none";

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Récolte durable / an</span>
            <strong class="calc-kpi-val">${r.annualSteres.toFixed(1).replace(".", ",")} stères</strong>
            <small>≈ ${Math.round(r.kwhPerYear).toLocaleString("fr-FR")} kWh utiles (bois sec &lt; 20 %)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Volume apparent rangé (${state.logLen} cm)</span>
            <strong class="calc-kpi-val">${r.apparentM3.toFixed(2).replace(".", ",")} m³</strong>
            <small>Facteur NF : × ${LOG_FACTORS[state.logLen].factor.toFixed(2).replace(".", ",")}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">BRF valorisable / an</span>
            <strong class="calc-kpi-val">≈ ${r.annualBrfM3.toFixed(1).replace(".", ",")} m³</strong>
            <small>Rameaux &lt; 7 cm (paillis pour ~${Math.round(r.annualBrfM3 * 25)} m² sur 4 cm)</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.warn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-foret-trognes", { mode: state.mode, species: state.species, logLen: state.logLen });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Sylviculture &amp; cubage • Chapitre 24.1</p>
        <h3>Planificateur de petit bois / trognes &amp; convertisseur stère → m³ apparent</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Système géré</span>
        <select class="season-select" data-s="mode">
          <option value="woodlot" selected>Petit bois / taillis feuillu (ha)</option>
          <option value="trognes">Linéaire d'arbres têtards (trognes)</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Essence dominante</span>
        <select class="season-select" data-s="species">
          ${Object.entries(SPECIES).map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Longueur des bûches</span>
        <select class="season-select" data-s="logLen">
          ${Object.entries(LOG_FACTORS).map(([k, v]) => `<option value="${k}" ${state.logLen === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field" data-wrap-area>
        <span>Surface boisée : <strong data-v-areaHa></strong></span>
        <input type="range" min="0.2" max="5.0" step="0.2" value="${state.areaHa}" data-r="areaHa" />
      </label>
      <label class="lab-field" data-wrap-trognes style="display:none;">
        <span>Nombre de trognes : <strong data-v-trognes></strong></span>
        <input type="range" min="5" max="80" step="5" value="${state.trognes}" data-r="trognes" />
      </label>
      <label class="lab-field" data-wrap-cycle style="display:none;">
        <span>Rotation de coupe : <strong data-v-cycleYr></strong></span>
        <input type="range" min="5" max="12" step="1" value="${state.cycleYr}" data-r="cycleYr" />
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      update();
    });
  });
  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });

  update();
}
