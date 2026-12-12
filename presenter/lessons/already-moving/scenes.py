"""Scenes for the lesson "How we made Already Moving".

This file is run by academy.kit with these names in scope: sc, IN, head, strip, media, cap, dia, bars (scene helpers),
cue(paragraph, word, nth=0) and PS (paragraph start times) for timing, DUR, T, J (raw GSAP lines), math.
Every element is cued to a spoken word; nothing uses a hard-coded time.
"""
BOARD = ["b_sh01.jpg", "b_sh04.jpg", "b_sh09.jpg", "b_sh13.jpg", "b_sh14.jpg", "b_sh16.jpg", "b_sh18.jpg", "b_sh29.jpg", "b_sh40.jpg", "b_sh47.jpg", "b_sh58.jpg", "b_sh62.jpg"]

# ── 1  Verity ────────────────────────────────────────────────────────────────
t_join = cue(1, "join") - 0.35
sc("s1a", 0.2, t_join, head("s1a", "Your instructor", "Hi, I'm <b>Verity</b>", cue(1, "Verity") - 0.3) + '''
 <div class="card glass" id="s1a-c1" style="top:230px;height:150px"><div class="big">AI personality</div><div class="small">created by the Ministry of Technology and Innovation</div></div>
 <div class="duo" style="top:410px"><div class="tile glass" id="s1a-t1"><div class="k">Supports</div><div class="v">Agency 2026</div></div>
 <div class="tile glass" id="s1a-t2"><div class="k">Teaches at</div><div class="v">Alberta AI Academy</div></div></div>''' + strip("s1a-s", BOARD[:8], 620, cue(1, "Agency") + 1.2, 7.5))
IN("#s1a-c1", cue(1, "AI")); IN("#s1a-t1", cue(1, "Agency")); IN("#s1a-t2", cue(1, "Alberta"))
names = [("Janak", "Jan"), ("Zoran", "Zoran"), ("Michelle", "Michelle"), ("Jas", "Jazz"), ("Erin", "Aaron"), ("and others", "others")]
sc("s1b", t_join + 0.15, PS[1] - 0.1, head("s1b", "The Academy", "Human instructors, <b>plus one</b>", t_join + 0.3) +
   '<div class="pills" style="top:240px">' + "".join(f'<span class="pill glass" id="s1b-n{i}">{n}</span>' for i, (n, _) in enumerate(names)) + '</div>'
   '<div class="card glass" id="s1b-c" style="top:470px;height:300px"><div class="huge" id="s1b-n">0</div><div class="small">Alberta public servants learning and applying AI</div><div class="bar neu"><i id="s1b-b"></i></div></div>')
for i, (_, w) in enumerate(names):
    IN(f"#s1b-n{i}", cue(1, w), "{duration:.4}")
t30 = cue(1, "30")
IN("#s1b-c", t30 - 0.6); J.append(f'count("#s1b-n",30000,{t30},v=>Math.round(v).toLocaleString("en-CA")+"+");tl.fromTo("#s1b-b",{{scaleX:0}},{{scaleX:1,duration:1.6,ease:"power3.out"}},{t30});')

# ── 2  the video you just saw ────────────────────────────────────────────────
media("m_pop.mp4", PS[1], PS[2])
quad = [("No", "camera crew", cue(2, "camera")), ("No", "studio", cue(2, "studio")), ("One", "person", cue(2, "person")), ("Under", "2 hours", cue(2, "under"))]
cap("s2", PS[1], PS[2], "The video you just saw", '<div class="row4 ffl" style="left:80px;bottom:110px">' + "".join(
    f'<div class="tile glass" id="s2-t{i}"><div class="k">{a}</div><div class="v">{b}</div></div>' for i, (a, b, _) in enumerate(quad)) + '</div>')
for i, (_, _, t) in enumerate(quad):
    IN(f"#s2-t{i}", t - 0.1)

