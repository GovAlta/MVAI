# Stained Glass — "Light Through the Lancets"
A dark stone hall with a five-lancet jewel-glass window that is only alive where the sun passes; lyrics are painted in grisaille on a pale white-glass banner.
Use for: ceremonial invitations, institutional milestones, anniversaries, anything that should feel crafted, warm and lasting instead of techy.

- **Palette (glass, lit):** cobalt #2448C8 (ground) · ruby #C0182A (borders, medallions) · touches of green #2E8B3E, murrey #8A2C5E, white-green #D6E4CC.
  Lead #0B0A09 · stone #2A2622 → #4A443D (embrasure) · limestone tablet #CBC2AF · pale banner glass #E4E9D4 · parchment #EADEC2 · ink #22170E.
- **One accent:** gold glass #F0B83A, leaded into the banner behind the word that matters (hero words, fact values, the date). Nothing else is gold.
- **Sun = the clock:** dawn #B9CFFF → noon #FFF6E6 → gold #FFDA94 → dusk #FF9E58 (bridge, chorus 2) → moonlight #8DA4DC (outro, CTA).
- **Type:** DM Serif Display (lyrics 112–168 px, fact values ≤ 230 px) · Cormorant Garamond 700 caps, tracked 0.06–0.22 em, incised on limestone (titles, CTA, kickers) · Cormorant 700 labels 40–56 px, 600 italic notes.
- **Motion tokens:** banner unfurls from centre with `snappy` (ζ .85 / 3.2 Hz); text shows only once ≥ 75 % open; between contiguous lines the banner
  re-sizes (`snappy`) instead of closing. Each word is "lit" 60 ms before its timestamp: a 0.12 s left→right reveal over a 14 % grisaille ghost,
  with a warm glow in the glass decaying at e^-5t. Exits: banner/panel close in 0.2 s (inExpo); shade returns over a tablet in 0.25 s.
  Camera: world drawn at 1.25× and framed with critically-damped `M.track` (zoom 1.0–1.25, follows the light band in verses).
- **Signature moves:**
  - Intro: the window assembles cell by cell on eighth notes (centre lancet first, then outward, bottom to top); each batch appears by flashing lit.
  - Light band: a soft skewed band trucks across the lancets in verses (L→R verse 1, R→L verse 2), widens and doubles in the pre-chorus;
    glass outside it stays dark and milky. Coloured, blurred, desaturated floor projection and faint shafts with dust follow the band.
  - Chorus: whole window lit, a band sweeps on every downbeat plus an additive ignition pulse; ~30 seeded cells flash on each beat.
  - Bridge: the window cracks on "go" (10 jagged lines in 0.28 s, flash, 2-frame shake), then from "Rewrite" each crack becomes a mending lead,
    one weld spark every two beats; the lead scars stay for the rest of the film.
  - Facts: pale-glass panel with a ruby/cobalt border whose segments and pearls light on sixteenths over 0.6 s; revealed by a light sweep.
  - Outro → CTA: night falls; the centre lancet holds its own warm light; a thin blue dawn ray returns on the first lancet at ~209 s (rhyme with t=0).
- **Texture:** every piece has hue drift (±10 %), thickness cloud, per-piece streak angle, darker aged edge, grisaille quarry motif; iron saddle bars;
  ashlar wall, splayed embrasures, irregular flagstones. Vignette 0.42. No film grain (glass texture carries the surface).
- **Banned:** religious imagery (crosses, saints, halos), kaleidoscope/Voronoi look, neon glow, lens flares, fades as the main reveal,
  more than one accent, text directly on glass without the banner, morphing glass.
- **Sources:** Lemo-Opuscar "Stained Glass" style (MIT, © 2026 LemoLab, github.com/lemomo-ai/lemo-opuscar),
  spec at community/lemo-opuscar/styles/stained-glass/STYLE.md (grammar only; no code reused).
