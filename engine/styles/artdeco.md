# artdeco — "Gold Line on Lacquer"

**Pitch:** a 1930s gala poster that moves. Engraved gold keylines sit on warm lacquer black, around one centre axis. Everything unfolds from the centre. Bulb marquees switch on letter by letter, counted on the beat.

**Use it for:** invitations, galas, launches, deadlines. Any film that should feel like an occasion with a clock ticking.

## Palette
| Role | Hex |
|---|---|
| Ground (lacquer black / deep) | `#0D0B09` / `#060504`. Panels are `rgba(9,7,5,.93)` |
| Gold banded metal (shadow → base → light → specular) | `#6F5220` → `#C9A24B` → `#F3D98B` → `#FFF4D2` |
| Ivory (type, light) | `#F2E8D5` |
| **Accent (one meaning: the team and the call to act)** | ruby `#8E1B2E`. Used for the "MAXIMALISTS" word plaques, the OCT 21 bulb sign and the CTA date plaque. Ivory on ruby is 7.3:1 |
| Jewel (bridge horizon only, small area) | emerald `#1D6B57` → `#10231F` |

## Type (substitutions)
We do not have the source faces (Limelight, Poiret One, Josefin Sans, Italiana), so we use these instead:
- **DM Serif Display** 400 caps, +0.02 to +0.14 em, in place of Limelight. Used for titles and lyrics: 110–176 px for verses, 112–210 px for choruses. Hero words are gold metal, and the other words are ivory. We chose it because it is a high-contrast didone, which gives the Gatsby-era gloss.
- **Bebas Neue**, in place of Poiret One, as the bulb-sign skeleton. Used for fact numbers, 150–300 px. The glyph is sampled on a hex grid at 0.054 em into bulbs. Its even, straight strokes keep the bulb letters readable.
- **Archivo Narrow** 600 tracked caps (0.22–0.36 em), in place of Josefin Sans. Used for kickers, labels and the subtitle card, 28–42 px.
- **Cormorant Garamond** 600 italic, in place of Italiana. Used for sub lines and fact labels, 44–60 px.

## Motion tokens
- Unfold: a point, then a hairline that grows from the axis (0.18–0.35 s, outExpo), then the bar or cartouche opens vertically (0.35–0.4 s, outQuint), then the text rises in its mask (`snappy` spring).
- Words open from their own midline on `w.s − 60 ms` over 0.16 s (outExpo). Two gold hairlines ride the opening edges and burn off. Unsung words wait as a 15% gold ghost. The layout never moves.
- Phrase rule: a double gold rule grows from the axis at the speed of the line and lands on its last word.
- Bulbs: each one ignites at 1.6× and settles in 0.18 s. Letters are counted one per beat, or one per half-beat when the word is long. After that, a chase dims every sixth column on each beat.
- Mechanical moves: the dial needle (`M.track`, ζ 0.62, 4.2 Hz), the fan ratchet on each downbeat (inOutCubic, 0.32 s) and the doors (close 0.22 s inCubic, open 0.53 s inOutQuart).
- Exits collapse to the horizon line in 0.2 s (inExpo), about 60% of the entrance time.

## Section evolution
- Title: a sunburst and an arch crown.
- Verse: the setting rotates by line. First, a low sun with symmetric skyline setbacks, where a sheen climbs the setbacks on each downbeat. Second, a drifting fish-scale wall. Third, a low gold sunburst.
- Pre-chorus: chevrons stack up both sides, one per beat, counted 1–8.
- Chorus: a Busby-Berkeley kaleidoscope of 12 gold fans that ratchets one notch per downbeat, with a bloom and gold rings. A bulb marquee strung around the cartouche lights from the axis outward and then chases. The second chorus turns the other way.
- Call: a ring of 24 bulbs, with one bulb switched on per beat.
- Bridge: a tunnel of stepped arches pushes in over an emerald horizon.
- Outro: dawn rays grow on each downbeat.
- CTA: the poster.

## Signature moves
1. Counted-light bulb signs for the facts (LEVEL 3, AGENTIC AI, THE DMO, FULL-TIME, 2× A WEEK). OCT 21 lights in ruby.
2. Threshold doors: lacquer leaves with gold chevrons slide shut along the seam and split open into every fact and into the end card.
3. The rapid-fire facts run on a floor-indicator dial. The needle swings to each item, and the item's bulb sign switches on whole.
4. The stepped title bar with wings over an arch crown. The end-card poster carries the date on the one ruby plaque, ringed by bulbs.
5. The subtitle card: a lacquer bar with stepped ends and a double keyline. It unfolds from the centre.

## Textures
Pre-baked sunburst canvases (48 and 36 wedges), the skyline, the fish-scale wall and the fan blade. Grain 0.045 and a warm vignette 0.42. No per-pixel work per frame.

## Banned
Black cartoon outlines, Art Nouveau curves, flat vector fills without a keyline, generic dissolves or slides, off-axis drift, more than one saturated colour, ruby used for decoration, and gold type over gold lines.

## Sources
Lemo-Opuscar (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar — `community/lemo-opuscar/styles/art-deco/STYLE.md`. We used DEMO.md and poster.jpg as reference for the palette and the title-bar grammar. We used no code from it. Engine: `engine/STYLE_API.md`, reference style `engine/styles/swiss.js`.
