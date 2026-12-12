# eracartoonscifi — "Dusty Desert Sci-Fi Cartoon"

**Pitch:** an adult sci-fi TV cartoon set in a dusty, warm world: a mottled khaki lab wall, peach and coral desert skies and brick mesas. A thin, steady near-black line goes round every flat shape, alien eyeball plants blink at the sides, and the words are hand-lettered onto paper, banners and plank signs that live in the set.

**Use it for:** playful launches, recruitment and "big idea" films that should feel like a warm, slightly odd cartoon episode: funny, calm and easy to read on a phone.

## Palette
| Role | Hex |
|---|---|
| Ink (every outline, all body text) | `#222323` |
| Khaki lab wall / wainscot / olive seams | `#cdbf96` / `#b3a372` / `#8f8450`, `#7d7440` |
| Wood floor / sign frames and poles | `#9b7752` / `#a0683f`, shadow `#83532f` |
| Skies: peach / coral / pale band | `#f2b880` / `#e98f74` / `#f6d3a4` |
| Brick rock (mesas, pebbles) | `#b5523a`, shadow `#7e3326` |
| Sand ground / dark sand | `#d6b77a` / `#b9a063` |
| Meadow sky / hills (pre-chorus) | `#a7d6ea` / `#86b553`, shadow `#6d9a40` |
| Cream paper, banners, sign panels | `#f2ecd8`, shadow band `#d9cfb0`, tape `#e3d7a6` |
| Eyeball stalks | stalk `#6f8f3c`, eye white `#f2f0e8` |
| Night counterpoint (chorus 2, bridge only) | navy `#24304f`, moon ground `#cfc6a8`; city `#2e3a2c` |
| **Accent (one meaning: the hero word or the thing to act on)** | brick red `#a8382a`. Used for hero words, fact numbers and the date plate (cream on brick). 5.4:1 on cream paper |
| Small goo props only | lime `#c8ec7a` (flask goo, the dot on the side CRT) |

## Type
- **Patrick Hand** 400 for all display type: lyrics 110–200 px, titles up to 240 px, fact numbers up to 300 px. It is hand-lettered sign-painter type, with no outline and no drop shadow. It is ink on cream paper, or ink in a light sky.
- **Nunito** 800 / 700 for tags, captions and fact labels, 28–46 px, in ink on cream paper tags.

## Signature
Recipe text was the only reference. The source is an in-copyright commercial series, so no images were downloaded and no side-by-side was made.
1. **Must have:** one thin, steady near-black outline (`#222323`): 3 px on forms and 2.2 px on details, with round caps and joins (the recipe gives 2.35 px and 1.6–2.6 px). It never boils or re-randomises.
2. **Must have:** hard-edged flat fills, each with one same-hue darker shadow shape. No gradients and no rendered light.
3. **Must have:** a clearly visible dusty value-noise mottle (dark blotches plus light dust, from a 512 px seamless tile) on walls, skies and ground. Props, paper and signs stay clean.
4. **Bonus:** alien plant stalks with big white eyeballs and small dot pupils on the low ground line at both sides. They sway on twos, the pupils re-aim every two beats, and each one blinks for 0.12 s every 3.9 s. Small cartoon sci-fi props: a flying saucer, crater moons, a ringed planet, goo flasks, a small CRT side prop.
5. **Forbidden:** characters or faces, franchise names, logos or recognisable designs, swirl portals, full-frame CRT text screens, heavy outlined bubble lettering, boiling line work, gradients, glow, and space navy as the default ground.
- **Palette relationships:** lights lean warm and dusty (khaki wall, peach and coral skies, cream paper). Darks lean to the same hue, never black: wall to olive, rock to brick, sand to dark ochre. Space navy is only a minor night counterpoint. Brick red is the only accent, and lime appears only on small goo props.
- **Composition rule:** a flat, eye-level TV set-up with a ground line low in the frame and eye-stalk plants framing both sides. The words are lettered onto one in-world object (pinned paper, a cloth banner on poles, a plank sign on posts, or a taped strip in the open sky), centred in the empty upper middle.
- **Nearest neighbours:** `scifitoon` uses a boiling 7 px line, heavy outlined bubble type with offset shadows, cool sci-fi worlds, a cyan portal, a character duo and CRT gadget inserts. This style uses a steady 3 px line, light hand-lettering with no outline on paper and signs, warm dusty khaki and desert grounds, eyeball plants, and numbers on paper pinned to a wall. `celanime80s` uses painted cels, gradient skies and glow. `popart` uses Ben-Day dots and miter panels.

## Medium layer
Each set is drawn once at load as clean shapes (outline, flat fill, clipped shadow shape) into a 1.2× offscreen canvas. Then two baked 512 px seamless value-noise tiles (dark blotches and light dust, the recipe's mottle, re-implemented) are clipped onto the wall, sky and ground regions only. Each frame draws the baked set through a camera rectangle, then the few living props (plants, saucer, lamp, flasks, windows) in the same set coordinates.

## Motion tokens
- **Limited TV animation:** everything moves on twos (12 fps steps). The eye stalks sway, the saucer crosses the sky, the lamp swings, bubbles rise in the flasks, and the banner's bottom edge flutters. Nothing re-randomises.
- **Lettering on:** each word is painted on left to right in 3 steps on twos at `w.s − 60 ms`, then holds still. Unsung words wait as 15% pencil ghosts.
- **Beat logic:** pupils re-aim every two beats, stalks and the banner get a nudge on downbeats, the antenna bulb and the CRT dot change per beat, and city windows switch every two beats.
- **Objects arrive in the world:** signs rise up on their posts from below the ground line (outBack, stepped). Banners drop in on their ropes. Pinned paper slaps onto the wall (a 6% scale settle and a 40 px drop in 0.17 s). Fact sheets fall off the wall to exit, faster than they came in. Tags pop from their pin.
- **Edits:** hard cuts between wide and medium (1.2×) framings. Verses cut on each new line. Chorus and outro cut every two downbeats.

## Section evolution
- **Title:** the peach and coral mesa with a plank sign on posts.
- **Verse 1:** the khaki garage lab by day, with lyrics on pinned paper.
- **Pre-chorus:** the pale-sky meadow, with lyrics lettered in the sky and hero words on taped paper strips.
- **Chorus 1:** the mesa, with lyrics on a cloth banner between two poles.
- **Call:** the peach desert with crater moons, lettered in the sky.
- **Verse 2:** the garage at night (stars in the window, lit bulb).
- **Bridge:** the bubble-tower city at night, with a plank billboard.
- **Chorus 2:** the navy moonscape counterpoint, with the banner.
- **Outro and CTA:** the coral dusk desert with the setting sun. The CTA is a plank sign with a brick date plate.
- **Facts:** paper sheets pinned on the mottled khaki lab wall (one big sheet plus label cards, or four sheets for the rapid-fire cue).

## Banned
Characters, faces, franchise names or logos, swirl portals, full-frame CRT screens, outlined bubble lettering, gradients, glow, neon, Ben-Day dots, lime used for text or decoration.

## Sources
Source: huashu-art-motion recipe 37_rick_morty (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

Local copies: `skills/mg-huashu-art-motion/references/风格配方/37_rick_morty.md`, plus `08-风格作者规范.md`, `15-跨场景风格提炼.md` and `16-风格演示95分协议.md`. We took the outline weight, palette and mottle method from the recipe and re-implemented them in Canvas. We kept no characters and no story.
