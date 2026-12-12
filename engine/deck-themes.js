/* deck-themes.js — the five looks for narrated slide walkthroughs (engine/deck.js).
 * window.DECK_THEMES[name] = {
 *   palette: { bg, surface, ink, mute, line, accent, 'accent-ink', good, warn },   // the nine core tokens
 *   surface2, chartBase,                       // quiet fills: placeholders, de-emphasised bars
 *   chapter: { bg, ink, mute, accent, line },  // the inverted chapter card; bg may be 'accent' or 'accent-deep'
 *   caption: { bg, ink, dim, chip, border },   // burned-caption pill; chip = current-word highlight fill
 *   code: { bg, bar, ink, mute, kw, str, num, com, fn },
 *   fonts: { display, body, strong, ui, mono, quote } each { family, weight, style?, tracking? (em) },
 *   radius, shadow: { color, blur, y } | null, border (card hairline on/off),
 *   texture: { grain (0..0.06 static), grid: null|'dots'|'lines', gridGap, gridAlpha, glow, vignette, motif },
 *   marker: 'dot'|'square'|'dash', kicker: 'caps'|'italic', chrome (window bar on screenshots), dark
 * }
 * TIMELINE.accent (or ?accent=RRGGBB) replaces palette.accent; deck.js re-derives accent-ink, the readable
 * accent-text tone, the caption chip and the chapter card from it, all checked to 4.5:1.
 * Every text pair below was checked: ink/mute on bg and surface >= 4.5:1, accent text on bg >= 4.5:1,
 * accent-ink on accent >= 4.5:1, caption ink/dim on the pill >= 4.5:1, code tokens on code bg >= 4.5:1.
 */
