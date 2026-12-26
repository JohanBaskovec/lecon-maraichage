import {
  isExerciseCompletedLocal,
  loadGardenProfileLocal,
  recordExerciseComplete,
  saveGardenProfilePatch,
} from "./app.js";

const PRESETS = [
  { id: "franc", label: "Sol franc (idéal)", sand: 40, silt: 40, clay: 20 },
  { id: "argile", label: "Terre très argileuse", sand: 20, silt: 25, clay: 55 },
  { id: "sable", label: "Sol sableux léger", sand: 78, silt: 14, clay: 8 },
  { id: "limon", label: "Sol limoneux battant", sand: 15, silt: 72, clay: 13 },
];

function classifySoil(sand, silt, clay) {
  if (clay >= 40) {
    return {
      key: "argileux",
      name: "Sol argileux (lourd)",
      desc: "Très riche en réserve d'eau et d'éléments nutritifs, mais collant sous la pluie et long à se réchauffer au printemps.",
      water: 92,
      drainage: 24,
      advice: [
        "Privilégiez une grelinette à 4 dents (plus maniable que 5 dents en terre lourde).",
        "Ne travaillez jamais ce sol mouillé : attendez toujours qu'il soit bien ressuyé.",
        "Apportez du compost mûr en surface et un paillage carboné pour favoriser la vie des vers de terre.",
      ],
    };
  }
  if (clay >= 27 && sand >= 45) {
    return {
      key: "argilo-sableux",
      profileKey: "argileux",
      name: "Sol argilo-sableux (cohérent et drainant)",
      desc: "Association de sable grossier et d'une forte part d'argile : bonne réserve nutritive et drainage meilleur qu'une argile pure, mais durcit fortement en séchant.",
      water: 68,
      drainage: 62,
      advice: [
        "Apportez régulièrement du compost mûr en surface pour nourrir le complexe argilo-humique.",
        "Maintenez un paillage continu dès le printemps pour éviter qu'il ne prenne en masse au soleil.",
        "Passez la grelinette sur terre fraîche bien ressuyée (jamais détrempée ni sèche comme du béton).",
      ],
    };
  }
  if (clay >= 27 && sand <= 20) {
    return {
      key: "limono-argileux",
      profileKey: "argileux",
      name: "Sol argilo-limoneux (fertile et soutenu)",
      desc: "Très forte part de limon associée à l'argile : excellente réserve d'eau et belle fertilité naturelle ; demande simplement de la vigilance sur l'humidité avant de passer la grelinette.",
      water: 84,
      drainage: 44,
      advice: [
        "Très bon sol pour les légumes gourmands (choux, courges, tomates, poireaux).",
        "Aérez à la grelinette au printemps sur terre ressuyée et évitez tout piétinement des planches.",
        "Un paillage continu évite à la fois la battance hivernale et les fissures de sécheresse en été.",
      ],
    };
  }
  if (clay >= 27) {
    return {
      key: "franc-argileux",
      profileKey: "argileux",
      name: "Sol franc argileux (équilibré et riche)",
      desc: "Mélange équilibré d'argile, de sable et de limon : excellente fertilité et bonne réserve d'eau, plus souple qu'une argile pure tout en restant sensible au travail sur terre mouillée.",
      water: 80,
      drainage: 52,
      advice: [
        "Très bon sol polyvalent, notamment pour les légumes gourmands (choux, courges, tomates, poireaux).",
        "Aérez à la grelinette sur terre bien ressuyée (jamais détrempée) et ne marchez pas sur les planches.",
        "Entretenez sa structure grumeleuse avec un apport sobre de compost mûr et un paillage estival.",
      ],
    };
  }
  if (sand >= 70 && silt + 2 * clay <= 30) {
    return {
      key: "sableux",
      name: "Sol sableux (léger)",
      desc: "Très facile à travailler et rapide à réchauffer au printemps, mais il laisse filer l'eau et les nutriments comme une passoire.",
      water: 26,
      drainage: 95,
      advice: [
        "L'humus est votre meilleur allié : apportez du compost bien décomposé chaque saison.",
        "Paillez généreusement (foin, paille, feuilles mortes) pour freiner l'évaporation estivale.",
        "Arrosez un peu plus souvent mais sans excès, pour éviter de lessiver les éléments nutritifs.",
      ],
    };
  }
  if ((sand > 52 && clay >= 20) || (clay >= 20 && silt < 28)) {
    return {
      key: "sablo-argileux",
      profileKey: "sableux",
      name: "Sol sablo-argileux (filtrant mais cohérent)",
      desc: "Dominé par le sable mais structuré par une part notable d'argile (≥ 20 %) : il se réchauffe vite et draine bien, tout en gardant un peu mieux les nutriments qu'un sable pur — attention toutefois au durcissement en période sèche.",
      water: 52,
      drainage: 76,
      advice: [
        "Apportez régulièrement du compost mûr en surface pour nourrir le complexe argilo-humique.",
        "Maintenez un paillage continu dès le printemps pour éviter qu'il ne prenne en masse au soleil.",
        "Aérez doucement à la grelinette sur terre fraîche (ni sèche comme du béton, ni détrempée).",
      ],
    };
  }
  if (sand > 52 || (clay < 7 && silt < 50)) {
    return {
      key: "sablo-limoneux",
      profileKey: "sableux",
      name: "Sol sablo-limoneux (léger et filtrant)",
      desc: "Souple, précoce et très facile à travailler au printemps, mais pauvre en argile : il se dessèche vite et retient modérément les éléments nutritifs.",
      water: 44,
      drainage: 86,
      advice: [
        "Fractionnez vos apports de compost mûr pour enrichir progressivement la réserve en humus.",
        "Couvrez le sol d'un paillage organique épais dès la fin du printemps pour limiter le dessèchement.",
        "Idéal pour carottes, radis et pommes de terre primeurs, à condition d'arroser régulièrement.",
      ],
    };
  }
  if (silt > 50 || (clay < 7 && silt >= 50)) {
    return {
      key: "limoneux",
      name: "Sol limoneux (soyeux mais battant)",
      desc: "Fertile et très agréable à travailler à la main, mais dominé par les limons fins et sensible à la « battance » (d'autant plus que la part d'argile ou d'humus est faible) : la pluie forme une croûte dure s'il reste nu.",
      water: 70,
      drainage: 56,
      advice: [
        "Gardez la surface couverte en permanence (paillage ou engrais vert) pour amortir les gouttes de pluie.",
        "Évitez d'affiner la terre en poudre trop fine au râteau avant un orage.",
        "Un apport régulier de compost renforce la stabilité des petits grumeaux.",
      ],
    };
  }
  // Exact USDA Loam ("sol franc"): 7 <= clay < 27, sand <= 52, 28 <= silt <= 50
  return {
    key: "franc",
    name: "Sol franc / équilibré (idéal pour le maraîchage)",
    desc: "Le meilleur des trois mondes : il garde l'humidité sans asphyxier les racines, se réchauffe vite et se travaille facilement à la main.",
    water: 74,
    drainage: 74,
    advice: [
      "Idéal pour la quasi-totalité des légumes, des carottes droites aux laitues tendres.",
      "Entretenez cet équilibre avec 0,5 à 1 cm de compost mûr par an (2,5 à 6 kg/m²) en surface.",
      "Une grelinette à 5 dents permet d'aérer vos planches très rapidement sans effort.",
    ],
  };
}

