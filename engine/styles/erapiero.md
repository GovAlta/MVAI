# erapiero — "Measured Light"

**Pitch:** an Early Renaissance fresco after Piero della Francesca that moves. Pale, even daylight falls on measured architecture in exact one-point perspective, and every line of words is cut into the plaster as a Roman inscription: first the red sinopia underdrawing, then the fill, word by word.

**Use it for:** formal invitations, programmes with a structure and a clear order, and civic or heritage messages that should feel calm, lucid and exact rather than loud.

## Palette
| Role | Hex |
|---|---|
| Sky (top → horizon) | `#A6C0D3` → `#C3D5DD` → `#E2E6DE`. Outro and end card use a warm sky `#B4C7D1` → `#EDE1C9` |
| Ink (incised type) | `#2A1F17`. About 8:1 on the sky, about 12:1 on marble |
| **Accent (one meaning: the hero word, and the deadline)** | vermilion-madder `#862816`. At least 4.5:1 on the sky, about 6.5:1 on marble. At night it becomes `#EFA488` |
| Sinopia (underdrawing, guide lines) | `#A85A3C` at about 50 % |
| Marble / shadowed marble | `#E8E1D2` / `#DCD3C1` / `#B9AE98` |
| Terracotta floor / brick | `#B8694B` / `#B3624A`, floor chequer `#3A332D` and `#ECE5D7` |
| Coffers / lapis | `#5C6B79` / `#2D4F86` |
| Porphyry (frames, roundels) | `#7E2E22`, verde inlay `#4F6B57` |
| Hills (far → near), leaves | `#B6C3B4` → `#A7B490` → `#94A16E` → `#7E8B50`, leaves `#45542F` |
| Plaster ground (intonaco) | `#E9E0CD`, multiplied over the whole frame as `#F2EBDD` with mottle |
| Night (the dream) | `#16223B` → `#253553`, ivory type `#F1E8D2` |

## Type
Cormorant Garamond only, because it is the nearest available face to the Roman capitals of Piero's inscriptions. Lyrics and titles use 700 caps (+0.03 em) at 110–176 px: verse 110–132, chorus 120–168, call up to 176. Kickers and notes use 700 tracked caps (+0.14 to +0.2 em) at 26–34 px. Labels and subs use 600 italic at 32–42 px. Each letter has a 1.5 px light lower-right edge, so it reads as cut into the stone.

## Signature
Anchored on three public-domain originals, fetched to `out/refs/erapiero/` with the contact sheet checked: *The Baptism of Christ* (National Gallery, tempera on panel), *The Flagellation of Christ* (Urbino), and *The Resurrection* (Sansepolcro, fresco). Side-by-side: `out/refs/erapiero-side.jpg`.

