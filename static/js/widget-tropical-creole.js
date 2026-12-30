import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-tropical-creole"]');

if (host) {
  const ZONES = {
    humide_littoral: {
      label: "Tropical humide littoral (Antilles basses, Guyane, Mayotte, côte au vent)",
      mulchFactor: 1.35,
      canopy: "Arbre à pain, cocotier, manguier, corossolier (espacés pour 50–60 % de lumière filtrée).",
      shrubs: "Bananiers (3 stipes : mère + fille + petite-fille), papayer, pois d'Angole, gliricidia.",
      vines: "Igname sur billon 40 cm + tuteur 3 m, christophine (chouchou) en treille mi-ombragée, haricot kilomètre.",
      rootsAndVeg: "Taro / dachine (zones fraîches), manioc sur butte drainée, gombo, piment végétarien, giraumon, brèdes & gingembre sous bananiers.",
      caremePlan: "Saison reine (déc.–mai Antilles / mai–oct. hémisphère Sud) : lancez tomates tropicalisées (Caraïbo), laitues (Minette), carottes, radis et haricots sous ombrière 30–40 % + paillis clair.",
      hivernagePlan: "Pluies torrentielles et chaleur nocturne (> 24 °C) : priorité absolue aux vivriers tropicaux sur billons drainants (25–30 cm) + abri parapluie ouvert sur les 4 côtés si tomates.",
      pestAlert: "Forte pression Ralstonia solanacearum (test du verre d'eau + greffage sur Solanum torvum), mouches des fruits (ramassage quotidien + augmentorium) et fourmis manioc (colliers lisses + Canavalia).",
    },
    altitude: {
      label: "Tropical d'altitude (Hauts de La Réunion, mornes 500–1 400 m, plateaux africains)",
      mulchFactor: 0.95,
      canopy: "Avocatier d'altitude, agrumes, bibacier / néflier du Japon, goyavier-fraise (goyavier de Chine).",
      shrubs: "Bananier rustique en fond de vallon abrité, pois d'Angole, caféier d'ombre, sureau / framboisier tropicalisé.",
      vines: "Christophine / chouchou (reine des Hauts !), grenadille / passiflore d'altitude, haricot à rames.",
      rootsAndVeg: "Pommes de terre, carottes, lentilles, choux, fraises, pois, salades quasi 12 mois/an + taro/songe et patate douce en secteurs abrités.",
      caremePlan: "Nuits fraîches (8–15 °C selon altitude) : excellence maraîchère sur tous les légumes tempérés (carottes, poireaux, choux, fraises, laitues) avec paillis modéré pour laisser le sol se réchauffer.",
      hivernagePlan: "Pluies de relief intenses et brouillard : cultivez sur billons en courbes de niveau stabilisés au vétiver, privilégiez chouchou, brèdes, haricots et abris parapluie anti-mildiou pour les tomates.",
      pestAlert: "Vigilance mildiou et bactérioses sur Solanacées en saison humide, mouches des légumes (Bactrocera/Zeugodacus) et érosion sur fortes pentes (haies de vétiver obligatoires).",
    },
    sec: {
      label: "Tropical sec / sous le vent (Grande-Terre, Sud Martinique, Ouest Réunion, Sahel)",
      mulchFactor: 1.15,
      canopy: "Manguier, tamarinier, moringa, neem, jujubier, agrumes irrigués en cuvette.",
      shrubs: "Pois d'Angole (champion anti-sécheresse fixateur de N₂ !), manioc arbustif, papayer paillé, bananier limité aux zones d'eaux grises/pluviales.",
      vines: "Dolique lablab, haricot kilomètre (Vigna unguiculata), calebasse et giraumon coureur.",
      rootsAndVeg: "Manioc (tolérance extrême au sec), patate douce (tapis vivant anti-évaporation), gombo, piment, oignon tropical, amarante, sorgho/mil en bordure.",
      caremePlan: "Sécheresse marquée et vent chaud : paillis clair très épais (15 cm), goutte-à-goutte sous paillis ou oyas, ombrière 35–40 % et stockage d'eau de pluie. Réservez l'eau aux planches intensives.",
      hivernagePlan: "Fenêtre précieuse de recharge hydrique : implantez aussitôt manioc, patate douce, pois d'Angole, gombo, igname rustique et noues d'infiltration pour capter chaque averse !",
      pestAlert: "Nématodes à galles (Meloidogyne) très actifs en sols chauds sableux : rotation obligatoire avec crotalaire (Crotalaria juncea) et œillets d'Inde (Tagetes), plus solarisation humide.",
    },
    cyclone: {
      label: "Zone exposée cyclones & fortes pentes (couloir cyclonique / alizés violents)",
      mulchFactor: 1.3,
      canopy: "Fruitiers maintenus BAS en gobelet aéré (≤ 3–4 m : agrumes, corossolier, avocatier taillé) + brise-vent souples (gliricidia, pois d'Angole).",
      shrubs: "Haies anti-érosives de vétiver (Chrysopogon zizanioides stérile, racines 2–3 m) en courbes de niveau ; bananiers nains (Dwarf Cavendish) en zone abritée.",
      vines: "Ignames sur tuteurs souples ou treillis bas démontables ; christophine sur pergola basse robuste haubanée.",
      rootsAndVeg: "SOCLE ANTI-CYCLONE SOUTERRAIN (survit à 200 km/h !) : manioc, patate douce, taro/dachine, igname + gombo, giraumon, piments et brèdes à cycle court.",
      caremePlan: "Hors pic cyclonique : profitez des alizés plus réguliers pour produire vos légumes tempérés (laitues, tomates, carottes, haricots) et renforcer vos haies de vétiver et réserves de boutures.",
      hivernagePlan: "Alerte cyclonique : billons de 30 cm en courbes de niveau, zéro sol nu, et bâches d'abris parapluie/ombrières fixées par clips pour être DÉBÂCHÉES en 30 min avant l'ouragan !",
      pestAlert: "Après cyclone : eau stagnante et blessures foliaires déclenchent Ralstonia et pourritures. Drainez vite, paillez à neuf avec les débris broyés et replantez aussitôt vos boutures de patate douce/brèdes.",
    },
  };

  const SOILS = {
    ferralsol: {
      label: "Ferralsol / Oxisol acide (argile kaolinite 1:1, faible CEC, Guyane/Mayotte/Afrique)",
      biocharKgM2: 1.8,
      advice: "CEC minérale très faible (3–12 cmol⁺/kg) et risque de toxicité Al³⁺ sous pH 5,0 : apportez du biochar PRÉ-CHARGÉ 2–4 sem. au compost (1,5–2 kg/m²) + dolomie douce vers pH 5,8–6,2 (jamais > 6,5 !).",
      chlordeconeWarn: false,
    },
    andosol: {
      label: "Andosol volcanique (Guadeloupe Basse-Terre, Nord Martinique, Réunion)",
      biocharKgM2: 1.0,
      advice: "Sol soufflé fertile sur allophanes, mais fixateur de phosphore si acide : zéro labour profond, compost riche en P, billons en courbes de niveau et biochar chargé (1 kg/m²) pour stabiliser l'humus.",
      chlordeconeWarn: true,
    },
    vertisol: {
      label: "Vertisol argileux gonflant / alluvial (Grande-Terre, Sud Martinique, plaines)",
      biocharKgM2: 1.2,
      advice: "Argiles 2:1 fertiles mais béton au sec et boue asphyxiante sous pluie : planches surélevées permanentes, JAMAIS de travail en terre mouillée et paillis épais 12–15 cm en continu.",
      chlordeconeWarn: false,
    },
  };

  const state = {
    zone: "humide_littoral",
    season: "hivernage",
    soil: "ferralsol",
    areaM2: 150,
  };

  let done = isExerciseCompletedLocal("atelier-tropical-creole");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-tropical-creole", {
        zone: state.zone,
        season: state.season,
        soil: state.soil,
        areaM2: state.areaM2,
      });
    }
  }

  function updateResults() {
    const z = ZONES[state.zone];
    const s = SOILS[state.soil];

    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur tropical";
    }

    const vArea = host.querySelector("[data-v-areaM2]");
    if (vArea) vArea.textContent = `${state.areaM2} m²`;

    host.querySelectorAll("[data-season]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.season === state.season);
    });

    // Annual mulch biomass need (~12-18 kg fresh/dry mixed per m2/yr under rapid tropical mineralization)
    const mulchMinKg = Math.round(state.areaM2 * 10 * z.mulchFactor);
    const mulchMaxKg = Math.round(state.areaM2 * 15 * z.mulchFactor);
    const biocharKg = Math.round(state.areaM2 * s.biocharKgM2);
    const compostChargeL = Math.round(biocharKg * 25); // ~1 kg biochar ≈ 3,5 L → 10–15 % en volume dans le compost
    const treesCount = Math.max(1, Math.round(state.areaM2 / 45));
    const bananaClumps = Math.max(2, Math.round(state.areaM2 / 25));
    const tuberM2 = Math.round(state.areaM2 * 0.45);

    const seasonPlan = state.season === "careme" ? z.caremePlan : z.hivernagePlan;
    const seasonTitle =
      state.season === "careme"
        ? "Calendrier Carême / Saison sèche fraîche"
        : "Calendrier Hivernage / Saison des pluies chaude";
    const hydroKpi =
      state.season === "hivernage"
        ? state.zone === "sec"
          ? { val: "Noues & paillis 12 cm", sub: "Capter chaque averse d'infiltration + implantation vivriers" }
          : { val: "Billons 25–30 cm", sub: "Drainage en courbes de niveau + abri parapluie ouvert" }
        : { val: "Paillis 12–15 cm", sub: "Ombrière 30–40 % + goutte-à-goutte / oyas" };

    const chlordeconeHtml = s.chlordeconeWarn
      ? `<p style="margin:0 0 0.45rem 0;"><strong>⛔ Alerte Chlordécone (Antilles — Guadeloupe &amp; Martinique) :</strong> sur andosol volcanique en ancienne zone bananière, demandez impérativement une <strong>analyse de sol gratuite JAFA (ARS / Promotion Santé, ex-IREPS)</strong> avant de planter igname, dachine, manioc ou patate douce ! En parcelle contaminée, cultivez <strong>tubercules et racines hors-sol en bacs sains</strong>, évitez aussi les <strong>cucurbitacées et légumes-feuilles (sensibilité intermédiaire)</strong> en pleine terre, et réservez le sol aux <strong>fruits et légumes-fruits aériens</strong> (tomate, piment, gombo, agrumes, bananes).</p>`
      : `<p style="margin:0 0 0.45rem 0;"><strong>Vigilance Chlordécone (si Antilles) :</strong> même hors zone bananière historique, vérifiez la cartographie locale et utilisez le programme gratuit <strong>JAFA (ARS / Promotion Santé)</strong> en cas de doute sur l'historique agricole du terrain.</p>`;

    const res = host.querySelector("[data-results]");
    if (!res) return;

    res.innerHTML = `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Biomasse paillis / an (minéralisation ×3–4)</span>
          <strong class="calc-kpi-val">${mulchMinKg.toLocaleString("fr-FR")}–${mulchMaxKg.toLocaleString("fr-FR")} kg</strong>
          <small>Feuilles bananier, vétiver, broyat gliricidia/pois d'Angole</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Biochar PRÉ-CHARGÉ (amendement fond)</span>
          <strong class="calc-kpi-val">${biocharKg.toLocaleString("fr-FR")} kg</strong>
          <small>À charger 2–4 sem. dans ≈ ${compostChargeL.toLocaleString("fr-FR")} L de compost (JAMAIS brut !)</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Dimensionnement jardin créole (${state.areaM2} m²)</span>
          <strong class="calc-kpi-val">${treesCount} arbre${treesCount > 1 ? "s" : ""} · ${bananaClumps} bananiers</strong>
          <small>≈ ${tuberM2} m² de racines vivrières + lianes &amp; brèdes</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Priorité hydraulique (${state.season === "hivernage" ? "Hivernage" : "Carême"})</span>
          <strong class="calc-kpi-val">${escapeHtml(hydroKpi.val)}</strong>
          <small>${escapeHtml(hydroKpi.sub)}</small>
        </div>
      </div>

      <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.5rem 0;"><strong>Architecture du jardin créole recommandée (${escapeHtml(z.label)}) :</strong></p>
        <p style="margin:0 0 0.35rem 0;">• <strong>Strate 1 — Canopée :</strong> ${escapeHtml(z.canopy)}</p>
        <p style="margin:0 0 0.35rem 0;">• <strong>Strate 2 — Arbustes &amp; géantes :</strong> ${escapeHtml(z.shrubs)}</p>
        <p style="margin:0 0 0.35rem 0;">• <strong>Strate 3 — Lianes &amp; treilles :</strong> ${escapeHtml(z.vines)}</p>
        <p style="margin:0 0 0.45rem 0;">• <strong>Strates 4–5 — Racines, maraîchage &amp; couvre-sol :</strong> ${escapeHtml(z.rootsAndVeg)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>${escapeHtml(seasonTitle)} :</strong> ${escapeHtml(seasonPlan)}</p>
        <p style="margin:0;"><strong>Stratégie sol (${escapeHtml(s.label)}) :</strong> ${escapeHtml(s.advice)}</p>
      </div>

      <div class="lab-diagnosis is-warn" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>⚠ Sécurité vitale Manioc amer &amp; Taro :</strong> identifiez toujours vos boutures (doux vs amer). Le <strong>manioc amer</strong> (linamarine → HCN mortel) impose <strong>épluchage intégral → râpage fin → fermentation/pressage (couleuvre/matapi) → séchage et grillage &gt; 100 °C</strong> (jamais cru ni simplement bouilli !). Cuisez aussi complètement tubercules et feuilles de taro/dachine (oxalates).</p>
        ${chlordeconeHtml}
        <p style="margin:0;"><strong>Santé des cultures :</strong> ${escapeHtml(z.pestAlert)}</p>
      </div>
    `;
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Maraîchage tropical &amp; Outre-mer • Chapitre 14.5</p>
        <h3>Planificateur Jardin Créole : strates, saisons, biochar &amp; sécurité</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.9rem;">
      <button type="button" class="pill-btn" data-season="careme">Carême / Saison sèche fraîche</button>
      <button type="button" class="pill-btn is-active" data-season="hivernage">Hivernage / Saison des pluies</button>
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Zone pédoclimatique tropicale</span>
        <select class="season-select" data-s="zone">
          ${Object.entries(ZONES)
            .map(([k, v]) => `<option value="${k}" ${state.zone === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>

      <label class="lab-field">
        <span>Type de sol dominant</span>
        <select class="season-select" data-s="soil">
          ${Object.entries(SOILS)
            .map(([k, v]) => `<option value="${k}" ${state.soil === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>

      <label class="lab-field">
        <span>Surface du jardin créole : <strong data-v-areaM2>${state.areaM2} m²</strong></span>
        <input type="range" min="20" max="1000" step="20" value="${state.areaM2}" data-r="areaM2" />
      </label>
    </div>

    <div data-results></div>
  `;

  host.querySelectorAll("[data-season]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.season = btn.dataset.season;
      markInteracted();
      updateResults();
    });
  });

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      updateResults();
    });
  });

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      updateResults();
    });
  });

  updateResults();
}
