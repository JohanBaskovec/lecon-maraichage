import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-plantation-verger"]');

if (host) {
  const FORMS = {
    scion: { label: "Scion 1 an (racines nues — recommandé)", hole: "Ø 80 × 40 cm", factor: 1.0, stake: "Tuteur 1,6 m incliné à 45° au vent (2–3 ans)", note: "Reprise la plus rapide et racines intactes : supprimez tous les fruits en An 1 et An 2." },
    quenouille: { label: "Quenouille / gobelet formé (2–3 ans)", hole: "Ø 90 × 45 cm", factor: 1.15, stake: "Tuteur 1,8 m incliné à 45° (2–3 ans)", note: "Déjà charpenté : conservez au maximum le chevelu racinaire lors d'un habillage très léger." },
    demi_tige: { label: "Demi-tige / Haute-tige (3–5 ans)", hole: "Ø 100 × 50 cm", factor: 1.35, stake: "Gros piquet robinier/châtaignier 2,5 m (3–4 ans)", note: "Prise au vent élevée et choc de transplantation plus fort : arrosages rigoureux pendant 3 étés." },
    conteneur: { label: "Arbre en conteneur (pot plastique)", hole: "Ø 90 × 45 cm", factor: 1.2, stake: "Tuteur 1,8 m (2–3 ans)", note: "ATTENTION CHIGNON : démêlez fermement la motte, coupez les racines en spirale et incisez verticalement sur 2 cm !" },
  };

  const DRAINAGE = {
    bon: { label: "Drainant / normal", pitAdvice: "Trou large aux parois griffées à la fourche ; terre végétale remise en haut autour des racines.", waterMult: 1.0, ok: true },
    argile_humide: { label: "Argile lourde / eau stagnante l'hiver", pitAdvice: "NE CREUSEZ PAS DE BAIGNOIRE ! Décompactez sur 1 m² et plantez sur une butte surélevée de 20–25 cm (+ parois largement lacérées).", waterMult: 0.85, ok: false },
    sec_filtrant: { label: "Sec, sableux ou caillouteux", pitAdvice: "Pralinage généreux argile-compost indispensable + cuvette marquée + paillis épais 15 cm dès le printemps.", waterMult: 1.25, ok: true },
  };

  const CLIMATES = {
    frais: { label: "Océanique / étés frais", freqY1: 14, freqY23: 21, lPerDose: 20, months: "juin à août" },
    tempere: { label: "Tempéré / étés secs modérés", freqY1: 12, freqY23: 18, lPerDose: 25, months: "mai à septembre" },
    chaud: { label: "Chaud & sec / méditerranéen", freqY1: 8, freqY23: 14, lPerDose: 30, months: "avril à septembre" },
  };

  const WILDLIFE = {
    faible: { label: "Jardin clos / faible pression", guard: "Manchon léger 60 cm recommandé par précaution contre chats/tondeuse." },
    campagnols: { label: "Campagnols terrestres & lapins", guard: "Panier enterré en grillage galvanisé maille 13 mm (non plastifié !) + manchon anti-lapins 60 cm." },
    chevreuils: { label: "Campagnols + chevreuils (zone ouverte)", guard: "Panier enterré maille 13 mm + corset rigide 3 piquets + grillage 1,50 m de haut (Ø 60 cm) contre frottis de bois." },
  };

  const state = {
    form: "scion",
    drainage: "bon",
    climate: "tempere",
    wildlife: "campagnols",
  };

  let done = isExerciseCompletedLocal("atelier-plantation-verger");
  let interactions = 0;

  function compute() {
    const f = FORMS[state.form];
    const d = DRAINAGE[state.drainage];
    const c = CLIMATES[state.climate];
    const w = WILDLIFE[state.wildlife];

    const doseL = Math.round((c.lPerDose * f.factor * d.waterMult) / 5) * 5;
    const mulchDiameter = state.form === "demi_tige" ? "Ø 1,20 m" : "Ø 1,00 m";

    const checklist = [
      `Point de greffe : impérativement 5 à 10 cm AU-DESSUS du sol définitif (~12 cm avant tassement) pour éviter l'affranchissement.`,
      d.pitAdvice,
      state.form === "conteneur"
        ? f.note
        : `Habillage doux des seules pointes cassées + pralinage (1/3 argile + 1/3 compost mûr/bouse + 1/3 eau) avant mise en terre.`,
      `${f.stake} — lien large en huit, vérifié chaque printemps.`,
      `Plombage immédiat : 15 à 20 L d'eau dans la cuvette le jour J, même sous une grosse pluie !`,
      `Rond sans herbe ${mulchDiameter} (carton + 12–15 cm de BRF/paille), en laissant 10 cm de terre nue autour du collet.`,
      `Protection faune : ${w.guard}`,
      `Zéro fruit en An 1 et An 2 : pincez les petits fruits après floraison pour bâtir un enracinement profond !`,
    ];

    return { doseL, freqY1: c.freqY1, freqY23: c.freqY23, months: c.months, hole: d.ok ? f.hole : "Butte +20–25 cm", mulchDiameter, ok: d.ok && state.form !== "conteneur", checklist };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur de plantation";
    }
    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Trou / mise en terre</span>
            <strong class="calc-kpi-val">${escapeHtml(r.hole)}</strong>
            <small>Greffe +5 à 10 cm hors sol</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Arrosage été · An 1</span>
            <strong class="calc-kpi-val">${r.doseL} L / ${r.freqY1} jours</strong>
            <small>Par temps sec (${escapeHtml(r.months)})</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Arrosage An 2–3 &amp; paillis</span>
            <strong class="calc-kpi-val">${r.doseL} L / ${r.freqY23} jours</strong>
            <small>Rond nu paillé ${escapeHtml(r.mulchDiameter)}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.ok ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <p><strong>Protocole de plantation &amp; suivi 3 ans :</strong></p>
          <ul style="margin:0.45rem 0 0;padding-left:1.2rem;">
            ${r.checklist.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-plantation-verger", {
        form: state.form,
        drainage: state.drainage,
        climate: state.climate,
        wildlife: state.wildlife,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Plantation &amp; reprise • Chapitre 16.4</p>
        <h3>Planificateur de plantation &amp; calendrier d'arrosage sur 3 ans</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Forme achetée en pépinière</span>
        <select class="season-select" data-s="form">
          ${Object.entries(FORMS).map(([k, v]) => `<option value="${k}" ${state.form === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Drainage du sol</span>
        <select class="season-select" data-s="drainage">
          ${Object.entries(DRAINAGE).map(([k, v]) => `<option value="${k}" ${state.drainage === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Climat estival</span>
        <select class="season-select" data-s="climate">
          ${Object.entries(CLIMATES).map(([k, v]) => `<option value="${k}" ${state.climate === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Pression de la faune sauvage</span>
        <select class="season-select" data-s="wildlife">
          ${Object.entries(WILDLIFE).map(([k, v]) => `<option value="${k}" ${state.wildlife === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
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

  update();
}
