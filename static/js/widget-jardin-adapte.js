import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-jardin-adapte"]');

if (host) {
  const PROFILES = {
    dos: {
      label: "Dos fragile / lombalgie (travail debout)",
      height: "80 à 90 cm (pli de l'aine / hanches)",
      knee: "Non obligatoire (bac profond plein au sol ou table sur pieds)",
      depthCm: 40,
      maxReachCm: 60,
      alley: "≥ 100–120 cm, pente ≤ 5 %, rebord d'appui plat de 10–15 cm",
      tools: "Grelinette légère (ou travail en bac sans bêchage), manches longs épaule–menton, sarcloir oscillant, chariot/brouette 2 roues, banc de pause.",
      water: "Robinet à 85 cm + tuyau sur enrouleur automatique + goutte-à-goutte (supprimer tout arrosoir de 10 L porté à bout de bras).",
      crops: "Tous légumes courants en bac profond (tomates, haricots, salades, carottes, fraises, aromatiques, poivrons, betteraves).",
      substrateNote: "Dans un bac plein au sol (80 cm), mettez 35 cm de branches/feuilles au fond + 40 cm de mélange terre-compost-paillis.",
    },
    senior: {
      label: "Senior / arthrose mains & genoux",
      height: "70 à 78 cm (assis sur banc ou rebord) · 80–85 cm debout",
      knee: "≥ 60 cm si table assise de face, ou rebord-siège robuste (15–20 cm)",
      depthCm: 32,
      maxReachCm: 55,
      alley: "≥ 120 cm antidérapante, pente ≤ 5 %, banc ombragé tous les 15 m, bordures contrastées",
      tools: "Outils à poignée en T / repose-avant-bras, sécateur à crémaillère (−50 % d'effort), semoir à molette ou rubans de graines, banc-agenouilloir à poignées.",
      water: "Vanne quart de tour à levier (85 cm), lance coudée à gâchette blocable, oyas enterrées ou programmateur à pile.",
      crops: "Salades à couper, radis, haricots nains, fraisiers remontants, tomates déterminées, aromatiques parfumées (menthe, thym, romarin, basilic).",
      substrateNote: "Mélange léger (40 % terre tamisée + 35 % compost + 15 % fibre coco/bois + 10 % perlite) + paillis fin 5 cm.",
    },
    pmr: {
      label: "Fauteuil roulant (PMR — accès frontal)",
      height: "75 à 85 cm (cible idéale : 80 cm)",
      knee: "≥ 65 à 70 cm sous les bords × ≥ 35–40 cm de profondeur libre (fond incliné en V pour 25–30 cm de terre au centre !)",
      depthCm: 22,
      depthLabel: "15–18 cm bords · 25–30 cm centre (fond en V)",
      maxReachCm: 60,
      alley: "≥ 120–140 cm, pente ≤ 5 %, dévers ≤ 2 %, aire de rotation Ø 150 cm ; dalles nid d'abeille ou platelage bois (jamais gravier libre !)",
      tools: "Transplantoir et griffe à manche télescopique + poignée en T / repose-avant-bras, sécateur à crémaillère, semoir manuel, bac à outils fixé sur le côté.",
      water: "Robinet à levier à 80–85 cm (aire de rotation devant), micro-aspersion ou goutte-à-goutte programmé + réserve d'eau par capillarité.",
      crops: "80 % des légumes du quotidien : radis, laitues, épinards, carottes courtes (Marché de Paris), haricots nains, fraises, tomates naines, aromatiques.",
      substrateNote: "Substrat impérativement allégé (~0,85 kg/L mouillé) + fond percé protégé par simple grille/géotextile (sans couche de billes d'argile) ; pieds robustes (section 7×7 à 9×9 cm).",
    },
    enfants: {
      label: "Famille / Enfants (3 à 12 ans)",
      height: "40 à 55 cm (carré potager bas ou pleine terre bordée)",
      knee: "Non requis (bordure large assise sans angles métalliques coupants)",
      depthCm: 30,
      maxReachCm: 50,
      alley: "≥ 100 cm autour du carré (1 × 1 m idéal pour accéder des 4 côtés), zone de lavage des mains proche",
      tools: "Arrosoir léger 1,5–2 L, vrais petits outils solides à bout arrondi adaptés à leur taille, loupe à insectes ; sécateurs adultes rangés sous clef.",
      water: "Récupérateur d'eau sécurisé (couvercle verrouillé anti-noyade) avec robinet bas accessible aux enfants.",
      crops: "Grosses graines & récoltes rapides : radis 18 jours, haricots, pois mangetout, tournesol géant, fraises, tomates cerises, framboisier sans épines, pommes de terre.",
      substrateNote: "Mélange souple terreau sans tourbe + compost mûr + terre du jardin, 100 % bio sans granulés chimiques.",
    },
  };

  const SAFETY = [
    { id: "toxiques", label: "Inventaire zéro plante mortelle près des enfants (laurier-rose, if, ricin, datura, muguet, digitale)" },
    { id: "outils", label: "Outils tranchants rangés hors portée + point d'eau/lavage des mains accessible" },
    { id: "allee", label: "Allée stabilisée sans gravier libre ni dévers > 2 %, avec zone de repos à l'ombre" },
    { id: "charge", label: "Poids arrosé vérifié (si balcon/terrasse, charge admissible contrôlée)" },
  ];

  const state = {
    profile: "pmr",
    sides: 2,
    lengthCm: 180,
    checked: new Set(["toxiques", "allee"]),
  };

  let done = isExerciseCompletedLocal("atelier-jardin-adapte");
  let interactions = 0;

  function markInteracted() {
    interactions += 1;
    if (!done && (interactions >= 2 || state.checked.size === SAFETY.length)) {
      done = true;
      recordExerciseComplete("atelier-jardin-adapte", {
        profile: state.profile,
        sides: state.sides,
        lengthCm: state.lengthCm,
      });
    }
  }

  function update() {
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Configurateur inclusif";
    }

    host.querySelectorAll("[data-prof]").forEach((btn) => {
      const active = btn.dataset.prof === state.profile;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    host.querySelectorAll("[data-sides]").forEach((btn) => {
      const active = Number(btn.dataset.sides) === state.sides;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const p = PROFILES[state.profile];
    const widthCm = state.sides === 1 ? p.maxReachCm : p.maxReachCm * 2;
    const areaM2 = (state.lengthCm / 100) * (widthCm / 100);
    const volLiters = Math.round(areaM2 * (p.depthCm / 100) * 1000);
    // Substrat allégé humide ≈ 0,85 kg/L + structure bois ~30 kg/m² (seuil balcon Eurocode 1 : 350 kg/m²)
    const wetWeightKg = Math.round(volLiters * 0.85 + areaM2 * 30);
    const loadKgM2 = Math.round(wetWeightKg / areaM2);
    const heavyTerrace = loadKgM2 > 350;

    const vLen = host.querySelector("[data-v-len]");
    if (vLen) vLen.textContent = `${(state.lengthCm / 100).toFixed(2).replace(".", ",")} m`;

    const allSafe = state.checked.size === SAFETY.length;

    const out = host.querySelector("[data-output]");
    if (out) {
      out.innerHTML = `
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Dimensions optimales du bac</span>
            <strong class="calc-kpi-val">${state.lengthCm} × ${widthCm} cm</strong>
            <small>Hauteur : ${escapeHtml(p.height.split("·")[0].trim())} · Profondeur : ${escapeHtml(p.depthLabel || `${p.depthCm} cm`)}</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Volume de substrat allégé</span>
            <strong class="calc-kpi-val">${volLiters} L</strong>
            <small>Surface cultivable : ${areaM2.toFixed(2).replace(".", ",")} m² (${state.sides === 1 ? "1 côté / mur" : "accès 2 côtés"})</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Poids total arrosé estimé</span>
            <strong class="calc-kpi-val ${heavyTerrace ? "is-danger" : ""}">≈ ${wetWeightKg} kg</strong>
            <small>≈ ${loadKgM2} kg/m² au sol ${heavyTerrace ? "(⚠ > 350 kg/m² : vérifier dalle balcon !)" : "(adapté en pleine terre / terrasse standard ≤ 350 kg/m²)"}</small>
          </div>
        </div>

        <div class="lab-diagnosis ${!heavyTerrace && allSafe ? "is-ok" : "is-warn"}" style="margin-top:0.85rem;" aria-live="polite">
          <p style="margin:0 0 0.45rem 0;"><strong>Dégagement genoux &amp; posture :</strong> ${escapeHtml(p.knee)}</p>
          <p style="margin:0 0 0.45rem 0;"><strong>Allées &amp; accès :</strong> ${escapeHtml(p.alley)}</p>
          <p style="margin:0 0 0.45rem 0;"><strong>Substrat &amp; structure :</strong> ${escapeHtml(p.substrateNote)}</p>
          <p style="margin:0 0 0.45rem 0;"><strong>Outillage ergonomique :</strong> ${escapeHtml(p.tools)}</p>
          <p style="margin:0 0 0.45rem 0;"><strong>Irrigation zéro portage :</strong> ${escapeHtml(p.water)}</p>
          <p style="margin:0;"><strong>Cultures championnes :</strong> ${escapeHtml(p.crops)}</p>
        </div>

        <div class="lab-subpanel" style="margin-top:0.85rem;">
          <h4>Liste de contrôle sécurité &amp; confort inclusif : ${state.checked.size} / ${SAFETY.length}</h4>
          <div style="display:grid;gap:0.45rem;margin-top:0.45rem;">
            ${SAFETY.map(
              (s) => `
              <label style="display:flex;gap:0.5rem;align-items:flex-start;cursor:pointer;font-size:0.94rem;">
                <input type="checkbox" data-chk="${s.id}" ${state.checked.has(s.id) ? "checked" : ""} style="margin-top:0.2rem;" />
                <span>${escapeHtml(s.label)}</span>
              </label>`
            ).join("")}
          </div>
          <p style="margin:0.55rem 0 0 0;font-size:0.88rem;color:var(--muted);">
            ${
              allSafe
                ? "✓ Configuration validée : votre potager allie accessibilité, sécurité toxique (centre antipoison 01 45 42 59 59) et plaisir durable !"
                : "⚠ Cochez les 4 vérifications — notamment l'inventaire des plantes toxiques (laurier-rose, if, ricin, datura, muguet, digitale) et la portance si terrasse."
            }
          </p>
        </div>
      `;

      out.querySelectorAll("[data-chk]").forEach((cb) => {
        cb.addEventListener("change", () => {
          if (cb.checked) state.checked.add(cb.dataset.chk);
          else state.checked.delete(cb.dataset.chk);
          markInteracted();
          update();
        });
      });
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Potager adapté &amp; inclusif • Chapitre 11.4</p>
        <h3>Configurateur de potager pour tous : cotes exactes, substrat, outils &amp; sécurité</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>
    <div class="lab-controls-grid">
      <div class="lab-field" style="grid-column:1 / -1;">
        <span>Profil prioritaire d'utilisateur</span>
        <div class="choice-pills" role="group" aria-label="Profil d'utilisateur">
          ${Object.entries(PROFILES)
            .map(([k, v]) => `<button type="button" class="pill-btn" data-prof="${k}">${escapeHtml(v.label.split("(")[0].trim())}</button>`)
            .join("")}
        </div>
      </div>
      <div class="lab-field">
        <span>Accessibilité autour du bac</span>
        <div class="choice-pills" role="group" aria-label="Côtés accessibles">
          <button type="button" class="pill-btn" data-sides="1">1 côté (contre un mur)</button>
          <button type="button" class="pill-btn" data-sides="2">2 côtés (îlot libre)</button>
        </div>
      </div>
      <label class="lab-field">
        <span>Longueur de la table / du bac : <strong data-v-len></strong></span>
        <input type="range" min="100" max="300" step="10" value="${state.lengthCm}" data-r="lengthCm" />
      </label>
    </div>
    <div data-output style="margin-top:0.9rem;"></div>
  `;

  host.querySelectorAll("[data-prof]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.profile = btn.dataset.prof;
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-sides]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.sides = Number(btn.dataset.sides);
      markInteracted();
      update();
    });
  });

  host.querySelector('[data-r="lengthCm"]').addEventListener("input", (e) => {
    state.lengthCm = Number(e.target.value);
    markInteracted();
    update();
  });

  update();
}
