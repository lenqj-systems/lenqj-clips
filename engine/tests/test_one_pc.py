import contextlib
import os
import socket
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.request
from pathlib import Path
from unittest import mock

import one_pc
import platform_worker

TOKEN = 'a-token-that-is-long-enough-0123456789'
NOW = time.time()
# What stands in for the site's server: it answers on the port it is given until its input ends.
SERVER = '''
import http.server, sys, threading
http.server.SimpleHTTPRequestHandler.log_message = lambda *_: None
server = http.server.HTTPServer(("127.0.0.1", int(sys.argv[1])), http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
sys.stdin.read()
'''


def free_port():
    with socket.socket() as free:
        free.bind(('127.0.0.1', 0))
        return free.getsockname()[1]


class Base(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.change(one_pc, ENGINE=self.root / 'engine', SERVER=self.root / 'server', APP=self.root / 'app',
                    ANIMATIONS=self.root / 'engine/video', IS_WINDOWS=True)

    def change(self, where, **values):
        for name, value in values.items():
            patch = mock.patch.object(where, name, value)
            patch.start()
            self.addCleanup(patch.stop)

    def write(self, name, text='', age=0):
        """A file of the project, last changed this many minutes ago."""
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding='utf-8')
        for changed in (path, *path.parents[:len(path.relative_to(self.root).parts) - 1]):
            os.utime(changed, (NOW - age * 60, NOW - age * 60))
        return path


class NeedsTest(Base):
    def on_a_pc_with(self, node=(22, 18, 0), csdm=(3, 21, 1), npm='npm.cmd', running=('steam.exe',)):
        versions = {'node': node, 'csdm.cmd': csdm}
        self.change(one_pc, version=lambda program: versions[program])
        self.change(one_pc.shutil, which=lambda _: npm)
        self.change(one_pc.make_clips, is_running=lambda program: program in running)
        return [line.split(',')[0] for line in one_pc.needs('csdm.cmd')]

    def test_everything_is_there(self):
        self.assertEqual(self.on_a_pc_with(), [])
        self.assertEqual(self.on_a_pc_with(node=(24, 1, 0), csdm=(4, 0, 0)), [])

    def test_everything_missing_is_said_at_once(self):
        self.assertEqual(self.on_a_pc_with(node=(), csdm=(), running=()),
                         ['Node.js 22.18 or later', 'CS Demo Manager 3.21.1 or later', 'Steam'])

    def test_too_old(self):
        self.assertEqual(self.on_a_pc_with(node=(22, 9, 0)), ['Node.js 22.18 or later'])
        self.assertEqual(self.on_a_pc_with(npm=None), ['Node.js 22.18 or later'])
        self.assertEqual(self.on_a_pc_with(csdm=(3, 9, 5)), ['CS Demo Manager 3.21.1 or later'])

    def test_version(self):
        self.assertEqual(one_pc.version(sys.executable), sys.version_info[:3])
        self.assertEqual(one_pc.version(self.root / 'csdm.cmd'), ())


class GetReadyTest(Base):
    def setUp(self):
        super().setUp()
        self.ran = []
        self.change(one_pc.shutil, which=lambda name: f'{name}.cmd')
        self.change(one_pc.subprocess, run=self.run_)
        for folder in ('server', 'app', 'engine/video'):
            self.write(f'{folder}/package-lock.json', age=60)
        self.write('app/src/pages/Home.tsx', age=60)
        self.write('app/index.html', age=60)

    def run_(self, command, cwd, **_):
        folder = cwd.relative_to(self.root).as_posix()
        what = 'build:live' if 'build:live' in command else command[1]
        self.ran.append(f'{folder}: {what}')
        made = {'ci': 'node_modules/.package-lock.json', 'build:live': 'dist-live/index.html', 'scripts/setup.ts': '.env'}
        self.write(f'{folder}/{made[what]}', age=30)
        return subprocess.CompletedProcess(command, 0)

    def get_ready(self):
        self.ran.clear()
        one_pc.get_ready()
        return self.ran

    def test_the_first_start(self):
        self.assertEqual(self.get_ready(), ['server: ci', 'app: ci', 'engine/video: ci', 'server: scripts/setup.ts',
                                            'app: build:live'])

    def test_the_next_start_has_nothing_to_do(self):
        self.get_ready()
        self.assertEqual(self.get_ready(), [])

    def test_after_an_update(self):
        self.get_ready()
        self.write('app/src/pages/Home.tsx', 'new', age=10)
        self.write('server/package-lock.json', 'new', age=10)
        self.assertEqual(self.get_ready(), ['server: ci', 'app: build:live'])

    def test_after_a_page_was_deleted(self):
        self.get_ready()
        self.write('app/src/pages/Old.tsx', age=10).unlink()
        self.assertEqual(self.get_ready(), ['app: build:live'])

    def test_a_step_that_fails(self):
        self.change(one_pc.subprocess, run=lambda command, **_: subprocess.CompletedProcess(command, 1))
        with self.assertRaisesRegex(SystemExit, 'did not work'):
            one_pc.get_ready()


