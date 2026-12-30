import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-clotures-terrain"]');

if (host) {
  const ANIMALS = {
    poules_renard: {
      label: "Poules / Basse-cour (protection anti-renard)",
      minKv: 4.5,
      baseJ: 1.0,
      postStep: 3.0,
      heights: "Grillage soudé rigide 1,80 m (fil ≥ 1,4 mm, maille ≤ 50 mm) enterré 40 cm OU retour en L de 50 cm au sol + fils électriques bas à 15 cm et 35 cm (+ fil sommet).",
      conductor: "Cordon cuivre-inox basse résistance (< 0,3 Ω/m) ou filet volaille électrifiable.",
      tip: "Jamais de grillage hexagonal fin à poules : le renard le déchire ! Fauchez ras sous le fil à 15 cm.",
    },
    chevres: {
      label: "Chèvres (très agiles & têtues)",
      minKv: 4.5,
      baseJ: 2.0,
      postStep: 3.5,
      heights: "5 fils électriques à 20 / 40 / 65 / 90 / 115 cm (ou grillage noué 1,40–1,50 m + 1 fil électrique intérieur à 55 cm anti-frottement).",
      conductor: "Fil acier galvanisé Ø 2,0 mm (permanent) ou filet chèvre 108 cm bien tendu.",
      tip: "Éduquez les chèvres dans un petit parc solide à ≥ 5 000 V dès le 1ᵉʳ jour : une chèvre passée une fois réessaiera toujours !",
    },
    moutons: {
      label: "Moutons / Brebis (laine très isolante !)",
      minKv: 4.5,
      baseJ: 2.0,
      postStep: 3.5,
      heights: "4 fils à 25 / 50 / 75 / 100 cm, filet électrifiable 90 cm ou grillage noué Ursus 1,20 m (mailles serrées en bas).",
      conductor: "Fil galvanisé ou filet multi-conducteurs cuivre-inox (éviter les filets bas de gamme > 10 Ω/m).",
      tip: "La toison sèche isole fortement : maintenez impérativement ≥ 4 500 V et une prise de terre irréprochable (< 300 V).",
    },
    vaches_chevaux: {
      label: "Vaches / Chevaux (poil court, haute visibilité)",
      minKv: 3.0,
      baseJ: 1.0,
      postStep: 5.0,
      heights: "Vaches : 2 fils à 55 et 90 cm. Chevaux : 2 à 3 RUBANS LARGES 20–40 mm à 60 / 105 / 135 cm (haute visibilité obligatoire !).",
      conductor: "Ruban 20–40 mm cuivre-inox pour chevaux (jamais de fil fin coupant !) ; fil galvanisé Ø 2,2 mm pour bovins.",
      tip: "Piquets d'angle en robinier ou châtaignier écorcé (enterrés 80–90 cm) bloqués en portique H-brace + panneaux jaunes bord de chemin.",
    },
    porcs_sangliers: {
      label: "Porcs plein air / Exclusion sangliers (potager)",
      minKv: 5.0,
      baseJ: 2.5,
      postStep: 4.0,
      heights: "3 fils bas ultra-tendus à 20 / 45 / 70 cm du sol (le groin humide touche toujours le fil à 20–45 cm !).",
      conductor: "Fil d'acier galvanisé Ø 2,0–2,5 mm (< 0,05 Ω/m) ou cordon cuivre-inox fort.",
      tip: "Tension ≥ 5 000 V non négociable ! Entretenez scrupuleusement l'herbe sous le fil à 20 cm (faux ou paillis minéral).",
    },
    chevreuils: {
      label: "Exclusion chevreuils / cervidés (verger & potager)",
      minKv: 4.5,
      baseJ: 2.0,
      postStep: 3.5,
      heights: "Grillage forestier noué 1,80 à 2,00 m (piquets 2,50 m), OU clôture électrique 3D décalée (rang extérieur à 75 cm + rang intérieur à 50 et 115 cm distants d'1 m pour casser l'élan).",
      conductor: "Grillage noué haute résistance ou ruban blanc très visible (le chevreuil redoute la profondeur visuelle d'une barrière 3D).",
      tip: "Une clôture simple de 1,40–1,50 m est franchie sans élan par un chevreuil motivé en hiver.",
    },
  };

  const VEG = {
    faible: { label: "Faible (bande fauchée régulièrement)", mult: 1.0 },
    moyenne: { label: "Moyenne (quelques herbes hautes)", mult: 1.6 },
    forte: { label: "Forte (herbe dense / ronces humides)", mult: 2.6 },
  };

  const state = {
    animal: "porcs_sangliers",
    perimeter: 200,
    veg: "moyenne",
  };

  let done = isExerciseCompletedLocal("atelier-clotures-terrain");
  let interactions = 0;

  function compute() {
    const a = ANIMALS[state.animal];
    const v = VEG[state.veg];
    // Delivered energy sizing (Joules) scaled by animal hardness, perimeter and vegetation leak
    const rawJ = a.baseJ * (0.65 + state.perimeter / 400) * v.mult;
    const joules = Math.max(0.8, Math.round(rawJ * 2) / 2);
    // Earth rods: 1 rod per ~1.5-2 J delivered, minimum 1 (2 recommended >= 1.5 J, 3 >= 3.5 J, 4 >= 6 J)
    const rods = joules >= 6 ? 4 : joules >= 3.5 ? 3 : joules >= 1.5 ? 2 : 1;
    const posts = Math.ceil(state.perimeter / a.postStep) + 4;
    const cornerBraces = 4;
    const signs = Math.max(2, Math.ceil(state.perimeter / 75));
    return { a, v, joules, rods, posts, cornerBraces, signs };
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-clotures-terrain", { animal: state.animal, perimeter: state.perimeter, veg: state.veg });
    }
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Dimensionneur clôtures";
    }
    const vPerim = host.querySelector("[data-v-perimeter]");
    if (vPerim) vPerim.textContent = `${state.perimeter} m`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Électrificateur (énergie délivrée)</span>
            <strong class="calc-kpi-val">≥ ${r.joules.toFixed(1).replace(".", ",")} J</strong>
            <small>Tension cible : ≥ ${(r.a.minKv * 1000).toLocaleString("fr-FR")} V</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Prise de terre galvanisée</span>
            <strong class="calc-kpi-val">${r.rods} piquet${r.rods > 1 ? "s" : ""} d'1 m</strong>
            <small>Espacés de 3 m · sol humide · &lt; 300 V au test</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Piquets &amp; angles (robinier/châtaignier)</span>
            <strong class="calc-kpi-val">≈ ${r.posts} piquets</strong>
            <small>Dont ${r.cornerBraces} angles contreventés (H-brace / jambe de force)</small>
          </div>
        </div>
        <div class="lab-diagnosis ${state.veg === "forte" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.45rem 0;"><strong>Hauteurs de fils / grillage :</strong> ${escapeHtml(r.a.heights)}</p>
          <p style="margin:0 0 0.45rem 0;"><strong>Conducteur conseillé :</strong> ${escapeHtml(r.a.conductor)}</p>
          <p style="margin:0 0 0.45rem 0;"><strong>Conseil terrain :</strong> ${escapeHtml(r.a.tip)}</p>
          <p style="margin:0;font-size:0.9rem;"><strong>Obligation légale bord de chemin public :</strong> prévoir ~${r.signs} panneaux jaunes « Clôture électrique » (tous les 50–100 m) et aucun fil barbelé électrifié.</p>
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Clôtures &amp; aménagement • Chapitre 24.5</p>
        <h3>Dimensionneur de clôture mécanique &amp; électrique (joules, terre &amp; piquets)</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Animal à contenir ou exclure</span>
        <select class="season-select" data-s="animal">
          ${Object.entries(ANIMALS)
            .map(([k, v]) => `<option value="${k}" ${state.animal === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Charge de végétation sous le fil bas</span>
        <select class="season-select" data-s="veg">
          ${Object.entries(VEG)
            .map(([k, v]) => `<option value="${k}" ${state.veg === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Périmètre total : <strong data-v-perimeter></strong></span>
        <input type="range" min="30" max="1500" step="10" value="${state.perimeter}" data-r="perimeter" />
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
