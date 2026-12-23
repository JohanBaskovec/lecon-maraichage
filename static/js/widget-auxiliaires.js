import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const CASES = [
  {
    id: "larve-coccinelle",
    title: "Cas 1 — Un « petit crocodile » noir et orange sur les fèves",
    scene:
      "Sur une tige garnie de pucerons noirs, vous repérez un insecte allongé sans ailes, gris-ardoise avec des taches orange, très actif.",
    options: [
      {
        label: "Auxiliaire précieux : je le protège !",
        ok: true,
        feedback:
          "Exact ! C'est une larve de coccinelle. Elle ne ressemble pas du tout à l'adulte mais avale jusqu'à 100 pucerons par jour.",
      },
      {
        label: "Ravageur : je l'écrase avant qu'il ne mange la fève",
        ok: false,
        feedback:
          "Erreur très classique ! Cette larve gris-orange est votre meilleure alliée : c'est la larve de la coccinelle qui nettoie vos pucerons.",
      },
      {
        label: "Champignon : je coupe toute la plante",
        ok: false,
        feedback:
          "Non, c'est un insecte auxiliaire très précieux : la larve de coccinelle ! Laissez-la faire son travail.",
      },
    ],
  },
  {
    id: "syrphe",
    title: "Cas 2 — Une petite mouche rayée jaune et noir en vol stationnaire",
    scene:
      "Au-dessus de vos fleurs de phacélie et de fenouil, un petit insecte rayé comme une guêpe reste immobile en l'air puis file d'un coup sec.",
    options: [
      {
        label: "Guêpe dangereuse : je détruis les fleurs autour",
        ok: false,
        feedback:
          "Ce n'est pas une guêpe ! Le syrphe ceinturé est une mouche totalement inoffensive (sans dard) qui imite la guêpe pour dissuader les oiseaux.",
      },
      {
        label: "Auxiliaire (syrphe) : je laisse les fleurs pour le nourrir !",
        ok: true,
        feedback:
          "Bravo ! Le syrphe adulte se nourrit de pollen et de nectar, puis pond directement au cœur des colonies de pucerons : chaque larve en dévore plusieurs centaines.",
      },
      {
        label: "Mouche de la carotte : je pose un insecticide",
        ok: false,
        feedback:
          "Non ! Le vol stationnaire en hélicoptère est la signature du syrphe ceinturé, un grand ami du maraîcher bio.",
      },
    ],
  },
  {
    id: "altise",
    title: "Cas 3 — Des feuilles de radis en passoire par temps sec",
    scene:
      "En mai, il fait chaud et sec : vos jeunes radis ont les feuilles criblées de minuscules trous ronds et de tout petits points noirs sautent quand vous approchez la main.",
    options: [
      {
        label: "Altises : je garde le sol frais/humide et je pose un filet fin",
        ok: true,
        feedback:
          "Parfait ! Les altises adorent la sécheresse et détestent l'humidité. Des arrosages fins et un filet anti-insectes stoppent immédiatement les dégâts.",
      },
      {
        label: "Auxiliaires : je laisse la terre sécher au soleil",
        ok: false,
        feedback:
          "Ce sont des altises (petits coléoptères sauteurs). Laisser la terre sèche aggrave encore leurs attaques sur les radis, navets et roquettes !",
      },
      {
        label: "Limaces : je mets de la cendre sur les feuilles",
        ok: false,
        feedback:
          "Les limaces font de gros trous irréguliers la nuit avec des traces de bave, pas de minuscules trous ronds en plein soleil. Ici ce sont des altises !",
      },
    ],
  },
  {
    id: "carabe",
    title: "Cas 4 — Un gros scarabée vert métallisé sous le paillis",
    scene:
      "En soulevant une planche en bois au bord de votre potager, un beau coléoptère rapide de 2,5 cm aux reflets vert doré détale sous le paillis.",
    options: [
      {
        label: "Ravageur souterrain : je retourne la planche à la bêche",
        ok: false,
        feedback:
          "Surtout pas ! Le carabe doré est un prédateur nocturne précieux qui mange limaces et larves d'insectes nuisibles.",
      },
      {
        label: "Auxiliaire (carabe doré) : je repose son abri intact !",
        ok: true,
        feedback:
          "Exact ! Le carabe doré patrouille vos planches chaque nuit et régule naturellement les limaces. Il a besoin de paillis et d'abris tranquilles.",
      },
      {
        label: "Doryphore : je le retire tout de suite",
        ok: false,
        feedback:
          "Le doryphore est rond et rayé jaune et noir sur les pommes de terre. Un coureur élancé vert doré au sol est un carabe auxiliaire !",
      },
    ],
  },
  {
    id: "pieride",
    title: "Cas 5 — Un papillon blanc se pose sous vos jeunes choux",
    scene:
      "Un papillon blanc à pointes d'ailes noires inspecte vos jeunes choux tout juste repiqués et commence à déposer des petits amas d'œufs jaunes sous les feuilles.",
    options: [
      {
        label: "Piéride du chou : je retire les pontes et pose un filet sur arceaux",
        ok: true,
        feedback:
          "Impeccable ! Un filet anti-insectes bien lesté sur arceaux protège les choux à 100 % sans aucun traitement, tout en laissant passer pluie et lumière.",
      },
      {
        label: "Pollinisateur indispensable du chou : je le laisse pondre",
        ok: false,
        feedback:
          "Les choux n'ont pas besoin de pollinisation pour former leur pomme ! Ce papillon est la piéride du chou, dont les chenilles peuvent dévorer toute la planche en une semaine.",
      },
      {
        label: "J'arrose les feuilles de chou chaque soir pour le chasser",
        ok: false,
        feedback:
          "L'arrosage n'empêche pas la piéride de pondre (et favorise les maladies). La barrière mécanique du filet anti-insectes est la solution royale.",
      },
    ],
  },
  {
    id: "limace",
    title: "Cas 6 — Jeunes laitues rasées en une nuit avec traces brillantes",
    scene:
      "Au lendemain d'un arrosage copieux fait à 21 h, trois jeunes laitues ont disparu pendant la nuit et vous voyez des traînées argentées sur la terre.",
    options: [
      {
        label: "Limaces : j'arrose désormais le matin et je pose une planche-piège",
        ok: true,
        feedback:
          "Bien joué ! Arroser le matin laisse la surface plus sèche le soir (les limaces glissent moins bien), et la planche-piège permet de les ramasser en 30 secondes au réveil.",
      },
      {
        label: "Pucerons : je pulvérise du savon noir sur le sol",
        ok: false,
        feedback:
          "Les pucerons piquent la sève sans couper les feuilles nettes ni laisser de mucus brillant : c'est bien la signature des limaces.",
      },
      {
        label: "Oiseaux : je mets un épouvantail",
        ok: false,
        feedback:
          "Les traînées de bave argentée signent les limaces nocturnes. Arroser le matin et favoriser carabes/hérissons change tout !",
      },
    ],
  },
];