# ── 3  five stages (diagram) ─────────────────────────────────────────────────
stages = [("The song", "Suno", "song"), ("The character", "Midjourney", "character"), ("The plan", "Nexus and Claude", "plan"), ("The video", "Higgsfield", "video"), ("Review", "People", "review")]
dia("s3", PS[2], PS[3], "The big picture", "Five stages, <b>one at a time</b>",
    '<svg class="dsvg" viewBox="0 0 1920 1080" data-layout-ignore><path id="s3-line" pathLength="100" stroke-dasharray="100 120" d="M150 560 L1770 560" fill="none" stroke="#0c8f89" stroke-width="6" stroke-linecap="round"/></svg>'
    + "".join(f'<div class="stage glass" id="s3-n{i}" style="left:{96 + i * 350}px;top:400px"><span class="num neu-out">{i + 1}</span><div class="v">{a}</div><div class="k">{b}</div><i class="glow"></i></div>' for i, (a, b, _) in enumerate(stages)),
    t=PS[2] + 0.3)
J.append(f'draw("#s3-line",{cue(3, "five")},{round(cue(3, "review") - cue(3, "five") + 0.4, 2)});')
for i, (_, _, w) in enumerate(stages):
    IN(f"#s3-n{i}", cue(3, w) - 0.1); J.append(f'glowN("#s3-n{i}",{cue(3, w) + 0.25});')

# ── 4  Suno ──────────────────────────────────────────────────────────────────
tracks = [("Pop", "2:53", "var(--gold)"), ("Folk ballad", "2:36", "var(--blue)"), ("Acoustic", "3:09", "var(--teal)")]
sc("s4", PS[3], PS[4] - 0.1, head("s4", "Stage 1 · The song", "<b>Suno</b>, a music creator", cue(4, "Suno") - 0.3) +
   '<div class="flow" style="top:232px"><span class="pill glass" id="s4-f1">Lyrics, with Claude</span><em id="s4-a1">→</em><span class="pill glass" id="s4-f2">Style guide</span><em id="s4-a2">→</em><span class="pill glass dark" id="s4-f3">Suno</span></div>'
   '<div class="card glass lyr" id="s4-l" style="top:330px;height:150px"><div class="small">“Don’t tell me slow down, we’re already moving. Ground’s shaking right now, can you feel it too?”</div></div>'
   '<div class="trio" style="top:510px">' + "".join(
       f'<div class="tile glass trk" id="s4-t{i}"><div class="k">{n}</div><div class="v">{d}</div><div class="wave">{bars(16, c, i)}</div><b class="ring"></b></div>' for i, (n, d, c) in enumerate(tracks)) + '</div>')
IN("#s4-f1", cue(4, "lyrics"), "{duration:.4}"); IN("#s4-l", cue(4, "lyrics") + 0.7)
IN("#s4-a1", cue(4, "lyrics", 1), "{duration:.3}"); IN("#s4-f2", cue(4, "style") - 0.1, "{duration:.4}"); IN("#s4-a2", cue(4, "into") - 0.1, "{duration:.3}"); IN("#s4-f3", cue(4, "into") + 0.2, "{duration:.4}")
for i in range(3):
    IN(f"#s4-t{i}", cue(4, "returned") + i * 0.2)
J.append(f'wave("#s4 .wave i",{cue(4, "returned") + 0.4},9);tl.fromTo("#s4-t0 .ring",{{opacity:0}},{{opacity:1,duration:.2}},{cue(4, "kept")});tl.fromTo("#s4-t2 .ring",{{opacity:0}},{{opacity:1,duration:.2}},{cue(4, "kept") + 0.35});')

# ── 5  Midjourney ────────────────────────────────────────────────────────────
t5b = cue(5, "handful") - 0.35
sc("s5a", PS[4], t5b, head("s5a", "Stage 2 · The character", "<b>Midjourney</b>, an image generator", cue(5, "mid") - 0.3) +
   '<div class="card glass prompt" id="s5a-p" style="top:232px;height:170px"><span class="mono">Request</span><div class="small">A lead singer for a music video called Already Moving, from Alberta, with curly brown hair</div></div>'
   '<div class="quad" style="top:430px">' + "".join(f'<div class="ph glass" id="s5a-i{i}"><img src="assets/mj_{n}.jpg" alt=""></div>' for i, n in enumerate((5, 3, 1, 4))) + '</div>')
IN("#s5a-p", cue(5, "request") - 0.2)
for i in range(4):
    IN(f"#s5a-i{i}", cue(5, "offered") - 0.3 + i * 0.25)
