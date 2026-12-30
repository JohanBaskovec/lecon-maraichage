import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-laiterie-beurre"]');

if (host) {
  const MILK_TYPES = {
    vache_cru: {
      label: "Lait de vache entier fermier non homogénéisé (~4,0 % MG)",
      fatPct: 4.0,
      cheeseRatio: 8.5,
      homogenized: false,
      note: "Profil classique : 20 à 25 L de lait donnent environ 1 kg de beurre ou 2,3 à 3 kg de tomme.",
    },
    vache_jersiaise: {
      label: "Lait de vache Jersiaise / riche non homogénéisé (~5,2 % MG)",
      fatPct: 5.2,
      cheeseRatio: 7.0,
      homogenized: false,
      note: "Très riche en globules gras volumineux : excellent rendement en crème dorée et en beurre (~17–19 L pour 1 kg).",
    },
    brebis: {
      label: "Lait de brebis entier non homogénéisé (~6,5 % MG)",
      fatPct: 6.5,
      cheeseRatio: 4.5,
      homogenized: false,
      note: "Champion fromager (1 kg de fromage avec 4–5 L) ; crème très riche mais écrémage gravitaire plus lent qu'en lait de vache.",
    },
    chevre: {
      label: "Lait de chèvre entier non homogénéisé (~3,6 % MG)",
      fatPct: 3.6,
      cheeseRatio: 7.0,
      homogenized: false,
      note: "Globules gras naturellement plus petits : écrémage par gravité faible (privilégier l'écrémeuse centrifuge ou la fromagerie lactique).",
    },
    uht_homogeneise: {
      label: "Lait entier UHT / pasteurisé HOMOGÉNÉISÉ du commerce (~3,6 % MG)",
      fatPct: 3.6,
      cheeseRatio: 8.5,
      homogenized: true,
      note: "Globules gras pulvérisés < 1 µm : impossible à écrémer par gravité ! Convient pour yaourts/kéfir, pas pour la crème maison.",
    },
  };

  let state = {
    milkType: "vache_cru",
    liters: 12,
    skimming: "gravite", // gravite | centrifugeuse
    churnTemp: 12,
    matured: true,
    washed: true,
    salted: true,
    vulnerablePublic: false,
  };

  let done = isExerciseCompletedLocal("atelier-laiterie-beurre");
  let interactions = 0;

  function compute(s) {
    const milk = MILK_TYPES[s.milkType];
    const alerts = [];
    let verdict = "ok";

    // Fraction de matière grasse récupérée dans la crème selon type et méthode
    let recovery = 0.78;
    if (milk.homogenized) {
      recovery = s.skimming === "gravite" ? 0.05 : 0.18;
      verdict = "warn";
      alerts.push(
        "Lait homogénéisé détecté : l'homogénéisation industrielle brise les globules gras sous 1 µm et bloque la remontée de crème. Utilisez du lait cru ou pasteurisé entier NON homogénéisé pour faire crème et beurre."
      );
    } else if (s.milkType === "chevre" && s.skimming === "gravite") {
      recovery = 0.45;
      alerts.push(
        "Lait de chèvre à la louche : ses globules gras sont naturellement plus fins que ceux de vache. Une écrémeuse centrifuge ou une transformation directe en fromage lactique (faisselle/chèvre frais) est bien plus efficace."
      );
    } else {
      recovery = s.skimming === "centrifugeuse" ? 0.94 : 0.80;
    }

    const creamFatPct = s.skimming === "centrifugeuse" ? 38 : 33;
    const totalFatG = s.liters * 1030 * (milk.fatPct / 100);
    const skimmedFatG = totalFatG * recovery;
    const creamL = milk.homogenized && s.skimming === "gravite" ? 0 : skimmedFatG / (creamFatPct * 10);
    const skimMilkL = Math.max(0, s.liters - creamL);

    // Impact température de barattage sur le rendement beurre
    let churnEfficiency = 0.96;
    let tempStatus = "Zone optimale (10–14 °C) : inversion de phase nette en 15–30 min, beaux grains fermes.";
    if (s.churnTemp < 8) {
      churnEfficiency = 0.78;
      verdict = "warn";
      tempStatus =
        "Trop froid (< 8 °C) : triglycérides trop cristallisés, barattage interminable (parfois > 1 h). Réchauffez doucement la crème vers 12 °C.";
      alerts.push(tempStatus);
    } else if (s.churnTemp < 10) {
      churnEfficiency = 0.90;
      tempStatus = "Un peu frais (8–9 °C) : barattage lent mais beurre très ferme ; visez 10–14 °C.";
    } else if (s.churnTemp > 16) {
      churnEfficiency = 0.72;
      verdict = "warn";
      tempStatus =
        "Trop chaud (> 16 °C) : beurre mou, huileux, perte importante de matière grasse dans le babeurre et mauvaise conservation. Refroidissez à 10–14 °C avant de baratter.";
      alerts.push(tempStatus);
    } else if (s.churnTemp > 14) {
      churnEfficiency = 0.88;
      tempStatus = "Limite haute (15–16 °C) : refroidissez légèrement vers 12 °C pour un rendement et une texture optimaux.";
    }

    // Beurre à 82 % MG
    const butterG = milk.homogenized && s.skimming === "gravite" ? 0 : Math.round((skimmedFatG * churnEfficiency) / 0.82);
    const buttermilkL = Math.max(0, creamL - butterG / 1000);
    // Ghee (~99 % MG, évaporation ~16 % eau + retrait ~2 % protéines)
    const gheeG = Math.round(butterG * 0.82);
    // Si tout le lait est transformé en fromage
    const cheeseKg = Number((s.liters / milk.cheeseRatio).toFixed(2));
    const wheyL = Number(Math.max(0, s.liters - cheeseKg * 1.15).toFixed(1));
    const saltG = s.salted ? Number(((butterG * 0.015)).toFixed(1)) : 0;

    if (!s.matured) {
      alerts.push(
        "Crème douce non maturée : beurre fin au goût neutre, mais sans le parfum noisette du diacétyle ni l'effet protecteur de l'acidification lactique (pH ~4,6–4,8)."
      );
    }
    if (!s.washed) {
      verdict = "warn";
      alerts.push(
        "Alerte conservation : sans 2 à 3 lavages à l'eau potable glacée (4–8 °C) jusqu'à eau claire, le babeurre résiduel (lactose + protéines) fait aigrir et rancir le beurre en quelques jours !"
      );
    }
    if (s.vulnerablePublic) {
      verdict = "warn";
      alerts.push(
        "Public vulnérable (femme enceinte, enfant < 5 ans, immunodéprimé) : pasteurisation OBLIGATOIRE au thermomètre (63 °C pendant 30 min ou 72 °C pendant 15 s) puis refroidissement rapide et réensemencement, plutôt que du lait cru."
      );
    } else {
      alerts.push(
        "Hygiène lait cru : matériel inox/verre irréprochable, refroidissement rapide sous 4 °C après traite ; réservez toujours du lait pasteurisé aux femmes enceintes, jeunes enfants (< 5 ans) et personnes immunodéprimées."
      );
    }

    alerts.push(
      `Voie yaourt : ${s.liters} L de lait donnent ~${Math.round((s.liters * 1000) / 125)} pots de 125 g (étuvage à 42–45 °C pendant 6–8 h avec Streptococcus thermophilus + Lactobacillus bulgaricus, ex. en marmite norvégienne).`
    );

    return {
      milk,
      creamL: Number(creamL.toFixed(2)),
      skimMilkL: Number(skimMilkL.toFixed(1)),
      butterG,
      buttermilkL: Number(buttermilkL.toFixed(2)),
      gheeG,
      cheeseKg,
      wheyL,
      saltG,
      tempStatus,
      alerts,
      verdict,
    };
  }

  function update() {
    const r = compute(state);
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur interactif";
    }
    const vLiters = host.querySelector("[data-v-liters]");
    if (vLiters) vLiters.textContent = `${state.liters} L`;
    const vTemp = host.querySelector("[data-v-churnTemp]");
    if (vTemp) vTemp.textContent = `${state.churnTemp} °C`;

    const out = host.querySelector("[data-output]");
    if (out) {
      const butterLabel =
        r.butterG >= 1000
          ? `${(r.butterG / 1000).toFixed(2).replace(".", ",")} kg`
          : `${r.butterG.toLocaleString("fr-FR")} g`;
      const gheeLabel =
        r.gheeG >= 1000
          ? `${(r.gheeG / 1000).toFixed(2).replace(".", ",")} kg`
          : `${r.gheeG.toLocaleString("fr-FR")} g`;

      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Crème obtenue</span>
            <strong class="calc-kpi-val">${r.creamL.toLocaleString("fr-FR")} L</strong>
            <small>+ ~${r.skimMilkL.toLocaleString("fr-FR")} L de lait écrémé</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Beurre de baratte</span>
            <strong class="calc-kpi-val">${butterLabel}</strong>
            <small>+ ~${r.buttermilkL.toLocaleString("fr-FR")} L de babeurre${state.salted && r.butterG > 0 ? ` • sel 1,5 % : ${r.saltG.toLocaleString("fr-FR")} g` : ""}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Option Ghee (clarifié)</span>
            <strong class="calc-kpi-val">${gheeLabel}</strong>
            <small>~99 % MG • se garde hors réfrigérateur • fumée ~230–250 °C</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Option Fromage entier</span>
            <strong class="calc-kpi-val">~${r.cheeseKg.toLocaleString("fr-FR")} kg</strong>
            <small>+ ~${r.wheyL.toLocaleString("fr-FR")} L de lactosérum (petit-lait)</small>
          </div>
        </div>

        <div class="lab-subpanel" style="margin-top:0.85rem;">
          <h4>Diagnostic thermique de barattage (${state.churnTemp} °C)</h4>
          <p style="margin:0.25rem 0 0;">${escapeHtml(r.tempStatus)}</p>
          <p style="margin:0.35rem 0 0;font-size:0.9rem;opacity:0.9;">${escapeHtml(r.milk.note)}</p>
        </div>

        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }

    const btn = host.querySelector('[data-action="validate"]');
    if (btn) {
      btn.className = `btn ${done ? "btn-completed" : "btn-primary"}`;
      btn.textContent = done ? "✓ Bilan laiterie validé" : "Valider mon plan de laiterie maison";
    }
  }

  function init() {
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur Laiterie maison • Chapitre 27.1</p>
          <h3>Rendements crème, beurre, ghee, fromage &amp; température de barattage</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" data-badge aria-live="polite"></span>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Type de lait utilisé</span>
          <select class="season-select" data-s="milkType">
            ${Object.entries(MILK_TYPES)
              .map(([k, v]) => `<option value="${k}" ${state.milkType === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Méthode d'écrémage</span>
          <select class="season-select" data-s="skimming">
            <option value="gravite" ${state.skimming === "gravite" ? "selected" : ""}>Gravité naturelle à la louche (12–24 h à 4–10 °C)</option>
            <option value="centrifugeuse" ${state.skimming === "centrifugeuse" ? "selected" : ""}>Écrémeuse centrifuge (manuelle ou électrique)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Volume de lait : <strong data-v-liters>${state.liters} L</strong></span>
          <input type="range" min="2" max="30" step="1" value="${state.liters}" data-r="liters" />
        </label>
        <label class="lab-field">
          <span>Température de la crème au barattage : <strong data-v-churnTemp>${state.churnTemp} °C</strong></span>
          <input type="range" min="4" max="22" step="1" value="${state.churnTemp}" data-r="churnTemp" />
        </label>
      </div>

      <div class="lab-checks-row" style="display:flex;flex-wrap:wrap;gap:0.65rem 1.2rem;margin:0.8rem 0 1rem;">
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.93rem;cursor:pointer;">
          <input type="checkbox" data-c="matured" ${state.matured ? "checked" : ""} />
          <span>Maturation lactique 12–24 h à 18–20 °C (diacétyle)</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.93rem;cursor:pointer;">
          <input type="checkbox" data-c="washed" ${state.washed ? "checked" : ""} />
          <span>Lavage 2–3× à l'eau potable glacée (4–8 °C) + malaxage</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.93rem;cursor:pointer;">
          <input type="checkbox" data-c="salted" ${state.salted ? "checked" : ""} />
          <span>Salage demi-sel (1,5 %)</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.93rem;cursor:pointer;">
          <input type="checkbox" data-c="vulnerablePublic" ${state.vulnerablePublic ? "checked" : ""} />
          <span>Consommation par femme enceinte, enfant &lt; 5 ans ou immunodéprimé</span>
        </label>
      </div>

      <div data-output></div>

      <div class="lab-actions-row">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate"></button>
      </div>
    `;

    update();

    host.querySelectorAll("[data-r]").forEach((inp) => {
      inp.addEventListener("input", () => {
        state[inp.dataset.r] = Number(inp.value);
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        state[sel.dataset.s] = sel.value;
        interactions += 1;
        update();
      });
    });
    host.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        state[chk.dataset.c] = chk.checked;
        interactions += 1;
        update();
      });
    });
    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-laiterie-beurre", {
          milkType: state.milkType,
          liters: state.liters,
          churnTemp: state.churnTemp,
          interactions,
        });
        update();
      }
    });
  }

  init();
}
