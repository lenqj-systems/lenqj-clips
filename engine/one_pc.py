"""The site and the engine together, on the one PC that has CS2. start.py in the folder above runs it.

It says what the PC still needs, gets the rest ready, starts the site's server and opens the site, then
works as its engine until Ctrl+C. Nothing has to be filled in: it reads the server's settings itself.
"""

import logging
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
import webbrowser
from contextlib import contextmanager

import make_clips
import platform_worker

ENGINE = make_clips.PROJECT_DIR
SERVER, APP, ANIMATIONS = ENGINE.parent / 'server', ENGINE.parent / 'app', ENGINE / 'video'
NODE, CSDM = (22, 18), (3, 21, 1)
# What "npm start" runs in server/, but it also stops by itself when this program does.
START_SERVER = ('node', '--env-file-if-exists=.env', 'src/main.ts', '--until-input-ends')
IS_WINDOWS = sys.platform == 'win32'
# How long the server gets to answer, and to finish what it is doing when all stops.
PATIENCE_SEC, FAREWELL_SEC = 60, 10


def version(program):
    """The version a program says it has, as numbers. Nothing when it is not there."""
    try:
        said = subprocess.run([program, '--version'], stdin=subprocess.DEVNULL, capture_output=True, text=True,
                              errors='replace', timeout=PATIENCE_SEC).stdout
    except (OSError, subprocess.TimeoutExpired):
        return ()
    numbers = re.search(r'\d+(?:\.\d+)+', said)
    return tuple(map(int, numbers[0].split('.'))) if numbers else ()


def needs(csdm):
    """What only the person at this PC can bring, all of it at once."""
    needed = []
    if version('node') < NODE or not shutil.which('npm'):
        needed.append('Node.js 22.18 or later, from https://nodejs.org')
    if version(csdm) < CSDM:
        needed.append(f'CS Demo Manager 3.21.1 or later, from https://cs-demo-manager.com (looked for {csdm})')
    if not make_clips.is_running('steam.exe'):
        needed.append('Steam, open and signed in')
    return needed


def is_fresh(made, sources):
    """Whether something is there and newer than everything it is made from."""
    if not made.exists():
        return False
    files = (file for source in sources for file in (source, *source.rglob('*')))
    return made.stat().st_mtime >= max(file.stat().st_mtime for file in files)


def get_ready():
    """What this folder can do for itself: the packages, the server's settings and the built site."""
    for folder in (SERVER, APP, ANIMATIONS):
        # npm writes the first file when it is done, from the second.
        if not is_fresh(folder / 'node_modules/.package-lock.json', [folder / 'package-lock.json']):
            logging.info('Installing the packages of %s', folder.relative_to(ENGINE.parent))
            _run([shutil.which('npm'), 'ci', '--no-audit', '--no-fund'], folder)
    if not (SERVER / '.env').exists():
        # It prints the token too, for an engine on another PC.
        _run(['node', 'scripts/setup.ts'], SERVER, stdout=subprocess.DEVNULL)
    made = ('node_modules', 'dist', 'dist-live')
    if not is_fresh(APP / 'dist-live/index.html', [item for item in APP.iterdir() if item.name not in made]):
        logging.info('Building the site')
        # Only what goes wrong: otherwise it lists every file it makes.
        _run([shutil.which('npm'), 'run', '--silent', 'build:live', '--', '--logLevel', 'warn'], APP)


def _run(command, folder, **options):
    if subprocess.run(command, cwd=folder, **options).returncode != 0:
        raise SystemExit('That did not work. The lines above say why.')


def read_env(path):
    """The settings in server/.env."""
    lines = (line.partition('=') for line in path.read_text(encoding='utf-8').splitlines()
             if not line.startswith('#'))
    return {name.strip(): value.strip() for name, _, value in lines if value.strip()}


def answers(address):
    try:
        urllib.request.urlopen(address, timeout=5).close()
    except urllib.error.HTTPError:
        return True
    except OSError:
        return False
    return True


@contextmanager
def running_site(address):
    """The site's server, for as long as the block runs."""
    if answers(address):
        raise SystemExit(f'Something already runs on {address}. Close it, then start again.')
    # In a group of its own, so Ctrl+C reaches only the engine: that still has a demo to give back to the site.
    group = {'creationflags': subprocess.CREATE_NEW_PROCESS_GROUP} if IS_WINDOWS else {'process_group': 0}
    server = subprocess.Popen(START_SERVER, cwd=SERVER, stdin=subprocess.PIPE, **group)
    try:
        deadline = time.monotonic() + PATIENCE_SEC
        while not answers(address):
            if server.poll() is not None:
                raise SystemExit('The site could not start. The lines above say why.')
            if time.monotonic() > deadline:
                raise SystemExit(f'The site does not answer on {address}.')
            time.sleep(0.2)
        yield
    finally:
        server.stdin.close()
        try:
            server.wait(FAREWELL_SEC)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait()


def main():
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(message)s')
    if not IS_WINDOWS:
        raise SystemExit('This needs the Windows PC that has CS2. server/README.md says how to run the site elsewhere.')
    config = ENGINE / 'config.ini'
    if needed := needs(make_clips.csdm_path(make_clips.read_section(config, 'Highlights', optional=True))):
        raise SystemExit('\n- '.join(['This PC still needs:', *needed]))
    try:
        get_ready()
        env = read_env(SERVER / '.env')
        # Not "localhost": Windows tries that over IPv6 first, which costs every request two seconds.
        address = f'http://127.0.0.1:{env.get("PORT", 8787)}'
        settings = platform_worker.load_settings(config, address, env.get('WORKER_TOKEN', ''))
        with running_site(address):
            site = env.get('PUBLIC_URL', address)
            logging.info('LENQJ is open on %s (Ctrl+C stops it)', site)
            logging.info('Sign in with Steam and upload a demo you played in. CS2 opens here to record it: '
                         'leave this PC alone until it closes.')
            webbrowser.open(site)
            return platform_worker.work(settings)
    except KeyboardInterrupt:
        return 0
