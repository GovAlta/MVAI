# pixelrpg — "The Save Point"

**Pitch:** a mid-90s console RPG used as a film language. The film plays in one 320×180 indexed framebuffer scaled ×6. Lyrics type into a dialog box with a portrait slot. Captions are system messages. Facts are item windows. The cohort is an inventory with a hand cursor. The end card is the save screen.

**Use it for:** invitations, recruiting, onboarding "quests", recaps and nostalgia films. Use it when the story is a journey with steps, a party to join and a deadline to save before.

## Signature
1. **Must-have: one indexed framebuffer.** Every pixel is a palette index at 320×180, scaled ×6 nearest-neighbour. This includes the text. Gradients are 4×4 Bayer ordered dither, not blends. Lighting is index stepping and Bayer-thresholded glow rings.
2. **Must-have: the game UI is the typography.** A layered rounded window (ink / white / silver border, dithered dark-blue fill) holds the sung line, with a portrait slot. The line types on each word's timestamp, and ▼ blinks on the beat when the line is done. Captions go in a thin top window. Facts are item/level windows. The end card is a save file list.
3. **Must-have: palette = feeling.** Colour depth, night and fades are whole lookup-table swaps, never alpha. In the bridge the colour depth drops 16-bit → 8-bit (NES-like table) → 4-colour (luminance-mapped greens, light box skin, half resolution) on beats. The second chorus floods full colour back through a dither wave.
4. **Bonus: game-native acting and transitions.** Rigged sprites have 3-tone shading and a global 1 px ink outline. The hero's red scarf is the silhouette mark. Walks step at 8 fps and flames at 12 fps. The camera and parallax move by integer pixels. On the downbeat the hero hops in to strike, the enemy flashes white, and the screen shakes 3-2-1 px. Mosaic crosses at cuts, and an encounter swirl (polar twist, mosaic, dither to white) leads into the first chorus.
5. **Forbidden:** scanlines, grain, bloom, depth of field and alpha fades (it is not CRT nostalgia and not HD-2D). Also forbidden: smooth anti-aliased type, existing game names, fonts, UI frames or characters, and invented UI text (no HP numbers, no FIGHT/MAGIC menus). Only timeline text is shown.

**Composition rule:** the stage takes the upper part of the frame with the floor line above the dialog box. The UI windows hold every word, inside the 16 px (96 px) safe margin. Nothing with text goes below native row 146, so the bottom 200 px stay caption-safe.

## Palette
Master palette: ENDESGA-32 (a free palette). The roles used most:

| Role | Hex |
|---|---|
| Ink (outline, text shadow) | `#181425` |
| Window fill (dithered top → bottom) | `#124E89` → `#262B44` |
| Window border (white / silver) | `#FFFFFF` / `#C0CBDC` |
| Text / secondary text | `#FFFFFF` / `#C0CBDC` (8.5:1 and 5.1:1 on `#124E89`) |
| **Protected gold: the one accent (the team, key facts, the date, the save crystal). Exempt from every palette effect** | `#FEE761` (6.8:1 on `#124E89`) |
| Protected lamplight (windows, candles) | `#FEAE34` |
| Stone (hall, tower) | `#3A4466` / `#5A6988` / `#8B9BB4` |
| Gate light | `#FFFFFF` → `#FEE761` → `#FEAE34` → `#F77622` |
| Sunset battle sky | `#68386C` → `#B55088` → `#F6757A` → `#F77622` → `#FEAE34` |
| Hero scarf | `#E43B44` / `#A22633` |
| 4-colour era (bridge) | `#15261C` / `#3E5C3A` / `#8CA85C` / `#D8E6AA` |

## Type
The source asks for an original pixel font, so this style draws its own bitmap font in code: caps only, cap height 7 px, variable width, 1 px shadow. It uses no web font. Lyrics are 2× (cap 14 native = 84 px on screen, line box 120 px). Chorus and outro lines are 3× (cap 126 px) when they fit in two rows. Titles are 3× with a row-by-row gold→orange gradient and an 8-neighbour ink outline. Fact numbers are 3–4×. Labels and captions are 1× (cap 42 px).

## Section evolution
Title: the poster, a great hall with an open gate of dithered light, banners, candles at 12 fps, and the hero seen from the back. Verse 1: a parallax side-scroll under the Rockies, with a new location (fields, forest, town) on every line. Pre-chorus: an integer-pixel tilt up a night tower, one step per beat. Chorus 1: an encounter swirl, then a sunset battle side view. Call: the save-crystal shrine with the hand cursor. Facts: an inventory list. Verse 2: a top-down overworld walk, a new stop per line, with water glints on the beat. Bridge: colour-depth collapse to 4 colours. Chorus 2: the flood back into a daylight battle, and the enemy dissolves line by line. Outro: a night walk home past lit windows, under the night palette table. CTA: the hall stepped down one palette level, with the save screen on top.

Source: Lemo-Opuscar "16-bit Pixel RPG" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/pixel-rpg
