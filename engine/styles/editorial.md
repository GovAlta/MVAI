# editorial — warm-dark editorial ("Claude-like")

**Pitch:** a quiet, expensive magazine spread that sings. Big Instrument Serif on warm near-black, italics carry the emphasis, one coral word to remember.

**Use it for:** leadership invitations, premium announcements, thoughtful explainers, anything that should feel considered rather than loud.

## Palette
- Ground `#141413` (vignette tinted `rgb(6,6,5)`), cream text `#F0EEE6`
- Cream tints: dim 68% (labels, meta), mute 42%, ghost 15% (unsung words), rule 28%, faint 10% (hairlines)
- Accent coral `#D97757`, one meaning only: **the word to remember**: chorus hero words, the title emphasis word, the deadline (date facts + CTA date with its asterisk spark)

## Type
- Display: Instrument Serif 400, upright and *italic*. Lyrics 118–230 px (verse), 130–300 px (chorus/outro); fact numerals 140–330 px; CTA 110–210 px
- Labels: Inter 300/400/500 (kicker 26 px, tracking 0.2 em, uppercase; caption 36 px; subs 34–36 px)
- Meta: JetBrains Mono 500, 22–28 px, tracking 0.1–0.14 em (section and line counter "CHORUS 03 / 07")
- Emphasis: words matching the emphasis list go italic; with no match, the last word of the line goes italic. Hero cues turn HERO words coral

## Motion tokens
- Word reveal: masked rise of 1.0 em + 0.03 rad tilt, outExpo over 0.34 s, starting 90 ms before the sung word. The ghost underneath fades out over 0.12 s
- Chorus words: also settle from 1.05× with `snappy` spring
- Line change: hard cut when lines run back to back; otherwise hold the sung line (max 2.5 s), then exit inExpo 0.26 s, up 34 px
- Titles/facts: per-word or per-letter masked rise (stagger 0.09 s words, 0.035 s letters, `ui` spring); exits inExpo in 0.3 s (about half the entrance)
- Hairline rules draw with inOutQuart 0.6–0.8 s; facts: previous item drops out in 0.12 s, then the next rises in 0.4 s
- CTA asterisk: 8 rays draw on, then linear rotation 0.25 rad/s (the only continuous move)

## Textures
- Drifting dot grid (cached tile pattern, linear drift 0–14 px/s); grain 0.10 overlay, reseeded on twos; vignette 0.55
- Grid recipe changes by section: verse 44 px dots drift up-left; pre 36 px rising + page rules; chorus 44 px drifting right; call 28 px dense; bridge 64 px crosses drifting down; outro 36 px; fact cards use crosses + page rules; facts use 32 px
- Ring of light: on chorus/outro downbeats (every beat in call and facts, every 4th downbeat on the CTA), a soft elliptical ring brightens the dots it passes (900 px/s, decays in about 1.5 s)

## Signature moves
- Ghost line: the whole lyric line waits at 15% cream, and each word rises into full cream as it is sung
- Verse lines alternate left (upper) and right-aligned (lower); bridge flips the order; chorus is left, bigger, centred vertically, with a hairline under the block that redraws on every downbeat
- Large serif numerals over a full-width hairline, italic serif label below, mono note
- Facts: one big numeral at a time over a segmented hairline (one segment per item) that fills in cream
- CTA: coral asterisk + italic coral date under a full-width rule

## Banned
- A second accent, coral used for decoration, gradients, glow, bounce/elastic, typewriter text, centred title on a gradient, corner labels, frame borders, everything fading in, text moving while it is read

## Layout rules
- 120 px left/right margin (96 px safe); lyric block bottom ≤ H−250 so the caption lane (bottom ~180 px) stays clear; the CTA sub breaks only at " · "

## Sources
- whaleyxbt/claude-motion (EffortVideo house look: #141413, cream, coral #D97757, Instrument Serif + Inter + JetBrains Mono, grain, vignette, drifting dot grid, masked line rise, asterisk spark): https://github.com/whaleyxbt/claude-motion
- haidrrrry/claude-remotion-skill ("Claude-like" warm editorial theme, easings, exits ≈ half the entrance): https://github.com/haidrrrry/claude-remotion-skill
