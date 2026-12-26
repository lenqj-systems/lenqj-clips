"""A stand-in for the site: a small HTTP server on this PC that keeps the real one's rules.

The real ones are in server/src/worker/routes.ts.
"""

import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

TOKEN = 'a-token-for-tests'
LEASE = 'a-lease-for-tests'


def claim(content=b'', /, **extra):
    """What the site says when it gives a demo to work on."""
    return {'id': 'job0000000001', 'kind': 'demo', 'lease': LEASE, 'heartbeatSec': 20, 'attempt': 1,
            'lastAttempt': False, 'gameId': 'cs2', 'player': {'steamId': '76561190000000001', 'name': 'frostbyte'},
            'videos': [], 'demo': {'id': 'demo00000001', 'fileName': 'match730_0123.dem', 'sizeBytes': len(content),
                                   'date': '2026-12-07T09:45:05.000Z'}, **extra}


def claim_mix(plays, /, **extra):
    """What the site says when it gives a montage to join. `plays` are those of `StandInSite.plays`, in order."""
    return {**{key: value for key, value in claim().items() if key not in ('gameId', 'player', 'demo')},
            'kind': 'montage', 'montage': {'id': 'mix000000001', 'title': 'Cold nights'},
            'plays': [{'id': name, 'durationSec': seconds, 'files': {part: len(content) for part, content in files.items()}}
                      for name, seconds, files in plays],
            'videos': [{'key': 'mix', 'ready': False, 'parts': ['poster']}], **extra}


def video(key, ready=False):
    """What the site says of a video it knows about."""
    return {'key': key, 'ready': ready, 'parts': []}


class StandInSite:
    def __init__(self, test, demo=b''):
        self.demo = demo
        # The files of plays the site has already: {'play1/wide': b'...'}.
        self.plays = {}
        self.jobs = []
        # The kind of the job that was given last.
        self.kind = None
        # Whether the teammates' plays come after the player's own.
        self.team_next = False
        # Who already has the match: '' for the player of the demo, a Steam ID for a teammate.
        self.have_match = set()
        # Teammates who upload the match themselves while their videos are on the way.
        self.no_longer_needed = set()
        self.step_aside = False
        self.calls = []
        self.steps = []
        self.heartbeats = 0
        # What was sent. A teammate's start with their Steam ID: 'r02_ace' is the player's own play,
        # '76561190000000002/r02_ace' a teammate's.
        self.matches = {}
        self.files = {}
        self.ready = {}
        self.ending = None
        # What goes wrong, by the last word of the address: a list of what to do instead, in turn.
        self.trouble = {}
        self._server = ThreadingHTTPServer(('127.0.0.1', 0), _handler(self))
        self._server.daemon_threads = True
        threading.Thread(target=self._server.serve_forever, args=(0.01,), daemon=True).start()
        test.addCleanup(self._server.server_close)
        test.addCleanup(self._server.shutdown)
        self.address = f'http://127.0.0.1:{self._server.server_port}'

    @property
    def match(self):
        return self.matches.get('')

    def sent(self, key, part):
        return bytes(self.files.get((key, part), b''))


def away(handler, _body):
    """The site is being restarted: a proxy in front of it answers."""
    handler.answer(502, raw=b'<h1>Bad gateway</h1>')


def hang_up(handler, _body):
    handler.close_connection = True


def lose_job(handler, _body):
    handler.answer(409, {'error': {'code': 'lost-job'}})


def refuse(status, code, **details):
    return lambda handler, _body: handler.answer(status, {'error': {'code': code, **details}})


def redirect(address):
    return lambda handler, _body: handler.answer(301, headers={'Location': address})


def break_off(after):
    """The line drops in the middle of a file, in either direction."""
    def drop(handler, body):
        if handler.command == 'PUT':
            handler.keep(body[:after])
            handler.close_connection = True
        else:
            handler.send_file(after)
    return drop


