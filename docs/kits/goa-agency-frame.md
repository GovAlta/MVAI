# goa-agency: the Agency 2026 explainer family

`goa-agency` is the video family for **Agency 2026** (Dec. 7–9, 2026, Edmonton and Calgary), the Government of Alberta public-service
showcase hosted by the **Ministry of Technology and Innovation**. It takes its look from the event invite: a white circuit board, rainbow
traces that run in from the edges (purple and blue on the left, lilac, pink and orange on the top, yellow and green on the right), ring
solder pads, a pink microchip, deep-navy Inter type and a maroon date line. Every explainer made with it shares that look, so a showcase
of many short videos reads as one family.

Files: `engine/kits/goa-agency.js` (runtime, chrome, transitions and the frame scenes below), `goa-agency-story.js`, `goa-agency-data.js`,
`goa-agency-time.js`, `goa-agency-structure.js` (the scene families), schema `app/schemas/kits/goa-agency.schema.json` (built from the
`goa-agency.<part>.json` fragments by `python3 scripts/make_agency_schema.py`), example `examples/kits/goa-agency/agency.json`.

## Rules for every goa-agency scene

- **Spec**: `{"kit": "goa-agency", "theme": "agency-light" | "agency-dark", "kit_options": {...}, "scenes": [...]}`.
- **kit_options** (all optional): `event` ("Agency"), `year` ("2026"), `date` ("Dec. 7–9, 2026"), `place` ("Edmonton · Calgary"),
  `host` ("Ministry of Technology and Innovation"), `host_label` ("Hosted by"), `series` (e.g. "Explainer 03", in the chrome and on title
  cards), `transition` (the default scene transition), `logo`, `rail`.