function mountAuxiliairesWidget() {
  const host = document.querySelector('[data-widget="ami-ou-ravageur"]');
  if (!host) return;

  let current = 0;
  let answers = new Map();
  let done = isExerciseCompletedLocal("ami-ou-ravageur");

  function render() {
    const c = CASES[current];
    const pickedIdx = answers.get(c.id);
    const totalAnswered = answers.size;
    let correctCount = 0;
    for (const item of CASES) {
      const idx = answers.get(item.id);
      if (idx !== undefined && item.options[idx].ok) correctCount += 1;
    }

    if (totalAnswered === CASES.length && correctCount >= 5 && !done) {
      done = true;
      recordExerciseComplete("ami-ou-ravageur", { score: correctCount, total: CASES.length });
    }

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier diagnostic • Écologie du potager</p>
          <h3>Allié précieux ou ravageur à réguler ?</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" id="aux-badge">
          ${done ? "✓ Diagnostic validé" : `${correctCount} / ${CASES.length} justes`}
        </span>
      </div>

      <div class="case-tabs" role="tablist" aria-label="Cas d'observation">
        ${CASES.map((item, idx) => {
          const ans = answers.get(item.id);
          const cls =
            ans === undefined ? "" : item.options[ans].ok ? "is-solved" : "is-wrong";
          return `
            <button type="button" class="case-tab ${idx === current ? "is-active" : ""} ${cls}" data-case="${idx}">
              Cas ${idx + 1}
            </button>`;
        }).join("")}
      </div>

      <div class="aux-card">
        <h4>${escapeHtml(c.title)}</h4>
        <p class="aux-scene">${escapeHtml(c.scene)}</p>

        <div class="aux-options">
          ${c.options
            .map((opt, idx) => {
              let stateCls = "";
              if (pickedIdx !== undefined) {
                if (idx === pickedIdx) stateCls = opt.ok ? "is-correct" : "is-wrong";
                else if (opt.ok) stateCls = "is-reveal";
              }
              return `
                <button type="button" class="aux-opt-btn ${stateCls}" data-opt="${idx}" ${
                  pickedIdx !== undefined ? "disabled" : ""
                }>
                  ${escapeHtml(opt.label)}
                </button>`;
            })
            .join("")}
        </div>

        ${
          pickedIdx !== undefined
            ? `<div class="lab-diagnosis ${c.options[pickedIdx].ok ? "is-ok" : "is-warn"}">
                 <p>${escapeHtml(c.options[pickedIdx].feedback)}</p>
               </div>`
            : ""
        }
      </div>

      <div class="lab-actions-row">
        ${
          current < CASES.length - 1
            ? `<button type="button" class="btn btn-primary" id="aux-next">Cas suivant →</button>`
            : `<button type="button" class="btn btn-secondary" id="aux-reset">Recommencer les 6 cas</button>`
        }
        ${
          totalAnswered === CASES.length
            ? `<span class="aux-score-note">${
                correctCount >= 5
                  ? `Excellent œil de naturaliste : ${correctCount} / ${CASES.length} !`
                  : `Score : ${correctCount} / ${CASES.length} — visez au moins 5 / 6 pour valider l'atelier !`
              }</span>`
            : ""
        }
      </div>
    `;

    host.querySelectorAll("[data-case]").forEach((btn) => {
      btn.addEventListener("click", () => {
        current = Number(btn.dataset.case);
        render();
      });
    });

    host.querySelectorAll("[data-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (answers.has(c.id)) return;
        answers.set(c.id, Number(btn.dataset.opt));
        render();
      });
    });

    host.querySelector("#aux-next")?.addEventListener("click", () => {
      current = Math.min(CASES.length - 1, current + 1);
      render();
    });

    host.querySelector("#aux-reset")?.addEventListener("click", () => {
      answers = new Map();
      current = 0;
      render();
    });
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountAuxiliairesWidget);
