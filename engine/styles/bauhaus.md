# Bauhaus Construction
A 1923 Bauhaus poster that builds itself: circle, square and triangle assemble on a strict grid, one module per beat, in red, yellow and blue on old paper.
Use for: launches and invitations that should feel designed, rational and optimistic; explainer pieces where each fact is one clean block.

- **Palette:** paper #EBE3CF · black #161514 · red #C42227 · blue #2A58B4 · yellow #EFC12F · cream #F2ECDF (light blue #B9CEE0 / grey #C6C3BB only inside the colour window).
  Grounds by section: verse/title/fact paper (the closing fact yellow) · pre yellow · chorus black · call and outro red · bridge blue · facts black; lyrics with no known section cycle paper / yellow / blue / paper / red. Before the first cue the title card already stands; gaps between cues hold a frieze band.
- **Type:** Syne 800 caps (titles, fact numbers, end card; tracking −0.03) · Space Grotesk 700 lowercase for lyrics (Bayer's universal-alphabet idea, 112–230 px, tracking −0.035) · Space Grotesk 500/600 for labels.
- **Motion tokens:** frieze modules spring in (`snappy`) one per beat from the cue start; one state change per downbeat (pointer rod +22.5° outExpo 0.22 s, quarter disc +90° 0.3 s, triangle flip spring ζ .8 / 3 Hz, half-disc +180°, middle bar slides to a new length);
  colour window swaps cells on beats with per-cell phase (some cells hold, the centre stays empty); concentric arcs breathe outward on each beat.
  Words: a solid bar wipes across the word in 0.07 s, collapses to an 8–14 px underline by 0.2 s, and the underline stays under the word being sung. Lines rise out of a mask (`snappy`), exit up in 0.2 s (inExpo).
  Ground changes use a circular-hole wipe from (0.7W, 0.32H), 0.45 s outQuint.
- **Textures:** mottled old paper (two octaves of smoothed noise, multiply 16–25%); screen-print ink voids on every shape (source-atop); dark specks; 5% grain.
- **Signature moves:** the frieze of construction modules above the lyric (one module trades its motif for another on every new line); the pointer rod; the 3×3 colour window; a giant red disc + rotating blue square behind the chorus; the yellow hero block.
- **Accent rule:** the yellow block always means "hero word" (red block on the yellow ground). Text never sits on a shape that fails 4.5:1 — black text only over paper/yellow, cream text only over black/blue/red.
- **Banned:** gradients, glow, rounded corners, black in the colour window (reads as a broken cell), centred layouts, more than three primaries.
- **Sources:** recipe `风格配方/12_bauhaus.md` from huashu-art-motion by alchaincyf (github.com/alchaincyf/huashu-art-motion, MIT, © 2026 alchaincyf), local copy at
  `skills/mg-huashu-art-motion/references/风格配方/12_bauhaus.md`; review loop after its `08-风格作者规范.md` and `16-风格演示95分协议.md`. Translated and re-implemented for typographic cues; no recipe code was run.
