# scifitoon — "Boiling Line, Wrong Universe"

**Pitch:** an adult sci-fi sitcom cartoon that moves. Thick ink outlines boil at 12 fps, colours are flat and shadows have hard edges, and every section jumps through a lumpy glowing portal into a new world with its own palette. A deadpan bean and a nervous blob react to every line.

**Use it for:** comedy, tech launches, recruitment and social shorts. Any film that should feel funny, a little absurd and easy to read on a phone.

## Signature
1. **Must-have: boiling ink line.** Every outline is near-black `#1b1422`, about 7 px wide, with round joins and a constant width in screen space. Each path is resampled every 7 px and pushed along its normal by low-frequency noise (1.7 px). It cycles through 3 drawings at 12 fps, so even a held frame keeps moving.
2. **Must-have: flat fills with hard shadow shapes.** Each form gets one darker shape clipped inside its fill, on the side away from the light. Skies are flat colour bands. Glows are only 1–2 flat translucent rings.
3. **Must-have: one palette per world, and the portal is the only thing that glows.** Each section is a new world with 3–5 colours, as far as possible in hue and value from the world before it. The jump is a full-screen swirl wipe that goes out through the portal and opens from the portal in the next world. The portal cyan is the one accent and means "the jump / the team". The hero word *maximalists*, the orbit ring and the CTA date pill use it. No world colour does.
4. **Bonus: big white eyes with tiny pupils, and a full-body duo whose reactions do not match.** A deadpan bean in a lab coat has heavy lids, eye bags, a colander helmet and a junk-tech remote. A nervous blob in a purple shirt has a 12 fps jitter, trembling pupils, raised brows and a sweat drop on every beat. Both have tube limbs and change gesture poses (point, shrug, hands on hips, fret, wave, panic) from line to line. In verses some lines cut to a reaction close-up of one of them, cropped at the helmet. Every fact is an insert close-up of a junk-tech CRT gadget, followed by a reaction close-up (the blob peeks in with its eyes wide).
5. **Bonus: the cartoon's own type.** Captions are rounded heavy sans in white, with a thick ink outline and a speaker pill. A VT323 terminal tag types the kicker in. The title uses chunky block letters with a hard magenta offset shadow, wrapped by a tilted orbit ring, and it pops in on 12 fps steps.
- **Forbidden:** gradients and soft airbrush shading, neon bloom, a green slime portal, acid green with slime drips and bubble lettering used together, copies of any existing show's characters, colours or portal device, human characters, and dissolves (cuts and swirl wipes only).

**Composition rule:** a two-shot. The portal and the full-body duo (about 35–42 % of the frame height, feet kept above the caption band) hold one third of the frame, and the words take the other two thirds, as in a sitcom framing. In choruses, the call and the outro the portal moves to the lower centre between the duo, and the words sit above it, clear of its bright core.

## Palette
| Role | Hex |
|---|---|
| Ink line (never changes) | `#1b1422` |
| Eye white (never changes) / caption white | `#fbfaf4` / `#fffaf0` |
| **Accent: the portal only** (rim, inner, arms, core, hero words) | `#27c4dc`, `#5fe3f2`, `#b4f8ff` / `#0e86b0`, `#e6feff`, hero `#9ff2ff` |
| Title lettering (cream + magenta offset) | `#fff4dc` / `#e2407a` |
| Home lab (titles, first and last fact, "For the team") | sage `#a7c3b1`, olive floor `#6c7c75`, wood `#b07a4a`, orange `#ff8a3d` |
| Office, verse 1 (the deliberately bland world) | beige `#f1e3c6`, brown `#8a5a3c`, cabinets `#c9b48f`, red tape `#d8443a` |
| Ultraviolet, pre-chorus | bands `#1e0f3d`→`#4f2a85`, gold `#e8c84a` |
| Orange and teal, chorus 1 | bands `#ff7a2f`→`#ffb862`, teal `#2b9c98`, cream `#fff1d6` |
| Gum, call | red `#c3122f`, gum pink `#ff8fa6`, tooth white `#fbf6ec` |
| Jelly, verse 2 | magenta `#ff4f9a`→`#ff9bcb`, lime `#b8f03c` |
| Desert, verse 2 (second half) | cobalt `#1d4fb8`→`#4a86ea`, ochre `#e9b44c` |
| Night, bridge | slate `#1f2a48`→`#5f78a8`, moon `#e8e6dc` |
| Mint and coral, chorus 2 | mint `#9be3c4`, coral `#ff6f61` |
| Clone (inverted), outro | yellow `#e8d84a`, deep purple `#3b1f66` |
| End card | `#140c24` → `#2a1b48` |

## Type (substitutions)
- **Fredoka 700** replaces Baloo 2 ExtraBold. It is used for lyrics (112–168 px) and captions (50 px), in white with a 9–14 px ink outline and a hard ink offset shadow.
- **Archivo Black** replaces Bungee. It is used for titles and the CTA, in cream with an ink outline and a magenta offset.
- **VT323** is used for the terminal tags (46 px, typed at 32 cps) and the CRT gadget readouts (up to 330 px, with scanlines and a flat glass highlight).

## Motion tokens
- Boil: 3 drawings at 12 fps. The duo, mouths, blinks and the portal rim are also on twos. The portal arms, the swirl wipe and camera shake are on ones.
- Each word pops on its timestamp (lead 60 ms) through 12 fps steps: from 84 % scale (squashed) → 107 % stretch → 1. It settles in 2 steps (0.17 s). Unsung words are not shown, so no faint preview sits over busy props.
- A line exits by being sucked into the portal (it stretches toward the portal centre in 0.2 s, inCubic) when there is a gap before the next line.
- The portal opens with a gentle back-ease of 0.32 s (about 12 % overshoot) and pulses 3–6 % on beats. Choruses spin it 1.8× and add a flat 6 % cyan wash.
- Camera: a hard cut to one of four framings per line, then a slow push. Choruses punch 3.5 % on downbeats with a short shake. The bridge uses a very slow push-in on a still two-shot.
- The props react to beats. Paper towers tremble, jelly squashes, mushrooms bounce, teeth chomp, colander dishes tilt and city windows change.

## Sources
Source: Lemo-Opuscar "Sci-Fi Sitcom Toon" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/scifi-toon

We used STYLE.md, DEMO.md and poster.jpg as the reference. The boil algorithm (screen-space resampling, normal displacement, 3 drawings at 12 fps) and the portal construction were re-implemented from `demo/toon.js` and `demo/worlds.js`. We did not reuse the demo's story, cast, coffee props, shots or green portal. Engine: `engine/STYLE_API.md`.
