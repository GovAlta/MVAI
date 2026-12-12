# swissmotion — "Grid, Ink and One Orange Circle"

**Pitch:** International Typographic Style in motion. The frame is a spread on a 12-column grid: the programme (lowercase statements, giant numerals, small notes) sits on the left page, and a white poster builds itself on the right page, one ink bar per beat. One orange circle is the only thing that breaks the grid.

**Use it for:** announcements, programmes, brand systems and any message that should feel exact, confident and designed, not decorated.

## Palette
| Role | Hex |
|---|---|
| Page | `#ECEAE4` |
| Paper (poster, chorus page) | `#FFFFFF` |
| Ink (type, bars, rules, knife) | `#141414` |
| Notes grey (fact note) | `#5C5A55`. It has 5.5:1 on the page |
| Grid lines: on the page / while building / on paper | `#D5D3CC` / `#C9C8C2` / `#ECEBE6` |
| Secondary bars (the light-grey voice) | `#CFCEC9` |
| **Signal (one meaning: the exception)** | orange `#FF5A00`. It is used for the circle and for the opening and end-card line. Ink on orange is 6.0:1, so type can overprint it |

## Signature
1. **Must-have:** a spread on a visible 12-column grid (96 px margins, 24 px gutters, 122 px columns). The left page is the programme. The right page is a white poster on a 6 × 16 artifact grid, with wide ink bars on one descending long/short diagonal and light-grey secondary bars under them. Each bar is overdrawn by 1 px.
2. **Must-have:** one family (Archivo 500/700/800). Headlines and lyrics are lowercase and flush left with a ragged right. Tracking is −2.2 % at 90 px and above. Giant numerals are optically flush left. Caption rows are small notes under a 1 px rule.
3. **Must-have:** two curves only. Snaps use `cubic-bezier(.7,0,.2,1)`, start one note value early and land on the beat. Words rise out of a clip rect from below the baseline on their timestamp. Exits are knife cuts: a 2 px ink line crosses the element, then the element collapses to its midline. Nothing fades or bounces.
4. **Bonus:** the orange circle is the exception. It is the only element that moves linearly and off the grid, and it pauses one eighth note mid-flight. The caption-row readout gives its x / y position and adds "live" while it is off the grid. In the chorus it grows to about 2× and goes behind the hero word, so the black type overprints the orange.
5. **Forbidden:** gradients, shadows, glow, particles, grain, dissolves, a second saturated colour, centred layouts, Helvetica or Akzidenz, and copied historical poster compositions.

**Composition rule:** everything sits on a grid line with big white space. Cause goes on the left and the artifact goes on the right. Each section changes how the same system is read (spread, push-in, programme numeral, full-frame diagonal, rotation, wall), and does not add decoration.

## Type
- **Archivo** 700 lowercase for lyrics: 110–150 px on the spread pages and 128–230 px full frame in the chorus. The last row's baseline is at y 860, so the caption zone stays free.
- **Archivo** 800 for facts (up to 330 px, climbing in 4 eased steps), the poster headline (the timeline title, lowercase) and the rapid-fire cells.
- **Archivo** 500 at 24–34 px for caption rows, notes, labels and the caption cue, which is set like a museum label under a 1 px rule in the current text column.

## Section evolution
- **Title / opening:** the orange line strikes across the frame (linear), then grid columns grow out of it on sixteenths. The title sits on the line, and the poster wipes in on the right page. Frame 0 is already complete.
- **Verse 1:** a locked spread. On every second line the poster hard-pans by one page, and the text moves to the other page. Each line rebuilds the poster's bars, one per beat, and the circle travels to a new off-grid position.
- **Verse 2:** a push into the artifact. The poster scales to 1.7× and bleeds past the frame, so the grid is bigger than the page.
- **Pre-chorus:** the programme. A 700 px line numeral climbs in 4 eased steps, with rule notes beside it. Baseline rules draw linearly, one per beat. The small circle twitches off its cell on downbeats and snaps back (the hesitation).
- **Chorus:** the paper wipes over the whole frame and the grid extends past the page. One diagonal of 12 ink bars arrives on eighth notes. The 2× circle goes behind the hero word. The second chorus repeats the same programme on a new seed.
- **Call:** a single orange dot is placed and the grid grows from it.
- **Bridge:** the poster rotates 90° in 1.5 beats and stops. Next, bar labels wipe in, and then a linear playhead reads the poster as a score.
- **Outro:** a pull-out to a wall of posters from the same programme, with the hero poster in the centre.
- **Facts:** the frame splits into four equal cells. Each cell's paper wipes down on its item's time, and the circle hops from cell to cell.
- **CTA:** the opening spread again: the orange line, the title on it, the date, notes under a rule, and the hero poster.

## Performance
Grid layers are cached in offscreen canvases. There are no per-pixel loops. The 4 s test renders at about 15 fps with one worker.

Source: Lemo-Opuscar "Swiss Motion Graphics" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/swiss-motion
