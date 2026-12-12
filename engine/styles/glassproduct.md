# glassproduct — "Light Inside Glass"

**Pitch:** a launch film for an object that does not exist. A thick clear glass dome over a cone of satin metal rings floats in a black studio. Strip lights draw its rim as a thin white line with rainbow edges, a sweep strip crosses it on the downbeat, and comet pulses of ice-cyan light run round inside it on the beat.

**Use it for:** launches, programme announcements, premium or technical reveals. Use it for any film where the message is "look closer: here is what is inside".

## Signature
1. **Must-have: dark-field glass.** Clear glass is almost invisible on black. You read it only from a thin white rim outline, a dark band just inside the edge and curved strip-light windows. The rim has R/G/B dispersion fringes where the light is strongest. There is no flat shape with noise on it.
2. **Must-have: metal and light seen through the glass.** Opaque internals act as ornament: terraced satin rings with moving strip highlights, spiral spokes, a chrome bead and a dark acrylic light guide. An emissive comet pulse (Gaussian head, exponential tail, white-hot core) runs along the guide. It fires on beats, and its light leaks into the thick rim.
3. **Must-have: light as beat-grid events.** A sweep strip on a bar line crosses the object (a bent highlight with fringes, a rim hot spot and a moving metal highlight). A diagonal glint crosses the ultra-thin title type at the same moment. Caustic lens rings (R/G/B radii offset) spread over the black gloss floor on downbeats.
4. **Bonus: product-film moves.** Exploded view: parts move apart along a ~40° axis with a long ease-out, then snap shut on the chorus downbeat with an ease-in. Frost to clear: through the bridge the dome goes from milky to clear. Line-up: four objects are compared by what glows inside. Silhouettes: three dark outlines, and one glows. Floor only: the object leaves and its caustic keeps pulsing. Macro: the dome fills the lower frame.
5. **Forbidden:** a white cyclorama, wireframe HUD, keynote slide card, painted 2D lens flare, rainbow gradient on surfaces or type, more than one accent family, accent used for anything but light, a horizon line, real product silhouettes, logos.

**Composition rule:** one hero object, either centred low under an upper-third type band or on one side opposite a text column. The camera always drifts (slow orbit and push), and it cuts on line starts to a new "presentation stage" from a fixed vocabulary.

## Palette
| Role | Hex |
|---|---|
| Studio (black, radial grey sweep) | `#000000`, `#15181C` → `#07080A` |
| Satin metal (shadow → mid → highlight → specular) | `#060708` → `#2A2F34` → `#B4BDC6` / `#E2E8EE` → `#F2F6FA` |
| Frosted base glow (cool white, dim) | `rgb(200,225,240)` at low alpha |
| Type (near-white / sung / dim caps) | `#C7D0D8` / `#F4F7FA` / `#9AA6B2` (all ≥ 7:1 on black) |
| **Accent (one meaning: light)** | ice cyan `#5CD6FF`, drifting to aqua `#7DF0E2` with the age of a pulse. Used for comet pulses, the rim leak, caustic rings, the type light guides, the caption top line and the facts counter |
| Dispersion fringes (thick edges and caustics only) | `rgb(255,90,110)` / `rgb(110,255,190)` / `rgb(92,170,255)` |

## Type (substitutions)
The source uses Inter Tight. We use **Inter**, which is in `engine/fonts.css`:
- Inter 200, tracked 0.14–0.24 em. Used for titles, fact numbers and the end card (96–230 px), with a per-letter rise and a diagonal glint synced to the sweep.
- Inter 300. Used for lyrics (110–138 px; the video's key title words (M.key) are in 200 with the glint), labels (38–44 px) and the frosted caption slab (38 px).
- Inter 500 tracked caps (0.3–0.42 em, 24 px). Used for kickers and notes.

## Motion tokens
- Words rise in their mask on `w.s − 70 ms` (0.35 s, outQuint) and are still within 0.3 s. A hairline light guide sits under the sung row. Its cyan comet head slides to the current word on the word's timestamp and decays.
- Line exits drop out in 0.14 s (inExpo). Title and fact exits take 0.22 s against a 0.5 s entrance.
- Sweep: 1.15 s inOutSine on downbeats (every bar in chorus, outro, title and facts, every other bar in verses).
- Comet: on every beat in chorus, outro, call and facts, and on every other beat in other sections. It decays with exp(−2t).
- Exploded view: apart over 3.2 s (outQuint), snap in 0.28 s (inExpo), and it lands on the 61.25 s chorus downbeat.

## Section evolution
Title: a dark contour that the sweep wakes. Verse: line by line the shot cycles through side 3/4, top-down macro, the opposite side and a low wide shot. Pre-chorus: an exploded view that snaps shut. Chorus: front, low "monument", high 3/4 and macro, with an accent backlight pulsing on beats. Call: silhouettes. Facts: line-up. Bridge: frost to clear. Second chorus: the same, harder. Outro: big pulses, then floor only for "For the team". CTA: a cool-down, as emission and caustics fade.

## Textures
A warped Voronoi caustic filament texture (512², baked once at load). A 1/8-res buffer blurs the internals for frosted glass. No per-pixel work per frame. Grain 0, vignette 0.3.

Source: Lemo-Opuscar "Glass Product Render" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/glass-product

We used STYLE.md, poster.jpg and the demo stills as reference for the materials, the light grammar, the frosted subtitle bar and the title glint. We used no code from it (the demo is WebGL/three.js; this is a 2D canvas re-implementation). Engine: `engine/STYLE_API.md`.
