# vectors.py — the built-in vector graphics inventory for walkthrough videos.
#   icons: every Lucide icon (ISC licence, ~2,100), referenced as "icon:<name>" (or just "<name>" in an `icon` field)
#   spots: composed spot illustrations "spot:<name>" — a backdrop, an accent disc, a large hero icon and two satellite icons,
#          drawn in the video's theme colours (so they always match the deck)
# CLI:  vectors.py catalog > app/public/vectors.json        (names + tags for the API, MCP and the builder UI)
#       vectors.py search <query> [limit]                   (best matches, JSON)
#       vectors.py render <icon:name|spot:name> <accent #hex> <ink #hex> <surface #hex> <out.svg>
import sys, os, re, json, math
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS = os.path.join(ROOT, 'node_modules', 'lucide-static', 'icons')
TAGS = json.load(open(os.path.join(ROOT, 'node_modules', 'lucide-static', 'tags.json'))) if os.path.exists(os.path.join(ROOT, 'node_modules', 'lucide-static', 'tags.json')) else {}

SPOTS = {  # name: (hero icon, [satellites], tags)
  'document': ('file-text', ['pen-line', 'paperclip'], 'form application paperwork policy report'),
  'checklist': ('list-checks', ['circle-check', 'clipboard'], 'tasks steps requirements done'),
  'dashboard': ('layout-dashboard', ['chart-column', 'gauge'], 'overview portal app screen metrics'),
  'data': ('database', ['table', 'chart-pie'], 'records information storage analytics'),
  'chart': ('chart-line', ['trending-up', 'chart-bar'], 'growth results numbers trend'),
  'security': ('shield-check', ['lock', 'key-round'], 'privacy protection access safe trust'),
  'identity': ('id-card', ['user-check', 'fingerprint'], 'sign in account verify login'),
  'team': ('users', ['handshake', 'message-circle'], 'people collaboration staff cohort community'),
  'person': ('user', ['badge-check', 'heart'], 'citizen client individual applicant'),
  'ai': ('bot', ['sparkles', 'brain'], 'agent artificial intelligence assistant model automation'),
  'workflow': ('workflow', ['git-branch', 'repeat'], 'process automation flow pipeline'),
  'cloud': ('cloud', ['server', 'refresh-cw'], 'hosting infrastructure platform online'),
  'code': ('code-xml', ['terminal', 'braces'], 'developer software api build'),
  'calendar': ('calendar-days', ['clock', 'bell'], 'deadline schedule date booking appointment'),
  'time': ('timer', ['hourglass', 'zap'], 'speed fast wait turnaround duration'),
  'money': ('wallet', ['receipt', 'coins'], 'budget cost payment expense finance funding'),
  'building': ('landmark', ['building-2', 'map-pin'], 'government office ministry service centre'),
  'map': ('map', ['map-pin', 'route'], 'location region travel area'),
  'mail': ('mail', ['send', 'inbox'], 'email notification message letter'),
  'phone': ('smartphone', ['wifi', 'bell-ring'], 'mobile app device call'),
  'search': ('search', ['file-search', 'scan-search'], 'find lookup review investigate'),
  'settings': ('settings', ['sliders-horizontal', 'wrench'], 'configure options setup admin'),
  'support': ('life-buoy', ['headset', 'circle-help'], 'help desk contact assistance question'),
  'idea': ('lightbulb', ['sparkle', 'rocket'], 'innovation insight launch new'),
  'warning': ('triangle-alert', ['circle-alert', 'octagon-alert'], 'risk issue caution problem'),
  'success': ('circle-check-big', ['party-popper', 'award'], 'approved complete done achievement'),
  'learning': ('graduation-cap', ['book-open', 'library'], 'training course academy education'),
  'growth': ('sprout', ['trending-up', 'leaf'], 'improve develop nurture expand'),
}

def icon_path(name): return os.path.join(ICONS, f'{name}.svg')
def icon_inner(name):
    s = open(icon_path(name)).read()
    return re.search(r'<svg[^>]*>(.*)</svg>', s, re.S).group(1)
