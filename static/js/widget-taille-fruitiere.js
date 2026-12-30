import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-taille-fruitiere"]');

if (host) {
  const CASES = [
    {
      id: "t1",
      species: "Pommier (janvier–mars)",
      organ: "Brindille couronnée",
      scene: "En février, vous repérez sur votre pommier un rameau fin et souple de 25 cm terminé par un unique gros bourgeon dodu et duveteux.",
      options: [
        {
          label: "C'est une brindille couronnée : ne JAMAIS raccourcir sa pointe (elle porte le bouton à fleur de cette année !)",
          ok: true,
          feedback: "Bravo ! La brindille couronnée donne les plus belles pommes bien éclairées et s'arque naturellement sous leur poids.",
        },
        {
          label: "La rabattre à 3 yeux pour la forcer à grossir",
          ok: false,
          feedback: "Erreur classique : couper la pointe supprime précisément l'unique bouton à fleur et excite des pousses à bois stériles !",
        },
      ],
    },
    {
      id: "t2",
      species: "Poirier (février)",
      organ: "Lambourde & bourse",
      scene: "Sur une charpentière de poirier, une grosse bosse ridée (bourse) porte deux petits éperons annelés terminés par des bourgeons bien arrondis.",
      options: [
        {
          label: "C'est une bourse portant des lambourdes : organe ultra-productif à préserver soigneusement, et éclaircir les fruits en juin si besoin",
          ok: true,
          feedback: "Exact ! La bourse est le garde-manger qui renouvelle dards et lambourdes pendant 5 à 10 ans.",
        },
        {
          label: "C'est un chancre ou une galle : couper la bosse à ras de la branche",
          ok: false,
          feedback: "Non ! Cette bosse charnue est une bourse tout à fait saine — l'usine à fruits du poirier et du pommier.",
        },
      ],
    },
    {
      id: "t3",
      species: "Cerisier (taille & bouquets de mai)",
      organ: "Bouquet de mai",
      scene: "Une branche basse de votre cerisier vous gêne au passage. Elle porte de petites rosettes serrées de 5 boutons arrondis autour d'une pointe centrale. Quand et comment intervenir ?",
      options: [
        {
          label: "Couper franchement en janvier en plein gel puis badigeonner de mastic bitumineux",
          ok: false,
          feedback: "Danger maximal de gommose et chancre bactérien ! Les cerisiers détestent les grosses coupes hivernales.",
        },
        {
          label: "Préserver les bouquets de mai ailleurs et supprimer cette seule branche gênante EN VERT juste après récolte (juin–juillet), hors bourrelet, par temps sec",
          ok: true,
          feedback: "Impeccable ! Sur cerisier, on taille le moins possible et toujours en été après récolte, quand la cicatrisation est rapide et sèche.",
        },
      ],
    },
    {
      id: "t4",
      species: "Pêcher (mars · bouton rose)",
      organ: "Rameau mixte (triplets)",
      scene: "Fin mars, les boutons roses s'ouvrent sur votre pêcher. Vous voyez des rameaux d'un an garnis de groupes de 3 bourgeons (2 gros ronds encadrant 1 petit pointu) et de vieux rameaux nus à leur base.",
      options: [
        {
          label: "Conserver les beaux rameaux mixtes proches de la charpente (et éclaircir les pêches à 15–20 cm en juin) tout en renouvelant les vieux rameaux dégarnis",
          ok: true,
          feedback: "Parfait ! Le pêcher ne fructifie que sur le bois d'un an (rameau mixte) : une taille douce au stade bouton rose garde la récolte près du centre.",
        },
        {
          label: "Ne jamais toucher un pêcher ou couper toutes les pousses de l'an dernier en décembre",
          ok: false,
          feedback: "Couper les pousses d'un an supprime toute la récolte, et tailler en plein hiver favorise chancre et gommose !",
        },
      ],
    },
    {
      id: "t5",
      species: "Prunier (juillet–août)",
      organ: "Gourmand vertical & acrotonie",
      scene: "Un vigoureux gourmand parfaitement vertical file droit au cœur de votre gobelet de prunier et fait de l'ombre au centre.",
      options: [
        {
          label: "Le supprimer proprement en vert (juillet–août) juste à l'extérieur de son bourrelet cicatriciel — ou l'arquer à 50° s'il comble un vide",
          ok: true,
          feedback: "Juste ! La taille en vert calme la vigueur sans provoquer de repousses folles ni de gommose, et l'arcure transforme un gourmand en branche fruitière.",
        },
        {
          label: "Le raccourcir de moitié en janvier en laissant un chicot de 5 cm",
          ok: false,
          feedback: "Raccourcir un gourmand vertical en hiver excite 3 nouveaux gourmands au printemps, et un chicot devient une porte d'entrée pour les pourritures !",
        },
      ],
    },
    {
      id: "t6",
      species: "Figuier (mars–avril)",
      organ: "Figues-fleurs & bois de l'année",
      scene: "Vous avez un figuier bifère (deux récoltes par an) qui devient un peu trop haut. Quand et comment réduire sa hauteur sans perdre les figues-fleurs de juillet ?",
      options: [
        {
          label: "Intervenir légèrement après les gelées (mars–avril) en raccourcissant seulement 1 ou 2 branches trop hautes, tout en gardant les extrémités des autres rameaux d'un an intactes",
          ok: true,
          feedback: "Bien vu ! Les figues-fleurs naissent au bout du bois de l'an passé : une taille sélective après gel aère l'arbre sans sacrifier toute la récolte d'été.",
        },
        {
          label: "Tondre uniformément l'extrémité de toutes les branches en novembre",
          ok: false,
          feedback: "Tailler toutes les pointes supprime 100 % des figues-fleurs de l'été suivant, et couper avant l'hiver expose le bois creux du figuier au gel !",
        },
      ],
    },
  ];

  const MEMO = {
    pommier: { label: "Pommier", season: "Hiver hors gel (janvier–mars) + léger en vert si trop vigoureux", organs: "Lambourdes, bourses, dards, brindilles couronnées", form: "Axe libre / Solaxe, gobelet ou espalier", thin: "Juin : 1–2 fruits / bouquet tous les 12–15 cm" },
    poirier: { label: "Poirier", season: "Hiver hors gel (janvier–mars)", organs: "Lambourdes, bourses, dards, brindilles couronnées", form: "Axe libre, gobelet ou palmette/espalier", thin: "Juin : 1–2 poires / bouquet tous les 15 cm" },
    pecher: { label: "Pêcher", season: "Fin d'hiver / bouton rose (mars–avril) + vert", organs: "Rameaux mixtes (triplets sur bois d'un an uniquement)", form: "Gobelet très aéré ou espalier abrité", thin: "Fin mai–juin : 1 pêche tous les 15–20 cm" },
    cerisier: { label: "Cerisier", season: "Taille minimale — EN VERT après récolte (juin–juillet)", organs: "Bouquets de mai (intouchables !)", form: "Gobelet libre ou demi-tige", thin: "Aucun éclaircissage nécessaire" },
    prunier: { label: "Prunier", season: "Taille minimale — EN VERT après récolte (juillet–août)", organs: "Bouquets de mai et courts rameaux", form: "Gobelet aéré ou demi-tige", thin: "Uniquement sur très gros pruniers japonais (8–10 cm)" },
    figuier: { label: "Figuier", season: "Après les fortes gelées (mars–avril), très légère", organs: "Pointe du bois N−1 (figues-fleurs) + bois de l'année (automne)", form: "Cépée ou gobelet bas", thin: "Aucun éclaircissage nécessaire" },
  };

  let mode = "trainer";
  let current = 0;
  let memoKey = "pommier";
  const answers = new Map();
  let done = isExerciseCompletedLocal("atelier-taille-fruitiere");

  function scoreNow() {
    let ok = 0;
    answers.forEach((v) => { if (v.ok) ok += 1; });
    return ok;
  }

  function render() {
    const sc = scoreNow();
    const allDone = answers.size === CASES.length;
    if (!done && allDone && sc >= 4) {
      done = true;
      recordExerciseComplete("atelier-taille-fruitiere", { score: sc, total: CASES.length });
    }

    let bodyHtml = "";
    if (mode === "trainer") {
      const c = CASES[current];
      const ans = answers.get(c.id);
      bodyHtml = `
        <div class="lab-tabs" role="tablist" aria-label="Cas de taille fruitière" style="margin-bottom:0.75rem;">
          ${CASES.map((item, idx) => {
            const a = answers.get(item.id);
            const mark = a ? (a.ok ? " ✓" : " ✗") : "";
            return `<button type="button" class="btn ${idx === current ? "btn-primary" : "btn-ghost"}" data-case="${idx}">${idx + 1}. ${escapeHtml(item.species.split(" ")[0])}${mark}</button>`;
          }).join("")}
        </div>
        <div class="lab-scenario-box">
          <h4>${escapeHtml(c.species)} — Organe observé : ${escapeHtml(c.organ)}</h4>
          <p>${escapeHtml(c.scene)}</p>
          <div style="display:flex;flex-direction:column;gap:0.5rem;margin-top:0.75rem;">
            ${c.options.map((opt, oi) => {
              const selected = ans && ans.oi === oi;
              const cls = selected ? (opt.ok ? "btn btn-primary" : "btn") : "btn btn-ghost";
              return `<button type="button" class="${cls}" style="text-align:left;white-space:normal;" data-opt="${oi}">${escapeHtml(opt.label)}</button>`;
            }).join("")}
          </div>
          ${ans ? `<div class="lab-feedback ${ans.ok ? "" : "is-warn"}" style="margin-top:0.75rem;" aria-live="polite"><strong>${ans.ok ? "✓ Geste juste !" : "⚠ Attention :"}</strong> ${escapeHtml(ans.feedback)}</div>` : ""}
          <div class="lab-actions-row" style="margin-top:0.75rem;">
            ${current < CASES.length - 1 ? `<button type="button" class="btn btn-primary" data-next="1">Cas suivant →</button>` : ""}
            ${allDone ? `<button type="button" class="btn btn-ghost" data-reset="1">Recommencer les 6 cas</button>` : ""}
            <span class="lab-meta">Score : <strong>${sc} / ${CASES.length}</strong> (validé dès 4/6)</span>
          </div>
        </div>
      `;
    } else {
      const m = MEMO[memoKey];
      bodyHtml = `
        <div class="lab-controls-grid">
          <label class="lab-field">
            <span>Espèce à consulter</span>
            <select class="season-select" data-memo="1">
              ${Object.entries(MEMO).map(([k, v]) => `<option value="${k}" ${memoKey === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
            </select>
          </label>
        </div>
        <div class="calc-kpi-grid" style="margin-top:0.75rem;">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Fenêtre de taille</span>
            <strong class="calc-kpi-val" style="font-size:1rem;">${escapeHtml(m.season)}</strong>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Organes à fruit</span>
            <strong class="calc-kpi-val" style="font-size:1rem;">${escapeHtml(m.organs)}</strong>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Éclaircissage &amp; forme</span>
            <strong class="calc-kpi-val" style="font-size:1rem;">${escapeHtml(m.form)}</strong>
            <small>${escapeHtml(m.thin)}</small>
          </div>
        </div>
      `;
    }

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Taille raisonnée • Chapitre 16.3</p>
          <h3>Atelier de taille : reconnaître les 6 organes &amp; choisir le bon geste</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">${done ? "✓ Atelier validé" : `${sc}/${CASES.length} réussi${sc > 1 ? "s" : ""}`}</span>
      </div>
      <div class="lab-tabs" style="margin-bottom:0.85rem;">
        <button type="button" class="btn ${mode === "trainer" ? "btn-primary" : "btn-ghost"}" data-mode="trainer">1. Entraînement 6 espèces (${sc}/6)</button>
        <button type="button" class="btn ${mode === "memo" ? "btn-primary" : "btn-ghost"}" data-mode="memo">2. Mémo pépins / noyaux</button>
      </div>
      ${bodyHtml}
    `;

    host.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => { mode = btn.dataset.mode; render(); });
    });
    host.querySelectorAll("[data-case]").forEach((btn) => {
      btn.addEventListener("click", () => { current = Number(btn.dataset.case); render(); });
    });
    host.querySelectorAll("[data-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const oi = Number(btn.dataset.opt);
        const opt = CASES[current].options[oi];
        answers.set(CASES[current].id, { oi, ok: opt.ok, feedback: opt.feedback });
        render();
      });
    });
    const nextBtn = host.querySelector("[data-next]");
    if (nextBtn) nextBtn.addEventListener("click", () => { current = Math.min(CASES.length - 1, current + 1); render(); });
    const resetBtn = host.querySelector("[data-reset]");
    if (resetBtn) resetBtn.addEventListener("click", () => { answers.clear(); current = 0; render(); });
    const memoSel = host.querySelector("[data-memo]");
    if (memoSel) memoSel.addEventListener("change", () => { memoKey = memoSel.value; render(); });
  }

  render();
}
