"""Step 5: the graphics. Glass-panel scenes cued to spoken words, built into a HyperFrames project (lesson/film/).

Layers, bottom to top: plate and soft colour (bg) > the presenter track > name plate and cover plates (under)
> full-frame media > glass scenes and full-frame diagrams (gfx).

A lesson's scenes.py is run with these helpers in scope:
  sc(id, start, end, html, kind="")       a scene in the right-hand panel (kind "full" = whole frame); it fades out by itself
  head(id, chip, title, t)                 the chip and headline of a panel; returns HTML
  IN(selector, t, "{duration:.4}")         ease an element in at time t (no bounce: the owner found bounce reads as jitter)
  strip(id, images, top, t, dur)           a tray of images that scrolls slowly
  media(src, start, end, style, z)         a video clip under the graphics (full frame by default)
  cap(id, start, end, chip, extra_html)    a caption chip (and optional tiles) over a full-frame clip
  dia(id, start, end, chip, title, html)   a full-frame diagram on its own plate (presenter hidden, voice over)
  bars(n, color, seed)                     waveform bars
  cue(paragraph, word, nth=0), PS, DUR, T  timing from the narration;  J.append("...")  raw GSAP lines on timeline `tl`
JS helpers available in those lines: IN, OUT, count(sel, to, t, fmt), words(sel, t, step), glowN(sel, t), draw(sel, t, dur), wave(sel, t, n).
"""
import math, pathlib, re
from academy.lesson import presenter

HERE = pathlib.Path(__file__).resolve().parent


