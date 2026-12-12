"""On-screen text targets (pipeline/locate_text.py) and their use in deck_build.py (walk/screen `target`, `region_px`).
OCR tests need the Tesseract CLI (apt install tesseract-ocr tesseract-ocr-eng; it is in Dockerfile.base) and are skipped without it."""
import os, sys, json, shutil, subprocess, tempfile
import pytest
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(HERE, '..'))
import locate_text as L

ASSETS = os.path.join(ROOT, 'examples', 'kits', 'goa-kinetic', 'assets')
needs_ocr = pytest.mark.skipif(not L.available(), reason='tesseract is not installed')
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FONT_B = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


# ---------- matcher (no OCR: hand-made word boxes) ----------
def W(text, x, y, w=None, h=14, conf=95): return {'text': text, 'x': x, 'y': y, 'w': w or 9 * len(text), 'h': h, 'conf': conf}

WORDS = [W('Claims', 20, 20), W('/', 80, 20), W('New', 95, 20), W('claim', 130, 20),
         W('Continue', 300, 300), W('to', 380, 300), W('expenses', 402, 300), W('→', 480, 300),
         W('Edit', 600, 100), W('Trip', 500, 100), W('Edit', 600, 400), W('Expenses', 480, 400),
         W('Subrnit', 300, 500), W('claim', 370, 500), W('a', 20, 600), W('expense', 32, 600)]

def test_phrase_on_one_line_case_and_punctuation():
    ms, _ = L.matches(WORDS, 'continue TO expenses!')
    assert len(ms) == 1 and ms[0]['exact'] and ms[0]['text'] == 'Continue to expenses'
    assert ms[0]['box'] == [300, 300, 174, 14]   # union of the three words, not the arrow

def test_fuzzy_ocr_error_and_short_word_rejected():
    ms, _ = L.matches(WORDS, 'Submit claim'); assert len(ms) == 1 and not ms[0]['exact'] and ms[0]['score'] >= 0.85
    ms, _ = L.matches(WORDS, 'Save expense'); assert ms == []   # "a expense" is not "save expense"

def test_reading_order_index_and_near():
    ms, _ = L.matches(WORDS, 'Edit'); assert [m['box'][1] for m in ms] == [100, 400]

def test_phrase_does_not_cross_lines():
    assert L.matches(WORDS, 'claim Continue')[0] == []

def test_region_px_conversion():
    assert L.px_to_region([100, 50, 200, 100], 1600, 1000) == [0.0625, 0.05, 0.125, 0.1]
    assert L.px_to_region([100, 50, 200, 100], 3200, 2000, 2) == [0.0625, 0.05, 0.125, 0.1]   # 2x capture, CSS px
    assert L.px_to_region([1500, 950, 300, 100], 1600, 1000) == [0.9375, 0.95, 0.0625, 0.05]   # clamped to the image


# ---------- synthetic screenshot: buttons drawn with PIL, then OCR ----------
def synthetic(path):
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new('RGB', (1440, 900), (244, 246, 249)); d = ImageDraw.Draw(im)
    f, fb = ImageFont.truetype(FONT, 16), ImageFont.truetype(FONT_B, 17)
    d.rounded_rectangle([40, 40, 1400, 860], 14, fill=(255, 255, 255), outline=(227, 232, 239))
    d.text((80, 80), 'Checkout', font=ImageFont.truetype(FONT_B, 34), fill=(20, 33, 61))
    d.text((80, 140), 'Payment method', font=fb, fill=(20, 33, 61))
    d.text((80, 170), 'Pay with a card or a bank transfer. Your card is charged when the order ships.', font=f, fill=(80, 90, 110))
    truth = {}
    def button(key, text, x, y, fill, ink, outline=None, padx=22, pady=12, font=fb):
        tw, th = d.textbbox((0, 0), text, font=font)[2:]
        box = [x, y, x + tw + 2 * padx, y + th + 2 * pady]
        d.rounded_rectangle(box, 8, fill=fill, outline=outline, width=1)
        d.text((x + padx, y + pady), text, font=font, fill=ink)
        truth[key] = [box[0], box[1], box[2] - box[0], box[3] - box[1]]
    button('complete', 'Complete Checkout', 1060, 760, (31, 78, 156), (255, 255, 255))
    button('cancel', 'Cancel', 900, 760, (255, 255, 255), (20, 33, 61), outline=(200, 205, 214))
    button('confirm', 'Confirm', 80, 260, (22, 128, 61), (255, 255, 255))
    button('edit1', 'Edit', 600, 400, (238, 241, 246), (31, 78, 156), padx=14, pady=8)
    d.text((80, 410), 'Shipping address', font=fb, fill=(20, 33, 61))
    button('edit2', 'Edit', 600, 520, (238, 241, 246), (31, 78, 156), padx=14, pady=8)
    d.text((80, 530), 'Payment', font=fb, fill=(20, 33, 61))
    im.save(path); return truth