- **Fields every scene takes**: `narration` (or `duration` for a silent scene), `hold`, `label` (a small silkscreen tag top-left, like a PCB
  reference designator: "U3 · Data"), `ground` (`board` white, `paper` soft grey, `night` and `navy` dark, `spectrum` a full-bleed gradient
  in the accent), `accent` (`purple` `blue` `lilac` `pink` `rose` `coral` `orange` `yellow` `green` `cyan` `maroon` `navy`; by default each
  scene takes its place along the spectrum, so a film travels through the invite's rainbow), `transition` (`sweep` `rise` `iris` `cut`),
  `traces` (true or false: edge traces on this scene), `banner: false`, `highlight` (headline words in the accent), `chapter`, `logo: false`, `rail: false`, `chrome: false`.
- **Themes**: `agency-light` is the invite (white board). `agency-dark` renders the same script on a night-navy board with glowing traces
  (board becomes night, paper becomes navy; spectrum stays).
- **Transitions** (0.45 s): `sweep` (default) sends a band of nine spectrum traces racing across the frame on a slant; the new scene is
  revealed behind it. `rise` does the same upward, `iris` opens a chip-shaped window from the centre, `cut` cuts.
- **Where the circuit art goes**: covers, end cards and transitions only. The splash, title cards and the end card carry the edge
  traces, and every scene change is a sweep of traces. Content screens are a clean board: their only traces are the ones inside a
  diagram (connectors, buses, pads, signals). `traces: true` adds edge traces to a scene, `traces: false` removes them from a cover.
- **Restraint**: the look is editorial and professional. The pinned microchip appears once, on the splash, as on the invite;
  everywhere else nodes, markers and avatars are flat rounded tiles with a label or icon. No decorative bursts or cartoon devices;
  motion is quick and settles without bounce. Text is never animated in size (no zooms, pops or drifting camera): a scale that
  changes every frame makes type shimmer. Elements move and fade; they are always drawn at their final size. Pick plain, specific icons (`calendar-check`, `file-check`, `route`), not clichés.
- **Plain, specific words**: headlines say what happens ("From themes to recommendations"), not a contrast with something that does not
  happen. Avoid "not X, but Y" and "X, not Y" headlines, stock phrases and jargon ("an opening charge"); name the real thing.
- **Three zones, the same in every video**:
  1. **Top banner**: the Agency wordmark top-left ("Agency" navy, "2026" maroon, a thin spectrum rule), the Alberta logo top-right, the
     scene `label` beside the wordmark. On the splash and end card the top row carries "Hosted by" + the host and the logo.
  2. **Content**: between the banner and the bottom bar. Scene types are designed for y 130..1000 and drawn at 94.5 % so they end
     above the bar; nothing is ever drawn under the captions.
  3. **Bottom bar** (navy, y 962..1080): the captions, one line at a time, built from the narration's timed transcription (ElevenLabs
     alignment or the Google voice's heard-back word timings). The word being said is highlighted in yellow as it is said. Lines
     break at sentences and natural pauses. The classification pill sits at the right (default `Unclassified`; set
     `"classification"` in the spec, for example through the MCP). The bar's top edge is the progress line, lit in the spectrum.
  `"captions": false` keeps the bar without captions; `"marking": false` hides the pill; `kit_options.banner: false`, a scene's
  `banner: false` or `chrome: false` hide the banner.
- **Cues**: exact phrases from that scene's narration (`"word#2"` = its second occurrence) or seconds from the scene start. Elements enter in
  0.3–0.5 s on their cue; elements without cues spread evenly across the narration.
- **Icons**: any field named `icon` takes a Lucide icon name (`"shield-check"`, `"bot"`, `"map-pin"`); the kit tints it to the scene colours.
- **Content**: draw only what the spec gives; use fictional or synthetic data for illustrations and label it as such.

## splash

The sizzle opener. Bold traces grow in from every edge toward the title, the pink microchip lands and wires itself to the title, the event
name punches in letter by letter, the year rolls in with a spark, then the date (maroon), the place, the host line ("Hosted by" + the
ministry) bottom-left and the Alberta logo bottom-right. Signals keep pulsing along the rails. Every field defaults to `kit_options`, so
`{"type": "splash", "duration": 6}` is enough.

| Field | Type | Meaning |
|---|---|---|
| title | string ≤ 24 | Event name (default `kit_options.event`) |
| year | string ≤ 8 | Rolls in under the name |
| date | string ≤ 40 | Maroon line |
| place | string ≤ 48 | Navy line |
| host, host_label | strings | "Hosted by" + host, bottom-left |
| tagline | string ≤ 90 | Bottom-left when there is no host |

## title

An episode title card: a mono kicker (default `kit_options.series`), the headline whose words rise as they are spoken, a bus of traces that
becomes the underline, a subtitle and a microchip carrying an optional icon.

| Field | Type | Meaning | Cue |
|---|---|---|---|
| kicker | string ≤ 48 | Mono line above | |
| headline | string ≤ 90 | Up to 3 lines | `headlineCue` |
| subtitle | string ≤ 160 | Up to 3 lines | after the headline |
| icon | Lucide name | On the chip | |
| chip | boolean | false hides the chip | |

## chapter

A section break on night: a huge number draws as an outline, then fills with the spectrum while a bus of traces runs to the title.
Fields: `number` ("01", default the scene position), `title` (≤ 60), `subtitle` (≤ 120).

## punch

A beat-cut title card for sizzles. One to four short lines slam in from alternating sides, each landing on the next beat of the music
bed (every 0.42 s when there is no music), over a block of colour that wipes in behind it; a band of spectrum strokes races across on
every bar. Nothing scales. Use it silent between sections ("Day 3.", "Full speed", "ahead.") with a `duration` of 2-3.5 s and
`"transition": "cut"`, so the film cuts on the beat. Grounds: `night` (default), `navy`, `spectrum`, `board`.

| Field | Type | Meaning |
|---|---|---|
| lines | 1-4 strings ≤ 24 | The words, one line each |
| kicker | string ≤ 40 | Mono line above ("December 9 · Platform Calgary") |
| align | `left` or `centre` | Default left |

```json
{ "type": "punch", "lines": ["Day 3.", "Full speed", "ahead."], "kicker": "December 9 · Platform Calgary", "ground": "spectrum", "accent": "orange", "duration": 3, "transition": "cut" }
```

**Sizzle recipe**: splash (music only) → punch → title → content screens with short narration → a punch at each section → … → a closing
punch → end. Put a music bed under it (`"music": {"asset": "track.mp3", "volume_db": -13}`); the punch cards and the chrome pulse on its beats.
A complete example is `examples/kits/goa-agency/three-days.json`.

## statement

One big idea. The headline's words rise as the voice says them, `highlight` words take the accent, an accent bar grows beside the block and
a smaller `support` line follows. With `"ground": "spectrum"` the whole frame becomes a gradient in the accent: use it for the one line
people should remember. Fields: `kicker`, `headline` (≤ 120, up to 4 lines), `support` (≤ 180), `highlight`.

## end

The closing card: a centred headline, up to three short `lines`, a `cta` pill, a `url` in mono, the host line and a large Alberta logo. The
edge traces retract in the last second. Fields: `headline`, `lines` (≤ 3 × 70), `cta` (≤ 60), `url` (≤ 60), `host`, `host_label`.

```json
{ "kit": "goa-agency", "theme": "agency-light",
  "kit_options": { "event": "Agency", "year": "2026", "date": "Dec. 7–9, 2026", "place": "Edmonton · Calgary",
                   "host": "Ministry of Technology and Innovation", "series": "Explainer 01" },
  "scenes": [
    { "type": "splash", "duration": 6 },
    { "type": "title", "headline": "How an AI agent books your road test", "subtitle": "One request, a confirmed booking, a person in the loop.", "icon": "bot",
      "narration": "Here is how an AI agent books your road test." },
    { "type": "statement", "headline": "Agents do the busywork so people can do the judgement", "highlight": ["judgement"],
      "narration": "Agents do the busywork, so people can do the judgement." },
    { "type": "end", "headline": "See it live at Agency 2026", "cta": "Visit the Technology and Innovation booth", "duration": 6 } ] }
```
