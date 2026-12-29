#!/usr/bin/env python3
"""
Render 10 remaining soil & plant chemistry glossary plates (exact vector SVG in Deyrolle style)
into `static/img/glossaire-<slug>.webp` (1100x825, quality=84, method=6).
"""

from __future__ import annotations

import math
from pathlib import Path
from playwright.sync_api import sync_playwright

import render_glossary_chem_plates as base

OUT_DIR = base.OUT_DIR
INK = base.INK
INK_SOFT = base.INK_SOFT
PAPER = base.PAPER
GREEN = base.GREEN
TERRA = base.TERRA
OCHRE = base.OCHRE
SLATE = base.SLATE


def wrap_plate(fonts_css: str, tile_z: str, tile_sym: str, tile_sub: str, title: str, subtitle: str, badge: str, accent: str, svg: str, fl: str, fr: str, sym_size: str = "21px") -> str:
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{accent};">
        <span class="tile-z">{tile_z}</span>
        <span class="tile-sym" style="color:{accent};font-size:{sym_size};">{tile_sym}</span>
        <span class="tile-mass">{tile_sub}</span>
      </div>
      <div class="title-wrap">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </div>
    <span class="badge" style="color:{accent};">{badge}</span>
  </header>
  <main class="full-canvas">{svg}</main>
  <footer class="plate-footer">
    <span>{fl}</span>
    <span>{fr}</span>
  </footer>
</div>"""
    return base.base_page_html(fonts_css, body)


def render_cec(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 500" width="980" height="500">
  <!-- Sandy soil: low CEC -->
  <rect x="20" y="20" width="445" height="450" rx="14" fill="#FAF4E6" stroke="{OCHRE}" stroke-width="1.8"/>
  <text x="242" y="60" text-anchor="middle" font-family="Newsreader,serif" font-size="19.5" font-weight="700" fill="{OCHRE}">Sol sableux · CEC faible (2–5 méq/100 g)</text>
  <text x="242" y="84" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Très peu de sites négatifs (−) pour retenir les ions</text>
  <g transform="translate(80,128)">
    {"".join(f'<circle cx="{x}" cy="{y}" r="34" fill="#E6D2B0" stroke="{OCHRE}" stroke-width="1.8"/>' for x, y in [(60,60),(155,70),(255,58),(110,145),(215,152),(55,215),(165,222),(270,210)])}
    <circle cx="110" cy="145" r="10" fill="#fff" stroke="{TERRA}" stroke-width="1.5"/>
    <text x="110" y="150" text-anchor="middle" font-size="14" font-weight="700" fill="{TERRA}">−</text>
    <circle cx="215" cy="152" r="10" fill="#fff" stroke="{TERRA}" stroke-width="1.5"/>
    <text x="215" y="157" text-anchor="middle" font-size="14" font-weight="700" fill="{TERRA}">−</text>
    <circle cx="110" cy="108" r="17" fill="#D5E4D6" stroke="{GREEN}" stroke-width="2"/>
    <text x="110" y="113" text-anchor="middle" font-size="12" font-weight="700" fill="{INK}">K⁺</text>
    <circle cx="215" cy="115" r="17" fill="#DCE5EC" stroke="{SLATE}" stroke-width="2"/>
    <text x="215" y="120" text-anchor="middle" font-size="11" font-weight="700" fill="{INK}">Ca²⁺</text>
  </g>
  <text x="242" y="424" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14.5" font-weight="700" fill="{TERRA}">Petit « réservoir » : vite lessivé par la pluie</text>
  <text x="242" y="448" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.5" fill="{INK_SOFT}">Ajouter du compost régulièrement pour créer des charges (−)</text>

  <!-- Clay-humus soil: high CEC -->
  <rect x="515" y="20" width="445" height="450" rx="14" fill="#EDF3EC" stroke="{GREEN}" stroke-width="2"/>
  <text x="737" y="60" text-anchor="middle" font-family="Newsreader,serif" font-size="19.5" font-weight="700" fill="{GREEN}">Argilo-humique · CEC élevée (15–35 méq)</text>
  <text x="737" y="84" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Nombreuses charges (−) à la surface de l'argile et de l'humus</text>
  <rect x="555" y="220" width="365" height="108" rx="16" fill="#C9A882" stroke="{INK}" stroke-width="2"/>
  <text x="737" y="266" text-anchor="middle" font-family="Newsreader,serif" font-size="21" font-weight="700" fill="{INK}">Complexe argilo-humique</text>
  {"".join(
    f'<circle cx="{x}" cy="296" r="11" fill="#fff" stroke="{TERRA}" stroke-width="1.6"/>'
    f'<text x="{x}" y="301" text-anchor="middle" font-size="15" font-weight="700" fill="{TERRA}">−</text>'
    f'<line x1="{x}" y1="186" x2="{x}" y2="220" stroke="{GREEN}" stroke-width="2.4" stroke-dasharray="4 3"/>'
    f'<circle cx="{x}" cy="166" r="24" fill="#D5E4D6" stroke="{GREEN}" stroke-width="2.2"/>'
    f'<text x="{x}" y="172" text-anchor="middle" font-family="Newsreader,serif" font-size="15" font-weight="700" fill="{INK}">{lbl}</text>'
    for x, lbl in [(595,"K⁺"),(652,"Ca²⁺"),(709,"Mg²⁺"),(766,"NH₄⁺"),(823,"Ca²⁺"),(880,"K⁺")]
  )}
  <text x="737" y="424" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14.5" font-weight="700" fill="{GREEN}">Grand « garde-manger » durable pour les racines</text>
  <text x="737" y="448" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.5" fill="{INK_SOFT}">L'humus a une CEC 5 à 10× supérieure à celle de l'argile</text>
</svg>"""
    return wrap_plate(
        fonts_css, "sol", "CEC", "méq/100g", "CEC (Capacité d'Échange Cationique)",
        "Taille du réservoir de nutriments chargés positivement (cations) retenus par la terre",
        "Analyse de sol", GREEN, svg,
        "<strong>Astuce :</strong> augmenter l'humus (compost, paillage) booste la CEC de n'importe quel sol",
        "Unité : méq/100 g ou cmol(+)/kg de terre sèche",
    )


