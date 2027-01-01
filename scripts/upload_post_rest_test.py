#!/usr/bin/env python3
"""Offline regression tests. No live provider calls or publishing."""
import copy
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from datetime import date
from unittest.mock import patch
import upload_post_rest as rest
import caption_gate

# The tests below drive transport, scheduling and platform contracts with short placeholder copy, and
# some still exercise the Threads route that Texas no longer posts to. The caption gate's post floors
# and its Threads refusal are therefore switched off for them and tested on real copy in
# CaptionGateTests, which puts both back. Every other caption rule stays on for every test.
REAL_FLOOR, REAL_DROPPED = dict(caption_gate.FLOOR), dict(caption_gate.DROPPED)
caption_gate.FLOOR.clear()
caption_gate.DROPPED.clear()

FIXTURES = tempfile.TemporaryDirectory()
# The seven day story rule reads the live film ledger; tests read an empty one (StoryRuleTests writes its own)
# and log overrides to scratch, so no test depends on, or writes to, what the routine committed.
import story_guard
story_guard.TOPICS = Path(FIXTURES.name) / 'dispatch_history.json'
story_guard.TOPICS.write_text('{"dispatches": []}')
story_guard.OVERRIDES = Path(FIXTURES.name) / 'overrides.jsonl'
MEDIA = Path(FIXTURES.name) / 'released.mp4'
MEDIA.write_bytes(b'released')
SECOND = Path(FIXTURES.name) / 'second.jpg'
SECOND.write_bytes(b'second')
SHA = rest.file_hash(MEDIA)
# The Texas Facebook copy (owner, December 6th, 2026): it plays a Lyria beat, so Pinterest, which
# takes only a copy with no music, still refuses this file.
Path(str(MEDIA) + '.music.json').write_text(json.dumps({'video_sha256': SHA, 'source': 'lyria'}))
SECOND_SHA = rest.file_hash(SECOND)
REAL_VIDEO_CLEARED = rest.video_cleared
rest.video_cleared = lambda path, platform: None  # the gate's own replays live in film_room_test.py


def manifest(platform='facebook', kind='video', placement='feed', repo='TexasAIDispatch'):
    alaska = repo.startswith('alaska')
    return {'repository': 'Talonsturgill/' + repo, 'edition_id': '2026-11-10',
            'user': 'alaska_ai' if alaska else 'default', 'platform': platform,
            'placement': placement, 'segment_index': 0, 'media_type': kind,
            'media': [{'path': str(MEDIA), 'sha256': SHA}],
            'title': 'Released daily edition',
            'options': {'facebook_page_id': '2003130316607965' if alaska else '113073681274871'} if platform == 'facebook' else {}}


class VideoGateWiringTests(unittest.TestCase):
    def test_every_automated_video_passes_the_gate(self):
        seen = []
        rest.video_cleared = lambda path, platform: seen.append(platform)
        try:
            rest.build(manifest('instagram', 'video'))
        finally:
            rest.video_cleared = lambda path, platform: None
        self.assertEqual(seen, ['instagram'])

    def test_a_cut_nobody_watched_is_refused(self):
        with tempfile.TemporaryDirectory() as d:
            fake = Path(d) / 'cut.mp4'
            fake.write_bytes(b'not a video')
            with self.assertRaisesRegex(ValueError, 'video gate refused'):
                REAL_VIDEO_CLEARED(fake, 'instagram')

    def reread(self, heard):
        """One pass of the transcriber loses a passage; the windows hear `heard`."""
        import lean
        import video_gate
        asked = []

        def check(path, kind='main', manifest=None, plan_check=None, transcript=None):
            asked.append(transcript)
            ok = transcript == 'every word'
            return {'ok': ok, 'facts': {}, 'sha256': 'x', 'problems': [] if ok else
                    [('voice_reads_script', "the mix transcribes to 81% of the script's words")]}
        with tempfile.TemporaryDirectory() as d, \
                patch.object(video_gate, 'check', check), \
                patch.object(lean, 'transcribe_windows', lambda vg, video: heard):
            fake = Path(d) / 'reel.mp4'
            fake.write_bytes(b'x')
            try:
                REAL_VIDEO_CLEARED(fake, 'instagram')
            finally:
                self.asked = asked

    def test_a_passage_one_pass_dropped_is_read_again_in_windows(self):
        # January 1st, 2027: ten destinations BLOCKED at 81% on a film that says every word.
        self.reread('every word')
        self.assertEqual(self.asked, [None, 'every word'])

    def test_speech_that_is_missing_still_refuses(self):
        for heard in ('half the words', ''):
            with self.assertRaisesRegex(ValueError, 'voice_reads_script'):
                self.reread(heard)


class FacebookMusicTests(unittest.TestCase):
    def test_x_is_never_read_live(self):
        # Dec 7th, 2026: live X reads spent the shared daily X budget and X posts failed.
        def send(path, *a, **k): raise AssertionError('no X read may reach Upload-Post')
        for route, query in (('media', {'user': 'alaska_ai', 'platform': 'x'}),
                             ('media', {'user': 'default', 'platform': 'X'})):
            with self.assertRaisesRegex(ValueError, 'X is never read live'):
                rest.read(route, query, send)

    # Owner, December 6th, 2026: Facebook takes the Facebook copy, with the music its sidecar names.
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)

    def video(self, name, source=None, sha=None):
        path = Path(self.dir.name) / name
        path.write_bytes(name.encode())
        digest = rest.file_hash(path)
        if source:
            Path(str(path) + '.music.json').write_text(json.dumps({'video_sha256': sha or digest, 'source': source}))
        return {'path': str(path), 'sha256': digest}

    def facebook(self, item, title='Released daily edition', placement='feed', **options):
        m = manifest('facebook', 'video', placement)
        m['media'], m['title'] = [item], title
        if placement == 'story':
            m['segment_index'] = 1
        m['options'].update(options)
        return m

    def test_a_video_without_its_sidecar_is_refused(self):
        for placement in ('feed', 'story'):
            with self.assertRaisesRegex(ValueError, 'Facebook copy'):
                rest.build(self.facebook(self.video('master.mp4'), placement=placement))

    def test_the_facebook_copy_goes_with_its_music(self):
        # Owner, December 6th, 2026: Facebook gets music again, the rotation track or a Lyria beat.
        for source in ('library', 'lyria', 'none'):
            rest.build(self.facebook(self.video(source + '.mp4', source)))

    def test_an_unknown_or_changed_sidecar_is_refused(self):
        for source in ('kevin_macleod', 'cc-by-4.0'):
            with self.assertRaisesRegex(ValueError, 'library track, a Lyria beat or no music'):
                rest.build(self.facebook(self.video(source + '.mp4', source)))
        with self.assertRaisesRegex(ValueError, 'does not match'):
            rest.build(self.facebook(self.video('stale.mp4', 'lyria', sha='0' * 64)))

    def test_a_library_credit_goes_only_with_a_library_track(self):
        credit = 'Music "Immersed" by Kevin MacLeod, incompetech.com'
        rest.build(self.facebook(self.video('lib.mp4', 'library'), title=credit))
        item = self.video('fb.mp4', 'lyria')
        for title in (credit, 'Score from incompetech'):
            with self.assertRaisesRegex(ValueError, 'credits no library track'):
                rest.build(self.facebook(item, title=title))
        with self.assertRaisesRegex(ValueError, 'credits no library track'):
            rest.build(self.facebook(item, description='Music by Kevin  MacLeod'))
        with self.assertRaisesRegex(ValueError, 'credits no library track'):
            rest.build(self.facebook(self.video('quiet.mp4', 'none'), title=credit))

    def test_other_platforms_keep_the_master_and_its_credit(self):
        item = self.video('master.mp4')
        for platform in ('instagram', 'tiktok'):
            m = manifest(platform, 'video')
            m['media'], m['title'] = [item], 'Music "Immersed" by Kevin MacLeod (incompetech.com)'
            rest.build(m)


class MemoryState:
    def __init__(self):
        self.entries = {}
        self.results = {}

    def claim(self, identity, fingerprint):
        key = rest.digest(identity)
        if key in self.entries:
            raise ValueError('existing durable intent')
        claim = {'key': key, 'owner': 'unique-owner', 'fingerprint': fingerprint}
        self.entries[key] = claim
        return claim

    def save_result(self, claim, receipt):
        self.results[claim['key']] = receipt


# A Monday, so the Tuesday and Thursday BILLS ask never changes another test's caption.
_BILLS_DAY = patch.object(rest, 'central_today', return_value=date(2026, 12, 7))


# Placeholder bytes stand in for films here, so the sound and motion check is given a passing
# verdict for them; SoundMotionGateTests puts the real decision back and drives it.
PASSING = {'passed': True, 'problems': [], 'work_orders': []}
REAL_VERDICT = rest.sound_motion_verdict
_SOUND_MOTION = patch.object(rest, 'sound_motion_verdict', return_value=PASSING)


def setUpModule():
    _BILLS_DAY.start()
    _SOUND_MOTION.start()


def tearDownModule():
    _BILLS_DAY.stop()
    _SOUND_MOTION.stop()


class SoundMotionGateTests(unittest.TestCase):
    """Owner, December 9th, 2026: no Texas video posts without passing the sound and motion check."""
    FAILING = {'passed': False, 'problems': ['motion: this is a slideshow'],
               'work_orders': ['motion: rebuild the film with rigged, acting characters']}

    def test_a_failing_video_is_refused_with_its_work_orders(self):
        with patch.object(rest, 'sound_motion_verdict', return_value=self.FAILING):
            with self.assertRaisesRegex(ValueError, 'sound and motion check failed.*slideshow.*Remake it.*rigged'):
                rest.build(manifest())

    def test_a_passing_video_goes_on(self):
        with patch.object(rest, 'sound_motion_verdict', return_value=PASSING) as verdict:
            rest.build(manifest())
        verdict.assert_called_once_with(str(MEDIA))

    def test_an_unreadable_video_is_never_posted(self):
        with patch.object(rest, 'sound_motion_verdict', REAL_VERDICT), \
                patch.object(rest.sound_motion_check, 'cached', side_effect=RuntimeError('video decode failed')):
            with self.assertRaisesRegex(ValueError, 'could not read the video'):
                rest.build(manifest())
        # And placeholder bytes that are no film at all are refused by the real check.
        with patch.object(rest, 'sound_motion_verdict', REAL_VERDICT):
            with self.assertRaisesRegex(ValueError, 'sound and motion'):
                rest.build(manifest())

    def test_every_platform_and_placement_is_checked(self):
        for platform, placement in (('instagram', 'story'), ('tiktok', 'feed'), ('youtube', 'feed'), ('linkedin', 'feed')):
            m = manifest(platform, placement=placement)
            if platform == 'youtube':
                m['options'] = {'youtube_description': 'Released daily edition'}
            with patch.object(rest, 'sound_motion_verdict', return_value=self.FAILING):
                with self.assertRaisesRegex(ValueError, 'sound and motion', msg=platform):
                    rest.build(m)

    def test_the_owners_own_post_carries_the_verdict_as_a_note(self):
        m = dict(manifest(), edition_id='operator-2026-12-09-film', operator_request='post this film now')
        notes = []
        with patch.object(rest, 'sound_motion_verdict', return_value=self.FAILING):
            rest.build(m, notes)
        self.assertTrue(any('sound and motion check failed' in n for n in notes))

    def test_alaska_videos_are_not_this_check(self):
        with patch.object(rest, 'sound_motion_verdict', side_effect=AssertionError('not a Texas video')):
            try:
                rest.build(manifest(repo='alaska-ai-weekly'))
            except ValueError as error:
                self.assertNotIn('sound and motion', str(error))


