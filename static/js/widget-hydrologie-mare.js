import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-hydrologie-mare"]');

if (host) {
  const LINERS = {
    epdm: {
      label: "Bâche EPDM 1 mm + géotextile 300 g/m² + sable",
      summary: "Étanchéité fiable 30–50 ans sur sol perméable/sableux, chimiquement neutre (pas de PVC toxique), réparation facile.",
    },
    argile: {
      label: "Argile naturelle locale compactée (≥ 30 % argile, 25–30 cm)",
      summary: "Zéro plastique, 100 % vivant : exige un test boudin positif (≥ 30 % argile plastique), compactage humide par couches et protection contre le dessèchement complet.",
    },
    bentonite: {
      label: "Bentonite sodique (poudre ou géocomposite ~10–15 kg/m²)",
      summary: "Argile gonflante naturelle pour étanchéifier un sol limoneux peu argileux ; recouvrir d'au moins 20 cm de terre lourde pour éviter le délavage.",
    },
  };

  const state = {
    lengthM: 5.0,
    widthM: 3.5,
    depthM: 1.0,
    liner: "epdm",
    catchmentM2: 80,
    slopePct: 8,
  };

  let done = isExerciseCompletedLocal("atelier-hydrologie-mare");
  let interactions = 0;

  function compute() {
    const surfaceM2 = state.lengthM * state.widthM * 0.85; // forme organique arrondie
    // Volume réaliste d'une mare à 3 paliers en pente douce (coef forme ≈ 0,52)
    const volumeM3 = surfaceM2 * state.depthM * 0.52;
    const epdmL = state.lengthM + 2 * state.depthM + 1.0;
    const epdmW = state.widthM + 2 * state.depthM + 1.0;
    const epdmM2 = epdmL * epdmW;
    const bentoniteKg = Math.round(surfaceM2 * 1.25 * 12);
    // Pluie d'orage 40 mm sur bassin versant / toiture -> pic d'apport (m³)
    const stormInflowM3 = (state.catchmentM2 * 0.04) * 0.8;

    const alerts = [];
    let warn = false;

    if (state.depthM < 0.8) {
      warn = true;
      alerts.push(`Profondeur insuffisante (${Math.round(state.depthM * 100)} cm) : en hiver rigoureux la mare risque de geler jusqu'au fond, et en été de surchauffer (algues vertes). Visez au moins 80 à 120 cm en fosse centrale.`);
    } else {
      alerts.push(`Profil 3 paliers équilibré : bord doux 10–25 cm (~35 % surface : iris, menthe aquatique, sortie amphibiens), palier 40–60 cm (~35 % : nénuphars 30–50 % d'ombre + oxygénantes cératophylle/myriophylle), fosse hors gel ${Math.round(state.depthM * 100)} cm (~30 % : refuge tritons & libellules).`);
    }

    if (state.slopePct > 15) {
      warn = true;
      alerts.push(`ALERTE PENTE (${state.slopePct} %) : au-delà de 15 % sur sol argileux, ne creusez JAMAIS de baissière (noue d'infiltration) profonde qui risquerait de saturer le talus et déclencher un glissement de terrain ! Privilégiez haies sur courbes de niveau, boisement et micro-redans.`);
    } else {
      alerts.push(`Pente modérée (${state.slopePct} %) : compatible avec des baissières douces tracées au niveau en A (ou un dessin keyline décalant doucement l'eau des vallons vers les crêtes sèches).`);
    }

    alerts.push(`Exutoire obligatoire : lors d'un orage de 40 mm sur ${state.catchmentM2} m², ≈ ${stormInflowM3.toFixed(1).replace(".", ",")} m³ arrivent d'un coup — aménagez un trop-plein enherbé large et plat au point le plus bas, zéro poisson rouge (sinon les moustiques gagnent !) et clôture de sécurité si jeunes enfants.`);
    alerts.push(`Étanchéité : ${LINERS[state.liner].summary}`);

    return { surfaceM2, volumeM3, epdmL, epdmW, epdmM2, bentoniteKg, stormInflowM3, warn, alerts };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Dimensionneur mare & baissière";
    }
    host.querySelector("[data-v-lengthM]").textContent = `${state.lengthM.toFixed(1).replace(".", ",")} m`;
    host.querySelector("[data-v-widthM]").textContent = `${state.widthM.toFixed(1).replace(".", ",")} m`;
    host.querySelector("[data-v-depthM]").textContent = `${Math.round(state.depthM * 100)} cm`;
    host.querySelector("[data-v-catchmentM2]").textContent = `${state.catchmentM2} m²`;
    host.querySelector("[data-v-slopePct]").textContent = `${state.slopePct} %`;

    const r = compute();
    const linerVal =
      state.liner === "epdm"
        ? `${r.epdmL.toFixed(1).replace(".", ",")} × ${r.epdmW.toFixed(1).replace(".", ",")} m`
        : state.liner === "bentonite"
        ? `≈ ${r.bentoniteKg} kg`
        : `≈ ${(r.surfaceM2 * 0.3).toFixed(1).replace(".", ",")} m³ d'argile`;
    const linerSub =
      state.liner === "epdm"
        ? `Surface EPDM ≈ ${Math.ceil(r.epdmM2)} m² (marge +1 m incluse)`
        : state.liner === "bentonite"
        ? "À recouvrir de ≥ 20 cm de terre"
        : "Couche compactée 25–30 cm";

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Volume d'eau utile (3 paliers)</span>
            <strong class="calc-kpi-val">≈ ${r.volumeM3.toFixed(1).replace(".", ",")} m³</strong>
            <small>Miroir d'eau ≈ ${r.surfaceM2.toFixed(1).replace(".", ",")} m²</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Besoin d'étanchéité</span>
            <strong class="calc-kpi-val">${linerVal}</strong>
            <small>${escapeHtml(linerSub)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Pic d'orage (40 mm)</span>
            <strong class="calc-kpi-val">+${r.stormInflowM3.toFixed(1).replace(".", ",")} m³</strong>
            <small>Trop-plein enherbé dimensionné</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.warn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-hydrologie-mare", { liner: state.liner, depthM: state.depthM, slopePct: state.slopePct });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Hydrologie &amp; mares • Chapitre 24.4</p>
        <h3>Concepteur de mare naturelle (volume, bâche EPDM/argile) &amp; sécurité baissière</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Longueur de la mare : <strong data-v-lengthM></strong></span>
        <input type="range" min="2" max="12" step="0.5" value="${state.lengthM}" data-r="lengthM" />
      </label>
      <label class="lab-field">
        <span>Largeur de la mare : <strong data-v-widthM></strong></span>
        <input type="range" min="1.5" max="8" step="0.5" value="${state.widthM}" data-r="widthM" />
      </label>
      <label class="lab-field">
        <span>Profondeur de la fosse : <strong data-v-depthM></strong></span>
        <input type="range" min="0.5" max="1.4" step="0.1" value="${state.depthM}" data-r="depthM" />
      </label>
      <label class="lab-field">
        <span>Type d'étanchéité</span>
        <select class="season-select" data-s="liner">
          ${Object.entries(LINERS).map(([k, v]) => `<option value="${k}" ${state.liner === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Surface captante (toit/pente) : <strong data-v-catchmentM2></strong></span>
        <input type="range" min="20" max="350" step="10" value="${state.catchmentM2}" data-r="catchmentM2" />
      </label>
      <label class="lab-field">
        <span>Pente du terrain : <strong data-v-slopePct></strong></span>
        <input type="range" min="2" max="24" step="1" value="${state.slopePct}" data-r="slopePct" />
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      update();
    });
  });
  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });

  update();
}
