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
from tests.stand_in_site import TOKEN, StandInSite, break_off, claim, claim_mix, lose_job, refuse, video
from tests.test_highlights import ME, kill
from tests.test_make_clips import FakeCsdm
from tests.test_match_facts import MATE as ZYR0, player, whole_match

DEMO = b'PBDEMS2\0' + b'match' * 1000
ACE, CLUTCH, MONTAGE = 'r02_ace', 'r03_clutch1v3', 'montage'
# Each play starts five seconds before its first kill.
ACE_START, CLUTCH_START = 5000 - 5 * 64, 9000 - 5 * 64
MIHU, D4N = '76561190000000004', '76561190000000005'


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
        self.run_worker(cs2_running)

    def run_worker(self, cs2_running=lambda: False):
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
        """What each animation is told that the montage of another match needs."""
        self.stand_in.ready.clear()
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
        self.stand_in.have_match = {''}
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
        self.work(attempt=2)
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


class TeamTest(Base):
    """The same demo again, for everyone else on the player's side."""

    # In the order they happened: zyr0's 3K, the player's ace and mihu's 3K in one round, the player's clutch.
    ZYR0_3K, MIHU_3K = f'{ZYR0}/r01_3k', f'{MIHU}/r02_3k'

    def setUp(self):
        super().setUp()
        data = whole_match()
        data['players'] += [player(MIHU, 'mihu', 'mine', 3, 2, 1), player(D4N, 'd4n', 'mine', 1, 2, 1)]
        data['kills'] += [
            kill(tick, round_number, killerSteamId=who, weaponName='MP9', weaponType='smg')
            for who, round_number, ticks in ((ZYR0, 1, (1440, 1500, 1700)), (MIHU, 2, (5100, 5300, 5500)), (D4N, 3, (9100,)))
            for tick in ticks]
        self.commands.data = data
        self.stand_in.team_next = True

    def team_job(self, **extra):
        own = [video(key, ready=True) for key in (ACE, CLUTCH, MONTAGE)]
        mates = [{'steamId': steam_id, 'name': 'x'} for steam_id in (ZYR0, MIHU, D4N)]
        return claim(DEMO, **{'id': 'job0000000002', 'kind': 'team', 'mates': mates, 'videos': [*own, video('team')], **extra})

    def work_for_all(self, **extra):
        self.stand_in.jobs += [claim(DEMO), self.team_job(**extra)]
        self.run_worker()

    def recordings(self):
        """Whose view was recorded, from which tick."""
        return [(args[args.index('--focus-player') + 1], int(args[3])) for args in self.commands.commands if '--focus-player' in args]

    def joined(self):
        """The recordings that went into each 16:9 montage, in order."""
        return [[f'{Path(part).parent.parent.name}/{Path(part).stem}' for part in args if '/clips/' in part]
                for args in self.commands.commands if any('concat=n=' in part for part in args)]

    def test_everyones_plays_then_the_montage_of_the_team(self):
        self.work_for_all()
        self.assertEqual(self.stand_in.ending, 'done')
        self.assertEqual(self.recordings(), [(ME, ACE_START), (ME, CLUTCH_START), (ZYR0, 1440 - 320), (MIHU, 5100 - 320)])
        self.assertEqual(set(self.stand_in.ready), {
            ACE, CLUTCH, MONTAGE, self.ZYR0_3K, f'{ZYR0}/montage', self.MIHU_3K, f'{MIHU}/montage', 'team'})
        self.assertEqual({part for key, part in self.stand_in.files if key == 'team'}, {'wide', 'tall', 'poster'})
        # The player's own play goes first when a teammate had one in the same round.
        self.assertEqual(self.joined()[-1], [f'{ZYR0}/r01_3k', f'{ME}/{ACE}', f'{MIHU}/r02_3k', f'{ME}/{CLUTCH}'])
        self.assertFalse(self.folder.exists())

    def test_what_the_site_hears_on_the_way(self):
        self.work_for_all()
        self.assertEqual(self.stand_in.steps[4:], [
            {'kind': 'finding'}, {'kind': 'cutting', 'play': 1, 'plays': 2}, {'kind': 'cutting', 'play': 2, 'plays': 2},
            {'kind': 'montage'}])
        # Everyone's numbers, each from their own side, before the first play: also of those without one.
        self.assertEqual({who: [play['key'] for play in facts['plays']] for who, facts in self.stand_in.matches.items()},
                         {'': [ACE, CLUTCH], ZYR0: ['r01_3k'], MIHU: ['r02_3k'], D4N: []})
        self.assertEqual(self.stand_in.matches[ZYR0]['weapons'], [{'weapon': 'MP9', 'kills': 3}])

    def test_the_demo_is_read_once(self):
        self.work_for_all()
        self.assertEqual(sum('json' in args for args in self.commands.commands), 1)
        self.assertEqual([path for _, path in self.stand_in.calls].count('job0000000002/demo'), 0)

    def test_on_a_pc_that_did_not_do_the_players_own(self):
        self.stand_in.jobs.append(self.team_job())
        self.run_worker()
        self.assertEqual(self.recordings(), [(ZYR0, 1440 - 320), (MIHU, 5100 - 320), (ME, ACE_START), (ME, CLUTCH_START)])
        # The player has their own already: only the montage of the team is new for them.
        self.assertEqual({key for key in self.stand_in.ready if '/' not in key}, {'team'})
        self.assertEqual(len(self.joined()[-1]), 4)

    def test_steps_aside_for_someones_own_demo(self):
        def look(command, **options):
            self.stand_in.step_aside |= ZYR0 in command
            return FakeCommands.__call__(self.commands, command, **options)
        self.stand_in.jobs.append(self.team_job())
        Worker(self.settings, self.site, lambda _: mock.Mock(side_effect=look), lambda: False).run(once=True)
        # The play that was being recorded still gets there.
        self.assertEqual((self.stand_in.ending, set(self.stand_in.ready)), ('released', {self.ZYR0_3K, f'{ZYR0}/montage'}))
        self.assertTrue(self.folder.exists())

        self.stand_in.step_aside = False
        self.stand_in.jobs.append(self.team_job())
        self.run_worker()
        self.assertEqual(self.stand_in.ending, 'done')
        self.assertEqual([who for who, _ in self.recordings()].count(ZYR0), 1)

    def test_a_teammate_who_has_the_match_still_plays_in_the_montage(self):
        self.stand_in.have_match = {MIHU}
        self.work_for_all()
        self.assertEqual({key for key in self.stand_in.ready if MIHU in key}, set())
        self.assertIn(f'{MIHU}/r02_3k', self.joined()[-1])

    def test_a_teammate_who_brings_the_match_themselves_meanwhile(self):
        self.stand_in.no_longer_needed = {ZYR0}
        self.work_for_all()
        self.assertEqual((self.stand_in.ending, {key for key in self.stand_in.ready if ZYR0 in key}), ('done', set()))
        self.assertEqual(len(self.joined()[-1]), 4)

    def test_no_montage_of_one_player(self):
        self.commands.data['kills'] = [k for k in self.commands.data['kills'] if k['killerSteamId'] == ZYR0]
        self.commands.data['clutches'] = []
        self.stand_in.jobs.append(self.team_job(videos=[video('team')]))
        self.run_worker()
        self.assertEqual((self.stand_in.ending, set(self.stand_in.ready)), ('done', {self.ZYR0_3K, f'{ZYR0}/montage'}))

    def test_nobody_else_has_a_play(self):
        self.commands.data = whole_match()
        self.stand_in.jobs += [claim(DEMO), self.team_job(mates=[{'steamId': ZYR0, 'name': 'zyr0'}])]
        self.run_worker()
        self.assertEqual((self.stand_in.ending, set(self.stand_in.ready)), ('done', {ACE, CLUTCH, MONTAGE}))
        self.assertEqual(self.stand_in.matches[ZYR0]['plays'], [])

    def test_a_montage_of_the_team_the_site_already_has(self):
        self.stand_in.jobs.append(self.team_job(videos=[video(ACE, ready=True), video('team', ready=True)]))
        self.run_worker()
        self.assertEqual([who for who, _ in self.recordings()], [ZYR0, MIHU])

    def test_tries_again_from_there(self):
        self.commands.breaks_at = 5100 - 320
        self.stand_in.jobs.append(self.team_job())
        self.run_worker()
        self.assertEqual((self.stand_in.ending['again'], set(self.stand_in.ready)), (True, {self.ZYR0_3K, f'{ZYR0}/montage'}))

        self.commands.breaks_at = None
        self.stand_in.jobs.append(self.team_job(attempt=2))
        self.run_worker()
        self.assertEqual((self.stand_in.ending, [who for who, _ in self.recordings()].count(ZYR0)), ('done', 1))
        self.assertEqual(len(self.joined()[-1]), 4)

    def test_the_last_try_leaves_out_what_cannot_be_made(self):
        self.commands.breaks_at = 1440 - 320
        self.stand_in.jobs.append(self.team_job(lastAttempt=True))
        self.run_worker()
        self.assertEqual((self.stand_in.ending, set(self.stand_in.ready)), ('done', {self.MIHU_3K, f'{MIHU}/montage', 'team'}))
        self.assertEqual(self.joined()[-1], [f'{ME}/{ACE}', f'{MIHU}/r02_3k', f'{ME}/{CLUTCH}'])

    def test_the_last_try_with_nothing_to_show(self):
        self.commands.video_exit = 1
        self.stand_in.jobs.append(self.team_job(lastAttempt=True))
        self.run_worker()
        self.assertIn('None of the plays', self.stand_in.ending['error'])

    def test_the_last_page_and_the_picture(self):
        pages = {}

        def look(command, **options):
            args = [str(part) for part in command]
            if args[0] == 'node' and 'Summary' in args[4]:
                props = next(part for part in args if part.startswith('--props='))
                pages[args[4]] = json.loads(Path(props.removeprefix('--props=')).read_text(encoding='utf-8'))
            return FakeCommands.__call__(self.commands, command, **options)
        self.stand_in.jobs += [claim(DEMO), self.team_job()]
        Worker(self.settings, self.site, lambda _: mock.Mock(side_effect=look), lambda: False).run(once=True)
        page = pages['TeamSummary']
        self.assertEqual((page['map'], page['result'], page['score'], page['heading']), ('Dust II', 'Win', [2, 1], 'Team highlights'))
        self.assertEqual(page['players'], [
            {'name': 'frostbyte', 'kills': 8, 'adr': 82, 'highlights': [['R2', 'ACE'], ['R3', 'CLUTCH 1v3']]},
            {'name': 'zyr0', 'kills': 7, 'adr': 82, 'highlights': [['R1', '3K']]},
            {'name': 'mihu', 'kills': 3, 'adr': 82, 'highlights': [['R2', '3K']]}])
        # A teammate's play: the player's best one is the picture of their own montage.
        picture = next(args for args in reversed(self.commands.commands) if args[-1].endswith('poster.jpg'))
        self.assertIn(ZYR0, picture[picture.index('-i') + 1])


