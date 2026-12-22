import bz2
import errno
import gzip
import io
import tempfile
import unittest
import zipfile
from compression import zstd
from pathlib import Path
from unittest import mock

import demo_files
from demo_files import NotADemo, open_demo, safe_name, write_whole

DEMO = b'PBDEMS2\0' + b'match' * 100


class SafeNameTest(unittest.TestCase):
    def test_usual_names_stay(self):
        for name in ('match730_003751234_0123.dem', '1-e1d60431-30f8-43d3-9985-0135500a7a97-1-1.dem',
                     '2026-12-07_20-15-00_12_de_inferno_teamA_vs_teamB.dem'):
            self.assertEqual(safe_name(name), name)

    def test_nothing_a_command_line_would_read(self):
        for name in ('a&calc.dem', 'a|b.dem', '%PATH%.dem', 'a^"b.dem', 'a b.dem', '..\\..\\evil.dem',
                     '../evil.dem', '--output.dem', 'mişto.dem', 'a\nb.dem', '$(id).dem', '`id`.dem'):
            self.assertRegex(safe_name(name), r'^[A-Za-z0-9_-][A-Za-z0-9._-]*\.dem$', name)
            self.assertNotIn('..\\', safe_name(name))
        self.assertEqual(safe_name('a&calc.dem'), 'a.calc.dem')

    def test_always_a_name(self):
        self.assertEqual([safe_name(n) for n in ('', '.dem', '....dem', 'MATCH.DEM', 'con.dem', 'match')],
                         ['demo.dem', 'demo.dem', 'demo.dem', 'MATCH.dem', 'demo-con.dem', 'match.dem'])
        self.assertLess(len(safe_name('x' * 300)), 120)


class OpenDemoTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)

    def open(self, content, name):
        upload = self.folder / 'upload'
        upload.write_bytes(content)
        place = self.folder / 'demo'
        place.mkdir(exist_ok=True)
        return open_demo(upload, name, place)

    def zip(self, files):
        packed = io.BytesIO()
        with zipfile.ZipFile(packed, 'w', zipfile.ZIP_DEFLATED) as archive:
            for name, content in files.items():
                archive.writestr(name, content)
        return packed.getvalue()

    def test_every_way_a_demo_comes(self):
        ways = {'a.dem': DEMO, 'b.dem.gz': gzip.compress(DEMO), 'c.dem.bz2': bz2.compress(DEMO),
                'd.dem.zst': zstd.compress(DEMO),
                'e.zip': self.zip({'__MACOSX/._e.dem': b'mac', 'folder/e.dem': DEMO, 'note.txt': b'gg'})}
        for name, content in ways.items():
            demo = self.open(content, name)
            self.assertEqual((demo.name, demo.read_bytes()), (f'{name[0]}.dem', DEMO), name)
            self.assertFalse((self.folder / 'upload').exists())

    def test_what_is_not_a_demo(self):
        ways = {'csgo.dem': b'HL2DEMO\0' + DEMO, 'text.dem': b'hello', 'cut.dem.gz': gzip.compress(DEMO)[:-12],
                'fake.dem.gz': DEMO, 'fake.dem.bz2': b'BZh9 not really', 'fake.dem.zst': b'\x28\xb5\x2f\xfd..',
                'fake.zip': b'PK\3\4 not really', 'empty.zip': self.zip({'note.txt': b'gg'}),
                'text.dem.zst': zstd.compress(b'hello')}
        for name, content in ways.items():
            with self.subTest(name), self.assertRaises(NotADemo):
                self.open(content, name)

    def test_an_archive_that_grows_without_end(self):
        with mock.patch.object(demo_files, 'MAX_DEMO_BYTES', 1000), self.assertRaises(NotADemo):
            write_whole(io.BytesIO(DEMO * 10), self.folder / 'a.dem', limit=1000)
        self.assertEqual(list(self.folder.iterdir()), [])

    def test_a_full_disk_is_not_the_demos_fault(self):
        full = OSError(errno.ENOSPC, 'No space left on device')
        with mock.patch.object(demo_files, 'write_whole', side_effect=full), self.assertRaises(OSError) as caught:
            self.open(gzip.compress(DEMO), 'a.dem.gz')
        self.assertEqual(caught.exception.errno, errno.ENOSPC)


if __name__ == '__main__':
    unittest.main()
