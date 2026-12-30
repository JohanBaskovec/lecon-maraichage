import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-herboristerie-droguerie"]');

if (host) {
  const PLANTS = {
    camomille: {
      label: "Camomille matricaire / Mélisse (fleurs & feuilles tendres)",
      alcDry: 45,
      alcFresh: 70,
      bestWater: "Infusion couverte 85–90 °C (8–10 min, couvercle obligatoire pour retenir les essences)",
      actives: "Flavonoïdes apaisants, coumarines, huiles essentielles légères.",
      medRisk: "Faible aux doses usuelles (prudence allergie aux Astéracées pour la camomille).",
      internalAllowed: true,
      pregWarn: "Usage alimentaire doux courant ; éviter les teintures alcooliques pendant la grossesse/chez l'enfant.",
    },
    thym: {
      label: "Thym / Romarin (plantes aromatiques résineuses)",
      alcDry: 60,
      alcFresh: 70,
      bestWater: "Infusion couverte 85–90 °C (10 min) — ou oxymel sans alcool excellent pour la gorge !",
      actives: "Thymol, carvacrol, acide rosmarinique, résines aromatiques.",
      medRisk: "Faible en tisane/oxymel (prudence fortes doses avec anticoagulants ou hypertension sévère pour le romarin).",
      internalAllowed: true,
      pregWarn: "Infusion alimentaire ponctuelle possible ; éviter extraits concentrés et teintures alcooliques en grossesse/jeunes enfants.",
    },
    guimauve: {
      label: "Guimauve officinale / Mauve (riches en mucilages)",
      alcDry: 40,
      alcFresh: 60,
      bestWater: "MACÉRATION À FROID (15–20 °C, 6–12 h) — ne JAMAIS faire bouillir ni macérer en alcool fort (les mucilages précipitent !)",
      actives: "Mucilages polysaccharides adoucissants des muqueuses.",
      medRisk: "Espacer de 1 à 2 heures la prise de tout médicament oral (les mucilages forment un gel qui ralentit l'absorption digestive !).",
      internalAllowed: true,
      pregWarn: "Très douce en macération aqueuse à froid (sans alcool ni miel si < 1 an).",
    },
    bardane: {
      label: "Bardane / Pissenlit (racines dures)",
      alcDry: 45,
      alcFresh: 70,
      bestWater: "Décoction douce (frémissement couvert 10–15 min + 10 min hors feu)",
      actives: "Inuline, acides phénoliques, composés amers, polyacétylènes.",
      medRisk: "Prudence en cas d'obstruction biliaire ou de traitement diurétique/hypoglycémiant.",
      internalAllowed: true,
      pregWarn: "Éviter les cures dépuratives concentrées et teintures alcooliques pendant la grossesse.",
    },
    millepertuis: {
      label: "Millepertuis perforé (Hypericum perforatum) — VIGILANCE CYP450",
      alcDry: 60,
      alcFresh: 70,
      bestWater: "Macérat huileux externe (huile rouge) ou teinture 60° (l'eau extrait mal l'hyperforine/hypéricine).",
      actives: "Hyperforine, hypéricine (photosensibilisante !), flavonoïdes.",
      medRisk: "🚨 INTERACTION MAJEURE (CYP450 / P-gp) : peut ANNULER l'efficacité de la pilule contraceptive, anticoagulants oraux, antirejet de greffe, antirétroviraux et interagir gravement avec les antidépresseurs !",
      internalAllowed: true,
      highMedDanger: true,
      pregWarn: "Contre-indiqué en grossesse, allaitement et chez l'enfant ; photosensibilisant au soleil (même en huile externe !).",
    },
    saule: {
      label: "Reine-des-prés / Écorce de saule blanc (dérivés salicylés)",
      alcDry: 45,
      alcFresh: 70,
      bestWater: "Infusion à 85 °C maximum pour la reine-des-prés (ne pas bouillir : l'acide salicylique s'évapore !) ; décoction 10 min pour l'écorce de saule.",
      actives: "Salicine, salicylate de méthyle (précurseurs de l'aspirine).",
      medRisk: "🚨 INTERACTION & ALLERGIE ASPIRINE : risque hémorragique avec anticoagulants/antiagrégants, contre-indiqué en cas d'ulcère gastrique ou d'allergie aux salicylés !",
      internalAllowed: true,
      highMedDanger: true,
      pregWarn: "Contre-indiqué grossesse (3ᵉ trimestre surtout), allaitement et enfants fébriles (syndrome de Reye).",
    },
    consoude: {
      label: "Consoude officinale (Symphytum officinale) — EXTERNE UNIQUEMENT !",
      alcDry: 45,
      alcFresh: 70,
      bestWater: "Cataplasme ou compresse externe courte UNIQUEMENT (sur peau parfaitement intacte).",
      actives: "Allantoïne, acide rosmarinique + ALCALOÏDES PYRROLIZIDINIQUES (AP) hépatotoxiques !",
      medRisk: "🚨 TOXICITÉ HÉPATIQUE GRAVE (AP) : usage interne STRICTEMENT PROSCRIT ! Ne jamais ingérer ni appliquer sur plaie ouverte.",
      internalAllowed: false,
      highMedDanger: true,
      pregWarn: "Contre-indiquée chez la femme enceinte, allaitante et l'enfant (même en externe prolongé).",
    },
    reglisse: {
      label: "Réglisse (Glycyrrhiza glabra) — VIGILANCE TENSION",
      alcDry: 45,
      alcFresh: 70,
      bestWater: "Décoction douce 5–10 min (racine concassée).",
      actives: "Glycyrrhizine (acide glycyrrhizique), flavonoïdes.",
      medRisk: "🚨 HYPERTENSION & HYPOKALIÉMIE : inhibe la 11β-HSD2 rénale ! Contre-indiquée avec antihypertenseurs, diurétiques hypokaliémiants, corticoïdes et digoxine.",
      internalAllowed: true,
      highMedDanger: true,
      pregWarn: "Déconseillée pendant la grossesse et l'allaitement.",
    },
  };

  const FORMS = {
    aqueux: "Extraction aqueuse (infusion / décoction / macération froide)",
    tm_seche: "Teinture mère plante sèche (ratio 1:5 poids/volume)",
    tm_fraiche: "Teinture mère plante fraîche (ratio 1:2 poids/volume)",
    oxymel: "Oxymel sans alcool (vinaigre de cidre + miel brut)",
  };

  const CHEMICALS = {
    vinaigre: { label: "Vinaigre blanc (CH₃COOH, 8–10°)", formula: "CH₃COOH", ph: "2,4–2,8", kind: "acid", ok: "Robinetterie, douche, WC, bouilloire, vitres", ban: "Marbre, travertin, pierre calcaire, joints ciment fragiles" },
    citrique: { label: "Acide citrique (C₆H₈O₇)", formula: "C₆H₈O₇", ph: "2,0–2,5", kind: "acid", ok: "Détartrage puissant sans odeur (bouilloire, cafetière, lave-linge 60 °C, rouille)", ban: "Marbre, pierres calcaires, aluminium brut, émail abîmé" },
    bicarb: { label: "Bicarbonate de sodium (NaHCO₃)", formula: "NaHCO₃", ph: "8,3–8,5", kind: "weak_base", ok: "Récurage doux anti-rayure, désodorisation du réfrigérateur et des tapis, rinçage", ban: "Aluminium à chaud, laine/soie en trempage long" },
    cristaux: { label: "Cristaux de soude (Na₂CO₃)", formula: "Na₂CO₃", ph: "11,2–11,5", kind: "strong_base", ok: "Dégraissage fort (hotte, four, murs, sols très gras), renfort lessive (gants !)", ban: "Aluminium (corrode !), chêne/bois ciré, laine, soie" },
    percarb: { label: "Percarbonate de sodium (2 Na₂CO₃·3 H₂O₂)", formula: "2 Na₂CO₃·3 H₂O₂", ph: "10,5", kind: "oxy_base", ok: "Blanchiment & détachage oxygéné actif dès 40–60 °C (linge, joints, planches bois)", ban: "Laine, soie, aluminium, bois ciré/laqué" },
    savon: { label: "Savon noir potassique (R−COO⁻ K⁺)", formula: "R−COO⁻ K⁺", ph: "9,5–10,5", kind: "soap", ok: "Sols (carrelage, tomettes, linoléum), vaisselle grasse, spray dégraissant, pinceaux", ban: "Surdosage (laisse un film gras si > 2 c. à s. / 5 L)" },
    javel: { label: "Eau de Javel (NaClO — test sécurité)", formula: "NaClO", ph: "11,5–12,5", kind: "bleach", ok: "Usage exceptionnel dilué UNIQUEMENT dans l'eau FROIDE seule (jamais mélangée !)", ban: "TOUT mélange (acides → Cl₂ mortel ! ammoniaque → chloramines ! eau chaude → vapeurs toxiques !)" },
  };

  const state = {
    tab: "galenique",
    plant: "millepertuis",
    form: "tm_seche",
    grams: 50,
    takesMeds: true,
    pregOrChild: false,
    internalUse: true,
    chemA: "vinaigre",
    chemB: "bicarb",
  };

  let done = isExerciseCompletedLocal("atelier-herboristerie-droguerie");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-herboristerie-droguerie", {
        tab: state.tab,
        plant: state.plant,
        chemA: state.chemA,
        chemB: state.chemB,
      });
    }
  }

  function evalGalenic() {
    const p = PLANTS[state.plant];
    let solventQty = "";
    let solventSpec = "";
    let duration = "";
    let storage = "";
    const warns = [];

    if (state.form === "aqueux") {
      const liters = (state.grams / 20).toFixed(1).replace(".", ",");
      solventQty = `≈ ${liters} L d'eau peu minéralisée (base 20 g/L)`;
      solventSpec = p.bestWater;
      duration = state.plant === "guimauve" ? "4 à 12 h à froid" : "10 à 15 min couvert";
      storage = "24 h maximum au réfrigérateur";
    } else if (state.form === "tm_seche") {
      const ml = state.grams * 5;
      solventQty = `${ml} mL d'alcool alimentaire à ${p.alcDry}° (ratio 1:5)`;
      solventSpec = `Alcool alimentaire non dénaturé ${p.alcDry}° (jamais d'alcool modifié/dénaturé !).`;
      duration = "3 à 6 semaines à l'obscurité, agitation quotidienne";
      storage = "3 à 5 ans en flacon compte-gouttes verre ambré";
      if (state.plant === "guimauve") {
        warns.push("Incompatibilité galénique : l'alcool précipite les mucilages de la guimauve ! Choisissez la macération aqueuse à froid.");
      }
    } else if (state.form === "tm_fraiche") {
      const ml = state.grams * 2;
      solventQty = `${ml} mL d'alcool alimentaire à ${p.alcFresh}° (ratio 1:2)`;
      solventSpec = `Alcool fort ${p.alcFresh}° indispensable car la plante fraîche apporte 75–85 % d'eau (titre final visé ≥ 35–45°).`;
      duration = "3 à 5 semaines à l'obscurité, filtration et pressage du marc";
      storage = "3 à 5 ans en flacon verre ambré";
      if (state.plant === "guimauve") {
        warns.push("Incompatibilité galénique : les mucilages ne s'extraient pas en alcool fort → utilisez l'eau froide !");
      }
    } else {
      const totalMl = state.grams * 5;
      const vinMl = Math.round(totalMl * 0.5);
      const mielMl = totalMl - vinMl;
      solventQty = `${vinMl} mL de vinaigre de cidre bio + ${mielMl} mL de miel brut`;
      solventSpec = "Mélange 50/50 vinaigre de cidre non pasteurisé + miel cru dans un bocal à couvercle NON MÉTALLIQUE (l'acide corrode le métal).";
      duration = "3 à 4 semaines à l'abri de la lumière";
      storage = "6 à 12 mois au frais (⛔ JAMAIS de miel chez l'enfant < 1 an : botulisme infantile !)";
    }

    if (!p.internalAllowed && state.internalUse) {
      warns.push("🚨 INTERDIT PAR VOIE INTERNE ! " + p.medRisk);
    } else if (state.takesMeds && p.highMedDanger) {
      warns.push(p.medRisk);
    } else if (state.takesMeds) {
      warns.push("Vigilance traitement en cours : " + p.medRisk);
    }

    if (state.pregOrChild) {
      if (state.form === "tm_seche" || state.form === "tm_fraiche") {
        warns.push("⚠ Alcool présent : une teinture mère est déconseillée pendant la grossesse/allaitement et chez les enfants (préférez infusion douce ou oxymel > 1 an).");
      }
      if (state.form === "oxymel") {
        warns.push("⚠ Rappel nourrissons : le miel de l'oxymel est STRICTEMENT INTERDIT avant l'âge d'un an (risque de botulisme infantile).");
      }
      warns.push("Profil sensible : " + p.pregWarn);
    }

    const isDanger = warns.some((w) => w.includes("🚨") || w.includes("INTERDIT") || w.includes("Incompatibilité"));
    return { p, solventQty, solventSpec, duration, storage, warns, isDanger };
  }

  function evalChemistry() {
    const a = CHEMICALS[state.chemA];
    const b = CHEMICALS[state.chemB];
    const kinds = [a.kind, b.kind];
    const has = (k) => kinds.includes(k);

    let level = "is-ok";
    let title = "";
    let eq = "";
    let detail = "";

    if (state.chemA === state.chemB) {
      level = "is-ok";
      title = `Produit seul : ${a.label} (pH ${a.ph})`;
      eq = `Formule : ${a.formula}`;
      detail = `Usages optimaux : ${a.ok}. Surfaces interdites : ${a.ban}.`;
    } else if (has("bleach") && has("acid")) {
      level = "is-warn";
      title = "☠️ DANGER MORTEL : DÉGAGEMENT DE DICHLORE GAZEUX (Cl₂) !";
      eq = "NaClO + 2 H⁺ + Cl⁻ → Cl₂ ↑ (gaz toxique mortel) + H₂O + Na⁺";
      detail =
        "NE MÉLANGEZ JAMAIS eau de Javel + vinaigre blanc ou acide citrique ! Le gaz Cl₂ provoque des brûlures respiratoires et un œdème aigu du poumon potentiellement fatal. Utilisez le percarbonate de sodium sans chlore à la place !";
    } else if (has("bleach")) {
      level = "is-warn";
      title = "⚠ MÉLANGE INTERDIT AVEC L'EAU DE JAVEL";
      eq = "NaClO = utilisation UNIQUEMENT diluée dans l'eau froide seule";
      detail =
        "L'eau de Javel ne doit jamais être mélangée à d'autres produits ménagers (risques de vapeurs chlorées irritantes, décomposition exothermique ou neutralisation). Préférez le percarbonate (2 Na₂CO₃·3 H₂O₂) pour blanchir et assainir sans chlore.";
    } else if (has("acid") && (has("weak_base") || has("strong_base") || has("oxy_base"))) {
      level = "is-warn";
      title = "⚠ NEUTRALISATION CHIMIQUE INUTILE (mythe du « spray effervescent »)";
      const hasVinegar = state.chemA === "vinaigre" || state.chemB === "vinaigre";
      const hasBicarb = state.chemA === "bicarb" || state.chemB === "bicarb";
      const hasCristaux = state.chemA === "cristaux" || state.chemB === "cristaux";
      const hasPercarb = state.chemA === "percarb" || state.chemB === "percarb";
      if (hasVinegar && hasBicarb) {
        eq = "CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂ ↑ (eau salée peu active !)";
      } else if (hasVinegar && hasCristaux) {
        eq = "2 CH₃COOH + Na₂CO₃ → 2 CH₃COONa + H₂O + CO₂ ↑ (perte d'efficacité des deux produits)";
      } else if (hasPercarb) {
        eq = "Acide + 2 Na₂CO₃·3 H₂O₂ → neutralisation du carbonate + décomposition rapide du peroxyde H₂O₂";
      } else {
        eq = "Acide + Base → Sel neutre + H₂O + CO₂ ↑ (perte d'efficacité des deux produits)";
      }
      detail =
        "La mousse spectaculaire consomme vos réactifs : vous détruisez le pouvoir détartrant acide ET le pouvoir alcalin dégraissant ! Travaillez toujours en DEUX temps séparés (base pour dégraisser, rinçage, puis acide pour détartrer).";
    } else if (has("acid") && has("soap")) {
      level = "is-warn";
      title = "⚠ INCOMPATIBLE : L'ACIDE CASSE LE SAVON NOIR !";
      eq = "R−COO⁻ K⁺ + H⁺ → R−COOH ↓ (acides gras collants insolubles !)";
      detail =
        "Ajouter du vinaigre ou de l'acide citrique dans du savon noir détruit son pouvoir tensioactif et précipite un film gras collant qui encrasse les sols et le lave-linge. Dégraissez au savon noir, rincez, puis détartrez séparément à l'acide.";
    } else if (has("acid") && kinds[0] === "acid" && kinds[1] === "acid") {
      level = "is-ok";
      title = "Redondant mais sans danger (deux acides détartrants)";
      eq = "CH₃COOH + C₆H₈O₇ → milieu acide (pH ≈ 2,2)";
      detail =
        "Inutile de cumuler les deux : utilisez l'acide citrique seul (plus puissant et sans odeur) pour les bouilloires/lave-linge, et le vinaigre blanc pour le détartrage courant (toujours loin du marbre/calcaire !).";
    } else if (has("soap") && (has("weak_base") || has("strong_base"))) {
      level = "is-ok";
      title = "✓ SYNERGIE DÉGRAISSANTE EFFICACE (milieu basique + tensioactif)";
      eq = `pH alcalin (${has("strong_base") ? "10,5–11,5 — gants !" : "8,5–10"}) + émulsification des graisses`;
      detail =
        "Combinaison idéale pour un spray multi-usages dégraissant (eau tiède + savon noir + bicarbonate doux ou cristaux de soude pour graisses cuites). Éviter l'aluminium et les bois cirés avec les cristaux de soude.";
    } else if (has("oxy_base") && (has("strong_base") || has("weak_base") || has("soap"))) {
      level = "is-ok";
      title = "✓ SYNERGIE BLANCHIMENT & LAVAGE OXYGÉNÉ (sans chlore !)";
      eq = "2 Na₂CO₃·3 H₂O₂ → 2 Na₂CO₃ + 3 H₂O₂ (libère O₂ actif dès 40–60 °C)";
      detail =
        "Excellent duo pour blanchir le linge, détacher vin/fruits/sang ou récurer les joints et planches à découper à l'eau chaude (40–60 °C). Ne pas utiliser sur laine, soie ni aluminium.";
    } else {
      level = "is-ok";
      title = "✓ COMPATIBLE (deux bases minérales complémentaires)";
      eq = `${a.formula} + ${b.formula} → milieu alcalin dégraissant`;
      detail =
        "Aucun conflit chimique ; les cristaux de soude (pH 11,5) apportent la force dégraissante et le bicarbonate (pH 8,4) une légère abrasion douce. Porter des gants et éviter aluminium/bois ciré.";
    }

    return { a, b, level, title, eq, detail };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Galénique & 6 bases";
    }

    host.querySelectorAll("[data-tab-btn]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tabBtn === state.tab);
    });
    const pGal = host.querySelector('[data-pane="galenique"]');
    const pChem = host.querySelector('[data-pane="droguerie"]');
    if (pGal) pGal.style.display = state.tab === "galenique" ? "" : "none";
    if (pChem) pChem.style.display = state.tab === "droguerie" ? "" : "none";

    const vGrams = host.querySelector("[data-v-grams]");
    if (vGrams) vGrams.textContent = `${state.grams} g`;

    const g = evalGalenic();
    const outGal = host.querySelector("[data-out-gal]");
    if (outGal) {
      outGal.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Solvant à préparer</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;">${escapeHtml(g.solventQty)}</strong>
            <small>Pour ${state.grams} g de plante pesée</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Temps d'extraction</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;">${escapeHtml(g.duration)}</strong>
            <small>${escapeHtml(g.storage)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Alerte pharmacologique</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;color:${g.isDanger ? "#b91c1c" : "var(--forest-deep)"};">${g.isDanger ? "VIGILANCE CRITIQUE" : "Usage raisonné"}</strong>
            <small>Usage familial strict (hors allégations)</small>
          </div>
        </div>
        <div class="lab-diagnosis ${g.isDanger || g.warns.length ? "is-warn" : "is-ok"}" style="margin-top:0.8rem;" aria-live="polite">
          <p style="margin:0 0 0.4rem;"><strong>Protocole &amp; chimie :</strong> ${escapeHtml(g.solventSpec)}</p>
          <p style="margin:0 0 0.4rem;"><strong>Actifs ciblés :</strong> ${escapeHtml(g.p.actives)}</p>
          ${
            g.warns.length
              ? `<p style="margin:0.45rem 0 0.25rem;"><strong>Alertes sécurité &amp; interactions :</strong></p><ul style="margin:0;padding-left:1.2rem;">${g.warns.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}</ul>`
              : `<p style="margin:0;"><strong>Sécurité :</strong> ${escapeHtml(g.p.medRisk)}</p>`
          }
        </div>
      `;
    }

    const ch = evalChemistry();
    const outChem = host.querySelector("[data-out-chem]");
    if (outChem) {
      outChem.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Produit A — pH ${escapeHtml(ch.a.ph)}</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;">${escapeHtml(ch.a.formula)}</strong>
            <small>Interdit : ${escapeHtml(ch.a.ban)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Produit B — pH ${escapeHtml(ch.b.ph)}</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;">${escapeHtml(ch.b.formula)}</strong>
            <small>Interdit : ${escapeHtml(ch.b.ban)}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${ch.level}" style="margin-top:0.8rem;" aria-live="polite">
          <p style="margin:0 0 0.4rem;"><strong>${escapeHtml(ch.title)}</strong></p>
          <p style="margin:0 0 0.4rem;"><code>${escapeHtml(ch.eq)}</code></p>
          <p style="margin:0;">${escapeHtml(ch.detail)}</p>
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Galénique végétale &amp; chimie ménagère • Chapitre 27.7</p>
        <h3>Formulateur galénique (interactions) &amp; détecteur chimique des 6 bases</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" role="tablist" aria-label="Onglets de l'atelier">
      <button type="button" class="pill-btn is-active" data-tab-btn="galenique">1. Formulateur galénique &amp; interactions</button>
      <button type="button" class="pill-btn" data-tab-btn="droguerie">2. Détecteur de mélanges (6 bases &amp; Javel)</button>
    </div>

    <div data-pane="galenique">
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Plante étudiée</span>
          <select class="season-select" data-s="plant">
            ${Object.entries(PLANTS)
              .map(([k, v]) => `<option value="${k}" ${state.plant === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Forme galénique envisagée</span>
          <select class="season-select" data-s="form">
            ${Object.entries(FORMS)
              .map(([k, v]) => `<option value="${k}" ${state.form === k ? "selected" : ""}>${escapeHtml(v)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Masse de plante pesée : <strong data-v-grams></strong></span>
          <input type="range" min="20" max="200" step="10" value="${state.grams}" data-r="grams" />
        </label>
        <label class="lab-field lab-checkbox-field" style="cursor:pointer;">
          <input type="checkbox" data-c="internalUse" ${state.internalUse ? "checked" : ""} />
          <span>Usage INTERNE envisagé (ingestion)</span>
        </label>
        <label class="lab-field lab-checkbox-field" style="cursor:pointer;">
          <input type="checkbox" data-c="takesMeds" ${state.takesMeds ? "checked" : ""} />
          <span>Prise de médicament(s) (pilule, anticoagulant, tension…)</span>
        </label>
        <label class="lab-field lab-checkbox-field" style="cursor:pointer;">
          <input type="checkbox" data-c="pregOrChild" ${state.pregOrChild ? "checked" : ""} />
          <span>Grossesse, allaitement ou jeune enfant</span>
        </label>
      </div>
      <div data-out-gal></div>
    </div>

    <div data-pane="droguerie" style="display:none;">
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Produit chimique A</span>
          <select class="season-select" data-s="chemA">
            ${Object.entries(CHEMICALS)
              .map(([k, v]) => `<option value="${k}" ${state.chemA === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Produit chimique B (à mélanger ou comparer)</span>
          <select class="season-select" data-s="chemB">
            ${Object.entries(CHEMICALS)
              .map(([k, v]) => `<option value="${k}" ${state.chemB === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
      </div>
      <div data-out-chem></div>
    </div>
  `;

  host.querySelectorAll("[data-tab-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tabBtn;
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
  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });
  host.querySelectorAll("[data-c]").forEach((chk) => {
    chk.addEventListener("change", () => {
      state[chk.dataset.c] = chk.checked;
      markInteracted();
      update();
    });
  });

  update();
}
