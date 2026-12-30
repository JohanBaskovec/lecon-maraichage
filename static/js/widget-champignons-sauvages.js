import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-champignons-sauvages"]');

if (host) {
  const CASES = [
    {
      id: "myco-1",
      title: "Bouquet de champignons orangés brillants sur une vieille souche",
      scene:
        "En octobre, vous repérez une magnifique touffe de champignons jaune-orangé vif poussant directement sur une souche de chêne. En retournant un chapeau, vous observez de fines lames serrées et tranchantes qui descendent sur le pied.",
      options: [
        {
          label: "STOP ! Ne pas cueillir : la vraie girolle pousse au sol et porte des PLIS épais fourchus, jamais de vraies lames fines en touffe sur bois — c'est le clitocybe de l'olivier (Omphalotus olearius), toxique sévère !",
          ok: true,
          feedback:
            "Réflexe anatomique parfait ! Le duo « pousse en touffe sur bois + vraies lames fines serrées » élimine immédiatement la girolle (Cantharellus cibarius, au sol, plis épais fourchus décurrents, parfum d'abricot).",
        },
        {
          label: "Les ramasser comme de grosses girolles : après tout, une application photo sur mon téléphone indique 92 % de ressemblance avec une chanterelle.",
          ok: false,
          feedback:
            "Double piège ! Le clitocybe de l'olivier provoque de violentes gastro-entérites sévères, et les applications photo smartphone font chaque automne de graves erreurs d'identification (à ne JAMAIS utiliser pour décider de manger un champignon).",
        },
      ],
    },
    {
      id: "myco-2",
      title: "Champignon blanc-verdâtre en sous-bois de chênes",
      scene:
        "Un ami vous tend un grand champignon au chapeau vert-olive pâle, à lames blanches et anneau en jupe. Il a coupé le pied proprement au couteau à 3 cm au-dessus de la mousse et affirme : « Regarde, les limaces l'ont grignoté et il sent bon, c'est forcément comestible ! »",
      options: [
        {
          label: "Jeter immédiatement et rejeter l'argument : lames blanches + anneau + chapeau vert-olive évoquent l'amanite phalloïde MORTELLE ! En coupant le pied, il a laissé la volve en sac dans la mousse, et les limaces mangent les amanites mortelles !",
          ok: true,
          feedback:
            "Vital ! On cueille TOUJOURS un champignon ENTIER avec sa base intacte pour dépister une volve cachée dans la mousse. Les limaces sont insensibles aux amatoxines, et l'amanite phalloïde a une odeur et un goût doux trompeurs !",
        },
        {
          label: "Le faire bouillir 20 minutes avec une cuillère en argent : si la cuillère reste brillante, les toxines éventuelles seront détruites.",
          ok: false,
          feedback:
            "Deux mythes mortels ! La cuillère en argent ne réagit absolument pas aux amatoxines, et la cuisson (même prolongée !) ne détruit JAMAIS les poisons de l'amanite phalloïde (> 90 % des décès en Europe).",
        },
      ],
    },
    {
      id: "myco-3",
      title: "Petites boules blanches rondes dans l'herbe en lisière",
      scene:
        "Vous récoltez de jeunes vesses-de-loup perlées blanches. En appliquant la règle de coupe verticale, la cinquième boule révèle à l'intérieur non pas une chair uniforme blanche, mais le dessin miniature d'un petit chapeau et d'un pied enveloppés dans une coque blanche.",
      options: [
        {
          label: "REJETER IMMÉDIATEMENT et isoler : une silhouette de chapeau/pied dans un œuf blanc est une jeune amanite en œuf (possiblement phalloïde ou vireuse, MORTELLE !). Seule une chair 100 % blanche uniforme est une jeune vesse-de-loup sûre.",
          ok: true,
          feedback:
            "C'est exactement pourquoi la coupe verticale de CHAQUE vesse-de-loup est obligatoire ! Elle écarte à la fois les jeunes amanites mortelles en œuf et les sclérodermes toxiques à cœur violet-noir.",
        },
        {
          label: "La garder quand même : c'est juste une vesse-de-loup qui commence à faire son pied.",
          ok: false,
          feedback:
            "Danger mortel ! Une vesse-de-loup n'a jamais de chapeau ni de lames en formation à l'intérieur : cette silhouette signe une très jeune amanite dans son voile général (volve).",
        },
      ],
    },
    {
      id: "myco-4",
      title: "Panier de cèpes de Bordeaux en forêt de hêtres",
      scene:
        "Vous trouvez 2 kg de superbes cèpes de Bordeaux (tubes jaune-olive, réseau blanc fin sur le pied ventru, chair blanche ferme immuable). Vous n'avez pris qu'un sac plastique étanche dans votre sac à dos, et vous croisez aussi une belle poussée le long d'une route nationale très fréquentée.",
      options: [
        {
          label: "Renoncer aux cèpes du bord de route (bioaccumulation de métaux lourds) et NE PAS fermer les autres dans un sac plastique : utiliser un contenant rigide aéré (panier osier/caisse) pour éviter la putréfaction bactérienne, puis photographier le panier avant cuisson.",
          ok: true,
          feedback:
            "Protocole 100 % exemplaire ! Le sac plastique fait macérer et pourrir même les meilleurs cèpes en quelques heures, et les champignons concentrent plomb, cadmium et polluants à moins de 50–100 m des routes.",
        },
        {
          label: "Tout ramasser dans le sac plastique bien noué pour garder l'humidité, y compris ceux du fossé routier qu'il suffira de bien laver sous l'eau.",
          ok: false,
          feedback:
            "Triple erreur : le lavage ne retire pas les métaux lourds bioaccumulés dans la chair, tremper les cèpes les gorge d'eau, et le sac plastique fermé provoque des intoxications bactériennes sérieuses.",
        },
      ],
    },
    {
      id: "myco-5",
      title: "Morilles fraîches et bolet à pied rouge en cuisine",
      scene:
        "Au printemps, un voisin vous offre des morilles fraîches bien identifiées (et en automne des bolets à pied rouge Neoboletus erythropus à chair bleuissant instantanément à la coupe). Vous envisagez de les émincer crus en carpaccio ou de les saisir 2 minutes à la poêle pour garder leur croquant.",
      options: [
        {
          label: "INTERDITS CRUS OU MI-CUITS ! Morilles et bolets à pied rouge contiennent des hémolysines thermolabiles toxiques crus : une cuisson longue à cœur de 15 à 20 minutes (> 70–80 °C) est strictement obligatoire !",
          ok: true,
          feedback:
            "Exact ! Ces excellents comestibles détruisent les globules rouges s'ils sont consommés crus ou insuffisamment cuits. Quinze à vingt minutes de cuisson complète à cœur rendent le plat parfaitement sûr.",
        },
        {
          label: "Les servir crus avec du citron : comme ce sont des espèces comestibles connues, le jus de citron suffit à les « cuire » sans risque.",
          ok: false,
          feedback:
            "Intoxication assurée ! L'acide citrique ne détruit pas les hémolysines des morilles, bolets à pied rouge ou armillaires : seule une vraie cuisson longue à cœur (15–20 min) les neutralise.",
        },
      ],
    },
    {
      id: "myco-6",
      title: "Vomissements violents 11 heures après un repas de champignons sauvages",
      scene:
        "Un convive qui a mangé hier soir à 20 h une poêlée de petits champignons bruns ramassés sur une souche de bois mort (pris pour des pholiotes changeantes) est pris de vomissements et diarrhées violentes le lendemain matin à 7 h (11 heures après le repas).",
      options: [
        {
          label: "URGENCE VITALE ABSOLUE : appeler immédiatement le 15 (SAMU) ou le centre antipoison avec l'heure du repas, la photo du panier et les épluchures — une latence > 6 h sur petits champignons bruns sur bois évoque la galère marginée (amatoxines mortelles) !",
          ok: true,
          feedback:
            "Réflexe qui sauve une vie ! Toute intoxication survenant plus de 6 heures après un repas de champignons fait craindre un syndrome phalloïdien (amanite phalloïde ou galère marginée sur bois mort) nécessitant une hospitalisation immédiate.",
        },
        {
          label: "Lui donner un médicament antidiarrhéique, une tisane et attendre demain pour voir si ça passe tout seul comme une petite gastro-entérite.",
          ok: false,
          feedback:
            "Erreur tragique ! Le syndrome phalloïdien connaît parfois une fausse accalmie trompeuse au 2ᵉ jour pendant que le foie se détruit silencieusement. Une latence > 6 h impose l'appel IMMÉDIAT au 15 ou au centre antipoison !",
        },
      ],
    },
  ];

  const MIN_PASS = 5;
  let current = 0;
  let answers = new Map();
  let orderMap = new Map();
  let done = isExerciseCompletedLocal("atelier-champignons-sauvages");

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
      recordExerciseComplete("atelier-champignons-sauvages", { score, total: CASES.length });
    }

    const panelId = "atelier-champignons-sauvages-panel";
    const activeTabId = `atelier-champignons-sauvages-tab-${current}`;

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Sécurité mycologique • Chapitre 27.5</p>
          <h3>Dépister les sosies mortels et appliquer les règles vitales de cueillette</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Brevet myco-sécurité validé" : `${score} / ${CASES.length} justes`}
        </span>
      </div>

      <div class="case-tabs" role="tablist" aria-label="Choisir un dilemme de cueillette">
        ${CASES.map((item, idx) => {
          const ans = answers.get(item.id);
          const itemOpts = orderMap.get(item.id) || item.options;
          const cls = ans === undefined ? "" : itemOpts[ans]?.ok ? "is-solved" : "is-wrong";
          const selected = idx === current;
          return `
            <button
              type="button"
              id="atelier-champignons-sauvages-tab-${idx}"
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
            ? `<button type="button" class="btn btn-primary" data-action="next">Dilemme suivant →</button>`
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
                  ? `${score}/${CASES.length} : vous maîtrisez l'hyménium, la volve, la coupe de vesse-de-loup, la cuisson longue et l'urgence > 6 h !`
                  : `${score}/${CASES.length} — visez au moins ${MIN_PASS}/${CASES.length} avant d'aller en forêt en révisant les 5 syndromes mortels.`
              )}</span>`
            : ""
        }
      </div>
    `;

    host.querySelectorAll('[role="tab"]').forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        current = idx;
        render(`#atelier-champignons-sauvages-tab-${idx}`);
      });
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const dir = e.key === "ArrowRight" ? 1 : -1;
          current = (idx + dir + CASES.length) % CASES.length;
          render(`#atelier-champignons-sauvages-tab-${current}`);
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
      render(`#atelier-champignons-sauvages-tab-${current}`);
    });

    host.querySelector('[data-action="reset"]')?.addEventListener("click", () => {
      answers = new Map();
      current = 0;
      buildOrder();
      render("#atelier-champignons-sauvages-tab-0");
    });

    if (focusSelector) {
      const target = host.querySelector(focusSelector);
      if (target && !target.disabled) target.focus({ preventScroll: true });
    }
  }

  render();
}
