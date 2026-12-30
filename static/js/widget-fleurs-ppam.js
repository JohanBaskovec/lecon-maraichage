import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-fleurs-ppam"]');

if (host) {
  const ITEMS = {
    zinnia: {
      cat: "fleur",
      label: "Zinnia (Benary's Giant)",
      latin: "Zinnia elegans",
      harvestStage: "Test du secouage : la tige sous la fleur reste bien raide sans plier",
      pinch: "Oui, pincer à 20 cm (au-dessus de la 4ᵉ paire de feuilles)",
      yieldPerM: 90,
      yieldUnit: "tiges / saison",
      dryRatio: null,
      dryTemp: "Conditionnement eau fraîche 4–12 h",
      vaseOrDry: "Tenue en vase : 8–12 jours (zéro feuille immergée)",
      usage: "Bouquets frais d'été & d'automne (à coupes répétées très productif).",
      legal: "Fleur coupée : vente directe libre, aucun monopole pharmaceutique.",
    },
    cosmos: {
      cat: "fleur",
      label: "Cosmos (bipinnatus / sulfureux)",
      latin: "Cosmos bipinnatus / C. sulphureus",
      harvestStage: "Bouton coloré tout juste entrouvert (pétales dépliés, cœur fermé)",
      pinch: "Oui, pincer à 25 cm · Sol peu azoté",
      yieldPerM: 110,
      yieldUnit: "tiges / saison",
      dryRatio: null,
      dryTemp: "Eau fraîche à l'ombre 4–8 h",
      vaseOrDry: "Tenue en vase : 5–7 jours",
      usage: "Bouquets légers et champêtres ; C. sulphureus est aussi une superbe plante tinctoriale (orangés vifs).",
      legal: "Fleur coupée / tinctoriale : vente directe libre.",
    },
    dahlia: {
      cat: "fleur",
      label: "Dahlia (types boule / pompon)",
      latin: "Dahlia pinnata",
      harvestStage: "Fleur ouverte à 80–90 % (ne s'ouvre plus après la coupe)",
      pinch: "Oui, pincer à 25–30 cm pour obtenir 6–8 longues tiges droites",
      yieldPerM: 65,
      yieldUnit: "tiges / saison",
      dryRatio: null,
      dryTemp: "Eau fraîche propre à l'aube",
      vaseOrDry: "Tenue en vase : 5–7 jours",
      usage: "Pièce maîtresse des bouquets d'été-automne ; tubercules divisibles gratuitement au printemps.",
      legal: "Fleur coupée : vente directe libre.",
    },
    immortelle: {
      cat: "sec",
      label: "Immortelle à bractées",
      latin: "Xerochrysum bracteatum",
      harvestStage: "Très tôt : 2–3 rangées externes de bractées ouvertes, cœur encore fermé !",
      pinch: "Oui, pincer à 15–20 cm",
      yieldPerM: 95,
      yieldUnit: "tiges sèches / saison",
      dryRatio: 3.5,
      dryTemp: "Obscurité ventilée · 25–30 °C · 7–10 j (tête en bas)",
      vaseOrDry: "Bouquet sec : conservation > 12 mois sans eau",
      usage: "Bouquets secs d'hiver et couronnes durables aux couleurs intactes.",
      legal: "Fleur séchée ornementale : vente directe libre.",
    },
    verveine: {
      cat: "ppam",
      label: "Verveine citronnelle (odorante)",
      latin: "Aloysia citrodora",
      harvestStage: "Feuilles avant floraison, fin de matinée sèche après rosée (2–3 coupes/an)",
      pinch: "Taille de formation au printemps · Gélive sous −5 °C",
      yieldPerM: 0.9,
      yieldUnit: "kg frais / m linéaire",
      dryRatio: 5.5,
      dryTemp: "Séchoir obscur · 25–30 °C maximum · 3–4 j (citral très volatil !)",
      vaseOrDry: "Bocal ambré hermétique en feuilles entières (12 mois)",
      usage: "Tisane parfumée très recherchée, sirops et infusions glacées.",
      legal: "Inscrite aux 148 plantes libérées (décret 2008-841, feuilles) — vente en tisane alimentaire sans allégation médicale.",
    },
    melisse: {
      cat: "ppam",
      label: "Mélisse officinale",
      latin: "Melissa officinalis",
      harvestStage: "Juste AVANT la floraison, temps sec sans écraser les feuilles (noircissent vite)",
      pinch: "Rabattre après la 1ʳᵉ coupe pour déclencher une 2ᵉ pousse tendre",
      yieldPerM: 1.4,
      yieldUnit: "kg frais / m linéaire",
      dryRatio: 6.0,
      dryTemp: "Séchoir obscur · 25–28 °C · 3–4 j sur claie en couche fine",
      vaseOrDry: "Bocal opaque hermétique (< 10 % H₂O, test du craquement)",
      usage: "Tisane citronnée douce, mélanges du soir et hydrolat artisanal.",
      legal: "Inscrite aux 148 plantes libérées (feuilles/sommités) — zéro allégation thérapeutique sur l'étiquette.",
    },
    camomille: {
      cat: "ppam",
      label: "Camomille romaine / matricaire",
      latin: "Chamaemelum nobile / Matricaria chamomilla",
      harvestStage: "Capitules bien épanouis (pétales blancs horizontaux), cueillette au peigne par temps sec",
      pinch: "Sol léger, plein soleil ; cueillette régulière prolongeant la floraison",
      yieldPerM: 0.55,
      yieldUnit: "kg capitules frais / m",
      dryRatio: 7.0,
      dryTemp: "Séchoir obscur · 25–30 °C · 4–6 j (couche fine sur claie inox)",
      vaseOrDry: "Bocal ambré hermétique (capitules entiers, 12 mois)",
      usage: "Infusion florale classique et macérat huileux apaisant.",
      legal: "Camomille romaine & matricaire libérées (décret 2008-841, capitules) — tisane plaisir sans promesse médicale.",
    },
    calendula: {
      cat: "ppam",
      label: "Souci officinal (Calendula)",
      latin: "Calendula officinalis",
      harvestStage: "Fleurs fraîchement ouvertes en fin de matinée sèche, tous les 2–3 jours",
      pinch: "Plus on cueille, plus il refleurit de mai aux gelées !",
      yieldPerM: 0.75,
      yieldUnit: "kg fleurs fraîches / m",
      dryRatio: 7.5,
      dryTemp: "Séchoir obscur · 25–30 °C · 5–7 j (cœur charnu long à sécher !)",
      vaseOrDry: "Bocal ambré hermétique (vérifier cœur bien cassant)",
      usage: "Triple usage : pétales en tisane colorée, macérat huileux peau (Ch. 29.4–29.5) et teinture jaune d'or.",
      legal: "Fleurs/pétales inscrits aux 148 plantes libérées — usage alimentaire ou cosmétique déclaré selon réglementation.",
    },
    lavande: {
      cat: "ppam",
      label: "Lavande vraie",
      latin: "Lavandula angustifolia",
      harvestStage: "Quand 1/3 à 1/2 des petites fleurs de l'épi sont ouvertes",
      pinch: "Sol drainant caillouteux, zéro excès d'azote ; tailler en boule après floraison",
      yieldPerM: 0.8,
      yieldUnit: "kg épis frais / m",
      dryRatio: 4.0,
      dryTemp: "Obscurité ventilée · 25–32 °C · 5–7 j (petites bottes 8 tiges tête en bas)",
      vaseOrDry: "Égrenée en bocal hermétique ou bouquets secs > 18 mois",
      usage: "Sachets parfumés, bouquets secs, cuisine/infusions douces (fleur vraie, pas lavandin).",
      legal: "Lavande vraie libérée (décret 2008-841, fleurs) — vente libre en tisane plaisir & bouquets.",
    },
    thym: {
      cat: "ppam",
      label: "Thym commun",
      latin: "Thymus vulgaris",
      harvestStage: "Début de floraison en fin de matinée ensoleillée (pic de thymol)",
      pinch: "Ne jamais couper dans le vieux bois nu ! Laisser du feuillage vert en bas",
      yieldPerM: 0.7,
      yieldUnit: "kg rameaux frais / m",
      dryRatio: 4.0,
      dryTemp: "Séchoir obscur · 30–35 °C · 3–5 j (claies ou bottes légères)",
      vaseOrDry: "Effeuillé en bocal hermétique à l'abri de la lumière (12–18 mois)",
      usage: "Condiment culinaire incontournable et infusion hivernale.",
      legal: "Condiment alimentaire & plante libérée (décret 2008-841) — vente directe libre sans allégation médicale.",
    },
    garance: {
      cat: "sec",
      label: "Garance des teinturiers",
      latin: "Rubia tinctorum",
      harvestStage: "Arrachage des racines à l'automne de la 3ᵉ année (alizarine concentrée)",
      pinch: "Vivace profonde (sol meuble et calcaire apprécié, paillage d'installation)",
      yieldPerM: 1.2,
      yieldUnit: "kg racines fraîches / m (an 3)",
      dryRatio: 4.0,
      dryTemp: "Laver, tronçonner, sécher 35–40 °C ventilé · 6–8 j",
      vaseOrDry: "Racines sèches conservées plusieurs années au sec",
      usage: "Teinture végétale rouge garance/corail sur laine, lin et coton mordancés à l'alun (usage tinctorial uniquement).",
      legal: "Plante tinctoriale (NON alimentaire : ne jamais utiliser en tisane !).",
    },
  };

  const state = {
    species: "verveine",
    meters: 5,
  };

  let done = isExerciseCompletedLocal("atelier-fleurs-ppam");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-fleurs-ppam", {
        species: state.species,
        meters: state.meters,
      });
    }
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Planificateur fleurs & PPAM";
    }

    const vMeters = host.querySelector("[data-v-meters]");
    if (vMeters) vMeters.textContent = `${state.meters} m (≈ ${(state.meters * 0.8).toFixed(1).replace(".", ",")} m²)`;

    const it = ITEMS[state.species];
    const out = host.querySelector("[data-output]");
    if (!out) return;

    const totalFresh = it.yieldPerM * state.meters;
    let yieldHeadline = "";
    let yieldSub = "";

    if (it.cat === "fleur") {
      const bouquets = Math.round(totalFresh / 18);
      yieldHeadline = `≈ ${Math.round(totalFresh)} tiges`;
      yieldSub = `Soit ~${bouquets} bouquets fermiers (18 tiges) / saison`;
    } else if (it.cat === "sec" && it.yieldUnit.includes("tiges")) {
      const dryBunches = Math.round(totalFresh / 20);
      yieldHeadline = `≈ ${Math.round(totalFresh)} tiges`;
      yieldSub = `Soit ~${dryBunches} bouquets secs (ratio frais:sec ≈ 3,5:1)`;
    } else {
      const dryGrams = Math.round((totalFresh * 1000) / it.dryRatio);
      const sachets = Math.round(dryGrams / 30);
      yieldHeadline = `${dryGrams >= 1000 ? `${(dryGrams / 1000).toFixed(2).replace(".", ",")} kg` : `${dryGrams} g`} secs`;
      yieldSub = `À partir de ${totalFresh.toFixed(1).replace(".", ",")} kg frais (ratio ${it.dryRatio.toString().replace(".", ",")}:1 · ≈ ${sachets} sachets de 30 g)`;
    }

    out.innerHTML = `
      <div class="calc-kpi-grid">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Récolte estimée (${state.meters} m)</span>
          <strong class="calc-kpi-val">${escapeHtml(yieldHeadline)}</strong>
          <small>${escapeHtml(yieldSub)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">${it.dryRatio ? "Séchage optimal" : "Conditionnement"}</span>
          <strong class="calc-kpi-val" style="font-size:0.95rem;line-height:1.25;">${escapeHtml(it.dryTemp)}</strong>
          <small>${escapeHtml(it.vaseOrDry)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Nom botanique</span>
          <strong class="calc-kpi-val" style="font-style:italic;font-size:1rem;">${escapeHtml(it.latin)}</strong>
          <small>${escapeHtml(it.pinch)}</small>
        </div>
      </div>

      <div class="lab-diagnosis ${state.species === "garance" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        <p><strong>Stade exact de récolte :</strong> ${escapeHtml(it.harvestStage)}.</p>
        <p style="margin-top:0.35rem;"><strong>Usage &amp; valorisation :</strong> ${escapeHtml(it.usage)}</p>
        <p style="margin-top:0.35rem;"><strong>Cadre légal / sécurité :</strong> ${escapeHtml(it.legal)}</p>
      </div>
    `;
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Fleurs locales &amp; herboristerie • Chapitre 18.4</p>
        <h3>Planificateur fleurs coupées bio, tinctoriales &amp; PPAM</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Espèce cultivée</span>
        <select class="season-select" data-s="species">
          <optgroup label="Fleurs coupées bio (Slow Flowers)">
            <option value="zinnia">Zinnia (Benary's Giant)</option>
            <option value="cosmos">Cosmos (bipinnatus / sulfureux)</option>
            <option value="dahlia">Dahlia (boule / pompon)</option>
            <option value="immortelle">Immortelle à bractées (bouquets secs)</option>
          </optgroup>
          <optgroup label="PPAM (tisanes &amp; macérats)">
            <option value="verveine" selected>Verveine citronnelle</option>
            <option value="melisse">Mélisse officinale</option>
            <option value="camomille">Camomille romaine / matricaire</option>
            <option value="calendula">Souci officinal (Calendula)</option>
            <option value="lavande">Lavande vraie</option>
            <option value="thym">Thym commun</option>
          </optgroup>
          <optgroup label="Plantes tinctoriales">
            <option value="garance">Garance des teinturiers (rouge)</option>
          </optgroup>
        </select>
      </label>
      <label class="lab-field">
        <span>Longueur de planche (largeur 80 cm) : <strong data-v-meters></strong></span>
        <input type="range" min="1" max="30" step="1" value="${state.meters}" data-r="meters" />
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
