import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-climat-2050"]');

if (host) {
  const REGIONS = {
    lille: {
      label: "Lille / Hauts-de-France",
      baseChill: 1220,
      baseHotDays: 3,
      analogues: {
        2: { city: "Tours / Angers", chillLoss: 230, hotDays: 11, trees: "Figuier (Ronde de Bordeaux), vigne PIWI (Solaris, Muscat Bleu), pêcher de vigne, kaki rustique (Nikita's Gift), pommiers sur MM106." },
        3: { city: "Poitiers / Nantes Sud", chillLoss: 350, hotDays: 18, trees: "Figuier bifère, kaki (Tipo, Rojo Brillante), amandier tardif (Lauranne), grenadier rustique (Provence), pommiers à besoins modérés sur franc/MM111." },
        4: { city: "Bordeaux / Agen", chillLoss: 480, hotDays: 29, trees: "Figuier, grenadier, kaki, amandier tardif, pacanier nordique (Pawnee), jujubier, niébé & sorgho en été ; cassissier uniquement à mi-ombre fraîche." },
      },
      invasives: [
        "Moustique tigre (Aedes albopictus) — en progression rapide vers le nord",
        "Punaise diabolique (Halyomorpha halys) — vergers & tomates",
        "Drosophila suzukii — fruits rouges & cerises",
        "Renouée du Japon (Reynoutria japonica) — talus et berges",
      ],
    },
    rennes: {
      label: "Rennes / Bretagne & Ouest",
      baseChill: 960,
      baseHotDays: 4,
      analogues: {
        2: { city: "Nantes / La Rochelle", chillLoss: 220, hotDays: 12, trees: "Figuier bifère, feijoa (−12 °C), kaki, vigne PIWI, pommiers peu exigeants en froid (Reine des Reinettes, Ariane) sur MM106." },
        3: { city: "Bordeaux / Cognac", chillLoss: 330, hotDays: 20, trees: "Figuier, grenadier (Parfianka), feijoa, kaki, amandier tardif (Tuono), pacanier nordique, olivier en littoral abrité." },
        4: { city: "Mont-de-Marsan / Toulouse", chillLoss: 450, hotDays: 32, trees: "Grenadier, figuier, kaki, feijoa, amandier, jujubier, olivier ; pommiers classiques en difficulté par manque de froid hivernal (< 550 h)." },
      },
      invasives: [
        "Frelon asiatique (Vespa velutina) — pression forte sur pollinisateurs",
        "Drosophila suzukii — fraises, framboises, mûres, cerises",
        "Moustique tigre — vigilance sur cuves et soucoupes",
        "Punaise diabolique — en expansion sur vergers et serres",
      ],
    },
    paris: {
      label: "Paris / Bassin parisien & Centre",
      baseChill: 1120,
      baseHotDays: 6,
      analogues: {
        2: { city: "Poitiers / Dijon Sud", chillLoss: 240, hotDays: 16, trees: "Figuier bifère, kaki, amandier tardif (Lauranne/Ferragnès), vigne PIWI (Souvignier Gris, Regent), pommiers/poiriers sur franc/MM111." },
        3: { city: "Lyon / Valence Nord", chillLoss: 360, hotDays: 26, trees: "Grenadier (Provence, Salavatski), figuier, kaki, amandier tardif, jujubier, pois chiche & patate douce ; abricotiers tardifs uniquement." },
        4: { city: "Toulouse / Montélimar", chillLoss: 500, hotDays: 40, trees: "Grenadier, figuier, kaki, pistachier sur térébinthe (zones sèches), amandier, olivier rustique (Aglandau), sorgho & niébé en été." },
      },
      invasives: [
        "Moustique tigre (installé) — routine hebdomadaire micro-gîtes",
        "Punaise diabolique — dégâts sur tomates, poires, noisettes",
        "Tuta absoluta — vigilance absolue sous serre de tomates",
        "Ambroisie & renouée du Japon — sols remués et friches",
      ],
    },
    strasbourg: {
      label: "Strasbourg / Grand Est",
      baseChill: 1340,
      baseHotDays: 7,
      analogues: {
        2: { city: "Dijon / Mâcon", chillLoss: 230, hotDays: 18, trees: "Vigne PIWI (Johanniter, Floréal), amandier très tardif, kaki rustique (Nikita's Gift, Tipo), figuier abrité, pommiers/poiriers sur franc." },
        3: { city: "Lyon / Nord Drôme", chillLoss: 350, hotDays: 29, trees: "Figuier (Ronde de Bordeaux, Pastilière), kaki, grenadier rustique, amandier tardif (Lauranne), jujubier, sorgho & pois chiche." },
        4: { city: "Valence / Avignon Nord", chillLoss: 490, hotDays: 42, trees: "Grenadier, figuier, kaki, amandier, pistachier sur térébinthe, pacanier nordique ; forte vigilance gel tardif sur floraisons avancées." },
      },
      invasives: [
        "Scarabée japonais (Popillia japonica) — ALERTE QUARANTAINE Alsace/Est (signalement FREDON obligatoire !)",
        "Punaise diabolique — pression déjà très élevée en vallée du Rhin",
        "Moustique tigre — installé en plaine d'Alsace",
        "Ambroisie & Drosophila suzukii — vignes et petits fruits",
      ],
    },
    lyon: {
      label: "Lyon / Couloir rhodanien",
      baseChill: 1080,
      baseHotDays: 12,
      analogues: {
        2: { city: "Montélimar / Avignon Nord", chillLoss: 250, hotDays: 28, trees: "Grenadier, figuier, kaki, amandier tardif sur GF677, olivier rustique (Aglandau, Bouteillan), jujubier, pois chiche & sorgho." },
        3: { city: "Avignon / Nîmes", chillLoss: 380, hotDays: 40, trees: "Olivier, pistachier sur térébinthe, grenadier, figuier, amandier, kaki, niébé ; potager basculé sur 2 saisons (printemps tôt + automne-hiver)." },
        4: { city: "Perpignan / Saragosse (intérieur)", chillLoss: 530, hotDays: 56, trees: "Pistachier, olivier, grenadier, figuier, jujubier, amandier ; pommier et cassissier quasi impossibles en plaine sans altitude." },
      },
      invasives: [
        "Ambroisie à feuilles d'armoise — foyer majeur Auvergne-Rhône-Alpes (arrachage juin–juillet !)",
        "Punaise diabolique & Tuta absoluta — pression forte en vergers et tunnels",
        "Moustique tigre — actif de mai à novembre",
        "Scarabée japonais — vigilance couloir alpin et Italie du Nord",
      ],
    },
    toulouse: {
      label: "Toulouse / Sud-Ouest & Lauragais",
      baseChill: 890,
      baseHotDays: 14,
      analogues: {
        2: { city: "Carcassonne / Nîmes", chillLoss: 230, hotDays: 30, trees: "Grenadier, figuier, kaki, amandier sur GF677, olivier (Aglandau), jujubier, feijoa, pois chiche & sorgho ; haie brise-vent anti-Autan vitale." },
        3: { city: "Perpignan / Murcie Nord", chillLoss: 350, hotDays: 44, trees: "Pistachier sur térébinthe, olivier, grenadier, amandier, figuier, pacanier en vallée fraîche ; arrêt des semis de salades en juillet–août." },
        4: { city: "Saragosse / Séville (intérieur)", chillLoss: 460, hotDays: 60, trees: "Pistachier, olivier, grenadier, figuier, jujubier, cactus figuier de Barbarie rustique ; ombrage 40 % + cuves intersaisonnières obligatoires." },
      },
      invasives: [
        "Frelon asiatique — forte pression historique dans tout le Sud-Ouest",
        "Moustique tigre & Tuta absoluta — vigilance mai à novembre",
        "Punaise diabolique — maïs, noisettes, tomates, vergers",
        "Ambroisie — en extension sur sols argilo-calcaires nus",
      ],
    },
    grenoble: {
      label: "Grenoble / Vallées alpines",
      baseChill: 1260,
      baseHotDays: 11,
      analogues: {
        2: { city: "Valence / Gap", chillLoss: 240, hotDays: 25, trees: "Kaki (Tipo, Nikita's Gift), figuier (Ronde de Bordeaux), amandier tardif, noyer sur sol profond, pommiers sur franc/MM111, vigne PIWI." },
        3: { city: "Avignon / Sisteron", chillLoss: 370, hotDays: 37, trees: "Grenadier, figuier, kaki, amandier tardif, jujubier, olivier en coteau drainé hors poche de gel ; ombrage nécessaire dans la cuvette." },
        4: { city: "Nîmes / Carpentras", chillLoss: 510, hotDays: 50, trees: "Grenadier, olivier, pistachier sur coteau sec, figuier, amandier ; attention au gel radiatif printanier en fond de vallée." },
      },
      invasives: [
        "Scarabée japonais (Popillia japonica) — front alpin prioritaire (Italie/Suisse proches)",
        "Ambroisie & renouée du Japon — vallées alluviales",
        "Punaise diabolique — noyers, vergers et potagers",
        "Moustique tigre — installé dans les vallées urbaines",
      ],
    },
  };

  const CHECKS = [
    { id: "paillis", label: "Paillis clair épais (10–15 cm) + objectif +1 à +2 % d'humus (sol-éponge)" },
    { id: "ombre", label: "Haie brise-vent perméable + filet d'ombrage 30–40 % prêt pour les pics > 33 °C" },
    { id: "eau", label: "Stockage d'eau de pluie muni d'une moustiquaire (cible 80–120 L/m² de potager) et/ou noues" },
    { id: "filet", label: "Filet anti-insectes (0,8–1 mm) + routine hebdomadaire zéro micro-gîte moustique tigre" },
  ];

  const state = {
    region: "lyon",
    delta: 3,
    checked: new Set(["paillis", "ombre"]),
  };

  let done = isExerciseCompletedLocal("atelier-climat-2050");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && (interactions >= 2 || state.checked.size === CHECKS.length)) {
      done = true;
      recordExerciseComplete("atelier-climat-2050", {
        region: state.region,
        delta: state.delta,
        checks: state.checked.size,
      });
    }
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur climat 2050";
    }

    host.querySelectorAll("[data-delta]").forEach((btn) => {
      const val = Number(btn.dataset.delta);
      btn.classList.toggle("is-active", val === state.delta);
      btn.setAttribute("aria-pressed", String(val === state.delta));
    });

    const reg = REGIONS[state.region];
    const sc = reg.analogues[state.delta];
    const futureChill = Math.max(220, reg.baseChill - sc.chillLoss);
    const chillPct = Math.round((sc.chillLoss / reg.baseChill) * 100);

    let chillWarn = "ok";
    let chillNote = `Dormance encore suffisante (${futureChill} h) pour la plupart des fruitiers, mais privilégiez les porte-greffes vigoureux et floraisons tardives.`;
    if (futureChill < 650) {
      chillWarn = "danger";
      chillNote = `Alerte heures de froid (${futureChill} h, −${chillPct} %) : cassissiers, cerisiers et pommiers exigeants (> 800 h) souffriront de débourrement erratique ! Basculez vers figuier, kaki, grenadier, amandier, olivier et variétés peu exigeantes en froid.`;
    } else if (futureChill < 850) {
      chillWarn = "warn";
      chillNote = `Zone charnière (${futureChill} h, −${chillPct} %) : évitez les variétés très exigeantes en froid (cassissier en plein soleil, certains pommiers nordiques) et anticipez les gelées tardives sur floraisons avancées.`;
    }

    const calendarAdvice =
      sc.hotDays >= 30
        ? "Calendrier à 2 saisons impératif : primeurs tôt (février–juin), pause/cultures thermophiles ombrées en juillet–août, puis grosse vague automne-hiver (août–décembre)."
        : sc.hotDays >= 18
        ? "Allégez les semis sensibles (laitue, épinard, radis) entre mi-juillet et mi-août, posez un voile d'ombrage 35 % sur tomates et exploitez l'automne rallongé."
        : "Profitez de la saison allongée pour les cultures chaudes (melon, poivron, patate douce) tout en renforçant paillis et réserves d'eau contre les sécheresses d'été.";

    const allReady = state.checked.size === CHECKS.length;

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Analogue climatique (+${state.delta} °C)</span>
            <strong class="calc-kpi-val">${escapeHtml(sc.city)}</strong>
            <small>Modèle pour choisir vos essences dès aujourd'hui</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Heures de froid estimées (0–7,2 °C)</span>
            <strong class="calc-kpi-val ${chillWarn === "danger" ? "is-danger" : ""}">≈ ${futureChill} h</strong>
            <small>−${sc.chillLoss} h (−${chillPct} %) contre ~${reg.baseChill} h historiques</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Jours très chauds (&gt; 35 °C / an)</span>
            <strong class="calc-kpi-val ${sc.hotDays >= 30 ? "is-danger" : ""}">≈ ${sc.hotDays} j/an</strong>
            <small>Contre ~${reg.baseHotDays} j/an sur la normale 1971–2000</small>
          </div>
        </div>

        <div class="lab-diagnosis ${chillWarn === "ok" && allReady ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.5rem 0;"><strong>Dormance fruitière :</strong> ${escapeHtml(chillNote)}</p>
          <p style="margin:0 0 0.5rem 0;"><strong>Arbres &amp; cultures à planter dès maintenant (horizon 50 ans) :</strong> ${escapeHtml(sc.trees)}</p>
          <p style="margin:0;"><strong>Calendrier potager :</strong> ${escapeHtml(calendarAdvice)}</p>
        </div>

        <div class="lab-subpanel" style="margin-top:0.85rem;">
          <h4>Alertes bio-agresseurs &amp; invasives prioritaires dans ce bassin</h4>
          <ul style="margin:0.4rem 0 0 1.2rem;padding:0;display:grid;gap:0.35rem;font-size:0.94rem;">
            ${reg.invasives.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
          </ul>
        </div>

        <div class="lab-subpanel" style="margin-top:0.85rem;">
          <h4>Liste de contrôle résilience eau, ombre &amp; protection : ${state.checked.size} / ${CHECKS.length}</h4>
          <div style="display:grid;gap:0.45rem;margin-top:0.45rem;">
            ${CHECKS.map(
              (c) => `
              <label style="display:flex;gap:0.5rem;align-items:flex-start;cursor:pointer;font-size:0.94rem;">
                <input type="checkbox" data-chk="${c.id}" ${state.checked.has(c.id) ? "checked" : ""} style="margin-top:0.2rem;" />
                <span>${escapeHtml(c.label)}</span>
              </label>`
            ).join("")}
          </div>
          <p style="margin:0.55rem 0 0 0;font-size:0.88rem;color:var(--muted);">
            ${
              allReady
                ? "✓ Votre terrain coche les 4 verrous majeurs d'adaptation au climat 2050 : sol-éponge, ombre, eau stockée et vigilance biologique."
                : "⚠ Cochez les 4 leviers clés : un seul maillon faible (ex. sol nu ou cuve ouverte au moustique tigre) suffit à fragiliser l'été."
            }
          </p>
        </div>
      `;

      out.querySelectorAll("[data-chk]").forEach((cb) => {
        cb.addEventListener("change", () => {
          if (cb.checked) state.checked.add(cb.dataset.chk);
          else state.checked.delete(cb.dataset.chk);
          markInteracted();
          update();
        });
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Climat 2050 &amp; espèces invasives • Chapitre 14.6</p>
        <h3>Simulateur d'analogue climatique : heures de froid, arbres d'avenir &amp; vigilance</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Votre bassin géographique</span>
        <select class="season-select" data-s="region">
          ${Object.entries(REGIONS)
            .map(([k, v]) => `<option value="${k}" ${state.region === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <div class="lab-field">
        <span>Scénario de réchauffement (France)</span>
        <div class="choice-pills" role="group" aria-label="Scénario thermique">
          <button type="button" class="pill-btn" data-delta="2">+2 °C (2030–2040)</button>
          <button type="button" class="pill-btn" data-delta="3">+3 °C (2050–2065)</button>
          <button type="button" class="pill-btn" data-delta="4">+4 °C (2080–2100)</button>
        </div>
      </div>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelector('[data-s="region"]').addEventListener("change", (e) => {
    state.region = e.target.value;
    markInteracted();
    update();
  });

  host.querySelectorAll("[data-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.delta = Number(btn.dataset.delta);
      markInteracted();
      update();
    });
  });

  update();
}
