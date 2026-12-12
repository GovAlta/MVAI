# Prompt library

These are prompts that worked during the Opus 5.5 motion wave, with notes on why each one works and when to use it.
Use them to test a setup or to set a creative bar. For real work, wrap them in a brief (`brief-template.md`).

## 1. The showreel one-liner (tests the engine, not the idea)
> make a dynamic 15-second motion graphics video that shows what an incredible motion designer you are, like it's your showreel for a résumé. go all out.

Sources: kirill sh (the original, 1.8M views), @stephanlivera on Max effort (x.com/stephanlivera/status/2103315922098470926),
@ajith_io ("That's it..", x.com/ajith_io/status/2103449416325890146).
- **Why it works:** "showreel" names a genre with known rules (fast cuts, a new technique per shot). The model is the subject, so nothing can be wrong. 15 s fits 6–8 shots. "Go all out" raises the effort.
- **Weakness:** brief contagion. Everyone's reel rhymes with everyone else's. Run it once to check the rig, then move on.

## 2. Showreel energy about a real subject
> Research <PRODUCT>. Make a dynamic 40-second motion graphics video on <PRODUCT> that shows what an incredible motion designer you are, like it's your showreel. Go all out.

## 3. Reference-driven (borrow a visual grammar)
> Take reference from the given video (download it) and use the same visual style. Research <PRODUCT>. Make a dynamic 30-second motion graphics video on <PRODUCT> that shows what an incredible motion designer you are, like it's your showreel. Go all out. It should be cool as f*ck.

In motion-studio, make this explicit. Extract a frame every 0.5 s with ffmpeg, write `docs/style_guide.md` (palette hex, type, shot lengths, transitions, camera, grain), and take the grammar, never the content.

## 4. Variants that shipped (from the @0xMovez course)
- **Sound bar:** "…60-second showreel… S-tier sound design, no generic synth pads. Compose an original piano score and sync every cut to it."
- **Anti-slop guardrail:** "…Avoid frames and text in the corners, the usual giveaways of AI-made video."
- **Story instead of techniques:** "use your showreel energy, but tell a story: the history of <TOPIC> from <START> to today, surprise me with the storyboard. 45 seconds, vertical 9:16."
- **Agency persona:** "make a 30-second showreel as if you were a niche branding studio for <AUDIENCE>. Create every graphic from scratch. One accent color. Every shot is a different technique."

## 5. Product launch (3 extra lines that do the work; Tony Dinh pattern)
> Make a dynamic 20-second motion graphics video for <PRODUCT> (<URL>)… Use actual product screenshots, logo, assets. Must have music.

For government work, add: *"Never redraw any logo or interface from memory; use only the files in ./assets and the facts in facts.md."*

## 6. Named-style libraries (installed as skills)
- `/mg-lemo-opuscar`: 43+ film styles with narration and music.
  > Use lemo-opuscar's Dark Tech Keynote style. Read this project's README first, then make a 45-second launch film for it with English narration.

  A film takes 30–60 minutes. The first run downloads over 1 GB (Node 20+, ffmpeg, Python 3.11–3.13).
  Plugin route: `claude plugin marketplace add lemomo-ai/lemo-opuscar && claude plugin install lemo-opuscar@lemolab`.
- `/mg-huashu-art-motion`: 35+ art-history styles drawn in code, with a delivery gate that rejects near-static films. Its docs are in Chinese.
  > Use huashu-art-motion's Van Gogh style to make a 20-second animation of <SUBJECT>.
- `/motion-studio`: 28 native styles that render any song timeline, with beat and word sync.
  > /motion-studio lyric video for ./song.mp3 in the artdeco and swiss styles

## 7. The directed prompt (when quality matters)
Fill every line of `GOAL · OUTPUT · TIME · LOOK · MOTION · SHOTS · BANNED · QA` (see `doctrine/rules.md` §2). Every adjective you
replace with a number is a decision taken back from the model's defaults. The @flxrnc lab's vague-vs-directed test shows the gap:
27 words gave neon, bloom and particles, while 448 words of direction gave a studio product film.