class RestTests(unittest.TestCase):
    def setUp(self):
        self.remote = MemoryState()
        mock = patch.object(rest, 'GitState', return_value=self.remote)
        mock.start()
        self.addCleanup(mock.stop)

    def test_bills_ask_on_film_instagram_tuesday_and_thursday_only(self):
        m = manifest('instagram', 'video')
        self.assertNotIn('BILLS', rest.build(m)[1]['title'])
        for day in (date(2026, 12, 8), date(2026, 12, 10)):
            with patch.object(rest, 'central_today', return_value=day):
                fields = rest.build(manifest('instagram', 'video'))[1]
                self.assertIn('\n\nComment BILLS', fields['title'])
                self.assertIn('January 12', fields['title'])
                self.assertEqual(fields['title'].count('BILLS'), 1)
        with patch.object(rest, 'central_today', return_value=date(2027, 1, 14)):
            self.assertTrue(rest.build(manifest('instagram', 'video'))[1]['title']
                            .endswith('daily Texas AI email, bills included.'))

    def test_bills_ask_follows_the_caption_into_description(self):
        with patch.object(rest, 'central_today', return_value=date(2026, 12, 8)):
            m = manifest('instagram', 'video')
            m['options'] = dict(m.get('options') or {}, description='Body of the caption.')
            fields = rest.build(m)[1]
            self.assertNotIn('BILLS', fields['title'])
            self.assertIn('\n\nComment BILLS', fields['description'])

    def test_bills_ask_never_on_other_platforms_stories_or_alaska(self):
        with patch.object(rest, 'central_today', return_value=date(2026, 12, 8)):
            for m in (manifest('facebook', 'video'), manifest('tiktok', 'video'),
                      manifest('instagram', 'video', placement='story')):
                fields = rest.build(m)[1]
                self.assertNotIn('BILLS', fields.get('title', '') + fields.get('description', ''))
            self.assertEqual(rest.with_bills_ask('Talonsturgill/alaska-ai-weekly', 'instagram',
                                                 'feed', 'Caption'), 'Caption')


    # LinkedIn organization tags (owner, November 30th, 2026).
    HM = {'name': 'Houston Methodist', 'urn': 'urn:li:organization:4529'}
    UT = {'name': 'The University of Texas at Austin', 'urn': 'urn:li:organization:3065'}

    def tagged_manifest(kind='document', repo='TexasAIDocket', **options):
        m = manifest('linkedin', kind, repo=repo)
        m['options'].update(options)
        m['mentions'] = [dict(RestTests.HM)]
        return m

    def test_tag_goes_on_exact_name_in_commentary(self):
        m = RestTests.tagged_manifest(description='Houston Methodist now reads scans with AI. Houston Methodist said so.')
        fields = rest.build(m)[1]
        self.assertEqual(fields['description'],
                         '@[Houston Methodist](urn:li:organization:4529) now reads scans with AI. Houston Methodist said so.')
        self.assertNotIn('@[', fields['title'])

    def test_tag_skipped_when_name_is_not_written_exactly(self):
        for text in ('houston methodist reads scans.', 'Houston Methodists read scans.', 'No name here.'):
            m = RestTests.tagged_manifest(description=text)
            self.assertEqual(rest.build(m)[1]['description'], text)

    def test_video_commentary_moves_title_into_linkedin_description(self):
        m = RestTests.tagged_manifest('video', 'TexasAIDispatch')
        m['title'] = 'Houston Methodist tests an AI nurse line.'
        fields = rest.build(m)[1]
        self.assertEqual(fields['linkedin_description'],
                         '@[Houston Methodist](urn:li:organization:4529) tests an AI nurse line.')
        self.assertEqual(fields['title'], 'Houston Methodist tests an AI nurse line.')

    def test_no_tag_inside_another_tag(self):
        m = RestTests.tagged_manifest(description='The University of Texas at Austin and Houston Methodist.')
        m['mentions'] = [dict(RestTests.UT), {'name': 'Texas', 'urn': 'urn:li:organization:1'}, dict(RestTests.HM)]
        self.assertEqual(rest.build(m)[1]['description'],
                         '@[The University of Texas at Austin](urn:li:organization:3065) and '
                         '@[Houston Methodist](urn:li:organization:4529).')

    def test_tags_only_on_linkedin_and_raw_tokens_become_names(self):
        m = manifest('facebook')
        m['mentions'] = [dict(RestTests.HM)]
        with self.assertRaises(ValueError): rest.build(m)
        m = manifest('facebook')
        m['title'] = '@[Houston Methodist](urn:li:organization:4529) reads scans.'
        self.assertEqual(rest.build(m)[1]['title'], 'Houston Methodist reads scans.')
        m = manifest('linkedin', 'document', repo='TexasAIDocket')
        m['options']['description'] = 'Ask @[Somebody](urn:li:organization:99) today.'
        self.assertEqual(rest.build(m)[1]['description'], 'Ask Somebody today.')

    def test_bad_tags_refused(self):
        for bad in ([{'name': 'Houston Methodist', 'urn': 'urn:li:person:abc'}],
                    [{'name': '', 'urn': 'urn:li:organization:4529'}],
                    [{'name': 'A](urn:li:organization:1) [B', 'urn': 'urn:li:organization:4529'}],
                    [dict(RestTests.HM), dict(RestTests.HM)],
                    [{'name': 'Texas AI Docket', 'urn': 'urn:li:organization:78748279'}],
                    [{'name': 'N' + str(i), 'urn': 'urn:li:organization:' + str(i)} for i in range(1, 7)]):
            m = RestTests.tagged_manifest(description='Houston Methodist reads scans.')
            m['mentions'] = bad
            with self.assertRaises(ValueError): rest.build(m)

    def test_org_lookup_is_texas_only_and_well_formed(self):
        code, response = rest.read('linkedin-org', {'user': 'default', 'url': 'https://www.linkedin.com/company/houston-methodist/'},
                                   send=lambda path: (200, {'success': True, 'name': 'Houston Methodist'}))
        self.assertEqual(response['name'], 'Houston Methodist')
        for query in ({'user': 'alaska_ai', 'url': 'houston-methodist'},
                      {'user': 'default', 'url': 'https://www.linkedin.com/in/someone'},
                      {'user': 'default', 'url': 'https://evil.example/company/x'},
                      {'user': 'default'}):
            with self.assertRaises(ValueError):
                rest.read('linkedin-org', query, send=lambda *a: self.fail('network'))

    def test_upload_keeps_only_tags_upload_post_confirms(self):
        answers = {'urn:li:organization:4529': (200, {'success': True, 'urn': 'urn:li:organization:4529', 'name': 'Houston Methodist'}),
                   'urn:li:organization:3065': (200, {'success': True, 'urn': 'urn:li:organization:3065', 'name': 'UT Austin'})}

        def send(path, *rest_args):
            self.assertFalse(rest_args, 'dry run must not post')
            self.assertIn('/uploadposts/linkedin/resolve-organization?', path)
            for urn, answer in answers.items():
                if urn.replace(':', '%3A') in path:
                    return answer
            raise RuntimeError('transport failed')

        m = RestTests.tagged_manifest(description='The University of Texas at Austin and Houston Methodist and Port Houston.')
        m['mentions'] = [dict(RestTests.UT), dict(RestTests.HM), {'name': 'Port Houston', 'urn': 'urn:li:organization:77'}]
        with tempfile.TemporaryDirectory() as d:
            result = rest.upload(m, d, True, send=send)
        self.assertEqual(result['fields']['description'],
                         'The University of Texas at Austin and @[Houston Methodist](urn:li:organization:4529) and Port Houston.')
        self.assertEqual(result['untagged'], ['The University of Texas at Austin', 'Port Houston'])

    def test_alaska_never_gets_tags(self):
        m = manifest('linkedin', 'video', repo='alaska-ai-weekly')
        m['user'] = 'alaska_ai'
        m['options']['target_linkedin_page_id'] = '117084989'
        rest.build(m)
        m['mentions'] = [dict(RestTests.HM)]
        with self.assertRaises(ValueError): rest.build(m)

    def test_facebook_full_video_is_explicit(self):
        path, fields, _, _ = rest.build(manifest())
        self.assertEqual(path, '/upload')
        self.assertEqual(fields['facebook_media_type'], 'VIDEO')
        self.assertEqual(fields['video_state'], 'PUBLISHED')
        self.assertEqual(fields['platform[]'], 'facebook')

    def test_reels_cannot_override_facebook_feed(self):
        m = manifest(); m['options']['facebook_media_type'] = 'REELS'
        with self.assertRaises(ValueError): rest.build(m)

    def test_facebook_needs_verified_page(self):
        m = manifest(); m['options'] = {}
        with self.assertRaises(ValueError): rest.build(m)

    def test_all_brand_bindings(self):
        for repo, (user, org, kind) in rest.BRANDS.items():
            m = manifest('linkedin', 'video' if kind == 'video' else 'document', repo=repo.split('/')[1])
            _, fields, _, _ = rest.build(m)
            self.assertEqual(fields['user'], user)
            self.assertEqual(fields['target_linkedin_page_id'], 'urn:li:organization:' + org)
            self.assertEqual(fields['visibility'], 'PUBLIC')
            m['user'] = 'other'
            with self.assertRaises(ValueError): rest.build(m)

    def test_bound_linkedin_numeric_and_urn_normalize(self):
        for selector in ('78748279', 'urn:li:organization:78748279'):
            for repo, kind in [('TexasAIDispatch', 'video'), ('TexasAIDocket', 'document')]:
                m = manifest('linkedin', kind, repo=repo)
                m['options']['target_linkedin_page_id'] = selector
                self.assertEqual(rest.build(m)[1]['target_linkedin_page_id'], 'urn:li:organization:78748279')
        m['options']['target_linkedin_page_id'] = 'urn:li:organization:117084989'
        with self.assertRaises(ValueError): rest.build(m)

    def test_read_only_pins_and_email_redaction(self):
        for route in ('linkedin-pin', 'facebook-pin'):
            code, response = rest.read(route, {'profile_username': 'default'},
                                      send=lambda path: (200, {'user_email': 'private', 'selected_page_id': 'bound'}))
            self.assertEqual(response, {'selected_page_id': 'bound'})
            with self.assertRaises(ValueError): rest.read(route, {'profile_username': 'other'})
        response = {'history': [{'user_email': 'private', 'post_caption': 'copy', 'request_id': 'r1'}]}
        self.assertEqual(rest.redact(response)['history'][0], {'post_caption': 'copy', 'request_id': 'r1'})
        self.assertIn('user_email', response['history'][0])

    def test_unexpected_credentials_and_signed_urls_redacted(self):
        data = {'request_id': 'r1', 'job_id': 'j1', 'privacy_level': 'PUBLIC_TO_EVERYONE',
                'result': {'access_token': 'secret', 'Authorization': 'secret',
                           'refresh_token': 'secret', 'api_key': 'secret',
                           'url': 'https://storage.example/file?X-Amz-Signature=secret'},
                'post_url': 'https://facebook.com/story.php?story_fbid=123&id=456'}
        clean = rest.redact(data)
        self.assertNotIn('secret', json.dumps(clean))
        self.assertEqual(clean['post_url'], data['post_url'])
        self.assertEqual(clean['request_id'], 'r1')
        self.assertEqual(clean['privacy_level'], 'PUBLIC_TO_EVERYONE')

    def test_wrong_organization_refused(self):
        m = manifest('linkedin'); m['options']['target_linkedin_page_id'] = '117084989'
        with self.assertRaises(ValueError): rest.build(m)

    def test_unknown_platform_and_batch_refused(self):
        for platform in ('threads', ['facebook', 'linkedin']):
            m = manifest(); m['platform'] = platform
            with self.assertRaises((ValueError, TypeError)): rest.build(m)

    def test_stories_have_explicit_placement(self):
        for platform, key in [('facebook', 'facebook_media_type'), ('instagram', 'media_type')]:
            m = manifest(platform, placement='story')
            self.assertEqual(rest.build(m)[1][key], 'STORIES')
            m['media'] *= 2
            with self.assertRaises(ValueError): rest.build(m)

    def test_no_story_on_linkedin(self):
        with self.assertRaises(ValueError): rest.build(manifest('linkedin', placement='story'))

    def test_instagram_photo_carousel_enum_and_order(self):
        m = manifest('instagram', 'photos', repo='TexasAIDocket')
        m['media'].append({'path': str(SECOND), 'sha256': SECOND_SHA})
        path, fields, media, _ = rest.build(m)
        self.assertEqual(path, '/upload_photos')
        self.assertEqual(fields['media_type'], 'IMAGE')
        self.assertEqual(media[1]['sha256'], SECOND_SHA)
        m['options']['media_type'] = 'CAROUSEL'
        with self.assertRaises(ValueError): rest.build(m)

    def test_youtube_photos_refused(self):
        with self.assertRaises(ValueError): rest.build(manifest('youtube', 'photos', repo='TexasAIDocket'))

    def test_document_has_only_document_schema(self):
        m = manifest('linkedin', 'document', repo='TexasAIDocket')
        path, fields, _, _ = rest.build(m)
        self.assertEqual(path, '/upload_document')
        self.assertNotIn('async_upload', fields)
        m['options']['media_type'] = 'IMAGE'
        with self.assertRaises(ValueError): rest.build(m)

    def test_tiktok_public_not_draft(self):
        m = manifest('tiktok')
        fields = rest.build(m)[1]
        self.assertEqual(fields['post_mode'], 'DIRECT_POST')
        self.assertEqual(fields['privacy_level'], 'PUBLIC_TO_EVERYONE')
        m['options']['post_mode'] = 'MEDIA_UPLOAD'
        with self.assertRaises(ValueError): rest.build(m)

    def test_youtube_separate_description(self):
        m = manifest('youtube')
        with self.assertRaises(ValueError): rest.build(m)
        m['options']['youtube_description'] = 'Read more at https://texasaidocket.com/'
        self.assertEqual(rest.build(m)[1]['privacyStatus'], 'public')

    def test_outbound_copy_is_url_free_for_every_social_placement(self):
        cases = [('TexasAIDispatch', 'video', p, 'feed')
                 for p in ('facebook', 'linkedin', 'instagram', 'tiktok', 'youtube')]
        cases += [('TexasAIDocket', 'photos', p, 'feed')
                  for p in ('facebook', 'instagram', 'tiktok')]
        cases += [('TexasAIDocket', 'document', 'linkedin', 'feed')]
        cases += [(repo, kind, p, 'story')
                  for repo, kind in (('TexasAIDispatch', 'video'), ('TexasAIDocket', 'photos'))
                  for p in ('facebook', 'instagram')]
        for repo, kind, platform, placement in cases:
            with self.subTest(repo=repo, kind=kind, platform=platform, placement=placement):
                m = manifest(platform, kind, placement, repo)
                m['title'] = 'What changed? texasaidocket.com/news'
                comment = 'The record is at https://texasaidocket.com/'
                m['options'].update(description='Read [the public record](https://example.gov/a).',
                                    first_comment=comment)
                overrides = {'youtube_title', 'youtube_description'} if platform == 'youtube' else {
                    platform + '_description'
                }
                overrides &= rest.OPTIONS[kind]
                for key in overrides:
                    m['options'][key] = 'What happens next? bit.ly/case'
                with tempfile.TemporaryDirectory() as d:
                    fake_curl = subprocess.CompletedProcess([], 0, stdout='{"request_id":"r1"}\n200')
                    with patch.object(rest.subprocess, 'run', return_value=fake_curl) as run:
                        result = rest.upload(m, d, state_store=MemoryState())
                    self.assertEqual(result['state'], 'SCHEDULED')
                    args = run.call_args.args[0]
                    fields = dict(args[i + 1].split('=', 1) for i, arg in enumerate(args) if arg == '--form-string')
                    self.assertEqual(fields['title'], 'What changed?')
                    self.assertEqual(fields['description'], 'Read the public record.')
                    self.assertTrue(any(arg.startswith(rest.ENDPOINTS[kind][1] + '=@') for arg in args))
                    for key in overrides:
                        self.assertEqual(fields[key], 'What happens next?')
                    if placement == 'story':
                        self.assertNotIn('first_comment', fields)
                    else:
                        self.assertEqual(fields['first_comment'], comment)

    def test_comment_is_optional_and_never_promoted(self):
        m = manifest('tiktok')
        m['options'].update(description='Watch the hearing. www.example.gov',
                            first_comment='https://texasaidocket.com/', disable_comment=True)
        _, fields, _, _ = rest.build(m)
        self.assertEqual(fields['description'], 'Watch the hearing.')
        self.assertNotIn('first_comment', fields)
        doc = manifest('linkedin', 'document', repo='TexasAIDocket')
        doc['options'] = {'description': 'What comes next?'}
        self.assertNotIn('first_comment', rest.build(doc)[1])

    def test_follow_for_daily_line_is_stripped(self):
        # Owner, December 3rd, 2026: no "Follow for a new Texas AI story every day" line, anywhere.
        body = 'Lubbock voted 6 to 1.\n\nWhat comes next?\n\n#Lubbock'
        for line in ('Follow for a new Texas AI story every day.', 'Follow us for daily Texas AI news',
                     'A new Texas AI story every day.', 'FOLLOW for a new story every day'):
            m = manifest('tiktok')
            m['title'] = body + '\n\n' + line
            m['options'].update(description=body + '\n\n' + line, first_comment=line + '\nMore context.')
            _, fields, _, _ = rest.build(m)
            self.assertEqual(fields['title'], body)
            self.assertEqual(fields['description'], body)
            self.assertEqual(fields['first_comment'], 'More context.')
        story = 'Follow the money. The district meets daily through the hearing and votes in January.'
        self.assertEqual(rest.follow_line_free(story), story)
        m = manifest()
        m['title'] = 'Follow for a new Texas AI story every day.'
        with self.assertRaisesRegex(ValueError, 'title/caption'):
            rest.build(m)
        a = manifest(repo='alaska-ai-weekly')
        a['title'] = 'Released edition.\n\nFollow for a new Alaska AI story every day.'
        self.assertEqual(rest.build(a)[1]['title'], a['title'])

    def test_plain_public_copy_is_unchanged(self):
        copy = 'The U.S. share rose by 0.5 percent.\n\nWhat comes next?'
        self.assertEqual(rest.url_free_copy(copy), copy)
        self.assertEqual(rest.url_free_copy('Watch now. ftp://example.org/files'), 'Watch now.')
        m = manifest()
        m['title'] = 'https://example.com'
        with self.assertRaisesRegex(ValueError, 'besides a URL'):
            rest.build(m)

    def test_unknown_options_and_headers_refused(self):
        for option in ('Authorization', 'api_key', 'scheduled_date', 'add_to_queue', 'platformOptions'):
            m = manifest(); m['options'][option] = 'bad'
            with self.assertRaises(ValueError): rest.build(m)

    def test_local_hash_verified_before_send(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / 'a.mp4'; path.write_bytes(b'video')
            m = manifest('instagram'); m['media'] = [{'path': str(path), 'sha256': hashlib.sha256(b'video').hexdigest()}]
            rest.build(m)
            path.write_bytes(b'changed')
            with self.assertRaises(ValueError): rest.build(m)

    def test_signed_or_credential_media_url_refused(self):
        for url in ('http://example.com/a', 'https://a:b@example.com/a', 'https://example.com/a?sig=secret', 'https://api.upload-post.com/a'):
            m = manifest(); m['media'][0]['url'] = url
            with self.assertRaises(ValueError): rest.build(m)

    def test_dry_run_does_not_write_or_send(self):
        with tempfile.TemporaryDirectory() as d:
            result = rest.upload(manifest(), d, True, send=lambda *a: self.fail('network'))
            self.assertEqual(result['state'], 'DRY_RUN')
            self.assertEqual(list(Path(d).iterdir()), [])

    def test_intent_durable_before_send_and_accepted_not_published(self):
        with tempfile.TemporaryDirectory() as d:
            def send(*args):
                self.assertEqual(json.loads(next(Path(d).glob('*.json')).read_text())['state'], 'UNKNOWN')
                return 200, {'request_id': 'r1', 'success': True}
            result = rest.upload(manifest(), d, send=send)
            self.assertEqual(result['state'], 'SCHEDULED')
            self.assertEqual(result['request_id'], 'r1')
            saved = json.loads(Path(result['receipt']).read_text())
            self.assertEqual(saved, result)

    def test_changed_copy_and_media_cannot_repeat_logical_delivery(self):
        with tempfile.TemporaryDirectory() as d:
            rest.upload(manifest(), d, send=lambda *a: (200, {'request_id': 'r1'}))
            m = manifest(); m['title'] = 'Changed'; m['media'][0] = {'path': str(SECOND), 'sha256': SECOND_SHA}
            with self.assertRaises(ValueError): rest.upload(m, d, send=lambda *a: self.fail('duplicate send'))

    def test_timeout_is_unknown_and_cannot_repeat(self):
        with tempfile.TemporaryDirectory() as d:
            def send(*a): raise subprocess.TimeoutExpired('curl', 190)
            self.assertEqual(rest.upload(manifest(), d, send=send)['state'], 'UNKNOWN')
            with self.assertRaises(ValueError): rest.upload(manifest(), d, send=send)

    def test_500_is_unknown_not_failed(self):
        with tempfile.TemporaryDirectory() as d:
            result = rest.upload(manifest(), d, send=lambda *a: (500, {'error': 'server'}))
            self.assertEqual(result['state'], 'UNKNOWN')
            self.assertEqual(result['response']['error'], 'server')

    def test_empty_crash_receipt_blocks_retry(self):
        with tempfile.TemporaryDirectory() as d:
            preview = rest.upload(manifest(), d, True)
            Path(preview['receipt']).touch()
            with self.assertRaises(ValueError): rest.upload(manifest(), d, send=lambda *a: self.fail('send'))

    def test_segment_receipts_are_distinct(self):
        with tempfile.TemporaryDirectory() as d:
            m = manifest(placement='story')
            first = rest.upload(m, d, True)
            m['segment_index'] = 1
            self.assertNotEqual(first['receipt'], rest.upload(m, d, True)['receipt'])

    def test_read_routes_use_exact_query_contract(self):
        cases = [('tiktok-settings', {'profile': 'default'}),
                 ('media', {'user': 'default', 'platform': 'linkedin', 'page_urn': '78748279'}),
                 ('history', {'page': '2', 'limit': '100'}), ('status', {'request_id': 'r1'})]
        for route, query in cases:
            rest.read(route, query, send=lambda path: (200, {'path': path}))
        for route, query in [('tiktok-settings', {'user': 'default'}), ('media', {'user': 'default', 'platform': 'linkedin'}), ('status', {}), ('history', {'limit': '1'})]:
            with self.assertRaises(ValueError): rest.read(route, query, send=lambda *a: self.fail('network'))

    def test_remote_claim_exists_before_post(self):
        with tempfile.TemporaryDirectory() as d:
            def send(*args):
                self.assertEqual(len(self.remote.entries), 1)
                return 200, {'request_id': 'r1'}
            result = rest.upload(manifest(), d, send=send)
            self.assertTrue(result['remote_receipt_saved'])
            self.assertEqual(next(iter(self.remote.results.values()))['request_id'], 'r1')

    def test_remote_claim_failure_never_posts(self):
        with tempfile.TemporaryDirectory() as d:
            with patch.object(self.remote, 'claim', side_effect=RuntimeError('uncertain push')):
                with self.assertRaises(RuntimeError):
                    rest.upload(manifest(), d, send=lambda *a: self.fail('POST after failed claim'))
            self.assertEqual(list(Path(d).glob('*.json')), [])

    def test_fresh_container_existing_remote_claim_blocks(self):
        with tempfile.TemporaryDirectory() as first, tempfile.TemporaryDirectory() as second:
            rest.upload(manifest(), first, send=lambda *a: (200, {'request_id': 'r1'}))
            with self.assertRaises(ValueError):
                rest.upload(manifest(), second, send=lambda *a: self.fail('duplicate POST'))

    def test_remote_receipt_failure_keeps_local_id_without_post_retry(self):
        calls = []
        with tempfile.TemporaryDirectory() as d:
            def send(*args):
                calls.append(args)
                return 200, {'request_id': 'r1', 'user_email': 'private'}
            with patch.object(self.remote, 'save_result', side_effect=RuntimeError('uncertain push')):
                result = rest.upload(manifest(), d, send=send)
            self.assertEqual(len(calls), 1)
            self.assertFalse(result['remote_receipt_saved'])
            self.assertEqual(result['request_id'], 'r1')
            self.assertEqual(json.loads(Path(result['receipt']).read_text())['request_id'], 'r1')

    def test_request_id_is_local_before_remote_receipt_write(self):
        with tempfile.TemporaryDirectory() as d:
            def save(claim, compact):
                local = json.loads(next(Path(d).glob('*.json')).read_text())
                self.assertEqual(local['request_id'], 'r1')
                self.assertFalse(local['remote_receipt_saved'])
                raise RuntimeError('interrupted metadata write')
            with patch.object(self.remote, 'save_result', side_effect=save):
                result = rest.upload(manifest(), d, send=lambda *a: (200, {'request_id': 'r1'}))
            self.assertEqual(result['request_id'], 'r1')

    def test_remote_receipt_contains_no_caption_paths_or_raw_errors(self):
        info = {'state': 'ACCEPTED', 'http_status': 200, 'request_id': 'r1',
                'receipt': '/private/local.json', 'response': {'caption': 'PRIVATE COPY',
                'error': 'PRIVATE ERROR', 'user_email': 'PRIVATE EMAIL', 'results': {
                'facebook': {'platform_post_id': '123_456', 'post_url': 'https://facebook.com/123_456'}}}}
        result = rest.compact_receipt(info)
        self.assertEqual(result, {'state': 'ACCEPTED', 'http_status': 200, 'request_id': 'r1',
                                 'platform_post_id': '123_456', 'post_url': 'https://facebook.com/123_456'})
        self.assertNotIn('PRIVATE', json.dumps(result))

    def test_transport_no_auth_no_redirect_no_retry_and_literal_caption(self):
        completed = subprocess.CompletedProcess([], 0, '{"request_id":"r1"}\n200', '')
        with patch.object(rest.subprocess, 'run', return_value=completed) as run:
            rest.transport('/upload', {'title': '@not-a-file', 'platform[]': 'facebook'},
                           [{'path': str(MEDIA), 'sha256': SHA}], 'video')
        args = run.call_args.args[0]
        self.assertEqual(args[:2], ['curl', '--disable'])
        self.assertNotIn('--location', args)
        self.assertEqual(args[args.index('--retry') + 1], '0')
        self.assertEqual([args[i + 1] for i, v in enumerate(args) if v == '--header'], ['Accept: application/json'])
        self.assertIn('title=@not-a-file', args)
        self.assertEqual(args[-1], rest.BASE + '/upload')

    def test_transport_nonjson_is_uncertain(self):
        completed = subprocess.CompletedProcess([], 0, '<html>error</html>\n502', '')
        with patch.object(rest.subprocess, 'run', return_value=completed):
            with self.assertRaises(RuntimeError): rest.transport('/uploadposts/users')


class XProbeTests(unittest.TestCase):
    def test_missing_ffprobe_refuses_cleanly(self):
        with patch.object(rest.subprocess, 'run', side_effect=FileNotFoundError('ffprobe')):
            with self.assertRaises(ValueError): rest.x_video_seconds('clip.mp4')


class XTests(unittest.TestCase):
    """X (Twitter) posts, added 2026-11-30. Offline; the video probe is stubbed."""

    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.slides = []
        for n in range(9):
            path = Path(self.dir.name) / ('slide-%02d.jpg' % (n + 1))
            path.write_bytes(b'slide %d' % n)
            self.slides.append({'path': str(path), 'sha256': rest.file_hash(path)})
        film = Path(self.dir.name) / 'film.mp4'
        film.write_bytes(b'film')
        self.film = [{'path': str(film), 'sha256': rest.file_hash(film)}]
        probe = patch.object(rest, 'x_video_seconds', return_value=58.0)
        self.probe = probe.start()
        self.addCleanup(probe.stop)

    def routes(self):
        for repo, (user, _, routine) in rest.BRANDS.items():
            yield repo, user, routine

    def x_manifest(self, repo, user, routine, title='Texas just put AI on the grid desk.', **options):
        kind = 'video' if routine == 'video' else 'photos'
        media = self.film if kind == 'video' else self.slides[:4]
        return {'repository': repo, 'edition_id': '2026-11-30', 'user': user, 'platform': 'x',
                'placement': 'feed', 'segment_index': 0, 'media_type': kind, 'media': media,
                'title': title, 'options': dict(options)}

    def test_x_post_builds_for_every_route(self):
        for repo, user, routine in self.routes():
            path, fields, _, identity = rest.build(self.x_manifest(repo, user, routine))
            self.assertEqual(fields['platform[]'], 'x')
            self.assertEqual(fields['user'], user)
            self.assertEqual(identity['platform'], 'x')
            self.assertNotIn('first_comment', fields)
            self.assertEqual(path, '/upload' if routine == 'video' else '/upload_photos')

    def test_x_never_sends_a_first_comment(self):
        for repo, user, routine in self.routes():
            m = self.x_manifest(repo, user, routine, first_comment='More on the record.')
            _, fields, _, _ = rest.build(m)
            self.assertNotIn('first_comment', fields)

    def test_x_copy_rules(self):
        bad = ['x' * 281,
               'Read it at texasaidocket.com today',
               'Read it at https://example.org now',
               'A big day — for Texas',
               'Three things; all new',
               'The verdict: yes',
               'A new pattern in Austin',
               "It's not a pilot, it's a rollout",
               'Grid news #AI #Texas']
        for repo, user, routine in self.routes():
            for title in bad:
                with self.assertRaises(ValueError, msg=title):
                    rest.build(self.x_manifest(repo, user, routine, title=title))

    def test_x_weight_counts_wide_characters_double(self):
        self.assertEqual(rest.x_weight('abc'), 3)
        self.assertEqual(rest.x_weight('\U0001F916'), 2)
        for repo, user, routine in self.routes():
            rest.build(self.x_manifest(repo, user, routine, title='a' * 280))
            with self.assertRaises(ValueError):
                rest.build(self.x_manifest(repo, user, routine, title='a' * 279 + '\U0001F916'))

    def test_x_one_hashtag_is_allowed(self):
        for repo, user, routine in self.routes():
            rest.build(self.x_manifest(repo, user, routine, title='Texas puts AI on the grid desk #TexasAI'))

    def test_x_deck_needs_a_layout_past_four_images(self):
        for repo, user, routine in self.routes():
            if routine == 'video':
                continue
            m = self.x_manifest(repo, user, routine)
            m['media'] = self.slides
            with self.assertRaises(ValueError):
                rest.build(m)
            m['options']['x_thread_image_layout'] = '1,4,4'
            _, fields, _, _ = rest.build(m)
            self.assertEqual(fields['x_thread_image_layout'], '1,4,4')
            for layout in ('4,4', '0,4,4,1', '5,4', '1,4,3'):
                m['options']['x_thread_image_layout'] = layout
                with self.assertRaises(ValueError, msg=layout):
                    rest.build(m)

    def test_x_has_no_story_or_document(self):
        for repo, user, routine in self.routes():
            m = self.x_manifest(repo, user, routine)
            m['placement'] = 'story'
            with self.assertRaises(ValueError):
                rest.build(m)

    def test_x_video_length_and_layout_limits(self):
        for repo, user, routine in self.routes():
            if routine != 'video':
                continue
            self.probe.return_value = 141.0
            with self.assertRaises(ValueError):
                rest.build(self.x_manifest(repo, user, routine))
            self.probe.return_value = 140.0
            rest.build(self.x_manifest(repo, user, routine))
            with self.assertRaises(ValueError):
                rest.build(self.x_manifest(repo, user, routine, x_thread_image_layout='1'))

    def test_x_options_stay_on_x(self):
        for repo, user, routine in self.routes():
            m = self.x_manifest(repo, user, routine, x_thread_image_layout='4')
            m['platform'] = 'tiktok'
            with self.assertRaises(ValueError):
                rest.build(m)

    def test_x_receipt_keeps_an_x_permalink(self):
        info = {'state': 'ACCEPTED', 'response': {'results': {'x': {
            'platform_post_id': '1995000000000000000',
            'post_url': 'https://x.com/TexasAIDocket/status/1995000000000000000'}}}}
        receipt = rest.compact_receipt(info)
        self.assertEqual(receipt['post_url'], 'https://x.com/TexasAIDocket/status/1995000000000000000')


class NewPlatformTests(unittest.TestCase):
    """Threads, Bluesky, Pinterest, Telegram and Discord, added 2026-12-01. Offline; the probe is stubbed."""

    COPY = 'Texas put an AI rule on the grid desk today. The board votes again in March.'

    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.slides = [self.file('slide-%02d.jpg' % (n + 1), b'slide %d' % n) for n in range(21)]
        self.film = [self.file('film.mp4', b'film')]
        self.cleared(self.film[0])
        self.prober = patch.object(rest, 'video_seconds', return_value=120.0)
        self.probe = self.prober.start()
        self.addCleanup(self.prober.stop)
        self.posts = []

    def file(self, name, data=b'x', size=None):
        path = Path(self.dir.name) / name
        path.write_bytes(data)
        if size is not None:
            with path.open('r+b') as stream:
                stream.truncate(size)
        return {'path': str(path), 'sha256': rest.file_hash(path)}

    def cleared(self, item, source='none', sha=None):
        side = Path(item['path'] + '.music.json')
        side.write_text(json.dumps({'video_sha256': sha or item['sha256'], 'source': source}))
        return side

    def test_pinterest_video_must_be_the_copy_without_library_music(self):
        # Owner, December 3rd, 2026: a pin was muted for copyright over its library track.
        for repo, user, routine in self.routes():
            if routine != 'video':
                continue
            reel = [self.file('reel.mp4', b'reel with library music')]
            Path(reel[0]['path'] + '.music.json').unlink(missing_ok=True)
            with self.assertRaisesRegex(ValueError, 'Pinterest copy'):
                rest.build(self.new_manifest(repo, user, routine, 'pinterest', media=reel))
            # Every other platform takes the same file without a sidecar.
            rest.build(self.new_manifest(repo, user, routine, 'bluesky', media=reel))
            for source in ('kevin_macleod', 'original_score'):
                self.cleared(reel[0], source=source)
                with self.assertRaisesRegex(ValueError, 'no music'):
                    rest.build(self.new_manifest(repo, user, routine, 'pinterest', media=reel))
            self.cleared(reel[0], sha='0' * 64)
            with self.assertRaisesRegex(ValueError, 'does not match'):
                rest.build(self.new_manifest(repo, user, routine, 'pinterest', media=reel))
            self.cleared(reel[0])
            rest.build(self.new_manifest(repo, user, routine, 'pinterest', media=reel))

    def routes(self):
        for repo, (user, _, routine) in rest.BRANDS.items():
            if user == rest.NEW_PLATFORM_USER:
                yield repo, user, routine

    def options(self, platform):
        return {'pinterest': {'pinterest_description': 'Texas grid regulators added an AI review step. Read the record on the site.',
                              'pinterest_board_id': '555'},
                'bluesky': {'bluesky_alt_text': 'Cover slide of the Texas AI Docket deck'}}.get(platform, {})

    def new_manifest(self, repo, user, routine, platform, media=None, title=None, **options):
        kind = 'video' if routine == 'video' else 'photos'
        if media is None:
            media = self.film if kind == 'video' else self.slides[:1 if platform == 'pinterest' else 4]
        merged = {**self.options(platform), **options}
        return {'repository': repo, 'edition_id': '2026-12-01', 'user': user, 'platform': platform,
                'placement': 'feed', 'segment_index': 0,
                'media_type': 'video' if Path(media[0]['path']).suffix in {'.mp4', '.mov', '.avi'} else kind,
                'media': media, 'title': self.COPY[:60] if title is None and platform == 'pinterest' else (title or self.COPY),
                'options': merged}

    def users(self, **accounts):
        social = {name: {'handle': 'texasaidocket', 'reauth_required': False} for name in accounts.get('connected', rest.NEW_PLATFORMS)}
        social.update(accounts.get('extra', {}))
        return {'success': True, 'profiles': [{'username': 'default', 'social_accounts': social},
                                              {'username': 'alaska_ai', 'social_accounts': {}}]}

    def sender(self, users=None, boards=None, users_status=200):
        users = self.users() if users is None else users
        boards = {'success': True, 'boards': [{'id': '555', 'name': 'Texas AI Docket'}, {'id': '9', 'name': 'Recipes'}]} if boards is None else boards

        def send(path, fields=None, media=(), media_field=None):
            if fields is None:
                if path == '/uploadposts/users':
                    return users_status, users
                self.assertEqual(path, '/uploadposts/pinterest/boards?profile=default')
                return 200, boards
            self.posts.append((path, fields, media_field))
            return 200, {'success': True, 'request_id': 'req-1'}
        return send

    def test_each_new_platform_builds_for_every_texas_route(self):
        for repo, user, routine in self.routes():
            for platform in rest.NEW_PLATFORMS:
                m = self.new_manifest(repo, user, routine, platform, first_comment='More at https://texasaidocket.com/')
                path, fields, _, identity = rest.build(m)
                self.assertEqual(fields['platform[]'], platform)
                self.assertEqual(fields['user'], 'default')
                self.assertEqual(identity['platform'], platform)
                if platform == 'threads':
                    self.assertEqual(fields['first_comment'], 'More at https://texasaidocket.com/')
                else:
                    self.assertNotIn('first_comment', fields)
                self.assertEqual(path, '/upload' if routine == 'video' else '/upload_photos')

    def test_copy_rules_on_every_new_platform(self):
        bad = ['Read it at texasaidocket.com today',
               'Read it at https://example.org now',
               'A big day — for Texas',
               'A big day – for Texas',
               'Three things; all new',
               'The verdict: yes',
               'A new pattern in Austin',
               "It's not a pilot, it's a rollout",
               'Grid news #AI #Texas',
               '   ']
        for repo, user, routine in self.routes():
            for platform in rest.NEW_PLATFORMS:
                for title in bad:
                    with self.assertRaises(ValueError, msg=(platform, title)):
                        rest.build(self.new_manifest(repo, user, routine, platform, title=title))
                # Threads takes its topic through the API and refuses a hashtag in the text.
                tag = '' if platform == 'threads' else ' #TexasAI'
                rest.build(self.new_manifest(repo, user, routine, platform, title='Texas AI rules' + tag))

    def test_length_limits(self):
        for repo, user, routine in self.routes():
            for platform, limit in (('threads', 500), ('bluesky', 300), ('pinterest', 100),
                                    ('telegram', 988), ('discord', 2000)):
                rest.build(self.new_manifest(repo, user, routine, platform, title='a' * limit))
                with self.assertRaises(ValueError, msg=platform):
                    rest.build(self.new_manifest(repo, user, routine, platform, title='a' * (limit + 1)))
            long = 'b' * 501
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'pinterest', pinterest_description=long))

    def test_a_long_pin_description_is_shortened_not_refused_by_pinterest(self):
        # Velocity post 3 of December 9th, 2026 lost its pin: Upload-Post refused a description over
        # 500 characters after the helper had passed it at 800. A long one now leaves at 500 or
        # under, whole sentences dropped from the end, the caveats and the word Texas kept.
        start = self.options('pinterest')['pinterest_description']
        extra = (' The grid operator plans to add the new model to its seasonal planning reports.'
                 ' Electric cooperatives in the region track the same forecasts for their members.'
                 ' Several utilities publish demand outlooks for the coming summer each spring.'
                 ' City planners in Abilene follow the outlooks when they weigh new industrial sites.'
                 ' Grid engineers in Midland compare the outlooks with their own load studies each fall.')
        long = start + ' ERCOT has not said how much the forecast error fell.' + extra
        self.assertGreater(len(long), 500)
        for repo, user, routine in self.routes():
            sent = rest.build(self.new_manifest(repo, user, routine, 'pinterest', pinterest_description=long))[1]['pinterest_description']
            self.assertLessEqual(len(sent), 500)
            self.assertTrue(sent.startswith(start))
            self.assertIn('has not said how much the forecast error fell.', sent)
            self.assertIn('Texas', sent)
            # A single sentence over the limit cannot be shortened by whole sentences, so it is refused
            # before any claim or POST, never sent for Pinterest to refuse.
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'pinterest',
                                             pinterest_description='Texas ' + 'grid ' * 120 + 'forecast.'))

    def test_text_options_obey_copy_rules(self):
        for repo, user, routine in self.routes():
            for platform, key in (('pinterest', 'pinterest_description'), ('pinterest', 'pinterest_alt_text'),
                                  ('threads', 'threads_alt_text'), ('bluesky', 'bluesky_alt_text'),
                                  ('discord', 'discord_alt_text')):
                for text in ('Read it at https://texasaidocket.com/', 'The verdict: yes', 'A clear pattern'):
                    with self.assertRaises(ValueError, msg=(key, text)):
                        rest.build(self.new_manifest(repo, user, routine, platform, **{key: text}))

    def test_image_counts(self):
        for repo, user, routine in self.routes():
            if routine == 'video':
                continue
            for platform, low, high in (('threads', 1, 20), ('bluesky', 1, 4), ('pinterest', 1, 5),
                                        ('telegram', 1, 10), ('discord', 1, 10)):
                rest.build(self.new_manifest(repo, user, routine, platform, media=self.slides[:high]))
                rest.build(self.new_manifest(repo, user, routine, platform, media=self.slides[:low]))
                with self.assertRaises(ValueError, msg=platform):
                    rest.build(self.new_manifest(repo, user, routine, platform, media=self.slides[:high + 1]))

    def test_image_format_and_size(self):
        webp = [self.file('slide.webp', b'webp')]
        for repo, user, routine in self.routes():
            if routine == 'video':
                continue
            for platform in rest.NEW_PLATFORMS:
                with self.assertRaises(ValueError, msg=platform):
                    rest.build(self.new_manifest(repo, user, routine, platform, media=webp))
            big = [self.file('big.png', size=8 * rest.MB + 1)]
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'threads', media=big))
            rest.build(self.new_manifest(repo, user, routine, 'telegram', media=big))
            heavy = [self.file('heavy-%d.png' % n, size=9 * rest.MB) for n in range(3)]
            rest.build(self.new_manifest(repo, user, routine, 'telegram', media=heavy))
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'discord', media=heavy))

    def test_video_limits(self):
        for repo, user, routine in self.routes():
            if routine != 'video':
                continue
            for platform, longest in (('threads', 300), ('bluesky', 600), ('pinterest', 900)):
                self.probe.return_value = float(longest)
                rest.build(self.new_manifest(repo, user, routine, platform, media=self.film))
                self.probe.return_value = longest + 1.0
                with self.assertRaises(ValueError, msg=platform):
                    rest.build(self.new_manifest(repo, user, routine, platform, media=self.film))
            self.probe.return_value = 3.0
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'pinterest', media=self.film))
            self.probe.return_value = 120.0
            large = [self.file('large.mp4', size=11 * rest.MB)]
            rest.build(self.new_manifest(repo, user, routine, 'telegram', media=large))
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'discord', media=large))
            huge = [self.file('huge.mp4', size=51 * rest.MB)]
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'telegram', media=huge))
            avi = [self.file('film.avi', b'avi')]
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'threads', media=avi))

    def test_video_probe_fails_closed(self):
        self.prober.stop()
        with patch.object(rest.subprocess, 'run', side_effect=FileNotFoundError('ffprobe')):
            with self.assertRaises(ValueError): rest.video_seconds('clip.mp4')
        for output in ('', 'N/A', 'nan', 'inf', '0', '-3'):
            completed = subprocess.CompletedProcess([], 0, output + '\n', '')
            with patch.object(rest.subprocess, 'run', return_value=completed):
                with self.assertRaises(ValueError, msg=output): rest.video_seconds('clip.mp4')
        self.probe = self.prober.start()

    def test_options_stay_on_their_platform(self):
        for repo, user, routine in self.routes():
            m = self.new_manifest(repo, user, routine, 'bluesky', threads_topic_tag='TexasAI')
            with self.assertRaises(ValueError):
                rest.build(m)
            for platform, option in (('x', 'bluesky_langs'), ('tiktok', 'telegram_disable_notification'),
                                     ('threads', 'description'), ('discord', 'discord_max_file_mb'),
                                     ('pinterest', 'pinterest_title'), ('bluesky', 'bluesky_thread_overflow')):
                m = self.new_manifest(repo, user, routine, platform if platform in rest.NEW_PLATFORMS else 'threads')
                m['platform'] = platform
                m['options'][option] = 'en' if option == 'bluesky_langs' else True
                with self.assertRaises(ValueError, msg=(platform, option)):
                    rest.build(m)

    def test_threads_topic_tag_and_bluesky_language(self):
        for repo, user, routine in self.routes():
            _, fields, _, _ = rest.build(self.new_manifest(repo, user, routine, 'threads', threads_topic_tag='Texas',
                                                           threads_is_made_with_ai=True))
            self.assertEqual(fields['threads_topic_tag'], 'Texas')
            _, fields, _, _ = rest.build(self.new_manifest(repo, user, routine, 'threads'))
            self.assertEqual(fields['threads_topic_tag'], 'Texas')
            for tag in ('', 'a.b', 'A&B', 'x' * 51, '#tag', 'Texas AI', 'Alaska'):
                with self.assertRaises(ValueError, msg=tag):
                    rest.build(self.new_manifest(repo, user, routine, 'threads', threads_topic_tag=tag))
            _, fields, _, _ = rest.build(self.new_manifest(repo, user, routine, 'bluesky'))
            self.assertEqual(fields['bluesky_langs'], 'en')
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'bluesky', bluesky_langs='english please'))

    def test_threads_site_link_rides_in_the_reply(self):
        for repo, user, routine in self.routes():
            _, fields, _, _ = rest.build(self.new_manifest(repo, user, routine, 'threads'))
            self.assertEqual(fields['first_comment'], rest.THREADS_REPLY)
            self.assertNotIn('http', fields['title'])
            good = 'The full record for this vote https://texasaidocket.com/decisions/'
            _, fields, _, _ = rest.build(self.new_manifest(repo, user, routine, 'threads', first_comment=good))
            self.assertEqual(fields['first_comment'], good)
            for reply in ('More at https://alaskaaihq.com/', 'No link here',
                          'Two https://texasaidocket.com/ https://texasaidocket.com/a/',
                          'Read it: https://texasaidocket.com/', 'A new pattern https://texasaidocket.com/',
                          'Follow #TexasAI https://texasaidocket.com/', 'x' * 401 + ' https://texasaidocket.com/'):
                with self.assertRaises(ValueError, msg=reply):
                    rest.build(self.new_manifest(repo, user, routine, 'threads', first_comment=reply))
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'threads', title='Texas put AI on the agenda #TexasAI'))

    def test_no_story_or_document(self):
        for repo, user, routine in self.routes():
            for platform in rest.NEW_PLATFORMS:
                m = self.new_manifest(repo, user, routine, platform)
                m['placement'] = 'story'
                with self.assertRaises(ValueError):
                    rest.build(m)
                m = self.new_manifest(repo, user, routine, platform)
                m['media_type'] = 'document'
                with self.assertRaises(ValueError):
                    rest.build(m)

    def test_pinterest_needs_description_board_and_brand_link(self):
        for repo, user, routine in self.routes():
            _, fields, _, _ = rest.build(self.new_manifest(repo, user, routine, 'pinterest'))
            self.assertEqual(fields['pinterest_link'], 'https://texasaidocket.com/')
            self.assertEqual(fields['pinterest_board_id'], '555')
            m = self.new_manifest(repo, user, routine, 'pinterest')
            del m['options']['pinterest_description']
            with self.assertRaises(ValueError): rest.build(m)
            m = self.new_manifest(repo, user, routine, 'pinterest')
            del m['options']['pinterest_board_id']
            with self.assertRaises(ValueError): rest.build(m)
            with self.assertRaises(ValueError):
                rest.build(self.new_manifest(repo, user, routine, 'pinterest', pinterest_link='https://example.org/'))
            if routine == 'video':
                rest.build(self.new_manifest(repo, user, routine, 'pinterest', pinterest_cover_image_key_frame_time=3))
                with self.assertRaises(ValueError):
                    rest.build(self.new_manifest(repo, user, routine, 'pinterest', pinterest_cover_image_key_frame_time='3'))

    def test_pinterest_links_to_the_edition_page(self):
        for repo, user, routine in self.routes():
            page = 'https://texasaidocket.com/decisions/2026-12-01-ercot-ai-forecast/'
            _, fields, _, _ = rest.build(self.new_manifest(repo, user, routine, 'pinterest', pinterest_link=page))
            self.assertEqual(fields['pinterest_link'], page)
            for bad in ('http://texasaidocket.com/x', 'https://texasaidocket.com.evil.org/', 'https://evil.org/texasaidocket.com/',
                        'https://texasaidocket.com/../x', 'https://texasaidocket.com/a?b=c', 'https://texasaidocket.com/a b', 7):
                with self.assertRaises(ValueError, msg=bad):
                    rest.build(self.new_manifest(repo, user, routine, 'pinterest', pinterest_link=bad))

    def test_telegram_caption_bold_headline_and_link(self):
        for repo, user, routine in self.routes():
            copy = 'Austin & Dallas <get> new AI rules\nThe Railroad Commission voted 3 to 0\nIt takes effect Jan. 1'
            page = 'https://texasaidocket.com/decisions/2026-12-01-rrc/'
            _, fields, _, _ = rest.build(self.new_manifest(repo, user, routine, 'telegram', title=copy, telegram_link=page))
            self.assertEqual(fields['telegram_parse_mode'], 'HTML')
            self.assertNotIn('telegram_link', fields)
            self.assertEqual(fields['telegram_title'],
                             '<b>Austin &amp; Dallas &lt;get&gt; new AI rules</b>\nThe Railroad Commission voted 3 to 0\n'
                             'It takes effect Jan. 1\n\n<a href="' + page + '">Full record on the Texas AI Docket</a>')
            _, fields, _, _ = rest.build(self.new_manifest(repo, user, routine, 'telegram', title='One line'))
            self.assertEqual(fields['telegram_title'],
                             '<b>One line</b>\n\n<a href="https://texasaidocket.com/">Full record on the Texas AI Docket</a>')
            for bad in ('https://t.me/x', 'https://texasaidocket.com/"><b>x', 'javascript:alert(1)'):
                with self.assertRaises(ValueError, msg=bad):
                    rest.build(self.new_manifest(repo, user, routine, 'telegram', telegram_link=bad))
            for option in ('telegram_title', 'telegram_parse_mode'):
                with self.assertRaises(ValueError, msg=option):
                    rest.build(self.new_manifest(repo, user, routine, 'telegram', **{option: 'HTML'}))

    def test_new_platforms_are_texas_only(self):
        with self.assertRaises(ValueError):
            rest.read('pinterest-boards', {'profile': 'alaska_ai'}, self.sender())
        for repo, (user, _, routine) in rest.BRANDS.items():
            if user == rest.NEW_PLATFORM_USER:
                continue
            m = self.new_manifest(repo, user, routine, 'threads')
            with self.assertRaises(ValueError):
                rest.build(m)
            with self.assertRaises(ValueError):
                rest.upload(m, self.dir.name, send=self.sender(), state_store=MemoryState())

    def test_not_connected_is_skipped_with_no_claim_or_post(self):
        for repo, user, routine in self.routes():
            for platform in rest.NEW_PLATFORMS:
                if platform in rest.DROPPED_PLATFORMS:
                    continue
                store = MemoryState()
                others = [p for p in rest.NEW_PLATFORMS if p != platform]
                for users in (self.users(connected=others),
                              self.users(connected=others, extra={platform: {'handle': 'h', 'reauth_required': True}}),
                              self.users(connected=others, extra={platform: {'handle': 'h'}}),
                              self.users(connected=others, extra={platform: {}})):
                    result = rest.upload(self.new_manifest(repo, user, routine, platform), self.dir.name,
                                         send=self.sender(users), state_store=store)
                    self.assertEqual(result['state'], 'SKIPPED')
                    self.assertEqual(result['skip_reason'], 'not connected')
                self.assertEqual(store.entries, {})
                self.assertEqual(self.posts, [])
                self.assertEqual(list(Path(self.dir.name).glob('upload-post-*.json')), [])

    def test_skip_needs_no_valid_copy_but_a_connected_post_does(self):
        for repo, user, routine in self.routes():
            m = self.new_manifest(repo, user, routine, 'discord', title='The verdict: yes')
            result = rest.upload(m, self.dir.name, send=self.sender(self.users(connected=['threads'])), state_store=MemoryState())
            self.assertEqual(result['state'], 'SKIPPED')
            with self.assertRaises(ValueError):
                rest.upload(m, self.dir.name, dry_run=True, send=self.sender(), state_store=MemoryState())

    def test_connected_platform_posts_once_after_its_claim(self):
        for repo, user, routine in self.routes():
            with tempfile.TemporaryDirectory() as receipts:
                for platform in rest.NEW_PLATFORMS:
                    if platform in rest.DROPPED_PLATFORMS:
                        continue
                    store = MemoryState()
                    result = rest.upload(self.new_manifest(repo, user, routine, platform), receipts,
                                         send=self.sender(), state_store=store)
                    self.assertEqual(result['state'], 'SCHEDULED')
                    self.assertEqual(len(store.entries), 1)
                    path, fields, field = self.posts[-1]
                    self.assertEqual(fields['platform[]'], platform)
                    self.assertEqual(field, 'video' if routine == 'video' else 'photos[]')
                    with self.assertRaises(ValueError):
                        rest.upload(self.new_manifest(repo, user, routine, platform), receipts,
                                    send=self.sender(), state_store=store)

    def test_threads_is_dropped_even_when_connected(self):
        for repo, user, routine in self.routes():
            store = MemoryState()
            result = rest.upload(self.new_manifest(repo, user, routine, 'threads'), self.dir.name,
                                 send=self.sender(self.users(connected=list(rest.NEW_PLATFORMS))), state_store=store)
            self.assertEqual(result['state'], 'SKIPPED')
            self.assertEqual(result['skip_reason'], 'dropped by the owner')
            self.assertEqual(store.entries, {})
            self.assertEqual(self.posts, [])

    def test_telegram_and_discord_accounts_keyed_by_name(self):
        nested = self.users(connected=[], extra={'telegram': {'brand-bot': {'reauth_required': False}},
                                                 'discord': {'news': {'reauth_required': True}}})
        found = rest.connected_platforms('default', self.sender(nested))
        self.assertTrue(found['telegram'])
        self.assertFalse(found['discord'])
        self.assertFalse(found['threads'])

    def test_users_read_failure_blocks_only_that_call(self):
        for repo, user, routine in self.routes():
            m = self.new_manifest(repo, user, routine, 'bluesky')
            with self.assertRaises(ValueError):
                rest.upload(m, self.dir.name, send=self.sender(users_status=500), state_store=MemoryState())
            with self.assertRaises(ValueError):
                rest.upload(m, self.dir.name, send=self.sender(users={'success': True, 'profiles': []}),
                            state_store=MemoryState())
            self.assertEqual(self.posts, [])

    def test_pinterest_board_is_the_brand_board_or_pinterest_is_skipped(self):
        for repo, user, routine in self.routes():
            m = self.new_manifest(repo, user, routine, 'pinterest')
            del m['options']['pinterest_board_id']
            boards = {'success': True, 'boards': [{'id': '77', 'name': 'Recipes'}, {'id': 1234, 'name': 'Texas AI'}]}
            result = rest.upload(m, self.dir.name, dry_run=True, send=self.sender(boards=boards), state_store=MemoryState())
            self.assertEqual(result['fields']['pinterest_board_id'], '1234')
            result = rest.upload(m, self.dir.name, dry_run=True, send=self.sender(), state_store=MemoryState())
            self.assertEqual(result['fields']['pinterest_board_id'], '555')
            for boards, reason in (({'success': True, 'boards': [{'id': '77', 'name': 'Recipes'}]}, 'no board'),
                                   ({'success': True, 'boards': []}, 'no board'),
                                   ({'success': True, 'boards': [{'id': '1', 'name': 'Texas AI news'},
                                                                 {'id': '2', 'name': 'Texas AI policy'}]}, 'more than one')):
                result = rest.upload(m, self.dir.name, send=self.sender(boards=boards), state_store=MemoryState())
                self.assertEqual(result['state'], 'SKIPPED')
                self.assertTrue(result['skip_reason'].startswith(reason), result['skip_reason'])
            wrong = self.new_manifest(repo, user, routine, 'pinterest', pinterest_board_id='9')
            with self.assertRaises(ValueError):
                rest.upload(wrong, self.dir.name, dry_run=True, send=self.sender(), state_store=MemoryState())
            self.assertEqual(self.posts, [])

    def test_deck_reel_may_go_to_new_platforms(self):
        for repo, user, routine in self.routes():
            if routine != 'carousel' or 'a deck Reel goes only' not in Path(rest.__file__).read_text():
                continue  # only the Docket's helper ships the deck as a Reel
            for platform in rest.NEW_PLATFORMS:
                _, fields, _, _ = rest.build(self.new_manifest(repo, user, routine, platform, media=self.film))
                self.assertEqual(fields['platform[]'], platform)

    def test_receipts_keep_new_platform_permalinks_but_never_a_webhook(self):
        for url in ('https://www.threads.com/@texasaidocket/post/DAbc123',
                    'https://bsky.app/profile/texasaidocket.bsky.social/post/3lbq2xyzabc2k',
                    'https://www.pinterest.com/pin/1234567890/',
                    'https://t.me/texasaidocket/42',
                    'https://discord.com/channels/1/2/3'):
            info = {'state': 'ACCEPTED', 'response': {'results': {'any': {'post_url': url}}}}
            self.assertEqual(rest.compact_receipt(info).get('post_url'), url)
        info = {'state': 'ACCEPTED', 'response': {'post_url': 'https://discord.com/api/webhooks/1/secret'}}
        self.assertNotIn('post_url', rest.compact_receipt(info))