def build(L):
    DUR, T, PS, cue = L.DUR, L.T, L.PS, L.cue
    H, J, FF = [], [], []
    side_of = {p["presenter"]: presenter(p["presenter"]).get("side", "left") for p in L.paras}
    two_sided = len(set(side_of.values())) > 1 or "right" in side_of.values()

    def side_at(t):
        i = max([k for k in range(len(L.paras)) if PS[k] <= t + 0.2] or [0])
        return side_of[L.paras[i]["presenter"]]

    def sc(sid, start, end, inner, kind=""):
        if "full" not in kind and side_at(start) == "right": kind = (kind + " mirror").strip()      # presenter on the right: panel on the left
        H.append(f'<div id="{sid}" class="clip scene {kind}" data-start="{round(start, 3)}" data-duration="{round(end - start, 3)}" data-layout-allow-overflow data-layout-allow-overlap><div class="inner" id="{sid}i">{inner}</div></div>')
        J.append(f'OUT("#{sid}i",{round(end - 0.34, 3)});')

    def IN(sel, t, extra=""):
        J.append(f'IN("{sel}",{round(t, 3)}{"," + extra if extra else ""});')

    def head(sid, chip, title, t):
        J.append(f'IN("#{sid}-chip",{round(t, 3)},{{duration:.4}});tl.fromTo("#{sid}-h",{{opacity:0,filter:"blur(10px)"}},{{opacity:1,filter:"blur(0px)",duration:.3,ease:"power3.out"}},{round(t + 0.2, 3)});')
        return f'<span class="chip glass" id="{sid}-chip"><i></i>{chip}</span><h2 id="{sid}-h">{title}</h2>'

    def strip(sid, imgs, top, t, dur, w=300, h=169):
        cells = "".join(f'<img src="assets/{i}" style="width:{w}px;height:{h}px" alt="">' for i in imgs * 2)
        J.append(f'IN("#{sid}",{round(t, 3)});tl.fromTo("#{sid}r",{{x:0}},{{x:{-(w + 14) * len(imgs) * 0.7:.0f},duration:{round(dur, 2)},ease:"none"}},{round(t, 3)});')
        return f'<div class="tray glass" id="{sid}" style="top:{top}px;height:{h + 36}px" data-layout-ignore><div class="row" id="{sid}r">{cells}</div></div>'

    def media(src, start, end, style="left:0;top:0;width:1920px;height:1080px", z=20):
        FF.append(f'<video id="m{len(FF)}" class="clip" src="assets/{src}" data-start="{round(start, 3)}" data-duration="{round(end - start, 3)}" data-track-index="2" muted playsinline style="position:absolute;{style};object-fit:cover;z-index:{z}"></video>')

    def cap(sid, start, end, chip, extra=""):
        sc(sid, start, end, f'<span class="chip glass cap" id="{sid}-c"><i></i>{chip}</span>{extra}', "full")
        IN(f"#{sid}-c", start + 0.15, "{duration:.4}")

    def dia(sid, start, end, chip, title, inner, t=None):
        t = start + 0.2 if t is None else t
        sc(sid, start, end, '<div class="dplate" data-layout-ignore><i class="db d1"></i><i class="db d2"></i><i class="db d3"></i><i class="db d4"></i></div>'
           f'<div class="dhead">{head(sid, chip, title, t)}</div>{inner}', "full")
        J.append(f'tl.fromTo("#{sid} .dplate",{{opacity:0}},{{opacity:1,duration:.3}},{round(start, 3)});')

    def bars(n, color, seed):
        return "".join(f'<i style="background:{color};height:{18 + 82 * abs(math.sin(i * 1.7 + seed) * math.cos(i * 0.37 + seed * 2)):.0f}%"></i>' for i in range(n))

    ns = dict(sc=sc, IN=IN, head=head, strip=strip, media=media, cap=cap, dia=dia, bars=bars, cue=cue, PS=PS, T=T, DUR=DUR, J=J, H=H, math=math)
    if (L.dir / "scenes.py").exists(): exec(compile((L.dir / "scenes.py").read_text(), str(L.dir / "scenes.py"), "exec"), ns)   # a trusted lesson in the repo
    else: from academy import spec as S; S.apply(L.cfg, ns)                                                                  # a JSON spec (MVAI's API)

    CSS = (HERE / "kit.css").read_text()
    if L.cfg.get("design", 2 if not (L.dir / "lesson.json").exists() else 1) >= 2:   # MVAI lessons: the owner's contrast fix (2026-11-16); the bundle's lessons stay design 1
        CSS += (HERE / "kit-v2.css").read_text()
    if two_sided: CSS += "\n.scene.mirror{left:80px}\n#rail{left:80px;right:80px;bottom:20px;height:8px}\n"
    badge = L.cfg.get("badge", "Alberta AI Academy · Lesson")
    GFX = f"""<template>
<style>{CSS}</style>
<div id="root" data-composition-id="gfx" data-width="1920" data-height="1080">
{chr(10).join(H)}
<div id="furn" class="clip" data-start="0" data-duration="{DUR}" data-layout-ignore><div id="badge" class="glass">{badge}</div><div id="rail" class="neu"><i id="railf"></i></div></div>
</div>
<script>
const tl = gsap.timeline({{paused:true}});
const IN = (sel, t, o={{}}) => tl.fromTo(sel, {{opacity:0, y:26}}, {{opacity:1, y:0, duration:.7, ease:"power3.out", force3D:true, ...o, ...(o.duration ? {{duration:o.duration+.25}} : {{}})}}, t);
const OUT = (sel, t) => tl.to(sel, {{opacity:0, y:-14, duration:.3, ease:"power2.in", force3D:true}}, t);
const count = (sel, to, t, fmt) => {{ const o={{v:0}}, el=document.querySelector(sel); tl.to(o, {{v:to, duration:1.0, ease:"power3.out", onUpdate:()=>{{ el.textContent = fmt(o.v); }}}}, t); }};
const words = (sel, t, step) => document.querySelectorAll(sel).forEach((w,i)=>tl.fromTo(w,{{opacity:0,filter:"blur(6px)"}},{{opacity:1,filter:"blur(0px)",duration:.14}},t+i*step));
const glowN = (sel, t) => {{ tl.fromTo(sel+" .glow",{{opacity:0}},{{opacity:1,duration:.12}},t); tl.to(sel+" .glow",{{opacity:0,duration:.6}},t+.8); }};
const draw = (sel, t, d) => tl.fromTo(sel,{{strokeDashoffset:110}},{{strokeDashoffset:0,duration:d,ease:"power1.inOut"}},t);
const wave = (sel, t, n) => document.querySelectorAll(sel).forEach((b,i)=>{{ for(let k=0;k<n;k++) tl.to(b,{{scaleY:.3+.7*Math.abs(Math.sin(i*1.9+k*2.1)),duration:.4,ease:"sine.inOut"}},t+k*.4); }});
tl.fromTo("#railf",{{scaleX:0}},{{scaleX:1,duration:{DUR},ease:"none"}},0);
{chr(10).join(J)}
window.__timelines["gfx"] = tl;
</script>
</template>
"""
    BG = re.sub(r'data-duration="[\d.]+"', f'data-duration="{DUR}"', (HERE / "bg_template.html").read_text()).replace("k<11", f"k<{max(11, math.ceil(DUR / 20) + 1)}")

    if two_sided:   # a mirrored set of colour patches behind the left-hand panel, faded in while the right-hand presenter speaks
        first = side_of[L.presenter_of(L.visible()[0])]
        mir = "".join(f'<div class="blob" id="b{i}m"></div>' for i in (1, 2, 3, 4))
        BG = BG.replace('<div class="blob" id="b1">', '<div id="blobsL" style="opacity:%d"><div class="blob" id="b1">' % (1 if first == "left" else 0))
        BG = BG.replace('<div class="blob" id="b4"></div>', '<div class="blob" id="b4"></div></div><div id="blobsR" style="opacity:%d">%s</div>' % (0 if first == "left" else 1, mir))
        BG = BG.replace("</style>", "#b1m{left:360px;top:120px;width:520px;height:520px;background:var(--teal)} #b2m{left:-40px;top:440px;width:560px;height:560px;background:var(--gold)}\n"
                        "#b3m{left:380px;top:620px;width:460px;height:460px;background:var(--blue);opacity:.42} #b4m{left:20px;top:40px;width:380px;height:380px;background:var(--rose);opacity:.38}\n</style>")
        sw, vis = "", L.visible()
        for a_, b_ in zip(vis, vis[1:]):
            sa, sb = side_of[L.presenter_of(a_)], side_of[L.presenter_of(b_)]
            if sa != sb: sw += f'tl.to("#blobs{sa[0].upper()}",{{opacity:0,duration:.5,ease:"power2.inOut"}},{round(b_["start"] - 0.25, 3)});tl.to("#blobs{sb[0].upper()}",{{opacity:1,duration:.5,ease:"power2.inOut"}},{round(b_["start"] - 0.25, 3)});'
        BG = BG.replace('window.__timelines["bg"] = tl;', sw + 'window.__timelines["bg"] = tl;')

    # cover plates: wherever the presenter is off screen, a constant plate hides her layer, so slide-to-slide changes never flash her
    gaps, prev = [], 0.0
    for a_, b_ in sorted(L.segments()):
        if a_ - prev > 0.05: gaps.append((prev, a_))
        prev = b_
    covers = "".join(f'<div id="cv{k}" class="clip cv" data-start="{round(a_, 3)}" data-duration="{round(b_ - a_, 3)}" data-layout-ignore><div class="dplate" id="cv{k}p" style="opacity:0"><i class="db d1"></i><i class="db d2"></i><i class="db d3"></i><i class="db d4"></i></div></div>' for k, (a_, b_) in enumerate(gaps))
    cjs = "".join(f'tl.fromTo("#cv{k}p",{{opacity:0}},{{opacity:1,duration:.3}},{round(a_, 3)});tl.to("#cv{k}p",{{opacity:0,duration:.34,ease:"power2.in"}},{round(b_ - 0.34, 3)});' for k, (a_, b_) in enumerate(gaps))
    # name plate: one per stretch of the same presenter
    spans = []
    for i, p in enumerate(L.paras):
        if spans and spans[-1][0] == p["presenter"]: spans[-1][2] = L.PS[i + 1]
        else: spans.append([p["presenter"], L.PS[i], L.PS[i + 1]])
    spans[0][1] = 0.8; spans[-1][2] = DUR
    plates, pjs = "", ""
    for k, (name, a_, b_) in enumerate(spans):
        pr = presenter(name); right = " right" if pr.get("side") == "right" else ""; pid = "np" if k == 0 else f"np{k}"; cid = "npc" if k == 0 else f"npc{k}"
        plates += f'<div id="{cid}" class="clip" data-start="{a_}" data-duration="{round(b_ - a_, 2) if len(spans) > 1 else DUR - 0.8}" data-layout-ignore><div id="{pid}" class="np{right}"><b>{pr["display_name"]}</b>{pr["plate"]}</div></div>'
        pjs += f'tl.fromTo("#{pid}",{{opacity:0,y:20}},{{opacity:1,y:0,duration:.5,ease:"power3.out"}},{round(a_ + 0.1, 3)}); '
    UNDER = f"""<template>
<style>#root{{position:absolute;inset:0;font-family:'Inter',sans-serif;--teal:#17b3ac;--gold:#f4a81d;--blue:#3f6df0;--rose:#ef5d7c}}
.np{{position:absolute;left:80px;bottom:64px;padding:16px 26px;border-radius:22px;font-size:26px;color:#22303f;background:linear-gradient(135deg,rgba(255,255,255,.7),rgba(255,255,255,.3));-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);border:1.5px solid rgba(255,255,255,.75);box-shadow:0 20px 50px rgba(36,46,66,.22)}}
.np.right{{left:auto;right:80px}}
.np b{{font-family:'Outfit',sans-serif;font-weight:700;font-size:32px;display:block;color:#141a22}}
.cv{{position:absolute;inset:0}}
.cv .dplate{{opacity:0}}
.dplate{{position:absolute;inset:0;background:linear-gradient(100deg,#b9bec3 0%,#c3c8cd 50%,#c9ced3 100%);overflow:hidden}}
.db{{position:absolute;border-radius:50%;filter:blur(110px);opacity:.5;display:block}}
.d1{{left:80px;top:160px;width:560px;height:560px;background:var(--teal)}}.d2{{left:1300px;top:480px;width:620px;height:620px;background:var(--gold)}}
.d3{{left:700px;top:640px;width:520px;height:520px;background:var(--blue);opacity:.36}}.d4{{left:1380px;top:-80px;width:460px;height:460px;background:var(--rose);opacity:.34}}</style>
<div id="root" data-composition-id="under" data-width="1920" data-height="1080">{plates}{covers}</div>
<script>const tl = gsap.timeline({{paused:true}}); {pjs}{cjs} window.__timelines["under"] = tl;</script>
</template>
"""
    # presenter tracks: one per side; at a change of presenter the film fades from one side's track to the other
    ptracks = '<video id="ptrack" class="clip pres" src="assets/presenter_track.mp4" data-start="0" data-duration="%s" data-track-index="1" muted playsinline></video>' % DUR
    mjs = ""
    if two_sided:
        vis = L.visible(); first = side_of[L.presenter_of(vis[0])]
        ptracks = "".join(f'<video id="ptrack{sd[0].upper()}" class="clip pres{" right" if sd == "right" else ""}" src="assets/{fn}" data-start="0" data-duration="{DUR}" data-track-index="1" muted playsinline style="opacity:{1 if sd == first else 0}"></video>'
                          for sd, fn in (("left", "presenter_track.mp4"), ("right", "presenter_track_right.mp4")) if sd in side_of.values())
        for a_, b_ in zip(vis, vis[1:]):
            sa, sb = side_of[L.presenter_of(a_)], side_of[L.presenter_of(b_)]
            if sa != sb:
                t = round(b_["start"] - 0.25, 3)
                mjs += f'mtl.to("#ptrack{sa[0].upper()}",{{{{opacity:0,duration:.4,ease:"power2.inOut"}}}},{t});mtl.to("#ptrack{sb[0].upper()}",{{{{opacity:1,duration:.4,ease:"power2.inOut"}}}},{t});'.replace("{{", "{").replace("}}", "}")
    INDEX = f"""<!doctype html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=1920, height=1080"><title>{L.cfg["title"]}</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>*{{box-sizing:border-box}}html,body{{margin:0;background:#bdc2c7}}#root{{position:relative;width:1920px;height:1080px;overflow:hidden;background:#bdc2c7}}
.pres{{position:absolute;left:0;top:0;width:1920px;height:1080px;object-fit:cover;z-index:10;-webkit-mask-image:linear-gradient(90deg,#000 0%,#000 43%,transparent 52%);mask-image:linear-gradient(90deg,#000 0%,#000 43%,transparent 52%)}}
.pres.right{{-webkit-mask-image:linear-gradient(270deg,#000 0%,#000 43%,transparent 52%);mask-image:linear-gradient(270deg,#000 0%,#000 43%,transparent 52%)}}</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="1920" data-height="1080">
  <div id="bg" data-composition-id="bg" data-composition-src="compositions/bg.html" data-start="0" data-duration="{DUR}" data-track-index="0" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:1"></div>
  {ptracks}
  <div id="under" data-composition-id="under" data-composition-src="compositions/under.html" data-start="0" data-duration="{DUR}" data-track-index="3" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:15"></div>
  {chr(10).join(FF)}
  <audio id="voice" class="clip" src="assets/narration.mp3" data-start="0" data-duration="{T['duration']}" data-track-index="4" data-volume="1"></audio>
  <div id="gfx" data-composition-id="gfx" data-composition-src="compositions/gfx.html" data-start="0" data-duration="{DUR}" data-track-index="5" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:40"></div>
</div>
<script>window.__timelines = window.__timelines || {{}}; const mtl = gsap.timeline({{paused:true}}); {mjs} window.__timelines["main"] = mtl;</script>
</body></html>
"""
    if L.cfg.get("together"):   # MVAI: both presenters on screen in the together stretches (layout 2); nothing changes without them
        from academy import mvai_together as MT; INDEX, UNDER = MT.patch(L, INDEX, UNDER)
    for name, text in (("index.html", INDEX), ("compositions/gfx.html", GFX), ("compositions/bg.html", BG), ("compositions/under.html", UNDER)):
        (L.film / name).write_text(text)
    for f, body in (("hyperframes.json", '{"$schema":"https://hyperframes.heygen.com/schema/hyperframes.json","paths":{"blocks":"compositions","components":"compositions/components","assets":"assets"}}'),
                    ("package.json", '{"name":"film","private":true,"type":"module"}'), ("meta.json", '{"id":"%s","name":"%s"}' % (L.dir.name, L.cfg["title"]))):
        if not (L.film / f).exists(): (L.film / f).write_text(body)
    print(f"build: {len(H)} graphic scenes, {len(FF)} media clips, {len(gaps)} cover plates, duration {DUR}s")
