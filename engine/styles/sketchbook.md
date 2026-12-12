# sketchbook

**Pitch:** graphite on a dot-grid notebook page, with one terracotta accent. Every element is drawn in a fixed order: pencil, then ink, then a colour wash.

**Use it for:** warm, human explainers, invitations, "how we think" pieces and anything that should feel made by a person. Not for slick product UI or data-dense dashboards.

## Palette
| role | hex | use |
|---|---|---|
| paper | `#F2EAD8` | the page (dots / ruled / graph variants, cached) |
| ink | `#2A2420` | settled lines and all readable type |
| graphite | `#6F6A63` (light `#9A948B`) | construction lines, pencilled preview of unsung words, notes, doodles |
| terracotta | `#D97757` | **only** the hero word or number, as a multiply wash under the ink. Never used as text colour (it fails 4.5:1) |
| card | `#FFFDF6` | caption index card |

## Type
- Lyrics (verse, pre, bridge): **Patrick Hand** 400, 116–200 px, at most 2 rows.
- Hero (chorus, outro, titles, fact numbers, CTA): **Permanent Marker** 112–290 px, with a graphite hatch shade offset by 5.5% of the size.
- Notes, kickers and line tags: **Caveat** 600/700, 44–60 px, graphite. Captions: Patrick Hand 52 on a card.
- Glyphs never jitter. Only the drawn lines boil, so the line being read stays still.

## Motion tokens
- **Boil:** `B = floor(t*12)`. The tremor reseeds every 1/12 s (on twos). Structure is seeded by key and does not move.
- **Order:** pencil guide rule (0.25 s) → pencilled preview of the whole line → ink write-on per word from `w.s − 0.06` over `clamp(0.8·dur, 0.10, 0.28)` s → terracotta wash (0.3 s) → loop circle on chorus hero words (0.35 s).
- **Write-on:** a left-to-right clip with ease-out-cubic. A line-drawn pencil prop rides the pen tip and flips to the left hand past x = 1380.
- **Exit:** an eraser wipe, left to right, 0.20–0.22 s. This is faster than any write-on.
- **Camera:** the page leans ±0.3° on each new line or card, using `M.track` with ζ 0.9 at 2.4 Hz. It settles in under 0.4 s.
- **Doodles:** graphite margin doodles (star, spiral, birds, arrow, sun, bolt, asterisk, cloud) are drawn into the free paper. A new one starts every 8 beats in verses and every 4 beats in the chorus, where they are drawn in ink.

## Textures
The page is cached once per variant: tooth specks, fibres, vignette, graphite smudges, a coffee ring and a left spiral binding. Fact cards use graph paper, pre and bridge use ruled paper, and everything else uses the dot grid. On top sits overlay grain at 4.5%, and the grain boils on twos as well.

## Signature moves
- Pencilled ghost of the whole line → each word inked as it is sung → terracotta wash on the hero word.
- An ink loop circle around chorus hero words. A checklist with ink ticks for the rapid-fire facts.
- A pencil construction box around titles and facts, drawn before the ink.
- The CTA date is boxed, inked, washed and then circled.

## Banned
- A second accent colour, highlighter yellow, red marker, gradients for shading, flat drop shadows (use a smudge or hatch), typeset-looking type, jittering glyphs, and fades (things are drawn or erased).
- Full-bleed fills that hide the page, or text in terracotta.

## Credits
- Palette, pen model (ink plus a disagreeing second pass, two-pass graphite, index-based tremor), page recipe and drawing order adapted from **cth9191/animate**, sketchbook style: https://github.com/cth9191/animate (MIT).
- All code here is an original implementation on the motion-studio engine (`M`). No source code was run.
