import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "cul-noir",
    title: "Cas 1 — Dessous noir, sec et enfoncé sur des tomates allongées",
    scene:
      "Sur vos tomates Cornue des Andes, le feuillage est bien vert mais le bout inférieur de plusieurs fruits présente une plaque brun-noir dure et tannée après une semaine très chaude.",
    options: [
      {
        label: "Nécrose apicale (« cul noir ») : trouble physiologique lié à un arrosage irrégulier → pailler épais et régulariser l'eau",
        ok: true,
        feedback:
          "Parfait ! Aucun champignon ici : l'irrégularité d'arrosage empêche le calcium d'arriver au bout du fruit. Inutile de pulvériser du cuivre !",
      },
      {
        label: "Mildiou foudroyant : arracher aussitôt tous les pieds et traiter le sol à la bouillie bordelaise",
        ok: false,
        feedback:
          "Erreur très fréquente ! Le mildiou tache d'abord les feuilles et fait des plages bosselées sur les flancs du fruit, pas une plaque sèche centrée en bas.",
      },
      {
        label: "Attaque d'oïdium : pulvériser du bicarbonate sur les fruits en plein soleil",
        ok: false,
        feedback:
          "L'oïdium forme un feutrage blanc farineux sur les feuilles, et une pulvérisation en plein soleil brûlerait la plante.",
      },
    ],
  },
  {
    id: "alternariose",
    title: "Cas 2 — Taches rondes en « cible » avec halo jaune sur les feuilles basses",
    scene:
      "Fin juillet, les vieilles feuilles tout en bas de vos tomates portent des ronds bruns concentriques bordés de jaune. Pas de duvet blanc au revers, le haut du pied reste vigoureux.",
    options: [
      {
        label: "Alternariose : retirer proprement les feuilles basses par temps sec, pailler et continuer les récoltes",
        ok: true,
        feedback:
          "Exact ! Les anneaux concentriques en cible + halo jaune signent l'alternariose. En retirant les feuilles basses contaminées, le pied produit jusqu'en automne.",
      },
      {
        label: "Carence en azote : apporter immédiatement un arrosoir entier de purin d'ortie pur sur les feuilles",
        ok: false,
        feedback:
          "Ce sont des taches d'alternariose (pas une carence en azote), et le purin d'ortie pur — alcalin et salin, tout en restant pauvre en azote — brûlerait aussitôt le feuillage par choc osmotique !",
      },
      {
        label: "Virus incurable : brûler tout le potager et ne plus cultiver de légumes pendant dix ans",
        ok: false,
        feedback:
          "N'exagérons rien ! L'alternariose évolue lentement et se maîtrise très bien par l'effeuillage sanitaire, le paillage et la rotation.",
      },
    ],
  },
  {
    id: "oidium",
    title: "Cas 3 — Poudre blanche farineuse sur les grandes feuilles de courgettes en août",
    scene:
      "Après des journées brûlantes et des nuits fraîches d'août, les vieilles feuilles de vos courgettes se couvrent d'une poudre blanche sur le dessus, tandis que le cœur émet de nouvelles feuilles vertes.",
    options: [
      {
        label: "Oïdium : arroser régulièrement au pied sous paillis, supprimer les feuilles très atteintes (et spécialité AMM/EAJ à base de bicarbonate de potassium le soir si besoin, sans savon noir)",
        ok: true,
        feedback:
          "Bravo ! L'oïdium profite du stress hydrique aux racines et de l'air humide nocturne. Garder la courgette bien hydratée au pied lui permet de poursuivre sa production (et le KHCO₃ autorisé en biocontrôle s'utilise toujours seul, sans savon noir).",
      },
      {
        label: "Mildiou de la courgette : arrêter totalement d'arroser pendant deux semaines pour assécher la plante",
        ok: false,
        feedback:
          "Piège inverse : le stress hydrique aux racines aggrave justement l'oïdium ! Il faut arroser au pied (pas sur les feuilles) et pailler.",
      },
      {
        label: "Ponte de pucerons : frotter chaque feuille au savon noir pur en plein midi",
        ok: false,
        feedback:
          "Le feutrage blanc farineux est un champignon (oïdium), pas des pucerons, et le savon noir pur au soleil brûlerait la feuille.",
      },
    ],
  },
  {
    id: "mildiou",
    title: "Cas 4 — Taches brun-olive huileuses + fin duvet blanc au revers après 3 jours de pluie",
    scene:
      "Après un épisode doux et pluvieux de juillet, plusieurs feuilles de tomates montrent des taches irrégulières gris-brun qui s'étendent vite, avec un léger duvet blanchâtre dessous.",
    options: [
      {
        label: "Mildiou (oomycète) : supprimer dès le retour du sec les feuilles/tiges touchées hors de la planche et aérer/abriter le feuillage",
        ok: true,
        feedback:
          "Diagnostic exact ! Le duvet pâle au revers par temps humide confirme le mildiou. L'assainissement rapide par temps sec et la mise au sec du feuillage limitent l'extension.",
      },
      {
        label: "Simple coup de soleil : arroser abondamment tout le feuillage au jet le soir pour le rafraîchir",
        ok: false,
        feedback:
          "Arroser le feuillage le soir offrirait 12 heures d'eau liquide aux spores de Phytophthora infestans : le plant serait détruit en quelques jours.",
      },
      {
        label: "Carence en fer : enterrer des clous rouillés au pied des tomates",
        ok: false,
        feedback:
          "Une carence en fer jaunit les jeunes feuilles du haut entre les nervures, sans taches brunes ni duvet blanc au revers.",
      },
    ],
  },
  {
    id: "montaison",
    title: "Cas 5 — Vos laitues s'allongent en cône pointu avec des boutons jaunes fin juin",
    scene:
      "Alors qu'elles devaient former une belle pomme ronde, vos laitues de printemps montent brusquement en tige verticale de 40 cm après trois jours à 30 °C.",
    options: [
      {
        label: "Montaison précoce (stress chaleur + jours longs) : récolter aussitôt ce qui reste tendre et semer une variété d'été à mi-ombre fraîche",
        ok: true,
        feedback:
          "Exact ! C'est une réponse hormonale normale à la chaleur et aux jours longs. Choisir des variétés résistantes (batavia, romaine) et ombrer l'été règle le souci.",
      },
      {
        label: "Hernie du chou : chauler fortement toute la planche pour remonter le pH",
        ok: false,
        feedback:
          "La laitue est une Astéracée (pas une Brassicacée) et la hernie du chou fait faner les plants sans les faire monter en fleur.",
      },
      {
        label: "Attaque de mineuses : poser un filet anti-insectes pour forcer la laitue à redescendre",
        ok: false,
        feedback:
          "Une fois la hampe florale déclenchée, le processus est irréversible — aucun filet ne la fera redevenir une pomme.",
      },
    ],
  },
  {
    id: "eclatement",
    title: "Cas 6 — De belles tomates rouges se fendent en cercles près du pédoncule",
    scene:
      "Vous avez oublié d'arroser 6 jours par temps sec, puis un gros orage d'été a déversé 35 mm d'eau en une soirée : le lendemain, plusieurs tomates mûres sont fendues.",
    options: [
      {
        label: "Éclatement hydrique (trouble physiologique) : consommer vite les fruits fendus, pailler et lisser les arrosages",
        ok: true,
        feedback:
          "Juste ! L'afflux brutal d'eau gonfle la pulpe plus vite que la peau durcie par la sécheresse. Cueillir les fruits mûrs avant un orage évite aussi la casse.",
      },
      {
        label: "Morsures de limaces volantes : épandre du phosphate ferrique sur les grappes",
        ok: false,
        feedback:
          "Des fentes nettes en cercle ou en étoile autour du pédoncule après une grosse pluie sont typiques d'un à-coup hydrique, pas d'un ravageur.",
      },
      {
        label: "Excès de potassium dans le compost : retirer tout le paillis autour des pieds",
        ok: false,
        feedback:
          "Retirer le paillis aggraverait les variations d'humidité du sol ! Le paillage épais est justement la meilleure assurance contre l'éclatement.",
      },
    ],
  },
];

document.addEventListener("DOMContentLoaded", () => {
  mountCaseQuizWidget({
    widgetId: "atelier-maladies",
    exerciseId: "atelier-maladies",
    kicker: "Atelier diagnostic • Santé des cultures",
    heading: "Maladie infectieuse ou trouble physiologique ?",
    tablistLabel: "Diagnostics de maladies et troubles",
    tabPrefix: "Cas",
    nextLabel: "Cas suivant →",
    resetLabel: "Recommencer les 6 diagnostics",
    minPassScore: 5,
    passMessage: (s, t) => `Bravo : ${s} / ${t} — vous posez le bon diagnostic sans paniquer !`,
    failMessage: (s, t, m) => `Score : ${s} / ${t} — visez au moins ${m} / ${t} pour valider l'atelier.`,
    cases: CASES,
  });
});
