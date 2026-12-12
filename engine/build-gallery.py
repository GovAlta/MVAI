# build-gallery.py [outdir=out/gallery] — style gallery page + contact sheet from rendered gallery assets.
# Needs, per style: engine/styles/<s>.md, out/gallery/<s>.mp4 (clip), out/gallery/<s>-<t>.png (stills --full).
# Writes: <outdir>/index.html, <outdir>/contact-sheet.png, <outdir>/web/<s>.mp4 (640px web clips), <outdir>/thumbs/*.jpg
import os, re, glob, json, subprocess, sys, html
from PIL import Image, ImageDraw, ImageFont
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out/gallery'
TIMES = ['6.5', '62.8', '11', '89.6', '206']
COLS = ['Title', 'Lyric (chorus)', 'Fact', 'Rapid facts', 'Call to action']
FILMS = ['swiss', 'signal', 'morph', 'riot', 'aurora']
os.makedirs(f'{OUT}/web', exist_ok=True); os.makedirs(f'{OUT}/thumbs', exist_ok=True)

def meta(s):
    p = f'engine/styles/{s}.md'; txt = open(p).read() if os.path.exists(p) else ''
    title = (re.search(r'^#\s+(.+)$', txt, re.M) or [None, s])[1]
    body = [l.strip() for l in txt.splitlines() if l.strip() and not l.startswith('#')]
    pitch = re.sub(r'^\W*(pitch|one-line pitch)\W*', '', body[0], flags=re.I) if body else ''
    use = next((re.sub(r'^\W*use (it )?for\W*', '', l, flags=re.I) for l in body if re.match(r'^\W*use (it )?for', l, re.I)), '')
    hexes = list(dict.fromkeys(re.findall(r'#[0-9A-Fa-f]{6}\b', txt)))[:6]
    return dict(name=s, title=title.strip(), pitch=pitch.strip('*_ '), use=use.strip('*_ '), hex=hexes)

styles = sorted({os.path.basename(p)[:-3] for p in glob.glob('engine/styles/*.js')})
styles = [s for s in FILMS if s in styles] + [s for s in styles if s not in FILMS]
ready = [s for s in styles if all(os.path.exists(f'{OUT}/{s}-{t}.png') for t in TIMES)]

# contact sheet: one row per style, 5 cue types
tw, th, lw, pad = 384, 216, 230, 6
sheet = Image.new('RGB', (lw + len(TIMES) * (tw + pad) + pad, 70 + len(ready) * (th + pad) + pad), (16, 16, 16))
d = ImageDraw.Draw(sheet)
def font(sz, bold=False):
    for f in (['node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2'] if bold else []) + ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        try: return ImageFont.truetype(f, sz)
        except Exception: pass
    return ImageFont.load_default()
F1, F2 = font(22, True), font(15)
d.text((pad + 4, 22), 'MOTION-STUDIO STYLE LIBRARY  ·  same timeline, %d looks' % len(ready), fill=(240, 238, 230), font=F1)
for j, c in enumerate(COLS): d.text((lw + pad + j * (tw + pad) + 4, 50), c.upper(), fill=(150, 150, 150), font=F2)
for i, s in enumerate(ready):
    y = 70 + pad + i * (th + pad); m = meta(s)
    d.text((pad + 6, y + 8), s, fill=(240, 238, 230), font=F1)
    d.text((pad + 6, y + 40), 'film option' if s in FILMS else 'library style', fill=(228, 50, 43) if s in FILMS else (140, 140, 140), font=F2)
    for k, hx in enumerate(m['hex'][:6]): d.rectangle([pad + 6 + k * 34, y + 70, pad + 34 + k * 34, y + 98], fill=hx)
    for j, t in enumerate(TIMES):
        im = Image.open(f'{OUT}/{s}-{t}.png').convert('RGB').resize((tw, th), Image.LANCZOS)
        sheet.paste(im, (lw + pad + j * (tw + pad), y))
        if j == 1: im.resize((640, 360)).save(f'{OUT}/thumbs/{s}.jpg', quality=82)
sheet.save(f'{OUT}/contact-sheet.png'); sheet.save(f'{OUT}/contact-sheet.jpg', quality=85); print('contact sheet', sheet.size, len(ready), 'styles')

# web clips
for s in ready:
    src, dst = f'{OUT}/{s}.mp4', f'{OUT}/web/{s}.mp4'
    if os.path.exists(src) and (not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src)):
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-vf', 'scale=640:-2', '-c:v', 'libx264', '-crf', '27', '-preset', 'slow',
                        '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', dst], check=True)

cards = []
for s in ready:
    m = meta(s); film = s in FILMS
    sw = ''.join(f'<i style="background:{h}" title="{h}"></i>' for h in m['hex'])
    stills = ''.join(f'<img loading="lazy" src="thumbs/{s}-{t}.jpg" alt="{s} {c}">' for t, c in zip(TIMES, COLS))
    for t in TIMES: Image.open(f'{OUT}/{s}-{t}.png').convert('RGB').resize((320, 180), Image.LANCZOS).save(f'{OUT}/thumbs/{s}-{t}.jpg', quality=80)
    cards.append(f'''<article class="card{' film' if film else ''}" id="{s}">
  <video src="web/{s}.mp4" poster="thumbs/{s}.jpg" controls preload="none" playsinline></video>
  <div class="meta"><h3>{html.escape(m['title'])}{'<b>film option</b>' if film else ''}</h3>
  <p>{html.escape(m['pitch'])}</p>{f'<p class="use"><em>Use for:</em> {html.escape(m["use"])}</p>' if m['use'] else ''}
  <div class="sw">{sw}</div><code>engine/use-style.sh {s}</code></div>
  <div class="strip">{stills}</div></article>''')
