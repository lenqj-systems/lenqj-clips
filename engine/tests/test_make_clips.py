import dataclasses
import json
import subprocess
import tempfile
import unittest
from compression import zstd
from pathlib import Path
from unittest import mock

import make_clips
import match_video
from tests.test_highlights import ME, THREE, match


class FakeCsdm:
    """Stands in for subprocess.run: writes the files the real CSDM would."""

    def __init__(self, data, video_exit=0, ffmpeg_exit=0):
        self.data = data
        self.video_exit = video_exit
        self.ffmpeg_exit = ffmpeg_exit
        self.recorded = 0
        self.assembled = 0
        self.renders = []

    def __call__(self, command, **kwargs):
        args = [str(a) for a in command]
        if Path(args[0]).stem == 'ffmpeg':
            self.assembled += 1
            Path(args[-1]).write_bytes(b'final')
            return subprocess.CompletedProcess(command, self.ffmpeg_exit)
        if args[0] == 'node':
            self.renders.append(args)
            Path(args[5]).write_bytes(b'asset')
        elif 'json' in args:
            out = Path(args[args.index('--output-folder') + 1])
            (out / 'match.json').write_text(json.dumps(self.data), encoding='utf-8')
        elif 'video' in args and 'resume' not in args:
            self.recorded += 1
            out = Path(args[args.index('--output') + 1]) / 'random-id'
            out.mkdir(parents=True)
            (out / 'sequence-1-tick-1-to-2.mp4').write_bytes(b'video')
            return subprocess.CompletedProcess(command, self.video_exit)
        return subprocess.CompletedProcess(command, 0)


