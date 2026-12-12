# eraimpressionism — "Broken Colour, Open Air"

**Pitch:** an 1874 Impressionist landscape that moves. Every view is repainted in short broken strokes of unmixed colour. Lights lean warm and shadows lean violet, a big sky carries the words, and one small orange-red note (the sun, the poppies) sits off-centre. Each new view breathes in through a quick fog of primer strokes.

**Use it for:** invitations, culture and recruitment films, and any calm, optimistic film that should feel sunlit, human and open, not corporate.

## Palette
| Role | Hex |
|---|---|
| Sky (cobalt → pale cerulean → cream at the horizon) | `#557FBC` → `#A3BAD3` → `#E6E3D8` |
| Cloud lights / cloud undersides (violet-grey) | `#FBF6EA` / `#B4B1C8` |
| Foliage (light → mid → cool shadow) | `#7E8C4E` → `#5D6E3E` → `#3F5350` |
| Field / wheat ochre | `#C7C3A0` → `#A08F66` |
| River water (grey-blue, never pure blue) | `#A2B3BC` → `#5F7690` |
| Dawn harbour (fog teal → peach haze) | `#6F7E79` → `#B79C86`, water `#4C6560` |
| Sun / poppy (motif colour only) | `#EE5A22`, `#E0482A` |
| Type: ultramarine dab-fill | `#1F2A5E` (with `#2B3A78`, `#18214A`) on light haze `#F3ECDF` |
| Type: words not yet sung | mid violet-blue `#4A5578` (≥ 6:1 on the haze) |
| **Accent (one meaning: the film's own name)** | vermilion `#A3301A`. Used for the film's key terms (`M.key`, from its main title or `TIMELINE.key`) and the CTA date. It has 5.7:1 contrast on the haze |

## Signature
Anchors (public domain, Wikimedia Commons, saved in `out/refs/eraimpressionism/`): Monet, *Impression, Sunrise* (1872); *Poppy Field near Argenteuil* (1873); *Woman with a Parasol* (1875). The contact sheet was checked: these are three different works.

1. **Broken colour (must-have).** Every surface is made of short, slightly bent dabs laid side by side. The colours are not blended. The light primer shows through the gaps. No region is a flat fill or a smooth gradient.
2. **Coloured light and coloured shade (must-have).** Lights lean warm (cream, pale yellow, pink). Shadows and undersides lean cool (violet, blue-green). Black is never used.
3. **Big sky, low horizon (must-have).** The sky fills half the frame or more. The clouds are loose sweeps, and they lie on the diagonal when the sky is windy.
4. **Water breaks reflections into horizontal dabs (bonus).** The sun's reflection is a column of short orange strokes. The bank and the sails repeat below the waterline in broken pieces.
5. **One hot note against greys and blues (bonus).** A small orange sun or a drift of red poppies, placed off-centre.
- **Forbidden:** dark outlines, hard vector edges, black, a full-screen boil or re-shuffle of strokes, swirling flow-field strokes (that is Van Gogh, `09_postimp`), and thick knife planes with raking light (that is `impasto`).

**Palette relationships:** lights lean to cream and peach, and darks lean to violet and blue-green. Middle tones stay greyed (chalky blues, sage, ochre). Saturation is spent only on the sun or poppy red.

**How it differs from its neighbours:** compared with `impasto`, the strokes are small and fast, the colour is broken, the key is high and the light is flat midday or fog, with no knife planes and no raking light. Compared with Van Gogh / post-Impressionism, the strokes follow the surface of each region (horizontal water, diagonal wind, upright grass) and never swirl, and there are no contour lines.

**This style's composition rule:** a low horizon with the sky over half the frame, and the words set in the sky. One small saturated orange-red accent sits off-centre against greys and blues. Water or field stretches the foreground into horizontal broken strokes. Captions sit low on the field or the water, on a haze patch.

## Medium layer
Each view is drawn as clean forms first (sky gradients with lilac and cream patches, tree clumps, field polygons, sails, boats). At load, these forms go through `broken()`, which is re-implemented from huashu `lib/medium.js` `MEDIUM.broken`. The pass first lays a soft down-sampled base (the primer). Then it draws one dab per sample. The dab follows the angle field of its region, and its colour is jittered warm in the lights and cool in the darks. The draw count per cell is fixed, so the strokes never reshuffle. Dab size follows a skewed spread (many small touches, a few large ones) and the angle jitter grows as dabs get smaller. A primer wash under the strokes lets the light ground show in the gaps, most on the dawn water. Cloud edges are broken stochastically (a dab survives in proportion to cloud alpha), so no cloud has a smooth rim. Farmhouses, sails and sail reflections are laid after the pass as hand dabs inside their shapes (lit wall / violet shadow side / terracotta roof; a lit mainsail and violet jib; reflections as rows of short horizontal touches with water between them). Poppies are added after the pass as pure red dabs. The recipe keeps poppy red out of the palette jitter, and so does this port. Clouds are a separate wide layer, also repainted with strokes. A canvas weave is baked into the plates. The work per frame is drawImage plus about 100 glint strokes, with no pixel loops.

## Motion tokens
- **Fog breath:** a new line or cue brings a new view in 0.26 s. A full-frame haze of primer-cream strokes swells over the old view, the plate is swapped under it, and the strokes thin to uncover the new view. Two views (and two horizons) never share a frame.
- **Words brushed in:** each word drags in from the left on `w.s − 60 ms` over 0.16 s. A loaded brush tip rides the leading edge. Unsung words wait in solid mid violet-blue, so the layout never moves and they stay readable. The haze patch behind a line is scumbled in first (0.16 s); it is made of pale cream, yellow, pink and lilac dabs with a ragged rim, never a gradient.
- **Exit:** the old line dissolves into the haze in 0.2 s, before the new view is painted.
- **Clouds** drift all the time. Each downbeat adds a gust, which is stronger in choruses. **Water rows** slide against each other, so the reflections break, and harder on downbeats. **The sun's reflection** dabs wobble and flicker. **Sunlight glints** flicker irregularly (a product of two sines), and a subset flares on each beat. **The camera** drifts slowly across each 1.1× plate.
- **Choruses** hit harder: windy diagonal skies, larger type (up to 168 px), a 1.4% push-in on each downbeat, and stronger gusts.

## Section evolution
- Titles: the dawn harbour (orange sun in fog), then the poppy field.
- Verse: poppy field and river at Argenteuil (white sails), alternating by line.
- Pre-chorus: river, then windy hill.
- Chorus: windy hill (diagonal cloud sweeps) and the poppy field.
- Call: dawn harbour.
- Bridge: dawn harbour and river under a violet dusk glaze.
- Outro: poppy field and windy hill under a golden late-afternoon glaze.
- CTA: the dawn harbour, with the sun slowly rising.

## Type
Cormorant Garamond 700 (a 19th-century French old-style face) for lyrics (110–168 px), titles and fact numbers (up to 250 px). The letters are filled with an ultramarine dab texture, so they read as paint, not ink. Cormorant 600 italic is used for kickers, labels and captions (38–52 px).

## Self-score (protocol 16, after the fix round, before independent review)
Signature 30/35, medium 17/20, composition 12/15, form 12/15, motion 8/10, technical 5/5 = **84**. Known weaknesses: the text haze patches are large and read as big cumulus clouds, and the fog breath between views is a brief lightening of the whole frame.