fr8 = ["b_sh04.jpg", "b_sh13.jpg", "b_sh16.jpg", "b_sh47.jpg", "b_sh58.jpg", "b_sh62.jpg", "folk_03.jpg", "folk_13.jpg"]
lines = "".join(f'<path id="s5b-l{i}" pathLength="100" stroke-dasharray="100 120" d="M470 {360 + (i % 3) * 240} C 620 {360 + (i % 3) * 240}, 640 {445 + (i // 4) * 260}, {790 + (i % 4) * 270} {445 + (i // 4) * 260}" fill="none" stroke="#0c8f89" stroke-width="3" opacity=".7"/>' for i in range(8))
dia("s5b", t5b, PS[5], "Stage 2 · The character", "The same photos, <b>in every shot</b>",
    f'<svg class="dsvg" viewBox="0 0 1920 1080" data-layout-ignore>{lines}</svg>'
    + "".join(f'<div class="ph glass refp" id="s5b-p{i}" style="left:250px;top:{250 + i * 240}px"><img src="assets/mj_{n}.jpg" alt=""><b class="ring"></b></div>' for i, n in enumerate((5, 3, 1)))
    + "".join(f'<div class="ph glass frm" id="s5b-f{i}" style="left:{790 + (i % 4) * 270}px;top:{370 + (i // 4) * 260}px"><img src="assets/{f}" alt=""></div>' for i, f in enumerate(fr8))
    + '<span class="pill glass dark ffl" id="s5b-k" style="left:790px;top:910px">Same person in every shot</span><span class="mono ffl" id="s5b-m" style="left:250px;top:990px">Reference photos</span>')
for i in range(3):
    IN(f"#s5b-p{i}", cue(5, "handful") + i * 0.2); J.append(f'tl.fromTo("#s5b-p{i} .ring",{{opacity:0}},{{opacity:1,duration:.2}},{cue(5, "reference") + i * 0.12});')
IN("#s5b-m", cue(5, "reference"), "{duration:.3}")
for i in range(8):
    J.append(f'draw("#s5b-l{i}",{cue(5, "every") + i * 0.12},.6);'); IN(f"#s5b-f{i}", cue(5, "every") + 0.35 + i * 0.12, "{duration:.4}")
IN("#s5b-k", cue(5, "same", 1), "{duration:.4}")

# ── 6  the plan: research, then Nexus ────────────────────────────────────────
t6b = cue(6, "Then") - 0.15
media("m_x.mp4", PS[5], t6b)
cap("s6a", PS[5], t6b, "Stage 3 · The plan · research first",
    '<span class="pill glass ffl" id="s6a-a" style="left:40px;top:815px">@jasondainter · “99% AI”</span><span class="pill glass ffl" id="s6a-b" style="left:980px;top:815px">@Extraltodeus · slopcore</span>'
    '<div class="tile glass ffl" id="s6a-c" style="left:980px;top:120px;width:760px"><div class="k">Found with Grok, on X</div><div class="v">How the best ones were made</div></div>')
IN("#s6a-c", cue(6, "Grok") - 0.2); IN("#s6a-a", cue(6, "best"), "{duration:.4}"); IN("#s6a-b", cue(6, "best") + 0.5, "{duration:.4}")
files = [("already_moving.mp3", "song"), ("reference photos of Verity", "photos"), ("research notes from X", "research"), ("the idea, in a few lines", "description")]
sc("s6b", t6b, PS[6] - 0.1, head("s6b", "Stage 3 · The plan", "<b>Nexus</b>", cue(6, "Nexus") - 0.3) +
   '<div class="card glass" id="s6b-d" style="top:214px;height:150px"><div class="small wr" id="s6b-w">' + " ".join(f"<span>{w}</span>" for w in "The secure Government of Alberta AI sandbox".split()) + '</div></div>'
   '<div class="card glass term" id="s6b-t" style="top:392px;height:400px"><div class="tbar"><i></i><i></i><i></i><span class="mono">claude code · session</span></div>'
   + "".join(f'<div class="file" id="s6b-f{i}"><b>+</b>{f}</div>' for i, (f, _) in enumerate(files)) + '</div>')
IN("#s6b-d", cue(6, "Nexus")); J.append(f'words("#s6b-w span",{cue(6, "secure") - 0.1},.22);'); IN("#s6b-t", cue(6, "session") - 0.3)
for i, (_, w) in enumerate(files):
    J.append(f'tl.fromTo("#s6b-f{i}",{{opacity:0,x:-40}},{{opacity:1,x:0,duration:.35,ease:"expo.out"}},{cue(6, w) - 0.1});')

