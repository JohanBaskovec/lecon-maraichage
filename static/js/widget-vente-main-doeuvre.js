import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-vente-main-doeuvre"]');

if (host) {
  const LEGAL_CASES = {
    entraide_ok: {
      label: "Voisin maraîcher (chef d'exploitation) — échange 1 jour de bâchage contre 1 jour de récolte",
      status: "ok",
      verdict: "✓ 100 % CONFORME — Entraide agricole légale (art. L325-1 à L325-3 CRPM)",
      details:
        "Les deux parties sont chefs d'exploitation agricole, l'aide est strictement gratuite (aucune facture) et réciproque sur l'année. Chacun reste couvert par son ATEXA ; pensez à vérifier votre clause RC professionnelle d'exploitation pour le matériel prêté.",
      action: "Conseil pratique : tenez un petit carnet des journées échangées (date, tâche) pour justifier la réciprocité.",
    },
    ami_panier: {
      label: "Ami salarié en ville — vient récolter tous les mercredis contre un gros panier",
      status: "warn",
      verdict: "⚠ ILLÉGAL — Risque élevé de requalification en travail dissimulé !",
      details:
        "Votre ami n'est pas agriculteur (l'entraide agricole ne s'applique pas !), son aide est régulière sur une tâche productive commerciale, et le panier de légumes constitue juridiquement une rémunération en nature.",
      action: "Solution conforme : déclarez-le simplement au TESA MSA (exonération TO-DE) pour ces mercredis ; pour 7 h/semaine, le coût chargé reste inférieur à ~100 €/semaine avec couverture accident totale !",
    },
    wwoofer_planning: {
      label: "WWOOFer accueilli 3 semaines — horaires imposés 7 h–15 h pour remplacer un saisonnier",
      status: "warn",
      verdict: "⚠ ILLÉGAL — Salariat dissimulé (subordination + rémunération en nature)",
      details:
        "Gîte + repas = rémunération en nature ; horaires obligatoires + tâches productives remplaçant un poste = lien de subordination. En cas de contrôle MSA/Inspection du travail ou d'accident, sanctions lourdes (redressement +40 %, perte des aides DJA/PCAE, jusqu'à 45 000 € d'amende).",
      action: "Solution conforme : réservez le WWOOFing au pur échange culturel/pédagogique sans horaire ni rendement imposé, et utilisez le TESA MSA pour tout besoin productif réel.",
    },
    tesa_tode: {
      label: "Saisonnier déclaré en ligne via TESA simplifié MSA (6 semaines, exonération TO-DE)",
      status: "ok",
      verdict: "✓ 100 % CONFORME & ÉCONOMIQUE — TESA simplifié + TO-DE",
      details:
        "Un seul formulaire en ligne remplace 11 démarches (DPAE, contrat, bulletin de paie, DSN, attestation France Travail). L'exonération TO-DE supprime quasi toutes les cotisations patronales jusqu'à 1,25 SMIC (≤ 119 jours/an/salarié).",
      action: "Réflexe vital : saisissez la déclaration TESA la VEILLE de l'embauche (jamais après prise de poste), inscrivez-le au Registre Unique du Personnel et prévoyez la santé au travail MSA.",
    },
    stage_long: {
      label: "Stagiaire BPREA accueilli 10 semaines (350 h) avec convention tripartite signée",
      status: "ok",
      verdict: "✓ CONFORME SOUS CONDITION — Gratification obligatoire (> 44 jours / 308 h)",
      details:
        "La convention signée avant le 1ᵉʳ jour par l'école, le stagiaire et la ferme sécurise le cadre. Mais au-delà de 2 mois (> 308 h), la gratification minimale légale (~4,35–4,50 €/h net, exonérée de cotisations jusqu'au seuil légal) est obligatoire dès la 1ʳᵉ heure !",
      action: "Rappel pédagogique : un stagiaire vient apprendre et observer, jamais remplacer un salarié absent à plein régime.",
    },
    ge_partage: {
      label: "Salarié qualifié partagé 2 jours/semaine via un Groupement d'Employeurs (GE)",
      status: "ok",
      verdict: "✓ 100 % CONFORME — Mutualisation idéale entre micro-fermes",
      details:
        "Le Groupement d'Employeurs porte le contrat CDI/CDD, la paie et les assurances, puis met le salarié à disposition de 2 ou 3 fermes voisines à prix coûtant. Idéal pour fidéliser un binôme expérimenté sans assumer un temps plein seul.",
      action: "Astuce : contactez le GE agricole ou la Chambre d'Agriculture / réseau CIVAM de votre département.",
    },
  };

  const state = {
    tab: "mix",
    marcheEur: 650,
    amapPaniers: 30,
    amapPrix: 18,
    restauEur: 280,
    fermeEur: 220,
    legalCase: "wwoofer_planning",
    tesaDays: 20,
    tesaHoursDay: 7,
  };

  let done = isExerciseCompletedLocal("atelier-vente-main-doeuvre");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-vente-main-doeuvre", {
        tab: state.tab,
        legalCase: state.legalCase,
        amapPaniers: state.amapPaniers,
      });
    }
  }

  function computeMix() {
    const amapEur = state.amapPaniers * state.amapPrix;
    const totalWeek = state.marcheEur + amapEur + state.restauEur + state.fermeEur;

    // Pertes / commissions / frais directs de commercialisation estimés
    const marcheNet = state.marcheEur * 0.88 - (state.marcheEur > 0 ? 18 : 0); // ~10 % invendus + droit de place
    const amapNet = amapEur * 0.99; // 0 % invendu, quasi zéro frais
    const restauNet = state.restauEur * 0.96; // léger coût livraison/cartons (tarif HT déjà ajusté)
    const fermeNet = state.fermeEur * 0.95; // ~5 % invendus

    // Heures hebdomadaires consacrées uniquement à la vente / prépa commande / trajet / stand
    const hMarche = state.marcheEur > 0 ? 7.5 + state.marcheEur / 350 : 0;
    const hAmap = state.amapPaniers > 0 ? 1.8 + state.amapPaniers * 0.06 : 0;
    const hRestau = state.restauEur > 0 ? 1.2 + state.restauEur / 300 : 0;
    const hFerme = state.fermeEur > 0 ? 3.0 + state.fermeEur / 400 : 0;

    const totalHours = hMarche + hAmap + hRestau + hFerme;
    const totalNetWeek = Math.max(0, marcheNet + amapNet + restauNet + fermeNet);
    const annualNet = totalNetWeek * 36;
    const caPerHour = totalHours > 0 ? totalNetWeek / totalHours : 0;
    const lossWeighted = totalWeek > 0 ? Math.max(0, ((totalWeek - totalNetWeek) / totalWeek) * 100) : 0;

    const activeChannels = [state.marcheEur, amapEur, state.restauEur, state.fermeEur].filter((v) => v > 0).length;
    const amapShare = totalWeek > 0 ? Math.round((amapEur / totalWeek) * 100) : 0;

    let status = "is-ok";
    let advice = `Mix commercial solide (${activeChannels} débouchés actifs, ${amapShare} % prépayés en AMAP) : chaque heure passée à vendre rapporte ${Math.round(caPerHour)} € nets pour seulement ${lossWeighted.toFixed(1).replace(".", ",")} % d'invendus/frais.`;
    if (activeChannels <= 1 && totalWeek > 0) {
      status = "is-warn";
      advice = `Dépendance risquée à un seul débouché ! Combinez au moins deux circuits complémentaires (par exemple AMAP prépayée pour sécuriser le BFR + marché ou vente à la ferme à créneaux fixes).`;
    } else if (totalHours > 16) {
      status = "is-warn";
      advice = `Attention : vous consacrez ${totalHours.toFixed(1).replace(".", ",")} h/semaine rien qu'à la commercialisation ! Simplifiez vos débouchés ou augmentez la part AMAP / vente à la ferme pour garder du temps au champ.`;
    } else if (totalWeek === 0) {
      status = "is-warn";
      advice = "Activez au moins un débouché commercial pour simuler votre chiffre d'affaires hebdomadaire.";
    }

    return { amapEur, totalWeek, totalNetWeek, annualNet, totalHours, caPerHour, lossWeighted, status, advice, amapShare };
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Mix commercial & TESA";
    }

    host.querySelectorAll("[data-tab-btn]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tabBtn === state.tab);
    });
    const mixPane = host.querySelector('[data-pane="mix"]');
    const legalPane = host.querySelector('[data-pane="legal"]');
    if (mixPane) mixPane.style.display = state.tab === "mix" ? "" : "none";
    if (legalPane) legalPane.style.display = state.tab === "legal" ? "" : "none";

    // Update mix panel
    const setTxt = (k, val) => {
      const el = host.querySelector(`[data-v-${k}]`);
      if (el) el.textContent = val;
    };
    setTxt("marcheEur", `${state.marcheEur} €/semaine`);
    setTxt("amapPaniers", `${state.amapPaniers} panier${state.amapPaniers > 1 ? "s" : ""}`);
    setTxt("amapPrix", `${state.amapPrix} €`);
    setTxt("restauEur", `${state.restauEur} €/semaine`);
    setTxt("fermeEur", `${state.fermeEur} €/semaine`);
    setTxt("tesaDays", `${state.tesaDays} jours`);
    setTxt("tesaHoursDay", `${state.tesaHoursDay.toString().replace(".", ",")} h/jour`);

    const m = computeMix();
    const mixOut = host.querySelector("[data-out-mix]");
    if (mixOut) {
      mixOut.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Recettes nettes / semaine</span>
            <strong class="calc-kpi-val">${Math.round(m.totalNetWeek).toLocaleString("fr-FR")} €</strong>
            <small>≈ ${Math.round(m.annualNet).toLocaleString("fr-FR")} € / an (base 36 semaines)</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Temps de vente hebdomadaire</span>
            <strong class="calc-kpi-val">${m.totalHours.toFixed(1).replace(".", ",")} h/semaine</strong>
            <small>${Math.round(m.caPerHour)} € nets / heure de vente</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Part AMAP prépayée (zéro perte)</span>
            <strong class="calc-kpi-val">${m.amapShare} %</strong>
            <small>${m.amapEur.toLocaleString("fr-FR")} €/semaine sécurisés</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Pertes &amp; frais de place</span>
            <strong class="calc-kpi-val">${m.lossWeighted.toFixed(1).replace(".", ",")} %</strong>
            <small>Invendus + droits de marché pondérés</small>
          </div>
        </div>
        <div class="lab-diagnosis ${m.status}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0;"><strong>Diagnostic du mix commercial :</strong> ${escapeHtml(m.advice)}</p>
        </div>
      `;
    }

    // Update legal panel
    const c = LEGAL_CASES[state.legalCase];
    const totalTesaH = state.tesaDays * state.tesaHoursDay;
    const smicBrut = 11.88; // Ordre de grandeur SMIC horaire brut
    const brutWithCp = totalTesaH * smicBrut * 1.1; // +10 % indemnité congés payés fin CDD saisonnier
    const netApprox = brutWithCp * 0.785;
    const employerTotal = brutWithCp * 1.07; // Exo TO-DE quasi totale patronale (restent AT/MP, retraite compl./formation résiduelles ~7 %)
    const hourlyEmployer = totalTesaH > 0 ? employerTotal / totalTesaH : 0;

    const legalOut = host.querySelector("[data-out-legal]");
    if (legalOut && c) {
      legalOut.innerHTML = `
        <div class="lab-diagnosis ${c.status === "ok" ? "is-ok" : "is-warn"}" style="margin-top:0.75rem;" aria-live="polite">
          <p style="margin:0 0 0.45rem;"><strong>${escapeHtml(c.verdict)}</strong></p>
          <p style="margin:0 0 0.45rem;">${escapeHtml(c.details)}</p>
          <p style="margin:0;"><strong>Conduite à tenir :</strong> ${escapeHtml(c.action)}</p>
        </div>

        <div class="lab-subpanel">
          <h4>Estimateur express TESA simplifié + exonération TO-DE (CDD saisonnier au SMIC)</h4>
          <div class="calc-kpi-grid">
            <div class="calc-kpi">
              <span class="calc-kpi-label">Volume horaire déclaré</span>
              <strong class="calc-kpi-val">${totalTesaH.toString().replace(".", ",")} h</strong>
              <small>${state.tesaDays} jours × ${state.tesaHoursDay.toString().replace(".", ",")} h (limite TO-DE : 119 jours/an)</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Coût total employeur (avec TO-DE)</span>
              <strong class="calc-kpi-val">≈ ${Math.round(employerTotal).toLocaleString("fr-FR")} €</strong>
              <small>≈ ${hourlyEmployer.toFixed(2).replace(".", ",")} €/h chargé (congés payés 10 % inclus)</small>
            </div>
            <div class="calc-kpi">
              <span class="calc-kpi-label">Net estimé perçu par le salarié</span>
              <strong class="calc-kpi-val">≈ ${Math.round(netApprox).toLocaleString("fr-FR")} €</strong>
              <small>Avant impôt à la source, 11 formalités incluses</small>
            </div>
          </div>
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Vente directe &amp; droit du travail • Chapitre 26.7</p>
        <h3>Configurateur de mix commercial &amp; auditeur légal de main-d'œuvre agricole</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="choice-pills" role="tablist" aria-label="Modules de l'atelier">
      <button type="button" class="pill-btn is-active" data-tab-btn="mix">1. Configurateur de mix commercial</button>
      <button type="button" class="pill-btn" data-tab-btn="legal">2. Auditeur légal (Entraide / WWOOFing / TESA)</button>
    </div>

    <div data-pane="mix">
      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Marché de plein vent : <strong data-v-marcheEur></strong></span>
          <input type="range" min="0" max="1800" step="50" value="${state.marcheEur}" data-r="marcheEur" />
        </label>
        <label class="lab-field">
          <span>Nombre de paniers AMAP / semaine : <strong data-v-amapPaniers></strong></span>
          <input type="range" min="0" max="80" step="5" value="${state.amapPaniers}" data-r="amapPaniers" />
        </label>
        <label class="lab-field">
          <span>Prix moyen du panier AMAP : <strong data-v-amapPrix></strong></span>
          <input type="range" min="12" max="28" step="1" value="${state.amapPrix}" data-r="amapPrix" />
        </label>
        <label class="lab-field">
          <span>Restaurateurs locaux (HT) : <strong data-v-restauEur></strong></span>
          <input type="range" min="0" max="1000" step="40" value="${state.restauEur}" data-r="restauEur" />
        </label>
        <label class="lab-field">
          <span>Vente directe à la ferme : <strong data-v-fermeEur></strong></span>
          <input type="range" min="0" max="1200" step="40" value="${state.fermeEur}" data-r="fermeEur" />
        </label>
      </div>
      <div data-out-mix></div>
    </div>

    <div data-pane="legal" style="display:none;">
      <div class="lab-controls-grid">
        <label class="lab-field" style="grid-column:1 / -1;">
          <span>Situation concrète à auditer juridiquement</span>
          <select class="season-select" data-s="legalCase">
            ${Object.entries(LEGAL_CASES)
              .map(([k, v]) => `<option value="${k}" ${state.legalCase === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
              .join("")}
          </select>
        </label>
        <label class="lab-field">
          <span>Durée du CDD saisonnier TESA : <strong data-v-tesaDays></strong></span>
          <input type="range" min="2" max="65" step="1" value="${state.tesaDays}" data-r="tesaDays" />
        </label>
        <label class="lab-field">
          <span>Heures par journée : <strong data-v-tesaHoursDay></strong></span>
          <input type="range" min="4" max="9" step="0.5" value="${state.tesaHoursDay}" data-r="tesaHoursDay" />
        </label>
      </div>
      <div data-out-legal></div>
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

  update();
}
