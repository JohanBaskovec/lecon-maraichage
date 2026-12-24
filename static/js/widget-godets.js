import { isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus } from "./widget-common.js";

function evaluateNursery(temp, light, water, harden) {
  const issues = [];
  let stateLabel = "Plant trapu & vigoureux";
  let stemHeight = 60;
  let stemWidth = 6;
  let leafColor = "#2F5938";

  if (temp === "chaud" && light === "ombre") {
    stateLabel = "Plant filé (étiolé !)";
    stemHeight = 100;
    stemWidth = 2.5;
    leafColor = "#97A857";
    issues.push(
      "Filage sévère : 23 °C avec peu de lumière oblige la tige à s'étirer en un fil fragile. Baissez à 16–18 °C dès la levée et offrez le plein soleil !"
    );
  } else if (light === "ombre") {
    stateLabel = "Plant pâle et allongé";
    stemHeight = 92;
    stemWidth = 3.2;
    leafColor = "#8EA359";
    issues.push(
      "Manque de lumière : même au frais, loin d'une fenêtre sud le plant reste pâle et faible."
    );
  } else if (temp === "chaud") {
    stateLabel = "Un peu trop élancé";
    stemHeight = 82;
    stemWidth = 4;
    leafColor = "#587D44";
    issues.push(
      "Température trop élevée après levée (23 °C) : dès que les cotylédons sortent, 16–18 °C donnent une tige bien plus épaisse !"
    );
  }

  if (water === "detrempe") {
    issues.push(
      "Risque de fonte des semis : arroser trop fort par le dessus détrempe le collet et favorise le champignon qui fait plier la tige."
    );
  }

  if (harden === "brutal") {
    issues.push(
      "Coup de soleil garanti : sortir brutalement en plein soleil sans 7 jours d'endurcissage brûle la fine cuticule des feuilles."
    );
  }

  if (temp === "frais" && light === "soleil") {
    if (water === "detrempe" && harden === "brutal") {
      stateLabel = "Fonte des semis & choc UV";
    } else if (water === "detrempe") {
      stateLabel = "Risque fonte des semis";
    } else if (harden === "brutal") {
      stateLabel = "Choc UV / coup de soleil";
    }
  }

  const success = issues.length === 0;
  return { stateLabel, stemHeight, stemWidth, leafColor, issues, success };
}

function renderSeedlingSvg(res) {
  const potTop = 148;
  const stemHeight = Math.min(100, res.stemHeight);
  const stemTop = potTop - stemHeight;
  const isLeggy = stemHeight > 90;
  const leftCx = isLeggy ? 116 : 94;
  const rightCx = isLeggy ? 156 : 146;
  const topCx = isLeggy ? 136 : 120;
  return `
    <svg viewBox="0 0 240 205" class="water-sim-svg" role="img" aria-label="Silhouette du jeune plant de tomate : ${res.stateLabel}">
      <rect x="0" y="0" width="240" height="205" fill="#FBF8F1"/>
      <!-- Terracotta pot -->
      <polygon points="74,148 166,148 156,194 84,194" fill="#C47451" stroke="#7A422B" stroke-width="1.6"/>
      <rect x="68" y="138" width="104" height="12" rx="3" fill="#CE805C" stroke="#7A422B" stroke-width="1.6"/>
      <ellipse cx="120" cy="148" rx="44" ry="5" fill="#5A422E"/>
      <!-- Stem -->
      <path d="M 120 148 Q ${isLeggy ? 132 : 120} ${(potTop + stemTop) / 2} ${topCx} ${stemTop}" fill="none" stroke="${res.leafColor}" stroke-width="${res.stemWidth}" stroke-linecap="round"/>
      <!-- Leaves -->
      <ellipse cx="${leftCx}" cy="${stemTop + 16}" rx="20" ry="8" fill="${res.leafColor}" transform="rotate(-16 ${leftCx} ${stemTop + 16})"/>
      <ellipse cx="${rightCx}" cy="${stemTop + 12}" rx="20" ry="8" fill="${res.leafColor}" transform="rotate(16 ${rightCx} ${stemTop + 12})"/>
      <ellipse cx="${topCx}" cy="${stemTop - 2}" rx="15" ry="7" fill="${res.leafColor}"/>
      <text x="120" y="20" text-anchor="middle" font-family="Georgia, serif" font-size="12" font-weight="700" fill="${
        res.success ? "#2F5938" : "#8C3B2B"
      }">${res.stateLabel}</text>
    </svg>
  `;
}

