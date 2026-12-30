import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

function mountMottesLab() {
  const host = document.querySelector('[data-widget="simulateur-mottes"]');
  if (!host) return;

  // État initial volontairement déséquilibré (trop de compost/EC, trop humide, en plein « coup de feu » J+4) pour éviter l'auto-validation au chargement
  let fiberPct = 35;
  let compostPct = 50;
  let clayPct = 15;
  let waterDrops = 7; // 0 (sec) .. 9 (soupe) ; idéal 3..5 gouttes au poing
  let hotbedDay = 4; // jours après montage couche chaude (1..35)
  let done = isExerciseCompletedLocal("simulateur-mottes");

  function evalHotbedTemp(day) {
    // Courbe réaliste : montée rapide jours 1-4 -> pic coup de feu 38–39°C (plage 35–45°C) jours 4-5 -> ≤25°C dès jour 8 -> 24°C jour 10 -> ~19°C jour 25
    if (day <= 4) return Math.round(12 + day * 6.75);
    if (day === 5) return 38;
    if (day <= 8) return Math.round(38 - (day - 5) * 4.33);
    if (day <= 10) return Math.round(25 - (day - 8) * 0.5);
    return Math.max(15, Math.round(24 - (day - 10) * 0.33));
  }

  function evaluate(fromInteraction = false) {
    const sum = fiberPct + compostPct + clayPct;
    const normClay = sum > 0 ? Math.round((clayPct / sum) * 100) : 0;
    const normCompost = sum > 0 ? Math.round((compostPct / sum) * 100) : 0;
    const normFiber = Math.max(0, 100 - normClay - normCompost);

    const mixOk = normFiber >= 45 && normFiber <= 70 && normCompost >= 20 && normCompost <= 40 && normClay >= 5 && normClay <= 20;
    const waterOk = waterDrops >= 3 && waterDrops <= 5;
    const tempSoil = evalHotbedTemp(hotbedDay);
    const hotbedOk = tempSoil >= 18 && tempSoil <= 25 && hotbedDay >= 8;

    let mixMsg;
    if (normClay < 5) {
      mixMsg = "Trop peu de liant minéral (< 5 %) : sans une pincée d'argile/terre fine, la motte sans tourbe risque de s'effriter à l'arrosage.";
    } else if (normClay > 20) {
      mixMsg = "Trop de terre argileuse (> 20 %) : la motte devient lourde, asphyxiante et dure comme de la brique en séchant.";
    } else if (normCompost < 20) {
      mixMsg = "Trop pauvre en compost mûr : les jeunes plants manqueront vite d'azote et de vie microbienne.";
    } else if (normCompost > 40) {
      mixMsg = "Trop de compost (> 40 %) : conductivité (EC) trop élevée (> 1,5 mS/cm), les sels minéraux peuvent brûler les racines tendres des semis fins.";
    } else if (normFiber < 45) {
      mixMsg = "Pas assez de fibres (< 45 %) : la motte manque d'aération et risque de se compacter.";
    } else if (normFiber > 70) {
      mixMsg = "Trop de fibres (> 70 %) : le substrat sèche trop vite et manque de réserve nutritive ou de cohésion.";
    } else {
      mixMsg = "Équilibre sans tourbe optimal (≈ 60 % fibre / 30 % compost tamisé / 10 % terre fine) : aéré, nutritif (EC douce) et cohésif !";
    }

    let waterMsg;
    if (waterDrops < 3) {
      waterMsg = `Trop sec (${waterDrops} goutte${waterDrops > 1 ? "s" : ""}) : le cube s'effondre dès le démoulage ! Mouillez jusqu'à 3–5 gouttes en serrant fort le poing.`;
    } else if (waterDrops > 5) {
      waterMsg = `Trop mouillé (${waterDrops} gouttes / boue liquide) : la motte colle au presse-mottes et asphyxie la graine.`;
    } else {
      waterMsg = `Humidité parfaite (${waterDrops} gouttes au poing) : les ponts capillaires soudent nettement le cube de 5 cm !`;
    }

    let hotbedMsg;
    if (hotbedDay <= 2 && tempSoil <= 25) {
      hotbedMsg = `Montée en température (${tempSoil} °C au jour ${hotbedDay}) : le « coup de feu » (35–45 °C vers J+4–5) n'est pas encore passé — attendez qu'il culmine puis redescende sous 25 °C (jour 8+) avant de semer !`;
    } else if (tempSoil > 25 || hotbedDay < 8) {
      hotbedMsg = `Danger « coup de feu » (${tempSoil} °C dans le terreau au jour ${hotbedDay}) : attendez encore quelques jours que la sonde redescende sous 25 °C avant de semer !`;
    } else if (tempSoil < 18) {
      hotbedMsg = `Fin de couche chaude (${tempSoil} °C au jour ${hotbedDay}) : parfait pour les laitues/radis, un peu juste pour faire germer tomates et poivrons.`;
    } else {
      hotbedMsg = `Fenêtre idéale (${tempSoil} °C au jour ${hotbedDay}) : le coup de feu est passé, la douce décomposition aérobie chauffe vos mottes sans électricité !`;
    }

    const allGood = mixOk && waterOk && hotbedOk;
    if (fromInteraction && allGood && !done) {
      done = true;
      recordExerciseComplete("simulateur-mottes", { normFiber, normCompost, normClay, waterDrops, hotbedDay });
    }

    return { normFiber, normCompost, normClay, tempSoil, mixOk, waterOk, hotbedOk, allGood, mixMsg, waterMsg, hotbedMsg };
  }

  function update(fromInteraction = false) {
    const r = evaluate(fromInteraction);
    const blockStateClass = r.mixOk && r.waterOk ? "is-ok" : "is-warn";

    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Objectif : 3 voyants au vert";
    }
    const setV = (id, text) => {
      const el = host.querySelector(`[data-v-${id}]`);
      if (el) el.textContent = text;
    };
    setV("fiber", `${r.normFiber} %`);
    setV("compost", `${r.normCompost} %`);
    setV("clay", `${r.normClay} %`);
    setV("water", `${waterDrops} goutte${waterDrops > 1 ? "s" : ""}`);
    setV("day", `Jour ${hotbedDay} (${r.tempSoil} °C dans le terreau)`);

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="lab-diagnosis ${blockStateClass}" aria-live="polite">
          <p><strong>1. Substrat sans tourbe :</strong> ${r.mixOk ? "✓" : "⚠"} ${escapeHtml(r.mixMsg)}</p>
          <p><strong>2. Pressage :</strong> ${r.waterOk ? "✓" : "⚠"} ${escapeHtml(r.waterMsg)}</p>
        </div>
        <div class="lab-diagnosis ${r.hotbedOk ? "is-ok" : "is-warn"}" style="margin-top:0.75rem" aria-live="polite">
          <p><strong>3. Couche chaude (sonde dans le terreau : ${r.tempSoil} °C) :</strong> ${r.hotbedOk ? "✓" : "⚠"} ${escapeHtml(r.hotbedMsg)}</p>
        </div>
        <div class="lab-feedback ${r.allGood ? "is-ok" : "is-warn"}" style="margin-top:0.75rem" role="status">
          ${
            r.allGood
              ? "✓ Bravo ! Mottes pressées cohésives sans plastique et semis chauds sans électricité maîtrisés."
              : "Astuce : visez ~60 % fibre / ~30 % compost / ~10 % terre fine, 3 à 5 gouttes au poing, et semez après le coup de feu (entre 18 et 25 °C)."
          }
        </div>
      `;
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur pépinière • Chapitre 11.1</p>
          <h3>Formuler ses mottes sans tourbe &amp; viser la fenêtre de couche chaude</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <p class="lab-intro">
        Réglez la recette du substrat <strong>sans tourbe</strong>, l'humidité au pressage (test du poing) et le jour de semis sur <strong>couche chaude</strong>.
      </p>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Terreau fin sans tourbe (fibres de bois/coco) : <strong data-v-fiber></strong></span>
          <input type="range" id="mot-fiber" min="20" max="85" step="5" value="${fiberPct}">
        </label>
        <label class="lab-field">
          <span>Compost mûr tamisé (6 mm) : <strong data-v-compost></strong></span>
          <input type="range" id="mot-compost" min="0" max="60" step="5" value="${compostPct}">
        </label>
        <label class="lab-field">
          <span>Terre argilo-limoneuse fine (liant) : <strong data-v-clay></strong></span>
          <input type="range" id="mot-clay" min="0" max="35" step="5" value="${clayPct}">
        </label>
        <label class="lab-field">
          <span>Humidité au test du poing : <strong data-v-water></strong></span>
          <input type="range" id="mot-water" min="0" max="9" step="1" value="${waterDrops}">
        </label>
        <label class="lab-field">
          <span>Jour de semis sur couche chaude : <strong data-v-day></strong></span>
          <input type="range" id="mot-day" min="1" max="35" step="1" value="${hotbedDay}">
        </label>
      </div>

      <div data-output style="margin-top:0.85rem"></div>
    `;

    update(false);

    host.querySelector("#mot-fiber")?.addEventListener("input", (e) => {
      fiberPct = Number(e.target.value);
      update(true);
    });
    host.querySelector("#mot-compost")?.addEventListener("input", (e) => {
      compostPct = Number(e.target.value);
      update(true);
    });
    host.querySelector("#mot-clay")?.addEventListener("input", (e) => {
      clayPct = Number(e.target.value);
      update(true);
    });
    host.querySelector("#mot-water")?.addEventListener("input", (e) => {
      waterDrops = Number(e.target.value);
      update(true);
    });
    host.querySelector("#mot-day")?.addEventListener("input", (e) => {
      hotbedDay = Number(e.target.value);
      update(true);
    });
  }

  init();
}

mountMottesLab();
