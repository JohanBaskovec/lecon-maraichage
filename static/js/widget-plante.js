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
      stage: "Graine en dormance (manque d'eau)",
      stress: true,
      optimal: false,
      photo: 0,
      resp: 25,
      sap: 5,
      leafColor: "#639A58",
      desc: "Sans eau pour franchir le micropyle, les enzymes de la graine restent inactives. Le tégument protège l'embryon en attendant la prochaine pluie.",
      tip: "Arrosez en pluie fine (pomme vers le haut) et maintenez la terre fraîche comme une éponge essorée jusqu'à la levée.",
    };
  }
  if (water > 85) {
    return {
      state: "noye",
      stage: "Asphyxie racinaire (excès d'eau)",
      stress: true,
      optimal: false,
      photo: 15,
      resp: 8,
      sap: 18,
      leafColor: "#A9A452",
      desc: "L'eau chasse tout l'air des pores du sol. Privées d'oxygène, la graine ou les jeunes racines ne peuvent plus respirer : elles s'asphyxient et risquent de pourrir.",
      tip: "Un sol vivant a besoin de 25 % d'air ! Aérez à la grelinette, ajoutez du compost structurant et espacez les arrosages.",
    };
  }
  if (temp < 13) {
    return {
      state: "froid",
      stage: "Germination bloquée (sol trop froid)",
      stress: true,
      optimal: false,
      photo: 0,
      resp: 18,
      sap: 10,
      leafColor: "#639A58",
      desc: `À ${temp} °C, le haricot est sous son seuil thermique (~15 °C). La graine gonfle d'eau mais ne démarre pas, ce qui l'expose aux champignons du sol.`,
      tip: "Patientez jusqu'en mai (ou semez des légumes de climat frais comme les petits pois, radis ou épinards qui lèvent dès 5 °C).",
    };
  }
  if (light < 30) {
    return {
      state: "file",
      stage: "Étiolation : le plant « file » !",
      stress: true,
      optimal: false,
      photo: 22,
      resp: 78,
      sap: 55,
      leafColor: "#B7C97B",
      desc: "La graine a bien germé grâce à ses cotylédons, mais sans assez de soleil la photosynthèse tourne au ralenti. La tige s'allonge démesurément, pâle et fragile, pour chercher la lumière.",
      tip: "Placez toujours vos semis en pleine lumière dès la levée (ou en extérieur abrité) pour obtenir des tiges courtes et trapues.",
    };
  }
  if (minerals < 25) {
    return {
      state: "carence",
      stage: "Carence minérale (feuillage pâle)",
      stress: true,
      optimal: false,
      photo: 45,
      resp: 80,
      sap: 48,
      leafColor: "#C9BA58",
      desc: "La plante capte bien la lumière et le CO₂, mais sans assez d'azote (N) ni de magnésium (Mg) disponibles sur le complexe argilo-humique, elle peine à fabriquer sa chlorophylle.",
      tip: "Apportez 2 à 3 cm de compost mûr en surface et paillez pour relancer la vie microbienne et le garde-manger minéral.",
    };
  }

  const tempScore = temp >= 16 && temp <= 27 ? 100 : 68;
  const waterScore = water >= 45 && water <= 75 ? 100 : 72;
  const photo = Math.round(Math.min(100, (light * 0.65 + minerals * 0.2 + tempScore * 0.15)));
  const resp = Math.round(Math.min(100, 100 - Math.abs(water - 55) * 1.1));
  const sap = Math.round((waterScore * 0.5 + minerals * 0.5));
  const optimal = photo >= 72 && resp >= 72 && sap >= 65 && temp >= 16 && temp <= 27;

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
      : "Le jeune plant pousse et fabrique ses sucres, mais un léger ajustement de température, d'arrosage ou de lumière lui permettrait de fleurir pleinement.",
    tip: optimal
      ? "Maintenez un paillage au pied pour garder cette humidité régulière et nourrir le sol vivant toute la saison."
      : "Visez 18–24 °C, 50–70 % d'humidité, plein soleil (> 70 %) et un sol riche en humus (> 55 %).",
  };
}

