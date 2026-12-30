import { isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus } from "./widget-common.js";

// Realistic dry-matter mass per 10 L bucket (dmKg) and carbon fraction (cPct)
const INGREDIENTS = [
  { id: "gazon", name: "Tontes de gazon", kind: "vert", cn: 17, dmKg: 0.7, cPct: 0.45 },
  { id: "epluchures", name: "Épluchures de cuisine", kind: "vert", cn: 20, dmKg: 1.1, cPct: 0.45 },
  { id: "cafe", name: "Marc de café", kind: "vert", cn: 20, dmKg: 2.8, cPct: 0.48 },
  { id: "feuilles", name: "Feuilles mortes sèches", kind: "brun", cn: 55, dmKg: 0.8, cPct: 0.48 },
  { id: "paille", name: "Paille sèche", kind: "brun", cn: 80, dmKg: 0.75, cPct: 0.48 },
  { id: "brf", name: "Broyat de branches (BRF)", kind: "brun", cn: 65, dmKg: 1.9, cPct: 0.50 },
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
    // Exact carbon & nitrogen mass from dry-matter bucket weight and carbon fraction
    const c = qty * ing.dmKg * ing.cPct;
    const n = c / ing.cn;
    totalC += c;
    totalN += n;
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
      title: `Trop d'azote (C/N ≈ ${cn}) — perte d'ammoniac et risque d'anaérobie !`,
      desc: "L'excès d'azote provoque une volatilisation d'ammoniac (NH₃), tandis que la masse humide et compacte manque de matière brune structurante pour laisser passer l'air : les bactéries anaérobies prennent le dessus et dégagent des odeurs putrides (H₂S, acides gras volatils).",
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
  const hasBrf = (counts.brf || 0) > 0;
  return {
    totalBuckets,
    greens,
    browns,
    cn,
    temp: ideal ? 60 : 44,
    status: "ideal",
    title: ideal
      ? `Équilibre parfait (C/N ≈ ${cn}) — recette thermophile (55–65 °C) !`
      : `Bon ratio (C/N ≈ ${cn}) — ajoutez encore un peu de volume`,
    desc: ideal
      ? "Votre recette atteint l'équilibre Carbone/Azote et la porosité idéaux : assemblée en un vrai tas d'au moins 0,8 à 1 m³ au jardin (ici représenté en miniature par vos seaux), l'activité bactérienne aérobie monte le cœur à 55–65 °C sans mauvaise odeur."
      : "Le ratio est déjà dans la bonne zone (25–35), mais un compost a besoin de masse critique (au moins 4 seaux dans ce simulateur, et 0,8 à 1 m³ en réel) pour conserver sa chaleur.",
    tip: hasBrf
      ? "Gardez une humidité d'éponge essorée et retournez dans 3 semaines : grâce au BRF riche en lignine, prévoyez 6 à 10 mois (ou tamisez les morceaux ligneux) pour un humus forestier très stable."
      : "Gardez une humidité d'éponge essorée et retournez le tas dans 3 semaines : vous obtiendrez un compost mûr en 4 à 6 mois !",
    ideal,
  };
}

const COMPOST_PLATES = {
  "too-green": {
    file: "atelier-compost-vert.webp",
    alt: "Aquarelle d'un composteur en bois trop rempli de tontes vertes compactées et humides",
    badge: "Trop d'azote (anaérobie)",
  },
  "too-brown": {
    file: "atelier-compost-brun.webp",
    alt: "Aquarelle d'un composteur en bois trop sec rempli de paille, feuilles mortes et brindilles",
    badge: "Trop de carbone (froid)",
  },
  empty: {
    file: "atelier-compost-brun.webp",
    alt: "Aquarelle d'un composteur en bois en attente d'apports équilibrés",
    badge: "Composteur vide",
  },
  ideal: {
    file: "atelier-compost-ideal.webp",
    alt: "Aquarelle d'un composteur équilibré avec vapeur chaude dans la zone active haute et vers épigés dans la couche mûre refroidie au fond",
    badge: "Phase thermophile active",
  },
};

function renderCompostSvg(res) {
  const plate = COMPOST_PLATES[res.status] || COMPOST_PLATES.ideal;
  const pillBadge =
    res.status === "ideal" && !res.ideal
      ? "Phase mésophile (volume faible)"
      : plate.badge;
  const tone = res.ideal ? "is-ok" : res.status === "too-green" ? "is-danger" : "is-warn";
  const cnPct = res.cn > 0 ? Math.min(100, Math.max(4, Math.round((res.cn / 60) * 100))) : 0;
  const tempPct = Math.min(100, Math.max(8, Math.round(((res.temp - 10) / 60) * 100)));
  const tempTone = res.temp >= 55 ? "is-ok" : res.temp >= 32 ? "is-warn" : "is-danger";

  return `
    <div class="atelier-plate-stage" role="img" aria-label="Composteur à ${res.temp} °C, ratio C/N ${res.cn > 0 ? res.cn : "vide"}">
      <img
        src="/static/img/${plate.file}"
        alt="${plate.alt}"
        width="900"
        height="672"
        loading="lazy"
        decoding="async"
      />
      <div class="atelier-plate-pills is-top">
        <span class="atelier-pill ${tone}">${res.ideal ? "✓ " : ""}${pillBadge}</span>
        <span class="atelier-pill ${tempTone}">🌡 ${res.temp} °C</span>
      </div>
      <div class="atelier-plate-pills is-bottom">
        <span class="atelier-pill is-neutral">${res.cn > 0 ? `Ratio C/N ≈ ${res.cn} (cible 25–35)` : "Ajoutez des seaux"}</span>
        <span class="atelier-pill is-neutral">${res.totalBuckets} seau${res.totalBuckets > 1 ? "x" : ""}</span>
      </div>
    </div>
    <div class="compost-meters">
      <div class="occ-meter">
        <div class="occ-meter-head">
          <span>Équilibre C/N (zone idéale 25–35)</span>
          <strong>${res.cn > 0 ? `C/N ≈ ${res.cn}` : "Vide"}</strong>
        </div>
        <div class="compost-cn-track">
          <div class="compost-cn-sweet" aria-hidden="true"></div>
          <div class="compost-cn-pin ${tone}" style="left:${cnPct}%;"></div>
        </div>
      </div>
      <div class="occ-meter">
        <div class="occ-meter-head">
          <span>Température au cœur du tas</span>
          <strong>${res.temp} °C</strong>
        </div>
        <div class="occ-meter-track">
          <div class="occ-meter-fill ${tempTone}" style="width:${tempPct}%;"></div>
        </div>
      </div>
    </div>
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
          Ajoutez ou retirez des seaux (${MAX_BUCKETS} maximum par matière ; vert = azote, brun = carbone) pour amener le tas dans la zone idéale <strong>C/N 25 à 35</strong> :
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
