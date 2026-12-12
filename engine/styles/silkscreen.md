# Silkscreen Poster
A screen-printed travel poster of Alberta, printed on camera: flat opaque inks, stepped-band skies, Rockies, foothills and prairie planes, and every word pulled through the screen by a squeegee on its beat.
Use for: invitations, recruitment, events and any place-based message that should feel warm, proud and handmade instead of corporate.

- **Palette (≤ 6 inks + paper, one per section, order sky1 · sky2 · far · mid · near · sun):** paper #F2E8D2.
  dawn F6CD98 EE9A73 9A7FA8 3E7079 1E3B3F FFD15C (intro, CTA) · noon E6EFE2 86BCD0 D6B25E 7C9A4A 1D4331 F7D44C (verse 1, prairie) ·
  golden F7D787 E9A94F A57C68 5E7A45 2B3A28 FFE9A6 (pre) · dusk F4B461 D8613F 7C3E5F 43325A 1B1B2F FFD580 (chorus 1) ·
  harvest F8E3A8 E8A04A D9A441 9C5B2E 2A2420 FFDF6E (call, facts) · winter EEF1F4 B8C9D9 8B9BB0 4A5D78 1F2A3C F2B134 (verse 2) ·
  night 1E2944 2C3C5E 44587E 2A3756 0F1527 F3D37A (bridge) · ember F8CDB4 E0705A B5486A 5A2E52 24162E FFD98A (chorus 2) ·
  sunrise FBE1B0 F29B6B C47C8E 3F6A7A 1B3340 FFD36E (outro).
  The **sun ink is the one accent**: sun/moon, the stamped route, hero words, key numbers. Text inks are picked by WCAG contrast
  against the ink underneath (near vs paper; the accent only when ≥ 4.5:1).
- **Type:** Bebas Neue, all caps, tracking +0.02 em (lyrics 116–250 px, fact values 140–268 px, headers 112–150 px) ·
  Oswald 500/600 for tracked labels (0.16–0.3 em, 26–30 px) · Archivo Narrow 600 for printed strips (34–36 px).
- **Scenes (Path2D planes, built once):** A Rockies (jagged far ridge with paper snow caps and sky1-lit facets, front range,
  striped prairie, near ground, pine clusters) · B prairie (big stepped sky, flat cumulus, low far ridge, radiating field
  wedges, road with stamped accent dashes, shelterbelt, fence) · C mountain lake (ridge, mirrored reflection, glint bars, shore pines).
  No real landmarks, parks or logos.
- **Motion tokens:** everything is linear (a squeegee does not ease). Word pull 0.11 s starting 60 ms before the sung time;
  line exit = a blade re-pulls the sky over the line in 0.10–0.20 s; title rows 0.32 s, 0.4 s apart; info band pull 0.30 s,
  exit 0.22 s; caption strip pull 0.32 s, exit 0.18 s. Section re-ink: a −12° squeegee crosses the frame from T−0.30 to T+0.06 s.
  Re-ink times come from the timeline: each lyric section change, a lyric stretch ≥ 8 s, the cue after a chorus, and the
  cta (films with little section structure also re-ink on title/fact cards). Chorus → dusk/ember, bridge → night,
  outro → sunrise, cta → dawn, others cycle noon · golden · harvest · winter · harvest. Hero banners: M.hero words, ≤ 3 a line.
- **Registration:** every layer sits 1–3 px off-register over a paper sliver. Intro layers hang loose (10 px) and clamp
  into register on the first downbeat (4.39 s on the tuning song). Chorus: layers slip up to 11 px over the 0.36 s before every downbeat
  and snap on it (thickness shadow 28 % near ink while loose). Outro every 2nd downbeat (7 px), verses every 4th (4 px).
- **Signature moves:** two-colour text (key ink + an off-register underprint); hero words printed in the accent into a dark
  banner; chorus sunburst rays that step a half-ray on each downbeat; sun rings added on downbeats; road dashes stamped
  one per beat; stars printed in batches per beat (bridge); glints re-picked per beat; falling paper snow (verse 2);
  facts: label printed into the sky as a header, the value printed in the dark info band at the foot; rapid facts print
  a stat row left to right on their beats; the end card prints the sub as a stat row, one item per 0.4 s.
- **Texture:** cached paper mottle + fibres (multiply), paper-coloured pinholes and drag streaks (70 %), 3.5 % grain.
  Ink rims: dark sliver bottom-right, light sliver top-left.
- **Banned:** gradients (skies are stepped bands), fades of any kind, halftone, outlines/line work, blur, more than 6 inks
  per section, glow, real place names or park branding.
- **Sources:** grammar ported from Lemo-Opuscar "Silkscreen Travel Poster" (MIT, © 2026 LemoLab, github.com/lemomo-ai/lemo-opuscar),
  community/lemo-opuscar/styles/silkscreen-poster/STYLE.md (palette roles, banding,
  registration, pull and re-ink grammar; dawn/golden/dusk/winter values adapted from its examples). Code is original.
