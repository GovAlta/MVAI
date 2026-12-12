# gameshow — "Rhythm Round"

**Pitch:** a rhythm-game variety show in flat vector: toy bean contestants with thick ink outlines hop on the beat in front of candy-coloured stripes and sunbursts, every lyric line is a new round on a new set, and the facts stamp in like judgement words.

**Use it for:** playful launches, recruitment calls, year-in-review and team-intro films, anything that should feel like a party game with a score to win.

## Palette
| Role | Hex |
|---|---|
| Ink (every outline, hard shadows, telop stroke) | `#1B1B1B` |
| White (telop fill, mittens) / cream (cards, plates) | `#FFFFFF` / `#FFF6E5` |
| Candy set hues (one per round) | yellow `#FFD23F`, tangerine `#FFB870`, orange `#FF8C42`, red `#FF5A5F`, pink `#FF8FB1`, green `#5BD68A`, lime `#C6F16D`, sky `#8ED1FC`, blue `#4D7CFE`, teal `#3FB8AF`, purple `#6B4FBB` |
| Night / finale sets | navy `#26264A` (gold sunburst `#FFC83D` mixed 60 % into navy), plum `#46318F`; gold stars `#FFC83D` |
| Pattern / floor | pattern = set hue + 20 % white (one step lighter); floor band = set hue + 30 % ink, with an 8 px ink line |
| **Accent (one meaning: the hero word / the judgement)** | yellow `#FFD23F` fill on hero words and stamped fact values (pink `#FF8FB1` on yellow sets and for shouted outro lines) |
| Proscenium valance, deadline stamp | red `#FF5A5F` |

Source: Lemo-Opuscar "Game Show Flat" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/game-show

## Signature
1. **Must-have — the toy cast.** One bean construction for everyone (rounded body, stubby arms with white mittens, oval eyes with a catch-light, pink cheeks, a mouth that swaps to an open one), told apart only by body colour, a belly patch and one head accessory. They stand on a dark floor band from the first frame of every round (never falling through the telop band), hop a parabola every beat with neighbours on the off-beat, squash on every downbeat and throw both arms up with an open mouth on hero words and shouts. A contestant is never the hue of the set it stands on.
2. **Must-have — one set = one hue, hard cuts.** Each round is a saturated ground plus a same-hue pattern one step lighter (scrolling diagonal stripes, offset polka dots, a rotating sunburst, night stars). A new lyric line is a hard cut on the nearest beat: exactly 2 frames of a white iris that already opens onto the new set, then a clean cut to the new set with its cast already standing; neighbouring rounds never share a hue.
3. **Must-have — outlined telops.** Fredoka 700, white (hero words from `M.hero` yellow) over an ink stroke ~16 % of the size painted under the fill, plus a hard offset ink shadow. Words pop with back-ease on their own timestamps; unsung words wait as faint slots.
4. **Bonus — the UI kit.** Corner sticker banners for kickers, cream round cards with a coloured round tag, score plates that pop and drop a short way onto their beats, the star + ring + speed-line burst on every marked word (hero / shout words, else the line's last word) with a hard-shadowed judgement star that stays on the latest one, a red scalloped proscenium valance with falling confetti and a back row of mini-contestant audience behind dark head-and-shoulder silhouettes on title/chorus/finale sets, tilted sticker banners with a 12 px hard shadow, a report card with a typewritten name and a red grade stamp for the date, and beat punches (zoom) that make the frame breathe in choruses.
5. **Forbidden.** Gradients, blur, soft shadows, grain or texture; slow fades or dissolves; name tags or any invented text; outlines in any colour but ink; a character on a set of its own hue.

**Composition rule:** a frontal, symmetrical proscenium — the telop (or the round card) centre-top, the contestants in a symmetric row on the floor band, kickers as stickers top-left, subtitles as cream telop plates just above the contestants' heads.

## Type
- **Fredoka 700** for every telop, title glyph, fact value and the typewritten report-card name (the source's heavy rounded sans, e.g. Fredoka 700). Lyrics 116–170 px, shouted outro lines 120–210 px, titles up to 220 px.
- **Fredoka 600** for labels, captions, notes and the checklist, 34–50 px, ink on cream.

## Motion tokens
- Hop: parabola per beat, 14–30 px (bridge hops half-time); downbeat squash = damped wobble (30 rad/s); round-start leap: the standing cast jumps 70–120 px on the cut (centre first, wings 50 ms later each), arms up, with a landing squash. The cast never enters the telop band or the top 96 px.
- Pops: back-ease 0.18–0.3 s for words, cards, stickers, stamps; exits ease-in in 0.16–0.18 s.
- Title glyphs pop one per eighth of a beat; the report-card name types (centred, one character per quarter beat, capped at 1.7 s); the date stamp lands on the next beat with a burst while the checklist pops one line per beat.
- Punch: ≤ 2.4 % zoom on downbeats and 1.4 % on beats in choruses and the finale, decaying in ~0.16 s; total kept under 5 %.

## Section evolution
- Title: purple / blue sunbursts under the valance. The opening title is finished at frame 0; its sub plate pops at ~1.3 s and at ~2.6 s the set punches (sunburst click, cast leap, title squash, burst). Later titles open with the cast leaping. Long titles wrap to three rows.
- Verse: alternating stripes and dots, a new candy hue every line, five contestants.
- Pre-chorus: polka-dot sets; the cast leaps on every line cut (rising stakes).
- Chorus: rotating sunbursts, valance, seven contestants, beat punches, arms-up and a burst on hero words; seven contestants scaled to 0.85 so the outer mittens stay inside the 96 px margin.
- Call: one orange stripe set — the left trio sings the call words, the right trio answers.
- Bridge: night sets with twinkling gold stars, half-time hops.
- Outro: navy + gold sunburst alternating with candy sets, nine contestants (scaled 0.85), the lines become tilted judgement words.
- Facts: round cards whose number stamps in on the beat after the card lands; the rapid-fire facts are four score plates dropping on their beats.
- CTA: the report card (raised clear of the cast's heads) with the centred name, the checklist on the left and the date stamp on the right; the cast leaps on the cut and keeps hopping to the end.

## Sources
Lemo-Opuscar (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar — `community/lemo-opuscar/styles/game-show/STYLE.md` and `poster.jpg`. The demo code (`demo/main_v1.js`, `demo/main_b.js`) was used as reference for the bean construction, the burst, the card and the hop/squash curves; its story, cast and shots were not used. Engine: `engine/STYLE_API.md`.

## Any video
No content is written into the style. Emphasis comes from `M.heroTest` (hero words) plus a generic shout-word pattern (hey / oh / yeah); the cast throws its arms up on those. Missing kicker, sub, label, note or date draw nothing. Long lyric lines drop to 110 px and up to four rows, widening to the full safe width if they must. A line with a caption anywhere in its span keeps above the caption band for the whole line, so it never jumps. Kickers shrink to fit and six facts share the row. Checked with `node engine/stress.mjs gameshow` (song2, explainer and edge all clean).
