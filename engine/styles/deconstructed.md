# deconstructed

**Pitch:** David Carson / Neville Brody, industrial and raw. Angled slabs of type that scramble through mono glyphs and snap onto the beat.

**Use it for:** tech launches, recruitment calls with punk energy, "break the old rules" messages, lyric videos with a strong beat.

## Palette
| Role | Hex |
|---|---|
| Ground | `#1A1A1A` (pre/call split block `#121212`) |
| Raw white (text) | `#F0F0F0` |
| Rust accent: "this word lands" (slabs, ticks, scramble glyphs) | `#D4501E` |
| Ink on rust (all text on rust; white on rust fails 4.5:1) | `#0D0D0D` |
| Soft meta | `#A8A8A8` |
| Bridge inversion | ground `#F0F0F0`, text `#1A1A1A` |

## Type
- Display: Space Grotesk 700, UPPERCASE, tracking −0.035 em. Lyrics 112–290 px (hero cues start at 290), up to 3 rows.
- Meta / kicker / caption: Space Mono 700, 24–30 px, tracking 0.04–0.12 em, with a rust square tick.
- Scramble glyphs: Space Mono 700 at 0.86× the display size, from `A–Z 0–9 # % & / < > + = *`.

## Motion tokens
- **Scramble-then-snap:** characters lock left to right over 0.14–0.30 s. The last character locks at `word.s − 0.04` (40 ms lead). Glyphs re-roll on twos (15 Hz, `floor(t*15)`, seeded hash).
- **Slam:** scale 1.08–1.14 → 1 with outBack over 0.18 s at the lock.
- **Hero slab:** rust rect at ±2.5°. It grows in 4 steps and stays ahead of the letters (a leading step).
- **Line angle:** seeded ±2–3.6° per line. Fact −4°. Label +1°. Title rows alternate −3° / +2.2°.
- **Entries:** rows appear in 50 ms steps. Title, fact and CTA rows lock on successive beats (`beatAfter`).
- **Exits:** `steps(8)` over 0.24 s (alpha + quadratic shove right). Exits are faster than entries.
- **Downbeats:** grey rules, the rust hairline and the chorus slab re-angle on each downbeat (2-frame snap). The ghost word steps 40 px.

## Textures
- Scan-lines: a 4 px pattern (22% + 8% black rows) over everything.
- Grain 0.07 (overlay).
- Slice glitch: lives 2 frames after a beat. Chorus, outro and facts: 2 bands per beat, 4 on downbeats, ±46 px, with a rust 3 px tear line. Verse: 1 band on downbeats only, ±22 px. Bands are seeded by `beatIdx`. Off after 214.6 s.
- Giant outline ghost of the cue's longest word at 7% alpha, −9° (texture only; it bleeds off the frame).

## Signature moves
1. The sung word resolves out of rust mono noise exactly on its timestamp, then slams.
2. Hero words turn ink-on-rust slabs. They come from the video's own content (`M.hero`: title terms, hook words, fact words, numbers), not a fixed word list.
3. Rapid `facts` alternate a full-rust field and a dark field per item.
4. The bridge inverts to raw white paper. The chorus gets a translucent rust slab and harder glitches.
5. The caption is a tilted white strip with a rust block. Lyrics lift above it for any line a caption overlaps.

## Banned
Smooth fades as the main move, glow, gradients, rounded corners, rust-coloured reading text, glitching the active word for more than 2 frames, centred-title-on-gradient, decorative particles, typewriter (the scramble is per word and locks on time).

## Sources
- Deconstructed preset (Brody: angled slams, scramble-then-snap, scan-lines/glitch/grain, rust `#D4501E`, `back.out(2.5)` + `steps(8)`): https://github.com/heygen-com/hyperframes (`skills/hyperframes-creative/references/visual-styles.md`)
- The same preset vendored in https://github.com/nateherkai/hyperframes-student-kit
- Engine and rules: `engine/STYLE_API.md`, `skills/motion-studio/doctrine/skills-survey.md` §2.
