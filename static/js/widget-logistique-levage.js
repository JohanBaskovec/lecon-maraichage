import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-logistique-levage"]');

if (host) {
  const state = {
    tab: "remorque",
    // Mode 1: Remorque
    carPtac: 2150, // F.2 tracteur
    carPtra: 3650, // F.3 tracteur
    trailerPtac: 1300, // F.2 remorque
    trailerRealKg: 1050, // masse réelle remorque + chargement
    carRealKg: 1850, // masse réelle tracteur chargé
    // Mode 2: Mouflage / levage
    loadKg: 300,
    strands: 4, // 1 à 6 brins
    distanceM: 2.5,
  };

  let done = isExerciseCompletedLocal("atelier-logistique-levage");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-logistique-levage", {
        tab: state.tab,
        carPtac: state.carPtac,
        trailerPtac: state.trailerPtac,
        loadKg: state.loadKg,
        strands: state.strands,
      });
    }
  }

  function renderRemorqueControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>PTAC véhicule tracteur (case F.2) : <strong data-v-carPtac>${state.carPtac.toLocaleString("fr-FR")} kg</strong></span>
          <input type="range" min="1200" max="3500" step="50" value="${state.carPtac}" data-r="carPtac" />
        </label>
        <label class="lab-field">
          <span>PTRA véhicule tracteur (case F.3) : <strong data-v-carPtra>${state.carPtra.toLocaleString("fr-FR")} kg</strong></span>
          <input type="range" min="1800" max="6500" step="50" value="${state.carPtra}" data-r="carPtra" />
        </label>
        <label class="lab-field">
          <span>PTAC remorque sur papiers (case F.2) : <strong data-v-trailerPtac>${state.trailerPtac.toLocaleString("fr-FR")} kg</strong></span>
          <input type="range" min="400" max="3500" step="50" value="${state.trailerPtac}" data-r="trailerPtac" />
        </label>
        <label class="lab-field">
          <span>Masse RÉELLE remorque chargée : <strong data-v-trailerRealKg>${state.trailerRealKg.toLocaleString("fr-FR")} kg</strong></span>
          <input type="range" min="150" max="3500" step="50" value="${state.trailerRealKg}" data-r="trailerRealKg" />
        </label>
        <label class="lab-field">
          <span>Masse RÉELLE véhicule chargé : <strong data-v-carRealKg>${state.carRealKg.toLocaleString("fr-FR")} kg</strong></span>
          <input type="range" min="1000" max="3500" step="50" value="${state.carRealKg}" data-r="carRealKg" />
        </label>
      </div>
    `;
  }

  function renderRemorqueResults() {
    const sumPtac = state.carPtac + state.trailerPtac;
    const sumReal = state.carRealKg + state.trailerRealKg;
    const maxTowNoTransfer = Math.max(0, state.carPtra - state.carPtac);

    let license = "Permis B";
    let licenseDetail = "Remorque ≤ 750 kg ou somme des PTAC ≤ 3 500 kg";
    if (state.trailerPtac > 750) {
      if (sumPtac <= 3500) {
        license = "Permis B";
        licenseDetail = `Somme PTAC = ${sumPtac.toLocaleString("fr-FR")} kg (≤ 3 500 kg)`;
      } else if (sumPtac <= 4250) {
        license = "Formation B96";
        licenseDetail = `7 h en auto-école sans examen (3 501–4 250 kg : ${sumPtac.toLocaleString("fr-FR")} kg)`;
      } else if (sumPtac <= 7000 && state.trailerPtac <= 3500) {
        license = "Permis BE";
        licenseDetail = `Examen plateau + route (somme PTAC = ${sumPtac.toLocaleString("fr-FR")} kg ≤ 7 000 kg)`;
      } else {
        license = "Hors catégorie BE";
        licenseDetail = "Ensemble > 7 000 kg ou remorque > 3 500 kg (permis C1E/CE requis)";
      }
    } else {
      licenseDetail = `Remorque ≤ 750 kg (somme PTAC = ${sumPtac.toLocaleString("fr-FR")} kg)`;
    }

    const tongueMin = Math.round(state.trailerRealKg * 0.05);
    const tongueMax = Math.round(state.trailerRealKg * 0.07);

    const alerts = [];
    const infos = [];

    if (state.carPtra < state.carPtac) {
      alerts.push("⛔ Incohérence carte grise : le PTRA (F.3) ne peut pas être inférieur au PTAC (F.2) du tracteur (vérifiez la case F.3).");
    }
    if (state.carRealKg > state.carPtac) {
      alerts.push(`⛔ SURCHARGE VÉHICULE : masse réelle (${state.carRealKg.toLocaleString("fr-FR")} kg) > PTAC F.2 (${state.carPtac.toLocaleString("fr-FR")} kg) !`);
    }
    if (state.trailerRealKg > state.trailerPtac) {
      alerts.push(`⛔ SURCHARGE REMORQUE : masse réelle (${state.trailerRealKg.toLocaleString("fr-FR")} kg) > PTAC remorque (${state.trailerPtac.toLocaleString("fr-FR")} kg) ! Déchargez avant de rouler.`);
    }
    if (state.trailerRealKg > Math.round(state.carRealKg * 1.3)) {
      alerts.push(`⛔ RAPPORT DE MASSE ILLÉGAL (art. R.312-3 Code de la route) : la masse réelle de la remorque (${state.trailerRealKg.toLocaleString("fr-FR")} kg) dépasse 1,3 × la masse réelle du véhicule tracteur (${Math.round(state.carRealKg * 1.3).toLocaleString("fr-FR")} kg max) ! Risque majeur de mise en portefeuille / perte de contrôle.`);
    }
    if (sumReal > state.carPtra) {
      alerts.push(`⛔ DÉPASSEMENT DU PTRA (F.3) : ensemble réel = ${sumReal.toLocaleString("fr-FR")} kg > F.3 (${state.carPtra.toLocaleString("fr-FR")} kg) ! Circulation illégale et dangereuse (freinage/refroidissement).`);
    } else if (state.trailerRealKg > maxTowNoTransfer) {
      alerts.push(`⚠ Masse remorque (${state.trailerRealKg.toLocaleString("fr-FR")} kg) > F.3 − F.2 (${maxTowNoTransfer.toLocaleString("fr-FR")} kg) : autorisé UNIQUEMENT si votre constructeur autorise expressément le report de charge dans la notice et que le total réel reste ≤ F.3.`);
    } else {
      infos.push(`✓ Masse réelle de l'ensemble (${sumReal.toLocaleString("fr-FR")} kg) conforme au PTRA F.3 (${state.carPtra.toLocaleString("fr-FR")} kg) et capacité tractable standard (${maxTowNoTransfer.toLocaleString("fr-FR")} kg).`);
    }

    if (state.trailerPtac <= 500) {
      infos.push("Remorque ≤ 500 kg : pas de carte grise propre, même plaque d'immatriculation que le tracteur, pas de frein obligatoire (chaîne/câble de sécurité recommandé).");
    } else if (state.trailerPtac <= 750) {
      infos.push("Remorque > 500 kg et ≤ 750 kg : CARTE GRISE PROPRE et immatriculation propre obligatoires ; vérifiez l'extension d'assurance (contrat séparé souvent exigé au-delà de 750 kg). Freinage obligatoire seulement si PTAC > moitié du poids à vide (G.1) du tracteur.");
    } else {
      infos.push("Remorque > 750 kg : CARTE GRISE PROPRE, assurance dédiée, FREINAGE par inertie et CÂBLE DE RUPTURE relié à un point fixe du véhicule OBLIGATOIRES !");
    }

    if (state.carPtra > 3500) {
      infos.push("⚠ Limitation art. R.413-8 : le PTRA (F.3) du tracteur dépasse 3 500 kg → vitesse plafonnée à 90 km/h sur autoroute et 80 km/h sur route dès que vous tractez une remorque (même légère !).");
    }
    infos.push(`Équilibrage anti-lacet : placez les masses lourdes devant l'essieu pour viser ${tongueMin} à ${tongueMax} kg sur la boule d'attelage (5–7 %), sans jamais dépasser la charge verticale maximale S gravée sur l'attelage !`);

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Permis exigé (somme des PTAC)</span>
          <strong class="calc-kpi-val">${escapeHtml(license)}</strong>
          <small>${escapeHtml(licenseDetail)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Ensemble réel vs PTRA (F.3)</span>
          <strong class="calc-kpi-val">${sumReal.toLocaleString("fr-FR")} / ${state.carPtra.toLocaleString("fr-FR")} kg</strong>
          <small>Capacité tractable sans report (F.3 − F.2) : ${maxTowNoTransfer.toLocaleString("fr-FR")} kg</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Poids idéal sur boule (5–7 %)</span>
          <strong class="calc-kpi-val">${tongueMin} – ${tongueMax} kg</strong>
          <small>Contrôlable au pèse-personne + cale bois (≤ valeur S)</small>
        </div>
      </div>

      <div class="lab-diagnosis ${alerts.length > 0 ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <ul style="margin:0;padding-left:1.2rem;">
          ${alerts.map((a) => `<li><strong>${escapeHtml(a)}</strong></li>`).join("")}
          ${infos.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  function renderMouflageControls() {
    return `
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Masse de la charge à lever verticalement : <strong data-v-loadKg>${state.loadKg} kg</strong></span>
          <input type="range" min="50" max="1500" step="25" value="${state.loadKg}" data-r="loadKg" />
        </label>
        <label class="lab-field">
          <span>Nombre de brins porteurs (mouflage) : <strong data-v-strands>${state.strands} brin${state.strands > 1 ? "s" : ""}</strong></span>
          <input type="range" min="1" max="6" step="1" value="${state.strands}" data-r="strands" />
        </label>
        <label class="lab-field">
          <span>Hauteur ou distance de levage : <strong data-v-distanceM>${state.distanceM.toFixed(1).replace(".", ",")} m</strong></span>
          <input type="range" min="0.5" max="10" step="0.5" value="${state.distanceM}" data-r="distanceM" />
        </label>
      </div>
    `;
  }

  function renderMouflageResults() {
    const n = state.strands;
    const idealKgf = state.loadKg / n;
    // Frottement ~10 % par réa (n réas en incluant le renvoi pratique)
    const pulleys = n;
    const frictionFactor = 1 + 0.1 * pulleys;
    const realKgf = Math.round(idealKgf * frictionFactor);
    const realDaN = Math.round(realKgf * 0.981);
    const ropeNeededM = +(state.distanceM * n + 3).toFixed(1); // +3 m marge prise en main/ancrage
    const ropeTravelM = +(state.distanceM * n).toFixed(1);
    const effectiveRatio = +(state.loadKg / Math.max(1, realKgf)).toFixed(2);
    const anchorForceKgf = Math.round(state.loadKg + realKgf); // pire cas tirage vers le bas sur poulie haute

    const isHeavyForHands = realKgf > 65;
    const notes = [];
    if (isHeavyForHands) {
      notes.push(`⚠ Effort trop élevé à mains nues (${realKgf} kgf > 60–65 kgf par personne) : ajoutez un brin de mouflage, travaillez à deux, ou basculez sur un treuil à câble passant (Tirfor) ou un palan à chaîne démultiplié !`);
    } else {
      notes.push(`✓ Effort réalisable manuellement (${realKgf} kgf ≈ ${realDaN} daN) avec une corde statique et une poulie bloqueuse (ou nœud Prusik) pour retenir la charge à tout instant.`);
    }
    notes.push(`Perte par frottement (~10 % / réa × ${pulleys} poulie${pulleys > 1 ? "s" : ""}) : la démultiplication réelle tombe de × ${n} théorique à × ${effectiveRatio.toFixed(2).replace(".", ",")} réel.`);
    notes.push(`Point d'ancrage haut (chèvre trépied ou poutre) : il encaisse charge + effort de traction vers le bas ≈ ${anchorForceKgf} kgf ! Dimensionnez chaque maillon (CMU élingue EN 1492, manille CE, poulie) avec marge.`);
    notes.push("Sécurité vitale : couverture lestée sur câble tendu (anti-coup de fouet), personne dans l'axe ni dans l'angle interne d'une poulie, jamais sous une charge suspendue (calage madriers) !");

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Force RÉELLE à tirer (+10 % / réa)</span>
          <strong class="calc-kpi-val">${realKgf} kgf (${realDaN} daN)</strong>
          <small>Théorique sans frottement (P / ${n}) : ${Math.round(idealKgf)} kgf</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Longueur de corde à avaler</span>
          <strong class="calc-kpi-val">${ropeTravelM.toFixed(1).replace(".", ",")} m</strong>
          <small>Prévoir corde totale ≥ ${ropeNeededM.toFixed(1).replace(".", ",")} m (avec marge d'ancrage)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Effort sur l'ancrage supérieur</span>
          <strong class="calc-kpi-val">≈ ${anchorForceKgf} kgf</strong>
          <small>CMU mini conseillée sur l'ancrage : ≥ ${Math.ceil(anchorForceKgf / 100) * 100} kg</small>
        </div>
      </div>

      <div class="lab-diagnosis ${isHeavyForHands ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <ul style="margin:0;padding-left:1.2rem;">
          ${notes.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur Bi-mode";
    }
    const mapTxt = {
      carPtac: `${state.carPtac.toLocaleString("fr-FR")} kg`,
      carPtra: `${state.carPtra.toLocaleString("fr-FR")} kg`,
      trailerPtac: `${state.trailerPtac.toLocaleString("fr-FR")} kg`,
      trailerRealKg: `${state.trailerRealKg.toLocaleString("fr-FR")} kg`,
      carRealKg: `${state.carRealKg.toLocaleString("fr-FR")} kg`,
      loadKg: `${state.loadKg} kg`,
      strands: `${state.strands} brin${state.strands > 1 ? "s" : ""}`,
      distanceM: `${state.distanceM.toFixed(1).replace(".", ",")} m`,
    };
    Object.entries(mapTxt).forEach(([k, val]) => {
      const el = host.querySelector(`[data-v-${k}]`);
      if (el) el.textContent = val;
    });

    const res = host.querySelector("[data-results]");
    if (res) {
      res.innerHTML = state.tab === "remorque" ? renderRemorqueResults() : renderMouflageResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;
    ctrl.innerHTML = state.tab === "remorque" ? renderRemorqueControls() : renderMouflageControls();

    ctrl.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        markInteracted();
        updateResults();
      });
    });

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Logistique &amp; Levage manuel • Chapitre 34.6</p>
        <h3>Calculateur Remorque (PTAC / Permis B-B96-BE / Flèche) &amp; Mouflage à poulies</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="remorque">Mode 1 — Remorque &amp; Permis</button>
      <button type="button" class="pill-btn" data-tab="mouflage">Mode 2 — Mouflage &amp; Poulies</button>
    </div>

    <div data-controls></div>
    <div data-results></div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      markInteracted();
      renderControls();
    });
  });

  renderControls();
}
