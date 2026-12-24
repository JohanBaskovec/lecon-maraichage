import { isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus } from "./widget-common.js";

// Weights reflect realistic dry-matter mass per 10 L bucket (wet greens are ~80% water)
const INGREDIENTS = [
  { id: "gazon", name: "Tontes de gazon", kind: "vert", cn: 15, weight: 0.5 },
  { id: "epluchures", name: "Épluchures de cuisine", kind: "vert", cn: 20, weight: 0.5 },
  { id: "cafe", name: "Marc de café", kind: "vert", cn: 20, weight: 0.35 },
  { id: "feuilles", name: "Feuilles mortes sèches", kind: "brun", cn: 60, weight: 0.85 },
  { id: "paille", name: "Paille sèche", kind: "brun", cn: 80, weight: 0.75 },
  { id: "brf", name: "Broyat de branches (BRF)", kind: "brun", cn: 100, weight: 0.9 },
];

const MAX_BUCKETS = 8;

function computeCompost(counts) {
  let totalBuckets = 0;
  let totalN = 0;
  let totalC = 0;
  let greens = 0;
  let browns = 0;

  for (const ing of INGREDIENTS) {
    const qty = counts[ing.id] || 0;
    if (qty <= 0) continue;
    totalBuckets += qty;
    if (ing.kind === "vert") greens += qty;
    else browns += qty;
    // Approximate nitrogen mass proportional to dry-matter weight / (cn + 1), carbon = cn * N
    const mass = qty * ing.weight;
    const nUnit = mass / (ing.cn + 1);
    totalN += nUnit;
    totalC += nUnit * ing.cn;
  }

  if (totalBuckets === 0) {
    return {
      totalBuckets: 0,
      cn: 0,
      temp: 18,
      status: "empty",
      title: "Composteur vide — ajoutez des seaux !",
      desc: "Ajoutez des matières vertes (azote) et brunes (carbone) pour lancer la vie microbienne.",
      tip: "Commencez par exemple avec 2 seaux d'épluchures et 2 seaux de feuilles mortes.",
      ideal: false,
    };
  }

  const cn = Math.round(totalC / totalN);

  if (cn < 25) {
    return {
      totalBuckets,
      greens,
      browns,
      cn,
      temp: 34,
      status: "too-green",
      title: `Trop d'azote (C/N ≈ ${cn}) — risque de putréfaction !`,
      desc: "Le tas est trop humide et compact. Sans matière brune structurante pour laisser passer l'air, les bactéries anaérobies prennent le dessus et dégagent une odeur d'ammoniaque.",
      tip: "Ajoutez immédiatement des feuilles mortes, de la paille ou du broyat de branches (matières brunes) et brassez !",
      ideal: false,
    };
  }
  if (cn > 35) {
    return {
      totalBuckets,
      greens,
      browns,
      cn,
      temp: 24,
      status: "too-brown",
      title: `Trop de carbone (C/N ≈ ${cn}) — compost lent et froid`,
      desc: "Les champignons finiront par dégrader ce mélange, mais faute d'azote, les bactéries ne se multiplient pas vite : le tas ne chauffe pas et mettra plus d'un an à mûrir.",
      tip: "Ajoutez des épluchures de cuisine, des tontes de gazon fraîches ou du marc de café (et un arrosoir d'eau si le tas est sec).",
      ideal: false,
    };
  }

  const ideal = totalBuckets >= 4;
  return {
    totalBuckets,
    greens,
    browns,
    cn,
    temp: ideal ? 60 : 44,
    status: "ideal",
    title: ideal
      ? `Équilibre parfait (C/N ≈ ${cn}) — phase thermophile à 60 °C !`
      : `Bon ratio (C/N ≈ ${cn}) — ajoutez encore un peu de volume`,
    desc: ideal
      ? "Votre mélange a exactement l'équilibre Carbone/Azote et la porosité idéaux : les bactéries aérobies font monter le cœur du tas à 55–65 °C, neutralisant les graines d'adventices sans aucune mauvaise odeur."
      : "Le ratio est déjà dans la bonne zone (25–35), mais un compost a besoin d'un peu de masse (au moins 4 seaux ici) pour conserver sa chaleur.",
    tip: "Gardez une humidité d'éponge essorée et retournez le tas dans 3 semaines : vous aurez un humus noir en 4 à 6 mois !",
    ideal,
  };
}

