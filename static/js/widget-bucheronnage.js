import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-bucheronnage"]');

if (host) {
  const CONDITIONS = {
    sain_droit: {
      label: "Feuillu sain, tronc droit, vent calme",
      risk: "modere",
      splitTip: "Fendez sur un billot à hauteur de genou en visant les fissures radiales naturelles (fentes de retrait), jamais en plein nœud.",
      fellingNote: "Abattage directionnel classique : entaille ouverte 45–70°, puis trait d'abattage horizontal légèrement au-dessus du plancher.",
    },
    penche_arriere: {
      label: "Arbre penché en arrière (contre le sens visé)",
      risk: "eleve",
      splitTip: "Une fois tronçonné, le bois de tension (face convexe) peut coincer la lame : tronçonnez d'abord du côté comprimé puis finissez par la tension.",
      fellingNote: "Coins plastique ou aluminium INDISPENSABLES (jamais d'acier près de la chaîne !) dès que le guide-chaîne a la place, afin d'éviter le pincement et de soulever l'arbre dans le sens voulu. Au-delà de 35 cm Ø ou forte pente arrière : treuil manuel (type Tirfor) ou bûcheron professionnel.",
    },
    penche_avant: {
      label: "Fort penchant avant (risque d'éclatement / « barber chair »)",
      risk: "critique",
      splitTip: "Essences nerveuses (frêne, châtaignier) : fendent très facilement au merlin dès que les rondins sont coupés droit.",
      fellingNote: "DANGER ÉCLATEMENT VERTICAL : un trait arrière classique peut fendre brutalement le tronc vers le haut et projeter la bille en arrière ! Technique avancée d'attaque en mortaise réservée aux opérateurs formés (ou faire appel à un professionnel).",
    },
    mort_chicot: {
      label: "Arbre mort / sec / branches mortes suspendues (chicots)",
      risk: "critique",
      splitTip: "Le bois très sec ou gelé se fend nettement mieux au merlin, mais attention aux éclats projetés (lunettes obligatoires).",
      fellingNote: "STOP — DANGER MORTEL : les vibrations de la tronçonneuse et des coins font tomber les branches mortes (faiseuses de veuves) et le cœur pourri supprime toute charnière fiable ! Ne pas abattre seul : périmètre élargi et professionnel/treuil à distance obligatoire.",
    },
  };

  const state = {
    diamCm: 30,
    cond: "sain_droit",
    epiPantalon: true,
    epiCasque: true,
    epiBottes: true,
    epiBinome: true,
  };

  let done = isExerciseCompletedLocal("atelier-bucheronnage");
  let interactions = 0;

  function compute() {
    const c = CONDITIONS[state.cond];
    const notchMin = Math.round(state.diamCm * 0.25);
    const notchMax = Math.round(state.diamCm * 0.33);
    const hingeCm = Math.max(2.5, Math.round(state.diamCm * 0.1 * 10) / 10);
    const stepUpCm = state.diamCm >= 40 ? "3 à 5 cm" : "2 à 3 cm";

    const missingEpi = [];
    if (!state.epiPantalon) missingEpi.push("pantalon anticoupure classe 1 minimum (fibres qui bloquent la chaîne en < 0,1 s)");
    if (!state.epiCasque) missingEpi.push("casque forestier + visière grillagée + coquilles antibruit");
    if (!state.epiBottes) missingEpi.push("chaussures/bottes anticoupure coquées");
    if (!state.epiBinome) missingEpi.push("binôme hors zone de chute (2× hauteur d'arbre) + trousse garrot");

    const dangerStop = missingEpi.length > 0 || c.risk === "critique" || state.diamCm >= 55;
    const alerts = [];
    if (missingEpi.length > 0) {
      alerts.push(`STOP EPI INCOMPLET — ne démarrez jamais la tronçonneuse sans : ${missingEpi.join(" ; ")}.`);
    } else {
      alerts.push("Liste de contrôle EPI complète : vérifiez le frein de chaîne avant coupe et dégagez deux couloirs de repli à 45° vers l'arrière (zéro ronce ni souche au sol).");
    }
    if (state.diamCm >= 55) {
      alerts.push(`Diamètre important (${state.diamCm} cm) : dépasse souvent la longueur utile du guide-chaîne et multiplie les forces en jeu — formation pratique certifiée ou bûcheron professionnel indispensable.`);
    }
    alerts.push(c.fellingNote);
    alerts.push(`Fendage & entretien : ${c.splitTip} Lime ronde adaptée au pas de chaîne (angle 25–30°), limiteurs de profondeur à 0,65 mm.`);

    return { notchMin, notchMax, hingeCm, stepUpCm, dangerStop, alerts };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur sécurité abattage";
    }
    const vDiam = host.querySelector("[data-v-diamCm]");
    if (vDiam) vDiam.textContent = `${state.diamCm} cm`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Profondeur entaille (1/4–1/3 Ø)</span>
            <strong class="calc-kpi-val">${r.notchMin} à ${r.notchMax} cm</strong>
            <small>Ouverture 45–70° côté chute</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Épaisseur charnière (≈ 1/10 Ø)</span>
            <strong class="calc-kpi-val">≈ ${r.hingeCm.toFixed(1).replace(".", ",")} cm</strong>
            <small>Ne JAMAIS scier la charnière !</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Décalage trait arrière</span>
            <strong class="calc-kpi-val">+${r.stepUpCm}</strong>
            <small>Au-dessus du plancher · repli à 45°</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.dangerStop ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-bucheronnage", { diamCm: state.diamCm, cond: state.cond });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Sécurité forestière • Chapitre 24.2</p>
        <h3>Calculateur d'entaille, charnière, zone de repli 45° &amp; audit EPI</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Diamètre du tronc (Ø) : <strong data-v-diamCm></strong></span>
        <input type="range" min="15" max="80" step="5" value="${state.diamCm}" data-r="diamCm" />
      </label>
      <label class="lab-field">
        <span>Configuration de l'arbre</span>
        <select class="season-select" data-s="cond">
          ${Object.entries(CONDITIONS).map(([k, v]) => `<option value="${k}" ${state.cond === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
    </div>
    <div class="lab-controls-grid" style="margin-top:0.65rem;">
      <label class="lab-field" style="flex-direction:row;align-items:center;gap:0.5rem;">
        <input type="checkbox" data-c="epiPantalon" checked />
        <span>Pantalon anticoupure (classe 1+)</span>
      </label>
      <label class="lab-field" style="flex-direction:row;align-items:center;gap:0.5rem;">
        <input type="checkbox" data-c="epiCasque" checked />
        <span>Casque visière + antibruit</span>
      </label>
      <label class="lab-field" style="flex-direction:row;align-items:center;gap:0.5rem;">
        <input type="checkbox" data-c="epiBottes" checked />
        <span>Chaussures anticoupure coquées</span>
      </label>
      <label class="lab-field" style="flex-direction:row;align-items:center;gap:0.5rem;">
        <input type="checkbox" data-c="epiBinome" checked />
        <span>Binôme à distance + trousse garrot</span>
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
  host.querySelectorAll("[data-c]").forEach((chk) => {
    chk.addEventListener("change", () => {
      state[chk.dataset.c] = chk.checked;
      markInteracted();
      update();
    });
  });

  update();
}
