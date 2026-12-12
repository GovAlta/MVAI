# rubberhose — "Ink & Jazz Singalong"

**Pitch:** a 1930s rubber-hose cartoon on a worn 35 mm print. A drum, a cathedral radio and a filing cabinet with pie eyes and white gloves breathe and dance on every beat, and a bouncing ball hops along the lyrics on a period title card.

**Use it for:** jingles, slogans, invitations, kids and retro-ad films. Any film whose words people should sing along to and remember.

## Signature
1. **Must-have: a 4:3 gate on a worn print.** A 1440×1080 gate with rounded corners (r 28) inside a black pillarbox, with an inner shadow, a strong vignette, gate weave (±1.2 px), a jump on every cut, ±4% flicker, drifting vertical scratches, 3–8 dust specks per frame and an occasional hair. Strictly greyscale (warm paper greys), with no hue anywhere.
2. **Must-have: rubber-hose object characters.** Equal-width ink noodle limbs with one bend, four-finger white gloves (union outline, cuff fold, three stitch lines), pie eyes with the wedge cut toward the upper right, big black shoes with a white glint. Flat white fills with one hard form-shadow band on the side away from an upper-left light. Constant ~6 px ink and line boil (3 drawings at 12 fps). A secondary feature carries the mood: the drum head boings, the radio sends out notes, the cabinet drawer slides out on the downbeat.
3. **Must-have: everything breathes on the beat.** Squash and stretch with `cos(2π·beats)`, sampled on twos (12 fps): stretch on the beat, squash on the off-beat, all props in phase. In choruses the whole painted set also squashes around the floor line.
4. **Bonus: the bouncing-ball singalong and title cards.** Lyrics in Shrikhand with a white face, heavy ink outline and ink drop shadow. The whole line is lettered on the card from the start in a legible mid-grey face (6:1 on the plate). Each word pops to white with its drop shadow on its timestamp, and the white ball hops word to word in a lane above the row's cap height, never over the glyphs, doing a carriage return at the end of each row. Captions are near-black plates with a white double rule and dot-and-ring corners. They pop on and off with no fades. Window-shade cards and iris-ins handle scene changes.
5. **Forbidden:** colour of any kind, dissolves or fades, rendered gradients on characters, elbows or knees, modern flat vector look, existing cartoon characters or silhouettes, and cup-head-on-a-body designs.

**Composition rule:** a locked proscenium. The painted set is a stage. The text card fills the upper half of the gate, and the cast performs on the floor line in the lower half (faces at medium size, never a far-wide shot). A hard cut to a face close-up is used only for the call.

## Palette
| Role | Hex |
|---|---|
| Character white / ink (the extremes, characters only) | `#FCFBF7` / `#0E0D0C` |
| Form-shadow band, drum head pale | `#C6C1B5` / `#DDD8CC` |
| Painted sets (mid greys: wall, furniture, floor) | `#A7A296`, `#9C978B`, `#827D72`, `#706B62`, `#5F5B54`, `#4C4943` |
| Title-card plate / rule | `#1A1917` / `#EFEBE2`. White on the plate is 16:1 |
| **Accent (one meaning: the word to sing / the thing to remember now)** | the pure-white `#FFFFFF` bouncing ball with an ink outline. On the end card it hops on the date ticket |

## Type (substitutions)
- **Shrikhand** (as in the source) for titles, lyrics (110–176 px) and fact numbers. White face, ink outline at 13–17% of the size, ink drop shadow down-right.
- **Fraunces** 800 tracked caps in place of Limelight, for kickers, sub lines and the date (26–48 px).
- **Cormorant Garamond** 700 in place of IM Fell English SC, for caption cards (34 px caps) and labels (32–46 px).

## Painted sets
Every set is dressed with painted props in the side columns, kept clear of the card and the cast: flat mid-grey fills, one hard form-shadow band away from the upper-left light and a dark ink outline, many with small pie-eyed faces as in the source kitchen. Parlour: side table with a lamp and an alarm clock, wall shelf of jars and a pot, salt and pepper shakers. Stage: steamer trunk with a top hat, gramophone. Brick street: barrel and crates, striped awning and door, hydrant and dustbin with faces. Night street: street lamp, fences, mailbox. The brick wall uses one grey value per brick (no hue).

## Section evolution
- Title: stage with curtains, valance and footlights that brighten on the beat. The cast waves and drums. Title letters hop in a travelling wave on downbeats.
- Verse: parlour set (diamond wallpaper, window with curtains, wainscot, checker floor). The second verse alternates the parlour and a brick-and-clapboard street line by line. The staging changes on every line: trio pump, drum walking across, call-and-answer duet, drum solo.
- Pre-chorus: brick street. The card unrolls from a window-shade roller with a pull ring on every line.
- Chorus: stage. No plate: the lyrics are lettered over the backdrop, and the whole world squashes. Kickline, drum-and-pump, and a parade walking across, varied by line.
- Call: an iris-in, then a hard cut to a huge drum face waving at camera.
- Bridge: night street with stars, a haloed street lamp, picket fences and a mailbox with a face. The lyrics are on a pale sign hanging from ropes, which swings and settles within 0.4 s.
- Facts: window-shade intertitle that snaps up and down on each item, with the drum drumming below.
- Fact: a white placard held up by a character's gloves. It pops up with a playful spring and drops away at the exit.
- Outro and end card: stage, bowing cast. The end card is a big title-card plate with the date ticket where the ball bounces. The iris closes at the very end.

## Performance and determinism
The five sets and the gate overlay are painted once into offscreen canvases. Nothing is computed per pixel in a frame. Every frame is a pure function of t, with all randomness from `M.hash` / `M.rng`. Measured 10.9 fps at 1080p with one worker on an idle machine; 4.5 fps in the fix round with the host at load average 160 (artdeco measured 2.0 fps under the same load).

Source: Lemo-Opuscar "1930s Rubber Hose Cartoon" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/rubber-hose
