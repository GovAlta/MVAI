# erarubberhose — "Rubber Hose Picture Show"

**Pitch:** a 1930 rubber-hose cartoon on a worn monochrome print: ink-and-paint cels on watercoloured paper backgrounds, every prop bouncing on the beat with squash and stretch, drawn on twos, with iris wipes, gate weave, flicker and scratches.

**Use it for:** cheerful invitations, team launches and songs that should feel playful, warm and old-fashioned without losing phone readability.

## Palette
| Role | Hex |
|---|---|
| Ink (outlines, type) | `#141210` |
| Paper (wall, sky) | `#efe7d2` / `#f3ecda` |
| Cel white (gloves, faces, petals, signs) | `#fbf7ec` |
| Light grey (wallpaper diamonds, hills, moon) | `#d9d0b8` / stripe `#e5dcc5` |
| Mid grey (curtain cloth, leaves, rays) | `#a39a84` / wood `#bdb399` |
| Dark grey (pots, dado, ribbon tails) | `#5e574b` |
| Night (bridge only) | `#4a443a` / hills `#2b2722` |
| Film tint (multiply) | `#f4ead4` |

**Accent (one meaning: the team / hero word):** reversed lettering — cel-white letters with a heavy ink outline and a solid ink drop shadow (MAXIMALISTS, TEAM, WORLD, FUTURE ...). Everything else is ink on paper (about 15:1) or light grey on night (about 5.5:1).

