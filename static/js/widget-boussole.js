import { isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const CONFIGS = [
  {
    id: "mur-nord",
    label: "Mur en pierre au Nord (idéal)",
    obstacle: "north",
    sunHours: 10.5,
    shadedRange: null,
    title: "Plein soleil + microclimat chaud (~10 h 30 de soleil)",
    desc: "Placé au nord de la planche, le mur ne fait aucune ombre au potager : il coupe le vent froid du nord et renvoie sa chaleur stockée toute la nuit.",
    crops: "Idéal pour tomates, poivrons, aubergines, courges, haricots et tous les légumes précoces.",
    good: true,
  },
  {
    id: "arbre-sud",
    label: "Grand arbre au Sud",
    obstacle: "south",
    sunHours: 4.5,
    shadedRange: [10, 16],
    title: "Ombre portée aux heures chaudes (~4 h 30 de soleil)",
    desc: "Aux latitudes tempérées de l'hémisphère Nord (au nord du tropique du Cancer, comme en France métropolitaine), le soleil culmine toujours au Sud. Un grand arbre ou un bâtiment placé au Sud projette son ombre sur votre planche précisément entre 10 h et 16 h.",
    crops: "Évitez les tomates et courges ici ; privilégiez laitues d'été, épinards, mâche, persil et menthe.",
    good: false,
  },
  {
    id: "haie-ouest",
    label: "Haie vive à l'Ouest",
    obstacle: "west",
    sunHours: 8.0,
    shadedRange: [16, 19],
    title: "Soleil du matin + ombre fraîche en fin d'après-midi (~8 h)",
    desc: "Excellent compromis : le soleil du matin sèche rapidement la rosée (ce qui freine le mildiou), tandis que la haie à l'Ouest projette son ombre vers l'Ouest le matin (hors de la planche) puis coupe les vents dominants et la chaleur de fin d'après-midi dès 16 h.",
    crops: "Convient à presque tous les légumes : carottes, betteraves, haricots, choux, radis, laitues, et même tomates.",
    good: true,
  },
  {
    id: "degage",
    label: "Terrain ouvert plein Sud",
    obstacle: "none",
    sunHours: 10.5,
    shadedRange: null,
    title: "Ensoleillement maximal (~10 h 30 de soleil)",
    desc: "Lumière maximale du matin au soir, parfait pour la photosynthèse — pensez simplement à pailler généreusement et à planter une haie brise-vent côté vent dominant.",
    crops: "Tous les légumes-fruits et racines ; ajoutez un peu d'ombre (sous des haricots à rames par exemple) pour les salades en juillet-août.",
    good: true,
  },
];

function renderCompassSvg(cfg, hour) {
  // Sun azimuth: 7h = East (right, 0°), 13h = South (bottom, 90°), 19h = West (left, 180°)
  const t = Math.max(0, Math.min(1, (hour - 7) / 12));
  const angle = t * Math.PI; // 0 = East (right), PI/2 = South (bottom), PI = West (left)
  const cx = 130;
  const cy = 124;
  const rx = 84;
  const ry = 74;
  const sunX = cx + Math.cos(angle) * rx;
  const sunY = cy + Math.sin(angle) * ry;

  // True opposite-of-sun horizontal direction vector (ux, uy) and solar elevation scaling
  const ux = -Math.cos(angle);
  const uy = -Math.sin(angle);
  const elev = 0.35 + 0.65 * Math.sin(angle); // low at 7h/19h, peak at 13h solar noon
  const shadowScale = Math.min(1.85, 0.72 / elev); // longer shadows morning/evening, shorter at noon

  const isShaded =
    cfg.shadedRange && hour >= cfg.shadedRange[0] && hour <= cfg.shadedRange[1];

  let obstacleSvg = "";
  let shadowSvg = "";

  if (cfg.obstacle === "north") {
    // Wall shadow is always cast northward/away from the bed (clamped above y=26 to avoid NORD label)
    const shadowDx = Math.max(-28, Math.min(28, ux * 16 * shadowScale));
    const shadowDy = Math.max(-20, Math.min(-7, uy * 15 * shadowScale));
    shadowSvg = `<polygon points="68,48 192,48 ${(192 + shadowDx).toFixed(1)},${(48 + shadowDy).toFixed(1)} ${(68 + shadowDx).toFixed(1)},${(48 + shadowDy).toFixed(1)}" fill="rgba(45,38,30,0.18)"/>`;
    obstacleSvg = `
      <rect x="68" y="48" width="124" height="12" rx="3" fill="#B5A68E" stroke="#5E5244" stroke-width="1.5"/>
      <text x="130" y="73" text-anchor="middle" font-size="9.5" font-weight="700" fill="#6E5D4F">Mur pierre (Nord)</text>
    `;
  } else if (cfg.obstacle === "south") {
    const ox = 130;
    const oy = 164;
    const shadowLen = Math.min(72, 46 * shadowScale);
    const sx = ox + ux * shadowLen;
    const sy = oy + uy * shadowLen;
    const midX = (ox + sx) / 2;
    const midY = (oy + sy) / 2;
    const rotDeg = (Math.atan2(uy, ux) * 180) / Math.PI;
    const majorR = shadowLen / 2 + 10;
    const minorR = 17;
    shadowSvg = `<ellipse cx="${midX.toFixed(1)}" cy="${midY.toFixed(1)}" rx="${majorR.toFixed(1)}" ry="${minorR}" transform="rotate(${rotDeg.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)})" fill="rgba(35,38,32,0.28)"/>`;
    obstacleSvg = `
      <circle cx="${ox}" cy="${oy}" r="16" fill="#5D8F52" stroke="#2F5938" stroke-width="1.8"/>
      <text x="${ox}" y="${oy + 3.5}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">Arbre</text>
    `;
  } else if (cfg.obstacle === "west") {
    const ox = 60;
    const ow = 16;
    const topY = 82;
    const botY = 136;
    // Scale horizontal shadow so it reaches the bed (x = 88) right at 16h (matching shadedRange [16, 19])
    const sdx = Math.max(-44, Math.min(108, ux * 30 * shadowScale));
    const sdy = Math.max(-28, Math.min(28, uy * 24 * shadowScale));
    const xL = ox;
    const xR = ox + ow;
    const txL = Math.max(12, Math.min(244, xL + sdx));
    const txR = Math.max(12, Math.min(244, xR + sdx));
    const tyTop = Math.max(28, topY + sdy);
    const tyBot = Math.min(214, botY + sdy);
    const pts =
      sdx >= 0
        ? `${xL},${topY} ${txL.toFixed(1)},${tyTop.toFixed(1)} ${txR.toFixed(1)},${tyTop.toFixed(1)} ${txR.toFixed(1)},${tyBot.toFixed(1)} ${xR},${botY}`
        : `${xR},${topY} ${txR.toFixed(1)},${tyTop.toFixed(1)} ${txL.toFixed(1)},${tyTop.toFixed(1)} ${txL.toFixed(1)},${tyBot.toFixed(1)} ${xL},${botY}`;
    shadowSvg = `<polygon points="${pts}" fill="rgba(35,38,32,0.22)"/>`;
    obstacleSvg = `
      <rect x="${ox}" y="${topY}" width="${ow}" height="${botY - topY}" rx="8" fill="#639A58" stroke="#2F5938" stroke-width="1.6"/>
      <text x="${ox + ow / 2}" y="75" text-anchor="middle" font-size="9.5" font-weight="700" fill="#2F5938">Haie</text>
    `;
  }

  return `
    <svg viewBox="0 0 260 240" width="240" height="222" role="img" aria-label="Carte solaire du jardin à ${hour} h">
      <!-- Compass ground -->
      <rect x="8" y="8" width="244" height="224" rx="12" fill="#F5F1E6" stroke="#D8CCB8" stroke-width="1.5"/>
      <!-- Cardinal points -->
      <text x="130" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="#594F44">NORD</text>
      <text x="130" y="226" text-anchor="middle" font-size="11" font-weight="700" fill="#A6492E">SUD (midi solaire)</text>
      <text x="245" y="106" text-anchor="end" font-size="10" font-weight="700" fill="#594F44">EST</text>
      <text x="15" y="106" text-anchor="start" font-size="10" font-weight="700" fill="#594F44">OUEST</text>

      <!-- Sun arc -->
      <path d="M 214 124 A 84 74 0 0 1 46 124" fill="none" stroke="#E0C479" stroke-width="1.8" stroke-dasharray="5 4"/>

      <!-- Garden bed in center -->
      <rect x="88" y="86" width="84" height="44" rx="6" fill="${isShaded ? "#6E5D4E" : "#5D4530"}" stroke="#3F2E1E" stroke-width="1.6"/>
      <!-- Tiny green rows -->
      <line x1="97" y1="100" x2="163" y2="100" stroke="#7BB56B" stroke-width="4" stroke-dasharray="6 5" stroke-linecap="round"/>
      <line x1="97" y1="116" x2="163" y2="116" stroke="#7BB56B" stroke-width="4" stroke-dasharray="6 5" stroke-linecap="round"/>

      ${shadowSvg}
      ${obstacleSvg}

      <!-- Sun ray & sun disk -->
      <line x1="${sunX.toFixed(1)}" y1="${sunY.toFixed(1)}" x2="130" y2="108" stroke="#E5B642" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.7"/>
      <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="10" fill="#F2C85B" stroke="#C48E24" stroke-width="1.8"/>
      <text x="130" y="143" text-anchor="middle" font-size="9.8" font-weight="700" fill="${isShaded ? "#8C3B2B" : "#2F5938"}">
        ${isShaded ? "Planche à l'ombre" : "Planche au soleil"}
      </text>
    </svg>
  `;
}

function mountBoussoleWidget() {
  const host = document.querySelector('[data-widget="boussole-terrain"]');
  if (!host) return;

  let currentId = "arbre-sud";
  let hour = 13;
  let sawShadow = false;
  let sawIdeal = false;
  let done = isExerciseCompletedLocal("boussole-terrain");

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Atelier interactif • Ensoleillement &amp; ombres</p>
        <h3>Où placer vos planches par rapport au soleil ?</h3>
      </div>
      <span class="lab-badge ${done ? "is-done" : ""}" id="boussole-badge" aria-live="polite">
        ${done ? "✓ Atelier validé" : "Défi en cours"}
      </span>
    </div>

    <div class="bocal-presets" role="group" aria-label="Configuration du terrain">
      ${CONFIGS.map(
        (c) =>
          `<button type="button" class="preset-btn ${c.id === currentId ? "is-active" : ""}" aria-pressed="${c.id === currentId ? "true" : "false"}" data-boussole-cfg="${c.id}">${c.label}</button>`
      ).join("")}
    </div>

    <div class="bocal-grid">
      <div class="bocal-jar-panel" id="boussole-svg"></div>
      <div class="bocal-controls">
        <div class="slider-row">
          <label for="boussole-hour">
            <span>Heure de la journée (équinoxe / printemps)</span>
            <strong id="boussole-hour-val">13 h 00</strong>
          </label>
          <input id="boussole-hour" type="range" min="7" max="19" step="1" value="13">
        </div>
        <div class="bocal-diagnosis" style="margin-top:0.2rem;grid-template-columns:1fr;" aria-live="polite">
          <div>
            <h4 class="diag-title" id="boussole-title"></h4>
            <p class="diag-desc" id="boussole-desc"></p>
            <p style="margin:0;font-size:0.92rem;"><strong>Légumes adaptés :</strong> <span id="boussole-crops"></span></p>
          </div>
        </div>
      </div>
    </div>

    <div class="bocal-challenge ${done ? "is-solved" : ""}" id="boussole-challenge" aria-live="polite">
      <span id="boussole-challenge-txt"></span>
    </div>
  `;

  const hourSlider = host.querySelector("#boussole-hour");

  function update(fromInteraction = false) {
    const cfg = CONFIGS.find((c) => c.id === currentId) || CONFIGS[0];
    host.querySelector("#boussole-hour-val").textContent = `${hour} h 00`;
    host.querySelector("#boussole-svg").innerHTML = renderCompassSvg(cfg, hour);
    host.querySelector("#boussole-title").textContent = cfg.title;
    host.querySelector("#boussole-desc").textContent = cfg.desc;
    host.querySelector("#boussole-crops").textContent = cfg.crops;

    if (fromInteraction) {
      if (cfg.id === "arbre-sud") sawShadow = true;
      if (cfg.id === "mur-nord") sawIdeal = true;
    }

    if (!done && sawShadow && sawIdeal) {
      done = true;
      recordExerciseComplete("boussole-terrain", { compared: true });
    }

    const chBox = host.querySelector("#boussole-challenge");
    const chTxt = host.querySelector("#boussole-challenge-txt");
    const badge = host.querySelector("#boussole-badge");

    if (done) {
      chBox.classList.add("is-solved");
      badge.classList.add("is-done");
      badge.textContent = "✓ Atelier validé";
      chTxt.innerHTML =
        "<strong>✓ Bravo !</strong> Vous avez comparé l'ombre portée d'un obstacle au Sud avec l'effet abri chaud d'un mur au Nord.";
    } else {
      chTxt.innerHTML = `<strong>Mini-défi pratique :</strong> observez l'ombre d'un <em>grand arbre au Sud</em> (${
        sawShadow ? "✓ vu" : "à tester"
      }), puis comparez avec un <em>mur en pierre au Nord</em> (${
        sawIdeal ? "✓ vu" : "à tester"
      }) pour valider cet atelier.`;
    }
  }

  hourSlider.addEventListener("input", () => {
    hour = Number(hourSlider.value);
    update(true);
  });

  host.querySelectorAll("[data-boussole-cfg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentId = btn.dataset.boussoleCfg;
      host.querySelectorAll("[data-boussole-cfg]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      update(true);
    });
  });

  update(false);
}

document.addEventListener("DOMContentLoaded", mountBoussoleWidget);
