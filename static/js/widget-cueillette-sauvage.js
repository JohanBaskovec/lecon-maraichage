import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-cueillette-sauvage"]');

if (host) {
  const CASES = [
    {
      id: "cueil-1",
      title: "Tapis de feuilles vertes en sous-bois humide au printemps",
      scene:
        "Vous cueillez de l'ail des ours depuis 10 minutes. Vos doigts sentent déjà très fort l'ail. Vous repérez une touffe voisine aux feuilles légèrement plus épaisses, dressées par paires engainantes sans pétiole fin.",
      options: [
        {
          label: "STOP ! Ne pas cueillir : une paire de feuilles coriaces engainantes sans pétiole fin évoque le muguet (ou le colchique en cornet) ; l'odeur d'ail sur vos mains peut vous tromper gravement.",
          ok: true,
          feedback:
            "Réflexe vital ! L'ail des ours a toujours un pétiole fin individuel par feuille et une face inférieure mate. Il faut cueillir feuille par feuille et se rincer/essuyer les doigts avant de sentir une nouvelle plante.",
        },
        {
          label: "Cueillir toute la poignée d'un coup puisque tout sent l'ail quand je la froisse entre mes doigts.",
          ok: false,
          feedback:
            "Piège mortel n° 1 des centres antipoison ! Le muguet (hétérosides cardiotoniques) et le colchique d'automne (colchicine mortelle) poussent souvent mêlés à l'ail des ours, et des mains déjà imprégnées d'odeur d'ail masquent l'absence d'odeur du sosie.",
        },
      ],
    },
    {
      id: "cueil-2",
      title: "Grande ombellifère à fleurs blanches en bord de fossé",
      scene:
        "Vous cherchez de la carotte sauvage ou du cerfeuil des bois. Vous tombez sur une grande Apiacée de 1,5 m à feuilles très découpées, tige lisse (glabre) tachée de pourpre vers la base et odeur désagréable évoquant l'urine de souris.",
      options: [
        {
          label: "Ne surtout pas toucher ni cueillir : ces critères correspondent à la grande ciguë (Conium maculatum), plante mortelle riche en coniine — on ne cueille aucune Apiacée sans maîtrise botanique complète.",
          ok: true,
          feedback:
            "Parfait ! Tige glabre maculée de pourpre + odeur d'urine de souris = grande ciguë mortelle. De même, en bord de ruisseau/fossé humide, méfiez-vous de l'œnanthe safranée (œnanthotoxine foudroyante).",
        },
        {
          label: "Goûter un tout petit morceau de tige pour vérifier si ça a un goût de carotte ou de persil.",
          ok: false,
          feedback:
            "Extrêmement dangereux ! On ne goûte JAMAIS une plante douteuse, encore moins dans la famille des Apiacées où quelques grammes de grande ciguë ou d'œnanthe safranée peuvent être mortels.",
        },
      ],
    },
    {
      id: "cueil-3",
      title: "Baies noires en corymbes à la fin de l'été",
      scene:
        "En bord de chemin, vous voyez une plante d'1,20 m à tige entièrement verte et herbacée portant des grappes de baies noires dressées vers le ciel. Plus loin, un vrai arbuste ligneux à écorce liégeuse et moelle blanche porte des grappes de baies noires pendantes.",
      options: [
        {
          label: "Écarter la plante herbacée à baies dressées (sureau yèble, toxique) et récolter uniquement les baies mûres pendantes de l'arbuste ligneux (sureau noir), puis les CUIRE impérativement avant consommation.",
          ok: true,
          feedback:
            "Double sans-faute ! Le sureau yèble (Sambucus ebulus, herbacé, baies dressées) est toxique. Quant au sureau noir (Sambucus nigra, arbuste ligneux à moelle blanche, baies pendantes), ses baies crues contiennent de la sambunigrine (cyanogène) : la cuisson les rend délicieuses et sûres !",
        },
        {
          label: "Cueillir les deux et les manger crues directement sur place pour faire le plein de vitamines.",
          ok: false,
          feedback:
            "Double erreur : le sureau yèble est toxique, et même les baies de sureau noir provoquent nausées et vomissements si elles sont consommées crues (sambunigrine détruite uniquement à la cuisson).",
        },
      ],
    },
    {
      id: "cueil-4",
      title: "Rosette de grandes feuilles au bord d'une clairière (avant floraison)",
      scene:
        "Vous voulez ramasser de la consoude pour un baume externe ou de la bourrache pour le jardin. Vous trouvez une rosette de feuilles ovales, molles, très veloutées/cotonneuses au toucher (non râpeuses), à nervures finement gaufrées (réticulées) en dessous.",
      options: [
        {
          label: "Ne pas cueillir : des feuilles molles veloutées à nervures réticulées non décurrentes évoquent la digitale pourpre (Digitalis purpurea), plante mortelle contenant de la digitaline.",
          ok: true,
          feedback:
            "Excellente vigilance ! Consoude et bourrache ont un toucher râpeux/hérissé (poils raides) et des feuilles décurrentes sur la tige pour la consoude. En cas de doute hors floraison, on s'abstient toujours face au risque de digitale !",
        },
        {
          label: "Cueillir les feuilles pour faire une infusion digestive : si elles sont douces au toucher, c'est forcément une jeune consoude.",
          ok: false,
          feedback:
            "Danger mortel ! Non seulement cette rosette correspond à la digitale pourpre (arrêt cardiaque), mais en plus la consoude elle-même est strictement interdite en usage interne (alcaloïdes pyrrolizidiniques hépatotoxiques).",
        },
      ],
    },
    {
      id: "cueil-5",
      title: "Mûres basses en Franche-Comté et cresson dans un ruisseau pâturé",
      scene:
        "Lors d'une balade dans l'Est de la France, vous trouvez des mûres poussant à 30 cm du sol et une belle touffe de cresson sauvage dans un ruisseau traversant un pré à moutons.",
      options: [
        {
          label: "Cuire à plus de 60–70 °C les mûres basses (en gelée/coulis) et le cresson sauvage (en soupe) afin de détruire respectivement les œufs d'échinococcose alvéolaire et les larves de douve du foie.",
          ok: true,
          feedback:
            "Protocole sanitaire 100 % validé ! La cuisson > 60–70 °C détruit à la fois les œufs d'Echinococcus multilocularis (que le lavage et la congélation à −18 °C ne neutralisent pas !) et les métacercaires de la douve du foie (Fasciola hepatica).",
        },
        {
          label: "Bien rincer le cresson au vinaigre pour le manger cru en salade et congeler les mûres 48 h à −18 °C pour tuer tous les parasites.",
          ok: false,
          feedback:
            "Idées reçues dangereuses ! Le vinaigre ne détache ni ne tue les métacercaires de la douve sur le cresson sauvage, et les œufs d'échinococcose résistent parfaitement à −18 °C (il faut −80 °C ou une cuisson > 60–70 °C).",
        },
      ],
    },
    {
      id: "cueil-6",
      title: "Préparer une farine douce de glands de chêne pour des galettes",
      scene:
        "Vous avez récolté 2 kg de glands sains, triés par flottaison et décortiqués. Vous souhaitez éliminer les tanins hydrosolubles tout en gardant un amidon liant pour la cuisine.",
      options: [
        {
          label: "Broyer finement les amandes, lessiver à l'eau froide renouvelée 2 fois par jour pendant 3 à 7 jours jusqu'à disparition TOTALE de l'amertume au goût, puis sécher rapidement sous 60 °C.",
          ok: true,
          feedback:
            "Technique irréprochable ! Le lessivage à l'eau froide extrait les tanins sans gélatiniser l'amidon, offrant une farine douce et liante (si l'on préfère la méthode rapide à l'eau bouillante, il faut changer d'eau bouillante sans jamais alterner chaud et froid).",
        },
        {
          label: "Sécher directement les glands crus au four puis les moudre tels quels : la cuisson de la galette suffira à faire disparaître les tanins.",
          ok: false,
          feedback:
            "Non ! La chaleur sèche ne détruit pas les tanins hydrosolubles des glands : la farine serait immangeable d'astringence et irritante/toxique pour le système digestif et les reins. Le lessivage à l'eau jusqu'à absence totale d'amertume est obligatoire.",
        },
      ],
    },
  ];

  const MIN_PASS = 5;
  let current = 0;
  let answers = new Map();
  let orderMap = new Map();
  let done = isExerciseCompletedLocal("atelier-cueillette-sauvage");

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildOrder() {
    orderMap = new Map();
    for (const c of CASES) {
      orderMap.set(c.id, shuffle(c.options));
    }
  }

  buildOrder();

  function render(focusSelector = null) {
    const c = CASES[current];
    const opts = orderMap.get(c.id) || c.options;
    const picked = answers.get(c.id);

    let score = 0;
    for (const item of CASES) {
      const idx = answers.get(item.id);
      const itemOpts = orderMap.get(item.id) || item.options;
      if (idx !== undefined && itemOpts[idx]?.ok) score += 1;
    }

    if (answers.size === CASES.length && score >= MIN_PASS && !done) {
      done = true;
      recordExerciseComplete("atelier-cueillette-sauvage", { score, total: CASES.length });
    }

    const panelId = "atelier-cueillette-sauvage-panel";
    const activeTabId = `atelier-cueillette-sauvage-tab-${current}`;

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier anti-confusion • Chapitre 29.1</p>
          <h3>Identifier les sosies toxiques et appliquer le protocole de sécurité terrain</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Brevet cueilleur validé" : `${score} / ${CASES.length} justes`}
        </span>
      </div>

      <div class="case-tabs" role="tablist" aria-label="Choisir une situation de cueillette">
        ${CASES.map((item, idx) => {
          const ans = answers.get(item.id);
          const itemOpts = orderMap.get(item.id) || item.options;
          const cls = ans === undefined ? "" : itemOpts[ans]?.ok ? "is-solved" : "is-wrong";
          const selected = idx === current;
          return `
            <button
              type="button"
              id="atelier-cueillette-sauvage-tab-${idx}"
              role="tab"
              aria-selected="${selected ? "true" : "false"}"
              aria-controls="${panelId}"
              tabindex="${selected ? "0" : "-1"}"
              class="case-tab ${selected ? "is-active" : ""} ${cls}"
              data-case="${idx}"
            >
              Cas ${idx + 1}
            </button>`;
        }).join("")}
      </div>

      <div class="aux-card" id="${panelId}" role="tabpanel" aria-labelledby="${activeTabId}">
        <h4>${escapeHtml(c.title)}</h4>
        <p class="aux-scene">${escapeHtml(c.scene)}</p>

        <div class="aux-options">
          ${opts
            .map((opt, idx) => {
              let stateCls = "";
              if (picked !== undefined) {
                if (idx === picked) stateCls = opt.ok ? "is-correct" : "is-wrong";
                else if (opt.ok) stateCls = "is-reveal";
              }
              return `
                <button type="button" class="aux-opt-btn ${stateCls}" data-opt="${idx}" ${picked !== undefined ? "disabled" : ""}>
                  ${escapeHtml(opt.label)}
                </button>`;
            })
            .join("")}
        </div>

        <div aria-live="polite">
          ${
            picked !== undefined
              ? `<div class="lab-diagnosis ${opts[picked]?.ok ? "is-ok" : "is-warn"}">
                   <p>${escapeHtml(opts[picked]?.feedback || "")}</p>
                 </div>`
              : ""
          }
        </div>
      </div>

      <div class="lab-actions-row">
        ${
          current < CASES.length - 1
            ? `<button type="button" class="btn btn-primary" data-action="next">Situation suivante →</button>`
            : ""
        }
        ${
          answers.size === CASES.length || current === CASES.length - 1
            ? `<button type="button" class="btn btn-secondary" data-action="reset">Recommencer les 6 cas</button>`
            : ""
        }
        ${
          answers.size === CASES.length
            ? `<span class="aux-score-note" aria-live="polite">${escapeHtml(
                score >= MIN_PASS
                  ? `${score}/${CASES.length} : vous appliquez avec rigueur les 3 critères botaniques, les règles anti-parasites et le lessivage des glands !`
                  : `${score}/${CASES.length} — visez au moins ${MIN_PASS}/${CASES.length} en révisant les 4 sosies mortels et la cuisson anti-échinococcose.`
              )}</span>`
            : ""
        }
      </div>
    `;

    host.querySelectorAll('[role="tab"]').forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        current = idx;
        render(`#atelier-cueillette-sauvage-tab-${idx}`);
      });
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const dir = e.key === "ArrowRight" ? 1 : -1;
          current = (idx + dir + CASES.length) % CASES.length;
          render(`#atelier-cueillette-sauvage-tab-${current}`);
        }
      });
    });

    host.querySelectorAll("[data-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (answers.has(c.id)) return;
        answers.set(c.id, Number(btn.dataset.opt));
        const nextFocus = current < CASES.length - 1 ? '[data-action="next"]' : '[data-action="reset"]';
        render(nextFocus);
      });
    });

    host.querySelector('[data-action="next"]')?.addEventListener("click", () => {
      current = Math.min(CASES.length - 1, current + 1);
      render(`#atelier-cueillette-sauvage-tab-${current}`);
    });

    host.querySelector('[data-action="reset"]')?.addEventListener("click", () => {
      answers = new Map();
      current = 0;
      buildOrder();
      render("#atelier-cueillette-sauvage-tab-0");
    });

    if (focusSelector) {
      const target = host.querySelector(focusSelector);
      if (target && !target.disabled) target.focus({ preventScroll: true });
    }
  }

  render();
}