Source: huashu-art-motion recipe 33_rubberhose (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
Reference anchoring: Fleischer / early Disney studio output is a studio body of work treated as in copyright here, so no images were downloaded; the look is built from the recipe text (`风格配方/33_rubberhose.md`) and the source scene's code.

1. **Must have — bounce to the beat about the foot point.** `bnc = |sin(pi*(beatPhase+ph))|` on the real beat grid; land = squash (sx 1+0.09k, sy 1-0.09k), airborne = stretch (~5%); objects phase-staggered by quarter beats (flowers 0 / .25 / .5 / .75, sun 0, tree .25).
2. **Must have — drawn on twos.** All drawings step at 12 fps (`tq`), only the film layer changes at 24 fps. Words and signs drop in as five stepped drawings: fall stretched, land squashed, one rebound, settle (0.42 s).
3. **Must have — ink-and-paint cel grammar.** Closed Catmull-Rom shapes, flat grey fill + uniform 5–9 px round-joined ink line; pie-cut eyes (white socket, black pupil with a wedge cut out), four-finger white gloves with turned cuff and three back lines, noodle "hose" limbs with no elbow (constant width, ink edge +10 px).
4. **Must have — a worn monochrome print.** Warm-grey palette only, multiply tint, flicker (white 0.02–0.08 + black 0–0.05 per film frame), 3 vertical scratches that live 4 film frames (floor(t*6)), 14 dust specks + an occasional hair, grain plate shifted ±20 px, ±1.5/±2 px gate weave, rounded projector gate with vignette. Iris-in / iris-out circle wipes between cues.
5. **Must have — a recurring hose-limbed player.** A generic period cartoon type (not any named studio character): black bean body, cel-white face mask with pie-cut eyes, boater hat, shorts with two buttons, elbowless noodle arms and legs (knees bow out on the squash), four-finger gloves, big round shoes. Poses by section: wave (verse, call), step (one foot kicks up on alternate beats), jump (chorus: both feet leave the floor, arms up in a V on the landing), sway (bridge). He appears in the title, every verse room, the stage, the chorus hills, the iris spotlight and the night.
6. **Bonus — period motifs.** Hopping props on hose legs: a gramophone whose horn breathes on the beat, an alarm clock whose bells shiver; sun face with rays turning 1.6 rad/s and nodding on the beat; dancing potted flowers with faces (stem ±0.35 rad, leaves waving like hands, petals turning); polka-dot curtains whose hems swing on the beat; eighth notes rising; man-in-the-moon and twinkling stars for the bridge.
7. **Forbidden.** Colour of any kind, gradients as decoration, glow, smooth 30 fps tweening of drawn things, elbows/joints on limbs, straight polyline bodies (always smooth), fading text in place of the drop, the source's girl and cat, any named studio character.

**Palette relationships:** lights lean warm cream (paper `#efe7d2`, cel white `#fbf7ec`, raised again by the warm flicker); darks lean brown-black (`#141210` ink, `#5e574b` dark grey), never blue; the mid greys carry a yellow-olive cast (`#a39a84`, `#bdb399`) so the whole print reads as sepia-toned nitrate. Corners darken through the watercolour wash and the gate vignette.

## Medium
Clean form first, then the medium: cel shapes (fill + ink) over cached watercolour backgrounds (70 soft multiplied blotches + corner darkening, baked once per setting), then the line boil: every shape is re-inked on each 12 fps drawing with a seeded wobble (line width ±20 %, an offset second ink pass of 55 % width that makes one side of each line thicker, ±2 px drift and ±0.4° tilt per object, hose limbs re-bent ±3.5 px), so the outlines crawl on twos like hand-traced cels while type stays still; then the print pass (tint, flicker, scratches, dust, grain, gate). All backgrounds, the valance, the grain plate and the gate are offscreen canvases built at load; per frame only paths and drawImage.

## Composition rule
A proscenium on a floor line: the words take the centre of the wall like a title card, every prop stands on the floor or hill and bounces about its own foot point in the flanks, and the frame stays nearly symmetric (the window may take one flank; the words then take the other two thirds).

## Settings and section evolution
- Title 1: a turning sunburst behind a white oval title cartouche, the player and the gramophone flanking. Title 2: the bare stage with polka-dot curtains and scalloped valance.
- Verse: a wallpapered room; per line pair it rotates window-left (player waving under the window), window-right (player stepping, alarm clock) and a room with the player and the gramophone breathing out notes.
- Pre-chorus: the stage, the player dancing centre stage below the words between the gramophone and the clock. Chorus: outdoors — a sunburst wheel from the horizon that jumps one wedge on every downbeat, a sun face peeking between two hills, the player jumping among three dancing flowers; the second pair swaps one flower for the clock and adds rising notes; the second chorus turns the other way.
- Call: black screen with an iris spotlight that breathes on the beat and two waving gloves on hose arms, the player small in the spotlight.
- Bridge: night — man in the moon, twinkling stars, dark hills, the player swaying, cel-white type (sung words at full white).
- Outro: the hills again; the film's last lyric plays on the stage and, after its last sung word, the curtains close: the bulge flattens to a straight hem, the hems meet at the centre, the troupe stays in front of the curtain. CTA: the hills with a low sun (its rays stay below the facts), the poster type and the date on the ink ribbon.
- Facts: alternate facts get the window variant. The gramophone and the clock hop in the room; hanging white signs drop in on hose ropes and land with a squash; a pointing glove swings in on its hose and wags on the beat. Rapid-fire facts: four round plaques drop in on their item times, a glove points up at the current one.

## Type
Shrikhand (lyrics 112–190 px, titles, fact numbers) for the bulbous 1930s title-card lettering; Oswald 600 tracked caps on ink ribbons (kickers, captions, date), Oswald 500 for labels and notes (38–54 px, ink #141210).

## Motion tokens
- Word spring on twos: each word grows out of its own baseline slot (whole line laid out first, never leaves the slot): scale `[.86,.62] → [.95,1.12] → [1.04,.93] → [.99,1.03] → [1,1]`, starting 80 ms before the sung word; a word shows as a ghost only in the 0.45 s before it is sung.
- Line exit: words zip up and stretch over 0.12 s in 3 steps (faster than the entrance).
- Iris: in over 0.34 s (outQuint, stepped at 12 fps), out over 0.17 s, never fully closed (150 px pinhole). On facts the iris centres on the sign and the sign is squeezed to fit it; props only show once they are wholly inside the iris (no fragments at the edge).
- Caption lift: while a caption ribbon is up, floor props step 92 px up the floor (on twos) so the ribbon never cuts their legs. Gramophone notes rise in the right flank, outside the lyric box.
- Any video: emphasis from `M.hero`; lines too tall for the box are paged (a page of rows at a time, turning on the sung word); a word wider than the box gets a full-width inked intertitle card and the troupe steps out; long titles and CTA lines break into balanced rows; labels wrap balanced and never break before a number.
- Signs and plaques: six stepped drawings from 700 px above, squash on landing.

## Self-score (16-protocol table, self-assessed; independent review decides)
Signature 29/35 · Medium 17/20 · Composition 13/15 · Form 12/15 · Motion 8/10 · Technical 5/5 → **84** (second fix round, medium raised by the line boil). Known weaknesses: no reference images were checked (studio work); the player is one rig reused with four poses.
