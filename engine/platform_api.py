"""This PC's side of the talk with the site: it takes a demo, says how far it is, sends videos back.

The site never calls this PC. Every request goes out from here, so no port has to be open. The site's
side is server/src/worker/routes.ts.
"""

import http.client
import io
import json
import logging
import re
import threading
import time
import urllib.error
import urllib.request
from contextlib import contextmanager

# The kinds of work this engine knows: a player's own plays, then their teammates' from the same demo.
OWN, TEAM = 'demo', 'team'
# The site's names for the videos that hold more than one play.
MONTAGE, TEAM_MONTAGE = 'montage', 'team'
PART_BYTES = 16 * 1024 * 1024
TIMEOUT_SEC = 60
# Between tries while the site does not answer: two minutes in all, a little less than it waits for a
# PC that went silent.
WAITS = (1, 2, 4, 8, 15, 30, 60)


class SiteAway(Exception):
    """The site does not answer, or has trouble of its own. It may well be back in a while."""


class LostJob(Exception):
    """The site gave this job to another PC, or its player took the demo back."""


class StepAside(Exception):
    """Someone's own demo waits. It goes before anyone's teammates, and this work goes on after it."""


class WrongToken(Exception):
    """The site does not take this PC's token."""


# Reasons to stop that have nothing to do with the demo: there is no point in going on without a part of it.
STOPPED = (SiteAway, LostJob, StepAside, WrongToken)


class Refused(Exception):
    """The site understood, and says no. Asking again would not change that."""

    def __init__(self, status, code, details):
        super().__init__(f'The site refused ({status} {code}). {details or ""}'.strip())
        self.code = code
        self.details = details


class _NoRedirects(urllib.request.HTTPRedirectHandler):
    """A redirect would carry the token to another address, and turn an upload into a page view."""

    def redirect_request(self, *_):
        return None


class Site:
    def __init__(self, server, token, waits=WAITS, sleep=time.sleep):
        self.waits = waits
        self.sleep = sleep
        self._address = f'{server.rstrip("/")}/worker'
        self._token = token
        self._opener = urllib.request.build_opener(_NoRedirects)

    def claim(self, worker):
        """The next demo in line, or None when there is nothing to do."""
        answer = self.ask('POST', '/jobs/claim', {'worker': worker, 'kinds': [OWN, TEAM]})
        return Job(self, answer) if answer else None

    def ask(self, method, path, body=None, headers=None):
        """Sends JSON or a file's bytes, and reads the answer. Asks again while the site is away."""
        for tries, wait in enumerate((*self.waits, None)):
            try:
                with self.open(method, path, body, headers) as response:
                    answer = _read(response)
                return json.loads(answer) if answer else None
            except SiteAway as error:
                if wait is None:
                    raise
                if tries == 0:
                    logging.warning('The site does not answer, trying again. (%s)', error)
                self.sleep(wait)

    def open(self, method, path, body=None, headers=None):
        """One request, once. The caller reads the answer and closes it."""
        headers = {'Authorization': f'Bearer {self._token}', **(headers or {})}
        data = None
        if isinstance(body, bytes):
            headers |= {'Content-Type': 'application/octet-stream', 'Content-Length': str(len(body))}
            # Sent block by block: the time limit is then for each block, not for the whole part.
            data = io.BytesIO(body)
        elif body is not None or method == 'POST':
            data = json.dumps(body or {}).encode()
            headers['Content-Type'] = 'application/json'
        request = urllib.request.Request(self._address + path, data=data, headers=headers, method=method)
        try:
            return self._opener.open(request, timeout=TIMEOUT_SEC)
        except urllib.error.HTTPError as error:
            with error:
                raise _refusal(error) from None
        except (OSError, http.client.HTTPException) as error:
            raise SiteAway(str(error)) from None


def _read(response, size=None):
    try:
        return response.read(size)
    except (OSError, http.client.HTTPException) as error:
        raise SiteAway(f'The answer broke off: {error}') from None


