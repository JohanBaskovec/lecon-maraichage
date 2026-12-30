import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-jardin-foret"]');

if (host) {
  const SPECIES = {
    pommier_poirier: {
      label: "Pommier / Poirier (pépins — porte-greffe franc)",
      strata: "Strate 1 (franc, 8–10 m) ou Strate 2 (MM106 / cognassier, 3,5–5 m)",
      weeks: "8 à 12 semaines",
      temp: "2 à 5 °C (jamais < −2 °C prolongé)",
      medium: "50 % sable de rivière + 50 % vermiculite légèrement humide (essoré, zéro goutte !)",
      sowing: "Stratification nov.–févr. → semis mars–avril en planche profonde ou godet ≥ 18 cm.",
      clonal: "Marcottage en cépée (stooling) idéal sur pied mère MM106 ou cognassier BA29 : rabattre à 5–10 cm, butter 20–25 cm au printemps → 6–12 porte-greffes clonaux/an !",
      spacing: "10–12 m (franc) ou 5–6 m (demi-tige MM106) pour garder des clairières lumineuses à 20 ans.",
      guild: [
        "Fixateur N₂ : goumi du Japon (Elaeagnus multiflora) ou trèfle blanc",
        "Pompe minérale : 2–3 pieds de consoude Bocking 14 (stérile) à 1 m du tronc",
        "Anti-rongeurs : ciboulette, ail perpétuel et narcisses autour de la couronne",
        "Couvre-sol & lisière : fraisiers des bois + groseillier/cassissier côté clairière sud-est",
      ],
      note: "Rappel génétique : un pépin ne reproduit pas la variété du fruit mais donne un porte-greffe franc robuste à greffer à 1–2 ans (chap. 16.6).",
      warn: false,
    },
    prunier_cerisier: {
      label: "Prunier / Cerisier merisier (noyaux)",
      strata: "Strate 1 (merisier, 10–14 m) ou Strate 2 (prunier Saint-Julien, 4–6 m)",
      weeks: "14 à 18 semaines",
      temp: "2 à 5 °C (froid humide long)",
      medium: "Sable grossier + fibre de coco/vermiculite humide bien aéré, sous grillage maille ≤ 6 mm dessus ET dessous.",
      sowing: "Mise en stratification dès octobre (noyaux frais, jamais desséchés !) → semis mars–avril.",
      clonal: "Cépée (stooling) efficace sur prunier Saint-Julien ou Myrobolan ; boutures semi-aoûtées possibles pour certains pruniers.",
      spacing: "6–8 m (prunier) ou 12–15 m (cerisier franc, à placer en bordure nord !).",
      guild: [
        "Fixateur N₂ : goumi du Japon ou caraganier de Sibérie en lisière",
        "Herbacées : mélisse, achillée millefeuille, consoude Bocking 14",
        "Couvre-sol : thym serpolet ou fraisiers des bois en sol drainant",
        "Liane possible (sur vieux cerisier adulte) : houblon ou clématite",
      ],
      note: "Les noyaux craignent l'asphyxie et les mulots : ne détrempez jamais le sable et fermez intégralement la caisse au grillage fin.",
      warn: false,
    },
    pecher: {
      label: "Pêcher / Pêche de vigne (noyau)",
      strata: "Strate 2 (sous-canopée lumineuse, 3,5–5 m)",
      weeks: "12 à 16 semaines",
      temp: "2 à 5 °C",
      medium: "Sable de rivière humide aéré en silo extérieur au nord (grillage anti-rongeurs maille 6 mm).",
      sowing: "Stratifier dès octobre → semis en place ou en pot profond au printemps (pivot très fragile !).",
      clonal: "Semis de pêche de vigne assez fidèle à la variété ! Sinon écussonnage en août sur franc de pêcher ou amandier (sol calcaire).",
      spacing: "5–6 m en situation très lumineuse et abritée des vents froids (plein sud / sud-ouest).",
      guild: [
        "Compagnon anti-cloque & aromatique : ail perpétuel et ciboulette au pied",
        "Fixateur N₂ : trèfle incarnat ou lupin vivace (hors concurrence directe l'été)",
        "Herbacées : origan, camomille, tanaisie en bordure ensoleillée",
        "Couvre-sol : fraisiers remontants sur paillis léger",
      ],
      note: "Le pêcher déteste l'ombre : ne le placez JAMAIS sous une canopée fermée, réservez-lui une vraie clairière ensoleillée !",
      warn: false,
    },
    noyer: {
      label: "Noyer commun (Juglans regia — attention juglone !)",
      strata: "Strate 1 (grande canopée nord, 12–18 m)",
      weeks: "12 à 16 semaines",
      temp: "2 à 5 °C",
      medium: "Sable humide en caisse grillagée maille 6 mm dessus ET dessous (proie n° 1 des rongeurs et écureuils !).",
      sowing: "Noix fraîches non séchées au radiateur mises en sable en novembre → semis en place au printemps (pivot puissant).",
      clonal: "Pas de cépée ni bouture facile ; greffage de variétés sélectionnées (Franquette, Lara) en pépinière spécialisée.",
      spacing: "14–18 m en limite nord de parcelle (porte ombre et sécrète de la juglone allélopathique).",
      guild: [
        "⚠ UNIQUEMENT espèces tolérantes à la juglone !",
        "Arbustes tolérants : sureau noir, groseillier, cassissier, framboisier, mûrier",
        "Herbacées & bulbes tolérants : consoude, ail des ours (ombre fraîche), oignon rocambole",
        "✗ À PROSCRIRE sous sa couronne : pommier, poirier, tomate, pomme de terre, rhubarbe !",
      ],
      note: "Alerte allélopathie : la juglone des feuilles et racines du noyer freine ou tue pommiers et Solanacées sur tout le rayon de sa couronne.",
      warn: true,
    },
    noisetier: {
      label: "Noisetier (Corylus avellana)",
      strata: "Strate 2–3 (gros arbuste / cépée 3–5 m)",
      weeks: "12 à 16 semaines",
      temp: "2 à 5 °C",
      medium: "Sable + terreau léger humide en caisse 100 % grillagée (écureuils et mulots !).",
      sowing: "Noisettes fraîches récoltées en septembre → stratifiées immédiatement (perdent vite leur faculté si sèches).",
      clonal: "Marcottage par couchage ou cépée ultra-facile : couchez une tige souple dans le sol au printemps, sevrage enraciné à l'hiver suivant (100 % fidèle à la variété !).",
      spacing: "4–5 m (planter au moins 2 variétés différentes pour la pollinisation croisée par le vent).",
      guild: [
        "Fixateur N₂ : trèfle blanc ou caraganier en bordure lumineuse",
        "Strate 6 (ombre fraîche) : ail des ours, poireau perpétuel",
        "Mycorhizes : partenaire privilégié de la truffe (sol calcaire) et de nombreux champignons forestiers",
        "Arbuste compagnon : sureau noir et groseillier en lisière",
      ],
      note: "Les rejets de base du noisetier fournissent aussi gratuitement d'excellents tuteurs droits pour le potager !",
      warn: false,
    },
    chataignier: {
      label: "Châtaignier (Castanea sativa — sol acide/neutre)",
      strata: "Strate 1 (grande canopée nord, 15–20 m)",
      weeks: "8 à 12 semaines",
      temp: "2 à 5 °C",
      medium: "Sable humide ou feuilles mortes fraîches bien aérées (graine récalcitrante : ne doit JAMAIS sécher !).",
      sowing: "Stratification immédiate dès récolte d'octobre (trier par flottaison : écarter celles qui flottent/véreuses) → semis mars.",
      clonal: "Marcottage en cépée possible sur rejets jeunes ; greffage de variétés à gros fruits (Marigoule, Bouche de Bétizac) sur franc.",
      spacing: "14–18 m au nord sur sol non calcaire (pH < 6,8, redoute le calcaire actif !).",
      guild: [
        "Fixateur N₂ (sol acide/frais) : aulne ou genêt/trèfle en bordure",
        "Arbustes acidophiles en clairière : myrtillier, framboisier, mûrier",
        "Couvre-sol : fraisiers des bois, lierre terrestre",
        "Mycorhizes : roi des cèpes de Bordeaux (Boletus edulis) en symbiose racinaire !",
      ],
      note: "Vérifiez le pH avant plantation (test vinaigre, chap. 1.3) : le châtaignier jaunit et dépérit en sol calcaire.",
      warn: false,
    },
    argousier: {
      label: "Argousier (Hippophae rhamnoides — fixateur d'azote Frankia)",
      strata: "Strate 3 (arbuste fixateur de pleine lumière, 2–4 m)",
      weeks: "8 à 12 semaines",
      temp: "2 à 5 °C",
      medium: "Sable fin + vermiculite légèrement humide (graines nettoyées de toute pulpe acide).",
      sowing: "Stratifier déc.–févr. → semis léger en surface (5 mm) en mars au plein soleil.",
      clonal: "Prélèvement de drageons enracinés en hiver (atout : on connaît son sexe !) ou boutures semi-aoûtées en été.",
      spacing: "2,5–3 m en PLEIN SOLEIL uniquement — espèce DIOÏQUE : 1 pied mâle pollinisateur pour 4 à 6 femelles !",
      guild: [
        "Rôle clé : pompe à azote atmosphérique (actinorhizes Frankia) en sol pauvre ou drainant",
        "Entretien fertilité : tailler les rameaux en vert (coupe et paillage sur place) pour pailler les fruitiers voisins",
        "Compagnons héliophiles : pommier demi-tige espacé, thym, origan, achillée millefeuille",
        "Récolte : baies orange ultra-riches en vitamine C (récolte facile en congelant le rameau coupé !)",
      ],
      note: "Sans au moins un pied mâle dans le vent dominant, vos pieds femelles ne produiront aucune baie.",
      warn: false,
    },
    sureau: {
      label: "Sureau noir (Sambucus nigra)",
      strata: "Strate 3 (grand arbuste de lisière, 3–5 m)",
      weeks: "14 à 18 semaines (ou cycle chaud + froid)",
      temp: "2 à 5 °C (après 4 semaines tièdes si graines sèches)",
      medium: "Terreau léger + sable frais en caisse extérieure hivernale.",
      sowing: "Semis d'automne direct en caisse extérieure ou stratification froide longue.",
      clonal: "Bouturage ligneux hivernal ULTRA-FACILE (nov.–févr., rameau 20–25 cm diamètre crayon en terre légère → 90 % de reprise !).",
      spacing: "3–4 m en haie brise-vent, lisière mi-ombragée ou même sous un noyer (tolère la juglone !).",
      guild: [
        "Tolère la mi-ombre et la juglone du noyer : parfait tampon entre strate 1 et clairière",
        "Auxiliaires : fleurs très mellifères et refuge à coccinelles/syrphes dès le printemps",
        "Compagnons : consoude, groseillier, ail des ours, framboisier",
        "⚠ Cuisine : fleurs en sirop ou beignets, mais les baies noires doivent TOUJOURS être CUITES (sambunigrine crue toxique !).",
      ],
      note: "Inutile d'acheter des sureaux : 5 boutures de 20 cm en janvier produisent un bosquet vigoureux en 2 ans.",
      warn: false,
    },
  };

  let selected = "pommier_poirier";
  let done = isExerciseCompletedLocal("atelier-jardin-foret");
  let seen = new Set([selected]);

  function update() {
    const sp = SPECIES[selected];
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : `Exploré : ${seen.size} / 3 espèces`;
    }

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Stratification froide (2–5 °C)</span>
            <strong class="calc-kpi-val">${escapeHtml(sp.weeks)}</strong>
            <small>${escapeHtml(sp.temp)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Strate jardin-forêt</span>
            <strong class="calc-kpi-val" style="font-size:1rem;">${escapeHtml(sp.strata)}</strong>
            <small>${escapeHtml(sp.spacing)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Clonage / cépée / bouture</span>
            <strong class="calc-kpi-val" style="font-size:0.95rem;">Multiplication gratuite</strong>
            <small>${escapeHtml(sp.clonal)}</small>
          </div>
        </div>

        <div class="lab-diagnosis ${sp.warn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.45rem 0;"><strong>Substrat &amp; semis :</strong> ${escapeHtml(sp.medium)} — ${escapeHtml(sp.sowing)}</p>
          <p style="margin:0 0 0.4rem 0;"><strong>Guilde 7 strates compatible :</strong></p>
          <ul style="margin:0 0 0.5rem 0;padding-left:1.2rem;">
            ${sp.guild.map((g) => `<li>${escapeHtml(g)}</li>`).join("")}
          </ul>
          <p style="margin:0;font-size:0.92rem;"><strong>Point clé :</strong> ${escapeHtml(sp.note)}</p>
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Jardin-forêt &amp; pépinière • Chapitre 16.11</p>
        <h3>Planificateur de guildes (7 strates), stratification froide &amp; cépée</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field" style="grid-column:1 / -1;">
        <span>Choisissez une espèce d'arbre ou d'arbuste (explorez au moins 3 espèces pour valider)</span>
        <select class="season-select" data-s="species">
          ${Object.entries(SPECIES)
            .map(([k, v]) => `<option value="${k}" ${selected === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelector('[data-s="species"]')?.addEventListener("change", (e) => {
    selected = e.target.value;
    seen.add(selected);
    if (!done && seen.size >= 3) {
      done = true;
      recordExerciseComplete("atelier-jardin-foret", { explored: Array.from(seen) });
    }
    update();
  });

  update();
}