(function () {
  const T = {};

  // civic — calm institutional light. Cool paper white, navy ink, one deep blue. Plus Jakarta Sans + Inter.
  T.civic = {
    name: 'civic', dark: false,
    palette: { bg: '#F4F6F9', surface: '#FFFFFF', ink: '#0F1B2D', mute: '#4A5768', line: '#D6DDE7',
      accent: '#1C4E9C', 'accent-ink': '#FFFFFF', good: '#17703F', warn: '#A14A08' },
    surface2: '#E8EDF4', chartBase: '#7D8CA2',
    chapter: { bg: 'accent-deep', ink: '#FFFFFF', mute: '#C9D7EE', accent: '#A9C8FF', line: 'rgba(255,255,255,0.16)' },
    caption: { bg: 'rgba(12,21,36,0.93)', ink: '#FFFFFF', dim: 'rgba(255,255,255,0.74)', chip: '#A9C8FF', border: null },
    code: { bg: '#0E1A2C', bar: '#15243A', ink: '#E6EDF7', mute: '#8796AE', kw: '#8FB9FF', str: '#9FDDB5', num: '#F2C27F', com: '#8494AC', fn: '#E3D1FF' },
    fonts: {
      display: { family: 'Plus Jakarta Sans', weight: 700, tracking: -0.015 },
      body: { family: 'Inter', weight: 400 }, strong: { family: 'Inter', weight: 600 },
      ui: { family: 'Inter', weight: 600 }, mono: { family: 'IBM Plex Mono', weight: 400 },
      quote: { family: 'Plus Jakarta Sans', weight: 600, tracking: -0.01 },
    },
    radius: 16, shadow: { color: 'rgba(15,27,45,0.10)', blur: 30, y: 10 }, border: true,
    texture: { grain: 0.012, grid: null, glow: false, vignette: 0, motif: 'arcs' },
    marker: 'dot', kicker: 'caps', chrome: true,
  };

  // slate — product-UI light grey. Cool grey canvas with a dot grid, crisp white panels, indigo. Geist throughout.
  T.slate = {
    name: 'slate', dark: false,
    palette: { bg: '#ECEEF1', surface: '#FFFFFF', ink: '#101217', mute: '#525966', line: '#D2D6DD',
      accent: '#4150D0', 'accent-ink': '#FFFFFF', good: '#15703F', warn: '#9E4808' },
    surface2: '#E2E5EA', chartBase: '#7F8794',
    chapter: { bg: '#121419', ink: '#FFFFFF', mute: '#AEB4BF', accent: '#A9B3FF', line: 'rgba(255,255,255,0.10)' },
    caption: { bg: 'rgba(16,18,23,0.93)', ink: '#FFFFFF', dim: 'rgba(255,255,255,0.72)', chip: '#B3BBFF', border: null },
    code: { bg: '#121419', bar: '#1A1D24', ink: '#E9EBEF', mute: '#8C929E', kw: '#A9B3FF', str: '#9BDDB4', num: '#F4C27A', com: '#8B919C', fn: '#7FD3F0' },
    fonts: {
      display: { family: 'Geist', weight: 700, tracking: -0.025 },
      body: { family: 'Geist', weight: 400 }, strong: { family: 'Geist', weight: 600 },
      ui: { family: 'Geist', weight: 500 }, mono: { family: 'Geist Mono', weight: 400 },
      quote: { family: 'Geist', weight: 600, tracking: -0.02 },
    },
    radius: 12, shadow: { color: 'rgba(16,18,23,0.08)', blur: 18, y: 4 }, border: true,
    texture: { grain: 0, grid: 'dots', gridGap: 32, gridAlpha: 0.55, glow: false, vignette: 0, motif: 'cards' },
    marker: 'square', kicker: 'caps', chrome: true,
  };

  // paper — warm editorial. Cream stock with a faint fibre, ink-brown type, terracotta. Fraunces + Inter labels.
  T.paper = {
    name: 'paper', dark: false,
    palette: { bg: '#F3EDE3', surface: '#FBF8F2', ink: '#1E1913', mute: '#5D5245', line: '#D8CCB9',
      accent: '#A23E26', 'accent-ink': '#FFF8F0', good: '#2E6A38', warn: '#94540A' },
    surface2: '#EAE1D2', chartBase: '#8E806C',
    chapter: { bg: '#241D16', ink: '#F6EFE4', mute: '#CDBEA9', accent: '#E8997A', line: 'rgba(246,239,228,0.14)' },
    caption: { bg: 'rgba(31,25,19,0.94)', ink: '#FBF6EE', dim: 'rgba(251,246,238,0.74)', chip: '#F0B59C', border: null },
    code: { bg: '#231D17', bar: '#2C251E', ink: '#F1E9DC', mute: '#A3957F', kw: '#F0A989', str: '#B9D99A', num: '#F2CB7C', com: '#A0937E', fn: '#E8C8F0' },
    fonts: {
      display: { family: 'Fraunces', weight: 600, tracking: -0.01 },
      body: { family: 'Fraunces', weight: 400 }, strong: { family: 'Fraunces', weight: 600 },
      ui: { family: 'Inter', weight: 600 }, mono: { family: 'IBM Plex Mono', weight: 400 },
      quote: { family: 'Fraunces', weight: 400, style: 'italic' },
    },
    radius: 6, shadow: { color: 'rgba(70,45,20,0.09)', blur: 14, y: 3 }, border: true,
    texture: { grain: 0.035, grid: null, glow: false, vignette: 0.06, motif: 'rules' },
    marker: 'dash', kicker: 'caps', chrome: false,
  };

  // midnight — dark, high contrast. Blue-black stage, soft lift, white type, sky-blue accent. Archivo + Inter.
  T.midnight = {
    name: 'midnight', dark: true,
    palette: { bg: '#0A0E18', surface: '#141B2A', ink: '#F3F6FB', mute: '#A6B1C4', line: '#283349',
      accent: '#72BAFF', 'accent-ink': '#06101E', good: '#5FD89D', warn: '#FFB35A' },
    surface2: '#1B2436', chartBase: '#64718A',
    chapter: { bg: 'accent', ink: '#06101E', mute: '#163452', accent: '#06101E', line: 'rgba(6,16,30,0.14)' },
    caption: { bg: 'rgba(3,6,12,0.90)', ink: '#FFFFFF', dim: 'rgba(255,255,255,0.72)', chip: '#72BAFF', border: 'rgba(255,255,255,0.10)' },
    code: { bg: '#060A12', bar: '#0D1320', ink: '#E8EEF8', mute: '#7D8AA2', kw: '#86C4FF', str: '#93E2B5', num: '#FFC37A', com: '#7C8AA0', fn: '#D9B8FF' },
    fonts: {
      display: { family: 'Archivo', weight: 800, tracking: -0.02 },
      body: { family: 'Inter', weight: 400 }, strong: { family: 'Inter', weight: 600 },
      ui: { family: 'Inter', weight: 600 }, mono: { family: 'JetBrains Mono', weight: 400 },
      quote: { family: 'Archivo', weight: 600, tracking: -0.015 },
    },
    radius: 18, shadow: { color: 'rgba(0,0,0,0.45)', blur: 34, y: 12 }, border: true,
    texture: { grain: 0.022, grid: null, glow: true, vignette: 0.32, motif: 'orbit' },
    marker: 'dot', kicker: 'caps', chrome: true,
  };

  // signal — dark with a vivid accent. Graphite, a hairline 96 px grid, electric lime. Space Grotesk + Geist Mono.
  T.signal = {
    name: 'signal', dark: true,
    palette: { bg: '#0D0E10', surface: '#17191D', ink: '#F4F4F1', mute: '#A3A6AC', line: '#2B2E34',
      accent: '#C6FF2E', 'accent-ink': '#0D0E10', good: '#5BE39F', warn: '#FF9254' },
    surface2: '#1F2227', chartBase: '#6A6E77',
    chapter: { bg: 'accent', ink: '#0D0E10', mute: '#36450C', accent: '#0D0E10', line: 'rgba(13,14,16,0.12)' },
    caption: { bg: 'rgba(8,9,10,0.92)', ink: '#FFFFFF', dim: 'rgba(255,255,255,0.72)', chip: '#C6FF2E', border: 'rgba(255,255,255,0.10)' },
    code: { bg: '#08090A', bar: '#111316', ink: '#ECECE8', mute: '#7F838A', kw: '#C6FF2E', str: '#8FE3B8', num: '#FFB37A', com: '#80848B', fn: '#9FD8FF' },
    fonts: {
      display: { family: 'Space Grotesk', weight: 700, tracking: -0.025 },
      body: { family: 'Inter', weight: 400 }, strong: { family: 'Inter', weight: 600 },
      ui: { family: 'Space Grotesk', weight: 500 }, mono: { family: 'Geist Mono', weight: 400 },
      quote: { family: 'Space Grotesk', weight: 500, tracking: -0.02 },
    },
    radius: 4, shadow: null, border: true,
    texture: { grain: 0.018, grid: 'lines', gridGap: 96, gridAlpha: 1, glow: false, vignette: 0.2, motif: 'block' },
    marker: 'square', kicker: 'caps', chrome: true,
  };

  window.DECK_THEMES = T;
})();
