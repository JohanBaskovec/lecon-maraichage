import {
  isExerciseCompletedLocal,
  loadGardenProfileLocal,
  recordExerciseComplete,
  saveGardenProfilePatch,
} from "./app.js";
import { restoreFocus } from "./widget-common.js";

const SPRING_CROPS = [
  {
    id: "radis",
    name: "Radis de 18 jours",
    family: "Brassicacées",
    frostSafe: true,
    kg: 3.5,
    note: "Récolté en 25–30 jours, libère la planche dès fin avril !",
  },
  {
    id: "epinard-p",
    name: "Épinard de printemps",
    family: "Amaranthacées (ex-Chénopodiacées)",
    frostSafe: true,
    kg: 2.8,
    note: "Aime la fraîcheur de mars–avril, récolte rapide avant les chaleurs.",
  },
  {
    id: "pois",
    name: "Petit pois nain",
    family: "Fabacées",
    frostSafe: true,
    kg: 2.5,
    note: "Rustique dès mars ; en laissant ses racines (et fanes en paillis) en terre, il restitue un petit reliquat d'azote pour la suite !",
  },
  {
    id: "tomate-mars",
    name: "Tomate en pleine terre dès mars",
    family: "Solanacées",
    frostSafe: false,
    kg: 0,
    note: "Piège météo : la tomate gèle dès 0 °C ! Jamais avant mi-mai sans serre.",
  },
];

const SUMMER_CROPS = [
  {
    id: "haricot",
    name: "Haricot vert nain",
    family: "Fabacées",
    heatSafe: true,
    nitrogenBonus: true,
    kg: 4.5,
    note: "Semé mi-mai en sol chaud ; en coupant ses tiges au ras après récolte, ses racines nourrissent le sol et laissent un petit reliquat d'azote !",
  },
  {
    id: "courgette",
    name: "Courgette précoce non coureuse (2 pieds)",
    family: "Cucurbitacées",
    heatSafe: true,
    nitrogenBonus: false,
    kg: 9.5,
    note: "Plantée en godet dès mi-mai, elle produit généreusement de fin juin à fin août puis cède la place au semis d'automne en fin de cycle.",
  },
  {
    id: "laitue-ete",
    name: "Laitue batavia d'été",
    family: "Astéracées",
    heatSafe: true,
    nitrogenBonus: false,
    kg: 4.0,
    note: "Pousse bien en été sous paillis frais et arrosage régulier.",
  },
  {
    id: "radis-ete",
    name: "Radis en plein juillet caniculaire",
    family: "Brassicacées",
    heatSafe: false,
    nitrogenBonus: false,
    kg: 1.0,
    note: "En pleine chaleur sèche, le radis devient très piquant, creux et attire les altises.",
  },
];

const AUTUMN_CROPS = [
  {
    id: "mache",
    name: "Mâche & épinard d'hiver",
    family: "Caprifoliacées / Amaranthacées",
    winterSafe: true,
    kg: 2.6,
    note: "Semés fin août–septembre : résistent au gel et nourrissent vos saladiers tout l'hiver !",
  },
  {
    id: "phacelie",
    name: "Engrais vert Phacélie",
    family: "Boraginacées",
    winterSafe: true,
    kg: 0,
    note: "Protège la terre de la pluie d'hiver, nourrit les abeilles d'automne et forme un paillis gratuit.",
  },
  {
    id: "navet-automne",
    name: "Navet d'automne / Chou chinois",
    family: "Brassicacées",
    winterSafe: true,
    kg: 5.0,
    note: "Adore les nuits fraîches d'automne (attention : même famille que le radis !).",
  },
  {
    id: "haricot-oct",
    name: "Haricot vert semé en septembre",
    family: "Fabacées",
    winterSafe: false,
    kg: 0,
    note: "Piège météo : trop tard ! Les premières gelées d'octobre tuent le plant avant la récolte.",
  },
];

