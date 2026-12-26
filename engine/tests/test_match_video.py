import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import match_video
from highlights import Moment, find_moments
from match_video import build_summary, build_video
from tests.test_highlights import ME, THREE, match
from tests.test_web_video import FFMPEG, FFPROBE


class SummaryTest(unittest.TestCase):
    def test_summary_win(self):
        data = match(THREE)
        self.assertEqual(build_summary(data, ME, find_moments(data, ME)), {
            'map': 'de_dust2', 'result': 'Victorie', 'score': [13, 10], 'player': 'player1',
            'kills': 16, 'deaths': 18, 'assists': 6, 'headshots': 68, 'adr': 82,
            'highlights': [['R12', '3K']],
        })

    def test_summary_loss_and_draw(self):
        data = match()
        data['teamA']['score'] = 16
        self.assertEqual(build_summary(data, ME, [])['result'], 'Înfrângere')
        self.assertEqual(build_summary(data, ME, [])['score'], [13, 16])
        data['teamA']['score'] = 13
        self.assertEqual(build_summary(data, ME, [])['result'], 'Egal')

    def test_highlight_labels(self):
        moment = Moment(19, ('ace', 'clutch1v3'), 0, 1)
        self.assertEqual(build_summary(match(), ME, [moment])['highlights'],
                         [['R19', 'ACE + CLUTCH 1v3']])


@unittest.skipUnless(FFMPEG and Path(FFPROBE).exists(), 'needs FFmpeg')
class RealFfmpegTest(unittest.TestCase):
    """The real joining. Only the animations are plain colours, half a second long."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        for name, value in (('CACHE_DIR', self.folder / 'cache'), ('REMOTION', Path(__file__)),
                            ('INTRO_SECONDS', 0.5), ('SUMMARY_SECONDS', 0.5), ('OUTRO_SECONDS', 0.5)):
            patch = mock.patch.object(match_video, name, value)
            patch.start()
            self.addCleanup(patch.stop)
        self.clips = [self.paint(f'clip{n}.mp4', 'testsrc2=size=1920x1080:rate=60:duration=1',
                                 '-f', 'lavfi', '-i', 'sine=duration=1') for n in (1, 2)]
        self.rendered = []

    def paint(self, target, source, *more):
        target = self.folder / target
        subprocess.run([FFMPEG, '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', source, *more, '-pix_fmt',
                        'rgba' if target.suffix == '.png' else 'yuv420p', target], check=True)
        return target

    def run_for_real(self, command, **_):
        if command[0] != 'node':
            return subprocess.run(command)
        target = Path(command[5])
        self.rendered.append(command[4])
        self.paint(target, 'color=black:size=1920x1080:rate=60:duration=0.5',
                   *(['-frames:v', '1'] if target.suffix == '.png' else []))
        return subprocess.CompletedProcess(command, 0)

    def seconds(self, summary):
        target = self.folder / 'montage' / 'wide.mp4'
        build_video(self.clips, summary, target, FFMPEG, self.run_for_real, rate=('-crf', '40'))
        said = subprocess.run([FFPROBE, '-v', 'error', '-show_format', '-show_streams', '-of', 'json', target],
                              capture_output=True, check=True)
        data = json.loads(said.stdout)
        self.assertEqual([stream['codec_type'] for stream in data['streams']], ['video', 'audio'])
        target.unlink()
        return float(data['format']['duration'])

    def test_with_and_without_a_last_page(self):
        self.assertAlmostEqual(self.seconds(build_summary(match(), ME, [])), 3.5, delta=0.1)
        self.assertAlmostEqual(self.seconds(None), 3, delta=0.1)
        self.assertEqual(self.rendered, ['Intro', 'Outro', 'Overlay', 'Summary'])


if __name__ == '__main__':
    unittest.main()
