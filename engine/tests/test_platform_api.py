import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

import platform_api
from platform_api import LostJob, Refused, Site, SiteAway, StepAside, WrongToken
from tests.stand_in_site import (TOKEN, StandInSite, away, break_off, claim, claim_mix, hang_up, lose_job,
                                 redirect, refuse, video)

DEMO = b'PBDEMS2\0' + bytes(range(256)) * 40
ME, MATE = claim()['player']['steamId'], '76561190000000002'
FACTS = {'plays': [{'key': 'r02_ace'}]}


class Base(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.stand_in = StandInSite(self, DEMO)
        self.waited = []
        self.site = Site(self.stand_in.address, TOKEN, waits=(1, 2, 4), sleep=self.waited.append)

    def job(self, **extra):
        self.stand_in.jobs.append(claim(DEMO, **extra))
        return self.site.claim('PC')

    def mix(self, *plays, **extra):
        """A montage of these plays: (id, seconds, {part: content})."""
        self.stand_in.plays |= {f'{name}/{part}': content for name, _, files in plays for part, content in files.items()}
        self.stand_in.jobs.append(claim_mix(plays, **extra))
        return self.site.claim('PC')

    def file(self, name, content):
        path = self.folder / name
        path.write_bytes(content)
        return path


class ClaimTest(Base):
    def test_nothing_to_do(self):
        self.assertIsNone(self.site.claim('PC'))

    def test_a_job(self):
        job = self.job(lastAttempt=True)
        self.assertEqual((job.kind, job.subject, job.name, job.last_attempt, job.mates),
                         ('demo', 'demo00000001', 'match730_0123.dem', True, []))

    def test_a_job_for_the_rest_of_the_team(self):
        job = self.job(kind='team', mates=[{'steamId': MATE, 'name': 'zyr0'}],
                       videos=[video('r02_ace', ready=True), video('team')])
        self.assertEqual((job.kind, job.mates, job.match.ready), ('team', [MATE], {'r02_ace'}))
        self.assertEqual([job.match.needs(key) for key in ('r02_ace', 'team', 'montage')], [False, True, False])

    def test_a_montage_to_join(self):
        job = self.mix(('play2', 12.4, {'wide': b'ww', 'tall': b't'}), ('play1', 20, {'wide': b'w', 'tall': b'tt'}))
        self.assertEqual((job.kind, job.subject, job.name), ('montage', 'mix000000001', 'Cold nights'))
        self.assertEqual([(play.id, play.seconds, play.files) for play in job.plays],
                         [('play2', 12.4, {'wide': 2, 'tall': 1}), ('play1', 20, {'wide': 1, 'tall': 2})])
        self.assertTrue(job.videos.needs('mix'))
        with self.assertRaises(ValueError):
            self.mix(('../../evil', 1, {}))

    def test_the_address_of_the_site(self):
        for address in ('clips.lenqj.ro', 'lenqj-clips.ro', 'clips.lenqj.ro:8443'):
            self.assertEqual(self.job(siteAddress=address).site_address, address)
        self.assertEqual(self.job().site_address, '')

    def test_what_would_not_be_safe_in_a_file_name_or_a_command(self):
        demo = claim()['demo']
        for extra in ({'demo': {**demo, 'id': '../../evil'}}, {'demo': {**demo, 'id': ''}},
                      {'player': {'steamId': '7656119000000000&calc', 'name': 'x'}},
                      {'mates': [{'steamId': '../../../evil', 'name': 'x'}]},
                      {'siteAddress': '../../evil'}, {'siteAddress': 'a"&calc'}, {'siteAddress': 'a:b'}):
            with self.assertRaises(ValueError, msg=extra):
                self.job(**extra)

    def test_wrong_token(self):
        with self.assertRaises(WrongToken):
            Site(self.stand_in.address, 'another').claim('PC')

    def test_the_token_does_not_follow_a_redirect(self):
        elsewhere = StandInSite(self)
        self.stand_in.trouble['claim'] = [redirect(f'{elsewhere.address}/worker/jobs/claim')]
        with self.assertRaisesRegex(Refused, elsewhere.address):
            self.site.claim('PC')
        self.assertEqual(elsewhere.calls, [])


class AwayTest(Base):
    def test_comes_back(self):
        self.stand_in.trouble['claim'] = [away, hang_up]
        self.assertIsNotNone(self.job())
        self.assertEqual(self.waited, [1, 2])

    def test_stays_away(self):
        self.stand_in.trouble['claim'] = [away] * 9
        with self.assertRaises(SiteAway):
            self.site.claim('PC')
        self.assertEqual(self.waited, [1, 2, 4])

    def test_nobody_there(self):
        with self.assertRaises(SiteAway):
            Site('http://127.0.0.1:9', TOKEN, waits=()).claim('PC')


class DownloadTest(Base):
    def test_goes_on_where_it_stopped(self):
        self.stand_in.trouble['demo'] = [break_off(3000), break_off(1), hang_up, away]
        target = self.folder / 'upload'
        self.assertEqual(self.job().download_demo(target), target)
        self.assertEqual(target.read_bytes(), DEMO)
        self.assertEqual(list(self.folder.iterdir()), [target])
        # It is there now, so nothing has to come again.
        calls = len(self.stand_in.calls)
        self.job().download_demo(target)
        self.assertEqual(len(self.stand_in.calls), calls + 1)

    def test_the_files_of_a_play(self):
        job = self.mix(('play1', 20, {'wide': b'wide' * 900, 'tall': b'tall' * 700}))
        self.stand_in.trouble['wide'] = [break_off(1000), away]
        for part in ('wide', 'tall'):
            target = job.download_play(job.plays[0], part, self.folder / 'plays/play1' / f'{part}.mp4')
            self.assertEqual(target.read_bytes(), self.stand_in.plays[f'play1/{part}'])

    def test_stops_when_the_job_is_gone(self):
        self.stand_in.trouble['demo'] = [break_off(3000), lose_job]
        with self.assertRaises(LostJob):
            self.job().download_demo(self.folder / 'upload')

    def test_goes_on_from_an_earlier_run(self):
        self.file('upload.part', DEMO[:5000])
        self.job().download_demo(self.folder / 'upload')
        self.assertEqual((self.folder / 'upload').read_bytes(), DEMO)

    def test_gives_up_when_nothing_comes(self):
        self.stand_in.trouble['demo'] = [away] * 9
        with self.assertRaises(SiteAway):
            self.job().download_demo(self.folder / 'upload')
        self.assertEqual(self.waited, [1, 2, 4])


class SendTest(Base):
    def setUp(self):
        super().setUp()
        patch = mock.patch.object(platform_api, 'PART_BYTES', 1000)
        patch.start()
        self.addCleanup(patch.stop)
        self.files = {'wide': self.file('wide.mp4', b'w' * 2500), 'tall': self.file('tall.mp4', b't' * 1000),
                      'poster': self.file('poster.jpg', b'p' * 10)}

    def match(self, whose=ME):
        return self.job().open_match(whose, FACTS)

    def assert_arrived(self, key='r02_ace'):
        for part, path in self.files.items():
            self.assertEqual(self.stand_in.sent(key, part), path.read_bytes(), part)
        self.assertEqual(self.stand_in.ready, {key: 20.51})

    def test_in_parts_then_ready(self):
        match = self.match()
        match.send('r02_ace', self.files, 20.5123)
        self.assert_arrived()
        self.assertEqual([call[1].split('/', 2)[-1] for call in self.stand_in.calls[2:]],
                         ['r02_ace/wide'] * 3 + ['r02_ace/tall', 'r02_ace/poster', 'r02_ace/ready'])
        self.assertEqual((match.ready, match.needs('r02_ace'), match.needs('montage')), ({'r02_ace'}, False, True))

    def test_a_teammates_video_goes_to_their_own_match(self):
        self.match(MATE).send('r02_ace', self.files, 20.5123)
        self.assert_arrived(f'{MATE}/r02_ace')
        self.assertEqual(set(self.stand_in.matches), {MATE})

    def test_only_what_the_site_waits_for(self):
        match = self.match()
        for key in ('r02_ace', 'r02_ace', 'r09_4k'):
            match.send(key, self.files, 20.5123)
        self.assert_arrived()
        self.assertEqual(len(self.stand_in.calls), 2 + 6)

    def test_a_match_that_is_there_already(self):
        self.stand_in.have_match = {MATE}
        match = self.match(MATE)
        match.send('r02_ace', self.files, 20)
        self.assertEqual((match.wanted, self.stand_in.ready), (False, {}))

    def test_a_teammate_who_brings_the_match_themselves_meanwhile(self):
        match = self.match(MATE)
        self.stand_in.no_longer_needed = {MATE}
        match.send('r02_ace', self.files, 20)
        self.assertEqual((match.needs('r02_ace'), match.needs('montage'), self.stand_in.ready), (False, False, {}))

    def test_goes_on_from_what_arrived(self):
        self.stand_in.trouble['wide'] = [break_off(400), away, break_off(0)]
        self.match().send('r02_ace', self.files, 20.5123)
        self.assert_arrived()

    def test_what_the_site_refuses(self):
        self.stand_in.trouble['wide'] = [refuse(507, 'full')]
        with self.assertRaisesRegex(Refused, 'full'):
            self.match().send('r02_ace', self.files, 20)
        self.assertEqual(self.waited, [])

    def test_a_site_that_never_gets_further(self):
        self.stand_in.trouble['wide'] = [refuse(409, 'wrong-offset', received=0)] * 50
        with self.assertRaises(Refused):
            self.match().send('r02_ace', self.files, 20)


class JobTest(Base):
    def test_how_it_ends(self):
        for end, said in ((lambda job: job.done(), 'done'), (lambda job: job.release(), 'released'),
                          (lambda job: job.refuse('not-in-demo'), {'reason': 'not-in-demo'}),
                          (lambda job: job.give_back('x' * 9000, again=False),
                           {'reason': 'broken', 'error': 'x' * 4000, 'again': False})):
            end(self.job())
            self.assertEqual(self.stand_in.ending, said)

    def test_whether_the_demo_comes_back_for_the_team(self):
        self.assertFalse(self.job().done())
        self.stand_in.team_next = True
        self.assertTrue(self.job().done())

    def test_makes_way_for_a_demo_someone_waits_for(self):
        spoken, silent = self.job(), self.job(heartbeatSec=0.01)
        spoken.make_way()
        self.stand_in.step_aside = True
        spoken.say(kind='finding')
        with silent.alive():
            self.wait_until(silent._step_aside.is_set)
        for job in (spoken, silent):
            with self.assertRaises(StepAside):
                job.make_way()

    def test_says_it_is_alive(self):
        with self.job(heartbeatSec=0.01).alive():
            self.wait_until(lambda: self.stand_in.heartbeats > 2)
        time.sleep(0.05)
        after = self.stand_in.heartbeats
        time.sleep(0.05)
        self.assertEqual(self.stand_in.heartbeats, after)

    def test_a_job_given_to_someone_else(self):
        self.stand_in.trouble['progress'] = [away, lose_job]
        job = self.job(heartbeatSec=0.01)
        with job.alive():
            self.wait_until(job._lost.is_set)
        with self.assertRaises(LostJob):
            job.check()
        with self.assertRaises(LostJob):
            job.say(kind='montage')
        self.assertEqual(self.stand_in.steps, [])

    def wait_until(self, is_so):
        give_up = time.monotonic() + 5
        while not is_so():
            self.assertLess(time.monotonic(), give_up)
            time.sleep(0.005)


if __name__ == '__main__':
    unittest.main()
