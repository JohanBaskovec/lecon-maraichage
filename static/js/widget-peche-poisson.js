import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-peche-poisson"]');

if (host) {
  const MONTHS = [
    "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
    "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
  ];

  const WATERS = {
    cat1: "1ʳᵉ catégorie piscicole (eaux vives à salmonidés)",
    cat2: "2ᵉ catégorie piscicole (rivières de plaine, canaux, étangs ouverts)",
    close: "Eau close privée légale (sans aucune communication piscicole)",
  };

  const SPECIES = {
    truite: {
      label: "Truite fario (Salmo trutta)",
      zone: "Zone à truite / ombre (eaux fraîches < 18 °C, O₂ > 9 mg/L)",
      mesh: "23 cm (souvent 20 cm en altitude ou 25–30 cm en rivières riches — vérifier arrêté préfectoral)",
      gear: "Cuiller simple sans ardillon, mouche ou ver naturel (1 ligne maximum en 1ʳᵉ catégorie, zéro asticot/amorçage).",
      parasiteRisk: "Modéré à élevé (Diphyllobothrium en lacs/rivières).",
      pcbNote: "Faible en ruisseaux de tête de bassin propres.",
    },
    brochet: {
      label: "Brochet (Esox lucius)",
      zone: "Zones à barbeau et brème (herbiers calmes, bras morts, étangs)",
      mesh: "60 cm en 2ᵉ catégorie (souvent fenêtre de capture 60–80 cm et quota 2/jour — vérifier arrêté préfectoral)",
      gear: "Leurres à hameçons simples sans ardillon + bas de ligne FLUOROCARBONE ≥ 70/100ᵉ ou ACIER OBLIGATOIRE anti-coupe !",
      parasiteRisk: "ÉLEVÉ (hôte classique du ténia du poisson Dibothriocephalus latus).",
      pcbNote: "Grand prédateur : vérifier arrêtés préfectoraux PCB/mercure ; limiter chez femmes enceintes et jeunes enfants (ANSES).",
    },
    sandre: {
      label: "Sandre (Sander lucioperca)",
      zone: "Zone à brème (grands cours d'eau lents, lacs de barrage, fonds durs)",
      mesh: "50 cm en 2ᵉ catégorie (vérifier fermeture spécifique locale en avril–mai pour protéger la garde des nids !)",
      gear: "Leurres souples près du fond, hameçons simples, décrochage rapide (sensible à la décompression en grande profondeur).",
      parasiteRisk: "Modéré à élevé.",
      pcbNote: "Prédateur de fond : consulter les arrêtés PCB/PFAS sur les grands fleuves.",
    },
    perche: {
      label: "Perche commune (Perca fluviatilis)",
      zone: "Zones à barbeau et brème (bordures, pontons, bois noyés)",
      mesh: "Pas de maille nationale générale (éthique conseillée : conserver uniquement ≥ 20–25 cm).",
      gear: "Petite cuiller n° 1–2, mini-leurre souple ou ver au bouchon (hors période fermeture carnassiers pour les leurres en 2ᵉ catégorie).",
      parasiteRisk: "TRÈS ÉLEVÉ pour le ténia du poisson en consommation crue !",
      pcbNote: "Généralement faible chez les jeunes sujets hors secteurs pollués.",
    },
    blancs: {
      label: "Poissons blancs (Gardon, Tanche, Brème)",
      zone: "Zone à brème (eaux calmes, canaux, étangs, herbiers)",
      mesh: "Pas de maille nationale générale (prélever uniquement le nécessaire pour la table).",
      gear: "Canne au coup 4–5 m, nylon 12–14/100ᵉ, flotteur 1 g, hameçon n° 14–18 sans ardillon, maïs/ver/blé.",
      parasiteRisk: "Modéré (trématodes possibles : toujours bien cuire à cœur !).",
      pcbNote: "Brèmes/barbeaux benthiques âgés : vérifier les arrêtés PCB sur grands fleuves industrialisés ; retirer la peau si eau vaseuse.",
    },
    ecrevisse: {
      label: "Écrevisse américaine invasive — EEE (Louisiane, Signal, Américaine)",
      zone: "2ᵉ catégorie, fossés, étangs, rivières de plaine (NE JAMAIS confondre avec l'écrevisse indigène à pattes blanches protégée !)",
      mesh: "Aucune taille minimale, aucun quota maximal (espèce exotique envahissante à réguler !).",
      gear: "Jusqu'à 6 balances (Ø ≤ 30 cm, maille ≥ 10 mm) appâtées au poisson ou au foie. TRANSPORT VIVANT STRICTEMENT INTERDIT : châtrer sur place !",
      parasiteRisk: "Cuisson bouillante 4–5 min indispensable (jamais cru !).",
      pcbNote: "Vérifier la qualité d'eau locale (éviter fossés de drainage industriel/routier).",
    },
  };

  const PREPS = {
    cuit: "Cuisson complète à cœur (poêle, four, court-bouillon ≥ 65 °C)",
    cru: "Cru / Gravlax / Ceviche / Fumage à froid (< 60 °C)",
    bocal: "Conserve longue durée en bocal (rillettes, poisson à l'huile)",
  };

  const state = {
    water: "cat2",
    species: "brochet",
    month: 3, // Avril (0-indexed)
    prep: "cru",
  };

  let done = isExerciseCompletedLocal("atelier-peche-poisson");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-peche-poisson", {
        water: state.water,
        species: state.species,
        month: state.month,
        prep: state.prep,
      });
    }
  }

  function evaluate() {
    const sp = SPECIES[state.species];
    const m = state.month; // 0 = Jan .. 11 = Déc

    let openStatus = "OUVERT";
    let openTone = "ok";
    let openDetail = "";

    if (state.water === "close") {
      openStatus = "EAU CLOSE PRIVÉE";
      openTone = "ok";
      openDetail =
        "Sur une vraie eau close légale (totalement isolée de tout cours d'eau même en crue), la carte AAPPMA et les dates d'eau libre ne s'appliquent pas au propriétaire. Attention : l'interdiction de transporter vivantes des écrevisses invasives et les règles sanitaires restent obligatoires !";
    } else if (state.water === "cat1") {
      const cat1Open = m >= 2 && m <= 8; // Mars (2e samedi) à Septembre (3e dimanche)
      if (!cat1Open) {
        openStatus = "FERMÉ (1ʳᵉ CATÉGORIE)";
        openTone = "warn";
        openDetail =
          "La 1ʳᵉ catégorie piscicole est fermée de fin septembre à mi-mars pour protéger la reproduction hivernale des salmonidés (truite fario).";
      } else if (state.species === "truite" && (m === 6 || m === 7)) {
        openStatus = "OUVERT — VIGILANCE CANICULE";
        openTone = "warn";
        openDetail =
          "Ouvert réglementairement (2ᵉ samedi de mars → 3ᵉ dimanche de septembre, 1 ligne maximum, carte AAPPMA obligatoire). MAIS en juillet–août, mesurez la température : dès 19–20 °C ou étiage sévère, cessez la pêche de la truite (stress hypoxique mortel !).";
      } else if (state.species === "ecrevisse") {
        openStatus = "OUVERT (VÉRIFIER ARRÊTÉ)";
        openTone = "ok";
        openDetail =
          "En 1ʳᵉ catégorie, la pêche aux balances des écrevisses invasives suit les dates d'ouverture de la 1ʳᵉ catégorie (mars–septembre) et exige toujours le châtrage/mise à mort sur place (transport vivant interdit).";
      } else {
        openStatus = "OUVERT (1 LIGNE MAXIMUM)";
        openTone = "ok";
        openDetail =
          "Ouvert en 1ʳᵉ catégorie (2ᵉ samedi de mars → 3ᵉ dimanche de septembre) avec 1 seule ligne et carte AAPPMA. Vérifiez toujours les arrêtés préfectoraux locaux (dates exactes du samedi d'ouverture et parcours sans tuer / no-kill).";
      }
    } else {
      // 2e catégorie
      if (state.species === "truite") {
        if (m >= 2 && m <= 8) {
          openStatus = m === 6 || m === 7 ? "OUVERT — VIGILANCE CHALEUR" : "OUVERT (MARS → SEPTEMBRE)";
          openTone = m === 6 || m === 7 ? "warn" : "ok";
          openDetail =
            "Même en 2ᵉ catégorie, la truite suit les dates d'ouverture de la 1ʳᵉ catégorie (2ᵉ samedi de mars → 3ᵉ dimanche de septembre). Carte AAPPMA obligatoire.";
        } else {
          openStatus = "FERMÉ (TRUITE)";
          openTone = "warn";
          openDetail =
            "En 2ᵉ catégorie, la pêche de la truite ferme également de fin septembre à mi-mars pour protéger sa fraie : toute prise accidentelle doit être relâchée immédiatement !";
        }
      } else if (state.species === "brochet" || state.species === "sandre") {
        // Fermeture fin janv (m=0 fin) -> fin avril (m=3 fin) : Fév (1), Mar (2), Avr (3) fermés (en pratique dernier dim janv -> dernier sam avr)
        if (m === 1 || m === 2 || m === 3) {
          openStatus = "FERMÉ (FRAIE CARNASSIERS)";
          openTone = "warn";
          openDetail =
            "Période nationale de fermeture du brochet (du dernier dimanche de janvier au dernier samedi d'avril) pour protéger la fraie ! Les techniques aux leurres, vifs, cuillers et poissons morts sont interdites en 2ᵉ catégorie durant cette fenêtre (et certains départements prolongent pour le sandre en mai).";
        } else {
          openStatus = "OUVERT (2ᵉ CATÉGORIE)";
          openTone = "ok";
          openDetail =
            "Ouvert en 2ᵉ catégorie (du dernier samedi d'avril au dernier dimanche de janvier, jusqu'à 4 lignes, carte AAPPMA obligatoire). Rappel : vente du poisson de loisir strictement interdite (art. L436-15 du Code de l'environnement).";
        }
      } else if (state.species === "perche") {
        if (m === 1 || m === 2 || m === 3) {
          openStatus = "OUVERT AU VER UNIQUEMENT";
          openTone = "warn";
          openDetail =
            "Pendant la fermeture du brochet (février–avril), la perche reste pêchable uniquement au ver de terre au flotteur : tous les leurres, cuillers et vifs sont interdits !";
        } else {
          openStatus = "OUVERT (2ᵉ CATÉGORIE)";
          openTone = "ok";
          openDetail = "Ouvert en 2ᵉ catégorie avec carte AAPPMA (jusqu'à 4 lignes). Préférez des sujets ≥ 20–25 cm.";
        }
      } else if (state.species === "ecrevisse") {
        openStatus = "OUVERT TOUTE L'ANNÉE (EEE)";
        openTone = "ok";
        openDetail =
          "Pêche écologique encouragée toute l'année en 2ᵉ catégorie (jusqu'à 6 balances, carte AAPPMA obligatoire). RÈGLE ABSOLUE : ne jamais les transporter vivantes — châtrer sur place avant de quitter la berge !";
      } else {
        openStatus = "OUVERT TOUTE L'ANNÉE";
        openTone = "ok";
        openDetail =
          "La pêche des poissons blancs (gardon, tanche, brème) au coup est ouverte toute l'année en 2ᵉ catégorie (carte AAPPMA obligatoire, jusqu'à 4 lignes, hameçons sans ardillon recommandés).";
      }
    }

    // Sécurité culinaire & conservation
    let safetyTone = "ok";
    let safetyTitle = "Cuisson complète à cœur (≥ 63–65 °C) : verrou parasitaire validé";
    let safetyMsg =
      "Videz dès le retour sans percer le fiel (poche verte collée au foie), grattez les reins sous l'arête dorsale, maintenez à 0–2 °C (< 48 h) et cuisez à cœur jusqu'à ce que la chair soit opaque. " +
      sp.pcbNote;

    if (state.prep === "cru") {
      safetyTone = "warn";
      if (state.species === "ecrevisse") {
        safetyTitle = "🚨 INTERDIT CRU ! Cuisson bouillante obligatoire pour les écrevisses";
        safetyMsg =
          "Les écrevisses d'eau douce ne se consomment JAMAIS crues (risque parasitaire et bactérien grave) : châtrez sur place, rincez et plongez 4 à 5 minutes dans un court-bouillon à gros bouillons.";
      } else {
        safetyTitle = "⚠ CONGÉLATION OBLIGATOIRE À −20 °C (≥ 24 h à cœur en pro / ≥ 7 jours en congélateur domestique 4 étoiles)";
        safetyMsg = `Risque parasitaire (${sp.parasiteRisk}) : le citron, le sel du gravlax et le fumage à froid (< 60 °C) NE TUENT PAS les larves de ténia du poisson (Dibothriocephalus latus). La congélation assainissante (≥ 24 h à −20 °C à cœur en congélateur professionnel, ou au moins 7 jours en congélateur domestique 4 étoiles selon l'ANSES) est strictement obligatoire avant toute consommation crue ! ${sp.pcbNote}`;
      }
    } else if (state.prep === "bocal") {
      safetyTone = "warn";
      safetyTitle = "⚠ AUTOCLAVE OBLIGATOIRE (≥ 115–121 °C) — JAMAIS AU SIMPLE BAIN-MARIE !";
      safetyMsg =
        "Le poisson a un pH peu acide (6,2–6,6 ≥ 4,6) : les spores de Clostridium botulinum survivent à 100 °C. Pour des bocaux de rillettes ou filets longue conservation à température ambiante, seule la stérilisation sous pression à l'autoclave selon barème validé est sûre (sinon, consommez frais sous 48 h à +4 °C ou congelez).";
    }

    const ikejime =
      state.species === "ecrevisse"
        ? "Châtrage sur place obligatoire (pincer et tourner la nageoire caudale centrale pour extraire l'intestin amer et tuer instantanément l'écrevisse avant le transport en glacière)."
        : "1. Assommage net juste derrière les yeux → 2. Saignée immédiate par section des arcs branchiaux dans l'eau froide (2–3 min) → 3. Mise immédiate sur glace (0 à +2 °C) en glacière.";

    return { sp, openStatus, openTone, openDetail, safetyTone, safetyTitle, safetyMsg, ikejime };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Guide pêche & sécurité";
    }

    const r = evaluate();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Statut en ${escapeHtml(MONTHS[state.month])}</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;color:${r.openTone === "warn" ? "#b45309" : "var(--forest-deep)"};">${escapeHtml(r.openStatus)}</strong>
            <small>Toujours confirmer via l'arrêté préfectoral</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Maille légale indicative</span>
            <strong class="calc-kpi-val" style="font-size:1rem;">${escapeHtml(r.sp.mesh.split("(")[0].trim())}</strong>
            <small>${escapeHtml(r.sp.mesh)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Zone piscicole de Huet</span>
            <strong class="calc-kpi-val" style="font-size:0.98rem;">${escapeHtml(r.sp.zone.split("(")[0].trim())}</strong>
            <small>${escapeHtml(r.sp.zone)}</small>
          </div>
        </div>

        <div class="lab-diagnosis ${r.openTone === "ok" ? "is-ok" : "is-warn"}" style="margin-top:0.8rem;" aria-live="polite">
          <p style="margin:0 0 0.45rem;"><strong>Cadre légal &amp; ouverture :</strong> ${escapeHtml(r.openDetail)}</p>
          <p style="margin:0 0 0.45rem;"><strong>Matériel sélectif recommandé :</strong> ${escapeHtml(r.sp.gear)}</p>
          <p style="margin:0;"><strong>Protocole d'abattage éthique (ikejime / berge) :</strong> ${escapeHtml(r.ikejime)}</p>
        </div>

        <div class="lab-diagnosis ${r.safetyTone === "ok" ? "is-ok" : "is-warn"}" style="margin-top:0.75rem;" aria-live="polite">
          <p style="margin:0 0 0.35rem;"><strong>${escapeHtml(r.safetyTitle)}</strong></p>
          <p style="margin:0;">${escapeHtml(r.safetyMsg)}</p>
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Pêche durable &amp; sécurité alimentaire • Chapitre 25.12</p>
        <h3>Guide réglementaire de pêche en eau douce &amp; protocole ikejime / sanitaire</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Catégorie du plan d'eau / rivière</span>
        <select class="season-select" data-s="water">
          ${Object.entries(WATERS)
            .map(([k, v]) => `<option value="${k}" ${state.water === k ? "selected" : ""}>${escapeHtml(v)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Espèce ciblée</span>
        <select class="season-select" data-s="species">
          ${Object.entries(SPECIES)
            .map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Mois de la sortie</span>
        <select class="season-select" data-s="month">
          ${MONTHS.map((m, idx) => `<option value="${idx}" ${state.month === idx ? "selected" : ""}>${escapeHtml(m)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Mode de préparation / conservation envisagé</span>
        <select class="season-select" data-s="prep">
          ${Object.entries(PREPS)
            .map(([k, v]) => `<option value="${k}" ${state.prep === k ? "selected" : ""}>${escapeHtml(v)}</option>`)
            .join("")}
        </select>
      </label>
    </div>

    <div data-output style="margin-top:0.85rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      const k = sel.dataset.s;
      state[k] = k === "month" ? Number(sel.value) : sel.value;
      markInteracted();
      update();
    });
  });

  update();
}
