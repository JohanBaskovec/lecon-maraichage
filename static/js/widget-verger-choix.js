import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-verger-choix"]');

if (host) {
  const SPECIES = {
    pommier: {
      label: "Pommier",
      chilling: "800–1 200 h (0–7 °C)",
      varieties: "Topaz, Santana, Ariane, Florina, Patte de Loup, Reine des Reinettes",
      pollination: "Autostérile : 2 variétés diploïdes de même groupe de floraison (±1) à < 30–50 m (ou pommier à fleurs Malus Evereste).",
      supportsTriploid: true,
    },
    poirier: {
      label: "Poirier",
      chilling: "600–900 h (0–7 °C)",
      varieties: "Conférence, Louise Bonne, Doyenné du Comice, Harrow Sweet",
      pollination: "Quasi toujours autostérile : associer 2 variétés compatibles fleurissant ensemble (ex. Conférence + Comice ou Williams).",
      supportsTriploid: true,
    },
    cerisier: {
      label: "Cerisier doux",
      chilling: "800–1 100 h (0–7 °C)",
      varieties: "Burlat (précoce anti-mouche), Summit, Lapins (autofertile), Stella",
      pollination: "Souvent autostérile (ex. Burlat a besoin de Van, Napoléon ou Summit), sauf variétés autofertiles (Lapins, Stella, Sunburst).",
      supportsTriploid: false,
    },
    prunier: {
      label: "Prunier européen",
      chilling: "600–900 h (0–7 °C)",
      varieties: "Mirabelle de Nancy, Quetsche d'Alsace, Reine-Claude Dorée & d'Oullins",
      pollination: "Mirabelle de Nancy, Quetsche et Reine-Claude d'Oullins sont autofertiles (+25 % de récolte avec un voisin) ; Reine-Claude Dorée exige un pollinisateur.",
      supportsTriploid: false,
    },
    pecher: {
      label: "Pêcher / Abricotier",
      chilling: "400–800 h (0–7 °C)",
      varieties: "Pêchers tolérants à la cloque : Avalon Pride, Bénédicte, Revita · Abricotiers : Bergeron, Polonais",
      pollination: "Majoritairement autofertiles (un seul arbre fructifie), mais attention aux gelées tardives de printemps : privilégier des floraisons tardives en vallée froide !",
      supportsTriploid: false,
    },
  };

  const SOILS = {
    equilibre: "Limoneux frais, neutre (pH 6,5–7,2)",
    calcaire: "Calcaire actif (effervescent au vinaigre, pH > 7,5)",
    argileux: "Argileux lourd / humide en hiver",
    sec: "Sec, caillouteux ou très filtrant",
    leger: "Sableux / léger, neutre à acide",
  };

  const SPACES = {
    petit: "Petit jardin / espalier (2–3,5 m)",
    moyen: "Jardin familial équilibré (3,5–5 m)",
    grand: "Grand verger / pré-verger (6–10 m)",
  };

  const state = {
    species: "pommier",
    soil: "equilibre",
    space: "moyen",
    triploid: false,
  };

  let done = isExerciseCompletedLocal("atelier-verger-choix");
  let interactions = 0;

  function recommend() {
    const sp = SPECIES[state.species];
    const alerts = [];
    let rootstock = "";
    let height = "";
    let spacing = "";
    let firstFruit = "";
    let stake = "";
    let statusOk = true;

    if (state.species === "pommier") {
      if (state.space === "petit") {
        if (state.soil === "sec" || state.soil === "calcaire") {
          rootstock = "M26 (ou MM106 taillé en axe)";
          height = "2,5 – 3,5 m";
          spacing = "2,5 – 3,5 m";
          firstFruit = "An 3";
          stake = "Tuteur 4–5 ans";
          alerts.push("Évitez M9 en sol sec ou calcaire : ses racines trop superficielles souffrent vite de la sécheresse et de la chlorose.");
        } else {
          rootstock = "M9 (ou M26)";
          height = "2,0 – 2,5 m";
          spacing = "1,5 – 2,5 m";
          firstFruit = "An 2 – 3";
          stake = "Tuteur permanent obligatoire";
          alerts.push("M9 fructifie dès 2–3 ans et permet des espaliers productifs, mais exige un sol frais paillé et un tuteur ou palissage à vie.");
        }
      } else if (state.space === "moyen") {
        if (state.soil === "argileux" || state.soil === "sec" || state.soil === "calcaire") {
          rootstock = "MM111 (vigoureux tolérant)";
          height = "4,5 – 5,5 m";
          spacing = "5,0 – 6,0 m";
          firstFruit = "An 4 – 5";
          stake = "Tuteur 2–3 ans";
          if (state.soil === "argileux") {
            alerts.push("Attention : MM106 craint l'asphyxie hivernale (Phytophthora). Préférez MM111 et plantez sur une légère butte de 20 cm !");
          } else {
            alerts.push("MM111 tolère nettement mieux la sécheresse, le calcaire modéré et résiste bien au puceron lanigère.");
          }
        } else {
          rootstock = "MM106 (demi-vigueur)";
          height = "3,5 – 4,5 m";
          spacing = "4,0 – 5,0 m";
          firstFruit = "An 3 – 4";
          stake = "Tuteur 2–3 ans";
          alerts.push("MM106 est le grand polyvalent du verger bio familial : mise à fruit rapide, autonome sans tuteur définitif et cueillette aisée.");
        }
      } else {
        rootstock = "Franc de pommier (semis)";
        height = "7,0 – 9,0 m";
        spacing = "8,0 – 10,0 m";
        firstFruit = "An 7 – 10";
        stake = "Tuteur 3 ans";
        alerts.push("Enracinement profond imbattable (longévité 80–100 ans) : zéro arrosage après installation, parfait pour pré-verger ou ombre d'été.");
      }
    } else if (state.species === "poirier") {
      if (state.soil === "calcaire" || state.soil === "sec") {
        rootstock = state.space === "grand" ? "Franc de poirier (Kirchensaller)" : "Franc de poirier (ou BA29 si calcaire < 7 %)";
        height = state.space === "grand" ? "7,0 – 9,0 m" : "5,5 – 7,5 m";
        spacing = state.space === "grand" ? "7,0 – 9,0 m" : "5,5 – 7,0 m";
        firstFruit = "An 6 – 8";
        stake = "Tuteur 3 ans";
        statusOk = state.space !== "petit";
        alerts.push("Alerte chlorose ferrique : le cognassier jaunit vite au-delà de 7–8 % de calcaire actif (fer bloqué en Fe³⁺). Seul le Franc de poirier résiste durablement !");
      } else if (state.space === "petit") {
        rootstock = "Cognassier Adams ou Sydo";
        height = "2,5 – 3,5 m";
        spacing = "2,5 – 3,5 m";
        firstFruit = "An 3 – 4";
        stake = "Palissage / tuteur 4 ans";
        alerts.push("Vérifiez la compatibilité de la variété (Williams ou Beurré Bosc exigent un intermédiaire Beurré Hardy sur cognassier).");
      } else if (state.space === "moyen") {
        rootstock = "Cognassier de Provence BA29";
        height = "3,5 – 4,5 m";
        spacing = "3,5 – 4,5 m";
        firstFruit = "An 4 – 5";
        stake = "Tuteur 3 ans";
        alerts.push("BA29 est le cognassier le plus robuste au jardin (supporte un sol frais voire légèrement argileux sans asphyxie prolongée).");
      } else {
        rootstock = "Franc de poirier (Pyrus communis)";
        height = "7,0 – 9,0 m";
        spacing = "7,0 – 9,0 m";
        firstFruit = "An 7 – 10";
        stake = "Tuteur 3 ans";
        alerts.push("Longévité séculaire et parfaite affinité avec toutes les variétés de poires sans besoin de double greffage.");
      }
    } else if (state.species === "cerisier") {
      if (state.soil === "calcaire" || state.soil === "sec") {
        rootstock = "Sainte-Lucie (Prunus mahaleb)";
        height = "4,5 – 5,5 m";
        spacing = "5,0 – 5,5 m";
        firstFruit = "An 4 – 5";
        stake = "Tuteur 3 ans";
        alerts.push("Sainte-Lucie est le champion incontesté des terres sèches, caillouteuses et calcaires ! En revanche, il ne tolère aucune eau stagnante.");
      } else if (state.space === "petit" && state.soil !== "argileux") {
        rootstock = "Gisela 5 (nain)";
        height = "2,5 – 3,0 m";
        spacing = "2,5 – 3,5 m";
        firstFruit = "An 2 – 3";
        stake = "Tuteur conseillé";
        alerts.push("Gisela 5 permet de cueillir les cerises sans échelle et de poser facilement un filet anti-oiseaux/anti-mouches ! Sol frais et paillé indispensable.");
      } else if (state.space === "grand") {
        rootstock = "Merisier (Prunus avium)";
        height = "8,0 – 10,0 m";
        spacing = "8,0 – 10,0 m";
        firstFruit = "An 6 – 8";
        stake = "Tuteur 3 ans";
        alerts.push("Arbre majestueux pour sol profond et frais ; attention, en terre lourde argileuse, plantez impérativement sur butte drainante.");
      } else {
        rootstock = "MaxMa 14 Delbard";
        height = "4,0 – 4,5 m";
        spacing = "4,5 – 5,0 m";
        firstFruit = "An 3 – 4";
        stake = "Tuteur 2–3 ans";
        if (state.soil === "argileux") {
          statusOk = false;
          alerts.push("Le cerisier déteste les argiles gorgées d'eau en hiver : choisissez MaxMa 14 (plus tolérant que Sainte-Lucie) ET plantez sur butte de 25 cm !");
        } else {
          alerts.push("MaxMa 14 offre le meilleur équilibre vigueur/fructification pour un jardin familial.");
        }
      }
    } else if (state.species === "prunier") {
      if (state.soil === "argileux" || state.soil === "calcaire" || state.space === "grand") {
        rootstock = "Myrobolan (Prunus cerasifera)";
        height = "5,0 – 6,5 m";
        spacing = "5,0 – 6,0 m";
        firstFruit = "An 4 – 5";
        stake = "Tuteur 2–3 ans";
        alerts.push("Myrobolan est le tout-terrain absolu : il encaisse à la fois l'argile humide hivernale et le calcaire actif sans chlorose !");
      } else {
        rootstock = "Saint-Julien A";
        height = "3,5 – 4,5 m";
        spacing = "4,0 – 4,5 m";
        firstFruit = "An 3 – 4";
        stake = "Tuteur 2–3 ans";
        alerts.push("Saint-Julien A garde un port raisonnable, drageonne peu et convient bien aux sols frais ou légèrement argileux.");
      }
    } else {
      // Pêcher / Abricotier
      if (state.soil === "calcaire" || state.soil === "sec") {
        rootstock = "GF 677 (pêcher × amandier)";
        height = "4,0 – 5,0 m";
        spacing = "4,5 – 5,0 m";
        firstFruit = "An 2 – 3";
        stake = "Tuteur 2–3 ans";
        alerts.push("GF 677 résiste jusqu'à 12 % de calcaire actif et à la sécheresse estivale (aucune chlorose), là où le franc de pêcher jaunit immédiatement !");
      } else if (state.soil === "argileux") {
        rootstock = "Prunier Saint-Julien A (ou Myrobolan pour abricotier)";
        height = "3,5 – 4,5 m";
        spacing = "4,0 – 4,5 m";
        firstFruit = "An 3";
        stake = "Tuteur 2–3 ans";
        statusOk = false;
        alerts.push("En sol argileux humide, le franc de pêcher et GF 677 s'asphyxient : greffer sur prunier Saint-Julien (+ plantation sur butte) sauve l'arbre !");
      } else {
        rootstock = "Franc de pêcher / Montclar";
        height = "3,5 – 4,5 m";
        spacing = "4,0 – 4,5 m";
        firstFruit = "An 2 – 3";
        stake = "Tuteur 2 ans";
        alerts.push("En sol léger, drainant et non calcaire (pH 6–7), le franc Montclar offre une excellente qualité gustative et un bon ancrage.");
      }
    }

    let pollText = sp.pollination;
    if (sp.supportsTriploid && state.triploid) {
      pollText = "VARIÉTÉ TRIPLOÏDE (pollen stérile !) : plantez impérativement 2 autres variétés diploïdes compatibles (ex. Reine des Reinettes + Topaz) fleurissant au même groupe (±1) à < 30–50 m.";
      alerts.push("Règle triploïde activée (ex. Belle de Boskoop, Gravenstein, Reinette Grise du Canada) : 1 seul voisin diploïde féconderait votre triploïde, mais resterait lui-même sans fruits !");
    }

    alerts.push(`Heures de froid moyennes : ${sp.chilling}. Variétés bio fiables : ${sp.varieties}.`);
    return { rootstock, height, spacing, firstFruit, stake, pollText, alerts, statusOk };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Sélecteur de verger";
    }
    const triWrap = host.querySelector("[data-tri-wrap]");
    if (triWrap) {
      triWrap.style.display = SPECIES[state.species].supportsTriploid ? "" : "none";
    }

    const r = recommend();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Porte-greffe optimal</span>
            <strong class="calc-kpi-val">${escapeHtml(r.rootstock)}</strong>
            <small>${escapeHtml(r.stake)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Hauteur &amp; espacement</span>
            <strong class="calc-kpi-val">${escapeHtml(r.height)}</strong>
            <small>Écart entre arbres : ${escapeHtml(r.spacing)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Entrée en production</span>
            <strong class="calc-kpi-val">${escapeHtml(r.firstFruit)}</strong>
            <small>${escapeHtml(SPECIES[state.species].label)}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.statusOk ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <p><strong>Pollinisation :</strong> ${escapeHtml(r.pollText)}</p>
          <ul style="margin:0.45rem 0 0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-verger-choix", {
        species: state.species,
        soil: state.soil,
        space: state.space,
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Botanique du verger • Chapitre 16.1</p>
        <h3>Sélecteur de porte-greffe &amp; pollinisation : marier espèce, sol et espace</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Espèce fruitière</span>
        <select class="season-select" data-s="species">
          ${Object.entries(SPECIES).map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Nature de votre sol</span>
        <select class="season-select" data-s="soil">
          ${Object.entries(SOILS).map(([k, v]) => `<option value="${k}" ${state.soil === k ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Espace disponible</span>
        <select class="season-select" data-s="space">
          ${Object.entries(SPACES).map(([k, v]) => `<option value="${k}" ${state.space === k ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}
        </select>
      </label>
    </div>
    <label class="lab-checkbox-field" data-tri-wrap style="margin-top:0.65rem;">
      <input type="checkbox" data-c="triploid" ${state.triploid ? "checked" : ""} />
      <span>J'envisage une variété <strong>triploïde</strong> (ex. Belle de Boskoop, Gravenstein, Reinette Grise du Canada)</span>
    </label>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      if (!SPECIES[state.species].supportsTriploid) state.triploid = false;
      const cb = host.querySelector('[data-c="triploid"]');
      if (cb) cb.checked = state.triploid;
      markInteracted();
      update();
    });
  });

  const triCb = host.querySelector('[data-c="triploid"]');
  if (triCb) {
    triCb.addEventListener("change", () => {
      state.triploid = triCb.checked;
      markInteracted();
      update();
    });
  }

  update();
}