class ScheduleTests(unittest.TestCase):
    """Owner, December 2nd, 2026: every Texas post lands in its platform's hot slot, daily."""

    def setUp(self):
        from datetime import datetime, timezone, date
        import post_windows
        self.w, self.dt, self.utc = post_windows, datetime, timezone.utc

    def at(self, *parts):
        return self.dt(*parts, tzinfo=self.utc)

    def test_every_platform_has_four_daily_central_slots(self):
        for platform in ('facebook', 'linkedin', 'instagram', 'tiktok', 'youtube', 'x', *rest.NEW_PLATFORMS):
            entry = self.w.table(platform)
            self.assertIn(entry['confidence'], {'high', 'moderate', 'low'})
            for key in ('daily', 'weekend'):
                hours = entry.get(key, entry['daily'])
                self.assertEqual(len(hours), 4)
                self.assertEqual(len(set(hours)), 4)
                # Listed best first. Bluesky and Pinterest rank a later hour above an earlier one.
                if platform not in {'bluesky', 'pinterest'}:
                    self.assertEqual(hours, sorted(hours))
        for platform in ('facebook', 'instagram'):
            self.assertEqual(len(self.w.table(platform, 'story')['daily']), 4)

    def test_slots_are_tried_best_first_within_a_day(self):
        # 11 PM Central on Wednesday December 2nd: Bluesky's evening slot leads Thursday, then 9 AM.
        now = self.w.datetime(2026, 12, 3, 5, 0, tzinfo=self.w.timezone.utc)
        first = self.w.plan('bluesky', 'feed', now)
        self.assertEqual(self.w.describe(first), 'Thu Dec 3, 7:30 PM Central')
        second = self.w.plan('bluesky', 'feed', now, pending=[first])
        self.assertEqual(self.w.describe(second), 'Thu Dec 3, 9:00 AM Central')
        self.assertEqual(self.w.describe(self.w.plan('pinterest', 'feed', now)), 'Thu Dec 3, 11:00 AM Central')
        self.assertEqual(self.w.describe(self.w.plan('telegram', 'feed', now)), 'Thu Dec 3, 7:30 AM Central')

    def test_next_slot_is_central_time_including_weekends(self):
        # 3:30 AM Central on a winter Wednesday: Instagram's first slot is 6:15 AM CST.
        slot = self.w.plan('instagram', 'feed', self.at(2026, 12, 2, 9, 30))
        self.assertEqual(self.w.iso(slot), '2026-12-02T12:15:00Z')
        # Saturday afternoon, Threads holds for Sunday morning, not Monday.
        slot = self.w.plan('threads', 'feed', self.at(2026, 12, 5, 20, 0))
        self.assertEqual(self.w.iso(slot), '2026-12-06T14:30:00Z')
        # Summer time shifts the UTC hour, not the Central hour.
        slot = self.w.plan('threads', 'feed', self.at(2026, 7, 6, 3, 0))
        self.assertEqual(self.w.iso(slot), '2026-07-06T13:00:00Z')

    def test_taken_and_too_soon_slots_are_skipped(self):
        now = self.at(2026, 12, 2, 12, 0)  # 6:00 AM Central, 6:15 is inside the lead time
        first = self.w.plan('instagram', 'feed', now)
        self.assertEqual(self.w.iso(first), '2026-12-02T13:30:00Z')
        second = self.w.plan('instagram', 'feed', now, [first])
        self.assertEqual(self.w.iso(second), '2026-12-02T16:15:00Z')
        pending = self.w.pending_times({'scheduled_posts': [
            {'profile_username': 'default', 'platforms': ['instagram'], 'scheduled_date': '2026-12-02T13:30:00Z'},
            {'profile_username': 'default', 'platforms': ['x'], 'scheduled_date': '2026-12-02T16:15:00Z'},
            {'profile_username': 'other', 'platforms': ['instagram'], 'scheduled_date': '2026-12-02T16:15:00Z'}]},
            'instagram')
        self.assertEqual([self.w.iso(p) for p in pending], ['2026-12-02T13:30:00Z'])

    def test_upload_sends_scheduled_date_and_records_scheduled_state(self):
        sent = []
        def send(path, fields=None, media=(), media_field=None):
            sent.append(dict(fields))
            return 202, {'success': True, 'job_id': 'job1', 'scheduled_date': fields['scheduled_date']}
        pending = lambda path: (200, {'scheduled_posts': [
            {'profile_username': 'default', 'platforms': ['facebook'], 'scheduled_date': '2026-12-02T13:15:00Z'}]})
        with tempfile.TemporaryDirectory() as d:
            result = rest.upload(manifest(), d, send=send, state_store=MemoryState(),
                                 now=self.at(2026, 12, 2, 9, 30), pending_reader=pending)
        self.assertEqual(result['state'], 'SCHEDULED')
        self.assertEqual(result['job_id'], 'job1')
        self.assertEqual(sent[0]['scheduled_date'], '2026-12-02T14:30:00Z')  # 7:15 taken, so 8:30 AM
        self.assertNotIn('async_upload', sent[0])
        self.assertEqual(rest.compact_receipt(result)['scheduled_for'], '2026-12-02T14:30:00Z')

    def test_unreadable_pending_list_still_schedules(self):
        def broken(path):
            raise RuntimeError('down')
        sent = []
        def send(path, fields=None, media=(), media_field=None):
            sent.append(dict(fields))
            return 202, {'job_id': 'job2'}
        with tempfile.TemporaryDirectory() as d:
            result = rest.upload(manifest('tiktok'), d, send=send, state_store=MemoryState(),
                                 now=self.at(2026, 12, 2, 9, 30), pending_reader=broken)
        self.assertEqual(result['state'], 'SCHEDULED')
        self.assertEqual(sent[0]['scheduled_date'], '2026-12-02T14:15:00Z')

    def test_dry_run_previews_slot_without_network(self):
        with tempfile.TemporaryDirectory() as d:
            m = manifest('linkedin')
            result = rest.upload(m, d, True, send=lambda *a: self.fail('network'),
                                 now=self.at(2026, 12, 2, 9, 30),
                                 pending_reader=lambda *a: self.fail('network'))
        self.assertEqual(result['fields']['scheduled_date'], '2026-12-02T13:30:00Z')  # 7:30 AM Central

    def test_story_segments_follow_the_first_segment_in_order(self):
        sent = []
        def send(path, fields=None, media=(), media_field=None):
            sent.append(fields['scheduled_date'])
            return 202, {'job_id': 'j' + str(len(sent))}
        store = MemoryState()
        with tempfile.TemporaryDirectory() as d:
            for index in range(3):
                m = manifest('instagram', 'video', 'story')
                m['segment_index'] = index
                rest.upload(m, d, send=send, state_store=store, now=self.at(2026, 12, 2, 9, 30),
                            pending_reader=lambda path: (200, {'scheduled_posts': []}))
        self.assertEqual(sent, ['2026-12-02T13:00:00Z', '2026-12-02T13:01:00Z', '2026-12-02T13:02:00Z'])

    def test_schedule_read_is_bound_to_the_texas_profile(self):
        with self.assertRaises(ValueError):
            rest.read('schedule', {'profile_username': 'someone_else'}, send=lambda *a: self.fail('network'))


