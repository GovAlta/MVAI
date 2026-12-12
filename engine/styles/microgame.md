# microgame — "Microgame Frenzy"

**Pitch:** a party-game show that never stops: a toon stage with a gold TV, and every sung line is a few-second microgame inside that TV, drawn in a different medium each time (crayon, ink wash, amber terminal, riso, pixel, blueprint, Swiss), with the words slammed in as outlined command lettering and a fuse burning one knot per beat.

**Use it for:** game trailers, onboarding and social shorts; any upbeat film that should feel like a fast, funny challenge where every beat is a new round.

## Palette
| Role | Hex |
|---|---|
| Home ground (deep violet / sunburst wedge / night) | `#2a0f5c` / `#3d168f` / `#170838` |
| Home ink (every outline, 7–9 px) | `#1a1030` |
| Loud accents: magenta (command drop, marquee) / gold (TV body, hero word) / cyan (knobs, glass) | `#ff2e88` / `#ffc928` / `#1fd1d1` |
| Shade fills for the hard shadow (magenta / gold / violet) | `#c3136a` / `#e08a00` / `#4a1aa6` |
| Success stamp (only stamps and lives) | `#3bdc5a` |
| Fail stamp (only stamps and lives) | `#ff3b3b` |
| Card (subtitle cards, white) | `#ffffff` with ink text, 15:1 |
| Media palettes (never tinted with the home palette) | crayon paper `#f6f1e3` + wax colours; ink paper `#efe7d3` + ink `#1b1712` + vermilion `#e0482a`; terminal `#120a02` + amber `#ffb000`; riso paper `#f4efe4` + fluor pink `#ff48b0` + blue `#3255a4`; pixel sky `#2b1f6e`; blueprint `#1c4d9c` + white; Swiss `#f2f0eb` + black + signal red `#e3051b` |

## Type (substitutions)
The source uses Titan One and Lilita One, which we do not have. We use:
- **Fredoka 700**: the command lettering. White fill, 16 px ink outline, magenta drop shadow, block skewed about 6°. Lyrics 112–150 px; titles up to 200 px; the hero word (maximalists, team, …) fills gold.
- **Fredoka 600**: subtitle cards (captions, fact labels), 30–44 px ink on a white rounded card with a speaker icon.
- Each medium's own face for fact numbers inside a game: **IBM Plex Mono** (blueprint), **VT323** (terminal), **Inter 900** (Swiss), **Dela Gothic One** (riso, two plates), **Press Start 2P** (pixel), **Permanent Marker** (crayon).

## Signature
1. **Must-have: the home stage in flat toon with one hard-edged shadow per part** (shade fill, then the light fill shifted up-left inside a clip, then a thick ink outline): violet ground, a beat-ratcheted sunburst, a magenta stage ellipse, a gold TV as the frame-within-the-frame, a bulb marquee, the lives board, the red-button podium, and a clock-faced host who ticks on every beat.
2. **Must-have: every line is a microgame in a different medium inside the TV**, each built around its own channel trick: crayon wax with paper tooth knocked out, ink wash with blurred wet layers and dry edges, amber phosphor glyph art with scanlines, riso halftone plates overprinted with misregistration, a low-res pixel buffer scaled with nearest neighbour, blueprint line weights and dimension lines, Swiss grid with one signal red.
3. **Must-have: the command word**: heavy rounded white lettering, thick ink outline, magenta drop, skewed, slamming in over three frames (1.6× → 0.92× → 1×) on its timestamp; a fact's kicker slams in the centre then shrinks to a corner tag before the number appears.
4. **Bonus: the fuse timer with one knot per beat**, the spark crossing each knot exactly on its beat; the hero (round body, party-hat cone, one red dot that survives every medium) hops toward a flag at the frame rate of the speed ladder (8 fps verse, 12 pre, on ones in the chorus), and the result lands as a ✓ (green) or ✗ (red, for fail/break/slow lines, after an overshoot and a bonk).
5. **Forbidden: tinting a medium with the home palette, fades or blank frames between games (switches are channel flips, slot reels or a push through the TV), a 100 % white flash, piled-up command tags, invented text or numbers (stamps are drawn glyphs, not words).**

**Composition rule:** the TV is the one fixed frame: games fill it (pushed in to 1600 px wide), the home stage only shows at titles, the call and the end card, and inside a game there is one focal chain — command words on top, hero and flag in the middle band, fuse along the bottom.

## Motion tokens
- Push into the TV at a game start 0.25 s (outQuint), pull back out 0.33 s; between lines the screen does a channel flip (old picture squashes to a line in 0.06 s, new one opens with outBack in 0.12 s) on the line's entrance.
- Words: ghost outline from the line's entrance, slam at `w.s − 60 ms`; the line flies out (1 → 1.3×, alpha → 0) in 0.1 s when the next line enters.
- Chorus: the medium switches on every downbeat inside the line (the frenzy), the fuse doubles. Pre-chorus and outro: lines open with a 4-strip slot reel that stops one strip per 0.08 s. Bridge: split screen, two media side by side; the hero changes medium as it crosses the seam.
- Sunburst ratchets one wedge step per beat; marquee bulbs chase per beat; the host's head bobs on each beat, the podium button presses on downbeats.

## Section evolution
- Title: wide home stage, the kicker lights letter by letter on the marquee, the title slams over a gold burst.
- Verse: one medium per line, in order crayon → ink → terminal → riso → pixel → blueprint → Swiss.
- Pre: slot-reel openings, 12 fps hero.
- Chorus: media switch per downbeat, gold hero words, double fuse.
- Call: lights cut to one top spot on the host, the TV goes dark, the line slams over the stage.
- Facts: the TV splits into four media tiles that flip in on each item time.
- Bridge: split screen.
- Outro: slot reels on ones; "For the team" holds a ✓.
- CTA: pull back to the full stage; the date sits on a gold plaque, the sub lines on white cards.

## Sources
Source: Lemo-Opuscar "Microgame Frenzy" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/microgame

We used STYLE.md, poster.jpg and the demo code (toon.js part() hard-shadow technique, stage.js layout, hud.js fuse and command timing) as references only; no story, characters or shots were copied. Engine: `engine/STYLE_API.md`.
