# livingscreencast — "Pixel Mascot in the Window"

**Pitch:** a screen recording that is not a recording. A redrawn, hi-res app window floats on a soft peach wallpaper, a recording-software camera pushes in and whips between windows, and a low-res square-pixel mascot hops from word to word on the glyph tops, acting out every line.

**Use it for:** product walkthroughs, feature launches, onboarding and any message that should feel friendly, concrete and "this is the real tool".

## Palette
| Role | Hex |
|---|---|
| Wallpaper (warm peach gradient, shifts per section) | `#F4E6DA` → `#E7C3AC`. Pre `#F6DDC6` → `#E8AE88`, chorus `#F8D9CB` → `#E39479`, outro `#F7E6C9` → `#E7B983` |
| Window / sidebar / titlebar (light theme) | `#FBFAF7` / `#F3F0EA` / `#F5F2EC`, hairlines `rgba(40,30,20,.11)` |
| Ink / secondary text | `#1F1C19` / `#5F5850` (6.7:1 on the window) |
| Dark theme (bridge: the film changes state) | window `#1D1C1A`, sidebar `#242320`, ink `#F2EEE8`, wallpaper `#2B2521` → `#4B3427` |
| **Accent (one meaning: the mascot and what it marks)** | persimmon `#E5683A` (shade `#B94E27`, light `#F7A27C`), eyes `#211D1A`. Used for the mascot, the pixel underline under hero words and the CTA button. `#211D1A` on `#E5683A` is 5.1:1 |
| Pixel props | sparkle `#F2B92E`, check `#2F9E4F`, heart `#E0543A` |

Source: Lemo-Opuscar "Living Screencast" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/living-screencast

## Signature
1. **Must-have: two resolutions.** A hard-edged, low-res square-pixel mascot (16×11 grid, 7 px cells, position snapped to half cells, drawn with smoothing off) lives inside an anti-aliased, hi-res UI. It is an original character (antenna, two feet), not the source's mascot.
2. **Must-have: gravity is the top edge of UI.** The mascot only stands on measured tops: glyph ascents of each lyric word (`actualBoundingBoxAscent`), card edges, checkboxes, the composer, the CTA button. It jumps with an anticipation crouch, a stretch on take-off, tucked legs, a landing squash with a damped bounce and pixel dust; it breathes on the beat and blinks irregularly. In flight it passes behind the glyphs so text stays readable.
3. **Must-have: window on wallpaper with a recording camera.** One redrawn app window (traffic lights, segmented control, sidebar, composer) with a soft baked shadow on a peach wallpaper; the camera only zooms ≥ 1 with spring push-ins that settle before a line is read, and whip-pans to a second window in choruses with motion blur applied only on whips.
4. **Bonus: diegetic text and two actors.** Titles are an empty-state heading; title subs are typed into the composer with a caret; lyric words type in at their timestamps; the pre-chorus is a message thread that rises out of the composer when the cursor presses send; the cursor (the user) clicks sidebar rows, pets the mascot (heart), and presses the CTA. Captions are frosted-glass pills. The bridge switches the whole film to dark theme with a circle reveal from the mascot; the end card dims while the mascot falls asleep on the button.
5. **Forbidden:** hands or fingers, screenshots, invented UI labels or numbers (all chrome uses placeholder bars; only timeline text is shown), a black keynote stage, a pixel-art world (only the mascot and its props are pixels), blur on text being read, dissolves, neon or glows.

**Composition rule:** the thing being said sits centred in the main pane of the window, the mascot stands in a text-free lane on its top edge, and the camera frames that pair inside the 96 px safe area, above the caption pill.

## Type (substitutions)
- **Instrument Serif** 400 for empty-state headings, titles and verse lines (112–176 px), standing in for the editorial serif heading of the source poster.
- **Inter** 600 for card and message lines (110–124 px), Inter 800 tight for choruses and fact numbers (110–230 px), Inter 500/600 for UI labels, kickers, sidebar rows and caption pills (24–42 px).

## Motion tokens
- Mascot hop: flight 0.14–0.52 s by distance, arc 46 px + 22 % of the distance, crouch 0.09 s, landing squash 0.34 decaying at 10/s, dust 0.34 s. Lands 50 ms before each word.
- Words: appear at `w.s − 60 ms`, drop 12 px over 0.14 s (outQuint); hero words get a stepped pixel underline. Lines leave in 0.14 s.
- Camera: `M.track` springs (ζ 0.92, 1.55 Hz) keyed 0.28 s before each line; chorus lines alternate between two windows 1980 px apart (whip + 8-tap horizontal blur from the camera velocity).
- Cursor: spring paths (ζ 0.85, 1.3 Hz) with a 0.25 s click push.

## Section evolution
Title: full window, heading, typed sub. Verse: heading and note-card alternate per line. Facts: notification card, push-in, spotlight vignette after the mascot stomps it and a pixel check appears. Pre: chat thread from the composer. Chorus: coral wallpaper pulsing on downbeats, Inter 800, whips between two windows, cheers and sparkles on hero words. Call: pull back, the cursor pets the mascot. Cohort: checklist, the mascot ticks each row. Bridge: dark mode. Outro: golden wallpaper. CTA: heading, persimmon button, the mascot sleeps and the window dims.

## Textures
Baked window shadow (quarter-res blur) and wallpaper sheen canvases; sprite and prop canvases cached per pose. No per-pixel work per frame.