function renderCompostSvg(res) {
  const fillH = Math.min(110, res.totalBuckets * 14);
  const yTop = 178 - fillH;
  const pileColor =
    res.status === "too-green"
      ? "#5E6B3A"
      : res.status === "too-brown"
        ? "#A38256"
        : "#4D3927";
  const steam =
    res.temp >= 55
      ? `
        <path d="M 76 ${yTop - 6} Q 70 ${yTop - 22}, 78 ${yTop - 36}" fill="none" stroke="#B6C4B2" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 102 ${yTop - 8} Q 108 ${yTop - 24}, 100 ${yTop - 40}" fill="none" stroke="#B6C4B2" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 126 ${yTop - 6} Q 120 ${yTop - 22}, 128 ${yTop - 36}" fill="none" stroke="#B6C4B2" stroke-width="2.5" stroke-linecap="round"/>
      `
      : "";
  const tempColor =
    res.temp >= 55 ? "#A6492E" : res.temp >= 32 ? "#C28628" : "#3B7A8C";
  const mercH = Math.max(12, Math.round(((res.temp - 10) / 60) * 78));

  return `
    <svg viewBox="0 0 215 215" width="210" height="210" role="img" aria-label="Composteur à ${res.temp} degrés">
      <!-- Bin walls -->
      <rect x="26" y="64" width="128" height="122" rx="6" fill="#F4EDE0" stroke="#7A5B3E" stroke-width="2.5"/>
      <!-- Compost pile -->
      ${
        fillH > 0
          ? `<rect x="30" y="${yTop}" width="120" height="${fillH + 4}" rx="4" fill="${pileColor}"/>`
          : ""
      }
      <!-- Wooden slats -->
      <line x1="26" y1="94" x2="154" y2="94" stroke="#8C6B4B" stroke-width="4" opacity="0.45"/>
      <line x1="26" y1="126" x2="154" y2="126" stroke="#8C6B4B" stroke-width="4" opacity="0.45"/>
      <line x1="26" y1="158" x2="154" y2="158" stroke="#8C6B4B" stroke-width="4" opacity="0.45"/>
      ${steam}

      <!-- Thermometer on right -->
      <rect x="174" y="66" width="14" height="92" rx="7" fill="#FFFDF8" stroke="#5A4E41" stroke-width="1.8"/>
      <rect x="177" y="${155 - mercH}" width="8" height="${mercH}" rx="4" fill="${tempColor}"/>
      <circle cx="181" cy="164" r="12" fill="${tempColor}" stroke="#5A4E41" stroke-width="1.8"/>
      <text x="181" y="198" text-anchor="middle" font-size="12" font-weight="700" fill="${tempColor}">${res.temp} °C</text>
      <text x="90" y="204" text-anchor="middle" font-size="11.5" font-weight="700" fill="#4E4337">
        ${res.cn > 0 ? `Ratio C/N ≈ ${res.cn}` : "Vide"}
      </text>
    </svg>
  `;
}