@pytest.fixture(scope='module')
def synth(tmp_path_factory):
    d = tmp_path_factory.mktemp('synth'); p = str(d / 'checkout.png'); return p, synthetic(p), str(d / 'ocr')

@needs_ocr
@pytest.mark.parametrize('key,text,kw', [('complete', 'Complete Checkout', {}), ('cancel', 'cancel', {}), ('confirm', 'Confirm', {}),
                                         ('edit1', 'Edit', {'target_index': 1}), ('edit2', 'Edit', {'target_index': 2}), ('edit2', 'Edit', {'near': 'Payment'}),
                                         ('edit1', 'Edit', {'near': 'Shipping address'})])
def test_synthetic_buttons_iou(synth, key, text, kw):
    path, truth, cache = synth
    r = L.locate(path, text, kw.get('target_index'), kw.get('near'), cache_dir=cache)
    assert r['box'], r
    assert L.iou(r['box'], truth[key]) >= 0.7, (r, truth[key])

@needs_ocr
def test_synthetic_not_found_lists_closest(synth):
    path, _, cache = synth
    r = L.locate(path, 'Place order', cache_dir=cache)
    assert r['box'] is None and r['closest']

@needs_ocr
def test_synthetic_pad_and_cache(synth):
    path, truth, cache = synth
    r = L.locate(path, 'Payment method', pad=[4, 2], cache_dir=cache)
    assert r['box'] and not r['snapped'] and abs(r['box'][3] - (r['text_box'][3] + 4)) < 0.6
    assert any(f.endswith('.json') for f in os.listdir(cache))


# ---------- real screenshots: the Ledgerline captures and the hand-measured regions of examples/kits/goa-kinetic/workflow.json ----------
HAND = [   # (image, target, kw, hand region from workflow.json)
    ('ledger-dashboard.png', 'New claim', {}, [0.8706, 0.124, 0.1062, 0.049]),
    ('ledger-claim-form.png', 'Continue to expenses', {}, [0.57, 0.704, 0.1375, 0.041]),
    ('ledger-receipt.png', 'Save expense', {}, [0.8625, 0.622, 0.0963, 0.041]),
    ('ledger-mileage.png', 'Add mileage', {}, [0.87, 0.669, 0.0887, 0.041]),
    ('ledger-review.png', 'Submit claim', {}, [0.715, 0.441, 0.2619, 0.049]),
]
def frac_iou(a, b): return L.iou([a[0] * 1600, a[1] * 1000, a[2] * 1600, a[3] * 1000], [b[0] * 1600, b[1] * 1000, b[2] * 1600, b[3] * 1000])

@needs_ocr
@pytest.mark.parametrize('img,text,kw,hand', HAND)
def test_ledger_buttons_match_hand_regions(img, text, kw, hand, tmp_path):
    r = L.locate(os.path.join(ASSETS, img), text, cache_dir=str(tmp_path))
    assert r['box'] and r['snapped'], r
    assert frac_iou(L.to_fraction(r['box'], r['w'], r['h']), hand) >= 0.7

PHRASES = {   # visible UI labels on the six captures (buttons, tabs, field labels, chips, table cells, headings)
 'ledger-dashboard.png': ['New claim', 'Good morning, Sam', 'Recent claims', 'View all', 'Manager review', 'Paid', 'Draft', 'Match', 'Claims', 'Approvals',
                          'Company cards', 'Unmatched receipts', 'Cedar Grill', 'Port Ellis terminal', 'Regional safety summit', 'Search claims, receipts, trips',
                          'Reimbursement account', '$412.60'],
 'ledger-claim-form.png': ['Continue to expenses', 'Save draft', 'Business purpose', 'Cost centre', 'Trip details', 'Expenses', 'Review', 'Destination',
                           'Customer meeting', 'Trip name', 'Project code', 'Notes for your approver', 'Approver', 'Priya Ramaswamy', 'Travel policy at a glance', 'Settings'],
 'ledger-review.png': ['Submit claim', 'Total to reimburse', 'Harbour Inn', 'Cedar Grill', 'Quayside Parkade', 'No receipt', 'Edit', 'Receipts attached',
                       'What happens next', 'Review and submit', 'cedar-grill.pdf', 'route-map.png', 'One item needs a note', '$446.47', 'Cost centre'],
 'ledger-mileage.png': ['Add mileage', 'Cancel', 'Mileage', 'Receipt', 'Per diem', 'Round trip', 'One way', 'Linden depot', 'Port Ellis terminal',
                        'One-way distance', 'From', 'Mileage total', 'Matched receipt', 'Adding now', 'Saved', 'Expenses on this claim', '142 km'],
 'ledger-receipt.png': ['Save expense', 'Cancel', 'Receipt', 'Mileage', 'Per diem', 'Merchant', 'Total amount', 'Paid with', 'Personal card', 'Replace',
                        'Uploaded', 'Matched receipt', 'Adding now', 'Category', 'Low confidence'],
}

