# pixel — prairie-sunset pixel art

**Pitch:** a true 320×180 pixel-art lyric game. The world is drawn at low res and blitted ×6 nearest-neighbour.
A dithered sky changes time of day by section, and a karaoke ball lands on every sung word.

**Use it for:** playful invitations, recruiting films, retro or "level up" stories, music-driven explainers
where warmth and fun matter more than polish.

## Palette (16 fixed colours, nothing else is drawn)
ink #0e0c17 · night #1a1d3a · navy #26305e · slate #4a4e6e · grey #8a8ca6 · cream #f4ecd8 (text)
plum #5a2748 · rust #b8452e · **orange #f08a32 (the one accent: "now" = the sung word, the key number, the date, the ball)**
gold #f6c84a (kickers, sun) · butter #fbe9a0 · wheat #c9a25a · field #3e6b3a · sage #7fa35a · teal #3f7fa0 · ice #a8e0e8

## Type (all rasterised in the 320×180 frame, alpha thresholded at 50 %, 1 px ink outline + 1 px drop shadow)
- Lyrics and titles: **Silkscreen** at 24 / 32 / 40 low-res px (144–240 px on screen), uppercase. Sizes are multiples of 8, so glyphs sit on the grid. Long titles or over-long words step down to 16 (96 px), hyphenating a word only if it still cannot fit; lyric lines over four rows page in blocks of three.
- Numbers, kickers, labels, captions: **Press Start 2P** at 8 / 16 / 24 / 32 (48–192 px).
- Facts inventory slots and the CTA date: Silkscreen 8 / 16.

## Motion tokens
- Background motion runs on twos (15 fps steps). Text events run on frames at 30 fps. Every position is a whole low-res pixel.
- Blink, never fade. In: on, on, off, on (frame 2 dark). Out: 20 Hz toggles over the last 0.2 s (lyrics: 0.15 s).
- Drop-in: rows fall 12 → 8 → 4 → 0 px in 3 steps (0.2 s), staggered 0.12–0.14 s.
- Sung word: lead 60 ms. It turns orange and bumps up 1 px for 2 frames, then turns cream after `w.e`. Unsung words show as an outline-less ghost (slate, plum in chorus, rust in outro).
- Karaoke ball: a parabolic hop of up to 0.36 s that lands exactly on each word's lead time, with a 2-frame squash on landing.
- Scene change: an 8-level Bayer dissolve over 0.4 s at the cue start.
- Panels: open in 4 frames (stepped width). Caption words blink on one per frame.
- Progress bars: a cream frame with orange 3 px cells that fill in whole cells.

## World and textures
- Sky: a banded 4×4 Bayer dither (dithered only in the middle 50 % of each step). States by section:
  night (titles, call), dusk (verse 1), pre (sun rising), chorus (sun high, 12 rays that step on every beat,
  1 px shake and a window flood on each downbeat), day/teal (verse 2), storm (bridge: rain, lightning on downbeats),
  gold (outro sunset), cta (night with stars and plum horizon).
- Parallax skyline: far at 3 px/s, near at 8 px/s, seeded silhouettes with antennas and tanks. Windows toggle on beats.
- Prairie ground with perspective furrows and a dithered horizon line. Stars blink per beat. A rare shooting star falls on a downbeat.
- Post: a CRT scan row (the last screen row of every low-res row at 22 % black). No grain or blur.

## Signature moves
Karaoke ball, RPG dialog caption box (clipped corners, blinking ▼), fact "loading" bar, facts inventory slots +
menu arrow, butter shine sweep across titles on a downbeat, CTA date button with a blinking ▶ arrow.

## Banned
Anti-aliased edges, sub-pixel moves, alpha fades, smooth canvas gradients, arcs/strokes in the world, colours
outside the 16, camera zoom, glow, particle bursts, game characters or logos, invented text (no "PRESS START",
scores or lives).

## Layout rules
- Small text (title subs, fact labels, CTA sub) sits on a solid ink panel with a navy edge so windows never show through it.
- Safe area 16 low-res px (96 px). The lyric block is centred on y=74 with its bottom ≤ 121.
- The caption panel's top is ≥ 132, so lyrics and captions never meet.
- Hero cues try Silkscreen 32 (≤ 3 rows), else 24 (≤ 4 rows).

## Cost
About 1–8 ms per frame, ~25 ms on dissolve frames. Sky, skyline and sun layers are prebuilt at load. Glyph bitmaps are cached per string, colour and size.

## Credits
- Pixel rules (true low-res, nearest-neighbour, PAL16-style limited palette, Bayer dither, whole-pixel moves,
  blink not fade, no zoom, pixel-native panels): cth9191/animate `styles/pixel` — https://github.com/cth9191/animate
- Engine and hard rules: motion-studio `engine/STYLE_API.md`, plus skills/motion-studio/doctrine/skills-survey.md §2.
