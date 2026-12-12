# silentfilm — "Picture House" (1920s one-reel print)

**Pitch:** a 4:3 silver print that flickers and weaves between velvet curtains. Every lyric line and every fact is an intertitle card, and the words expose on the beat of the song.

**Use it for:** invitations with a sense of occasion, heritage or anniversary pieces, warm and witty announcements, and "a new chapter" stories that need ceremony without corporate gloss.

## Palette
| Role | Hex |
|---|---|
| Card / print black (graded per section) | `#050505`, lifted to `#101112` (silver) up to `#1D140B` (sepia) |
| Print white (graded per section) | `#F6F5F0`, multiplied to `#E9E8E3` (silver) up to `#F1DDB6` (sepia) |
| Ghost (unsung word) | `#4E4E4B` on black · `#ADACA6` on white |
| Rules / ornament | `#D9D8D2` |
| One colour (hand-stencilled tint; it means *the team and the deadline*: "maximalist" words, OCT 21, the CTA date) | `#F27444` (≥ 5:1 on the card after grading) |
| Theatre (outside the print) | velvet `#0E0607`→`#341418`, footlights rgba(255,170,90,.28) |

Sepia by section: chorus 0.08 (cold, harsh) · verse 0.24 · bridge 0.36 · pre 0.42 (warm, clean). Damage by section: 0.3 (pre, CTA) to 0.85 (chorus).

## Type
We do not have Playfair Display SC or Old Standard TT, so we use stand-ins:
- Shouts and titles: **Cormorant Garamond 700**, uppercase, +0.02–0.04 em (for Playfair Display SC). Lyrics are 110–176 px.
- Narration and tender lines: **Cormorant Garamond 700 italic** in sentence case, 110–156 px (for Old Standard TT Italic).
- Newsreel numbers (fact, facts, the date): **Fraunces 800**, up to 290 px. Kickers: Cormorant 700 caps at 0.24 em, 30–34 px, between rules and diamonds.

## Motion tokens
- Hand-cranked sampling: the iris, pushes, ray clicks and underline draw-ons use `tq = floor(t·16)/16`. Weave (≤ 1.2 px), flicker, grain, scratches and dust change on every output frame.
- Word exposure: a dim ghost is visible first, then the word ramps to full ivory over 2 frames from `w.s − 0.10`, so it is fully lit at `w.s − 0.034`.
- Hero underline: a hand-drawn wavy rule draws on over 0.3 s (outCubic, 16 fps), then a flick. One per line.
- Iris: computed at load into free time only (after the last word, before the first word). Iris out ≤ 0.36 s, iris in ≤ 0.62 s, inOutSine, on 16 fps. Where there is no free time, it is a straight cut with a one-frame 12 px splice jump.
- Rays click round one notch per beat (snap in 0.12 s) and wrap seamlessly. City windows relight on downbeats. Stars glint on beats.
- Curtains part over 2.4 s from frame 0 (the first frame is a finished title card) and close from 214.7 s, after the music ends.

## Cards (the ornament follows the emotion)
- Narration (verse, titles, facts, CTA): a double rule with stepped corners, fans top and bottom, and side diamonds.
- Tender (pre, bridge, "For the team"): a rounded double rule, vine curls, five-petal flowers and leaves.
- Shout (chorus, call, outro): one heavy rule plus a hairline. The corner blocks thump on downbeats. Faint engraved rays click behind it. Cards alternate black and negative (white). A line that contains "maximalists" always uses a black card, so the tint keeps its contrast.
- Plaque: a black card over an engraved scene, built once at load. Scenes: sunburst rays + hatched half-sun · prairie sunrise horizon · stepped generic skyline · cross-hatched night sky. The scene follows the line's words (map/road → horizon, town/code → city, starlight/skies → sky).
- Captions: a small double-ruled sub-card at the bottom of the gate. Lyrics move up above 858 px while a caption is up.

## Textures
Print grade (multiply print white, screen print black) · vertical scratch lanes (white = emulsion, dark = dirt), broken differently every frame · dust · an occasional hair · brown edge burn · vignette · a soft rounded aperture rim · grain 0.08–0.11. Flicker is a density change of ≤ 3 % per frame. It is never a flash (WCAG 2.3.1).

## Signature moves
Intertitles as lyrics, with words exposing on their timestamps. Iris out → hard cut into the chorus. Negative cards in the chorus. Newsreel number cards. Velvet curtains open at the start and close at the end.

## Banned
More than one colour in the print. Dissolves and whip pans. Full-frame brightness pulses. Tramp/Chaplin iconography. Real films' gags or title cards. "THE END" or any other text that is not in the timeline. Real landmarks.

## Sources
Lemo-Opuscar (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar — community/lemo-opuscar/styles/silent-film/STYLE.md (grammar only, no code reused). Engine: `engine/STYLE_API.md`, reference style `engine/styles/swiss.js`.
