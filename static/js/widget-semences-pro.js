import { escapeHtml, isExerciseCompletedLocal, recordExerciseComplete } from "./app.js";

const host = document.querySelector('[data-widget="atelier-semences-pro"]');

if (host) {
  const SPECIES = [
    {
      id: "tomate",
      name: "Tomate (Solanum lycopersicum)",
      level: "Facile • Autogame",
      pollination: "Autogame (fleur fermée ; léger risque d'allogamie sur variétés anciennes à stigmate saillant)",
      isolation: "3 à 15 m (ou sachet d'organza sur 2 bouquets avant ouverture)",
      minPlants: "5 à 15 plants sains",
      cycle: "Annuelle",
      method: "Voie humide : fermentation 2–4 jours dans l'eau à 22 °C, rinçage par décantation, séchage sur céramique.",
      longevity: "5 à 8 ans (jusqu'à 10 ans en bocal hermétique au froid sec 4–10 °C)",
      trap: "Ne pas laisser fermenter > 5 jours sinon les graines commencent à germer dans le bocal !",
    },
    {
      id: "haricot",
      name: "Haricot & Petit pois (Fabacées)",
      level: "Très facile • Autogame stricte",
      pollination: "Autogame stricte (fécondation avant l'ouverture de la fleur)",
      isolation: "2 à 5 m entre variétés (250 à 500 m pour le haricot d'Espagne Phaseolus coccineus, très allogame !)",
      minPlants: "10 à 20 plants sains",
      cycle: "Annuelle",
      method: "Voie sèche : laisser les gousses sécher complètement sur pied, écosser, test de craquement (< 12 % d'humidité), puis 48–72 h au congélateur (−18 °C) en bocal hermétique anti-bruches (laisser revenir à température ambiante bocal FERMÉ 12–24 h avant ouverture pour éviter toute condensation !).",
      longevity: "3 à 5 ans",
      trap: "Récolter des gousses encore vertes/molles OU ouvrir le bocal encore glacé (condensation fatale) détruit la faculté germinative : attendez le stade « parchemin craquant » et réchauffez bocal fermé.",
    },
    {
      id: "laitue",
      name: "Laitue (Lactuca sativa)",
      level: "Facile • Autogame",
      pollination: "Autogame à 98 %",
      isolation: "3 à 6 m entre deux variétés en fleurs",
      minPlants: "6 à 12 plants (sélectionner les DERNIERS à monter !)",
      cycle: "Annuelle",
      method: "Secouer chaque matin la hampe florale dans un grand sac en papier dès l'apparition des aigrettes blanches, puis vanner au souffle doux.",
      longevity: "3 à 5 ans",
      trap: "Piège classique : ne JAMAIS garder les graines du premier pied qui monte en fleur !",
    },
    {
      id: "courge",
      name: "Courge / Courgette (Cucurbita)",
      level: "Intermédiaire • Allogame (insectes)",
      pollination: "Allogame stricte par abeilles & bourdons",
      isolation: "500 m à 1 km entre variétés de la MÊME espèce (C. pepo et C. maxima ne se croisent pas entre elles, mais C. moschata peut occasionnellement se croiser avec C. maxima) OU pollinisation manuelle au ruban",
      minPlants: "6 à 12 plants (ou 1 à 3 pieds en pollinisation manuelle soignée)",
      cycle: "Annuelle",
      method: "Laisser le fruit mûrir à fond + 1 mois de post-maturation après récolte, laver les graines à l'eau claire (sans fermentation) et sécher à l'ombre.",
      longevity: "5 à 8 ans",
      trap: "DANGER TOXICITÉ : un croisement courgette × coloquinte amère donne des fruits toxiques (cucurbitacine). Ne jamais consommer une courge maison amère !",
    },
    {
      id: "chou",
      name: "Choux (Brassica oleracea)",
      level: "Expert • Allogame bisannuelle",
      pollination: "Allogame stricte par insectes (auto-incompatibilité)",
      isolation: "800 m à 1,5 km entre TOUS les choux oleracea (kale, brocoli, chou-fleur, cabus, Bruxelles se croisent tous entre eux !)",
      minPlants: "20 à 40 porte-graines (éviter la consanguinité)",
      cycle: "Bisannuelle avec vernalisation hivernale (sauf brocoli et chou-fleur d'été, annuels)",
      method: "Récolter les siliques sèches avant éclatement, battre dans un drap et vanner.",
      longevity: "4 à 6 ans",
      trap: "Brocoli, kale, chou-fleur et chou de Bruxelles sont la MÊME espèce : un seul type en fleurs à la fois par jardin !",
    },
    {
      id: "carotte",
      name: "Carotte (Daucus carota)",
      level: "Expert • Bisannuelle + cousine sauvage",
      pollination: "Allogame stricte (mouches, syrphes, abeilles)",
      isolation: "800 m à 1,5 km (y compris des CAROTTES SAUVAGES des bords de route !) ou cage d'isolement grillagée",
      minPlants: "30 à 50 racines sélectionnées et replantées au printemps 2",
      cycle: "Bisannuelle (stockage en sable l'hiver puis replantation)",
      method: "Récolter uniquement les ombelles primaires et secondaires (les plus vigoureuses), frotter à sec pour ébarber et vanner.",
      longevity: "3 à 4 ans",
      trap: "Croisement quasi certain avec les carottes sauvages sans cage d'isolement : donne des racines blanches et ligneuses.",
    },
    {
      id: "poireau",
      name: "Poireau & Oignon (Allium)",
      level: "Expert • Bisannuelle",
      pollination: "Allogame par insectes (abeilles, bourdons)",
      isolation: "500 m à 1 km entre variétés de la même espèce (le poireau ne se croise pas avec l'oignon)",
      minPlants: "20 à 40 porte-graines",
      cycle: "Bisannuelle",
      method: "Couper les boules florales dès que les capsules noires s'ouvrent, finir de sécher sur drap 2 semaines, battre et vanner.",
      longevity: "1 à 2 ans seulement ! (faible longévité)",
      trap: "Les graines d'Allium perdent vite leur pouvoir germinatif : à ressemer impérativement dans les 18 à 24 mois !",
    },
  ];

  let selectedId = "tomate";
  let visited = new Set(["tomate"]);
  let done = isExerciseCompletedLocal("atelier-semences-pro");

  function render() {
    const sp = SPECIES.find((x) => x.id === selectedId) || SPECIES[0];
    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Configurateur semencier • Chapitre 12.3</p>
          <h3>Isolement, population minimale &amp; protocole par espèce (${visited.size}/${SPECIES.length} consultée${visited.size > 1 ? "s" : ""})</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" aria-live="polite">
          ${done ? "✓ Protocole validé" : escapeHtml(sp.level)}
        </span>
      </div>

      <div class="lab-tabs" role="tablist" aria-label="Choisir une espèce potagère">
        ${SPECIES.map(
          (s) => `
          <button type="button" role="tab" aria-selected="${s.id === selectedId ? "true" : "false"}" class="btn ${s.id === selectedId ? "btn-primary" : "btn-secondary"}" data-sp="${s.id}">
            ${visited.has(s.id) ? "✓ " : ""}${escapeHtml(s.name.split("(")[0].trim())}
          </button>`
        ).join("")}
      </div>

      <div class="lab-scenario-box">
        <h4>${escapeHtml(sp.name)} — <span class="muted">${escapeHtml(sp.cycle)}</span></h4>
        <div class="calc-kpi-grid">
          <div class="calc-kpi">
            <span class="calc-kpi-label">Isolement requis</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem">${escapeHtml(sp.isolation)}</strong>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Population minimale</span>
            <strong class="calc-kpi-val" style="font-size:1.05rem">${escapeHtml(sp.minPlants)}</strong>
          </div>
          <div class="calc-kpi">
            <span class="calc-kpi-label">Longévité au sec (4–10 °C)</span>
            <strong class="calc-kpi-val">${escapeHtml(sp.longevity)}</strong>
          </div>
        </div>
        <p><strong>Pollinisation :</strong> ${escapeHtml(sp.pollination)}</p>
        <p><strong>Extraction &amp; nettoyage :</strong> ${escapeHtml(sp.method)}</p>
        <div class="lab-feedback is-warn">
          <strong>Piège à éviter :</strong> ${escapeHtml(sp.trap)}
        </div>
      </div>

      <div class="lab-actions-row">
        <button type="button" class="btn btn-primary" data-validate ${visited.size < 3 && !done ? "disabled" : ""}>
          ${done ? "✓ Compétence semencière validée" : visited.size >= 3 ? "Valider ma maîtrise des protocoles semenciers" : `Consultez au moins 3 espèces (${visited.size}/3)`}
        </button>
      </div>
    `;

    host.querySelectorAll("[data-sp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedId = btn.dataset.sp;
        visited.add(selectedId);
        render();
      });
    });

    host.querySelector("[data-validate]")?.addEventListener("click", async () => {
      if (visited.size < 3 || done) return;
      done = true;
      await recordExerciseComplete("atelier-semences-pro");
      render();
    });
  }

  render();
}
