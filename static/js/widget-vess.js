import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus } from "./widget-common.js";

const VESS_PROFILES = {
  1: {
    code: "Sq1 — Friable (Idéal)",
    tone: "is-ok",
    summary:
      "Grumeaux poreux de 1 à 10 mm qui s'effritent sans effort, racines partout et odeur de sous-bois.",
    plan: "Zéro travail mécanique ! Continuez simplement le paillage organique et le compost mûr en surface.",
  },
  2: {
    code: "Sq2 — Intact (Très bon)",
    tone: "is-ok",
    summary:
      "Mélange de grumeaux poreux et de petites mottes friables cédant facilement entre deux doigts.",
    plan: "Sol en très bonne santé : gardez vos planches permanentes couvertes et sans piétinement.",
  },
  3: {
    code: "Sq3 — Ferme (Moyen, à améliorer)",
    tone: "is-warn",
    summary:
      "Mottes anguleuses de 3–8 cm nécessitant une pression franche ; racines surtout dans les fissures.",
    plan: "Un passage doux de grelinette sur sol ressuyé + couvert pivotant (radis fourrager/féverole) + 1 à 2 cm de compost mûr.",
  },
  4: {
    code: "Sq4 — Compact (Problématique)",
    tone: "is-warn",
    summary:
      "Gros blocs durs > 10 cm à faces lisses, racines déviées à l'horizontale, faible porosité.",
    plan: "Arrêt total du motoculteur/piétinement, décompactage progressif à la grelinette sur sol ressuyé, engrais vert racinaire profond et 2 à 3 cm de compost mûr.",
  },
  5: {
    code: "Sq5 — Très compact / Asphyxié (Urgence)",
    tone: "is-warn",
    summary:
      "Bloc massif très dur difficile à casser (ou gris-bleuté anaérobie), quasi aucune racine profonde.",
    plan: "Drainez via planches légèrement surélevées (15 cm), semez un couvert pionnier ou démarrez en lasagne organique le temps que les vers percent la semelle.",
  },
};

const FB_TARGETS = {
  choux: {
    label: "Choux, radis, épinards, betteraves",
    ratio: "Tendance plutôt bactérienne (sol jeune minéralisant)",
    mulch: "Compost mûr criblé, engrais verts jeunes fauchés (trèfle, vesce, moutarde), tontes préfanées.",
  },
  equilibre: {
    label: "Tomates, courges, carottes, poireaux, laitues",
    ratio: "Équilibre mixte bactéries / champignons",
    mulch: "Zéro retournement + paillis de foin/paille + compost mûr équilibré feuilles/déchets verts.",
  },
  fongique: {
    label: "Fraisiers, framboisiers, cassis, groseilliers, verger",
    ratio: "Tendance nettement plus fongique (litière ligneuse)",
    mulch: "BRF (bois raméal fragmenté), copeaux de feuillus, feuilles mortes d'automne et zéro travail mécanique.",
  },
};

