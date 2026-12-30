import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-outils-forge"]');

if (host) {
  const WOOD_USES = {
    manche_choc: { label: "Manche à chocs / levier (grelinette, bêche, hache)", best: ["frene"] },
    piquet_sol: { label: "Piquet de clôture / tuteur durable en terre", best: ["acacia_chataignier"] },
    maillet: { label: "Maillet de frappe / chevilles / corps de rabot", best: ["hetre_charme"] },
    cuillere: { label: "Cuillère, louche, petit manche léger sculpté", best: ["bouleau_tilleul"] },
  };

  const WOOD_SPECIES = {
    frene: { label: "Frêne (Fraxinus excelsior)", strength: "Haute élasticité, absorbe les chocs", outdoor: false },
    acacia_chataignier: { label: "Robinier faux-acacia / Châtaignier", strength: "Robinier : classe 4 naturelle (flavonoïdes, imputrescible) ; châtaignier : classe 3 (tanins, piquets de cœur très durables)", outdoor: true },
    hetre_charme: { label: "Hêtre / Charme", strength: "Très dense, grain serré résistant à l'écrasement", outdoor: false },
    bouleau_tilleul: { label: "Bouleau / Tilleul", strength: "Tendre, léger, homogène et sans échardes", outdoor: false },
  };

  const STEELS = {
    fer_doux: { label: "Fer doux / fer à béton (< 0,25 % C)", hardenable: false, spark: "Longs jets orange droits, peu ramifiés" },
    ressort: { label: "Lame de ressort automobile (~0,6 % C)", hardenable: true, spark: "Gerbe brillante avec nombreuses étoiles" },
    lime: { label: "Vieille lime (~1,0–1,2 % C)", hardenable: true, spark: "Gerbe courte, très dense en étoiles lumineuses" },
  };

  const FORGE_TOOLS = {
    couteau: { label: "Couteau de récolte / ciseau à bois (tranchant fin)", minT: 190, maxT: 215, targetColor: "Jaune pâle à jaune paille clair (190–210 °C)" },
    choc: { label: "Binette / serfouette / hachette légère (outil de choc)", minT: 230, maxT: 255, targetColor: "Jaune foncé à brun-bronze (230–250 °C ; burin/merlin : 260–290 °C pourpre-bleu)" },
  };

  let state = {
    tab: "bois", // bois | forge
    // Onglet bois
    woodUse: "manche_choc",
    woodSpecies: "frene",
    method: "fendu", // fendu | scie
    grain: "parallele", // parallele | perpendiculaire
    waxEnds: true,
    // Onglet forge
    steel: "ressort",
    forgeTool: "choc",
    quenchTempC: 815,
    quenchMedium: "huile_tiede", // huile_tiede | eau_froide | air
    temperTempC: 240,
    normalized: true,
  };
  let done = isExerciseCompletedLocal("atelier-outils-forge");
  let interactions = 0;

  function tempColorInfo(t) {
    if (t < 720) return { label: "Rouge sombre (sous point de Curie)", mag: "Magnétique (aimant colle)" };
    if (t < 785) return { label: "Rouge cerise naissant (proche Curie ~770 °C)", mag: "Transition magnétique (trop juste pour tremper)" };
    if (t <= 845) return { label: "Rouge cerise clair (zone de trempe idéale)", mag: "Amagnétique (au-dessus de Curie)" };
    if (t <= 1050) return { label: "Rouge-orange à jaune (zone de forgeage)", mag: "Amagnétique (grain grossit si trempé ici !)" };
    if (t <= 1150) return { label: "Jaune clair (limite haute de forgeage — grain grossit très vite)", mag: "Amagnétique (surchauffe dangereuse !)" };
    return { label: "Blanc étincelant (> 1 150 °C : ACIER BRÛLÉ !)", mag: "Dommage irréversible aux joints de grains" };
  }

  function temperColorInfo(t) {
    if (t === 0) return "Aucun revenu (martensite brute)";
    if (t < 185) return "Trop bas (< 185 °C) — contraintes encore fortes";
    if (t <= 215) return "Jaune très pâle à jaune paille clair (dureté maximale, tranchant fin)";
    if (t <= 225) return "Jaune paille soutenu (intermédiaire : un peu doux pour couteau fin, trop dur pour choc)";
    if (t <= 255) return "Jaune foncé à brun-bronze (ténacité élevée, binettes/hachettes)";
    if (t <= 290) return "Pourpre / violet à bleu (260–290 °C — burins, merlins, chocs forts)";
    return "Bleu pâle / gris (> 290 °C — ressort très souple, perd le fil)";
  }

  function computeWood(s) {
    const use = WOOD_USES[s.woodUse];
    const sp = WOOD_SPECIES[s.woodSpecies];
    const alerts = [];
    let verdict = "ok";
    let score = 100;

    if (!use.best.includes(s.woodSpecies)) {
      verdict = "warn";
      score -= 35;
      const bestName = WOOD_SPECIES[use.best[0]].label;
      alerts.push(`Essence inadaptée pour « ${use.label} » : privilégiez ${bestName}.`);
    }
    if (s.woodUse === "manche_choc" && s.method === "scie") {
      verdict = "warn";
      score -= 30;
      alerts.push("Bois scié : la lame sectionne les fibres en biais. Pour un manche de force, fendez la bille verte au coutre/coin puis façonnez à la plane sur banc d'âne.");
    }
    if (s.woodUse === "manche_choc" && s.grain === "perpendiculaire") {
      verdict = "warn";
      score -= 35;
      alerts.push("Cernes perpendiculaires à l'effort : risque élevé de casse nette au premier choc ! Orientez toujours les cernes parallèlement à la lame.");
    }
    if (!s.waxEnds) {
      verdict = "warn";
      score -= 10;
      alerts.push("Bouts non protégés : l'eau s'évapore trop vite par le bois de bout et fait fendre la bille. Enduisez les extrémités de paraffine, cire ou colle.");
    }
    if (s.woodUse === "piquet_sol" && !sp.outdoor) {
      verdict = "warn";
      alerts.push("Attention : le frêne, le hêtre, le charme et le bouleau pourrissent rapidement au contact de la terre humide. Réservez le sol au robinier faux-acacia ou au châtaignier.");
    }
    alerts.push("Finition : huile de lin + cire d'abeille (jamais de vernis glissant) et étendez toujours le chiffon huilé à plat dehors (risque d'auto-inflammation exothermique !).");

    const resistance = score >= 90 ? "Excellente (20–30 ans)" : score >= 60 ? "Moyenne (fragilités)" : "Faible (casse rapide)";
    return { sp, use, resistance, alerts, verdict };
  }

  function computeForge(s) {
    const st = STEELS[s.steel];
    const tl = FORGE_TOOLS[s.forgeTool];
    const tInfo = tempColorInfo(s.quenchTempC);
    const revInfo = temperColorInfo(s.temperTempC);
    const alerts = [];
    let verdict = "ok";
    let resultLabel = "Martensite revenue : dur & tenace";
    let resultSub = "Prêt pour l'affûtage et le terrain";

    if (!st.hardenable) {
      verdict = "warn";
      resultLabel = "Ne prend PAS la trempe";
      resultSub = "Carbone < 0,3 % : reste mou après trempe";
      alerts.push("Fer doux (< 0,3 % C) : impossible d'obtenir de la martensite trempée. Utilisez une vieille lime ou une lame de ressort automobile (vérifiable au test d'étincelles en étoiles).");
    } else {
      if (s.quenchTempC > 1150) {
        verdict = "warn";
        resultLabel = "Acier brûlé (rebut)";
        resultSub = "Oxydation irréversible des grains";
        alerts.push("Température > 1 150 °C (blanc étincelant) : l'acier est brûlé et irréparable ! Maintenez la trempe autour de 800–830 °C.");
      } else if (s.quenchTempC < 785) {
        verdict = "warn";
        resultLabel = "Trempe ratée (trop froid)";
        resultSub = "Sous ou trop près du point de Curie (~770 °C)";
        alerts.push("Température trop basse : chauffez jusqu'à perte franche de magnétisme à l'aimant (~770 °C) puis montez à ~800–830 °C (rouge cerise clair) avant de plonger.");
      } else if (s.quenchTempC > 845) {
        verdict = "warn";
        resultLabel = "Grain grossier & fragile";
        resultSub = "Trempe trop chaude (> 845 °C)";
        alerts.push("Trempe trop chaude : le grain cristallin grossit et rend la lame cassante. Normalisez puis trempez juste au-dessus du point de Curie (800–830 °C).");
      }

      if (s.quenchMedium === "air") {
        verdict = "warn";
        if (s.quenchTempC <= 1150) {
          resultLabel = "Acier recuit / normalisé (mou)";
          resultSub = "Refroidissement trop lent à l'air";
        }
        alerts.push("Ces aciers au carbone ne trempent pas à l'air : plongez la lame dans de l'huile végétale tiède (~50–60 °C).");
      } else if (s.quenchMedium === "eau_froide") {
        verdict = "warn";
        if (s.quenchTempC >= 785 && s.quenchTempC <= 845) {
          resultLabel = "Risque de tapures (fissures)";
          resultSub = "Trempe à l'eau froide trop brutale";
        }
        alerts.push("Risque de tapures (fissures) ! L'eau froide refroidit trop brutalement les aciers de récupération (limes, ressorts) : préférez l'huile végétale tiède (~50–60 °C).");
      }

      if (!s.normalized) {
        verdict = "warn";
        alerts.push("Normalisation omise : faites 2–3 cycles rouge cerise + refroidissement à l'air avant la trempe pour affiner le grain après forgeage.");
      }

      if (s.quenchMedium !== "air" && s.quenchTempC >= 785 && s.quenchTempC <= 1150) {
        if (s.temperTempC === 0) {
          verdict = "warn";
          resultLabel = "DANGER : cassant comme du verre";
          resultSub = "Martensite brute SANS revenu !";
          alerts.push("Revenu OBLIGATOIRE ! Sans passage au four (1–2 h), la martensite brute peut éclater en éclats coupants dès le premier choc.");
        } else if (s.temperTempC < tl.minT) {
          verdict = "warn";
          resultLabel = "Trop fragile pour cet outil";
          resultSub = `Revenu conseillé : ${tl.targetColor}`;
          alerts.push(`Revenu trop bas (${s.temperTempC} °C) pour « ${tl.label} » : visez ${tl.targetColor} pendant 1 à 2 h.`);
        } else if (s.temperTempC > tl.maxT) {
          verdict = "warn";
          resultLabel = "Tranchant adouci (perd vite le fil)";
          resultSub = `Revenu conseillé : ${tl.targetColor}`;
          alerts.push(`Revenu trop chaud (${s.temperTempC} °C) : la lame perd trop de dureté. Pour « ${tl.label} », visez ${tl.targetColor}.`);
        }
      }
    }

    alerts.push("Sécurité forge : jamais de tuyau galvanisé au feu (fumées toxiques de ZnO), vêtements 100 % coton/laine/cuir (jamais de synthétique) et espace ventilé (CO).");

    return { st, tl, tInfo, revInfo, resultLabel, resultSub, alerts, verdict };
  }

  function renderControls() {
    const wrap = host.querySelector("[data-tab-body]");
    if (!wrap) return;

    if (state.tab === "bois") {
      wrap.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Pièce à fabriquer</span>
            <select class="season-select" data-s="woodUse">
              ${Object.entries(WOOD_USES).map(([k, v]) => `<option value="${k}" ${state.woodUse === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Essence choisie</span>
            <select class="season-select" data-s="woodSpecies">
              ${Object.entries(WOOD_SPECIES).map(([k, v]) => `<option value="${k}" ${state.woodSpecies === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Débit du bois</span>
            <select class="season-select" data-s="method">
              <option value="fendu" ${state.method === "fendu" ? "selected" : ""}>Bois vert fendu au coutre + plane (fibres continues)</option>
              <option value="scie" ${state.method === "scie" ? "selected" : ""}>Bois scié en scierie (fibres coupées en travers)</option>
            </select>
          </label>
          <label class="lab-field">
            <span>Orientation des cernes dans l'œil</span>
            <select class="season-select" data-s="grain">
              <option value="parallele" ${state.grain === "parallele" ? "selected" : ""}>Parallèles à la lame / axe de l'effort</option>
              <option value="perpendiculaire" ${state.grain === "perpendiculaire" ? "selected" : ""}>Perpendiculaires à l'effort</option>
            </select>
          </label>
        </div>
        <div class="lab-checks-row" style="margin:0.75rem 0 1rem;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
            <input type="checkbox" data-c="waxEnds" ${state.waxEnds ? "checked" : ""} />
            <span>Bouts de la bille enduits de paraffine/cire pour éviter les fentes au séchage</span>
          </label>
        </div>
      `;
    } else {
      wrap.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Acier de récupération</span>
            <select class="season-select" data-s="steel">
              ${Object.entries(STEELS).map(([k, v]) => `<option value="${k}" ${state.steel === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Outil forgé</span>
            <select class="season-select" data-s="forgeTool">
              ${Object.entries(FORGE_TOOLS).map(([k, v]) => `<option value="${k}" ${state.forgeTool === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Température de trempe : <strong data-v-qtemp>${state.quenchTempC} °C</strong></span>
            <input type="range" min="650" max="1250" step="5" value="${state.quenchTempC}" data-r="quenchTempC" />
          </label>
          <label class="lab-field">
            <span>Milieu de refroidissement (trempe)</span>
            <select class="season-select" data-s="quenchMedium">
              <option value="huile_tiede" ${state.quenchMedium === "huile_tiede" ? "selected" : ""}>Huile végétale tiède (~50–60 °C)</option>
              <option value="eau_froide" ${state.quenchMedium === "eau_froide" ? "selected" : ""}>Eau froide (brutal)</option>
              <option value="air" ${state.quenchMedium === "air" ? "selected" : ""}>Air calme</option>
            </select>
          </label>
          <label class="lab-field">
            <span>Revenu au four (1–2 h) : <strong data-v-ttemp>${state.temperTempC === 0 ? "Aucun (0 °C)" : `${state.temperTempC} °C`}</strong></span>
            <input type="range" min="0" max="300" step="10" value="${state.temperTempC}" data-r="temperTempC" />
          </label>
        </div>
        <div class="lab-checks-row" style="margin:0.75rem 0 1rem;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
            <input type="checkbox" data-c="normalized" ${state.normalized ? "checked" : ""} />
            <span>2–3 cycles de normalisation effectués après forgeage pour affiner le grain</span>
          </label>
        </div>
      `;
    }

    wrap.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        interactions += 1;
        updateOutput();
      });
    });
    wrap.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        updateOutput();
      });
    });
    wrap.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.c] = chk.checked;
        interactions += 1;
        updateOutput();
      });
    });
  }

  function updateOutput() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur interactif";
    }
    host.querySelectorAll("[data-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tab === state.tab);
    });

    const vq = host.querySelector("[data-v-qtemp]");
    if (vq) vq.textContent = `${state.quenchTempC} °C`;
    const vt = host.querySelector("[data-v-ttemp]");
    if (vt) vt.textContent = state.temperTempC === 0 ? "Aucun (0 °C)" : `${state.temperTempC} °C`;

    const out = host.querySelector("[data-output]");
    if (!out) return;

    if (state.tab === "bois") {
      const r = computeWood(state);
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Propriété de l'essence</span>
            <strong class="calc-kpi-val">${escapeHtml(r.sp.label.split("(")[0].trim())}</strong>
            <small>${escapeHtml(r.sp.strength)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Tenue mécanique estimée</span>
            <strong class="calc-kpi-val">${escapeHtml(r.resistance)}</strong>
            <small>${state.method === "fendu" ? "Fibres continues intactes" : "Fibres tranchées à la scie"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Blocage d'emmanchement</span>
            <strong class="calc-kpi-val">Coin en bois dur sec</strong>
            <small>Chêne/robinier + huile de lin (sans vernis)</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    } else {
      const r = computeForge(state);
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Couleur &amp; test aimant (Curie ~770 °C)</span>
            <strong class="calc-kpi-val">${escapeHtml(r.tInfo.label)}</strong>
            <small>${escapeHtml(r.tInfo.mag)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Teinte d'oxyde au revenu</span>
            <strong class="calc-kpi-val">${state.temperTempC === 0 ? "Aucun revenu" : `${state.temperTempC} °C`}</strong>
            <small>${escapeHtml(r.revInfo)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Verdict métallurgique</span>
            <strong class="calc-kpi-val">${escapeHtml(r.resultLabel)}</strong>
            <small>${escapeHtml(r.resultSub)} • Étincelles : ${escapeHtml(r.st.spark)}</small>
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
      btn.textContent = done ? "✓ Atelier Outils & Forge validé" : "Valider mes réglages Bois & Forge";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier Bois Vert &amp; Forge • Chapitre 30.2</p>
          <h3>Choix d'essence, fil du bois &amp; simulateur thermique trempe / revenu</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-tabs" style="margin-bottom:0.85rem;">
        <button type="button" class="pill-btn is-active" data-tab="bois">1. Bois vert &amp; emmanchement</button>
        <button type="button" class="pill-btn" data-tab="forge">2. Simulateur trempe &amp; revenu</button>
      </div>

      <div data-tab-body></div>
      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.tab;
        interactions += 1;
        renderControls();
        updateOutput();
      });
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-outils-forge", {
          tab: state.tab,
          woodSpecies: state.woodSpecies,
          steel: state.steel,
          quenchTempC: state.quenchTempC,
          temperTempC: state.temperTempC,
          interactions,
        });
        updateOutput();
      }
    });

    renderControls();
    updateOutput();
  }

  init();
}
