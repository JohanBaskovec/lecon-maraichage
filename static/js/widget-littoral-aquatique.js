import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-littoral-aquatique"]');

if (host) {
  const EXPOSURES = {
    front_mer: {
      label: "Front de mer direct (< 500 m, tempêtes & forts embruns NaCl)",
      hedge1: "Argousier (fixateur N₂), Elaeagnus × ebbingei (fixateur N₂), Tamaris, Atriplex halimus + ganivelle châtaignier 3 ans.",
      hedge2: "Pin maritime, Chêne vert ou Cyprès de Lambert en retrait (3–5 m).",
      crops: "Chou marin (Crambe maritima), Criste marine (plants pépinière), Betterave maritime, Arroche, Asperge, Artichaut (en zone calme).",
      avoid: "Évitez en zone exposée : haricots, fraisiers, carottes, laitues tendres (à garder strictement dans le cœur abrité ou sous tunnel !).",
      mulch: "Paillis LOURD obligatoire (broyat de bois humide, goémon dessalé sous 2–3 pluies, galets) ; jamais de paille sèche non lestée.",
    },
    proche_cote: {
      label: "Bande côtière (500 m à 3 km, vent régulier & embruns de tempête)",
      hedge1: "Elaeagnus × ebbingei, Argousier, Pittosporum tobira (zones douces), Romarin, Figuier.",
      hedge2: "Amélanchier, Arbousier, Chêne vert ou haie fruitière rustique.",
      crops: "Asperge, Artichaut, Oignon de Roscoff, Choux (kale, brocoli, cabus), Bette, Fenouil, Pommes de terre primeurs, Vigne PIWI.",
      avoid: "Tuteurez bas les tomates et maïs ; rincez le feuillage des cultures tendres à l'eau douce au lendemain d'une tempête sèche.",
      mulch: "Compost mûr annuel (3–5 cm) + goémon d'épave dessalé + BRF pour doper la rétention en eau du sable.",
    },
    arriere_littoral: {
      label: "Arrière-littoral abrité (3–10 km, sol sableux doux mais venté)",
      hedge1: "Haie champêtre semi-perméable (40–50 % porosité) mêlant noisetier, éléagnus, sureau et argousier.",
      hedge2: "Verger haute tige abrité (figuier, kaki, feijoa, poirier).",
      crops: "Quasi tout le potager 4 saisons avec primeurs précoces ! Priorité à l'humus sur sol sableux lessivé.",
      avoid: "Ne laissez jamais le sable nu sous le vent (érosion éolienne et volatilisation de l'humidité).",
      mulch: "Compost + engrais verts d'hiver (seigle/vesce) + paillis organique épais.",
    },
  };

  const WATER_SITES = {
    source_propre: {
      label: "Source captée propre / forage / eau réseau (0 pâture ruminants en amont)",
      cressonSafe: true,
      cressonMsg: "✓ EXCELLENT pour une cressonnière gravitaire (lame d'eau courante fraîche 10–14 °C, 5–15 cm sur terreau argileux + gravier). Risque douve nul si bassin clos anti-limnées !",
      plants: "Cresson de fontaine (cru sûr !), Raifort & Capucine sur berge drainée (+10 cm), Menthe aquatique (0 cm), Sagittaire (−15 cm).",
      azolla: "Installez l'Azolla UNIQUEMENT dans un bac satellite 100 % clos sans trop-plein vers le ruisseau !",
    },
    bac_solaire: {
      label: "Bac / bassin artificiel clos avec micro-pompe solaire (eau de pluie filtrée)",
      cressonSafe: true,
      cressonMsg: "✓ TRÈS SÛR anti-douve ! Cascade de 2 bacs en circuit fermé oxygéné (renouveler 1/3 d'eau propre/semaine et garder à mi-ombre l'été pour rester < 18 °C).",
      plants: "Cresson de fontaine, Sagittaire en panier (−20 cm), Macre/Châtaigne d'eau Trapa natans (plant pépinière, −40 cm), Azolla en bac dédié.",
      azolla: "Configuration IDÉALE pour l'Azolla : zéro fuite possible vers le milieu naturel ! Récoltez 30 %/semaine pour compost ou canards/poules.",
    },
    ruisseau_prairie: {
      label: "Ruisseau ou fossé traversant des prairies / pâtures à ruminants",
      cressonSafe: false,
      cressonMsg: "⛔ DANGER DOUVE DU FOIE (Fasciola hepatica) ! NE MANGEZ JAMAIS DE CRESSON CRU issu de cette eau (le vinaigre ne tue pas les métacercaires !). Cuisson > 65 °C obligatoire ou bassin isolé sur eau propre.",
      plants: "Privilégiez uniquement des espèces CUITES (tubercules de sagittaire bouillis, pousses cuites) ou hors eau sur berge haute (raifort, consoude, osier).",
      azolla: "⛔ INTERDIT d'introduire Azolla filiculoides dans un ruisseau ou fossé connecté (espèce potentiellement invasive provoquant l'anoxie !).",
    },
    mare_close: {
      label: "Mare naturelle close stagnante (eau calme, réchauffée l'été)",
      cressonSafe: false,
      cressonMsg: "⚠ Eau trop calme et trop chaude l'été pour le cresson de fontaine (qui jaunit sans courant frais) ; et vigilance limnées si faune sauvage (chevreuils).",
      plants: "Berge haute : Raifort, Capucine, Menthe aquatique. Eau −20 à −70 cm : Sagittaire (tubercules cuits), Macre Trapa natans (cuite 20 min), Lotus rustique (si > 50 cm hors gel).",
      azolla: "Possible uniquement si la mare n'a AUCUN trop-plein relié au réseau hydrographique, et récolte hebdomadaire stricte pour ne pas étouffer la faune de la mare.",
    },
  };

  const state = {
    tab: "littoral",
    exposure: "front_mer",
    hedgeH: 2.5,
    waterSite: "bac_solaire",
    azollaM2: 4,
  };

  let done = isExerciseCompletedLocal("atelier-littoral-aquatique");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-littoral-aquatique", {
        exposure: state.exposure,
        hedgeH: state.hedgeH,
        waterSite: state.waterSite,
        azollaM2: state.azollaM2,
      });
    }
  }

  function renderLittoralResults() {
    const e = EXPOSURES[state.exposure];
    const protMin = Math.round(state.hedgeH * 10);
    const protMax = Math.round(state.hedgeH * 15);
    const wallProt = Math.round(state.hedgeH * 4);

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Zone calmée (haie 40–50 % poreuse)</span>
          <strong class="calc-kpi-val">${protMin}–${protMax} m</strong>
          <small>10 à 15× la hauteur sans turbulence !</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Comparatif mur plein même hauteur</span>
          <strong class="calc-kpi-val">≈ ${wallProt} m</strong>
          <small>Puis tourbillons rabattants destructeurs</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Dessalage du goémon d'épave</span>
          <strong class="calc-kpi-val">2–3 pluies</strong>
          <small>Hors réserves naturelles · laisse respectée</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>1ʳᵉ ligne « filtre marin » :</strong> ${escapeHtml(e.hedge1)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>2ᵉ ligne en retrait :</strong> ${escapeHtml(e.hedge2)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Cultures championnes conseillées :</strong> ${escapeHtml(e.crops)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Paillage &amp; sol sableux :</strong> ${escapeHtml(e.mulch)}</p>
        <p style="margin:0;"><strong>Vigilance :</strong> ${escapeHtml(e.avoid)}</p>
      </div>
    `;
  }

  function renderAquatiqueResults() {
    const w = WATER_SITES[state.waterSite];
    // Azolla conservative harvest in warm season (May-Sept ~20 weeks): ~0.8 to 1.4 kg fresh / m² / week
    const weeklyFreshMin = +(state.azollaM2 * 0.8).toFixed(1);
    const weeklyFreshMax = +(state.azollaM2 * 1.4).toFixed(1);
    const hensFed = Math.max(1, Math.round(state.azollaM2 * 3));

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Sécurité cresson CRU (anti-douve)</span>
          <strong class="calc-kpi-val ${w.cressonSafe ? "" : "is-danger"}">${w.cressonSafe ? "SÛR ✓" : "INTERDIT CRU ⛔"}</strong>
          <small>${w.cressonSafe ? "Eau protégée des ruminants" : "Risque Fasciola hepatica / eau chaude"}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Récolte d'Azolla (mai–septembre, 20–28 °C)</span>
          <strong class="calc-kpi-val">${weeklyFreshMin.toFixed(1).replace(".", ",")}–${weeklyFreshMax.toFixed(1).replace(".", ",")} kg/semaine</strong>
          <small>Biomasse fraîche (C/N ≈ 10–12 · 20–30 % de protéines sur MS)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Complément volailles estimé</span>
          <strong class="calc-kpi-val">≈ ${hensFed} canards/poules</strong>
          <small>En complément vert (15–20 % de la ration)</small>
        </div>
      </div>

      <div class="lab-diagnosis ${w.cressonSafe ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Diagnostic cressonnière :</strong> ${escapeHtml(w.cressonMsg)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Palette de berges &amp; d'eau adaptée :</strong> ${escapeHtml(w.plants)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Gestion responsable de l'Azolla :</strong> ${escapeHtml(w.azolla)}</p>
        <p style="margin:0;"><strong>Sécurité botanique :</strong> ne cueillez jamais d'Apiacée aquatique sauvage (risque mortel d'<em>Oenanthe crocata</em>) ni d'espèces protégées (<em>Trapa natans</em>, <em>Crithmum</em> sauvages).</p>
      </div>
    `;
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur interactif";
    }
    const hedgeVal = host.querySelector("[data-v-hedge]");
    if (hedgeVal) hedgeVal.textContent = `${state.hedgeH.toFixed(1).replace(".", ",")} m`;
    const azollaVal = host.querySelector("[data-v-azolla]");
    if (azollaVal) azollaVal.textContent = `${state.azollaM2} m²`;
    const out = host.querySelector("[data-results]");
    if (out) {
      out.innerHTML = state.tab === "littoral" ? renderLittoralResults() : renderAquatiqueResults();
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
    const controls = host.querySelector("[data-controls]");
    if (!controls) return;

    if (state.tab === "littoral") {
      controls.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Exposition aux embruns &amp; vents marins</span>
            <select class="season-select" data-s="exposure">
              ${Object.entries(EXPOSURES)
                .map(([k, v]) => `<option value="${k}" ${state.exposure === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Hauteur adulte de votre haie perméable : <strong data-v-hedge>${state.hedgeH.toFixed(1).replace(".", ",")} m</strong></span>
            <input type="range" min="1.5" max="6" step="0.5" value="${state.hedgeH}" data-r="hedgeH" />
          </label>
        </div>
      `;
    } else {
      controls.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Type de point d'eau disponible</span>
            <select class="season-select" data-s="waterSite">
              ${Object.entries(WATER_SITES)
                .map(([k, v]) => `<option value="${k}" ${state.waterSite === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Surface du bassin clos d'Azolla : <strong data-v-azolla>${state.azollaM2} m²</strong></span>
            <input type="range" min="1" max="20" step="1" value="${state.azollaM2}" data-r="azollaM2" />
          </label>
        </div>
      `;
    }

    controls.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        markInteracted();
        updateResults();
      });
    });

    controls.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        markInteracted();
        updateResults();
      });
    });

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Milieux spécialisés • Chapitre 14.4</p>
        <h3>Planificateur Potager Littoral &amp; Bassin comestible sécurisé</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.95rem;">
      <button type="button" class="pill-btn is-active" data-tab="littoral">1. Potager littoral &amp; haie anti-embruns</button>
      <button type="button" class="pill-btn" data-tab="aquatique">2. Cressonnière, berges &amp; Azolla</button>
    </div>

    <div data-controls></div>
    <div data-results></div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      markInteracted();
      renderControls();
    });
  });

  renderControls();
}
