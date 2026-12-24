import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const CASES = [
  {
    id: "sarcloir-emousse",
    title: "Outil 1 — Le sarcloir oscillant glisse sans couper les herbes",
    scene:
      "Après un mois d'usage en sol gravillonneux, le bord de la lame est arrondi et demande beaucoup d'effort pour couper les jeunes pousses.",
    options: [
      {
        label: "Limer le biseau à 25–30° à la lime plate (en poussant dans un seul sens)",
        ok: true,
        feedback:
          "Impeccable ! Quelques passes en poussant redonnent un tranchant franc qui résiste bien aux petits graviers sans détremper l'acier.",
      },
      {
        label: "Passer la lame à la meuleuse électrique jusqu'à ce qu'elle bleuisse",
        ok: false,
        feedback:
          "À éviter ! Si l'acier bleuit, il perd sa trempe, devient mou et s'émousse presque instantanément.",
      },
      {
        label: "Limer un angle ultra-fin de 10° comme un rasoir",
        ok: false,
        feedback:
          "Trop fin pour un outil de terre : le premier gravier va ébrécher et tordre le fil !",
      },
    ],
  },
  {
    id: "manche-gris",
    title: "Outil 2 — Manche en frêne rêche et gris avec petites échardes",
    scene:
      "Votre grelinette a passé l'été au soleil : le bois du manche est devenu terne, sec et commence à accrocher la paume.",
    options: [
      {
        label: "Poncer finement puis frotter au chiffon avec de l'huile de lin",
        ok: true,
        feedback:
          "Exact ! Le ponçage ôte les échardes et l'huile de lin nourrit les fibres du frêne sans créer de vernis glissant.",
      },
      {
        label: "Appliquer deux couches épaisses de vernis marin brillant",
        ok: false,
        feedback:
          "Le vernis s'écaille au soleil et rend le manche glissant avec la transpiration — garanti pour attraper des ampoules !",
      },
      {
        label: "Laisser tremper les manches dans un seau d'eau toute la nuit",
        ok: false,
        feedback:
          "L'eau fait gonfler puis fendre les fibres du bois au séchage. Le bois aime l'huile, jamais le trempage !",
      },
    ],
  },
  {
    id: "transplantoir-boue",
    title: "Outil 3 — Fin de séance : transplantoir et plantoir pleins de terre humide",
    scene:
      "Il est 19 h, vous rangez vos outils dans la cabane après avoir repiqué vos laitues sur une terre fraîche.",
    options: [
      {
        label: "Brosser la terre puis plonger 2–3 fois dans le seau de sable huilé",
        ok: true,
        feedback:
          "Le réflexe en 20 secondes ! Le sable polit l'acier et l'huile dépose un film protecteur qui bloque eau et rouille.",
      },
      {
        label: "Les ranger tels quels dans l'abri : la terre sèche tombera toute seule demain",
        ok: false,
        feedback:
          "La boue humide garde l'eau plaquée contre l'acier et déclenche la rouille dès la première nuit !",
      },
      {
        label: "Les laisser plantés dans la planche dehors jusqu'au week-end prochain",
        ok: false,
        feedback:
          "Rosée, pluie et soleil abîment à la fois l'acier (rouille) et le bois du manche (fissures).",
      },
    ],
  },
  {
    id: "secateur-mildiou",
    title: "Outil 4 — Sécateur utilisé sur des feuilles de tomates tachées de mildiou",
    scene:
      "Vous venez de couper trois feuilles basses suspectes sur un pied de tomate et vous passez au plant voisin parfaitement sain.",
    options: [
      {
        label: "Essuyer les lames avec un chiffon imbibé d'alcool à 70° avant de continuer",
        ok: true,
        feedback:
          "Bravo ! Désinfecter la lame entre plants malades et sains évite de transporter directement les spores de champignons.",
      },
      {
        label: "Essuyer simplement la lame sur son pantalon",
        ok: false,
        feedback:
          "Les spores microscopiques de mildiou restent sur la lame et s'inoculent dans la plaie fraîche du plant suivant !",
      },
      {
        label: "Tremper le sécateur dans de la terre humide",
        ok: false,
        feedback:
          "La terre contient elle-même des spores et abîme le pivot du sécateur : utilisez toujours de l'alcool à 70°.",
      },
    ],
  },
  {
    id: "chiffon-lin",
    title: "Outil 5 — Chiffon bien imbibé d'huile de lin après entretien des manches",
    scene:
      "Vous venez de huiler tous vos manches en frêne : que faites-vous du chiffon en coton saturé d'huile de lin ?",
    options: [
      {
        label: "L'étendre bien à plat dehors ou le tremper dans de l'eau savonneuse",
        ok: true,
        feedback:
          "Réflexe sécurité parfait ! L'huile de lin s'oxyde en chauffant : étendu à plat ou mouillé, la chaleur se dissipe sans aucun danger.",
      },
      {
        label: "Le rouler en boule serrée au fond d'une poubelle fermée dans l'abri en bois",
        ok: false,
        feedback:
          "Danger d'auto-échauffement ! Un chiffon d'huile de lin mis en boule peut chauffer en séchant. Étendez-le toujours à plat dehors !",
      },
      {
        label: "Le jeter au tas de compost potager",
        ok: false,
        feedback:
          "Un chiffon imbibé d'huile de lin ne va pas au compost : rincez-le à l'eau savonneuse et faites-le sécher à plat dehors.",
      },
    ],
  },
];

