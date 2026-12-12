import json, os, copy, re
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)   # python3 scripts/make_video_types.py: rebuilds app/video-types from the examples
KEEP={'type','kit','theme','ground','wipe','device','kind','icon','align','layout','style','mode','variant','shape','tone','status','side','dir','direction','marking_pos','classification','fps','action','pos','anchor','arrow','color','accent','style_check','caption_style','edit'}
def tmpl(v,k=None):
    if isinstance(v,dict): return v if k=='voice' else {kk:tmpl(vv,kk) for kk,vv in v.items()}
    if isinstance(v,list): return [tmpl(x,k) for x in v]          # whole lists, so paired lists (items/values) stay paired
    if isinstance(v,str):
        if k and (k=='cue' or k.lower().endswith('cue')): return f"FILL: exact phrase from this scene's narration (e.g. {v!r})"
        if k=='narration': return f"FILL: what the voice says in this scene, plain spoken English, short sentences (example: {v[:140]!r}...)"
        if k in KEEP or k=='upload' or k in ('image','asset','photo','portrait','src','avatar','icon_asset','then','page'): return v
        if re.fullmatch(r'[a-z_-]{1,14}', v) and k not in ('label','text','title','name','heading','kicker'): return v   # enum-like values (do, tag, device)
        return f"FILL: {k or 'text'} (e.g. {v[:80]!r})"
    return v
def make_template(ex, types=None):
    sp=json.load(open(ex)); seen=set(); scenes=[]
    for s in sp['scenes']:
        if s['type'] in seen: continue
        if types and s['type'] not in types: continue
        seen.add(s['type']); scenes.append(tmpl(s))
    t={k:tmpl(v,k) for k,v in sp.items() if k not in ('scenes','assets','kit_options')}
    t['classification']='Unclassified'
    if sp.get('assets'):
        txt=json.dumps(scenes); t['assets']={k:v for k,v in sp['assets'].items() if f'"{k}"' in txt}   # every asset the template scenes name
    t['scenes']=scenes; return t, sp