def _refusal(error):
    try:
        said = json.loads(_read(error))['error']
        code = said.pop('code')
    except (SiteAway, ValueError, LookupError, TypeError, AttributeError):
        # Not the site itself: a proxy in front of it, or something else at that address.
        code, said = '', {}
    if error.code == 401:
        return WrongToken('The site does not accept the token in config.ini.')
    if code == 'lost-job':
        return LostJob('The site gave this demo to someone else.')
    # A full disk is no passing trouble: it stays full until someone makes room.
    if error.code >= 500 and code != 'full':
        return SiteAway(f'The site answered {error.code}.')
    if 300 <= error.code < 400:
        said = {'moved': f'Put this address in config.ini: {error.headers.get("Location")}'}
    return Refused(error.code, code, said)


class Job:
    """One demo to work on, for as long as the site says it is ours."""

    def __init__(self, site, claim):
        self.id = claim['id']
        self.kind = claim['kind']
        self.game = claim['gameId']
        self.demo_id = claim['demo']['id']
        self.last_attempt = claim['lastAttempt']
        self.file_name = claim['demo']['fileName']
        self.demo_bytes = claim['demo']['sizeBytes']
        self.demo_date = claim['demo']['date']
        self.steam_id = claim['player']['steamId']
        # Whose plays to look for when it is the teammates' turn.
        self.mates = [mate['steamId'] for mate in claim.get('mates') or ()]
        # The site's address as people type it, once it has one of its own: "clips.lenqj.ro".
        self.site_address = claim.get('siteAddress')
        # These become the names of files and parts of a command line.
        if (not re.fullmatch(r'[a-z0-9]{1,64}', self.demo_id)
                or not all(re.fullmatch(r'\d{17}', steam_id) for steam_id in (self.steam_id, *self.mates))
                or not re.fullmatch(r'([a-z0-9.-]{1,253}(:\d{1,5})?)?', self.site_address or '')):
            raise ValueError('The site sent something that is not a job.')
        self._site = site
        self._lease = {'X-Lease': claim['lease']}
        self._heartbeat_sec = claim['heartbeatSec']
        self._lost = threading.Event()
        self._step_aside = threading.Event()
        # The player's match as it is on the site, once an earlier job sent it.
        self.match = SiteMatch(self, '', claim['videos'])

    # ------------------------------------------------------------- how it goes

    @contextmanager
    def alive(self):
        """Tells the site this PC is still at it, as long as the block runs."""
        stop = threading.Event()
        beat = threading.Thread(target=self._beat, args=(stop,), daemon=True)
        beat.start()
        try:
            yield
        finally:
            stop.set()
            beat.join(timeout=5)

    def _beat(self, stop):
        while not stop.wait(self._heartbeat_sec):
            try:
                with self._site.open('POST', self._path('/progress'), {}, self._lease) as response:
                    self._hear(json.loads(_read(response)))
            except LostJob:
                self._lost.set()
                return
            except Exception as error:
                logging.debug('No heartbeat: %s', error)

    def _hear(self, answer):
        if answer['stepAside']:
            self._step_aside.set()

    def check(self):
        """Raises LostJob once the site has given the job away."""
        if self._lost.is_set():
            raise LostJob('The site gave this demo to someone else.')

    def make_way(self):
        """Raises StepAside once someone's own demo waits. For between two plays, when nothing is half made."""
        if self._step_aside.is_set():
            raise StepAside("Someone's own demo goes first.")

    def say(self, **step):
        """What the player reads on their demo: kind='cutting', play=2, plays=5."""
        self.check()
        self._hear(self.ask('POST', '/progress', {'step': step}))

    # ------------------------------------------------------------- the work

    def download_demo(self, target):
        """Gets the player's file. A download that broke off goes on where it stopped."""
        if target.exists():
            return
        part = target.with_name(target.name + '.part')
        tries = 0
        while (here := _size(part)) != self.demo_bytes:
            if here > self.demo_bytes:
                part.unlink()
                continue
            try:
                self._download_rest(part, here)
            except SiteAway:
                # Only tries that brought nothing count: a slow line may break often and still get there.
                tries = 0 if _size(part) > here else tries + 1
                if tries > len(self._site.waits):
                    raise
                self.check()
                self._site.sleep(self._site.waits[max(tries - 1, 0)])
        part.replace(target)

    def _download_rest(self, part, here):
        headers = {**self._lease, 'Range': f'bytes={here}-'}
        with self._site.open('GET', self._path('/demo'), headers=headers) as response:
            # A site that sends the whole file anyway is taken from the start.
            with open(part, 'ab' if response.status == 206 else 'wb') as file:
                while block := _read(response, 1 << 20):
                    file.write(block)

    def open_match(self, steam_id, facts):
        """Says what the match is, as this player played it: the one who uploaded it, or a teammate."""
        whose = '' if steam_id == self.steam_id else f'/players/{steam_id}'
        answer = self.ask('PUT', f'{whose}/match', facts)
        return SiteMatch(self, whose, answer['videos'], answer['goOn'], answer['mapName'])

    # ------------------------------------------------------------- the end

    def done(self):
        """All that can be made is there. Says whether the teammates' plays of the same demo come next."""
        return self.ask('POST', '/done')['next'] == TEAM

    def refuse(self, reason):
        """The demo itself is the problem: 'not-a-demo' or 'not-in-demo'."""
        self.ask('POST', '/fail', {'reason': reason})

    def give_back(self, error, again=True):
        """This PC could not do it. The site tries again later, unless that cannot help."""
        self.ask('POST', '/fail', {'reason': 'broken', 'error': error[:4000], 'again': again})

    def release(self):
        """This PC stops, with nothing wrong: the demo goes back to its place in line."""
        self._site.open('POST', self._path('/release'), {}, self._lease).close()

    def ask(self, method, path, body=None):
        return self._site.ask(method, self._path(path), body, self._lease)

    def _path(self, path):
        return f'/jobs/{self.id}{path}'


