# velvet — "Velvet Standard" (after Massimo Vignelli)

**Pitch:** luxury takes its time. The style uses black space, symmetry, thin uppercase serif at 0.15em and hairlines that draw. Gold appears only where something matters.

**Use it for:** keynotes, executive announcements, premium invitations, and anything that should feel timeless and calm.

## Palette
| Role | Hex |
|---|---|
| Ground | black `#0B0B0C` (with a 3.5% ivory lift at the centre) |
| Type | ivory `#F2EDE3` |
| Accent (one meaning: the hero word, numbers, the date) | gold `#C9A84C`; deep gold `#8C6D1F` on ivory |
| Bridge field | ivory `#F2EDE3` with black type |

## Type
- Display: **Cormorant Garamond**, uppercase, 0.15em tracking. Titles use 300, lyrics 500 (140 px verse, up to 184 px chorus). Labels and sub-lines use italic 400.
- Numbers: **Inter** 200/300, because Cormorant has old-style figures and canvas cannot turn on `lnum`.
- Labels: **Inter** 300, uppercase, 0.2–0.3em tracking, 24–30 px.

## Motion tokens
- Ease: `inOutSine` everywhere. Entrances take 1.2 s (titles, rules, rings). Word entrances run 0.42 s, from `w.s − 0.08` to `w.s + 0.34`, so they stay in sync.
- Settle: the word fades in while its tracking closes from 0.24em to 0.15em. The word is centred, so it never drifts.
- Exits: 0.3–0.5 s sine, about 60% of the entrance time. Holds are long, and facts hold for the full cue.
- Hairlines draw outward from the centre, 1 px. The top rule is the block width + 120 px, and the bottom rule is 60% of that.

## Section evolution
- Verse: centred lines between two hairlines.
- Pre-chorus: a gold vertical axis rises above and below the type.
- Chorus: a gold hairline ring, drawn over 1.2 s as top and bottom arcs only (it never crosses the type). Its opacity lifts on downbeats, and a gold point steps round it on each beat.
- Bridge: the ivory field opens from the centre line in 0.3 s and the type inverts. It closes in 0.35 s before chorus 2.
- Outro: a gold horizon rule that lifts on downbeats.
- Sections come from the timeline (lyric cues tagged chorus / pre / outro / bridge). Gold goes to the one title or end-card line that holds the most of the video's key terms; in lyrics, to its hero words (`M.hero`).
- Between cues and before the first one, the stage rests on the video's name between two hairlines, so frame 0 is always composed. Long titles and end cards wrap to more lines (not below 84 px); short cues play their entrances faster.

## Textures
Grain 0.04 and vignette 0.25. There are no shadows, glows or gradients beyond the barely visible centre lift.

## Signature moves
Hairline rules that draw. Tracking that settles. Symmetric centred blocks. The ivory inversion at the bridge. Gold on only one thing at a time.

## Banned
Bounces, overshoot, slams, shakes, more than one accent, off-centre layouts, heavy weights, decorative frames or corner labels.

## Credits
After the "Velvet Standard" preset in heygen-com/hyperframes (`skills/hyperframes-creative/references/visual-styles.md`, https://github.com/heygen-com/hyperframes) and nateherkai/hyperframes-student-kit (https://github.com/nateherkai/hyperframes-student-kit).
