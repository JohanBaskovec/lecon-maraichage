import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-statuts-msa"]');

if (host) {
  const BIO_CHOICES = {
    aucun: { label: "Sans label (vente locale honnête sans employer le mot « bio »)", fee: 0 },
    ab: { label: "Certification officielle Agriculture Biologique (AB / Eurofeuille)", fee: 650 },
    spg: { label: "SPG Nature & Progrès (garantie participative)", fee: 220 },
  };

  const state = {
    surfaceM2: 3500, // m² plein champ (repère indicatif : 1 SMA maraîchage ≈ 10 000 m² plein champ, variable 5 000–15 000 m² selon département)
    hoursYear: 950,
    revenueEur: 22000,
    bio: "ab",
  };

  let done = isExerciseCompletedLocal("atelier-statuts-msa");
  let interactions = 0;

  function compute() {
    // Repère pédagogique moyen : 1 SMA maraîchage plein champ ≈ 10 000 m² (1 ha), ¼ SMA ≈ 2 500 m²
    const smaFrac = state.surfaceM2 / 10000;
    const microBaBase = Math.max(0, Math.round(state.revenueEur * 0.13)); // abattement forfaitaire 87 %
    const smic800 = 9600; // ordre de grandeur 800 SMIC horaires bruts

    let tier = "";
    let tierDetail = "";
    let status = "ok";
    const notes = [];

    if (state.revenueEur <= 1500 && state.hoursYear < 150 && smaFrac < 0.25) {
      tier = "Particulier (surplus ponctuel)";
      tierDetail = "Uniquement si jardin familial attenant au domicile, sans culture dédiée à la vente.";
      notes.push("Tolérance strictement limitée aux surplus occasionnels du jardin familial. Dès qu'il y a vente régulière (marché, paniers), un SIRET + MSA deviennent obligatoires.");
    } else if (smaFrac >= 1 || state.hoursYear >= 1200 || microBaBase >= smic800) {
      tier = "Chef d'exploitation MSA";
      tierDetail = "Seuil AMA franchi (≥ 1 SMA, ≥ 1 200 h/an ou revenu ≥ 800 SMIC).";
      notes.push("Droits complets MSA : maladie, retraite agricole, indemnités journalières, formation VIVEA et accès potentiel aux aides (PAC / DJA).");
      notes.push("Budgétez les assiettes minimales de cotisations MSA (~3 000–4 500 €/an en vitesse de croisière sur faible revenu, allégements JA possibles).");
    } else {
      tier = "Cotisant solidaire MSA";
      tierDetail = "Entre ¼ et < 1 SMA (ou 150–1 199 h/an) — idéal en pluriactivité ou montée en charge.";
      notes.push("Vous obtenez un SIRET agricole légal avec des cotisations réduites, mais ce statut n'ouvre PAS de droits maladie ni retraite agricole (gardez une autre couverture).");
      notes.push("Rappel : le statut auto-entrepreneur (URSSAF) est interdit pour la production agricole.");
    }

    if (state.revenueEur <= 120000) {
      notes.push(`Fiscalité Micro-BA éligible (plafond 120 000 € HT sur moyenne triennale) : abattement 87 % → bénéfice imposable estimé à ${microBaBase.toLocaleString("fr-FR")} €/an. Si vos investissements (serres/irrigation) sont lourds, comparez avec le Régime réel !`);
    } else {
      status = "warn";
      notes.push("Chiffre d'affaires > 120 000 € HT : passage obligatoire au Régime réel (bilan comptable et amortissements réels).");
    }

    if (state.revenueEur < 46000) {
      notes.push("TVA agricole (< 46 000 €) : non assujetti obligatoire (RFA possible), mais l'option volontaire RSA est intéressante si vous achetez des serres/matériel (TVA 20 % récupérable contre des légumes vendus à 5,5 %).");
    } else {
      notes.push("TVA agricole (≥ 46 000 € sur 2 ans) : assujettissement obligatoire au Régime Simplifié Agricole (RSA).");
    }

    const bioInfo = BIO_CHOICES[state.bio];
    if (state.bio === "ab") {
      notes.push("Certification AB / Eurofeuille : notification Agence Bio + Organisme Certificateur (~400–900 €/an) + 2 ans de conversion en maraîchage annuel (mention « en conversion » dès 12 mois) + cahier d'enregistrement. Pensez au crédit d'impôt bio !");
    } else if (state.bio === "spg") {
      notes.push("SPG Nature & Progrès : contrôle participatif par des pairs et des consommateurs (~150–300 €/an). Attention : sans double certification AB, la loi interdit d'écrire le mot « bio » sur vos étiquettes.");
    } else {
      notes.push("Sans certification AB : interdiction légale stricte d'utiliser les mots « bio », « biologique », « éco » ou « organique » sur votre étal ou vos bocaux.");
    }

    return { tier, tierDetail, microBaBase, bioFee: bioInfo.fee, status, notes };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur indicatif";
    }
    const vSurf = host.querySelector("[data-v-surfaceM2]");
    if (vSurf) vSurf.textContent = `${state.surfaceM2.toLocaleString("fr-FR")} m²`;
    const vHours = host.querySelector("[data-v-hoursYear]");
    if (vHours) vHours.textContent = `${state.hoursYear.toLocaleString("fr-FR")} h/an`;
    const vRev = host.querySelector("[data-v-revenueEur]");
    if (vRev) vRev.textContent = `${state.revenueEur.toLocaleString("fr-FR")} € HT/an`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Palier MSA probable</span>
            <strong class="calc-kpi-val" style="font-size:1.02rem;">${escapeHtml(r.tier)}</strong>
            <small>${escapeHtml(r.tierDetail)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">${state.revenueEur > 120000 ? "Régime fiscal applicable" : "Base imposable Micro-BA (13 %)"}</span>
            <strong class="calc-kpi-val">${state.revenueEur > 120000 ? "Régime réel obligatoire" : `${r.microBaBase.toLocaleString("fr-FR")} €`}</strong>
            <small>${state.revenueEur > 120000 ? "Plafond Micro-BA (120 000 € HT) dépassé" : "Après abattement forfaitaire 87 %"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Budget certification / an</span>
            <strong class="calc-kpi-val">${r.bioFee === 0 ? "0 €" : `~${r.bioFee} €`}</strong>
            <small>${state.bio === "ab" ? "Fourchette courante 400–900 €" : state.bio === "spg" ? "Cotisation SPG indicative" : "Sans mot « bio »"}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.status === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-statuts-msa", {
        surfaceM2: state.surfaceM2,
        hoursYear: state.hoursYear,
        revenueEur: state.revenueEur,
        bio: state.bio,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Statuts &amp; fiscalité • Chapitre 22.2</p>
        <h3>Simuler son statut MSA, sa base Micro-BA (−87 %) &amp; son parcours Bio</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Surface maraîchère plein champ : <strong data-v-surfaceM2></strong></span>
        <input type="range" min="200" max="20000" step="200" value="${state.surfaceM2}" data-r="surfaceM2" />
      </label>
      <label class="lab-field">
        <span>Heures agricoles / an : <strong data-v-hoursYear></strong></span>
        <input type="range" min="50" max="2200" step="50" value="${state.hoursYear}" data-r="hoursYear" />
      </label>
      <label class="lab-field">
        <span>Recettes annuelles estimées : <strong data-v-revenueEur></strong></span>
        <input type="range" min="500" max="140000" step="500" value="${state.revenueEur}" data-r="revenueEur" />
      </label>
      <label class="lab-field">
        <span>Démarche qualité / Bio visée</span>
        <select class="season-select" data-s="bio">
          ${Object.entries(BIO_CHOICES).map(([k, v]) => `<option value="${k}" ${state.bio === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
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
