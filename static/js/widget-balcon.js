import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { computeBalconyBox } from "./agronomy-math.js";

const host = document.querySelector('[data-widget="atelier-balcon"]');

if (host) {
  let state = {
    lengthCm: 100,
    widthCm: 45,
    depthCm: 40,
    substrate: "allege", // allege | classique | terre
    exposure: "sud", // sud | est_ouest | nord
  };
  let done = isExerciseCompletedLocal("atelier-balcon");

  const SUBSTRATES = {
    allege: {
      label: "Substrat vivant allégé (50 % terreau · 30 % compost · 20 % perlite)",
      wetKgPerL: 0.72,
      tip: "Idéal balcon : léger, respirant et vivant (la perlite pèse ~2–3× moins lourd que la pouzzolane !).",
    },
    classique: {
      label: "Terreau horticole + compost ou pouzzolane (plus dense)",
      wetKgPerL: 0.98,
      tip: "Plus lourd mouillé (~0,95–1,05 kg/L) : privilégiez 20 % de perlite sur balcon suspendu.",
    },
    terre: {
      label: "Terre de jardin majoritaire (déconseillée sur balcon !)",
      wetKgPerL: 1.55,
      tip: "Danger de surcharge (1,5–1,6 kg/L mouillée) et d'asphyxie racinaire en bac fermé !",
    },
  };

  function computeBox(s) {
    const sub = SUBSTRATES[s.substrate];
    const calc = computeBalconyBox({
      lengthCm: s.lengthCm,
      widthCm: s.widthCm,
      depthCm: s.depthCm,
      wetKgPerL: sub.wetKgPerL,
    });
    const { areaM2, soilLiters, wetWeightKg, loadKgM2, terreauL, compostL, perliteL } = calc;

    const ollaSize =
      soilLiters >= 90 ? "2 oyas de 1,5 L (ou 1 grande de 3 L)" : soilLiters >= 40 ? "1 oya moyenne de 1,5 L" : "1 petite oya de 0,5 L";

    let status = "ok";
    let statusMsg = "Charge compatible avec un balcon standard (Eurocode 1 : 350 kg/m² de charge d'exploitation TOTALE incluant personnes, mobilier et bacs mouillés ; attention : souvent 150 kg/m² seulement sur toiture-terrasse privée — vérifiez le règlement de copropriété). Placez de préférence contre le mur porteur.";
    if (loadKgM2 > 350) {
      status = "danger";
      statusMsg = "ALERTE SURCHARGE (> 350 kg/m² Eurocode 1) ! Passez au substrat allégé à la perlite ou réduisez la profondeur sur un balcon suspendu.";
    } else if (loadKgM2 > 260) {
      status = "warn";
      statusMsg = "Charge déjà élevée (> 260 kg/m² — pensez que les 350 kg/m² Eurocode 1 incluent aussi les personnes et le mobilier !) : collez le bac au mur porteur.";
    }

    const crops = [];
    if (s.exposure === "nord") {
      crops.push("Mesclun & roquette", "Persil & ciboulette", "Mâche & claytone", "Menthe (en pot séparé)", "Oseille & coriandre");
    } else {
      crops.push("Radis 18 jours", "Mesclun & laitues à couper", "Persil, ciboulette, fraisiers");
      if (s.depthCm >= 25) {
        crops.push("Laitues pommées & épinards", "Haricots nains & basilic", "Betteraves rondes & carottes courtes (Marché de Paris)");
      }
      if (s.depthCm >= 40 && s.exposure === "sud") {
        crops.push("Tomates cerises / Dwarf", "Poivrons & piments", "Courgette non coureuse / Concombre palissé");
      } else if (s.depthCm >= 40 && s.exposure === "est_ouest") {
        crops.push("Tomates cerises précoces (exposition limite)", "Haricots à rames sur treillis", "Blettes & petits pois nains");
      }
    }

    return {
      areaM2,
      soilLiters,
      wetWeightKg,
      loadKgM2,
      terreauL,
      compostL,
      perliteL,
      ollaSize,
      status,
      statusMsg,
      crops,
      sub,
    };
  }

  function update() {
    const r = computeBox(state);
    const vLen = host.querySelector("[data-v-lengthCm]");
    if (vLen) vLen.textContent = `${state.lengthCm} cm`;
    const vWid = host.querySelector("[data-v-widthCm]");
    if (vWid) vWid.textContent = `${state.widthCm} cm`;
    const vDep = host.querySelector("[data-v-depthCm]");
    if (vDep) vDep.textContent = `${state.depthCm} cm`;
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Bac calibré" : `${r.loadKgM2} kg/m²`;
    }
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Volume utile de substrat</span>
            <strong class="calc-kpi-val">${r.soilLiters} L</strong>
            <small>Fond percé + géotextile seul (sans billes d'argile)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Poids total arrosé</span>
            <strong class="calc-kpi-val">${r.wetWeightKg} kg</strong>
            <small>Surface au sol : ${r.areaM2.toFixed(2).replace(".", ",")} m²</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Charge au m² (Eurocode 1 : 350 maximum au total)</span>
            <strong class="calc-kpi-val ${r.status === "danger" ? "is-danger" : ""}">${r.loadKgM2} kg/m²</strong>
            <small>${r.status === "ok" ? "Sécurité balcon conforme" : r.status === "warn" ? "Contre mur porteur" : "Surcharge !"}</small>
          </div>
        </div>

        <div class="lab-feedback ${r.status === "ok" ? "is-ok" : "is-warn"}" role="status">
          <strong>Sécurité &amp; drainage :</strong> ${escapeHtml(r.statusMsg)}<br />
          <strong>Recette allégée 50/30/20 pour ce bac :</strong> ${r.terreauL} L de terreau fibreux bio + ${r.compostL} L de compost mûr <em>(ou 15–20 % maximum de lombricompost)</em> + ${r.perliteL} L de perlite légère.<br />
          <strong>Irrigation autonome conseillée :</strong> ${escapeHtml(r.ollaSize)} + 3 cm de paillage fin.
        </div>

        <div class="lab-chips-wrap">
          <p class="muted"><strong>Cultures compatibles (${state.depthCm} cm de profondeur) :</strong></p>
          <div class="lab-chips">
            ${r.crops.map((c) => `<span class="badge-pill badge-ok">${escapeHtml(c)}</span>`).join("")}
          </div>
        </div>
      `;
    }
    const btn = host.querySelector("[data-validate]");
    if (btn) {
      btn.disabled = r.status === "danger";
      btn.textContent = done
        ? "✓ Bac vivant validé"
        : r.status === "danger"
          ? "Corrigez la surcharge avant de valider"
          : "Valider la configuration de ce bac";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Calculateur de bac vivant • Chapitre 14.3</p>
          <h3>Dimensionnez volume, charge mouillée (kg/m²) &amp; recette de substrat</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Longueur : <strong data-v-lengthCm>${state.lengthCm} cm</strong></span>
          <input type="range" min="40" max="160" step="10" value="${state.lengthCm}" data-r="lengthCm" />
        </label>
        <label class="lab-field">
          <span>Largeur : <strong data-v-widthCm>${state.widthCm} cm</strong></span>
          <input type="range" min="25" max="70" step="5" value="${state.widthCm}" data-r="widthCm" />
        </label>
        <label class="lab-field">
          <span>Profondeur : <strong data-v-depthCm>${state.depthCm} cm</strong></span>
          <input type="range" min="15" max="55" step="5" value="${state.depthCm}" data-r="depthCm" />
        </label>
        <label class="lab-field">
          <span>Exposition du balcon / terrasse</span>
          <select class="season-select" data-s="exposure">
            <option value="sud" ${state.exposure === "sud" ? "selected" : ""}>Sud / Sud-Ouest (&gt; 6 h de soleil)</option>
            <option value="est_ouest" ${state.exposure === "est_ouest" ? "selected" : ""}>Est / Ouest (3 à 5 h de soleil)</option>
            <option value="nord" ${state.exposure === "nord" ? "selected" : ""}>Nord / Cour ombragée (&lt; 3 h de soleil)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Type de substrat</span>
          <select class="season-select" data-s="substrate">
            ${Object.entries(SUBSTRATES)
              .map(([k, v]) => `<option value="${k}" ${state.substrate === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-validate></button>
      </div>
    `;

    update();

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        update();
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        update();
      });
    });
    host.querySelector("[data-validate]")?.addEventListener("click", async () => {
      const r = computeBox(state);
      if (r.status === "danger") return;
      if (!done) {
        done = true;
        await recordExerciseComplete("atelier-balcon");
        update();
      }
    });
  }

  init();
}
