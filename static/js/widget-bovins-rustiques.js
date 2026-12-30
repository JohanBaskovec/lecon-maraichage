import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-bovins-rustiques"]');

if (host) {
  const BREEDS = {
    bretonne: {
      name: "Bretonne Pie Noir",
      format: "350–450 kg · format miniature très frugal (1,15–1,20 m)",
      dairy: true,
      ugb: 0.75,
      areaMinHa: 0.9,
      areaMaxHa: 1.2,
      hayMinT: 2.6,
      hayMaxT: 3.2,
      waterMinL: 45,
      waterMaxL: 75,
      milkCompleteYearL: 2600,
      milkDaysComplete: 305,
      milkDaysShared: 275,
      sharedRatio: 0.5,
      mgGL: 45,
      tpGL: 35,
      butterRatio: 19.5,
      tommeRatio: 8.5,
      manureT: 8.5,
      note: "Championne de frugalité et de longévité (12–15 ans). Son lait riche en caséine kappa B donne un rendement fromager exceptionnel et un format idéal pour 2 bêtes sur ~2 ha.",
    },
    jersiaise: {
      name: "Jersiaise",
      format: "380–450 kg · petit gabarit laitière record en crème",
      dairy: true,
      ugb: 0.85,
      areaMinHa: 1.0,
      areaMaxHa: 1.3,
      hayMinT: 3.0,
      hayMaxT: 3.7,
      waterMinL: 55,
      waterMaxL: 95,
      milkCompleteYearL: 4200,
      milkDaysComplete: 305,
      milkDaysShared: 280,
      sharedRatio: 0.5,
      mgGL: 58,
      tpGL: 39,
      butterRatio: 15.7,
      tommeRatio: 7.8,
      manureT: 9.5,
      note: "Reine mondiale du beurre jaune d'or (55–60 g/L MG riches en bêta-carotène). Vêlages très faciles, mais les taureaux jersiais sont réputés particulièrement dangereux : passez impérativement par l'insémination artificielle (IA) !",
    },
    froment: {
      name: "Froment du Léon",
      format: "480–550 kg · race patrimoniale bretonne calme",
      dairy: true,
      ugb: 1.0,
      areaMinHa: 1.15,
      areaMaxHa: 1.5,
      hayMinT: 3.2,
      hayMaxT: 4.0,
      waterMinL: 55,
      waterMaxL: 95,
      milkCompleteYearL: 3300,
      milkDaysComplete: 305,
      milkDaysShared: 275,
      sharedRatio: 0.5,
      mgGL: 48,
      tpGL: 35,
      butterRatio: 18.2,
      tommeRatio: 8.5,
      manureT: 10.5,
      note: "Lait doré riche en bêta-carotène (46–50 g/L MG) donnant une crème épaisse et un beurre fin très recherché. Valorise remarquablement les prairies humides ou grossières.",
    },
    dexter: {
      name: "Dexter",
      format: "280–360 kg · race mixte miniature irlandaise (0,95–1,10 m)",
      dairy: true,
      ugb: 0.65,
      areaMinHa: 0.75,
      areaMaxHa: 1.0,
      hayMinT: 2.1,
      hayMaxT: 2.7,
      waterMinL: 35,
      waterMaxL: 60,
      milkCompleteYearL: 2100,
      milkDaysComplete: 300,
      milkDaysShared: 270,
      sharedRatio: 0.5,
      mgGL: 43,
      tpGL: 35,
      butterRatio: 20.5,
      tommeRatio: 9.2,
      manureT: 7.0,
      note: "Gabarit très maniable et léger sur les sols humides (~60 % de la ration d'une grande vache). Vigilance génétique stricte : ne jamais croiser deux Dexter « pattes courtes » porteurs du gène chondrodysplasie (veau bulldog létal) !",
    },
    highland: {
      name: "Highland",
      format: "420–500 kg · allaitante rustique plein air intégral",
      dairy: false,
      ugb: 0.9,
      areaMinHa: 1.2,
      areaMaxHa: 1.6,
      hayMinT: 2.8,
      hayMaxT: 3.5,
      waterMinL: 45,
      waterMaxL: 75,
      milkCompleteYearL: 0,
      milkDaysComplete: 0,
      milkDaysShared: 0,
      sharedRatio: 0,
      mgGL: 0,
      tpGL: 0,
      butterRatio: 1,
      tommeRatio: 1,
      manureT: 8.5,
      note: "Race allaitante conçue pour le plein air 365 j/an, les landes et l'écopâturage boisé sans astreinte de traite (le veau reste sous la mère). Attention aux très longues cornes : prévoyez des couloirs et râteliers adaptés !",
    },
  };

  const CHECKLIST = [
    {
      id: "chkContention",
      label: "Cornadis bloquant acier + couloir de contention (65–80 cm) + barrières 1,40 m avec échappatoires",
    },
    {
      id: "chkWater",
      label: "Abreuvoir automatique hors gel (50–100 L/j/bête) sur zone stabilisée + abri aire paillée",
    },
    {
      id: "chkSafety",
      label: "Reproduction par IA (zéro taureau en amateur) + barrière rigide lors des soins au veau nouveau-né",
    },
    {
      id: "chkEde",
      label: "N° cheptel EDE + vétérinaire sanitaire + bouclage ≤ 20 j + passeport rose (incluant ASDA) + mouvements ≤ 7 j + prophylaxie réglementaire",
    },
  ];

  const state = {
    breed: "bretonne",
    milkingMode: "partagee",
    count: 2,
    chkContention: true,
    chkWater: true,
    chkSafety: true,
    chkEde: false,
  };

  let done = isExerciseCompletedLocal("atelier-bovins-rustiques");
  let interactions = 0;

  function fmt(n, digits = 1) {
    return n.toFixed(digits).replace(".", ",");
  }

  function markInteracted() {
    interactions += 1;
    if (!done && interactions >= 2) {
      done = true;
      recordExerciseComplete("atelier-bovins-rustiques", {
        breed: state.breed,
        milkingMode: state.milkingMode,
        count: state.count,
      });
    }
  }

  function compute(s) {
    const b = BREEDS[s.breed];
    const totalUgb = Number((b.ugb * s.count).toFixed(2));
    const areaMin = b.areaMinHa * s.count;
    const areaMax = b.areaMaxHa * s.count;
    const hayMin = b.hayMinT * s.count;
    const hayMax = b.hayMaxT * s.count;
    const waterMin = b.waterMinL * s.count;
    const waterMax = b.waterMaxL * s.count;
    const manureT = b.manureT * s.count;
    const compostT = manureT * 0.55; // ~45 % de perte de masse au compostage
    const gardenM2 = Math.round((compostT * 1000) / 3.5); // ~3,5 kg de compost mûr/m²

    let milkYearL = 0;
    let milkDayL = 0;
    let butterYearKg = 0;
    let tommeYearKg = 0;
    let milkingLabel = "Allaitante (zéro traite)";

    if (b.dairy) {
      if (s.milkingMode === "partagee") {
        milkYearL = Math.round(b.milkCompleteYearL * b.sharedRatio * s.count);
        milkDayL = milkYearL / b.milkDaysShared;
        milkingLabel = "1 traite/j le matin (veau sous la mère)";
      } else {
        milkYearL = Math.round(b.milkCompleteYearL * s.count);
        milkDayL = milkYearL / b.milkDaysComplete;
        milkingLabel = "2 traites/j complètes (305 j/an)";
      }
      butterYearKg = Math.round(milkYearL / b.butterRatio);
      tommeYearKg = Math.round(milkYearL / b.tommeRatio);
    }

    const checkedCount = CHECKLIST.filter((item) => state[item.id]).length;
    const allChecked = checkedCount === CHECKLIST.length;

    const alerts = [];
    let verdict = "ok";

    if (s.count === 1) {
      verdict = "warn";
      alerts.push("Espèce strictement grégaire : un bovin isolé stresse, beugle et force les clôtures. Prévoyez idéalement un duo (2 vaches, ou 1 vache + sa génisse/veau gardé).");
    }
    if (b.dairy && s.milkingMode === "complete" && milkDayL >= 18) {
      verdict = "warn";
      alerts.push(`Volume laitier massif (~${fmt(milkDayL, 1)} L/jour = ${Math.round(milkDayL * 7)} L/semaine !) : sans débouché fromager déclaré (DDPP/PMS) ou porcs valorisant le petit-lait, passez plutôt en traite partagée avec veau sous la mère !`);
    }
    if (!allChecked) {
      verdict = "warn";
      alerts.push(`Checklist sécurité & EDE incomplète (${checkedCount}/${CHECKLIST.length}) : ne faites JAMAIS arriver un bovin avant d'avoir installé le cornadis bloquant, l'abreuvoir hors gel et obtenu votre numéro de cheptel EDE.`);
    }
    alerts.push(b.note);
    if (b.dairy) {
      alerts.push("Calendrier vital : gestation 283–285 j · tarissement obligatoire 60 j (2 mois) avant terme · ~10 % du poids de naissance en colostrum (2–3 L pour un petit veau rustique, jusqu'à 4 L en grand gabarit) dans les 6 premières heures.");
    } else {
      alerts.push("Vêlage plein air : surveillez à distance sans jamais vous interposer entre la mère et le veau nouveau-né, et vérifiez que le veau tète son colostrum (~10 % du poids de naissance en ≤ 6 h).");
    }
    alerts.push("Rappel légal France : l'abattage hors abattoir agréé est strictement interdit pour tout bovin, même en autoconsommation familiale.");

    return {
      b,
      totalUgb,
      areaMin,
      areaMax,
      hayMin,
      hayMax,
      waterMin,
      waterMax,
      manureT,
      compostT,
      gardenM2,
      milkYearL,
      milkDayL,
      butterYearKg,
      tommeYearKg,
      milkingLabel,
      checkedCount,
      allChecked,
      alerts,
      verdict,
    };
  }

  function update() {
    const r = compute(state);
    const badge = host.querySelector("[data-badge]");
    if (badge) {
      badge.className = `lab-badge ${done ? "is-done" : ""}`;
      badge.textContent = done ? "✓ Atelier validé" : "Simulateur Bovins";
    }

    host.querySelectorAll("[data-breed]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.breed === state.breed);
    });

    const vCount = host.querySelector("[data-v-count]");
    if (vCount) {
      vCount.textContent = `${state.count} bovin${state.count > 1 ? "s" : ""} (${fmt(r.totalUgb, 2)} UGB)`;
    }

    const modeSelect = host.querySelector('[data-s="milkingMode"]');
    if (modeSelect) {
      modeSelect.disabled = !r.b.dairy;
    }

    const milkCard = r.b.dairy
      ? `
        <div class="calc-kpi">
          <span class="calc-kpi-label">Lait récolté (${escapeHtml(r.milkingLabel)})</span>
          <strong class="calc-kpi-val">${fmt(r.milkDayL, 1)} L / j</strong>
          <small>≈ ${r.milkYearL.toLocaleString("fr-FR")} L/an · ${r.b.mgGL} g/L MG · ${r.b.tpGL} g/L TP</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Potentiel Beurre OU Tomme (an)</span>
          <strong class="calc-kpi-val">${r.butterYearKg} kg beurre</strong>
          <small>≈ ${fmt(r.b.butterRatio, 1)} L/kg beurre · OU ~${r.tommeYearKg} kg de tomme (~${fmt(r.b.tommeRatio, 1)} L/kg)</small>
        </div>
      `
      : `
        <div class="calc-kpi">
          <span class="calc-kpi-label">Conduite allaitante plein air</span>
          <strong class="calc-kpi-val">0 L trait</strong>
          <small>Lait 100 % dédié au veau sous la mère · zéro astreinte de traite</small>
        </div>
        <div class="calc-kpi">
          <span class="calc-kpi-label">Valorisation principale</span>
          <strong class="calc-kpi-val">Écopâturage &amp; herbe</strong>
          <small>Débroussaillage landes/sous-bois · viande persillée 100 % herbe</small>
        </div>
      `;

    const out = host.querySelector("[data-results]");
    if (out) {
      out.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;margin:0.8rem 0 0.7rem;">
          <span style="font-size:0.9rem;"><strong>${escapeHtml(r.b.name)}</strong> — ${escapeHtml(r.b.format)}</span>
          <span class="atelier-pill ${r.allChecked ? "is-ok" : "is-warn"}">Sécurité &amp; EDE : ${r.checkedCount}/${CHECKLIST.length} validés</span>
        </div>

        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Surface minimale (prairie tournante)</span>
            <strong class="calc-kpi-val">${fmt(r.areaMin, 1)}–${fmt(r.areaMax, 1)} ha</strong>
            <small>Pour ${state.count} bête${state.count > 1 ? "s" : ""} (${fmt(r.totalUgb, 2)} UGB) · 12 paddocks conseillés</small>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Foin sec annuel &amp; Eau quotidienne</span>
            <strong class="calc-kpi-val">${fmt(r.hayMin, 1)}–${fmt(r.hayMax, 1)} t / an</strong>
            <small>Eau : <strong>${r.waterMin}–${r.waterMax} L/jour</strong> (abreuvoir hors gel !)</small>
          </div>
          ${milkCard}
          <div class="calc-kpi">
            <span class="calc-kpi-label">Fumier bovin → compost mûr (aire paillée)</span>
            <strong class="calc-kpi-val">~${fmt(r.manureT, 1)} t → ${fmt(r.compostT, 1)} t mûr</strong>
            <small>Nourrit ~${r.gardenM2.toLocaleString("fr-FR")} m² de potager bio-intensif (à 3,5 kg/m²)</small>
          </div>
        </div>

        <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
          <ul style="margin:0;padding-left:1.2rem;">
            ${r.alerts.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  }

  host.innerHTML = `
    <div class="lab-header">
      <div>
        <p class="lab-kicker">Bovins rustiques à petite échelle • Chapitre 21.6</p>
        <h3>Simulateur bovins rustiques : race, surface, lait/beurre, foin, fumier &amp; sécurité</h3>
      </div>
      <span class="lab-badge" data-badge aria-live="polite"></span>
    </div>

    <div class="choice-pills" style="margin-bottom:0.9rem;">
      ${Object.entries(BREEDS)
        .map(
          ([key, b]) =>
            `<button type="button" class="pill-btn ${state.breed === key ? "is-active" : ""}" data-breed="${key}">${escapeHtml(b.name)}</button>`
        )
        .join("")}
    </div>

    <div class="lab-controls-grid">
      <label class="lab-field">
        <span>Mode de conduite laitière</span>
        <select class="season-select" data-s="milkingMode">
          <option value="partagee" ${state.milkingMode === "partagee" ? "selected" : ""}>Traite partagée avec veau sous la mère (1×/j le matin)</option>
          <option value="complete" ${state.milkingMode === "complete" ? "selected" : ""}>Traite complète sans veau (2×/j matin &amp; soir)</option>
        </select>
      </label>
      <label class="lab-field">
        <span>Nombre de bovins adultes : <strong data-v-count></strong></span>
        <input type="range" min="1" max="4" step="1" value="${state.count}" data-r="count" />
      </label>
    </div>

    <div style="margin:0.85rem 0 0.35rem;padding:0.75rem 0.9rem;border-radius:var(--radius-sm);border:1px solid var(--rule);background:var(--paper-warm);">
      <p style="margin:0 0 0.45rem 0;font-size:0.88rem;font-weight:700;">Checklist Contention, Sécurité &amp; Cadre EDE (obligatoire avant l'arrivée) :</p>
      <div style="display:flex;flex-direction:column;gap:0.38rem;">
        ${CHECKLIST.map(
          (item) => `
            <label style="display:flex;align-items:flex-start;gap:0.5rem;font-size:0.88rem;cursor:pointer;">
              <input type="checkbox" data-c="${item.id}" ${state[item.id] ? "checked" : ""} style="margin-top:0.2rem;" />
              <span>${escapeHtml(item.label)}</span>
            </label>
          `
        ).join("")}
      </div>
    </div>

    <div data-results></div>
  `;

  host.querySelectorAll("[data-breed]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.breed = btn.dataset.breed;
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-s]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.s] = sel.value;
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-r]").forEach((inp) => {
    inp.addEventListener("input", () => {
      state[inp.dataset.r] = Number(inp.value);
      markInteracted();
      update();
    });
  });

  host.querySelectorAll("[data-c]").forEach((chk) => {
    chk.addEventListener("change", () => {
      state[chk.dataset.c] = chk.checked;
      markInteracted();
      update();
    });
  });

  update();
}
