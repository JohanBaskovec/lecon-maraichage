import { mountCaseQuizWidget } from "./widget-common.js";

const CASES = [
  {
    id: "haricots-pourris",
    title: "Enquête 1 — Haricots nains semés le 20 avril : rien au bout de 12 jours",
    scene:
      "Vous grattez 10 cm du sillon au doigt : les graines de haricot sont énormes, molles, grisâtres et s'écrasent en bouillie malodorante. Il a plu trois jours et la terre à 10 cm est à 11 °C.",
    options: [
      {
        label:
          "Sol trop froid (< 15 °C) et trop humide : les graines ont pourri par asphyxie → attendre le réchauffement (mi-mai) sur terre ressuyée avant de ressemer",
        ok: true,
        feedback:
          "Diagnostic exact ! Le haricot est une plante originaire d'Amérique centrale : sous 12–15 °C au sol, la graine s'imbibe sans pouvoir germer et pourrit vite. Attendez un sol ressuyé à ≥ 15 °C.",
      },
      {
        label: "Arroser encore plus copieusement tous les soirs pour réveiller les graines",
        ok: false,
        feedback:
          "Surtout pas : l'excès d'eau dans une terre froide chasse l'oxygène et accélère encore la pourriture des graines !",
      },
      {
        label: "Les graines du sachet sont forcément mortes, il faut jeter tout le sachet",
        ok: false,
        feedback:
          "Pas du tout : un haricot se garde 3 à 4 ans. C'est bien la température trop basse du sol (11 °C) combinée à l'humidité qui a fait pourrir la graine.",
      },
    ],
  },
  {
    id: "carottes-croute",
    title: "Enquête 2 — Carottes semées en sol limoneux : aucune levée après 16 jours",
    scene:
      "En soulevant délicatement la surface, vous sentez une plaque dure de 4 mm d'épaisseur ; juste dessous, plusieurs minuscules germes blancs sont repliés et tordus à l'horizontale.",
    options: [
      {
        label:
          "Croûte de battance après pluie/arrosage trop fort : les germes sont bloqués → ressemer en couvrant le sillon de compost tamisé fin + toile de jute humide",
        ok: true,
        feedback:
          "En plein dans le mille ! Les graines avaient bien germé mais n'ont pas eu la force de percer la croûte limoneuse. Un voile de compost tamisé (ou terreau semis) + toile de jute humide supprime totalement la battance.",
      },
      {
        label: "Biner vigoureusement à 8 cm de profondeur pour aider les carottes à sortir",
        ok: false,
        feedback:
          "Un binage profond détruirait instantanément les minuscules germes et remonterait des milliers de graines d'adventices !",
      },
      {
        label: "Semer les prochaines carottes à 4 cm de profondeur pour les protéger de la croûte",
        ok: false,
        feedback:
          "À 4 cm, une graine de carotte (qui doit être semée à 0,5 cm) épuise toutes ses minuscules réserves avant d'atteindre la lumière.",
      },
    ],
  },
  {
    id: "laitues-seches",
    title: "Enquête 3 — Laitues semées en juin : graines intactes et sèches après 10 jours",
    scene:
      "Vous ouvrez le sillon : les graines de laitue sont toujours là, sèches et dures, à 2,5 cm de profondeur dans une terre chaude (27 °C l'après-midi) que vous avez arrosée une fois au semis.",
    options: [
      {
        label:
          "Triple piège (trop profond + sol sec + chaleur > 25 °C = thermodormance) → ressemer presque en surface (1–2 mm), à la fraîche ou à mi-ombre, et garder humide",
        ok: true,
        feedback:
          "Bravo ! La laitue réclame un semis presque en surface (1–2 mm, un peu de lumière), une fraîcheur continue et entre en thermodormance dès 22–25 °C. En été, semez-la le soir à l'ombre légère !",
      },
      {
        label: "Attendre encore trois semaines sans arroser : la laitue adore la grande chaleur sèche",
        ok: false,
        feedback:
          "Au contraire, au-delà de 22–25 °C la graine de laitue se bloque en dormance thermique — et à 2,5 cm de profondeur elle est bien trop enfouie.",
      },
      {
        label: "Ajouter de l'engrais azoté liquide dans le sillon pour forcer la germination",
        ok: false,
        feedback:
          "Une graine germe grâce à ses propres réserves (eau + oxygène + température), jamais avec de l'engrais — les sels risqueraient même de brûler la radicule !",
      },
    ],
  },
  {
    id: "pois-disparus",
    title: "Enquête 4 — Petits pois semés la semaine dernière : le sillon est vide et gratté",
    scene:
      "En inspectant le rang, vous observez de petits trous grattés en surface, deux coques vides et aucune graine dans le sillon — et un merle sautille tranquillement au bout de la planche.",
    options: [
      {
        label:
          "Graines prélevées par les oiseaux ou mulots → ressemer à 2–3 cm, bien plomber puis poser aussitôt des branchages ou un filet léger sur le rang jusqu'à 10 cm de haut",
        ok: true,
        feedback:
          "Coupable identifié ! Merles, pigeons et mulots repèrent très vite les sillons frais de petits pois et haricots. Un simple voile, un filet ou quelques rameaux posés 15 jours règlent le problème à 100 %.",
      },
      {
        label: "Semer les petits pois en surface sans les recouvrir pour qu'ils lèvent plus vite",
        ok: false,
        feedback:
          "En surface, ce serait un buffet à ciel ouvert pour les oiseaux, et les graines sécheraient avant de germer.",
      },
      {
        label: "Remplacer le sol de la planche par du sable pur pour dissuader les oiseaux",
        ok: false,
        feedback:
          "Inutile et néfaste pour la fertilité : une simple protection mécanique (filet ou branchages) pendant la levée suffit parfaitement.",
      },
    ],
  },
];

mountCaseQuizWidget({
  widgetId: "atelier-autopsie-semis",
  exerciseId: "atelier-autopsie-semis",
  kicker: "Atelier enquête • Chapitre 5.1",
  heading: "Enquête au sillon : pourquoi ce semis n'a-t-il pas levé ?",
  tablistLabel: "Choisir une enquête de semis",
  tabPrefix: "Enquête",
  nextLabel: "Enquête suivante →",
  resetLabel: "Recommencer les 4 enquêtes",
  minPassScore: 3,
  passMessage: (score, total) =>
    `Bravo (${score}/${total}) ! Vous savez désormais autopsier un semis raté en 30 secondes au lieu de douter de vos graines ou de ressemer deux fois la même erreur.`,
  failMessage: (score, total, min) =>
    `Score actuel : ${score}/${total} (minimum ${min}/${total}). Observez bien l'indice dans le sillon et recommencez !`,
  cases: CASES,
});