class XSeriesTests(unittest.TestCase):
    """X series extras (owner, December 2nd, 2026). Offline; no provider calls."""

    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        card = Path(self.dir.name) / 'card.jpg'
        card.write_bytes(b'card')
        self.card = [{'path': str(card), 'sha256': rest.file_hash(card)}]
        self.w = rest.post_windows

    @staticmethod
    def at(*parts):
        return rest.datetime(*parts, tzinfo=rest.timezone.utc)

    def extra(self, segment=1, kind='text', title='Texas schools now get a say before a chip plant cuts its tax bill.', repo=None):
        repo = repo or 'Talonsturgill/TexasAIDocket'
        return {'repository': repo, 'edition_id': '2026-12-03', 'user': 'default', 'platform': 'x',
                'placement': 'feed', 'segment_index': segment, 'media_type': kind,
                'media': [] if kind == 'text' else self.card, 'title': title, 'options': {}}

    def test_text_and_single_image_extras_build_for_both_routines(self):
        for repo in ('Talonsturgill/TexasAIDispatch', 'Talonsturgill/TexasAIDocket'):
            path, fields, media, identity = rest.build(self.extra(repo=repo))
            self.assertEqual(path, '/upload_text')
            self.assertEqual(media, [])
            self.assertEqual(identity['segment_index'], 1)
            path, _, media, _ = rest.build(self.extra(2, 'photos', repo=repo))
            self.assertEqual(path, '/upload_photos')
            self.assertEqual(len(media), 1)

    def test_extras_are_bounded(self):
        with self.assertRaises(ValueError):
            rest.build(self.extra(rest.post_windows.X_SERIES_MAX + 1))
        with self.assertRaises(ValueError):  # text only as an X extra
            rest.build(dict(self.extra(), segment_index=0))
        with self.assertRaises(ValueError):  # never the film again
            rest.build(dict(self.extra(kind='video'), media=self.card))
        with self.assertRaises(ValueError):  # one image only
            rest.build(dict(self.extra(kind='photos'), media=self.card * 2))
        with self.assertRaises(ValueError):  # a text post carries no media
            rest.build(dict(self.extra(), media=self.card))
        with self.assertRaises(ValueError):  # other platforms keep segment 0 on the feed
            rest.build(dict(self.extra(kind='photos'), platform='threads'))
        with self.assertRaises(ValueError):  # the owner's copy rules hold on extras
            rest.build(self.extra(title='The plan is simple: cut the tax.'))

    def test_budget_keeps_every_rolling_day_at_eight(self):
        base = self.at(2026, 12, 3, 14, 0)
        seven = [base + rest.post_windows.timedelta(hours=h) for h in range(7)]
        self.assertTrue(self.w.x_window_ok(seven, base + rest.post_windows.timedelta(hours=8)))
        eight = seven + [base + rest.post_windows.timedelta(hours=7, minutes=30)]
        self.assertFalse(self.w.x_window_ok(eight, base + rest.post_windows.timedelta(hours=8)))
        # A post 25 hours later sees a fresh window.
        self.assertTrue(self.w.x_window_ok(eight, base + rest.post_windows.timedelta(hours=25)))
        # Adding one earlier must not push a later window over the limit either.
        later = [base + rest.post_windows.timedelta(hours=10 + h) for h in range(8)]
        self.assertFalse(self.w.x_window_ok(later, base + rest.post_windows.timedelta(hours=9)))

    def test_extra_slots_are_central_daytime_and_spaced(self):
        now = self.at(2026, 12, 3, 5, 0)  # 11 PM Central, when the daily runs finish
        slot, _ = self.w.plan_x_extra(now)
        self.assertEqual(self.w.iso(slot), '2026-12-03T14:00:00Z')  # 8 AM Central
        main = [self.at(2026, 12, 3, 15, 0), self.at(2026, 12, 3, 16, 15)]  # 9 and 10:15 AM
        first, _ = self.w.plan_x_extra(now, main)
        self.assertEqual(self.w.iso(first), '2026-12-03T14:00:00Z')
        second, _ = self.w.plan_x_extra(now, main + [first])
        self.assertEqual(self.w.iso(second), '2026-12-03T17:30:00Z')  # 11:30 AM
        crowded = main + [self.at(2026, 12, 3, 14, 10)]
        slot, _ = self.w.plan_x_extra(now, crowded)
        self.assertEqual(self.w.iso(slot), '2026-12-03T17:30:00Z')  # 8 AM is under an hour from 8:10

    def test_no_extra_when_the_budget_is_full(self):
        now = self.at(2026, 12, 3, 5, 0)
        full = [self.at(2026, 12, 3, 12, 0) + rest.post_windows.timedelta(minutes=90 * n) for n in range(8)]
        full += [self.at(2026, 12, 4, 12, 0) + rest.post_windows.timedelta(minutes=90 * n) for n in range(8)]
        slot, reason = self.w.plan_x_extra(now, full)
        self.assertIsNone(slot)
        self.assertIn('budget', reason)

    def history(self, *moments, platform='x', profile='default'):
        return {'history': [{'platform': platform, 'profile_username': profile,
                             'upload_timestamp': self.w.iso(m)} for m in moments]}

    def test_upload_counts_history_and_schedule_then_schedules(self):
        now = self.at(2026, 12, 3, 5, 0)
        def reader(path):
            if path.startswith('/uploadposts/schedule'):
                return 200, {'scheduled_posts': [
                    {'profile_username': 'default', 'platforms': ['x'], 'scheduled_date': '2026-12-03T15:00:00Z'}]}
            return 200, self.history(self.at(2026, 12, 2, 14, 0), self.at(2026, 12, 2, 20, 0),
                                     self.at(2026, 12, 1, 9, 0))
        sent = []
        def send(path, fields=None, media=(), media_field=None):
            sent.append((path, dict(fields)))
            return 202, {'job_id': 'x1'}
        with tempfile.TemporaryDirectory() as d:
            result = rest.upload(self.extra(), d, send=send, state_store=MemoryState(), now=now,
                                 pending_reader=reader)
        self.assertEqual(result['state'], 'SCHEDULED')
        self.assertEqual(sent[0][0], '/upload_text')
        self.assertEqual(sent[0][1]['scheduled_date'], '2026-12-03T14:00:00Z')
        self.assertNotIn('async_upload', sent[0][1])

    def test_full_or_unreadable_budget_skips_without_sending(self):
        now = self.at(2026, 12, 3, 5, 0)
        busy = [self.at(2026, 12, 2, 18, 0) + rest.post_windows.timedelta(minutes=30 * n) for n in range(8)]
        ahead = [{'profile_username': 'default', 'platforms': ['x'], 'scheduled_date': self.w.iso(
            self.at(2026, 12, day, 12, 0) + rest.post_windows.timedelta(minutes=90 * n))} for day in (3, 4) for n in range(8)]
        cases = [lambda path: (200, {'scheduled_posts': ahead}) if 'schedule' in path else (200, self.history(*busy)),
                 lambda path: (500, {})]
        for reader in cases:
            with tempfile.TemporaryDirectory() as d:
                result = rest.upload(self.extra(), d, send=lambda *a: self.fail('sent'),
                                     state_store=MemoryState(), now=now, pending_reader=reader)
                self.assertEqual(result['state'], 'SKIPPED')
                self.assertEqual(list(Path(d).iterdir()), [])

    def test_series_posts_must_not_repeat_each_other(self):
        now = self.at(2026, 12, 3, 5, 0)
        reader = lambda path: (200, {'scheduled_posts': []}) if 'schedule' in path else (200, {'history': []})
        send = lambda *a, **k: (202, {'job_id': 'j'})
        with tempfile.TemporaryDirectory() as d:
            store = MemoryState()
            first = rest.upload(self.extra(1, title='Texas schools now get a say before a chip plant cuts its tax bill.'),
                                d, send=send, state_store=store, now=now, pending_reader=reader)
            self.assertEqual(first['state'], 'SCHEDULED')
            with self.assertRaises(ValueError):
                rest.upload(self.extra(2, 'photos', title='Texas schools now get a say before a chip plant cuts its tax bill.\nBig.'),
                            d, send=send, state_store=store, now=now, pending_reader=reader)
            ok = rest.upload(self.extra(2, 'photos', title='$354 million in school taxes is on the table in Brazos County.'),
                             d, send=send, state_store=store, now=now, pending_reader=reader)
            self.assertEqual(ok['state'], 'SCHEDULED')

    def test_dry_run_previews_an_extra_without_network(self):
        with tempfile.TemporaryDirectory() as d:
            result = rest.upload(self.extra(), d, True, send=lambda *a: self.fail('network'),
                                 now=self.at(2026, 12, 3, 5, 0), pending_reader=lambda *a: self.fail('network'))
        self.assertEqual(result['state'], 'DRY_RUN')
        self.assertEqual(result['fields']['scheduled_date'], '2026-12-03T14:00:00Z')


