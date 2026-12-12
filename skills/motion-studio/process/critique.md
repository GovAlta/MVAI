# Critique pass (paste as the review task; be a harsh motion director, not a proud author)

Evidence first (never watch the full export ten times):
- `node engine/stills.mjs films/<s>/index.html --t <one time per cue + hero beats> --cols 6 --w 400 --out out/review/<s>.png`
- motion strip: `--t 61.2,61.25,61.3,61.35,61.4,61.45,61.5,61.55` around a hit
- after the render: `engine/review.sh out/films/<s>.mp4 audio/beats.json` → `.contact.png` (2 fps), `.beats.png` (downbeats), `.phone.png` (360 px)

Open the PNGs. Judge only the pixels and ignore what you meant to make.
Score 1–10: **hook in first 2 s · readability at phone size · composition · variety (new thing every 2–4 s; sections differ) ·
motion quality (springs, no dead frames, no sliding) · sync (words on time, hits on beats) · brand/truth accuracy**.

List the 3 worst defects, each with timestamp, evidence and a local fix. Hunt specifically for:
text overlapping or clipped at the frame edge · ghost/duplicate text during swaps · fallback (serif/Times) fonts, meaning a face
was not preloaded · elements sliding linearly · blocks or decoration covering words · corner labels/frame borders · centred-on-
gradient shots · blurry scaled text · a dead beat with nothing happening · the same layout for minutes · a stutter at a seam.

Fix them, re-render only the affected seconds, show the new sheet and new scores. Stop at ≥ 8 everywhere, then do the full render.
Every note that recurs becomes a line in the render contract or the style's banned list.
