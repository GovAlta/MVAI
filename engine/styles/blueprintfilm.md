# blueprintfilm — "Cyanotype Patent Sheet"

**Pitch:** the whole film is one sheet of cyanotype paper. Pale blue-white technical line work drafts itself on uneven Prussian blue in drafting order, one layer per beat, and the lyrics are hand-lettered drawing notes.

**Use it for:** engineering, build and design stories, hardware or programme launches, explainers about how a thing is put together. Any film where "we designed this carefully" is the message.

## Palette
| Role | Hex |
|---|---|
| Sheet, standard exposure (verse, title, facts, outro, CTA) | `#18336B` → `#2A58A6` fbm mottling |
| Sheet, deep over-exposed (chorus, call) | `#0F2350` → `#1D3F80` |
| Sheet, sun-bleached (bridge) | `#21477F` → `#3A6DA8`. White on `#3A6DA8` is still 4.7:1 |
| Line work and lettering (one hue, weight and softness vary) | `#E7F0F9`. Unsung words are a 13% pencil ghost |
| Shadow / vignette | `rgb(3,8,24)` |
| **Stamp ink (one non-blue colour, used once: the deadline on the end card)** | vermilion `#FF6E62`. 4.7:1 on the deep sheet |

## Signature
1. **Must-have:** one cyanotype sheet that is a material, not a flat fill. It is baked once at load: fbm mottling between two Prussian blues, horizontal coating streaks, fibres, a cross fold with a bright edge, a dark edge and worn whitening, and specks. The camera holds still for each shot and hard-cuts to a new part of the sheet for each line or cue. The exposure changes by section.
2. **Must-have:** white line work in an ink buffer. The lines are slightly soft (a downsampled bleed), broken up by a paper-grain ink texture that stays fixed on the sheet, and come in four weights (4.6 / 3.0 / 2.0 / 1.4 px). They draw on by arc length, with a glowing nib at the head.
3. **Must-have:** drafting order on the beat: centre lines (long-short dash) → outlines (each solid is knocked out of the ink first, painter's order) → detail → 45° fine-line hatching → dimensions → numbered balloons. Each layer starts on a beat. Mechanisms step like an escapement: the gears move one tooth per beat, the gauge needle moves one step per downbeat with a back-ease overshoot, the exploded lid lifts on the downbeat, the cutting plane sweeps across, and the load runs across the truss.
4. **Bonus:** live drawing conventions carry the text. Fact numbers are hollow drafted block letters filled with fine-line hatching, measured by a dimension line whose label is the kicker. The rapid facts fill a revision table one row at a time, with revision triangles. The team word gets a revision cloud. Captions are drawing notes in a double-ruled box with a number cell and a leader tick. The outro reads every note back as a numbered notes column.
5. **Forbidden:** 3D rendering, glowing wireframe HUD, marker on white, any hue other than blue and white except the single red stamp, dissolves, and free-floating particles.

**Composition rule:** an engineering sheet read like a drawing. The hand-lettered note sits on one side, in empty sky over lettering guide lines, and the drafted figure sits on the other side. The two swap every line, and the bottom stays clear for the drawing notes.

## Type (substitutions)
We do not have the source faces (Architects Daughter, B612, Allura), so we use these instead:
- **Patrick Hand** caps, +0.03 em, in place of Architects Daughter. Used for lyrics (110–156 px), the sheet header (titles, up to 230 px), table rows, notes and captions (36–60 px). Words are written on left to right from `w.s − 60 ms`, over guide lines at the baseline and cap height.
- **Archivo Narrow** 600 / 700 tracked caps, in place of B612. Used for kickers, dimension labels, fact notes (30–42 px) and the stamp (70 px).
- **Oswald** 500, as hollow block letters with 45° hatching clipped to the glyphs. Used for fact numbers (160–320 px).
- No script face. There is no signature, because the timeline has none.

## Motion tokens
- Figure layers: one per beat from the line's entrance, each drawn on over 0.42 s (inOutCubic).
- Words: a written-on wipe of 0.10–0.22 s (outCubic) with a nib at the head. The layout never moves.
- Line exit: 0.14 s (inExpo), 0.3 s before the next line. Fact exit: 0.2 s. Caption: lettered on in 0.35 s, exit 0.18 s.
- Escapement step: 0.11 s ease-out per beat. Needle: outBack over 0.32 s per downbeat. Oblique depth factor 0 → 0.5 over 0.8 s on the tower.
- Stamp: its blurred shadow sharpens as the stamp falls (0.35 s), and it lands on the first downbeat 3.2 s into the end card.

## Section evolution
Title: sheet header + gears or exploded box · Verse: gears / lattice tower (turns oblique) / exploded box · Pre: bearing housing with a cutting-plane section sweep · Chorus: deep sheet, gauge dial + gears, double underlines, a revision cloud on "maximalists" · Call: one centre line across the sheet, a balloon counted on each beat · Bridge: bleached sheet, Warren truss with a running road centre line, tower · Outro: notes column · CTA: header, numbered notes, the machine running, the red stamp.

## Performance
Three sheet exposures, the ink texture tile and the vignette are cached at load. Per frame there is one ink buffer, a 1/6-scale bleed and no per-pixel loops. About 24 ms per frame in-page. Grain is kept very low because the paper already has texture.

Source: Lemo-Opuscar "Blueprint" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/blueprint
(local copy: `community/lemo-opuscar/styles/blueprint/STYLE.md`, poster.jpg. We read the demo's paper.js, sheet.js and draw.js only for technique: the paper recipe, dimension and balloon grammar. We did not copy any story, machine or shot.)
