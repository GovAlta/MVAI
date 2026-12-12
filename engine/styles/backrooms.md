# backrooms — "Liminal Found Footage"

**Pitch:** a 1990s camcorder tape recovered from empty, endless, fluorescent-lit offices. Mustard wallpaper, damp carpet and a drop ceiling of humming panels repeat forever. The tape itself tells the story: it tears at every cut, the lights black out on the downbeat, and the battery drains.

**Use it for:** mystery teasers, "your first day" orientations, game and ARG trailers, and any film where the message should feel like a found procedure or a rule on the wall.

## Signature
1. **Must have: a 4:3 VHS camcorder picture, pillarboxed in 16:9.** The picture is soft, with chroma smeared to the right, lifted blacks, tape-rate noise and a head-switching band at the bottom. The OSD sits on top in one bitmap face with a black outline: a red REC dot, a battery and a tape counter. The camcorder title generator uses the same face, larger.
2. **Must have: an empty, familiar-but-wrong interior lit by thousands of lights and no shadows.** The rooms are ray-cast once at load: axis-aligned partitions with gaps and stubs, pillars, and a 0.6 × 1.2 m drop ceiling with recessed panels on a grid. Every sample adds up the nearby panels (emitter cosine × Lambert / (d² + ε) plus bounce). The fog follows the local light, and the far field falls to fog × 0.15, so corridors dissolve into darkness. A few panels are dead, a few flicker, and there are tide-marks, a discoloured band under the ceiling and yellowed tiles.
3. **Must have: the rules are printed matter in the frame.** Facts are laser-printed notices on yellowed paper, pinned to cork or taped to the wallpaper. The lens is held parallel to the page, and the autofocus hunts (blur, lock, slip, lock) before the text holds still. The rapid-fire facts are a printed checklist that is ticked in pencil, item by item.
4. **Bonus: the medium is the storyteller.** A tracking tear is the only kind of cut. On chosen downbeats the lights black out for about 0.1 s, then auto-exposure catches up over about 0.45 s with a gain pump. The battery drains by section and blinks empty at the end. On the end card the OSD date becomes the deadline from the timeline.
5. **Forbidden:** monsters, figures, gore and jump scares. Also forbidden: CRT scanlines and RGB masks (the artefacts are tape and lens, not phosphor), a clean grade, a second saturated colour, and any genre name, "Level" number or logo on screen.

**Composition rule:** one continuous handheld first-person take through the space. Words sit in 4:3 safe space, either as CEA-608 caption rows above the OSD or as title-generator text across the middle of the shot. Any printed sheet is centred and parallel to the lens.

## Palette
| Role | Hex |
|---|---|
| Wallpaper (dominant sickly hue) / trim / carpet | `#D5BD66` / `#4D3D26` / `#8C763C` |
| Ceiling tile and panels (near-white, slightly warm) | `#D9D3B8` / `#FBFAF0` |
| Fog (follows light; far field = fog × 0.15) | `#B8A46A` |
| Paper / ink | `#ECE4C6` / `#1D1B17` (14:1) |
| Cork / bridge pool tile / water | `#A07A4A` / `#9FC7C0` / `#5E8F96` |
| Captions (CEA-608) and OSD | `#FFFFFF` on `#000000` rows; OSD `#F4F1E6` with a black outline |
| **Accent (one meaning: the signal, recording now / act now)** | red `#E3261B` / `#B81E16`. Used for the REC dot, the blinking alarm lamp in the open hall (the only thing that blooms) and the deadline plate on the end card (white on `#B81E16` is 6.8:1) |

Source: Lemo-Opuscar "Liminal Found Footage" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/backrooms

## Type (substitutions)
- **VT323** 400, for the OSD and the camcorder title generator (a hand-made bitmap face in the source). It is drawn with a black outline at 0.11 em and a thin same-colour stroke to fatten the strokes. Titles are 110–220 px and are typed one character per frame. Hero lyrics are 118–200 px and appear word by word on the vocal.
- **IBM Plex Mono** 600, for CEA-608 closed captions, white on solid black rows. Lyric captions are 104–116 px and paint on word by word. Timeline captions are 44 px, ≤ 32 characters per row, centred in the 4:3 picture above the OSD.
- **Archivo Narrow** 700, for the condensed headers and big figures on the notices (110–250 px). **Archivo** 500/400 is used for the body text on the notices (36–56 px).

## Motion tokens
- Handheld: a walking gait (a bob and sway at 1.9 steps/s and a small roll), breathing at 0.27 Hz and tremor noise. Their amplitude follows a fear value for each section (call 0.2 → chorus 0.9). The camera freezes on notices and when it is "set down" for the end card.
- Camera grammar for each pair of lyric lines: a walk push-in, a slow pan left or right, a hold, or a slow push. In the chorus, the zoom servo moves one eased notch per downbeat. In the call, the camera does a zoom and focus hunt into the dark.
- Tracking tear (0.3 s): displaced bands copied from the frame, noise lines and a bright edge. It happens at every main cue and at every second lyric line, where the scene changes.
- Flicker: a blackout of about 0.1 s on chosen downbeats, then auto-exposure recovery over about 0.45 s with a gain pump. A bad-tube burst on chosen beats crossfades to a variant of the room with the flickering panels switched off. The odds depend on the section (pre 0.5, outro 0.45, chorus 0.35, verse 0.08).
- Exits are instant 608 erases or fast fades of 0.16–0.18 s. Entrances are paint-on and typing.

## Section evolution
- Title 1: the cork board, held still, with the title generator over it (frame 0 is finished). Title 2: the corridor walk.
- Verse: the scene rotates between a long corridor with side rooms, a T-junction, an angled corridor, the open hall and the dead-light corridor.
- Pre: the dead-light corridor (a dead zone ±5 m and one far light), with the most blackouts.
- Chorus: the open office hall with pillars and partitions, the red alarm lamp blinking on beats, servo zoom notches and title-generator lyrics. Chorus 2 is the same hall with one detail changed: the view is turned and other lights are dead.
- Call: zoom and focus hunt into the dark corridor. Bridge: a tiled pool room in institutional blue-green with a water channel. Outro: the changed hall and the dead corridor. CTA: the camera is set down, the battery runs out, and the OSD shows the deadline date.

## Textures
At load: 7 ray-cast rooms at 768×432, each with an all-lit variant and a flicker-off variant and with the VHS pass baked in, plus a blurred copy for focus hunts. There are 3 wall close-ups (wallpaper rolls, lit from above, cork boards), 10 tape-noise frames and the vignette. Notices are cached per cue as a sharp copy and a blurred copy. No per-pixel work per frame.

## Banned
Figures and silhouettes (the timeline has no people), invented rules, form numbers or "Management" lines (only timeline text is shown), scanlines, neon glow, more than one saturated colour, and cuts that are not tape events.

## Sources
Lemo-Opuscar (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, `community/lemo-opuscar/styles/backrooms/STYLE.md`. We used poster.jpg for the OSD and title-generator layout. We used the demo's `tex.js` only as technique reference (wallpaper roll grammar, ceiling grid, notice layout) and copied no story, rules or code. Engine: `engine/STYLE_API.md`.