class MixTest(Base):
    """A montage a player put together from plays the site has already."""

    PLAYS = [('play2', 12.4, {'wide': b'wide of 2', 'tall': b'tall of 2', 'poster': b'jpg'}),
             ('play1', 20.5, {'wide': b'wide of 1', 'tall': b'tall of 1', 'poster': b'jpg'})]

    def setUp(self):
        super().setUp()
        self.stand_in.plays = {f'{name}/{part}': content for name, _, files in self.PLAYS for part, content in files.items()}
        self.listed = ''

    def join(self, does=None, **extra):
        self.stand_in.jobs.append(claim_mix(self.PLAYS, **extra))
        commands = mock.Mock(side_effect=does or self.look, last_words=self.commands.last_words)
        Worker(self.settings, self.site, lambda _output: commands, lambda: False).run(once=True)

    def look(self, command, **options):
        args = [str(part) for part in command]
        if 'concat' in args:
            self.listed = Path(args[args.index('-i') + 1]).read_text(encoding='utf-8')
        return self.commands(command, **options)

    @property
    def folder(self):
        return self.root / 'work/mix000000001'

    def test_joins_the_plays_in_the_players_order(self):
        self.join(siteAddress='clips.lenqj.ro')
        self.assertEqual((self.stand_in.ending, self.stand_in.steps), ('done', []))
        # The opening, the plays and the end. The site has its picture already.
        self.assertEqual(self.stand_in.ready, {'mix': 41.9})
        self.assertEqual(set(self.stand_in.files), {('mix', 'wide'), ('mix', 'tall')})
        wide = next(args for args in self.commands.commands if any('concat=n=' in part for part in args))
        inputs = [Path(wide[at + 1]) for at, part in enumerate(wide) if part == '-i']
        self.assertEqual([path.parent.name for path in inputs[1:-2]], ['play2', 'play1'])
        self.assertIn('concat=n=4:v=1:a=1', wide[wide.index('-filter_complex') + 1])
        self.assertEqual([Path(line.split("'")[1]).parent.name for line in self.listed.splitlines()], ['play2', 'play1'])
        # The game did not run for it, and nothing is made of a match there is none of.
        self.assertEqual((self.commands.recorded, [args[4] for args in self.commands.renders]), (0, ['Intro', 'Outro', 'Overlay']))
        self.assertFalse(self.folder.exists())

    def test_tries_again_from_there(self):
        self.commands.ffmpeg_exit = 1
        self.join()
        self.assertEqual((self.stand_in.ending['again'], self.stand_in.ready), (True, {}))
        self.assertIn('FFmpeg could not join', self.stand_in.ending['error'])

        self.commands.ffmpeg_exit = 0
        self.join(attempt=2)
        self.assertEqual((self.stand_in.ending, self.stand_in.ready), ('done', {'mix': 41.9}))
        # Its plays came once.
        self.assertEqual([path for _, path in self.stand_in.calls].count('job0000000001/plays/play1/wide'), 1)
        self.assertFalse(self.folder.exists())

    def test_a_montage_its_player_deletes_meanwhile(self):
        self.stand_in.trouble['tall'] = [lose_job]
        self.join()
        self.assertEqual((self.stand_in.ending, self.stand_in.ready), (None, {}))

    def test_stopped_by_hand(self):
        with self.assertRaises(KeyboardInterrupt):
            self.join(KeyboardInterrupt)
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
