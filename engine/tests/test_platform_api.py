import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

import platform_api
from platform_api import LostJob, Refused, Site, SiteAway, WrongToken
from tests.stand_in_site import (TOKEN, StandInSite, away, break_off, claim, hang_up, lose_job,
                                 redirect, refuse)

DEMO = b'PBDEMS2\0' + bytes(range(256)) * 40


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

    def file(self, name, content):
        path = self.folder / name
        path.write_bytes(content)
        return path


class ClaimTest(Base):
    def test_nothing_to_do(self):
        self.assertIsNone(self.site.claim('PC'))

    def test_a_job(self):
        job = self.job(lastAttempt=True, videos=[{'key': 'r02_ace', 'ready': True, 'parts': []},
                                                 {'key': 'montage', 'ready': False, 'parts': ['wide']}])
        self.assertEqual((job.demo_id, job.file_name, job.last_attempt, job.ready),
                         ('demo00000001', 'match730_0123.dem', True, {'r02_ace'}))

    def test_the_address_of_the_site(self):
        for address in ('clips.lenqj.ro', 'lenqj-clips.ro', 'clips.lenqj.ro:8443'):
            self.assertEqual(self.job(siteAddress=address).site_address, address)
        self.assertIsNone(self.job().site_address)

    def test_what_would_not_be_safe_in_a_file_name_or_a_command(self):
        demo = claim()['demo']
        for extra in ({'demo': {**demo, 'id': '../../evil'}}, {'demo': {**demo, 'id': ''}},
                      {'player': {'steamId': '7656119000000000&calc', 'name': 'x'}},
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
        self.job().download_demo(target)
        self.assertEqual(target.read_bytes(), DEMO)
        self.assertEqual(list(self.folder.iterdir()), [target])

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

    def assert_arrived(self):
        for part, path in self.files.items():
            self.assertEqual(self.stand_in.sent('r02_ace', part), path.read_bytes(), part)
        self.assertEqual(self.stand_in.ready, {'r02_ace': 20.51})

    def test_in_parts_then_ready(self):
        job = self.job()
        job.send_video('r02_ace', self.files, 20.5123)
        self.assert_arrived()
        self.assertEqual([call[1].split('/', 2)[-1] for call in self.stand_in.calls[1:]],
                         ['r02_ace/wide'] * 3 + ['r02_ace/tall', 'r02_ace/poster', 'r02_ace/ready'])
        self.assertIn('r02_ace', job.ready)

    def test_goes_on_from_what_arrived(self):
        self.stand_in.trouble['wide'] = [break_off(400), away, break_off(0)]
        self.job().send_video('r02_ace', self.files, 20.5123)
        self.assert_arrived()

    def test_what_the_site_refuses(self):
        self.stand_in.trouble['wide'] = [refuse(507, 'full')]
        with self.assertRaisesRegex(Refused, 'full'):
            self.job().send_video('r02_ace', self.files, 20)
        self.assertEqual(self.waited, [])

    def test_a_site_that_never_gets_further(self):
        self.stand_in.trouble['wide'] = [refuse(409, 'wrong-offset', received=0)] * 50
        with self.assertRaises(Refused):
            self.job().send_video('r02_ace', self.files, 20)


class JobTest(Base):
    def test_how_it_ends(self):
        for end, said in ((lambda job: job.done(), 'done'), (lambda job: job.release(), 'released'),
                          (lambda job: job.refuse('not-in-demo'), {'reason': 'not-in-demo'}),
                          (lambda job: job.give_back('x' * 9000, again=False),
                           {'reason': 'broken', 'error': 'x' * 4000, 'again': False})):
            end(self.job())
            self.assertEqual(self.stand_in.ending, said)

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
