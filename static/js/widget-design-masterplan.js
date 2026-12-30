import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-design-masterplan"]');

if (host) {
  const SCALES = {
    s100: {
      label: "Jardin urbain / cour (100 m²)",
      alleys: "Passe-pieds 0,35–0,40 m · Allée principale brouette 0,95–1,10 m (pente ≤ 5 %).",
      zones: "Zone 1 en bord de porte (aromatiques, salades, lombricompost) + Zone 2 (3–4 planches intensives, mur fruitier) + mini-refuge biodiversité (1–2 m²).",
      targetKm: 45,
      ideal: { serre: 8, compost: 8, poules: 12, eau: 6 },
    },
    s1000: {
      label: "Jardin familial autonome (1 000 m²)",
      alleys: "Passe-pieds 0,40 m · Allée brouette 1,10–1,20 m · Accès livraison remorque 2,20–2,50 m jusqu'au compost.",
      zones: "Zone 1 (aromatiques, pépinière, serre, compost) → Zone 2 (potager 80–120 m², petits fruits, poulailler) → Zone 3 (verger demi-tige) → Zone 5 (haie libre 40 m²).",
      targetKm: 110,
      ideal: { serre: 15, compost: 15, poules: 22, eau: 12 },
    },
    s5000: {
      label: "Grande parcelle vivrière (5 000 m²)",
      alleys: "Allée brouette 1,20 m · Piste remorque / micro-tracteur 2,50 m + aire de retournement Ø 8–9 m près du bloc lavage/compost.",
      zones: "Zone 1 (pépinière, serre primeurs, lavage) → Zone 2 (planches + basse-cour) → Zone 3 (verger haute-tige, vivriers) → Zone 4 (bois/trognes) → Zone 5 (mare/bosquet).",
      targetKm: 165,
      ideal: { serre: 20, compost: 18, poules: 30, eau: 18 },
    },
    s3ha: {
      label: "Micro-ferme / domaine (2 à 5 ha)",
      alleys: "Chemin porteur tracteur / livraison 3,50–4,00 m (hauteur libre ≥ 4 m, bandes de roulement 0/31,5) + boucle de retournement Ø 10 m.",
      zones: "Zone 1–2 regroupées autour du hangar (pépinière, serres, station lavage, maraîchage intensif, basse-cour) → Zone 3 (verger, céréales, pâturages) → Zones 4–5 (bois + 15 % sauvage).",
      targetKm: 220,
      ideal: { serre: 25, compost: 25, poules: 35, eau: 20 },
    },
  };

  const MAPS = [
    { id: "ign", label: "Géoportail IGN : courbes de niveau, LIDAR HD, cadastre & « Remonter le temps » (1950–2025)" },
    { id: "brgm", label: "InfoTerre BRGM : géologie 1/50 000 (roche-mère), nappes phréatiques & BASIAS/BASOL" },
    { id: "georisques", label: "Géorisques : PPRI inondation, Retrait-Gonflement Argiles (RGA) & feux de forêt (OLD)" },
    { id: "solaire", label: "Cadastre solaire / PVGIS : masques d'hiver (ombre à 19° de hauteur) & gisement solaire" },
    { id: "gpu", label: "Géoportail de l'Urbanisme (GPU) : règlement PLU (zones U/A/N, serres, abris, clôtures)" },
  ];

  const state = {
    scale: "s1000",
    dSerre: 35,
    dCompost: 30,
    dPoules: 55,
    dEau: 25,
    hasPoules: true,
    checkedMaps: new Set(["ign", "georisques"]),
  };

  let done = isExerciseCompletedLocal("atelier-design-masterplan");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && (interactions >= 2 || state.checkedMaps.size === MAPS.length)) {
      done = true;
      recordExerciseComplete("atelier-design-masterplan", {
        scale: state.scale,
        dSerre: state.dSerre,
        dCompost: state.dCompost,
        dPoules: state.dPoules,
      });
    }
  }

  function compute() {
    const sc = SCALES[state.scale];
    // Annual round-trip visits (2x distance per round trip):
    // Serre/potager: 2 visits/day * 260 days = 520 round trips
    // Compost: 1.5 visits/day * 320 days = 480 round trips
    // Poulailler: 2 visits/day * 365 days = 730 round trips (if active)
    // Point d'eau / arrosoir: 1.5 visits/day * 200 days = 300 round trips
    const kmSerre = (state.dSerre * 2 * 520) / 1000;
    const kmCompost = (state.dCompost * 2 * 480) / 1000;
    const kmPoules = state.hasPoules ? (state.dPoules * 2 * 730) / 1000 : 0;
    const kmEau = (state.dEau * 2 * 300) / 1000;
    const totalKm = kmSerre + kmCompost + kmPoules + kmEau;

    const optKm =
      (sc.ideal.serre * 2 * 520 +
        sc.ideal.compost * 2 * 480 +
        (state.hasPoules ? sc.ideal.poules * 2 * 730 : 0) +
        sc.ideal.eau * 2 * 300) /
      1000;

    const savedKm = Math.max(0, totalKm - optKm);
    const hoursWasted = savedKm / 3.5; // 3.5 km/h chargé (brouette/seau/bottes)

    const alerts = [];
    if (state.dSerre > sc.ideal.serre + 15) {
      alerts.push(`Serre / potager intensif trop loin (${state.dSerre} m → cible ≤ ${sc.ideal.serre + 10} m) : perte d'observation quotidienne et de temps d'ouverture/arrosage.`);
    }
    if (state.dCompost > sc.ideal.compost + 12) {
      alerts.push(`Compost éloigné (${state.dCompost} m → cible ≤ ${sc.ideal.compost + 10} m) : en plein hiver pluvieux, un compost > 30 m finit souvent abandonné.`);
    }
    if (state.hasPoules && state.dPoules > sc.ideal.poules + 18) {
      alerts.push(`Poulailler trop reculé (${state.dPoules} m → ${kmPoules.toFixed(0)} km/an rien que pour les poules !) : rapprochez-le en bordure de zone 2, sous le vent dominant.`);
    }
    if (state.dEau > sc.ideal.eau + 12) {
      alerts.push(`Point d'eau éloigné (${state.dEau} m) : ne portez jamais l'eau à la main sur cette distance — posez une cuve tampon en zone 1 ou un tuyau PEHD enterré !`);
    }

    return { sc, totalKm, optKm, savedKm, hoursWasted, alerts };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Auditeur de plan directeur";
    }

    const r = compute();
    const setTxt = (sel, txt) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setTxt("[data-v-serre]", `${state.dSerre} m`);
    setTxt("[data-v-compost]", `${state.dCompost} m`);
    setTxt("[data-v-poules]", state.hasPoules ? `${state.dPoules} m` : "Sans poulailler");
    setTxt("[data-v-eau]", `${state.dEau} m`);

    const pouleInput = host.querySelector('[data-r="dPoules"]');
    if (pouleInput) pouleInput.disabled = !state.hasPoules;

    const allMaps = state.checkedMaps.size === MAPS.length;
    const isOptimal = r.alerts.length === 0;

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Marche annuelle estimée</span>
            <strong class="calc-kpi-val ${r.savedKm > 90 ? "is-danger" : ""}">≈ ${Math.round(r.totalKm)} km/an</strong>
            <small>Allers-retours quotidiens cumulés (serre, compost, eau${state.hasPoules ? ", poules" : ""})</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Économie possible par zonage</span>
            <strong class="calc-kpi-val">−${Math.round(r.savedKm)} km/an</strong>
            <small>Cible optimisée ≈ ${Math.round(r.optKm)} km/an pour cette surface</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Temps gagné (à 3,5 km/h chargé)</span>
            <strong class="calc-kpi-val">≈ ${Math.round(r.hoursWasted)} h/an</strong>
            <small>Soit ≈ ${(r.hoursWasted / 7).toFixed(1).replace(".", ",")} journées de travail récupérées</small>
          </div>
        </div>

        <div class="lab-diagnosis ${isOptimal ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          ${
            isOptimal
              ? `<p style="margin:0 0 0.5rem 0;"><strong>✓ Flux fluides (« boucle de 3 minutes » respectée) :</strong> vos pôles quotidiens sont bien groupés en zones 1–2, ce qui limite la fatigue et améliore la surveillance des cultures.</p>`
              : `<p style="margin:0 0 0.45rem 0;"><strong>⚠ Points d'implantation à corriger (${r.alerts.length}) :</strong></p>
                 <ul style="margin:0 0 0.55rem 1.2rem;padding:0;display:grid;gap:0.3rem;">
                   ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
                 </ul>`
          }
          <p style="margin:0 0 0.45rem 0;"><strong>Zonage conseillé :</strong> ${escapeHtml(r.sc.zones)}</p>
          <p style="margin:0;"><strong>Allées &amp; accès :</strong> ${escapeHtml(r.sc.alleys)}</p>
        </div>

        <div class="lab-subpanel" style="margin-top:0.85rem;">
          <h4>Liste de contrôle des cartes publiques gratuites avant travaux : ${state.checkedMaps.size} / ${MAPS.length}</h4>
          <div style="display:grid;gap:0.45rem;margin-top:0.45rem;">
            ${MAPS.map(
              (m) => `
              <label style="display:flex;gap:0.5rem;align-items:flex-start;cursor:pointer;font-size:0.94rem;">
                <input type="checkbox" data-map="${m.id}" ${state.checkedMaps.has(m.id) ? "checked" : ""} style="margin-top:0.2rem;" />
                <span>${escapeHtml(m.label)}</span>
              </label>`
            ).join("")}
          </div>
          <p style="margin:0.55rem 0 0 0;font-size:0.88rem;color:var(--muted);">
            ${
              allMaps
                ? "✓ Diagnostic cartographique complet : votre plan de masse repose sur la géologie, l'eau, le soleil d'hiver et le PLU réels !"
                : "⚠ Cochez les 5 portails : ignorer le RGA (argiles), le PPRI ou l'historique IGN expose à des erreurs très coûteuses."
            }
          </p>
        </div>
      `;

      out.querySelectorAll("[data-map]").forEach((cb) => {
        cb.addEventListener("change", () => {
          if (cb.checked) state.checkedMaps.add(cb.dataset.map);
          else state.checkedMaps.delete(cb.dataset.map);
          markInteracted();
          update();
        });
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Conception globale &amp; flux • Chapitre 20.1</p>
        <h3>Auditeur de plan directeur : distances, kilomètres annuels, zonage &amp; cartes IGN/BRGM</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Échelle du terrain</span>
        <select class="season-select" data-s="scale">
          ${Object.entries(SCALES)
            .map(([k, v]) => `<option value="${k}" ${state.scale === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Maison → Serre / Potager zone 1 : <strong data-v-serre></strong></span>
        <input type="range" min="5" max="120" step="5" value="${state.dSerre}" data-r="dSerre" />
      </label>
      <label class="lab-field">
        <span>Maison → Compost : <strong data-v-compost></strong></span>
        <input type="range" min="5" max="100" step="5" value="${state.dCompost}" data-r="dCompost" />
      </label>
      <label class="lab-field">
        <span>Maison → Poulailler : <strong data-v-poules></strong></span>
        <input type="range" min="10" max="140" step="5" value="${state.dPoules}" data-r="dPoules" />
      </label>
      <label class="lab-field">
        <span>Maison / Planches → Point d'eau : <strong data-v-eau></strong></span>
        <input type="range" min="5" max="100" step="5" value="${state.dEau}" data-r="dEau" />
      </label>
      <label class="lab-checkbox-field" style="align-self:end;">
        <input type="checkbox" data-poules-toggle ${state.hasPoules ? "checked" : ""} />
        <span>Inclure un poulailler (2 visites/jour)</span>
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelector('[data-s="scale"]').addEventListener("change", (e) => {
    state.scale = e.target.value;
    markInteracted();
    update();
  });

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });

  host.querySelector("[data-poules-toggle]").addEventListener("change", (e) => {
    state.hasPoules = e.target.checked;
    markInteracted();
    update();
  });

  update();
}
