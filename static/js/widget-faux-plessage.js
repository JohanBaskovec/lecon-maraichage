import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-faux-plessage"]');

if (host) {
  const PURPOSES = {
    foin_betail: {
      label: "Foin nutritif pour bétail (chevaux, moutons, chèvres)",
      window: "Fin mai – mi-juin (stade épiaison / début floraison)",
      yieldKgM2: 0.45,
      blade: "Lame à herbe 65–75 cm, battue finement à l'enclumette",
      note: "Faucher dès l'aube à la rosée : la plante gorgée de sève se coupe sans effort. Faner 3 à 4 jours secs en retournant délicatement sans briser les feuilles de trèfle (les plus riches en protéines !).",
    },
    paillis: {
      label: "Paillis gratuit pour le potager (foin / herbe longue)",
      window: "Fin mai (avant graines mûres) OU coupe d'automne",
      yieldKgM2: 0.5,
      blade: "Lame polyvalente 60–65 cm, affilée à la pierre humide toutes les 10–15 min",
      note: "Contrairement à la débroussailleuse qui hache en bouillie, la faux dépose de longs brins propres qui forment un matelas aéré parfait pour étouffer les adventices sur les planches.",
    },
    biodiversite: {
      label: "Prairie fleurie & refuge pollinisateurs / faune",
      window: "Fauche tardive fin juillet – août (en laissant 20 % non fauchés)",
      yieldKgM2: 0.35,
      blade: "Lame courte robuste 50–60 cm (tiges sèches plus dures)",
      note: "Faucher lentement du centre vers les bords permet aux hérissons, grenouilles, criquets et oiseaux nicheurs au sol de fuir sains et saufs. Garder une bande refuge pour l'hiver !",
    },
  };

  const HEDGES = {
    aubepine_charme: {
      label: "Aubépine, charme, prunellier (haie défensive bétail)",
      ok: true,
      note: "Essences reines du plessage : bois souple hors sève, épines dissuasives et forte repousse au pied dès le printemps.",
    },
    noisetier_cornouiller: {
      label: "Noisetier, cornouiller, troène, érable champêtre",
      ok: true,
      note: "Très facile à plesser pour débuter : entailler proprement 70–80 % du diamètre en biseau vers le bas en préservant la languette d'écorce/cambium vivante.",
    },
    coniferes: {
      label: "Thuya, cyprès de Leyland, laurier-palme",
      ok: false,
      note: "Impossible à plesser : les conifères ne rejettent pas sur vieux bois et cassent net. Préférez planter une vraie haie champêtre de feuillus locaux.",
    },
  };

  const state = {
    areaM2: 600,
    purpose: "foin_betail",
    hayMoisture: 15,
    hedgeM: 30,
    hedgeType: "aubepine_charme",
  };

  let done = isExerciseCompletedLocal("atelier-faux-plessage");
  let interactions = 0;

  function compute() {
    const p = PURPOSES[state.purpose];
    const h = HEDGES[state.hedgeType];
    const mowHours = state.areaM2 / 300; // ~300 m²/h à la faux autrichienne bien réglée
    const dryHayKg = Math.round(state.areaM2 * p.yieldKgM2);
    const stakes = Math.ceil(state.hedgeM / 0.65) + 1;

    let fireStatus = "Sûr (< 18 % humidité)";
    let fireWarn = false;
    if (state.hayMoisture >= 24) {
      fireStatus = "DANGER INCENDIE AUTO-COMBUSTION !";
      fireWarn = true;
    } else if (state.hayMoisture >= 19) {
      fireStatus = "Trop humide : moisissures & chauffe";
      fireWarn = true;
    }

    const alerts = [];
    alerts.push(`Fauchage : ${p.window}. ${p.note}`);
    if (state.hayMoisture >= 24) {
      alerts.push(`ALERTE VITALE FOIN (${state.hayMoisture} % d'humidité) : NE RENTREZ PAS EN GRANGE ! Les bactéries thermophiles puis l'oxydation chimique dépassent 70 °C au cœur du tas et déclenchent une auto-combustion spontanée. Étalez à nouveau au soleil ou stockez à l'extérieur loin des bâtiments.`);
    } else if (state.hayMoisture >= 19) {
      alerts.push(`Humidité limite (${state.hayMoisture} %) : risque de foin poussiéreux/moisi (toxique pour les poumons des chevaux et brebis) et d'échauffement. Attendez encore 1 journée sèche (test de torsion : les tiges doivent casser net sans suinter).`);
    } else {
      alerts.push(`Séchage du foin validé (${state.hayMoisture} % d'eau, cible ≤ 15–18 %) : tiges sèches et odorantes, stockage sain à l'abri de la pluie sur palettes ventilées.`);
    }
    if (h.ok) {
      alerts.push(`Plessage sur ${state.hedgeM} m (novembre à février, hors gel fort) : prévoyez ~${stakes} pieux en châtaignier/noisetier (espacés de 60–65 cm), inclinaison des brins à 35–45° et tresse sommitale. ${h.note}`);
    } else {
      alerts.push(`Plessage non adapté : ${h.note}`);
    }

    return { mowHours, dryHayKg, stakes, fireStatus, warn: fireWarn || !h.ok, alerts };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur prairie & haie";
    }
    const vArea = host.querySelector("[data-v-areaM2]");
    if (vArea) vArea.textContent = `${state.areaM2} m²`;
    const vMoist = host.querySelector("[data-v-hayMoisture]");
    if (vMoist) vMoist.textContent = `${state.hayMoisture} %`;
    const vHedge = host.querySelector("[data-v-hedgeM]");
    if (vHedge) vHedge.textContent = `${state.hedgeM} m`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Temps à la faux (à la rosée)</span>
            <strong class="calc-kpi-val">≈ ${r.mowHours.toFixed(1).replace(".", ",")} h</strong>
            <small>≈ ${r.dryHayKg} kg de foin/paillis sec (0 L d'essence)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Sécurité stockage du foin</span>
            <strong class="calc-kpi-val">${escapeHtml(r.fireStatus)}</strong>
            <small>Seuil sûr : &lt; 15–18 % d'humidité</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Chantier plessage (${state.hedgeM} m)</span>
            <strong class="calc-kpi-val">${HEDGES[state.hedgeType].ok ? `${r.stakes} pieux` : "Non plessable"}</strong>
            <small>Inclinaison 35–45° · coupe 70–80 %</small>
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
      recordExerciseComplete("atelier-faux-plessage", { purpose: state.purpose, hayMoisture: state.hayMoisture });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Prairies, faux &amp; haies • Chapitre 19.3</p>
        <h3>Planificateur fauche à la faux, sécurité foin &amp; chantier de plessage</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Objectif de la prairie</span>
        <select class="season-select" data-s="purpose">
          ${Object.entries(PURPOSES).map(([k, v]) => `<option value="${k}" ${state.purpose === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Surface à faucher : <strong data-v-areaM2></strong></span>
        <input type="range" min="100" max="4000" step="100" value="${state.areaM2}" data-r="areaM2" />
      </label>
      <label class="lab-field">
        <span>Humidité du foin au rentrage : <strong data-v-hayMoisture></strong></span>
        <input type="range" min="10" max="32" step="1" value="${state.hayMoisture}" data-r="hayMoisture" />
      </label>
      <label class="lab-field">
        <span>Essences de la haie à plesser</span>
        <select class="season-select" data-s="hedgeType">
          ${Object.entries(HEDGES).map(([k, v]) => `<option value="${k}" ${state.hedgeType === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Longueur de haie : <strong data-v-hedgeM></strong></span>
        <input type="range" min="10" max="120" step="5" value="${state.hedgeM}" data-r="hedgeM" />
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