class ReplyTests(unittest.TestCase):
    def sender(self, replies=(), code=200):
        calls = []
        def send(path, json_body=None, **_):
            calls.append((path, json_body))
            if json_body is None:
                return code, {'success': True, 'comments': list(replies)}
            return 200, {'success': True, 'id': 'r1'}
        return send, calls

    def test_reply_posts_json_to_the_texas_profile(self):
        send, calls = self.sender()
        rest.reply('instagram', 'c1', 'p1', 'You clicked though. Welcome in.', send=send)
        self.assertIn('comment_id=c1', calls[0][0])
        self.assertIn('user=default', calls[0][0])
        self.assertEqual(calls[1], ('/uploadposts/comments/create',
                                    {'platform': 'instagram', 'user': 'default',
                                     'message': 'You clicked though. Welcome in.', 'comment_id': 'c1'}))

    def test_tiktok_reply_carries_the_post_id(self):
        send, calls = self.sender()
        rest.reply('tiktok', 'c1', 'p9', 'Here. Every day.', send=send)
        self.assertEqual(calls[-1][1]['post_id'], 'p9')

    def test_never_replies_twice(self):
        send, calls = self.sender(replies=[{'user': {'username': 'texasaidocket'}, 'text': 'Here.'}])
        with self.assertRaises(ValueError):
            rest.reply('instagram', 'c1', 'p1', 'Here. Every day.', send=send)
        self.assertEqual(len(calls), 1)

    def test_unreadable_replies_send_nothing(self):
        send, calls = self.sender(code=500)
        with self.assertRaises(ValueError):
            rest.reply('facebook', 'c1', 'p1', 'Here. Every day.', send=send)
        self.assertEqual(len(calls), 1)

    def test_copy_rules_and_brand_rules(self):
        for bad in ('Here: every day.', 'A pattern emerges.', 'See texasaidocket.com',
                    'We are a small team doing our best.', 'This was written by AI, relax.',
                    'Honestly our agents did this one.'):
            self.assertTrue(rest.reply_problems('instagram', bad), bad)
        self.assertEqual(rest.reply_problems('x', 'Here. Every day.'), [])
        self.assertTrue(rest.reply_problems('x', 'x' * 281))

    def test_linkedin_and_alaska_are_off_limits(self):
        send, calls = self.sender()
        with self.assertRaises(ValueError):
            rest.reply('linkedin', 'c1', 'p1', 'Here. Every day.', send=send)
        with self.assertRaises(ValueError):
            rest.read('comments', {'platform': 'instagram', 'user': 'alaska_ai', 'post_id': 'p1'}, send)
        self.assertEqual(calls, [])



