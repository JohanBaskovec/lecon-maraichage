import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-sante-animale"]');

if (host) {
  const CASES = {
    volailles: {
      label: "Volailles (poules, canards)",
      symptoms: {
        poux_rouges: {
          label: "Poules agitées le soir, crête pâle, refus d'entrer au poulailler",
          cause: "Poux rouges (Dermanyssus gallinae — acariens hématophages nocturnes)",
          urgency: "Action rapide au poulailler (soin d'élevage)",
          warn: true,
          steps: [
            "Confirmation nocturne : frottez une feuille de papier blanc sous les perchoirs 1 h après la nuit tombée — traînées rouge-brun = poux rouges.",
            "Assainissement : vider/brûler la litière, passer de l'eau bouillante ou un chalumeau sécurisé dans les fentes du bois, puis saupoudrer de la terre de diatomée amorphe alimentaire (avec masque P2 !) dans les recoins et offrir un bain de poussière sec (cendre tamisée + terre fine).",
            "Vérifier l'état des poules très pâles (anémie sévère = avis vétérinaire).",
          ],
        },
        gale_pattes: {
          label: "Écailles des pattes soulevées, croûtes blanchâtres, boiterie",
          cause: "Gale des pattes (acarien Cnemidocoptes mutans)",
          urgency: "Soin local doux et régulier",
          warn: false,
          steps: [
            "Ne jamais arracher les croûtes à sec (saignements et infections).",
            "Ramollir les pattes à l'eau tiède savonneuse, sécher, puis badigeonner généreusement d'huile végétale épaisse ou d'onguent à l'huile de cade diluée (asphyxie les acariens sous les écailles) 2 fois/semaine pendant 3 semaines.",
            "Nettoyer le poulailler et renouveler la litière sèche.",
          ],
        },
        coccidiose: {
          label: "Jeunes volailles en boule, plumes ébouriffées, fientes diarrhéiques ou sanglantes",
          cause: "Suspicion de coccidiose (protozoaires Eimeria favorisés par la litière humide)",
          urgency: "Vétérinaire rapide (risque de mortalité des jeunes sujets)",
          warn: true,
          steps: [
            "Isoler les sujets atteints au chaud et au sec, eau propre accessible en permanence.",
            "Consulter un vétérinaire (coproscopie + anticoccidien prescrit si confirmé).",
            "Prévention : supprimer toute humidité autour des abreuvoirs, litière sèche renouvelée et rotation des parcours.",
          ],
        },
        coryza: {
          label: "Éternuements, œil mousseux ou gonflé, respiration bruyante",
          cause: "Complexe respiratoire / coryza (courants d'air froids + humidité) — ou grippe aviaire si mortalité brutale",
          urgency: "Isolement + vétérinaire (alerte immédiate si plusieurs morts)",
          warn: true,
          steps: [
            "Isoler l'oiseau à l'abri des courants d'air tout en gardant une bonne ventilation haute.",
            "Si plusieurs animaux tombent brutalement malades ou meurent : contacter immédiatement un vétérinaire / la DDPP (suspicion influenza aviaire, maladie à déclaration obligatoire).",
            "Corriger durablement l'aération sans courant d'air direct sur les perchoirs.",
          ],
        },
      },
    },
    ruminants: {
      label: "Ruminants (chèvres, brebis, vaches)",
      symptoms: {
        meteorisation: {
          label: "Flanc gauche brutalement gonflé et tendu comme un tambour après mise à l'herbe (luzerne/trèfle)",
          cause: "Météorisation spumeuse aiguë (blocage de l'éructation du rumen)",
          urgency: "URGENCE VÉTÉRINAIRE ABSOLUE (pronostic vital en < 1 h !)",
          warn: true,
          steps: [
            "APPELEZ LE VÉTÉRINAIRE IMMÉDIATEMENT et retirez l'animal de la pâture verte.",
            "Faites marcher doucement l'animal en légère montée (tête plus haute que l'arrière-train) pour aider le dégagement des gaz en attendant le vétérinaire (sonde œsophagienne / antimoussant).",
            "Prévention absolue : TOUJOURS distribuer du foin sec AVANT la sortie sur luzerne/trèfle jeune humide et opérer des transitions alimentaires lentes sur 10–15 jours.",
          ],
        },
        strongles: {
          label: "Amaigrissement, poil terne, diarrhée, muqueuse de l'œil pâle ou blanche (FAMACHA 4–5)",
          cause: "Forte infestation parasitaire interne (strongles gastro-intestinaux, Haemonchus contortus ou grande douve)",
          urgency: "Coproscopie + vermifugation ciblée vétérinaire",
          warn: true,
          steps: [
            "Réalisez une coproscopie (analyse des crottes chez le vétérinaire) pour identifier précisément le parasite (strongles, douve ou coccidies).",
            "Vermifugez uniquement sur prescription et dose exacte au poids (éviter le sous-dosage créant des résistances et éviter l'ivermectine en période active des bousiers si une alternative existe).",
            "Prévention : pâturage tournant dynamique avec temps de repos suffisant (40–60 jours) et hauteur d'herbe > 6–8 cm.",
          ],
        },
        pietin: {
          label: "Boiterie, onglons recourbés / trop longs, odeur fétide entre les doigts",
          cause: "Onglons négligés / piétin (infection bactérienne en sol boueux)",
          urgency: "Parage propre + avis vétérinaire si infection profonde",
          warn: false,
          steps: [
            "Parer délicatement la corne excédentaire avec une rénette / sécateur à onglons bien affûté, par fines tranches parallèles à la couronne jusqu'à retrouver un aplomb plat sans jamais faire saigner.",
            "Nettoyer et désinfecter l'espace interdigité ; isoler sur litière très sèche.",
            "Prévention : parage régulier tous les 2 à 3 mois et zones d'abreuvement drainées.",
          ],
        },
      },
    },
    abeilles: {
      label: "Abeilles (ruche)",
      symptoms: {
        varroa_ete: {
          label: "Fin d'été : > 3–5 varroas/jour sur lange graissé ou abeilles aux ailes déformées (DWV)",
          cause: "Infestation critique par Varroa destructor (vecteur de virus mortels)",
          urgency: "Traitement AMM bio immédiat après récolte",
          warn: true,
          steps: [
            "Dès le retrait des hausses (fin juillet – août), appliquer un traitement bio disposant d'une AMM (lanières/plaquettes à base de thymol ou d'acide formique en respectant strictement la plage de température indiquée sur la notice !).",
            "Règle absolue : ne jamais traiter avec des hausses à miel en place (risque de résidus).",
            "Recompter les chutes sur lange graissé après traitement et prévoir le contrôle hivernal.",
          ],
        },
        varroa_hiver: {
          label: "Hiver (novembre–décembre) : colonie en grappe et comptage résiduel de Varroa",
          cause: "Fenêtre clé pour le traitement d'hiver à l'acide oxalique",
          urgency: "Protocole ciblé strictement HORS COUVAIN",
          warn: false,
          steps: [
            "L'acide oxalique (dégouttement de sirop tiède ou sublimation avec masque FFP3 + lunettes) ne tue PAS les varroas protégés sous les opercules de couvain : il doit impérativement être appliqué en période HORS COUVAIN (ou après encagement de reine).",
            "Ne faire qu'une seule application en dégouttement par hiver (une répétition brûle/affaiblit les abeilles).",
            "Utiliser uniquement un médicament vétérinaire avec AMM apicole inscrit au registre d'élevage.",
          ],
        },
      },
    },
    lapins: {
      label: "Lapins",
      symptoms: {
        ballonnement: {
          label: "Lapereau prostré, ventre gonflé, diarrhée liquide, arrêt d'alimentation",
          cause: "Entéropathie / coccidiose digestive (excès d'herbe mouillée, pain ou changement brusque)",
          urgency: "Vétérinaire urgent (déshydratation mortelle rapide)",
          warn: true,
          steps: [
            "Mettre immédiatement au régime strict de foin sec de très bonne qualité + eau propre (zéro verdure fraîche, zéro pain, zéro fruit).",
            "Consulter rapidement un vétérinaire (anticoccidien / réhydratation).",
            "Prévention : foin sec à volonté 24 h/24, faner l'herbe fraîche 24 h avant distribution, hygiène stricte des clapiers.",
          ],
        },
        gale_oreilles: {
          label: "Croûtes épaisses jaunâtres à l'intérieur des oreilles, lapin qui se secoue la tête",
          cause: "Gale auriculaire (Psoroptes cuniculi)",
          urgency: "Soin vétérinaire ciblé (très contagieux entre lapins)",
          warn: false,
          steps: [
            "Ne jamais arracher les croûtes sèches à la pince (extrêmement douloureux et hémorragique).",
            "Isoler le sujet, traiter sur conseil vétérinaire (antiparasitaire adapté — attention : certains produits chiens/chats comme le fipronil sont MORTELS chez le lapin !).",
            "Désinfecter entièrement le clapier et les mangeoires.",
          ],
        },
      },
    },
  };

  const state = {
    species: "volailles",
    symptom: "poux_rouges",
  };

  let done = isExerciseCompletedLocal("atelier-sante-animale");
  let interactions = 0;

  function renderSymptomsOptions() {
    const symSel = host.querySelector('[data-s="symptom"]');
    if (!symSel) return;
    const syms = CASES[state.species].symptoms;
    if (!syms[state.symptom]) {
      state.symptom = Object.keys(syms)[0];
    }
    symSel.innerHTML = Object.entries(syms)
      .map(([k, v]) => `<option value="${k}" ${state.symptom === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
      .join("");
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Guide de triage terrain";
    }
    renderSymptomsOptions();
    const item = CASES[state.species].symptoms[state.symptom];
    const out = host.querySelector("[data-output]");
    if (out && item) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Piste principale</span>
            <strong class="calc-kpi-val" style="font-size:1.02rem;">${escapeHtml(item.cause)}</strong>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Niveau d'urgence</span>
            <strong class="calc-kpi-val" style="font-size:1.02rem;">${escapeHtml(item.urgency)}</strong>
          </div>
        </div>
        <div class="lab-diagnosis ${item.warn ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ol style="margin:0;padding-left:1.25rem;">
            ${item.steps.map((s) => `<li style="margin-bottom:0.35rem;">${escapeHtml(s)}</li>`).join("")}
          </ol>
        </div>
      `;
    }
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-sante-animale", { species: state.species, symptom: state.symptom });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Prévention &amp; triage sanitaire • Chapitre 23.1</p>
        <h3>Guide interactif de triage : basse-cour, ruminants, lapins &amp; lutte anti-Varroa</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Espèce concernée</span>
        <select class="season-select" data-s="species">
          ${Object.entries(CASES).map(([k, v]) => `<option value="${k}" ${state.species === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
        </select>
      </label>
      <label class="lab-field">
        <span>Signe observé sur le terrain</span>
        <select class="season-select" data-s="symptom"></select>
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      if (sel.dataset.s === "species") {
        state.symptom = Object.keys(CASES[state.species].symptoms)[0];
      }
      markInteracted();
      update();
    });
  });

  update();
}