function mountCompostWidget() {
  const host = document.querySelector('[data-widget="atelier-compost"]');
  if (!host) return;

  const counts = {
    gazon: 3,
    epluchures: 1,
    cafe: 0,
    feuilles: 0,
    paille: 0,
    brf: 0,
  };
  let done = isExerciseCompletedLocal("atelier-compost");

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Atelier interactif • Chimie du compostage</p>
        <h3>Mélangeur Carbone / Azote (C/N)</h3>
      </div>
      <span class="lab-badge ${done ? "is-done" : ""}" id="compost-badge" aria-live="polite">
        ${done ? "✓ Atelier validé" : "Défi en cours"}
      </span>
    </div>

    <div class="bocal-grid">
      <div class="bocal-jar-panel" id="compost-svg"></div>

      <div class="compost-ingredients">
        <p style="margin:0 0 0.65rem;font-size:0.92rem;color:var(--ink-soft);">
          Ajoutez ou retirez des seaux (max ${MAX_BUCKETS} par matière ; vert = azote, brun = carbone) pour amener le tas dans la zone idéale <strong>C/N 25 à 35</strong> :
        </p>
        <div class="ing-list" id="compost-ing-list"></div>
      </div>
    </div>

    <div class="bocal-diagnosis" style="grid-template-columns:1fr;" aria-live="polite">
      <div>
        <h4 class="diag-title" id="compost-title"></h4>
        <p class="diag-desc" id="compost-desc"></p>
        <p style="margin:0;font-size:0.92rem;"><strong>Réflexe terrain :</strong> <span id="compost-tip"></span></p>
      </div>
    </div>

    <div class="bocal-challenge ${done ? "is-solved" : ""}" id="compost-challenge" aria-live="polite">
      <span id="compost-challenge-txt"></span>
    </div>
  `;

  function renderControls() {
    const list = host.querySelector("#compost-ing-list");
    list.innerHTML = INGREDIENTS.map((ing) => {
      const qty = counts[ing.id] || 0;
      return `
      <div class="ing-row">
        <div class="ing-meta">
          <span class="ing-pill ${ing.kind === "vert" ? "is-green" : "is-brown"}">${
            ing.kind === "vert" ? "Vert" : "Brun"
          }</span>
          <strong>${ing.name}</strong>
          <small>C/N ~${ing.cn}</small>
        </div>
        <div class="ing-qty">
          <button type="button" class="order-move-btn" data-dec="${ing.id}" aria-label="Retirer ${ing.name}" ${qty <= 0 ? "disabled" : ""}>−</button>
          <span class="ing-num" aria-live="polite">${qty}</span>
          <button type="button" class="order-move-btn" data-inc="${ing.id}" aria-label="Ajouter ${ing.name}" ${qty >= MAX_BUCKETS ? "disabled" : ""}>+</button>
        </div>
      </div>`;
    }).join("");
  }

  function update(focusSelector = null) {
    renderControls();
    const res = computeCompost(counts);
    host.querySelector("#compost-svg").innerHTML = renderCompostSvg(res);
    host.querySelector("#compost-title").textContent = res.title;
    host.querySelector("#compost-desc").textContent = res.desc;
    host.querySelector("#compost-tip").textContent = res.tip;

    if (!done && res.ideal) {
      done = true;
      recordExerciseComplete("atelier-compost", { cn: res.cn, buckets: res.totalBuckets });
    }

    const box = host.querySelector("#compost-challenge");
    const txt = host.querySelector("#compost-challenge-txt");
    const badge = host.querySelector("#compost-badge");

    if (done) {
      box.classList.add("is-solved");
      badge.classList.add("is-done");
      badge.textContent = "✓ Atelier validé";
      txt.innerHTML =
        "<strong>✓ Bravo !</strong> Vous avez équilibré un tas de compost thermophile (C/N 25–35, 60 °C) prêt à fabriquer un humus riche et sans odeur.";
    } else {
      txt.innerHTML =
        "<strong>Mini-défi pratique :</strong> corrigez ce tas trop riche en gazon en ajoutant des matières brunes jusqu'à atteindre la <em>phase thermophile à 60 °C</em> (C/N entre 25 et 35).";
    }

    restoreFocus(host, focusSelector);
  }

  host.addEventListener("click", (e) => {
    const inc = e.target.closest("[data-inc]");
    const dec = e.target.closest("[data-dec]");
    if (inc && !inc.disabled) {
      const id = inc.dataset.inc;
      counts[id] = Math.min(MAX_BUCKETS, (counts[id] || 0) + 1);
      const nextFocus = counts[id] >= MAX_BUCKETS ? `[data-dec="${id}"]` : `[data-inc="${id}"]`;
      update(nextFocus);
    } else if (dec && !dec.disabled) {
      const id = dec.dataset.dec;
      counts[id] = Math.max(0, (counts[id] || 0) - 1);
      const nextFocus = counts[id] <= 0 ? `[data-inc="${id}"]` : `[data-dec="${id}"]`;
      update(nextFocus);
    }
  });

  update();
}

document.addEventListener("DOMContentLoaded", mountCompostWidget);
