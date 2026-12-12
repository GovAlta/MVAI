# signal — Agent Ops / mission control

**Pitch:** agentic AI at work for government, shown as a calm, precise ops console where a live agent graph does the work and every sung word is typed as a command.

**Use it for:** AI / automation / platform launches, technical recruiting films, anything about "systems that do the work". Film style (full 216.8 s timeline).

## Palette
| token | hex | meaning |
|---|---|---|
| ground | `#0D0F0E` | warm near-black, never pure black |
| ink | `#ECEBE4` | warm off-white text |
| mute | `#8E938C` | labels, log, prompts (≥ 4.5:1 on ground) |
| grid | `#1B1F1D` | dim grid; chip fill `#121513`, chip line `#2A302D`, edges `#39413D` |
| **mint** | `#7CF5B0` | the ONE accent: the sung word, the active agent, the main pulse, the cursor, the live readout key |

## Type
- Display lyric / values: **Space Grotesk 700**, tracking −0.025 em, 110–250 px.
- System text: **JetBrains Mono** 400/500/700 (chips 28 px, log 24 px, command line 30 px, CTA command 56 px).
- UI text: **Geist** 500/600 (labels 46 px, captions 34 px, CTA date 42 px).

## Motion tokens
- Node moves: `M.track` spring ζ 0.86, f 2.2 Hz (merges f 2.4). Chip spawn: `snappy` width wipe + label types at 22 ms/char.
- Edge draw-on by length: 0.5 s outQuint. Pulse travel: 0.34 s inOutCubic, 90 px segment, fired 30 ms before the beat.
- Words: type at 22 ms/char from `w.s − 70 ms`; big word rises 0.32 em in a mask with `snappy`. Line exit 0.14 s (entrance ≈ 0.3 s).
- Readouts: count-up 0.42 s outCubic (only numbers ≥ 10); scan bar `snappy` to the value row.
- CTA: hub chip morphs to the card in 0.5 s inOutQuart; content types in over 3 s.

## Textures
Grain 0.025 only. No glow, no bloom, no scanlines, no vignette.

## Signature moves
1. **Live agent graph** (chips labelled with the video's own words, hero words first; header `live · <title>`) with elbow edges; a beat-driven walk sends mint pulses; extra off-white pulses in dense sections.
2. **Graph evolves by section:** title boot 1→4 nodes on downbeats; verse sparse scatter beside the session log; pre grows; chorus bursts +4 on the downbeat, then +1 per downbeat, reflows mid-chorus, denser 48 px grid; call broadcasts on downbeats; fact cues collapse it to rows; verse 2 prunes and mirrors; bridge restructures into a 4-stage left-to-right pipeline at the bottom, with the lyric on top; outro merges chips into one hub named for the main title's closing word (`team` on the original song), 2 per downbeat; the hub opens into the CTA card.
3. **Lyric as command:** `> lyric` typed word by word with a mint block cursor, the same line set big beneath it; the sung word is mint, unsung words are ghosts; finished lines go to a `rec` log as `ok → <chip>`. Long lines drop to more rows at smaller display sizes and the command line scrolls; before the first cue the main title holds the frame.
4. **Facts as readouts:** `key` (slug of the kicker) + big value + label; facts cue becomes a `cohort.*` key/value table; a mint-tint scan bar lands on the live row.
5. **CTA command card:** `$ <verb> --by <iso date>` built from the cue's date/kicker/text (`$ apply --by 2026-10-21` on the original song) with a cursor that blinks on beats, plus the timeline's date and sub.

## Banned
Matrix rain, neon glow, CRT bloom/scanlines, corner HUD brackets, invented metrics (no latency, counts or IDs in the chrome), a second accent colour, gradients, any logo.

## Credits
Engine: `engine/motion.js` / `engine/film.js`. Rules from `skills/motion-studio/doctrine/skills-survey.md` §2 (beat-grid sync, one accent, closed-form springs): howseen-ai/claude-motion-design, heygen-com/hyperframes, cth9191/animate (https://github.com/cth9191/animate), LottieFiles/motion-design-skill.
