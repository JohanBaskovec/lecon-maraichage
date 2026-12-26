import { isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const PRESETS = [
  { id: "ideal", label: "Printemps idéal (haricot)", temp: 20, water: 60, light: 85, minerals: 75 },
  { id: "froid", label: "Sol trop froid (8 °C)", temp: 8, water: 60, light: 70, minerals: 75 },
  { id: "ombre", label: "Manque de lumière", temp: 20, water: 60, light: 15, minerals: 75 },
  { id: "noye", label: "Sol noyé (asphyxie)", temp: 18, water: 95, light: 75, minerals: 70 },
  { id: "pauvre", label: "Sol pauvre en humus", temp: 21, water: 55, light: 85, minerals: 12 },
];

function evaluatePlant(temp, water, light, minerals) {
  // Germination thresholds for a warm-season bean seed
  if (water < 22) {
    return {
      state: "sec",
      stage: "Graine en quiescence (manque d'eau)",
      stress: true,
      optimal: false,
      photo: 0,
      resp: 3,
      sap: 0,
      leafColor: "#639A58",
      desc: "Sans eau pour traverser le tégument et le micropyle et réhydrater les tissus, les enzymes de la graine restent quasi inactives (quiescence, ou vie ralentie réversible). Le tégument protège l'embryon en attendant l'humidité.",
      tip: "Arrosez en pluie fine (pomme vers le haut) et maintenez la terre fraîche comme une éponge essorée jusqu'à la levée.",
    };
  }
  if (temp < 15) {
    return {
      state: "froid",
      stage: "Germination bloquée (sol trop froid)",
      stress: true,
      optimal: false,
      photo: 0,
      resp: water > 85 ? 5 : 14,
      sap: 0,
      leafColor: "#639A58",
      desc: `À ${temp} °C, le haricot est sous son seuil pratique de levée fiable (~15 °C ; seuil minimal biologique ~12 °C). La graine s'imbibe d'eau mais germe trop lentement ou reste bloquée, ce qui l'expose aux pathogènes du sol (fonte des semis : oomycètes comme Pythium et champignons).`,
      tip: "Patientez jusqu'en mai (ou semez des légumes de climat frais comme les petits pois, radis ou épinards qui lèvent dès 4–5 °C).",
    };
  }
  if (water > 85) {
    const hypoxicPhoto = light === 0 ? 0 : Math.min(20, Math.round(light * 0.22));
    return {
      state: "noye",
      stage: "Asphyxie racinaire (excès d'eau)",
      stress: true,
      optimal: false,
      photo: hypoxicPhoto,
      resp: 6,
      sap: 12,
      leafColor: "#A9A452",
      desc: "L'eau chasse tout l'air des pores du sol. Privées d'oxygène, la graine ou les jeunes racines ne peuvent plus respirer : elles s'asphyxient, la fermeture stomatique bloque la photosynthèse et les tissus pourrissent.",
      tip: "Un sol vivant a besoin d'environ 25 % d'air ! Aérez à la grelinette sur terre ressuyée, ajoutez du compost structurant et espacez les arrosages.",
    };
  }
  if (light < 30) {
    return {
      state: "file",
      stage: "Étiolation : le plant « file » !",
      stress: true,
      optimal: false,
      photo: Math.round(light * 0.8),
      resp: Math.round(Math.max(30, 82 - Math.abs(water - 55) * 0.8)),
      sap: Math.round(25 + Math.min(35, light * 1.1)),
      leafColor: "#B7C97B",
      desc:
        light === 0
          ? "Dans l'obscurité totale, la photosynthèse est nulle (0 %). La plantule épuise rapidement les réserves de ses cotylédons en s'allongeant démesurément pour chercher le jour."
          : "La graine a bien germé grâce à ses cotylédons, mais sans assez de soleil la photosynthèse tourne au ralenti. La tige s'allonge démesurément, pâle et fragile, pour chercher la lumière.",
      tip: "Placez toujours vos semis en pleine lumière dès la levée (ou en extérieur abrité) pour obtenir des tiges courtes et trapues.",
    };
  }
  if (minerals < 25) {
    const lightFrac = light / 100;
    const minFrac = 0.28 + (minerals / 25) * 0.28;
    return {
      state: "carence",
      stage: "Carence minérale (feuillage pâle)",
      stress: true,
      optimal: false,
      photo: Math.round(lightFrac * minFrac * 100),
      resp: Math.round(Math.max(40, 86 - Math.abs(water - 55) * 0.9)),
      sap: Math.round(28 + minerals * 0.8),
      leafColor: "#C9BA58",
      desc: "La plante capte bien la lumière et le CO₂, mais sans assez de nitrates (NO₃⁻) dans la solution du sol ni de cations retenus sur le complexe argilo-humique (NH₄⁺, Mg²⁺), elle peine à fabriquer sa chlorophylle.",
      tip: "Apportez 1 à 2 cm de compost mûr en surface sur ce sol appauvri (0,5 à 1 cm/an en entretien courant) et paillez pour relancer la vie microbienne.",
    };
  }

  // Modèle multiplicatif (loi des facteurs limitants)
  const tempFactor =
    temp >= 18 && temp <= 26
      ? 1.0
      : temp < 18
      ? 0.72 + ((temp - 15) / 3) * 0.28
      : Math.max(0.62, 1.0 - (temp - 26) * 0.06);
  const tempRespFactor = temp < 18 ? 0.72 + ((temp - 15) / 3) * 0.28 : 1.0;
  const waterFactor =
    water >= 45 && water <= 75
      ? 1.0
      : water < 45
      ? Math.max(0.45, 0.45 + ((water - 22) / 23) * 0.55)
      : Math.max(0.5, 1.0 - ((water - 75) / 10) * 0.45);
  const mineralFactor = 0.42 + (minerals / 100) * 0.58;

  const photo = Math.round(Math.min(100, light * tempFactor * waterFactor * mineralFactor));
  const resp = Math.round(Math.max(25, Math.min(100, (100 - Math.abs(water - 58) * 1.2) * (0.75 + 0.25 * tempRespFactor))));
  const sap = Math.round(Math.min(100, waterFactor * (0.35 + 0.65 * (minerals / 100)) * (0.55 + 0.45 * (light / 100)) * 100));
  const optimal = photo >= 72 && resp >= 72 && sap >= 65 && temp >= 18 && temp <= 26 && water >= 45 && water <= 75;

  return {
    state: optimal ? "floraison" : "croissance",
    stage: optimal
      ? "Croissance & floraison optimales !"
      : "Croissance correcte (perfectible)",
    stress: false,
    optimal,
    photo,
    resp,
    sap,
    leafColor: optimal ? "#4D8B49" : "#6E9E58",
    desc: optimal
      ? "Tous les rouages biologiques tournent de concert : sève brute abondante, photosynthèse vigoureuse, racines oxygénées et nodosités actives. La plante fleurit et forme ses gousses !"
      : "Le jeune plant pousse et fabrique ses sucres, mais un léger ajustement de température, d'arrosage, de lumière ou de fertilité lui permettrait de fleurir pleinement.",
    tip: optimal
      ? "Maintenez un paillage au pied pour garder cette humidité régulière et nourrir le sol vivant toute la saison."
      : "Visez 18–26 °C, 50–70 % d'humidité, plein soleil (≥ 85 %) et un sol fertile bien pourvu en matière organique (curseur richesse ≥ 75 % ; soit 4 à 6 % de matière organique réelle au jardin).",
  };
}

const PLANT_PLATES = {
  sec: {
    file: "atelier-plante-graine.webp",
    alt: "Coupe aquarelle d'une graine de haricot en quiescence (vie ralentie) dans un sol sec",
  },
  froid: {
    file: "atelier-plante-graine.webp",
    alt: "Coupe aquarelle d'une graine de haricot bloquée dans un sol trop froid",
  },
  noye: {
    file: "atelier-plante-noye.webp",
    alt: "Coupe aquarelle d'un sol gorgé d'eau où la graine manque d'oxygène",
  },
  file: {
    file: "atelier-plante-file.webp",
    alt: "Coupe aquarelle d'une jeune pousse de haricot filée et pâle par manque de lumière",
  },
  carence: {
    file: "atelier-plante-carence.webp",
    alt: "Coupe aquarelle d'un jeune plant de haricot au feuillage jauni par carence minérale",
  },
  croissance: {
    file: "atelier-plante-floraison.webp",
    alt: "Coupe aquarelle d'un plant de haricot sain en pleine croissance avec racines et nodosités",
  },
  floraison: {
    file: "atelier-plante-floraison.webp",
    alt: "Coupe aquarelle d'un plant de haricot vigoureux en fleurs et jeunes gousses avec nodosités racinaires",
  },
};

function renderPlantSvg(evalRes, temp, water, light) {
  const plate = PLANT_PLATES[evalRes.state] || PLANT_PLATES.floraison;
  const tone = evalRes.optimal ? "is-ok" : evalRes.stress ? "is-danger" : "is-warn";
  const imgClass = evalRes.state === "froid" ? "is-cold" : "";
  return `
    <div class="atelier-plate-stage ${imgClass}" role="img" aria-label="Simulation visuelle de la plante : ${evalRes.stage}">
      <img
        src="/static/img/${plate.file}"
        alt="${plate.alt}"
        width="900"
        height="672"
        loading="lazy"
        decoding="async"
      />
      <div class="atelier-plate-pills is-top">
        <span class="atelier-pill ${tone}">${evalRes.stage}</span>
      </div>
      <div class="atelier-plate-pills is-bottom">
        <span class="atelier-pill is-neutral">🌡 ${temp} °C</span>
        <span class="atelier-pill is-neutral">💧 ${water} %</span>
        <span class="atelier-pill is-neutral">☀ ${light} %</span>
      </div>
    </div>
  `;
}

function mountPlanteWidget() {
  const host = document.querySelector('[data-widget="croissance-plante"]');
  if (!host) return;

  let temp = 20;
  let water = 60;
  let light = 85;
  let minerals = 75;
  let sawStress = false;
  let sawOptimal = false;
  let challengeDone = isExerciseCompletedLocal("croissance-plante");

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Atelier interactif • Biologie végétale</p>
        <h3>Simulateur de germination &amp; croissance</h3>
      </div>
      <span class="lab-badge ${challengeDone ? "is-done" : ""}" id="plante-status-badge" aria-live="polite">
        ${challengeDone ? "✓ Atelier validé" : "Défi en cours"}
      </span>
    </div>

    <div class="bocal-presets" role="group" aria-label="Scénarios de culture">
      ${PRESETS.map(
        (p, i) =>
          `<button type="button" class="preset-btn ${i === 0 ? "is-active" : ""}" aria-pressed="${i === 0 ? "true" : "false"}" data-plant-preset="${p.id}">${p.label}</button>`
      ).join("")}
    </div>

    <div class="bocal-grid">
      <div class="bocal-jar-panel" id="plante-svg-wrap"></div>

      <div class="bocal-controls">
        <div class="slider-row">
          <label for="pl-temp"><span>Température du sol</span><strong id="pl-temp-val">20 °C</strong></label>
          <input id="pl-temp" type="range" min="4" max="32" value="20">
        </div>
        <div class="slider-row">
          <label for="pl-water"><span>Humidité du sol</span><strong id="pl-water-val">60 %</strong></label>
          <input id="pl-water" type="range" min="0" max="100" value="60">
        </div>
        <div class="slider-row">
          <label for="pl-light"><span>Lumière solaire</span><strong id="pl-light-val">85 %</strong></label>
          <input id="pl-light" type="range" min="0" max="100" value="85">
        </div>
        <div class="slider-row">
          <label for="pl-minerals"><span>Richesse minérale &amp; humus (N-P-K)</span><strong id="pl-minerals-val">75 %</strong></label>
          <input id="pl-minerals" type="range" min="0" max="100" value="75">
        </div>
      </div>
    </div>

    <div class="bocal-diagnosis" style="grid-template-columns: 1fr;" aria-live="polite">
      <div>
        <h4 class="diag-title" id="pl-stage"></h4>
        <p class="diag-desc" id="pl-desc"></p>
        <div class="gauges" style="grid-template-columns: repeat(3, minmax(0, 1fr));">
          <div class="gauge-item">
            <span>Photosynthèse</span>
            <div class="gauge-bar" id="pl-bar-photo" role="progressbar" aria-label="Photosynthèse" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="gauge-fill" id="pl-g-photo"></div></div>
          </div>
          <div class="gauge-item">
            <span>Respiration racinaire</span>
            <div class="gauge-bar" id="pl-bar-resp" role="progressbar" aria-label="Respiration racinaire" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="gauge-fill" id="pl-g-resp"></div></div>
          </div>
          <div class="gauge-item">
            <span>Flux de sève</span>
            <div class="gauge-bar" id="pl-bar-sap" role="progressbar" aria-label="Flux de sève" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="gauge-fill" id="pl-g-sap"></div></div>
          </div>
        </div>
        <p style="margin:0.65rem 0 0;font-size:0.92rem;"><strong>Conseil maraîcher :</strong> <span id="pl-tip"></span></p>
      </div>
    </div>

    <div class="bocal-challenge ${challengeDone ? "is-solved" : ""}" id="pl-challenge-box" aria-live="polite">
      <span id="pl-challenge-text"></span>
    </div>
  `;

  const elTemp = host.querySelector("#pl-temp");
  const elWater = host.querySelector("#pl-water");
  const elLight = host.querySelector("#pl-light");
  const elMinerals = host.querySelector("#pl-minerals");

  function update(fromInteraction = false) {
    host.querySelector("#pl-temp-val").textContent = `${temp} °C`;
    host.querySelector("#pl-water-val").textContent = `${water} %`;
    host.querySelector("#pl-light-val").textContent = `${light} %`;
    host.querySelector("#pl-minerals-val").textContent = `${minerals} %`;

    const res = evaluatePlant(temp, water, light, minerals);
    host.querySelector("#plante-svg-wrap").innerHTML = renderPlantSvg(res, temp, water, light);
    host.querySelector("#pl-stage").textContent = res.stage;
    host.querySelector("#pl-desc").textContent = res.desc;
    host.querySelector("#pl-tip").textContent = res.tip;
    host.querySelector("#pl-g-photo").style.width = `${res.photo}%`;
    host.querySelector("#pl-g-resp").style.width = `${res.resp}%`;
    host.querySelector("#pl-g-sap").style.width = `${res.sap}%`;
    host.querySelector("#pl-bar-photo").setAttribute("aria-valuenow", String(res.photo));
    host.querySelector("#pl-bar-resp").setAttribute("aria-valuenow", String(res.resp));
    host.querySelector("#pl-bar-sap").setAttribute("aria-valuenow", String(res.sap));

    if (fromInteraction) {
      if (res.stress) sawStress = true;
      if (sawStress && res.optimal) sawOptimal = true;
    }

    const box = host.querySelector("#pl-challenge-box");
    const txt = host.querySelector("#pl-challenge-text");
    const badge = host.querySelector("#plante-status-badge");

    if (!challengeDone && sawStress && sawOptimal) {
      challengeDone = true;
      recordExerciseComplete("croissance-plante", { completed: true });
    }

    if (challengeDone) {
      box.classList.add("is-solved");
      badge.classList.add("is-done");
      badge.textContent = "✓ Atelier validé";
      txt.innerHTML =
        "<strong>✓ Bravo !</strong> Vous avez diagnostiqué un stress biologique puis rétabli l'équilibre complet jusqu'à la floraison.";
    } else {
      txt.innerHTML = `<strong>Mini-défi pratique :</strong> observez d'abord un <em>stress</em> (froid, manque de lumière ou sol noyé : ${
        sawStress ? "✓ observé" : "à tester"
      }), puis rétablissez une <em>croissance optimale</em> (${
        sawOptimal ? "✓ atteinte" : "à obtenir"
      }) pour valider cet atelier.`;
    }
  }

  [
    [elTemp, (v) => (temp = v)],
    [elWater, (v) => (water = v)],
    [elLight, (v) => (light = v)],
    [elMinerals, (v) => (minerals = v)],
  ].forEach(([el, set]) => {
    el.addEventListener("input", () => {
      set(Number(el.value));
      host.querySelectorAll("[data-plant-preset]").forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });
      update(true);
    });
  });

  host.querySelectorAll("[data-plant-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS.find((item) => item.id === btn.dataset.plantPreset);
      if (!p) return;
      temp = p.temp;
      water = p.water;
      light = p.light;
      minerals = p.minerals;
      elTemp.value = String(temp);
      elWater.value = String(water);
      elLight.value = String(light);
      elMinerals.value = String(minerals);
      host.querySelectorAll("[data-plant-preset]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      update(true);
    });
  });

  update(false);
}

document.addEventListener("DOMContentLoaded", mountPlanteWidget);
