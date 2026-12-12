# glass — Apple-keynote launch look

**Pitch:** a bright keynote stage. Soft system-colour fields drift across a #F5F5F7 ground, and frosted
glass squircles carry heavy, tight type. The lyric card grows word by word as each word is sung.

**Use it for:** product launches, program announcements, polished "premium tech" invitations,
anything that should feel calm, expensive and optimistic, not loud.

## Palette
- Ground `#F5F5F7`, ink `#1D1D1F`, secondary ink `#6E6E73`, glass tint `rgba(255,255,255,.46–.66)`.
- Field colours (Apple system, light): blue `#0A84FF`, green `#30D158`, orange `#FF9F0A`,
  yellow `#FFD60A`, pink `#FF375F`, teal `#64D2FF`.
- Text accents (AA on glass): blue `#0062CC`, green `#1E7A35`, orange `#B83A00`, teal `#00668A`.
  Date button `#0071E3` with white type.
- Scene palettes (3 fields + 1 text accent): title orange/yellow/pink · verse yellow/orange/teal ·
  pre pink/orange/yellow · chorus blue/green/teal (full strength) · call orange/pink · fact teal/green ·
  facts green/yellow/teal · bridge green/teal/yellow · outro orange/blue · cta blue/teal/orange.

## Type
- Display: Inter 800, tracking −0.04em (lyric 120–150 px verse, 184–250 px chorus; titles 120–220 px;
  facts 120–300 px; CTA 120–170 px). Real word gap 0.24em (tight tracking eats Inter's space).
- UI: Inter 700/600 — pills 30 px, captions 34 px, subs 34–38 px, CTA sub 30 px.

## Motion tokens
- Width and height on separate springs: width ζ 0.80 / 2.4 Hz (lyric 0.82 / 3.2 Hz) leads; height
  ζ 0.86 / 2.0 Hz follows 80 ms later. Card position between lines ζ 0.9 / 1.8 Hz.
- Words: snappy spring rise of 0.22 em, blur 10 → 0 px, lead the sung time by 60 ms; the card width
  key leads by 130 ms so the growing edge wipes each word in.
- Titles: per-glyph masked rise (`M.letters`), 18–30 ms stagger.
- Fields: each moves to a seeded spot on every downbeat (ζ 0.9 / 0.9 Hz); chorus fields breathe
  +6% radius on each beat and travel 1.8× farther. Chorus card edge brightens on each beat.
- Scene change: old fields clear to bare ground over 0.25 s on the cut, new ones bloom over 0.7 s
  (hues never mix, so no muddy or purple in-betweens).
- Exits: inExpo 0.22–0.24 s, card scales to 85% while fading (≈ 60% of the entrance).

## Textures
- Frost: a 1/10-scale copy of the field layer, blurred 2.5 px (≈ 25 px at full size), drawn under each
  panel and whitened. 1 px bright inner edge (white .95) + 1 px outer hairline (black .07), soft
  drop shadow (60 px, 8%). No grain, no vignette.

## Signature moves
1. **The growing card:** the lyric squircle starts as a pill and its width springs to each sung word.
2. **Card stepping:** verse cards step left / right / centre line by line; chorus cards sit centred.
3. **Tile morph (facts):** a row of glass tiles; the active one widens to 42% of the row and grows
   taller while the others shrink to compact chips.
4. **Date button:** solid blue squircle opens width-then-height and pulses 1.5% on downbeats.

## Banned
Purple-to-blue gradients, neon, glow, lens flares, particles, grain, dark mode, gradient text,
more than two accents in a scene, bouncy overshoot, centred-title-on-gradient with nothing moving.

## Sources
- AbubakrChan/product-launch-motion (springs, width/height edge split, glass rim):
  https://github.com/AbubakrChan/product-launch-motion
- Barty-Bart/motion-graphics (one-shape morph, blur content swap):
  https://github.com/Barty-Bart/motion-graphics
- howseen-ai/claude-motion-design (light-ground keynote look): https://github.com/howseen-ai/claude-motion-design
