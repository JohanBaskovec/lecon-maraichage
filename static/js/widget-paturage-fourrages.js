import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-paturage-fourrages"]');

if (host) {
  const CLIMATES = {
    sec: {
      label: "Sec / superficiel (< 650 mm/an · cible 0,4–0,6 UGB/ha)",
      maxGreen: 0.6,
      maxOrange: 0.8,
      springRest: "25–30 j",
      summerRest: "50–65 j",
      dmPerHa: 4200,
    },
    moyen: {
      label: "Tempéré moyen (700–900 mm/an · cible 0,6–0,9 UGB/ha)",
      maxGreen: 0.9,
      maxOrange: 1.15,
      springRest: "20–25 j",
      summerRest: "40–55 j",
      dmPerHa: 6500,
    },
    arrose: {
      label: "Frais & bien arrosé (> 950 mm/an · cible 0,9–1,2 UGB/ha)",
      maxGreen: 1.2,
      maxOrange: 1.45,
      springRest: "18–22 j",
      summerRest: "35–45 j",
      dmPerHa: 9000,
    },
  };

  const state = {
    areaHa: 2.0,
    climate: "moyen",
    ewes: 6,
    goats: 0,
    cows: 1,
    donkeys: 0,
    winterDays: 150,
  };

  let done = isExerciseCompletedLocal("atelier-paturage-fourrages");
  let interactions = 0;

  function fmt(n, digits = 1) {
    return n.toFixed(digits).replace(".", ",");
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-paturage-fourrages", {
        areaHa: state.areaHa,
        climate: state.climate,
        ewes: state.ewes,
        goats: state.goats,
        cows: state.cows,
        donkeys: state.donkeys,
        winterDays: state.winterDays,
      });
    }
  }

  function compute(s) {
    const clim = CLIMATES[s.climate];
    const ruminantUgb = s.ewes * 0.15 + s.goats * 0.15 + s.cows * 1.0;
    const donkeyUgb = s.donkeys * 0.5;
    const totalUgb = Number((ruminantUgb + donkeyUgb).toFixed(2));
    const stockingRate = s.areaHa > 0 ? totalUgb / s.areaHa : 0;

    // 12 paddocks cell architecture
    const paddockCount = 12;
    const paddockM2 = Math.round((s.areaHa * 10000) / paddockCount);
    const paddockAres = paddockM2 / 100;
    const instantUgbHa = s.areaHa > 0 ? totalUgb / (s.areaHa / paddockCount) : 0;

    // Winter dry matter (MS) & hay tonnage (85 % MS + ~10 % rack refusal)
    const dailyMsKg = ruminantUgb * 13.0 + s.donkeys * 4.3;
    const dailyHayKg = ruminantUgb * 16.8 + s.donkeys * 5.56;
    const totalMsKg = Math.round(dailyMsKg * s.winterDays);
    const totalHayKg = Math.round(dailyHayKg * s.winterDays);
    const totalHayTons = totalHayKg / 1000;
    const roundBales = Math.ceil(totalHayKg / 250);
    const smallBales = Math.ceil(totalHayKg / 18);
    const storageM3 = Math.max(1, Math.round(totalHayTons * 8));

    // Diagnostic vert / orange / rouge
    let status = "ok";
    let pillText = "Vert · Chargement équilibré";
    let summary = "";

    if (totalUgb === 0) {
      status = "warn";
      pillText = "Aucun animal sélectionné";
      summary = "Ajoutez au moins un animal dans les curseurs ci-dessus pour dimensionner vos paddocks et vos stocks de foin.";
    } else if (stockingRate <= clim.maxGreen) {
      status = "ok";
      if (stockingRate < 0.28) {
        pillText = "Vert · Sous-chargement (fauche conseillée)";
        summary = `À ${fmt(stockingRate, 2)} UGB/ha, votre prairie produit largement plus que les besoins : débrayez 4 à 6 paddocks au printemps pour faucher votre propre foin d'hiver et éviter l'embroussaillement.`;
      } else {
        pillText = "Vert · Chargement autonome équilibré";
        summary = `À ${fmt(stockingRate, 2)} UGB/ha (plafond autonome ${fmt(clim.maxGreen, 2)} UGB/ha pour ce climat), votre système est cohérent en 100 % herbe avec débrayage printanier de 3 à 4 paddocks pour une partie du foin.`;
      }
    } else if (stockingRate <= clim.maxOrange) {
      status = "warn";
      pillText = "Orange · Chargement tendu";
      summary = `À ${fmt(stockingRate, 2)} UGB/ha (au-dessus de ${fmt(clim.maxGreen, 2)} UGB/ha), l'autonomie fourragère est limite : la moindre sécheresse estivale imposera un achat de foin extérieur et un pilotage très rigoureux des hauteurs (sortie ≥ 6–8 cm).`;
    } else {
      status = "danger";
      pillText = "Rouge · Surpâturage sévère";
      summary = `À ${fmt(stockingRate, 2)} UGB/ha (très au-dessus de ${fmt(clim.maxOrange, 2)} UGB/ha), votre surface est insuffisante : surpâturage garanti, explosion des rumex/chardons, forte charge parasitaire et achat quasi intégral du foin. Réduisez le cheptel ou augmentez la surface.`;
    }

    const notes = [];
    if (s.ewes === 1 || s.goats === 1 || s.cows === 1 || s.donkeys === 1) {
      notes.push("Bien-être grégaire : évitez de garder un seul animal d'une espèce (préférez au minimum 2 congénères).");
    }
    if (s.cows > 0 && s.ewes > 0) {
      notes.push("Synergie sanitaire forte : alterner bovins et ovins sur vos 12 paddocks casse le cycle des strongles digestifs spécifiques à chaque espèce !");
    }
    if (s.ewes > 0 && (s.goats > 0 || s.cows > 0)) {
      notes.push("Vigilance cuivre (ovins) : utilisez impérativement une pierre minérale « spécial ovins » SANS cuivre pour tout lot incluant des brebis.");
    }
    if (s.donkeys > 0) {
      notes.push("Ration des ânes : remplacez 40–50 % de leur part de foin riche par de la paille propre d'orge/avoine et limitez l'herbe grasse de printemps (prévention fourbure). Éloignez robinier et érable sycomore.");
    }
    if (totalUgb > 0) {
      notes.push(`Pilotage cellulaire (12 paddocks de ${paddockM2.toLocaleString("fr-FR")} m²) : séjour 2–4 jours, entrée 18–25 cm, sortie ≥ 6–8 cm, repos ${clim.springRest} au printemps → ${clim.summerRest} en été (arbres fourragers recommandés en juillet–août).`);
      notes.push(`Stockage sûr : prévoyez ~${storageM3} m³ hors sol sur palettes sous hangar ventilé ou bâche respirante (jamais de plastique étanche) et distribuez en râtelier.`);
    }

    // Gauge percentage capped at 100% (at 1.6× maxOrange)
    const gaugeMax = clim.maxOrange * 1.45;
    const fillPct = Math.min(100, Math.round((stockingRate / gaugeMax) * 100));
    const targetPct = Math.min(95, Math.round((clim.maxGreen / gaugeMax) * 100));

    return {
      clim,
      totalUgb,
      stockingRate,
      paddockCount,
      paddockM2,
      paddockAres,
      instantUgbHa,
      dailyMsKg,
      totalMsKg,
      totalHayKg,
      totalHayTons,
      roundBales,
      smallBales,
      storageM3,
      status,
      pillText,
      summary,
      notes,
      fillPct,
      targetPct,
    };
  }

  function update() {
    const r = compute(state);
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calculateur UGB & Fourrages";
    }

    const setVal = (key, text) => {
      const el = host.querySelector(`[data-v-${key}]`);
      if (el) el.textContent = text;
    };
    setVal("areaHa", `${fmt(state.areaHa, 1)} ha (${Math.round(state.areaHa * 10000).toLocaleString("fr-FR")} m²)`);
    setVal("ewes", `${state.ewes} (${fmt(state.ewes * 0.15, 2)} UGB)`);
    setVal("goats", `${state.goats} (${fmt(state.goats * 0.15, 2)} UGB)`);
    setVal("cows", `${state.cows} (${fmt(state.cows * 1.0, 2)} UGB)`);
    setVal("donkeys", `${state.donkeys} (${fmt(state.donkeys * 0.5, 2)} UGB)`);
    setVal("winterDays", `${state.winterDays} jours`);

    const fillCls = r.status === "danger" ? "is-danger" : r.status === "warn" ? "is-warn" : "";
    const diagCls = r.status === "ok" ? "is-ok" : "is-warn";
    const valCls = r.status === "danger" ? "is-danger" : "";
    const dangerStyle =
      r.status === "danger"
        ? "border-color:#b91c1c;background:rgba(185,28,28,0.09);color:var(--ink);"
        : "";

    const out = host.querySelector("[data-results]");
    if (out) {
      out.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;margin-top:0.85rem;">
          <span class="atelier-pill ${r.status === "ok" ? "is-ok" : r.status === "warn" ? "is-warn" : "is-danger"}">${escapeHtml(r.pillText)}</span>
          <span style="font-size:0.86rem;opacity:0.88;">Seuil autonome visé : ≤ ${fmt(r.clim.maxGreen, 2)} UGB/ha</span>
        </div>

        <div class="npk-bars" style="margin:0.65rem 0 0.9rem;">
          <div>
            <div class="npk-bar-head">
              <span>Chargement annuel calculé</span>
              <strong>${fmt(r.stockingRate, 2)} UGB/ha</strong>
            </div>
            <div class="npk-track">
              <div class="npk-fill ${fillCls}" style="width:${r.fillPct}%;"></div>
              <div class="npk-target-line" style="left:${r.targetPct}%;" title="Plafond autonome vert"></div>
            </div>
          </div>
        </div>

        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Effectif total &amp; chargement</span>
            <strong class="calc-kpi-val ${valCls}">${fmt(r.totalUgb, 2)} UGB</strong>
            <small>${fmt(r.stockingRate, 2)} UGB/ha annuel · ~${fmt(r.instantUgbHa, 1)} UGB/ha instantané</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Taille de 1 paddock (sur 12)</span>
            <strong class="calc-kpi-val">${r.paddockM2.toLocaleString("fr-FR")} m²</strong>
            <small>Soit ${fmt(r.paddockAres, 1)} ares · séjour 2–4 j · sortie ≥ 6–8 cm</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Foin sec à stocker (${state.winterDays} j)</span>
            <strong class="calc-kpi-val">${fmt(r.totalHayTons, 2)} t</strong>
            <small>${r.totalMsKg.toLocaleString("fr-FR")} kg MS (${fmt(r.dailyMsKg, 1)} kg MS/j) + 10 % refus</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Équivalent en bottes</span>
            <strong class="calc-kpi-val">${r.roundBales} ronde${r.roundBales > 1 ? "s" : ""}</strong>
            <small>Bottes ~250 kg · ou ≈ ${r.smallBales.toLocaleString("fr-FR")} petite${r.smallBales > 1 ? "s" : ""} botte${r.smallBales > 1 ? "s" : ""} (~18 kg)</small>
          </div>
        </div>

        <div class="lab-diagnosis ${diagCls}" style="margin-top:0.85rem;${dangerStyle}" aria-live="polite">
          <p style="margin:0 0 0.45rem 0;"><strong>Diagnostic de chargement :</strong> ${escapeHtml(r.summary)}</p>
          ${r.notes.length > 0 ? `<ul style="margin:0;padding-left:1.2rem;">${r.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}</ul>` : ""}
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Pâturage tournant &amp; autonomie fourragère • Chapitre 21.2</p>
        <h3>Calculateur Pâturage tournant : UGB/ha, 12 paddocks &amp; stocks de foin d'hiver</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Surface totale de prairie : <strong data-v-areaHa></strong></span>
        <input type="range" min="0.2" max="10" step="0.1" value="${state.areaHa}" data-r="areaHa" />
      </label>
      <label class="lab-field">
        <span>Potentiel pédoclimatique de la prairie</span>
        <select class="season-select" data-s="climate">
          ${Object.entries(CLIMATES)
            .map(([k, v]) => `<option value="${k}" ${state.climate === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Brebis (0,15 UGB) : <strong data-v-ewes></strong></span>
        <input type="range" min="0" max="30" step="1" value="${state.ewes}" data-r="ewes" />
      </label>
      <label class="lab-field">
        <span>Chèvres (0,15 UGB) : <strong data-v-goats></strong></span>
        <input type="range" min="0" max="20" step="1" value="${state.goats}" data-r="goats" />
      </label>
      <label class="lab-field">
        <span>Vaches adultes (1,0 UGB) : <strong data-v-cows></strong></span>
        <input type="range" min="0" max="8" step="1" value="${state.cows}" data-r="cows" />
      </label>
      <label class="lab-field">
        <span>Ânes (0,5 UGB) : <strong data-v-donkeys></strong></span>
        <input type="range" min="0" max="6" step="1" value="${state.donkeys}" data-r="donkeys" />
      </label>
      <label class="lab-field">
        <span>Durée d'affouragement hivernal au foin : <strong data-v-winterDays></strong></span>
        <input type="range" min="90" max="210" step="10" value="${state.winterDays}" data-r="winterDays" />
      </label>
    </div>

    <div data-results></div>
  `;

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      update();
    });
  });

  update();
}
