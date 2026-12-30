import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-premiers-secours"]');

if (host) {
  const ACTIVITIES = [
    {
      id: "potager",
      label: "Potager / verger",
      items: [
        "Compresses stériles 10 × 10 cm (×20) + bande extensible + sparadrap tissé",
        "Antiseptique aqueux incolore (chlorhexidine) + dosettes de sérum physiologique",
        "2 crochets tire-tiques (petit + grand) + pince à écharde fine inox + ciseaux bouts ronds",
        "Gants nitrile + couverture de survie + fiche adresse / GPS / 15-18-112-114",
      ],
    },
    {
      id: "bucheronnage",
      label: "Bûcheronnage / forge / meuleuse",
      items: [
        "1 vrai garrot tourniquet homologué (CAT / SOFTT) + marqueur indélébile (noter l'heure !)",
        "1 pansement compressif israélien (hémorragie massive d'outil tranchant ou chaîne)",
        "Point d'eau propre ou 2 L d'eau tempérée accessible immédiatement (brûlures forge 15–15–15)",
      ],
    },
    {
      id: "savonnerie",
      label: "Savonnerie (NaOH) / chaux vive",
      items: [
        "Flacon lave-œil 500 mL (ou accès robinet d'eau courante en < 3 secondes, rinçage ≥ 20–30 min !)",
        "Fiche de sécurité du produit + rappel visible « ZÉRO VINAIGRE sur brûlure NaOH ! »",
        "Lunettes-masque étanches + gants nitrile/néoprène longs dédiés (prévention avant accident)",
      ],
    },
    {
      id: "elevage",
      label: "Élevage / rucher / grange",
      items: [
        "Masques FFP2/FFP3 + gants étanches (nettoyage humide grange / hantavirus & leptospirose)",
        "Poche de froid instantanée ou compresse froide (piqûres d'hyménoptères) + carte grattoir à dard",
        "Stylo d'adrénaline prescrit uniquement si une personne du foyer se sait allergique sévère",
      ],
    },
    {
      id: "chantier",
      label: "Chantier bricolage / électricité",
      items: [
        "10 dosettes de sérum physiologique supplémentaires (poussières bois/pierre/chaux dans l'œil)",
        "Bandelettes de suture adhésives (Steri-Strip) pour petites coupures franches propres",
        "Extincteur adapté à l'atelier + numéro du Centre antipoison affiché près du téléphone",
      ],
    },
  ];

  const TRIAGE_STEPS = [
    {
      q: "1. Hémorragie forte sur un avant-bras (sans objet planté) :",
      options: [
        { label: "Compression manuelle directe FORTE + allonger + 15/18", ok: true },
        { label: "Garrot en ficelle fine d'emblée puis relâcher toutes les 5 min", ok: false },
      ],
      tip: "La compression manuelle directe forte (victime allongée !) est toujours le premier geste ; le garrot large homologué ne sert qu'en cas d'échec et ne se desserre jamais.",
    },
    {
      q: "2. Brûlure d'eau bouillante sur le poignet :",
      options: [
        { label: "Glaçons directs puis couche de beurre frais", ok: false },
        { label: "Eau tempérée 15–20 °C à 15 cm pendant 15–20 min (règle 15–15–15)", ok: true },
      ],
      tip: "L'eau tempérée ruisselant 15–20 min évacue la chaleur sans geler les tissus ; glaçons et corps gras aggravent la brûlure.",
    },
    {
      q: "3. Projection de soude caustique (NaOH) sur la peau ou l'œil :",
      options: [
        { label: "Verser du vinaigre pour neutraliser la soude", ok: false },
        { label: "Rinçage à l'eau courante ≥ 20–30 min (œil vers l'extérieur) + 15/112", ok: true },
      ],
      tip: "JAMAIS de vinaigre sur NaOH : la réaction exothermique brûle thermiquement la peau déjà lésée ! Eau abondante prolongée uniquement.",
    },
    {
      q: "4. Doigt sectionné proprement à la scie :",
      options: [
        { label: "Comprimer le moignon ; doigt dans une compresse + sac étanche posé SUR sac de glace", ok: true },
        { label: "Plonger le doigt directement au milieu des glaçons", ok: false },
      ],
      tip: "Le contact direct avec la glace gèle les cellules et empêche la réimplantation chirurgicale.",
    },
    {
      q: "5. Collègue confus, peau brûlante et sèche (> 40 °C) sous une serre en été :",
      options: [
        { label: "Lui faire boire 1 L d'eau glacée de force puis le laisser se reposer seul", ok: false },
        { label: "Coup de chaleur (urgence vitale) : 15/112, ombre, déshabiller, mouiller + ventiler", ok: true },
      ],
      tip: "On ne fait jamais boire une personne confuse (fausse route !) : priorité absolue au refroidissement externe par évaporation + appel 15/112.",
    },
  ];

  const selected = new Set(["potager", "bucheronnage", "savonnerie"]);
  const triageAnswers = new Map();
  let done = isExerciseCompletedLocal("atelier-premiers-secours");

  function checkCompletion() {
    let good = 0;
    TRIAGE_STEPS.forEach((step, idx) => {
      const pick = triageAnswers.get(idx);
      if (pick !== undefined && step.options[pick]?.ok) good += 1;
    });
    if (!done && triageAnswers.size === TRIAGE_STEPS.length && good >= 4) {
      done = true;
      recordExerciseComplete("atelier-premiers-secours", {
        score: good,
        total: TRIAGE_STEPS.length,
        activities: Array.from(selected),
      });
    }
    return good;
  }

  function render() {
    const good = checkCompletion();

    const kitItems = [];
    ACTIVITIES.forEach((act) => {
      if (selected.has(act.id)) {
        kitItems.push({ group: act.label, items: act.items });
      }
    });

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Premiers secours ruraux • Chapitre 35.3</p>
          <h3>Composez votre trousse sur mesure &amp; testez les 5 réflexes vitaux</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Atelier validé" : `Triage : ${good} / ${TRIAGE_STEPS.length}`}
        </span>
      </div>

      <p class="lab-intro"><strong>1. Cochez vos activités au terrain et à l'atelier :</strong></p>
      <div class="choice-pills" style="margin:0.45rem 0 0.9rem;">
        ${ACTIVITIES.map(
          (a) => `
          <button type="button" class="pill-btn ${selected.has(a.id) ? "is-active" : ""}" data-act="${a.id}" aria-pressed="${selected.has(a.id) ? "true" : "false"}">
            ${selected.has(a.id) ? "✓ " : "+ "}${escapeHtml(a.label)}
          </button>`
        ).join("")}
      </div>

      <div class="lab-diagnosis is-ok" style="margin-bottom:1.1rem;">
        ${
          kitItems.length === 0
            ? `<p>Sélectionnez au moins une activité ci-dessus pour générer votre liste de trousse rurale.</p>`
            : kitItems
                .map(
                  (g) => `
              <p style="margin-top:0.35rem;"><strong>${escapeHtml(g.group)} :</strong></p>
              <ul style="margin:0.2rem 0 0.45rem;padding-left:1.2rem;">
                ${g.items.map((it) => `<li>${escapeHtml(it)}</li>`).join("")}
              </ul>`
                )
                .join("")
        }
      </div>

      <p class="lab-intro"><strong>2. Validez les 5 réflexes d'urgence vitale (4 / 5 minimum pour valider) :</strong></p>
      <div style="display:grid;gap:0.75rem;margin-top:0.6rem;">
        ${TRIAGE_STEPS.map((step, idx) => {
          const picked = triageAnswers.get(idx);
          const isOk = picked !== undefined && step.options[picked]?.ok;
          return `
            <div class="calc-kpi" style="gap:0.5rem;">
              <strong style="font-size:0.96rem;">${escapeHtml(step.q)}</strong>
              <div class="choice-pills">
                ${step.options
                  .map((opt, oi) => {
                    const cls =
                      picked === oi ? (opt.ok ? "is-active" : "") : "";
                    return `<button type="button" class="pill-btn ${cls}" data-triage="${idx}" data-opt="${oi}">${escapeHtml(opt.label)}</button>`;
                  })
                  .join("")}
              </div>
              ${
                picked !== undefined
                  ? `<div class="lab-diagnosis ${isOk ? "is-ok" : "is-warn"}" style="margin-top:0.2rem;">
                       <p><strong>${isOk ? "✓ Juste !" : "✗ Risqué !"}</strong> ${escapeHtml(step.tip)}</p>
                     </div>`
                  : ""
              }
            </div>`;
        }).join("")}
      </div>
    `;

    host.querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.act;
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        render();
      });
    });

    host.querySelectorAll("[data-triage]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.triage);
        const opt = Number(btn.dataset.opt);
        triageAnswers.set(idx, opt);
        render();
      });
    });
  }

  render();
}
