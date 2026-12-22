import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

import make_clips
from web_video import Encoder, encode_play, join_tall, take_picture

FFMPEG = shutil.which('ffmpeg') or (make_clips.FFMPEG if make_clips.FFMPEG.exists() else None)
FFPROBE = shutil.which('ffprobe') or (FFMPEG and Path(FFMPEG).with_name('ffprobe.exe'))


class FakeFfmpeg:
    def __init__(self, exit_code=0, writes=b'video'):
        self.exit_code = exit_code
        self.writes = writes
        self.commands = []

    def __call__(self, command, **_):
        self.commands.append([str(part) for part in command])
        Path(command[-1]).write_bytes(self.writes)
        return subprocess.CompletedProcess(command, self.exit_code)


class Base(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name) / "it's a folder"
        self.folder.mkdir()
        self.clip = self.folder / 'clip.mp4'


class WebVideoTest(Base):
    def test_three_files_made_once(self):
        fake = FakeFfmpeg()
        for _ in range(2):
            files = encode_play(Encoder('ffmpeg', fake), self.clip, 3.25, self.folder / 'site')
        self.assertEqual({part: path.name for part, path in files.items()},
                         {'wide': 'wide.mp4', 'tall': 'tall.mp4', 'poster': 'poster.jpg'})
        self.assertEqual(len(fake.commands), 3)
        self.assertIn('3.250', fake.commands[2])

    def test_what_goes_wrong_leaves_nothing_behind(self):
        for fake in (FakeFfmpeg(exit_code=1), FakeFfmpeg(writes=b'')):
            with self.assertRaisesRegex(RuntimeError, 'poster.jpg'):
                take_picture(Encoder('ffmpeg', fake), self.clip, 1, self.folder)
            self.assertEqual(list(self.folder.iterdir()), [])


@unittest.skipUnless(FFMPEG and Path(FFPROBE).exists(), 'needs FFmpeg')
class RealFfmpegTest(Base):
    def setUp(self):
        super().setUp()
        # Two seconds, as CS Demo Manager would record them.
        subprocess.run([FFMPEG, '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=1920x1080:rate=60:duration=2',
                        '-f', 'lavfi', '-i', 'sine=duration=2', '-c:v', 'libx264', '-preset', 'ultrafast',
                        '-pix_fmt', 'yuv420p', '-c:a', 'aac', self.clip], check=True)
        self.encoder = Encoder(FFMPEG, subprocess.run)

    def look(self, path):
        said = subprocess.run([FFPROBE, '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path],
                              capture_output=True, check=True)
        data = json.loads(said.stdout)
        video = next(s for s in data['streams'] if s['codec_type'] == 'video')
        return {'size': (video['width'], video['height']), 'streams': len(data['streams']),
                'seconds': round(float(data['format'].get('duration', 0)))}

    def test_the_real_thing(self):
        files = encode_play(self.encoder, self.clip, 1, self.folder / 'site')
        self.assertEqual(self.look(files['wide']), {'size': (1920, 1080), 'streams': 2, 'seconds': 2})
        self.assertEqual(self.look(files['tall']), {'size': (1080, 1920), 'streams': 2, 'seconds': 2})
        self.assertEqual(self.look(files['poster'])['size'], (1280, 720))
        joined = join_tall(self.encoder, [files['tall']] * 3, self.folder / 'montage')
        self.assertEqual(self.look(joined), {'size': (1080, 1920), 'streams': 2, 'seconds': 6})


if __name__ == '__main__':
    unittest.main()
