# eraraytrace — "The 1993 Render"

**Pitch:** an early-90s ray-traced demo frame that moves. Plastic letters with hard white speculars stand on a mirror checkerboard that runs to one vanishing point. Chrome spheres bounce on the beats, and every word renders in with a scanline over its own wireframe.

**Use it for:** launches, tech showcases, anything playful that should feel "computer-made" and a little nostalgic, without neon or glow.

## Palette
| Role | Hex |
|---|---|
| Room wall (teal, light → shade) | `#7dbcb9` → `#64a6a6` → `#3f8285` |
| Sunset sky (top → horizon) | `#a24cc4` → `#df62ae` → `#f5a08a` → `#f8c070` |
| Dusk sky / dawn sky | `#2a1458` → `#f08a6c` / `#5d7fc4` → `#ffe2a6` |
| Checker floor (room / chorus) | `#d9dadf` + `#3e5d62` / `#f4e9f1` + `#6c2a8c` |
| Wireframe (mountains, previews, unsung words) | `#ff6ec7` / `rgba(255,175,232,.55)` |
| Letter face (cream plastic) and outline/extrusion | `#fbf3e6`, ink `#1b0b2e`, edges darken toward violet `rgba(10,0,30,.42)` |
| **Accent (one meaning: the hero word or number)** | red plastic `#e3283c` (date tile `#c01f33`, white text 5.6:1) |
| Props | chrome (env-mapped), torus violet `#d850f6`/`#7a1aa0`, cone green `#25835a` |

Source: huashu-art-motion recipe 15_raytrace (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
No public-domain originals exist for this period (1990s CGI is in copyright), so no images were fetched. We worked from the recipe text and its scene code.
1. **Must have:** the per-pixel perspective checkerboard floor going to one vanishing point (960, 480), supersampled and fogged at the far end.
2. **Must have:** "plastic" shading on every object. The order is base colour → radial highlight → edges darkened toward violet → a teal environment rim → one hard-edged white specular. Letters use the same rule: a gradient face, a teal sliver on the left edge, a hard white spec band, and an extrusion toward the vanishing point.
3. **Must have:** mirror reflections on the floor. Each object is flipped about its own contact line, the reflections go on one translucent layer, and they fade with distance. Hard shadows have no penumbra (letters cast them on the wall, props cast contact ellipses).
4. **Bonus:** a chrome sphere env-mapped per pixel (the checker below, the sky above, a window glint, a Fresnel rim), a torus of balls sorted by depth, a green cone, and wireframe mountains with a pink grid under a pink-violet sunset.
5. **Bonus:** "wireframe first, then render". Unsung words wait as a flat, ink-outlined low-sample preview with the pink wireframe of their extrusion showing, and a slow line cascades in fully within about a second. A shot change renders top to bottom over its own wireframe preview. The medium layer is an 8-bit ordered (Bayer 4×4) dither baked into the cached plates.
- **Forbidden:** flat vector fills without shading, soft painterly texture, neon glow and lens flares (the recipe has a flare, but STYLE_API bans flares), and drop shadows with blur.
- **Palette relationships:** lights lean warm-white and peach (the sunset key light, and specs that are pure white). Darks lean violet (`rgba(10,0,30)`), never black-grey. Environment bounce is teal, because the wall is teal. Warm and cool are complementary: teal room against a pink sky.

## Composition rule
One fixed eye-level camera on a single ray-traced stage: the horizon or wall foot cuts the frame, the checker floor fills the lower part, and text is an object standing on that stage. In the room, text stands at the wall foot opposite the window light and casts its shadow away from the window. In the open plane, text floats over the horizon. Props stand on the floor to the side and never under the words.

## Type
- **Archivo Black** caps. Used for all extruded plastic letters (lyrics 114–204 px, facts up to 250 px, titles up to 220 px). It is chunky like a 90s CGI logo.
- **Archivo** 600–800. Used for kickers, labels and captions on beveled plastic tiles (24–50 px, ink on cream, or white on red/blue).

## Motion tokens
- Word render: at `w.s − 60 ms` the word renders top to bottom in 0.12 s, with shaded plastic above the render line and wireframe below it. No bar is drawn over the glyphs, so a sung word is never crossed out. The layout never moves.
- Hard shadows: in the room each word casts a crisp violet-dark copy of itself on the wall, offset away from the window light, and the window casts a hard offset shadow. Neither has blur or a penumbra.
- Chips (kickers, labels, captions) render in top to bottom; on exit each chip drops and fades as one unit in about 60% of its entrance time.
- Exit: the line sinks into the floor in 0.13 s (inExpo), clipped at its ground line. In the room, its reflection rises to meet it.
- Shot change (new section, and each verse line, when the window swaps sides): a 0.34 s top-to-bottom render pass over a pink wireframe preview.
- Beats: in the room a chrome sphere hops one floor tile per beat across the front of the floor, so the lyric gaps keep moving. Elsewhere chrome spheres land on beats (a parabola between beats, with squash on landing). The torus ratchets a quarter turn on each downbeat. In the chorus, the floor flows toward the camera one tile per beat (12 cached phases). In the bridge, the wire grid steps forward on each beat.

## Section evolution
Title: sunset plane, then a black studio with twin tori. Verse: the teal room, with the window swapping sides on each line. Pre: dusk plane with torus. Chorus: violet checker flowing forward, two big bouncing chrome spheres (they swap sides in the second chorus). Call: studio. Facts: sunset or dusk plane, a red number, label tiles and a tally row. Bridge: the wireframe preview world (no reflections). Outro: dawn plane with two rows of chrome spheres bouncing in a wave toward the vanishing point. CTA: dawn plane, red date tile.

## Performance
All plates are cached at load: two rooms, three skies and floors, the studio, and 12 chorus floor phases. Chrome uses a per-radius lookup table, so each frame is one table pass. About 8 fps with 1 worker at 1080p.
