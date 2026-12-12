# Pop Art Comic
A 1962 Pop Art comic page: Ben-Day dots, 8 px black outlines, primary flats, speech balloons for every sung line and action bursts for the facts.
Use for: upbeat announcements, recruitment and anything that should feel fun, loud and instantly readable on a phone.

- **Palette:** ink #141414 · paper #F3EEDB · white #FBF8EE · blue #2F5CC8 · yellow #F7D52C · red #D8232A · deep red #A8161C · navy #1E3A8A (bridge only).
- **Type:** Archivo Black caps (balloon lettering 112–210 px; titles with outline + stepped block extrusion) · Archivo 800 caps in yellow/white narration boxes (28–46 px).
- **Ben-Day tiles (createPattern, screen-aligned, never swim):** blue on white pitch 24 r 5.6 · red on yellow pitch 28 r 4.6 · dark red on red pitch 20 r 6 · light blue on blue pitch 22 r 7 · halftone "dot sun" cached once.
- **Motion tokens:** each lyric line is a page cut to a new panel layout (6 layouts, seeded) at the balloon's entrance (0.3 s before the first word);
  balloons pop from their tail (outBack 0.24 s) and shrink back into it on exit (inExpo 0.15 s); words pop 1.3× → 1× (outBack 0.16 s) on their timestamp; unsung words wait as 12% ghosts.
  Chorus and outro use jagged shout balloons whose spikes re-cut on every downbeat; speed lines kick inward and the dot sun swells 6% on downbeats; the call section uses red/yellow target rings that pulse on beats.
  Bursts: white outer + yellow inner star, 12 action lines, stepped hash jitter ±6 px at 15 fps (active burst only; text inside stays still).
- **Facts:** single facts = a giant burst with outlined red lettering + narration boxes; the rapid-fire cue = a four-panel grid (3 × 2 for five or six items) where each panel lights up and bursts on its item’s time.
- **Accent rule:** red letters inside a balloon = hero word. Text is always black on white, black on yellow, or white on blue/red with a black outline.
- **Texture:** print specks and 4% grain only; no gradients, no glow.
- **Banned:** figures or faces, reproductions of specific Lichtenstein/Warhol works, sound-effect words not in the timeline, text outside balloons/boxes on busy dots.
- **Sources:** recipe `风格配方/13_pop.md` from huashu-art-motion by alchaincyf (github.com/alchaincyf/huashu-art-motion, MIT, © 2026 alchaincyf), local copy at
  `skills/mg-huashu-art-motion/references/风格配方/13_pop.md`; review loop after its `08-风格作者规范.md` and `16-风格演示95分协议.md`. Translated and re-implemented for typographic cues; no recipe code was run.
