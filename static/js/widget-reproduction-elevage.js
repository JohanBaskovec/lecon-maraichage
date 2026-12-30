import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-reproduction-elevage"]');

if (host) {
  const SPECIES = {
    poule: {
      label: "Poule (incubation — 21 jours)",
      totalDays: 21,
      mode: "Incubation (couveuse naturelle ou incubateur)",
      params: "37,7 °C ventilé · 45–50 % HR (J1–J18) → 65–70 % HR (J18–J21) · Retournement 3–5×/jour jusqu'à J18.",
      milestones: [
        { day: 7, label: "1ᵉʳ mirage LED dans le noir : toile d'araignée = vivant ; retirer les œufs clairs et les anneaux rouges" },
        { day: 14, label: "2ᵉ mirage de contrôle : masse sombre aux 2/3 + chambre à air agrandie" },
        { day: 18, label: "Verrouillage (lockdown) : STOP retournement, 65–70 % HR, NE PLUS OUVRIR le couvercle !" },
        { day: 21, label: "Éclosion ! Transfert des poussins secs sous panneau radiant à 35 °C (−3 °C/semaine) + galets dans l'abreuvoir" },
      ],
      genetics: "Renouveler/échanger le coq hors lignée tous les 2 ans ; 1 coq pour 6–10 poules ; NE JAMAIS laver les œufs fertiles (cuticule !).",
    },
    canard: {
      label: "Canard commun (Pékin, Coureur indien — 28 jours)",
      totalDays: 28,
      mode: "Incubation (Barbarie = 35 jours)",
      params: "37,5–37,7 °C · 55–60 % HR (+ légère brumisation/refroidissement dès J10) → 75–80 % HR au verrouillage (lockdown).",
      milestones: [
        { day: 7, label: "1ᵉʳ mirage LED : écarter les œufs clairs et anneaux de mortalité" },
        { day: 14, label: "2ᵉ mirage + début de brumisation douce et tiède 1×/jour après aération 10 min" },
        { day: 25, label: "Verrouillage (lockdown) : STOP retournement, 75–80 % HR, couvercle fermé !" },
        { day: 28, label: "Éclosion des canetons (poussinière sèche 32–34 °C S1, abreuvoir profond pour rincer les narines sans noyade)" },
      ],
      genetics: "1 mâle pour 4–5 canes ; changer le mâle tous les 2 ans pour éviter la consanguinité.",
    },
    oie: {
      label: "Oie (incubation — 30 jours)",
      totalDays: 30,
      mode: "Incubation palmipède",
      params: "37,5 °C · 55–60 % HR + refroidissement 10–15 min/jour + brumisation dès J10 → 75–80 % HR à J27.",
      milestones: [
        { day: 10, label: "1ᵉʳ mirage + démarrage du refroidissement quotidien 10–15 min + brumisation" },
        { day: 20, label: "2ᵉ mirage de contrôle de la poche d'air" },
        { day: 27, label: "Verrouillage (lockdown) : STOP retournement, 75–80 % HR, zéro ouverture !" },
        { day: 30, label: "Éclosion des oisons (herbe tendre + eau propre dès les premiers jours sous panneau radiant)" },
      ],
      genetics: "1 jars pour 2–4 oies ; veiller à des lignées non apparentées lors de l'acquisition du couple.",
    },
    caille: {
      label: "Caille japonaise (incubation — 17 jours)",
      totalDays: 17,
      mode: "Incubation express",
      params: "37,7 °C ventilé · 45–50 % HR → 65–70 % HR dès J14 · Grille ultra-fine anti-chute au verrouillage (lockdown).",
      milestones: [
        { day: 7, label: "Mirage délicat (coquille mouchetée) : retirer les œufs manifestement clairs" },
        { day: 14, label: "Verrouillage (lockdown) : STOP retournement, 65–70 % HR, papier essuie-tout antidérapant" },
        { day: 17, label: "Éclosion éclair ! Poussinière 37 °C S1 + billes dans l'abreuvoir (risque de noyade très élevé) + aliment 24–28 % protéines" },
      ],
      genetics: "1 mâle pour 3–5 femelles ; renouveler les mâles chaque année/2 ans (cycles très rapides).",
    },
    lapin: {
      label: "Lapine (gestation — 31 jours)",
      totalDays: 31,
      mode: "Gestation mammifère",
      params: "Boîte à nid propre garnie de foin sec dès J27 ; calme absolu autour du clapier.",
      milestones: [
        { day: 14, label: "Contrôle calme de gestation (palpation douce réservée aux mains expérimentées ; ne jamais stresser la mère)" },
        { day: 27, label: "Pose obligatoire de la boîte à nid garnie de foin sec (la lapine va s'arracher le duvet du ventre)" },
        { day: 31, label: "Mise bas (4–8 lapereaux nus) : 1 à 2 tétées rapides/24 h seulement — vérifier que les ventres sont ronds et chauds !" },
        { day: 45, label: "Sortie du nid vers J14–J18 après naissance ; sevrage progressif entre 6 et 8 semaines" },
      ],
      genetics: "Toujours amener la femelle dans la cage du mâle (jamais l'inverse) et changer de mâle reproducteur tous les 2 ans.",
    },
    brebis: {
      label: "Brebis (gestation — 150 jours / ~5 mois)",
      totalDays: 150,
      mode: "Saisonnière en jours courts (lutte d'automne)",
      params: "Case d'agnelage propre, sèche, paillée à neuf, hors courants d'air ; eau tiède + teinture d'iode + n° vétérinaire.",
      milestones: [
        { day: 120, label: "Dernier mois : transition alimentaire douce (foin de qualité + énergie progressive anti-toxémie de gestation)" },
        { day: 145, label: "Début de la fenêtre d'agnelage (J145–J152) : surveiller le pis tendu et l'isolement" },
        { day: 150, label: "Agnelage prévu : COLOSTRUM VITAL < 2–6 h (~10 % PV sur 12 h) + trempage du cordon à l'iode ! Alerte vétérinaire si les efforts dépassent 45–60 min !" },
      ],
      genetics: "Changer ou échanger le bélier tous les 2 ans (éviter la saillie père × filles) ; noter les naissances et boucles EDE (Ch. 25.10).",
    },
    chevre: {
      label: "Chèvre (gestation — 150 jours / ~5 mois)",
      totalDays: 150,
      mode: "Saisonnière en jours courts (lutte d'automne)",
      params: "Case de chevrotage sèche et paillée à neuf ; garde-manger de secours de colostrum congelé (décongélation ≤ 45 °C, jamais au micro-ondes).",
      milestones: [
        { day: 120, label: "Tarissement (si laitière, 2 mois avant terme) & ration riche en foin feuillu" },
        { day: 148, label: "Début de la fenêtre de chevrotage (J148–J155) : surveiller ligaments creusés et glaires" },
        { day: 150, label: "Chevrotage prévu : COLOSTRUM VITAL < 2–6 h (0 anticorps à la naissance !) + iode sur le cordon + contrôle de la vitalité (< 37 °C = réchauffer avant tétée)" },
      ],
      genetics: "Changer de bouc tous les 2 ans (attention au statut indemne de CAEV avant tout prêt de bouc ou échange !).",
    },
    vache: {
      label: "Vache (gestation — 283 jours / ~9 mois)",
      totalDays: 283,
      mode: "Gestation bovine",
      params: "Aire de vêlage très propre et spacieuse ; numéro du vétérinaire prêt ; contrôle strict des présentations.",
      milestones: [
        { day: 223, label: "Tarissement obligatoire (~60 jours avant vêlage) pour régénérer la mamelle et préparer le colostrum" },
        { day: 278, label: "Début de surveillance rapprochée (J278–J288) : relâchement des ligaments sacro-sciatiques" },
        { day: 283, label: "Vêlage prévu : COLOSTRUM VITAL < 2–6 h (2–4 L au 1ᵉʳ repas !) + iode sur le cordon + identification par boucle EDE sous 20 jours (Ch. 25.10)" },
      ],
      genetics: "Utiliser un taureau (ou insémination) à facilité de naissance éprouvée (surtout sur génisses) et hors consanguinité.",
    },
    abeille_reine: {
      label: "Abeille — Division d'essaim artificiel (élevage reine : 16 jours)",
      totalDays: 28,
      mode: "Division printanière : 3 cadres de couvain (œufs/larves < 3 jours !) + 2 cadres de provisions",
      params: "Colonie mère forte (≥ 7–8 cadres de couvain), temps chaud > 18 °C, présence de faux-bourdons pour la fécondation.",
      milestones: [
        { day: 4, label: "Cellules royales de sauveté amorcées sur jeunes larves (< 3 jours) nourries à la gelée royale (ne pas déranger !)" },
        { day: 16, label: "Éclosion de la jeune reine vierge (3 jours d'œuf + 5 jours de larve + 8 jours de nymphe) — calme absolu !" },
        { day: 22, label: "Fenêtre de vol nuptial (J21–J28) par beau temps : fécondation en vol par 10–15 faux-bourdons" },
        { day: 28, label: "1ʳᵉ visite calme (3–4 semaines après division) : vérifier les premiers œufs uniques bien centrés au fond des cellules !" },
      ],
      genetics: "Élever sur vos colonies les plus douces, rustiques et tolérantes au Varroa ; déclarer toute nouvelle ruche au NAPI (Ch. 25.10).",
    },
  };

  function defaultIsoDate() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDays(isoStr, days) {
    const [y, m, d] = isoStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    return dt.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  }

  const state = {
    species: "poule",
    startDate: defaultIsoDate(),
  };

  let done = isExerciseCompletedLocal("atelier-reproduction-elevage");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-reproduction-elevage", { species: state.species });
    }
  }

  function update() {
    const sp = SPECIES[state.species];
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Calendrier de reproduction";
    }
    const endDate = state.startDate ? addDays(state.startDate, sp.totalDays) : "—";

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Cycle biologique</span>
            <strong class="calc-kpi-val">${sp.totalDays} jours</strong>
            <small>${escapeHtml(sp.mode)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Date cible (éclosion / naissance / ponte)</span>
            <strong class="calc-kpi-val" style="font-size:1.02rem;">${escapeHtml(endDate)}</strong>
            <small>À partir du ${escapeHtml(state.startDate ? addDays(state.startDate, 0) : "—")}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Diversité génétique</span>
            <strong class="calc-kpi-val" style="font-size:1rem;">Rotation 2 ans</strong>
            <small>Éviter toute consanguinité en petit cheptel</small>
          </div>
        </div>

        <div class="lab-diagnosis is-ok" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.5rem 0;"><strong>Paramètres clés :</strong> ${escapeHtml(sp.params)}</p>
          <p style="margin:0 0 0.35rem 0;"><strong>Jalons datés à noter sur votre carnet :</strong></p>
          <ul style="margin:0 0 0.55rem 0;padding-left:1.2rem;">
            ${sp.milestones
              .map(
                (ms) =>
                  `<li><strong>J+${ms.day} (${escapeHtml(state.startDate ? addDays(state.startDate, ms.day) : "—")}) :</strong> ${escapeHtml(ms.label)}</li>`
              )
              .join("")}
          </ul>
          <p style="margin:0;font-size:0.91rem;"><strong>Génétique &amp; santé :</strong> ${escapeHtml(sp.genetics)}</p>
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Reproduction &amp; renouvellement • Chapitre 25.9</p>
        <h3>Calendrier d'incubation, mirage, mise bas / colostrum &amp; division d'essaim</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Espèce / opération</span>
        <select class="season-select" data-s="species">
          ${Object.entries(SPECIES)
            .map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
            .join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Date de départ (J0 : mise en couveuse, saillie ou division)</span>
        <input type="date" class="season-select" value="${escapeHtml(state.startDate)}" data-d="startDate" />
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelector('[data-s="species"]')?.addEventListener("change", (e) => {
    state.species = e.target.value;
    markInteracted();
    update();
  });
  host.querySelector('[data-d="startDate"]')?.addEventListener("change", (e) => {
    if (e.target.value) state.startDate = e.target.value;
    markInteracted();
    update();
  });

  update();
}