# ── 7  listening first (diagram) ─────────────────────────────────────────────
X0, XW = 180, 1560
sung = ["Don’t", "tell", "me", "slow", "down", "we’re", "already", "moving"]
beatl = "".join(f'<i class="beat{" cutl" if k % 4 == 0 else ""}" id="s7-b{k}" style="left:{X0 + k * XW / 16:.0f}px"></i>' for k in range(17))
dia("s7", PS[6], PS[7], "The director", "<b>Claude Fable 5.2</b> listens first",
    f'<div class="lanes" style="left:{X0}px;width:{XW}px">'
    f'<div class="lane2 glass" id="s7-mix" style="top:250px"><span class="mono">The song</span><div class="wv">{bars(120, "#5b6676", 1)}</div></div>'
    f'<div class="lane2 glass" id="s7-vox" style="top:250px"><span class="mono">My voice</span><div class="wv">{bars(120, "var(--teal)", 2)}</div></div>'
    f'<div class="lane2 glass" id="s7-ins" style="top:250px"><span class="mono">Instruments</span><div class="wv">{bars(120, "var(--gold)", 3)}</div></div></div>'
    + "".join(f'<span class="wchip ffl" id="s7-w{i}" style="left:{X0 + 250 + i * 160}px;top:386px">{w}</span>' for i, w in enumerate(sung))
    + f'<div class="beats2" data-layout-ignore>{beatl}</div>'
    '<div class="tile glass ffl" id="s7-bpm" style="left:1380px;top:96px;width:360px"><div class="k">Tempo</div><div class="v"><span id="s7-n">0</span> beats a minute</div></div>'
    + "".join(f'<div class="ph glass ffl cutf" id="s7-c{i}" style="left:{X0 + i * XW / 4 + 8:.0f}px;top:700px"><img src="assets/{BOARD[i + 3]}" alt=""></div>' for i in range(4))
    + '<span class="pill glass dark ffl" id="s7-k" style="left:180px;top:965px">Every cut lands on the beat</span>', t=cue(7, "Fabel") - 0.4)
IN("#s7-mix", cue(7, "listening") - 0.3)
ts = cue(7, "separated")
J.append(f'tl.fromTo("#s7-vox",{{opacity:0,y:0}},{{opacity:1,y:0,duration:.3}},{ts});tl.fromTo("#s7-ins",{{opacity:0,y:0}},{{opacity:1,y:190,duration:.6,ease:"power3.out"}},{ts});tl.to("#s7-mix",{{opacity:0,duration:.3}},{ts});')
for i in range(8):
    J.append(f'tl.fromTo("#s7-w{i}",{{opacity:0,y:-16,scale:.8}},{{opacity:1,y:0,scale:1,duration:.25,ease:"power3.out"}},{cue(7, "timed") + i * 0.14});')
tt = cue(7, "tempo")
for k in range(17):
    J.append(f'tl.fromTo("#s7-b{k}",{{scaleY:0}},{{scaleY:1,duration:.25,ease:"power2.out"}},{round(tt + k * 0.07, 3)});')
IN("#s7-bpm", tt); J.append(f'count("#s7-n",126,{cue(7, "126") - 0.2},v=>String(Math.round(v)));')
tc = cue(7, "cut")
J.append(f'tl.to("#s7 .cutl",{{backgroundColor:"#f4a81d",scaleX:3,duration:.25}},{tc});')
for i in range(4):
    IN(f"#s7-c{i}", tc + 0.3 + i * 0.22, "{duration:.4}")
IN("#s7-k", cue(7, "every", 1), "{duration:.4}")

# ── 8  the storyboard ────────────────────────────────────────────────────────
t8b = cue(8, "built") - 0.5
dia("s8a", PS[7], t8b, "The storyboard", "One song, cut into <b>shots</b>",
    '<div class="card glass sheetbig" id="s8a-s" data-layout-ignore><img src="assets/sheet_pop.jpg" alt=""><div class="wipe" id="s8a-w"></div></div>'
    '<div class="row3 ffl" style="left:80px;top:850px"><span class="pill glass" id="s8a-p1">Each piece starts on the beat</span><span class="pill glass" id="s8a-p2">One piece = one shot: a picture and a written request</span><span class="pill glass dark" id="s8a-p3">GPT Image drew the missing pictures</span></div>', t=PS[7] + 0.3)
