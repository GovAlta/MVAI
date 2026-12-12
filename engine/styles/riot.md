# riot — maximalist riso collage

**Pitch:** Paula Scher slabs filling 50–80% of the frame, printed as a three-ink risograph that misregisters on the beat.

**Use it for:** lyric videos, launch films and invitations that should feel loud, joyful and hand-made; anything called "maximal".

## Palette
- Paper `#F2ECE3` (also the only "white": knockouts). No black ink, no white ink.
- Inks, always composited with `multiply`: fluoro pink `#FF48B0`, blue `#0078BF`, yellow `#FFE800`.
- Overprints: pink+blue = purple (the text dark), blue+yellow = green, pink+yellow = red.
- Readable duos (all ≥ 4.5:1): purple on paper · purple on pink · green on yellow · yellow on purple · paper on purple · paper on green.
- Verse = blue+pink only. Bridge = blue+yellow only. Everything else = all three.

## Type
- Slabs: Anton (default rows), Dela Gothic One (rows that hold a hero word), Bebas Neue (alternate rows, captions, labels).
- Counterpoint: Fraunces italic 600, lowercase, for the small words (a, the, to, of, in, on, and, by, for, into…), ≥ 112 px.
- Hand notes: Permanent Marker for fact kickers and the "are you coming?" call only.
- Layout: a Scher row search. Every split of the line into ≤ 4 rows is sized row by row to fill the measure. The search keeps the split with the most ink fill that fits the box. Size jumps over 2× get a penalty.

## Motion tokens
- Word slam: appears at `w.s − 0.05`, scale 1.25 → 1 over 5 frames (`outCubic`), plate kick ×3.5 decaying over the same frames. Next to a word already printed, or at the edge of the measure, the slam grows away from it (and shrinks only if it has no room), so it never covers a neighbour or leaves the safe area.
- Hero strip: torn knockout strip that tracks the sung words (`M.track`, ζ 0.95, 8 Hz) and leads each word by 0.26 s.
- Exits: rows shoot sideways (`inExpo`, 0.12 s, alternating direction, 15 ms stagger).
- Plates: each ink offset 2–3 px (verse) / 2.5–4.5 (pre, fact) / 3–6 (chorus, call, outro), re-seeded on every beat. The intro converges from about 3× off register over 3 s.
- Stickers: `outBack` pop over 0.32 s on a downbeat, star spins 0.45 rad/s, the label stays upright with a fixed −6° tilt.
- Marquees: scroll = `t × speed` (60–320 px/s), re-seeded per lyric line, 3–10° tilt.
- Dial: `M.track` ζ 0.45, 2.6 Hz needle keyed to "dial / past / ten", overshoots past the last tick.

## Textures
- Halftone fields pre-printed at load with `M.halftone`, each grid turned to its screen angle (blue 15°, pink 75°, yellow 45°): sun, rings, linear ramp.
- Pattern fills: per-ink dot tiles at screen angle (`createPattern` + `setTransform`), tone quantised to 20 levels.
- Paper grain and fibres under the inks; plate wear (paper specks and soft dropouts) over the inks, 3 variants stepped on 2s.

## Signature moves
- Sung words slam in on their timestamp, on a solid paper or ink strip (the hero always reads).
- NAME · marquee bands: the last word of the timeline title, else its key / hero term as spelled in the timeline (MAXIMALISTS on the original song). The band text is a cached printed unit stamped along the band.
- Rotating starburst stickers that carry only the timeline's facts (facts items plus short fact cues); a video without facts gets its hero terms. More than 4 rapid facts sit in two staggered rows that shrink until no sticker touches another or the kicker.
- Any video: emphasis (Dela rows, marker underline) comes from `M.hero` / `M.key`; before the first cue the sheet shows the video's name as a finished title card; an end card without text carries the last fact; long lines fall back to greedy rows at the largest size that fits; wrapped title subs, fitted kickers/notes/dates.
- Torn-paper strips and 8 pattern-tile motifs stamping on downbeats (up to 4 blocks live in the chorus).
- Chorus densifies: 3 bands, 2 torn strips, sun field. Plates permute on every downbeat (background and hero duo).
- "Build it, break it, build it" (any line with "break" and "build"; nothing special otherwise): build words stack up as 4 bricks over 4 frames. On "break" the rows split into 5 bands that jump apart, and the word keeps a knocked-out crack. The next "build" springs everything back.
- "Turning the dial past ten" (any line with "dial" and "ten"; nothing special otherwise): a printed dial whose needle overshoots past its last tick.
- One marker underline under the first hero word of chorus/outro lines.

## Banned
Pure black, white ink, gradients other than halftone dot ramps, drop shadows, blur, glow, text on unblocked chaos, numerals or facts not in the timeline, more than 3 inks, marker font for body text.

## Credits
- Riso plate model, screen angles, misregistration and wear: cth9191/animate `styles/riso` — https://github.com/cth9191/animate
- Survey synthesis: skills/motion-studio/doctrine/skills-survey.md (§ risograph, cut paper, Paula Scher maximalism notes).
- Engine: motion-studio `engine/motion.js` (springs, `M.halftone`, `M.track`).
