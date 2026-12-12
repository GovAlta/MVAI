# eravaporwave — "Sunset on a Dead Desktop"

**Pitch:** a 2011 vaporwave tape. A striped sunset sinks into a magenta grid, marble busts stand on pastel checker floors, and every word is set inside Win95 windows that open with the stepped zoom-outline animation. The whole frame plays back through a worn VHS deck.

**Use it for:** playful launches, recruitment, nostalgia and internet-culture pieces. Any film that should feel ironic, dreamy and "aesthetic" but still read clearly on a phone.

## Palette
| Role | Hex |
|---|---|
| Night / deep violet (darks lean violet, never neutral black) | `#0d0322` / `#12052a` / `#2a0b4a` |
| Window body (all text sits on it) | `#1a0638` |
| Magenta tube (grid, mountain ridges) / hot pink (type shadow, sun base) | `#ff4fd8` / `#ff2f8f` |
| Sun gradient (lights lean warm: yellow → orange → pink) | `#ffd84a` → `#ff8a3a` → `#ff2f8f` |
| **Accent, one meaning "now": cyan** | `#3ff6ff`. The word being sung, the selected facts row, the CTA date. Cyan on `#1a0638` is about 13:1 |
| Win95 chrome | grey `#c0c0c0`, shadow `#808080`, title bar `#000080` → `#1084d0`, desktop teal `#008080`, tooltip `#ffffe1` |
| Marble | `#fbf4ff` → `#d6c4ea` → `#7c5c9e` |

Source: huashu-art-motion recipe 26_vaporwave (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
Vaporwave is a recent genre (around 2011), and its imagery is in copyright. So no reference images were downloaded. The style is built from the recipe text, the scene code and the general genre vocabulary.
1. **Must have:** the striped sunset sun. It has a yellow → orange → pink vertical gradient, and `destination-out` cuts horizontal slits in it that grow wider lower down (2 + q²·16, scaled). The slits climb one step per beat.
2. **Must have:** a perspective tube grid running to a vanishing point. It is magenta under the sunset, cyan under the marble night. The rows roll toward the viewer one row per beat (y = hz + K/d), and the horizon has wireframe mountains.
3. **Must have:** Win95 chrome holds all the text. Grey bevel frames, a navy gradient title bar (the cue's kicker), three drawn buttons, a sunken body, progress blocks, a list selection bar and a yellow tooltip for captions.
4. **Must have:** the VHS medium over the whole frame. RGB split (the red channel taken with multiply at half chroma resolution, cyan kept, recombined with `lighter`; the offset widens on downbeats), a tracking band with 6 px strip tearing and noise lines that rolls down the background, a tape tear on every cut, and a 4 px scanline tile with a violet vignette.
5. **Bonus:** a classical marble bust in profile, carved in tone rather than outlined (a lit forehead and brow ridge over a shaded eye socket, a lit nose bridge with a shaded side plane, cheekbone light turning into cheek and jaw shadow, a blank lidded eye, drilled curls of mixed size that overlap and break the hairline, veins, pink rim light on the face side and cyan on the back, made from offset tinted silhouettes), fluted columns on a pink/white checker floor, palm silhouettes that sway on the downbeat, and a teal desktop with blocky clouds and unlabeled icons.
- **Forbidden:** chrome italic 80s logos and rain-soaked neon cities (that is `celanime80s`), mustard grunge found footage (`backrooms`), monochrome phosphor (`asciicrt`), invented Japanese or OSD text, heavy shadowBlur glow, and earth tones.
- **Palette relationships:** the lights lean warm (sun yellow and peach), the darks lean violet and indigo. The rim light splits in two: pink on the side facing the sun, cyan on the far side. Type uses the same split: a white face, a hot-pink offset and a cyan offset.
- **Versus neighbours:** celanime80s has painted cels, a city at night and chrome type. Here the forms are flat props from a dead mall and an OS: busts, checker floors, dialogs. The type is plain UI Archivo inside windows, and the medium is a VHS deck, not a cel camera.

## Composition rule
Desktop on a horizon: one central or off-axis vanishing point with the sun on the horizon. The text floats in Win95 windows that cascade off-axis, on the opposite side from the prop (bust, sun or palms). They never sit centred on the gradient.
- Verse: the window alternates left and right and steps 44 px each line, like "Cascade windows". The scenery rotates by line: sunset grid, checker room with bust, marble bust under a night grid.
- Pre-chorus: empty error dialogs cascade in behind the lyric, one per beat.
- Chorus / outro: a wide window alternates top and bottom, and grey trail copies pile up behind it one per beat (Win95 drag ghosting). The grid runs twice as fast, the sun is bigger and the palms sway harder.
- Call: a void with concentric wire sun rings that pulse on the beat. Bridge: a teal desktop with a sunset "wallpaper" window.
- Facts: a dialog with sun-striped Archivo 900 numbers and a progress bar that adds blocks per beat. Rapid-fire facts appear as a list window where the navy selection bar jumps to each item on its time.
- CTA: a maximised window on the left (title serif with a pink/cyan offset, the date in cyan in a sunken field with a caret that blinks on the beat) and the bust on the right while the sun rises.

## Type
- **Archivo 800** caps, +0.05 em: lyrics, 112–172 px. Unsung words wait as a 20% lavender ghost. Each sung word gets a hot-pink offset, and the current word is cyan.
- **Archivo 900:** fact numbers filled with the striped sun gradient, 120–250 px.
- **DM Serif Display italic:** titles and the CTA name, with a cyan/pink chromatic offset. On entry the offset collapses from about 76 px in 6 stepped frames, as if the tape is locking in.
- **Archivo 600 / 700:** labels 30–50 px, title bars 26 px, the caption tooltip 34 px.

## Motion
Win95 logic, not easing. Windows open with 4 dashed zoom outlines that step at 1/8 over 0.2 s and minimise in 0.12 s. Words appear on `w.s − 60 ms`. The sun slits and the grid rows advance in beat phase. Cuts are tape tears (0.16 s, while the window is still an outline). The chroma split widens on downbeats.
- Opening (before the first beat at 3.5 s): frame 0 is the finished sunset and title; the sun rises in Win95-choppy 26 px steps every 0.9 s, the kicker window zooms open at 1.0 s, and at 2.4 s the tracking slips once (tear + split title) and re-locks in 4 steps.
- Safe margin: the chorus drag trail (5 ghosts) and the pre-chorus error dialogs are clamped so the rearmost window starts at x, y >= 116.

## Performance
The skies, sun disk, halo, mountains (one per gap position), palm, bust, columns, desktop, the radiating grid lines, and a scanline + vignette overlay are all cached at load. The red channel is half resolution. About 10.5 fps at `--workers 1` (60–64 s).

## Self-score (fix round, 100-point table from protocol 16)
Signature 32/35, medium 15/20, composition 13/15, form 12/15 (bust now modelled in tone), motion 8/10 (opening steps every ~1 s), technical 5/5 (cascades inside the 96 px margin). Total 85. An independent reviewer decides.