IN("#s8a-s", cue(8, "cut") - 0.4); J.append(f'tl.fromTo("#s8a-w",{{scaleX:1}},{{scaleX:0,duration:5.5,ease:"power1.inOut"}},{cue(8, "cut")});')
IN("#s8a-p1", cue(8, "starting") - 0.2, "{duration:.4}"); IN("#s8a-p2", cue(8, "Each") + 0.4, "{duration:.4}"); IN("#s8a-p3", cue(8, "GPT"), "{duration:.4}")
sc("s8b", t8b, PS[8], '<div class="shot" id="s8b-w" data-layout-ignore><img src="assets/tool.jpg" id="s8b-img" alt=""></div><span class="chip glass cap" id="s8b-c"><i></i>The storyboard tool · review and approve every shot</span>'
   '<div class="banner glass" id="s8b-b"><span>Pictures are cheap.</span> <b>Video is not.</b></div>', "full")
J.append(f'tl.fromTo("#s8b-w",{{opacity:0}},{{opacity:1,duration:.25}},{round(t8b, 3)});tl.fromTo("#s8b-img",{{scale:1.0,x:0,y:0}},{{scale:1.12,x:-60,y:-30,duration:{round(PS[8] - t8b, 2)},ease:"power1.inOut"}},{round(t8b, 3)});')
IN("#s8b-c", t8b + 0.3, "{duration:.4}"); IN("#s8b-b", cue(8, "Pictures") - 0.15)

# ── 9  Higgsfield ────────────────────────────────────────────────────────────
th = cue(9, "Higgsfield")
media("m_hf.mp4", th + 0.9, PS[9] - 0.1, style="left:960px;top:392px;width:860px;height:430px;border-radius:22px", z=45)
sc("s9", PS[8], PS[9] - 0.1, head("s9", "Stage 4 · The video", "<b>Higgsfield</b>, many video models", th - 0.3) +
   '<div class="win glass" id="s9-w" style="top:216px;height:488px"><div class="dots"><i></i><i></i><i></i></div></div>'
   '<div class="card glass key" id="s9-k" style="top:726px;height:112px"><span class="mono">API key</span><span class="dotsrow" id="s9-d">' + "".join("<i></i>" for _ in range(12)) + '</span><span class="small" id="s9-t">a password that lets one program use another</span></div>')
IN("#s9-w", th + 0.5); IN("#s9-k", cue(9, "API") - 0.2)
J.append(f'document.querySelectorAll("#s9-d i").forEach((d,i)=>tl.fromTo(d,{{scale:0}},{{scale:1,duration:.12,ease:"power2.out"}},{cue(9, "API") + 0.2}+i*.07));tl.fromTo("#s9-t",{{opacity:0}},{{opacity:1,duration:.3}},{cue(9, "password") - 0.2});')

# ── 10  which model ──────────────────────────────────────────────────────────
t10b = cue(10, "third") - 0.3
media("m_ab.mp4", PS[9], t10b)
cap("s10a", PS[9], t10b, "Same line of the song, two video models",
    '<div class="meter glass ffl" id="s10a-m1" style="left:40px;top:770px"><span class="l">Seedance</span><div class="trk neu"><i id="s10a-f1" style="background:var(--rose)"></i></div><span class="v" id="s10a-v1" style="color:#c93a5b">+0.00 s</span></div>'
    '<div class="meter glass ffl" id="s10a-m2" style="left:980px;top:770px"><span class="l">Minimax</span><div class="trk neu"><i id="s10a-f2" style="background:var(--teal)"></i></div><span class="v" style="color:#0c8f89">0.00 s</span></div>'
    '<span class="pill glass dark ffl" id="s10a-w" style="left:980px;top:900px">Closest match: it sings every close-up</span>')