class CaptionGateTests(unittest.TestCase):
    """Owner, December 6th, 2026: every caption rule he gave is held in code at the moment of sending."""

    BODY = ('Bryan ISD trustees have three AI items on the agenda for a December 7th special meeting, '
            'and the district would name an AI risk officer who checks every tool before it reaches a '
            'classroom.\n\nThe policy asks each campus to list the AI tools it already uses and to stop any '
            'tool that cannot show where student data goes. Nothing is final until the vote, and the '
            'board can change any of it before trustees take the final vote on the full policy package.')

    def setUp(self):
        for real, live in ((REAL_FLOOR, caption_gate.FLOOR), (REAL_DROPPED, caption_gate.DROPPED)):
            restore = patch.dict(live, real)
            restore.start()
            self.addCleanup(restore.stop)

    def linkedin(self, body, title='Bryan ISD trustees vote on AI rules'):
        m = manifest('linkedin', 'video')
        m['title'] = title
        m['options'] = {'linkedin_description': body}
        return m

    def test_a_sources_line_moves_from_the_linkedin_post_to_the_first_comment(self):
        _, fields, _, _ = rest.build(self.linkedin(self.BODY + '\n\nSources are the Bryan ISD board agenda and Community Impact.'))
        self.assertNotIn('Sources are', fields['linkedin_description'])
        self.assertTrue(fields['first_comment'].startswith('Sources are the Bryan ISD board agenda'))

    def test_a_headline_alone_never_goes_to_linkedin_facebook_or_telegram(self):
        for platform in ('linkedin', 'facebook', 'telegram'):
            m = manifest(platform, 'photos', repo='TexasAIDocket')
            m['title'] = m['options']['description'] = 'Tesla zone grows to 690 square miles'
            with self.assertRaisesRegex(ValueError, 'headline rather than a post'):
                caption_gate.gate_fields(platform, 'photos', 'feed', {'title': m['title'], 'description': m['title']})

    def test_dashes_colons_and_semicolons_are_rewritten_before_sending(self):
        _, fields, _, _ = rest.build(self.linkedin(self.BODY.replace('meeting, and', 'meeting; and') + ' Why it counts: money.'))
        body = fields['linkedin_description']
        self.assertNotIn(';', body)
        self.assertIn('counts. Money.', body)

    def test_the_linkedin_opening_runs_past_250_characters(self):
        _, fields, _, _ = rest.build(self.linkedin('Three AI items.\n\n' + self.BODY))
        first = fields['linkedin_description'].split('\n\n')[0]
        self.assertGreaterEqual(len(first), 250)

    def test_texas_posts_nothing_to_threads(self):
        with self.assertRaisesRegex(ValueError, 'Threads'):
            caption_gate.gate_fields('threads', 'video', 'feed', {'title': self.BODY})

    def test_team_size_and_agent_setup_never_go_out(self):
        with self.assertRaisesRegex(ValueError, 'team size or the agent setup'):
            rest.build(self.linkedin(self.BODY + ' Our AI agents wrote this one.'))

    def test_the_gate_self_test_passes(self):
        self.assertEqual(caption_gate.self_test(), 0)


