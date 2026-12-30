import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-bois-metal"]');

if (host) {
  const ISO_THREADS = {
    M3: { d: 3, pitch: 0.5, drill: 2.5, wrench: "5,5 mm", torqueSteel: "1,1 N·m", use: "Électronique, petits boîtiers, instruments" },
    M4: { d: 4, pitch: 0.7, drill: 3.3, wrench: "7 mm", torqueSteel: "2,6 N·m", use: "Carters légers, capots, accessoires" },
    M5: { d: 5, pitch: 0.8, drill: 4.2, wrench: "8 mm", torqueSteel: "5,2 N·m", use: "Vélo, colliers, quincaillerie fine" },
    M6: { d: 6, pitch: 1.0, drill: 5.0, wrench: "10 mm", torqueSteel: "9,0 N·m", use: "Polyvalent atelier, serres, pattes" },
    M8: { d: 8, pitch: 1.25, drill: 6.8, wrench: "13 mm", torqueSteel: "22 N·m", use: "Supports lourds, charpente légère, machines" },
    M10: { d: 10, pitch: 1.5, drill: 8.5, wrench: "17 mm (ou 16)", torqueSteel: "44 N·m", use: "Bâtis métalliques, remorques, ancrages" },
    M12: { d: 12, pitch: 1.75, drill: 10.2, wrench: "19 mm (ou 18)", torqueSteel: "76 N·m", use: "Structure forte, attelages, presses" },
    M14: { d: 14, pitch: 2.0, drill: 12.0, wrench: "22 mm", torqueSteel: "120 N·m", use: "Mécanique agricole, châssis lourds" },
    M16: { d: 16, pitch: 2.0, drill: 14.0, wrench: "24 mm", torqueSteel: "185 N·m", use: "Gros bâtis, charpente métallique lourde" },
  };

  const METALS = {
    alu: {
      label: "Aluminium (alliages courants)",
      vc: 70,
      bit: "Foret HSS affûté vif (118°)",
      lube: "Alcool à brûler ou pétrole lampant (empêche le collage d'aluminium dans les goujures).",
      tip: "Bonne vitesse, dégagement fréquent des copeaux pour éviter le bourrage.",
    },
    laiton: {
      label: "Laiton / Bronze",
      vc: 40,
      bit: "Foret HSS standard (118°)",
      lube: "À sec (aucune huile nécessaire).",
      tip: "Attention au débouchage : retenez la descente car le foret a tendance à « happer » le laiton.",
    },
    acier: {
      label: "Acier doux S235 (fer plat, cornière, tube)",
      vc: 22,
      bit: "Foret HSS rectifié (118°)",
      lube: "Huile de coupe entière (ou huile de colza en dépannage), généreuse.",
      tip: "Vitesse modérée, pression constante sortant un copeau continu ; avant-trou Ø 3–4 mm si foret ≥ 8 mm.",
    },
    inox: {
      label: "Acier inoxydable (A2 / 304, A4 / 316)",
      vc: 10,
      bit: "Foret HSS-Co 5 % ou 8 % cobalt (pointe 135° en croix)",
      lube: "Huile de coupe abondante renouvelée en continu !",
      tip: "⚠ Vitesse TRÈS basse + pression franche sans jamais patiner, sinon écrouissage instantané et foret brûlé !",
    },
  };

  const WOOD_TOOLS = {
    ciseau_courant: {
      label: "Ciseau à bois (travail courant : résineux & feuillus)",
      primary: "25°",
      micro: "30°",
      stones: "Planche aplanie une fois → biseau 25° (grain 400) → morfil au grain 1 000 → micro-biseau 30° aux grains 3 000 → 6 000 + cuir pâte verte.",
      note: "60 secondes suffisent au quotidien en ne retouchant que le micro-biseau à 30° !",
    },
    ciseau_dur: {
      label: "Ciseau à mortaiser ou bois très durs (chêne sec, robinier, buis)",
      primary: "25°–28°",
      micro: "32°–35°",
      stones: "Biseau plus obtus pour éviter l'ébréchure sous le maillet : grain 1 000 → micro-biseau 33° au grain 3 000–6 000 + cuir.",
      note: "Frappez toujours au maillet en bois, jamais au marteau métallique sur un manche en bois.",
    },
    rabot_n4: {
      label: "Fer de rabot métallique n° 4 / n° 5 (lissage & finition)",
      primary: "25°",
      micro: "30° (coins légèrement cassés)",
      stones: "Planche miroir → biseau 25° → micro-biseau 30° aux grains 1 000 → 3 000 → 6 000/8 000 + cuir. Appuyez un peu plus sur les deux extrémités aux dernières passes pour éviter les « rails ».",
      note: "Réglez le contre-fer parfaitement plaqué à 0,2–0,4 mm du tranchant et rabotez en montant le sens du fil.",
    },
  };

  const state = {
    mode: "metal",
    thread: "M8",
    metal: "acier",
    drillD: 6.8,
    woodTool: "rabot_n4",
  };

  let done = isExerciseCompletedLocal("atelier-bois-metal");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-bois-metal", {
        mode: state.mode,
        thread: state.thread,
        metal: state.metal,
        drillD: state.drillD,
      });
    }
  }

  function updateResults() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur Bois & Métal";
    }
    const vDrill = host.querySelector("[data-v-drillD]");
    if (vDrill) vDrill.textContent = `Ø ${state.drillD.toFixed(1).replace(".", ",")} mm`;

    const res = host.querySelector("[data-results]");
    if (!res) return;

    if (state.mode === "metal") {
      const th = ISO_THREADS[state.thread];
      const mt = METALS[state.metal];
      const rpm = Math.round((1000 * mt.vc) / (Math.PI * state.drillD));
      const rpmMin = Math.max(120, Math.round(rpm * 0.85));
      const rpmMax = Math.round(rpm * 1.15);
      const needsPilot = state.drillD >= 8;

      res.innerHTML = `
        <div class="calc-kpi-grid" style="margin-top:0.85rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Avant-trou taraudage ${escapeHtml(state.thread)}</span>
            <strong class="calc-kpi-val">Ø ${String(th.drill).replace(".", ",")} mm</strong>
            <small>Formule : ${th.d} − ${String(th.pitch).replace(".", ",")} = ${(th.d - th.pitch).toFixed(2).replace(".", ",")} mm</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Vitesse de coupe perçage (Ø ${state.drillD.toFixed(1).replace(".", ",")})</span>
            <strong class="calc-kpi-val">${rpmMin}–${rpmMax} tr/min</strong>
            <small>Cible ≈ ${rpm} tr/min (Vc = ${mt.vc} m/min)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Clé &amp; couple indicatif (classe 8.8)</span>
            <strong class="calc-kpi-val">${escapeHtml(th.wrench)}</strong>
            <small>Serrage ≈ ${escapeHtml(th.torqueSteel)} · ${escapeHtml(th.use)}</small>
          </div>
        </div>

        <div class="lab-diagnosis ${state.metal === "inox" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.4rem 0;"><strong>Foret adapté :</strong> ${escapeHtml(mt.bit)}${needsPilot ? " · <strong>Avant-trou obligatoire Ø 3 à 4 mm</strong> avant de passer ce gros diamètre !" : ""}</p>
          <p style="margin:0 0 0.4rem 0;"><strong>Lubrification :</strong> ${escapeHtml(mt.lube)}</p>
          <p style="margin:0 0 0.4rem 0;"><strong>Conduite perçage :</strong> ${escapeHtml(mt.tip)}</p>
          <p style="margin:0;"><strong>Règle taraudage ${escapeHtml(state.thread)} :</strong> chanfrein d'entrée 45°, alignement d'équerre, puis rythme strict <strong>½ tour avant → ¼ tour arrière</strong> (bris de copeau net). Pièce bridée en étau, zéro gant ample !</p>
        </div>
      `;
    } else {
      const wt = WOOD_TOOLS[state.woodTool];
      res.innerHTML = `
        <div class="calc-kpi-grid" style="margin-top:0.85rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Biseau primaire</span>
            <strong class="calc-kpi-val">${escapeHtml(wt.primary)}</strong>
            <small>Dégagement de matière (pierre 320–400)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Micro-biseau secondaire</span>
            <strong class="calc-kpi-val">${escapeHtml(wt.micro)}</strong>
            <small>Réaffûtage rapide 60 s (grain 3 000–6 000)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Contrôle final</span>
            <strong class="calc-kpi-val">0 morfil</strong>
            <small>Coupe nette dans du bois de bout résineux</small>
          </div>
        </div>

        <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.45rem 0;"><strong>Séquence de pierres :</strong> ${escapeHtml(wt.stones)}</p>
          <p style="margin:0 0 0.45rem 0;"><strong>Conseil d'établi :</strong> ${escapeHtml(wt.note)}</p>
          <p style="margin:0;"><strong>Rappel vital :</strong> aplanissez régulièrement vos pierres à eau avant la séance, ne soulevez jamais la planche (dos plat) lors du retrait du morfil, et rabotez toujours <strong>en montant le fil du bois</strong>.</p>
        </div>
      `;
    }
  }

  function renderControls() {
    host.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.mode);
    });

    const ctrl = host.querySelector("[data-controls]");
    if (!ctrl) return;

    if (state.mode === "metal") {
      ctrl.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Filetage métrique ISO visé</span>
            <select class="season-select" data-s="thread">
              ${Object.entries(ISO_THREADS)
                .map(([k, v]) => `<option value="${k}" ${state.thread === k ? "selected" : ""}>${k} × ${String(v.pitch).replace(".", ",")} mm (avant-trou ${String(v.drill).replace(".", ",")} mm)</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Métal percé / taraudé</span>
            <select class="season-select" data-s="metal">
              ${Object.entries(METALS)
                .map(([k, v]) => `<option value="${k}" ${state.metal === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
          <label class="lab-field">
            <span>Diamètre du foret : <strong data-v-drillD>Ø ${state.drillD.toFixed(1).replace(".", ",")} mm</strong></span>
            <input type="range" min="2.0" max="16.0" step="0.1" value="${state.drillD}" data-r="drillD" />
          </label>
        </div>
      `;

      ctrl.querySelectorAll("[data-s]").forEach((sel) => {
        sel.addEventListener("change", () => {
          state[sel.dataset.s] = sel.value;
          if (sel.dataset.s === "thread") {
            state.drillD = ISO_THREADS[sel.value].drill;
            const drillInp = ctrl.querySelector('[data-r="drillD"]');
            if (drillInp) drillInp.value = String(state.drillD);
          }
          markInteracted();
          updateResults();
        });
      });

      ctrl.querySelectorAll("[data-r]").forEach((inp) => {
        inp.addEventListener("input", () => {
          state[inp.dataset.r] = Number(inp.value);
          markInteracted();
          updateResults();
        });
      });
    } else {
      ctrl.innerHTML = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Outil tranchant bois à affûter</span>
            <select class="season-select" data-s="woodTool">
              ${Object.entries(WOOD_TOOLS)
                .map(([k, v]) => `<option value="${k}" ${state.woodTool === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                .join("")}
            </select>
          </label>
        </div>
      `;

      ctrl.querySelectorAll("[data-s]").forEach((sel) => {
        sel.addEventListener("change", () => {
          state[sel.dataset.s] = sel.value;
          markInteracted();
          updateResults();
        });
      });
    }

    updateResults();
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Atelier Bois &amp; Métal • Chapitre 30.3</p>
        <h3>Calculateur d'atelier : taraudage ISO, vitesse de perçage métal &amp; guide d'affûtage bois</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="choice-pills" style="margin-bottom:0.85rem;">
      <button type="button" class="pill-btn is-active" data-tab="metal">Perçage &amp; taraudage ISO (Métal)</button>
      <button type="button" class="pill-btn" data-tab="bois">Affûtage fin &amp; réglage (Bois)</button>
    </div>
    <div data-controls></div>
    <div data-results></div>
  `;

  host.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.tab;
      markInteracted();
      renderControls();
    });
  });

  renderControls();
}
