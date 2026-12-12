# Third-party components and excluded material

MVAI's own source code and documentation are under the MIT licence (`LICENSE`). Everything below keeps its own licence or is
not licensed for reuse at all. This list was compiled on 2026-12-04 from the repository, `package.json`, `requirements.txt` and
`presenter/requirements.lock`; check it again before each release.

## Runtime dependencies (installed, not vendored)

| Component | Licence | Used for |
|---|---|---|
| npm packages (`package.json`, 318 in the lockfile) | mostly MIT (214), Apache-2.0 (35), ISC (16), OFL-1.1 (29 `@fontsource/*` fonts), a few BSD / CC0 / 0BSD; `@img/sharp-*` optional binaries are LGPL-3.0-or-later | the web service, renderer and MCP server |
| Playwright 1.64 / Chromium headless shell | Apache-2.0 / BSD | frame rendering |
| HyperFrames 0.9.49 | Apache-2.0 | presenter lesson renders |
| lucide-static | ISC | icons (served from `node_modules` at run time) |
| three.js | MIT | 3D styles |
| `@modelcontextprotocol/sdk`, ajv, zod, jose, pg, busboy | MIT | MCP, validation, auth, database, uploads |
| `@google-cloud/storage`, `google-auth-library` | Apache-2.0 | Cloud Storage, Cloud Run auth |
| Python: numpy, librosa, soundfile, faster-whisper, pyyaml, pillow, jsonschema | BSD / ISC / MIT / HPND | audio analysis, transcription, images |
| Python (presenter image): torch (CPU), mediapipe, opencv | BSD-3 / Apache-2.0 / Apache-2.0 | face tracking, lip-sync measurement |
| `higgsfield-client` 0.2.0 | Apache-2.0 (its PyPI licence expression) | client for the paid Higgsfield video service |
| Whisper model weights (downloaded at image build) | MIT | word timing |

## Vendored in the repository

| Path | Source | Licence | Note |
|---|---|---|---|
| `presenter/models/face_landmarker.task`, `pose_landmarker_lite.task` | Google MediaPipe | Apache-2.0 | `presenter/models/LICENSE-MediaPipe` |
| `presenter/models/SyncNetModel.py` | joonson/syncnet_python (Chung & Zisserman) | MIT | `presenter/models/LICENSE-SyncNet`; the weights `syncnet_v2.model` are not tracked |
| `presenter/vendor/hyperframes-fonts/` | Inter, JetBrains Mono, League Gothic, Outfit, Playfair Display, Space Mono | OFL-1.1 | each font's `OFL.txt` (from google/fonts) beside it |
| `skills/mg-*` (23 third-party) and `skills/motion-studio/vendor/` (83 skills, 13 repos) | listed in `skills/motion-studio/sources.md` | MIT, Apache-2.0 (HeyGen HyperFrames skills), CC0 sound effects | each folder carries its upstream LICENSE (and NOTICE, where there is one), restored 2026-12-04 from the source repositories |
| `skills/mg-remotion-motion-graphics` | haidrrrry/claude-remotion-skill | MIT (added upstream 2026-08) | LICENSE restored |
| `community/` (12 third-party repos) | listed in `community/README.md` | MIT, Apache-2.0; fonts OFL | `gsap.min.js` copies are under GreenSock's "No Charge" licence (not OSI) |

Packages that are installed (the npm and Python tables above) are not part of this repository: npm and pip fetch them, each under
its own licence, when the images are built. Only the vendored copies (this table) are redistributed here, so only they need their
licence files beside them.

## Kept, but not under the MIT licence

Published to seed other people's work, under their own terms (the `LICENSE` scope note says so):

| Material | Terms |
|---|---|
| `engine/kits/assets/alberta.svg`, `alberta-signature-white.png` and copies | Government of Alberta marks: use is governed by the Alberta visual identity rules, not by a software licence. A fork for another organisation replaces them |
| `presenter/presenters/*/` portraits, starters and references (Verity, Tristan, Marie-Pierre, Michel) | AI-generated likenesses made for the Government of Alberta; the generator terms are not recorded (the Michel and Marie-Pierre references were made with Midjourney) |
| `gallery/` films and `examples/**/assets` media | made with MVAI; the music beds' licence terms are not recorded |

