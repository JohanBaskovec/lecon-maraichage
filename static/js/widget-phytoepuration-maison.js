import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-phytoepuration-maison"]');

if (host) {
  const state = {
    eh: 5,
    path: "eaux_grises_tlb",
    slope: "pente_ok",
  };

  let done = isExerciseCompletedLocal("atelier-phytoepuration-maison");
  let interactions = 0;

  function fmt(n, d = 1) {
    return n.toFixed(d).replace(".", ",");
  }

  function compute() {
    const eh = state.eh;
    const isGrey = state.path === "eaux_grises_tlb";
    const gravity = state.slope === "pente_ok";

    // Surfaces repères conformes aux pratiques agréées françaises
    const stage1 = isGrey ? Math.max(5.0, eh * 1.25) : Math.max(6.0, eh * 1.4);
    const stage2 = isGrey ? Math.max(2.5, eh * 0.6) : Math.max(4.0, eh * 0.9);
    const totalM2 = stage1 + stage2;
    const beds1 = isGrey ? 2 : 3;
    const bedArea1 = stage1 / beds1;

    // Volume approx de graviers lavés roulés siliceux (~0,75 m de massif total)
    const gravelM3 = totalM2 * 0.75;
    const budgetMin = isGrey ? 4500 + (eh - 4) * 350 : 8500 + (eh - 4) * 650;
    const budgetMax = isGrey ? 7500 + (eh - 4) * 500 : 13500 + (eh - 4) * 900;
    const pumpCost = gravity ? 0 : 1500;

    const alerts = [];
    if (isGrey) {
      alerts.push(
        `Voie A (Toilettes sèches + eaux grises) : autorisée en France (arrêté du 7 septembre 2009) avec toilettes sèches étanches sans jus, compostage dédié et filtre vertical en 2 casiers (${fmt(bedArea1)} m² chacun, alternance 1 fois/semaine) + finition ${fmt(stage2)} m².`
      );
      alerts.push(
        "Prétraitement recommandé : panier dégrilleur accessible (cheveux, débris) ou bac à graisse (200–500 L) nettoyé tous les 3 à 6 mois."
      );
    } else {
      alerts.push(
        `Voie B (Eaux totales — modèle français 2 étages sans fosse septique) : 1ᵉʳ étage vertical divisé en 3 casiers de ${fmt(bedArea1)} m² chacun (alternance stricte 3,5 jours d'alimentation / 7 jours de repos), suivi d'un 2ᵉ étage de ${fmt(stage2)} m².`
      );
      alerts.push(
        "Zéro vidange de camion hydrocureur : les boues brutes sèchent et se compostent à la surface du 1ᵉʳ étage (~1,5–2 cm/an → curage seulement tous les 10–15 ans)."
      );
    }

    if (gravity) {
      alerts.push(
        "Hydraulique 0 W : votre dénivelé (≥ 1,5 m) permet une chasse à auget basculant ou un siphon auto-amorçant gravitaire délivrant des bâchées rapides qui oxygènent le massif sans aucune électricité !"
      );
    } else {
      alerts.push(
        "Terrain plat (< 1,2 m de dénivelé) : prévoyez un petit poste de relevage dédié (+~1 500 €, quelques dizaines de kWh/an) pour alimenter les bassins par bâchées régulières."
      );
    }

    alerts.push(
      "Anatomie anti-colmatage : géotextile ≥ 300 g/m² + membrane EPDM 1,0–1,2 mm + graviers ROULÉS LAVÉS NON CALCAIRES (30–40 cm de 2–6 mm / 10–15 cm de 10–20 mm / 15–20 cm de 20–40 mm) + drains Ø 100 mm + cheminées d'aération."
    );
    alerts.push(
      "Dossier SPANC obligatoire dans l'ordre : (1) étude de sol par bureau d'études (Porchet) → (2) avis conforme écrit du SPANC AVANT travaux → (3) contrôle tranchée ouverte → (4) faucardage exporté chaque fin d'hiver, zéro eau de pluie et zéro Javel/lingettes."
    );

    return {
      ok: gravity,
      stage1,
      stage2,
      totalM2,
      beds1,
      gravelM3,
      budgetMin: Math.max(4000, budgetMin + pumpCost),
      budgetMax: Math.max(6500, budgetMax + pumpCost),
      altText: isGrey ? "2 casiers · 1× / semaine" : "3 casiers · 3,5 jours / 7 jours de repos",
      hydroText: gravity ? "Chasse à auget (0 W)" : "Poste de relevage requis",
      alerts,
    };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Dimensionneur SPANC";
    }
    const vEh = host.querySelector("[data-v-eh]");
    if (vEh) vEh.textContent = `${state.eh} EH (${state.eh} pièces principales)`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Surface plantée totale</span>
            <strong class="calc-kpi-val">≈ ${fmt(r.totalM2)} m²</strong>
            <small>1ᵉʳ étage ${fmt(r.stage1)} m² + 2ᵉ étage ${fmt(r.stage2)} m²</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Alternance &amp; hydraulique</span>
            <strong class="calc-kpi-val">${escapeHtml(r.altText)}</strong>
            <small>${escapeHtml(r.hydroText)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Graviers lavés &amp; budget</span>
            <strong class="calc-kpi-val">≈ ${fmt(r.gravelM3)} m³</strong>
            <small>Ordre de grandeur : ${r.budgetMin.toLocaleString("fr-FR")}–${r.budgetMax.toLocaleString("fr-FR")} €</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.ok ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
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
      recordExerciseComplete("atelier-phytoepuration-maison", { eh: state.eh, path: state.path });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Assainissement écologique (ANC / SPANC) • Chapitre 29.7</p>
        <h3>Dimensionneur Phytoépuration domestique : surfaces m²/EH, graviers &amp; SPANC</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Capacité réglementaire : <strong data-v-eh></strong></span>
        <input type="range" min="3" max="10" step="1" value="${state.eh}" data-r="eh" />
      </label>
      <label class="lab-field">
        <span>Architecture choisie</span>
        <select class="season-select" data-s="path">
          <option value="eaux_grises_tlb" selected>Voie A — Toilettes sèches (TLB) + Eaux grises seules</option>
          <option value="eaux_totales">Voie B — Eaux totales (WC à eau + eaux grises)</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Topographie du terrain</span>
        <select class="season-select" data-s="slope">
          <option value="pente_ok" selected>Pente naturelle ≥ 1,5 m (gravitaire 0 W)</option>
          <option value="plat">Terrain plat &lt; 1,2 m (poste de relevage)</option>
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
