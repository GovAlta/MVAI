# eramonet — "The Pond Without a Horizon"

**Pitch:** late Monet's water-lily pond seen from above. There is no horizon and no sky. The water runs from edge to edge, the light is only a reflection, and each sung word surfaces like a reflection that knits together and sends out a ripple.

**Use it for:** calm, warm, reflective films such as invitations, recognition and wellbeing, where the message should feel considered rather than loud.

## Palette
| Role | Hex |
|---|---|
| Water, morning (light top → deep) | `#7E9CC4` → `#93AFD6` → `#5D7FB4` → `#4E6CA2` |
| Water, green reflections | `#4C7268` → `#2F5452` → `#28474C` |
| Water, mist / agapanthus | `#A9A6C2` → `#8D8FB0` → `#6E6E92` |
| Water, sunset reflection | violet `#5A5C9A`, rose `#C48A7E`, gold `#F2C674` |
| Water, dusk | `#4A4C88` → `#262864` |
| Willow / tree reflections (darks lean violet-green, never black) | `#3F6A58` `#4F5F8F` `#1F3E36` `#2A2E62` |
| Lily pads (blue-green body, violet shadow strokes, rare lit dab) | `#6F9A86` `#5A8A82` `#4A7278` `#5E5C9E` lit `#B4C890` |
| Lily flowers | `#F2A6BF` `#FBF4F0` `#E88AA0` |
| Bridge (own layer) | `#3F8A62` / `#7CC8A0` / `#8FDCAE` |
| Cloud-reflection clearing (behind text), by hour | morning `#F1ECE0`, sunset dim gold `#EDD4A2`, mist/dusk thin lilac `#E6E2EE` / `#E2DAEC` |
| Ink (all text) | indigo `#2A2858` (sung) and violet-blue `#4A4880` (waiting, flat). Contrast on the clearing is 11:1 and 4.9:1 or more |
| **Accent (one meaning: the video's own key terms)** | lily rose `#B02A55`, given only to words where `M.key(word)` is true, and to the CTA date. Contrast on cream is about 5.8:1 |

Source: huashu-art-motion recipe 28_monet (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
Anchors (public domain, in `out/refs/eramonet`): *Water Lilies* (1906, Art Institute of Chicago), *Bridge over a Pond of Water Lilies* (1899, Met), *Water Lilies (Agapanthus)* (1915–26, Cleveland).

1. **Must have: no horizon.** The view looks down onto the water, and the surface fills the frame. The sky appears only as pale reflected patches inside the water.
2. **Must have: the vertical and horizontal weave.** Willow and tree reflections hang down from the top edge as vertical drags. Long horizontal water strokes cross them.
3. **Must have: lily rafts in perspective.** The pads are notched, flattened ellipses. They get smaller and flatter toward the top and drift in bands. The pads are blue-green broken by violet shadow strokes, with a lit dab on only some of them. The flowers are two or three loose unmixed pink and white dabs, with no petal geometry.
4. **Must have: broken colour with no outlines.** Two repaint passes are cached at load (13 px horizontal strokes, then a sparser 10 px pass), and the stroke direction follows the region. Nothing has a keyline.
5. **Bonus: the series logic.** The pond is shown at different hours (morning, green reflections, mist with agapanthus reeds, sunset gold, dusk), plus the green arched bridge over a foliage wall with no sky.
- **Forbidden:** a horizon line, a painted sky, black, outlines, a vermilion sun (that belongs to the neighbouring style eraimpressionism), flat single-green pads, sticker flowers, dashed vector rings, digital slice or glitch transitions, and a full-screen boil.

**Palette relationships:** lights lean to cream, rose and pale gold (reflected cloud and sun). Darks lean to violet-blue and deep blue-green, never to black or brown. A thin lilac haze, rgba(172,152,204,.12), unifies every hour.

**Neighbour split:** eraimpressionism (1874 plein-air) keeps a low horizon, a real sky, drifting clouds and a vermilion sun. eramonet never shows the sky directly, has its strokes cross at right angles (vertical reflections against horizontal water), and changes mood by the hour, not by the place.

## Composition rule
This is a plunging view onto the pond with no horizon. Lily rafts drift in bands along the top and bottom edges, and the words float in an open clearing of reflected cloud light between the rafts. That clearing sits off-centre: upper-left or lower-right on alternate lines. In the bridge view the clearing moves below the arch.

## Type
- **Fraunces** 600 for lyrics, titles and fact numbers (110–200 px). It is a soft fin-de-siècle serif. The letters are filled with a tile of short horizontal indigo strokes, so the text is painted rather than flat.
- **Fraunces** 500 italic for kickers, captions, notes and subs (36–50 px), in the dark ink. **Fraunces** 600 italic for labels (38–50 px). Labels, notes and subs use a balanced wrap, so no word is left alone on the last row.

## Motion tokens
- **Surfacing word:** each word appears at `w.s − 60 ms` the way a reflection steadies: opacity rises from the waiting tint while two faint copies, at most 4 px either side, close up into one horizontal brush smear. Full ink by 0.35 s, then the word stays still. Unsung words wait in a flat violet-blue `#4A4880` (at least 4.9:1 on every clearing, including the thin mist one), and turn into the stroked indigo ink as they are sung, so a line is always readable before it is sung.
- **Exit:** the line fades back into the water with the same few-px smear in 0.2 s, faster than it surfaced. No slicing, no offset bands.
- **Water:** the plate is drawn in 8 px rows, each sliding sideways, so the reflections break. The amplitude grows toward the viewer and kicks on downbeats, and harder in the chorus.
- **Light flecks:** horizontal flecks flicker irregularly and jump sideways at 10 fps, as in the recipe. A hashed subset flares on every beat (more in the chorus).
- **Pads:** two pad layers, far and near, drift at different rates for parallax.
- **Raindrop:** on every downbeat a ripple opens in the open water, painted as broken horizontal dabs on an ellipse (ry = 0.22 rx): light dabs on the far rim, violet shadow dabs on the near rim, some dabs missing. Ripples live only in the water layer, never over the words.
- **Change of hour:** the old surface breaks up (the row amplitude rises) while the new hour settles out of it (0.6 s).
- **Clearing:** it opens horizontally from its centre and sways gently with the water. It is not a feathered card: it is cut into rows of uneven height, and each row ends at its own length with a rounded stroke end, so its rim reads as horizontal water strokes. The rows under the text always reach past the text. The hour sets its character: morning splits the outer rows into thin separate cloud bands, sunset is a dimmer gold with short rows, green and bridge drag the rows sideways, mist and dusk are a thin veil (78%) through which the water shows. There are no confetti dashes inside it.

## Section evolution
Title: morning, then the bridge. Verse: morning and green reflections, alternating by line. Pre-chorus: mist with reeds, and morning. Chorus: sunset gold and the bridge, with bigger rings and gold flares. Call: the bridge. Bridge section: dusk and mist. Outro: sunset and morning. Facts: mist, with four clearings in a diagonal raft. CTA: morning.

## Performance
Six hour plates (2112×1188, two repaint passes, pads repainted on their own layers) are built once on first use and cached. Per frame there are only integer row blits, two pad layers, about 110 flecks and the text. There is no per-pixel work per frame.

## Banned
Figures, the girl and cat vignette from the recipe, a horizon or sky, outlines, glow, a vermilion sun, more than one saturated accent, and text outside a clearing.
