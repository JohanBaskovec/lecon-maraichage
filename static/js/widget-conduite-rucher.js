import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-conduite-rucher"]');

if (host) {
  const state = {
    hives: 3,
    month: "juillet-aout",
    moisture: 17.4,
    octWeight: 34,
    hornetPressure: "moderee",
  };

  let done = isExerciseCompletedLocal("atelier-conduite-rucher");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-conduite-rucher", {
        hives: state.hives,
        month: state.month,
        moisture: state.moisture,
        octWeight: state.octWeight,
        hornetPressure: state.hornetPressure,
      });
    }
  }

  function fmt(num, digits = 1) {
    return Number(num).toFixed(digits).replace(".", ",");
  }

  function getRefractoVerdict(pct) {
    if (pct <= 17.5) {
      return {
        status: "ok",
        label: "Parfaitement mûr (longue garde)",
        short: "Conservation longue au sec (14–18 °C) · zéro risque fermentation",
        detail:
          "Taux d'eau optimal (≤ 17,5 %) : si vos cadres sont aussi operculés à ≥ 75–80 %, vous pouvez récolter au chasse-abeilles, extraire, double-tamiser et maturer 5–10 jours sereinement.",
      };
    }
    if (pct <= 18.0) {
      return {
        status: "ok",
        label: "Récoltable (≤ 18 % — à suivre)",
        short: "Stocker au frais (< 15 °C) et consommer dans l'année",
        detail:
          "Au seuil ou sous le verrou des 18 % : récoltable proprement. Travaillez en miellerie sèche (< 55 % HR), couvrez immédiatement les hausses et stockez les pots au frais (< 15 °C) pour bloquer les levures osmophiles.",
      };
    }
    if (pct <= 19.0) {
      return {
        status: "warn",
        label: "Limite fermentation (18,1–19,0 %)",
        short: "Déshumidifier les hausses 24–48 h à 30–32 °C avant extraction !",
        detail:
          "⚠ Risque réel de fermentation (Zygosaccharomyces) si stocké à température ambiante ! Laissez les abeilles ventiler encore quelques jours, ou placez les hausses 24–48 h dans une pièce chaude ventilée (30–32 °C) munie d'un déshumidificateur avant d'extraire.",
      };
    }
    return {
      status: "danger",
      label: "DANGER FERMENTATION (> 19 %)",
      short: "NE PAS RÉCOLTER : le miel mousserait et tournerait à l'aigre !",
      detail:
        "⛔ N'extrayez PAS ce miel en l'état : les levures osmophiles fermenteraient les sucres en alcool et CO₂ (mousse blanche, couvercles gonflés). Remettez les hausses sur ruche ou déshumidifiez activement jusqu'à descendre sous 18 %.",
    };
  }

  function getWinterVerdict(totalKg, month) {
    // Dadant 10 cadres tare (bois + cadres bâtis + abeilles) ≈ 17 kg
    const netReserves = Math.max(0, totalKg - 17);
    const isColdSeason = month === "octobre" || month === "novembre-fevrier";

    if (netReserves >= 15) {
      return {
        status: "ok",
        netKg: netReserves,
        title: `Réserves hivernales suffisantes (≈ ${netReserves} kg nets)`,
        advice:
          "✓ Objectif 15–20 kg atteint ! Ne nourrissez pas inutilement. Posez la porte crénelée anti-souris (6–7 mm), isolez le toit (30 mm liège/fibre de bois) contre la condensation froide et inclinez la ruche de 2–3 % vers l'avant.",
      };
    }
    const deficit = Math.max(1, 16 - netReserves);
    // 1 kg de sirop 70/30 (densité ~1,35) = 0,70 kg de sucre ≈ 0,85 kg de réserves operculées
    const syrupKg = Math.round(deficit * 1.17);
    const syrupL = fmt(syrupKg / 1.35, 1);
    if (netReserves >= 11) {
      return {
        status: "warn",
        netKg: netReserves,
        title: `Réserves un peu justes (≈ ${netReserves} kg nets · manque ~${deficit} kg)`,
        advice: isColdSeason
          ? `⚠ Déficit tardif (~${deficit} kg) : en octobre tardif ou dès novembre, JAMAIS de sirop liquide (humidité et dysenterie mortelles !) — préparez ${Math.ceil(deficit / 2.5)} pain(s) de pâte candi solide (2,5 kg) à poser directement sur la grappe dès que le poids baisse, + isolant toit et porte anti-souris.`
          : `⚠ Déficit modéré (~${deficit} kg) : en septembre (T > 12–15 °C), distribuez ~${syrupKg} kg (~${syrupL} L) de sirop lourd 70/30 le soir au nourrisseur couvre-cadres pour éviter le pillage, puis posez la porte anti-souris.`,
      };
    }
    return {
      status: "danger",
      netKg: netReserves,
      title: `ALERTE FAMINE HIVERNALE (≈ ${netReserves} kg nets · manque ~${deficit} kg !)`,
      advice: isColdSeason
        ? `⛔ URGENCE : colonie vouée à la famine avant mars ! Posez immédiatement un pain de pâte candi solide directement sur les têtes de cadres au-dessus de la grappe (JAMAIS de sirop liquide par temps froid !), renouvelez dès consommation, réduisez l'entrée (porte anti-souris) et isolez le toit.`
        : `⛔ URGENCE RÉSERVES : vérifiez l'absence de pillage ou de Varroa massif, complétez sans attendre en septembre par apports fractionnés le soir de sirop lourd 70/30 (~${syrupKg} kg, soit ~${syrupL} L au total), puis contrôlez à nouveau au peson avant mi-octobre.`,
    };
  }

  function getSeasonalHornetProtocol(month, pressure) {
    const pTxt =
      pressure === "forte"
        ? "pression FORTE"
        : pressure === "moderee"
        ? "pression modérée"
        : "pression faible";

    if (month === "mars-mai") {
      return {
        seasonTask:
          "Visite de printemps dès ≥ 14–15 °C (couvain compact vs mosaïque/bourdonneux, test loques, retrait de 1–2 vieux cadres noirs) → pose grille à reine (4,2 mm) et 1ʳᵉ hausse uniquement sur 7–8 cadres + blanchiment des cires.",
        hornetTask:
          pressure === "faible"
            ? `Frelon asiatique (${pTxt}) : surveillance visuelle au rucher ; pas de piégeage systématique nécessaire si aucun nid connu à proximité (préservez les insectes locaux !).`
            : `Frelon asiatique (${pTxt}) : fenêtre UNIQUE (mars–mai) pour poser des pièges SÉLECTIFS calibrés (entrées 8–8,5 mm bloquant le frelon européen + grilles d'évasion 5–5,5 mm laissant fuir abeilles et petits insectes + appât bière brune / vin blanc sec / sirop cassis sans noyade). Bannissez les bouteilles sucrées (95 % d'insectes utiles tués !) et RETIREZ tout piège dès fin mai.`,
        warn: pressure === "forte",
      };
    }
    if (month === "juin") {
      return {
        seasonTask:
          "Prévention de l'essaimage (2ᵉ hausse si 1ʳᵉ aux 2/3 pleine, ou essaim artificiel) et récolte des miels de printemps (colza/acacia) après contrôle réfractomètre < 18 %.",
        hornetTask:
          "Frelon asiatique : ARRÊT ABSOLU du piégeage de printemps dès fin mai / début juin ! Les ouvrières commencent à peine à naître ; laisser des pièges ouverts l'été décime inutilement papillons, syrphes et frelons européens (Vespa crabro).",
        warn: false,
      };
    }
    if (month === "juillet-aout") {
      return {
        seasonTask:
          "Récolte d'été au chasse-abeilles (24–48 h avant, zéro couvain en hausse), extraction équilibrée, double tamisage, maturation 5–10 j. Traitement VARROA à AMM impératif dès le retrait des hausses (mi-août au plus tard) pour sauver les abeilles d'hiver !",
        hornetTask:
          pressure === "forte"
            ? "Frelon asiatique (pression FORTE) : pose IMMÉDIATE des muselières d'entrée grillagées (maille 5,5–6 mm) + harpe électrique (alimentée en 12 V, impulsion haute tension faible intensité, fils espacés de 22–24 mm) si > 10 frelons/ruche ! Repérez les directions de vol et signalez tout nid (FGDON/FREDON/MNHN)."
            : `Frelon asiatique (${pTxt}) : préparez et posez les muselières d'entrée grillagées (maille 5,5–6 mm) dès les premiers vols stationnaires pour éviter la paralysie des butineuses ; signalez tout nid repéré.`,
        warn: pressure !== "faible",
      };
    }
    if (month === "septembre") {
      return {
        seasonTask:
          "Pesée d'automne au peson (cible ≥ 32–36 kg sur Dadant 10 cadres), complément sirop lourd 70/30 le soir si déficit, pose de la grille à propolis si besoin, réducteur d'entrée anti-souris et déclaration annuelle NAPI (1ᵉʳ sept.–31 déc.).",
        hornetTask:
          pressure === "forte"
            ? "Frelon asiatique (PIC DE PRÉDATION — pression FORTE) : muselières (5,5–6 mm) + harpe électrique indispensables ! Signalement prioritaire des nids secondaires avant la dispersion des futures fondatrices en octobre."
            : `Frelon asiatique (${pTxt}) : maintenez les muselières d'entrée (5,5–6 mm) jusqu'aux premières gelées et signalez tout nid secondaire avant octobre.`,
        warn: pressure !== "faible",
      };
    }
    if (month === "octobre") {
      return {
        seasonTask:
          "Vérification finale des réserves au peson (cible 15–20 kg nets), contrôle des chutes Varroa sur lange graissé, porte anti-souris (6–7 mm) verrouillée, isolation du toit (30 mm) et déclaration NAPI.",
        hornetTask:
          pressure === "forte"
            ? "Frelon asiatique (pression FORTE) : maintenez les muselières tant que T > 10 °C en journée ; signalez immédiatement tout nid visible à la chute des feuilles (encore actif pour la sortie des fondatrices)."
            : `Frelon asiatique (${pTxt}) : laissez les muselières en place jusqu'aux premières nuits froides ; surveillez les cimes d'arbres dénudées pour repérer les vieux nids.`,
        warn: pressure === "forte",
      };
    }
    return {
      seasonTask:
        "Repos hivernal absolu : n'ouvrez JAMAIS sous 12 °C ! Seule intervention : traitement de finition à l'acide oxalique à AMM hors couvain en décembre (Ch. 23.1), et pose silencieuse d'un pain de candi si la pesée indique une famine imminente.",
      hornetTask:
        "Frelon asiatique : les colonies meurent naturellement au gel ; les nids vides ne sont jamais réutilisés l'année suivante. Profitez de l'hiver pour entretenir vos muselières et calibrer vos pièges sélectifs (entrée 8–8,5 mm / évasion 5–5,5 mm) pour mars.",
      warn: false,
    };
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Assistant 4 saisons";
    }
    const setTxt = (sel, txt) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setTxt("[data-v-hives]", `${state.hives} ruche${state.hives > 1 ? "s" : ""}`);
    setTxt("[data-v-moisture]", `${fmt(state.moisture, 1)} %`);
    setTxt("[data-v-octWeight]", `${state.octWeight} kg`);

    // Rendements réalistes conduite raisonnée : 12–20 kg miel/ruche/an
    const honeyMin = state.hives * 12;
    const honeyMax = state.hives * 20;
    // Cire d'opercules pure : ~12–15 g par kg de miel extrait
    const waxMinG = Math.round(honeyMin * 12);
    const waxMaxG = Math.round(honeyMax * 15);
    const pots500Min = Math.round(honeyMin * 2);
    const pots500Max = Math.round(honeyMax * 2);

    const refract = getRefractoVerdict(state.moisture);
    const winter = getWinterVerdict(state.octWeight, state.month);
    const seasonal = getSeasonalHornetProtocol(state.month, state.hornetPressure);

    const refractCls = refract.status === "ok" ? "is-ok" : "is-warn";
    const winterCls = winter.status === "ok" ? "is-ok" : "is-warn";
    const refractValCls = refract.status === "danger" ? "is-danger" : "";
    const winterValCls = winter.status === "danger" ? "is-danger" : "";

    const waxRangeTxt =
      waxMaxG >= 1000
        ? `${fmt(waxMinG / 1000, 2)}–${fmt(waxMaxG / 1000, 2)} kg`
        : `${waxMinG}–${waxMaxG} g`;

    const res = host.querySelector("[data-results]");
    if (!res) return;

    res.innerHTML = `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Récolte annuelle &amp; cire d'opercules pure</span>
          <strong class="calc-kpi-val">${honeyMin}–${honeyMax} kg miel</strong>
          <small>${pots500Min}–${pots500Max} pots de 500 g · <strong>${waxRangeTxt}</strong> de cire d'opercules pure (cérificateur solaire)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Verdict réfractomètre (${fmt(state.moisture, 1)} % eau)</span>
          <strong class="calc-kpi-val ${refractValCls}">${escapeHtml(refract.label)}</strong>
          <small>${escapeHtml(refract.short)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Pesée d'octobre Dadant 10 cadres (${state.octWeight} kg)</span>
          <strong class="calc-kpi-val ${winterValCls}">≈ ${winter.netKg} kg nets</strong>
          <small>Tare bois + abeilles ≈ 17 kg · cible 15–20 kg de réserves</small>
        </div>
      </div>

      <div class="lab-diagnosis ${refractCls}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0;"><strong>Contrôle miellerie &amp; fermentation :</strong> ${escapeHtml(refract.detail)}</p>
      </div>

      <div class="lab-diagnosis ${winterCls}" style="margin-top:0.65rem;" aria-live="polite">
        <p style="margin:0;"><strong>${escapeHtml(winter.title)} :</strong> ${escapeHtml(winter.advice)}</p>
      </div>

      <div class="lab-diagnosis ${seasonal.warn ? "is-warn" : "is-ok"}" style="margin-top:0.65rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>Gestes prioritaires du mois :</strong> ${escapeHtml(seasonal.seasonTask)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>Protocole frelon asiatique adapté :</strong> ${escapeHtml(seasonal.hornetTask)}</p>
        <p style="margin:0;"><strong>Rappel sanitaire loque américaine :</strong> opercules affaissés/percés + odeur colle + filament brun &gt; 2 cm au test de l'allumette = <strong>déclaration obligatoire immédiate DDPP / GDSA</strong> (fermer la ruche, zéro échange de cadres !).</p>
      </div>
    `;
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Conduite annuelle du rucher • Chapitre 22.5</p>
        <h3>Assistant rucher 4 saisons : réfractomètre, miel/cire, frelon &amp; hivernage</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Nombre de ruches Dadant en production : <strong data-v-hives>${state.hives} ruches</strong></span>
        <input type="range" min="1" max="20" step="1" value="${state.hives}" data-r="hives" />
      </label>

      <label class="lab-field">
        <span>Période de l'année en cours</span>
        <select class="season-select" data-s="month">
          <option value="mars-mai" ${state.month === "mars-mai" ? "selected" : ""}>Mars – Mai (visite printemps, hausses, fondatrices frelon)</option>
          <option value="juin" ${state.month === "juin" ? "selected" : ""}>Juin (essaimage, arrêt piégeage, récolte printemps)</option>
          <option value="juillet-aout" ${state.month === "juillet-aout" ? "selected" : ""}>Juillet – Août (récolte été, Varroa mi-août, muselières)</option>
          <option value="septembre" ${state.month === "septembre" ? "selected" : ""}>Septembre (pesée, sirop 70/30 si besoin, pic frelon)</option>
          <option value="octobre" ${state.month === "octobre" ? "selected" : ""}>Octobre (pesée finale, porte anti-souris, isolation toit)</option>
          <option value="novembre-fevrier" ${state.month === "novembre-fevrier" ? "selected" : ""}>Novembre – Février (repos hivernal, oxalique déc., candi seul)</option>
        </select>
      </label>

      <label class="lab-field">
        <span>Taux d'humidité du miel au réfractomètre : <strong data-v-moisture>${fmt(state.moisture, 1)} %</strong></span>
        <input type="range" min="15.0" max="22.0" step="0.2" value="${state.moisture}" data-r="moisture" />
      </label>

      <label class="lab-field">
        <span>Poids total mesuré en octobre (Dadant 10 c.) : <strong data-v-octWeight>${state.octWeight} kg</strong></span>
        <input type="range" min="22" max="44" step="1" value="${state.octWeight}" data-r="octWeight" />
      </label>

      <label class="lab-field">
        <span>Pression observée du frelon asiatique (Vespa velutina)</span>
        <select class="season-select" data-s="hornetPressure">
          <option value="faible" ${state.hornetPressure === "faible" ? "selected" : ""}>Faible (rares individus isolés)</option>
          <option value="moderee" ${state.hornetPressure === "moderee" ? "selected" : ""}>Modérée (2–8 frelons en vol stationnaire / ruche)</option>
          <option value="forte" ${state.hornetPressure === "forte" ? "selected" : ""}>Forte (&gt; 10 frelons / ruche, butineuses bloquées)</option>
        </select>
      </label>
    </div>

    <div data-results></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      updateResults();
    });
  });

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      updateResults();
    });
  });

  updateResults();
}
