import json
import os
import subprocess
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

import make_clips
import match_video
import platform_worker
from platform_api import Site, WrongToken
from platform_worker import Settings, Worker, load_settings
from tests.stand_in_site import TOKEN, StandInSite, break_off, claim, lose_job, refuse
from tests.test_highlights import kill
from tests.test_make_clips import FakeCsdm
from tests.test_match_facts import whole_match

DEMO = b'PBDEMS2\0' + b'match' * 1000
ACE, CLUTCH, MONTAGE = 'r02_ace', 'r03_clutch1v3', 'montage'
# Each play starts five seconds before its first kill.
ACE_START, CLUTCH_START = 5000 - 5 * 64, 9000 - 5 * 64


class FakeCommands(FakeCsdm):
    """Stands in for CS Demo Manager, FFmpeg and Remotion."""

    def __init__(self, data):
        super().__init__(data)
        self.commands = []
        # Where the play starts that it cannot record.
        self.breaks_at = None

    def __call__(self, command, **options):
        args = [str(part) for part in command]
        self.commands.append(args)
        if 'video' in args and str(self.breaks_at) in args:
            return subprocess.CompletedProcess(command, 1)
        return super().__call__(command, **options)

    def last_words(self):
        return 'HLAE could not start the game.'


class Base(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        for target, name, value in ((match_video, 'CACHE_DIR', self.root / 'cache'),
                                    (match_video, 'REMOTION', Path(__file__))):
            patch = mock.patch.object(target, name, value)
            patch.start()
            self.addCleanup(patch.stop)
        self.stand_in = StandInSite(self, DEMO)
        self.site = Site(self.stand_in.address, TOKEN, waits=(0, 0), sleep=lambda _: None)
        self.settings = Settings(self.stand_in.address, TOKEN, Path('csdm.cmd'), self.root / 'work')
        self.commands = FakeCommands(whole_match())
        self.naps = []

    def work(self, cs2_running=lambda: False, **extra):
        self.stand_in.jobs.append(claim(DEMO, **extra))
        Worker(self.settings, self.site, lambda _output: self.commands, cs2_running,
               self.naps.append).run(once=True)

    @property
    def folder(self):
        return self.root / 'work/demo00000001'


class WorkTest(Base):
    def test_from_demo_to_montage(self):
        self.work()
        self.assertEqual(self.stand_in.ending, 'done')
        self.assertEqual(self.stand_in.steps, [
            {'kind': 'finding'}, {'kind': 'cutting', 'play': 1, 'plays': 2},
            {'kind': 'cutting', 'play': 2, 'plays': 2}, {'kind': 'montage'}])
        self.assertEqual([play['key'] for play in self.stand_in.match['plays']], [ACE, CLUTCH])
        self.assertEqual(set(self.stand_in.files), {(key, part) for key in (ACE, CLUTCH, MONTAGE)
                                                    for part in ('wide', 'tall', 'poster')})
        # The montage: its opening, the two plays, the scoreboard and its end.
        self.assertEqual(self.stand_in.ready, {ACE: 20.5, CLUTCH: 23.62, MONTAGE: 58.12})
        self.assertFalse(self.folder.exists())

    def test_the_player_sees_each_play_as_soon_as_it_is_ready(self):
        self.work()
        order = [path.split('/', 1)[-1] for _, path in self.stand_in.calls if path.endswith(('progress', 'ready'))]
        self.assertEqual(order, ['progress', 'progress', f'videos/{ACE}/ready', 'progress',
                                 f'videos/{CLUTCH}/ready', 'progress', f'videos/{MONTAGE}/ready'])

    def test_the_demo_as_cs_demo_manager_gets_it(self):
        demo = {**claim()['demo'], 'fileName': 'g1 & calc.dem', 'sizeBytes': len(DEMO)}
        seen = {}

        def look(command, **options):
            if 'json' in command:
                path = command[2]
                seen.update(name=path.name, content=path.read_bytes(), date=path.stat().st_mtime)
            return FakeCommands.__call__(self.commands, command, **options)
        commands = mock.Mock(side_effect=look, last_words=lambda: '')
        self.stand_in.jobs.append(claim(demo=demo))
        Worker(self.settings, self.site, lambda _: commands, lambda: False).run(once=True)
        self.assertEqual(seen, {'name': 'g1...calc.dem', 'content': DEMO, 'date': 1796636705.0})

    def test_a_match_without_highlights(self):
        self.commands.data = {**whole_match(), 'kills': [kill(2000, 1, weaponName='AK-47', weaponType='rifle')],
                              'clutches': []}
        self.work()
        self.assertEqual((self.stand_in.ending, self.stand_in.match['plays'], self.stand_in.ready), ('done', [], {}))

    def animations(self, **extra):
        """What each animation that a montage needs is told."""
        told = {}

        def look(command, **options):
            for part in map(str, command):
                if part.startswith('--props='):
                    props = part.removeprefix('--props=')
                    if props.endswith('.json'):
                        props = Path(props).read_text(encoding='utf-8')
                    told[command[4]] = json.loads(props)
            return FakeCommands.__call__(self.commands, command, **options)
        self.stand_in.jobs.append(claim(DEMO, **extra))
        Worker(self.settings, self.site, lambda _: mock.Mock(side_effect=look), lambda: False).run(once=True)
        return told

    def test_words_and_colour_of_the_montage(self):
        told = self.animations()
        summary = told['Summary']
        self.assertEqual((summary['result'], summary['heading'], summary['map']), ('Win', 'Highlights', 'Dust II'))
        self.assertEqual({name: props['accent'] for name, props in told.items()},
                         dict.fromkeys(('Intro', 'Outro', 'Overlay', 'Summary'), '#FF0000'))

    def test_the_montage_sends_people_to_the_site(self):
        def sent_to(**extra):
            return {name: props['address'] for name, props in self.animations(**extra).items()}
        everything = ('Intro', 'Outro', 'Overlay', 'Summary')
        self.assertEqual(sent_to(siteAddress='clips.lenqj.ro'), dict.fromkeys(everything, 'clips.lenqj.ro'))
        # Made once, and kept for the next match.
        self.assertEqual(sent_to(siteAddress='clips.lenqj.ro'), {'Summary': 'clips.lenqj.ro'})
        # The site moved.
        self.assertEqual(sent_to(siteAddress='lenqj-clips.ro:8443'), dict.fromkeys(everything, 'lenqj-clips.ro:8443'))
        # A site on this PC has no address to send anyone to.
        self.assertEqual(sent_to(), dict.fromkeys(everything, 'lenqj.ro'))
        self.assertTrue(all(':' not in file.name for file in (self.root / 'cache').iterdir()))


class TroubleTest(Base):
    def test_a_file_that_is_not_a_demo(self):
        self.stand_in.demo = b'HL2DEMO\0' + DEMO[8:]
        self.work()
        self.assertEqual((self.stand_in.ending, self.commands.commands), ({'reason': 'not-a-demo'}, []))
        self.assertFalse(self.folder.exists())

    def test_a_match_the_player_was_not_in(self):
        self.work(player={'steamId': '76561190000000009', 'name': 'someone'})
        self.assertEqual((self.stand_in.ending, self.stand_in.match), ({'reason': 'not-in-demo'}, None))

    def test_a_match_the_player_already_has(self):
        self.stand_in.has_match = True
        self.work()
        self.assertEqual((self.commands.recorded, self.stand_in.ending), (0, None))
        self.assertFalse(self.folder.exists())

    def test_a_recording_that_fails_is_tried_again_from_there(self):
        self.commands.breaks_at = CLUTCH_START
        self.work()
        self.assertEqual(self.stand_in.ending['again'], True)
        self.assertRegex(self.stand_in.ending['error'], r'(?s)r03_clutch1v3 failed.*HLAE could not')
        self.assertEqual(self.stand_in.ready, {ACE: 20.5})

        self.commands.breaks_at = None
        self.work(attempt=2, videos=[{'key': ACE, 'ready': True, 'parts': []}])
        self.assertEqual((self.stand_in.ending, set(self.stand_in.ready)), ('done', {ACE, CLUTCH, MONTAGE}))
        # Each play was recorded once, and the ace was sent once.
        self.assertEqual(self.commands.recorded, 2)
        self.assertEqual([p for _, p in self.stand_in.calls].count(f'job0000000001/videos/{ACE}/ready'), 1)
        self.assertFalse(self.folder.exists())

    def test_the_last_try_leaves_out_what_cannot_be_made(self):
        self.commands.breaks_at = ACE_START
        self.work(lastAttempt=True)
        self.assertEqual((self.stand_in.ending, set(self.stand_in.ready)), ('done', {CLUTCH, MONTAGE}))

    def test_the_last_try_with_nothing_to_show(self):
        self.commands.video_exit = 1
        self.work(lastAttempt=True)
        self.assertIn('None of the plays', self.stand_in.ending['error'])

    def test_a_site_that_refuses_a_file(self):
        self.stand_in.trouble['tall'] = [refuse(413, 'part-too-big')]
        self.work()
        self.assertEqual(self.stand_in.ending['again'], False)

    def test_a_job_given_to_someone_else(self):
        self.stand_in.trouble['wide'] = [lose_job]
        self.work()
        self.assertIsNone(self.stand_in.ending)
        self.assertTrue(self.folder.exists())

    def test_a_bad_line(self):
        self.stand_in.trouble = {'demo': [break_off(2000)], 'wide': [break_off(3)], 'poster': [break_off(0)]}
        self.work()
        self.assertEqual(self.stand_in.ending, 'done')

    def test_wrong_token_stops_the_program(self):
        with self.assertRaises(WrongToken):
            Worker(self.settings, Site(self.stand_in.address, 'old'), None, lambda: False).run()

    def test_stopped_by_hand(self):
        stop = mock.Mock(side_effect=KeyboardInterrupt)
        self.stand_in.jobs.append(claim(DEMO))
        with self.assertRaises(KeyboardInterrupt):
            Worker(self.settings, self.site, lambda _: stop, lambda: False).run()
        self.assertEqual(self.stand_in.ending, 'released')

    def test_stopped_by_hand_while_a_program_still_has_its_file_open(self):
        in_use = mock.patch('os.unlink', side_effect=PermissionError(13, 'in use by another process'))

        def run(command, **options):
            result = self.commands(command, **options)
            if 'video' in command and 'resume' not in command:
                # From here on Windows does not delete the recording.
                in_use.start()
                self.addCleanup(in_use.stop)
                raise KeyboardInterrupt
            return result

        self.stand_in.jobs.append(claim(DEMO))
        with self.assertRaises(KeyboardInterrupt):
            Worker(self.settings, self.site, lambda _: run, lambda: False).run()
        self.assertEqual(self.stand_in.ending, 'released')


class GameTest(Base):
    def test_waits_for_the_owner_to_stop_playing(self):
        playing = [True, True, True, False]
        self.work(cs2_running=lambda: playing.pop(0) if playing else False)
        self.assertEqual(self.stand_in.ending, 'done')
        self.assertGreaterEqual(len(self.naps), 2)

    def test_never_records_while_the_game_is_open(self):
        recorded_while_open = []
        open_now = [False]

        def running():
            open_now[0] = not open_now[0]
            return open_now[0]

        def look(command, **options):
            if 'video' in command and 'resume' not in command:
                recorded_while_open.append(open_now[0])
            return FakeCommands.__call__(self.commands, command, **options)
        self.stand_in.jobs.append(claim(DEMO))
        Worker(self.settings, self.site, lambda _: mock.Mock(side_effect=look), running,
               self.naps.append).run(once=True)
        self.assertEqual(recorded_while_open, [False, False])


class SweepTest(Base):
    def test_only_what_never_came_back(self):
        old, new = self.root / 'work/old000000000', self.root / 'work/new000000000'
        for folder in (old, new):
            (folder / 'demo').mkdir(parents=True)
        long_ago = time.time() - platform_worker.KEPT_SEC - 60
        os.utime(old, (long_ago, long_ago))
        Worker(self.settings, self.site).sweep()
        self.assertEqual([p.name for p in (self.root / 'work').iterdir()], ['new000000000'])


class SettingsTest(Base):
    def setUp(self):
        super().setUp()
        self.csdm = self.root / 'csdm.cmd'
        self.csdm.write_text('')
        patch = mock.patch.object(platform_worker, 'REMOTION', Path(__file__))
        patch.start()
        self.addCleanup(patch.stop)

    def load(self, platform, highlights=None):
        path = self.root / 'config.ini'
        path.write_text(f'[Highlights]\n{highlights or f"csdm_path = {self.csdm}"}\n[Platform]\n{platform}\n',
                        encoding='utf-8')
        with mock.patch.object(platform_worker.shutil, 'which', return_value='node'):
            return load_settings(path)

    def test_from_config(self):
        settings = self.load('server = https://clips.example\ntoken = 50%off')
        self.assertEqual((settings.server, settings.token, settings.csdm, settings.accent),
                         ('https://clips.example', '50%off', self.csdm, '#FF0000'))
        self.assertEqual(settings.work_dir, make_clips.PROJECT_DIR / 'work')

    def test_a_caller_that_knows_the_site(self):
        with mock.patch.object(platform_worker.shutil, 'which', return_value='node'), \
                mock.patch.object(make_clips, 'find_csdm', return_value=self.csdm):
            settings = load_settings(self.root / 'config.ini', 'http://127.0.0.1:8787', 'a-token')
        self.assertEqual((settings.server, settings.token, settings.accent),
                         ('http://127.0.0.1:8787', 'a-token', '#FF0000'))

    def test_the_token_only_goes_over_a_private_line(self):
        for server in ('http://localhost:8787', 'http://192.168.1.20:8787', 'http://pc.local:8787',
                       'http://[::1]:8787', 'https://clips.example'):
            self.load(f'server = {server}\ntoken = t')
        for server in ('http://clips.example', 'http://8.8.8.8', 'clips.example', 'ftp://192.168.1.20', 'https://'):
            with self.assertRaisesRegex(SystemExit, 'https', msg=server):
                self.load(f'server = {server}\ntoken = t')

    def test_what_is_missing(self):
        for platform in ('', 'server = https://clips.example', 'token = t'):
            with self.assertRaisesRegex(SystemExit, 'npm run setup'):
                self.load(platform)

    def test_a_file_filled_in_wrong_is_said_in_words(self):
        with self.assertRaisesRegex(SystemExit, r'\[Platform\] is in .* twice'):
            self.load('server =\ntoken =\n[Platform]\nserver = https://clips.example\ntoken = t')
        with self.assertRaisesRegex(SystemExit, 'Cannot read'):
            self.load('just a line')

    def test_a_file_from_notepad(self):
        path = self.root / 'config.ini'
        path.write_text('[Platform]\nserver = https://clips.example\n', encoding='utf-8-sig')
        self.assertEqual(make_clips.read_section(path, 'Platform'), {'server': 'https://clips.example'})


if __name__ == '__main__':
    unittest.main()