function mountGodetsWidget() {
  const host = document.querySelector('[data-widget="atelier-godets"]');
  if (!host) return;

  let temp = "chaud";
  let light = "ombre";
  let water = "detrempe";
  let harden = "brutal";
  let done = isExerciseCompletedLocal("atelier-godets");

  function render(focusSelector = null) {
    const res = evaluateNursery(temp, light, water, harden);
    if (res.success && !done) {
      done = true;
      recordExerciseComplete("atelier-godets", { ok: true });
    }

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur pépinière • 6 semaines en godets</p>
          <h3>Élevez un plant de tomate trapu et résistant</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" id="godets-badge" aria-live="polite">
          ${done ? "✓ Plant réussi !" : "Défi en cours"}
        </span>
      </div>

      <p class="lab-intro">
        Vos graines viennent tout juste de lever ! Réglez les 4 paramètres de votre mini-pépinière pour obtenir un plant compact, sain et prêt pour la pleine terre.
      </p>

      <div class="water-sim-grid">
        <div class="water-sim-controls">
          <div class="water-control-group">
            <p class="water-control-label">1. Température après la levée</p>
            <div class="choice-pills">
              <button type="button" class="pill-btn ${temp === "chaud" ? "is-active" : ""}" aria-pressed="${temp === "chaud" ? "true" : "false"}" data-temp="chaud">Salon chauffé (23 °C)</button>
              <button type="button" class="pill-btn ${temp === "frais" ? "is-active" : ""}" aria-pressed="${temp === "frais" ? "true" : "false"}" data-temp="frais">Pièce fraîche / châssis (16–18 °C)</button>
            </div>
          </div>

          <div class="water-control-group">
            <p class="water-control-label">2. Exposition lumineuse</p>
            <div class="choice-pills">
              <button type="button" class="pill-btn ${light === "ombre" ? "is-active" : ""}" aria-pressed="${light === "ombre" ? "true" : "false"}" data-light="ombre">Table à 2 m de la fenêtre</button>
              <button type="button" class="pill-btn ${light === "soleil" ? "is-active" : ""}" aria-pressed="${light === "soleil" ? "true" : "false"}" data-light="soleil">Plein sud contre la vitre / châssis</button>
            </div>
          </div>

          <div class="water-control-group">
            <p class="water-control-label">3. Arrosage des godets</p>
            <div class="choice-pills">
              <button type="button" class="pill-btn ${water === "detrempe" ? "is-active" : ""}" aria-pressed="${water === "detrempe" ? "true" : "false"}" data-water="detrempe">Forte douche sur les tiges chaque jour</button>
              <button type="button" class="pill-btn ${water === "bas" ? "is-active" : ""}" aria-pressed="${water === "bas" ? "true" : "false"}" data-water="bas">Par le bas (capillarité) puis égouttage</button>
            </div>
          </div>

          <div class="water-control-group">
            <p class="water-control-label">4. Sortie au jardin en mai</p>
            <div class="choice-pills">
              <button type="button" class="pill-btn ${harden === "brutal" ? "is-active" : ""}" aria-pressed="${harden === "brutal" ? "true" : "false"}" data-harden="brutal">Plantation directe en plein soleil</button>
              <button type="button" class="pill-btn ${harden === "progressif" ? "is-active" : ""}" aria-pressed="${harden === "progressif" ? "true" : "false"}" data-harden="progressif">Endurcissage progressif sur 7 jours</button>
            </div>
          </div>
        </div>

        <div class="water-sim-visual">
          ${renderSeedlingSvg(res)}
        </div>
      </div>

      <div class="lab-diagnosis ${res.success ? "is-ok" : "is-warn"}" aria-live="polite">
        ${
          res.success
            ? `<p><strong>Plant de pépinière modèle !</strong> Tige épaisse et velue, feuilles vert sombre rapprochées, zéro fonte des semis et cuticule habituée aux UV : il reprendra sans aucun choc en pleine terre !</p>`
            : `<p><strong>Points à corriger :</strong></p><ul class="rot-error-list">${res.issues.map((i) => `<li>${i}</li>`).join("")}</ul>`
        }
      </div>
    `;

    host.querySelectorAll("[data-temp]").forEach((b) =>
      b.addEventListener("click", () => {
        temp = b.dataset.temp;
        render(`[data-temp="${temp}"]`);
      })
    );
    host.querySelectorAll("[data-light]").forEach((b) =>
      b.addEventListener("click", () => {
        light = b.dataset.light;
        render(`[data-light="${light}"]`);
      })
    );
    host.querySelectorAll("[data-water]").forEach((b) =>
      b.addEventListener("click", () => {
        water = b.dataset.water;
        render(`[data-water="${water}"]`);
      })
    );
    host.querySelectorAll("[data-harden]").forEach((b) =>
      b.addEventListener("click", () => {
        harden = b.dataset.harden;
        render(`[data-harden="${harden}"]`);
      })
    );

    restoreFocus(host, focusSelector);
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountGodetsWidget);
