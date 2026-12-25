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
      "Risque de fonte des semis : arroser trop fort par le dessus détrempe le collet et favorise les oomycètes (Pythium) et champignons qui font plier la tige."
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

function renderSeedlingSvg(res, temp, light, water, harden) {
  let file = "atelier-godet-file.webp";
  let alt = "Aquarelle d'un jeune plant de tomate filé en godet de terre cuite";
  if (res.success) {
    file = "atelier-godet-trapu.webp";
    alt = "Aquarelle d'un plant de tomate trapu et vigoureux en godet de terre cuite";
  } else if (water === "detrempe" && temp === "frais" && light === "soleil") {
    file = "atelier-godet-fonte.webp";
    alt = "Aquarelle d'un jeune plant de tomate couché par la fonte des semis dans un terreau détrempé";
  } else if (water === "detrempe") {
    file = "atelier-godet-fonte.webp";
    alt = "Aquarelle d'un jeune plant de tomate affaibli par la fonte des semis";
  } else if (temp === "frais" && light === "soleil") {
    file = "atelier-godet-trapu.webp";
    alt = "Aquarelle d'un plant de tomate compact en godet de terre cuite";
  }

  const tone = res.success ? "is-ok" : "is-danger";
  return `
    <div class="atelier-plate-stage" role="img" aria-label="État du jeune plant de tomate : ${res.stateLabel}">
      <img
        src="/static/img/${file}"
        alt="${alt}"
        width="900"
        height="672"
        loading="lazy"
        decoding="async"
      />
      <div class="atelier-plate-pills is-top">
        <span class="atelier-pill ${tone}">${res.success ? "✓ " : "⚠ "}${res.stateLabel}</span>
      </div>
      <div class="atelier-plate-pills is-bottom">
        <span class="atelier-pill is-neutral">${temp === "frais" ? "🌡 16–18 °C" : "🔥 23 °C"}</span>
        <span class="atelier-pill is-neutral">${light === "soleil" ? "☀ Plein sud" : "☁ Ombre"}</span>
        <span class="atelier-pill is-neutral">${water === "bas" ? "💧 Capillarité" : "🌊 Détrempé"}</span>
        <span class="atelier-pill is-neutral">${harden === "progressif" ? "🌿 Endurci 7 j" : "⚡ Choc UV"}</span>
      </div>
    </div>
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
        <div class="water-sim-visual">
          ${renderSeedlingSvg(res, temp, light, water, harden)}
        </div>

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