def icon_svg(name, color, size=96, sw=2):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" '
            f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{icon_inner(name)}</svg>')

def spot_svg(name, accent, ink, surface):
    hero, sats, _ = SPOTS[name]
    W, H = 960, 640
    def place(icon, cx, cy, size, color, sw):
        s = size / 24
        return f'<g transform="translate({cx - size / 2:.1f},{cy - size / 2:.1f}) scale({s:.4f})" fill="none" stroke="{color}" stroke-width="{sw / s * s:.2f}" stroke-linecap="round" stroke-linejoin="round">{icon_inner(icon)}</g>'
    dots = ''.join(f'<circle cx="{120 + (i % 8) * 34}" cy="{110 + (i // 8) * 34}" r="3.2" fill="{ink}" opacity=".16"/>' for i in range(24))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
  <rect width="{W}" height="{H}" rx="40" fill="{surface}"/>
  {dots}
  <path d="M640 520c-90 40-260 40-330-20s-40-200 60-260 250-60 320 10 40 230-50 270z" fill="{accent}" opacity=".10"/>
  <circle cx="480" cy="330" r="168" fill="{accent}" opacity=".16"/>
  <circle cx="480" cy="330" r="118" fill="{accent}"/>
  {place(hero, 480, 330, 132, surface, 1.6)}
  <circle cx="702" cy="190" r="58" fill="{surface}" stroke="{accent}" stroke-width="5"/>
  {place(sats[0], 702, 190, 58, accent, 2)}
  <circle cx="262" cy="462" r="50" fill="{surface}" stroke="{ink}" stroke-opacity=".35" stroke-width="4"/>
  {place(sats[1], 262, 462, 48, ink, 2)}
  <path d="M742 470h80M762 500h60" stroke="{ink}" stroke-opacity=".25" stroke-width="10" stroke-linecap="round"/>
</svg>'''

def catalog():
    icons = sorted(f[:-4] for f in os.listdir(ICONS) if f.endswith('.svg'))
    return {'licence': 'Lucide icons, ISC', 'usage': {'asset': {'vector': 'spot:security'}, 'inline': {'icon': 'shield-check'}},
            'spots': [{'name': f'spot:{k}', 'hero': v[0], 'tags': v[2]} for k, v in SPOTS.items()],
            'icons': [{'name': n, 'tags': ' '.join(TAGS.get(n, []))} for n in icons]}

def search(q, limit=20):
    q = q.lower().strip(); words = q.split(); out = []
    for k, v in SPOTS.items():
        score = sum(3 if w == k else 2 if w in v[2] else 0 for w in words)
        if score: out.append((score + 1, f'spot:{k}'))
    for n in (f[:-4] for f in os.listdir(ICONS) if f.endswith('.svg')):
        tags = ' '.join(TAGS.get(n, [])); score = sum(3 if w == n else 2 if w in n.split('-') else 1 if w in tags.split() else 0 for w in words)
        if score: out.append((score, n))
    return [n for _, n in sorted(out, key=lambda x: (-x[0], x[1]))[:limit]]

def render(ref, accent, ink, surface, out):
    ref = ref.strip()
    if ref.startswith('spot:'):
        name = ref[5:]
        if name not in SPOTS: raise SystemExit(f'unknown spot illustration "{name}" (see GET /api/v1/vectors)')
        svg = spot_svg(name, accent, ink, surface)
    else:
        name = ref[5:] if ref.startswith('icon:') else ref
        if not os.path.exists(icon_path(name)): raise SystemExit(f'unknown icon "{name}" (see GET /api/v1/vectors?q=...)')
        svg = icon_svg(name, accent)
    open(out, 'w').write(svg); return out

if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'catalog': json.dump(catalog(), sys.stdout)
    elif cmd == 'search': print(json.dumps(search(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 20)))
    elif cmd == 'render': render(*sys.argv[2:7])
