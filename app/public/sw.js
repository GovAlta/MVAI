// MVAI service worker. Keeps only the app shell (page styles and script, icons, fonts, the offline page) so the app opens fast and says
// plainly when it is offline. Never cached: the API (/api/*), MCP (/mcp), job files (/jobs/*), any video or audio, any JSON, the tour and
// this worker. Pages (navigations) always come from the network; offline they get /offline.html.
// The server replaces __BUILD__ with the build id (MV_BUILD or the start time), so every deploy starts with a clean cache.
const VERSION = '__BUILD__';
const PREFIX = 'mvai-shell-';
const SHELL = PREFIX + VERSION;
const PRECACHE = [
  '/offline.html',
  '/app.css',
  '/app.js',
  '/app.webmanifest',
  '/icons/icon-32.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/icon.svg',
];
// a file the SSO gateway redirected (lapsed sign-in), an error or a cross-origin answer is never kept
const keep = (r) => r && r.ok && !r.redirected && r.type === 'basic';
const topUp = () =>
  caches.open(SHELL).then((c) =>
    Promise.all(PRECACHE.map((u) => c.match(u).then((hit) => hit || fetch(u, { credentials: 'same-origin', cache: 'no-cache' }).then((r) => (keep(r) ? c.put(u, r) : null)).catch(() => null)))),
  ).catch(() => {});

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(topUp()); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      .then(() => topUp()),
  );
});

const OFFLINE = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · MVAI</title>'
  + '<body style="font:16px/1.5 system-ui,sans-serif;max-width:460px;margin:64px auto;padding:0 16px"><h1>You are offline</h1><p>MVAI needs the Government of Alberta network. Connect, then try again.</p>'
  + '<p><button onclick="location.reload()" style="font:inherit;padding:10px 18px;min-height:44px">Try again</button></p></body></html>';
const offline = () => caches.open(SHELL).then((c) => c.match('/offline.html')).then((r) => r || new Response(OFFLINE, { headers: { 'content-type': 'text/html; charset=utf-8' } }));

const NEVER = /^\/(api\/|mcp(\/|$)|jobs\/|gallery\/|community\/|tour\.|sw\.js$)/;
const MEDIA = /\.(mp4|webm|mov|m4v|mp3|wav|m4a|aac|flac|ogg|json|vtt|srt|zip)$/i;
const isShell = (u) => /^\/(app\.css|app\.js|app\.webmanifest|offline\.html|icons\/[\w.-]+|fonts\/.+\.woff2)$/.test(u.pathname);

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;                           // other origins: the browser as usual
  if (NEVER.test(u.pathname) || MEDIA.test(u.pathname) || req.headers.has('range')) return;   // data, media and the worker: network only
  if (req.mode === 'navigate') {                                            // pages: always fresh, the offline page when there is no network
    e.respondWith(fetch(req).catch(offline));
    return;
  }
  if (isShell(u)) {                                                         // shell: from the cache at once, refreshed in the background
    e.respondWith(
      caches.open(SHELL).then(async (c) => {
        const key = u.pathname, hit = await c.match(key);
        const net = fetch(req).then((r) => { if (keep(r)) c.put(key, r.clone()).catch(() => {}); return r; });
        if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
        return net.catch(() => Response.error());
      }),
    );
  }
});
