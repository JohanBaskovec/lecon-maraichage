import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-plomberie-pompes"]');

if (host) {
  const PIPES = {
    pehd: {
      label: "PEHD bande bleue (PN 10/16)",
      bestFor: "Tranchées enterrées hors gel, adduction citerne/puits, arrosage terrain",
      fittings: "Raccords à compression (polypropylène ou laiton) sans outil spécial, démontables.",
      sealing: "Joint torique interne intégré ; sur filetage plastique adjacent, préférez le ruban PTFE (jamais de filasse forcée !).",
      caution: "Peu adapté aux coudes serrés en intérieur ; enterrer sous profondeur hors gel (60–100 cm).",
    },
    multicouche: {
      label: "Multicouche (PER / Alu / PER)",
      bestFor: "Distribution intérieure apparente ou encastrée, autoconstruction propre",
      fittings: "Sertissage (pince manuelle/électrique) ou raccords à compression en apparent accessible.",
      sealing: "Sur raccords laiton filetés : filasse + pâte à joint ; sur écrous libres : joint plat fibre/EPDM.",
      caution: "Reste rigide au cintrage (faible dilatation) — protéger du gel et des UV directs dehors.",
    },
    per: {
      label: "PER (bleu / rouge)",
      bestFor: "Distribution économique en cloison ou chape sous gaine fourreau",
      fittings: "Pince à glissement ou à sertir obligatoire en encastré.",
      sealing: "Raccords laiton sur collecteur (nourrice) avec joints plats sur portées planes.",
      caution: "Forte dilatation (ne jamais poser nu en apparent !), sensible aux UV du soleil.",
    },
    cuivre: {
      label: "Cuivre rigide ou recuit",
      bestFor: "Apparent durable, chaufferie, sortie de pompe, zones exposées à la chaleur ou au soleil",
      fittings: "Brasage (tendre ou fort) ou raccords bicônes/olive démontables.",
      sealing: "Filasse + pâte sur filetages laiton ; joint plat sur raccords union.",
      caution: "Éviter le contact direct cuivre + acier galvanisé (corrosion galvanique) ; éclate vite si non purgé au gel !",
    },
    pvc: {
      label: "PVC gris d'évacuation",
      bestFor: "Eaux usées et eaux pluviales gravitaires uniquement (ZÉRO pression !)",
      fittings: "Emboîtage dépoli + colle PVC ; pente régulière de 1 à 3 cm par mètre.",
      sealing: "Collage propre après dégraissage/ponçage fin — jamais utilisé sur un réseau sous pression !",
      caution: "Ne pas confondre avec du PVC Pression PN 16 ; prévoir des bouchons de dégorgement accessibles.",
    },
  };

  const THREADS = {
    "12_17": { fr: "12/17", bsp: '3/8"', od: "~16,7 mm", use: "Flexibles robinets, robinet d'arrêt WC" },
    "15_21": { fr: "15/21", bsp: '1/2"', od: "~21,0 mm", use: "Robinetterie standard, douche, sortie murale" },
    "20_27": { fr: "20/27", bsp: '3/4"', od: "~26,4 mm", use: "Nez de robinet jardin, lave-linge, compteur" },
    "26_34": { fr: "26/34", bsp: '1"', od: "~33,2 mm", use: "Aspiration/refoulement pompe de surface, surpresseur" },
  };

  const SYMPTOMS = {
    ok: {
      label: "Cycles longs et réguliers (contrôle annuel)",
      warn: false,
      diag: "Contrôle préventif annuel : coupez le courant, videz le circuit à 0 bar robinet ouvert, puis ajustez l'air à la pression cible ci-dessous.",
    },
    mitraillette: {
      label: "La pompe claque toutes les 2 s (« mitraillette »)",
      warn: true,
      diag: "URGENT (risque de griller le moteur !) : le coussin d'air du ballon est vide ou la vessie EPDM est percée. Coupez la pompe, ouvrez un robinet jusqu'à 0 bar, testez la valve Schrader (si de l'eau sort → remplacer la vessie ; sinon regonfler exactement à la pression d'enclenchement − 0,2 bar).",
    },
    desamorce: {
      label: "La pompe tourne mais n'aspire plus / se désamorce",
      warn: true,
      diag: "Vérifiez 3 points : (1) hauteur verticale eau → pompe ≤ 7 m (limite physique !), (2) étanchéité parfaite des raccords d'aspiration (micro-prise d'air) et tuyau rigide anti-écrasement, (3) crépine et clapet anti-retour propres et immergés ≥ 20 cm au-dessus de la boue.",
    },
  };

  const state = {
    pipe: "pehd",
    thread: "20_27",
    cutInBar: 1.5,
    symptom: "mitraillette",
  };

  let done = isExerciseCompletedLocal("atelier-plomberie-pompes");
  let interactions = 0;

  function fmt(n) {
    return n.toFixed(1).replace(".", ",");
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Assistant hydraulique";
    }
    const vCut = host.querySelector("[data-v-cutin]");
    if (vCut) vCut.textContent = `${fmt(state.cutInBar)} bar`;

    const p = PIPES[state.pipe];
    const t = THREADS[state.thread];
    const s = SYMPTOMS[state.symptom];
    const bladderAir = Math.max(0.5, state.cutInBar - 0.2);

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Filetage sélectionné</span>
            <strong class="calc-kpi-val">${escapeHtml(t.fr)} = ${escapeHtml(t.bsp)}</strong>
            <small>Ø extérieur mâle ${escapeHtml(t.od)} · ${escapeHtml(t.use)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Prégonflage de la vessie (à 0 bar)</span>
            <strong class="calc-kpi-val">${fmt(bladderAir)} bar</strong>
            <small>Formule : P<sub>enclenchement</sub> (${fmt(state.cutInBar)}) − 0,2 bar</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Aspiration pompe de surface</span>
            <strong class="calc-kpi-val">≤ 7,0 m maximum</strong>
            <small>Au-delà : pompe immergée obligatoire</small>
          </div>
        </div>
        <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;">
          <p><strong>Tuyau : ${escapeHtml(p.label)}</strong></p>
          <ul style="margin:0.35rem 0 0;padding-left:1.2rem;">
            <li><strong>Usage idéal :</strong> ${escapeHtml(p.bestFor)}</li>
            <li><strong>Raccords :</strong> ${escapeHtml(p.fittings)}</li>
            <li><strong>Étanchéité :</strong> ${escapeHtml(p.sealing)}</li>
            <li><strong>Vigilance :</strong> ${escapeHtml(p.caution)}</li>
          </ul>
        </div>
        <div class="lab-diagnosis ${s.warn ? "is-warn" : "is-ok"}" style="margin-top:0.75rem;" aria-live="polite">
          <p><strong>Diagnostic surpresseur :</strong> ${escapeHtml(s.diag)}</p>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-plomberie-pompes", {
        pipe: state.pipe,
        thread: state.thread,
        cutInBar: state.cutInBar,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Plomberie &amp; hydraulique • Chapitre 30.2</p>
        <h3>Assistant tuyaux, correspondance des filetages &amp; réglage de surpresseur</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Famille de tuyau</span>
        <select class="season-select" data-s="pipe">
          ${Object.entries(PIPES).map(([k, v]) => `<option value="${k}" ${state.pipe === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Correspondance de filetage</span>
        <select class="season-select" data-s="thread">
          ${Object.entries(THREADS).map(([k, v]) => `<option value="${k}" ${state.thread === k ? "selected" : ""}>${escapeHtml(v.fr)} (${escapeHtml(v.bsp)})</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Pression d'enclenchement de la pompe : <strong data-v-cutin></strong></span>
        <input type="range" min="1.0" max="3.0" step="0.1" value="${state.cutInBar}" data-r="cutInBar" />
      </label>
      <label class="lab-field">
        <span>Symptôme du surpresseur</span>
        <select class="season-select" data-s="symptom">
          ${Object.entries(SYMPTOMS).map(([k, v]) => `<option value="${k}" ${state.symptom === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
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
