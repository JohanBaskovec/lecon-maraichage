import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-renovation-ancien"]');

if (host) {
  const WALLS = {
    pierre_calcaire: {
      label: "Pierre calcaire (tuffeau, moellon)",
      lime: "Chaux aérienne CL 90 ou chaux hydraulique douce NHL 2 (jamais de ciment qui éclate la pierre tendre au gel !).",
      insulation: "Enduit correcteur chaux-chanvre (5–8 cm) ou panneaux de fibre de bois capillaire en contact direct.",
    },
    granit: {
      label: "Granit / schiste / pierre dure",
      lime: "Chaux hydraulique naturelle pure NHL 3,5 (sans ciment ajouté, éviter NHL-Z) ; l'humidité transite surtout par les joints !",
      insulation: "Enduit chaux-chanvre (6–8 cm) ou liège / fibre de bois capillaire continu + frein-vapeur hygrovariable.",
    },
    terre_crue: {
      label: "Terre crue (pisé, bauge, colombage torchis)",
      lime: "Enduit terre-sable ou chaux aérienne CL 90 très souple (le ciment décolle en plaques et fait fondre le pied de mur !).",
      insulation: "Enduit terre-paille (8–12 cm) ou béton de chanvre banché — toujours avec de bonnes bottes en pierre + grand débord de toit.",
    },
    brique_ancienne: {
      label: "Brique pleine ancienne (avant 1948)",
      lime: "Chaux hydraulique naturelle NHL 2 ou NHL 3,5 pour joints souples et perspirants.",
      insulation: "Correction chaux-chanvre (5–8 cm) ou ITE perspirante en fibre de bois si façade non protégée.",
    },
  };

  const COATINGS = {
    ciment: {
      label: "Enduit ou soubassement ciment gris / dalle béton",
      danger: true,
      action: "PRIORITÉ N° 1 : piquer l'enduit ciment (doucement pour ne pas blesser la pierre), laisser sécher plusieurs mois, et prévoir une dalle chaux-pouzzolane sur hérisson ventilé si le sol béton bloque l'eau.",
    },
    placo_pse: {
      label: "Doublage placo + polystyrène (PSE) ou lambris fermé",
      danger: true,
      action: "Démonter le doublage étanche : l'humidité piégée derrière provoque moisissures invisibles, salpêtre et pourrissement des têtes de poutres (risque de mérule en zone confinée !).",
    },
    peinture_etanche: {
      label: "Peinture plastique / glycéro / hydrofuge filmogène",
      danger: true,
      action: "Décapage doux (attention : test PLOMB obligatoire si bâtiment d'avant 1949 — jamais de ponçage à sec !) puis badigeon de chaux ou peinture minérale au silicate perspirante.",
    },
    chaux: {
      label: "Enduit chaux / terre ou pierre apparente saine",
      danger: false,
      action: "Support déjà perspirant — préservez absolument cette qualité ! Vérifiez surtout les arrivées d'eau extérieures (gouttières, pentes) et la ventilation.",
    },
  };

  const SYMPTOMS = {
    salpetre_bas: {
      label: "Salpêtre blanc poudreux & cloquage jusqu'à 1,5 m",
      cause: "Remontées capillaires aggravées par un revêtement étanche (ciment/béton) ou un remblai humide contre le mur.",
      protocol: [
        "1. Réparez gouttières, descentes d'eau et contre-pentes extérieures (éloigner la pluie de 1 m).",
        "2. Piquez les enduits ciment bas et supprimez les revêtements étanches.",
        "3. Si un drain est nécessaire : posez-le gravitairement SANS JAMAIS creuser plus bas que l'assise des fondations !",
        "4. Laissez sécher puis rejointoyez/enduisez à la chaux naturelle pure + correction chaux-chanvre.",
      ],
      forbidden: "Injections de résine à l'aveugle, enduit hydrofuge ciment ou cache-misère en lambris PVC.",
    },
    moisissure_angles: {
      label: "Moisissures noires dans les angles froids / autour des fenêtres",
      cause: "Condensation intérieure due à un manque de ventilation (VMC absente après pose de fenêtres étanches) sur un pont thermique froid.",
      protocol: [
        "1. Confirmez par le test du carré d'aluminium scotché 48 h (gouttelettes côté pièce = condensation !).",
        "2. Installez ou rétablissez une vraie ventilation continue (VMC hygroréglable ou double flux + entrées d'air).",
        "3. Coupez la paroi froide avec un enduit correcteur chaux-chanvre (5–8 cm) ou terre-paille.",
      ],
      forbidden: "Peinture anti-moisissure imperméable sans ventiler ni supprimer la paroi froide.",
    },
    mur_froid: {
      label: "Mur sain mais sensation glaciale l'hiver (effet paroi froide)",
      cause: "Faible résistance thermique de la pierre massive (R ≈ 0,3–0,4) générant un fort rayonnement froid vers les occupants.",
      protocol: [
        "1. Vérifiez l'absence d'infiltrations et de ciment existant.",
        "2. Appliquez 5–8 cm d'enduit chaux-chanvre (ou 8–12 cm de terre-paille) en contact intime sans lame d'air, ou 10–14 cm de fibre de bois capillaire.",
        "3. Privilégiez d'abord l'isolation des combles (R ≥ 8–10) : 30 % des pertes de chaleur !",
      ],
      forbidden: "Doublage placo + polystyrène ou laine minérale derrière une lame d'air froide non ventilée.",
    },
    poutres_humides: {
      label: "Odeur de champignon / bois sombres près des appuis de poutres",
      cause: "Risque de pourriture fongique (voire mérule si confinement + humidité > 20 %) ou xylophages (vrillette/capricorne) dans les têtes de solives.",
      protocol: [
        "1. Ouvrez et ventilez immédiatement la zone confinée ; stoppez toute source d'eau (fuite de toit ou de gouttière, ciment).",
        "2. Sondez la profondeur des bois au poinçon ; en cas de mycélium blanc cotonneux (mérule), faites diagnostiquer sans délai.",
        "3. Libérez les têtes de poutres de tout ciment (scellement à la chaux ou sabot ventilé).",
      ],
      forbidden: "Refermer avec un doublage étanche ou peindre par-dessus un bois humide.",
    },
  };

  const state = {
    wall: "pierre_calcaire",
    coating: "ciment",
    symptom: "salpetre_bas",
  };

  let done = isExerciseCompletedLocal("atelier-renovation-ancien");
  let interactions = 0;

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Audit bâti ancien";
    }

    const w = WALLS[state.wall];
    const c = COATINGS[state.coating];
    const s = SYMPTOMS[state.symptom];

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="lab-diagnosis ${c.danger ? "is-warn" : "is-ok"}" aria-live="polite">
          <p><strong>Cause physique probable :</strong> ${escapeHtml(s.cause)}</p>
          <p style="margin-top:0.45rem;"><strong>Diagnostic du revêtement actuel :</strong> ${escapeHtml(c.action)}</p>
        </div>
        <div class="lab-diagnosis is-ok" style="margin-top:0.75rem;">
          <p><strong>Plan de restauration perspirante (${escapeHtml(w.label)}) :</strong></p>
          <ul style="margin:0.35rem 0 0;padding-left:1.2rem;">
            ${s.protocol.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
            <li><strong>Liant compatible :</strong> ${escapeHtml(w.lime)}</li>
            <li><strong>Correction thermique :</strong> ${escapeHtml(w.insulation)}</li>
          </ul>
          <p style="margin-top:0.5rem;"><strong>Erreurs interdites :</strong> ${escapeHtml(s.forbidden)} Vigilance sanitaire avant travaux : diagnostic amiante (permis avant juillet 1997) et plomb (avant 1949).</p>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-renovation-ancien", { ...state });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Rénovation écologique • Chapitre 33.6</p>
        <h3>Diagnostiqueur d'humidité, salpêtre &amp; plan de restauration perspirante</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Nature du mur ancien</span>
        <select class="season-select" data-s="wall">
          ${Object.entries(WALLS).map(([k, v]) => `<option value="${k}" ${state.wall === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Revêtement / sol actuellement en place</span>
        <select class="season-select" data-s="coating">
          ${Object.entries(COATINGS).map(([k, v]) => `<option value="${k}" ${state.coating === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Symptôme observé</span>
        <select class="season-select" data-s="symptom">
          ${Object.entries(SYMPTOMS).map(([k, v]) => `<option value="${k}" ${state.symptom === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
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