class StoryRuleTests(unittest.TestCase):
    """The seven day story rule at publish (owner, December 7th, 2026). Offline; no provider calls."""

    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        card = Path(self.dir.name) / 'card.jpg'
        card.write_bytes(b'card')
        self.card = [{'path': str(card), 'sha256': rest.file_hash(card)}]
        self.ledger = story_guard.TOPICS.read_text()
        self.addCleanup(story_guard.TOPICS.write_text, self.ledger)

    @staticmethod
    def at(*parts):
        return rest.datetime(*parts, tzinfo=rest.timezone.utc)

    def post(self, title, edition='2026-12-08', segment=1, repo='Talonsturgill/TexasAIDispatch', major=None):
        m = {'repository': repo, 'edition_id': edition, 'user': 'default', 'platform': 'x',
             'placement': 'feed', 'segment_index': segment, 'media_type': 'text', 'media': [],
             'title': title, 'options': {}}
        if major:
            m['story_major'] = major
        return m

    def reader(self, *posts, scheduled=()):
        history = [{'profile_username': 'default', 'platform': p, 'success': True, 'upload_timestamp': when,
                    'post_title': text, 'request_id': rid, 'job_id': rid + '-job'} for when, p, text, rid in posts]
        def read(path):
            if path.startswith('/uploadposts/schedule'):
                return 200, {'scheduled_posts': list(scheduled)}
            if 'page=1' in path:
                return 200, {'history': history}
            return 200, {'history': []}
        return read

    def receipt(self, edition, platform, when, request_id, segment=0):
        identity = {'repository': 'Talonsturgill/TexasAIDispatch', 'edition_id': edition, 'user': 'default',
                    'platform': platform, 'placement': 'feed', 'segment_index': segment}
        (Path(self.dir.name) / ('upload-post-' + rest.digest(identity) + '.json')).write_text(json.dumps(
            {'identity': identity, 'state': 'SCHEDULED', 'scheduled_for': when, 'request_id': request_id}))

    # Told on X, where these test posts go: the rule is per platform (owner, December 8th, 2026).
    KODIAK = ('2026-12-07T15:00:00Z', 'x',
              'Kodiak sand trucks with nobody in the cab already haul frac sand on Permian Basin lease roads.', 'r-kodiak')
    KODIAK_LINKEDIN = ('2026-12-07T15:00:00Z', 'linkedin',
                       'Kodiak sand trucks with nobody in the cab already haul frac sand on Permian Basin lease roads.', 'r-kodiak-li')

    def test_a_story_told_on_another_platform_never_blocks_this_one(self):
        # Owner, December 8th, 2026: "It should be per platform on the deduplication checks."
        title = 'Kodiak trucks with nobody in the cab now run Permian Basin sand loads at night.'
        gate = rest.story_gate(self.post(title), self.dir.name, None, self.reader(self.KODIAK_LINKEDIN),
                               MemoryState(), self.at(2026, 12, 8, 13, 0))
        self.assertTrue(gate['allowed'], gate)
        self.assertEqual(gate['verdict'], 'CLEAR')
        linkedin = dict(self.post(title), platform='linkedin')
        gate = rest.story_gate(linkedin, self.dir.name, None, self.reader(self.KODIAK_LINKEDIN),
                               MemoryState(), self.at(2026, 12, 8, 13, 0))
        self.assertFalse(gate['allowed'])
        self.assertIn('on linkedin', gate['reason'])

    def test_a_post_the_owner_asked_for_is_never_blocked_or_held(self):
        # Owner, December 8th, 2026: "if I tell a post to go out, it shouldn't say, 'Oh, it can't go
        # out till a week from now'". Same story, same platform, yesterday: it still goes, now.
        sent = []
        story_guard.OVERRIDES.write_text('')
        manifest = self.post('Kodiak trucks with nobody in the cab now run Permian Basin sand loads at night.',
                             edition='operator-2026-12-08-kodiak', segment=0)
        manifest['operator_request'] = 'T asked to post the Kodiak night loads story on X now'
        result = rest.upload(manifest, self.dir.name, send=lambda *a, **k: sent.append(a) or (200, {'request_id': 'o1'}),
                             state_store=MemoryState(), now=self.at(2026, 12, 8, 13, 0),
                             pending_reader=self.reader(self.KODIAK))
        self.assertEqual(result['state'], 'ACCEPTED', result)
        self.assertEqual(len(sent), 1)
        self.assertNotIn('scheduled_date', sent[0][1])
        self.assertTrue(result['story_check']['allowed'])
        self.assertIn('owner asked', result['story_check']['reason'])
        self.assertIn('the main X post carries the photos or the video', ' '.join(result['operator_notes']))
        logged = [json.loads(line) for line in story_guard.OVERRIDES.read_text().splitlines()]
        self.assertEqual(logged[-1]['operator'], manifest['operator_request'])

    def test_only_owner_posts_carry_the_operator_marks(self):
        manifest = self.post('Galveston police test AI on cold case homicides.', edition='operator-2026-12-08-x')
        with self.assertRaises(ValueError):
            rest.build(manifest)                      # an operator- edition needs the owner's request
        manifest = self.post('Galveston police test AI on cold case homicides.', edition='2026-12-08')
        manifest['operator_request'] = 'T asked'
        with self.assertRaises(ValueError):
            rest.build(manifest)                      # a routine edition can never claim it

    def test_yesterdays_story_is_refused_before_any_claim_or_send(self):
        result = rest.upload(self.post('Kodiak trucks with nobody in the cab now run Permian Basin sand loads at night.'),
                             self.dir.name, send=lambda *a: self.fail('sent'), state_store=MemoryState(),
                             now=self.at(2026, 12, 8, 13, 0), pending_reader=self.reader(self.KODIAK))
        self.assertEqual(result['state'], 'SKIPPED')
        self.assertTrue(result['skip_reason'].startswith('story rule: repeat of a story told on x on 2026-12-07'))
        self.assertEqual(list(Path(self.dir.name).glob('upload-post-*.json')), [])

    def test_same_beat_other_company_is_a_topic_repeat(self):
        gate = rest.story_gate(self.post("Waabi's autonomous trucks now haul cement from Dallas to a West Texas campus."),
                               self.dir.name, None, self.reader(self.KODIAK), MemoryState(), self.at(2026, 12, 8, 13, 0))
        self.assertFalse(gate['allowed'])
        self.assertEqual(gate['verdict'], 'TOPIC')

    def test_a_new_story_posts_and_its_check_is_kept_in_the_receipt(self):
        result = rest.upload(self.post('Galveston police test AI on cold case homicides with a genealogy tool.'),
                             self.dir.name, send=lambda *a, **k: (202, {'job_id': 'j1'}), state_store=MemoryState(),
                             now=self.at(2026, 12, 8, 13, 0), pending_reader=self.reader(self.KODIAK))
        self.assertEqual(result['state'], 'SCHEDULED')
        self.assertEqual(result['story_check']['verdict'], 'CLEAR')
        self.assertEqual(result['story_check']['coverage'], 'coverage read live')

    def test_own_edition_on_other_platforms_never_counts(self):
        self.receipt('2026-12-07', 'linkedin', '2026-12-07T15:00:00Z', 'r-kodiak')
        gate = rest.story_gate(self.post('Kodiak sand trucks with nobody in the cab haul Permian Basin frac sand.',
                                         edition='2026-12-07'),
                               self.dir.name, self.at(2026, 12, 7, 20, 0), self.reader(self.KODIAK), MemoryState(),
                               self.at(2026, 12, 7, 18, 0))
        self.assertTrue(gate['allowed'], gate)

    def test_a_late_x_copy_is_dropped_and_a_late_feed_copy_is_pulled_into_the_day(self):
        # The late-copy rule is per platform too: the edition's main X post ran on the 7th, so an X
        # extra on the 8th is the same story twice on X.
        self.receipt('2026-12-07', 'x', '2026-12-07T15:00:00Z', 'r-kodiak')
        reader = self.reader(self.KODIAK)
        title = 'Kodiak sand trucks with nobody in the cab haul Permian Basin frac sand.'
        tomorrow = self.at(2026, 12, 8, 14, 0)     # 8 AM Central the next day
        evening = self.at(2026, 12, 8, 1, 0)       # 7 PM Central, still December 7th
        gate = rest.story_gate(self.post(title, edition='2026-12-07'), self.dir.name, tomorrow, reader,
                               MemoryState(), evening, can_pull=False)
        self.assertFalse(gate['allowed'])
        self.assertIn('would land on 2026-12-08', gate['reason'])
        gate = rest.story_gate(self.post(title, edition='2026-12-07', segment=2), self.dir.name, tomorrow, reader,
                               MemoryState(), evening, can_pull=True)
        self.assertTrue(gate['allowed'])
        self.assertEqual(gate['pull_in_to'], '2026-12-08T01:05:00Z')
        # Once the edition's day is over, a late copy cannot be pulled in, so it is dropped.
        gate = rest.story_gate(self.post(title, edition='2026-12-07', segment=2), self.dir.name, tomorrow, reader,
                               MemoryState(), self.at(2026, 12, 8, 7, 0), can_pull=True)
        self.assertFalse(gate['allowed'])
        # The edition's first LinkedIn copy the next day is LinkedIn's first telling: it goes.
        linkedin = dict(self.post(title, edition='2026-12-07', segment=0), platform='linkedin')
        gate = rest.story_gate(linkedin, self.dir.name, tomorrow, reader, MemoryState(),
                               self.at(2026, 12, 8, 7, 0), can_pull=True)
        self.assertTrue(gate['allowed'], gate)
        self.assertNotIn('pull_in_to', gate)

    def test_only_a_written_major_reason_passes_and_it_is_logged(self):
        title = 'Kodiak trucks with nobody in the cab now run Permian Basin sand loads at night.'
        story_guard.OVERRIDES.write_text('')
        for reason, allowed in ((None, False), ('huge', False),
                                ('Kodiak trucks were pulled off Texas roads by the state on Dec 8', True)):
            gate = rest.story_gate(self.post(title, major=reason), self.dir.name, None, self.reader(self.KODIAK),
                                   MemoryState(), self.at(2026, 12, 8, 13, 0))
            self.assertEqual(gate['allowed'], allowed, reason)
        logged = [json.loads(line) for line in story_guard.OVERRIDES.read_text().splitlines()]
        self.assertEqual(len(logged), 1)
        self.assertIn('pulled off Texas roads', logged[0]['reason'])

    def test_a_major_reason_in_the_manifest_posts_through_upload_and_is_never_sent(self):
        sent = []
        major = 'Kodiak trucks were pulled off Texas roads by the state on Dec 8'
        result = rest.upload(self.post('Kodiak trucks with nobody in the cab now run Permian Basin sand loads at night.', major=major),
                             self.dir.name, send=lambda *a, **k: sent.append(a) or (202, {'job_id': 'j1'}),
                             state_store=MemoryState(), now=self.at(2026, 12, 8, 13, 0), pending_reader=self.reader(self.KODIAK))
        self.assertEqual(result['state'], 'SCHEDULED', result)
        self.assertEqual(result['story_check']['override'], major)
        self.assertEqual(len(sent), 1)
        self.assertNotIn(major, json.dumps(sent[0][1]))

    def test_the_weekly_roundup_is_checked_but_never_blocked(self):
        gate = rest.story_gate(self.post('Kodiak sand trucks with nobody in the cab, Permian Basin.', edition='weekly-2026-12-11'),
                               self.dir.name, None, self.reader(self.KODIAK), MemoryState(), self.at(2026, 12, 8, 13, 0))
        self.assertTrue(gate['allowed'])
        self.assertEqual(gate['verdict'], 'STORY')

    def test_scheduled_posts_count_as_told(self):
        queued = {'profile_username': 'default', 'platforms': ['x'], 'scheduled_date': '2026-12-08T20:00:00Z',
                  'title': 'Tesla expanded its Robotaxi service area in Austin to 690 square miles.', 'job_id': 'q1'}
        gate = rest.story_gate(self.post('Waymo robotaxis now cover the Austin airport.'), self.dir.name, None,
                               self.reader(scheduled=[queued]), MemoryState(), self.at(2026, 12, 8, 13, 0))
        self.assertFalse(gate['allowed'])
        self.assertEqual(gate['verdict'], 'TOPIC')

    def test_unreadable_coverage_still_checks_the_film_ledger(self):
        story_guard.TOPICS.write_text(json.dumps({'dispatches': [{'date': '2026-12-07', 'entities': ['Kodiak', 'Permian Basin'],
                                                                  'topic': 'Kodiak sand trucks'}]}))
        gate = rest.story_gate(self.post('Kodiak trucks with nobody in the cab run Permian Basin sand loads.'),
                               self.dir.name, None, lambda path: (500, {}), MemoryState(), self.at(2026, 12, 8, 13, 0))
        self.assertIn('unreadable', gate['coverage'])
        self.assertFalse(gate['allowed'])
        # The film's own ledger entry never counts against its own posts.
        gate = rest.story_gate(self.post('Kodiak trucks with nobody in the cab run Permian Basin sand loads.',
                                         edition='2026-12-07'),
                               self.dir.name, None, lambda path: (500, {}), MemoryState(), self.at(2026, 12, 7, 13, 0))
        self.assertTrue(gate['allowed'], gate)

    def test_story_check_self_test(self):
        self.assertEqual(story_guard.self_test(), 0)


if __name__ == '__main__':
    unittest.main()