function renderPlantSvg(evalRes, temp, water, light) {
  const skyOpacity = (0.25 + (light / 100) * 0.75).toFixed(2);
  const soilColor =
    water < 25 ? "#C9AE8B" : water > 85 ? "#3E2C1E" : "#6B4E35";
  const soilTextColor = water < 25 ? "#2E2013" : "#FFFDF8";
  const puddle =
    water > 85
      ? `<rect x="16" y="164" width="188" height="10" rx="4" fill="#5D92A8" opacity="0.72"/>`
      : "";

  let plantGraphic = "";
  if (evalRes.state === "sec" || evalRes.state === "froid") {
    plantGraphic = `
      <ellipse cx="110" cy="196" rx="11" ry="7" fill="#B67749" stroke="#5A341C" stroke-width="1.8"/>
      <text x="110" y="226" text-anchor="middle" font-size="11" font-weight="700" fill="${soilTextColor}">Graine endormie</text>
    `;
  } else if (evalRes.state === "noye") {
    plantGraphic = `
      <ellipse cx="110" cy="196" rx="12" ry="8" fill="#6F5B48" stroke="#3A281A" stroke-width="1.8"/>
      <path d="M 110 204 C 108 214, 114 220, 108 228" stroke="#9B8C78" stroke-width="2" fill="none"/>
      <circle cx="94" cy="186" r="3" fill="#7AB3C7" opacity="0.8"/>
      <circle cx="128" cy="192" r="2.5" fill="#7AB3C7" opacity="0.8"/>
      <text x="110" y="242" text-anchor="middle" font-size="11" font-weight="700" fill="#FFFDF8">Manque d'O₂</text>
    `;
  } else if (evalRes.state === "file") {
    plantGraphic = `
      <!-- Weak shallow roots -->
      <path d="M 110 172 L 110 205 M 110 184 L 96 198 M 110 188 L 122 200" stroke="#E5D7BC" stroke-width="2" fill="none"/>
      <!-- Very tall, skinny pale curved stem -->
      <path d="M 110 172 C 110 130, 122 92, 98 56" stroke="#A6BD74" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="88" cy="54" rx="12" ry="6" transform="rotate(-20 88 54)" fill="${evalRes.leafColor}" stroke="#5C7038" stroke-width="1.4"/>
      <ellipse cx="106" cy="50" rx="12" ry="6" transform="rotate(20 106 50)" fill="${evalRes.leafColor}" stroke="#5C7038" stroke-width="1.4"/>
    `;
  } else {
    const scale = evalRes.state === "floraison" ? 1 : evalRes.state === "carence" ? 0.78 : 0.88;
    const blossoms =
      evalRes.state === "floraison"
        ? `
          <circle cx="98" cy="96" r="5" fill="#FFFDF8" stroke="#C8A96B" stroke-width="1.3"/>
          <circle cx="122" cy="88" r="5" fill="#FFFDF8" stroke="#C8A96B" stroke-width="1.3"/>
          <path d="M 118 114 C 126 126, 128 142, 122 152" stroke="#3D7344" stroke-width="5.5" stroke-linecap="round" fill="none"/>
          <path d="M 101 120 C 94 132, 92 144, 96 154" stroke="#4D8B49" stroke-width="5" stroke-linecap="round" fill="none"/>
        `
        : "";
    plantGraphic = `
      <!-- Branching roots + nodules -->
      <g stroke="#EFE1C6" stroke-width="2.4" fill="none" stroke-linecap="round">
        <path d="M 110 172 L 110 238"/>
        <path d="M 110 186 C 90 198, 76 212, 66 228"/>
        <path d="M 110 190 C 130 202, 144 214, 154 230"/>
        <path d="M 110 212 C 94 224, 84 234, 78 244"/>
        <path d="M 110 216 C 124 226, 134 236, 140 245"/>
      </g>
      <circle cx="88" cy="204" r="3" fill="#DEC79A"/>
      <circle cx="132" cy="208" r="3" fill="#DEC79A"/>
      <circle cx="100" cy="222" r="2.8" fill="#DEC79A"/>

      <!-- Sturdy stem & foliage -->
      <g transform="translate(110 172) scale(${scale}) translate(-110 -172)">
        <path d="M 110 172 L 110 74" stroke="#3D7344" stroke-width="6.5" stroke-linecap="round"/>
        <!-- Leaves -->
        <path d="M 108 132 C 80 112, 56 116, 54 132 C 66 148, 90 148, 108 132 Z" fill="${evalRes.leafColor}" stroke="#2F5938" stroke-width="1.6"/>
        <path d="M 112 126 C 140 106, 164 110, 166 126 C 154 142, 130 142, 112 126 Z" fill="${evalRes.leafColor}" stroke="#2F5938" stroke-width="1.6"/>
        <path d="M 108 98 C 84 76, 66 80, 64 96 C 78 110, 96 110, 108 98 Z" fill="${evalRes.leafColor}" stroke="#2F5938" stroke-width="1.6"/>
        <path d="M 112 94 C 136 72, 154 76, 156 92 C 142 106, 124 106, 112 94 Z" fill="${evalRes.leafColor}" stroke="#2F5938" stroke-width="1.6"/>
        <path d="M 110 76 C 96 54, 104 42, 110 42 C 116 42, 124 54, 110 76 Z" fill="${evalRes.leafColor}" stroke="#2F5938" stroke-width="1.6"/>
        ${blossoms}
      </g>
    `;
  }

  return `
    <svg viewBox="0 0 220 260" width="220" height="260" role="img" aria-label="Simulation visuelle de la plante : ${evalRes.stage}">
      <!-- Sky -->
      <rect x="12" y="10" width="196" height="162" rx="10" fill="#EDF4EA" opacity="${skyOpacity}" stroke="#D5CBB8" stroke-width="1.5"/>
      <!-- Sun -->
      <circle cx="42" cy="38" r="${(10 + light * 0.1).toFixed(1)}" fill="#F2C85B" opacity="${(0.18 + (light / 100) * 0.82).toFixed(2)}"/>
      <!-- Temp badge -->
      <rect x="150" y="20" width="46" height="22" rx="11" fill="#FFFDF8" stroke="#D5CBB8"/>
      <text x="173" y="35" text-anchor="middle" font-size="11" font-weight="700" fill="#3A312A">${temp} °C</text>
      <!-- Soil cutaway -->
      <rect x="12" y="170" width="196" height="80" rx="10" fill="${soilColor}" stroke="#5A422E" stroke-width="1.5"/>
      ${puddle}
      ${plantGraphic}
    </svg>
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
