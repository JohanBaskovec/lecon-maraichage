import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-bacs-profondeur"]');

if (host) {
  const EXERCISE_ID = "atelier-bacs-profondeur";
  const BALCONY_LIMIT_KG_M2 = 350;

  const CROPS = [
    { id: "radis", name: "Radis", minDepth: 15, minVolL: 4, emoji: "🔴", type: "bulb" },
    { id: "laitue", name: "Laitue", minDepth: 20, minVolL: 8, emoji: "🥬", type: "rosette" },
    { id: "basilic", name: "Basilic", minDepth: 20, minVolL: 6, emoji: "🌿", type: "herb" },
    { id: "fraisier", name: "Fraisier", minDepth: 20, minVolL: 6, emoji: "🍓", type: "berry" },
    { id: "haricot", name: "Haricot nain", minDepth: 25, minVolL: 10, emoji: "🫘", type: "bush" },
    { id: "carotte", name: "Carotte longue", minDepth: 35, minVolL: 12, emoji: "🥕", type: "taproot" },
    { id: "tomate", name: "Tomate cerise", minDepth: 35, minVolL: 25, emoji: "🍅", type: "tall" },
    { id: "courgette", name: "Courgette", minDepth: 40, minVolL: 35, emoji: "🥒", type: "wide" },
  ];

  const state = {
    lengthCm: 120,
    widthCm: 60,
    depthCm: 25,
    onBalcony: true,
    selected: ["radis", "laitue", "carotte"],
  };

  let challenge1Done = false;
  let challenge2Done = false;
  let validateMsg = null; // { ok: boolean, text: string } | null
  let completed = isExerciseCompletedLocal(EXERCISE_ID);

  function computeMetrics() {
    const areaM2 = (state.lengthCm / 100) * (state.widthCm / 100);
    const volumeL = Math.round((state.lengthCm * state.widthCm * state.depthCm) / 1000);
    // Wet enriched potting mix + compost (sans billes d'argile au fond) ≈ 0.85 kg/L + wooden planter walls/floor tare ≈ 20 kg/m²
    const totalWeightKg = Math.round(volumeL * 0.85 + areaM2 * 20);
    const loadKgM2 = Math.round(totalWeightKg / areaM2);
    const balconyOverload = state.onBalcony && loadKgM2 > BALCONY_LIMIT_KG_M2;
    const bags40L = Math.max(1, Math.ceil(volumeL / 40));

    const selectedCrops = CROPS.filter((c) => state.selected.includes(c.id));
    const fitting = selectedCrops.filter((c) => c.minDepth <= state.depthCm);
    const blocked = selectedCrops.filter((c) => c.minDepth > state.depthCm);
    const requiredVolL = selectedCrops.reduce((acc, c) => acc + c.minVolL, 0);
    const overcrowded = selectedCrops.length > 0 && volumeL < requiredVolL;

    // Track 2 live mini-challenges (jamais validé si surcharge balcon ou volume insuffisant !)
    if (state.onBalcony && !balconyOverload && !overcrowded && selectedCrops.length >= 3 && blocked.length === 0) {
      challenge1Done = true;
    }
    const hasDeepCropFitting = fitting.some((c) => c.id === "tomate" || c.id === "carotte");
    if (hasDeepCropFitting && blocked.length === 0 && !balconyOverload && !overcrowded) {
      challenge2Done = true;
    }

    return {
      areaM2,
      volumeL,
      requiredVolL,
      overcrowded,
      totalWeightKg,
      loadKgM2,
      balconyOverload,
      bags40L,
      selectedCrops,
      fitting,
      blocked,
    };
  }

  const CROP_IMAGES = {
    radis: "legume-radis.webp",
    laitue: "legume-laitue.webp",
    basilic: "legume-basilic-annuelles.webp",
    fraisier: "repiquage-fraisier.webp",
    haricot: "legume-haricot-vert.webp",
    carotte: "legume-carotte.webp",
    tomate: "legume-tomate.webp",
    courgette: "legume-courgette.webp",
  };

  function renderPlanterSvg(m) {
    const soilPx = Math.round(state.depthCm * 3.6);
    const maxPx = 50 * 3.6;
    const slabText = state.onBalcony
      ? m.balconyOverload
        ? `⚠ SURCHARGE BALCON : ${m.loadKgM2} kg/m² (limite 350 kg/m²)`
        : `Balcon standard : ${m.loadKgM2} kg/m² ≤ 350 kg/m² total (attention : souvent 150 kg/m² sur toiture-terrasse privée)`
      : `Posé en pleine terre / jardin (${m.loadKgM2} kg/m² — sans limite de charge)`;

    const cropsHtml =
      m.selectedCrops.length === 0
        ? `<div class="bac-empty">Cliquez sur des légumes ci-dessous pour les planter dans votre bac</div>`
        : m.selectedCrops
            .map((crop) => {
              const isBlocked = crop.minDepth > state.depthCm;
              const rootPct = Math.min(100, Math.round((crop.minDepth / state.depthCm) * 100));
              const imgFile = CROP_IMAGES[crop.id] || "legume-laitue.webp";
              return `
                <div class="bac-crop-col ${isBlocked ? "is-blocked" : "is-fit"}">
                  <div class="bac-crop-top">
                    <span class="bac-depth-pill ${isBlocked ? "is-blocked" : "is-fit"}">
                      ${isBlocked ? "✕" : "✓"} ${crop.minDepth} cm
                    </span>
                    <div class="bac-crop-art">
                      <img
                        src="/static/img/${imgFile}"
                        alt="${escapeHtml(crop.name)}"
                        width="120"
                        height="90"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <span class="bac-crop-name">${escapeHtml(crop.name)}</span>
                  </div>
                  <div class="bac-root-track" style="height:${soilPx}px;">
                    <div class="bac-root-bar ${isBlocked ? "is-blocked" : "is-fit"}" style="height:${rootPct}%;">
                      <span class="bac-root-cap">${isBlocked ? "Bloqué !" : `${crop.minDepth} cm`}</span>
                    </div>
                  </div>
                </div>
              `;
            })
            .join("");

    const rulerHtml = [0, 15, 25, 35, 50]
      .map((cm) => {
        const topPx = Math.round(cm * 3.6);
        const active = cm === state.depthCm;
        return `<span class="bac-ruler-tick ${active ? "is-active" : ""}" style="top:${topPx}px;">${cm} cm</span>`;
      })
      .join("");

    return `
      <div class="bac-stage" role="img" aria-label="Coupe du bac potager de ${state.lengthCm} cm par ${state.widthCm} cm et ${state.depthCm} cm de profondeur">
        <div class="bac-cutaway-row">
          <div class="bac-ruler" style="height:${maxPx}px;" aria-hidden="true">
            ${rulerHtml}
          </div>
          <div class="bac-wood-wrap">
            <div class="bac-crops-row">${cropsHtml}</div>
            <div class="bac-wood-footer">
              ${state.lengthCm} × ${state.widthCm} cm • Profondeur de substrat utile : <strong>${state.depthCm} cm</strong>
            </div>
          </div>
        </div>
        <div class="bac-slab-bar ${m.balconyOverload ? "is-overload" : ""}">
          ${escapeHtml(slabText)}
        </div>
      </div>
    `;
  }

  function renderKpisHtml(m) {
    const compatOk = m.selectedCrops.length > 0 && m.blocked.length === 0;
    return `
      <div class="calc-kpi">
        <span class="calc-kpi-label">Volume de substrat</span>
        <strong class="calc-kpi-val">${m.volumeL.toLocaleString("fr-FR")} L</strong>
        <small>≈ ${m.bags40L} sac${m.bags40L > 1 ? "s" : ""} de 40 L (${m.areaM2.toFixed(2).replace(".", ",")} m²)</small>
      </div>
      <div class="calc-kpi">
        <span class="calc-kpi-label">Poids humide estimé (substrat allégé)</span>
        <strong class="calc-kpi-val ${m.balconyOverload ? "is-danger" : ""}">${m.totalWeightKg} kg</strong>
        <small>${m.loadKgM2} kg/m² ${state.onBalcony ? "(~0,85 kg/L, sans terre franche · limite : 350)" : "(substrat humide · sol / jardin)"}</small>
      </div>
      <div class="calc-kpi">
        <span class="calc-kpi-label">Compatibilité racinaire</span>
        <strong class="calc-kpi-val ${m.blocked.length > 0 ? "is-danger" : ""}">
          ${m.selectedCrops.length === 0 ? "0 culture" : `${m.fitting.length} / ${m.selectedCrops.length} OK`}
        </strong>
        <small>${
          m.selectedCrops.length === 0
            ? "Ajoutez des légumes au bac"
            : compatOk
              ? "Toutes les racines respirent !"
              : `${m.blocked.length} culture${m.blocked.length > 1 ? "s" : ""} bloquée${m.blocked.length > 1 ? "s" : ""} au fond`
        }</small>
      </div>
    `;
  }

  function renderChallengesHtml() {
    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:0.55rem;margin:0.85rem 0;">
        <div style="
          padding:0.65rem 0.8rem;
          border-radius:var(--radius-sm);
          background:${challenge1Done ? "var(--forest-tint)" : "var(--ochre-tint)"};
          border:1px solid ${challenge1Done ? "var(--forest-border)" : "var(--ochre-border)"};
          font-size:0.86rem;
          color:var(--ink);
        ">
          <strong>${challenge1Done ? "✓ Défi 1 réussi" : "🎯 Défi 1"}</strong> — Configurer un bac de balcon sûr (≤ 350 kg/m²) accueillant au moins 3 légumes sans racines bloquées.
        </div>
        <div style="
          padding:0.65rem 0.8rem;
          border-radius:var(--radius-sm);
          background:${challenge2Done ? "var(--forest-tint)" : "var(--ochre-tint)"};
          border:1px solid ${challenge2Done ? "var(--forest-border)" : "var(--ochre-border)"};
          font-size:0.86rem;
          color:var(--ink);
        ">
          <strong>${challenge2Done ? "✓ Défi 2 réussi" : "🎯 Défi 2"}</strong> — Adapter la profondeur (≥ 35 cm) pour réussir des tomates cerises ou des carottes longues sans blocage.
        </div>
      </div>
    `;
  }

  function renderFeedbackHtml(m) {
    if (validateMsg) {
      return `<div class="lab-feedback ${validateMsg.ok ? "is-ok" : "is-warn"}" role="status" aria-live="polite">${escapeHtml(validateMsg.text)}</div>`;
    }
    if (m.balconyOverload) {
      return `
        <div class="lab-feedback is-warn" role="status">
          <strong>Alerte charge balcon (${m.loadKgM2} kg/m² &gt; 350 kg/m², repère Eurocode 1) :</strong>
          un bac de ${state.depthCm} cm rempli de substrat gorgé d'eau dépasse la charge d'exploitation standard d'un balcon moderne ! Réduisez la profondeur (≤ 35 cm), allégez le substrat (fibre de coco + perlite, sans billes d'argile inutiles) ou placez le bac en pleine terre.
        </div>
      `;
    }
    if (m.blocked.length > 0) {
      const names = m.blocked.map((c) => `${c.name} (${c.minDepth} cm)`).join(", ");
      return `
        <div class="lab-feedback is-warn" role="status">
          <strong>Racines à l'étroit :</strong> ${escapeHtml(names)} touche${m.blocked.length > 1 ? "nt" : ""} le fond du bac (${state.depthCm} cm). Augmentez la profondeur de substrat ou choisissez des cultures à enracinement plus superficiel.
        </div>
      `;
    }
    if (m.overcrowded) {
      return `
        <div class="lab-feedback is-warn" role="status">
          <strong>Volume trop juste (${m.volumeL} L &lt; ${m.requiredVolL} L conseillés) :</strong>
          vos cultures sélectionnées manqueront de volume de substrat. Agrandissez le bac ou réduisez le nombre de légumes gourmands (tomate ≥ 25 L, courgette ≥ 35 L).
        </div>
      `;
    }
    if (m.selectedCrops.length > 0) {
      return `
        <div class="lab-feedback is-ok" role="status">
          <strong>Configuration équilibrée :</strong> vos ${m.selectedCrops.length} culture${m.selectedCrops.length > 1 ? "s ont" : " a"} tout l'espace racinaire nécessaire${
            state.onBalcony ? ` tout en restant sous la limite balcon (${m.loadKgM2} kg/m²).` : "."
          }
        </div>
      `;
    }
    return "";
  }

  function renderCropPaletteHtml() {
    return CROPS.map((crop) => {
      const active = state.selected.includes(crop.id);
      const blocked = active && crop.minDepth > state.depthCm;
      let bg = "var(--paper)";
      let border = "var(--rule-strong)";
      let color = "var(--ink)";
      if (blocked) {
        bg = "var(--terracotta-tint)";
        border = "var(--terracotta)";
        color = "var(--terracotta)";
      } else if (active) {
        bg = "var(--forest-tint)";
        border = "var(--forest)";
        color = "var(--forest-deep)";
      }
      return `
        <button
          type="button"
          data-crop="${crop.id}"
          aria-pressed="${active ? "true" : "false"}"
          style="
            padding:0.42rem 0.72rem;
            border-radius:999px;
            border:1.5px solid ${border};
            background:${bg};
            color:${color};
            font-family:inherit;
            font-size:0.84rem;
            font-weight:600;
            cursor:pointer;
            transition:all 0.14s ease;
          "
        >
          ${crop.emoji} ${escapeHtml(crop.name)} <span style="opacity:0.82;">(${crop.minDepth} cm)</span>
        </button>
      `;
    }).join("");
  }

  function updateLiveSlots() {
    const m = computeMetrics();
    const svgSlot = host.querySelector("[data-planter-svg]");
    if (svgSlot) svgSlot.innerHTML = renderPlanterSvg(m);
    const kpiSlot = host.querySelector("[data-planter-kpis]");
    if (kpiSlot) kpiSlot.innerHTML = renderKpisHtml(m);
    const chSlot = host.querySelector("[data-planter-challenges]");
    if (chSlot) chSlot.innerHTML = renderChallengesHtml();
    const fbSlot = host.querySelector("[data-planter-feedback]");
    if (fbSlot) fbSlot.innerHTML = renderFeedbackHtml(m);
    const palSlot = host.querySelector("[data-crop-palette]");
    if (palSlot) {
      palSlot.innerHTML = renderCropPaletteHtml();
      bindPaletteEvents();
    }
    const lenEl = host.querySelector("[data-val-length]");
    if (lenEl) lenEl.textContent = `${state.lengthCm} cm`;
    const widEl = host.querySelector("[data-val-width]");
    if (widEl) widEl.textContent = `${state.widthCm} cm`;
    const depEl = host.querySelector("[data-val-depth]");
    if (depEl) depEl.textContent = `${state.depthCm} cm`;
    const badgeEl = host.querySelector("[data-planter-badge]");
    if (badgeEl && !completed) {
      badgeEl.textContent = `${m.volumeL} L • ${m.loadKgM2} kg/m²`;
    }
  }

  function bindPaletteEvents() {
    host.querySelectorAll("[data-crop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.crop;
        validateMsg = null;
        if (state.selected.includes(id)) {
          state.selected = state.selected.filter((x) => x !== id);
        } else {
          state.selected = [...state.selected, id];
        }
        updateLiveSlots();
      });
    });
  }

  function render() {
    const m = computeMetrics();

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier interactif • Chapitre 4.2</p>
          <h3>Architecte de bac &amp; carré potager : profondeur, volume &amp; poids</h3>
        </div>
        <span class="lab-badge ${completed ? "is-done" : ""}" data-planter-badge aria-live="polite">
          ${completed ? "✓ Bac validé" : `${m.volumeL} L • ${m.loadKgM2} kg/m²`}
        </span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Longueur du bac : <strong data-val-length>${state.lengthCm} cm</strong></span>
          <input type="range" min="60" max="150" step="10" value="${state.lengthCm}" data-slider="lengthCm" />
        </label>

        <label class="lab-field">
          <span>Largeur du bac : <strong data-val-width>${state.widthCm} cm</strong></span>
          <input type="range" min="30" max="120" step="10" value="${state.widthCm}" data-slider="widthCm" />
        </label>

        <label class="lab-field">
          <span>Profondeur de substrat : <strong data-val-depth>${state.depthCm} cm</strong></span>
          <input type="range" min="15" max="50" step="5" value="${state.depthCm}" data-slider="depthCm" />
        </label>

        <label class="lab-field lab-checkbox-field" style="align-self:end;">
          <input type="checkbox" ${state.onBalcony ? "checked" : ""} data-balcony />
          <span><strong>Posé sur balcon standard</strong> (limite 350 kg/m² total ; 150 kg/m² en toiture-terrasse)</span>
        </label>
      </div>

      <div style="margin:0.85rem 0;">
        <p style="margin:0 0 0.45rem;font-size:0.88rem;font-weight:700;color:var(--ink-soft);">
          Palette de cultures (cliquez pour ajouter / retirer du bac — profondeur racinaire minimale indiquée) :
        </p>
        <div data-crop-palette style="display:flex;flex-wrap:wrap;gap:0.45rem;">
          ${renderCropPaletteHtml()}
        </div>
      </div>

      <div data-planter-svg style="margin:1rem 0;">
        ${renderPlanterSvg(m)}
      </div>

      <div class="calc-kpi-grid" data-planter-kpis>
        ${renderKpisHtml(m)}
      </div>

      <div data-planter-challenges>
        ${renderChallengesHtml()}
      </div>

      <div data-planter-feedback>
        ${renderFeedbackHtml(m)}
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${completed ? "btn-completed" : "btn-primary"}" data-validate-box>
          ${completed ? "✓ Bac validé — Revérifier" : "Valider mon bac"}
        </button>
      </div>
    `;

    host.querySelectorAll("[data-slider]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.slider] = Number(inp.value);
        validateMsg = null;
        updateLiveSlots();
      });
    });

    host.querySelector("[data-balcony]")?.addEventListener("change", (ev) => {
      state.onBalcony = ev.target.checked;
      validateMsg = null;
      updateLiveSlots();
    });

    bindPaletteEvents();

    host.querySelector("[data-validate-box]")?.addEventListener("click", async () => {
      const current = computeMetrics();
      if (current.selectedCrops.length < 3) {
        validateMsg = {
          ok: false,
          text: "Ajoutez au moins 3 légumes dans votre bac avant de le valider !",
        };
        updateLiveSlots();
        return;
      }
      if (current.blocked.length > 0) {
        const names = current.blocked.map((c) => c.name).join(", ");
        validateMsg = {
          ok: false,
          text: `Impossible de valider : ${names} manque${current.blocked.length > 1 ? "nt" : ""} de profondeur (${state.depthCm} cm). Augmentez la hauteur de substrat ou adaptez les cultures.`,
        };
        updateLiveSlots();
        return;
      }
      if (current.overcrowded) {
        validateMsg = {
          ok: false,
          text: `Volume trop juste (${current.volumeL} L pour ${current.requiredVolL} L conseillés) : agrandissez le bac ou retirez une culture très gourmande en volume.`,
        };
        updateLiveSlots();
        return;
      }
      if (current.balconyOverload) {
        validateMsg = {
          ok: false,
          text: `Attention sécurité : à ${current.loadKgM2} kg/m², ce bac dépasse les 350 kg/m² (Eurocode 1) tolérés sur un balcon moderne standard. Ramenez la profondeur à 35 cm maximum ou décochez l'option balcon pour un jardin en pleine terre.`,
        };
        updateLiveSlots();
        return;
      }

      completed = true;
      validateMsg = {
        ok: true,
        text: `Bravo ! Bac validé (${state.lengthCm} × ${state.widthCm} × ${state.depthCm} cm, ${current.volumeL} L, ${current.loadKgM2} kg/m²) avec ${current.selectedCrops.length} cultures parfaitement à l'aise !`,
      };
      await recordExerciseComplete(EXERCISE_ID, {
        lengthCm: state.lengthCm,
        widthCm: state.widthCm,
        depthCm: state.depthCm,
        onBalcony: state.onBalcony,
        crops: state.selected.slice(),
        challengesSolved: Number(challenge1Done) + Number(challenge2Done),
      });
      render();
    });
  }

  render();
}