function evaluatePlan(sId, uId, aId) {
  const s = SPRING_CROPS.find((c) => c.id === sId);
  const u = SUMMER_CROPS.find((c) => c.id === uId);
  const a = AUTUMN_CROPS.find((c) => c.id === aId);

  const climateOk = s.frostSafe && u.heatSafe && a.winterSafe;
  const fams = [s.family, u.family, a.family];
  // Check no exact family match and no overlapping Amaranthacées
  const noOverlap =
    s.family !== u.family &&
    u.family !== a.family &&
    s.family !== a.family &&
    !(s.family.includes("Amaranthacées") && a.family.includes("Amaranthacées"));

  const totalKg = Math.round((s.kg + u.kg + a.kg) * 10) / 10;
  const valid = climateOk && noOverlap;

  const issues = [];
  if (!s.frostSafe) issues.push(`Printemps : ${s.note}`);
  if (!u.heatSafe) issues.push(`Été : ${u.note}`);
  if (!a.winterSafe) issues.push(`Automne-Hiver : ${a.note}`);
  if (!noOverlap) {
    issues.push(
      `Rotation : deux cultures de la même famille se succèdent sur la même planche dans la même année (${fams.join(" → ")}). Variez les familles !`
    );
  }

  return { s, u, a, climateOk, noOverlap, totalKg, valid, issues };
}

