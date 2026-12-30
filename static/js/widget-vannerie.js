import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-vannerie"]');

if (host) {
  const PROJECTS = {
    panier_rond: {
      label: "Panier rond de récolte (sur croisée)",
      unit: "cm de diamètre",
      minSize: 22,
      maxSize: 48,
      step: 2,
      defaultSize: 34,
      recommendedRodLenM: (size) => (size <= 28 ? 1.2 : size <= 38 ? 1.5 : 1.8),
    },
    panier_arceaux: {
      label: "Panier à côtes sur arceaux (rustique)",
      unit: "cm de longueur",
      minSize: 26,
      maxSize: 52,
      step: 2,
      defaultSize: 38,
      recommendedRodLenM: (size) => (size <= 34 ? 1.2 : 1.5),
    },
    plessis: {
      label: "Plessis de bordure potagère (hauteur 30 cm)",
      unit: "mètres linéaires",
      minSize: 2,
      maxSize: 12,
      step: 1,
      defaultSize: 4,
      recommendedRodLenM: () => 2.0,
    },
  };

  const MATERIALS = {
    osier_brut: {
      label: "Osier brut sec (avec écorce, séché 3–6 mois)",
      baseSoakPer30cmDays: 1.0,
      moiteHours: 24,
      shrinkRisk: false,
      peeled: false,
      note: "Meilleur compromis solidité/durabilité pour un panier serré qui ne prendra pas de jeu.",
    },
    osier_blanc: {
      label: "Osier blanc sec (écorcé)",
      baseSoakPer30cmDays: 0,
      fixedSoakHours: 2.5,
      moiteHours: 6,
      shrinkRisk: false,
      peeled: true,
      note: "Sans écorce, l'eau pénètre très vite : 1 à 4 h de trempage suffisent largement (sinon taches et fibres cassantes).",
    },
    osier_vert: {
      label: "Osier frais coupé en hiver (« en vert »)",
      baseSoakPer30cmDays: 0,
      fixedSoakHours: 0,
      moiteHours: 0,
      shrinkRisk: true,
      peeled: false,
      note: "Aucun trempage requis, mais retrait de 8–12 % au séchage : idéal en plessis ou panier rustique, déconseillé pour un panier serré durable.",
    },
    noisetier_clematite: {
      label: "Noisetier (arceaux/piquets) + clématite ou cornouiller",
      baseSoakPer30cmDays: 0,
      fixedSoakHours: 0,
      moiteHours: 0,
      shrinkRisk: true,
      peeled: false,
      note: "S'utilise idéalement frais (ou ressuyé 1 semaine à l'ombre) pour les plessis et paniers à côtes sur arceaux.",
    },
  };

  const BORDERS = {
    roulee_31: {
      label: "Bordure roulée classique (3 derrière 1, 2 devant)",
      extraRodCm: 28,
      rigidity: "Très haute (idéale pour un panier de récolte lourd)",
    },
    roulee_simple: {
      label: "Bordure torche simple (2 derrière 1, 1 devant)",
      extraRodCm: 20,
      rigidity: "Bonne (corbeille légère ou petit panier)",
    },
    ligature_arceau: {
      label: "Ligature en « œil de Dieu » / bordure de plessis",
      extraRodCm: 10,
      rigidity: "Adaptée aux arceaux de noisetier et aux plessis",
    },
  };

  let state = {
    project: "panier_rond",
    material: "osier_brut",
    size: 34,
    waterTempC: 10,
    border: "roulee_31",
    addHandle: true,
  };
  let done = isExerciseCompletedLocal("atelier-vannerie");
  let interactions = 0;

  function compute(s) {
    const proj = PROJECTS[s.project];
    const mat = MATERIALS[s.material];
    const border = BORDERS[s.border];
    const rodLenM = proj.recommendedRodLenM(s.size);

    // Temps de trempage
    let soakLabel = "Aucun trempage (bois frais)";
    let moiteLabel = "Ressuyage de 4–7 jours à l'ombre conseillé";
    if (s.material === "osier_brut") {
      const baseDays = (rodLenM * 100) / 30; // ~1 j / 30 cm
      const tempFactor = s.waterTempC <= 6 ? 1.45 : s.waterTempC <= 12 ? 1.05 : s.waterTempC <= 18 ? 0.8 : 0.65;
      const minDays = Math.max(3, Math.round(baseDays * tempFactor * 0.85));
      const maxDays = Math.max(minDays + 1, Math.round(baseDays * tempFactor * 1.2));
      soakLabel = `${minDays} à ${maxDays} jours en eau froide`;
      moiteLabel = "24 h sous toile humide (« mise en moite »)";
    } else if (s.material === "osier_blanc") {
      const hMin = s.waterTempC <= 10 ? 2 : 1;
      const hMax = s.waterTempC <= 10 ? 4 : 3;
      soakLabel = `${hMin} à ${hMax} heures seulement`;
      moiteLabel = "4 à 8 h sous linge humide";
    }

    // Estimation du nombre de brins
    let totalBrins = 0;
    let detailBrins = "";
    if (s.project === "panier_rond") {
      const croisee = s.size >= 34 ? 8 : 6; // 4x4 ou 3x3
      const montants = croisee * 4; // 2 montants par rayon (croisee*2 rayons)
      const fondBrins = Math.round(s.size * 0.35);
      const torcheBrins = 6;
      const clotureBrins = Math.round(montants * (s.size >= 36 ? 2.4 : 2.0));
      const anseBrins = s.addHandle ? 7 : 0;
      totalBrins = croisee + fondBrins + montants + torcheBrins + clotureBrins + anseBrins;
      detailBrins = `Croisée ${croisee / 2} × ${croisee / 2} (${croisee}) • Fond (~${fondBrins}) • Montants (${montants}) • Torche (${torcheBrins}) • Clôture (~${clotureBrins})${s.addHandle ? " • Anse (1 gros + 6 fins)" : ""}`;
    } else if (s.project === "panier_arceaux") {
      const arceaux = 2;
      const cotes = s.size >= 40 ? 14 : 10;
      const tissage = Math.round(s.size * 1.45);
      totalBrins = arceaux + cotes + tissage;
      detailBrins = `2 arceaux (noisetier/saule) • ${cotes} côtes courbées • ~${tissage} brins souples de tissage`;
    } else {
      const piquets = Math.ceil(s.size / 0.4) + 1;
      const brinsTresses = Math.round(s.size * 9);
      totalBrins = piquets + brinsTresses;
      detailBrins = `${piquets} piquets durables (robinier faux-acacia imputrescible ou cœur de châtaignier tous les 40 cm) • ~${brinsTresses} tiges souples (hauteur 30 cm)`;
    }

    const alerts = [];
    let verdict = "ok";

    if (s.project === "panier_rond" && s.material === "osier_vert") {
      verdict = "warn";
      alerts.push("Attention au retrait ! Un panier rond tressé en osier vert perdra 8–12 % de diamètre en séchant et prendra du jeu : préférez l'osier brut séché 3–6 mois puis trempé.");
    }
    if (s.project === "panier_rond" && s.material === "noisetier_clematite") {
      verdict = "warn";
      alerts.push("Le noisetier et la clématite conviennent beaucoup mieux à un panier sur arceaux ou à un plessis qu'à un panier rond sur fond croisé (trop rigides pour la bordure roulée).");
    }
    if (s.project === "panier_rond" && s.border === "ligature_arceau") {
      verdict = "warn";
      alerts.push("Pour un panier rond sur montants, utilisez une bordure roulée (par ex. 3 derrière 1, 2 devant) qui bloque la clôture sans glissement.");
    }
    if (s.project === "plessis" && s.material === "osier_blanc") {
      verdict = "warn";
      alerts.push("Inutile de gaspiller de l'osier blanc écorcé en extérieur : au contact de la terre humide, utilisez des rejets verts de noisetier, saule ou châtaignier.");
    }
    if (s.material === "osier_brut" && s.waterTempC <= 6) {
      alerts.push("Eau très froide (≤ 6 °C) : la pénétration de l'eau à travers l'écorce est lente — vérifiez la souplesse d'un brin test avant de sortir toute la botte.");
    }
    if (s.project === "panier_rond") {
      alerts.push("Règle de stabilité : donnez au fond une légère courbure en « cul de bouteille » (bombé vers l'intérieur, creux côté sol), pincez les montants au sécateur avant de les relever et tassez la clôture au battoir.");
      if (s.addHandle) {
        alerts.push("Anse lourde (tomates, courges, pommes de terre) : enfoncez les extrémités biseautées de l'anse profondément dans la paroi jusqu'à la torche avant de ligaturer en spirale.");
      }
    }
    if (s.project === "plessis") {
      alerts.push("Durabilité au potager : utilisez des piquets de robinier faux-acacia (classe 4 naturelle, imputrescible) ou de cœur de châtaignier (classe 3, très durable) ; les tiges tressées tiendront 4 à 7 ans avant de retourner au compost.");
    }
    alerts.push(mat.note);

    return { proj, mat, border, rodLenM, soakLabel, moiteLabel, totalBrins, detailBrins, alerts, verdict };
  }

  function update() {
    const r = compute(state);
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur interactif";
    }
    const sizeLabel = host.querySelector("[data-size-label]");
    if (sizeLabel) {
      sizeLabel.innerHTML = `Dimension (${escapeHtml(r.proj.unit)}) : <strong>${state.size}</strong>`;
    }
    const vTemp = host.querySelector("[data-v-temp]");
    if (vTemp) vTemp.textContent = `${state.waterTempC} °C`;

    const handleWrap = host.querySelector("[data-handle-wrap]");
    if (handleWrap) {
      handleWrap.style.display = state.project === "panier_rond" ? "" : "none";
    }

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Trempage &amp; mise en moite</span>
            <strong class="calc-kpi-val">${escapeHtml(r.soakLabel)}</strong>
            <small>${escapeHtml(r.moiteLabel)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Brins estimés (calibre ${r.rodLenM.toFixed(1).replace(".", ",")} m)</span>
            <strong class="calc-kpi-val">~${r.totalBrins.toLocaleString("fr-FR")} brins</strong>
            <small>${escapeHtml(r.detailBrins)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Finition &amp; tenue</span>
            <strong class="calc-kpi-val">${escapeHtml(r.border.label.split("(")[0].trim())}</strong>
            <small>${escapeHtml(r.border.rigidity)}</small>
          </div>
        </div>

        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }

    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Plan de vannerie validé" : "Valider mon plan de vannerie";
    }
  }

  function init() {
    const p = PROJECTS[state.project];
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Planificateur vannerie • Chapitre 30.1</p>
          <h3>Planificateur de vannerie : essence, trempage, brins &amp; bordure</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Ouvrage à fabriquer</span>
          <select class="season-select" data-s="project">
            ${Object.entries(PROJECTS).map(([k, v]) => `<option value="${k}" ${state.project === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Fibre / préparation</span>
          <select class="season-select" data-s="material">
            ${Object.entries(MATERIALS).map(([k, v]) => `<option value="${k}" ${state.material === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
          </select>
        </label>
        <label class="lab-field">
          <span data-size-label>Dimension (${escapeHtml(p.unit)}) : <strong>${state.size}</strong></span>
          <input type="range" min="${p.minSize}" max="${p.maxSize}" step="${p.step}" value="${state.size}" data-r="size" />
        </label>
        <label class="lab-field">
          <span>Température de l'eau de trempage : <strong data-v-temp>${state.waterTempC} °C</strong></span>
          <input type="range" min="4" max="22" step="1" value="${state.waterTempC}" data-r="waterTempC" />
        </label>
        <label class="lab-field">
          <span>Type de bordure / finition</span>
          <select class="season-select" data-s="border">
            ${Object.entries(BORDERS).map(([k, v]) => `<option value="${k}" ${state.border === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
          </select>
        </label>
      </div>

      <div class="lab-checks-row" style="margin:0.75rem 0 1rem;" data-handle-wrap>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="addHandle" ${state.addHandle ? "checked" : ""} />
          <span>Ajouter une anse de récolte solidement ancrée jusqu'à la torche</span>
        </label>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    update();

    host.querySelector('[data-s="project"]')?.addEventListener("change", (e) => {
      state.project = e.target.value;
      const np = PROJECTS[state.project];
      state.size = np.defaultSize;
      const range = host.querySelector('[data-r="size"]');
      if (range) {
        range.min = String(np.minSize);
        range.max = String(np.maxSize);
        range.step = String(np.step);
        range.value = String(np.defaultSize);
      }
      if (state.project === "plessis" || state.project === "panier_arceaux") {
        state.border = "ligature_arceau";
        const bSel = host.querySelector('[data-s="border"]');
        if (bSel) bSel.value = state.border;
      } else {
        state.border = "roulee_31";
        const bSel = host.querySelector('[data-s="border"]');
        if (bSel) bSel.value = state.border;
      }
      interactions += 1;
      update();
    });

    host.querySelectorAll('[data-s="material"], [data-s="border"]').forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        interactions += 1;
        update();
      });
    });

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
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
        recordExerciseComplete("atelier-vannerie", {
          project: state.project,
          material: state.material,
          size: state.size,
          interactions,
        });
        update();
      }
    });
  }

  init();
}
