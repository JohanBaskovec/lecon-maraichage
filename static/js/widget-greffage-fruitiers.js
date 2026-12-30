import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-greffage-fruitiers"]');

if (host) {
  const SPECIES = {
    pommier: { label: "Pommier", stone: false, compat: "M9, M26, MM106, MM111, Franc de pommier (jamais sur poirier ou prunier)." },
    poirier: { label: "Poirier", stone: false, compat: "Franc de poirier, Cognassier BA29/Adams (intermédiaire Beurré Hardy pour Williams/Bosc)." },
    prunier: { label: "Prunier", stone: true, compat: "Myrobolan, Saint-Julien A, prunier franc (jamais sur cerisier !)." },
    cerisier: { label: "Cerisier", stone: true, compat: "Merisier, Sainte-Lucie, Gisela 5, MaxMa 14 (jamais sur prunier !)." },
    pecher: { label: "Pêcher / Abricotier", stone: true, compat: "GF 677, franc de pêcher/abricotier, prunier Saint-Julien A (et Myrobolan pour abricotier)." },
  };

  const DIAMS = {
    fin: "Fin (6–14 mm, égal au greffon)",
    moyen: "Moyen (1,5–4 cm)",
    gros: "Gros / surgreffage (4–12 cm)",
  };

  const SEASONS = {
    fin_hiver: "Février – avril (reprise de sève)",
    printemps: "Avril – mai (écorce décollable)",
    ete: "Juillet – septembre (sève d'été)",
  };

  const state = {
    species: "pommier",
    diam: "moyen",
    season: "fin_hiver",
  };

  let done = isExerciseCompletedLocal("atelier-greffage-fruitiers");
  let interactions = 0;

  function compute() {
    const sp = SPECIES[state.species];
    let method = "";
    let harvestWindow = "";
    let cambiumRule = "";
    let care = "";
    let ok = true;
    const notes = [];

    if (state.season === "ete") {
      if (state.diam === "gros") {
        ok = false;
        method = "Attendre avril–mai → Greffe en couronne (ou écusson sur rejet jeune)";
        harvestWindow = "Greffons prélevés en janv.–févr. (réfrigérateur 2–4 °C) pour couronne au printemps.";
        cambiumRule = "L'écorce d'un gros tronc est trop épaisse pour un écusson en T : préférez surgreffer en couronne au printemps ou poser un écusson sur un jeune rameau de l'année.";
        care = "Si vous greffez en écusson sur un jeune rejet fin, faites le test du pétiole à J+15 puis rabattez au printemps suivant.";
      } else {
        method = "Greffe en écusson à œil dormant (en T)";
        harvestWindow = "Prélèvement LE JOUR MÊME sur un rameau de l'année bien aoûté (retirer le limbe, garder 1 cm de pétiole !).";
        cambiumRule = "Soulevez l'écorce du T jusqu'à l'aubier humide : la face interne du bouclier (cambium vert) plaque directement sur le cambium nu du porte-greffe.";
        care = "Arrosez le porte-greffe 3 j avant si sol sec. Test à J+15 : si le pétiole tombe seul au toucher, c'est réussi ! Rabattre le porte-greffe 1 cm au-dessus en mars suivant.";
        if (sp.stone) {
          notes.push("Choix royal pour les fruits à noyaux (cerisier, pêcher, abricotier, prunier) : incision minuscule sans fendre le bois, zéro gommose !");
        }
      }
    } else if (state.season === "printemps") {
      if (state.diam === "gros" || state.diam === "moyen") {
        method = "Greffe en couronne (2 à 4 greffons autour)";
        harvestWindow = "Greffons prélevés en dormance (janv.–févr.) et gardés à 2–4 °C (décalage végétatif indispensable !).";
        cambiumRule = "Pratiquée UNIQUEMENT quand l'écorce se décolle sans déchirer : le biseau plat unique du greffon glisse entre l'écorce soulevée et l'aubier, en plein cambium.";
        care = "Laissez une branche « tire-sève » plus bas, mastiquez bien la coupe sciée, supprimez les drageons sous la greffe et posez un perchoir anti-oiseaux !";
      } else {
        method = "Greffe anglaise compliquée (ou écusson en juillet)";
        harvestWindow = "Greffons prélevés en janv.–févr. (dormants au réfrigérateur à 2–4 °C, loin des pommes !).";
        cambiumRule = "Biseaux longs identiques (3–4× Ø) + languettes emboîtées : les lignes vertes du cambium se touchent tout autour.";
        care = "Ligature serrée Flexiband/raphia, mastic sur la pointe uniquement, retrait avant étranglement dès 15–20 cm de pousse.";
      }
      if (state.species === "cerisier" || state.species === "pecher") {
        ok = false;
        notes.push("Vigilance noyaux : sur cerisier et pêcher, la greffe en écusson d'été (juil.–sept.) affiche un taux de réussite bien supérieur aux greffes de printemps !");
      }
    } else {
      // Fin hiver (fév-avr)
      if (state.diam === "fin") {
        method = "Greffe anglaise compliquée (whip-and-tongue)";
        harvestWindow = "Greffons prélevés en janv.–févr. et conservés au frais (2–4 °C) pour le décalage végétatif.";
        cambiumRule = "Diamètres égaux : les deux anneaux verts de cambium s'épousent sur presque tout le périmètre grâce aux languettes emboîtées.";
        care = "Meilleure solidité mécanique ! Supprimez tous les bourgeons sous la greffe chaque semaine et détachez le lien non élastique dès 15–20 cm.";
      } else if (state.diam === "moyen") {
        method = "Greffe en fente (simple ou double)";
        harvestWindow = "Greffons prélevés en janv.–févr. (grosseur d'un crayon, yeux à bois uniquement), conservés à 2–4 °C.";
        cambiumRule = "ATTENTION ÉPAISSEUR D'ÉCORCE : rentrez le greffon de 1–2 mm vers l'intérieur si l'écorce du porte-greffe est plus épaisse, afin d'aligner les deux lignes VERTES du cambium !";
        care = "Ligature solide, mastic sur la fente et le sommet du greffon (sans bavure dans la soudure !), éborgnage des drageons et perchoir à oiseaux.";
      } else {
        ok = false;
        method = "Éviter la fente sur gros tronc → Attendre avril–mai (Greffe en couronne)";
        harvestWindow = "Prélevez vos greffons dès maintenant (janv.–févr.) et conservez-les en dormance à 2–4 °C jusqu'en avril–mai !";
        cambiumRule = "Fendre une branche > 5 cm blesse profondément le cœur du bois : la greffe en couronne dès que l'écorce décolle (avril–mai) cicatrise beaucoup mieux.";
        care = "Gardez un tire-sève en dessous et posez 2 à 4 greffons autour de la coupe.";
      }
      if (state.species === "cerisier" || state.species === "pecher") {
        ok = false;
        notes.push("Attention sur cerisier/pêcher : fendre le bois en fin d'hiver expose à la gommose. Préférez la greffe en écusson en juillet–septembre (ou fente très tardive hors gel avec greffon dormant) !");
      }
    }

    notes.push(`Porte-greffes compatibles (${sp.label}) : ${sp.compat}`);
    notes.push(`Hygiène absolue : greffoir affûté rasoir désinfecté à l'alcool à 70°, et ne touchez jamais les coupes avec les doigts !`);

    return { method, harvestWindow, cambiumRule, care, ok, notes };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Guide de greffage";
    }
    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Technique recommandée</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem;">${escapeHtml(r.method)}</strong>
            <small>${escapeHtml(SEASONS[state.season])}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Prélèvement des greffons</span>
            <strong class="calc-kpi-val" style="font-size:0.95rem;">${escapeHtml(r.harvestWindow)}</strong>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Alignement du cambium</span>
            <strong class="calc-kpi-val" style="font-size:0.95rem;">${escapeHtml(r.cambiumRule)}</strong>
          </div>
        </div>
        <div class="lab-diagnosis ${r.ok ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <p><strong>Soins post-greffe :</strong> ${escapeHtml(r.care)}</p>
          <ul style="margin:0.45rem 0 0;padding-left:1.2rem;">
            ${r.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-greffage-fruitiers", {
        species: state.species,
        diam: state.diam,
        season: state.season,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Greffage ligneux • Chapitre 16.6</p>
        <h3>Sélecteur &amp; calendrier de greffage ligneux : méthode, fenêtre et soins</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Espèce à greffer</span>
        <select class="season-select" data-s="species">
          ${Object.entries(SPECIES).map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Diamètre du porte-greffe</span>
        <select class="season-select" data-s="diam">
          ${Object.entries(DIAMS).map(([k, v]) => `<option value="${k}" ${state.diam === k ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Saison d'intervention</span>
        <select class="season-select" data-s="season">
          ${Object.entries(SEASONS).map(([k, v]) => `<option value="${k}" ${state.season === k ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}
        </select>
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

  update();
}
