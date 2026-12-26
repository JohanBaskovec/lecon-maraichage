import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-compost-pro"]');

if (host) {
  // Realistic dry-matter mass per 10 L bucket (dmKg), carbon fraction (cPct), and C/N ratio
  const MATERIALS = [
    { key: "tontes", label: "Tontes / fanes vertes", cn: 17, dmKg: 0.7, cPct: 0.45, max: 10 },
    { key: "epluchures", label: "Épluchures & marc de café", cn: 20, dmKg: 1.3, cPct: 0.45, max: 10 },
    { key: "fumier", label: "Fumier pailleux (cheval/bovin)", cn: 25, dmKg: 1.2, cPct: 0.45, max: 10 },
    { key: "feuilles", label: "Feuilles mortes sèches", cn: 55, dmKg: 0.8, cPct: 0.48, max: 10 },
    { key: "paille", label: "Paille sèche", cn: 80, dmKg: 0.75, cPct: 0.48, max: 10 },
    { key: "carton", label: "Carton brun déchiré (non imprimé)", cn: 400, dmKg: 0.9, cPct: 0.44, max: 4 },
    { key: "brf", label: "Broyat fin de feuillus (BRF)", cn: 65, dmKg: 1.9, cPct: 0.50, max: 10 },
  ];

  let buckets = { tontes: 3, epluchures: 2, fumier: 2, feuilles: 3, paille: 0, carton: 0, brf: 0 };
  let done = isExerciseCompletedLocal("atelier-compost-pro");

  function computeCN() {
    let totalVol = 0;
    let totalC = 0;
    let totalN = 0;
    let brfC = 0;
    for (const m of MATERIALS) {
      const v = Number(buckets[m.key]) || 0;
      if (v <= 0) continue;
      totalVol += v;
      const cMass = v * m.dmKg * m.cPct;
      totalC += cMass;
      totalN += cMass / m.cn;
      if (m.key === "brf") brfC += cMass;
    }
    if (totalVol === 0 || totalN === 0) return { totalVol: 0, cn: 0, woodyShare: 0 };
    return {
      totalVol,
      cn: Number((totalC / totalN).toFixed(1)),
      woodyShare: totalC > 0 ? brfC / totalC : 0,
    };
  }

  function render() {
    const { totalVol, cn, woodyShare } = computeCN();
    const isIdeal = cn >= 25 && cn <= 35 && totalVol >= 6;
    const isWoody = woodyShare >= 0.2;
    let tone = "is-warn";
    let diag = "";

    const cnFr = String(cn).replace(".", ",");
    if (totalVol < 6) {
      diag =
        "Ajoutez au moins 6 parts pour équilibrer les proportions du mélange (puis montez un tas réel d'au moins 1 m³, soit ~10 à 12 brouettes, en méthode Berkeley).";
    } else if (cn < 25) {
      diag = `C/N = ${cnFr} (trop azoté !) : risque de volatilisation d'ammoniac (NH₃), de tassement anaérobie malodorant (H₂S) et de perte d'azote. Ajoutez des feuilles mortes, de la paille ou un peu de carton brun.`;
    } else if (cn > 35) {
      diag = `C/N = ${cnFr} (trop carboné) : la montée thermique sera lente (processus fongique de 8 à 12 mois). Pour chauffer à 55–65 °C en méthode Berkeley, ajoutez des tontes, fanes vertes ou fumier frais.`;
    } else if (isWoody) {
      tone = "is-ok";
      diag = `Bon équilibre C/N (${cnFr}) ! Le tas monte bien à 55–65 °C (hygiénisation), mais avec cette forte part de BRF riche en lignine (${Math.round(woodyShare * 100)} % du carbone), les copeaux ne mûrissent pas en 18 jours : tamisez les morceaux ligneux à J+21 ou laissez maturer 4 à 8 mois par voie fongique.`;
    } else {
      tone = "is-ok";
      diag = `Équilibre idéal (C/N = ${cnFr}) ! Avec 50–60 % d'humidité, un volume ≥ 1 m³ monté d'un coup et un retournement tous les 2 jours dès J+4, ce mélange monte à 55–65 °C et donne un compost hygiénisé en 18 à 21 jours (Berkeley).`;
    }

    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Recette validée" : `C/N actuel : ${cnFr}`;
    }
    for (const m of MATERIALS) {
      const el = host.querySelector(`[data-v-mat="${m.key}"]`);
      if (el) el.textContent = `${buckets[m.key]}`;
    }
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Rapport C/N estimé</span>
            <strong class="calc-kpi-val">${cnFr}</strong>
            <small>Cible thermophile : 25 – 35</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Parts totales</span>
            <strong class="calc-kpi-val">${totalVol}</strong>
            <small>Monter d'un coup (≥ 1 m³ réel)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Temps de maturation</span>
            <strong class="calc-kpi-val">${isIdeal ? (isWoody ? "4–8 mois" : "18–21 j") : cn > 35 ? "8–12 mois" : "Instable"}</strong>
            <small>${isIdeal ? (isWoody ? "Lignine BRF : maturation lente ou tamisage" : "Retournement tous les 2 j") : "Ajustez bruns / verts"}</small>
          </div>
        </div>

        <div class="lab-diagnosis ${tone}" aria-live="polite">
          <p>${escapeHtml(diag)}</p>
        </div>
      `;
    }
    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.disabled = !isIdeal;
      btn.textContent = done ? "✓ Mélange Berkeley validé" : "Valider mon mélange thermophile (C/N 25–35)";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Formulateur C/N • Chapitre 12.2</p>
          <h3>Composer un tas thermophile (méthode Berkeley)</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <p class="lab-intro">
        Dosage en nombre de seaux (ou brouettes) : visez un <strong>rapport C/N entre 25 et 35</strong> pour déclencher une décomposition aérobie thermophile propre à 55–65 °C.
      </p>

      <div class="lab-controls-grid">
        ${MATERIALS.map(
          (m) => `
          <label class="lab-field">
            <span>${escapeHtml(m.label)} (C/N ≈ ${m.cn}) : <strong data-v-mat="${m.key}">${buckets[m.key]}</strong></span>
            <input type="range" min="0" max="${m.max}" step="1" value="${buckets[m.key]}" data-mat="${m.key}" />
          </label>`
        ).join("")}
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-action="validate"></button>
      </div>
    `;

    render();

    host.querySelectorAll("[data-mat]").forEach((inp) => {
      inp.addEventListener("input", () => {
        buckets[inp.dataset.mat] = Number(inp.value);
        render();
      });
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      const { cn, totalVol } = computeCN();
      if (!(cn >= 25 && cn <= 35 && totalVol >= 6)) return;
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-compost-pro", { cn, buckets: { ...buckets } });
        render();
      }
    });
  }

  init();
}
