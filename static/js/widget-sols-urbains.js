import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-sols-urbains"]');

if (host) {
  const HISTORIES = {
    recent: { label: "Lotissement récent / ancienne prairie", note: "Faible risque a priori, vérifiez tout de même l'absence de remblais de chantier." },
    facade: { label: "Cour d'immeuble d'avant 1950 (peintures)", note: "Forte probabilité de plomb (Pb) sur 1–3 m au pied des façades et volets anciens." },
    route: { label: "Proche axe routier ancien (< 30 m)", note: "Dépôts historiques d'essence plombée (Pb) et d'hydrocarbures (HAP) en surface." },
    verger: { label: "Ancien verger ou bois traités CCA", note: "Risque combiné arséniate de plomb (Pb + As) et chrome/cuivre près des anciens poteaux." },
    remblai: { label: "Ancien remblai / faubourg industriel (CASIAS)", note: "Hétérogénéité forte (Pb, Cd, HAP, mâchefers) : analyse en laboratoire indispensable avant culture." },
  };

  const PRESETS = {
    custom: { label: "Réglage libre (mes valeurs de laboratoire)", pb: 140, cd: 0.6, as: 15, ph: 6.2, history: "facade" },
    sain: { label: "Scénario A — Sol urbain propre", pb: 55, cd: 0.4, as: 10, ph: 7.0, history: "recent" },
    vigilance: { label: "Scénario B — Cour ancienne (vigilance)", pb: 190, cd: 0.9, as: 18, ph: 6.0, history: "facade" },
    arsenic: { label: "Scénario C — Ancien verger (Pb + As)", pb: 210, cd: 0.7, as: 40, ph: 7.7, history: "verger" },
    critique: { label: "Scénario D — Remblai pollué (hors-sol)", pb: 440, cd: 2.6, as: 35, ph: 5.8, history: "remblai" },
  };

  const state = {
    preset: "custom",
    history: "facade",
    pb: 140,
    cd: 0.6,
    as: 15,
    ph: 6.2,
    kids: false,
  };

  let done = isExerciseCompletedLocal("atelier-sols-urbains");
  let interactions = 0;

  function evaluate() {
    const pbLimitHigh = state.kids ? 250 : 300;
    const isHigh = state.pb > pbLimitHigh || state.cd > 2.0 || state.as > 50;
    const isMed = !isHigh && (state.pb >= 100 || state.cd >= 1.0 || state.as >= 25);

    let levelLabel = "Pleine terre libre";
    let levelClass = "is-ok";
    let dangerVal = false;
    if (isHigh) {
      levelLabel = "Hors-sol isolé obligatoire";
      levelClass = "is-warn";
      dangerVal = true;
    } else if (isMed) {
      levelLabel = "Zone de vigilance renforcée";
      levelClass = "is-warn";
    }

    let phStatus = "Optimal (6,5–7,5) : cations Pb²⁺ / Cd²⁺ immobilisés";
    let phWarn = false;
    if (state.ph < 6.5) {
      phStatus = "Sol trop acide (< 6,5) : forte mobilité de Pb²⁺ et Cd²⁺ !";
      phWarn = true;
    } else if (state.ph > 7.5 && state.as >= 25) {
      phStatus = "Attention : pH > 7,5 peut mobiliser l'oxyanion arséniate (AsO₄³⁻) !";
      phWarn = true;
    } else if (state.ph > 7.6) {
      phStatus = "Sol alcalin (> 7,6) : Pb/Cd bloqués mais risque de chlorose ferrique";
    }

    const safeCrops = isHigh
      ? ["En pleine terre : AUCUNE culture alimentaire (ornementales/haies uniquement).", "En bac hors-sol isolé (≥ 40 cm + géotextile) : toutes espèces sans restriction !"]
      : isMed
        ? ["Légumes-fruits hauts : tomates tuteurées, haricots, pois, courges, courgettes, poivrons.", "Fruits d'arbres & arbustes : pommes, poires, figues, framboises, groseilles.", "Choux pommés et oignons (en retirant soigneusement feuilles/peaux externes)."]
        : ["Toutes les familles potagères autorisées en pleine terre (fruits, feuilles et racines), avec hygiène classique (paillage + lavage)."];

    const avoidCrops = isHigh
      ? ["Toutes les cultures comestibles en pleine terre directe tant que le sol n'est pas recouvert/isolé."]
      : isMed
        ? [
            "Légumes-racines & tubercules en pleine terre (carottes, radis, betteraves, pommes de terre) → à déplacer en bac propre.",
            state.cd >= 1.0
              ? "Épinards, laitues, blettes et céleri (accumulateurs majeurs de cadmium Cd²⁺ !) → bac propre impératif."
              : "Feuilles basses pièges à poussières (mâche, laitue, persil, ciboulette) sur sol nu.",
          ]
        : ["Aucune restriction botanique particulière ; évitez simplement de cultiver à moins de 1 m d'une vieille peinture écaillée."];

    const steps = [];
    steps.push(`Historique (${HISTORIES[state.history].label}) : ${HISTORIES[state.history].note}`);
    if (isHigh) {
      steps.push("Construisez des bacs en bois brut non traité (mélèze/douglas, JAMAIS de traverses créosotées ni bois CCA) de ≥ 40 cm de haut, doublés d'un géotextile perméable ≥ 200 g/m² et remplis de terre végétale certifiée saine + compost normé NF U44-051.");
      steps.push("Couvrez aussi les allées autour des bacs (10 cm de broyat propre ou graviers sur géotextile) pour couper toute remontée de poussière.");
      steps.push("Oubliez la phytoremédiation par tournesols : au taux actuel, extraire le plomb prendrait des siècles et générerait des déchets toxiques.");
    } else if (isMed) {
      if (state.ph < 6.5) {
        steps.push("Corrigez progressivement le pH vers 6,8–7,2 (amendement calcique doux : dolomie ou lithothamne) + apportez 3–4 cm de compost mûr propre chaque année pour chélater le plomb.");
      } else if (state.as >= 25 && state.ph > 7.5) {
        steps.push("Présence d'arsenic à pH élevé : NE chaulez surtout pas et évitez les engrais phosphatés solubles massifs qui décrochent l'arséniate ; apportez du compost mûr et privilégiez un bac propre pour les racines.");
      } else {
        steps.push("Maintenez ce pH neutre (6,5–7,5) et renouvelez vos apports de compost sain (humus + P organique formant des phosphates de plomb insolubles).");
      }
      steps.push("Paillez 100 % du sol (8–10 cm de paille ou broyat propre) : supprimer les éclaboussures réduit de 60 à 90 % l'exposition au plomb !");
      steps.push("Lavez abondamment chaque récolte à l'eau courante, épluchez les racines et lavez-vous mains/ongles en quittant le potager.");
    } else {
      steps.push("Vos valeurs restent dans le fond géochimique courant : jardinez sereinement en pleine terre avec paillage vivant et lavage habituel des légumes.");
      if (state.ph < 6.5) {
        steps.push("Remontez légèrement le pH vers 6,5–7,0 par compost mûr et léger apport calcique pour optimiser la disponibilité des minéraux.");
      }
    }
    if (state.kids && (isMed || isHigh)) {
      steps.push("Présence de jeunes enfants (< 6 ans) : aucune zone de terre nue accessible au jeu (couvrez de pelouse ou de copeaux propres), lavage des mains systématique et privilégiez les bacs isolés dès 250 mg/kg de Pb.");
    }

    return { levelLabel, levelClass, dangerVal, phStatus, phWarn, safeCrops, avoidCrops, steps };
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-sols-urbains", {
        pb: state.pb,
        cd: state.cd,
        as: state.as,
        ph: state.ph,
      });
    }
  }

  function syncInputs() {
    const map = { pb: state.pb, cd: state.cd, as: state.as, ph: state.ph };
    Object.entries(map).forEach(([k, val]) => {
      const inp = host.querySelector(`[data-r="${k}"]`);
      if (inp) inp.value = String(val);
    });
    const hist = host.querySelector('[data-s="history"]');
    if (hist) hist.value = state.history;
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Diagnostiqueur de sol urbain";
    }

    const fmt = (n, d = 0) => n.toFixed(d).replace(".", ",");
    const setV = (k, txt) => {
      const el = host.querySelector(`[data-v-${k}]`);
      if (el) el.textContent = txt;
    };
    setV("pb", `${state.pb} mg/kg`);
    setV("cd", `${fmt(state.cd, 1)} mg/kg`);
    setV("as", `${state.as} mg/kg`);
    setV("ph", fmt(state.ph, 1));

    const r = evaluate();
    const out = host.querySelector("[data-output]");
    if (!out) return;

    out.innerHTML = `
      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Verdict sanitaire</span>
          <strong class="calc-kpi-val ${r.dangerVal ? "is-danger" : ""}">${escapeHtml(r.levelLabel)}</strong>
          <small>Pb ${state.pb} · Cd ${fmt(state.cd, 1)} · As ${state.as} mg/kg</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Biodisponibilité (pH ${fmt(state.ph, 1)})</span>
          <strong class="calc-kpi-val ${r.phWarn ? "is-danger" : ""}" style="font-size:0.95rem;line-height:1.25;">${escapeHtml(r.phStatus)}</strong>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Voie d'exposition n° 1</span>
          <strong class="calc-kpi-val" style="font-size:0.98rem;">Poussières &amp; éclaboussures</strong>
          <small>${state.kids ? "Vigilance renforcée enfants < 6 ans" : "Paillage + lavage = −60 à −90 % Pb"}</small>
        </div>
      </div>

      <div class="lab-subpanel" style="margin-top:0.85rem;">
        <h4>Orientation des cultures</h4>
        <p style="margin:0.3rem 0 0.2rem;font-weight:700;">✓ Cultures recommandées :</p>
        <ul style="margin:0 0 0.55rem;padding-left:1.2rem;">
          ${r.safeCrops.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
        </ul>
        <p style="margin:0.3rem 0 0.2rem;font-weight:700;">✗ Cultures à éviter ou déplacer en bac sain :</p>
        <ul style="margin:0;padding-left:1.2rem;">
          ${r.avoidCrops.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
        </ul>
      </div>

      <div class="lab-diagnosis ${r.levelClass}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="font-weight:700;margin-bottom:0.35rem;">Protocole réaliste de sécurisation :</p>
        <ul style="margin:0;padding-left:1.2rem;">
          ${r.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Chimie du sol urbain • Chapitre 12.4</p>
        <h3>Diagnostiqueur de sol urbain (Pb, Cd, As, pH) &amp; plan de remédiation</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Scénario rapide (ou valeurs de laboratoire)</span>
        <select class="season-select" data-s="preset">
          ${Object.entries(PRESETS)
            .map(([k, v]) => `<option value="${k}" ${state.preset === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Historique du site</span>
        <select class="season-select" data-s="history">
          ${Object.entries(HISTORIES)
            .map(([k, v]) => `<option value="${k}" ${state.history === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Plomb (Pb) : <strong data-v-pb></strong></span>
        <input type="range" min="10" max="600" step="10" value="${state.pb}" data-r="pb" />
      </label>
      <label class="lab-field">
        <span>Cadmium (Cd) : <strong data-v-cd></strong></span>
        <input type="range" min="0.2" max="5.0" step="0.2" value="${state.cd}" data-r="cd" />
      </label>
      <label class="lab-field">
        <span>Arsenic (As) : <strong data-v-as></strong></span>
        <input type="range" min="5" max="80" step="5" value="${state.as}" data-r="as" />
      </label>
      <label class="lab-field">
        <span>pH eau du sol : <strong data-v-ph></strong></span>
        <input type="range" min="5.0" max="8.2" step="0.1" value="${state.ph}" data-r="ph" />
      </label>
    </div>

    <label class="lab-checkbox-field" style="margin-top:0.75rem;">
      <input type="checkbox" data-c="kids" ${state.kids ? "checked" : ""} />
      <span>Présence régulière de jeunes enfants (&lt; 6 ans) jouant dans le jardin</span>
    </label>

    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      const k = sel.dataset.s;
      state[k] = sel.value;
      if (k === "preset" && PRESETS[sel.value] && sel.value !== "custom") {
        const p = PRESETS[sel.value];
        state.pb = p.pb;
        state.cd = p.cd;
        state.as = p.as;
        state.ph = p.ph;
        state.history = p.history;
        syncInputs();
      }
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      state.preset = "custom";
      const ps = host.querySelector('[data-s="preset"]');
      if (ps) ps.value = "custom";
      markInteracted();
      update();
    });
  });

  const chk = host.querySelector('[data-c="kids"]');
  if (chk) {
    chk.addEventListener("change", () => {
      state.kids = chk.checked;
      markInteracted();
      update();
    });
  }

  update();
}