tsd = cue(10, "CDance")
IN("#s10a-m1", tsd - 0.2); IN("#s10a-m2", cue(10, "Minimax") - 0.2)
J.append(f'tl.fromTo("#s10a-f1",{{scaleX:0}},{{scaleX:.82,duration:1,ease:"power3.out"}},{tsd + 0.3});count("#s10a-v1",0.41,{tsd + 0.3},v=>"+"+v.toFixed(2)+" s");tl.fromTo("#s10a-f2",{{scaleX:0}},{{scaleX:.03,duration:.5}},{cue(10, "Minimax") + 0.3});')
IN("#s10a-w", cue(10, "Minimax", 1), "{duration:.4}")
sc("s10b", t10b, PS[10] - 0.1, head("s10b", "Stage 4 · The video", "Each model does <b>one job</b>", t10b + 0.1) +
   '<div class="duo" style="top:240px"><div class="tile glass tall" id="s10b-a"><img src="assets/b_sh13.jpg" alt=""><div class="k">Minimax</div><div class="v">Sings every close-up</div></div>'
   '<div class="tile glass tall" id="s10b-b"><img src="assets/b_sh14.jpg" alt=""><div class="k">Kling</div><div class="v">Dancing and movement</div></div></div>')
IN("#s10b-a", t10b + 0.3); IN("#s10b-b", cue(10, "Cling") - 0.1)

# ── 11  keep each shot short ─────────────────────────────────────────────────
sc("s11", PS[10], PS[11] - 0.1, head("s11", "The biggest tip", "Keep each shot <b>short</b>", cue(11, "Keep") - 0.2) +
   '<div class="card glass drift" id="s11-a" style="top:232px;height:250px"><span class="mono">One long shot</span>'
   '<div class="dr"><span>Words</span><div class="trk2"><i class="w1"></i></div></div><div class="dr"><span>Lips</span><div class="trk2"><i class="l1" id="s11-l"></i></div></div><b class="gap" id="s11-g">drifting</b></div>'
   '<div class="card glass drift" id="s11-b" style="top:504px;height:226px"><span class="mono">Short shots</span>'
   '<div class="dr"><span>Words</span><div class="trk2 seg">' + "<i></i>" * 7 + '</div></div><div class="dr"><span>Lips</span><div class="trk2 seg lp">' + "<i></i>" * 7 + '</div></div></div>'
   '<div class="tile glass" id="s11-n" style="position:absolute;top:752px;width:900px;padding:18px 28px"><div class="v"><span id="s11-c">0</span> short shots in one song</div></div>')
tl1 = cue(11, "long")
IN("#s11-a", tl1 - 0.3); J.append(f'tl.fromTo("#s11-l",{{x:0}},{{x:120,duration:3.2,ease:"power1.in"}},{tl1 + 0.4});tl.fromTo("#s11-g",{{opacity:0}},{{opacity:1,duration:.3}},{cue(11, "drift")});')
ts1 = cue(11, "short", 1)
IN("#s11-b", ts1 - 0.3); J.append(f'document.querySelectorAll("#s11-b .seg i").forEach((d,i)=>tl.fromTo(d,{{scaleX:0}},{{scaleX:1,duration:.2,ease:"power2.out"}},{ts1}+(i%7)*.12));')
IN("#s11-n", cue(11, "71") - 0.4); J.append(f'count("#s11-c",71,{cue(11, "71") - 0.1},v=>String(Math.round(v)));')

# ── 12  review ───────────────────────────────────────────────────────────────
t12b, t12c = cue(12, "one") - 0.35, cue(12, "Each") - 0.15
sc("s12a", PS[11], t12b, head("s12a", "Stage 5 · Review", "Where <b>people</b> matter most", cue(12, "people") - 0.3) +
   '<div class="duo" style="top:240px"><div class="tile glass" id="s12a-a"><div class="k">An AI checks</div><div class="v">Still frames</div></div><div class="tile glass" id="s12a-b"><div class="k">A person sees</div><div class="v">Motion</div></div></div>' + strip("s12a-s", BOARD[3:11], 430, cue(12, "check"), 6.5))
IN("#s12a-a", cue(12, "check") - 0.2); IN("#s12a-b", cue(12, "person") - 0.2)
tm = cue(12, "another") - 0.3
media("m_fix1.mp4", t12b, tm); media("m_fix2.mp4", tm, t12c)
for sid, a, b, txt in (("s12b", t12b, tm, "Found by a person · her lips missed the words"), ("s12b2", tm, t12c, "Found by a person · the truck drove backwards")):
    cap(sid, a, b, txt, f'<span class="pill glass ffl" style="left:40px;top:815px" id="{sid}-b">Before</span><span class="pill glass dark ffl" style="left:980px;top:815px" id="{sid}-a">After</span>')
    IN(f"#{sid}-b", a + 0.25, "{duration:.35}"); IN(f"#{sid}-a", a + 0.45, "{duration:.35}")
