import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-petits-fruits-pro"]');

if (host) {
  const SPECIES = {
    cassis: {
      pill: "Cassissier",
      name: "Cassissier (Ribes nigrum)",
      phOptMin: 5.8,
      phOptMax: 7.2,
      m2PerUnit: 2.2,
      unitLabel: "touffe",
      yieldMinPerUnit: 3.0,
      yieldMaxPerUnit: 5.0,
      dioecious: false,
      pollination: "Autofertile, mais associer 2 variétés complémentaires (Andega, Blackdown, Noir de Bourgogne, Titania) augmente nettement la nouaison et le calibre.",
      pruning: "Fructifie surtout sur bois de 1 an. Chaque hiver (nov.–févr. hors gel), supprimez au RAS DU SOL les 3–4 plus vieilles branches sombres (> 3–4 ans = 1/3 du bois) pour maintenir 10–12 tiges échelonnées (1, 2 et 3 ans). Évacuez toute branche percée par la sésie.",
      trellis: "Touffe libre sans palissage (espacement 1,3–1,5 m) ; enterrez 5–8 cm plus profond à la plantation pour stimuler les pousses basales + paillis BRF/feuilles 8–10 cm.",
      propagation: "Bouture de bois sec en novembre (20–25 cm, Ø crayon, coupe droite sous un œil en bas / biseau en haut) en gardant TOUS les bourgeons enterrés pour former une belle touffe (85–95 % de réussite).",
    },
    groseillier: {
      pill: "Groseilliers & Josta",
      name: "Groseilliers (grappes / maquereau) & Casseille Josta",
      phOptMin: 5.8,
      phOptMax: 7.3,
      m2PerUnit: 2.5,
      unitLabel: "arbuste",
      yieldMinPerUnit: 3.5,
      yieldMaxPerUnit: 6.0,
      dioecious: false,
      pollination: "Autofertiles. Sur maquereau, privilégiez des variétés résistantes à l'oïdium américain (Invicta, Hinnonmäki, Captivator) ; la casseille Josta est sans épines et très vigoureuse.",
      pruning: "Fructification sur bois de 2 et 3 ans (bouquets latéraux). Conduisez en GOBELET AÉRÉ (8–10 charpentières, cœur totalement dégagé contre l'oïdium américain) ; supprimez chaque hiver 2–3 vieux bois > 4 ans et raccourcissez les pousses latérales encombrantes à 2–3 yeux.",
      trellis: "Gobelet libre aéré (espacement 1,4 m pour groseilliers, 1,8–2,0 m pour la casseille Josta) ou palissage en cordon sur fil pour gagner de la place ; paillis forestier BRF + feuilles.",
      propagation: "Bouture de bois sec en novembre (20–25 cm en tranchée sable + terreau à mi-ombre ; éborgnez les yeux enterrés uniquement si vous voulez un petit tronc) ou marcottage par couchage pour le groseillier à maquereau.",
    },
    framboisier: {
      pill: "Framboisier",
      name: "Framboisier (non remontant & remontant)",
      phOptMin: 5.5,
      phOptMax: 7.0,
      m2PerUnit: 1.5,
      unitLabel: "m linéaire",
      yieldMinPerUnit: 1.5,
      yieldMaxPerUnit: 2.5,
      dioecious: false,
      pollination: "Autofertile (pollinisation active par abeilles et bourdons). Non remontants : Tulameen, Glen Ample ; Remontants : Polka, Himbo Top, Heritage, Autumn Bliss.",
      pruning: "Non remontant (cannes de 2ᵉ année) : coupez à ras les vieilles cannes après juin–juil. et éclaircissez à 8–10 jeunes cannes/m linéaire. Remontant : soit double récolte (couper le sommet sec), soit COUPE RASE INTÉGRALE à 5 cm en février (temps ÷5, casse maladies et ver, grosse récolte d'automne dès mi-août).",
      trellis: "Rang palissé entre 2 fils horizontaux parallèles tendus à 0,70 m et 1,40 m sur piquets acacia/châtaignier (espacement entre rangs : 1,5 m) + paillis BRF/feuilles permanent (jamais de bêchage).",
      propagation: "Prélèvement direct des drageons périphériques bien racinés en hiver (nov.–févr.) — 100 % gratuit et immédiat !",
    },
    murier: {
      pill: "Mûrier sans épines",
      name: "Mûrier sans épines (Rubus fruticosus)",
      phOptMin: 5.8,
      phOptMax: 7.4,
      m2PerUnit: 4.5,
      unitLabel: "pied palissé",
      yieldMinPerUnit: 6.0,
      yieldMaxPerUnit: 12.0,
      dioecious: false,
      pollination: "Autofertile (ex. Loch Ness, Navaho, Triple Crown, Thornfree). Floraison mellifère très visitée ; étalez les récoltes de fin juillet à octobre en associant 2 variétés.",
      pruning: "Fructifie exclusivement sur les cannes sarmenteuses de 2ᵉ année (3–5 m). Méthode de l'ÉVENTAIL ALTERNÉ : palissez les cannes fructifères d'un côté (gauche) et les pousses vertes de l'année de l'autre (droite). Après récolte, coupez à ras tout le côté ayant fructifié !",
      trellis: "Palissage costaud sur 3 FILS galvanisés (Ø 2,5 mm) tendus à 0,60 m, 1,20 m et 1,80 m sur piquets acacia/châtaignier (Ø 10–12 cm, enterrés 60 cm, espacés de 3 m avec jambes de force).",
      propagation: "Marcottage par la pointe (tip layering) en août : fichez l'extrémité d'une jeune canne de 5 cm en terre humide — enracinement garanti en 4 semaines, sevrage à l'automne !",
    },
    myrtillier: {
      pill: "Myrtillier",
      name: "Myrtillier arbustif (Vaccinium corymbosum)",
      phOptMin: 4.5,
      phOptMax: 5.2,
      m2PerUnit: 2.0,
      unitLabel: "arbuste",
      yieldMinPerUnit: 3.0,
      yieldMaxPerUnit: 6.0,
      dioecious: false,
      pollination: "Partiellement autofertile, mais PLANTER 2 à 3 VARIÉTÉS SYNCHRONES (Duke, Bluecrop, Chandler, Brigitta) augmente calibre et rendement de +30 à +50 % !",
      pruning: "Supprimez les fleurs la 1ʳᵉ année pour bâtir la charpente. Dès l'an 4–5, coupez chaque hiver à la base 1 à 2 vieilles tiges grises (> 5 ans) et les brindilles fines internes pour conserver 6–8 tiges jeunes vigoureuses.",
      trellis: "Touffe libre sans palissage (espacement 1,2–1,5 m) en fosse isolée latéralement (80×80×50 cm, fond drainé sur pouzzolane) ou grand bac 80–120 L, avec 8–10 cm d'écorces/aiguilles de pin en paillis permanent.",
      propagation: "Marcottage par couchage d'une branche basse au printemps dans les écorces de pin humides (sevrage après 12–18 mois) ou bouture semi-aoûtée à l'étouffée en juillet dans substrat acide.",
    },
    kiwi: {
      pill: "Kiwi & Kiwaï",
      name: "Kiwi (Actinidia deliciosa) & Kiwaï (A. arguta)",
      phOptMin: 5.5,
      phOptMax: 6.8,
      m2PerUnit: 14.0,
      unitLabel: "liane",
      yieldMinPerUnit: 30.0,
      yieldMaxPerUnit: 55.0,
      dioecious: true,
      ratioMaxFemPerMale: 5,
      pollination: "DIOÏQUE STRICT (sauf Jenny / Issaï moins productifs) : 1 pied mâle pour 3 à 6 femelles (< 10–15 m) de floraison RIGOUREUSEMENT SYNCHRONE (Hayward + mâle Tomuri/Atlas ; Kiwaï femelle + mâle A. arguta). Pollinisation par abeilles/bourdons.",
      pruning: "Taille d'hiver déc.–mi-févr. IMPÉRATIVEMENT AVANT MARS (sinon pleurs de sève !) : sur les 2 bras charpentiers, gardez des sarments d'1 an tous les 30–40 cm taillés à 8–12 yeux, et rabattez les vieux bois à 2 yeux. Taille en vert juin–août (pincer 3–5 feuilles après le dernier fruit). Taillez les mâles juste après floraison (juin) ! Désinfectez le sécateur (anti-PSA).",
      trellis: "PERGOLA EN T LOURDE (calibrée 250 kg !) : poteaux Ø 12–15 cm scellés à 70–80 cm, hauteur 1,90–2,00 m, traverse horizontale 1,50–1,80 m portant 5 fils d'acier Ø 3 mm tendus au tendeur.",
      propagation: "Marcottage par couchage d'un sarment bas souple au printemps (sevrage à 1 an) ou boutures semi-aoûtées en août sous cloche humide (repérez soigneusement le sexe du pied-mère !).",
    },
    argousier: {
      pill: "Argousier",
      name: "Argousier (Hippophae rhamnoides)",
      phOptMin: 6.0,
      phOptMax: 8.2,
      m2PerUnit: 6.0,
      unitLabel: "arbuste",
      yieldMinPerUnit: 4.0,
      yieldMaxPerUnit: 8.0,
      dioecious: true,
      ratioMaxFemPerMale: 5,
      pollination: "DIOÏQUE ANÉMOPHILE (pollinisé par le VENT) : 1 pied mâle (Pollmix) pour 4 à 6 femelles (Leikora, Frugana, Hergo) — placez IMPÉRATIVEMENT le mâle AU VENT DOMINANT des femelles ! Fixateur symbiotique de N₂ (Frankia).",
      pruning: "Fructifie sur bois de 2 ans. Taille douce par éclaircie : au moment de la récolte (août–oct.), coupez directement de courts rameaux chargés de baies, congelez-les 24 h puis secouez-les pour détacher 100 % des baies intactes sans vous piquer !",
      trellis: "Haie libre lumineuse ou brise-vent semi-perméable (espacement 2–2,5 m, hauteur 2,5–3,5 m), plein soleil impératif, tolère sécheresse, calcaire et embruns salins (−35 °C).",
      propagation: "Prélèvement des drageons racinés autour de pieds femelles ou mâles bien identifiés en hiver (évitez le semis qui donne des sexes aléatoires non garantis).",
    },
    figuier: {
      pill: "Figuier",
      name: "Figuier (Ficus carica — bifère ou unifère)",
      phOptMin: 6.0,
      phOptMax: 8.2,
      m2PerUnit: 16.0,
      unitLabel: "arbre",
      yieldMinPerUnit: 15.0,
      yieldMaxPerUnit: 35.0,
      dioecious: false,
      pollination: "Variétés courantes de jardin autofertiles (parthénocarpiques, sans guêpe Blastophaga). Climat frais/Nord : unifère précoce Ronde de Bordeaux ou bifère Madeleine des Deux Saisons / Brown Turkey ; Sud : Violette de Solliès, Dauphine, Goutte d'Or.",
      pruning: "ATTENTION BIFÈRE vs UNIFÈRE : sur un figuier BIFÈRE, ne rabattez JAMAIS la pointe des rameaux d'1 an en hiver (elle porte les embryons des figues-fleurs de juillet !). Contentez-vous d'éclaircir quelques vieilles branches encombrantes ; en climat frais, pincez les pousses après la 5ᵉ–6ᵉ feuille fin juin.",
      trellis: "Forme libre en cépée basse ou gobelet (4×4 m) au Sud, ou palissé en éventail contre un mur plein Sud (inertie thermique) au nord de la Loire avec paillage hivernal de la souche.",
      propagation: "Bouture de bois sec en novembre ou mars (20–25 cm, réussite > 90 % !) ou marcottage par couchage d'une branche basse au printemps.",
    },
  };

  const state = {
    species: "myrtillier",
    ph: 6.8,
    areaM2: 20,
  };

  let done = isExerciseCompletedLocal("atelier-petits-fruits-pro");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-petits-fruits-pro", {
        species: state.species,
        ph: state.ph,
        areaM2: state.areaM2,
      });
    }
  }

  function diagnosePh(spKey, sp, ph) {
    if (spKey === "myrtillier") {
      if (ph <= 5.2) {
        return {
          cls: "is-ok",
          kpi: "Pleine terre acide idéale",
          sub: `pH ${ph.toFixed(1).replace(".", ",")} dans la cible 4,5–5,2`,
          detail: "Rare privilège ! Votre sol acide permet une plantation en pleine terre enrichie d'écorces de pin compostées + paillis permanent d'aiguilles/écorces (8–10 cm). Maintenez l'arrosage à l'eau de pluie et proscrivez cendre et chaux.",
        };
      }
      if (ph <= 5.7) {
        return {
          cls: "is-warn",
          kpi: "Limite — acidification requise",
          sub: "Cible stricte : pH 4,5–5,2",
          detail: "Sol légèrement trop haut pour les mycorhizes éricoïdes : aménagez une large cuvette remplie de 40 % écorces de pin compostées + 30 % sciure de résineux compostée + 30 % terre de bruyère, arrosez EXCLUSIVEMENT à l'eau de pluie et paillez d'écorces de pin (soufre élémentaire doux si dérive).",
        };
      }
      return {
        cls: "is-warn",
        kpi: "Fosse isolée / Bac OBLIGATOIRE",
        sub: `pH ${ph.toFixed(1).replace(".", ",")} → chlorose létale en pleine terre !`,
        detail: "⛔ NE PLANTEZ PAS EN PLEINE TERRE (ni en mélange 50/50 avec votre sol !) : installez une fosse isolée latéralement (80×80×50 cm, fond drainé sur pouzzolane) ou un grand bac 80–120 L rempli de 40 % écorces de pin compostées + 30 % sciure résineux + 30 % terre de bruyère (pH 4,5–5,2), arrosé EXCLUSIVEMENT à l'eau de pluie !",
      };
    }

    if (spKey === "kiwi") {
      if (ph >= 5.5 && ph <= 6.8) {
        return {
          cls: "is-ok",
          kpi: "pH optimal (5,5–6,8)",
          sub: "Zéro risque de chlorose ferrique",
          detail: "Sol parfaitement adapté au kiwi et au kiwaï ! Assurez un drainage profond (anti-Phytophthora), un paillis organique généreux et des arrosages soutenus tout l'été.",
        };
      }
      if (ph > 6.8 && ph <= 7.3) {
        return {
          cls: "is-warn",
          kpi: "Vigilance chlorose ferrique",
          sub: "pH un peu haut (cible 5,5–6,8)",
          detail: "Le kiwi tolère mal le calcaire actif : privilégiez le kiwaï (A. arguta, un peu plus souple), enrichissez massivement en compost de feuilles/écorces de pin, arrosez à l'eau de pluie et surveillez les jeunes pousses (jaunissement entre nervures vertes).",
        };
      }
      if (ph > 7.3) {
        return {
          cls: "is-warn",
          kpi: "Sol trop calcaire (risque élevé)",
          sub: `pH ${ph.toFixed(1).replace(".", ",")} > 7,3 : chlorose probable`,
          detail: "⚠ En sol franchement calcaire (pH > 7,3), le kiwi souffre de chlorose ferrique chronique difficile à corriger durablement. Préférez la vigne PIWI, le figuier ou l'argousier sur ce terrain, ou creusez une très grande fosse drainée enrichie de compost forestier + arrosage eau de pluie.",
        };
      }
      return {
        cls: "is-warn",
        kpi: "Un peu acide (< 5,5)",
        sub: "Dolomie douce conseillée",
        detail: "Remontez doucement vers pH 6,0 par un léger apport de dolomie et de compost mûr.",
      };
    }

    if (ph >= sp.phOptMin && ph <= sp.phOptMax) {
      return {
        cls: "is-ok",
        kpi: `pH optimal (${sp.phOptMin.toFixed(1).replace(".", ",")}–${sp.phOptMax.toFixed(1).replace(".", ",")})`,
        sub: "Excellente assimilation minérale",
        detail: `Votre sol à pH ${ph.toFixed(1).replace(".", ",")} convient parfaitement à ${sp.name}. Entretenez la vie fongique par 8–10 cm de paillis BRF/feuilles mortes et 2–3 cm de compost mûr chaque année.`,
      };
    }
    if (ph < sp.phOptMin) {
      return {
        cls: "is-warn",
        kpi: "Sol un peu acide",
        sub: `Cible idéale : ${sp.phOptMin.toFixed(1).replace(".", ",")}–${sp.phOptMax.toFixed(1).replace(".", ",")}`,
        detail: `Sol un peu trop acide pour ${sp.name} : un apport modéré et fractionné de dolomie (100 g/m²) + compost mûr ramènera le pH vers 6,2–6,5 sans brusquer les mycorhizes.`,
      };
    }
    return {
      cls: "is-warn",
      kpi: "Sol calcaire — surveiller le fer",
      sub: `Cible idéale : ${sp.phOptMin.toFixed(1).replace(".", ",")}–${sp.phOptMax.toFixed(1).replace(".", ",")}`,
      detail: `À pH ${ph.toFixed(1).replace(".", ",")}, le calcaire peut freiner l'absorption du fer et du phosphore. Apportez chaque année compost mûr + BRF de feuillus/résineux et arrosez de préférence à l'eau de pluie pour tamponner le pH en surface.`,
    };
  }

  function updateResults() {
    const sp = SPECIES[state.species];
    const phDiag = diagnosePh(state.species, sp, state.ph);

    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Guide expert";
    }

    host.querySelectorAll("[data-sp]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.sp === state.species);
    });

    const vPh = host.querySelector("[data-v-ph]");
    if (vPh) vPh.textContent = `pH ${state.ph.toFixed(1).replace(".", ",")}`;
    const vArea = host.querySelector("[data-v-areaM2]");
    if (vArea) vArea.textContent = `${state.areaM2} m²`;

    const fmtUnit = (label, n) => {
      if (n <= 1) return label;
      if (label === "m linéaire") return "m linéaires";
      if (label === "pied palissé") return "pieds palissés";
      return `${label}s`;
    };

    let totalUnits = Math.max(1, Math.floor(state.areaM2 / sp.m2PerUnit));
    let productiveUnits = totalUnits;
    let ratioHeadline = "";
    let ratioSub = "";

    if (sp.dioecious) {
      const minPairArea = Math.round(sp.m2PerUnit * 2);
      const tightArea = state.areaM2 < minPairArea;
      if (totalUnits < 2) totalUnits = 2; // Minimum 1 male + 1 female
      const males = Math.max(1, Math.ceil(totalUnits / (sp.ratioMaxFemPerMale + 1)));
      const females = Math.max(1, totalUnits - males);
      productiveUnits = females;
      ratioHeadline = `${males} mâle${males > 1 ? "s" : ""} + ${females} femelle${females > 1 ? "s" : ""}`;
      ratioSub = tightArea
        ? `⚠ Surface serrée (${state.areaM2} m² < ${minPairArea} m² conseillés pour 1 mâle + 1 femelle${state.species === "kiwi" ? " — sinon autofertile Jenny/Issaï" : ""})`
        : state.species === "kiwi"
          ? "Ratio 1 mâle : 3–6 femelles (floraison synchrone)"
          : "Ratio 1 mâle : 4–6 femelles (mâle au vent dominant)";
    } else if (state.species === "myrtillier" || state.species === "cassis") {
      const varMin = totalUnits >= 2 ? "≥ 2 variétés croisées" : "Ajoutez 1 variété (+2 m²)";
      ratioHeadline = `${totalUnits} ${fmtUnit(sp.unitLabel, totalUnits)}`;
      ratioSub = varMin;
    } else {
      ratioHeadline = `${totalUnits} ${fmtUnit(sp.unitLabel, totalUnits)}`;
      ratioSub = `Sur ${state.areaM2} m² (autofertile)`;
    }

    const yieldMin = Math.round(productiveUnits * sp.yieldMinPerUnit);
    const yieldMax = Math.round(productiveUnits * sp.yieldMaxPerUnit);

    const res = host.querySelector("[data-results]");
    if (!res) return;

    res.innerHTML = `
      <div class="calc-kpi-grid" style="margin-top:0.9rem;">
        <div class="calc-kpi">
          <span class="calc-kpi-label">Diagnostic sol &amp; pH (${state.ph.toFixed(1).replace(".", ",")})</span>
          <strong class="calc-kpi-val">${escapeHtml(phDiag.kpi)}</strong>
          <small>${escapeHtml(phDiag.sub)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Implantation &amp; ratio pollinisation</span>
          <strong class="calc-kpi-val">${escapeHtml(ratioHeadline)}</strong>
          <small>${escapeHtml(ratioSub)}</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Rendement adulte estimé (an 4+)</span>
          <strong class="calc-kpi-val">${yieldMin}–${yieldMax} kg/an</strong>
          <small>Pour ${productiveUnits} ${sp.dioecious ? "pied" + (productiveUnits > 1 ? "s femelles" : " femelle") : fmtUnit(sp.unitLabel, productiveUnits)} bien conduits</small>
        </div>
      </div>

      <div class="lab-diagnosis ${phDiag.cls}" style="margin-top:0.85rem;" aria-live="polite">
        <p style="margin:0 0 0.45rem 0;"><strong>1. Diagnostic sol &amp; pH (${escapeHtml(sp.name)}) :</strong> ${escapeHtml(phDiag.detail)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>2. Protocole exact de taille :</strong> ${escapeHtml(sp.pruning)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>3. Palissage &amp; architecture :</strong> ${escapeHtml(sp.trellis)}</p>
        <p style="margin:0 0 0.45rem 0;"><strong>4. Pollinisation &amp; variétés :</strong> ${escapeHtml(sp.pollination)}</p>
        <p style="margin:0;"><strong>5. Multiplication maison :</strong> ${escapeHtml(sp.propagation)}</p>
      </div>
    `;
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Petits fruits &amp; lianes (niveau expert) • Chapitre 16.2</p>
        <h3>Assistant expert : diagnostic pH, taille, palissage &amp; pollinisation</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.9rem;">
      ${Object.entries(SPECIES)
        .map(
          ([k, v]) =>
            `<button type="button" class="pill-btn ${state.species === k ? "is-active" : ""}" data-sp="${k}">${escapeHtml(v.pill)}</button>`
        )
        .join("")}
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>pH eau mesuré de votre sol : <strong data-v-ph>pH ${state.ph.toFixed(1).replace(".", ",")}</strong></span>
        <input type="range" min="4.5" max="8.2" step="0.1" value="${state.ph}" data-r="ph" />
      </label>

      <label class="lab-field">
        <span>Surface dédiée à cette espèce : <strong data-v-areaM2>${state.areaM2} m²</strong></span>
        <input type="range" min="4" max="120" step="2" value="${state.areaM2}" data-r="areaM2" />
      </label>
    </div>

    <div data-results></div>
  `;

  host.querySelectorAll("[data-sp]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.species = btn.dataset.sp;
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
