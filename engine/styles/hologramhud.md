# hologramhud — "Spec Scan Hologram"

**Pitch:** a sci-fi spec walkthrough. One object of light stands as a cyan line wireframe above a turning projector pad on a near-black stage. A scan plane grows it, target boxes lock onto its parts on the beat, and every word and number rolls from scrambled glyphs into its true value on its own dark HUD plate.

**Use it for:** launches, programme specs, cohort facts, trade-show loops. Use it for any film that lists hard numbers and should feel computed, exact and technical.

## Palette
| Role | Hex |
|---|---|
| Stage (near-black, hue-tinted) / radial lift | `#02080B` / `#071B22`. Plates are `rgba(1,8,12,0.82)` with a 1 px `#70E2FF` border at 28% and corner ticks |
| Hue: lines, HUD, fills (alpha levels 95 / 68 / 44 / 24% by depth fog) | ice cyan `#70E2FF`, deep `#2FB8DA` |
| Heat (scan front, pinged part, active sung word, one-frame flashes) | near-white `#E2F4F8` |
| **Accent (one meaning: a value that has locked true)** | amber `#FFA53D`. Used only for fact values, rapid-fire values, docked chips and the CTA date at the frame they lock |

## Signature
1. **Must-have:** the subject is a line wireframe made of light (additive 1.4–1.8 px strokes in four depth-fog alpha levels, plus two low-res glow passes), standing over a perspective projector pad (bright ring, dashed ring, ticks, faint rays) that turns slowly. A scan plane (a hot ellipse) grows each new model from the pad up and erases it from the top down. There are no cuts.
2. **Must-have:** target boxes lock onto parts. Each box starts oversized at 1.9× and rotated 45°, snaps to fit in 0.2 s (cubic ease-out) and flashes white on a downbeat. The locked part goes hot (near-white). For facts, the shells explode along their own assembly axis, the core stays in place and glows, and a leader (anchor ring, then a diagonal, then a horizontal) runs to the card.
3. **Must-have:** rolling glyphs. Values and words scramble every frame in fixed monospaced cells, and characters lock right to left. A value turns amber on the frame it locks, with a one-frame white flash. Amber means "locked true" and is used for nothing else. Finished values dock as chips in a side rail.
4. **Bonus:** three depth layers. A slow-parallax dot grid (polar rings in the chorus, a plan grid in the bridge) sits behind; the subject with its pad and floor sits in the middle; foreground HUD furniture (corner brackets, rulers that parallax faster, live section, timecode and camera telemetry) sits in front. The globe ignites once into a solid hologram (screen-space Fresnel rim × scrolling interlace) with a beam and dust, on the end card.
5. **Forbidden:** text on the wireframe (every text block has its own dark plate with corner ticks), rendered or solid objects outside that single ignition, amber on anything that is not a locked value, more than one cold hue, fades or hard cuts inside the scene, lens flares, particle bursts.

**Composition rule:** the subject sits on one side at least a third of the frame tall, and the text plates sit on the other side (cards on one side, the chip rail on the other, subtitles bottom centre). The camera eases the subject across when the side flips, so text never covers the wireframe.

## Type (substitutions)
We do not have Rajdhani or Share Tech Mono, so we use these instead:
- **Oswald** 200/300 caps with wide tracking (0.06–0.16 em) in place of Rajdhani Light. Used for titles and big values: 96–230 px (long titles step down to 60 px over up to four rows). Values are drawn in fixed per-character cells, so rolling never jitters.
- **Oswald** 400/500 caps in place of Rajdhani Medium/SemiBold. Used for lyrics (110–150 px; long lines or words step down, never below 64 px), labels (38–44 px) and the subtitle plate (38 px).
- **JetBrains Mono** 400/500 in place of Share Tech Mono. Used for micro data: kickers, section mode, timecode, AZ (yaw) and EL (pitch) telemetry, notes (24–28 px).

## Motion tokens
- Everything settles on ones at 30 fps. Only the glyph scramble changes every frame.
- Words roll in over 0.12 s from 70 ms before `w.s`, so every word is locked within 0.05 s of its timestamp. Scrambling characters are drawn as JetBrains Mono symbols (no letters) inside dim tinted cells, so a half-rolled word never reads as a typo. Unsung words wait in a mid teal (`#4A9DB3`, above 4.5:1 on the plate). Sung words are cyan, and the active word is near-white with a short underline bar. Hero words get their own small target lock. A finished line wipes out upward; it never re-scrambles.
- The subject is fitted at load: pad and model shrink and slide until they stay inside the free side of the frame, the 96 px margin and clear of the corner telemetry. The call line keeps the chorus globe and side, so a model is always built under it.
- Plates open from their edge in 0.28 s (outExpo) and collapse in 0.18 s (inExpo).
- The camera is an orbit camera (yaw, pitch, scale, screen position). Each value is a `M.track` spring keyed 0.35 s before each cue, so the camera starts before the lock. Chorus lines whip the yaw by 0.85 rad, with 3 sub-frame motion blur only while the whip is fast. The HUD stays sharp.
- Facts: the lock lands at t0 + 0.1. The explode opens on the `panel` spring and closes in 0.25 s. The value locks on the first downbeat after t0 + 0.9.
- One three-frame slice glitch at the first chorus downbeat, the biggest change.

## Section evolution
- Title: a geodesic globe scans in at high 3/4. The name rolls in like a value.
- Verse: a stacked transmitter tower. The camera holds a 3/4 view and drifts, and each line locks a new tier.
- Pre-chorus: a dial (knob, scale ring, grip ribs) clicks one notch per beat. A sweep band crosses the grid on each downbeat.
- Chorus: the globe with an orbit ring, on polar rings that pulse on downbeats. A light wave climbs the model on each downbeat, and the lines whip the camera. The text is bigger.
- Call: the chorus globe holds on the same side. Bridge: a gyroscope of three nested rings. The bridge goes to a near top-down plan view over a square plan grid.
- Facts: a top-down parts inventory. Each item rolls on the card and docks into the chip rail.
- Outro: the dial at eye level. The grid powers down.
- CTA: the globe ignites into the solid hologram with a beam, and the date locks in amber.

## Performance
Dot grid, plan grid, polar rings, vignette and interlace tiles are cached at load. The wireframe is drawn once per frame into an offscreen layer. The glow comes from two downsampled copies (1/4 and 1/8) added back with `lighter`. There are no per-pixel loops.

Source: Lemo-Opuscar "Sci-fi Hologram HUD" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/hologram-hud