(function initVessWidget() {
  const host = document.querySelector('[data-widget="atelier-vess"]');
  if (!host) return;

  let state = {
    aggregates: 2,
    roots: 2,
    smell: 1,
    cotton: "dentelle",
    target: "equilibre",
  };
  let done = isExerciseCompletedLocal("atelier-vess");

  function render(focusSelector = null) {
    // Protocole VESS (Ball et al.) : la note de structure dépend des agrégats et racines ; l'odeur d'anaérobiose aggrave la note mais une odeur saine ne minore jamais un blocage mécanique sévère (Sq5).
    const structScore = Math.round((state.aggregates + state.roots) / 2);
    const hasSevereAnaerobiosis = state.smell === 5;
    const sq = Math.max(
      hasSevereAnaerobiosis ? Math.max(4, Math.min(5, structScore + 1)) : 1,
      Math.min(5, structScore)
    );
    const prof = VESS_PROFILES[sq];
    const fb = FB_TARGETS[state.target];
    const cottonHint =
      state.cotton === "intact"
        ? "Test du coton intact à 60 jours : activité microbienne faible (sol trop froid, sec ou appauvri — nourrissez en compost mûr et gardez frais sous paillis)."
        : state.cotton === "dentelle"
          ? "Test du coton en dentelle à 60 jours : très bonne activité cellulolytique !"
          : "Test du coton digéré (seul l'élastique reste) : vie biologique exceptionnelle !";

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Simulateur VESS &amp; Ratio F:B • Chapitre 20.2</p>
          <h3>Calculer votre note bêche VESS (Sq1–Sq5) et votre paillis microbiologique</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Diagnostic enregistré" : prof.code}
        </span>
      </div>

      <div class="calc-grid">
        <label class="calc-field">
          <span>Aspect des agrégats ouverts à la main</span>
          <select data-field="aggregates">
            <option value="1" ${state.aggregates === 1 ? "selected" : ""}>Grumeaux poreux 1–10 mm (couscous)</option>
            <option value="2" ${state.aggregates === 2 ? "selected" : ""}>Petites mottes friables (cèdent facilement)</option>
            <option value="3" ${state.aggregates === 3 ? "selected" : ""}>Mottes anguleuses fermes (3–8 cm)</option>
            <option value="4" ${state.aggregates === 4 ? "selected" : ""}>Gros blocs durs &gt; 10 cm à faces lisses</option>
            <option value="5" ${state.aggregates === 5 ? "selected" : ""}>Bloc massif très dur, quasi sans pores</option>
          </select>
        </label>

        <label class="calc-field">
          <span>Trajet des racines dans le bloc</span>
          <select data-field="roots">
            <option value="1" ${state.roots === 1 ? "selected" : ""}>Racines fines partout jusqu'à 25 cm</option>
            <option value="2" ${state.roots === 2 ? "selected" : ""}>Bonnes racines traversant la majorité des mottes</option>
            <option value="3" ${state.roots === 3 ? "selected" : ""}>Racines concentrées dans les fissures entre mottes</option>
            <option value="4" ${state.roots === 4 ? "selected" : ""}>Racines coudées à angle droit (semelle dure)</option>
            <option value="5" ${state.roots === 5 ? "selected" : ""}>Aucune racine au-delà de 5–8 cm</option>
          </select>
        </label>

        <label class="calc-field">
          <span>Couleur et odeur de la terre</span>
          <select data-field="smell">
            <option value="1" ${state.smell === 1 ? "selected" : ""}>Brun chocolat, odeur fraîche de sous-bois (aérobiose)</option>
            <option value="3" ${state.smell === 3 ? "selected" : ""}>Brun-ocre pâle, odeur neutre peu marquée</option>
            <option value="5" ${state.smell === 5 ? "selected" : ""}>Gris-bleuté / taches rouille, odeur de vase (asphyxie)</option>
          </select>
        </label>

        <label class="calc-field">
          <span>Résultat du test du slip en coton (60 jours)</span>
          <select data-field="cotton">
            <option value="intact" ${state.cotton === "intact" ? "selected" : ""}>Tissu presque intact (juste sali)</option>
            <option value="dentelle" ${state.cotton === "dentelle" ? "selected" : ""}>Tissu troué en dentelle</option>
            <option value="digere" ${state.cotton === "digere" ? "selected" : ""}>Complètement digéré (il ne reste que l'élastique !)</option>
          </select>
        </label>

        <label class="calc-field">
          <span>Culture visée sur cette planche</span>
          <select data-field="target">
            ${Object.entries(FB_TARGETS)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${state.target === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`
              )
              .join("")}
          </select>
        </label>
      </div>

      <div class="lab-diagnosis ${prof.tone}" aria-live="polite">
        <p><strong>Score estimé : ${escapeHtml(prof.code)}</strong> — ${escapeHtml(prof.summary)}</p>
        ${
          hasSevereAnaerobiosis
            ? `<p><strong>⚠ Alerte hydromorphie / asphyxie :</strong> la couleur gris-bleuté et l'odeur de vase signalent une anaérobiose sévère (note plancher Sq4 appliquée) — ne travaillez jamais ce sol saturé et traitez en priorité le drainage (planches surélevées, matière organique structurante, zéro piétinement).</p>`
            : state.smell === 3
              ? `<p><strong>Observation couleur/odeur :</strong> teinte pâle et odeur neutre — pas d'asphyxie avérée (un sol limoneux ou calcaire sain peut être clair), mais enrichissez la surface en humus (paillis organique + compost mûr sobre) pour stimuler la vie microbienne.</p>`
              : ""
        }
        <p><strong>Plan d'action structure :</strong> ${escapeHtml(prof.plan)}</p>
        <p><strong>Microbiote visé (${escapeHtml(fb.ratio)}) :</strong> ${escapeHtml(fb.mulch)}</p>
        <p><strong>Activité biologique :</strong> ${escapeHtml(cottonHint)}</p>
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-action="save">
          ${done ? "✓ Diagnostic VESS validé" : "Valider ce diagnostic de sol"}
        </button>
      </div>
    `;

    host.querySelectorAll("[data-field]").forEach((el) => {
      el.addEventListener("change", () => {
        const key = el.dataset.field;
        state[key] = key === "cotton" || key === "target" ? el.value : Number(el.value);
        render(`[data-field="${key}"]`);
      });
    });

    host.querySelector('[data-action="save"]')?.addEventListener("click", () => {
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-vess", { sq, target: state.target });
        render('[data-action="save"]');
      }
    });
    restoreFocus(host, focusSelector);
  }

  render();
})();
