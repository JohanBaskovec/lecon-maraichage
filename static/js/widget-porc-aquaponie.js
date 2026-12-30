import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-porc-aquaponie"]');

if (host) {
  const SYSTEMS = {
    porc: {
      label: "Porc rustique plein air (Gascon, Noir de Bigorre, Basque)",
      minAreaM2: 500,
      energy: "Très faible (électrificateur de clôture ~2–5 W solaire)",
      reglement: "Déclaration EDE obligatoire dès 1 porc, double clôture anti-sangliers (biosécurité PPA), interdiction stricte des eaux grasses contenant viande/charcuterie, abattoir + dépistage obligatoire de la trichine.",
    },
    etang: {
      label: "Pisciculture extensive en étang naturel (carpe, tanche, gardon)",
      minAreaM2: 1000,
      energy: "0 W (autonomie solaire & biologique intégrale)",
      reglement: "Réglementation Loi sur l'Eau (déclaration > 1 000 m² / autorisation > 3 ha selon bassin, droit d'eau, grilles anti-évasion, vidange encadrée).",
    },
    aquaponie: {
      label: "Aquaponie en serre (circuit fermé poissons + salades/herbes)",
      minAreaM2: 15,
      energy: "Critique 24 h/24 (pompe à eau + bulleur O₂ continu)",
      reglement: "Déclaration sanitaire si vente de poissons ; autonomie alimentaire limitée si l'on achète des granulés piscicoles (farines de poisson).",
    },
  };

  const POWER = {
    secours: { label: "Réseau 230 V + batterie de secours / alarme panne", okAqua: true },
    reseau_seul: { label: "Réseau 230 V sans secours ni alarme", okAqua: false },
    zero_elec: { label: "Terrain sans électricité (ou petit solaire 12 V)", okAqua: false },
  };

  const FEED = {
    petit_lait_glands: { label: "Petit-lait de fromagerie, surplus de courges et pommes de terre cuites, glands" },
    eau_naturelle: { label: "Étang argileux existant / eau vive fraîche (< 18 °C)" },
    granules: { label: "Aliment complet acheté (céréales ou granulés poisson)" },
  };

  const state = {
    sys: "porc",
    areaM2: 1500,
    power: "zero_elec",
    feed: "petit_lait_glands",
  };

  let done = isExerciseCompletedLocal("atelier-porc-aquaponie");
  let interactions = 0;

  function compute() {
    const s = SYSTEMS[state.sys];
    const p = POWER[state.power];
    let outputVal = "";
    let outputSub = "";
    let warn = false;
    const notes = [];

    if (state.sys === "porc") {
      const pigs = Math.max(2, Math.min(8, Math.floor(state.areaM2 / 600) * 2));
      if (state.areaM2 < 600) {
        warn = true;
        outputVal = "Surface trop étroite";
        outputSub = "≥ 500–1 000 m² pour 2 porcs en rotation";
        notes.push("En dessous de 600 m², deux porcs (espèce grégaire : jamais seul !) transforment vite la parcelle en bourbier permanent. Prévoyez plusieurs parcs tournants, un abri paillé et une souille boueuse l'été (le porc ne transpire pas).");
      } else {
        outputVal = `2 à ${pigs} porcs/an`;
        outputSub = "≈ 160–220 kg carcasse pour 2 porcs";
        notes.push(
          state.feed === "petit_lait_glands"
            ? "Synergie royale : le petit-lait, les courges, pommes de terre cuites (jamais crues !) et le panage sous chênes/châtaigniers couvrent une grande part de la ration et donnent une viande exceptionnelle."
            : "Sans coproduits gratuits (petit-lait, glands, surplus maraîchers), l'achat intégral d'aliment bio pèse lourdement sur le budget."
        );
      }
      notes.push(`Cadre sanitaire impératif : ${s.reglement}`);
    } else if (state.sys === "etang") {
      const ha = state.areaM2 / 10000;
      const kgYr = Math.round(ha * 220);
      if (state.areaM2 < 1000) {
        warn = true;
        outputVal = "Mare (< 1 000 m²)";
        outputSub = "Trop petit pour une vraie pisciculture";
        notes.push("Sous 1 000 m², privilégiez une mare écologique SANS poissons (Ch. 19.4) plutôt qu'une pisciculture surpeuplée qui vire à l'eau verte et détruit les amphibiens.");
      } else {
        outputVal = `≈ ${kgYr} kg/an`;
        outputSub = "Charge extensive ~150–300 kg/ha";
        notes.push("Sans nourrissage intensif, l'étang nourrit carpes, tanches et gardons via la chaîne planctonique naturelle (0 W, zéro panne !). Pour la truite, seule une eau vive courante < 18 °C et très oxygénée convient.");
      }
      notes.push(`Réglementation : ${s.reglement}`);
    } else {
      const lettuceM2 = Math.min(40, Math.max(4, Math.round(state.areaM2 * 0.25)));
      const fishKg = Math.round(lettuceM2 * 1.5);
      outputVal = `≈ ${fishKg} kg + ${lettuceM2} m²`;
      outputSub = "Poissons + légumes-feuilles/herbes";
      if (!p.okAqua) {
        warn = true;
        notes.push("ALERTE ASPHYXIE : sans secours électrique ni alarme, une coupure de pompe ou d'aérateur de 2 à 3 h par temps chaud tue tout le stock de poissons !");
      } else {
        notes.push("Alimentation sécurisée : vérifiez tout de même votre compromis pH (6,8–7,0 entre poissons à 7,2, bactéries Nitrosomonas/Nitrobacter à 7,5 et plantes à 6,2) et supplémentez en fer chélaté, potassium et calcium pour les légumes-fruits.");
      }
      notes.push("Mythe de l'autonomie fermée : l'aquaponie économise ~85–90 % d'eau, mais reste dépendante d'un apport extérieur en nourriture riche en protéines (granulés poisson, ou élevage d'insectes/lentilles d'eau en complément).");
    }

    return { outputVal, outputSub, energy: s.energy, warn, notes };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Comparateur de filières";
    }
    host.querySelector("[data-v-areaM2]").textContent = `${state.areaM2.toLocaleString("fr-FR")} m²`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Potentiel réaliste</span>
            <strong class="calc-kpi-val">${escapeHtml(r.outputVal)}</strong>
            <small>${escapeHtml(r.outputSub)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Dépendance énergétique</span>
            <strong class="calc-kpi-val">${state.sys === "etang" ? "0 W ✓" : state.sys === "porc" ? "Très faible ✓" : "Critique 24 h/24 ⚠"}</strong>
            <small>${escapeHtml(r.energy)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Autonomie alimentaire</span>
            <strong class="calc-kpi-val">${state.sys === "etang" ? "Élevée" : state.sys === "porc" ? "Forte si coproduits" : "Partielle (granulés)"}</strong>
            <small>Sans promesses irréalistes</small>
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
      recordExerciseComplete("atelier-porc-aquaponie", { sys: state.sys, power: state.power });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Synergies &amp; esprit critique • Chapitre 22.1</p>
        <h3>Évaluateur réaliste : porc plein air, étang piscicole extensif ou aquaponie</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Système étudié</span>
        <select class="season-select" data-s="sys">
          ${Object.entries(SYSTEMS).map(([k, v]) => `<option value="${k}" ${state.sys === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Surface dédiée : <strong data-v-areaM2></strong></span>
        <input type="range" min="20" max="5000" step="20" value="${state.areaM2}" data-r="areaM2" />
      </label>
      <label class="lab-field">
        <span>Fiabilité électrique du site</span>
        <select class="season-select" data-s="power">
          ${Object.entries(POWER).map(([k, v]) => `<option value="${k}" ${state.power === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Ressource alimentaire principale</span>
        <select class="season-select" data-s="feed">
          ${Object.entries(FEED).map(([k, v]) => `<option value="${k}" ${state.feed === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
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