def _handler(site):
    class Handler(BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'

        def log_message(self, *_):
            pass

        def answer(self, status, data=None, headers=None, raw=b''):
            body = json.dumps(data).encode() if data is not None else raw
            self.send_response(status)
            for name, value in {**(headers or {}), 'Content-Length': len(body)}.items():
                self.send_header(name, value)
            self.end_headers()
            self.wfile.write(body)

        def send_file(self, end=None):
            """The demo, or .../plays/<id>/<part>. With an `end` the line drops there."""
            words = urlsplit(self.path).path.split('/')
            content = site.demo if words[-1] == 'demo' else site.plays['/'.join(words[-2:])]
            start = int(self.headers.get('Range', 'bytes=0-').removeprefix('bytes=').rstrip('-'))
            rest = content[start:]
            self.send_response(206)
            self.send_header('Content-Length', str(len(rest)))
            self.end_headers()
            self.wfile.write(rest[:end])
            self.close_connection = end is not None

        def video(self, address):
            """.../players/<Steam ID>/videos/<key>/<part> is about '<Steam ID>/<key>' and that part of it."""
            words = address.split('/')
            whose = f'{words[-4]}/' if words[-5] == 'players' else ''
            return whose + words[-2], words[-1]

        def keep(self, body):
            """Adds a part to a file. None when it does not start where the file ends."""
            url = urlsplit(self.path)
            offset = int(parse_qs(url.query)['offset'][0])
            file = site.files.setdefault(self.video(url.path), bytearray())
            if offset == 0:
                file.clear()
            if offset != len(file):
                return None
            file += body
            return len(file)

        def handle_it(self):
            url = urlsplit(self.path)
            word = url.path.rsplit('/', 1)[-1]
            body = self.rfile.read(int(self.headers.get('Content-Length') or 0))
            site.calls.append((self.command, url.path.removeprefix('/worker/jobs/')))
            if self.headers.get('Authorization') != f'Bearer {TOKEN}':
                return self.answer(401, {'error': {'code': 'wrong-token'}})
            if site.trouble.get(word):
                return site.trouble[word].pop(0)(self, body)
            if word != 'claim' and self.headers.get('X-Lease') != LEASE:
                return lose_job(self, body)
            if self.command == 'PUT' and word != 'match':
                if self.video(url.path)[0].split('/')[0] in site.no_longer_needed:
                    return self.answer(409, {'error': {'code': 'not-needed'}})
                received = self.keep(body)
                if received is None:
                    held = len(site.files[self.video(url.path)])
                    return self.answer(409, {'error': {'code': 'wrong-offset', 'received': held}})
                return self.answer(200, {'received': received})
            return getattr(self, f'on_{word}')(json.loads(body) if body else None)

        do_GET = do_POST = do_PUT = handle_it

        def on_claim(self, said):
            assert said['worker'] and said['kinds'] == ['demo', 'team', 'montage']
            if not site.jobs:
                return self.answer(204)
            job = site.jobs.pop(0)
            site.kind = job['kind']
            self.answer(200, job)

        def on_demo(self, _):
            self.send_file()

        on_wide = on_tall = on_demo

        def on_progress(self, said):
            if 'step' in said:
                site.steps.append(said['step'])
            else:
                site.heartbeats += 1
            self.answer(200, {'stepAside': site.step_aside})

        def on_match(self, facts):
            words = self.path.split('/')
            whose = words[-2] if words[-3] == 'players' else ''
            site.matches[whose] = facts
            wanted = whose not in site.have_match
            keys = [play['key'] for play in facts['plays']]
            videos = [video(key, f'{whose}/{key}'.lstrip('/') in site.ready) for key in (*keys, *(['montage'] if keys else []))]
            self.answer(200, {'goOn': wanted, 'mapName': 'Dust II', 'videos': videos if wanted else []})

        def on_ready(self, said):
            site.ready[self.video(self.path)[0]] = said['durationSec']
            self.answer(204)

        def on_done(self, _):
            site.ending = 'done'
            self.answer(200, {'next': 'team' if site.team_next and site.kind == 'demo' else None})

        def on_release(self, _):
            site.ending = 'released'
            self.answer(204)

        def on_fail(self, said):
            site.ending = said
            self.answer(204)

    return Handler