class Base(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        (self.root / 'demos').mkdir()
        self.config = make_clips.Config(ME, self.root / 'demos', self.root / 'clips',
                                        Path('csdm.cmd'), self.root / 'videos')
        # Keeps the tests independent of "npm install" and of the real render cache.
        for name, value in (('CACHE_DIR', self.root / 'cache'), ('REMOTION', Path(__file__))):
            patch = mock.patch.object(match_video, name, value)
            patch.start()
            self.addCleanup(patch.stop)

    def videos(self):
        return sorted(p.name for p in self.config.videos_dir.rglob('*.mp4'))

    def demo(self, name='a.dem'):
        path = self.config.demos_dir / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(b'demo')
        return path

    def clips(self):
        return sorted(p.name for p in self.config.clips_dir.rglob('*.mp4'))


class FindDemosTest(Base):
    def test_nested_demo_and_archive_once(self):
        nested = self.demo('a.dem/a.dem')
        (self.config.demos_dir / 'a.dem.zst').write_bytes(zstd.compress(b'demo'))
        self.assertEqual(make_clips.find_demos(self.config.demos_dir), [nested])

    def test_unpacks_zst(self):
        (self.config.demos_dir / 'b.dem.zst').write_bytes(zstd.compress(b'demo'))
        [demo] = make_clips.find_demos(self.config.demos_dir)
        self.assertEqual((demo.name, demo.read_bytes()), ('b.dem', b'demo'))

    def test_broken_archive_skipped(self):
        (self.config.demos_dir / 'bad.dem.zst').write_bytes(b'half a file')
        good = self.demo()
        self.assertEqual(make_clips.find_demos(self.config.demos_dir), [good])


class ProcessTest(Base):
    def test_records_and_names_clip(self):
        self.demo()
        make_clips.run_once(self.config, run=FakeCsdm(match(THREE)), cs2_running=lambda: False)
        self.assertEqual(self.clips(), ['r12_3k.mp4'])

    def test_failed_recording_not_marked_done(self):
        fake = FakeCsdm(match(THREE), video_exit=1)
        failed = make_clips.run_once(self.config, run=fake, cs2_running=lambda: False) \
            if self.demo() else None
        self.assertEqual(failed, 1)
        self.assertEqual(self.clips(), [])
        self.assertEqual(make_clips.load_done(self.config), {})

    def test_no_moments_marked_done(self):
        self.demo()
        make_clips.run_once(self.config, run=FakeCsdm(match()), cs2_running=lambda: False)
        self.assertEqual(make_clips.load_done(self.config), {'a.dem': []})

    def test_done_demo_not_processed_again(self):
        self.demo()
        fake = FakeCsdm(match(THREE))
        for _ in range(2):
            make_clips.run_once(self.config, run=fake, cs2_running=lambda: False)
        self.assertEqual(fake.recorded, 1)

    def test_existing_clip_skipped(self):
        demo = self.demo()
        fake = FakeCsdm(match(THREE))
        make_clips.process_demo(self.config, demo, run=fake, cs2_running=lambda: False)
        make_clips.process_demo(self.config, demo, run=fake, cs2_running=lambda: False)
        self.assertEqual(fake.recorded, 1)

    def test_cs2_running_aborts(self):
        demo = self.demo()
        fake = FakeCsdm(match(THREE))
        with self.assertRaisesRegex(RuntimeError, 'CS2'):
            make_clips.process_demo(self.config, demo, run=fake, cs2_running=lambda: True)
        self.assertEqual(fake.recorded, 0)


class VideoTest(Base):
    def once(self, fake):
        return make_clips.run_once(self.config, run=fake, cs2_running=lambda: False)

    def test_video_per_match(self):
        self.demo()
        self.once(FakeCsdm(match(THREE)))
        self.assertEqual(self.videos(), ['2026-12-07_de_dust2_4fd7d0.mp4'])

    def test_accent_colour_reaches_every_animation(self):
        self.demo()
        self.config = dataclasses.replace(self.config, accent='#E11D2A')
        fake = FakeCsdm(match(THREE))
        self.once(fake)
        self.assertEqual(len(fake.renders), 4)
        for args in fake.renders[:3]:
            self.assertIn('--props={"accent": "#E11D2A", "address": "lenqj.ro"}', args)
            self.assertTrue(Path(args[5]).name.startswith('E11D2A-'))

    def test_done_demo_gets_video_without_rerecording(self):
        self.demo()
        fake = FakeCsdm(match(THREE))
        self.once(fake)
        next(self.config.videos_dir.glob('*.mp4')).unlink()
        self.once(fake)
        self.assertEqual((fake.recorded, fake.assembled, len(self.videos())), (1, 2, 1))

    def test_failed_assembly_leaves_no_video(self):
        self.demo()
        self.assertEqual(self.once(FakeCsdm(match(THREE), ffmpeg_exit=1)), 1)
        self.assertEqual(self.videos(), [])
        self.assertEqual(make_clips.load_done(self.config), {})

    def test_clip_data_saved_and_backfilled(self):
        self.demo()
        fake = FakeCsdm(match(THREE))
        self.once(fake)
        info = next(self.config.clips_dir.rglob('r12_3k.json'))
        data = json.loads(info.read_text(encoding='utf-8'))
        self.assertEqual((len(data['kills']), data['match']['demo'], data['match']['map']),
                         (3, 'a.dem', 'de_dust2'))
        info.unlink()
        self.once(fake)
        self.assertTrue(info.exists())
        self.assertEqual((fake.recorded, fake.assembled), (1, 1))

    def test_no_moments_no_video(self):
        self.demo()
        fake = FakeCsdm(match())
        self.once(fake)
        self.once(fake)
        self.assertEqual((fake.assembled, self.videos()), (0, []))


class StableTest(Base):
    def test_growing_file_waits(self):
        demo = self.demo()

        def grow(_seconds):
            demo.write_bytes(demo.read_bytes() + b'more')

        self.assertEqual(make_clips.stable_snapshot(self.config.demos_dir, sleep=grow), False)
        self.assertEqual(make_clips.stable_snapshot(self.config.demos_dir, sleep=lambda s: None), True)


if __name__ == '__main__':
    unittest.main()