def render_chlorophylle(fonts_css: str) -> str:
    # Porphyrin macrocycle with Mg2+ at exact center
    pts = [(230 + 110 * math.cos(math.radians(a)), 200 + 110 * math.sin(math.radians(a))) for a in [0, 90, 180, 270]]
    n_pts = [(230 + 68 * math.cos(math.radians(a)), 200 + 68 * math.sin(math.radians(a))) for a in [45, 135, 225, 315]]
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 500" width="980" height="500">
  <!-- Left: simplified chlorophyll porphyrin ring with Mg2+ -->
  <rect x="20" y="20" width="460" height="450" rx="14" fill="#EDF3EC" stroke="{GREEN}" stroke-width="1.8"/>
  <text x="250" y="56" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{GREEN}">Tête porphyrine : ion Mg²⁺ au centre</text>
  <g transform="translate(20,30)">
    <!-- Outer ring -->
    <polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="#D5E4D6" opacity="0.55" stroke="{GREEN}" stroke-width="3"/>
    <!-- 4 pyrrole rings (schematic pentagons around corners) -->
    {"".join(
      f'<circle cx="{nx:.1f}" cy="{ny:.1f}" r="24" fill="#DCE5EC" stroke="{SLATE}" stroke-width="2.4"/>'
      f'<line x1="{nx:.1f}" y1="{ny:.1f}" x2="230" y2="200" stroke="{GREEN}" stroke-width="2.8" stroke-dasharray="5 3"/>'
      f'<text x="{nx:.1f}" y="{ny+7:.1f}" text-anchor="middle" font-family="Newsreader,serif" font-size="21" font-weight="700" fill="{INK}">N</text>'
      for nx, ny in n_pts
    )}
    <!-- Central Mg2+ -->
    <circle cx="230" cy="200" r="36" fill="#FAF2DE" stroke="{OCHRE}" stroke-width="3.2"/>
    <text x="230" y="208" text-anchor="middle" font-family="Newsreader,serif" font-size="26" font-weight="700" fill="{INK}">Mg<tspan dy="-10" font-size="14" fill="{OCHRE}">2+</tspan></text>
    <!-- Phytol tail -->
    <path d="M230,310 L230,336 L252,348 L252,374 L274,386 L274,402" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>
    <text x="288" y="380" font-family="Source Sans 3,sans-serif" font-size="13.5" fill="{INK_SOFT}">queue phytol</text>
    <text x="288" y="396" font-family="Source Sans 3,sans-serif" font-size="12.5" fill="{INK_SOFT}">(ancrage membrane)</text>
  </g>
  <text x="250" y="454" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.8" fill="{INK}">4 atomes d'azote (N) entourent un ion magnésium (Mg²⁺)</text>

  <!-- Right: light absorption spectrum -->
  <rect x="505" y="20" width="455" height="450" rx="14" fill="#FFFDF8" stroke="rgba(45,36,28,0.2)"/>
  <text x="732" y="56" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{INK}">Pourquoi les feuilles sont vertes</text>
  <!-- Spectrum bar -->
  <defs>
    <linearGradient id="vis" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#5B4B9E"/>
      <stop offset="22%" stop-color="#3B6FB6"/>
      <stop offset="46%" stop-color="#4B9A5B"/>
      <stop offset="68%" stop-color="#D9C44C"/>
      <stop offset="100%" stop-color="#B83B2A"/>
    </linearGradient>
  </defs>
  <rect x="550" y="298" width="365" height="30" rx="6" fill="url(#vis)" stroke="{INK}" stroke-width="1.2"/>
  <text x="580" y="350" text-anchor="middle" font-size="12.5" fill="{INK_SOFT}">430 nm</text>
  <text x="720" y="350" text-anchor="middle" font-size="12.5" font-weight="700" fill="{GREEN}">550 nm (vert)</text>
  <text x="875" y="350" text-anchor="middle" font-size="12.5" fill="{INK_SOFT}">660 nm</text>

  <!-- Absorption curve -->
  <path d="M550,286 C565,120 600,115 620,255 C650,286 765,286 825,260 C855,140 885,145 915,286" fill="{GREEN}" fill-opacity="0.18" stroke="{GREEN}" stroke-width="3.2"/>
  <text x="595" y="128" text-anchor="middle" font-size="13.5" font-weight="700" fill="{SLATE}">Bleu absorbé</text>
  <text x="862" y="138" text-anchor="middle" font-size="13.5" font-weight="700" fill="{TERRA}">Rouge absorbé</text>
  <text x="725" y="250" text-anchor="middle" font-size="14" font-weight="700" fill="{GREEN}">Vert réfléchi ↓</text>
  <text x="725" y="270" text-anchor="middle" font-size="12.5" fill="{INK_SOFT}">(ce que nos yeux voient)</text>

  <rect x="540" y="378" width="385" height="66" rx="8" fill="#E3EDE2" stroke="{GREEN}" stroke-width="1.4"/>
  <text x="732" y="405" text-anchor="middle" font-family="Newsreader,serif" font-size="17" font-weight="700" fill="{INK}">6 CO₂ + 6 H₂O + lumière → C₆H₁₂O₆ + 6 O₂</text>
  <text x="732" y="428" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.2" fill="{INK_SOFT}">Sans N, Mg ni Fe : jaunissement (chlorose) rapide</text>