@needs_ocr
def test_ledger_phrase_recall(tmp_path):
    miss = [f'{img}: {p}' for img, ps in PHRASES.items() for p in ps if not L.locate(os.path.join(ASSETS, img), p, cache_dir=str(tmp_path))['box']]
    total = sum(len(v) for v in PHRASES.values())
    assert len(miss) <= 2, miss   # measured: 81 of 81
    print(f'recall {total - len(miss)}/{total}', miss)


# ---------- deck_build: a silent walk spec with `target` and `region_px` (no voice, no network) ----------
@needs_ocr
def test_deck_build_resolves_targets(tmp_path):
    J = tmp_path / 'job'; (J / 'content').mkdir(parents=True); (J / 'src' / 'assets').mkdir(parents=True)
    for n in ('dashboard', 'claim-form', 'review', 'status'): shutil.copy(os.path.join(ASSETS, f'ledger-{n}.png'), J / 'src' / 'assets' / f'ledger-{n}.png')
    spec = {'kit': 'goa-kinetic', 'theme': 'goa-light', 'title': 'Targets', 'captions': False, 'style_check': 'off',
            'assets': {n: {'upload': f'ledger-{n}.png', 'kind': 'screenshot'} for n in ('dashboard', 'claim-form', 'review', 'status')},
            'scenes': [
                {'id': 'dash', 'type': 'walk', 'image': 'dashboard', 'duration': 4, 'actions': [
                    {'do': 'click', 'target': 'New claim', 'cue': 1.5, 'then': 'claim-form'},
                    {'do': 'click', 'target': 'Continue to expenses', 'cue': 3}]},
                {'id': 'rev', 'type': 'walk', 'image': 'review', 'duration': 4, 'actions': [
                    {'do': 'highlight', 'target': 'Total to reimburse', 'pad': [12, 10], 'cue': 0.5},
                    {'do': 'click', 'target': 'Submit claim', 'cue': 2, 'box': True},
                    {'do': 'highlight', 'region_px': [572, 88, 210, 73.5], 'capture_scale': 2, 'cue': 3},
                    {'do': 'highlight', 'target': 'Complete Checkout', 'cue': 3.5}]},
                {'id': 'spot', 'type': 'screen', 'image': 'status', 'duration': 3, 'headline': 'Status',
                 'spotlight': {'target': 'Paid', 'target_index': 1, 'cue': 1}}]}
    (J / 'content' / 'spec.json').write_text(json.dumps(spec))
    r = subprocess.run([sys.executable, os.path.join(ROOT, 'pipeline', 'deck_build.py'), str(J)], capture_output=True, text=True, timeout=300)
    assert r.returncode == 0, r.stderr[-2000:]
    out = json.loads(r.stdout.strip().split('\n')[-1]); TL = json.load(open(J / 'content' / 'timeline.json'))
    sc = {s['id']: s for s in TL['scenes']}
    a = sc['dash']['actions']
    assert frac_iou(a[0]['region'], [0.8706, 0.124, 0.1062, 0.049]) >= 0.7
    assert frac_iou(a[1]['region'], [0.57, 0.704, 0.1375, 0.041]) >= 0.7          # matched on the page the click opened (claim-form)
    b = sc['rev']['actions']
    assert frac_iou(b[1]['region'], [0.715, 0.441, 0.2619, 0.049]) >= 0.7
    assert b[2]['region'] == L.px_to_region([572, 88, 210, 73.5], 1600, 1000, 2)
    assert 'region' not in b[3] and any('"Complete Checkout" not found on image "review"' in w for w in out['warnings'])
    assert sc['spot']['spotlight']['region']
    tj = json.load(open(J / 'content' / 'targets.json')); assert len(tj) == 6
