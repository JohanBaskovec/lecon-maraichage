import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-sante-verger"]');

if (host) {
  const THREATS = {
    cloque: {
      label: "Cloque du pêcher",
      latin: "Taphrina deformans",
      symptom: "Feuilles boursouflées, épaisses, rouge-rose dès avril–mai, suivies d'une chute foliaire.",
      winter: "Spores cachées sur les écailles des bourgeons ; contamination UNIQUEMENT au gonflement des bourgeons (février–mars) par pluie fraîche (< 15 °C).",
      cal: {
        hiver: "Choisir des variétés tolérantes (Avalon Pride, Bénédicte, Revita) ou palisser sous abri-pluie.",
        printemps: "Au stade gonflement / pointe verte (février–mars) : décoction de prêle (ou 1 micro-dose de cuivre hors feuillage en cas grave uniquement).",
        ete: "Si touché en mai : NE PAS traiter ! Retirer les feuilles très atteintes avant blanchiment et soutenir la 2ᵉ pousse saine dès > 20 °C.",
        automne: "À la chute totale des feuilles : ramassage propre et aération de la ramure.",
      },
      trap: "Pulvériser de la bouillie bordelaise sur des feuilles déjà cloquées en mai est 100 % inutile et brûle violemment le feuillage du pêcher !",
    },
    tavelure: {
      label: "Tavelure pommier / poirier",
      latin: "Venturia inaequalis / V. pirina",
      symptom: "Taches veloutées olive-noir sur feuilles puis croûtes liégeuses craquelées sur fruits.",
      winter: "Le champignon hiverne presque exclusivement sur les FEUILLES MORTES au sol et projette ses spores aux pluies de mars–mai.",
      cal: {
        hiver: "Taille d'aération du centre de l'arbre pour un séchage rapide du feuillage après chaque averse.",
        printemps: "Surveillance météo (pluies prolongées mars–mai) ; privilégier des variétés résistantes (Topaz, Santana, Ariane, Florina).",
        ete: "Éclaircissage de juin (supprimer les premiers fruits tavelés pour stopper les contaminations secondaires).",
        automne: "LEVIER N° 1 (−80 % d'inoculum !) : ramasser ou broyer à la tondeuse 100 % des feuilles mortes et composter à chaud loin des arbres.",
      },
      trap: "Multiplier les pulvérisations de cuivre tout l'été intoxique durablement vers de terre et mycorhizes alors que le broyage automnal des feuilles casse le cycle gratuitement.",
    },
    moniliose: {
      label: "Moniliose (momies)",
      latin: "Monilinia fructigena / M. laxa",
      symptom: "Pourriture brune rapide ornée de cercles concentriques de pustules beiges, ou dessèchement brutal de fleurs au printemps.",
      winter: "Hiverne dans les fruits secs noircis (« momies ») restés accrochés aux branches ou tombés au sol.",
      cal: {
        hiver: "GESTE ABSOLU : retirer et évacuer 100 % des fruits momifiés dans l'arbre et au sol (jamais au compost froid sur place !).",
        printemps: "Couper immédiatement 15 cm en dessous tout rameau fleuri brusquement desséché sur abricotier/cerisier (sécateur désinfecté).",
        ete: "Éclaircir les fruits en juin (aucun fruit qui se touche !) et limiter les piqûres d'oiseaux/guêpes/carpocapses.",
        automne: "Trier soigneusement à la récolte : zéro fruit blessé au fruitier.",
      },
      trap: "Laisser trois ou quatre pommes momifiées sur l'arbre l'hiver suffit à réinfecter toute la récolte l'été suivant !",
    },
    carpocapse: {
      label: "Carpocapse (ver des pommes)",
      latin: "Cydia pomonella",
      symptom: "Galerie directe jusqu'aux pépins remplie de sciure brune ; chenille rosée de 15 mm.",
      winter: "Chenille en cocon sous les écorces du tronc ou crevasses, émergence des papillons crépusculaires dès T > 15 °C.",
      cal: {
        hiver: "Poser 1 nichoir à mésanges tous les 3–5 arbres (28–32 mm) et préserver les gîtes à chauves-souris.",
        printemps: "Suspendre 1 piège delta à phéromones dès fin avril (suivi des vols) ; carpovirusine (CpGV) au pic d'éclosion si pression forte.",
        ete: "Poser des bandes de carton ondulé sur le tronc (juin–octobre) et ramasser les pommes véreuses tombées 2×/semaine ; kaolin possible.",
        automne: "Retirer et détruire les bandes de carton en novembre ; nématodes Steinernema feltiae sur tronc humide (10–15 °C) si forte attaque.",
      },
      trap: "Oublier la bande de carton ondulé sur le tronc jusqu'en mai suivant la transforme en hôtel cinq étoiles pour les carpocapses !",
    },
    pucerons: {
      label: "Pucerons cendré & lanigère",
      latin: "Dysaphis plantaginea / Eriosoma lanigerum",
      symptom: "Pousses de printemps fortement enroulées et pommes déformées (cendré) ou amas blancs cotonneux sur plaies d'écorce (lanigère).",
      winter: "Œufs noirs brillants sur rameaux (cendré) ou colonies cachées au collet/crevasses (lanigère).",
      cal: {
        hiver: "Modérer l'azote (zéro engrais rapide !) ; porte-greffes résistants au lanigère (MM106, MM111).",
        printemps: "Si historique sévère de cendré : huile végétale blanche au débourrement AVANT la floraison ; installer des pots à paille pour perce-oreilles !",
        ete: "Bande fleurie pérenne (syrphes, coccinelles, chrysopes) ; brosser les foyers de lanigère au savon noir dilué ou alcool à 70°.",
        automne: "Tailler proprement sans laisser de chicots crevassés qui abritent le lanigère.",
      },
      trap: "Pulvériser un insecticide même « naturel » (pyrèthre) dès les premiers pucerons détruit coccinelles, syrphes et perce-oreilles et déclenche un rebond encore pire !",
    },
    mouches: {
      label: "Mouche de la cerise & D. suzukii",
      latin: "Rhagoletis cerasi / Drosophila suzukii",
      symptom: "Petit asticot blanc dans les cerises tardives (Rhagoletis) ou piqûres affaissant cerises/baies encore saines (suzukii).",
      winter: "Pupe dans les 5 premiers cm de sol sous le cerisier (Rhagoletis) ou adultes cachés dans haies/abris (suzukii).",
      cal: {
        hiver: "Planter des variétés précoces (Burlat, Summit) récoltées avant le pic des mouches ; préférer un porte-greffe compact (Gisela 5) pour poser des filets.",
        printemps: "Poser un filet anti-insectes à maille ≤ 0,8 mm dès la fin de floraison/véraison, ou argile kaolinite blanche ; pièges jaunes retirés après récolte.",
        ete: "Récolte sanitaire fréquente (ZÉRO fruit trop mûr laissé sur l'arbre ou au sol !) ; pièges-appâts vinaigre + vin placés en PÉRIPHÉRIE du verger.",
        automne: "Laisser les poules gratter sous les cerisiers en automne/hiver pour dévorer les pupes hivernantes !",
      },
      trap: "Accrocher des pièges liquides au vinaigre en plein cœur du cerisier attire les Drosophila suzukii de tout le quartier droit sur vos fruits !",
    },
  };

  let active = "cloque";
  const visited = new Set(["cloque"]);
  let done = isExerciseCompletedLocal("atelier-sante-verger");

  function render() {
    if (!done && visited.size >= 3) {
      done = true;
      recordExerciseComplete("atelier-sante-verger", { explored: visited.size });
    }
    const t = THREATS[active];
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Santé du verger bio • Chapitre 16.7</p>
          <h3>Clinique &amp; calendrier prophylactique des 6 menaces majeures</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">${done ? "✓ Atelier validé" : `${visited.size}/3 fiche${visited.size > 1 ? "s" : ""} explorée${visited.size > 1 ? "s" : ""}`}</span>
      </div>
      <div class="lab-tabs" role="tablist" aria-label="Choisir une maladie ou un ravageur du verger" style="margin-bottom:0.85rem;">
        ${Object.entries(THREATS).map(([k, v]) => {
          const seen = visited.has(k) && k !== active ? " ·" : "";
          return `<button type="button" class="btn ${k === active ? "btn-primary" : "btn-ghost"}" data-th="${k}">${escapeHtml(v.label)}${seen}</button>`;
        }).join("")}
      </div>
      <div class="lab-scenario-box" aria-live="polite">
        <h4>${escapeHtml(t.label)} <em style="font-weight:400;opacity:0.8;">(${escapeHtml(t.latin)})</em></h4>
        <p style="margin-top:0.35rem;"><strong>Diagnostic :</strong> ${escapeHtml(t.symptom)}</p>
        <p style="margin-top:0.35rem;"><strong>Refuge hivernal (point faible) :</strong> ${escapeHtml(t.winter)}</p>
        <div class="calc-kpi-grid" style="margin-top:0.75rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Hiver</span>
            <small style="font-size:0.88rem;line-height:1.35;">${escapeHtml(t.cal.hiver)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Printemps</span>
            <small style="font-size:0.88rem;line-height:1.35;">${escapeHtml(t.cal.printemps)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Été</span>
            <small style="font-size:0.88rem;line-height:1.35;">${escapeHtml(t.cal.ete)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Automne</span>
            <small style="font-size:0.88rem;line-height:1.35;">${escapeHtml(t.cal.automne)}</small>
          </div>
        </div>
        <div class="lab-diagnosis is-warn" style="margin-top:0.8rem;">
          <p><strong>⚠ Piège classique à éviter :</strong> ${escapeHtml(t.trap)}</p>
        </div>
      </div>
    `;

    host.querySelectorAll("[data-th]").forEach((btn) => {
      btn.addEventListener("click", () => {
        active = btn.dataset.th;
        visited.add(active);
        render();
      });
    });
  }

  render();
}