function normalizePercentages(sand, silt, clay) {
  const sum = sand + silt + clay;
  if (sum === 0) return { sandPct: 34, siltPct: 33, clayPct: 33 };
  const parts = [
    { key: "sandPct", exact: (sand / sum) * 100 },
    { key: "siltPct", exact: (silt / sum) * 100 },
    { key: "clayPct", exact: (clay / sum) * 100 },
  ].map((item) => ({
    key: item.key,
    val: Math.floor(item.exact),
    rem: item.exact - Math.floor(item.exact),
  }));
  let left = 100 - parts.reduce((acc, p) => acc + p.val, 0);
  parts.sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < left; i++) {
    parts[i].val += 1;
  }
  const out = {};
  for (const p of parts) out[p.key] = p.val;
  return out;
}

function mountBocalWidget() {
  const host = document.querySelector('[data-widget="test-bocal"]');
  if (!host) return;

  const savedSoil = loadGardenProfileLocal().soil_type;
  const presetBySoil = {
    franc: PRESETS[0],
    argileux: PRESETS[1],
    sableux: PRESETS[2],
    limoneux: PRESETS[3],
  };
  const initPreset = presetBySoil[savedSoil] || PRESETS[0];

  // Raw heights in arbitrary units (normalized to 100%)
  let rawSand = initPreset.sand;
  let rawSilt = initPreset.silt;
  let rawClay = initPreset.clay;
  let visitedFranc = false;
  let visitedArgile = false;
  let challengeDone = isExerciseCompletedLocal("test-bocal");

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Atelier interactif • Simulateur de sol</p>
        <h3>Interpréter votre « test du bocal »</h3>
      </div>
      <span class="lab-badge ${challengeDone ? "is-done" : ""}" id="bocal-status-badge" aria-live="polite">
        ${challengeDone ? "✓ Atelier validé" : "Défi en cours"}
      </span>
    </div>

    <div class="bocal-presets" role="group" aria-label="Exemples de sols types">
      ${PRESETS.map(
        (p) =>
          `<button type="button" class="preset-btn ${p.id === initPreset.id ? "is-active" : ""}" aria-pressed="${p.id === initPreset.id ? "true" : "false"}" data-preset="${p.id}">${p.label}</button>`
      ).join("")}
    </div>

    <div class="bocal-grid">
      <div class="bocal-jar-panel">
        <svg viewBox="0 0 180 235" width="180" height="235" role="img" aria-label="Bocal de sédimentation animé">
          <!-- Lid -->
          <rect x="46" y="10" width="88" height="16" rx="4" fill="#B5AA9A" stroke="#5A4E41" stroke-width="2"/>
          <rect x="52" y="26" width="76" height="10" fill="#D9CFC0" stroke="#5A4E41" stroke-width="1.6"/>
          <!-- Jar glass body -->
          <path d="M 52 36 Q 30 46, 30 68 L 30 202 Q 30 220, 48 220 L 132 220 Q 150 220, 150 202 L 150 68 Q 150 46, 128 36 Z"
                fill="#F7F3E8" stroke="#5A4E41" stroke-width="2.2"/>
          <defs>
            <clipPath id="jar-clip">
              <path d="M 33 68 L 33 201 Q 33 217, 49 217 L 131 217 Q 147 217, 147 201 L 147 68 Q 147 50, 128 40 L 52 40 Q 33 50, 33 68 Z"/>
            </clipPath>
          </defs>
          <g clip-path="url(#jar-clip)">
            <!-- Water -->
            <rect x="30" y="54" width="120" height="166" fill="#E8E1CC"/>
            <!-- Floating light plant debris -->
            <ellipse cx="62" cy="59" rx="7" ry="2.2" fill="#4A3726"/>
            <ellipse cx="96" cy="58" rx="9" ry="2.3" fill="#3E2E1F"/>
            <ellipse cx="122" cy="60" rx="5" ry="2" fill="#4A3726"/>
            <!-- Clay layer (top of sediment) -->
            <rect id="jar-clay" x="30" y="100" width="120" height="24" fill="#9A5438"/>
            <!-- Silt layer (middle) -->
            <rect id="jar-silt" x="30" y="124" width="120" height="48" fill="#A68763"/>
            <!-- Sand layer (bottom) -->
            <rect id="jar-sand" x="30" y="172" width="120" height="48" fill="#D1B27A"/>
          </g>
          <!-- Glass specular shine -->
          <path d="M 44 68 L 44 198" stroke="rgba(255,255,255,0.65)" stroke-width="4" stroke-linecap="round"/>
        </svg>
        <div class="bocal-legend">
          <span><i class="bocal-dot" style="background:#9A5438"></i>Argile</span>
          <span><i class="bocal-dot" style="background:#A68763"></i>Limon</span>
          <span><i class="bocal-dot" style="background:#D1B27A"></i>Sable</span>
        </div>
      </div>

      <div class="bocal-controls">
        <p style="margin:0;font-size:0.94rem;color:var(--ink-soft);">
          Déplacez les curseurs selon la hauteur de chaque couche mesurée dans votre bocal (les proportions s'ajustent automatiquement à 100 %) :
        </p>
        <div class="slider-row">
          <label for="slider-sand">
            <span>Couche du bas — Sable</span>
            <strong id="val-sand">40 %</strong>
          </label>
          <input id="slider-sand" type="range" min="0" max="100" value="40">
        </div>
        <div class="slider-row">
          <label for="slider-silt">
            <span>Couche du milieu — Limon</span>
            <strong id="val-silt">40 %</strong>
          </label>
          <input id="slider-silt" type="range" min="0" max="100" value="40">
        </div>
        <div class="slider-row">
          <label for="slider-clay">
            <span>Couche du haut — Argile</span>
            <strong id="val-clay">20 %</strong>
          </label>
          <input id="slider-clay" type="range" min="0" max="100" value="20">
        </div>
      </div>
    </div>

    <div class="bocal-diagnosis" aria-live="polite">
      <div>
        <h4 class="diag-title" id="diag-name"></h4>
        <p class="diag-desc" id="diag-desc"></p>
        <div class="gauges">
          <div class="gauge-item">
            <span>Rétention d'eau</span>
            <div class="gauge-bar" id="bar-water" role="progressbar" aria-label="Rétention d'eau" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="gauge-fill" id="gauge-water"></div></div>
          </div>
          <div class="gauge-item">
            <span>Drainage &amp; aération</span>
            <div class="gauge-bar" id="bar-drain" role="progressbar" aria-label="Drainage et aération" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="gauge-fill" id="gauge-drain"></div></div>
          </div>
        </div>
        <ul class="diag-advice" id="diag-advice"></ul>
      </div>

      <div style="text-align:center;">
        <svg viewBox="0 0 210 190" width="200" height="180" role="img" aria-label="Triangle simplifié des textures du sol">
          <!-- Equilateral texture triangle: Top=100% Clay (105,18), BottomLeft=100% Sand (22,162), BottomRight=100% Silt (188,162) -->
          <polygon points="105,18 22,162 188,162" fill="#FBF8F1" stroke="#5A4E41" stroke-width="1.8"/>
          <!-- Ideal loam zone highlight: exact barycentric USDA Loam pentagon (clay 7–27%, sand ≤52%, silt 28–50%) -->
          <polygon points="90.9,123.1 127.4,123.1 110.8,151.9 95.9,151.9 85.1,133.2" fill="#DCEBD7" opacity="0.85"/>
          <!-- Exact 40% clay threshold line: y = 162 - 0.40 * (162 - 18) = 104.4 -->
          <line x1="55.2" y1="104.4" x2="154.8" y2="104.4" stroke="#C9BAA2" stroke-dasharray="3 3"/>
          <!-- Labels -->
          <text x="105" y="13" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--terracotta)">100 % Argile</text>
          <text x="24" y="178" text-anchor="start" font-size="10.5" font-weight="700" fill="var(--ochre)">Sable</text>
          <text x="186" y="178" text-anchor="end" font-size="10.5" font-weight="700" fill="var(--ink-soft)">Limon</text>
          <text x="106" y="140" text-anchor="middle" font-size="8.8" font-weight="600" fill="#2F5938">Sol franc</text>
          <!-- Crosshair marker -->
          <circle id="tri-point" cx="105" cy="126" r="6" fill="#A6492E" stroke="#fff" stroke-width="2"/>
        </svg>
        <div style="font-size:0.78rem;color:var(--ink-muted);">Triangle des textures</div>
      </div>
    </div>

    <div class="bocal-challenge ${challengeDone ? "is-solved" : ""}" id="bocal-challenge-box" aria-live="polite">
      <span id="bocal-challenge-text"></span>
    </div>

    <div class="lab-actions-row" style="margin-top:0.85rem">
      <button type="button" class="btn btn-secondary btn-sm" id="bocal-save-soil-btn">Enregistrer cette texture dans Mon Potager</button>
      <span class="plan-saved-note" id="bocal-save-status" role="status" aria-live="polite"></span>
    </div>
  `;

  const sSand = host.querySelector("#slider-sand");
  const sSilt = host.querySelector("#slider-silt");
  const sClay = host.querySelector("#slider-clay");
  if (sSand) sSand.value = String(rawSand);
  if (sSilt) sSilt.value = String(rawSilt);
  if (sClay) sClay.value = String(rawClay);

  let lastSoilKey = initPreset.id === "argile" ? "argileux" : initPreset.id === "sable" ? "sableux" : initPreset.id === "limon" ? "limoneux" : "franc";
  const saveSoilBtn = host.querySelector("#bocal-save-soil-btn");
  const saveSoilStatus = host.querySelector("#bocal-save-status");
  saveSoilBtn?.addEventListener("click", async () => {
    saveSoilBtn.disabled = true;
    await saveGardenProfilePatch({ soil_type: lastSoilKey });
    saveSoilBtn.disabled = false;
    if (saveSoilStatus) {
      saveSoilStatus.textContent = "✓ Texture enregistrée dans votre profil Mon Potager !";
    }
  });

  function update(fromInteraction = false) {
    const { sandPct, siltPct, clayPct } = normalizePercentages(rawSand, rawSilt, rawClay);
    const soilDiag = classifySoil(sandPct, siltPct, clayPct);
    lastSoilKey = soilDiag.profileKey || soilDiag.key;

    host.querySelector("#val-sand").textContent = `${sandPct} %`;
    host.querySelector("#val-silt").textContent = `${siltPct} %`;
    host.querySelector("#val-clay").textContent = `${clayPct} %`;

    // Update SVG jar layers (total sediment height = 128px, bottom at y=218)
    const totalH = 128;
    const bottomY = 218;
    const sandH = (sandPct / 100) * totalH;
    const siltH = (siltPct / 100) * totalH;
    const clayH = (clayPct / 100) * totalH;

    const jarSand = host.querySelector("#jar-sand");
    const jarSilt = host.querySelector("#jar-silt");
    const jarClay = host.querySelector("#jar-clay");

    jarSand.setAttribute("y", String(bottomY - sandH));
    jarSand.setAttribute("height", String(sandH + 2));

    jarSilt.setAttribute("y", String(bottomY - sandH - siltH));
    jarSilt.setAttribute("height", String(siltH + 1));

    jarClay.setAttribute("y", String(bottomY - sandH - siltH - clayH));
    jarClay.setAttribute("height", String(clayH + 1));

    // Update barycentric coordinate on triangle:
    // Clay=(105,18), Sand=(22,162), Silt=(188,162)
    const cx = (clayPct * 105 + sandPct * 22 + siltPct * 188) / 100;
    const cy = (clayPct * 18 + sandPct * 162 + siltPct * 162) / 100;
    const pt = host.querySelector("#tri-point");
    pt.setAttribute("cx", cx.toFixed(1));
    pt.setAttribute("cy", cy.toFixed(1));

    const diag = classifySoil(sandPct, siltPct, clayPct);
    host.querySelector("#diag-name").textContent = diag.name;
    host.querySelector("#diag-desc").textContent = diag.desc;
    host.querySelector("#gauge-water").style.width = `${diag.water}%`;
    host.querySelector("#gauge-drain").style.width = `${diag.drainage}%`;
    host.querySelector("#bar-water").setAttribute("aria-valuenow", String(diag.water));
    host.querySelector("#bar-drain").setAttribute("aria-valuenow", String(diag.drainage));
    host.querySelector("#diag-advice").innerHTML = diag.advice
      .map((a) => `<li>${a}</li>`)
      .join("");

    // Track challenge progress only after user interaction (explore both argileux and franc)
    if (fromInteraction) {
      if (diag.key === "franc") visitedFranc = true;
      if (diag.key === "argileux") visitedArgile = true;
    }

    const box = host.querySelector("#bocal-challenge-box");
    const txt = host.querySelector("#bocal-challenge-text");
    const badge = host.querySelector("#bocal-status-badge");

    if (!challengeDone && visitedFranc && visitedArgile) {
      challengeDone = true;
      recordExerciseComplete("test-bocal", { tested: ["franc", "argileux"] });
    }

    if (challengeDone) {
      box.classList.add("is-solved");
      badge.classList.add("is-done");
      badge.textContent = "✓ Atelier validé";
      txt.innerHTML =
        "<strong>✓ Bravo !</strong> Vous savez désormais lire le triangle des textures et adapter vos gestes à la nature de votre terre.";
    } else {
      txt.innerHTML = `<strong>Mini-défi pratique :</strong> comparez un <em>sol très argileux</em> (${
        visitedArgile ? "✓ vu" : "à tester"
      }) et un <em>sol franc équilibré</em> (${
        visitedFranc ? "✓ vu" : "à tester"
      }) pour valider cet atelier.`;
    }
  }

  function syncSliders() {
    sSand.value = String(rawSand);
    sSilt.value = String(rawSilt);
    sClay.value = String(rawClay);
  }

  [
    [sSand, (v) => (rawSand = v)],
    [sSilt, (v) => (rawSilt = v)],
    [sClay, (v) => (rawClay = v)],
  ].forEach(([el, setter]) => {
    el.addEventListener("input", () => {
      setter(Number(el.value));
      host.querySelectorAll(".preset-btn").forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });
      update(true);
    });
  });

  host.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS.find((item) => item.id === btn.dataset.preset);
      if (!p) return;
      rawSand = p.sand;
      rawSilt = p.silt;
      rawClay = p.clay;
      syncSliders();
      host.querySelectorAll(".preset-btn").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      update(true);
    });
  });

  update(false);
}

document.addEventListener("DOMContentLoaded", mountBocalWidget);