COMMON='''## Rules for every video of this type
- Use only facts the requester gave you. Never invent names, numbers, dates or quotes. Where a screen needs data the brief does not give (an example form, a sample chart), use generic, clearly fictional values.
- The narration is spoken word for word by an ElevenLabs v4 voice. Write plain spoken English: one idea per sentence, mostly under 20 words, active voice, no parentheses, no abbreviations the voice cannot say. Spell numbers the way they should be said if needed.
- Every `...Cue` / `cue` value must be a phrase from **that scene's** narration (matching ignores case and punctuation; use `"word#2"` for the second time a word appears) or a number of seconds from the scene start. Elements appear when the voice says the cue.
- On-screen text is short: headlines under 8 words, list items under 7 words. The narration explains; the screen shows.
- Images and screen recordings: list each file in `assets` (`{"upload": "name.png"}` or `{"video": {"upload": "clip.mp4", "fps": 15}}`) and send the bytes in `images[]` (`{name, base64}` or `{name, url}`) on create_walkthrough. A scene shows an asset with `"image": "<asset id>"`.
- Pace: the voice reads about 2.3 words a second; each scene adds about 1.1 s of lead and tail. check_walkthrough returns `estimate` (seconds): use it to hit the type's length before you create.
- Numbers: write them as they should be said ("twenty twenty-six to twenty-seven", "four point two million dollars"); digits in narration are flagged.
- Names with no expansion (system or product names such as an application called "MAX"): list them in `"terms": ["MAX"]` so the acronym check accepts them.
- Classification: leave `"classification": "Unclassified"` unless the requester names a level; it is drawn on every frame. Drafting (Claude on Google Vertex AI) is approved up to Protected B. Narration (ElevenLabs) and generated images (Azure OpenAI) are processed outside Canada: Protected A shows a notice; Protected B needs the content owner's approval recorded as `"external_processing_ok": true` (or a video without narration and generated images); anything above Protected B may not be made with MVAI. `check_walkthrough` reports these as `group: "data"`.
- If a call returns HTTP 429, a plain-text "Rate exceeded" body or an empty body, the service is busy: wait 30-60 s and retry (never treat it as JSON or as the video file).
- Before you create, call `check_walkthrough` with the spec and fix every error. Then call `create_walkthrough` (add `library: {collection, title}` to file the video in your library in the MVAI app; it stays private to you). Poll `get_video` every 20-30 s until `phase` is `done`; the result then gives the video, captions and poster URLs.
- `kit_options` is optional and not in the template; the guide lists what this kit accepts. `signature` (the Alberta signature, default true; goa-kinetic and showcase kits) can be set `false` for a product that is not a Government of Alberta service. Leave `kit_options` out when the brief gives none of these.
- Screen regions (`region`, `focus`): `[x, y, w, h]` as fractions (0-1) of the **source image** (not the 1920x1080 frame). Example: a button at pixels 1393,124 size 170x49 on a 1600x1000 screenshot is `[0.8706, 0.124, 0.1062, 0.049]`. Look at each screenshot to find the control, then divide by the image width and height. check_walkthrough rejects a region outside the image. A wide screenshot is fitted to the frame width; content in the bottom part of a tall one is reached by scrolling (`scroll` action) or by the camera following the highlight.
- A `click` or `type` action boxes its target in teal; add `"box": false` for a cursor-only click. Use `highlight` to box a field without clicking.
- Names, account numbers and amounts visible on a screenshot come from that screenshot; do not read them aloud or repeat them as overlays unless the brief gives them. Use screenshots of synthetic data.
- When the brief and the screen disagree (a button label, a field name), say what the screen shows, so viewers can find it, and tell the requester about the mismatch.
- Device screens and charts in an explainer are illustrations: use generic labels ("Sample Park A", "Booking 1") and label them as example values or synthetic data. Never present an invented number as a real result.
- Cue each step or item at the **start** of the sentence that introduces it, so it stays on screen while the voice talks about it. The last step of a scene shows only until the voice ends: add `"hold": 1.5` (seconds) to the scene to give it time.
- After the first render, look at the poster and contact sheet (`get_video` gives their URLs once the render's `extras` is `done`, usually 2 to 7 minutes after the video; keep polling) and `warnings` (text the kit had to shorten or drop) before you call it finished; fix and send the spec again with `update_walkthrough` (narration that did not change is not voiced again).
- Captions: `"captions": true` burns captions into the video (VTT and SRT files are always made). Turn it on for videos that will be watched without sound.
- Delete every `FILL:` placeholder. Remove scenes you do not need; repeat a scene type as often as the story needs.
'''
TYPES=[
 dict(slug='prototype-explainer', title='Prototype explainer', kit='goa-kinetic', theme='goa-dark', example='examples/kits/goa-kinetic/explainer.json', guide='docs/kits/goa-kinetic-explainer.md',
  description='The Government of Alberta kinetic explainer for a new system or prototype: the problem today, how the system works step by step on animated device screens, how it uses AI, what it connects to, and how to try it.',
  use_for=['a 1-3 minute explainer for a prototype, pilot or new service','introducing a system to executives or staff'], length='60-180 s (5-8 scenes)',
  order='problem → (who) → how (one or more, 3-5 steps each) → ai → integrations → try'),
 dict(slug='story-briefing', title='Story briefing', kit='goa-kinetic', theme='goa-dark', example='examples/kits/goa-kinetic/story.json', guide='docs/kits/goa-kinetic-story.md',
  description='A narrated kinetic story in the GoA design system: chapters, people and roles, counters, clocks, checklists, status boards, decisions and a closing card. For change stories, programme updates and "a day in the life" pieces.',
  use_for=['a programme or change story','a narrated update for leadership','onboarding: who does what'], length='90-300 s (8-20 scenes)',
  order='story-title → story-chapter → any story-* scenes → story-end'),
 dict(slug='systems-diagram', title='Systems diagram explainer', kit='goa-kinetic', theme='goa-dark', example='examples/kits/goa-kinetic/diagram.json', guide='docs/kits/goa-kinetic-diagram.md',
  description='Animated architecture and process diagrams: flows, dependency fans, fan-out, converge, merge, mesh, rings, data exchange, layered architecture and environment promotion.',
  use_for=['explaining how systems or teams connect','architecture overviews','data flows and integrations'], length='60-180 s (6-12 scenes)',
  order='flow (overview) → the diagram scenes the story needs → flow (summary)'),
 dict(slug='app-walkthrough', title='App walkthrough', kit='goa-kinetic', theme='goa-dark', example='examples/kits/goa-kinetic/screen.json', guide='docs/kits/goa-kinetic-screen.md',
  description='A trainer walkthrough of an application: navy chapter cards, then screenshots or screen recordings with a teal highlight, cursor moves, click ripples and callouts, one step at a time.',
  use_for=['training videos for staff','how-to guides for an app','release walkthroughs'], length='60-600 s',
  order='walk_chapter → walk (one per screen, with actions) … → screen (optional framed screenshots)'),
 dict(slug='workflow-explainer', title='Workflow explainer', kit='goa-kinetic', theme='goa-dark', example='examples/kits/goa-kinetic/workflow.json',
  guide=['docs/kits/goa-kinetic-screen.md','docs/kits/goa-kinetic-diagram.md#Rules shared by every type','docs/kits/goa-kinetic-diagram.md#flow'],
  description='One video per business workflow: a title card, the workflow as an animated flow diagram, then each step on its real screen (walk scenes with highlights and clicks), grouped into chapters, ending on who does what. Built for large catalogues such as a set of 40+ workflows.',
  use_for=['one training video per workflow in a large app','standard operating procedures','trainer series (same structure every video)'], length='60-300 s per workflow',
  order='walk_chapter (title card: workflow name, audience, who takes part) → flow (the steps as a diagram) → walk_chapter per phase → walk per step (one screenshot each) → flow (recap: who does what)',
  notes='For a series, keep the same chapter names, voice and theme in every video, set `library: {collection: "<app> workflows", title: "<workflow name>"}`, and submit the videos in parallel: the render pool scales out. One walk scene per screen; put the step instruction in the narration and the target control in `actions`.'),
 dict(slug='daily-briefing', title='Daily briefing', kit='goa-briefing', theme='briefing-light', example='examples/kits/goa-briefing/briefing.json', guide='docs/kits/goa-briefing-briefing.md',
  description='A short narrated briefing: title cards, bullet pages, pictures, a people or item grid, a guided tour of screens and a closing flow. Clean and quick to produce every day.',
  use_for=['daily or weekly briefings','team updates','short news recaps'], length='45-180 s',
  order='title → bullets / picture / grid … → tour (screens) → flow'),
 dict(slug='budget-briefing', title='Budget briefing', kit='goa-b27', theme='b27-review', example='examples/kits/goa-b27/b27.json', guide='docs/kits/goa-b27-b27.md',
  description='The Budget-2027-style presentation video: an agenda, section dividers, big numbers, bar, line and mix charts, tables, step cards and a close, with the blue narration band under each slide.',
  use_for=['budget and financial briefings','performance reviews with charts','minister or deputy briefings'], length='120-600 s (10-30 slides)',
  order='title → outcomes/agenda → section → charts, facts, tables … → close'),
 dict(slug='showcase-film', title='Showcase film', kit='goa-showcase', theme='showcase', example='examples/kits/goa-showcase/showcase.json', guide='docs/kits/goa-showcase-showcase.md',
  description='A cinematic showcase film for a product: full-frame clips of the app in use, part titles, lower thirds, a layer stack, a ledger and cost bars, and an end card.',
  use_for=['launch or demo-day films','a product showcase made from screen recordings','portfolio reels'], length='60-240 s',
  order='title → clip → part → layer_stack / lower_third / ledger / cost_bars … → end'),
 dict(slug='agency-explainer', title='Agency 2026 explainer', kit='goa-agency', theme='agency-light', example='examples/kits/goa-agency/agency.json',
  guide=['docs/kits/goa-agency-frame.md','docs/kits/goa-agency-story.md','docs/kits/goa-agency-data.md','docs/kits/goa-agency-time.md','docs/kits/goa-agency-structure.md','docs/kits/goa-agency-quiz.md'],
  description='The Agency 2026 showcase format (Government of Alberta, hosted by the Ministry of Technology and Innovation): a sizzle splash in the circuit-board look of the event invite, then a broad bench of 46 screens for explainers and education: statements, bullets, quotes, comparisons, chats, big numbers and charts, timelines, roadmaps, processes, agent loops, architectures, networks, maps of Alberta and device screens. Light (white board) and dark (night board) themes; captions in their own bottom bar with the spoken word highlighted.',
  use_for=['explainer and education videos for the Agency 2026 showcase','a sizzle or promo for a showcase demo','any short public-service explainer that should share the Agency look'], length='45-240 s (6-25 scenes)',
  order='splash → title → (chapter → content screens …) → statement (the takeaway) → end',
  notes='Circuit art belongs to the splash, title cards, the end card and the scene transitions; content screens are a clean board. The microchip appears only on the splash. Pick plain, specific icons. Use ground "night" or "navy" on a few scenes for contrast and "spectrum" for the one line people should remember. A complete event sizzle is . Classification defaults to Unclassified and is shown in the bottom bar; set "classification" when the content needs it.'),
 dict(slug='academy-lesson', title='Alberta AI Academy lesson', kit='goa-academy', theme='academy-light', example='examples/kits/goa-academy/bench.json',
  guide=['docs/kits/goa-academy-index.md','docs/kits/goa-academy-frame.md','docs/kits/goa-academy-learn.md','docs/kits/goa-academy-ai.md','docs/kits/goa-agency-story.md','docs/kits/goa-agency-data.md','docs/kits/goa-agency-time.md','docs/kits/goa-agency-structure.md','docs/kits/goa-agency-frame.md#statement','docs/kits/goa-agency-frame.md#punch','docs/kits/goa-agency-quiz.md','docs/kits/goa-kinetic-screen.md#Pointing','docs/kits/goa-kinetic-screen.md#`walk`'],
  description='The Alberta AI Academy course format for long-form lessons (5 to 30 minutes): graph-paper and slate boards, Plus Jakarta Sans, highlighter marks and a progress line across the whole lesson with chapter ticks. Lesson screens (opener, objectives, agenda, knowledge checks, reflection, exercises, tips, case studies, scenarios, glossary, resources, course map, recap, what is next), AI skills screens (prompts, weak versus strong prompts, code, demo steps, screenshots side by side, how a request flows, analogies, instructor cards) and every Agency story, data, time and structure screen plus the app walkthrough.',
  use_for=['a lesson in an AI Academy course (5-30 minutes)','a series of training videos with one look','teaching a tool or a skill step by step'], length='300-1800 s (20-120 scenes)',
  order='course-open → objectives → agenda → (lesson-title or chapter → teaching and content screens → knowledge-check or reflect)… → recap → lesson-end',
  notes='Voice: Verity ({"name": "Verity"}) or Tristan ({"name": "Tristan"}), the Academy instructors, or Other ({"voice_id": "<ElevenLabs id>"}); with no voice the lesson is narrated by Simon, the Agency narrator. For a series, keep kit_options (course, lesson, lessons, lesson_title, instructor), the voice and the theme the same in every lesson. Put a knowledge-check or reflect every few minutes and an agenda (with current) between chapters. A knowledge-check needs time for its think ring: add "hold" or a reveal cue. Show tools with walk (screenshots with clicks) or demo-steps. Start with the guide\'s first part, the screen index: every screen with the fields that switch it on. The guide also covers media and music, a course series, and how to make the silent screen tour and the quiz demo.'),
 dict(slug='academy-presenter', title='Alberta AI Academy lesson with a presenter', kit='academy-presenter', theme='glass', example='examples/kits/academy-presenter/duo.json', template_from='examples/kits/academy-presenter/already-moving.json',
  guide=['docs/kits/academy-presenter.md'], common='presenter',
  description='Instructor-led Alberta AI Academy lessons taught by the AI presenters Verity (left) and Tristan (right): a lip-synced presenter beside glass-panel motion graphics cued to the spoken words, full-frame clips and diagrams with the voice over, 1080p at 60 fps. Its own renderer and design system (the glass panels), not the deck engine. Lip-sync is paid (about $0.13 a generated second): the job stops after the narration for the owner to approve it and a budget (approve_presenter).',
  use_for=['an Academy lesson or module taught on camera by Verity, Tristan or both','a welcome or introduction from the Academy instructors','a short explainer with a human face'], length='20-600 s (2-10 minutes is usual)',
  order='panel (who and what) → panels, clips and diagrams cued to the narration → panel with end-card'),
]
PCOMMON='''## Rules for every lesson of this type
- Use only facts the requester gave you. Never invent names, numbers, dates or quotes.
- The narration is `paragraphs`, spoken word for word by the paragraph's presenter (Verity or Tristan, official voices). Plain spoken English: one idea per sentence, mostly under 20 words, no parentheses, numbers spelled the way they are said.
- Lip-sync pieces are cut only between sentences, and long pieces drift: keep sentences short.
- Every time is seconds or terms like "P3", "5:handful-0.35", "END", "DUR" (the guide's Times). A cue word must be said in that paragraph.
- Never restyle the glass panels: use the scene types and blocks as they are.
- The paid lip-sync starts only with approve_presenter, after the owner has heard the narration and set a budget. Ask the owner; do not approve for them.
- check_walkthrough {spec} before create; after create, poll get_video until phase is "awaiting_approval" and send the owner presenter.narration_url and presenter.plan.
'''
for T in TYPES:
    tpl, sp = make_template(T.get('template_from') or T['example'])
    if T.get('template_from'): sp = json.load(open(T['example']))
    if T.get('common') == 'presenter':   # times, not narration phrases
        tpl.pop('blank_motion', None); tpl.pop('validate_edges', None)
        tpl = json.loads(json.dumps(tpl).replace("FILL: exact phrase from this scene's narration (e.g.", "FILL: a time: paragraph:word -0.2 (e.g."))
    json.dump(tpl, open(f"app/video-types/templates/{T['slug']}.json",'w'), indent=1, ensure_ascii=False)
    md=f"# {T['title']} (`{T['slug']}`)\n\n{T['description']}\n\n**Use it for:** {'; '.join(T['use_for'])}.\n\n**Length:** {T['length']}.\n\n**Kit:** `{T['kit']}`, default theme `{T['theme']}`.\n\n**Scene order:** {T['order']}.\n\n"
    if T.get('notes'): md+=T['notes']+'\n\n'
    md+=(PCOMMON if T.get('common') == 'presenter' else COMMON)+f"\n## Scene reference\nEvery screen of this type is listed in get_video_type (`screens`, grouped by purpose in `screens_by_purpose` for the larger kits). Choose the screen that fits each idea and vary them; most ideas fit two or three screens. `get_screens` gives the full field guide, the JSON Schema and working example scenes for the screens you choose (HTTP: GET /api/v1/video-types/<slug>/screens?names=a,b). The whole guide, template, example and schema are also available one at a time (get_video_type with `part`).\n"
    open(f"app/video-types/instructions/{T['slug']}.md",'w').write(md)
    adir=os.path.join(os.path.dirname(T['example']),'assets')
    reg={k:T[k] for k in ('slug','title','description','use_for','kit','theme','length','order','guide','example')}
    reg.update(template=f"app/video-types/templates/{T['slug']}.json", instructions=f"app/video-types/instructions/{T['slug']}.md",
      scene_types=sorted({s['type'] for s in tpl['scenes']}) + (sorted(k for k, v in json.load(open('app/schemas/kits/academy-presenter.schema.json'))['$defs'].items() if str(v.get('description', '')).startswith('Panel block')) if T.get('common') == 'presenter' else []), example_assets=sorted(({a.get('upload') or (a.get('video') or {}).get('upload') for a in (sp.get('assets') or {}).values()} | {((sp.get('music') or {}).get('upload') or (sp.get('music') or {}).get('asset')) if isinstance(sp.get('music'), dict) else None}) - {None}), example_assets_dir=adir)
    rp=f"app/video-types/{T['slug']}.json"
    if os.path.exists(rp): reg.update({k:v for k,v in json.load(open(rp)).items() if k in ('example_video','poster','example_job')})   # keep rendered example links
    json.dump(reg, open(rp,'w'), indent=1, ensure_ascii=False)
    print(T['slug'], len(tpl['scenes']), reg['scene_types'], len(reg['example_assets']),'assets')