function mountEntretienWidget() {
  const host = document.querySelector('[data-widget="atelier-entretien"]');
  if (!host) return;

  let current = 0;
  let answers = new Map();
  let done = isExerciseCompletedLocal("atelier-entretien");

  function render() {
    const c = CASES[current];
    const picked = answers.get(c.id);
    let score = 0;
    for (const item of CASES) {
      const idx = answers.get(item.id);
      if (idx !== undefined && item.options[idx].ok) score += 1;
    }

    if (answers.size === CASES.length && score >= 4 && !done) {
      done = true;
      recordExerciseComplete("atelier-entretien", { score, total: CASES.length });
    }

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier pratique • Soin des outils manuels</p>
          <h3>Quel est le bon geste d'atelier ?</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" id="entretien-badge">
          ${done ? "✓ Atelier validé" : `${score} / ${CASES.length} justes`}
        </span>
      </div>

      <div class="case-tabs" role="tablist" aria-label="Situations d'entretien">
        ${CASES.map((item, idx) => {
          const ans = answers.get(item.id);
          const cls = ans === undefined ? "" : item.options[ans].ok ? "is-solved" : "is-wrong";
          return `
            <button type="button" class="case-tab ${idx === current ? "is-active" : ""} ${cls}" data-case="${idx}">
              Outil ${idx + 1}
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
              if (picked !== undefined) {
                if (idx === picked) stateCls = opt.ok ? "is-correct" : "is-wrong";
                else if (opt.ok) stateCls = "is-reveal";
              }
              return `
                <button type="button" class="aux-opt-btn ${stateCls}" data-opt="${idx}" ${
                  picked !== undefined ? "disabled" : ""
                }>
                  ${escapeHtml(opt.label)}
                </button>`;
            })
            .join("")}
        </div>

        ${
          picked !== undefined
            ? `<div class="lab-diagnosis ${c.options[picked].ok ? "is-ok" : "is-warn"}">
                 <p>${escapeHtml(c.options[picked].feedback)}</p>
               </div>`
            : ""
        }
      </div>

      <div class="lab-actions-row">
        ${
          current < CASES.length - 1
            ? `<button type="button" class="btn btn-primary" id="ent-next">Outil suivant →</button>`
            : `<button type="button" class="btn btn-secondary" id="ent-reset">Recommencer les 5 diagnostics</button>`
        }
        ${
          answers.size === CASES.length
            ? `<span class="aux-score-note">${
                score >= 4
                  ? `Bravo : ${score} / ${CASES.length} — vos outils vous remercient !`
                  : `Score : ${score} / ${CASES.length} — visez au moins 4 / 5 pour valider l'atelier.`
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

    host.querySelector("#ent-next")?.addEventListener("click", () => {
      current = Math.min(CASES.length - 1, current + 1);
      render();
    });

    host.querySelector("#ent-reset")?.addEventListener("click", () => {
      answers = new Map();
      current = 0;
      render();
    });
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountEntretienWidget);
