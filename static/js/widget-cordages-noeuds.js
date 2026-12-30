import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-cordages-noeuds"]');

if (host) {
  const KNOT_SITUATIONS = {
    boucle_traction: {
      label: "Boucle fixe qui subira une forte traction (et doit rester facile à défaire)",
      knot: "Nœud de chaise (bowline)",
      category: "Boucle fixe",
      why: "Forme une boucle qui ne coulisse pas et ne se soude jamais sous la charge : il suffit de casser le collet par l'arrière pour le défaire.",
      mistake: "Ne jamais remplacer par un nœud simple en boucle : il devient impossible à défaire une fois serré sous charge.",
    },
    tendre_bache: {
      label: "Tendre une bâche d'abri, un hauban ou un cordeau réglable",
      knot: "Nœud de tendeur (taut-line hitch)",
      category: "Boucle réglable bloquante",
      why: "Coulisse librement à la main pour ajuster la tension (utile quand la corde se détend à la pluie), puis se bloque automatiquement dès que la corde tire.",
      mistake: "Oublier le deuxième tour interne : sans friction suffisante, le nœud glisse sous les rafales de vent.",
    },
    amarrer_piquet: {
      label: "Amarrer solidement une charge sur un piquet ou un anneau",
      knot: "Tour mort et deux demi-clés",
      category: "Amarrage sûr",
      why: "Le tour complet (« tour mort ») absorbe la majeure partie de l'effort par friction sur le piquet, laissant les deux demi-clés faciles à défaire.",
      mistake: "Faire deux demi-clés en sens inverses au lieu du même sens (qui forment un cabestan stable sur le dormant).",
    },
    perches_90: {
      label: "Assembler deux perches en bois à 90° sans clou ni vis (claie, châssis)",
      knot: "Brêlage carré (départ cabestan + tours de frappe)",
      category: "Assemblage bois",
      why: "Démarre par un cabestan sur la perche porteuse, enchaîne 3–4 tours alternés dessus/dessous puis se tend à bloc par 2–3 tours de frappe entre les deux bois.",
      mistake: "Oublier les tours de frappe finaux : sans eux, l'assemblage prend du jeu dès que le bois sèche.",
    },
    trepied: {
      label: "Monter un trépied de cuisson ou un tipi à haricots grimpants",
      knot: "Brêlage en trépied (en « 8 » autour de 3 perches)",
      category: "Assemblage 3 perches",
      why: "Tressé en « 8 » autour de 3 perches posées côte à côte au sol : le simple fait de relever et d'écarter les 3 pieds verrouille et tend le brêlage automatiquement !",
      mistake: "Serrer excessivement les tours initiaux au sol : si c'est trop bloqué, impossible d'ouvrir le 3ᵉ pied en trépied.",
    },
    raccorder_ficelles: {
      label: "Raccorder bout à bout deux ficelles ou cordes (même lisses)",
      knot: "Nœud de pêcheur double",
      category: "Raccord",
      why: "Deux demi-nœuds doubles indépendants qui coulissent jusqu'à venir buter solidement l'un contre l'autre.",
      mistake: "Utiliser un nœud plat sur des cordes glissantes ou de diamètres différents (il chavire et glisse !).",
    },
    tuteurage_arret: {
      label: "Arrêter une corde dans un œillet ou tuteurer une tige sans l'étrangler",
      knot: "Nœud en huit (ou boucle en huit)",
      category: "Arrêt / tuteurage",
      why: "Plus gros et plus doux pour la corde que le nœud simple, facile à défaire et forme une boucle souple autour d'une tige de tomate.",
      mistake: "Serrer directement une ficelle fine contre une jeune tige de tomate : elle cisaille la plante quand la tige grossit.",
    },
  };

  const DYE_PLANTS = {
    oignon: {
      label: "Pelures d'oignon jaune / rouge",
      needsMordant: true,
      plantRatio: 0.35,
      colorNoIron: "Doré lumineux à cuivre orangé",
      colorIron: "Bronze kaki à vert mousse profond",
      tempMaxC: 85,
      note: "Très facile et grand teint : 30–40 % du poids de fibre sèche en pelures sèches suffit largement.",
    },
    noyer: {
      label: "Brou de noix (teinture directe à tanins)",
      needsMordant: false,
      plantRatio: 0.8,
      colorNoIron: "Brun noisette à chocolat chaud",
      colorIron: "Brun très foncé à gris-noir",
      tempMaxC: 85,
      note: "Riche en tanins : se fixe directement sans alun sur laine comme sur coton/lin ! Portez des gants (tache la peau).",
    },
    garance: {
      label: "Racines de garance (Rubia tinctorum)",
      needsMordant: true,
      plantRatio: 0.8,
      colorNoIron: "Rouge brique à corail soutenu",
      colorIron: "Prune foncé à bordeaux brun",
      tempMaxC: 70,
      note: "Point critique : ne dépassez JAMAIS 70 °C dans le bain de garance, sinon les pigments bruns dominent et ternissent le rouge !",
    },
    reseda: {
      label: "Réséda / gaude (Reseda luteola)",
      needsMordant: true,
      plantRatio: 0.8,
      colorNoIron: "Jaune franc solaire très grand teint",
      colorIron: "Vert olive soutenu",
      tempMaxC: 75,
      note: "Le meilleur jaune végétal européen ; excellente tenue à la lumière (bain idéal autour de 60–70 °C).",
    },
    ortie_bouleau: {
      label: "Feuilles d'ortie ou de bouleau",
      needsMordant: true,
      plantRatio: 1.0,
      colorNoIron: "Jaune-vert tendre à vert amande",
      colorIron: "Vert forêt grisé à kaki",
      tempMaxC: 80,
      note: "Récolte gratuite et abondante au jardin ; utilisez environ 100 % du poids de fibre sèche en feuilles sèches (ou 200 % en frais).",
    },
  };

  let state = {
    tab: "noeuds", // noeuds | laine | teinture
    situation: "boucle_traction",
    woolGoal: "filer", // filer | feutrer
    waterTempC: 55,
    agitation: "douce", // douce | forte
    thermalShock: false,
    fiberType: "laine", // laine | coton
    fiberWeightG: 200,
    dyePlant: "oignon",
    useIron: false,
  };
  let done = isExerciseCompletedLocal("atelier-cordages-noeuds");
  let interactions = 0;

  function renderControls() {
    const body = host.querySelector("[data-tab-body]");
    if (!body) return;

    if (state.tab === "noeuds") {
      body.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field" style="grid-column:1 / -1;">
            <span>Quelle situation rencontrez-vous sur le terrain ?</span>
            <select class="season-select" data-s="situation">
              ${Object.entries(KNOT_SITUATIONS).map(([k, v]) => `<option value="${k}" ${state.situation === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
        </div>
      `;
    } else if (state.tab === "laine") {
      body.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Objectif avec votre laine brute</span>
            <select class="season-select" data-s="woolGoal">
              <option value="filer" ${state.woolGoal === "filer" ? "selected" : ""}>Laver pour carder et filer au fuseau (ZÉRO feutrage)</option>
              <option value="feutrer" ${state.woolGoal === "feutrer" ? "selected" : ""}>Feutrer volontairement (semelles, maniques, isolation)</option>
            </select>
          </label>
          <label class="lab-field">
            <span>Température du bain : <strong data-v-wtemp>${state.waterTempC} °C</strong></span>
            <input type="range" min="20" max="95" step="5" value="${state.waterTempC}" data-r="waterTempC" />
          </label>
          <label class="lab-field">
            <span>Action mécanique</span>
            <select class="season-select" data-s="agitation">
              <option value="douce" ${state.agitation === "douce" ? "selected" : ""}>Trempage calme sans frotter ni tordre</option>
              <option value="forte" ${state.agitation === "forte" ? "selected" : ""}>Brassage / frottement vigoureux</option>
            </select>
          </label>
        </div>
        <div class="lab-checks-row" style="margin:0.75rem 0 1rem;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
            <input type="checkbox" data-c="thermalShock" ${state.thermalShock ? "checked" : ""} />
            <span>Rinçage direct à l'eau froide (choc thermique)</span>
          </label>
        </div>
      `;
    } else {
      body.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Nature de la fibre sèche</span>
            <select class="season-select" data-s="fiberType">
              <option value="laine" ${state.fiberType === "laine" ? "selected" : ""}>Laine ou soie (fibre protéique)</option>
              <option value="coton" ${state.fiberType === "coton" ? "selected" : ""}>Coton, lin ou chanvre (fibre cellulosique)</option>
            </select>
          </label>
          <label class="lab-field">
            <span>Poids de fibre sèche : <strong data-v-weight>${state.fiberWeightG} g</strong></span>
            <input type="range" min="50" max="1000" step="50" value="${state.fiberWeightG}" data-r="fiberWeightG" />
          </label>
          <label class="lab-field">
            <span>Plante tinctoriale</span>
            <select class="season-select" data-s="dyePlant">
              ${Object.entries(DYE_PLANTS).map(([k, v]) => `<option value="${k}" ${state.dyePlant === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
        </div>
        <div class="lab-checks-row" style="margin:0.75rem 0 1rem;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
            <input type="checkbox" data-c="useIron" ${state.useIron ? "checked" : ""} />
            <span>Ajouter un nuanceur au sulfate de fer FeSO₄ (1–2 % maximum) en fin de bain</span>
          </label>
        </div>
      `;
    }

    body.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        interactions += 1;
        updateOutput();
      });
    });
    body.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        updateOutput();
      });
    });
    body.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.c] = chk.checked;
        interactions += 1;
        updateOutput();
      });
    });
  }

  function updateOutput() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Atelier interactif";
    }
    host.querySelectorAll("[data-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tab === state.tab);
    });
    const vwt = host.querySelector("[data-v-wtemp]");
    if (vwt) vwt.textContent = `${state.waterTempC} °C`;
    const vw = host.querySelector("[data-v-weight]");
    if (vw) vw.textContent = `${state.fiberWeightG} g`;

    const out = host.querySelector("[data-output]");
    if (!out) return;

    if (state.tab === "noeuds") {
      const k = KNOT_SITUATIONS[state.situation];
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Nœud recommandé</span>
            <strong class="calc-kpi-val">${escapeHtml(k.knot)}</strong>
            <small>Famille : ${escapeHtml(k.category)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Alternative fibre sauvage</span>
            <strong class="calc-kpi-val">Ortie ou liber de tilleul</strong>
            <small>Toronné en torsion inverse (décalage d'ajouts 8–10 cm)</small>
          </div>
        </div>
        <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            <li><strong>Pourquoi ce nœud fonctionne :</strong> ${escapeHtml(k.why)}</li>
            <li><strong>Erreur fréquente à éviter :</strong> ${escapeHtml(k.mistake)}</li>
          </ul>
        </div>
      `;
    } else if (state.tab === "laine") {
      const alerts = [];
      let verdict = "ok";
      let scalesState = "Écailles calmes (fibres libres)";

      if (state.woolGoal === "filer") {
        if (state.waterTempC < 45) {
          verdict = "warn";
          alerts.push("Eau trop froide (< 45 °C) : la lanoline (suint) ne fond pas bien ; visez 50–60 °C.");
        } else if (state.waterTempC > 65) {
          verdict = "warn";
          scalesState = "Écailles très ouvertes (risque de feutrage)";
          alerts.push("Eau trop chaude (> 65 °C) : la kératine gonfle et risque de feutrer au moindre mouvement ! Restez entre 50 et 60 °C.");
        }
        if (state.agitation === "forte") {
          verdict = "warn";
          scalesState = "FEUTRAGE IRRÉVERSIBLE !";
          alerts.push("Alerte feutrage : frotter ou brasser la laine dans l'eau chaude emboîte définitivement les écailles — impossible ensuite de la carder ou la filer !");
        }
        if (state.thermalShock && state.waterTempC >= 45) {
          verdict = "warn";
          scalesState = "FEUTRAGE par choc thermique !";
          alerts.push("Choc thermique : rincer une laine chaude à l'eau froide fait claquer et verrouiller les écailles. Rincez impérativement à la même température (50–60 °C).");
        } else if (state.thermalShock) {
          verdict = "warn";
          alerts.push("Attention au rinçage à l'eau froide : dès que vous monterez le bain à 50–60 °C pour dissoudre la lanoline, un rinçage froid déclenchera un feutrage par choc thermique. Rincez toujours à température égale.");
        }
        alerts.push("Après séchage à plat : cardage doux, filage au fuseau suspendu puis retordage de deux brins en sens inverse pour un fil équilibré.");
      } else {
        if (state.waterTempC < 45) {
          verdict = "warn";
          scalesState = "Feutrage très lent";
          alerts.push("Eau trop fraîche : utilisez de l'eau bien chaude (50–65 °C) avec du savon alcalin pour ouvrir les écailles.");
        }
        if (state.agitation === "douce") {
          verdict = "warn";
          scalesState = "Fibres non soudées";
          alerts.push("Sans frottement progressif ni roulage, les écailles ne s'imbriquent pas : commencez doucement puis frottez et roulez fermement.");
        } else if (state.waterTempC >= 45) {
          scalesState = "Emboîtement dense (feutre solide)";
          alerts.push("Excellent protocole de feutrage : eau chaude savonneuse + frottement progressif + rinçage contrasté en fin de travail pour resserrer le feutre.");
        } else {
          alerts.push("Le frottement est bon, mais en eau froide (< 45 °C) les écailles s'ouvrent peu : chauffez le bain à 50–65 °C pour obtenir un feutre dense.");
        }
      }

      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Comportement microscopique</span>
            <strong class="calc-kpi-val">${escapeHtml(scalesState)}</strong>
            <small>Fibres de kératine à écailles</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Bain réglé</span>
            <strong class="calc-kpi-val">${state.waterTempC} °C • ${state.agitation === "douce" ? "Calme" : "Frottement"}</strong>
            <small>${state.thermalShock ? "Avec choc thermique" : "Rinçage à température égale"}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    } else {
      const p = DYE_PLANTS[state.dyePlant];
      const w = state.fiberWeightG;
      const alumG = p.needsMordant ? Math.round(w * (state.fiberType === "laine" ? 0.12 : 0.15)) : 0;
      const helperLabel = !p.needsMordant
        ? "Aucun (tanins directs)"
        : state.fiberType === "laine"
        ? `Crème de tartre : ~${Math.round(w * 0.05)} g (5 %)`
        : `Bain tanin préalable : ~${Math.round(w * 0.12)} g (12 %)`;
      const plantG = Math.round(w * p.plantRatio);
      const ironG = state.useIron ? Math.max(1, Math.round(w * 0.015)) : 0;
      const color = state.useIron ? p.colorIron : p.colorNoIron;
      const alerts = [p.note];
      let verdict = "ok";

      if (state.fiberType === "coton" && p.needsMordant) {
        alerts.push("Fibre cellulosique (coton/lin) : réalisez impérativement le bain de tanin (noix de galle ou feuilles de chêne) AVANT le bain d'alun KAl(SO₄)₂·12H₂O pour une tenue grand teint.");
      }
      if (state.fiberType === "laine" && state.useIron) {
        verdict = "warn";
        alerts.push(`Sulfate de fer FeSO₄ (${ironG} g maximum, soit ~1,5 %) : ne dépassez jamais 2 % sur laine, car le fer oxyde et rend la fibre sèche et cassante.`);
      }
      alerts.push(`Température maximale du bain de teinture : ${p.tempMaxC} °C (ne jamais faire bouillir la laine).`);

      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Mordant Alun KAl(SO₄)₂·12H₂O</span>
            <strong class="calc-kpi-val">${alumG > 0 ? `${alumG} g` : "0 g (direct)"}</strong>
            <small>${escapeHtml(helperLabel)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Plante tinctoriale sèche</span>
            <strong class="calc-kpi-val">~${plantG} g</strong>
            <small>${state.useIron ? `+ ${ironG} g FeSO₄ maximum en nuanceur` : "Sans nuanceur au fer"}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Teinte attendue</span>
            <strong class="calc-kpi-val">${escapeHtml(color)}</strong>
            <small>Bain maximal ${p.tempMaxC} °C pour ${w} g de fibre</small>
          </div>
        </div>
        <div class="lab-diagnosis ${verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }

    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Atelier Cordages & Laine validé" : "Valider mon atelier Cordages, Nœuds & Laine";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier Fibres, Nœuds &amp; Laine • Chapitre 28.3</p>
          <h3>Choisir le bon nœud, maîtriser la laine &amp; doser le mordançage</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-tabs" style="margin-bottom:0.85rem;">
        <button type="button" class="pill-btn is-active" data-tab="noeuds">1. Sélecteur de nœuds</button>
        <button type="button" class="pill-btn" data-tab="laine">2. Laine : filer ou feutrer</button>
        <button type="button" class="pill-btn" data-tab="teinture">3. Doseur teinture &amp; alun</button>
      </div>

      <div data-tab-body></div>
      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.tab;
        interactions += 1;
        renderControls();
        updateOutput();
      });
    });

    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-cordages-noeuds", {
          tab: state.tab,
          situation: state.situation,
          dyePlant: state.dyePlant,
          interactions,
        });
        updateOutput();
      }
    });

    renderControls();
    updateOutput();
  }

  init();
}
