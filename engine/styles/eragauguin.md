# eragauguin — "Cloisonné Field"

**Pitch:** a Gauguin canvas from Pont-Aven and Tahiti that moves. The ground tilts up into stacked bands of symbolic colour: vermilion, chrome, salmon and teal. Each band is filled with parallel near-tone brush strokes and ringed by an uneven Prussian contour. A dark or bonnet-cream foreground mass is cropped by the frame edge, and every sung word is painted into that mass on its own timestamp.

**Use it for:** cultural, community and recruitment films, and invitations that should feel warm, hand-made and a little mythic. It is calmer than the van Gogh and more earthy than the Matisse cut-outs.

## Palette
| Role | Hex |
|---|---|
| Vermilion field (Vision after the Sermon) / pool | `#C4381B` / `#A32E16` |
| Diagonal trunk (purple-brown, light streak) | `#5B2C48` / `#7E4560` |
| Chrome yellow / ochre / dark ochre (Yellow Christ hills) | `#E8B830` / `#D4A02C` / `#B07E1C` |
| Rust crowns / olive hills / grey-cream sky | `#B5501C` / `#857140` / `#C9C0A0` |
| Arearea bands: olive greens, salmon, blue-grey trunk | `#6E7C48` / `#55663E` / `#C98068` / `#6D7790` |
| Night (Where Do We Come From): ink-teal → teal → sea-green, gold mounds | `#13232F` → `#164150` → `#2B5560` → `#4C6F66`, `#A8884A` |
| Shore: lagoon / lilac / salmon sand / orange | `#3E6680` / `#8A7AA8` / `#C98068` / `#DE9A5A` |
| Contour (never black) | Prussian `#1B2A44`; ultramarine `#2A3A6A` on the cartouche |
| Text masses: dark | violet-black `#2A1A2C`, Prussian `#1B2A44`, deep green `#1F3326`, wine `#3A2230`, with cream letters `#EFE6C8` (≥ 11:1) |
| Text masses: light (the bonnets) | bonnet cream `#DCD3B6`, with Prussian letters `#1B2A44` (≈ 10:1). The shadow pool is lilac-grey `#CFC9D0` |
| **Accent (one meaning: the hero word and the call/date)** | chrome `#E8B830` on dark masses (≈ 9:1); deep vermilion `#A32E16` on bonnet masses (≈ 5:1) |

