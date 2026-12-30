import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-bilan-calorique"]');

if (host) {
  // Rendements bio manuels réalistes : kcal/m², g protéines/m², g lipides/m²
  const CROPS = {
    tubercules: { label: "Tubercules (pomme de terre, patate douce, topinambour)", kcalM2: 2350, protM2: 48, fatM2: 3 },
    courges: { label: "Courges d'hiver (potimarron, butternut, musquée)", kcalM2: 800, protM2: 22, fatM2: 4 },
    secs: { label: "Légumineuses sèches (haricot, lentille, pois chiche)", kcalM2: 680, protM2: 46, fatM2: 4 },
    cereales: { label: "Céréales grain (blé, seigle, maïs grain)", kcalM2: 1450, protM2: 42, fatM2: 10 },
    oleagineux: { label: "Arbres & oléagineux (noix, noisette, tournesol, cameline)", kcalM2: 1100, protM2: 26, fatM2: 95 },
    verts: { label: "Légumes verts & fruits d'été (tomate, laitue, courgette)", kcalM2: 480, protM2: 20, fatM2: 3 },
  };

  // Part des calories cibles fournies par chaque famille (somme = 1,00)
  const MIXES = {
    equilibre: {
      label: "Stratégie réaliste (tubercules + courges + secs + noix, achat céréales)",
      desc: "Priorité aux cultures les plus denses au m² et simples à la main ; idéal de 200 à 800 m².",
      shares: { tubercules: 0.45, courges: 0.15, secs: 0.22, cereales: 0.03, oleagineux: 0.10, verts: 0.05 },
    },
    jeavons: {
      label: "Bio-intensif haute densité (tubercules 55 % + secs 25 % + noix 12 %)",
      desc: "Modèle John Jeavons maximisant les kcal/m² sur surface réduite.",
      shares: { tubercules: 0.55, courges: 0.05, secs: 0.25, cereales: 0.00, oleagineux: 0.12, verts: 0.03 },
    },
    complet: {
      label: "Autonomie complète (avec blé/maïs 30 % & huiles/noix 18 %)",
      desc: "Inclut pain/farine et lipides du foyer — demande une vraie surface vivrière.",
      shares: { tubercules: 0.24, courges: 0.08, secs: 0.16, cereales: 0.30, oleagineux: 0.18, verts: 0.04 },
    },
    potager_vert: {
      label: "Test piège : potager classique (80 % légumes verts + 20 % pommes de terre)",
      desc: "Montre mathématiquement pourquoi tomates et salades ne peuvent jamais nourrir en calories.",
      shares: { tubercules: 0.20, courges: 0.00, secs: 0.00, cereales: 0.00, oleagineux: 0.00, verts: 0.80 },
    },
  };

  const state = {
    adults: 2,
    children: 1,
    targetPct: 50,
    mix: "equilibre",
  };

  let done = isExerciseCompletedLocal("atelier-bilan-calorique");
  let interactions = 0;

  function fmtInt(n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
  }

  function compute() {
    // 1 adulte ≈ 2 350 kcal/j (857 750 kcal/an), 65 g prot./j, 65 g lipides/j
    // 1 enfant ≈ 1 650 kcal/j (602 250 kcal/an), 42 g prot./j, 48 g lipides/j
    const eqAdults = state.adults + state.children * 0.7;
    const totalKcalNeed = state.adults * 857750 + state.children * 602250;
    const totalProtNeedKg = (state.adults * 65 + state.children * 42) * 0.365;
    const totalFatNeedKg = (state.adults * 65 + state.children * 48) * 0.365;

    const targetKcal = totalKcalNeed * (state.targetPct / 100);
    const mixObj = MIXES[state.mix];
    let totalM2 = 0;
    let totalProtKg = 0;
    let totalFatKg = 0;
    const breakdown = [];

    for (const [key, share] of Object.entries(mixObj.shares)) {
      if (share <= 0) continue;
      const crop = CROPS[key];
      const kcalPart = targetKcal * share;
      const m2 = kcalPart / crop.kcalM2;
      totalM2 += m2;
      totalProtKg += (m2 * crop.protM2) / 1000;
      totalFatKg += (m2 * crop.fatM2) / 1000;
      breakdown.push({ label: crop.label, m2, sharePct: Math.round(share * 100) });
    }

    const m2PerAdultEq = eqAdults > 0 ? totalM2 / eqAdults : 0;
    const protCovPct = totalProtNeedKg > 0 ? Math.min(200, (totalProtKg / totalProtNeedKg) * 100) : 0;
    const fatCovPct = totalFatNeedKg > 0 ? Math.min(200, (totalFatKg / totalFatNeedKg) * 100) : 0;

    // Équilibre macro dans la fraction produite (9 kcal/g lipides, 4 kcal/g prot., reste glucides)
    const fatShareProduced = targetKcal > 0 ? Math.min(100, ((totalFatKg * 9000) / targetKcal) * 100) : 0;
    const protShareProduced = targetKcal > 0 ? Math.min(100, ((totalProtKg * 4000) / targetKcal) * 100) : 0;
    const carbShareProduced = Math.max(0, 100 - fatShareProduced - protShareProduced);

    const alerts = [];
    let isOk = true;
    if (state.mix === "potager_vert") {
      isOk = false;
      alerts.push(`Piège classique révélé : pour ${state.targetPct} % des calories avec surtout des légumes verts, il faudrait ~${fmtInt(totalM2)} m² (et manger des kilos de salade par jour !). Gardez les légumes verts pour les vitamines, fibres et minéraux.`);
    } else if (totalM2 <= 600) {
      alerts.push(`Surface réaliste à la main : ~${fmtInt(totalM2)} m² cultivés (hors allées, soit ~${fmtInt(totalM2 * 1.35)} m² brut avec passe-pieds) — faisable sans motoculteur avec de l'organisation.`);
    } else if (totalM2 <= 1800) {
      alerts.push(`Surface vivrière conséquente : ~${fmtInt(totalM2)} m² nets (~${fmtInt(totalM2 * 1.3)} m² avec allées). À cette échelle, gardez tubercules/courges/secs à la main et envisagez l'entraide ou un achat en sacs bio de 25 kg pour les céréales.`);
    } else {
      isOk = false;
      alerts.push(`Surface très ambitieuse à la main : ~${fmtInt(totalM2)} m² nets ! Visez d'abord 30–50 % d'autonomie calorique maison (tubercules, courges, secs, noix) et complétez par des céréales/huiles bio locales en gros.`);
    }

    if (fatCovPct < state.targetPct * 0.65) {
      alerts.push(`Goulot d'étranglement lipidique : la fraction produite ne couvre que ${Math.round(fatCovPct)} % des lipides annuels du foyer (contre ${state.targetPct} % des calories). Plantez noyers/noisetiers ou prévoyez des huiles pressées locales (chap. 17.4).`);
    } else {
      alerts.push(`Apport lipidique cohérent : ~${Math.round(fatCovPct)} % des besoins annuels en matières grasses couverts grâce aux oléagineux/arbres.`);
    }

    if (protCovPct >= state.targetPct * 0.85) {
      alerts.push(`Protéines bien couvertes (~${Math.round(protCovPct)} % du besoin annuel, soit ${totalProtKg.toFixed(1).replace(".", ",")} kg/an). Associez céréales + légumineuses sèches au menu pour un profil complet d'acides aminés.`);
    } else {
      alerts.push(`Protéines un peu justes (~${Math.round(protCovPct)} % du besoin annuel) : renforcez la part de haricots secs, lentilles, pois chiches ou œufs (chap. 25.2).`);
    }

    return {
      totalKcalNeed,
      targetKcal,
      totalM2,
      m2PerAdultEq,
      totalProtKg,
      protCovPct,
      fatCovPct,
      carbShareProduced,
      protShareProduced,
      fatShareProduced,
      breakdown,
      alerts,
      isOk,
      mixDesc: mixObj.desc,
    };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Bilan calorique";
    }
    const vAdults = host.querySelector("[data-v-adults]");
    if (vAdults) vAdults.textContent = `${state.adults} adulte${state.adults > 1 ? "s" : ""}`;
    const vChildren = host.querySelector("[data-v-children]");
    if (vChildren) vChildren.textContent = `${state.children} enfant${state.children > 1 ? "s" : ""}`;
    const vTarget = host.querySelector("[data-v-targetPct]");
    if (vTarget) vTarget.textContent = `${state.targetPct} %`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <p style="margin:0 0 0.7rem;font-size:0.92rem;opacity:0.88;">${escapeHtml(r.mixDesc)}</p>
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Surface cultivée nette</span>
            <strong class="calc-kpi-val">${fmtInt(r.totalM2)} m²</strong>
            <small>≈ ${fmtInt(r.m2PerAdultEq)} m² / équivalent adulte</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Énergie annuelle produite</span>
            <strong class="calc-kpi-val">${fmtInt(r.targetKcal / 1000)} Mcal</strong>
            <small>${fmtInt(r.targetKcal)} kcal/an (${state.targetPct} % foyer)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Équilibre produit (G / P / L)</span>
            <strong class="calc-kpi-val">${Math.round(r.carbShareProduced)} / ${Math.round(r.protShareProduced)} / ${Math.round(r.fatShareProduced)} %</strong>
            <small>Protéines ${Math.round(r.protCovPct)} % · Lipides ${Math.round(r.fatCovPct)} % du besoin</small>
          </div>
        </div>
        <div style="margin-top:0.85rem;padding:0.75rem 0.95rem;border-radius:10px;background:rgba(120,100,70,0.07);">
          <strong style="font-size:0.9rem;">Répartition des surfaces par famille vivrière :</strong>
          <ul style="margin:0.4rem 0 0;padding-left:1.2rem;font-size:0.9rem;">
            ${r.breakdown.map((b) => `<li><strong>${fmtInt(b.m2)} m²</strong> — ${escapeHtml(b.label)} (${b.sharePct} % des kcal visées)</li>`).join("")}
          </ul>
        </div>
        <div class="lab-diagnosis ${r.isOk ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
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
      recordExerciseComplete("atelier-bilan-calorique", {
        adults: state.adults,
        children: state.children,
        targetPct: state.targetPct,
        mix: state.mix,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Physique nutritionnelle &amp; surfaces • Chapitre 17.1</p>
        <h3>Calculateur d'autonomie calorique du foyer : kcal/m², protéines, lipides &amp; surface réelle</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Adultes : <strong data-v-adults></strong></span>
        <input type="range" min="1" max="6" step="1" value="${state.adults}" data-r="adults" />
      </label>
      <label class="lab-field">
        <span>Enfants : <strong data-v-children></strong></span>
        <input type="range" min="0" max="5" step="1" value="${state.children}" data-r="children" />
      </label>
      <label class="lab-field">
        <span>Objectif autonomie calorique : <strong data-v-targetPct></strong></span>
        <input type="range" min="10" max="100" step="5" value="${state.targetPct}" data-r="targetPct" />
      </label>
      <label class="lab-field">
        <span>Assiette / répartition vivrière</span>
        <select class="season-select" data-s="mix">
          ${Object.entries(MIXES).map(([k, v]) => `<option value="${k}" ${state.mix === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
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