</svg>"""
    return wrap_plate(
        fonts_css, "pig.", "Chl. a", "C₅₅H₇₂MgN₄O₅", "Chlorophylle",
        "Pigment vert des feuilles captant la lumière solaire pour la photosynthèse",
        "Biochimie végétale", GREEN, svg,
        "<strong>Carence en fer (Fe) ou magnésium (Mg) :</strong> la feuille ne fabrique plus assez de chlorophylle",
        "Capte surtout le bleu et le rouge ; renvoie le vert",
    )


def render_chelate(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 500" width="980" height="500">
  <rect x="20" y="20" width="445" height="450" rx="14" fill="#F9EEEB" stroke="{TERRA}" stroke-width="1.8"/>
  <text x="242" y="60" text-anchor="middle" font-family="Newsreader,serif" font-size="23" font-weight="700" fill="{TERRA}">Sans chélate (sol calcaire pH &gt; 7,5)</text>
  <text x="242" y="84" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">L'ion fer nu réagit vite avec les OH⁻ / CaCO₃ et précipite</text>
  <circle cx="170" cy="220" r="38" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.8"/>
  <text x="170" y="228" text-anchor="middle" font-family="Newsreader,serif" font-size="26" font-weight="700" fill="{INK}">Fe³⁺</text>
  <text x="242" y="228" text-anchor="middle" font-size="26" font-weight="700" fill="{TERRA}">+</text>
  <circle cx="315" cy="220" r="36" fill="#EFE8D4" stroke="{OCHRE}" stroke-width="2.4"/>
  <text x="315" y="228" text-anchor="middle" font-family="Newsreader,serif" font-size="21" font-weight="700" fill="{INK}">3 OH⁻</text>
  <path d="M242,272 L242,315" stroke="{TERRA}" stroke-width="4"/>
  <path d="M232,304 L242,318 L252,304" fill="none" stroke="{TERRA}" stroke-width="4" stroke-linecap="round"/>
  <rect x="85" y="330" width="315" height="62" rx="10" fill="#B5654D" stroke="{INK}" stroke-width="1.8"/>
  <text x="242" y="366" text-anchor="middle" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="#fff">Rouille solide (Fe(OH)₃ insoluble)</text>
  <text x="242" y="428" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" font-weight="700" fill="{TERRA}">✗ Bloqué : les racines ne peuvent plus l'absorber</text>

  <rect x="515" y="20" width="445" height="450" rx="14" fill="#EDF3EC" stroke="{GREEN}" stroke-width="2"/>
  <text x="737" y="60" text-anchor="middle" font-family="Newsreader,serif" font-size="23" font-weight="700" fill="{GREEN}">Avec chélate organique (« pince »)</text>
  <text x="737" y="84" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Du grec « chêlê » = pince de crabe qui protège l'oligo-élément</text>
  <!-- Claw ring wrapping Fe -->
  <path d="M620,250 C620,125 854,125 854,250 C854,325 795,360 737,360 C679,360 620,325 620,250 Z" fill="none" stroke="{GREEN}" stroke-width="10" stroke-linecap="round" stroke-dasharray="14 6" opacity="0.8"/>
  {"".join(
    f'<line x1="{x}" y1="{y}" x2="737" y2="245" stroke="{GREEN}" stroke-width="2.5" stroke-dasharray="4 3"/>'
    f'<circle cx="{x}" cy="{y}" r="18" fill="#FFFDF8" stroke="{GREEN}" stroke-width="2"/>'
    f'<text x="{x}" y="{y+5}" text-anchor="middle" font-size="13" font-weight="700" fill="{GREEN}">{lbl}</text>'
    for x, y, lbl in [(642,196,"O⁻"),(832,196,"O⁻"),(648,300,"N"),(826,300,"O⁻")]
  )}
  <circle cx="737" cy="245" r="42" fill="#DCE5EC" stroke="{SLATE}" stroke-width="3"/>
  <text x="737" y="253" text-anchor="middle" font-family="Newsreader,serif" font-size="28" font-weight="700" fill="{INK}">Fe<tspan dy="-11" font-size="15" fill="{SLATE}">2+</tspan></text>
  <text x="737" y="405" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14.5" font-weight="700" fill="{GREEN}">✓ Reste soluble dans l'eau et disponible</text>
  <text x="737" y="432" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.5" fill="{INK_SOFT}">Exemples naturels : acides humiques, fulviques, citriques</text>
</svg>"""
    return wrap_plate(
        fonts_css, "chim.", "Chél.", "complexe", "Chélate (organique)",
        "Molécule organique en forme de « pince » protégeant un oligo-élément du blocage",
        "Sol calcaire & humus", GREEN, svg,
        "<strong>Meilleur allié anti-chlorose :</strong> un compost mûr riche en acides humiques chélate naturellement le fer",
        "S'applique aussi au zinc (Zn), manganèse (Mn) et cuivre (Cu)",
    )