page = f'''<title>Maximalist Style Gallery</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Archivo:wght@400;600;800&family=JetBrains+Mono:wght@500&display=swap">
<style>
/* layout: a print-shop proof board: a red-ruled masthead, the contact sheet as the proof, then a grid of style specimens */
:root{{--bg:#EFEDE8;--fg:#141414;--mute:#5f5c56;--card:#FBFAF7;--line:#D9D5CC;--acc:#E4322B;--acc-ink:#FFFFFF;
--display:"Archivo Black","Arial Black",Impact,sans-serif;--body:"Archivo",system-ui,-apple-system,"Segoe UI",sans-serif;--mono:"JetBrains Mono",ui-monospace,Menlo,monospace}}
@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{--bg:#131312;--fg:#EDEBE5;--mute:#A29E95;--card:#1C1C1A;--line:#2F2E2A;--acc:#F0463F;--acc-ink:#FFFFFF;color-scheme:dark}}}}
:root[data-theme="dark"]{{--bg:#131312;--fg:#EDEBE5;--mute:#A29E95;--card:#1C1C1A;--line:#2F2E2A;--acc:#F0463F;--acc-ink:#FFFFFF;color-scheme:dark}}
*{{box-sizing:border-box}}
body{{background:var(--bg);color:var(--fg);font:16px/1.55 var(--body);padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}}
.wrap{{max-width:1280px;margin:0 auto}}
header{{padding-block:40px 24px;border-bottom:6px solid var(--acc);margin-bottom:24px;display:grid;gap:12px}}
.eyebrow{{font:500 12px/1 var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--acc)}}
h1{{font:400 clamp(40px,8vw,104px)/.9 var(--display);letter-spacing:-.035em;margin:0;text-wrap:balance}}
header p{{margin:0;max-width:66ch;color:var(--mute)}}header p strong{{color:var(--fg)}}
.legend{{display:flex;flex-wrap:wrap;gap:8px 18px;font:500 12px/1.4 var(--mono);color:var(--mute);text-transform:uppercase;letter-spacing:.08em}}
.legend b{{color:var(--fg);font-weight:500}}
h2{{font:400 28px/1 var(--display);letter-spacing:-.02em;margin:40px 0 14px}}
.sheet{{overflow-x:auto;border:1px solid var(--line);background:#111;border-radius:4px}}.sheet img{{display:block;width:100%;min-width:720px;height:auto}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,360px),1fr));gap:20px;padding-bottom:64px}}
.card{{background:var(--card);border:1px solid var(--line);display:flex;flex-direction:column;min-width:0}}
.card.film{{border-top:6px solid var(--acc)}}
video{{width:100%;max-width:100%;aspect-ratio:16/9;display:block;background:#000}}
.meta{{padding:14px 16px 4px;display:grid;gap:6px;min-width:0}}
h3{{margin:0;font:800 18px/1.25 var(--body);display:flex;gap:8px;align-items:center;flex-wrap:wrap;text-wrap:balance}}
h3 b{{font:500 10px/1 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--acc-ink);background:var(--acc);padding:4px 7px}}
.meta p{{margin:0;color:var(--mute);font-size:14px}}.use em{{font-style:normal;font-weight:600;color:var(--fg)}}
.sw{{display:flex;gap:4px}}.sw i{{width:20px;height:20px;border:1px solid var(--line)}}
code{{font:500 12px/1.4 var(--mono);color:var(--mute);overflow-wrap:anywhere}}
.strip{{display:grid;grid-template-columns:repeat(5,1fr);gap:2px;padding:10px 2px 2px;margin-top:auto}}.strip img{{width:100%;max-width:100%;display:block}}
a:focus-visible,video:focus-visible{{outline:3px solid var(--acc);outline-offset:2px}}
</style>
<div class="wrap">
<header><span class="eyebrow">motion-studio · style library · {len(ready)} looks</span>
<h1>Maximalist Style Gallery</h1>
<p>Every look renders the same timeline: the <strong>We Are the Maximalists</strong> invitation for The Deputy's Maximalist Team. Lyrics land word by word on the song, and facts land on the beat. The five cards with a red top rule are the full-length film options; the rest are library styles, ready for any project.</p>
<div class="legend"><span><b>Strip &amp; sheet columns</b></span><span>title</span><span>chorus lyric</span><span>fact</span><span>rapid facts</span><span>call to action</span><span><b>Clips</b> first chorus, 59.5–75.5 s</span></div></header>
<h2>Contact sheet</h2>
<div class="sheet"><img src="contact-sheet.jpg" alt="Contact sheet: each style in a row across five cue types" width="{sheet.width}" height="{sheet.height}"></div>
<h2>Styles</h2>
<main class="grid">{''.join(cards)}</main></div>'''
open(f'{OUT}/index.html', 'w').write(page); print('gallery →', f'{OUT}/index.html')