class RunningSiteTest(Base):
    def setUp(self):
        super().setUp()
        one_pc.SERVER.mkdir()
        # The rest of these tests runs on whatever computer it is on.
        self.change(one_pc, IS_WINDOWS=sys.platform == 'win32')
        self.port = free_port()
        self.address = f'http://127.0.0.1:{self.port}'
        self.serve(SERVER)

    def serve(self, code):
        self.change(one_pc, START_SERVER=(sys.executable, '-c', code, str(self.port)))

    def test_it_runs_as_long_as_the_engine_does(self):
        with one_pc.running_site(self.address):
            self.assertEqual(urllib.request.urlopen(self.address).status, 200)
        self.assertFalse(one_pc.answers(self.address))

    def test_it_stops_when_the_engine_breaks(self):
        with self.assertRaises(ZeroDivisionError), one_pc.running_site(self.address):
            raise ZeroDivisionError
        self.assertFalse(one_pc.answers(self.address))

    def test_a_server_that_cannot_start(self):
        self.serve('import sys; sys.exit(1)')
        with self.assertRaisesRegex(SystemExit, 'could not start'), one_pc.running_site(self.address):
            self.fail('It has no site to work for.')

    def test_a_server_nobody_can_reach(self):
        self.serve('import sys; sys.stdin.read()')
        self.change(one_pc, PATIENCE_SEC=0.3)
        with self.assertRaisesRegex(SystemExit, 'does not answer'), one_pc.running_site(self.address):
            self.fail('It has no site to work for.')

    def test_a_server_that_does_not_stop(self):
        self.serve(SERVER.replace('sys.stdin.read()', 'import time; time.sleep(60)'))
        self.change(one_pc, FAREWELL_SEC=0.3)
        with one_pc.running_site(self.address):
            pass
        self.assertFalse(one_pc.answers(self.address))

    def test_something_else_is_there_already(self):
        with one_pc.running_site(self.address):
            with self.assertRaisesRegex(SystemExit, 'already runs'), one_pc.running_site(self.address):
                self.fail('Two servers cannot share an address.')
            self.assertTrue(one_pc.answers(self.address))


class MainTest(Base):
    def setUp(self):
        super().setUp()
        self.opened = []
        self.worked = []
        self.missing = []

        @contextlib.contextmanager
        def running_site(address):
            self.opened.append(address)
            yield

        self.change(one_pc, needs=lambda _: self.missing, get_ready=lambda: None, running_site=running_site)
        self.change(one_pc.webbrowser, open=self.opened.append)
        self.change(platform_worker, work=self.work, REMOTION=Path(__file__))
        self.change(platform_worker.shutil, which=lambda name: name)
        self.change(one_pc.make_clips, find_csdm=lambda _: Path('csdm.cmd'))

    def work(self, settings):
        self.worked.append((settings.server, settings.token, settings.accent))
        return 0

    def test_nothing_to_fill_in(self):
        self.write('server/.env', f'# The address\nPUBLIC_URL=http://localhost:8787\nPORT=8787\nTRUST_PROXY=\nWORKER_TOKEN={TOKEN}\n')
        self.assertEqual(one_pc.main(), 0)
        self.assertEqual(self.worked, [('http://127.0.0.1:8787', TOKEN, '#FF0000')])
        self.assertEqual(self.opened, ['http://127.0.0.1:8787', 'http://localhost:8787'])

    def test_the_owners_own_settings_stay(self):
        self.write('server/.env', f'PUBLIC_URL=https://clips.lenqj.ro\nPORT=9000\nWORKER_TOKEN={TOKEN}\n')
        self.write('engine/config.ini', '[Highlights]\nsteam_id =\n[Platform]\naccent_color = #00AAFF\n')
        self.assertEqual(one_pc.main(), 0)
        self.assertEqual(self.worked, [('http://127.0.0.1:9000', TOKEN, '#00AAFF')])
        self.assertEqual(self.opened[-1], 'https://clips.lenqj.ro')

    def test_a_pc_that_still_needs_something(self):
        self.missing = ['Steam, open and signed in']
        with self.assertRaisesRegex(SystemExit, 'still needs:\n- Steam'):
            one_pc.main()
        self.assertEqual((self.opened, self.worked), ([], []))

    def test_only_windows_has_cs2_to_record(self):
        self.change(one_pc, IS_WINDOWS=False)
        with self.assertRaisesRegex(SystemExit, 'Windows'):
            one_pc.main()


if __name__ == '__main__':
    unittest.main()
