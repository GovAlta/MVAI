// mcp.mjs — Model Context Protocol endpoint (Streamable HTTP, stateless JSON responses) so an AI can drive motion-video.
//   POST /mcp   28 tools (films, approve_presenter, batches and sharing, video types, walkthroughs); see docs/API-REFERENCE.md
// Auth follows the REST API (docs/API-KEYS.md): an API key (X-API-Key: mvk_…) identifies the caller; X-Forwarded-Email is trusted only from
// the SHELL gateway; MV_REQUIRE_KEY=1 rejects anything else. Each request gets a fresh server bound to the caller's identity.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';

// MCP structuredContent must be an object: lists are wrapped as {items: [...]}
const out = (obj) => { const sc = Array.isArray(obj) ? { items: obj } : obj; return { content: [{ type: 'text', text: JSON.stringify(obj, null, 1) }], structuredContent: sc }; };
const fail = (msg) => ({ content: [{ type: 'text', text: msg }], isError: true });

export async function handleMcp(req, res, parsedBody, api, ident) {
  const server = new McpServer({ name: 'motion-video', version: '1.1.0', title: 'AIDE motion-video' }, {
    instructions: 'Make narrated videos. Start with list_video_types: explainers, story briefings, systems diagrams, app walkthroughs, workflow (trainer) videos, ' +
      'daily briefings, budget briefings, showcase films, Agency 2026 explainers (agency-explainer) and Alberta AI Academy lessons (academy-lesson: long-form course videos on graph paper; academy-presenter: lessons taught by the AI presenters Verity and Tristan beside glass panels, with paid lip-sync the owner approves with approve_presenter) each have a slug. get_video_type <slug> returns every screen of the type (grouped by purpose), the instructions and the themes; get_screens returns the full field guide, schema and example scenes for the screens you choose. Use the screens that fit each idea and vary them. ' +
      'Fill the template with the user\'s facts, run check_walkthrough until ok is true, then create_walkthrough (images[] for screenshots and clips; library: {collection, title} posts it in the app library). ' +
      'Poll get_video every 20-30 s; the video is finished when phase is "done" (every render done), not when status is ready. Then look at the poster, contact sheet and warnings, ' +
      'fix the spec with update_walkthrough if needed, and hand the user the video URL. Many videos can be submitted at once; renders run in parallel on the render pool. ' +
      'Other modes: a motion-graphics lyric video (create_video mode "song" with audio_url) or a kinetic-typography film from a script (create_video mode "script"); a free-form walkthrough without a type (get_walkthrough_template). ' +
      'Narration: ElevenLabs eleven_v4 for Unclassified work; Protected A and Protected B work is voiced by Google Cloud Text-to-Speech in Montréal (voice.provider "google-ca", in Canada) unless the spec names another provider. Write narration in Simplified Technical English for a listener: sentences of 25 words or fewer, active voice, plain words, numbers as words. ' +
      'Only put facts that the user gave you on screen; never invent numbers, names or logos (illustrative device screens use generic labels marked as example values). ' +
      'Classification: videos are Unclassified unless the user or spec says otherwise (spec.classification). Drafting uses Claude on Google Vertex AI, approved up to Protected B. Google voices (google-ca in Montréal; google, the global endpoint, cross-border) are approved up to Protected B. ElevenLabs narration (when chosen) and generated images (Azure OpenAI) are processed outside Canada: Protected A gets a notice (a cloned voice needs approval); Protected B needs the content owner\'s approval ("external_processing_ok": true); above Protected B, MVAI may not be used. check_walkthrough reports these as group "data". If TLS fails with an untrusted certificate, add the CA bundle the app serves at /ca/goa-ca-bundle.pem (NODE_EXTRA_CA_CERTS / curl --cacert) instead of disabling verification. Video, caption and cover links in answers also need the X-API-Key header. Authenticate every request with the X-API-Key header (a key from the app\'s API keys panel); your videos are private to the key\'s owner unless you post them to the library. whoami shows who you are. REST equivalents: GET /api/v1 (index) and /api/v1/openapi.json.',
  });
  const brief = z.object({
    title: z.string().optional(), kicker: z.string().optional(), subtitle: z.string().optional(), intro: z.string().optional().describe('optional opening card'),
    facts: z.array(z.object({ big: z.string().describe('max ~12 chars, e.g. 10–20, 2–3 MONTHS'), label: z.string().optional(), kicker: z.string().optional() })).optional(),
    captions: z.array(z.string()).optional(),
    cta: z.object({ text: z.string().optional().describe('use | for a line break'), date: z.string().optional(), kicker: z.string().optional(), sub: z.string().optional() }).optional(),
  }).passthrough();
  const library = z.object({ collection: z.string().describe('e.g. "Max Moves workflows"'), title: z.string().optional(), description: z.string().optional(), tags: z.array(z.string()).optional() })
    .describe('file the finished video in your library in the app under this collection (private to you)');
  const quality = z.enum(['smooth', 'full', 'preview']).describe('smooth = 1080p60, full = 1080p30, preview = 540p30 (fastest). Default: smooth for films, full for walkthroughs');

  server.registerTool('whoami', { title: 'Who am I', description: 'The identity jobs are filed under, and where their files are stored.', inputSchema: {} },
    async () => out(await api.whoami(ident)));
  server.registerTool('list_styles', { title: 'List visual styles', description: 'All styles a video can be rendered in, with a one-line pitch and preview image.', inputSchema: {} },
    async () => out(api.styles().map((s) => ({ name: s.name, title: s.title, pitch: s.pitch, use_for: s.use, film_proven: s.film, preview: api.abs(req, s.thumb) }))));
  server.registerTool('list_voices', { title: 'List narration voices', description: 'Official voices first (official: true). For Academy content (academy-lesson, academy-presenter) set voice to one of: {"name": "Verity"} or {"name": "Tristan"} (the Alberta AI Academy instructors, fixed settings), or any other voice by id ({"voice_id": "<ElevenLabs id>"}); with no voice an Academy spec is narrated by Simon, the Agency 2026 narrator. Then ElevenLabs voices (eleven_v4, default for Unclassified) and Google voices (provider google-ca = Montréal, in Canada, default for Protected A/B; google = global endpoint, cross-border, allowed up to Protected B). Pass the short name before " - " (e.g. "Matilda", "Kore") or the voice id; a Google name is voiced in Canada unless voice.provider says "google".', inputSchema: {} },
    async () => { try { return out(await api.voices()); } catch (e) { return fail(e.message); } });
  server.registerTool('create_video', {
    title: 'Create a video',
    description: 'Start a job. mode "script": narrate the script (ElevenLabs v4, or a Google voice in Canada for Protected work) and storyboard an explainer. mode "voice": an existing voice-over (audio_url). ' +
      'mode "song": a lyric/music film (audio_url). Returns job_id; analysis takes ~20 s (script) to a few minutes (song).',
    inputSchema: {
      mode: z.enum(['script', 'voice', 'song']), script: z.string().optional().describe('script mode: the narration; blank lines start new sections'),
      voice: z.string().optional().describe('script mode: voice name (e.g. "Alice", or a Google voice like "Kore") or voice id; optional for Protected work (Google "Kore")'),
      voice_provider: z.enum(['elevenlabs', 'google-ca', 'google']).optional().describe('script mode: who voices it; default elevenlabs for Unclassified, google-ca (Montréal) for Protected A/B'),
      voice_model: z.string().optional().describe('script mode, Google only: the TTS model (default gemini-3.1-flash-tts-preview, falling back to gemini-2.5-flash-tts)'),
      classification: z.string().optional().describe('Unclassified (default), Protected A or Protected B'), external_processing_ok: z.boolean().optional().describe('the content owner approved ElevenLabs outside Canada for Protected B work'),
      audio_url: z.string().url().optional().describe('song/voice mode: https URL of the audio'), audio_base64: z.string().optional(), filename: z.string().optional(),
      music_bed_url: z.string().url().optional().describe('optional music under narration (ducked)'),
      brief: brief.optional(), lyrics: z.string().optional().describe('known lyrics / script text to align (song/voice)'),
      transcription_model: z.enum(['medium', 'small', 'large-v3', 'none']).optional(),
      styles: z.array(z.string()).optional().describe('styles to render (see list_styles)'), quality: quality.optional(), auto_render: z.boolean().optional(), library: library.optional(), batch: z.string().max(80).optional().describe('group this video under a batch name, then follow the set with get_batch'),
    },
  }, async (a) => { try { return out(await api.createFromSpec(a, ident, 'mcp', req)); } catch (e) { return fail(e.message); } });
  server.registerTool('get_video', { title: 'Get video status', description: 'Pipeline stages, render progress and download URLs for a job. ready_to_download is true once a file can be fetched; download is its address (same origin, same headers); next says what to do.', inputSchema: { job_id: z.string() } },
    async ({ job_id }) => { try { return out(await api.summary(job_id, ident, req)); } catch (e) { return fail(e.message); } });
  server.registerTool('approve_presenter', { title: 'Approve an Academy presenter lesson (starts paid lip-sync)',
    description: 'For an academy-presenter job in phase "awaiting_approval": the owner has listened to presenter.narration_url and approves it, with the most the lesson may spend on Higgsfield lip-sync (budget_usd, total for the job; presenter.plan has estimate_usd, estimate_to_make_usd, and piece_list with each piece\'s length, cost and words, and cues with the word each card lands on). Starts the paid run: every piece is generated, gated (framing, audio match, lip-sync, lighting, frame edge, length) and re-rolled up to 4 takes (spec max_takes), takes are chosen by how well they meet their neighbours (presenter.seams), then stitched, rendered at 1080p60 and validated. Ask the owner before calling this: it spends money. phase "render" re-renders without generating; "retone" also re-tones the clips already made; "retake" makes new takes for the pieces in retake.pieces ONLY (e.g. {"phase": "retake", "retake": {"pieces": ["w02"], "max_new_takes": 4, "reason": "pose"}, "budget_usd": <spent + what this may cost>}): every other piece keeps its take and its payment, the film is re-stitched and rendered at no cost for them. Results: presenter.pieces[].take_gates (every take\'s gates and numbers), presenter.seams (pose at every cut), presenter.flagged (pieces passed by review mode or an edge repair, with their time range).',
    inputSchema: { job_id: z.string(), narration_approved: z.literal(true).describe('true only after the owner listened to the narration'), budget_usd: z.number().positive().max(1000).optional().describe('required for phase produce'),
      phase: z.enum(['produce', 'render', 'retone', 'retake']).optional().describe('produce (paid, default); render: render again from the clips made; retone: re-frame and re-tone the clips made with the presenters\' current lighting, then render (no generation); retake (paid): new takes for retake.pieces only'),
      retake: z.object({ pieces: z.array(z.string()).min(1).max(20).describe('piece ids from presenter.plan.piece_list, e.g. ["w02"]; a lesson with parts: "part1:w02"'),
        max_new_takes: z.number().int().min(0).max(8).optional().describe('new takes per piece at most (default 4); 0: judge the takes already made again under the lesson\'s current settings (e.g. after adding auto_fix_edge_px), no generation, no cost'),
        reason: z.enum(['pose', 'gates']).optional().describe('pose (default): keep trying while a seam with a neighbour still fails, then choose the best take by its seams; gates: stop at the first new take that passes'),
        pose_continuity: z.enum(['starter', 'previous']).optional().describe('previous: the first two new takes start from the frame the previous piece shows at the cut (the rest from the starter); default: the lesson\'s setting') }).optional().describe('with phase "retake"'), external_processing_ok: z.boolean().optional().describe('only for a lesson above Unclassified, with the content owner\'s approval') } },
    async (a) => { try { return out(await api.approvePresenter(a.job_id, a, ident, 'mcp')); } catch (e) { return fail(e.message); } });
  server.registerTool('render_video', { title: 'Render a video', description: 'Queue renders of a ready job in one or more styles.', inputSchema: { job_id: z.string(), styles: z.array(z.string()).min(1), quality: quality.optional() } },
    async ({ job_id, styles, quality: q }) => { try { return out(await api.render(job_id, styles, q || 'smooth', ident, 'mcp')); } catch (e) { return fail(e.message); } });
  server.registerTool('list_videos', { title: 'List my videos', description: 'Recent jobs owned by the caller (newest 50). Atlas: project and agent list only the videos that Atlas project or agent asked for (job.atlas).',
    inputSchema: { project: z.string().max(80).optional().describe('only jobs made for this Atlas project or team id (X-Atlas-Project)'), agent: z.string().max(80).optional().describe('only jobs this Atlas agent asked for (X-Atlas-Agent, exact)'), key: z.string().max(60).optional().describe('only jobs made with this API key (name or mvk_ prefix)') } },
    async ({ project, agent, key } = {}) => out(await api.list(ident, { project: project || null, agent: agent || null, key: key || null })));
  server.registerTool('get_storyboard', { title: 'Get storyboard', description: 'The timeline cues (titles, lyric/caption lines, facts, CTA) of a ready job.', inputSchema: { job_id: z.string() } },
    async ({ job_id }) => { try { return out(await api.storyboard(job_id, ident)); } catch (e) { return fail(e.message); } });
  server.registerTool('update_content', { title: 'Fix lyrics or brief', description: 'Replace the lyrics/caption text (one line per row) and/or the brief, then rebuild the storyboard.', inputSchema: { job_id: z.string(), lyrics: z.string().optional(), brief: brief.optional() } },
    async ({ job_id, lyrics, brief: b }) => { try { return out(await api.updateContent(job_id, { lyrics, brief: b }, ident, 'mcp')); } catch (e) { return fail(e.message); } });

  // ---- walkthrough / explainer / briefing / story videos (animated slides, narrated, images + vector graphics) ----
  const image = z.object({ name: z.string().describe('file name, e.g. step1.png (referenced by spec assets as {"upload": name})'), url: z.string().url().optional(), base64: z.string().optional(), note: z.string().optional().describe('hint for matching (draft only)') });
  server.registerTool('get_batch', { title: 'Follow a batch of videos',
    description: 'One summary for every video created with the same batch name: each video\'s phase (building, rendering, done, error), length, warnings, estimated cost and video link, plus totals. Poll every 30 s until finished is true.',
    inputSchema: { name: z.string() } }, async ({ name }) => { try { return out(await api.batch(name, ident, req)); } catch (e) { return fail(e.message); } });
  server.registerTool('list_batches', { title: 'Your batches', description: 'The batch names you have used, with how many videos each has.', inputSchema: {} },
    async () => out(await api.batches(ident)));
  server.registerTool('create_batch', { title: 'Create several videos in one call',
    description: 'Create up to 60 walkthrough videos under one batch name: items [{spec, images?, library?}], each exactly as for create_walkthrough. Large image sets: create them one by one with create_walkthrough {batch} instead (the request size is limited). Then follow them with get_batch.',
    inputSchema: { name: z.string(), items: z.array(z.object({ spec: z.any(), images: z.array(z.any()).optional(), library: z.any().optional(), themes: z.array(z.string()).optional(), quality: z.string().optional() })) } },
    async (a) => { try { return out(await api.createBatch(a, ident, 'mcp', req)); } catch (e) { return fail(e.message); } });
  server.registerTool('share_video', { title: 'Make a share link for a finished video',
    description: 'A link anyone on the GoA network can open to watch one finished, Unclassified video, without an MVAI account or key, for 1-30 days (default 7). Returns the watch page URL and the direct video URL.',
    inputSchema: { job_id: z.string(), days: z.number().int().min(1).max(30).optional(), style: z.string().optional() } },
    async ({ job_id, days, style }) => { try { return out(await api.share(job_id, { days, style }, ident)); } catch (e) { return fail(e.message); } });
  server.registerTool('send_feedback', { title: 'Send feedback to the MVAI team',
    description: 'Report a problem, an idea or a question about this service (for example a confusing instruction, a wrong render, a missing feature). Include the job_id when it is about one video.',
    inputSchema: { message: z.string().min(3).max(5000), kind: z.enum(['bug', 'idea', 'question', 'praise', 'comment']).optional(), job_id: z.string().optional() } },
    async (a) => { try { return out(await api.feedback({ ...a, page: 'mcp' }, ident, req)); } catch (e) { return fail(e.message); } });
  server.registerTool('list_video_types', { title: 'List video types',
    description: 'The named video formats this service makes (explainers, story briefings, app walkthroughs, workflow explainers, daily briefings, budget briefings, showcase films, Agency 2026 explainers, AI Academy lessons ...), each with a slug, what it is for, its themes and its JSON template. Start here: pick a type, then get_video_type.', inputSchema: {} },
    async () => out(api.videoTypes(req)));
  server.registerTool('get_video_type', { title: 'Get a video type: its screens, instructions and how to fill it',
    description: 'Start here for one video type. Returns every screen the type has (grouped by what each is for, with a line on what it shows and its required fields), the step-by-step instructions (scene order, cue and narration rules), the themes and the example video; small types also include the template and a complete example. ' +
      'Then call get_screens for the screens you plan to use: their full field guide, schema and working example scenes. part: "template" | "example" | "guide" | "schema" | "instructions" returns that one piece in full (large for kit types).',
    inputSchema: { slug: z.string(), part: z.enum(['template', 'example', 'guide', 'schema', 'instructions']).optional().describe('return only this piece, in full') } },
    async ({ slug, part }) => { try { return out(part ? api.videoTypePart(slug, part, req) : api.videoTypeBrief(slug, req)); } catch (e) { return fail(e.message); } });
  server.registerTool('get_screens', { title: 'Get the full guide for some screens of a video type',
    description: 'For up to 10 screens of a video type (names from get_video_type "screens"): the field guide section, the required fields and one or two working example scenes (schema: true adds the JSON Schema of each scene). Ask for every screen you plan to use, in batches; look at screens you have not used before picking the familiar ones.',
    inputSchema: { slug: z.string(), screens: z.array(z.string()).min(1).max(10), schema: z.boolean().optional() } },
    async ({ slug, screens, schema }) => { try { const r = api.videoTypeScreensGuide(slug, screens, req, { schema }); return { content: [{ type: 'text', text: JSON.stringify(r) }], structuredContent: r }; } catch (e) { return fail(e.message); } });
  server.registerTool('list_library', { title: 'Your video library', description: 'The videos you posted to your library (optionally one collection) with their watch/download links and status. Other people\'s videos are not listed.', inputSchema: { collection: z.string().optional() } },
    async ({ collection }) => out(await api.library(collection, req, ident)));
  server.registerTool('get_walkthrough_template', { title: 'Walkthrough spec: template + schema',
    description: 'Returns the blank JSON template (one of every scene type with <placeholders>), the JSON Schema, the themes and the rules. Fill it in and call create_walkthrough, or send a transcript + images to draft_walkthrough instead.', inputSchema: {} },
    async () => out({ template: api.readJSON('app/schemas/walkthrough.template.json'), schema: api.readJSON('app/schemas/walkthrough.schema.json'), themes: api.themes(),
      rules: ['Each scene is narrated separately (ElevenLabs eleven_v4, or Google TTS when voice.provider is google-ca / google or the spec is Protected A/B); its length follows the narration.', 'Every cue must be an exact phrase from that scene\'s narration; the element appears when it is spoken.',
        'Point at things on a screenshot by their on-screen text ("target": "Complete Checkout", optional target_index, near), by pixels ("region_px": [x, y, w, h] in source pixels), or by "region": [x, y, w, h] fractions of the image. The build finds target text with OCR and warns when it cannot.', 'Images: upload (attach in images[]), url, generate (AI illustration, labelled), screenshot (URL), or vector (spot:<name> / icon:<name>; see search_vectors).',
        'Never put facts, numbers, names or screens on screen that the user did not give you.', 'Writing: ASD-STE100 Simplified Technical English and plain spoken English (see check_walkthrough); builds report the findings, and style_check: "strict" refuses to build while an error remains.'] }));
  server.registerTool('list_walkthrough_examples', { title: 'Walkthrough examples', description: 'Worked example specs (walkthrough, explainer, briefing) with their rendered videos.', inputSchema: {} },
    async () => out(api.examples(req).map(({ readme, ...x }) => x)));
  server.registerTool('get_walkthrough_example', { title: 'Get an example spec', description: 'The full JSON spec of an example; its images are under assets_base.', inputSchema: { name: z.string() } },
    async ({ name }) => { const sp = api.readJSON(`examples/walkthroughs/${name.replace(/[^\w-]/g, '')}/spec.json`); return sp ? out(sp) : fail('No such example'); });
  server.registerTool('search_vectors', { title: 'Search vector graphics', description: 'Search the built-in inventory: 28 spot illustrations (spot:<name>) and ~2,100 icons (Lucide). Use as assets {"vector": "spot:ai"} or inline "icon": "shield-check".', inputSchema: { query: z.string(), limit: z.number().int().min(1).max(100).optional() } },
    async ({ query, limit }) => out(api.vectors(query, limit || 30)));
  server.registerTool('check_walkthrough', { title: 'Check a spec\'s writing',
    description: 'Run the writing checks on a spec without building it: ASD-STE100 Simplified Technical English (sentences <= 25 words, instructions <= 20, active voice, approved simple words, no dashes) and plain spoken narration (no fragments, softeners, hype or questions; numbers as words; "select" not "click"; acronyms spelled out once). Returns findings with a fix for each. It also runs the spec checks (FILL: placeholders, schema, cues, asset ids, regions). Each finding has level, rule, group (writing | spec), field (e.g. "steps[2].label"), path (JSON pointer, e.g. /scenes/3/steps/2/label), text (the value) and fix; by_group counts writing and spec findings separately and summary says it in one line. Fix errors before create_walkthrough; builds also run the writing checks (spec.style_check: warn | strict | off).',
    inputSchema: { spec: z.record(z.any()) } },
    async ({ spec }) => { try { return out(await api.checkWalkthrough(spec)); } catch (e) { return fail(e.message); } });
  server.registerTool('draft_walkthrough', { title: 'Draft a walkthrough from a transcript + images',
    description: 'AI drafts the whole spec: splits the transcript (verbatim) into scenes, adds title/chapter/closing slides, reads each image (vision) and places it on the best-matching section while keeping the given order, aims callouts at the matching UI elements, picks icons and transitions. auto_build=false stops after the draft so you can review/edit it (get_walkthrough_spec, update_walkthrough).',
    inputSchema: { transcript: z.string(), images: z.array(image).optional().describe('in the order they should appear'), type: z.enum(['walkthrough', 'explainer', 'briefing', 'story']).optional(),
      theme: z.enum(['civic', 'slate', 'paper', 'midnight', 'signal']).optional(), title: z.string().optional(), voice: z.string().optional(), footer: z.string().optional(),
      classification: z.string().optional().describe('security classification marked on every frame; default "Unclassified"'),
      edit: z.enum(['verbatim', 'plain']).optional().describe('verbatim (default): narration is the transcript word for word, writing issues are only reported. plain: the AI rewrites the narration to Simplified Technical English and plain spoken English, keeping every fact (checked)'),
      auto_build: z.boolean().optional(), themes: z.array(z.string()).optional().describe('themes to render once built (default: the theme)'), quality: quality.optional(), library: library.optional(), batch: z.string().max(80).optional().describe('group this video under a batch name, then follow the set with get_batch') } },
    async (a) => { try { return out(await api.createWalkthrough({ ...a, spec: null }, ident, 'mcp', req)); } catch (e) { return fail(e.message); } });
  server.registerTool('create_walkthrough', { title: 'Create a walkthrough from a spec',
    description: 'Build and render a video from a filled-in spec (see get_walkthrough_template). Attach uploaded images in images[] by the names the spec uses.',
    inputSchema: { spec: z.record(z.any()), images: z.array(image).optional(), themes: z.array(z.string()).optional(), quality: quality.optional(), auto_render: z.boolean().optional(), library: library.optional(), batch: z.string().max(80).optional().describe('group this video under a batch name, then follow the set with get_batch') } },
    async (a) => { try { return out(await api.createWalkthrough(a, ident, 'mcp', req)); } catch (e) { return fail(e.message); } });
  server.registerTool('get_walkthrough_spec', { title: 'Get a job\'s spec', description: 'The current spec of a walkthrough job (e.g. the AI draft), plus the draft report.', inputSchema: { job_id: z.string() } },
    async ({ job_id }) => { try { return out(await api.jobSpec(job_id, ident)); } catch (e) { return fail(e.message); } });
  server.registerTool('update_walkthrough', { title: 'Update and rebuild a walkthrough', description: 'Replace the spec (and/or add images), then rebuild; unchanged narration is not re-voiced. An image or clip sent under a name the job already has replaces that file, and the rebuild uses the new one.',
    inputSchema: { job_id: z.string(), spec: z.record(z.any()).optional(), images: z.array(image).optional(), themes: z.array(z.string()).optional(), quality: quality.optional() } },
    async ({ job_id, ...b }) => { try { return out(await api.updateSpec(job_id, b, ident, 'mcp')); } catch (e) { return fail(e.message); } });

  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.on('close', () => { transport.close(); server.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, parsedBody);
}
