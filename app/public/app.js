// motion-video client: drag & drop upload, SSE-driven pipeline view, song map, lyrics, style picker, live renders.
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (t) => { t = Math.max(0, t || 0); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
  const fmtMs = (ms) => ms < 1000 ? `${ms} ms` : ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
  const mb = (b) => `${(b / 1048576).toFixed(1)} MB`;
  const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 3500); };
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

  const S = { mode: 'song', voice: null, file: null, job: null, analysis: null, waveform: null, lines: [], timeline: null, styles: [], selected: new Set(), renders: {}, es: null,
    deck: false, spec: null, specDirty: false, draftReport: null, jobImgs: {} };

  // ---------------- start screen ----------------
  const drop = $('#drop'), fileIn = $('#file');
  function setFile(f) {
    if (!f) return; S.file = f;
    drop.classList.add('has'); $('#dropFile').hidden = false; $('#dropFile').textContent = `${f.name} · ${mb(f.size)}`;
    previewLocalWave(f); updateStart();
  }
  function updateStart() {
    if (S.mode === 'deck') return updateWt();
    const b = $('#startBtn'); let ok, label;
    if (S.mode === 'script') {
      const words = $('#script').value.trim().split(/\s+/).filter(Boolean).length, sample = $('#sample').files[0];
      $('#scriptStats').textContent = `${words} words · ~${Math.max(1, Math.round(words / 2.5))} s`;
      ok = words >= 3 && (S.voice || (sample && $('#consent').checked));
      label = words < 3 ? 'Write a script first' : !(S.voice || sample) ? 'Choose a voice' : sample && !$('#consent').checked ? 'Confirm consent to clone' : 'Narrate & storyboard';
    } else { ok = !!S.file; label = !S.file ? (S.mode === 'song' ? 'Choose a song first' : 'Choose a voice-over first') : S.mode === 'song' ? 'Analyse song' : 'Transcribe & storyboard'; }
    b.disabled = !ok; b.textContent = label;
  }
  function setMode(m) {
    S.mode = m; $$('.mode').forEach((x) => { const on = x.dataset.mode === m; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
    $('#drop').hidden = m === 'script'; $('#scriptPane').hidden = m !== 'script'; $('#bedRow').hidden = m === 'song';
    $('#wtGrid').hidden = m !== 'deck'; $('#classicGrid').hidden = m === 'deck';
    $('#drop .drop-title').textContent = m === 'voice' ? 'Drop the voice-over' : 'Drop a song';
    $('#advBox').hidden = m === 'script'; $('#advSum').textContent = m === 'voice' ? 'Script & transcription' : 'Lyrics & transcription';
    $('#lyricsLabel').firstChild.textContent = m === 'voice' ? 'Known script ' : 'Known lyrics ';
    if (m === 'script' && !$('#voices').dataset.loaded) loadVoices();
    if (m === 'deck') { if (!$('#wtVoices').dataset.loaded) loadWtVoices(); loadWtMeta(); }
    store.set('mv.mode', m); updateStart();
  }
  $$('.mode').forEach((b) => (b.onclick = () => setMode(b.dataset.mode)));
  // arrow keys move between the mode tabs (tablist pattern)
  $('.modes').addEventListener('keydown', (e) => {
    const tabs = $$('.mode'), i = tabs.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (i < 0 || !d) return;
    e.preventDefault(); const t = tabs[(i + d + tabs.length) % tabs.length]; setMode(t.dataset.mode); t.focus();
  });
  // ---------------- home: start actions open the workspace in place ----------------
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollToEl = (el, block = 'start') => el?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block });
  function openCreate(m, { scroll = true, focus = true } = {}) {
    setMode(m); $('#create').hidden = false;
    if (scroll) requestAnimationFrame(() => { scrollToEl($('#create')); if (focus) $('.mode.on')?.focus({ preventScroll: true }); });
  }
  function goSection(sel) { const el = $(sel); if (!el) return; scrollToEl(el); el.focus({ preventScroll: true }); }
  $('#createClose').onclick = () => { $('#create').hidden = true; scrollToEl($('.hero')); $('.start-card')?.focus({ preventScroll: true }); };
  $$('.start-card').forEach((b) => (b.onclick = () => {
    const g = b.dataset.go;
    if (g === 'types') goSection('#types');
    else if (g === 'song') openCreate('song');
    else if (g === 'script') openCreate('script');
    else if (g === 'agent') $('#keysBtn').click();
  }));
  $('#mcpUrl').textContent = `${location.origin}/mcp`;
  ['input', 'change'].forEach((ev) => { $('#script').addEventListener(ev, updateStart); $('#sample').addEventListener(ev, updateStart); $('#consent').addEventListener(ev, updateStart); });
  $('#speed').oninput = () => ($('#speedOut').textContent = `${(+$('#speed').value).toFixed(2)}×`);
  $('#style').oninput = () => ($('#styleOut').textContent = (+$('#style').value).toFixed(2));
  let previewAudio = null, voicesP = null;
  const getVoices = () => (voicesP ||= fetch('/api/voices').then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error);
    return d.voices.sort((a, b) => (a.category === 'cloned' ? -1 : 0) - (b.category === 'cloned' ? -1 : 0) || a.name.localeCompare(b.name)); }).catch((e) => { voicesP = null; throw e; }));
  // one voice list UI, used by Script mode and the walkthrough builder: pick(v) on choice, current() → id or name to mark
  async function loadVoices(box = $('#voices'), pick = (v) => { S.voice = v; updateStart(); }, current = () => S.voice?.id) {
    box.dataset.loaded = '1';
    try {
      const vs = await getVoices();
      box.innerHTML = vs.map((v) => `<button type="button" class="voice" role="radio" aria-checked="false" data-id="${v.id}" data-name="${esc(v.name.split(' - ')[0])}" data-provider="${esc(v.provider || 'elevenlabs')}"><b>${esc(v.name.split(' - ')[0])}</b><small>${esc([v.name.split(' - ')[1], v.labels?.accent, v.labels?.gender, v.category === 'cloned' ? 'clone' : '', v.category === 'google' ? 'Google, in Canada' : ''].filter(Boolean).join(' · '))}</small>${v.preview ? `<span class="play" role="button" tabindex="0" aria-label="Preview ${esc(v.name)}" data-p="${esc(v.preview)}"></span>` : ''}</button>`).join('');
      $$('.voice', box).forEach((el) => (el.onclick = (e) => {
        const pv = e.target.closest('.play');
        if (pv) { e.stopPropagation(); if (previewAudio) previewAudio.pause(); previewAudio = new Audio(pv.dataset.p); previewAudio.play().catch(() => toast('Preview could not play')); return; }
        $$('.voice', box).forEach((x) => { x.classList.toggle('on', x === el); x.setAttribute('aria-checked', x === el); }); pick({ id: el.dataset.id, name: el.dataset.name, provider: el.dataset.provider });
      }));
      const cur = current(); if (cur) $$('.voice', box).forEach((x) => { const on = x.dataset.id === cur || x.dataset.name.toLowerCase() === String(cur).toLowerCase(); x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
      const sel = $('.voice.on', box); if (sel) box.scrollTop = sel.offsetTop - box.offsetTop - 4;
      return vs;
    } catch (e) { delete box.dataset.loaded; box.innerHTML = `<p class="hint warn">${esc(e.message || 'Voices unavailable')}. Start the server with the Ent Tools key loaded (source ~/.sandbox-env).</p>`; }
  }
  fileIn.addEventListener('change', () => setFile(fileIn.files[0]));
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileIn.click(); } });
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => setFile(e.dataTransfer.files[0]));
  document.addEventListener('dragover', (e) => e.preventDefault()); document.addEventListener('drop', (e) => { e.preventDefault(); if ($('#start').hidden || !e.dataTransfer.files[0]) return; if ($('#create').hidden) openCreate(S.mode, { scroll: false }); if (S.mode === 'deck') addImages(e.dataTransfer.files); else setFile(e.dataTransfer.files[0]); });

  // idle drop-zone animation: a breathing bar spectrum (decorative)
  const dw = $('#dropWave'), dg = dw.getContext('2d'); let localPeaks = null;
  function drawDrop(ts) {
    if ($('#start').hidden) return requestAnimationFrame(drawDrop);
    const W = (dw.width = dw.clientWidth * devicePixelRatio), H = (dw.height = dw.clientHeight * devicePixelRatio);
    dg.clearRect(0, 0, W, H); const n = 96, bw = W / n, css = getComputedStyle(document.documentElement);
    dg.fillStyle = css.getPropertyValue(localPeaks ? '--ink' : '--line').trim();
    for (let i = 0; i < n; i++) {
      const v = localPeaks ? localPeaks[Math.floor(i * localPeaks.length / n)] : 0.18 + 0.12 * Math.sin(ts / 700 + i * 0.35) * Math.sin(ts / 1300 + i * 0.11);
      const h = Math.max(2, v * H * 0.22); dg.globalAlpha = localPeaks ? 0.22 : 0.9;
      dg.fillRect(i * bw + bw * 0.2, H * 0.96 - h, bw * 0.6, h);
    }
    requestAnimationFrame(drawDrop);
  }
  requestAnimationFrame(drawDrop);
  async function previewLocalWave(f) {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)(); const buf = await ac.decodeAudioData(await f.arrayBuffer());
      const ch = buf.getChannelData(0), n = 96, step = Math.floor(ch.length / n), pk = [];
      for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step; j < (i + 1) * step; j += 64) m = Math.max(m, Math.abs(ch[j])); pk.push(m); }
      const mx = Math.max(...pk) || 1; localPeaks = pk.map((v) => v / mx); ac.close();
    } catch { localPeaks = null; }
  }

  // brief form
  // each new row gets its own example, so two empty rows never look like one fact entered twice
  const FACT_PH = [['10–20', 'Cohort', 'participants'], ['12 weeks', 'Program', 'of hands-on work'], ['Oct 21', 'Deadline', 'to apply'], ['3', 'Levels', 'to complete first'], ['100%', 'Remote', 'from anywhere in Alberta']];
  function factRow(f = {}) {
    const d = document.createElement('div'), n = $$('.fact-row').length; d.className = 'fact-row';
    const [pb, pk, pl] = FACT_PH[n % FACT_PH.length];
    d.innerHTML = `<input aria-label="Fact ${n + 1} big text" placeholder="${esc(pb)}" value="${esc(f.big)}"><input aria-label="Fact ${n + 1} kicker" placeholder="${esc(pk)}" value="${esc(f.kicker)}"><input aria-label="Fact ${n + 1} label" placeholder="${esc(pl)}" value="${esc(f.label)}"><button class="x" type="button" aria-label="Remove fact ${n + 1}">×</button>`;
    $('.x', d).onclick = () => d.remove(); $('#factRows').appendChild(d);
  }
  $('#addFact').onclick = () => { factRow(); $('#factRows .fact-row:last-child input')?.focus(); };
  factRow();
  function fillBrief(b) {
    $('#b_title').value = b.title || ''; $('#b_kicker').value = b.kicker || ''; $('#b_subtitle').value = b.subtitle || ''; $('#b_intro').value = b.intro || '';
    $('#factRows').innerHTML = ''; (b.facts || []).forEach(factRow); if (!(b.facts || []).length) factRow();
    $('#b_captions').value = (b.captions || []).join('\n');
    const c = b.cta || {}; $('#c_text').value = c.text || ''; $('#c_date').value = c.date || ''; $('#c_kicker').value = c.kicker || ''; $('#c_sub').value = c.sub || '';
  }
  function readBrief() {
    const facts = $$('.fact-row').map((r) => { const [big, kicker, label] = $$('input', r).map((i) => i.value.trim()); return { big, kicker, label }; }).filter((f) => f.big);
    return { title: $('#b_title').value.trim(), kicker: $('#b_kicker').value.trim(), subtitle: $('#b_subtitle').value.trim(), intro: $('#b_intro').value.trim(), facts,
      captions: $('#b_captions').value.split('\n').map((s) => s.trim()).filter(Boolean),
      cta: { text: $('#c_text').value.trim() || $('#b_title').value.trim(), date: $('#c_date').value.trim(), kicker: $('#c_kicker').value.trim(), sub: $('#c_sub').value.trim() } };
  }
  $('#loadExample').onclick = async () => { const r = await fetch('/api/example-brief'); if (r.ok) { fillBrief(await r.json()); toast('Example brief loaded'); } };
  try { const saved = JSON.parse(store.get('mv.brief') || 'null'); if (saved) fillBrief(saved); } catch {}

  $('#briefForm').addEventListener('submit', async (e) => {
    e.preventDefault(); if ($('#startBtn').disabled) return;
    const brief = readBrief(); store.set('mv.brief', JSON.stringify(brief));
    const fd = new FormData(); fd.append('mode', S.mode); fd.append('brief', JSON.stringify(brief)); fd.append('model', $('#model').value);
    if (S.mode !== 'script') { fd.append('lyrics', $('#lyrics').value); }
    else {
      fd.append('script', $('#script').value); store.set('mv.script', $('#script').value);
      if ($('#sample').files[0]) { fd.append('consent', $('#consent').checked ? 'yes' : 'no'); fd.append('clone_name', $('#cloneName').value); }
      else { fd.append('voice_id', S.voice.id); fd.append('voice_name', S.voice.name); if (S.voice.provider) fd.append('voice_provider', S.voice.provider); }
      fd.append('speed', $('#speed').value); fd.append('style', $('#style').value);
    }
    if (S.mode !== 'song' && $('#bed').files[0]) fd.append('bed', $('#bed').files[0]);
    if (S.mode === 'script' && $('#sample').files[0]) fd.append('sample', $('#sample').files[0]);
    if (S.mode !== 'script') fd.append('audio', S.file);
    const btn = $('#startBtn'); btn.disabled = true; btn.textContent = 'Uploading…';
    const xhr = new XMLHttpRequest(); xhr.open('POST', '/api/jobs');
    xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) btn.textContent = `Uploading ${Math.round((100 * ev.loaded) / ev.total)}%`; };
    xhr.onload = () => { if (xhr.status === 201) { const { id } = JSON.parse(xhr.responseText); openJob(id); } else { updateStart(); toast(JSON.parse(xhr.responseText || '{}').error || 'Upload failed'); } };
    xhr.onerror = () => { updateStart(); toast('Upload failed. Check your connection and try again.'); };
    xhr.send(fd);
  });

  // ---------------- walkthrough builder (start screen, deck mode) ----------------
  // the five deck themes as mini-slide swatches (core tokens from engine/deck-themes.js)
  const THEME_SW = { civic: { b: '#F4F6F9', s: '#FFFFFF', i: '#0F1B2D', a: '#1C4E9C' }, slate: { b: '#ECEEF1', s: '#FFFFFF', i: '#101217', a: '#4150D0' },
    paper: { b: '#F3EDE3', s: '#FBF8F2', i: '#1E1913', a: '#A23E26' }, midnight: { b: '#0A0E18', s: '#141B2A', i: '#F3F6FB', a: '#72BAFF' }, signal: { b: '#0D0E10', s: '#17191D', i: '#F4F4F1', a: '#C6FF2E' } };
  const DECK_TYPES = { walkthrough: 'Step-by-step use of a product or process: screenshots with callouts and zooms.', explainer: 'How or why something works: diagrams, steps and illustrations.',
    briefing: 'Status, decisions and numbers for leaders: stats, charts and comparisons.', story: 'A narrative with pictures: full-bleed images, quotes and chapters.' };
  const SCENE_TYPES = ['title', 'chapter', 'bullets', 'image', 'split', 'stats', 'chart', 'quote', 'steps', 'compare', 'diagram', 'code', 'cta'];
  // exactly one source per asset (app/schemas/walkthrough.schema.json and the kit schemas: assets.*); a video is a file name or {upload|url, from, to, fps, playback, speed, start}
  const ASSET_SRC = ['url', 'data', 'upload', 'generate', 'screenshot', 'vector', 'video'];
  const isClip = (n) => /\.(mp4|webm|mov|m4v)$/i.test(n || '');
  const videoUpload = (a) => (typeof a?.video === 'string' ? a.video : a?.video?.upload) || '';
  const assetFiles = (sp) => { const out = [], alt = {};   // every file a spec expects attached: still uploads and video clips, in order of first mention
    for (const a of Object.values(sp?.assets || {})) for (const f of [a?.upload, videoUpload(a)]) if (f && !out.includes(f)) { out.push(f); alt[f] = a.alt || ''; }
    return { files: out, alt }; };
  const W = { imgs: [], seq: 0, themes: Object.keys(THEME_SW).map((name) => ({ name, title: name[0].toUpperCase() + name.slice(1), pitch: '' })), examples: [], theme: 'civic', voice: null, caret: null, busy: false };
  const wc = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;
  const mins = (words) => { const s = (words / 150) * 60; return s < 60 ? `${Math.max(1, Math.round(s))} s` : `${(s / 60).toFixed(1)} min`; };
  const safeName = (n) => String(n || 'image').split(/[\\/]/).pop().replace(/[^\w.-]/g, '_').slice(0, 80);   // as the server stores uploads
  const swatch = (n) => { const c = THEME_SW[n] || THEME_SW.civic; return `<span class="tsw" style="--b:${c.b};--s:${c.s};--i:${c.i};--a:${c.a}" aria-hidden="true"><i class="k"></i><i class="h"></i><i class="l"></i><i class="l s"></i><i class="c"></i></span>`; };
  const jobThemes = () => (S.job?.kit && KIT_THEMES[S.job.kit]) || W.themes;
  const themeInfo = (n) => W.themes.find((t) => t.name === n) || Object.values(KIT_THEMES).flat().find((t) => t.name === n) || { name: n, title: n, pitch: '' };

  function loadWtMeta() { return (W.metaP ||= loadWtMeta1()); }
  async function loadWtMeta1() {
    try { const t = await (await fetch('/api/v1/walkthrough/themes')).json(); if (Array.isArray(t) && t.length) W.themes = t; } catch {}
    renderThemes(); if (S.deck) { renderStyles(); fillRvTheme(); }
    try { W.examples = await (await fetch('/api/v1/walkthrough/examples')).json(); } catch { W.examples = []; }
    if (S.deck) renderStyles();
    $('#wtExample').innerHTML = '<option value="">Load an example…</option>' + W.examples.map((x) => `<option value="${esc(x.name)}">${esc(x.title)} · ${esc(x.type)} · ${x.scenes} scenes · ~${x.est_minutes} min</option>`).join('');
    $('#wtExampleQuick').hidden = !W.examples.length;
  }
  function renderThemes() {
    $('#wtThemes').innerHTML = W.themes.map((t) => `<button type="button" class="theme${t.name === W.theme ? ' on' : ''}" role="radio" aria-checked="${t.name === W.theme}" data-n="${esc(t.name)}" title="${esc(t.pitch)}">${swatch(t.name)}<b>${esc(t.title)}</b></button>`).join('');
    $('#wtThemeHint').textContent = themeInfo(W.theme).pitch;
    $$('#wtThemes .theme').forEach((b) => (b.onclick = () => { setTheme(b.dataset.n); }));
    $('#wtThemes').onkeydown = (e) => {   // radiogroup: arrows move the choice
      const i = W.themes.findIndex((t) => t.name === W.theme), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
      e.preventDefault(); setTheme(W.themes[(i + d + W.themes.length) % W.themes.length].name); $('#wtThemes .theme.on').focus();
    };
  }
  function setTheme(n) { W.theme = n; renderThemes(); saveWt(); updateWt(); }
  const wtType = () => $('input[name=wtType]:checked').value, wtQ = () => $('input[name=wtQ]:checked').value;
  function setType(t) { const r = $(`input[name=wtType][value="${t}"]`); if (r) r.checked = true; $('#wtTypeHint').textContent = DECK_TYPES[wtType()]; }
  $$('input[name=wtType]').forEach((r) => (r.onchange = () => { setType(r.value); saveWt(); }));
  $$('input[name=wtQ]').forEach((r) => (r.onchange = saveWt));
  function loadWtVoices() {
    return loadVoices($('#wtVoices'), (v) => { W.voice = v; saveWt(); }, () => W.voice?.id || W.voice?.name || 'Matilda').then((vs) => {
      if (!W.voice && vs) { const m = vs.find((v) => /^matilda/i.test(v.name)); if (m) W.voice = { id: m.id, name: m.name.split(' - ')[0] }; }
    });
  }
  function saveWt() {
    store.set('mv.wt', JSON.stringify({ type: wtType(), theme: W.theme, q: wtQ(), voice: W.voice, title: $('#wt_title').value, subtitle: $('#wt_subtitle').value, footer: $('#wt_footer').value }));
    store.set('mv.wt.transcript', $('#wtTranscript').value); store.set('mv.wt.json', $('#wtJson').value);
  }
  function restoreWt() {
    let o = {}; try { o = JSON.parse(store.get('mv.wt') || '{}') || {}; } catch {}
    if (THEME_SW[o.theme]) W.theme = o.theme; if (o.voice) W.voice = o.voice; setType(o.type || 'walkthrough');
    if (o.q) { const r = $(`input[name=wtQ][value="${o.q}"]`); if (r) r.checked = true; }
    $('#wt_title').value = o.title || ''; $('#wt_subtitle').value = o.subtitle || ''; $('#wt_footer').value = o.footer || '';
    $('#wtTranscript').value = store.get('mv.wt.transcript') || ''; $('#wtJson').value = store.get('mv.wt.json') || '';
    renderThemes(); renderTray(); validateJson();
  }
  ['wt_title', 'wt_subtitle', 'wt_footer'].forEach((k) => $('#' + k).addEventListener('input', saveWt));
  $('#wtTranscript').addEventListener('input', () => { updateWt(); saveWt(); });

  // image tray: add, reorder (drag or ←/→), remove, per-image note
  function addImages(list, notes = []) {
    const files = [...list].filter((f) => /^(image|video)\//.test(f.type) || /\.(png|jpe?g|webp|gif|svg|mp4|webm|mov|m4v)$/i.test(f.name || ''));
    if (!files.length) return toast('Those are not images or clips. Drop png, jpg, webp, svg, or mp4, webm, mov files.');
    files.forEach((f, k) => {
      let name = safeName(f.name || `image${W.imgs.length + 1}.png`); const taken = new Set(W.imgs.map((x) => x.name));
      if (taken.has(name)) { const [, stem, ext = ''] = name.match(/^(.*?)(\.[^.]*)?$/); let n = 2; while (taken.has(`${stem}-${n}${ext}`)) n++; name = `${stem}-${n}${ext}`; }
      const file = name === f.name ? f : new File([f], name, { type: f.type || (isClip(name) ? 'video/mp4' : 'image/png') });
      W.imgs.push({ id: ++W.seq, file, name, url: URL.createObjectURL(file), note: notes[k] || '' });
    });
    if (list.length > files.length) toast(`${list.length - files.length} file(s) skipped: not an image or a clip`);
    renderTray(); updateWt(); validateJson();
  }
  function clearTray() { W.imgs.forEach((im) => { if (!Object.values(S.jobImgs).some((m) => [...m.values()].includes(im.url))) URL.revokeObjectURL(im.url); }); W.imgs = []; }
  function moveImg(from, to) {
    if (to < 0 || to >= W.imgs.length || from === to) return;
    const [x] = W.imgs.splice(from, 1); W.imgs.splice(to, 0, x); renderTray(x.id); validateJson();
  }
  function removeImg(i) {
    const [x] = W.imgs.splice(i, 1); if (!x) return; if (!Object.values(S.jobImgs).some((m) => [...m.values()].includes(x.url))) URL.revokeObjectURL(x.url);
    renderTray(W.imgs[Math.min(i, W.imgs.length - 1)]?.id); updateWt(); validateJson();
  }
  function renderTray(focusId) {
    const ol = $('#wtThumbs'), n = W.imgs.length;
    $('#wtCount').textContent = n ? String(n) : ''; ol.hidden = !n; $('#wtDrop').classList.toggle('compact', n > 0);
    $('#wtDrop .drop-title').textContent = n ? '+ Add more images' : 'Drop screenshots & images';
    ol.innerHTML = W.imgs.map((im, i) => `<li class="wt-img" draggable="true" tabindex="0" data-id="${im.id}" aria-label="Image ${i + 1} of ${n}: ${esc(im.name)}. Left and right arrows move it, Delete removes it.">
      ${isClip(im.name) ? `<video src="${im.url}#t=0.5" muted playsinline preload="metadata" draggable="false" aria-hidden="true"></video><span class="wt-clip mono" aria-hidden="true">clip</span>` : `<img src="${im.url}" alt="" draggable="false">`}<span class="wt-n mono" aria-hidden="true">${i + 1}</span>
      <button class="wt-x" type="button" aria-label="Remove ${esc(im.name)}" title="Remove">×</button>
      <span class="wt-nm mono" title="${esc(im.name)}">${esc(im.name)}</span>
      <input class="wt-note" placeholder="Note: what it shows (optional)" value="${esc(im.note)}" aria-label="Matching note for ${esc(im.name)}"></li>`).join('');
    const idx = (el) => W.imgs.findIndex((x) => x.id === +el.dataset.id);
    $$('.wt-img', ol).forEach((li) => {
      $('.wt-x', li).onclick = (e) => { e.stopPropagation(); removeImg(idx(li)); };
      const note = $('.wt-note', li); note.oninput = () => (W.imgs[idx(li)].note = note.value);
      note.onkeydown = (e) => e.stopPropagation(); note.onmousedown = () => (li.draggable = false); note.onblur = () => (li.draggable = true);
      li.onkeydown = (e) => {
        if (e.target !== li) return; const i = idx(li);
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); moveImg(i, i - 1); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); moveImg(i, i + 1); }
        else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeImg(i); }
      };
      li.ondragstart = (e) => { W.dragId = +li.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/x-wt-img', li.dataset.id); requestAnimationFrame(() => li.classList.add('dragging')); };
      li.ondragend = () => { W.dragId = null; $$('.wt-img', ol).forEach((x) => x.classList.remove('dragging', 'before', 'after')); };
      li.ondragover = (e) => {
        if (!W.dragId) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'move';
        const r = li.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2;
        $$('.wt-img', ol).forEach((x) => x.classList.remove('before', 'after')); if (+li.dataset.id !== W.dragId) li.classList.add(after ? 'after' : 'before');
      };
      li.ondrop = (e) => {
        if (!W.dragId) return; e.preventDefault(); e.stopPropagation();
        const from = W.imgs.findIndex((x) => x.id === W.dragId), r = li.getBoundingClientRect(); let to = idx(li) + (e.clientX > r.left + r.width / 2 ? 1 : 0);
        if (from < to) to--; W.dragId = null; moveImg(from, to); if (from === to) renderTray();
      };
    });
    if (focusId) $(`.wt-img[data-id="${focusId}"]`, ol)?.focus();
  }
  const tray = $('#wtTray'), wtDrop = $('#wtDrop');
  tray.addEventListener('dragover', (e) => { if (W.dragId || !e.dataTransfer.types.includes('Files')) return; e.preventDefault(); wtDrop.classList.add('over'); });
  tray.addEventListener('dragleave', (e) => { if (!tray.contains(e.relatedTarget)) wtDrop.classList.remove('over'); });
  tray.addEventListener('drop', (e) => {
    e.preventDefault(); e.stopPropagation(); wtDrop.classList.remove('over');
    if (W.dragId) { const from = W.imgs.findIndex((x) => x.id === W.dragId); W.dragId = null; return moveImg(from, W.imgs.length - 1); }
    if (e.dataTransfer.files.length) addImages(e.dataTransfer.files);
  });
  wtDrop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#wtFiles').click(); } });
  $('#wtFiles').addEventListener('change', (e) => { addImages(e.target.files); e.target.value = ''; });

  function updateWt() {
    const words = wc($('#wtTranscript').value), n = W.imgs.length, ok = words >= 3 && !W.busy;
    $('#wtStats').textContent = words ? `${words} words · ~${mins(words)} of narration` : '0 words';
    $('#wtDraft').disabled = $('#wtDraftBuild').disabled = !ok;
    if (!W.busy) { $('#wtDraft').textContent = 'Draft with AI'; $('#wtDraftBuild').textContent = 'Draft & build'; }
    $('#wtGoHint').textContent = words < 3 ? 'Paste a transcript to draft from. Images are optional, but each one becomes a scene matched to the words that describe it.'
      : `Claude splits ${words} words into scenes${n ? ` and places ${n} image${n > 1 ? 's' : ''} in this order` : ''}. Draft with AI stops for your review; Draft & build goes straight to the ${themeInfo(W.theme).title} video.`;
  }
  // multipart POST /api/jobs with upload progress on the pressed button
  function postDeck(fd, btn, busyLabel, onDone) {
    W.busy = true; $('#wtDraft').disabled = $('#wtDraftBuild').disabled = $('#wtBuildJson').disabled = true; btn.textContent = busyLabel;
    const imgs = new Map(W.imgs.map((im) => [im.name, im.url]));
    const xhr = new XMLHttpRequest(); xhr.open('POST', '/api/jobs');
    const done = () => { W.busy = false; updateWt(); validateJson(); };
    xhr.upload.onprogress = (ev) => { if (ev.lengthComputable && ev.total > 2e5) btn.textContent = `Uploading ${Math.round((100 * ev.loaded) / ev.total)}%`; };
    xhr.onload = () => {
      done(); let d = {}; try { d = JSON.parse(xhr.responseText || '{}'); } catch {}
      if (xhr.status === 201) { S.jobImgs[d.id] = imgs; onDone?.(); openJob(d.id); } else toast(d.error || `Could not start (${xhr.status})`);
    };
    xhr.onerror = () => { done(); toast('Upload failed. Check your connection and try again.'); };
    xhr.send(fd);
  }
  function draftDeck(autoBuild) {
    const fd = new FormData(), title = $('#wt_title').value.trim();
    fd.append('mode', 'deck'); fd.append('transcript', $('#wtTranscript').value); fd.append('type', wtType()); fd.append('theme', W.theme);
    if (title) fd.append('title', title); if ($('#wt_subtitle').value.trim()) fd.append('subtitle', $('#wt_subtitle').value.trim());
    if ($('#wt_footer').value.trim()) fd.append('footer', $('#wt_footer').value.trim()); if (W.voice?.name) fd.append('voice', W.voice.name);
    fd.append('notes', JSON.stringify(W.imgs.map((im) => im.note.trim()))); fd.append('auto_build', autoBuild ? 'true' : 'false'); fd.append('edit', $('input[name=wtEdit]:checked')?.value || 'verbatim');
    fd.append('styles', W.theme); fd.append('quality', wtQ());
    W.imgs.forEach((im) => fd.append('asset', im.file, im.name));
    saveWt(); postDeck(fd, autoBuild ? $('#wtDraftBuild') : $('#wtDraft'), autoBuild ? 'Starting…' : 'Uploading…');
  }
  $('#wtForm').addEventListener('submit', (e) => { e.preventDefault(); if (!$('#wtDraft').disabled) draftDeck(false); });
  $('#wtDraftBuild').onclick = () => draftDeck(true);

  // JSON editor: light client-side check (the server validates against the full schema)
  function checkSpec(sp, uploads) {
    const E = [], Wn = [];
    if (!sp || typeof sp !== 'object' || Array.isArray(sp)) return { errors: ['The spec must be a JSON object: { "type", "title", "scenes" }'], warnings: [], scenes: 0, words: 0, assets: 0 };
    const kit = typeof sp.kit === 'string' && sp.kit ? sp.kit : null, kitThemes = kit && KIT_THEMES[kit];
    if (kit && VT.length && !kitThemes) E.push(`"kit" "${kit}" is not one of ${Object.keys(KIT_THEMES).join(', ')}`);
    if (!kit && !(sp.type in DECK_TYPES)) E.push(`"type" must be one of ${Object.keys(DECK_TYPES).join(', ')}`);
    if (!String(sp.title || '').trim()) E.push('"title" is required'); else if (String(sp.title).length > 90) Wn.push('"title" is over 90 characters');
    if (!kit && sp.theme && !THEME_SW[sp.theme]) E.push(`"theme" must be one of ${Object.keys(THEME_SW).join(', ')}`);
    if (kitThemes && sp.theme && !kitThemes.some((t) => t.name === sp.theme)) E.push(`"theme" must be one of ${kitThemes.map((t) => t.name).join(', ')}`);
    const fills = (JSON.stringify(sp).match(/"FILL:/g) || []).length; if (fills) E.push(`${fills} value${fills > 1 ? 's' : ''} still start${fills > 1 ? '' : 's'} with FILL: from the template. Replace each with your facts`);
    const assets = sp.assets && typeof sp.assets === 'object' && !Array.isArray(sp.assets) ? sp.assets : {};
    if (!Array.isArray(sp.scenes) || !sp.scenes.length) E.push('"scenes" must be a non-empty array');
    (Array.isArray(sp.scenes) ? sp.scenes : []).forEach((s, i) => {
      const at = `scene ${i + 1}`; if (!s || typeof s !== 'object') return E.push(`${at}: must be an object`);
      if (!kit && !SCENE_TYPES.includes(s.type)) E.push(`${at}: type "${s.type ?? ''}" is not one of ${SCENE_TYPES.join(', ')}`);
      if (s.image && !assets[s.image]) E.push(`${at}: image "${s.image}" is not defined in "assets"`);
      if ((s.type === 'image' || s.type === 'split') && !s.image) E.push(`${at}: an ${s.type} scene needs "image"`);
      if (!String(s.narration || '').trim() && s.type !== 'chapter' && !s.duration) Wn.push(`${at}: no narration (it will hold for a short default time)`);
    });
    for (const [k, a] of Object.entries(assets)) {
      if (!a || typeof a !== 'object' || Array.isArray(a)) { E.push(`asset "${k}": must be an object such as { "upload": "screen.png" }`); continue; }
      const src = ASSET_SRC.filter((x) => a[x]); if (src.length !== 1) { E.push(`asset "${k}": needs exactly one source (${ASSET_SRC.join(', ')}), it has ${src.length ? src.join(' and ') : 'none'}`); continue; }
      if (a.video) {
        const v = a.video;
        if (typeof v !== 'string' && (typeof v !== 'object' || Array.isArray(v))) E.push(`asset "${k}": "video" is a file name or { "upload" | "url", … }`);
        else if (typeof v === 'object' && !!v.upload === !!v.url) E.push(`asset "${k}": "video" needs exactly one of "upload" or "url"`);
        else if (typeof v === 'object' && v.fps != null && !(Number.isInteger(v.fps) && v.fps >= 5 && v.fps <= 30)) E.push(`asset "${k}": video "fps" must be a whole number from 5 to 30`);
        else if (typeof v === 'object' && v.playback && !['once', 'loop', 'fit'].includes(v.playback)) E.push(`asset "${k}": video "playback" must be once, loop or fit`);
        const f = videoUpload(a); if (f && uploads && !uploads.has(safeName(f))) E.push(`asset "${k}": add the clip ${f} to the tray`);
      }
      if (a.vector && !/^((spot|icon):)?[\w-]+$/.test(String(a.vector).trim())) E.push(`asset "${k}": "vector" must be "spot:<name>" or "icon:<name>"`);
      if (a.screenshot && !(typeof a.screenshot === 'object' && a.screenshot.url)) E.push(`asset "${k}": "screenshot" needs { "url": … }`);
      if (a.upload && uploads && !uploads.has(safeName(a.upload))) E.push(`asset "${k}": add the image ${a.upload} to the tray`);
      if (/<[^>]+>/.test(JSON.stringify(a))) Wn.push(`asset "${k}": still has <placeholders>`);
    }
    if (/"<[^"]*>"/.test(JSON.stringify(sp.scenes || []))) Wn.push('some scenes still have <placeholders> from the template');
    const words = (Array.isArray(sp.scenes) ? sp.scenes : []).reduce((n, s) => n + wc(s?.narration), 0);
    return { errors: E, warnings: Wn, scenes: Array.isArray(sp.scenes) ? sp.scenes.length : 0, words, assets: Object.keys(assets).length };
  }
  function jsonErrAt(t) {   // index of the first syntax error: V8's JSON.parse messages no longer carry a position
    let i = 0; const ws = () => { while (/\s/.test(t[i] || '')) i++; }, fail = () => { throw i; };
    const str = () => { i++; while (i < t.length && t[i] !== '"') { if (t[i] === '\\') i++; else if (t[i] < ' ') fail(); i++; } if (t[i] !== '"') fail(); i++; };
    const val = () => {
      ws(); const c = t[i];
      if (c === '{') { i++; ws(); if (t[i] === '}') return i++; for (;;) { ws(); if (t[i] !== '"') fail(); str(); ws(); if (t[i] !== ':') fail(); i++; val(); ws(); if (t[i] === ',') { i++; continue; } if (t[i] === '}') return i++; fail(); } }
      if (c === '[') { i++; ws(); if (t[i] === ']') return i++; for (;;) { val(); ws(); if (t[i] === ',') { i++; continue; } if (t[i] === ']') return i++; fail(); } }
      if (c === '"') return str();
      const m = t.slice(i, i + 40).match(/^(-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?|true|false|null)/); if (!m) fail(); i += m[0].length;
    };
    try { val(); ws(); if (i < t.length) fail(); return -1; } catch (p) { return typeof p === 'number' ? p : -1; }
  }
  function jsonError(e, text) {   // → { msg, pos }
    const m = String(e.message).match(/position (\d+)/), pos = m ? +m[1] : jsonErrAt(text), msg = String(e.message).replace(/,\s*(\.\.\.)?\s*".*$/s, '').replace(/ in JSON at position \d+.*$/s, '');
    if (pos < 0) return { msg, pos };
    const pre = text.slice(0, pos), line = pre.split('\n').length, col = pos - pre.lastIndexOf('\n'); return { msg: `line ${line}, column ${col}: ${msg}`, pos };
  }
  function specStatus(text, st, uploads) {   // → parsed spec when buildable, else null; paints the status line
    const t = text.trim(); st.className = 'wt-stat mono';
    if (!t) { st.textContent = 'Empty. Start from the template or an example.'; return null; }
    let sp; try { sp = JSON.parse(t); } catch (e) {
      const { msg, pos } = jsonError(e, t), off = text.length - text.trimStart().length; st.classList.add('bad');
      st.innerHTML = `✕ JSON error at ${esc(msg)}${pos >= 0 ? '<button type="button" class="btn link">Show me</button>' : ''}`;
      const ta = st.previousElementSibling; if (pos >= 0 && ta?.tagName === 'TEXTAREA') $('button', st).onclick = () => { ta.focus(); ta.setSelectionRange(pos + off, pos + off + 1); const lh = parseFloat(getComputedStyle(ta).lineHeight) || 18; ta.scrollTop = Math.max(0, (text.slice(0, pos + off).split('\n').length - 3) * lh); };
      return null;
    }
    const r = checkSpec(sp, uploads), list = (xs) => `<ul>${xs.slice(0, 5).map((x) => `<li>${esc(x)}</li>`).join('')}${xs.length > 5 ? `<li>…and ${xs.length - 5} more</li>` : ''}</ul>`;
    const facts = `${r.scenes} scene${r.scenes === 1 ? '' : 's'} · ${r.assets} image${r.assets === 1 ? '' : 's'} · ${r.words} words · ~${mins(r.words)}`;
    st.classList.add(r.errors.length ? 'bad' : r.warnings.length ? 'warn' : 'ok');
    st.innerHTML = r.errors.length ? `✕ ${r.errors.length} problem${r.errors.length > 1 ? 's' : ''} · ${facts}${list(r.errors)}` : `✓ Ready to build · ${facts}${r.warnings.length ? list(r.warnings) : ''}`;
    return r.errors.length ? null : sp;
  }
  function validateJson() { W.jsonSpec = specStatus($('#wtJson').value, $('#wtJsonStat'), new Set(W.imgs.map((x) => x.name))); $('#wtBuildJson').disabled = !W.jsonSpec || W.busy; }
  let vT; $('#wtJson').addEventListener('input', () => { clearTimeout(vT); vT = setTimeout(() => { validateJson(); saveWt(); }, 250); });
  ['keyup', 'click', 'select', 'blur'].forEach((ev) => $('#wtJson').addEventListener(ev, (e) => { const t = e.target; W.caret = { s: t.selectionStart, e: t.selectionEnd }; }));
  function setJson(obj) { $('#wtJson').value = typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2); W.caret = null; validateJson(); saveWt(); $('#wtAdv').open = true; }
  const replaceOk = () => !$('#wtJson').value.trim() || confirm('Replace the JSON in the editor?');
  $('#wtFormat').onclick = () => { try { setJson(JSON.parse($('#wtJson').value)); } catch (e) { toast(`Cannot format: ${e.message}`); } };
  $('#wtTemplate').onclick = async () => {
    if (!replaceOk()) return; try { setJson(await (await fetch('/api/v1/walkthrough/template')).json()); toast('Blank template loaded. Replace each <placeholder>; delete scenes you do not need.'); } catch { toast('Could not load the template'); }
  };
  $('#wtUpload').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f || !replaceOk()) return;
    const t = await f.text(); try { setJson(JSON.parse(t)); toast(`${f.name} loaded`); } catch { setJson(t); toast(`${f.name} is not valid JSON yet. See the status line.`); }
  };
  // load an example: spec into the editor, settings into the form, its images into the tray in order of first use
  async function loadExample(name) {
    const ex = W.examples.find((x) => x.name === name); if (!ex) return;
    let sp; try { sp = await (await fetch(`/api/v1/walkthrough/examples/${encodeURIComponent(name)}`)).json(); } catch { return toast('Could not load the example'); }
    setJson(sp); setType(sp.type || 'walkthrough'); if (THEME_SW[sp.theme]) W.theme = sp.theme; renderThemes();
    $('#wt_title').value = sp.title || ''; $('#wt_subtitle').value = sp.subtitle || ''; $('#wt_footer').value = sp.footer || '';
    if (sp.voice?.name) { W.voice = { name: sp.voice.name }; if ($('#wtVoices').dataset.loaded) loadWtVoices(); }
    if (!$('#wtTranscript').value.trim()) $('#wtTranscript').value = sp.scenes.map((s) => s.narration || '').filter(Boolean).join('\n\n');
    const assets = sp.assets || {}, order = [], { files: all, alt } = assetFiles(sp);
    for (const s of sp.scenes) { const a = assets[s.image]; for (const f of [a?.upload, videoUpload(a)]) if (f && !order.includes(f)) order.push(f); }
    for (const f of all) if (!order.includes(f)) order.push(f);
    if (order.length) {
      toast(`Fetching ${order.length} image${order.length > 1 ? 's' : ''}…`);
      try {
        const files = await Promise.all(order.map(async (f) => { const r = await fetch(`/api/v1/walkthrough/examples/${encodeURIComponent(name)}/assets/${encodeURIComponent(f)}`); if (!r.ok) throw new Error(f); const b = await r.blob(); return new File([b], f, { type: b.type || (isClip(f) ? 'video/mp4' : 'image/png') }); }));
        clearTray(); addImages(files, order.map((f) => alt[f]));
      } catch (e) { toast(`Could not fetch example image ${e.message}`); }
    } else { clearTray(); renderTray(); }
    saveWt(); updateWt(); validateJson(); toast(`${ex.title}: ${sp.scenes.length} scenes and ${order.length} images loaded`);
  }
  $('#wtExample').onchange = (e) => { const n = e.target.value; e.target.value = ''; if (n && replaceOk()) { wtFrom(null); loadExample(n); }; };
  $('#wtExampleQuick').onclick = () => { const ex = W.examples.find((x) => x.name === 'walkthrough-expenses') || W.examples[0]; if (ex && replaceOk()) { wtFrom(null); loadExample(ex.name); }; };
  $('#wtBuildJson').onclick = () => {
    const sp = W.jsonSpec; if (!sp) return; const fd = new FormData();
    fd.append('mode', 'deck'); fd.append('spec', JSON.stringify(sp)); fd.append('styles', sp.theme || W.theme); fd.append('quality', wtQ());
    const used = new Set(assetFiles(sp).files.map(safeName));   // still images and video clips the spec names
    W.imgs.filter((im) => used.has(im.name)).forEach((im) => fd.append('asset', im.file, im.name));
    saveWt(); postDeck(fd, $('#wtBuildJson'), 'Uploading…');
  };

  // vector picker: search the icon + spot inventory, insert the name at the JSON cursor and copy it
  const vecPop = $('#vecPop'), vecBtn = $('#vecBtn'); let vecT;
  function toggleVec(on = vecPop.hidden) { vecPop.hidden = !on; vecBtn.setAttribute('aria-expanded', on); if (on) { $('#vecQ').focus(); if (!$('#vecList').childElementCount) searchVec(); } }
  async function searchVec() {
    const q = $('#vecQ').value.trim();
    try {
      const d = await (await fetch(`/api/v1/vectors?q=${encodeURIComponent(q)}&limit=40`)).json();
      $('#vecInfo').textContent = q ? `${d.results.length} match${d.results.length === 1 ? '' : 'es'}` : `${d.total.spots} spot illustrations · ${d.total.icons} icons`;
      $('#vecList').innerHTML = d.results.map((v) => `<li><button type="button" class="vec" role="option" data-n="${esc(v.name)}">${v.preview ? `<img src="${v.preview}" alt="" loading="lazy">` : '<span class="sp">spot</span>'}<b>${esc(v.name)}</b><small>${esc(v.tags || '')}</small></button></li>`).join('') || '<li class="hint">No vectors match. Try a broader word.</li>';
      $$('#vecList .vec').forEach((b) => (b.onclick = () => insertVector(b.dataset.n)));
    } catch { $('#vecInfo').textContent = 'Vector search is unavailable.'; }
  }
  async function insertVector(name) {
    const ta = $('#wtJson'), s = W.caret?.s ?? ta.value.length, e = W.caret?.e ?? s, inQuote = ta.value[s - 1] === '"';
    try { await navigator.clipboard.writeText(name); } catch {}
    ta.setRangeText(inQuote ? name : JSON.stringify(name), s, e, 'end'); W.caret = { s: ta.selectionStart, e: ta.selectionEnd };
    validateJson(); saveWt(); toast(`${name} inserted and copied`); toggleVec(false); ta.focus();
  }
  vecBtn.onclick = () => toggleVec(); $('#vecQ').addEventListener('input', () => { clearTimeout(vecT); vecT = setTimeout(searchVec, 180); });
  vecPop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); toggleVec(false); vecBtn.focus(); }
    const items = $$('#vecList .vec'), i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); items[Math.min(items.length - 1, i + 1)].focus(); }
    if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); i <= 0 ? $('#vecQ').focus() : items[i - 1].focus(); }
  });
  document.addEventListener('click', (e) => { if (!vecPop.hidden && !e.target.closest('.vec-wrap')) toggleVec(false); });

  // ---------------- jobs ----------------
  async function loadJobs() {
    const list = await (await fetch('/api/jobs')).json(); const sel = $('#jobPicker');
    sel.innerHTML = '<option value="">Recent jobs…</option>' + list.map((j) => `<option value="${j.id}">${esc(j.name)} · ${new Date(j.created).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${j.status}</option>`).join('');
    if (S.job) sel.value = S.job.id; if (sel.selectedIndex < 0) sel.value = '';
    JOBS = Array.isArray(list) ? list : []; renderMine();
  }
  // My videos: the caller's recent jobs as cards (the list API returns only your own jobs; admins see all)
  let JOBS = [], jobsAll = false;
  const MODE_LABEL = { song: 'Lyric film', voice: 'Voice-over explainer', script: 'Script film', deck: 'Walkthrough', walkthrough: 'Walkthrough' };
  function renderMine() {
    const g = $('#jobsGrid'), me = window.__me?.user, list = JOBS, shown = jobsAll ? list : list.slice(0, 8);
    $('#jobsCount').textContent = list.length ? `${list.length} recent` : '';
    $('#jobsMore').hidden = jobsAll || list.length <= 8; $('#jobsMore').textContent = `Show all ${list.length}`;
    if (!list.length) { g.innerHTML = '<p class="empty hint">No videos yet. Pick a starting point at the top of the page; your videos appear here.</p>'; return; }
    g.innerHTML = shown.map((j) => { const done = Object.values(j.renders || {}).filter((x) => x === 'done').length, busy = Object.values(j.renders || {}).some((x) => ['queued', 'rendering', 'packaging'].includes(x));
      const st = busy ? 'rendering' : done ? `${done} render${done > 1 ? 's' : ''}` : j.status, cls = j.status === 'error' ? 'bad' : busy ? 'busy' : done ? 'ok' : '';
      const when = new Date(j.created).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      return `<article class="jcard" data-cover="${done ? esc(j.id) : ''}" data-cover-url="${j.cover ? esc(j.cover) : ''}"><button type="button" class="vt-play j-cov" tabindex="-1" aria-hidden="true" data-job="${esc(j.id)}">${coverHtml({ kicker: MODE_LABEL[j.mode] || j.mode || 'video', title: j.name || 'Untitled', hue: hueOf(j.id), play: false })}</button><div class="j-top"><span class="j-mode mono">${esc(MODE_LABEL[j.mode] || j.mode || 'video')}</span><span class="j-st mono ${cls}">${esc(st)}</span></div>
        <h3>${esc(j.name || 'Untitled')}</h3>
        <p class="hint mono">${esc(when)}${j.meta?.duration ? ` · ${mmss(j.meta.duration)}` : ''}${j.api_key ? ` · via ${esc(j.api_key.name)}` : ''}${j.atlas?.agent ? ` · ${esc(j.atlas.agent)}` : ''}${j.atlas?.project_title ? ` · ${esc(j.atlas.project_title)}` : ''}${me && j.owner && j.owner !== me ? ` · ${esc(j.owner)}` : ''}</p>
        <button type="button" class="btn small" data-job="${esc(j.id)}" aria-label="Open ${esc(j.name || 'job')}">Open</button></article>`; }).join('');
    $$('[data-job]', g).forEach((b) => (b.onclick = () => openJob(b.dataset.job)));
    jobCovers();
  }
  const COVERS = {};   // job id -> cover URL (from GET /api/v1/jobs/<id>: renders[].poster, the designed cover JPG)
  let covIO = null;
  function jobCovers() {
    const put = (card, url) => { if (!url || $('img', card)) return; const b = $('.j-cov', card); b.insertAdjacentHTML('beforeend', `<img src="${esc(url)}" alt="" decoding="async" onerror="this.remove()" onload="this.classList.add('in')">`); };
    const load = async (card) => { const id = card.dataset.cover; if (!id) return;
      if (!(id in COVERS) && card.dataset.coverUrl) COVERS[id] = card.dataset.coverUrl;   // the jobs list gives it directly
      if (!(id in COVERS)) { COVERS[id] = null; try { const r = await fetch(`/api/v1/jobs/${id}`); if (r.ok) { const d = await r.json(); const x = (d.renders || []).find((y) => y.status === 'done' && y.poster); COVERS[id] = x ? sameOrigin(x.poster) : null; } } catch {} }
      put(card, COVERS[id]); };
    covIO?.disconnect();
    const cards = $$('#jobsGrid .jcard[data-cover]:not([data-cover=""])');
    if (!('IntersectionObserver' in window)) return cards.forEach(load);
    covIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { covIO.unobserve(e.target); load(e.target); } }), { rootMargin: '300px' });
    cards.forEach((c) => covIO.observe(c));
  }
  $('#jobsMore').onclick = () => { jobsAll = true; renderMine(); };
  const homeLink = (sel) => (e) => { e.preventDefault(); if (!$('#work').hidden) $('#newJob').click(); setTimeout(() => goSection(sel), 50); };
  $('#galleryLink').onclick = homeLink('#gallery'); $('#mineLink').onclick = homeLink('#mine');
  const setView = (work) => { document.body.classList.toggle('at-home', !work); document.body.classList.toggle('at-work', work); };
  $('#jobPicker').onchange = (e) => e.target.value && openJob(e.target.value);
  $('#newJob').onclick = () => { if (S.es) S.es.close(); S.job = null; history.pushState(null, '', '/'); $('#work').hidden = true; $('#start').hidden = false; setView(false); updateStart(); loadJobs(); };

  function openJob(id) {
    if (S.es) S.es.close();
    history.replaceState(null, '', `/#${id}`);
    $('#start').hidden = true; $('#work').hidden = false; setView(true); scrollToEl(document.body); $('#log').textContent = ''; S.renders = {}; S.selected.clear(); S.spec = null; S.specDirty = false; S.draftReport = null; S.writing = null;
    $('#audio').removeAttribute('src');
    const es = (S.es = new EventSource(`/api/jobs/${id}/events`));
    ['snapshot', 'stage', 'log', 'render', 'status', 'timeline', 'lines', 'spec'].forEach((t) => es.addEventListener(t, () => (S.lastEvent = Date.now())));
    es.addEventListener('snapshot', (e) => applySnapshot(JSON.parse(e.data)));
    es.addEventListener('stage', (e) => { const d = JSON.parse(e.data); S.job.stages[d.key] = d; renderRail(); });
    es.addEventListener('log', (e) => appendLog(JSON.parse(e.data).line));
    es.addEventListener('analysis', (e) => { S.analysis = JSON.parse(e.data); renderChips(); drawWave(); });
    es.addEventListener('waveform', (e) => { S.waveform = JSON.parse(e.data); $('.panel.song').hidden = false; $('#audio').src = `/jobs/${id}/audio/track.mp3?v=${Date.now()}`; drawWave(); });
    es.addEventListener('lines', (e) => { S.lines = JSON.parse(e.data); renderLines(); drawWave(); });
    es.addEventListener('timeline', (e) => { S.timeline = JSON.parse(e.data); renderCues(); drawWave(); renderChips(); renderReview(); });
    es.addEventListener('spec', (e) => { S.spec = JSON.parse(e.data); S.specDirty = false; S.job.needsDraft = false; if (S.deck) loadSpec(); renderReview(); renderChips(); });
    es.addEventListener('status', (e) => { const d = JSON.parse(e.data); S.job.status = d.status; if (d.error) S.job.error = d.error; renderRail(); renderChips(); updateRenderBtn(); renderStyles(); updateReviewBtn();
      if (S.deck) deckStatus(d.status); else if (d.status === 'ready') { S.preselect.forEach((n) => S.selected.add(n)); renderStyles(); updateRenderBtn(); toast(S.preselect.size ? `Timeline ready. ${S.preselect.size} picked style(s) selected.` : 'Timeline ready. Pick a style.'); } if (d.status === 'error') toast('Pipeline error. See the stage for details.'); });
    es.addEventListener('render', (e) => { const r = JSON.parse(e.data); S.renders[r.style] = r; renderRenders(); renderStyles(); updateReviewBtn(); });
    es.onerror = () => { $('#nowLine').textContent = 'Reconnecting to the pipeline…'; };
    setTimeout(async () => { if (S.job?.id === id || S.es !== es) return;   // no snapshot over the stream: load the job directly
      try { const r = await fetch(`/api/jobs/${id}?full`); if (r.ok && S.es === es && S.job?.id !== id) applySnapshot(await r.json()); } catch {} }, 3000);
    loadJobs();
  }
  // safety net for proxies that hold back or drop the event stream: while work is running and the stream has been quiet for 8 s,
  // fetch the job's snapshot and apply it (every 5 s until events flow again)
  setInterval(async () => {
    if (!S.job?.id || document.hidden) return;
    const busy = S.job.status === 'analysing' || Object.values(S.renders || {}).some((r) => ['queued', 'rendering', 'packaging'].includes(r.status) || r.extras === 'pending');
    if (!busy || Date.now() - (S.lastEvent || 0) < 8000) return;
    try { const r = await fetch(`/api/jobs/${S.job.id}?full`); if (r.ok) { const snap = await r.json(); if (snap.job?.id === S.job?.id) { S.polled = true; applySnapshot(snap); } } } catch {}
  }, 5000);
  function applySnapshot(s) {
    S.job = s.job; S.analysis = s.analysis; S.waveform = s.waveform;
    if (s.waveform && !$('#audio').src.includes(`/jobs/${s.job.id}/audio/track.mp3`)) $('#audio').src = `/jobs/${s.job.id}/audio/track.mp3`; S.lines = s.lines || []; S.timeline = s.timeline; S.renders = { ...(s.job.renders || {}) };
    $('#jobId').textContent = `job ${s.job.id} · ${{ song: 'song → lyric film', voice: 'voice-over → explainer', script: 'script → narration → explainer', deck: 'walkthrough → narrated slides', presenter: 'Academy presenter lesson (glass track)' }[s.job.mode || 'song']}`; $('#jobName').textContent = s.job.name;
    { const at = s.job.atlas, by = $('#jobBy'); if (by) { by.textContent = at ? `Made${at.agent ? ` by ${at.agent}` : ''}${at.project_title ? ` in ${at.project_title}` : ''}, through Atlas.` : ''; by.hidden = !at; } }
    const narr = (s.job.mode || 'song') !== 'song', deck = (S.deck = s.job.mode === 'deck');
    if (deck) { S.draftReport = s.job.draftReport || S.draftReport; loadSpec(); loadWtMeta(); }
    $('#reviewPanel').hidden = !deck; $$('.cols > .panel')[0].hidden = deck; $('.cols').classList.toggle('one', deck); $('details.more').hidden = deck;
    $('.panel.song').hidden = deck && !s.waveform;
    $('#stylePanel h2').textContent = deck ? 'Theme' : 'Style';
    $('#stylePanel .panel-head .hint').textContent = deck ? `Pick one or more of the ${jobThemes().length} themes. Preview plays the real video live, before any render.` : 'Pick one or more. Preview plays the real film live in your browser, before any render.';
    $$('.cols .panel-head h2')[0].textContent = narr ? 'Captions' : 'Lyrics'; $$('.cols .panel-head h2')[1].textContent = deck ? 'Scenes' : narr ? 'Storyboard' : 'Timeline';
    $('.song .panel-head h2').textContent = narr ? 'Narration map' : 'Song map';
    $$('.cols .panel > .hint')[0].textContent = narr ? 'One spoken line per row. Fix any misheard word and re-time: captions are re-aligned to the voice.' : 'One sung line per row. Fix wording here and re-time: timing is re-aligned to the audio. Rows marked ↻ repeat (chorus).';
    $('#log').textContent = (s.job.log || []).join('\n');
    const pres = s.job.mode === 'presenter'; $('#presPanel').hidden = !pres;   // presenter lessons: their own panel; no styles, lyrics or scene review
    if (pres) { $('.cols').hidden = true; $('#stylePanel').hidden = true; $('#reviewPanel').hidden = true; renderPresenter(); } else { $('.cols').hidden = false; $('#stylePanel').hidden = false; }
    renderRail(); renderChips(); renderLines(); renderCues(); renderStyles(); renderRenders(); drawWave(); updateRenderBtn(); renderReview();
  }

  // ---------------- Academy presenter lessons: plan, estimate, approval ----------------
  function renderPresenter() {
    const P = S.job.presenter || {}, plan = P.plan || {}, money = (v) => (v == null ? '–' : `$${Number(v).toFixed(2)}`);
    $('#presState').textContent = P.state ? `· ${P.state.replace(/_/g, ' ')}` : '';
    const rows = [['Narration', P.narration ? `${Math.round(P.narration.duration)} s · ${P.narration.paragraphs} paragraphs` : '–'], ['Lip-sync pieces', plan.on_screen != null ? `${plan.on_screen} on screen of ${plan.pieces} (${plan.generated_seconds} s generated)` : '–'],
      ['Estimate', plan.estimate_usd != null ? `${money(plan.estimate_usd)} first takes · about ${money(plan.estimate_with_rerolls_usd)} with re-rolls` : '–'], ['Budget', money(P.budget_usd)], ['Spent', money(P.spent_usd || 0)],
      ...(P.progress ? [['Now', `${P.progress.stage}: ${P.progress.detail || ''}`]] : []), ...(P.needs_review?.length ? [['Needs a look', `no take passed every gate: ${P.needs_review.join(', ')}`]] : []), ...(P.error ? [['Stopped', P.error]] : [])];
    $('#presPlan').innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    const can = ['awaiting_approval', 'stopped'].includes(P.state) && S.job.status === 'ready'; $('#presApprove').hidden = !can;
    if (can && !$('#presBudget').value && plan.estimate_with_rerolls_usd) $('#presBudget').value = Math.ceil(plan.estimate_with_rerolls_usd * 1.1);
    $('#presGo').disabled = !$('#presHeard').checked;
  }
  $('#presHeard')?.addEventListener('change', () => ($('#presGo').disabled = !$('#presHeard').checked));
  $('#presGo')?.addEventListener('click', async () => {
    const budget = Number($('#presBudget').value); $('#presGo').disabled = true; $('#presMsg').textContent = 'starting…';
    try { const r = await fetch(`/api/jobs/${S.job.id}/presenter/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ narration_approved: true, budget_usd: budget }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error || r.status); $('#presMsg').textContent = `approved: run ${d.presenter.run}, budget $${d.presenter.budget_usd}`; toast('Approved. Lip-sync is being generated.'); }
    catch (e) { $('#presMsg').textContent = String(e.message || e); $('#presGo').disabled = false; }
  });

  // ---------------- walkthrough jobs: spec review ----------------
  const busyRender = () => Object.values(S.renders).some((r) => ['queued', 'rendering', 'packaging'].includes(r.status));
  async function loadSpec() {
    const id = S.job?.id; if (!id || S.job.needsDraft) return renderReview();
    try {
      const r = await fetch(`/api/jobs/${id}/spec`);
      if (r.ok && S.job?.id === id) { const d = await r.json(); const sp = d && d.spec && !d.scenes ? d.spec : d; if (d?.draft_report) S.draftReport = d.draft_report; if (d?.writing) S.writing = d.writing; if (!S.specDirty) S.spec = sp; }
    } catch {}
    if (!S.draftReport && S.job?.stages?.draft?.status === 'done') try { const r = await fetch(`/jobs/${id}/content/draft-report.json`); if (r.ok) S.draftReport = await r.json(); } catch {}
    if (S.job?.id === id) { renderReview(true); renderChips(); renderStyles(); }
  }
  function deckStatus(st) {
    if (st === 'drafted') { S.job.needsDraft = false; loadSpec(); toast('Draft ready. Review each scene, then Build video.'); $('#reviewPanel').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (st === 'analysing') fetch(`/api/jobs/${S.job.id}`).then((r) => r.json()).then((s) => { if (S.job?.id === s.job.id) { S.job.stages = s.job.stages; renderRail(); } }).catch(() => {});
    else if (st === 'ready') toast(S.job.autoRender?.styles?.length ? `Video built. Rendering ${S.job.autoRender.styles.map((n) => themeInfo(n).title).join(', ')} now.` : 'Video built. Pick a theme to render.');
    renderReview();
  }
  function assetSrcMap() {   // asset id → thumbnail URL: this browser's upload, the built asset, or the asset's own URL / icon
    const m = {}, id = S.job.id, local = S.jobImgs[id];
    for (const sc of S.timeline?.scenes || []) if (sc.image?.src) { const f = sc.image.src.replace(/^(\.\.\/)+/, ''); m[f.split('/').pop().replace(/\.[^.]+$/, '')] = `/jobs/${id}/${f}`; }
    for (const [k, a] of Object.entries(S.spec?.assets || {})) {
      if (a?.upload && local?.has(safeName(a.upload))) m[k] = local.get(safeName(a.upload));
      else if (!m[k] && a?.upload) m[k] = `/jobs/${id}/assets/${encodeURIComponent(safeName(a.upload))}`;   // server falls back to the uploaded original before a build
      else if (!m[k]) m[k] = a?.url || (/^data:image\//.test(a?.data || '') ? a.data : '') || (/^icon:/.test(a?.vector || '') ? `/api/v1/vectors/icon/${a.vector.slice(5)}.svg` : '');
    }
    return m;
  }
  const sceneCues = (sc) => ['bullets', 'stats', 'steps', 'focus'].reduce((n, k) => n + (Array.isArray(sc[k]) ? sc[k].filter((x) => x?.cue).length : 0), 0) + (sc.diagram?.nodes || []).filter((x) => x?.cue).length;
  function sceneMeta(sc) {
    const n = (k, w) => (Array.isArray(sc[k]) && sc[k].length ? `${sc[k].length} ${w}${sc[k].length > 1 ? 's' : ''}` : ''), words = wc(sc.narration);
    return [sc.kicker && `kicker: ${sc.kicker}`, n('bullets', 'bullet'), n('steps', 'step'), n('stats', 'stat'), n('focus', 'callout'), sc.motion && sc.motion !== 'none' && `motion: ${sc.motion}`,
      sc.chart && `${sc.chart.kind || 'bar'} chart · ${(sc.chart.rows || []).length} rows`, sc.diagram && `${sc.diagram.layout || 'flow'} diagram · ${(sc.diagram.nodes || []).length} nodes`,
      sc.compare && 'compare', sc.quote?.by && `quote: ${sc.quote.by}`, sc.code && `code: ${sc.code.lang || 'text'}`, sc.cta?.text && `cta: ${sc.cta.text}`,
      words ? `${words} words · ~${Math.max(1, Math.round((words / 150) * 60))} s` : sc.duration ? `${sc.duration} s` : ''].filter(Boolean).join(' · ');
  }
  function fillRvTheme() {
    const sel = $('#rvTheme'), cur = S.spec?.theme || 'civic';
    sel.innerHTML = jobThemes().map((t) => `<option value="${esc(t.name)}"${t.name === cur ? ' selected' : ''}>Theme: ${esc(t.title)}</option>`).join(''); sel.disabled = !S.spec;
  }
  // writing findings (Simplified Technical English + plain spoken narration): {counts, findings[{level, rule, scene, field, text, fix}]}
  // placeholder / spec findings ("still has a template placeholder", field "spec") are not writing errors: they say the template is unfilled
  // spec findings carry group "spec" and a kind (placeholder, schema, asset, region, cue); older servers only had the rule text and field "spec"
  const isFill = (f) => f.kind ? f.kind === 'placeholder' : (/placeholder/i.test(f.rule || '') || f.field === 'spec');
  const isSpec = (f) => !isFill(f) && f.group === 'spec';
  const fillField = (f) => f.path || (String(f.rule || '').match(/"([^"]+)"/) || [])[1] || (f.field && f.field !== 'spec' ? f.field : '') || 'value';
  function fillHtml(fills) {
    const by = new Map(); for (const f of fills) { const k = f.scene && f.scene !== 'spec' ? f.scene : 'spec'; if (!by.has(k)) by.set(k, []); by.get(k).push(f); }
    const rows = [...by].map(([scene, fs]) => { const n = new Map(); for (const f of fs) { const x = fillField(f); n.set(x, (n.get(x) || 0) + 1); }
      return `<li><span class="mono">${scene === 'spec' ? 'top level' : `scene ${esc(scene)}`}</span> ${[...n].map(([x, k]) => `<code>${esc(x)}</code>${k > 1 ? ` ×${k}` : ''}`).join(', ')}</li>`; });
    return `<div class="rv-fill"><p class="hint warn"><b>Fill the template first: ${fills.length} value${fills.length === 1 ? '' : 's'} still say${fills.length === 1 ? 's' : ''} FILL:</b> Replace each with your facts in the JSON. The writing checks run once no placeholders are left.</p>
      <ul class="rv-issues rv-fill-list">${rows.join('')}</ul></div>`;
  }
  // data classification notices (group "data", pipeline/classification.py): Protected A with narration (a notice), Protected B (needs the
  // content owner's approval: external_processing_ok), above Protected B (MVAI may not process it)
  function dataHtml(ds) {
    return ds.map((f) => {
      const stop = f.level === 'error', approve = stop && /external_processing_ok/.test(f.fix || '');
      return `<div class="rv-data ${stop ? 'stop' : f.level}"><p><b>${stop ? 'Data classification: the build stops' : f.level === 'warn' ? 'Data notice' : 'Data classification'}</b> ${esc(f.rule || '')}</p>
        ${f.fix ? `<p class="hint">${esc(f.fix)}</p>` : ''}${approve ? '<button type="button" class="btn small" data-approve-external>Approve ElevenLabs / image generation outside Canada (content owner)</button>' : ''}</div>`;
    }).join('');
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-approve-external]')) return;
    try { const sp = JSON.parse($('#wtJson').value); sp.external_processing_ok = true; setJson(sp); toast('Recorded: "external_processing_ok": true. Check again before you build.'); }
    catch { toast('Open the spec JSON first, then add "external_processing_ok": true'); }
  });
  function writingHtml(w, note) {
    if (!w || !w.findings) return '';
    const datas = w.findings.filter((f) => f.group === 'data');
    if (datas.length) return dataHtml(datas) + writingHtml({ ...w, findings: w.findings.filter((f) => f.group !== 'data') }, note);
    const fills = w.findings.filter(isFill), specs = w.findings.filter(isSpec), rest = w.findings.filter((f) => !isFill(f) && !isSpec(f));
    const c = w.by_group?.writing ? { ...w.by_group.writing } : { ...(w.counts || {}) };   // the counts are for writing only
    if (!w.by_group?.writing) for (const f of [...fills, ...specs]) if (c[f.level] > 0) c[f.level]--;
    const specHtml = specs.length ? `<div class="rv-fill"><p class="hint warn"><b>Spec: ${specs.length} problem${specs.length === 1 ? '' : 's'} to fix before building</b></p><ul class="rv-issues rv-fill-list">${specs.map((f) => `<li><span class="mono">${esc(f.scene && f.scene !== 'spec' ? `scene ${f.scene}` : 'top level')}${f.path || f.field ? ` · ${esc(f.path || f.field)}` : ''}</span> ${esc(f.rule || '')}${f.fix ? ` <span class="hint">→ ${esc(f.fix)}</span>` : ''}</li>`).join('')}</ul></div>` : '';
    if (specs.length) return specHtml + writingHtml({ ...w, findings: [...fills, ...rest], counts: c, by_group: { writing: c } }, note);
    const list = rest.filter((f) => f.level !== 'info'), info = rest.length - list.length;
    if (fills.length) return fillHtml(fills) + (list.length ? writingHtml({ ...w, findings: rest, counts: c }, note) : '');
    if (!list.length) return `<p class="hint ok">Writing checks passed: Simplified Technical English and plain spoken narration${info ? ` (${info} note${info > 1 ? 's' : ''} on passive voice or acronyms to read over)` : ''}.</p>`;
    const groups = []; const by = new Map();   // one row per sentence, listing every rule it breaks
    for (const f of list) { const k = `${f.scene}|${f.field}|${f.text}`; if (!by.has(k)) { const g = { ...f, rules: [] }; by.set(k, g); groups.push(g); } const g = by.get(k); g.rules.push(f); if (f.level === 'error') g.level = 'error'; }
    const where = (g) => [g.scene && `scene ${g.scene}`, g.path || g.field].filter(Boolean).map(esc).join(' · ');
    const row = (g) => `<li class="${g.level}">${where(g) ? `<span class="mono">${where(g)}</span> ` : ''}${g.text ? `“${esc(g.text)}”` : ''}${g.text || where(g) ? '<br>' : ''}${g.rules.map((f) => `<b class="${f.level}">${esc(f.rule)}</b>${String(f.fix || '').trim() ? ` <i>→ ${esc(f.fix)}</i>` : ''}`).join(' · ')}</li>`;
    const ui = (note || '').startsWith('Narration is your words') ? 'Narration is your words, voiced as written: these are reported, not changed. Fix them in the scenes below, or draft again with “Rewrite in plain English”.' : note;
    return `<p class="hint${c.error ? ' warn' : ''}"><b>Writing: ${c.error || 0} error${c.error === 1 ? '' : 's'}, ${c.warn || 0} warning${c.warn === 1 ? '' : 's'}.</b> ${esc(ui || 'Errors break Simplified Technical English (long sentences, dashes); fix them in the narration before you build.')}</p>
      <ul class="rv-issues rv-writing-list">${groups.slice(0, 6).map(row).join('')}</ul>${groups.length > 6 ? `<details><summary>${groups.length - 6} more sentences</summary><ul class="rv-issues rv-writing-list">${groups.slice(6).map(row).join('')}</ul></details>` : ''}`;
  }
  $('#wtCheck').onclick = async () => {
    const out = $('#wtCheckOut'); let sp; try { sp = JSON.parse($('#wtJson').value); } catch { return toast('Fix the JSON first (see the status line).'); }
    try { const r = await fetch('/api/v1/walkthrough/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ spec: sp }) }); const d = await r.json(); if (!r.ok) throw new Error(d.error);
      out.innerHTML = writingHtml(d); out.hidden = false; } catch (e) { toast(`Check failed: ${e.message}`); }
  };
  function renderReport() {
    const r = S.draftReport, w = r?.writing || S.writing, box = $('#rvReport'); box.hidden = !r && !w; if (!r && !w) return;
    if (!r) { box.innerHTML = writingHtml(w); return; }
    const plain = r.edit === 'plain', cov = Math.round((r.coverage ?? 0) * 100), issues = r.remaining_issues || [];
    box.innerHTML = `<div class="rv-chips">${plain ? '<span class="chip"><b>Rewritten</b> in plain English</span>' : `<span class="chip${cov < 95 ? ' warn' : ''}"><b>${cov}%</b> of the transcript spoken</span>`}<span class="chip"><b>${r.images ?? 0}</b> image${r.images === 1 ? '' : 's'} matched</span><span class="chip"><b>${r.scenes ?? 0}</b> scenes drafted</span>${r.model ? `<span class="chip">${esc(r.model)}</span>` : ''}</div>
      ${issues.length ? `<p class="hint warn"><b>${issues.length} issue${issues.length > 1 ? 's' : ''} left after the repair pass.</b> Fix them below or in the JSON.</p><ul class="rv-issues">${issues.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
        : `<p class="hint ok">All draft checks passed: ${plain ? 'every fact kept' : 'verbatim narration'}, every image used in order, every cue found in its narration.</p>`}${writingHtml(r.writing, r.writing?.note)}`;
  }
  function updateReviewBtn() {
    if (!S.deck) return; const b = $('#rvBuild'), st = S.job?.status, busy = st === 'analysing' || busyRender();
    b.disabled = !S.spec?.scenes || busy;
    b.textContent = busy ? (st === 'analysing' ? (S.job.needsDraft ? 'Drafting…' : 'Building…') : 'Rendering…') : st === 'drafted' ? 'Build video' : S.specDirty ? 'Rebuild with edits' : 'Rebuild video';
    $('#rvHint').textContent = st === 'drafted' ? 'The AI draft, scene by scene. Fix wording, retitle, or move images between scenes, then Build video. Narration is spoken exactly as written.'
      : S.job?.needsDraft ? 'Claude is drafting the spec from your transcript and images.' : 'The spec this video is built from. Edit and rebuild: narration that did not change keeps its recorded voice.';
  }
  function markDirty(li) { S.specDirty = true; li?.classList.add('dirty'); updateReviewBtn(); rvInfo(); }
  function rvInfo() { const sp = S.spec; if (!sp?.scenes) return ($('#rvInfo').textContent = ''); const w = sp.scenes.reduce((n, x) => n + wc(x.narration), 0); $('#rvInfo').textContent = `${sp.scenes.length} scenes · ${w} words · ~${mins(w)}${S.specDirty ? ' · edited' : ''}`; }
  function renderReview(force) {
    if (!S.deck || !S.job) return; const sp = S.spec, list = $('#rvList');
    fillRvTheme(); updateReviewBtn(); renderReport(); rvInfo();
    if (!sp?.scenes) { list.innerHTML = `<li class="hint rv-wait">${S.job.needsDraft && S.job.status !== 'error' ? '<span class="spin" aria-hidden="true"></span>Claude is drafting: reading each image, splitting the transcript into scenes and matching them. This takes a minute or two.' : 'The spec appears here once it is ready.'}</li>`; return; }
    if (!force && list.contains(document.activeElement) && +list.dataset.n === sp.scenes.length) return;   // never clobber an edit in progress
    const urls = assetSrcMap(), assets = sp.assets || {}, ids = Object.keys(assets); list.dataset.n = sp.scenes.length;
    list.innerHTML = sp.scenes.map((sc, i) => {
      const cap = sc.image || sc.type === 'image' || sc.type === 'split', a = assets[sc.image], url = sc.image ? urls[sc.image] : '', nc = sceneCues(sc);
      const opts = ids.map((k) => { const w = sp.scenes.findIndex((x, j) => j !== i && x.image === k); const a2 = assets[k] || {}, lbl = a2.upload || (a2.generate ? 'AI illustration' : a2.vector || a2.kind || '');
        return `<option value="${esc(k)}"${k === sc.image ? ' selected' : ''}>${esc(lbl ? `${lbl} · ${k}` : k)}${w >= 0 ? ` (scene ${w + 1}: swap)` : ''}</option>`; }).join('');
      return `<li class="rv" data-i="${i}">
        <div class="rv-n"><span class="mono">${String(i + 1).padStart(2, '0')}</span><span class="ty ty-${esc(sc.type)}">${esc(sc.type)}</span>${nc ? `<span class="mono rv-cues" title="Reveals and callouts timed to phrases in the narration">${nc} cue${nc > 1 ? 's' : ''}</span>` : ''}</div>
        <div class="rv-body"><input class="rv-title" data-k="title" value="${esc(sc.title || '')}" placeholder="${sc.type === 'image' || sc.type === 'quote' ? 'Title (optional)' : 'Title'}" aria-label="Scene ${i + 1} title">
          <textarea class="rv-nar" data-k="narration" rows="${Math.min(8, Math.max(2, Math.ceil(String(sc.narration || '').length / 80)))}" placeholder="${sc.type === 'chapter' ? 'No narration: a short chapter card' : 'Narration, spoken exactly as written'}" aria-label="Scene ${i + 1} narration">${esc(sc.narration || '')}</textarea>
          <p class="rv-meta">${esc(sceneMeta(sc))}${sc.focus?.length && sc._moved ? ' · <span class="warn">callouts were drawn on the previous image: check them</span>' : ''}</p></div>
        <div class="rv-img">${cap ? `${url ? `<img src="${esc(url)}" alt="${esc(a?.alt || '')}" loading="lazy">` : `<span class="rv-ph">${esc(a ? a.upload || (a.generate ? 'AI illustration' : a.vector || sc.image) : 'no image')}</span>`}
          <label class="sr" for="rvImg${i}">Image for scene ${i + 1}</label><select id="rvImg${i}" class="rv-sel" title="Move an image here; the scene that had it gets this one">${sc.image ? '' : '<option value="" selected>Choose an image…</option>'}${opts}</select>` : ''}</div></li>`;
    }).join('');
  }
  $('#rvList').addEventListener('input', (e) => {
    const el = e.target, li = el.closest('.rv'), k = el.dataset.k; if (!li || !k || !S.spec) return; const sc = S.spec.scenes[+li.dataset.i];
    if (k === 'title' && !el.value.trim()) delete sc.title; else sc[k] = el.value;
    if (k === 'narration') $('.rv-meta', li).textContent = sceneMeta(sc); markDirty(li);
  });
  $('#rvList').addEventListener('change', (e) => {
    const sel = e.target.closest('.rv-sel'); if (!sel || !S.spec) return; const i = +sel.closest('.rv').dataset.i, sp = S.spec, sc = sp.scenes[i], prev = sc.image, to = sel.value;
    const j = sp.scenes.findIndex((x, k) => k !== i && x.image === to);
    sc.image = to; sc._moved = true; if (j >= 0 && prev) { sp.scenes[j].image = prev; sp.scenes[j]._moved = true; }
    markDirty(); renderReview(true); $(`#rvImg${i}`)?.focus();
    toast(j >= 0 && prev ? `Swapped images between scenes ${i + 1} and ${j + 1}` : `Scene ${i + 1} now shows ${to}`);
  });
  const cleanSpec = (sp) => JSON.parse(JSON.stringify(sp, (k, v) => (k === '_moved' ? undefined : v)));
  $('#rvTheme').onchange = (e) => { if (!S.spec) return; S.spec.theme = e.target.value; markDirty(); renderStyles(); };
  $('#rvDownload').onclick = () => {
    if (!S.spec) return toast('No spec yet');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(cleanSpec(S.spec), null, 2)], { type: 'application/json' }));
    a.download = `${(S.job.name || 'walkthrough').replace(/[^\w-]+/g, '-').toLowerCase()}.spec.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#rvBuild').onclick = async () => {
    const sp = cleanSpec(S.spec), chk = checkSpec(sp, null); if (chk.errors.length) return toast(`Fix first: ${chk.errors[0]}`);
    const theme = $('#rvTheme').value || sp.theme || 'civic', b = $('#rvBuild'); sp.theme = theme; b.disabled = true; b.textContent = 'Starting…';
    try {
      const r = await fetch(`/api/jobs/${S.job.id}/spec`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ spec: sp, themes: [theme], quality: $('input[name=q]:checked').value }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { S.spec = sp; S.specDirty = false; S.job.needsDraft = false; S.job.autoRender = { styles: [theme] }; $$('#rvList .rv.dirty').forEach((x) => x.classList.remove('dirty')); toast(`Building: voice per scene, mix, timeline, then the ${themeInfo(theme).title} render`); }
      else toast(d.error || 'Could not start the build');
    } catch { toast('Could not reach the server'); }
    updateReviewBtn(); rvInfo();
  };
  $('.rv-raw').addEventListener('toggle', (e) => { if (e.target.open && S.spec) { $('#rvJson').value = JSON.stringify(cleanSpec(S.spec), null, 2); specStatus($('#rvJson').value, $('#rvJsonStat'), null); } });
  $('#rvJson').addEventListener('input', () => specStatus($('#rvJson').value, $('#rvJsonStat'), null));
  $('#rvApplyJson').onclick = () => { const sp = specStatus($('#rvJson').value, $('#rvJsonStat'), null); if (!sp) return toast('Fix the JSON first (see the status line)'); S.spec = sp; markDirty(); renderReview(true); renderStyles(); toast('JSON applied to the scene list'); };

  // ---------------- pipeline rail ----------------
  // the order the server runs each mode's stages (app/server.mjs STAGE_SETS). A job read back from the database comes with its stages
  // in jsonb key order (shortest key first), so the rail never trusts the object's own order.
  const STAGE_ORDER = {
    song: ['upload', 'decode', 'beats', 'waveform', 'transcribe', 'lines', 'timeline', 'render', 'package'],
    voice: ['upload', 'decode', 'transcribe', 'mix', 'rhythm', 'lines', 'storyboard', 'render', 'package'],
    script: ['upload', 'voice', 'mix', 'rhythm', 'lines', 'storyboard', 'render', 'package'],
    deck: ['upload', 'draft', 'validate', 'assets', 'voice', 'mix', 'timeline', 'render', 'package'] };
  const stageKeys = (st, mode) => { const o = STAGE_ORDER[mode] || STAGE_ORDER.song, ks = Object.keys(st || {});
    return [...o.filter((k) => ks.includes(k)), ...ks.filter((k) => !o.includes(k))]; };
  function renderRail() {
    const st = S.job.stages, keys = stageKeys(st, S.job.mode || 'song');
    $('#rail').innerHTML = keys.map((k, i) => { const s = st[k]; const pct = s.status === 'done' ? 100 : s.pct || 0;
      return `<li class="stage" data-s="${s.status}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="dot" aria-hidden="true"></span><span class="t">${esc(s.label)}</span><span class="d">${esc(s.status === 'running' && s.detail ? s.detail : s.status === 'pending' ? 'waiting' : [s.detail, s.ms != null ? fmtMs(s.ms) : ''].filter(Boolean).join(' · '))}</span><span class="bar" style="width:${s.status === 'running' ? pct : s.status === 'done' ? 100 : 0}%"></span></li>`; }).join('');
    const run = keys.find((k) => st[k].status === 'running');
    $('#nowLine').textContent = run ? `▸ ${st[run].label}${st[run].detail ? ': ' + st[run].detail : ''}` : S.job.status === 'drafted' ? '✓ Draft ready. Review the scenes below, then Build video.' : S.job.status === 'ready' ? (S.deck ? '✓ Built. Choose a theme below and render.' : '✓ Analysis complete. Choose a style below.') : S.job.status === 'error' ? `✕ ${S.job.error || 'error'}` : '';
  }
  function renderChips() {
    const a = S.analysis, t = S.timeline, out = [];
    if (S.deck) {
      if (t?.scenes) out.push(`<span class="chip"><b>${fmt(t.duration)}</b> length</span>`, `<span class="chip"><b>${t.scenes.length}</b> scenes</span>`, `<span class="chip"><b>${(t.chapters || []).length}</b> chapters</span>`, `<span class="chip"><b>${t.scenes.filter((x) => x.image).length}</b> image scenes</span>`);
      else if (S.spec?.scenes) { const w = S.spec.scenes.reduce((n, x) => n + wc(x.narration), 0); out.push(`<span class="chip"><b>${S.spec.scenes.length}</b> scenes</span>`, `<span class="chip"><b>~${mins(w)}</b> narration</span>`); }
      if (S.job?.status === 'drafted') out.push('<span class="chip"><b>draft</b> awaiting review</span>');
      $('#chips').innerHTML = out.join(''); return;
    }
    if (a) out.push(`<span class="chip"><b>${fmt(a.duration)}</b> length</span>`, `<span class="chip"><b>${Math.round(a.bpm)}</b> BPM</span>`, `<span class="chip"><b>${a.beats.length}</b> beats</span>`, `<span class="chip"><b>${a.sections.length}</b> sections</span>`);
    if (S.lines.length) out.push(`<span class="chip"><b>${S.lines.length}</b> lines</span>`);
    if (t) out.push(`<span class="chip"><b>${t.cues.length}</b> cues</span>`);
    $('#chips').innerHTML = out.join('');
  }
  function appendLog(line) { const l = $('#log'); l.textContent += (l.textContent ? '\n' : '') + line; l.scrollTop = l.scrollHeight; }

  // ---------------- song map ----------------
  const cv = $('#wave'), audio = $('#audio');
  const CUE_COL = { title: '--ok', lyric: '--ink', fact: '--acc', facts: '--acc', caption: '--mute', cta: '--acc', chapter: '--ok', image: '--ink', split: '--ink', stats: '--acc', chart: '--acc' };
  const cueList = () => S.timeline?.cues || (S.timeline?.scenes || []).map((sc) => ({ type: sc.type, t0: sc.t0, t1: sc.t1, text: sc.title || sc.kicker || sc.type }));
  function drawWave() {
    if ($('#work').hidden) return;
    const css = getComputedStyle(document.documentElement), C = (v) => css.getPropertyValue(v).trim();
    const W = (cv.width = cv.clientWidth * devicePixelRatio), H = (cv.height = 220 * devicePixelRatio), g = cv.getContext('2d'), k = devicePixelRatio;
    g.clearRect(0, 0, W, H);
    const dur = S.analysis?.duration || S.waveform?.duration || 1, x = (t) => (t / dur) * W;
    const top = 8 * k, wh = 112 * k, mid = top + wh / 2, laneL = 132 * k, laneC = 158 * k, laneB = 196 * k;
    if (S.analysis) {   // sections
      const s = S.analysis.sections.concat([dur]);
      for (let i = 0; i < s.length - 1; i++) { g.fillStyle = C(i % 2 ? '--sec-b' : '--sec-a'); g.fillRect(x(s[i]), 0, x(s[i + 1]) - x(s[i]), laneL - 6 * k); }
    }
    if (S.waveform) {
      const p = S.waveform.peaks, r = S.waveform.rms, n = p.length, bw = W / n; g.fillStyle = C('--wave');
      for (let i = 0; i < n; i++) { const h = p[i] * wh * 0.48; g.globalAlpha = 0.28; g.fillRect(i * bw, mid - h, Math.max(1, bw - 0.4), h * 2); const hr = r[i] * wh * 0.48; g.globalAlpha = 0.85; g.fillRect(i * bw, mid - hr, Math.max(1, bw - 0.4), hr * 2); }
      g.globalAlpha = 1;
    } else { g.fillStyle = C('--line'); g.fillRect(0, mid - 1, W, 2); }
    if (S.analysis) {   // beats / downbeats
      g.fillStyle = C('--ink');
      for (const b of S.analysis.beats) { g.globalAlpha = 0.18; g.fillRect(x(b), top + wh + 2 * k, 1 * k, 5 * k); }
      g.globalAlpha = 0.7; for (const b of S.analysis.downbeats) g.fillRect(x(b), top + wh + 2 * k, 1.5 * k, 10 * k);
      g.globalAlpha = 1;
    }
    // words (dots) + lines (bars)
    g.fillStyle = C('--acc');
    for (const l of S.lines) { for (const w of l.words || []) { g.beginPath(); g.arc(x(w.s), laneL + 6 * k, 2 * k, 0, 7); g.fill(); } }
    g.globalAlpha = 0.25; for (const l of S.lines) g.fillRect(x(l.t0), laneL + 2 * k, Math.max(2, x(l.t1) - x(l.t0)), 8 * k); g.globalAlpha = 1;
    // cues lane
    if (S.timeline) {
      g.font = `600 ${10 * k}px ${C('--ui') || 'sans-serif'}`; g.textBaseline = 'middle';
      for (const c of cueList()) {
        const y = c.type === 'caption' ? laneB : laneC, h = c.type === 'caption' ? 14 * k : 30 * k, x0 = x(c.t0), w = Math.max(2, x(c.t1) - x0 - 1.5 * k);
        g.fillStyle = C(CUE_COL[c.type] || '--mute'); g.globalAlpha = c.type === 'lyric' ? (c.hero ? 0.85 : 0.55) : 0.9; g.fillRect(x0, y, w, h); g.globalAlpha = 1;
        const label = c.type === 'lyric' ? (c.hero ? 'chorus' : 'verse') : c.type === 'caption' ? c.text : c.big || c.text || c.type;
        if (w > 40 * k) { g.save(); g.beginPath(); g.rect(x0, y, w, h); g.clip(); g.fillStyle = c.type === 'lyric' || c.type === 'cta' ? C('--bg') : C('--bg'); g.fillText(String(label).replace('|', ' ').slice(0, 40), x0 + 5 * k, y + h / 2); g.restore(); }
      }
    }
    // playhead
    if (audio.duration) { g.fillStyle = C('--acc'); g.fillRect(x(audio.currentTime), 0, 2 * k, H); }
  }
  window.addEventListener('resize', drawWave);
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', drawWave);
  cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), d = S.analysis?.duration; if (!d) return; audio.currentTime = ((e.clientX - r.left) / r.width) * d; if (audio.paused) audio.play().catch(() => {}); });
  cv.addEventListener('mousemove', (e) => {
    const r = cv.getBoundingClientRect(), d = S.analysis?.duration, tip = $('#tip'); if (!d) return; const t = ((e.clientX - r.left) / r.width) * d;
    const cue = cueList().filter((c) => t >= c.t0 && t < c.t1).map((c) => `${c.type}${c.type === 'lyric' ? '' : ': ' + (c.big || c.text || '').replace('|', ' ')}`).join(' · ');
    const line = S.lines.find((l) => t >= l.t0 - 0.1 && t <= l.t1 + 0.2);
    tip.innerHTML = `${fmt(t)}.${String(Math.floor((t % 1) * 10))}${line ? `<br>“${esc(line.text)}”` : ''}${cue ? `<br>${esc(cue)}` : ''}`; tip.hidden = false;
    tip.style.left = `${Math.min(r.width - 140, Math.max(140, e.clientX - r.left))}px`;
  });
  cv.addEventListener('mouseleave', () => ($('#tip').hidden = true));
  $('#play').onclick = () => (audio.paused ? audio.play().catch(() => toast('The audio is not ready yet.')) : audio.pause());
  audio.addEventListener('play', () => ($('#play').textContent = '❚❚')); audio.addEventListener('pause', () => ($('#play').textContent = '▶'));
  (function tick() { if (!audio.paused || tick.last !== audio.currentTime) { tick.last = audio.currentTime; $('#clock').textContent = `${fmt(audio.currentTime)} / ${fmt(S.analysis?.duration || audio.duration)}`; drawWave(); highlightLine(); } requestAnimationFrame(tick); })();
  function highlightLine() { const t = audio.currentTime; $$('.line').forEach((el) => el.classList.toggle('now', t >= +el.dataset.t0 && t <= +el.dataset.t1 + 0.2)); }

  // ---------------- lyrics + cues ----------------
  function renderLines() {
    $('#lines').innerHTML = S.lines.length ? S.lines.map((l) => `<div class="line${l.confidence < 0.5 ? ' low' : ''}" data-t0="${l.t0}" data-t1="${l.t1}"><span class="ts">${fmt(l.t0)}.${String(Math.floor((l.t0 % 1) * 10))}</span><span class="rp" title="${l.chorus ? 'repeats: chorus' : ''}">${l.chorus ? '↻' : ''}</span><span class="tx">${esc(l.text)}</span></div>`).join('')
      : `<p class="hint">${S.job?.stages?.transcribe?.status === 'skipped' ? 'Instrumental: no lyrics. Facts and titles carry the film.' : 'Lyrics appear here once transcription finishes.'}</p>`;
    $('#linesInfo').textContent = S.lines.length ? `${S.lines.length} lines · ${S.lines.filter((l) => l.chorus).length} repeat` : '';
    $$('.line').forEach((el) => (el.onclick = () => { audio.currentTime = +el.dataset.t0; audio.play().catch(() => {}); }));
  }
  $('#editLyrics').onclick = () => {
    const ed = $('#lyricEdit'), on = ed.hidden; ed.hidden = !on; $('#lines').hidden = on; $('#retime').hidden = !on; $('#editLyrics').textContent = on ? 'Cancel' : 'Edit lyrics';
    if (on) { ed.value = S.lines.map((l) => l.text).join('\n'); ed.focus(); }
  };
  $('#retime').onclick = async () => {
    const btn = $('#retime'); btn.disabled = true; btn.textContent = 'Re-timing…';
    const r = await fetch(`/api/jobs/${S.job.id}/content`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lyrics: $('#lyricEdit').value }) });
    btn.disabled = false; btn.textContent = 'Re-time & rebuild timeline';
    if (r.ok) { $('#editLyrics').click(); toast('Lyrics re-timed and timeline rebuilt'); } else toast((await r.json()).error || 'Could not rebuild');
  };
  function renderCues() {
    if (S.deck) return renderScenes();
    const T = S.timeline; if (!T) { $('#cues').innerHTML = '<p class="hint">The timeline is built after the lyrics.</p>'; return; }
    $('#cues').innerHTML = T.cues.map((c) => {
      const tx = c.type === 'lyric' ? `${c.hero ? '<b>chorus</b> · ' : ''}${esc(c.lines[0]?.text || '')}${c.lines.length > 1 ? ` <small>+${c.lines.length - 1} lines</small>` : ''}` : c.type === 'facts' ? c.items.map((i) => esc(i.big)).join(' · ') : `${esc((c.big || c.text || '').replace('|', ' '))}${c.label ? ` <small>${esc(c.label)}</small>` : ''}${c.date ? ` <small>${esc(c.date)}</small>` : ''}`;
      return `<li class="cue" data-t="${c.t0}"><span class="ts">${fmt(c.t0)}–${fmt(c.t1)}</span><span class="ty ty-${c.type}">${c.type}</span><span class="tx">${tx}</span></li>`; }).join('');
    $('#cueInfo').textContent = `${T.cues.length} cues`;
    const u = T.unused || {}, n = (u.facts || []).length + (u.captions || []).length;
    $('#unused').hidden = !n; $('#unused').textContent = n ? `${n} item(s) from the brief did not fit into gaps in this song: ${[...(u.facts || []).map((f) => f.big), ...(u.captions || [])].join(' · ')}` : '';
    $$('.cue').forEach((el) => (el.onclick = () => { audio.currentTime = +el.dataset.t; audio.play().catch(() => {}); }));
  }

  // walkthrough jobs: the compiled scenes (timeline.scenes) in place of the cue list
  function renderScenes() {
    const T = S.timeline, id = S.job.id; $('#unused').hidden = true;
    if (!T?.scenes) { $('#cues').innerHTML = `<p class="hint">${S.job.status === 'drafted' ? 'Scenes get their timings once you build the video.' : 'Scenes appear here with their timings once the build compiles the timeline.'}</p>`; $('#cueInfo').textContent = ''; return; }
    $('#cues').innerHTML = T.scenes.map((sc, i) => {
      const src = sc.image?.src ? `/jobs/${id}/${sc.image.src.replace(/^(\.\.\/)+/, '')}` : '', words = (sc.words || []).slice(0, 14).map((w) => w.w).join(' ');
      return `<li class="cue scn" data-t="${sc.t0}"><span class="ts">${String(i + 1).padStart(2, '0')} · ${fmt(sc.t0)}–${fmt(sc.t1)}</span><span class="ty ty-${esc(sc.type)}">${esc(sc.type)}</span>
        <span class="tx">${src ? `<img src="${src}" alt="" loading="lazy">` : ''}<span>${sc.title ? `<b>${esc(String(sc.title).replace('|', ' '))}</b> ` : ''}<small>${esc(words)}${(sc.words || []).length > 14 ? '…' : ''}</small></span></span></li>`; }).join('');
    $('#cueInfo').textContent = `${T.scenes.length} scenes · ${(T.chapters || []).length} chapters · ${fmt(T.duration)}`;
    const w = T.warnings || []; $('#unused').hidden = !w.length; $('#unused').textContent = w.length ? `${w.length} build warning(s): ${w.join(' · ')}` : '';
    $$('.cue').forEach((el) => (el.onclick = () => { if (!audio.src) return; audio.currentTime = +el.dataset.t; audio.play().catch(() => {}); }));
  }

  // ---------------- styles ----------------
  async function loadStyles() { S.styles = await (await fetch('/api/styles')).json(); renderStyles(); renderGallery(); if (typeof CAT !== 'undefined' && CAT) renderMore(); }
  const styleInfo = (n) => (S.deck ? themeInfo(n) : S.styles.find((s) => s.name === n));
  function renderThemeCards() {
    $('#styles').innerHTML = jobThemes().map((t) => { const r = S.renders[t.name], on = S.selected.has(t.name), c = THEME_SW[t.name] || THEME_SW.civic, ex = W.examples.find((x) => x.theme === t.name && x.poster);
      return `<div class="style deck-theme${on ? ' sel' : ''}" role="checkbox" aria-checked="${on}" tabindex="0" data-n="${esc(t.name)}">
        ${ex ? `<img src="${ex.poster}" alt="" loading="lazy">` : swatch(t.name)}<span class="ck" aria-hidden="true">${on ? '✓' : ''}</span>
        <button class="pv" type="button" data-pv="${esc(t.name)}">Live preview</button>
        <div class="m"><span class="nm">${esc(t.title)}${S.spec?.theme === t.name ? '<span class="tag">spec theme</span>' : ''}</span><span class="pt">${esc(t.pitch)}</span><span class="sw">${[c.b, c.s, c.i, c.a].map((h) => `<i style="background:${h}"></i>`).join('')}</span></div>
        ${r ? `<span class="done chip">${esc(r.status)}</span>` : ''}</div>`; }).join('');
  }
  function renderStyles() {
    if (!S.deck && !S.styles.length) return;
    if (S.deck) renderThemeCards();
    else $('#styles').innerHTML = S.styles.map((s) => { const r = S.renders[s.name];
      return `<div class="style${S.selected.has(s.name) ? ' sel' : ''}" role="checkbox" aria-checked="${S.selected.has(s.name)}" tabindex="0" data-n="${s.name}">
        ${s.thumb ? `<img src="${s.thumb}" alt="" loading="lazy">` : '<img alt="">'}<span class="ck" aria-hidden="true">${S.selected.has(s.name) ? '✓' : ''}</span>
        <button class="pv" type="button" data-pv="${s.name}">Live preview</button>
        <div class="m"><span class="nm">${esc(s.title || s.name)}${s.film ? '<span class="tag">film-proven</span>' : ''}</span><span class="pt">${esc(s.pitch)}</span><span class="sw">${s.hex.map((h) => `<i style="background:${h}"></i>`).join('')}</span></div>
        ${r ? `<span class="done chip">${esc(r.status)}</span>` : ''}</div>`; }).join('');
    $$('.style').forEach((el) => {
      const toggle = () => { const n = el.dataset.n; S.selected.has(n) ? S.selected.delete(n) : S.selected.add(n); renderStyles(); updateRenderBtn(); };
      el.onclick = (e) => { if (e.target.closest('.pv')) return; toggle(); };
      el.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } };
    });
    $$('.pv').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openPreview(b.dataset.pv); }));
  }
  function updateRenderBtn() {
    const b = $('#renderBtn'), n = S.selected.size, ready = S.job?.status === 'ready', w = S.deck ? 'theme' : 'style';
    b.disabled = !ready || !n; b.textContent = !ready ? (S.deck ? (S.job?.status === 'drafted' ? 'Build the video first' : 'Waiting for the build…') : 'Waiting for the timeline…') : n ? `Render ${n} ${w}${n > 1 ? 's' : ''}` : `Pick a ${w}`;
  }
  function openPreview(name) {
    if (S.job?.status !== 'ready') return toast('The live preview opens once the timeline is ready.');
    const s = styleInfo(name) || {}; $('#dlgTitle').textContent = `${s.title || name}: live`;
    $('#dlgFrame').src = `/jobs/${S.job.id}/films/${name}/index.html`; $('#previewDlg').showModal(); audio.pause();
  }
  $('#dlgClose').onclick = () => $('#previewDlg').close();
  $('#previewDlg').addEventListener('close', () => ($('#dlgFrame').src = 'about:blank'));
  $('#renderBtn').onclick = async () => {
    const q = $('input[name=q]:checked').value, styles = [...S.selected];
    const r = await fetch(`/api/jobs/${S.job.id}/render`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ styles, quality: q }) });
    if (r.ok) {   // show the queued renders at once; live events (or the poll below) fill them in
      for (const n of styles) if (!['queued', 'rendering', 'packaging'].includes(S.renders[n]?.status)) S.renders[n] = { style: n, quality: q, status: 'queued', done: 0, total: 0, fps: 0, samples: [], segs: {} };
      toast(`Queued ${styles.length} render${styles.length > 1 ? 's' : ''}`); S.selected.clear(); renderRenders(); renderStyles(); updateRenderBtn(); S.lastEvent = Date.now();
      requestAnimationFrame(() => $('#rendersPanel').scrollIntoView({ behavior: 'smooth', block: 'start' })); }
    else toast((await r.json()).error || 'Could not queue the render');
  };

  // ---------------- style gallery (start screen) ----------------
  const GAL_PAGE = 12; let galLimit = GAL_PAGE, galFilter = 'all'; S.preselect = new Set(JSON.parse(store.get('mv.preselect') || '[]'));
  function renderGallery() {
    const fam = $('#galFamily')?.value || '', q = ($('#galSearch')?.value || '').trim().toLowerCase();
    const list = S.styles.filter((s) => (galFilter === 'all' || (galFilter === 'film' && s.film) || (galFilter === 'ported' && s.ported) || (galFilter === 'library' && !s.film && !s.ported))
      && (!fam || familyOf(s.name) === fam) && (!q || `${s.name} ${s.title} ${s.pitch} ${s.use} ${familyOf(s.name)}`.toLowerCase().includes(q)));
    const narrowed = galFilter !== 'all' || fam || q, g = $('#galGrid'), shown = list.slice(0, galLimit);
    $('#galMore').hidden = list.length <= galLimit; $('#galMore').textContent = `Show ${Math.min(GAL_PAGE, list.length - galLimit)} more styles`;
    $('#galShown').textContent = list.length ? `${shown.length} of ${list.length}${narrowed ? ` matching (${S.styles.length} in all)` : ''}` : 'No styles match. Clear the search or pick another filter.';
    $('#galCount').textContent = `${S.styles.length} looks`; $$('.n-styles').forEach((x) => (x.textContent = S.styles.length));
    g.innerHTML = shown.map((s) => `<button type="button" class="gcard" data-n="${s.name}" aria-label="${esc(s.title)} style">
      <img src="${s.thumb || ''}" alt="" loading="lazy">${s.clip ? `<video muted loop playsinline preload="none" data-src="${s.clip}"></video>` : ''}
      <span class="cap"><b>${esc(s.title)}</b><span>${s.film ? 'film-proven' : s.ported ? 'ported' : 'library'} · ${esc(s.name)}</span></span>${S.preselect.has(s.name) ? '<span class="pick">picked</span>' : ''}</button>`).join('');
    $$('.gcard', g).forEach((el) => {
      const v = $('video', el);
      const play = () => { if (!v || reduceMotion()) return; if (!v.src) v.src = v.dataset.src; v.play().then(() => el.classList.add('playing')).catch(() => {}); };
      const stop = () => { if (!v) return; v.pause(); el.classList.remove('playing'); };
      el.addEventListener('mouseenter', play); el.addEventListener('mouseleave', stop); el.addEventListener('focus', play); el.addEventListener('blur', stop);
      el.onclick = () => openStyle(el.dataset.n);
    });
  }
  $('#galMore').onclick = () => { const first = galLimit; galLimit += GAL_PAGE; renderGallery(); $$('#galGrid .gcard')[first]?.focus({ preventScroll: true }); };
  // worked walkthrough / explainer / briefing examples: play, download the spec, or load it into the builder
  const mmss = (x) => `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')}`;
  async function renderExamples() {
    await loadWtMeta(); const list = (W.examples || []).filter((x) => x.video);
    $('#examples').hidden = !list.length; $('#exCount').textContent = `${list.length} examples`;
    $('#exGrid').innerHTML = list.map((x) => `<article class="excard">
      <video controls preload="none" playsinline poster="${x.poster || ''}" src="${x.video}"></video>
      <div class="ex-body"><div class="ex-meta mono">${esc(x.type)} · ${esc(themeInfo(x.theme).title || x.theme)} · ${x.duration ? mmss(x.duration) : `~${x.est_minutes} min`} · ${x.scenes} scenes</div>
        <h3>${esc(x.title)}</h3>${x.subtitle ? `<p>${esc(x.subtitle)}</p>` : ''}
        <div class="ex-acts"><button type="button" class="btn small" data-use="${esc(x.name)}">Use as template</button>
          <a class="btn small ghost" href="/api/v1/walkthrough/examples/${encodeURIComponent(x.name)}?download">Spec JSON ↓</a></div></div></article>`).join('');
    $$('[data-use]', $('#exGrid')).forEach((b) => (b.onclick = () => { if (!replaceOk()) return; openCreate('deck', { focus: false }); wtFrom(null); loadExample(b.dataset.use); }));
  }
  // ---------------- covers: a designed placeholder shows until the cover JPG loads (and stays if it 404s) ----------------
  const hueOf = (str) => { let h = 0; for (const c of String(str || '')) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  function coverHtml({ img = '', kicker = '', title = '', hue = 210, play = true }) {
    return `<span class="vt-ph" aria-hidden="true" style="--h:${hue}"><span class="vt-ph-k mono">${esc(kicker)}</span><b>${esc(title)}</b></span>
      ${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()" onload="this.classList.add('in')">` : ''}${play ? '<span class="vt-btn" aria-hidden="true"><i></i></span>' : ''}`;
  }
  // play a video in the style dialog: never a black box (the cover, or the placeholder behind a transparent video)
  function playInDialog({ title, src, poster = '', pitch = '', use = '', name = '', useLabel = '', onUse = null, missing = 'This video is not available on this server yet.' }) {
    $('#sdTitle').textContent = title; $('#sdPitch').textContent = pitch; $('#sdUse').textContent = use; $('#sdName').textContent = name;
    $('#sdSw').innerHTML = ''; $('#sdStills').innerHTML = '';
    const v = $('#sdVideo'), fr = v.parentElement; fr.classList.add('ph'); fr.style.setProperty('--h', hueOf(title));
    v.removeAttribute('poster'); if (poster) { const im = new Image(); im.onload = () => { if (v.dataset.for === src) v.poster = poster; }; im.src = poster; }
    v.dataset.for = src; v.preload = 'none'; v.src = src || '';
    v.onerror = () => { if (v.getAttribute('src')) $('#sdUse').textContent = missing; };
    $('#sdUseBtn').hidden = !onUse; if (onUse) { $('#sdUseBtn').textContent = useLabel; $('#sdUseBtn').onclick = () => { $('#styleDlg').close(); onUse(); }; }
    $('#styleDlg').showModal(); if (!reduceMotion()) v.play().catch(() => {});
  }
  async function copyText(text, el, what = 'Copied') {
    try { await navigator.clipboard.writeText(text); toast(what); }
    catch { if (el) { const rg = document.createRange(); rg.selectNodeContents(el); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(rg); } toast('Selected: press Ctrl+C (or ⌘C) to copy'); }
  }
  // ---------------- video types: the eight named formats (GET /api/v1/video-types) ----------------
  let VT = []; const KIT_THEMES = {};
  async function loadVideoTypes() {
    try { const r = await fetch('/api/v1/video-types'); VT = r.ok ? await r.json() : []; } catch { VT = []; }
    if (!Array.isArray(VT)) VT = [];
    for (const t of VT) if (t.kit && Array.isArray(t.themes)) KIT_THEMES[t.kit] = t.themes;
    renderVideoTypes(); if (S.deck) { renderStyles(); fillRvTheme(); }
  }
  const sameOrigin = (u) => { try { const x = new URL(u, location.href); return x.origin === location.origin ? x.pathname + x.search : x.href; } catch { return u || ''; } };
  const vtPoster = (t) => (t.poster ? sameOrigin(t.poster) : t.poster_url ? sameOrigin(t.poster_url) : '');
  function renderVideoTypes() {
    const g = $('#vtGrid');
    if (!VT.length) { g.innerHTML = '<p class="hint">The video types could not be loaded. You can still start from a transcript, or from <b>More examples</b> below.</p>'; return; }
    g.innerHTML = VT.map((t, i) => { const pv = vtPoster(t), id = `vt-${esc(t.slug)}`;
      return `<article class="vtcard" aria-labelledby="${id}">
        <button type="button" class="vt-play" data-play="${esc(t.slug)}" aria-label="Watch the ${esc(t.title)} example"${t.example_video ? '' : ' disabled'}>
          ${coverHtml({ img: pv, kicker: t.kit || 'video type', title: t.title, hue: (i * 47 + 200) % 360 })}</button>
        <div class="vt-body"><div class="ex-meta mono">${esc(t.length || '')}</div>
          <h3 id="${id}">${esc(t.title)}</h3><p class="vt-d" title="${esc(t.description)}">${esc(t.description)}</p>
          <div class="ex-acts"><button type="button" class="btn small primary" data-type="${esc(t.slug)}">Use this type</button>
            <a class="btn small ghost" href="/api/v1/video-types/${encodeURIComponent(t.slug)}/template?download" aria-label="Download the ${esc(t.title)} template">Template ↓</a></div></div></article>`; }).join('');
    $$('[data-play]', g).forEach((b) => (b.onclick = () => openType(b.dataset.play)));
    $$('[data-type]', g).forEach((b) => (b.onclick = () => useType(b.dataset.type)));
  }
  // watch a type's example in the style dialog (its video, description and "use for" list)
  function openType(slug) {
    const t = VT.find((x) => x.slug === slug); if (!t) return;
    playInDialog({ title: `${t.title}: example`, src: sameOrigin(t.example_video || ''), poster: vtPoster(t), pitch: t.description || '', use: t.use_for?.length ? `Use for: ${t.use_for.join(' · ')}` : '',
      name: `${t.slug} · ${t.kit || ''} · ${t.length || ''}`, useLabel: 'Use this type', onUse: () => useType(slug), missing: 'The example video is not available on this server yet. The template still works.' });
  }
  // start the builder from a type's JSON template, with whichever of its sample images the server has
  function wtFrom(t) {
    const el = $('#wtFrom'); if (!t) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = `<p><b>Started from the ${esc(t.title)} template.</b> It is in <b>Advanced: JSON spec</b> below. Replace each <code>FILL:</code> value with your facts, swap the sample images in the tray for your own, then press <b>Build from JSON</b>.</p>
      <p class="hint">Draft with AI makes the classic walkthrough, explainer, briefing or story; it does not fill this type's template.</p>
      <div class="row-actions"><a class="btn small" href="/api/v1/video-types/${encodeURIComponent(t.slug)}" target="_blank" rel="noopener">Field guide &amp; schema ↗</a><button type="button" class="btn small ghost" id="wtFromX">Dismiss</button></div>`;
    $('#wtFromX').onclick = () => wtFrom(null);
  }
  async function useType(slug) {
    const t = VT.find((x) => x.slug === slug); if (!t || !replaceOk()) return;
    let sp; try { const r = await fetch(`/api/v1/video-types/${encodeURIComponent(slug)}/template`); if (!r.ok) throw 0; sp = await r.json(); } catch { return toast(`Could not load the ${t.title} template`); }
    openCreate('deck', { focus: false }); setJson(sp); wtFrom(t);
    const { files, alt } = assetFiles(sp);   // sample images and sample clips
    clearTray();
    if (files.length) {
      toast(`Fetching ${files.length} sample file${files.length > 1 ? 's' : ''}…`);
      const got = (await Promise.all(files.map(async (f) => { try { const r = await fetch(`/api/v1/video-types/${encodeURIComponent(slug)}/assets/${encodeURIComponent(f)}`); if (!r.ok) return null; const b = await r.blob(); return new File([b], f, { type: b.type || (isClip(f) ? 'video/mp4' : 'image/png') }); } catch { return null; } }))).filter(Boolean);
      if (got.length) addImages(got, got.map((f) => alt[f.name])); else renderTray();
      toast(`${t.title}: template loaded with ${got.length} of ${files.length} sample files`);
    } else { renderTray(); toast(`${t.title}: template loaded`); }
    saveWt(); updateWt(); validateJson();
    requestAnimationFrame(() => { scrollToEl($('#wtFrom').hidden ? $('#create') : $('#wtFrom'), 'center'); $('#wtFromX')?.focus({ preventScroll: true }); });
  }
  $('#wtBlank').onclick = () => { openCreate('deck'); };
  // style families come from the catalog (the lemo category, 'Art history' for huashu ports, Film / Library for the originals)
  const familyOf = (name) => (CAT?.native || []).find((n) => n.slug === name)?.family || '';
  function fillFamilies() { if (!CAT) return; const sel = $('#galFamily'), fams = [...new Set(CAT.native.map((n) => n.family).filter(Boolean))].sort();
    sel.innerHTML = '<option value="">All families</option>' + fams.map((f) => `<option>${esc(f)}</option>`).join(''); }
  $('#galFamily').onchange = () => { galLimit = GAL_PAGE; renderGallery(); }; $('#galSearch').oninput = () => { galLimit = GAL_PAGE; renderGallery(); };
  $$('.gal-filter button').forEach((b) => (b.onclick = () => { galFilter = b.dataset.f; galLimit = GAL_PAGE; $$('.gal-filter button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); renderGallery(); }));
  function openStyle(name) {
    const s = S.styles.find((x) => x.name === name); if (!s) return;
    $('#sdTitle').textContent = s.title; $('#sdPitch').textContent = s.pitch; $('#sdUse').textContent = s.use ? `Use for: ${s.use}` : ''; $('#sdName').textContent = s.name;
    $('#sdSw').innerHTML = s.hex.map((h) => `<i style="background:${h}" title="${h}"></i>`).join('');
    $('#sdStills').innerHTML = (s.stills || []).map((u) => `<img src="${u}" alt="" loading="lazy">`).join('');
    const v = $('#sdVideo'); v.parentElement.classList.remove('ph'); v.onerror = null; v.dataset.for = ''; $('#sdUseBtn').hidden = false; v.poster = s.thumb || ''; v.src = s.clip || ''; $('#sdUseBtn').textContent = S.preselect.has(name) ? 'Picked ✓ (click to unpick)' : 'Use this style';
    $('#sdUseBtn').onclick = () => { S.preselect.has(name) ? S.preselect.delete(name) : S.preselect.add(name); store.set('mv.preselect', JSON.stringify([...S.preselect]));
      if (S.job && S.job.status === 'ready') { S.preselect.has(name) ? S.selected.add(name) : S.selected.delete(name); renderStyles(); updateRenderBtn(); }
      toast(S.preselect.has(name) ? `${s.title} picked for your next render` : `${s.title} unpicked`); renderGallery(); $('#styleDlg').close(); };
    $('#styleDlg').showModal(); v.play().catch(() => {});
  }
  $('#sdClose').onclick = () => $('#styleDlg').close();
  $('#styleDlg').addEventListener('close', () => { const v = $('#sdVideo'); v.pause(); v.removeAttribute('src'); v.load(); });
  async function loadMe() {
    try { const me = await (await fetch('/api/v1/me')).json(); window.__me = me; const w = $('#who'); w.hidden = false;
      w.innerHTML = `${esc(me.user)}${me.storage?.console ? ` · <a href="${me.storage.console}" target="_blank" rel="noopener">my bucket ↗</a>` : ''}`; } catch {}
  }

  // ---------------- more styles (catalogue) ----------------
  let CAT = null, lib = 'lemo';
  async function loadCatalog() { try { CAT = await (await fetch('/catalog.json')).json(); } catch { return; } const nP = CAT.lemo.filter((x) => x.ported_as).length + CAT.huashu.filter((x) => x.ported_as).length;
    $('#moreInfo').textContent = `${CAT.lemo.length} film styles · ${CAT.huashu.length} art recipes · ${nP} already in the style grid`; fillFamilies(); renderMore(); if (S.styles) renderGallery(); }
  function renderMore() {
    if (!CAT) return; const list = CAT[lib];
    $('#more').innerHTML = list.map((s, i) => `<div class="mcard">${s.poster ? `<img src="${s.poster}" alt="" loading="lazy">` : ''}<div class="m">${s.category ? `<span class="c">${esc(s.category)}</span>` : ''}<b>${esc(s.title)}</b>${s.pitch ? `<p>${esc(s.pitch)}</p>` : ''}${s.ported_as && S.styles?.some((x) => x.name === s.ported_as) ? `<button type="button" class="use" data-use="${esc(s.ported_as)}">Use this style · ${esc(s.ported_as)}</button>` : `<button type="button" data-i="${i}">Copy Claude prompt</button>`}</div></div>`).join('');
    $$('#more button[data-i]').forEach((b) => (b.onclick = async () => { const t = list[+b.dataset.i].trigger; try { await navigator.clipboard.writeText(t); toast('Prompt copied. Paste it into Claude Code.'); } catch { toast(t); } }));
    $$('#more button[data-use]').forEach((b) => (b.onclick = () => openStyle(b.dataset.use)));
  }
  $$('.seg.lib button').forEach((b) => (b.onclick = () => { lib = b.dataset.lib; $$('.seg.lib button').forEach((x) => x.classList.toggle('on', x === b)); renderMore(); }));

  // ---------------- renders: design pass → filmstrip → parallel playheads ----------------
  const covered = (r, t) => Object.values(r.segs || {}).some(([a, b, f]) => t >= a && t < b && f >= t) || r.status === 'done' || r.status === 'packaging';
  function renderRenders() {
    const list = Object.values(S.renders); $('#rendersPanel').hidden = !list.length; if (!list.length) return;
    const wrap = $('#renders'), id = S.job.id;
    for (const r of list) {
      let el = $(`.rcard[data-s="${r.style}"]`, wrap);
      if (!el) {
        el = document.createElement('div'); el.className = 'rcard theater'; el.dataset.s = r.style; wrap.appendChild(el);
        el.innerHTML = `<div class="rframe"><img alt=""><span class="live" hidden>LIVE</span><span class="phase"></span><span class="tc"></span></div>
          <div class="strip-wrap"><div class="strip" role="list" aria-label="Keyframes"></div></div>
          <div class="tl"><canvas height="56" aria-label="Render timeline"></canvas></div><div class="rmeta"></div>`;
        el.dataset.pin = '';
      }
      const st = styleInfo(r.style), frame = $('.rframe', el), meta = $('.rmeta', el), img = $('img', frame);
      const pct = r.total ? Math.round((100 * r.done) / r.total) : 0, dur = r.duration || S.analysis?.duration || 0;
      // big frame: final video, a pinned keyframe, or the newest live frame
      if (r.status === 'done' && !$('video', frame)) {
        frame.insertAdjacentHTML('afterbegin', `<video controls preload="metadata" poster="/jobs/${id}/${r.cover || (r.file ? r.file.replace(/\.mp4$/, '.cover.jpg') : r.poster)}" src="/jobs/${id}/${r.file}"></video>`); img.hidden = true;
      } else if (r.status !== 'done') {
        const pin = el.dataset.pin, src = pin ? `/jobs/${id}/${r.sampleDir}/${pin}.jpg` : r.previewV ? `/jobs/${id}/out/${r.style}.live.jpg?v=${r.previewV}` : r.samples?.length ? `/jobs/${id}/${r.sampleDir}/${r.samples[r.samples.length - 1].toFixed(1)}.jpg` : st?.thumb;
        if (src && !img.src.endsWith(src)) { const pre = new Image(); pre.onload = () => (img.src = src); pre.src = src; }
      }
      $('.live', frame).hidden = r.status !== 'rendering' || !!el.dataset.pin;
      const phaseTxt = { boot: `Starting ${r.machines || ''} cloud machine${r.machines === 1 ? '' : 's'}…`, design: `Designing keyframes · ${r.samples?.length || 0}/${r.sampleTotal || '…'}`, render: r.machines ? `Rendering · ${r.machines} cloud machine${r.machines === 1 ? '' : 's'} in parallel` : `Rendering · ${Object.keys(r.segs || {}).length} workers in parallel`, package: 'Packaging · review sheets + share copy' }[r.phase] || (r.status === 'queued' ? 'Queued' : r.status === 'stale' ? 'Out of date: made from the previous spec. Render again.' : '');
      $('.phase', frame).textContent = r.status === 'done' ? '' : el.dataset.pin ? `Keyframe ${fmt(+el.dataset.pin)} · click again for live` : phaseTxt;
      $('.tc', frame).textContent = r.status === 'done' ? '' : el.dataset.pin ? fmt(+el.dataset.pin) : r.previewT != null ? fmt(r.previewT) : '';
      // filmstrip: one slot per keyframe time; dim = designed, bright = fully rendered
      const strip = $('.strip', el), times = []; if (r.sampleTotal && r.sampleEvery) for (let t = 0.5, i = 0; i < r.sampleTotal; t += r.sampleEvery, i++) times.push(Math.round(t * 10) / 10);
      if (strip.childElementCount !== times.length) strip.innerHTML = times.map((t) => `<button type="button" class="kf" role="listitem" data-t="${t.toFixed(1)}"><i></i><span>${fmt(t)}</span></button>`).join('');
      const have = new Set((r.samples || []).map((t) => t.toFixed(1)));
      $$('.kf', strip).forEach((k) => {
        const t = k.dataset.t;
        if (have.has(t) && !k.dataset.on) { k.dataset.on = '1'; $('i', k).style.backgroundImage = `url(/jobs/${id}/${r.sampleDir}/${t}.jpg)`; }
        k.classList.toggle('done', covered(r, +t)); k.classList.toggle('pinned', el.dataset.pin === t);
        k.onclick = () => { el.dataset.pin = el.dataset.pin === t ? '' : t; renderRenders(); };
      });
      drawTimeline($('canvas', el), r, dur);
      const renderedSec = Object.values(r.segs || {}).reduce((s, [a, b, f]) => s + Math.max(0, Math.min(f, b) - a), 0);
      const sd = r.samples?.length || 0, steps = [
        ['Design keyframes', r.sampleTotal ? `${sd}/${r.sampleTotal} · one every ${r.sampleEvery}s` : '', r.phase === 'design' ? 'run' : sd || r.phase ? 'ok' : ''],
        ['Render frames', r.total ? `${pct}% · ${Object.keys(r.segs || {}).length} parallel workers` : '', r.phase === 'render' ? 'run' : ['package'].includes(r.phase) || r.status === 'done' ? 'ok' : ''],
        ['Package', r.status === 'done' ? 'review sheets, share copy, storage' : '', r.phase === 'package' && r.status !== 'done' ? 'run' : r.status === 'done' ? 'ok' : '']];
      const stepsHtml = `<ol class="rsteps">${steps.map(([n, d, s]) => `<li class="${s}"><b>${n}</b><span>${d}</span></li>`).join('')}</ol>`;
      meta.innerHTML = `<div class="rtop"><b>${esc(st?.title || r.style)}</b><span class="mono st-${r.status}">${{ preview: 'quick · ', smooth: '1080p60 · ', full: '1080p30 · ' }[r.quality] || ''}${r.status}${r.status === 'rendering' ? ` ${pct}%` : ''}</span></div>
        ${r.status === 'done' ? '' : `<div class="prog"><i style="width:${r.status === 'packaging' ? 100 : pct}%"></i></div>`}
        <div class="rstats">${dur ? `<span>${fmt(Math.min(dur, r.status === 'done' ? dur : renderedSec))} of ${fmt(dur)} rendered</span>` : ''}${r.total ? `<span>${r.done}/${r.total} frames</span>` : ''}${r.fps ? `<span>${r.fps} fps</span>` : ''}${r.status === 'rendering' && r.eta != null ? `<span>ETA ${fmt(r.eta)}</span>` : ''}${r.ms ? `<span>${fmtMs(r.ms)}</span>` : ''}${r.size ? `<span>${mb(r.size)}</span>` : ''}</div>
        ${r.status === 'done' ? downloadsHtml(r, id) : ''}
        ${r.error ? `<p class="hint st-error">${esc(r.error)}</p>` : ''}${r.status === 'done' ? '' : stepsHtml}
        ${r.status === 'rendering' ? '<p class="hint legend2"><i class="lg2 a"></i>rendered <i class="lg2 b"></i>still to render <i class="lg2 c"></i>worker playhead · click a keyframe to inspect it</p>' : ''}`;
      if (r.status === 'done') loadShares(id);
    }
  }
  // everything a finished render made, grouped (the same files GET /api/v1/jobs/<id> lists in renders[]: download, share_copy,
  // captions_vtt, captions_srt, chapters_vtt, poster, contact_sheet). Only what exists is listed.
  function downloadsHtml(r, id) {
    const u = (rel, dl) => `/jobs/${id}/${rel}${dl ? '?download' : ''}`, base = (r.file || '').split('/').pop().replace(/\.mp4$/, '');
    const cover = r.cover || (r.file ? r.file.replace(/\.mp4$/, '.cover.jpg') : '');
    const a = (rel, label, sub, { dl = true, name = '' } = {}) => rel ? `<li><a href="${u(rel, dl)}"${dl ? ` download="${esc(name || rel.split('/').pop())}"` : ' target="_blank" rel="noopener"'}><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</a></li>` : '';
    const groups = [
      ['Video', a(r.file, 'Master', ['MP4', r.size ? mb(r.size) : ''].filter(Boolean).join(' · ')) + a(r.share, 'Share copy', ['MP4', r.shareSize ? mb(r.shareSize) : 'smaller'].join(' · '))],
      ['Captions & chapters', a(r.vtt, 'Captions', 'WebVTT · .vtt') + a(r.srt, 'Captions', 'SubRip · .srt') + a(r.chapters, 'Chapters', 'WebVTT · .vtt', { name: `${base}.chapters.vtt` })],
      ['Images', a(cover, 'Cover', 'JPG', { name: `${base}.cover.jpg` }) + a(r.contact, 'Contact sheet', `${(r.contact || '').split('.').pop().toUpperCase()} · opens in a new tab`, { dl: false })]].filter(([, h]) => h);
    const pending = r.extras === 'pending' ? `<p class="hint dls-wait"><span class="spin" aria-hidden="true"></span>Making the cover, contact sheet${r.size > 25 * 1024 * 1024 ? ' and share copy' : ''}…</p>` : '';
    const style = base.replace(/-(preview|60fps)$/, '');
    const share = `<div class="dls-g dls-share"><span class="dls-t mono">Share</span><div class="sh-row"><select class="sh-days" aria-label="Link valid for"><option value="1">1 day</option><option value="7" selected>7 days</option><option value="30">30 days</option></select>
      <button type="button" class="btn small" data-share="${esc(id)}" data-style="${esc(style)}">Make a share link</button></div><p class="hint">Anyone on the GoA network with the link can watch, without an account. Unclassified videos only.</p><ul class="sh-list" data-shares="${esc(id)}"></ul></div>`;
    return `<section class="dls" aria-label="Downloads"><h3 class="dls-h">Downloads</h3>${groups.map(([t, h]) => `<div class="dls-g"><span class="dls-t mono">${t}</span><ul class="dl" role="list">${h}</ul></div>`).join('')}${share}${pending}</section>`;
  }
  // the film's length as a bar: waveform behind, each worker's stretch filling up to its playhead, keyframe ticks
  function drawTimeline(cv, r, dur) {
    if (!dur) return; const css = getComputedStyle(document.documentElement), C = (v) => css.getPropertyValue(v).trim(), k = devicePixelRatio;
    const W = (cv.width = cv.clientWidth * k), H = (cv.height = 56 * k), g = cv.getContext('2d'), x = (t) => (t / dur) * W; g.clearRect(0, 0, W, H);
    if (S.waveform) { const p = S.waveform.peaks, n = p.length, bw = W / n; g.fillStyle = C('--ink'); g.globalAlpha = 0.12; for (let i = 0; i < n; i++) { const h = p[i] * H * 0.42; g.fillRect(i * bw, H / 2 - h, Math.max(1, bw - 0.3), h * 2); } g.globalAlpha = 1; }
    const segs = Object.values(r.segs || {}).sort((a, b) => a[0] - b[0]);
    g.fillStyle = C('--soft'); g.fillRect(0, H - 10 * k, W, 6 * k);
    for (const [a, b, f] of segs) {
      g.fillStyle = C('--line'); g.fillRect(x(a), H - 10 * k, Math.max(1, x(b) - x(a) - k), 6 * k);
      g.fillStyle = C('--acc'); g.fillRect(x(a), H - 10 * k, Math.max(0, x(Math.min(f, b)) - x(a)), 6 * k);
      if (f < b && r.status === 'rendering') { g.beginPath(); g.moveTo(x(f), H - 12 * k); g.lineTo(x(f) - 4 * k, H - 20 * k); g.lineTo(x(f) + 4 * k, H - 20 * k); g.fill(); g.fillRect(x(f) - 0.5 * k, 4 * k, 1 * k, H - 16 * k); }
    }
    if (r.status === 'done' || r.status === 'packaging') { g.fillStyle = C('--acc'); g.fillRect(0, H - 10 * k, W, 6 * k); }
    g.fillStyle = C('--ink'); g.globalAlpha = 0.5; for (const t of r.samples || []) g.fillRect(x(t), H - 3 * k, 1.5 * k, 3 * k); g.globalAlpha = 1;
  }

  // ---------------- boot ----------------
  try { $('#script').value = store.get('mv.script') || ''; } catch {}
  restoreWt(); loadWtMeta();
  setMode(store.get('mv.mode') || 'song');
  // my library: the caller's own filed videos, grouped by collection (GET /api/v1/library)
  let LIB = [];
  async function loadLibrary() {
    try { LIB = await (await fetch('/api/v1/library')).json(); } catch { LIB = []; }
    if (!Array.isArray(LIB)) LIB = [];
    const colls = [...new Set(LIB.map((x) => x.collection))].sort(), sel = $('#libColl'), cur = sel.value;
    sel.innerHTML = '<option value="">All collections</option>' + colls.map((c) => `<option${c === cur ? ' selected' : ''}>${esc(c)}</option>`).join('');
    renderLibrary();
  }
  function renderLibrary() {
    const c = $('#libColl').value, q = $('#libSearch').value.trim().toLowerCase();
    const list = LIB.filter((x) => (!c || x.collection === c) && (!q || `${x.title} ${x.collection} ${(x.tags || []).join(' ')} ${x.description || ''}`.toLowerCase().includes(q)));
    $('#library').hidden = !LIB.length; $('#libCount').textContent = `${list.length} video${list.length === 1 ? '' : 's'}`;
    $('#libGrid').innerHTML = list.slice(0, 120).map((x) => `<article class="excard">
      <button type="button" class="vt-play" data-libplay="${esc(x.job_id)}" aria-label="${x.video ? `Play ${esc(x.title || 'video')}` : `${esc(x.title || 'Video')}: ${esc(x.status)}`}"${x.video ? '' : ' disabled'}>${coverHtml({ img: x.poster ? sameOrigin(x.poster) : '', kicker: x.video ? x.collection : x.status, title: x.title || 'Untitled', hue: hueOf(x.job_id), play: !!x.video })}</button>
      <div class="ex-body"><div class="ex-meta mono">${esc(x.collection)}${x.duration ? ` · ${mmss(x.duration)}` : ''}${x.kit ? ` · ${esc(x.kit)}` : ''}</div>
        <h3>${esc(x.title || 'Untitled')}</h3>${x.description ? `<p>${esc(x.description)}</p>` : ''}
        <div class="ex-acts"><button type="button" class="btn small" data-job="${esc(x.job_id)}">Open</button>${x.download ? `<a class="btn small ghost" href="${x.download}">Download ↓</a>` : ''}</div></div></article>`).join('');
    $$('[data-job]', $('#libGrid')).forEach((b) => (b.onclick = () => openJob(b.dataset.job)));
    $$('[data-libplay]', $('#libGrid')).forEach((b) => (b.onclick = () => { const x = LIB.find((y) => y.job_id === b.dataset.libplay); if (!x?.video) return;
      playInDialog({ title: x.title || 'Untitled', src: sameOrigin(x.video), poster: x.poster ? sameOrigin(x.poster) : '', pitch: x.description || '', use: [x.collection, x.duration ? mmss(x.duration) : ''].filter(Boolean).join(' · '), name: x.job_id, useLabel: 'Open job', onUse: () => openJob(x.job_id) }); }));
  }



  // ---------- share links (job page) ----------
  const SHARES = {};
  async function loadShares(id) {
    const ul = document.querySelector(`[data-shares="${id}"]`); if (!ul) return;
    const c = SHARES[id]; let d;   // renders repaint often: re-read the list at most every 10 s
    if (c && Date.now() - c.at < 10000) d = c.d; else { const r = await fetch(`/api/v1/jobs/${id}/shares`); d = await r.json().catch(() => ({})); SHARES[id] = { d, at: Date.now() }; }
    ul.textContent = '';
    for (const x of (d.shares || []).filter((x) => x.active).slice(0, 5)) {
      const li = document.createElement('li'), code = document.createElement('code'), cp = document.createElement('button'), rv = document.createElement('button');
      code.textContent = x.url; cp.className = rv.className = 'btn small'; cp.type = rv.type = 'button'; cp.textContent = 'Copy'; rv.textContent = 'Revoke';
      const meta = document.createElement('span'); meta.className = 'hint mono'; meta.textContent = ` until ${new Date(x.expires).toLocaleDateString()} · ${x.views} view${x.views === 1 ? '' : 's'}`;
      cp.onclick = () => copyText(x.url, code, 'Link copied');
      rv.onclick = async () => { if (rv.dataset.sure !== '1') { rv.dataset.sure = '1'; rv.textContent = 'Confirm revoke'; return; } const z = await fetch(`/api/v1/shares/${x.token}`, { method: 'DELETE' }); toast(z.ok ? 'Link revoked' : 'Could not revoke'); delete SHARES[id]; loadShares(id); };
      li.append(code, meta, cp, rv); ul.append(li);
    }
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-share]'); if (!b) return;
    const id = b.dataset.share, days = b.closest('.dls-share')?.querySelector('.sh-days')?.value || 7;
    b.disabled = true; try {
      const r = await fetch(`/api/v1/jobs/${id}/share`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ days: +days, style: b.dataset.style }) });
      const d = await r.json().catch(() => ({})); if (!r.ok) { toast(d.error || 'Could not make a link'); return; }
      await copyText(d.url, null, 'Share link copied'); delete SHARES[id]; loadShares(id);
    } finally { b.disabled = false; }
  });
  // ---------- feedback ----------
  const fbCtx = () => ({ job_id: S.job?.id || null, page: location.pathname + location.hash });
  async function loadFeedback() {
    const all = $('#fbAll').checked, r = await fetch('/api/v1/feedback' + (all ? '?all=1' : '')); const d = await r.json().catch(() => ({})); const ul = $('#fbItems'); ul.textContent = '';
    for (const f of (d.feedback || []).slice(0, 50)) {
      const li = document.createElement('li'), meta = document.createElement('div'), msg = document.createElement('p');
      meta.className = 'meta mono'; meta.textContent = [`#${f.id}`, new Date(f.ts).toLocaleString(), f.kind, all ? f.owner : null, f.job_id ? `job ${f.job_id}` : null, f.status].filter(Boolean).join(' · ');
      msg.textContent = f.message; li.append(meta, msg);
      if (all) { const sel = document.createElement('select'); sel.setAttribute('aria-label', `Status of report ${f.id}`);
        for (const st of ['new', 'seen', 'doing', 'done', 'wontfix']) { const o = document.createElement('option'); o.value = o.textContent = st; if (st === f.status) o.selected = true; sel.append(o); }
        sel.onchange = async () => { const x = await fetch(`/api/v1/feedback/${f.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: sel.value }) }); toast(x.ok ? `Report #${f.id}: ${sel.value}` : 'Could not update'); };
        li.append(sel); }
      ul.append(li);
    }
    if (!ul.children.length) { const li = document.createElement('li'); li.className = 'hint'; li.textContent = all ? 'No reports yet.' : 'You have not sent any feedback yet.'; ul.append(li); }
  }
  $('#fbBtn').onclick = () => { const c = fbCtx(); $('#fbCtx').textContent = `Attached: ${c.job_id ? `job ${c.job_id} · ` : ''}${c.page}`; $('#fbAllWrap').hidden = !(window.__me && window.__me.admin); $('#fbDlg').showModal(); loadFeedback(); setTimeout(() => $('#fbMsg').focus(), 50); };
  $('#fbClose').onclick = () => $('#fbDlg').close();
  $('#fbAll').onchange = loadFeedback;
  $('#fbForm').onsubmit = async (e) => {
    e.preventDefault(); const message = $('#fbMsg').value.trim(); if (message.length < 3) return;
    const r = await fetch('/api/v1/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: $('#fbKind').value, message, ...fbCtx() }) });
    const d = await r.json().catch(() => ({})); if (!r.ok) { toast(d.error || 'Could not send'); return; }
    $('#fbMsg').value = ''; toast(`Thank you: report #${d.id} received`); loadFeedback();
  };
  // ---------- API keys ----------
  const fmtT = (ms) => (ms ? new Date(ms).toLocaleString() : '—');
  async function loadKeys() {
    const r = await fetch('/api/v1/keys'); const d = await r.json().catch(() => ({}));
    const tb = $('#keyRows'); tb.textContent = '';
    if (!r.ok) { const tr = document.createElement('tr'); tr.innerHTML = '<td colspan="6"></td>'; tr.firstChild.textContent = d.error || 'Could not load keys'; tb.append(tr); return; }
    for (const k of d.keys || []) {
      const tr = document.createElement('tr'); if (k.revoked) tr.className = 'revoked';
      for (const v of [k.name + (k.delegate ? ' (acts for users)' : ''), (k.prefix || '') + '…', k.owner, fmtT(k.created), k.revoked ? 'revoked ' + fmtT(k.revoked) : fmtT(k.last_used)]) { const td = document.createElement('td'); td.textContent = v; if (k.revoked) td.className = 'revoked'; tr.append(td); }
      const td = document.createElement('td');
      if (!k.revoked && k.prefix) { const b = document.createElement('button'); b.className = 'btn small'; b.type = 'button'; b.textContent = 'Revoke';
        b.onclick = async () => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirm revoke'; return; }
          const x = await fetch('/api/v1/keys/' + encodeURIComponent(k.prefix), { method: 'DELETE' }); toast(x.ok ? `Revoked ${k.name}` : 'Could not revoke'); loadKeys(); };
        td.append(b); }
      tr.append(td); tb.append(tr);
    }
    if (!(d.keys || []).length) { const tr = document.createElement('tr'); tr.innerHTML = '<td colspan="6" class="hint">No keys yet.</td>'; tb.append(tr); }
  }
  // connect panel: how an agent calls the REST API (OpenAPI) and the MCP server with a key
  let CONN = null, connTab = 'curl';
  const CONN_TABS = { curl: 'curl (OpenAPI)', claude_code: 'Claude Code', mcp_json: 'MCP JSON', whoami: 'Who am I' };
  function renderConnect(c, fresh) {
    const box = $('#connect'); CONN = c; if (!c) { box.hidden = true; return; } box.hidden = false;
    const ex = c.examples || {}, txt = (k) => (k === 'mcp_json' ? JSON.stringify(ex.mcp_json, null, 2) : String(ex[k] || ''));
    const tabs = Object.keys(CONN_TABS).filter((k) => ex[k]); if (!tabs.includes(connTab)) connTab = tabs[0];
    const row = (label, val, id) => `<div class="cn-row"><dt>${esc(label)}</dt><dd><code id="${id}">${esc(val)}</code><button type="button" class="btn small" data-cp="${id}">Copy</button></dd></div>`;
    box.innerHTML = `<div class="cn-head"><h3 id="connH">Connect your agent</h3><span class="hint">${fresh ? 'Filled in with your new key. Copy what you need now.' : 'Shown with a placeholder key: create a key above to fill it in.'}</span></div>
      <dl class="cn-list">${row('Base URL', c.base || c.rest?.base || '', 'cnBase')}${row('OpenAPI', c.rest?.openapi || '', 'cnOpenapi')}${row('MCP URL', c.mcp?.url || '', 'cnMcp')}
        ${Object.entries(c.headers || {}).map(([k, v], i) => row(`Header ${i + 1}`, `${k}: ${v}`, `cnH${i}`)).join('')}</dl>
      <p class="hint cn-mcp">MCP transport: ${esc(c.mcp?.transport || '')}. First tool to call: <code>${esc(c.mcp?.first_tool || '')}</code>.</p>
      ${c.ca_bundle ? `<p class="hint cn-ca">Certificate: if your machine does not trust GoA certificates, <a href="/ca/goa-ca-bundle.pem" download>download the GoA CA bundle</a> and use it (<code>curl --cacert</code>, <code>NODE_EXTRA_CA_CERTS</code> for Claude Code). Do not turn certificate checks off.</p>` : ''}
      ${c.app && !c.gateway_keys ? `<p class="hint cn-app">App address for agents: <code>${esc(c.app)}/mcp</code> (being opened to API-key callers; until then use the address above with a Google ID token).</p>` : ''}
      <div class="cn-ex"><div class="seg cn-tabs" role="group" aria-label="Example">${tabs.map((k) => `<button type="button" data-tab="${k}" aria-pressed="${k === connTab}" class="${k === connTab ? 'on' : ''}">${esc(CONN_TABS[k])}</button>`).join('')}</div>
        <div class="cn-code"><pre><code id="cnEx">${esc(txt(connTab))}</code></pre><button type="button" class="btn small primary" data-cp="cnEx">Copy</button></div></div>
      ${ex.atlas ? `<p class="cn-atlas"><b>Atlas:</b> ${esc(ex.atlas)}</p>` : ''}
      ${(c.notes || []).length ? `<details class="cn-notes"><summary>Notes</summary><ul>${c.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></details>` : ''}`;
    $$('[data-cp]', box).forEach((b) => (b.onclick = () => { const el = $('#' + b.dataset.cp); copyText(el.textContent, el); }));
    $$('[data-tab]', box).forEach((b) => (b.onclick = () => { connTab = b.dataset.tab; renderConnect(CONN, fresh); $(`[data-tab="${connTab}"]`, box)?.focus(); }));
  }
  async function loadConnect() { try { const r = await fetch('/api/v1/connect'); renderConnect(r.ok ? await r.json() : null, false); } catch { renderConnect(null); } }
  $('#keysBtn').onclick = () => { loadConnect(); $('#keyNew').hidden = true; $('#keySvcWrap').hidden = !(window.__me && window.__me.admin); $('#keySvcWrap').open = false; $('#keysDlg').showModal(); loadKeys(); };
  $('#keysClose').onclick = () => $('#keysDlg').close();
  $('#keyForm').onsubmit = async (e) => {
    e.preventDefault();
    const body = { name: $('#keyName').value.trim() }; const svc = $('#keySvc').value.trim(); if (svc) { body.service = svc; body.delegate = $('#keyDelegate').checked; }
    const r = await fetch('/api/v1/keys', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const d = await r.json().catch(() => ({}));
    if (!r.ok) { toast(d.error || 'Could not create the key'); return; }
    $('#keyVal').textContent = d.key; $('#keyNew').hidden = false; if (d.connect) renderConnect(d.connect, true); $('#keyName').value = ''; $('#keySvc').value = ''; loadKeys();
  };
  $('#keyCopy').onclick = () => copyText($('#keyVal').textContent, $('#keyVal'), 'Key copied');
  $('#libColl').onchange = renderLibrary; $('#libSearch').oninput = renderLibrary;
  async function checkTour() {
    const isVideo = (r) => r.ok && /^video\//.test(r.headers.get('content-type') || '');
    let ok = false;
    try { ok = isVideo(await fetch('/tour.mp4', { method: 'HEAD', cache: 'no-store' })); } catch {}
    if (!ok) try { const r = await fetch('/tour.mp4', { headers: { Range: 'bytes=0-0' }, cache: 'no-store' }); ok = isVideo(r); r.body?.cancel?.(); } catch {}
    if (!ok) return;
    const v = $('#tourVideo'); v.poster = '/tour.jpg'; v.src = '/tour.mp4'; v.hidden = false; $('#tour').hidden = false;
  }
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (/^[a-f0-9]{12}$/.test(h) && S.job?.id !== h) openJob(h); });
  // ---------------- header height → scroll offset for every jump (anchors, scrollIntoView), so a heading never lands under the sticky header ----------------
  const hdr = $('.top'), setHdr = () => document.documentElement.style.setProperty('--hdr', `${Math.ceil(hdr.getBoundingClientRect().height)}px`);
  setHdr(); if ('ResizeObserver' in window) new ResizeObserver(setHdr).observe(hdr); else addEventListener('resize', setHdr);

  // ---------------- installable app (PWA): service worker + Install button ----------------
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if ('serviceWorker' in navigator && secure) addEventListener('load', () => navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {}));
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  let installEvt = null; const ib = $('#installBtn');
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (!standalone()) ib.hidden = false; });
  addEventListener('appinstalled', () => { installEvt = null; ib.hidden = true; toast('MVAI is installed. Open it from your apps.'); });
  if (ios && !standalone() && !('onbeforeinstallprompt' in window)) { ib.hidden = false; ib.dataset.ios = '1'; }   // iOS has no install prompt: show the steps
  ib.onclick = async () => {
    if (installEvt) { installEvt.prompt(); const { outcome } = await installEvt.userChoice.catch(() => ({})); installEvt = null; if (outcome === 'accepted') ib.hidden = true; return; }
    if (ib.dataset.ios) toast('To install: tap Share, then Add to Home Screen.');
  };

  loadStyles(); loadJobs(); loadCatalog(); loadMe(); renderExamples(); loadLibrary(); loadVideoTypes(); checkTour();
  const hash = location.hash.slice(1); if (/^[a-f0-9]{12}$/.test(hash)) openJob(hash);
})();