class SiteMatch:
    """A match in one player's library, where their videos go."""

    def __init__(self, job, whose, videos, wanted=True, map_name=''):
        # False when the player has this match from somewhere else, or has no use for it.
        self.wanted = wanted
        # The map's name as people know it: "Dust II".
        self.map_name = map_name
        self.ready = {video['key'] for video in videos if video['ready']}
        self._waiting = {video['key'] for video in videos if not video['ready']}
        self._job = job
        self._whose = whose

    def needs(self, key):
        """Whether the site waits for this video. It may have some from a try that did not get to the end."""
        return key in self._waiting

    def send(self, key, files, seconds):
        """Sends a video's files, then says it is whole: its player sees it from that moment."""
        if not self.needs(key):
            return
        address = f'{self._whose}/videos/{key}'
        try:
            for part, path in files.items():
                self._send_file(f'{address}/{part}', path)
            self._job.ask('POST', f'{address}/ready', {'durationSec': round(seconds, 2)})
        except Refused as error:
            if error.code != 'not-needed':
                raise
            # A teammate uploaded the match too in the meantime: that demo brings them these videos.
            logging.info('Their own demo brings these plays.')
            self._waiting.clear()
            return
        self._waiting.remove(key)
        self.ready.add(key)
        logging.info('Sent %s', key)

    def _send_file(self, address, path):
        size = path.stat().st_size
        offset = stuck = 0
        with open(path, 'rb') as file:
            while offset < size:
                self._job.check()
                file.seek(offset)
                try:
                    answer = self._job.ask('PUT', f'{address}?offset={offset}&size={size}', file.read(PART_BYTES))
                    received = answer['received']
                except Refused as error:
                    # A part that broke off: the site says how much of it is there.
                    if error.code not in ('wrong-offset', 'broken-off') or stuck > 5:
                        raise
                    received = error.details['received']
                stuck = 0 if received > offset else stuck + 1
                offset = received


def _size(path):
    return path.stat().st_size if path.exists() else 0