Source: huashu-art-motion recipe 48_gauguin (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
Reference anchors come from Wikimedia Commons, via `fetch_reference.py`. The contact sheet is at `out/refs/eragauguin/接触表.jpg` and the side-by-side at `out/refs/eragauguin-side.jpg`. The works are *Vision after the Sermon* (1888), *The Yellow Christ* (1889), *Where Do We Come From? What Are We? Where Are We Going?* (1897–98) and *Arearea* (1892). All four were checked on the sheet: they are four different works, and all are by Gauguin.

1. **Must have: symbolic flat colour fields.** These are large abutting areas of non-natural colour, such as a vermilion ground or chrome hills, with no gradients, no cast shadows and no perspective vanishing.
2. **Must have: a cloisonné contour.** Every form is ringed in Prussian blue, never black. The line is uneven: a thin base pass, then two dashed swelling passes, like a loaded brush that runs dry.
3. **Must have: a brushed matte surface.** Inside each field, parallel near-tone strokes run in one direction per field, and the jute canvas weave shows through the thin paint everywhere, letters included.
4. **Must have: the tilted-up ground and cropping.** The ground stands up as stacked wavy bands. One diagonal (a trunk, or the mass edge) slices the frame. The foreground mass is cropped by the frame edge, as the bonnets and dark dresses are in the *Vision*.
5. **Bonus:** rounded, swelling forms only (smooth closed curves, never polylines): broad fronds, round-crowned trees, five-petal tiare flowers, cream wave crests (Le Pouldu), lilac-grey shadow pools inside the masses, and a chrome-yellow painted title cartouche in the corner, as in *Where Do We Come From*.
6. **Forbidden:** people, Breton women, Tahitian figures, the source scene's boy and goat; van Gogh comma impasto or swirls; Impressionist broken colour; Matisse-style unoutlined cut paper with pinned shadows; neutral black or grey; glow; frame-wide random colour changes.

Palette relationships: lights lean warm, toward bonnet cream, chrome and salmon, and never pure white. Darks lean cool, toward Prussian, teal and violet-black, and never neutral grey. The near-tone strokes inside each field follow the same rule: light strokes shift warm and dark strokes shift cool.

## Composition rule
The ground is tilted up into stacked bands of symbolic colour, one diagonal slices the frame, and a dark (or bonnet-cream) foreground mass is cropped by the frame edge. Lyrics are painted into that mass. Claims go into a chrome-yellow corner cartouche, the way Gauguin lettered titles into his canvases.

Each section uses its own shape:
- Verse: `left` and `right`, a mass rising full height with the landscape visible on the other side, or `low` and `lowR` for long lines.
- Pre-chorus: the frame starts to tilt (`slash`, with `low` for long lines).
- Chorus: the *Vision* cut. `slash` and `slashR` are one straight diagonal edge across the whole frame, with the mass cropped on three sides and the purple-brown trunk crossing the free corner. The lyric rows step down along the diagonal, 56 px per row.
- Bridge, and the second title: the *Where Do We Come From* frieze. One long dark ground band runs across the picture, cropped left and right, with the night bands above it and the gold mound below.
- Outro: the slash and frieze shapes alternate.
- Call: `low` with the sun disk.
- CTA: `cta`.

## Type
**Fraunces** 700 for lyrics and titles, 110–200 px (round, soft serifs suit the round forms). Each word sprite is painted with a dry-brush tile of its own colour. **Fraunces** 600 italic for kickers, labels, captions and sub lines, 40–64 px.

## Motion tokens
- Words are painted on at `w.s − 60 ms`. The brush pulls across each word left to right in 0.15 s, with a fading loaded-brush tip at the edge. Unsung words wait as a 14% ghost. Text never moves.
- Line change: the sung line lifts off in the 0.08 s before the next plate comes in, so no clipped letters ride the seam. The next plate is then laid in along a slanted diagonal (0.34 s, outQuint, alternating direction), with a fresh Prussian contour on the seam. The new line's ghost grows with the wipe.
- Crowns, fronds and trunk clumps sway from their root, which is buried behind the band in front: a slow sine plus a downbeat kick and a small beat kick. In the chorus the kick is 1.6× stronger.
- At most three large tiare flowers per plate. One is already open, and the others open on the first beats of the plate (outBack, 0.26 s).
- Shore crests roll along the lagoon on an exact 2600 px period, so they never jump, and they swell 6% on downbeats.
- The call sun disk breathes on beats (+7%) and downbeats (+5%). Cartouches paint in along the diagonal in 0.25–0.3 s. Exits take 0.16–0.2 s (inExpo).

## Section evolution
- Title: the *Vision* (vermilion, diagonal trunk, bonnet mass), then the night frieze.
- Verse: shore, Arearea and the Yellow Christ hills rotate by line, using side or low masses.
- Pre-chorus: yellow hills, Arearea and the Vision, tilting into the slash.
- Chorus: the Vision slash at full heat, with Arearea and the yellow hills, and harder sway.
- Call: a vermilion field with a breathing chrome sun.
- Bridge: the night frieze.
- Outro: shore, Vision and night, alternating slash and frieze.
- CTA: night, with a wine mass.
- Rapid facts: four tilted dark fields over Arearea, each with its own stroke angle and each laid in on its item.

## Medium and performance
- **Dry brush.** Each field passes its own stroke angle to a wrapped 512 px tile. A tile is about 70 loaded-brush bundles of 5–10 bristles, 110–340 px long. Each bristle breaks into dashes toward its dry end. Under the strokes are thin-paint pools in a near-tone pair: the light strokes lean warm and the dark strokes lean cool.
- **Fields are distinct.** No two neighbouring fields share an angle. The bands alternate near-horizontal and steep, the masses have their own angle per shape, and the flat second-tone halves of fronds and crowns are cut at a different angle again.
- **Jute.** One full-frame jute layer is baked at load. The threads are irregular (5–8 px), with slubs and thin-paint absorption. Thread valleys are pre-alpha'd umber and thread tops a faint cream, so the weave shows through thin paint and through the letters.
- **Plates.** Each plate caches three layers: the back scene, the front bands (cropped to the lower frame) and the cropped mass. They are kept in an LRU of 8.
- **Speed.** In-page draw time has a median of about 10 ms per frame. Plate changes take 150–450 ms on the frame where the plate is first built. With `--workers 1` on the shared, heavily loaded host, frames 60–64 s rendered at about 8.5 fps.

## Self-score (fix round, 100-point table)
These are the author's own scores; the independent reviewer decides.

| Part | Score | Notes |
|---|---|---|
| Signature | 31/35 | Each field now has its own angle and near-tone pair. The Vision diagonal and the frieze are used in whole sections. |
| Medium | 15/20 | The strokes are larger, irregular and dry-brushed, and the weave is visible. The paint is still cleaner than Gauguin's. |
| Composition | 13/15 | |
| Form | 11/15 | The motifs are fewer and larger, set in the fields, and rooted behind the front bands. The crowns are still simple. |
| Motion | 7/10 | |
| Technical | 5/5 | The clipped wipe fragments are fixed, and the cartouches sit 120 px or more from the top. |
| **Total** | **82/100** | |

## Known weaknesses
- The forms are still cleaner and more evenly coloured than real Gauguin paint.
- The motifs are generic (fronds, crowns, crests, tiare), because people are out of scope.
- Verse frames still use the banded-top, mass-below layout most often.
- The stronger texture makes frames heavier to encode, so renders are about 20% slower than the previous version.
