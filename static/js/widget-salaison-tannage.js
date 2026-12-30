import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-salaison-tannage"]');

if (host) {
  const CUTS = {
    magret_filet: {
      label: "Magret de canard ou filet mignon séché (petite section)",
      lossMin: 30,
      lossMax: 35,
      dryTime: "3 à 4 semaines",
      saltDefault: 3.0,
      noNitriteOk: true,
      note: "Pièce fine idéale pour débuter sans nitrite : salage pesé exact au froid (< 4 °C, 3–5 jours sous vide ou en boîte), puis séchage ventilé à 12–14 °C / 75–80 % HR jusqu'à perte de 30–35 % du poids initial.",
    },
    poitrine_lard: {
      label: "Poitrine / pancetta / lard salé",
      lossMin: 25,
      lossMax: 32,
      dryTime: "4 à 8 semaines",
      saltDefault: 3.2,
      noNitriteOk: true,
      note: "Pièce plate riche en gras : le salage à sec précis (3,0–3,5 %) à 2–4 °C pendant 7–10 jours pénètre régulièrement sans poche humide.",
    },
    saucisson: {
      label: "Saucisson sec (viande hachée en boyau)",
      lossMin: 35,
      lossMax: 40,
      dryTime: "4 à 7 semaines",
      saltDefault: 2.8,
      noNitriteOk: false,
      note: "VIGILANCE BOTULIQUE : la viande hachée en boyau est un milieu anaérobie où Clostridium botulinum peut proliférer ! Sans nitrite (E250), exigez impérativement une hygiène chirurgicale, viande froide (< 4 °C), sel exact (≥ 2,8 %), étuvage maîtrisé (fermentation lactique abaissant le pH < 5,3 en 48 h) et séchage rapide sous Aw 0,90.",
    },
    jambon: {
      label: "Jambon entier avec os (pièce épaisse)",
      lossMin: 32,
      lossMax: 38,
      dryTime: "9 à 18 mois",
      saltDefault: 3.5,
      noNitriteOk: true,
      note: "Pièce lourde exigeant un froid strict (1–4 °C) pendant tout le salage (~1,5–2 jours/kg en sel sec enfoui) et un repos froid de 4–6 semaines pour laisser le sel migrer jusqu'à l'os avant la montée lente en cave (12–15 °C, 75–80 % HR).",
    },
  };

  const LEGAL_SPECIES = {
    volaille_lapin: {
      label: "Volailles & lapins (autoconsommation du foyer)",
      rule: "Autorisé à domicile UNIQUEMENT pour la stricte consommation familiale (zéro vente, zéro don à des tiers !), avec étourdissement préalable obligatoire suivi d'une saignée nette (art. R. 214-70 CRPM).",
      warn: false,
    },
    porc_ovin_caprin: {
      label: "Porc, ovin ou caprin",
      rule: "Abattoir agréé OBLIGATOIRE pour toute vente ou don hors foyer, et vivement recommandé en pratique (inspection vétérinaire, chaîne du froid, gestion MRS ovins/caprins > 12 mois, et dépistage obligatoire de la trichine chez le porc plein air !).",
      warn: true,
    },
    bovin_equide: {
      label: "Bovin ou équidé",
      rule: "ABATTOIR AGRÉÉ STRICTEMENT OBLIGATOIRE, même pour votre propre consommation familiale (interdiction absolue d'abattage domestique).",
      warn: true,
    },
  };

  const HIDES = {
    cuir_chene: {
      label: "Cuir résistant (chèvre, mouton épilé, bovin) → Tannage végétal chêne/châtaignier",
      method: "Bains de tanins progressifs (faible → fort) 4 à 12 semaines",
      waterproof: "Durable & résistant à l'eau ✓",
      note: "Saler immédiatement la peau fraîche au sel fin, écharner soigneusement sur chevalet, puis passer par des bains d'infusion d'écorce de chêne/châtaignier d'abord TRÈS FAIBLES (sinon la surface se referme et le cœur pourrit !) avant d'augmenter progressivement la concentration.",
    },
    fourrure_alun: {
      label: "Peau à poils / fourrure (lapin, mouton) → Tannage à l'alun de potassium",
      method: "Bain alun + sel (pH doux), séchage & assouplissement mécanique",
      waterproof: "Sensible à l'eau (intérieur uniquement)",
      note: "Donne une peau blanche, souple et rapide à préparer (1 à 2 semaines), idéale pour une peau de mouton ou de lapin au sec — mais l'alun est réversible à l'eau (ne jamais laver en machine ni exposer à la pluie).",
    },
    chamois_graisse: {
      label: "Peau très souple (cervidé, chèvre, lapin) → Tannage à la graisse / jaune d'œuf + fumage",
      method: "Imprégnation émulsion grasse + assouplissement continu + fumage au bois pourri",
      waterproof: "Légèrement lavable si bien fumée ✓",
      note: "Technique ancestrale sans aucun sel métallique : les acides gras enrobent les fibres de collagène et le fumage final (aldéhydes naturels de la fumée froide) verrouille durablement la souplesse.",
    },
  };

  const state = {
    cut: "magret_filet",
    weightKg: 1.2,
    saltPct: 3.0,
    legalSp: "volaille_lapin",
    hide: "cuir_chene",
  };

  let done = isExerciseCompletedLocal("atelier-salaison-tannage");
  let interactions = 0;

  function compute() {
    const c = CUTS[state.cut];
    const leg = LEGAL_SPECIES[state.legalSp];
    const hd = HIDES[state.hide];
    const weightG = state.weightKg * 1000;
    const saltG = Math.round((weightG * state.saltPct) / 100);
    const targetLowG = Math.round(weightG * (1 - c.lossMax / 100));
    const targetHighG = Math.round(weightG * (1 - c.lossMin / 100));

    let warn = leg.warn || state.saltPct < 2.8 || !c.noNitriteOk;
    const alerts = [];
    if (state.saltPct < 2.8) {
      alerts.push(`Taux de sel trop faible (${state.saltPct.toFixed(1).replace(".", ",")} %) : risque sanitaire en salaison sèche ! Restez entre 2,8 % et 3,5 % du poids frais.`);
    } else {
      alerts.push(`Salaison (${c.label}) : pesez exactement ${saltG} g de sel fin non iodé pour ${state.weightKg.toFixed(1).replace(".", ",")} kg de viande (salage au froid < 4 °C). ${c.note}`);
    }
    alerts.push(`Séchage sûr (Aw < 0,90) : pesez la pièce chaque semaine jusqu'à atteindre ${targetLowG}–${targetHighG} g (−${c.lossMin} à −${c.lossMax} % de perte, environ ${c.dryTime}) à 12–15 °C et 75–80 % HR (trop sec < 65 % HR = croûtage qui piège l'humidité au cœur !).`);
    alerts.push(`Rappel légal France (${leg.label}) : ${leg.rule}`);
    alerts.push(`Tannage naturel (${hd.method}) : ${hd.note}`);

    return { saltG, targetLowG, targetHighG, c, hd, warn, alerts };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur de salaison & peaux";
    }
    host.querySelector("[data-v-weightKg]").textContent = `${state.weightKg.toFixed(1).replace(".", ",")} kg`;
    host.querySelector("[data-v-saltPct]").textContent = `${state.saltPct.toFixed(1).replace(".", ",")} %`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Sel exact à peser</span>
            <strong class="calc-kpi-val">${r.saltG} g</strong>
            <small>Salage strict &lt; 4 °C (${state.saltPct.toFixed(1).replace(".", ",")} %)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Poids cible en fin de séchage</span>
            <strong class="calc-kpi-val">${r.targetLowG}–${r.targetHighG} g</strong>
            <small>Perte −${r.c.lossMin} à −${r.c.lossMax} % (Aw &lt; 0,90)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Cave &amp; tannage de la peau</span>
            <strong class="calc-kpi-val">12–15 °C · 75–80 % HR</strong>
            <small>${escapeHtml(r.hd.waterproof)}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.warn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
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
      recordExerciseComplete("atelier-salaison-tannage", { cut: state.cut, legalSp: state.legalSp, hide: state.hide });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Salaison, légalité &amp; tannage • Chapitre 23.3</p>
        <h3>Calculateur de salaison sèche (sel, perte de poids, Aw), abattage légal &amp; tannage</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Pièce à saler / sécher</span>
        <select class="season-select" data-s="cut">
          ${Object.entries(CUTS).map(([k, v]) => `<option value="${k}" ${state.cut === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Poids frais de la pièce : <strong data-v-weightKg></strong></span>
        <input type="range" min="0.4" max="12.0" step="0.2" value="${state.weightKg}" data-r="weightKg" />
      </label>
      <label class="lab-field">
        <span>Taux de sel fin : <strong data-v-saltPct></strong></span>
        <input type="range" min="2.2" max="4.0" step="0.1" value="${state.saltPct}" data-r="saltPct" />
      </label>
      <label class="lab-field">
        <span>Vérification légale de l'abattage (France)</span>
        <select class="season-select" data-s="legalSp">
          ${Object.entries(LEGAL_SPECIES).map(([k, v]) => `<option value="${k}" ${state.legalSp === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Valorisation de la peau (tannage)</span>
        <select class="season-select" data-s="hide">
          ${Object.entries(HIDES).map(([k, v]) => `<option value="${k}" ${state.hide === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      if (sel.dataset.s === "cut") {
        state.saltPct = CUTS[state.cut].saltDefault;
        const saltInp = host.querySelector('[data-r="saltPct"]');
        if (saltInp) saltInp.value = String(state.saltPct);
      }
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
