# watercolor — "Field Journal in Watercolour"

**Pitch:** a hand-painted field-journal page that paints itself. A watercolour handscroll world on warm cotton paper drifts past, every tree, shrub and bloom brushes itself in stroke by stroke on the beat, and the words are written into the paper sky in an elegant serif.

**Use it for:** calm, warm, curious films: invitations, nature, travel, science explainers, anything that should feel made by hand and read like a journal entry.

## Palette
| Role | Hex |
|---|---|
| Paper (the only white; never painted) | `#f1e9da`, cached with three noise octaves, fibres and a light vignette |
| Ink (type, edges, stems) / light ink | `#2b2520` / `#3d3129` |
| Verse: red-ochre desert (far / mid / ground) | `#cda08c` / `#c4866a` / `#e3bd8c` |
| Pre-chorus: sage and straw | `#bdb7a0` / `#a9ad87` / `#dccb98` |
| Chorus: green with blooms (rose, wattle) | `#a9b6ae` / `#88a462` / `#c9d095`; blooms `#d08a86` `#e0ae35` |
| Bridge: rain blue-grey | `#9fb4c4` / `#7f97a3` / `#b8c4ab`; rain streaks `#6f8aa0` |
| Outro: gold-green | `#c7b18a` / `#6f8a5c` / `#d8c88c` |
| **Accent (one meaning: the team's sun)** | vermilion `#c8442a`: only the sun over the hills, the OCT 21 sun and the end-card sun |
| Word underlines ("maximalist", the deadline) | yellow-ochre wash `#c4923f` |

Source: Lemo-Opuscar "Watercolor Brush" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/watercolor

## Signature
1. **Must-have: everything is brush strokes.** Variable-width ribbons at partial opacity, plus bristle tracks that break into dashes (dry-brush flying white). Overlaps darken like transparent pigment. There are no vector outlines; a darker edge stroke along a trunk is the only "line".
2. **Must-have: things paint themselves in, structure first.** Trunk, then limbs, then leaves. Each object's start is snapped to a beat, and chorus blooms burst together on the downbeat.
3. **Must-have: one sheet of warm fibrous paper is the white.** Washes are three offset jittered passes, each wet at the top and paler below, with a darker pooled rim where the pigment dried and clustered granulation (plus faint backrun rings) inside the hill and ground washes. Depth comes from parallax layers that get paler with distance, with paper-coloured mist bands between them.
4. **Bonus: specimen + note.** Each fact is a new sheet. A hero specimen paints itself in, and a Caveat hand note with a pen leader line grows to it. Above it sits a tracked IBM Plex Mono measured label and the value in Cormorant Garamond.
5. **Forbidden:** pure white paint, hard video cuts and dissolves, boxes behind subtitles, flat vector shapes with noise on top, ink-wash monochrome, and vermilion used for anything other than the team's sun.

**Composition rule:** one painted sheet with generous paper margins. The painted world owns the lower band below the horizon (y 822). Words are written into the unpainted paper sky above it (y 120–470), and labels never cover the subject. Clouds sit at y 505+ so they never cross the type.

## Type
- **Cormorant Garamond** 600 for lyrics (112–168 px), titles and fact values (120–230 px). 500 italic for subtitles and sub lines (40–50 px), sitting on the paper over a paper-coloured halo, not in a box.
- **Caveat** 600 for hand notes (46–58 px). Drawn twice over a halo and revealed left to right like writing.
- **IBM Plex Mono** 500 tracked caps (0.26–0.3 em, 28 px) for kickers, like a measured label.

## Motion tokens
- Words are written in left to right on `w.s − 60 ms`, over 0.16–0.42 s. Unsung words wait as a 10% ink ghost, so the layout never moves. A line leaves through a mist erase: a wavy paper edge rises over it in 0.2 s (inExpo).
- The sun is clipped by the far-hill edge, so it sets behind the range; there is no reflection.
- The world: a lateral dolly. Speed comes from the section (verse 72, pre 96, chorus 150, call 0, bridge 56, outro 46 px/s), smoothed over 1.5 s. Palettes blend over 1.5 s, so the colour carries the song from desert to rain to gold.
- Painting-in: trees 2.4 s, shrubs 1.4 s, blooms 0.6–0.75 s on a downbeat, grass by an upward wipe. Finished objects sway with a small skew.
- Plates: a new sheet of paper with one deckled edge and a soft cast shadow slides in from the left (0.4 s in, 0.3 s out, the sheet leaving to the right). Back-to-back facts lay the new sheet over the frozen previous one.
- The rapid-fire facts are a painter's swatch card: one wash per item, on its own time.
- End card: paper mist rises over the sky and the world's sun fades out. The title is written in, the vermilion sun paints itself in, and the sub items become hand notes with painted dabs. The world keeps painting below.

## Textures
The paper, the granulation/fibre overlay, the hill granulation tile, the tileable ground strip (dry-brush streaks + ink horizon line), the rain tile, the cloud, sun and object sprites are all built at load from seeded strokes. Only objects that are being painted are drawn stroke by stroke. Each frame there is a multiply texture pass and 2.5% grain. No per-pixel work happens per frame.
