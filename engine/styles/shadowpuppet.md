# shadowpuppet — "Lamplight Through Hide"

**Pitch:** a Chinese shadow theatre on a lit cotton screen. Dyed-hide puppets carved like lace are pressed against the cloth, lamps glow through them from behind, and every lyric is a dark hide plaque on rods. Each word is cut out of the plaque on its timestamp, so it lights up.

**Use it for:** fables, heritage and community stories, "how it is really made" pieces, and any film that should feel like a live show told to an audience.

## Palette
| Role | Hex |
|---|---|
| Lamp-lit cloth (hotspot → lobe → edge) | `#FFF0D0` → `#F0C890` → `#86603C`. Painted per frame as lamp light × woven cloth |
| Lacquer stage frame / gold scroll line | `#240B06`, `#3E110A` / `#8A6430` |
| Plaque hide (verse / pre / chorus / outro) | `#2B140B` / `#151C30` / `#3A0E07` / `#10291A`, with a `#4A170C` coin-hole border band and malachite corner bosses |
| Dyes (transmitted, multiply) | madder `#A3301C`, ochre `#D39A2C`, malachite `#2C7A46`, jade `#3A9068`, indigo `#2C4F8A`, raw hide `#E2BD80`, ink `#1A100A` |
| Hero-word gel (gold dye behind cut letters) | `#E6A640` |
| **Accent (one meaning: the date to act)** | cinnabar seal `#B3261B`. Used only for the OCT 21 fact plaque and the CTA date plaque. The cut letters glow cloth-cream through it at about 6:1 |
| Ink labels on the cloth | `#24130A`, multiplied, over at least `#B08A5C` lit cloth (more than 5:1) |

Source: Lemo-Opuscar "Shadow Puppetry" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/shadow-puppet

## Signature
1. **Must-have: light comes through the material.** Each frame is lamp light × woven cloth × hide transmission. Every carved piece is drawn with `multiply` onto the lit cloth, so holes are the brightest value, overlaps get darker by themselves, and every hue leans warm. Nothing is brighter than the lamp.
2. **Must-have: carving is density.** Each piece is pre-baked as hide (mottled tile multiplied in, alpha restored with `destination-in`) and then cut with `destination-out`: crescent scales, diamond lattice, coin holes, cloud spirals, ridge strata slits, leaf holes. It gets a dark carved outline and thread rivets at the joints.
3. **Must-have: words are cut from hide plaques.** Titles, lyrics and facts are dark hide plaques with letters cut out (`fillText` + `destination-out`), carried on soft grey rods or hung on strings from the lintel. A word is cut on `w.s − 60 ms` and flares with lamplight. Unsung words wait as faint score marks. Hero words glow through a gold gel.
4. **Bonus: the live theatre.** The lacquer frame has a carved lintel and warm spill on its inner edges, there are blurred audience heads below (they nod on the beat in the choruses), and lamps flicker independently. Jointed profile puppets with open-cut faces tremble in the hand and strike drums on the beat. Pieces press on large and blurred, then snap sharp, and they lift off faster than they arrive.
5. **Forbidden:** black-silhouette-only figures, flat vector fills without hide texture or carved outlines, particles for fire or water, cold or blue grading for night (use fewer lamps instead), generic crossfades, and pale thin text on the bright cloth (labels are always dark ink).

**Composition rule:** most of the lit cloth stays empty. One plaque hangs in the upper band, carved set pieces stand on a narrow ground strip along the bottom, and the theatre frame and audience heads always surround the screen.

## Type
- **Cormorant Garamond 700 caps**, +0.03 to +0.06 em, cut out of the plaques: 112–168 px for lyrics, up to 230 px for fact numbers. This is the classical OFL serif the source names.
- **Cormorant Garamond 700 italic** in ink on the cloth for labels and subtitles (44–60 px), and cream on the storyteller's placard for captions (44 px).
- **Archivo Narrow 600** tracked caps (0.24 em, 28–36 px) for kickers, as rod labels in ink.

## Motion tokens
- Press on: scale 1.22 → 1 and blur 12 → 0 px over 0.45 s (outQuint). Lift off: grow 0.12 and blur 9 px over 0.27 s. Scenery follows 150 ms later at 70% of the travel.
- Hand tremor on every puppet (noise, about 2.6 px and 0.02 rad). Lanterns swing as damped pendulums kicked on each beat. Towers shake on beats ("paper towers trembling").
- Drummers strike on every beat. The chorus rosette ratchets one notch per downbeat (outBack), and the second chorus turns the other way.
- Chorus camera: push through the frame (1 → 1.11, heavy spring) plus a 3% crash zoom on each downbeat. The plaques stay in screen space and never move while being read.

## Section evolution
- Title: audience seat, two lamps, lattice lanterns hung from the lintel, a puppet walking on.
- Verse 1: fixed hills, plus one swap slot per line (piece swap on a rod): tree and walker, drummer and pavilion, trembling towers under a cloud, and a carved strip that lifts off to reveal the town ("red tape coming down").
- Pre-chorus: the lamp count is the dial. One lamp flares on per downbeat (with overshoot), the cloth bleaches, and a lantern rises per downbeat.
- Chorus 1: all six lamps, the push-in, two drummers and the madder/ochre rosette. Chorus 2: river set, with indigo and jade wave strips that lift on beats, boats and an indigo/jade rosette.
- Call: one hole of light. The cloth is covered in dark hide, and a round hole widens on each beat behind the cut-letter plaque.
- Facts: locked wide. Four dyed tablets press on, one per item.
- Verse 2: a procession. The camera pans on each line, and a figure is added every second line.
- Bridge: backstage. The cloth is seen from behind and mirrored, with hanging oil-lamp flames and rim-lit hands holding the rods.
- Outro: the sun rosette rises like dawn while a lamp is carried across the screen. CTA: the poster, with bowing puppets and the cinnabar date plaque.

## Textures and performance
Baked at load: the hide tile, the woven cloth with blotches and edge fall-off, the frame, spill, audience, backstage room and all carved pieces. Plaques are baked lazily into a 14-entry LRU, in two versions per line (scored and fully cut). Word reveal blits source strips (each row's sung prefix comes from the cut version), with no clip paths. The lamp field is painted into a 240×135 canvas and stretched. There are no per-pixel loops per frame. Measured at about 9 fps with one worker (1080p, chorus).

## Sources
Lemo-Opuscar (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, `styles/shadow-puppet/STYLE.md` and `poster.jpg`. Techniques from the demo engine (multiply transmission, hide texture with `destination-in`, `destination-out` cuts, cut-letter plaques, the storyteller's placard, the frame and the audience) were reimplemented. No story, characters, shots or code from the demo film were used. Engine: `engine/STYLE_API.md`.