loop = [("A person flags the problem", "flagged"), ("Fable finds the cause", "found"), ("The shot is made again", "made"), ("The fix becomes a rule", "rule")]
sc("s12c", t12c, PS[12] - 0.1, head("s12c", "Stage 5 · Review", "From a note <b>to a rule</b>", t12c + 0.1) +
   '<div class="flow col" style="top:240px">' + "".join(f'<span class="pill glass wide{" dark" if i == 3 else ""}" id="s12c-{i}">{i + 1} · {t}</span>' for i, (t, _) in enumerate(loop)) + '</div>')
for i, (_, w) in enumerate(loop):
    IN(f"#s12c-{i}", cue(12, w) - 0.2, "{duration:.4}")

# ── 13  the loop (diagram) ───────────────────────────────────────────────────
CX, CY, R = 960, 612, 310
nodes = [("Make it", -90, "Make"), ("Watch it", 0, "watch"), ("Flag it", 90, "flag"), ("Fix it", 180, "fix")]
dia("s13", PS[12], PS[13], "The method", "The loop that makes it <b>better</b>",
    f'<svg class="dsvg" viewBox="0 0 1920 1080" data-layout-ignore><circle id="s13-ring" cx="{CX}" cy="{CY}" r="{R}" pathLength="100" stroke-dasharray="100 120" fill="none" stroke="#0c8f89" stroke-width="7" stroke-linecap="round" transform="rotate(-90 {CX} {CY})"/></svg>'
    + "".join(f'<div class="lnode glass" id="s13-n{i}" style="left:{CX + R * math.cos(math.radians(a)) - 150:.0f}px;top:{CY + R * math.sin(math.radians(a)) - 56:.0f}px">{t}<i class="glow"></i></div>' for i, (t, a, _) in enumerate(nodes))
    + f'<div class="orb" id="s13-o" style="left:{CX}px;top:{CY}px" data-layout-ignore><i style="left:{-14}px;top:{-R - 14}px"></i></div>'
    f'<div class="lcore ffl" id="s13-c" style="left:{CX - 170}px;top:{CY - 70}px"><div class="mono">Every pass</div><div class="big">Better</div></div>', t=PS[12] + 0.2)
J.append(f'draw("#s13-ring",{cue(13, "Make") - 0.3},{round(cue(13, "fix") - cue(13, "Make") + 0.8, 2)});')
for i, (_, _, w) in enumerate(nodes):
    IN(f"#s13-n{i}", cue(13, w) - 0.15, "{duration:.4}"); J.append(f'glowN("#s13-n{i}",{cue(13, w) + 0.2});')
te = cue(13, "every")
J.append(f'tl.fromTo("#s13-o",{{opacity:0}},{{opacity:1,duration:.2}},{te});tl.fromTo("#s13-o",{{rotation:0}},{{rotation:720,duration:{round(PS[13] - te - 0.5, 2)},ease:"power1.inOut"}},{te});')
IN("#s13-c", te + 0.3)

# ── 14  animated text ────────────────────────────────────────────────────────
media("m_lyric.mp4", PS[13], PS[14])
cap("s14", PS[13], PS[14], "One more layer · animated text, in time with the words")

# ── 15  other styles ─────────────────────────────────────────────────────────
tf = cue(15, "Back", 1) - 0.2
media("m_ac.mp4", PS[14], tf); media("m_folk.mp4", tf, PS[15])
cap("s15a", PS[14], tf, "Suno · an acoustic version of the song")
cap("s15b", tf, PS[15], "Midjourney · a folksy, rural look for Alberta",
    '<div class="row4 ffl" style="left:80px;bottom:110px"><div class="tile glass" id="s15b-1"><div class="k">Same</div><div class="v">Method</div></div><div class="tile glass" id="s15b-2"><div class="k">New</div><div class="v">Ingredients</div></div><div class="tile glass" id="s15b-3"><div class="k">Result</div><div class="v">Two more videos</div></div></div>')
