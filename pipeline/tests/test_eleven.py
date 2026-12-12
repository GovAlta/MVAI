"""eleven.py: Ent Tools first; the fallback account only on a money refusal; other errors are raised as they are."""
import io, os, sys, importlib, urllib.error
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))


def load(monkeypatch, direct='fallback-key'):
    monkeypatch.setenv('ENT_TOOLS_URL', 'https://ent.example'); monkeypatch.setenv('ENT_TOOLS_API_KEY', 'ent-key')
    if direct: monkeypatch.setenv('ELEVENLABS_API_KEY', direct)
    else: monkeypatch.delenv('ELEVENLABS_API_KEY', raising=False)
    import eleven
    return importlib.reload(eleven)


def http(code, body):
    return urllib.error.HTTPError('u', code, 'x', {}, io.BytesIO(body.encode()))


QUOTA = '{"detail":{"code":"quota_exceeded","message":"This request exceeds your quota of 2030119. You have 0 credits remaining"}}'


def test_ent_tools_first(monkeypatch):
    E = load(monkeypatch); calls = []
    monkeypatch.setattr(E, '_open', lambda base, path, data, h, t: calls.append((base, path, h)) or {'ok': 1})
    assert E.call('/v1/voices') == {'ok': 1}
    assert calls[0][0] == 'https://ent.example' and calls[0][1] == '/v1/proxy/elevenlabs/v1/voices' and calls[0][2]['X-API-Key'] == 'ent-key'
    assert E.used == {'ent-tools'}


def test_quota_switches_to_fallback_and_stays(monkeypatch):
    E = load(monkeypatch); calls = []
    def fake(base, path, data, h, t):
        calls.append(base)
        if base == 'https://ent.example': raise http(401, QUOTA)
        assert h['xi-api-key'] == 'fallback-key' and path == '/v1/text-to-speech/v/with-timestamps'
        return {'audio_base64': 'x'}
    monkeypatch.setattr(E, '_open', fake)
    assert E.call('/v1/text-to-speech/v/with-timestamps', {'text': 'hi'}) == {'audio_base64': 'x'}
    E.call('/v1/text-to-speech/v/with-timestamps', {'text': 'again'})
    assert calls == ['https://ent.example', E.DIRECT_URL, E.DIRECT_URL] and E.used == {'fallback'}


def test_402_switches(monkeypatch):
    E = load(monkeypatch)
    monkeypatch.setattr(E, '_open', lambda base, *a: (_ for _ in ()).throw(http(402, 'Payment Required')) if base == 'https://ent.example' else {'ok': 1})
    assert E.call('/v1/voices') == {'ok': 1}


def test_unknown_voice_does_not_switch(monkeypatch):
    E = load(monkeypatch); calls = []
    def fake(base, *a):
        calls.append(base); raise http(404, '{"detail":{"code":"voice_not_found"}}')
    monkeypatch.setattr(E, '_open', fake)
    with pytest.raises(urllib.error.HTTPError): E.call('/v1/text-to-speech/nope/with-timestamps', {'text': 'hi'})
    assert calls == ['https://ent.example']


def test_quota_without_fallback_key_is_clear(monkeypatch):
    E = load(monkeypatch, direct=None)
    monkeypatch.setattr(E, '_open', lambda *a: (_ for _ in ()).throw(http(401, QUOTA)))
    with pytest.raises(RuntimeError, match='no fallback key'): E.call('/v1/voices')


def test_both_accounts_out(monkeypatch):
    E = load(monkeypatch)
    monkeypatch.setattr(E, '_open', lambda *a: (_ for _ in ()).throw(http(401, QUOTA)))
    with pytest.raises(RuntimeError, match='Both ElevenLabs accounts'): E.call('/v1/voices')