function mountSaisonWidget() {
  const host = document.querySelector('[data-widget="planificateur-saison"]');
  if (!host) return;

  let springId = "tomate-mars";
  let summerId = "radis-ete";
  let autumnId = "haricot-oct";
  const saved = loadGardenProfileLocal();
  if (saved.season_plan_json) {
    try {
      const parsed = JSON.parse(saved.season_plan_json);
      if (SPRING_CROPS.some((c) => c.id === parsed.spring)) springId = parsed.spring;
      if (SUMMER_CROPS.some((c) => c.id === parsed.summer)) summerId = parsed.summer;
      if (AUTUMN_CROPS.some((c) => c.id === parsed.autumn)) autumnId = parsed.autumn;
    } catch {}
  }

  let done = isExerciseCompletedLocal("planificateur-saison");
  let checkedOnce = false;
  let savedNote = "";

  function render(focusSelector = null) {
    const res = evaluatePlan(springId, summerId, autumnId);

    host.innerHTML = `
      <div class="lab-header">
        <div>
          <p class="lab-kicker">Atelier pratique • Planche permanente 80 cm × 4 m (3,2 m²)</p>
          <h3>Composez 3 cultures successives sur une année</h3>
        </div>
        <span class="lab-badge ${done ? "is-done" : ""}" id="saison-badge" aria-live="polite">
          ${done ? "✓ Plan de saison validé" : "À planifier"}
        </span>
      </div>

      <p class="lab-intro">
        Choisissez une culture pour chaque saison afin de respecter <strong>le climat</strong>,
        enchaîner <strong>3 familles botaniques différentes</strong> et garder votre planche couverte jusqu'à l'hiver.
      </p>

      <div class="season-slots">
        <div class="season-slot">
          <p class="season-slot-head">1. Printemps <span>Mars → mai</span></p>
          <select id="sel-spring" class="season-select" aria-label="Culture de printemps">
            ${SPRING_CROPS.map(
              (c) => `<option value="${c.id}" ${c.id === springId ? "selected" : ""}>${c.name} (${c.family})</option>`
            ).join("")}
          </select>
          <p class="season-note">${res.s.note}</p>
        </div>

        <div class="season-slot">
          <p class="season-slot-head">2. Été <span>Mi-mai → fin août</span></p>
          <select id="sel-summer" class="season-select" aria-label="Culture d'été">
            ${SUMMER_CROPS.map(
              (c) => `<option value="${c.id}" ${c.id === summerId ? "selected" : ""}>${c.name} (${c.family})</option>`
            ).join("")}
          </select>
          <p class="season-note">${res.u.note}</p>
        </div>

        <div class="season-slot">
          <p class="season-slot-head">3. Automne-Hiver <span>Fin août–septembre → hiver</span></p>
          <select id="sel-autumn" class="season-select" aria-label="Culture d'automne-hiver">
            ${AUTUMN_CROPS.map(
              (c) => `<option value="${c.id}" ${c.id === autumnId ? "selected" : ""}>${c.name} (${c.family})</option>`
            ).join("")}
          </select>
          <p class="season-note">${res.a.note}</p>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-card ${res.climateOk ? "is-good" : "is-bad"}">
          <span>Saisons &amp; gel</span>
          <strong>${res.climateOk ? "✓ Adapté" : "✗ Risque"}</strong>
        </div>
        <div class="kpi-card ${res.noOverlap ? "is-good" : "is-bad"}">
          <span>3 familles distinctes</span>
          <strong>${res.noOverlap ? "✓ Respecté" : "✗ Doublon"}</strong>
        </div>
        <div class="kpi-card ${res.climateOk ? "is-good" : "is-bad"}">
          <span>Récolte estimée (3,2 m²)</span>
          <strong>${res.climateOk ? `~${res.totalKg.toLocaleString("fr-FR")} kg` : "Compromise"}</strong>
        </div>
      </div>

      <div class="lab-actions-row no-print">
        <button type="button" class="btn btn-primary" id="saison-validate">Valider mon plan de saison</button>
        <button type="button" class="btn btn-secondary" id="saison-save">Enregistrer dans Mon Potager</button>
        <button type="button" class="btn btn-secondary" id="saison-print">Imprimer ce plan</button>
      </div>
      ${savedNote ? `<p class="plan-saved-note" role="status">${savedNote}</p>` : ""}

      <div aria-live="polite">
        ${
          checkedOnce
            ? `<div class="lab-diagnosis ${res.valid ? "is-ok" : "is-warn"}">
                 ${
                   res.valid
                     ? `<p><strong>Magnifique succession annuelle !</strong> Sur une seule petite planche de 3,2 m², vous enchaînez
                        <strong>${res.s.name}</strong> → <strong>${res.u.name}</strong> → <strong>${res.a.name}</strong>
                        pour environ <strong>${res.totalKg.toLocaleString("fr-FR")} kg</strong> de récoltes bio${
                          res.a.id === "phacelie" ? " tout en régénérant votre sol l'hiver avec la phacélie" : ""
                        }${
                          res.u.nitrogenBonus || res.s.id === "pois"
                            ? " — avec en bonus un petit reliquat d'azote restitué au sol par les racines de Fabacées !"
                            : " !"
                        }</p>`
                     : `<p><strong>Votre plan demande quelques ajustements :</strong></p>
                        <ul class="rot-error-list">${res.issues.map((i) => `<li>${i}</li>`).join("")}</ul>`
                 }
               </div>`
            : ""
        }
      </div>
    `;

    host.querySelector("#sel-spring")?.addEventListener("change", (e) => {
      springId = e.target.value;
      savedNote = "";
      render("#sel-spring");
    });
    host.querySelector("#sel-summer")?.addEventListener("change", (e) => {
      summerId = e.target.value;
      savedNote = "";
      render("#sel-summer");
    });
    host.querySelector("#sel-autumn")?.addEventListener("change", (e) => {
      autumnId = e.target.value;
      savedNote = "";
      render("#sel-autumn");
    });

    host.querySelector("#saison-validate")?.addEventListener("click", () => {
      checkedOnce = true;
      const latest = evaluatePlan(springId, summerId, autumnId);
      if (latest.valid && !done) {
        done = true;
        recordExerciseComplete("planificateur-saison", {
          spring: springId,
          summer: summerId,
          autumn: autumnId,
          kg: latest.totalKg,
        });
      }
      render("#saison-validate");
    });

    host.querySelector("#saison-save")?.addEventListener("click", async () => {
      const latest = evaluatePlan(springId, summerId, autumnId);
      await saveGardenProfilePatch({
        season_plan_json: JSON.stringify({
          spring: springId,
          summer: summerId,
          autumn: autumnId,
          springName: latest.s.name,
          summerName: latest.u.name,
          autumnName: latest.a.name,
        }),
      });
      savedNote = "✓ Succession enregistrée dans votre Carnet (« Mon Potager »).";
      render("#saison-save");
    });

    host.querySelector("#saison-print")?.addEventListener("click", () => window.print());

    restoreFocus(host, focusSelector);
  }

  render();
}

document.addEventListener("DOMContentLoaded", mountSaisonWidget);
