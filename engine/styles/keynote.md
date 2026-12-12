# Keynote (Launch Stage)
A dark tech keynote: product-launch stage, huge confident type lit by light sweeps, numbers that land like announcements out of glyph noise.
Use for: launches, program announcements, recruiting calls, anything that should feel precise, modern and decisive.

- **Palette:** stage #0A0B0F with a radial lift #151822 (upper centre) and one large cool neutral glow (rgba 150,165,190 at 7 %), 52 % corner vignette.
  Surfaces #12151C / #1A1E28 / #222734, 1 px border rgba(255,255,255,.08), 1 px inner top highlight .07.
  Text #E8EAF0 · secondary #9097A6 · decoration grey #5C6272. **One accent: signal orange #FF7A1A**, used only for "the key thing":
  the video's own key words (M.key: its title terms), the caret, the key numbers, the date pill, the last tile. Stream category tints (motion only): #C9D3E6, #D6BEA0, #AAC4B6.
- **Type:** Geist 700 lyrics (tracking −0.035 em, 116–230 px, ≤ 2 rows, left on x = 192) · Geist 800 titles and giant numbers (−0.04/−0.045 em, up to 320 px) ·
  Geist 500/600 labels (36–56 px) · Geist Mono 500 status labels (24–26 px, 0.16 em caps).
- **Motion tokens:** word light reveal 0.20 s outCubic with a 0.22 s outBack 8 % rise, lead 60 ms; soft front 120 px (titles 420 px), glint ≤ 20 %;
  unlit text 7 %. UI expand: hairline 0.13 s, then surface opens 0.09–0.36 s outBack. Exits: CRT-off squash 0.20–0.24 s (inExpo, Y then X).
  Number scramble: glyphs cycle at 24 fps with a 3-copy smear, lock right-to-left one per 1/16 note (faster in rapid facts), 0.18 s outBack drop.
  Caption toast: 0.16 s rise 12 px + fade in, 0.12 s out. Camera: critically damped tracks (f 0.9 Hz), pull-back keyed per bar in log space; text never moves with it.
- **Signature moves:** generated accumulation (128 files / notifications / windows spawn faster and faster on half-beats through verse 1),
  pre-chorus tremble + dutch wobble, **freeze**, then a ring from frame centre at 2600 px/s launches every element along curved trails into a 16×8
  snap grid that lands on the first chorus beat (61.185 s on the original song; all key times come from the timeline's sections and beats, and a film without a chorus uses its main cue nearest 40 %); slot outlines flash in the accent behind the ring. Chorus downbeats sweep a light band across the grid,
  alternating direction. The call puts the grid away one row per beat. Verse 2: "forms into flight" streams (form card → tile mid-frame).
  Bridge: a progress bar creeps through the bridge's first line, whips to 100 % on its second; then an additive build (1 → 6 tiles per beat) completes on the chorus-2 beat.
  Outro: zoomed-out grid, a row pulses per beat. End: the grid puts itself away to one accent tile, which expands into the end card; the caret blinks on the beat.
- **Facts:** a raised window (title bar = mono kicker) sized to content; value in accent from glyph noise; label 56 px; rapid facts reuse one panel with progress chips.
- **Captions:** bottom-centre dark pill toast with an accent "speaking" dot; lyrics lift to stay clear of it.
- **Texture:** none (no grain); static dither on the stage only. Soft dark bed on the left behind type over busy UI.
- **Banned:** purple→blue gradients, neon glow, lens flares, glass product renders, real OS chrome (traffic lights, menu bars, docks), logos, fades as transitions,
  more than one accent, a second accent-coloured element in the same frame that means something else.
- **Sources:** ported from Lemo-Opuscar "Dark Tech Keynote" (MIT, © 2026 LemoLab, github.com/lemomo-ai/lemo-opuscar),
  spec `community/lemo-opuscar/styles/dark-keynote/STYLE.md` (+ DEMO.md); engine conventions from engine/styles/swiss.js.
