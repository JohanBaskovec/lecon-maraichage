import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";
import { restoreFocus } from "./widget-common.js";

const host = document.querySelector('[data-widget="atelier-reglementation-animaux"]');

if (host) {
  let state = {
    poules: true,
    abeilles: false,
    ruminants: false,
    equides: false,
    mode: "autoconso", // autoconso | vente
    context: "campagne", // bourg | campagne
  };
  let done = isExerciseCompletedLocal("atelier-reglementation-animaux");
  let interactions = 0;

  function compute(s) {
    const steps = [];
    const warnings = [];
    const isSale = s.mode === "vente";

    if (s.context === "bourg") {
      warnings.push("Zone urbaine / lotissement : vérifiez le PLU de la mairie et votre règlement de lotissement (coqs, odeurs, ruminants souvent restreints).");
    }

    if (s.abeilles) {
      steps.push("Abeilles : déclaration annuelle NAPI obligatoire dès la 1ʳᵉ ruche (1ᵉʳ septembre–31 décembre), traitement Varroa autorisé et distances préfectorales (ou haie/palissade continue ≥ 2 m).");
      if (isSale) {
        steps.push("Vente de miel : numéro SIRET, miellerie propre conforme hygiène, cahier de miellerie et étiquetage complet (poids net, DDM, lot, origine, adresse) — rappel ANSES/OMS : jamais de miel aux nourrissons < 1 an (botulisme infantile).");
      } else {
        steps.push("Consommation familiale de miel (ANSES / OMS) : ne JAMAIS donner de miel aux nourrissons de moins de 1 an (risque de botulisme infantile).");
      }
    }

    if (s.poules) {
      steps.push(
        isSale
          ? "Volailles (activité commerciale) : dès le 1ᵉʳ œuf ou animal vendu, ce n'est plus une basse-cour familiale — déclaration d'élevage (EDE/DDPP), registre et biosécurité grippe aviaire obligatoires."
          : "Volailles (autoconsommation) : déclaration en mairie obligatoire pour toute détention en plein air (Cerfa 15472), respect des arrêtés biosécurité grippe aviaire (mise à l'abri en période à risque) ; ≤ 50 volailles en basse-cour familiale stricte."
      );
      if (isSale) {
        steps.push("Vente directe d'œufs : déclaration DDPP, ne jamais laver les œufs à l'eau ; dispense de centre d'emballage jusqu'à 250 poules en vente directe au consommateur final ; dispense de marquage coquille jusqu'à 250 poules à la ferme et ≤ 50 poules sur marché public local (marquage obligatoire de 51 à 250 poules sur marché local).");
        steps.push("Vente de viande (volailles/lapins) : abattoir agréé ou salle d'abattage à la ferme déclarée (EANA) obligatoire — jamais d'abattage familial pour la vente ou le don à des tiers !");
      } else {
        steps.push("Autoconsommation œufs/volailles/lapins : ne pas laver les œufs à l'eau ; abattage familial (Code rural art. R. 214-73) strictement réservé au foyer (zéro vente ni don gratuit à des tiers) avec étourdissement préalable + saignée immédiate obligatoires.");
      }
    }

    if (s.ruminants) {
      steps.push("Ovins / caprins / bovins / porcs : déclaration obligatoire à l'EDE dès le 1ᵉʳ animal, identification (2 boucles dont 1 électronique + recensement annuel pour ovins/caprins ; 2 boucles + passeport pour bovins ; tatouage/boucle pour porcs) et registre d'élevage ; vétérinaire sanitaire obligatoire dès le 1ᵉʳ bovin, ovin ou caprin (et dès 1 porc reproducteur ou 2 porcs charcutiers, arrêté du 23 juillet 2012) ; prophylaxies obligatoires dès le 1ᵉʳ bovin, dès 6 ovins/caprins de plus de 6 mois — ou dès le 1ᵉʳ ovin/caprin en cas de vente de lait/fromages (brucellose, arrêté du 10 octobre 2013).");
      if (isSale) {
        steps.push("Vente de lait cru / fromages : déclaration DDPP (plus autorisation préfectorale spécifique, cheptel officiellement indemne, refroidissement < 4 °C et DLC 72 h pour le lait cru liquide ; voire agrément sanitaire), fromagerie conforme Paquet Hygiène (CE 852/853), PMS et autocontrôles Listeria / Salmonella / E. coli / Staphylococcus.");
        steps.push("Vente de viande (agneaux, chevreaux, veaux, porcs) : passage en abattoir agréé 100 % obligatoire.");
      } else {
        steps.push("Abattage familial (Code rural art. R. 214-73) : strictement INTERDIT pour les bovins (abattoir agréé obligatoire même en autoconsommation !) ; autorisé uniquement pour ovins, caprins et porcins élevés sur place, pour la consommation stricte du foyer (zéro vente ni don à des tiers), avec étourdissement + saignée immédiate obligatoires (règlement CE 1099/2009).");
        warnings.push("Ruminants : même en autoconsommation, les obligations EDE, bouclage, registre d'élevage et désignation d'un vétérinaire sanitaire s'appliquent dès le 1ᵉʳ bovin, ovin ou caprin (prophylaxie brucellose dès 6 ovins/caprins > 6 mois) ; gardez toujours au moins 2 animaux (espèce grégaire).");
      }
    }

    if (s.equides) {
      steps.push("Équidés (âne / cheval) : puce électronique + livret SIRE (IFCE) + déclaration de lieu de détention obligatoire + registre d'élevage (vétérinaire sanitaire obligatoire dès 3 équidés) + assurance responsabilité civile spécifique (et abattage familial strictement interdit).");
    }

    const hasLivestockWithManure = s.poules || s.ruminants || s.equides;
    if (!s.poules && !s.abeilles && !s.ruminants && !s.equides) {
      warnings.push("Cochez au moins une espèce ci-dessus pour générer votre liste de contrôle réglementaire et sanitaire.");
    } else if (hasLivestockWithManure) {
      steps.push("Fumiers & bien-être : stockage des fumiers à ≥ 35 m des cours d'eau/puits (RSD), eau propre, abri sec et soins vétérinaires obligatoires.");
    } else {
      steps.push("Bien-être apicole : abreuvoir propre à galets proche du rucher, réserves hivernales suffisantes et suivi sanitaire Varroa obligatoire.");
    }

    return { steps, warnings, verdict: warnings.length > 0 ? "warn" : "ok" };
  }

  function render(focusSelector = null) {
    const r = compute(state);
    const hasSpecies = state.poules || state.abeilles || state.ruminants || state.equides;
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Assistant réglementaire • Chapitre 25.10</p>
          <h3>Assistant réglementaire &amp; sanitaire (France)</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">${done ? "✓ Atelier validé" : "Liste de contrôle interactive"}</span>
      </div>

      <div class="lab-checks-row" style="display:flex;flex-wrap:wrap;gap:0.75rem 1.25rem;margin:0.5rem 0 0.9rem;">
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="poules" ${state.poules ? "checked" : ""} />
          <span>Volailles / lapins (œufs, viande)</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="abeilles" ${state.abeilles ? "checked" : ""} />
          <span>Abeilles (miel, cire)</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="ruminants" ${state.ruminants ? "checked" : ""} />
          <span>Ruminants (chèvres, brebis, vaches)</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.94rem;cursor:pointer;">
          <input type="checkbox" data-c="equides" ${state.equides ? "checked" : ""} />
          <span>Équidés (âne / cheval)</span>
        </label>
      </div>

      <div class="lab-controls-grid">
        <label class="lab-field">
          <span>Destination des produits</span>
          <select class="season-select" data-s="mode">
            <option value="autoconso" ${state.mode === "autoconso" ? "selected" : ""}>Autoconsommation familiale stricte (zéro vente)</option>
            <option value="vente" ${state.mode === "vente" ? "selected" : ""}>Vente directe (ferme, marché, AMAP, paniers)</option>
          </select>
        </label>
        <label class="lab-field">
          <span>Contexte d'urbanisme</span>
          <select class="season-select" data-s="context">
            <option value="campagne" ${state.context === "campagne" ? "selected" : ""}>Zone rurale / agricole</option>
            <option value="bourg" ${state.context === "bourg" ? "selected" : ""}>Bourg, zone pavillonnaire ou lotissement</option>
          </select>
        </label>
      </div>

      <div class="lab-diagnosis ${r.verdict === "warn" ? "is-warn" : "is-ok"}" style="margin-top:0.85rem;" aria-live="polite">
        ${r.warnings.length ? `<p style="margin:0 0 0.5rem;"><strong>Points de vigilance :</strong> ${r.warnings.map((w) => escapeHtml(w)).join(" · ")}</p>` : ""}
        ${r.steps.length ? `<p style="margin:0 0 0.35rem;"><strong>Démarches &amp; règles obligatoires (${r.steps.length}) :</strong></p><ul style="margin:0;padding-left:1.2rem;">${r.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join("")}</ul>` : ""}
      </div>

      <div class="lab-footer-actions" style="margin-top:0.9rem;display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap;">
        <button type="button" class="btn ${done ? "btn-completed" : "btn-primary"}" data-action="validate" ${!hasSpecies && !done ? "disabled" : ""}>
          ${done ? "✓ Liste de contrôle réglementaire validée" : "Valider ma liste de contrôle réglementaire"}
        </button>
      </div>
    `;

    host.querySelectorAll("[data-c]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const key = chk.dataset.c;
        state[key] = chk.checked;
        interactions += 1;
        render(`[data-c="${key}"]`);
      });
    });
    host.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const key = sel.dataset.s;
        state[key] = sel.value;
        interactions += 1;
        render(`[data-s="${key}"]`);
      });
    });
    host.querySelector('[data-action="validate"]')?.addEventListener("click", () => {
      if (!hasSpecies) return;
      if (!done) {
        done = true;
        recordExerciseComplete("atelier-reglementation-animaux", { mode: state.mode, interactions });
        render('[data-action="validate"]');
      }
    });
    restoreFocus(host, focusSelector);
  }

  render();
}
