# morph — "One shape, never cut"

**Pitch:** a Dribbble-style UI product film. One container stays on screen for the whole film, and a drawn cursor clicks it from one state to the next, in time with the music.

**Use it for:** invitations, sign-up and "apply now" films, product launches. Any story that is a process (express interest, answer, confirm, submit) and where calm precision should feel premium.

## Palette
- Canvas `#ECEAE5` (warm gray). Components `#FFFFFF` and ink `#0B0B0B`.
- Accent `#1F5BFF`, one meaning only: "now / act" (active card, finished line, caret, ring, CTA button, hero lines that carry the video's own title terms via `M.key`).
- Mute `#66635D` on white, `#A8A59F` on ink. Soft inner fills `#F2F1ED`, hairlines `#DCD9D2`.
- Contrast: white on blue 5.3:1. Never put blue text on the canvas (4.4:1).

## Type
- Geist 800, tracking −0.04em, for display (hero lyrics 180–270 px, facts 150–240 px).
- Geist 700 for typed field lyrics (114–176 px). Geist 600/700 for labels (≥ 26 px, caps +0.12em).
- Geist Mono 500 for counters ("03 / 07").

## Motion tokens
- Container morph: `M.track` on w / h / radius / fill RGB, ζ 0.8, 2.3 Hz (tiny overshoot). Geometry is in screen px, so a state never overflows the frame.
- Camera: log-zoom + pan, ζ 1, 1.25 Hz. It moves a world-space dot grid. It may only *shrink* the container while it catches up (push-in feel, never overflow).
- Content swap: in 0.09→0.32 s after the morph key (outCubic), out over the last 0.12 s (inCubic, faster). The blur is ghost copies up to 10 px. `ctx.filter` blur is avoided because it blacks out frames in the swiftshader render path.
- Cursor: ζ 0.9, 1.9 Hz. It arrives 0.36 s before each press. Press is a gaussian, σ 55 ms: cursor scale 1 − 0.08·p (dip to 0.92), shape 1 − 0.035·p, plus a 2.5 px hairline ripple for 0.45 s. During drags it holds the knob.
- Clicks snap to beats or downbeats. Line changes click on a beat in the gap between sung lines.
- Typing: each word starts on its sung time − 60 ms. Its characters are typed in ≤ 32 ms each. The caret blinks on the beat phase.
- Hero words: blur 12→0 over 0.16 s, rise 14 % of size on the `ui` spring.
- Toggle knob: leading edge 4.2 Hz, trailing edge 2.2 Hz, so it stretches.

## Textures
- Flat. A world-space dot grid (48 px) in verse and pre, a 96 px line grid in the bridge, a clean canvas in chorus and outro.
- One soft neutral UI shadow on components. No grain.

## State grammar (built from cue types, not content)
- title: pill → card (kicker / display / sub) → blue button.
- fact: first is a toggle. Date-like is a calendar with the day ringed. "FULL…" is a slider dragged to full. "…× / WEEK" is a week strip with taps. "THE …" is a select that opens. Otherwise a dark card whose label lands one word per beat.
- facts: the container is card 0. Each item splits out of the previous card on its time, then all recombine into the next state.
- lyric: verse is a white text field with the line typed in, a counter, a word-progress bar and a send button that turns blue when the line is done. Pre is a black field. Bridge is call / response ("They said" lines white with mute ink, answers black). Chorus and outro are hero cards (blue for "maximalist / future / team" lines, else ink) that grow row by row as the words are sung. A call is a big blue pill. A short final hero line before the CTA is a toast.
- caption: a black toast pill at the bottom safe line. cta: a white card with display lines, a blue date button (click → check), and sub chips that land on downbeats.
- UI microcopy in the style (interface verbs only): "Express interest", "… complete", "Submitted".

## Signature moves
One shape never cuts. Each click lands on a beat. The lyric is typed into the field as it is sung. Stat cards split out and recombine. The Oct 21 ring draws in. The CTA button turns to a check.

## Banned
Bouncy or back easing, particles, glows, gradients on UI chrome, mixed icon strokes, dead time, hard cuts, more than one accent, blue text on the canvas.

## Credits
- AbubakrChan/product-launch-motion v2: https://github.com/AbubakrChan/product-launch-motion
- Barty-Bart/motion-graphics (motion-broll): https://github.com/Barty-Bart/motion-graphics
- howseen-ai/claude-motion-design: https://github.com/howseen-ai/claude-motion-design
- The @twoclipping UI-morph spec, via research/2104216919033192746.md §06.
