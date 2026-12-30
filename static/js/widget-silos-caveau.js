import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-silos-caveau"]');

if (host) {
  const CROPS = {
    carottes: {
      name: "Carottes de garde",
      zoneLabel: "Zone 1 — Froid humide",
      tRange: "1–4 °C",
      hrRange: "90–95 % HR",
      light: "Obscurité ou pénombre",
      curing: "Pas de curing chaud ! Ne jamais laver (brossage doux à sec), tordre/couper les fanes à 1–2 cm, ressuyer 2–4 h à l'ombre puis mise au froid humide immédiate.",
      outdoor: "Caisse de sable légèrement humide (sans contact entre racines), silo-tambour inox enterré ou silo plein champ.",
      durationIdeal: "5–7 mois",
      tMin: 0,
      tMax: 5,
      hrMin: 85,
      hrMax: 98,
      ethyleneEmitter: false,
      ethyleneSensitivity: "amertume",
      chillingUnder10: false,
      sweeteningUnder4: false,
      darkRequired: false,
    },
    betteraves_panais: {
      name: "Betteraves, panais, radis noirs & céleris-raves",
      zoneLabel: "Zone 1 — Froid humide",
      tRange: "1–4 °C",
      hrRange: "90–95 % HR",
      light: "Obscurité ou pénombre",
      curing: "Pas de curing chaud ! Jamais lavées, fanes coupées à 1–2 cm (sans entailler le collet de la betterave qui « saigne »), mise au froid humide rapide.",
      outdoor: "Caisse de sable légèrement humide (sans contact), silo-tambour inox enterré ou silo paille-terre.",
      durationIdeal: "4–7 mois",
      tMin: 0,
      tMax: 5,
      hrMin: 85,
      hrMax: 98,
      ethyleneEmitter: false,
      ethyleneSensitivity: "amertume_legere",
      chillingUnder10: false,
      sweeteningUnder4: false,
      darkRequired: false,
    },
    pommes_de_terre: {
      name: "Pommes de terre de garde",
      zoneLabel: "Zone 2 — Frais modéré & obscurité totale",
      tRange: "5–8 °C",
      hrRange: "85–90 % HR",
      light: "OBSCURITÉ TOTALE obligatoire (anti-solanine !)",
      curing: "12–16 °C · 85–90 % HR · 10–14 jours dans l'obscurité totale et bien aéré (épaississement et subérisation de la peau, jamais lavées).",
      outdoor: "Silo de plein champ (20 cm paille + cheminée tressée + 20 cm terre + fossé) ou silo-tambour inox enterré sombre.",
      durationIdeal: "5–8 mois",
      tMin: 4.5,
      tMax: 9,
      hrMin: 80,
      hrMax: 92,
      ethyleneEmitter: false,
      ethyleneSensitivity: "germination",
      chillingUnder10: false,
      sweeteningUnder4: true,
      darkRequired: true,
    },
    courges: {
      name: "Courges d'hiver (Potimarron, Butternut, Musquée)",
      zoneLabel: "Zone 3 — Tempéré sec",
      tRange: "12–15 °C",
      hrRange: "50–70 % HR",
      light: "Aéré, hors soleil direct",
      curing: "24–28 °C · air sec (50–70 % HR) · 10–14 jours avant stockage (pédoncule liégeux coupé à 3–5 cm, jamais porté par la queue).",
      outdoor: "IMPOSSIBLE en silo froid ou cave humide ! Stockage impératif à l'intérieur au sec tempéré (cellier, placard, chambre fraîche hors gel).",
      durationIdeal: "4–9 mois",
      tMin: 10,
      tMax: 16,
      hrMin: 45,
      hrMax: 72,
      ethyleneEmitter: false,
      ethyleneSensitivity: "jaunissement_legere",
      chillingUnder10: true,
      sweeteningUnder4: false,
      darkRequired: false,
    },
    patates_douces: {
      name: "Patates douces",
      zoneLabel: "Zone 3 — Tempéré modérément humide",
      tRange: "13–15 °C",
      hrRange: "75–85 % HR (sans condensation)",
      light: "Pénombre aérée",
      curing: "28–30 °C · 85 % HR · 7 jours dès la récolte (sans jamais laver !), sous mini-tente humide près d'un poêle ou en serre chaude.",
      outdoor: "IMPOSSIBLE dehors ni en cave froide ! Stockage exclusivement en local tempéré (13–15 °C, ex. cellier frais non chauffé).",
      durationIdeal: "5–8 mois",
      tMin: 12,
      tMax: 16,
      hrMin: 60,
      hrMax: 85,
      ethyleneEmitter: false,
      ethyleneSensitivity: "gout_dur",
      chillingThreshold: 12,
      sweeteningUnder4: false,
      darkRequired: false,
    },
    oignons_echalotes: {
      name: "Oignons de garde & échalotes",
      zoneLabel: "Froid sec (0–4 °C optimal ; 3–5 mois en cellier tempéré)",
      tRange: "0–4 °C (ou 10–14 °C courte garde)",
      hrRange: "55–65 % HR (impérativement SEC)",
      light: "Obscurité ou pénombre très aérée",
      curing: "20–28 °C · sec (< 60 % HR) très ventilé · 10–15 jours (jusqu'à 21 j gros oignons) à l'ombre jusqu'à collet fin comme du papier.",
      outdoor: "Jamais enterrés ! En tresses, filets ou claies ajourées sous grenier/appentis sec hors gel (ou cellier sec).",
      durationIdeal: "6–9 mois",
      tMin: 0,
      tMax: 5,
      hrMin: 45,
      hrMax: 70,
      ethyleneEmitter: false,
      ethyleneSensitivity: false,
      chillingThreshold: null,
      sweeteningUnder4: false,
      darkRequired: false,
    },
    ail: {
      name: "Ail sec de garde",
      zoneLabel: "Zone 3 — Tempéré sec",
      tRange: "12–16 °C",
      hrRange: "50–65 % HR (impérativement SEC)",
      light: "Sec, ombragé et très aéré",
      curing: "20–28 °C · sec et très ventilé à l'ombre · 10–15 jours jusqu'à tuniques externes papyracées et tige sèche.",
      outdoor: "Jamais enterré ni en cave humide ! Suspendu en tresses ou claies dans un cellier/grenier sec ventilé.",
      durationIdeal: "6–10 mois",
      tMin: 10,
      tMax: 18,
      hrMin: 40,
      hrMax: 68,
      ethyleneEmitter: false,
      ethyleneSensitivity: false,
      chillingThreshold: null,
      sweeteningUnder4: false,
      darkRequired: false,
    },
    pommes_poires: {
      name: "Pommes & poires de garde",
      zoneLabel: "Zone 1 SÉPARÉE — Fruitier froid humide",
      tRange: "1–4 °C (poires 0–2 °C)",
      hrRange: "85–90 % HR",
      light: "Obscurité / pénombre",
      curing: "Pas de curing chaud : cueillette délicate sans choc avec pédoncule intact, tri rigoureux, refroidissement nocturne rapide sur claies à un seul niveau (sans contact).",
      outdoor: "Ne se mettent pas en silo de terre : prévoir un fruitier frais dédié ou garage/appentis isolé hors gel séparé des légumes.",
      durationIdeal: "4–7 mois",
      tMin: 0,
      tMax: 5,
      hrMin: 82,
      hrMax: 95,
      ethyleneEmitter: true,
      ethyleneSensitivity: false,
      chillingThreshold: null,
      sweeteningUnder4: false,
      darkRequired: false,
    },
    choux: {
      name: "Choux pommés d'hiver",
      zoneLabel: "Zone 1 — Froid humide",
      tRange: "1–4 °C",
      hrRange: "90–95 % HR",
      light: "Obscurité / pénombre",
      curing: "Pas de curing chaud : retirer les feuilles abîmées en gardant 2–3 feuilles enveloppantes saines et le trognon.",
      outdoor: "Mise en jauge inclinée à 45° ou tête en bas (racines en l'air sous 20–30 cm de paille/feuilles par grand gel).",
      durationIdeal: "3–5 mois",
      tMin: 0,
      tMax: 5,
      hrMin: 85,
      hrMax: 98,
      ethyleneEmitter: false,
      ethyleneSensitivity: "jaunissement",
      chillingThreshold: null,
      sweeteningUnder4: false,
      darkRequired: false,
    },
    poireaux: {
      name: "Poireaux d'hiver",
      zoneLabel: "Zone 1 — Froid humide / Jauge",
      tRange: "0–3 °C",
      hrRange: "90–95 % HR",
      light: "Extérieur en jauge ou pénombre humide",
      curing: "Pas de curing : arracher avec racines intactes, raccourcir le feuillage d'un tiers sans laver.",
      outdoor: "Mise en jauge inclinée à 45° en tranchée drainante (25–30 cm) + 20–30 cm de feuilles/paille par gel < −5 °C.",
      durationIdeal: "3–5 mois",
      tMin: -2,
      tMax: 4,
      hrMin: 88,
      hrMax: 98,
      ethyleneEmitter: false,
      ethyleneSensitivity: "jaunissement",
      chillingThreshold: null,
      sweeteningUnder4: false,
      darkRequired: false,
    },
  };

  const ROOMS = {
    cave_humide: {
      label: "Caveau enterré / cave humide (2–4 °C · 85–95 % HR)",
      t: 3,
      hr: 90,
      sharedAir: true,
    },
    cave_fraiche: {
      label: "Cave fraîche sombre (5–8 °C · 82–88 % HR)",
      t: 6.5,
      hr: 85,
      sharedAir: true,
    },
    cellier_sec: {
      label: "Cellier / pièce tempérée sèche (12–15 °C · 55–65 % HR)",
      t: 13.5,
      hr: 60,
      sharedAir: true,
    },
    jardin_sans_cave: {
      label: "Jardin extérieur sans cave (silo, tambour inox, jauge, sable)",
      t: 4,
      hr: 90,
      sharedAir: false,
    },
  };

  const state = {
    crop1: "pommes_poires",
    crop2: "carottes",
    room: "cave_humide",
  };

  const PRESETS = {
    ethylene: { crop1: "pommes_poires", crop2: "carottes", room: "cave_humide" },
    chilling: { crop1: "courges", crop2: "patates_douces", room: "cave_humide" },
    duo_cave: { crop1: "carottes", crop2: "betteraves_panais", room: "cave_humide" },
    sans_cave: { crop1: "poireaux", crop2: "pommes_de_terre", room: "jardin_sans_cave" },
  };

  let done = isExerciseCompletedLocal("atelier-silos-caveau");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-silos-caveau", {
        crop1: state.crop1,
        crop2: state.crop2,
        room: state.room,
      });
    }
  }

  function evaluateCropInRoom(cropKey, roomKey) {
    const c = CROPS[cropKey];
    const rm = ROOMS[roomKey];
    const issues = [];
    let status = "ok"; // ok | warn | bad
    let duration = c.durationIdeal;
    const chillLimit = c.chillingThreshold ?? (c.chillingUnder10 ? 10 : null);

    if (roomKey === "jardin_sans_cave") {
      if (chillLimit !== null) {
        status = "bad";
        duration = "2–4 semaines (CHILLING INJURY / gel !)";
        issues.push(
          `⛔ ${c.name} : impossible en silo ou jardin froid (< ${chillLimit} °C → chilling injury et pourriture rapide). Gardez-les impérativement en intérieur tempéré (12–15 °C) !`
        );
      } else if (cropKey === "oignons_echalotes" || cropKey === "ail") {
        status = "warn";
        duration = "1–2 mois si humide (risque pourriture du collet)";
        issues.push(
          `⚠ ${c.name} : ne s'enterrent jamais ! Suspendez-les en tresses ou claies sous un appentis/grenier sec très aéré et hors gel (< 65 % HR).`
        );
      } else if (cropKey === "pommes_poires") {
        status = "warn";
        duration = "2–3 mois hors fruitier dédié";
        issues.push(
          `⚠ ${c.name} : ne tolèrent pas le silo de terre. Prévoyez un petit appentis isolé hors gel sur claies, séparé des légumes.`
        );
      } else {
        duration = c.durationIdeal + " (selon dispositif 0 W bien drainé)";
      }
      return { status, duration, issues };
    }

    // Locaux intérieurs
    if (chillLimit !== null && rm.t < chillLimit) {
      status = "bad";
      duration = "2–5 semaines (CHILLING INJURY !)";
      issues.push(
        `⛔ CHILLING INJURY sur ${c.name} : sous ${chillLimit} °C (ici ~${rm.t} °C), les membranes cellulaires se détruisent → taches déprimées, pourriture rapide et cœur dur à la cuisson (patate douce). Déplacez impérativement en Zone 3 (12–15 °C) !`
      );
    }

    if (c.sweeteningUnder4 && rm.t < 4.5) {
      if (status !== "bad") status = "warn";
      duration = "4–6 mois (sucrage au froid)";
      issues.push(
        `⚠ Sucrage au froid sur ${c.name} : sous 4–5 °C (ici ~${rm.t} °C), l'amidon se convertit en sucres réducteurs (goût douceâtre et brunissement à la cuisson). Préférez la Zone 2 (5–8 °C) dans l'obscurité absolue.`
      );
    }

    if (rm.hr > c.hrMax + 5) {
      status = "bad";
      duration = "3–8 semaines (moisissures / pourriture !)";
      issues.push(
        `⛔ Hygrométrie trop élevée pour ${c.name} : ce local (~${rm.hr} % HR) dépasse largement leur limite sèche (${c.hrRange}) → développement rapide de Botrytis et moisissures du collet !`
      );
    } else if (rm.hr < c.hrMin - 10) {
      if (status === "ok") status = "warn";
      if (rm.t > c.tMax + 4) {
        status = "bad";
        duration = "2–4 semaines (flétrissement & germination !)";
      } else {
        duration = "1–2 mois sans caisse de sable humide";
      }
      const altAdvice =
        cropKey === "pommes_de_terre"
          ? `Placez-les en ${c.zoneLabel} (${c.tRange}) à l'obscurité totale.`
          : `Placez-les en ${c.zoneLabel} (${c.tRange}) ou en caisse de sable légèrement humide.`;
      issues.push(
        `⚠ Air trop sec${rm.t > c.tMax + 4 ? " et trop chaud" : ""} pour ${c.name} (~${rm.t} °C / ${rm.hr} % HR vs idéal ${c.tRange} · ${c.hrRange}) : flétrissement rapide${cropKey === "pommes_de_terre" ? " et germination" : ""}. ${altAdvice}`
      );
    } else if (rm.t > c.tMax + 3 && chillLimit === null) {
      if (status === "ok") status = "warn";
      if (cropKey === "oignons_echalotes") {
        duration = "3–5 mois (germination plus rapide au tempéré)";
        issues.push(
          `⚠ Compromis tempéré pour ${c.name} (~${rm.t} °C) : la garde au sec fonctionne sur 3–5 mois, mais la germination repart plus vite qu'au froid sec (0–4 °C / 65 % HR, où ils tiennent 6–9 mois — Ch. 10.3).`
        );
      } else {
        duration = "1–3 mois (respiration accélérée)";
        issues.push(
          `⚠ Température trop élevée pour ${c.name} (~${rm.t} °C vs idéal ${c.tRange}) : la loi Q₁₀ accélère respiration, perte d'eau et germination.`
        );
      }
    }

    return { status, duration, issues };
  }

  function evaluatePair(k1, k2, roomKey, e1Status, e2Status) {
    const rm = ROOMS[roomKey];
    const alerts = [];
    let hasCritical = false;

    if (!k2 || k2 === "aucune" || k1 === k2) {
      return { alerts, hasCritical };
    }

    const c1 = CROPS[k1];
    const c2 = CROPS[k2];

    // 1. Conflit Éthylène C₂H₄ dans un local à air partagé
    if (rm.sharedAir && (c1.ethyleneEmitter || c2.ethyleneEmitter)) {
      const target = c1.ethyleneEmitter ? c2 : c1;
      const emitter = c1.ethyleneEmitter ? c1 : c2;
      if (target.ethyleneSensitivity === "amertume" || target.ethyleneSensitivity === "amertume_legere") {
        hasCritical = true;
        alerts.push(
          `⛔ CONFLIT ÉTHYLÈNE (C₂H₄) MAJEUR : ${emitter.name} dégagent de l'éthylène dans cet air partagé, ce qui déclenche la synthèse d'isocoumarine dans ${target.name} → goût intensément AMER et savonneux ! Séparation physique étanche à l'air OBLIGATOIRE.`
        );
      } else if (target.ethyleneSensitivity === "germination") {
        hasCritical = true;
        alerts.push(
          `⛔ CONFLIT ÉTHYLÈNE (C₂H₄) : ${emitter.name} émettent de l'éthylène qui perturbe la dormance de ${target.name}, accélère leur respiration et stimule leur germination en cave domestique ! Séparez impérativement le fruitier des pommes de terre.`
        );
      } else if (target.ethyleneSensitivity === "jaunissement") {
        hasCritical = true;
        alerts.push(
          `⛔ CONFLIT ÉTHYLÈNE (C₂H₄) : l'éthylène produit par ${emitter.name} fait jaunir rapidement ${target.name} et déclenche la chute des feuilles externes ! Stockez-les dans deux locaux séparés.`
        );
      } else if (target.ethyleneSensitivity === "gout_dur" || target.ethyleneSensitivity === "jaunissement_legere") {
        hasCritical = true;
        alerts.push(
          `⛔ CONFLIT ÉTHYLÈNE & ZONE : ${emitter.name} (éthylène + froid 1–4 °C) sont totalement incompatibles avec ${target.name} (tempéré 12–15 °C, sensibles à l'éthylène).`
        );
      }
    }

    // 2. Conflit de zones thermiques ou hygrométriques dans un même local intérieur
    if (rm.sharedAir) {
      const tempDisjoint = c1.tMax < c2.tMin || c2.tMax < c1.tMin;
      const hrDisjoint = c1.hrMax < c2.hrMin || c2.hrMax < c1.hrMin;
      if (tempDisjoint || hrDisjoint) {
        hasCritical = true;
        alerts.push(
          `⛔ INCOMPATIBILITÉ DE ZONES dans un local unique : ${c1.name} (${c1.tRange} · ${c1.hrRange}) et ${c2.name} (${c2.tRange} · ${c2.hrRange}) ne peuvent pas partager la même pièce sans sacrifier l'une des deux récoltes.`
        );
      }
    } else if (e1Status !== "bad" || e2Status !== "bad") {
      alerts.push(
        `✓ En extérieur sans cave, chaque dispositif (silo paille-terre, tambour inox, jauge 45°, caisse sable) forme un compartiment indépendant — zéro risque de contamination croisée par l'éthylène entre dispositifs séparés !`
      );
    }

    return { alerts, hasCritical };
  }

  function renderCropCard(titleTag, cropKey, roomKey, evalRes) {
    const c = CROPS[cropKey];
    const color =
      evalRes.status === "bad"
        ? "var(--terracotta)"
        : evalRes.status === "warn"
          ? "var(--ochre)"
          : "var(--forest-deep)";
    const statusTxt =
      evalRes.status === "bad" ? "⛔ Local inadapté" : evalRes.status === "warn" ? "⚠ Compromis risqué" : "✓ Local adapté";

    return `
      <div class="lab-subpanel" style="margin-top:0.75rem;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:0.5rem;flex-wrap:wrap;">
          <h4 style="margin:0;">${escapeHtml(titleTag)} : ${escapeHtml(c.name)}</h4>
          <strong style="font-size:0.86rem;color:${color};">${statusTxt}</strong>
        </div>
        <div class="calc-kpi-grid" style="margin-top:0.65rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Zone idéale (T °C · HR %)</span>
            <strong class="calc-kpi-val">${escapeHtml(c.tRange)}</strong>
            <small>${escapeHtml(c.hrRange)} · ${escapeHtml(c.zoneLabel)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Durée réaliste dans ce local</span>
            <strong class="calc-kpi-val" style="color:${color};">${escapeHtml(evalRes.duration)}</strong>
            <small>Optimal : ${escapeHtml(c.durationIdeal)} · ${escapeHtml(c.light)}</small>
          </div>
        </div>
        <p style="margin:0.6rem 0 0.35rem;font-size:0.88rem;"><strong>Protocole exact de curing :</strong> ${escapeHtml(c.curing)}</p>
        <p style="margin:0;font-size:0.88rem;"><strong>Alternative 0 W sans cave :</strong> ${escapeHtml(c.outdoor)}</p>
      </div>
    `;
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Détecteur 0 W";
    }

    const e1 = evaluateCropInRoom(state.crop1, state.room);
    const has2 = state.crop2 !== "aucune";
    const e2 = has2 ? evaluateCropInRoom(state.crop2, state.room) : null;
    const pair = evaluatePair(state.crop1, state.crop2, state.room, e1.status, e2 ? e2.status : null);

    const allIssues = [...pair.alerts, ...e1.issues, ...(e2 ? e2.issues : [])];
    const isCritical =
      pair.hasCritical || e1.status === "bad" || (e2 && e2.status === "bad");
    const isWarn =
      !isCritical && (e1.status === "warn" || (e2 && e2.status === "warn"));

    const diagCls = isCritical || isWarn ? "is-warn" : "is-ok";
    const diagTitle = isCritical
      ? "Incompatibilité critique détectée — séparez ou changez de local !"
      : isWarn
      ? "Stockage possible avec précautions spécifiques"
      : "Configuration 0 W parfaitement compatible et durable !";

    const needsDark =
      CROPS[state.crop1].darkRequired || (has2 && CROPS[state.crop2].darkRequired);

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="lab-diagnosis ${diagCls}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.45rem;"><strong>${escapeHtml(diagTitle)}</strong></p>
          ${
            allIssues.length
              ? allIssues.map((msg) => `<p style="margin:0 0 0.35rem;">${escapeHtml(msg)}</p>`).join("")
              : `<p style="margin:0 0 0.35rem;">✓ Aucune incompatibilité d'éthylène (C₂H₄), de froid blessant (chilling injury) ni d'hygrométrie dans « ${escapeHtml(ROOMS[state.room].label)} ».</p>`
          }
          <p style="margin:0.4rem 0 0;font-size:0.86rem;opacity:0.95;">
            <strong>Verrous sanitaires 0 W :</strong> grillage acier <strong>≤ 6 mm</strong> sur toutes les aérations, ventilation nocturne Nord → sortie haute, <strong>tri sanitaire tous les 15 jours</strong>${needsDark ? " et <strong>obscurité totale anti-solanine</strong> pour les pommes de terre" : ""}.
          </p>
        </div>

        ${renderCropCard("Récolte 1", state.crop1, state.room, e1)}
        ${has2 ? renderCropCard("Récolte 2", state.crop2, state.room, e2) : ""}
      `;
    }
  }

  const cropOptionsHtml = (selected, includeNone) => {
    const noneOpt = includeNone
      ? `<option value="aucune" ${selected === "aucune" ? "selected" : ""}>Aucune (stockage seul)</option>`
      : "";
    return (
      noneOpt +
      Object.entries(CROPS)
        .map(
          ([k, v]) =>
            `<option value="${k}" ${selected === k ? "selected" : ""}>${escapeHtml(v.name)}</option>`
        )
        .join("")
    );
  };

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Stockage longue durée 0 W • Chapitre 27.2</p>
        <h3>Sélecteur Zone thermique, Curing &amp; Détecteur d'incompatibilités (C₂H₄ / froid)</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" role="group" aria-label="Cas classiques à tester" style="margin-bottom:0.9rem;">
      <button type="button" class="pill-btn is-active" data-preset="ethylene">Piège éthylène : Pommes + Carottes</button>
      <button type="button" class="pill-btn" data-preset="chilling">Piège froid : Courges au caveau 3 °C</button>
      <button type="button" class="pill-btn" data-preset="duo_cave">Duo optimal : Carottes + Betteraves</button>
      <button type="button" class="pill-btn" data-preset="sans_cave">Sans cave : Poireaux + Pommes de terre</button>
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Récolte 1 à conserver</span>
        <select class="season-select" data-s="crop1">
          ${cropOptionsHtml(state.crop1, false)}
        </select>
      </label>
      <label class="lab-field">
        <span>Récolte 2 (co-stockée dans le même local)</span>
        <select class="season-select" data-s="crop2">
          ${cropOptionsHtml(state.crop2, true)}
        </select>
      </label>
      <label class="lab-field">
        <span>Local ou dispositif 0 W disponible</span>
        <select class="season-select" data-s="room">
          ${Object.entries(ROOMS)
            .map(
              ([k, v]) =>
                `<option value="${k}" ${state.room === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`
            )
            .join("")}
        </select>
      </label>
    </div>

    <div data-output></div>
  `;

  host.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      Object.assign(state, p);
      host.querySelectorAll("[data-s]").forEach((sel) => {
        sel.value = String(state[sel.dataset.s]);
      });
      host.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("is-active", b === btn));
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      host.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("is-active"));
      markInteracted();
      update();
    });
  });

  update();
}
