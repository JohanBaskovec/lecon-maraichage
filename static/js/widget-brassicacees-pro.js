import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-brassicacees-pro"]');

if (host) {
  const CROPS = {
    milan: {
      name: "Chou de Milan / Savoie (Vertus, Hiver de Pontoise)",
      rows: 2,
      spacingCm: 50,
      compostKgM2: 4,
      sow: "Avril – juin",
      transplant: "Juin – juillet (profond jusqu'aux cotylédons)",
      harvest: "Novembre – mars (rustique −10/−12 °C)",
      validSeasons: ["printemps", "ete"],
      seasonWarn: {
        "fin-ete": "Trop tard fin août : le chou de Milan n'aura plus assez de jours chauds avant l'hiver pour former une belle pomme serrée.",
      },
      yieldLabel: "1 pomme de 1,5–2,5 kg / pied",
      keyGesture: "Laissez les premières gelées adoucir les feuilles cloquées ; récoltez au fur et à mesure tout l'hiver.",
      boreSensitive: false,
      forceFineMesh: false,
      colleretteHelpful: true,
    },
    cabus: {
      name: "Chou cabus / Chou rouge (Cœur de Bœuf, Brunswick, Tête Noire)",
      rows: 2,
      spacingCm: 45,
      compostKgM2: 4,
      sow: "Fév.–mars (printemps) ou avril–mai (automne/garde)",
      transplant: "Avril – juin (bornage ferme)",
      harvest: "Juin–juil. (précoces) ou oct.–déc. (garde 4–6 mois à 0–4 °C)",
      validSeasons: ["printemps", "ete"],
      seasonWarn: {
        "fin-ete": "Trop tard pour un cabus classique (sauf variétés de printemps hivernantes semées fin août sous climat doux).",
      },
      yieldLabel: "1 pomme de 1,5–3 kg / pied",
      keyGesture: "Évitez les pics d'azote et les gros à-coups d'eau pour empêcher l'éclatement des pommes ; excellent en choucroute lactofermentée (2 % sel).",
      boreSensitive: false,
      forceFineMesh: false,
      colleretteHelpful: true,
    },
    choufleur: {
      name: "Chou-fleur (Snowball, Merveille de Toutes Saisons, Walcheren hiver)",
      rows: 2,
      spacingCm: 60,
      compostKgM2: 4.5,
      sow: "Mars–mai (automne) ou mai–juin (hiver)",
      transplant: "Mai – juillet (mottes jeunes < 6 sem. anti-buttoning !)",
      harvest: "Sept.–nov. (automne) ou mars–mai (hiver)",
      validSeasons: ["printemps", "ete"],
      seasonWarn: {
        "fin-ete": "Trop tard pour un chou-fleur : un semis d'août n'atteint pas la biomasse foliaire requise avant la période de Perséphone.",
      },
      yieldLabel: "1 pomme de 1–1,8 kg / pied",
      keyGesture: "BLANCHIMENT OBLIGATOIRE : repliez 2 grandes feuilles extérieures sur la pomme dès la taille d'une orange ; zéro stress hydrique.",
      boreSensitive: true,
      forceFineMesh: false,
      colleretteHelpful: true,
    },
    calabrais: {
      name: "Brocoli calabrais (Natalino, Green Magic)",
      rows: 2,
      spacingCm: 50,
      compostKgM2: 4,
      sow: "Mars – juin (en séries)",
      transplant: "Avril – juillet",
      harvest: "Juillet – novembre (tête centrale + 6–8 sem. de jets latéraux)",
      validSeasons: ["printemps", "ete"],
      seasonWarn: {
        "fin-ete": "Fenêtre limite : préférez un semis avant fin juin pour profiter des 6–8 semaines de repousses de jets latéraux avant les gelées.",
      },
      yieldLabel: "0,6–1,1 kg cumulé / pied (pomme + jets)",
      keyGesture: "Coupez la pomme centrale au couteau en biseau avant ouverture des boutons floraux pour déclencher une vague de jets latéraux tendres.",
      boreSensitive: true,
      forceFineMesh: false,
      colleretteHelpful: true,
    },
    purple: {
      name: "Brocoli à jets hivernant (Purple Sprouting)",
      rows: 2,
      spacingCm: 60,
      compostKgM2: 4,
      sow: "Mai – juin uniquement",
      transplant: "Fin juin – juillet",
      harvest: "Février – avril de l'année suivante (vernalisation hivernale)",
      validSeasons: ["ete"],
      seasonWarn: {
        printemps: "Trop tôt : semé en mars, le buisson devient géant avant l'hiver et résiste moins bien au gel qu'un semis de mai–juin.",
        "fin-ete": "⛔ Trop tard fin août : le plant restera trop petit à l'entrée de l'hiver pour bien vernaliser et produire abondamment en mars.",
      },
      yieldLabel: "0,7–1,2 kg de jets violets / pied en sortie d'hiver",
      keyGesture: "Ne cherche PAS de grosse pomme la 1ʳᵉ année : il hiverne jusqu'à −10/−12 °C puis comble le creux de soudure de février à avril !",
      boreSensitive: true,
      forceFineMesh: false,
      colleretteHelpful: true,
    },
    bruxelles: {
      name: "Chou de Bruxelles (Groninger, Sanda, Igor)",
      rows: 1,
      spacingCm: 60,
      compostKgM2: 4,
      sow: "Mars – avril",
      transplant: "Mai – juin (sol FERME et bien rappuyé au pied !)",
      harvest: "Novembre – février (rustique −12 °C, adouci par le gel)",
      validSeasons: ["printemps"],
      seasonWarn: {
        ete: "Un peu tard : passé mi-mai au semis, le cycle long risque de produire des tiges plus courtes avec moins de pommes.",
        "fin-ete": "⛔ Impossible fin août : le chou de Bruxelles demande un cycle long de 160 à 200 jours (semis impératif mars–avril).",
      },
      yieldLabel: "0,8–1,3 kg de pommes serrées / tige",
      keyGesture: "Sol ferme obligatoire (sinon pommes soufflées), tuteurage au vent et ÉTÊTAGE (pincement du bourgeon terminal) fin août–mi-septembre.",
      boreSensitive: false,
      forceFineMesh: false,
      colleretteHelpful: true,
    },
    kale: {
      name: "Chou kale (Westland Winter, Nero di Toscana, Red Russian)",
      rows: 2,
      spacingCm: 45,
      compostKgM2: 3.5,
      sow: "Avril – juin",
      transplant: "Mai – juillet",
      harvest: "Octobre – avril (cueillette feuille à feuille, −12/−15 °C)",
      validSeasons: ["printemps", "ete"],
      seasonWarn: {
        "fin-ete": "Encore jouable pour des jeunes pousses ou mini-kales d'automne, mais rendement réduit par rapport à un semis de mai–juin.",
      },
      yieldLabel: "1–1,6 kg de feuilles cumulées / pied sur l'hiver",
      keyGesture: "Cueillez toujours les feuilles du bas en préservant le cœur ; attendez le dégel de midi lors des matinées givrées.",
      boreSensitive: false,
      forceFineMesh: false,
      colleretteHelpful: true,
    },
    chourave: {
      name: "Chou-rave (Delikatesse, Azur Star, Superschmelz)",
      rows: 3,
      spacingCm: 25,
      compostKgM2: 2.5,
      sow: "Mini-séries toutes les 3–4 sem. (mars à fin juillet)",
      transplant: "Avril – août (mottes jeunes, ne pas enterrer la boule)",
      harvest: "55–70 j après semis (mai – novembre)",
      validSeasons: ["printemps", "ete", "fin-ete"],
      seasonWarn: {},
      yieldLabel: "12 bulbes tendres / mètre linéaire de planche",
      keyGesture: "Récoltez IMPÉRATIVEMENT jeune (Ø 7–10 cm) et maintenez une eau régulière pour éviter toute lignification fibreuse ou cœur liégeux.",
      boreSensitive: true,
      forceFineMesh: true,
      colleretteHelpful: false,
    },
    chinois: {
      name: "Choux chinois (Pe-tsaï Granat/Bilko & Pak-choï Joi Choi)",
      rows: 3,
      spacingCm: 30,
      compostKgM2: 2.5,
      sow: "STRICTEMENT mi-juillet à fin août (jours décroissants !)",
      transplant: "Semis direct ou motte très jeune (août – début sept.)",
      harvest: "Septembre – novembre (décembre sous P17)",
      validSeasons: ["fin-ete"],
      seasonWarn: {
        printemps: "⛔ ALERTE MONTÉE À FLEUR : semer Pe-tsaï ou Pak-choï au printemps (froid < 12 °C + jours longs > 14 h) déclenche une floraison immédiate sans pommaison ! Réservez-les STRICTEMENT à mi-juillet – fin août.",
        ete: "⚠ Avant mi-juillet, les jours restent encore trop longs (> 15 h) et chauds : patientez jusqu'après le 15 juillet pour zéro montaison !",
      },
      yieldLabel: "0,6–1,5 kg / pied en 45–75 jours",
      keyGesture: "Jours décroissants obligatoires (mi-juillet à fin août) + filet ultra-fin 0,4–0,6 mm dès le semis contre les altises !",
      boreSensitive: false,
      forceFineMesh: true,
      colleretteHelpful: false,
    },
  };

  const state = {
    crop: "milan",
    season: "ete",
    bedLen: 4,
    ph: 7.2,
    pest: "altises",
    history: "sain-drainant",
  };

  let done = isExerciseCompletedLocal("atelier-brassicacees-pro");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-brassicacees-pro", {
        crop: state.crop,
        season: state.season,
        ph: state.ph,
        pest: state.pest,
        history: state.history,
      });
    }
  }

  function fmt(num, digits = 1) {
    return Number(num).toFixed(digits).replace(".", ",");
  }

  function renderResults() {
    const c = CROPS[state.crop];
    const areaM2 = +(state.bedLen * 0.8).toFixed(1);
    const linearRowM = state.bedLen * c.rows;
    const plants = Math.max(c.rows, Math.round(linearRowM / (c.spacingCm / 100)));
    const compostKg = Math.round(areaM2 * c.compostKgM2);
    const netLen = +(state.bedLen + 1.2).toFixed(1);

    // 1. Season compatibility
    const seasonWarning = c.seasonWarn[state.season] || "";

    // 2. Mesh & pest logic
    let meshVal = "0,8 mm";
    let meshSub = `2,40 m × ${fmt(netLen)} m sur arceaux hauts`;
    let pestPlan = "";

    if (state.pest === "altises") {
      meshVal = "0,4–0,6 mm";
      meshSub = `Maille fine anti-altises · 2,40 m × ${fmt(netLen)} m`;
      pestPlan =
        "Altises (Phyllotreta) : elles traversent le 0,8 mm ! Posez une maille ultra-fine 0,4–0,6 mm hermétique dès le semis/repiquage + bassinages matinaux légers (fraîcheur de surface). Sur arceaux hauts (80–100 cm) contre la surchauffe estivale.";
    } else if (state.pest === "mouche") {
      meshVal = c.forceFineMesh ? "0,4–0,6 mm + Collerette" : "0,8 mm + Collerette";
      meshSub = c.forceFineMesh
        ? `Maille fine anti-altises (culture très sensible) + disque collet · 2,40 × ${fmt(netLen)} m`
        : `Disque Ø 12–15 cm au collet + filet 2,40 × ${fmt(netLen)} m`;
      pestPlan =
        "Mouche du chou (Delia radicum) : posez dès le repiquage une collerette de collet fendue (Ø 12–15 cm en carton épais, géotextile ou caoutchouc plaquée à plat autour de la tige) ET/OU un filet bien lesté au sol.";
      if (c.forceFineMesh) {
        pestPlan +=
          " Culture très sensible aux altises : optez d'emblée pour la maille fine 0,4–0,6 mm qui bloque à la fois la mouche du chou et les altises.";
      }
    } else if (state.pest === "pierides") {
      meshVal = c.forceFineMesh ? "0,4–0,6 mm (+ Btk secours)" : "0,8 mm (+ Btk secours)";
      meshSub = c.forceFineMesh
        ? `Maille fine polyvalente (piérides + altises) · 2,40 × ${fmt(netLen)} m`
        : `2,40 m × ${fmt(netLen)} m · 100 % anti-papillons`;
      pestPlan =
        "Piérides & noctuelle : le filet sur arceaux fermés bloque 100 % des pontes. En cas de brèche ou hors filet : inspectez le revers des feuilles chaque semaine et pulvérisez Bacillus thuringiensis (Btk) le SOIR (sensible aux UV) sur jeunes chenilles L1–L2.";
      if (c.forceFineMesh) {
        pestPlan +=
          " Culture très attractive pour les altises : préférez directement la maille 0,4–0,6 mm plutôt que 0,8 mm.";
      }
    } else {
      meshVal = c.forceFineMesh ? "Pont vert + Auxiliaires (0,4–0,6 mm altises)" : "Pont vert + Auxiliaires";
      meshSub = `Aleurodes passent sous 0,4 mm !`;
      pestPlan =
        "Pucerons cendrés & aleurodes : les aleurodes franchissent même la maille 0,4 mm ! Stratégie pro : rompez le pont vert au printemps (arrachez les vieux choux hivernés avant d'implanter les nouvelles séries loin d'eux), évitez l'excès d'azote, implantez des bandes fleuries (syrphes, coccinelles, Diaeretiella) et utilisez le jet d'eau/savon noir le soir sur foyer de pucerons localisé.";
      if (c.forceFineMesh) {
        pestPlan +=
          " Attention : si vous protégez aussi contre les altises avec un filet 0,4–0,6 mm, vérifiez l'absence d'aleurodes piégés dessous (ils passent la maille alors que leurs prédateurs restent dehors).";
      }
    }

    // 3. Hernie & Bore audit
    const alerts = [];
    let hernieStatus = "Faible (prévention OK)";
    let hernieDanger = false;

    if (seasonWarning) {
      alerts.push(seasonWarning);
    }

    if (state.history === "hernie-connue") {
      hernieStatus = "⛔ QUARANTAINE 7–10 ANS";
      hernieDanger = true;
      alerts.push(
        "⛔ HERNIE AVÉRÉE (Plasmodiophora brassicae) : N'IMPLANTEZ AUCUNE BRASSICACÉE sur cette planche pendant 7 à 10 ans (ni radis, navet, roquette, ni moutarde d'engrais vert !). Désherbez sanve et bourse-à-pasteur, évacuez tout pied suspect hors compost et désinfectez outils/semelles à l'eau de Javel 1–2 % de chlore actif (10–15 min ; alcool à 70° inefficace)."
      );
    } else if (state.history === "humide-recent") {
      hernieStatus = "⚠ RISQUE ÉLEVÉ";
      hernieDanger = true;
      alerts.push(
        "⚠ Rotation < 4 ans et/ou drainage humide : les zoospores biflagellées de la hernie nagent dans l'eau libre ! Déplacez sur une planche sans Brassicacée depuis ≥ 4 ans, cultivez sur planche bombée (15–20 cm) et visez pH ≥ 7,2."
      );
    }

    if (state.ph < 6.4) {
      hernieStatus = state.history === "hernie-connue" ? "⛔ QUARANTAINE 7–10 ANS" : "⛔ pH TROP ACIDE";
      hernieDanger = true;
      alerts.push(
        `⛔ pH ${fmt(state.ph)} très acide (< 6,4) : zone critique de germination des spores de hernie ! Corrigez doucement avec du calcaire broyé (CaCO₃) ou de la dolomie 6 mois avant plantation pour viser pH 7,0–7,4 (≥ 7,2 en sol à risque).`
      );
    } else if (state.ph >= 6.4 && state.ph < 6.8) {
      alerts.push(
        `⚠ pH ${fmt(state.ph)} légèrement acide : les choux préfèrent pH 6,8–7,5 (et ≥ 7,2 en parcelle à risque de hernie). Envisagez un léger amendement calcaire doux à l'automne précédent.`
      );
    } else if (state.ph >= 7.7) {
      alerts.push(
        `⚠ ALERTE BORE (pH ${fmt(state.ph)} élevé) : au-dessus de pH 7,6–7,8 (ou juste après chaulage), le bore se bloque → risque de TIGE CREUSE (hollow stem) sur brocoli/chou-fleur et cœur liégeux sur chou-rave ! Maintenez un paillage humide continu et un apport de compost mûr riche en oligo-éléments.`
      );
    } else if (c.boreSensitive) {
      alerts.push(
        `Vigilance bore & calcium (${c.name.split("(")[0].trim()}) : espèce sensible à la tige creuse et au tipburn en cas de sécheresse estivale — paillez 8–10 cm et arrosez régulièrement au pied.`
      );
    }

    const isWarn = hernieDanger || Boolean(seasonWarning) || state.ph < 6.8 || state.ph >= 7.7;

    return `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Planche 80 cm × ${state.bedLen} m (${fmt(areaM2)} m²)</span>
          <strong class="calc-kpi-val">${plants} plants</strong>
          <small>${c.rows} rang${c.rows > 1 ? "s" : ""} · ${c.spacingCm} cm sur le rang · ~${compostKg} kg compost mûr</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Barrière anti-insectes exacte</span>
          <strong class="calc-kpi-val">${escapeHtml(meshVal)}</strong>
          <small>${escapeHtml(meshSub)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Audit hernie &amp; pH (${fmt(state.ph)})</span>
          <strong class="calc-kpi-val ${hernieDanger ? "is-danger" : ""}">${escapeHtml(hernieStatus)}</strong>
          <small>Cible : pH 6,8–7,5 (≥ 7,2 anti-hernie) · rotation ≥ 4 ans</small>
        </div>
      </div>

      <div class="lab-diagnosis ${isWarn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Calendrier (${escapeHtml(c.name)}) :</strong> semis <strong>${escapeHtml(c.sow)}</strong> → repiquage <strong>${escapeHtml(c.transplant)}</strong> → récolte <strong>${escapeHtml(c.harvest)}</strong> (${escapeHtml(c.yieldLabel)}).</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Geste pro décisif :</strong> ${escapeHtml(c.keyGesture)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Lutte physique &amp; ravageurs :</strong> ${escapeHtml(pestPlan)}</p>
        ${
          alerts.length
            ? alerts.map((a) => `<p style="margin:0 0 0.3rem 0;">• ${escapeHtml(a)}</p>`).join("")
            : `<p style="margin:0;">✓ Paramètres au vert : saison adaptée, sol sain et pH optimal (6,8–7,5). Repiquez jusqu'aux cotylédons en bornant fermement et élevez vos propres mottes en terreau neuf pour ne jamais importer la hernie !</p>`
        }
      </div>
    `;
  }

  function updateUI() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Diagnostiqueur pro";
    }
    const vLen = host.querySelector("[data-v-bedLen]");
    if (vLen) vLen.textContent = `${state.bedLen} m`;
    const vPh = host.querySelector("[data-v-ph]");
    if (vPh) vPh.textContent = `pH ${fmt(state.ph)}`;

    const res = host.querySelector("[data-results]");
    if (res) res.innerHTML = renderResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Maîtrise des Brassicacées • Chapitre 10.5</p>
        <h3>Planificateur Brassicacées : calendriers 4 saisons, mailles calibrées &amp; prévention hernie</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Espèce / groupe de chou</span>
        <select class="season-select" data-s="crop">
          <option value="milan" selected>Chou de Milan / Savoie (hiver rustique)</option>
          <option value="cabus">Chou cabus / Chou rouge (printemps ou garde)</option>
          <option value="choufleur">Chou-fleur (blanchiment &amp; bore)</option>
          <option value="calabrais">Brocoli calabrais (été–automne)</option>
          <option value="purple">Brocoli à jets hivernant (Purple Sprouting)</option>
          <option value="bruxelles">Chou de Bruxelles (sol ferme &amp; étêtage)</option>
          <option value="kale">Chou kale (feuille à feuille −15 °C)</option>
          <option value="chourave">Chou-rave (mini-séries express 55–70 j)</option>
          <option value="chinois">Choux chinois : Pe-tsaï &amp; Pak-choï</option>
        </select>
      </label>

      <label class="lab-field">
        <span>Créneau de semis envisagé</span>
        <select class="season-select" data-s="season">
          <option value="printemps">Printemps (mars – avril)</option>
          <option value="ete" selected>Fin printemps / début été (mai – juin)</option>
          <option value="fin-ete">Jours décroissants (mi-juillet – fin août)</option>
        </select>
      </label>

      <label class="lab-field">
        <span>Longueur de planche permanente (80 cm) : <strong data-v-bedLen>${state.bedLen} m</strong></span>
        <input type="range" min="1" max="20" step="1" value="${state.bedLen}" data-r="bedLen" />
      </label>

      <label class="lab-field">
        <span>pH eau mesuré du sol : <strong data-v-ph>pH ${fmt(state.ph)}</strong></span>
        <input type="range" min="5.2" max="8.2" step="0.1" value="${state.ph}" data-r="ph" />
      </label>

      <label class="lab-field">
        <span>Pression ravageurs dominante</span>
        <select class="season-select" data-s="pest">
          <option value="altises" selected>Altises (Phyllotreta — temps chaud et sec)</option>
          <option value="mouche">Mouche du chou (Delia radicum — pontes collet)</option>
          <option value="pierides">Piérides &amp; noctuelle du chou (chenilles)</option>
          <option value="pucerons-aleurodes">Pucerons cendrés &amp; aleurodes (mouches blanches)</option>
        </select>
      </label>

      <label class="lab-field">
        <span>Historique Brassicacées &amp; drainage</span>
        <select class="season-select" data-s="history">
          <option value="sain-drainant" selected>Sol sain, drainant, sans Brassicacée depuis ≥ 4 ans</option>
          <option value="humide-recent">Sol humide ou Brassicacée / moutarde &lt; 4 ans</option>
          <option value="hernie-connue">Foyer de hernie (galles racinaires) déjà observé !</option>
        </select>
      </label>
    </div>

    <div data-results></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      updateUI();
    });
  });

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      updateUI();
    });
  });

  updateUI();
}
