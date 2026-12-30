import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-demarrage"]');

if (host) {
  const EXERCISE_ID = "atelier-demarrage";

  const SEASONS = {
    automne: {
      label: "Automne (sept. – nov.)",
      badge: "Saison royale",
      headline: "La meilleure fenêtre de l'année : laissez les vers préparer vos planches tout l'hiver !",
      actions: [
        "Faites vos tests de sol (boudin, bocal et trou d'eau) sur terre fraîche.",
        "Posez vos cartons bruns mouillés + 15 cm de feuilles mortes ou paille sur la pelouse (terre prête en mars).",
        "Semez déjà fèves, mâche et épinards d'hiver, et plantez l'ail ainsi que vos premiers petits fruits (fraisiers, framboisiers).",
      ],
      chapters: [
        { label: "Chap. 1.2 — Sol vivant & tests", href: "/cours/le-sol-vivant" },
        { label: "Chap. 1.5 — Observer son terrain", href: "/cours/observer-son-terrain" },
        { label: "Chap. 3.1 — Occultation & planches", href: "/cours/tracer-une-planche" },
      ],
    },
    hiver: {
      label: "Hiver (déc. – févr.)",
      badge: "Préparation calme",
      headline: "Profitez du repos hivernal pour observer, chiner vos outils et commander vos 6–8 sachets bio.",
      actions: [
        "Observez la course basse du soleil, les zones ventées et les flaques persistantes après les grosses pluies.",
        "Chinez 4 outils forgés d'occasion (grelinette/fourche, râteau, sarcloir, arrosoir) et commandez 6 à 8 sachets bio.",
        "Évitez de toucher une terre gelée ou détrempée ; posez éventuellement une occultation hors gel.",
      ],
      chapters: [
        { label: "Chap. 1.5 — Observer son terrain", href: "/cours/observer-son-terrain" },
        { label: "Chap. 2.1 — Les 6 outils manuels", href: "/cours/les-six-outils-manuels" },
        { label: "Chap. 4.1 — Familles & rotations", href: "/cours/grandes-familles-legumes" },
      ],
    },
    printemps: {
      label: "Printemps (mars – mai)",
      badge: "Action immédiate",
      headline: "Démarrez compact et propre sans motoculteur pour récolter dès les premières semaines !",
      actions: [
        "Créez 2 à 4 planches express : décapage superficiel du gazon (3–5 cm) ou carton + 10–15 cm de compost vert bien mûr.",
        "Semez dès mars-avril les légumes rustiques (radis, laitues, petits pois, carottes).",
        "En mai (après les dernières gelées), achetez 4 à 6 plants bio locaux de tomates et courgettes pour sécuriser l'année 1.",
      ],
      chapters: [
        { label: "Premiers gestes & Jour 1", href: "/premiers-gestes" },
        { label: "Chap. 3.1 — Démarrage express", href: "/cours/tracer-une-planche" },
        { label: "Chap. 5.1 — Semis direct", href: "/cours/lire-un-sachet-et-semer" },
      ],
    },
    ete: {
      label: "Été (juin – août)",
      badge: "Relais & paillage",
      headline: "Loin d'être trop tard : lancez les semis d'automne-hiver et une occultation express au chaud !",
      actions: [
        "Semez vos relais d'été-automne : haricots nains (jusqu'à mi-juillet), radis noirs, navets, épinards, roquette et mâche.",
        "Lancez une occultation rapide (6 à 8 semaines suffisent à la chaleur estivale) pour vos futures planches d'automne.",
        "Priorité absolue au paillage épais (8–10 cm) et aux arrosages le matin au pied pour limiter l'évaporation.",
      ],
      chapters: [
        { label: "Chap. 3.1 — Occultation rapide", href: "/cours/tracer-une-planche" },
        { label: "Chap. 6.1 — Paillage & arrosage", href: "/cours/pailler-et-arroser" },
        { label: "Chap. 8.1 — Calendrier annuel", href: "/cours/calendrier-premiere-saison" },
      ],
    },
  };

  const SPACES = {
    balcon: {
      label: "Balcon / terrasse (3–6 bacs)",
      needMin: 0.75,
      needMax: 1.0,
      budget: "110 à 165 €",
      extraNote: "Prévoyez 5 à 10 min/jour d'arrosage lors des coups de chaud et privilégiez des bacs ≥ 30 cm de profondeur (chap. 14.3).",
    },
    jardin: {
      label: "Premier jardin (15–30 m² · 2–4 planches)",
      needMin: 1.5,
      needMax: 2.5,
      budget: "150 à 260 €",
      extraNote: "Le format idéal pour apprendre sans stress : 2 à 3 courtes séances de 30–45 min par semaine suffisent en pleine saison.",
    },
    familial: {
      label: "Potager familial (60–120 m² · 8–12 planches)",
      needMin: 4.0,
      needMax: 6.0,
      budget: "350 à 560 €",
      extraNote: "Très généreux dès la fin d'été, mais exigeant en arrosage, récoltes et désherbage : gardez un paillage épais et le faux-semis !",
    },
  };

  const TIMES = {
    "1": { label: "≈ 1 h / semaine", hours: 1.0 },
    "2": { label: "≈ 2 h / semaine", hours: 2.0 },
    "5": { label: "4 à 6 h / semaine", hours: 5.0 },
  };

  const CHALLENGES = [
    {
      id: "octobre-pelouse",
      prompt: "Défi 1/3 — Clara ouvre le cours fin octobre avec 20 m² de pelouse et 2 h/semaine. Que lui conseillez-vous ?",
      options: [
        {
          label: "Occulter la pelouse (cartons mouillés + feuilles/paille), tester sa terre et préparer 2 à 4 planches pour mars",
          ok: true,
          feedback: "Exact ! L'automne est idéal : les vers digèrent la pelouse tout l'hiver et 20 m² correspondent parfaitement à 2 h/semaine.",
        },
        {
          label: "Attendre mai sans rien faire puis louer un motoculteur sur 100 m²",
          ok: false,
          feedback: "Double piège : on perd l'avantage gratuit de l'occultation hivernale et 100 m² dépassent largement 2 h/semaine !",
        },
      ],
    },
    {
      id: "printemps-temps",
      prompt: "Défi 2/3 — Mehdi a un grand jardin de 120 m² mais seulement 1 h 30/semaine au printemps. Quelle est la décision la plus sage ?",
      options: [
        {
          label: "Démarrer dès avril sur 100 m² en comptant rattraper le retard en août",
          ok: false,
          feedback: "C'est la cause n° 1 de découragement en juin : 100 m² demandent 4 à 6 h/semaine en pic de printemps-été.",
        },
        {
          label: "Démarrer proprement sur 2 à 3 planches permanentes (15–20 m²) et agrandir en année 2 une fois les gestes rodés",
          ok: true,
          feedback: "Bravo ! 2 à 3 planches bien paillées et suivies régulièrement produisent bien plus que 100 m² envahis d'adventices.",
        },
      ],
    },
    {
      id: "juillet-relais",
      prompt: "Défi 3/3 — Vous commencez tout juste le 10 juillet. Que pouvez-vous faire dès cette semaine ?",
      options: [
        {
          label: "Semer des haricots nains et préparer des semis d'automne (radis noir, épinards, mâche) tout en occultant au chaud 6–8 semaines",
          ok: true,
          feedback: "Parfait ! L'été ouvre une vraie seconde saison de semis de relais et accélère l'occultation d'une pelouse à 6–8 semaines.",
        },
        {
          label: "Rien du tout : il est impossible de démarrer un potager après le mois de mai",
          ok: false,
          feedback: "On peut démarrer à chaque saison ! En juillet-août, les semis de relais et l'occultation rapide préparent de superbes récoltes d'automne.",
        },
      ],
    },
  ];

  let state = {
    season: "printemps",
    space: "jardin",
    time: "2",
    answers: {},
    completed: isExerciseCompletedLocal(EXERCISE_ID),
  };

  function getSizingVerdict() {
    const sp = SPACES[state.space];
    const tm = TIMES[state.time];
    if (tm.hours < sp.needMin) {
      return {
        tone: "warn",
        title: "⚠ Surface trop ambitieuse pour votre temps libre",
        text: `Ce format demande en pic de printemps-été environ ${sp.needMin.toString().replace(".", ",")} à ${sp.needMax.toString().replace(".", ",")} h/semaine, alors que vous avez indiqué ${tm.label}. Réduisez votre surface de départ (ex. 2 planches permanentes ou 3–6 bacs) pour garder le plaisir intact !`,
      };
    }
    return {
      tone: "ok",
      title: "✓ Équilibre surface / temps parfaitement réaliste",
      text: `Avec ${tm.label}, vous êtes à l'aise pour suivre ${sp.label.toLowerCase()} (besoin réel : ${sp.needMin.toString().replace(".", ",")} à ${sp.needMax.toString().replace(".", ",")} h/semaine en pic printemps-été, divisé par 3 en automne-hiver). Budget indicatif année 1 : ${sp.budget}.`,
    };
  }

  function render() {
    const seasonObj = SEASONS[state.season];
    const spaceObj = SPACES[state.space];
    const verdict = getSizingVerdict();
    const solvedCount = CHALLENGES.filter((c) => state.answers[c.id] === true).length;

    host.innerHTML = `
      <div class="lab-card">
        <div class="lab-head">
          <div>
            <p class="lab-kicker">Planificateur personnalisé • Chapitre 1.1</p>
            <h3>Votre feuille de route Jour 1 (saison, surface &amp; temps réel)</h3>
          </div>
          <span class="lab-badge ${state.completed ? "is-done" : ""}">
            ${state.completed ? "✓ Atelier validé" : `Défi Jour 1 : ${solvedCount} / ${CHALLENGES.length}`}
          </span>
        </div>

        <div class="lab-grid" style="display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-bottom:1.1rem;">
          <div>
            <p style="font-weight:700;margin-bottom:0.45rem;">1. En quelle saison sommes-nous ?</p>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">
              ${Object.entries(SEASONS)
                .map(
                  ([key, s]) => `
                <button type="button" class="pill-btn ${state.season === key ? "is-active" : ""}" data-set-season="${key}" aria-pressed="${state.season === key}">
                  ${escapeHtml(s.label)}
                </button>`
                )
                .join("")}
            </div>
          </div>

          <div>
            <p style="font-weight:700;margin-bottom:0.45rem;">2. Quel espace avez-vous ?</p>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">
              ${Object.entries(SPACES)
                .map(
                  ([key, s]) => `
                <button type="button" class="pill-btn ${state.space === key ? "is-active" : ""}" data-set-space="${key}" aria-pressed="${state.space === key}">
                  ${escapeHtml(s.label)}
                </button>`
                )
                .join("")}
            </div>
          </div>

          <div>
            <p style="font-weight:700;margin-bottom:0.45rem;">3. Combien de temps libre ?</p>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">
              ${Object.entries(TIMES)
                .map(
                  ([key, t]) => `
                <button type="button" class="pill-btn ${state.time === key ? "is-active" : ""}" data-set-time="${key}" aria-pressed="${state.time === key}">
                  ${escapeHtml(t.label)}
                </button>`
                )
                .join("")}
            </div>
          </div>
        </div>

        <div style="padding:1rem 1.15rem;border-radius:10px;border:1px solid ${verdict.tone === "warn" ? "#c87a68" : "#6e9a74"};background:${verdict.tone === "warn" ? "rgba(166,63,43,0.08)" : "rgba(47,89,56,0.07)"};margin-bottom:1rem;">
          <p style="font-weight:700;margin-bottom:0.35rem;color:${verdict.tone === "warn" ? "#8a2d1d" : "#284a2e"};">${escapeHtml(verdict.title)}</p>
          <p style="margin:0 0 0.4rem 0;">${escapeHtml(verdict.text)}</p>
          <p style="margin:0;font-size:0.92rem;opacity:0.9;">${escapeHtml(spaceObj.extraNote)}</p>
        </div>

        <div style="padding:1rem 1.15rem;border-radius:10px;border:1px solid var(--border, #d8cfc0);background:var(--surface, #fffdf8);margin-bottom:1.25rem;">
          <p style="font-size:0.85rem;text-transform:uppercase;letter-spacing:0.06em;font-weight:700;color:var(--forest, #2f5938);margin-bottom:0.25rem;">
            ${escapeHtml(seasonObj.label)} · ${escapeHtml(seasonObj.badge)}
          </p>
          <p style="font-weight:700;margin-bottom:0.6rem;">${escapeHtml(seasonObj.headline)}</p>
          <ol style="margin:0 0 0.85rem 1.2rem;padding:0;display:grid;gap:0.35rem;">
            ${seasonObj.actions.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ol>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;">
            <span style="font-size:0.9rem;font-weight:600;">Lectures prioritaires :</span>
            ${seasonObj.chapters
              .map(
                (c) => `<a class="pill-btn" href="${escapeHtml(c.href)}" style="text-decoration:none;">${escapeHtml(c.label)} →</a>`
              )
              .join("")}
          </div>
        </div>

        <div style="border-top:1px solid var(--border, #d8cfc0);padding-top:1rem;">
          <p style="font-weight:700;margin-bottom:0.65rem;">Mini-défi de validation : 3 décisions de démarrage réalistes</p>
          <div style="display:grid;gap:0.85rem;">
            ${CHALLENGES.map((ch) => {
              const picked = state.answers[ch.id];
              return `
                <div style="padding:0.85rem 1rem;border-radius:9px;border:1px solid var(--border, #d8cfc0);background:var(--paper, #faf7f0);">
                  <p style="font-weight:600;margin-bottom:0.55rem;">${escapeHtml(ch.prompt)}</p>
                  <div style="display:grid;gap:0.45rem;">
                    ${ch.options
                      .map((opt, idx) => {
                        const isPicked = picked === opt.ok && picked !== undefined;
                        return `
                          <button type="button" class="btn btn-secondary" style="text-align:left;justify-content:flex-start;white-space:normal;line-height:1.35;" data-challenge="${ch.id}" data-opt="${idx}">
                            ${escapeHtml(opt.label)}
                          </button>`;
                      })
                      .join("")}
                  </div>
                  ${
                    ch._feedback
                      ? `<p style="margin:0.55rem 0 0 0;font-size:0.93rem;font-weight:600;color:${ch._ok ? "#284a2e" : "#8a2d1d"};">${escapeHtml(ch._feedback)}</p>`
                      : ""
                  }
                </div>`;
            }).join("")}
          </div>
        </div>
      </div>
    `;

    host.querySelectorAll("[data-set-season]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.season = btn.getAttribute("data-set-season");
        render();
      });
    });

    host.querySelectorAll("[data-set-space]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.space = btn.getAttribute("data-set-space");
        render();
      });
    });

    host.querySelectorAll("[data-set-time]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.time = btn.getAttribute("data-set-time");
        render();
      });
    });

    host.querySelectorAll("[data-challenge]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.getAttribute("data-challenge");
        const idx = Number(btn.getAttribute("data-opt"));
        const ch = CHALLENGES.find((c) => c.id === cid);
        if (!ch) return;
        const opt = ch.options[idx];
        ch._feedback = opt.feedback;
        ch._ok = opt.ok;
        if (opt.ok) {
          state.answers[cid] = true;
        }
        const allSolved = CHALLENGES.every((c) => state.answers[c.id] === true);
        if (allSolved && !state.completed) {
          state.completed = true;
          recordExerciseComplete(EXERCISE_ID, {
            season: state.season,
            space: state.space,
            time: state.time,
          });
        }
        render();
      });
    });
  }

  render();
}
