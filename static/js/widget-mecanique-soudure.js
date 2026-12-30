import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-mecanique-soudure"]');

if (host) {
  const SYMPTOMS = {
    hivernage_e10: {
      label: "Moteur 4T ne démarre plus au printemps (bougie sèche)",
      cause: "Gicleur du carburateur gommé par du vieux SP95-E10/E5 resté tout l'hiver.",
      fix: "Vidangez le vieux carburant, démontez la cuve du carburateur, soufflez le gicleur à l'air (ou fil de cuivre fin — jamais d'aiguille acier !), remettez du SP98 frais ou de l'alkylate.",
      prevent: "Avant tout remisage > 3 semaines : fermez le robinet d'essence, laissez caler puis purgez la cuve.",
    },
    pas_etincelle: {
      label: "Moteur 4T sans étincelle à la bougie",
      cause: "Coupe-circuit sur OFF, sécurité manque d'huile enclenchée, antiparasite débranché ou bougie claquée.",
      fix: "Vérifiez le niveau d'huile du carter (beaucoup de moteurs 4T coupent l'allumage si l'huile est trop basse !), contrôlez l'interrupteur ON/OFF et essayez une bougie neuve.",
      prevent: "Contrôle visuel du niveau d'huile avant chaque grosse séance + vidange annuelle.",
    },
    fumee_noire: {
      label: "Moteur broute, fume noir et s'étouffe à l'accélération",
      cause: "Excès d'essence / manque d'air : starter resté fermé ou filtre à air colmaté de poussière/huile.",
      fix: "Ouvrez le starter, démontez et nettoyez (ou remplacez) le filtre à air, brossez la bougie encrassée.",
      prevent: "Soufflez ou lavez la mousse de filtre à air régulièrement après les chantiers poussiéreux.",
    },
    velo_creve: {
      label: "Vélo-cargo : crevaisons répétées au même endroit",
      cause: "Épine/verre encore planté dans le pneu, fond de jante déplacé ou pression trop faible (« morsure de serpent »).",
      fix: "Passez délicatement les doigts à l'intérieur du pneu pour extraire le corps étranger, vérifiez le fond de jante, attendez 2–3 min de séchage de la dissolution avant de poser la rustine et gonflez à 3–4,5 bars.",
      prevent: "Vérifiez la pression toutes les 2–3 semaines et contrôlez l'usure de la chaîne (jauge 0,75 %).",
    },
    moteur_2t_melange: {
      label: "Tronçonneuse / débroussailleuse 2T : quel carburant ?",
      cause: "Un 2T n'a pas de carter d'huile : l'essence pure le serre en moins de 2 minutes !",
      fix: "Mélange strict à 2 % d'huile 2T de synthèse (100 mL pour 5 L) consommé sous 30 jours, ou idéalement essence alkylate 2T prête à l'emploi (se conserve 3–5 ans, beaucoup moins toxique).",
      prevent: "Deux jerricans de couleurs différentes étiquetés en gros caractères indélébiles.",
    },
  };

  const state = {
    mode: "mma",
    thicknessMm: 3.0,
    galva: "non",
    symptom: "hivernage_e10",
  };

  let done = isExerciseCompletedLocal("atelier-mecanique-soudure");
  let interactions = 0;

  function computeMma() {
    const t = state.thicknessMm;
    let rod = 2.5;
    let ampMin = 70;
    let ampMax = 90;
    let note = "Format polyvalent n° 1 de la ferme (arceaux, cadres, fers plats 2–4 mm).";

    if (t <= 1.8) {
      rod = 1.6;
      ampMin = 35;
      ampMax = 50;
      note = "Tôle fine délicate en MMA : procédez par points chaînés courts pour ne pas percer !";
    } else if (t <= 2.4) {
      rod = 2.0;
      ampMin = 50;
      ampMax = 65;
      note = "Idéal sur tubes fins (1,8–2,5 mm) ; vérifiez la polarité sur la boîte d'électrodes 6013 (souvent − sur porte-électrode pour moins percer).";
    } else if (t <= 4.5) {
      rod = 2.5;
      ampMin = 70;
      ampMax = 90;
      note = "Format polyvalent n° 1 de la ferme (tubes épais, brouettes, charnières, supports).";
    } else {
      rod = 3.2;
      ampMin = 100;
      ampMax = 130;
      note = "Forte épaisseur : chanfreinez les bords à 30° et réalisez plusieurs passes en piquant bien le laitier entre chaque passe.";
    }

    const ampMid = Math.round((ampMin + ampMax) / 2);
    return { rod, ampMin, ampMax, ampMid, note };
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Atelier mécanique & MMA";
    }

    const thickVal = host.querySelector("[data-v-thickness]");
    if (thickVal) thickVal.textContent = `${state.thicknessMm.toFixed(1).replace(".", ",")} mm`;

    const out = host.querySelector("[data-results]");
    if (!out) return;

    if (state.mode === "mma") {
      const m = computeMma();
      const isGalva = state.galva === "oui";
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Électrode rutile 6013</span>
            <strong class="calc-kpi-val">Ø ${m.rod.toFixed(1).replace(".", ",")} mm</strong>
            <small>Stockée strictement au sec</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Intensité recommandée</span>
            <strong class="calc-kpi-val">${m.ampMin} – ${m.ampMax} A</strong>
            <small>Point de départ : ~${m.ampMid} A (~30–40 A/mm)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Geste &amp; angle</span>
            <strong class="calc-kpi-val">~70° en tirant</strong>
            <small>Arc court · piquage laitier avec lunettes</small>
          </div>
        </div>
        <div class="lab-diagnosis ${isGalva ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${isGalva ? `<li><strong>ALERTE FUMÉES TOXIQUES (fièvre des fondeurs) :</strong> ne soudez JAMAIS d'acier galvanisé en local clos ! Meulez le zinc sur 3 cm autour du joint, travaillez dehors vent dans le dos (ou aspiration + masque P3).</li>` : ""}
            <li><strong>Conseil technique :</strong> ${escapeHtml(m.note)}</li>
            <li><strong>Sécurité obligatoire :</strong> cagoule automatique DIN 9–13, gants en cuir + vêtements 100 % coton (zéro synthétique !), périmètre feu dégagé sur 10 m, JAMAIS de soudure sur un fût ou réservoir fermé !</li>
          </ul>
        </div>
      `;
    } else {
      const sym = SYMPTOMS[state.symptom];
      out.innerHTML = `
        <div class="lab-diagnosis is-ok" style="margin-top:0.65rem;" aria-live="polite">
          <p><strong>Cause probable :</strong> ${escapeHtml(sym.cause)}</p>
          <p style="margin-top:0.45rem;"><strong>Dépannage concret :</strong> ${escapeHtml(sym.fix)}</p>
          <p style="margin-top:0.45rem;"><strong>Prévention durable :</strong> ${escapeHtml(sym.prevent)}</p>
        </div>
      `;
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.mode === state.mode);
    });

    const controls = host.querySelector("[data-controls]");
    if (!controls) return;

    if (state.mode === "mma") {
      controls.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Épaisseur d'acier doux : <strong data-v-thickness>${state.thicknessMm.toFixed(1).replace(".", ",")} mm</strong></span>
            <input type="range" min="1.5" max="8.0" step="0.5" value="${state.thicknessMm}" data-r="thicknessMm" />
          </label>
          <label class="lab-field">
            <span>Acier galvanisé (revêtement zinc) ?</span>
            <select class="season-select" data-s="galva">
              <option value="non" ${state.galva === "non" ? "selected" : ""}>Non — acier noir / brut décapé</option>
              <option value="oui" ${state.galva === "oui" ? "selected" : ""}>Oui — acier galvanisé (tube de serre, etc.)</option>
            </select>
          </label>
        </div>
      `;
    } else {
      controls.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Symptôme constaté à l'atelier</span>
            <select class="season-select" data-s="symptom">
              ${Object.entries(SYMPTOMS).map(([k, v]) => `<option value="${k}" ${state.symptom === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
        </div>
      `;
    }

    controls.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        updateResults();
      });
    });
    controls.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        markInteracted();
        updateResults();
      });
    });

    updateResults();
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-mecanique-soudure", { mode: state.mode });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Mécanique légère &amp; soudure MMA • Chapitre 34.5</p>
        <h3>Réglage de soudure à l'arc (MMA) &amp; diagnostiqueur moteurs / vélo-cargo</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="choice-pills" style="margin:0.5rem 0 0.9rem;">
      <button type="button" class="pill-btn" data-mode="mma">Calculateur soudure MMA</button>
      <button type="button" class="pill-btn" data-mode="diag">Dépanneur moteur / vélo</button>
    </div>
    <div data-controls></div>
    <div data-results></div>
  `;

  host.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.mode;
      markInteracted();
      renderControls();
    });
  });

  renderControls();
}
