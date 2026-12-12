"""Google voices (pipeline/voice_google.py): voice mapping, text chunks and the word-timing alignment (offline: no network, no Whisper)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import voice_google as G

R = lambda *ws: [{'w': w, 's': s, 'e': e} for w, s, e in ws]


def test_voice_mapping():
    assert G.voice_for('Kore') == ('Kore', None) and G.voice_for('charon')[0] == 'Charon'
    v, note = G.voice_for('Matilda'); assert v == 'Kore' and 'female' in note
    v, note = G.voice_for('Brian - Deep, Resonant'); assert v == 'Charon' and 'male' in note
    assert G.voice_for('')[0] == 'Kore' and G.voice_for(None)[1]
def test_voice_list_has_providers():
    vs = G.voices(); assert len(vs) == 12 and all(v['providers'] == ['google-ca', 'google'] and v['gender'] in ('male', 'female') for v in vs)
def test_regions():
    assert G.region_of('google') == 'global' and G.region_of('google-ca') == 'northamerica-northeast1'
    assert G.endpoint('global') == 'https://texttospeech.googleapis.com'
    assert G.endpoint('northamerica-northeast1') == 'https://northamerica-northeast1-texttospeech.googleapis.com'
def test_chunks_at_sentences():
    t = ' '.join(f'Sentence number {i} is here.' for i in range(400))
    cs = G.chunks(t, 500); assert all(len(c) <= 500 for c in cs) and ' '.join(cs) == t and all(c.endswith('.') for c in cs)
    assert G.chunks('Short.') == ['Short.'] and G.chunks('') == []
    long = 'word ' * 300; assert all(len(c) <= 100 for c in G.chunks(long, 100))
def test_map_exact():
    out = G.map_words('The clerk opens it.', R(('The', .1, .2), ('clerk', .2, .5), ('opens', .5, .8), ('it.', .8, 1.0)))
    assert [w['w'] for w in out] == ['The', 'clerk', 'opens', 'it.'] and out[1] == {'w': 'clerk', 's': .2, 'e': .5}
def test_map_replaced_numbers_share_span():
    out = G.map_words('In 2026 we start.', R(('In', 0, .2), ('twenty', .2, .5), ('twenty-six', .5, 1.0), ('we', 1.0, 1.2), ('start.', 1.2, 1.6)))
    assert out[1]['w'] == '2026' and out[1]['s'] == 0.2 and out[1]['e'] == 1.0 and out[2]['s'] == 1.0
def test_map_missing_word_interpolated_and_monotonic():
    out = G.map_words('Open the big record now', R(('Open', 0, .3), ('the', .3, .4), ('record', .8, 1.2), ('now', 1.2, 1.5)), 1.6)
    big = out[2]; assert big['w'] == 'big' and .4 <= big['s'] < big['e'] <= .8
    assert all(a['s'] <= b['s'] for a, b in zip(out, out[1:]))
def test_map_no_recognition_spreads_over_duration():
    out = G.map_words('one two three', [], 3.0); assert out[0]['s'] == 0 and out[-1]['e'] <= 3.0 and len(out) == 3
def test_map_deterministic():
    rec = R(('a', 0, .1), ('b', .1, .2)); assert G.map_words('a x b', rec) == G.map_words('a x b', rec)
def test_match_rate():
    assert G.match_rate('a b c d', R(('a', 0, 1), ('b', 1, 2), ('d', 2, 3))) == 0.75