IN("#s15b-1", cue(15, "Same") - 0.1); IN("#s15b-2", cue(15, "new") - 0.1); IN("#s15b-3", cue(15, "two") - 0.1)

# ── 16  what it took ─────────────────────────────────────────────────────────
stats = [("s16-1", "Videos", 3, cue(16, "Three"), "v=>String(Math.round(v))"), ("s16-2", "Shots", 174, cue(16, "174"), "v=>String(Math.round(v))"), ("s16-3", "Generated clips", 200, cue(16, "200"), 'v=>Math.round(v)+"+"'),
         ("s16-4", "Hours, idea to third video", 5, cue(16, "five"), 'v=>"≈ "+Math.round(v)'), ("s16-5", "Video generation", 150, cue(16, "150"), 'v=>"≈ $"+Math.round(v)')]
sc("s16", PS[15], PS[16] - 0.1, head("s16", "Benchmarks", "What it <b>took</b>", PS[15] + 0.4) +
   '<div class="stats" style="top:232px">' + "".join(f'<div class="tile glass stat{" wide2" if i >= 3 else ""}" id="{sid}"><div class="n" id="{sid}n">0</div><div class="k">{lab}</div></div>' for i, (sid, lab, *_r) in enumerate(stats)) + '</div>'
   '<div class="card glass sheet" id="s16-s" style="top:668px;height:170px" data-layout-ignore><img src="assets/sheet_pop.jpg" id="s16-si" alt=""></div>')
for sid, _, to, t, fmt in stats:
    IN(f"#{sid}", t - 0.3); J.append(f'count("#{sid}n",{to},{round(t - 0.05, 3)},{fmt});')
IN("#s16-s", cue(16, "174") + 0.6); J.append(f'tl.fromTo("#s16-si",{{y:0}},{{y:-110,duration:11,ease:"none"}},{cue(16, "174") + 0.6});')

# ── 17  this lesson ──────────────────────────────────────────────────────────
sc("s17", PS[16], PS[17] - 0.1, head("s17", "The last step", "Singer and <b>instructor</b>", PS[16] + 0.4) +
   '<div class="duo" style="top:240px"><div class="tile glass tall sq" id="s17-a"><img src="assets/singer_frame.jpg" alt=""><div class="k">In the videos</div><div class="v">Singer</div></div>'
   '<div class="tile glass tall sq" id="s17-b"><img src="assets/instr_frame.jpg" alt=""><div class="k">In the Academy</div><div class="v">Instructor</div></div></div>'
   '<div class="pills" style="top:700px"><span class="pill glass" id="s17-p1">A plain background</span><span class="pill glass" id="s17-p2">A voice, from ElevenLabs</span></div>')
IN("#s17-a", cue(17, "character") - 0.2); IN("#s17-b", cue(17, "placed")); IN("#s17-p1", cue(17, "plain"), "{duration:.4}"); IN("#s17-p2", cue(17, "voice") - 0.1, "{duration:.4}")

# ── 18  outro ────────────────────────────────────────────────────────────────
tend = cue(18, "hope") - 0.4
sc("s18", PS[17], tend, head("s18", "Up next", "Two more <b>versions</b>", PS[17] + 0.3) +
   '<div class="duo" style="top:240px"><div class="tile glass tall" id="s18-a"><img src="assets/th_ac.jpg" alt=""><div class="k">Acoustic version · 3:09</div><div class="v">New recording, new pictures</div></div>'
   '<div class="tile glass tall" id="s18-b"><img src="assets/th_folk.jpg" alt=""><div class="k">Folk version · 2:53</div><div class="v">Pop recording, folk visuals</div></div></div>')
IN("#s18-a", cue(18, "acoustic") - 0.3); IN("#s18-b", cue(18, "alternate") - 0.2)
sc("s19", tend + 0.1, DUR + 0.5, '<div class="card glass endc" id="s19-c" style="top:250px;height:400px"><div class="mono">Alberta AI Academy</div><div class="huge" style="font-size:96px;margin-top:18px">See you in the next lesson</div><div class="small" style="margin-top:20px">Verity is an AI-generated instructor, created by the Ministry of Technology and Innovation</div></div>')
IN("#s19-c", tend + 0.3); J[-2] = ""

