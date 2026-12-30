import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-resilience-crise"]');

if (host) {
  const state = {
    people: 3,
    days: 7,
    housing: "maison_bois",
    freezer: "plein",
    meds: "standard",
  };

  let done = isExerciseCompletedLocal("atelier-resilience-crise");
  let interactions = 0;

  function compute() {
    const p = state.people;
    const d = state.days;
    const drinkingL = p * d * 3;
    const buffer72hL = p * 9;
    const hygieneL = p * d * 7;

    let freezerHours = "—";
    let freezerSub = "Pas de congélateur à sauver";
    if (state.freezer === "plein") {
      freezerHours = "36 à 48 h";
      freezerSub = "Gardé fermé (+ couette jusqu'à ~60 h)";
    } else if (state.freezer === "mi_plein") {
      freezerHours = "18 à 24 h";
      freezerSub = "Comblez les vides avec des bouteilles gelées !";
    }

    const batteryWh = d <= 3 ? 500 : d <= 7 ? 1000 : 1500;
    const fuelL = state.housing === "appartement" ? 0 : d <= 3 ? 5 : d <= 7 ? 10 : 20;

    const notes = [];
    notes.push(
      `Eau potable : ${drinkingL} L au total pour ${p} personne${p > 1 ? "s" : ""} sur ${d} jours (3 L/pers./jour) — gardez au moins ${buffer72hL} L en stock tampon rotatif (jerricans PEHD renouvelés tous les 6 mois) + filtre céramique / ébullition 1 min pour la suite (+ ~${hygieneL} L d'eau non potable pour l'hygiène).`
    );

    if (state.housing === "maison_bois") {
      notes.push(
        "Chauffage & cuisson : votre poêle à bois ramoné assure le chauffage sans électricité ; complétez par un réchaud à gaz/bois STRICTEMENT dehors + marmite norvégienne (−60 % de combustible) et détecteur de CO à piles (EN 50291)."
      );
    } else if (state.housing === "maison_elec") {
      notes.push(
        "Attention chauffage : sans poêle à bois, une coupure arrête PAC et chaudières (circulateur 230 V). Regroupez le foyer dans une petite pièce isolée au sud (laine, sacs de couchage) ; JAMAIS de barbecue, brasero ni groupe électrogène en garage/intérieur (CO mortel !)."
      );
    } else {
      notes.push(
        "En appartement : ZÉRO groupe électrogène ni réchaud charbon/bois sur balcon ou dedans (CO mortel). Privilégiez une station batterie LiFePO₄ (utilisable en intérieur), repas froids/bocaux prêts à manger, vêtements chauds et radio FM."
      );
    }

    if (state.freezer !== "aucun") {
      notes.push(
        `Chaîne du froid : consommez d'abord le réfrigérateur (4–6 h), n'ouvrez pas le congélateur (${freezerHours}), puis cuisez/stérilisez tout produit décongelé encore < 4 °C (ne jamais recongeler un produit cru décongelé !).`
      );
    }

    if (state.meds === "vital") {
      notes.push(
        "Continuité médicale PRIORITAIRE : maintenez toujours 15 jours d'avance + copies papier d'ordonnances, pochette isotherme sans contact direct avec le gel pour les médicaments frais, et inscrivez-vous dès maintenant sur le registre communal / PHRV Enedis !"
      );
    }

    notes.push(
      `Communication & sécurité : radio FM à piles/dynamo (France Inter / ICI), talkies-walkies PMR446 (canal & heure d'écoute convenus), fiche papier des numéros + contact hors département, un peu d'espèces, ZÉRO câble mâle-mâle sur prise murale, ZÉRO voiture sur route inondée (30 cm = danger mortel), et prenez des nouvelles des voisins isolés.`
    );

    const ok = state.freezer !== "mi_plein" && state.housing !== "maison_elec";

    return {
      ok,
      drinkingL,
      hygieneL,
      freezerHours,
      freezerSub,
      batteryWh,
      fuelL,
      notes,
    };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Auditeur de résilience";
    }
    const vP = host.querySelector("[data-v-people]");
    if (vP) vP.textContent = `${state.people} personne${state.people > 1 ? "s" : ""}`;

    const r = compute();
    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Eau potable (3 L/pers./jour)</span>
            <strong class="calc-kpi-val">${r.drinkingL} L</strong>
            <small>+ ~${r.hygieneL} L non potable (hygiène)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Autonomie du congélateur</span>
            <strong class="calc-kpi-val">${escapeHtml(r.freezerHours)}</strong>
            <small>${escapeHtml(r.freezerSub)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Secours électrique sobre</span>
            <strong class="calc-kpi-val">LiFePO₄ ${r.batteryWh} Wh</strong>
            <small>${r.fuelL > 0 ? `Ou groupe dehors (2 × 2 h/jour) · ~${r.fuelL} L` : "100 % intérieur sans CO (appartement)"}</small>
          </div>
        </div>
        <div class="lab-diagnosis ${r.ok ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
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
      recordExerciseComplete("atelier-resilience-crise", { people: state.people, days: state.days });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Sécurité civile &amp; sérénité • Chapitre 31.4</p>
        <h3>Auditeur familial de résilience (72 h → 15 jours) : eau, froid, énergie &amp; radio</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Personnes au foyer : <strong data-v-people></strong></span>
        <input type="range" min="1" max="8" step="1" value="${state.people}" data-r="people" />
      </label>
      <label class="lab-field">
        <span>Horizon d'autonomie visé</span>
        <select class="season-select" data-s="days">
          <option value="3">72 heures (socle officiel Sécurité civile)</option>
          <option value="7" selected>7 jours (tempête / crue rurale)</option>
          <option value="15">15 jours (isolement rural prolongé)</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Logement &amp; chauffage</span>
        <select class="season-select" data-s="housing">
          <option value="maison_bois" selected>Maison avec poêle à bois bûches</option>
          <option value="maison_elec">Maison (PAC / chaudière 230 V sans poêle)</option>
          <option value="appartement">Appartement</option>
        </select>
      </label>
      <label class="lab-field">
        <span>État du congélateur</span>
        <select class="season-select" data-s="freezer">
          <option value="plein" selected>Congélateur plein (+ bouteilles gelées)</option>
          <option value="mi_plein">Congélateur à moitié vide</option>
          <option value="aucun">Aucun congélateur</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Besoins médicaux au foyer</span>
        <select class="season-select" data-s="meds">
          <option value="standard" selected>Aucun traitement vital lourd</option>
          <option value="vital">Traitement quotidien vital / chaîne du froid</option>
        </select>
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      const k = sel.dataset.s;
      state[k] = k === "days" ? Number(sel.value) : sel.value;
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