1. **Even, cool, pale daylight from the left: must have.** It is high-key and nearly shadowless. Columns, coffers (lit and shaded inner bevels), palace faces, the chest and its sunk panels, piers, trunks and tree crowns are modelled by one soft side gradient (light on the left, shade on the right). Plates are never mirrored, so the light never flips. There is no chiaroscuro and no smoke. All three works.
2. **Measured one-point perspective: must have.** Chequered and gridded inlaid floors, coffered ceilings and vaults, and fluted columns at proportional intervals, all converging on an off-centre vanishing point. The space is split into two zones, a deep loggia and an open court, as in the Flagellation.
3. **Simple, complete geometric volumes: must have.** Cylinders (columns, the tree trunk), boxes (the chest, the palaces), half-domes (the shell conch), and the hanging egg. Edges are clear but softened by the medium, never outlined in black.
4. **Fresco and tempera matte surface: must have.** The pigment is chalky and taken into the lime: a 0.8 px blur, then one left-to-right light over the whole plate, then groups of short parallel tempera strokes in the local colour (lighter on the lit side, darker on the shade side), laid along the form (perpendicular to the form's value gradient, read over a wide window) and kept inside it (a stroke that would cross into another colour is shortened or dropped); large flat fields such as sky and plain panels get only a sparse, near-horizontal scumble, never an even field of scratches, then soft lime blooms, damp patches and dry chalk drags that break large flat fields (floors, sky, panels) into value patches. All of this is applied to each plate and to the sky at load. Over the whole frame comes a multiplied plaster with mottle, grain, pits and faint *giornata* seams.
5. **Motifs: bonus.** Flat cigar-shaped white clouds, a pale tree at the golden section, clear Umbrian hills with small modelled trees set in rows along the field strips, tree crowns built from lobes under one side gradient with curved hatching, a river that holds the sky, a porphyry roundel in the floor, brick palaces with white quoins, a shell apse with the egg (Brera), a marble chest between painted pilasters (Resurrection), and the lit pavilion in a lapis night (Arezzo, the Dream of Constantine).

**Forbidden:** black outlines, sfumato or smoke, deep umber shadows, saturated or neon colour, broken Impressionist strokes, crowded figures, invented text and any figure.

**Palette relationships:** lights lean to warm ivory and chalk. Darks lean to cool slate and blue-grey (coffers, the undersides of the clouds), never to brown-black. The sky goes from cool blue to warm ivory at the horizon. The warm notes are terracotta, brick and vermilion, set against the cool lapis, slate and sage.

**How it differs from its neighbours:** *erarenaissance* (Leonardo) is dark, glazed and smoky, with blue aerial distance and no edges. Here the frame is high-key and matte, with crisp geometry and an even light. *eragiotto* and other fresco looks have flat blue grounds and figures linked by gaze. Here the composition is architecture and measure, with the space done in true linear perspective. *erapastoral* is a soft painted countryside. Here every element is a geometric solid placed on a grid.

**Composition rule:** the frame is a measured stage in one-point perspective, with the vanishing point off centre. The text stands in one calm bay of it (open sky beside a loggia, sky between pilasters, a marble parapet under a vault, or an inscribed tablet on a gridded square), aligned to the architecture's intervals and never floating over a busy area: drifting clouds are moved above or below the text block while it is on screen, and the cypress and the tomb's leafy tree stand outside the bay (the tree sits against the right pilaster, the end-card title is fitted to 1000 px).

**Emphasis:** vermilion comes only from the content: `M.hero(word)` in lyrics, a fact's big line when one of its words is a hero word, and on the end card the longest hero word. Numbers set in Cormorant's old-style figures get extra clearance below the line.

## Motion tokens
- **Giornata cut:** each lyric line, fact and card is a new patch of plaster, laid in from the left along an irregular seam in 0.32 s (inOutCubic). It lays over the previous line or cue, never over black.
- **Inscription:** at the line's entrance, ruled sinopia guide lines (baseline and cap line) draw on in 0.4 s, and every word waits as a red-ochre underdrawing outline. On `w.s − 70 ms`, the word is filled left to right in tempera over 0.22 s (outQuint). Text never moves.
- **Counting the floor:** on every beat, the next row of floor inlay lights up, stepping back toward the vanishing point (the measure of the space is counted). It is stronger in the chorus. In the call section, porphyry rings on the square fill in one per beat.
- **Chorus:** on each downbeat, the camera steps 1.6 % toward the vanishing point (0.45 s outQuint) while the type stays put. The egg in the apse swings on downbeats. The size of the type rises to 168 px.
- **Living parts:** flat clouds drift slowly across every daylight sky, glints run down the river and brighten on beats, and in the bridge the lamp-lit left face of the pavilion breathes on downbeats while the lapis night itself stays flat and even.
- Facts: the tablet opens vertically (0.32 s), then the kicker, big number, label and note are cut in turn. In the rapid-fire cue, four tablets are set one per item, and the current one has the porphyry frame.

## Section evolution
- Title: the Baptism-like valley with its pale tree, then the Flagellation loggia.
- Verse: valley, loggia, tomb chest between pilasters. On its second pass each set is drawn 3.5 % closer to the vanishing point (never mirrored, so the light stays on the left).
- Pre-chorus: loggia and piazza.
- Chorus: the Brera apse (words cut into the parapet), the piazza and the loggia, with the downbeat push.
- Call: the piazza with its counted rings.
- Bridge: the night pavilion (ivory type, flat lapis night with no blooms, the lit face of the tent breathing).
- Outro: valley and tomb under the warm sky.
- CTA: the Resurrection-like frame under a warm sky. The date is cut in vermilion into the chest, with a slow 15 s push.

## Textures and performance
All plates (loggia, piazza, valley, tomb, apse, night) are painted once at load and passed through the fresco and tempera pass. The plaster and grain are cached canvases. Per frame there are only drawImage calls, fills and text: about 34 ms per frame in-page under heavy machine load. The post pass is one multiply draw plus one grain draw.

## Sources
Source: huashu-art-motion recipe 39_piero (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion. We used the recipe card, the scene `scripts/engine/scenes/39_piero.js` (its look only: the measured hall, the even light, the grain finish), the `lib/medium.js` plaster and fresco passes (re-implemented), and protocols 15 and 16. We did not use the scene's characters or its story. Engine: `engine/STYLE_API.md`.
