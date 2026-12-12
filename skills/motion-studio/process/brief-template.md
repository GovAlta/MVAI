# Director's brief (fill every line before any code)

```
FILM       one sentence the viewer keeps · what they should feel/do at the end
AUDIENCE   who, where they watch (email, Teams, town hall screen, phone), sound on or off
OUTPUT     engine (motion-studio canvas | Remotion | HyperFrames) · W×H · formats (16:9 / 1:1 / 9:16)
TIME       seconds × fps = frames · loop? · audio: track | voice-over | synthesize (120 BPM default)
FACTS      → content/facts.md (the only claims allowed on screen) · CTA + deadline
ASSETS     approved logos, screenshots, photos, brand type and colours (never redraw a logo from memory)
LOOK       style(s) from styles/INDEX.md, or a reference frame/clip → docs/style_guide.md (grammar, not content)
           palette hex · one accent and what it means · display + UI (+ mono) faces · texture
MOTION     eases (cubic-bezier) · springs (ζ, Hz) · durations in frames · stagger · camera language
SHOTS      beat sheet on the measured grid: frame range · what the viewer knows · one hero move · handoff
           00–02 s HOOK · PROBLEM · REVEAL · PROOF · CLOSE/CTA; something new every 2–4 s
BANNED     doctrine/rules.md §4 + anything specific to this brand
GATES      1 assets+facts OK · 2 style guide + shot list OK · 3 stills critiqued · 4 low-res animatic ·
           5 full pass + polish · 6 formats, poster, contact sheet, README
DELIVER    out/films/*.mp4 · poster.png · contact.png · note: guessed text, known defects, next improvements
```

Overnight or multi-agent runs: write `docs/ANIMATION_GUIDE.md` (the shared style contract) before you fan out.
Then give one subagent one style or one chapter. Each subagent runs the critique loop on its own output.