def render_ec(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 500" width="980" height="500">
  {"".join(
    f'<rect x="{x}" y="26" width="294" height="440" rx="14" fill="{bg}" stroke="{col}" stroke-width="2"/>'
    f'<text x="{x+147}" y="68" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{col}">{title}</text>'
    f'<text x="{x+147}" y="94" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" font-weight="700" fill="{INK}">{ec_val}</text>'
    # Beaker
    f'<path d="M{x+62},135 L{x+62},315 C{x+62},328 {x+72},335 {x+85},335 L{x+209},335 C{x+222},335 {x+232},328 {x+232},315 L{x+232},135" fill="#E3EEF3" fill-opacity="0.7" stroke="{INK}" stroke-width="2.4"/>'
    f'<line x1="{x+56}" y1="135" x2="{x+238}" y2="135" stroke="{INK}" stroke-width="2.4"/>'
    # Electrodes
    f'<rect x="{x+88}" y="114" width="12" height="175" rx="3" fill="{SLATE}"/>'
    f'<rect x="{x+194}" y="114" width="12" height="175" rx="3" fill="{TERRA}"/>'
    f'<text x="{x+147}" y="376" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" font-weight="700" fill="{col}">{verdict}</text>'
    f'<text x="{x+147}" y="402" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.2" fill="{INK_SOFT}">{note1}</text>'
    f'<text x="{x+147}" y="424" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.2" fill="{INK_SOFT}">{note2}</text>'
    for x, bg, col, title, ec_val, verdict, note1, note2 in [
      (22, "#F6F8F9", SLATE, "Eau de pluie", "EC ≈ 0,02 – 0,1 mS/cm", "Quasi isolante", "Très peu d'ions dissous", "Ne nourrit pas seule les plantes"),
      (343, "#EDF3EC", GREEN, "Sol équilibré", "EC ≈ 0,5 – 1,5 mS/cm", "✓ Idéal potager", "Concentration nutritive douce", "Racines hydratées sans stress"),
      (664, "#F9EEEB", TERRA, "Sol trop salin", "EC &gt; 2,0 mS/cm", "⚠ Risque de brûlure", "Excès de sels / engrais", "L'eau sort des racines (osmose)"),
    ]
  )}
  <!-- Ions inside middle beaker -->
  {"".join(f'<circle cx="{cx}" cy="{cy}" r="11" fill="{GREEN if i%2==0 else OCHRE}" opacity="0.88"/><text x="{cx}" y="{cy+4}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">{"+" if i%2==0 else "−"}</text>' for i, (cx, cy) in enumerate([(446,190),(492,235),(460,280),(510,180),(524,295)]))}
  <!-- Many ions inside right beaker -->
  {"".join(f'<circle cx="{cx}" cy="{cy}" r="10" fill="{TERRA if i%2==0 else SLATE}" opacity="0.9"/><text x="{cx}" y="{cy+4}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">{"+" if i%2==0 else "−"}</text>' for i, (cx, cy) in enumerate([(764,170),(795,195),(830,175),(772,218),(812,230),(848,215),(766,260),(802,268),(836,255),(780,300),(820,302),(848,295),(798,155)]))}
  <!-- 1 ion inside left beaker -->
  <circle cx="169" cy="240" r="10" fill="{SLATE}" opacity="0.65"/><text x="169" y="244" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">+</text>
</svg>"""
    return wrap_plate(
        fonts_css, "mes.", "EC", "mS/cm", "Conductivité électrique (EC)",
        "Mesure de la quantité totale de sels minéraux dissous dans l'eau ou le substrat",
        "Physique du sol", SLATE, svg,
        "<strong>Plus il y a d'ions dissous,</strong> plus le courant électrique passe facilement entre deux électrodes",
        "Extrait de pâte saturée (mS/cm) · en extrait 1:5 : seuil ≈ 0,3 mS/cm",
    )


def render_mineralisation(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 500" width="980" height="500">
  <!-- Box 1: Organic matter -->
  <rect x="20" y="75" width="265" height="330" rx="14" fill="#F2E9DB" stroke="{OCHRE}" stroke-width="2"/>
  <text x="152" y="118" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{INK}">1. Matière organique</text>
  <text x="152" y="144" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Non absorbable en l'état</text>
  <g transform="translate(52,175)">
    <rect x="0" y="0" width="200" height="44" rx="8" fill="#FFFDF8" stroke="{OCHRE}"/>
    <text x="100" y="27" text-anchor="middle" font-size="14.5" font-weight="600" fill="{INK}">Protéines végétales</text>
    <rect x="0" y="58" width="200" height="44" rx="8" fill="#FFFDF8" stroke="{OCHRE}"/>
    <text x="100" y="85" text-anchor="middle" font-size="14.5" font-weight="600" fill="{INK}">Feuilles · compost · humus</text>
    <rect x="0" y="116" width="200" height="44" rx="8" fill="#FFFDF8" stroke="{OCHRE}"/>
    <text x="100" y="143" text-anchor="middle" font-size="14.5" font-weight="600" fill="{INK}">Fumiers &amp; résidus</text>
  </g>

  <!-- Arrow 1 -->
  <line x1="295" y1="240" x2="345" y2="240" stroke="{GREEN}" stroke-width="5" stroke-linecap="round"/>
  <path d="M334,228 L348,240 L334,252" fill="none" stroke="{GREEN}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Box 2: Soil microbes -->
  <rect x="358" y="75" width="264" height="330" rx="14" fill="#EDF3EC" stroke="{GREEN}" stroke-width="2.2"/>
  <text x="490" y="118" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{GREEN}">2. Vie du sol (12–30 °C)</text>
  <text x="490" y="144" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Bactéries &amp; champignons</text>
  <circle cx="490" cy="238" r="58" fill="#D5E4D6" stroke="{GREEN}" stroke-width="2.4"/>
  <text x="490" y="232" text-anchor="middle" font-family="Newsreader,serif" font-size="18" font-weight="700" fill="{INK}">Enzymes</text>
  <text x="490" y="254" text-anchor="middle" font-size="13.5" fill="{INK_SOFT}">+ O₂ + humidité</text>
  <text x="490" y="346" text-anchor="middle" font-size="14" fill="{INK}">Découpent les grosses molécules</text>
  <text x="490" y="368" text-anchor="middle" font-size="13.5" fill="{INK_SOFT}">(ralenti sous 10 °C en hiver)</text>

  <!-- Arrow 2 -->
  <line x1="632" y1="240" x2="682" y2="240" stroke="{SLATE}" stroke-width="5" stroke-linecap="round"/>
  <path d="M671,228 L685,240 L671,252" fill="none" stroke="{SLATE}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Box 3: Mineral ions -->
  <rect x="695" y="75" width="265" height="330" rx="14" fill="#EEF4F7" stroke="{SLATE}" stroke-width="2"/>
  <text x="827" y="118" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{SLATE}">3. Ions minéraux</text>
  <text x="827" y="144" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Directement absorbés par les racines</text>
  <g transform="translate(725,180)">
    {"".join(
      f'<circle cx="{cx}" cy="{cy}" r="36" fill="#FFFDF8" stroke="{col}" stroke-width="2.4"/>'
      f'<text x="{cx}" y="{cy+6}" text-anchor="middle" font-family="Newsreader,serif" font-size="15.5" font-weight="700" fill="{col}">{lbl}</text>'
      for cx, cy, col, lbl in [(44,24,GREEN,"NH₄⁺"),(156,24,TERRA,"NO₃⁻"),(44,114,OCHRE,"H₂PO₄⁻"),(156,114,SLATE,"K⁺"),(100,188,OCHRE,"SO₄²⁻")]
    )}
  </g>

  <text x="490" y="452" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="15" fill="{INK}"><strong>Astuce :</strong> au printemps, la terre froide minéralise lentement — d'où des légumes parfois plus lents à démarrer.</text>
</svg>"""
    return wrap_plate(
        fonts_css, "cycle", "MO→", "ions", "Minéralisation",
        "Transformation de la matière organique en ions minéraux assimilables par les plantes",
        "Biologie & chimie", GREEN, svg,
        "<strong>Contraire :</strong> l'organisation (ou faim d'azote) immobilise temporairement l'azote dans les microbes",
        "Libère environ 1 à 3 % de l'azote de l'humus chaque année",
    )


def render_calcaire_actif(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 500" width="980" height="500">
  <rect x="20" y="26" width="445" height="440" rx="14" fill="#FFFDF8" stroke="rgba(45,36,28,0.22)"/>
  <text x="242" y="68" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{INK}">Calcaire grossier (graviers / cailloux)</text>
  <text x="242" y="94" text-anchor="middle" font-size="14" fill="{INK_SOFT}">Même poids de CaCO₃ · Faible surface de contact</text>
  <g transform="translate(102,135)">
    <polygon points="50,20 175,15 245,95 215,195 95,215 20,140" fill="#EAE2D2" stroke="{INK}" stroke-width="2.4"/>
    <text x="135" y="124" text-anchor="middle" font-family="Newsreader,serif" font-size="24" font-weight="700" fill="{INK_SOFT}">CaCO₃</text>
  </g>
  <text x="242" y="395" text-anchor="middle" font-size="15" font-weight="700" fill="{GREEN}">Peu réactif chimiquement</text>
  <text x="242" y="422" text-anchor="middle" font-size="13.5" fill="{INK_SOFT}">Relargue très lentement du carbonate</text>

  <rect x="515" y="26" width="445" height="440" rx="14" fill="#FAF2DE" stroke="{OCHRE}" stroke-width="2"/>
  <text x="737" y="68" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{OCHRE}">Calcaire actif (fraction fine &lt; 50 µm)</text>
  <text x="737" y="94" text-anchor="middle" font-size="14" fill="{INK_SOFT}">Même poids · Surface multipliée par 100 à 1 000 !</text>
  <g>
    {"".join(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#F3EBDA" stroke="{OCHRE}" stroke-width="1.6"/>' for cx, cy, r in [(620,175,18),(668,162,14),(718,178,19),(772,165,15),(825,180,18),(868,215,14),(645,222,16),(694,230,13),(746,225,18),(798,232,14),(620,275,15),(670,282,19),(725,280,14),(778,278,17),(832,272,15),(864,312,13),(648,325,17),(702,326,15),(754,330,18),(806,325,14)])}
  </g>
  <text x="737" y="395" text-anchor="middle" font-size="15" font-weight="700" fill="{TERRA}">⚠ Très réactif : bloque le fer (chlorose)</text>
  <text x="737" y="422" text-anchor="middle" font-size="13.5" fill="{INK_SOFT}">Tamponne le pH vers 7,8–8,3 (inutile de vouloir acidifier)</text>
</svg>"""
    return wrap_plate(
        fonts_css, "sol", "CaCO₃", "actif", "Calcaire actif",
        "Fraction très fine du calcaire qui réagit rapidement avec l'eau du sol et bloque le fer",
        "Analyse de sol", OCHRE, svg,
        "<strong>Seuil critique :</strong> au-delà de 8 à 10 %, risque fort de chlorose ferrique sur fraisiers et fruitiers",
        "Parade bio : compost mûr, paillage continu et variétés tolérantes",
    )


def render_salinisation(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 500" width="980" height="500">
  <rect x="20" y="24" width="940" height="442" rx="16" fill="#FFFDF8" stroke="{TERRA}" stroke-width="1.8"/>
  <!-- Sun / heat under greenhouse -->
  <circle cx="845" cy="95" r="34" fill="#F7DC9A" stroke="{OCHRE}" stroke-width="2"/>
  <text x="845" y="100" text-anchor="middle" font-size="12.5" font-weight="700" fill="{OCHRE}">Chaleur</text>
  <text x="490" y="64" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{TERRA}">Sous serre : pas de pluie pour rincer les sels excédentaires</text>

  <!-- Evaporation arrows -->
  {"".join(f'<path d="M{x},222 L{x},142" stroke="{SLATE}" stroke-width="3" stroke-dasharray="6 4"/><path d="M{x-8},154 L{x},139 L{x+8},154" fill="none" stroke="{SLATE}" stroke-width="3"/>' for x in [210, 390, 570, 740])}
  <text x="480" y="128" text-anchor="middle" font-size="14.5" font-weight="700" fill="{SLATE}">L'eau s'évapore (H₂O ↑) — les sels RESTENT en surface</text>

  <!-- White salt crust on soil -->
  <rect x="65" y="232" width="850" height="22" rx="6" fill="#F1EFEA" stroke="{INK}" stroke-width="1.5"/>
  <text x="490" y="248" text-anchor="middle" font-size="13.5" font-weight="700" fill="{INK}">Croûte blanchâtre de sels minéraux concentrés (Na⁺, Cl⁻, SO₄²⁻, NO₃⁻)</text>

  <!-- Soil body -->
  <rect x="65" y="254" width="850" height="170" rx="8" fill="#B89B7A" stroke="{INK}" stroke-width="2"/>
  <!-- Wilting roots with osmosis arrows -->
  <path d="M310,254 C305,305 260,340 245,385 M310,254 C320,310 355,345 375,382 M310,254 L310,395" fill="none" stroke="#F4EFE3" stroke-width="6" stroke-linecap="round"/>
  <text x="310" y="414" text-anchor="middle" font-size="13.5" font-weight="700" fill="#FFFDF8">Racines déshydratées par osmose</text>
  <!-- Salt chips in soil -->
  {"".join(f'<rect x="{x}" y="{y}" width="58" height="26" rx="13" fill="#FFFDF8" stroke="{TERRA}" stroke-width="1.6"/><text x="{x+29}" y="{y+18}" text-anchor="middle" font-size="12.5" font-weight="700" fill="{TERRA}">{lbl}</text>' for x, y, lbl in [(520,285,"Na⁺"),(600,320,"Cl⁻"),(685,290,"SO₄²⁻"),(760,338,"NO₃⁻"),(555,360,"K⁺"),(655,368,"Ca²⁺")])}
</svg>"""
    return wrap_plate(
        fonts_css, "serre", "Sels", "EC ↑", "Salinisation des sols de serre",
        "Accumulation progressive de sels solubles en surface sous abri fermé",
        "Risque sous abri", TERRA, svg,
        "<strong>Signe visuel :</strong> dépôts blancs poussiéreux sur la terre sèche et bords de feuilles brûlés",
        "Prévention : ouvrir ou découvrir l'hiver, modérer fumiers et cendres",
    )


def render_phosphore_olsen(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 500" width="980" height="500">
  <rect x="20" y="40" width="285" height="400" rx="14" fill="#FFFDF8" stroke="rgba(45,36,28,0.2)"/>
  <text x="162" y="84" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{INK}">1. Échantillon de sol</text>
  <rect x="78" y="138" width="168" height="175" rx="12" fill="#EEF4F7" stroke="{INK}" stroke-width="2"/>
  <rect x="78" y="255" width="168" height="58" rx="6" fill="#9E8264"/>
  <text x="162" y="289" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">Terre sèche</text>
  <text x="162" y="206" text-anchor="middle" font-size="13.5" font-weight="700" fill="{SLATE}">Solution NaHCO₃ (pH 8,5)</text>
  <text x="162" y="362" text-anchor="middle" font-size="13.5" fill="{INK_SOFT}">Extrait le phosphore</text>
  <text x="162" y="384" text-anchor="middle" font-size="13.5" fill="{INK_SOFT}">« disponible » (pas le stock total)</text>

  <line x1="315" y1="240" x2="365" y2="240" stroke="{OCHRE}" stroke-width="5"/>
  <path d="M354,228 L368,240 L354,252" fill="none" stroke="{OCHRE}" stroke-width="5" stroke-linecap="round"/>

  <rect x="378" y="40" width="582" height="400" rx="14" fill="#FFFDF8" stroke="{OCHRE}" stroke-width="2"/>
  <text x="669" y="84" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{OCHRE}">2. Interprétation (mg P₂O₅ / kg de terre sèche)</text>
  <rect x="425" y="128" width="488" height="72" rx="10" fill="#F9EEEB" stroke="{TERRA}" stroke-width="1.6"/>
  <text x="448" y="160" font-size="16" font-weight="700" fill="{TERRA}">&lt; 30 mg/kg — Carence probable</text>
  <text x="448" y="185" font-size="13.8" fill="{INK}">Renforcer mycorhizes, compost mûr et éventuellement poudre d'os/guano.</text>

  <rect x="425" y="218" width="488" height="76" rx="10" fill="#EDF3EC" stroke="{GREEN}" stroke-width="2.2"/>
  <text x="448" y="250" font-size="16" font-weight="700" fill="{GREEN}">✓ 40 à 80 mg/kg — Zone équilibrée maraîchage</text>
  <text x="448" y="276" font-size="13.8" fill="{INK}">Racines vigoureuses et floraison sans sur-fertiliser.</text>

  <rect x="425" y="312" width="488" height="72" rx="10" fill="#FAF2DE" stroke="{OCHRE}" stroke-width="1.6"/>
  <text x="448" y="344" font-size="16" font-weight="700" fill="{OCHRE}">&gt; 120 mg/kg — Excès (fréquent en vieux potagers)</text>
  <text x="448" y="369" font-size="13.8" fill="{INK}">Bloque le zinc et freine les symbioses mycorhiziennes.</text>
</svg>"""
    return wrap_plate(
        fonts_css, "lab.", "P", "Olsen", "Phosphore Olsen (analyse de sol)",
        "Méthode de laboratoire mesurant la fraction de phosphore réellement assimilable",
        "Analyse de sol", OCHRE, svg,
        "<strong>Référence internationale :</strong> adaptée aux sols neutres et calcaires (pH &gt; 6,5)",
        "En France : Joret-Hébert (sols peu calcaires) ou Dyer (sols acides)",
    )


def render_hydrophobe(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 500" width="980" height="500">
  <rect x="20" y="26" width="445" height="440" rx="14" fill="#F9EEEB" stroke="{TERRA}" stroke-width="2"/>
  <text x="242" y="68" text-anchor="middle" font-family="Newsreader,serif" font-size="24" font-weight="700" fill="{TERRA}">Hydrophobe (repousse l'eau)</text>
  <text x="242" y="94" text-anchor="middle" font-size="14" fill="{INK_SOFT}">Tourbe ou terreau très sec · angle de contact &gt; 90°</text>
  <rect x="70" y="280" width="344" height="56" rx="8" fill="#8C6D4E" stroke="{INK}" stroke-width="2"/>
  <!-- Beaded droplet -->
  <path d="M202,280 C138,262 152,172 242,172 C332,172 346,262 282,280 Z" fill="#C9D9E3" stroke="{SLATE}" stroke-width="3"/>
  <text x="242" y="236" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{SLATE}">H₂O</text>
  <text x="242" y="382" text-anchor="middle" font-size="14.5" font-weight="700" fill="{TERRA}">La goutte roule en perle sans pénétrer</text>
  <text x="242" y="408" text-anchor="middle" font-size="13.5" fill="{INK_SOFT}">L'eau file par les côtés du pot : réhumidifier par bassinage</text>

  <rect x="515" y="26" width="445" height="440" rx="14" fill="#EDF3EC" stroke="{GREEN}" stroke-width="2"/>
  <text x="737" y="68" text-anchor="middle" font-family="Newsreader,serif" font-size="24" font-weight="700" fill="{GREEN}">Hydrophile (mouillable)</text>
  <text x="737" y="94" text-anchor="middle" font-size="14" fill="{INK_SOFT}">Terreau maintenu frais · angle de contact &lt; 45°</text>
  <rect x="565" y="280" width="344" height="56" rx="8" fill="#5A4531" stroke="{INK}" stroke-width="2"/>
  <!-- Spread flat droplet soaking in -->
  <path d="M608,280 C620,236 854,236 866,280 Z" fill="#C9D9E3" stroke="{SLATE}" stroke-width="3"/>
  <text x="737" y="268" text-anchor="middle" font-family="Newsreader,serif" font-size="18" font-weight="700" fill="{SLATE}">H₂O s'infiltre</text>
  <path d="M685,286 L685,318 M737,286 L737,318 M789,286 L789,318" stroke="#C9D9E3" stroke-width="4" stroke-linecap="round"/>
  <text x="737" y="382" text-anchor="middle" font-size="14.5" font-weight="700" fill="{GREEN}">✓ L'eau mouille et imprègne tout le volume</text>
  <text x="737" y="408" text-anchor="middle" font-size="13.5" fill="{INK_SOFT}">Un peu d'argile ou de compost mûr limite l'hydrophobie</text>
</svg>"""
    return wrap_plate(
        fonts_css, "phys.", "H₂O", "angle", "Hydrophobe",
        "Qui repousse l'eau au lieu de l'absorber (fréquent sur terreau ou tourbe desséchés)",
        "Physique de l'eau", TERRA, svg,
        "<strong>Réflexe jardinier :</strong> un godet hydrophobe se plonge 10 min dans un seau d'eau tiède",
        "Aussi observé sur les feuilles cireuses du chou (cuticule cireuse déperlante)",
    )


def render_hygroscopique(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 500" width="980" height="500">
  <rect x="20" y="26" width="940" height="440" rx="16" fill="#EEF4F7" stroke="{SLATE}" stroke-width="1.8"/>
  <text x="490" y="70" text-anchor="middle" font-family="Newsreader,serif" font-size="24" font-weight="700" fill="{SLATE}">Attraction spontanée de la vapeur d'eau ambiante</text>
  <text x="490" y="96" text-anchor="middle" font-size="14.5" fill="{INK_SOFT}">Une matière hygroscopique capte l'humidité de l'air sans être arrosée</text>

  <!-- Air humidity molecules converging -->
  {"".join(
    f'<line x1="{sx}" y1="{sy}" x2="{tx}" y2="{ty}" stroke="{SLATE}" stroke-width="2" stroke-dasharray="4 3" opacity="0.7"/>'
    f'<circle cx="{sx}" cy="{sy}" r="19" fill="#fff" stroke="{SLATE}" stroke-width="1.8"/>'
    f'<text x="{sx}" y="{sy+4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="{SLATE}">H₂O</text>'
    for sx, sy, tx, ty in [(175,165,245,235),(315,155,280,232),(665,155,700,232),(805,165,735,235)]
  )}

  <!-- Left example: fine clay / humus -->
  <rect x="115" y="235" width="290" height="175" rx="14" fill="#FFFDF8" stroke="{GREEN}" stroke-width="2"/>
  <text x="260" y="280" text-anchor="middle" font-family="Newsreader,serif" font-size="21" font-weight="700" fill="{GREEN}">Argile, humus &amp; paille</text>
  <text x="260" y="314" text-anchor="middle" font-size="14" fill="{INK}">Retiennent une fine pellicule</text>
  <text x="260" y="336" text-anchor="middle" font-size="14" fill="{INK}">d'eau liée (non disponible</text>
  <text x="260" y="358" text-anchor="middle" font-size="14" fill="{INK}">si trop fine : point de flétrissement).</text>

  <!-- Right example: seeds / wood ash / salt -->
  <rect x="575" y="235" width="290" height="175" rx="14" fill="#FFFDF8" stroke="{OCHRE}" stroke-width="2"/>
  <text x="720" y="280" text-anchor="middle" font-family="Newsreader,serif" font-size="21" font-weight="700" fill="{OCHRE}">Graines, sel &amp; cendres</text>
  <text x="720" y="314" text-anchor="middle" font-size="14" fill="{INK}">Absorbent l'humidité d'un local</text>
  <text x="720" y="336" text-anchor="middle" font-size="14" fill="{INK}">humide → perte de germination</text>
  <text x="720" y="358" text-anchor="middle" font-size="14" fill="{INK}">ou mottes compactes en sac.</text>
</svg>"""
    return wrap_plate(
        fonts_css, "phys.", "Air→", "eau", "Hygroscopique",
        "Propriété d'une substance qui absorbe l'humidité présente dans l'air ambiant",
        "Physique & conservation", SLATE, svg,
        "<strong>Conservation des graines :</strong> bocaux hermétiques au sec (un sachet de gel de silice absorbe l'humidité)",
        "C'est aussi pourquoi le sel et les cendres s'agglomèrent l'hiver",
    )


def main() -> None:
    fonts_css = base.build_fonts_css()
    jobs = [
        ("glossaire-cec.webp", render_cec(fonts_css)),
        ("glossaire-chlorophylle.webp", render_chlorophylle(fonts_css)),
        ("glossaire-chelate.webp", render_chelate(fonts_css)),
        ("glossaire-ec.webp", render_ec(fonts_css)),
        ("glossaire-mineralisation.webp", render_mineralisation(fonts_css)),
        ("glossaire-calcaire-actif.webp", render_calcaire_actif(fonts_css)),
        ("glossaire-salinisation.webp", render_salinisation(fonts_css)),
        ("glossaire-phosphore-olsen.webp", render_phosphore_olsen(fonts_css)),
        ("glossaire-hydrophobe.webp", render_hydrophobe(fonts_css)),
        ("glossaire-hygroscopique.webp", render_hygroscopique(fonts_css)),
    ]
    from playwright.sync_api import sync_playwright
    chrome_path = "/usr/bin/google-chrome"
    with sync_playwright() as p:
        launch_kwargs = {"executable_path": chrome_path} if Path(chrome_path).exists() else {}
        browser = p.chromium.launch(**launch_kwargs)
        try:
            page = browser.new_page(viewport={"width": base.WIDTH, "height": base.HEIGHT}, device_scale_factor=2)
            try:
                for fname, html in jobs:
                    base.render_html_to_webp(page, html, OUT_DIR / fname)
            finally:
                page.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
