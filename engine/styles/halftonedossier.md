# halftonedossier — "Halftone Dossier"

**Pitch:** a retro print case file that is read out one exhibit at a time. Cream archive paper, overprinted halftone dot screens in a few flat inks, heavy serif headlines with misregistered shadows, and rubber stamps that slam on the beat.

**Use it for:** announcements, explainers and calls for applicants that should feel loud, playful and bureaucratically serious at the same time ("the case for X").

## Palette
| Role | Hex |
|---|---|
| Paper ground (multiplied mottle, fibres, vignette, centre fold) | `#F4ECDD`; sheets `#FBF6EC` |
| Dark ink (outlines, body text, caption bar, chips) | navy `#1D2340` |
| Dot screen (shading, 15° screen) | cobalt `#2E55D6` |
| Overprint shadow ink (+8/+8 misregistration, caption shadow, second screen at 75°) | pink `#FF5A87` |
| **Accent: the keyword** (highlighter swipe under hero words, keyword in the caption bar, flat fills of props) | yellow `#FFC628`. Navy on yellow is 9.8:1 |
| Stamp red (verdicts only: stamped keywords, rapid-fire facts, the deadline) | `#C4253A` (4.9:1 on paper) |
| Night file (bridge) | ground `#18203F`, dots `#2A3568`, paper-colour type (13.6:1) |

## Signature
1. **Must-have:** the whole frame is paper. A cream sheet with low-frequency mottle, fibres, a vignette and a centre fold is multiplied over everything (dark scenes too), with dust specks reseeded every 2 frames.
2. **Must-have:** shading is never a gradient. Rotated halftone screens (step 22–24 px, k ≈ 0.66) follow density fields: a radial halo round the subject, dots crowding the frame edge, a lit-from-above ramp. A second screen at a different angle is overprinted with multiply.
3. **Must-have:** headlines are a black-weight serif, set left near the margin, with a +8/+8 misregistration shadow in the overprint ink. Each glyph drops in and lands with a damped squash.
4. **Bonus:** rubber stamps (a double rounded rectangle, ink grain eating the edges, 93 % opacity, tilted) slam from 2.6× to 1× in 0.09 s, with a bounce and a camera shake on the same frame. Also ink-outlined props (folder, clock, sticky note, magnifier, speech bubble, starburst) with 10 fps line boil, and a navy caption pill with a pink offset shadow.
5. **Forbidden:** gradients or glows as shading, dissolves, fades-in, boil on text or dots, more than five inks plus paper, and riso-style grain as the whole look.

**Composition rule:** compose like a printed page. Headline top-left on the margin, the subject or exhibit right-centre, the caption bar bottom-centre, the chip (kicker) top-left.

## Type (substitutions)
- **Fraunces 900** in place of a black slab/serif (Noto Serif SC 900): titles 140–210 px, lyrics 110–160 px, labels 74 px. A paper "trap" stroke keeps them readable over dots.
- **Dela Gothic One** in place of Bagel Fat One, for the giant fact displays (up to 320 px): yellow fill, a navy dot screen clipped to the glyphs (denser at the foot), an 8 px ink outline and a misregistered plate.
- **JetBrains Mono 800** for chips, card labels and the CTA checklist (30–32 px).
- **Archivo 900** for the caption bar (40–46 px) and the stamps.

## Motion tokens
- Glyph pop: lead the word by 60 ms, 0.022 s stagger per glyph, a drop of 80 px with outBack (0.3 s), then a squash `scale(1/sq, sq)` with a damped cosine. Unsung words wait as a 12 % ghost plate. Lines exit in 0.16 s (inExpo) by collapsing into the page.
- Keyword: a yellow highlighter swipe on the word's timestamp (0.18 s outExpo), multiplied under the ink.
- Props enter by scaling from 0 with overshoot (0.4 s), breathe on every beat (3.5 % squash), and leave in 0.14 s. The clock hand ticks once per beat, and the speech-bubble dots count the beats in the bar. Line boil is ±2.6 px at 10 fps.
- Stamp: 0.09 s ease-in from 2.6×, then a bounce `1 + 0.05 sin(30t) e^(−9t)` and a shake of 10–22 px with quadratic decay over 0.32 s.
- Transitions: a dot wipe on every main-cue change (an 80 px grid that grows to full cover and shrinks back in 0.44 s with a diagonal delay, the wipe colour cycling yellow/cobalt/pink/navy). A hard cut with a white flash (capped at 0.5) at each chorus.
- Camera: locked and frontal, with a 0.5 % beat pulse in titles, choruses, the outro and the CTA.

## Section evolution
- Title: a cobalt halo round the subject (a case folder, then a magnifier) and pink dots at the edge.
- Verse: the field changes per line (halo, edge crowd, lit-from-above ramp, corner glows), and the prop changes per line.
- Pre-chorus: the dots crowd in from the edges as the section advances (tension).
- Chorus and outro: yellow radial rays that ratchet one notch per downbeat (the second chorus turns the other way) and a bloom that swells on downbeats. An evidence sheet sits in the subject slot, and the line's keyword is stamped onto it on its timestamp.
- Call: concentric dot rings that move outward one ring per beat.
- Bridge: the night file. A navy ground with a lighter dot layer and paper-colour type.
- Facts: four case cards rise from below, one per item, and each item's figure is stamped onto its card.
- Single facts: a giant halftone-filled display word. The deadline (OCT 21) is a giant red stamp.
- CTA: the headline, a checklist ticked in red one item at a time, the yellow highlighter moving every two downbeats, and the date stamped onto an evidence sheet.

## Textures
The paper is built once at load (a mottle tile, fibres, the vignette, the fold) and multiplied in `post`. Stamps and giant fact words are cached canvases. Dot screens are one path per layer per frame, and there are no per-pixel loops per frame.

## Banned
Gradients as shading, glows, dissolves, invented case numbers or dates, HUD corner labels, logos, characters or faces, boil on type.

## Sources
Source: Lemo-Opuscar "Halftone Dossier" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/halftone-dossier

The local copy is `community/lemo-opuscar/styles/halftone-dossier/STYLE.md`. We used poster.jpg for the palette and the page grammar. The demo film code was read for techniques only (dot-wipe timing, stamp slam, paper build), and its story, characters and shots are not used. Engine: `engine/STYLE_API.md`.
