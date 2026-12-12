"""Data classification policy (pipeline/classification.py): Vertex and Google voices up to Protected B (google-ca in Canada by default for
Protected work); ElevenLabs/images notice at A, owner approval at B, never above B; a cloned ElevenLabs voice needs approval at A and B."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import classification as c

NAR = {'scenes': [{'narration': 'The clerk opens the record.'}]}
SILENT = {'scenes': [{'type': 'walk_chapter', 'duration': 2}]}
GEN = {'scenes': [{'type': 'title'}], 'assets': {'pic': {'generate': 'a prairie road'}}}
EL = {**NAR, 'voice': {'provider': 'elevenlabs', 'name': 'Matilda'}}
GCA = {**NAR, 'voice': {'provider': 'google-ca', 'name': 'Kore'}}
GLOBAL = {**NAR, 'voice': {'provider': 'google', 'name': 'Kore'}}
CLONE = {**NAR, 'voice': {'provider': 'elevenlabs', 'name': 'Pat (clone)'}}


def run(spec, label, **kw):
    f, stop = c.notices({**spec, 'classification': label, **kw})
    return stop, [x['level'] for x in f]


def test_unclassified_no_notice(): assert run(NAR, 'Unclassified') == (False, [])
def test_unclassified_default_provider_elevenlabs(): assert c.voice_provider({**NAR, 'classification': 'Unclassified'}) == ('elevenlabs', True)
def test_protected_default_provider_google_ca():
    for lab in ('Protected A', 'Protected B'): assert c.voice_provider({**NAR, 'classification': lab}) == ('google-ca', True)
def test_explicit_provider_kept(): assert c.voice_provider({**EL, 'classification': 'Protected B'}) == ('elevenlabs', False)
def test_protected_a_narrated_auto_google_ca(): assert run(NAR, 'Protected A') == (False, ['info'])
def test_protected_a_elevenlabs_warns(): assert run(EL, 'Protected A') == (False, ['warn'])
def test_protected_a_silent_no_notice(): assert run(SILENT, 'Protected A') == (False, [])
def test_protected_b_no_provider_google_ca_no_stop(): assert run(NAR, 'Protected B') == (False, ['info'])
def test_protected_b_explicit_google_ca_no_notice(): assert run(GCA, 'Protected B') == (False, [])
def test_protected_b_elevenlabs_stops(): assert run(EL, 'Protected B') == (True, ['error'])
def test_protected_b_elevenlabs_approved_proceeds(): assert run(EL, 'Protected B', external_processing_ok=True) == (False, ['info'])
def test_protected_b_global_google_info(): assert run(GLOBAL, 'Protected B') == (False, ['info'])
def test_unclassified_global_google_info(): assert run(GLOBAL, 'Unclassified') == (False, ['info'])
def test_protected_b_generated_image_stops(): assert run(GEN, 'Protected B') == (True, ['error'])
def test_protected_b_silent_ok(): assert run(SILENT, 'Protected B') == (False, [])
def test_cloned_voice_needs_approval_when_protected():
    assert run(CLONE, 'Unclassified') == (False, [])
    assert run(CLONE, 'Protected A') == (True, ['error'])
    assert run(CLONE, 'Protected A', external_processing_ok=True) == (False, ['info'])
    assert run({**NAR, 'voice': {'provider': 'elevenlabs', 'cloned': True}}, 'Protected B')[0]
def test_script_mode_text_counts_as_narration():
    assert run({'text': 'Hello there.', 'provider': None, 'voice': {'provider': 'elevenlabs'}}, 'Protected B') == (True, ['error'])
def test_above_b_always_stops():
    for lab in ('Protected C', 'Secret', 'Top Secret'):
        assert run(SILENT, lab)[0] and run(NAR, lab, external_processing_ok=True)[0] and run(GCA, lab)[0] and run(GLOBAL, lab)[0]
def test_drafting_vertex_up_to_b():
    assert c.drafting_allowed('Protected B') and c.drafting_allowed('Protected A') and not c.drafting_allowed('Protected C')
def test_shorthand_and_unknown():
    assert c.level('Pro B') == 2 and c.level('PROTECTED A') == 1 and c.level('Unclassified') == 0 and c.level('Internal') == 0
