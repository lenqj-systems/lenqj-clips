"""Makes the videos for the site: takes the demos players upload there and sends their plays back.

First the plays of the player who uploaded it, which someone is waiting for. Then the same demo comes back for
the rest of their team. A montage a player put together from plays they have already goes before both: it only
takes joining, without the game.

    python platform_worker.py          keep running, and take each job as it comes
    python platform_worker.py --once   do the jobs that are waiting now, then stop

CS2 opens on this PC while it records. While you have the game open yourself, the site's work waits.
"""

import argparse
import ipaddress
import logging
import platform
import shutil
import sys
import time
import urllib.parse
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path

import make_clips
from commands import Commands
from demo_files import NotADemo
from demo_work import DemoWork
from match_facts import NotInMatch
from match_video import REMOTION, Look
from mix_work import make_mix
from platform_api import (MIX, MONTAGE, OWN, STOPPED, TEAM, TEAM_MONTAGE, LostJob, Refused, Site, SiteAway,
                          StepAside, WrongToken)
from web_video import Encoder

# The red of the site's own logo, so its J looks the same on a video as on the site.
SITE_ACCENT = '#FF0000'
LANGUAGE = 'en'
# How often to ask for work, and to look whether CS2 has been closed.
POLL_SEC = 10
# What unfinished work leaves on the disk is kept this long, in case it comes back.
KEPT_SEC = 3 * 24 * 60 * 60
# How the log names each kind of work.
WHAT = {OWN: 'Demo %s', TEAM: 'Demo %s, the rest of the team', MIX: 'Montage "%s"'}


@dataclass(frozen=True)
class Settings:
    server: str
    token: str
    csdm: Path
    work_dir: Path
    accent: str = SITE_ACCENT


def load_settings(path, server='', token=''):
    """Reads config.ini. When the caller knows the site and its token, neither has to be in there."""
    section = make_clips.read_section(path, 'Platform', optional=bool(server and token))
    server, token = server or section.get('server', ''), token or section.get('token', '')
    if not server or not token:
        raise SystemExit('config.ini has no server or no token: "npm run setup" in server/ shows both.')
    if not _is_private_line(server):
        raise SystemExit('server in config.ini must start with https:// '
                         '(http:// is only for this PC and your own network).')
    if not REMOTION.exists() or not shutil.which('node'):
        raise SystemExit('The animations are not set up: install Node.js, then run "npm install" in video/.')
    # CS Demo Manager is the same one the engine uses on its own.
    csdm = make_clips.find_csdm(make_clips.read_section(path, 'Highlights', optional=True))
    return Settings(server, token, csdm, make_clips.PROJECT_DIR / 'work',
                    make_clips.accent_color(section, SITE_ACCENT))


def _is_private_line(server):
    """Whether the token can go there without strangers reading it on the way."""
    address = urllib.parse.urlsplit(server)
    host = address.hostname or ''
    if address.scheme == 'https':
        return bool(host)
    try:
        own = ipaddress.ip_address(host).is_private
    except ValueError:
        own = host == 'localhost' or host.endswith('.local')
    return address.scheme == 'http' and own


class Worker:
    def __init__(self, settings, site, commands=Commands, cs2_running=make_clips.is_cs2_running,
                 sleep=time.sleep):
        self.settings = settings
        self.site = site
        self.commands = commands
        self.cs2_running = cs2_running
        self.sleep = sleep

    def run(self, once=False):
        """Does one job after another: the ones waiting now, or whatever comes, for good."""
        name = (platform.node() or 'this PC')[:100]
        while True:
            self.wait_for_game()
            try:
                job = self.site.claim(name)
            except SiteAway:
                if once:
                    raise
                continue
            if job:
                self.do(job)
            elif once:
                return
            else:
                self.sweep()
                self.sleep(POLL_SEC)

    def do(self, job):
        """Works on one job. Whatever happens to it, the next one can go ahead."""
        folder = self.settings.work_dir / job.subject
        logging.info(WHAT[job.kind], job.name)
        try:
            if self.attempt(job, folder):
                shutil.rmtree(folder, ignore_errors=True)
        except StepAside as reason:
            logging.info('%s', reason)
            self.let_go(job)
        except (LostJob, SiteAway, Refused) as error:
            # The site puts a job back in line by itself when a PC goes silent. What is made so far
            # stays here, for when it comes back.
            logging.warning('Stopped working on %s: %s', job.name, error)
        except KeyboardInterrupt:
            self.let_go(job)
            raise

    def attempt(self, job, folder):
        """One try at a job. True when nothing of it is needed here any more."""
        run = self.commands(folder / 'output.txt')
        try:
            folder.mkdir(parents=True, exist_ok=True)
            with job.alive():
                comes_back = self.make(job, folder, run)
            logging.info('Done: %s', job.name)
            return not comes_back
        except NotADemo as error:
            logging.info('%s', error)
            job.refuse('not-a-demo')
            return True
        except NotInMatch as error:
            logging.info('%s', error)
            job.refuse('not-in-demo')
            return True
        except STOPPED:
            raise
        except Exception as error:
            logging.error('%s', error)
            # The site refused something we made: it would refuse it again.
            job.give_back(f'{error}\n{run.last_words()}'.strip(), again=not isinstance(error, Refused))
            return False

    def make(self, job, folder, run):
        """Makes the job's videos and sends them. Returns whether the same demo comes back, for its player's team."""
        look = Look(self.settings.accent, job.site_address or Look.address, LANGUAGE)
        if job.kind == MIX:
            make_mix(job, folder, look, Encoder(make_clips.FFMPEG, run))
            return job.done()
        if job.game != 'cs2':
            raise RuntimeError(f'This engine does not know the game "{job.game}".')
        work = DemoWork(job, folder, self.settings.csdm, look, run, lambda: self.wait_for_game(job))
        return self.make_own_plays(job, work) if job.kind == OWN else self.make_team_plays(job, work)

    def make_own_plays(self, job, work):
        """The plays of the player who uploaded the demo, each sent as soon as it is ready, and their montage."""
        reel = work.reel(job.steam_id)
        if not reel.site.wanted:
            logging.info('The player already has this match.')
            return False
        self.cut_plays(job, reel, len(reel.moments))
        self.check_something_came(reel)
        if reel.cuts and reel.site.needs(MONTAGE):
            job.say(kind='montage')
            work.send_montage(reel)
        return job.done()

    def make_team_plays(self, job, work):
        """The plays of everyone else on the player's side, each for their own library, and a montage of the team."""
        mates = [work.reel(steam_id) for steam_id in job.mates]
        own = work.own_reel()
        together = job.match.needs(TEAM_MONTAGE) and sum(bool(reel.moments) for reel in (own, *mates)) > 1

        plays, before = sum(len(mate.moments) for mate in mates), 0
        for mate in mates:
            self.cut_plays(job, mate, plays, before, always=together)
            before += len(mate.moments)
            if mate.cuts and mate.site.needs(MONTAGE):
                with what_can_be_made(job, f'the montage of {mate.name}'):
                    work.send_montage(mate)
        self.check_something_came(*mates)

        if together:
            job.say(kind='montage')
            job.make_way()
            # These are still here from the player's own turn, unless another PC did that.
            for moment in own.moments:
                with what_can_be_made(job, moment.name):
                    own.cut(moment)
            with_plays = [reel for reel in (own, *mates) if reel.cuts]
            if len(with_plays) > 1:
                work.send_team_montage(with_plays)
        return job.done()

    def cut_plays(self, job, reel, plays, before=0, always=False):
        """Cuts one player's plays that are still needed. Of all the `plays` in this job, some come `before` them."""
        for number, moment in enumerate(reel.moments, before + 1):
            if not (always or reel.needs(moment)):
                continue
            job.say(kind='cutting', play=number, plays=plays)
            job.make_way()
            with what_can_be_made(job, moment.name):
                reel.cut(moment)

    def check_something_came(self, *reels):
        tried = [reel for reel in reels if reel.tried]
        if tried and not any(reel.cuts or reel.site.ready for reel in tried):
            raise RuntimeError('None of the plays could be made.')

    def wait_for_game(self, job=None):
        """CS2 runs once per PC: whoever is playing on this one goes first."""
        if not self.cs2_running():
            return
        # After a recording the game takes a moment to close.
        self.sleep(POLL_SEC)
        said = False
        while self.cs2_running():
            if not said:
                logging.info('CS2 is open. Waiting for it to close.')
                said = True
            if job:
                job.check()
            self.sleep(POLL_SEC)

    def let_go(self, job):
        """Stopped by hand, or for more urgent work: this job goes back to its place in line at once."""
        try:
            job.release()
        except Exception as error:
            logging.debug('Could not hand the job back: %s', error)

    def sweep(self):
        """Clears away what is left of work that never came back."""
        for folder in self.settings.work_dir.glob('*'):
            if folder.is_dir() and time.time() - folder.stat().st_mtime > KEPT_SEC:
                shutil.rmtree(folder, ignore_errors=True)


@contextmanager
def what_can_be_made(job, what):
    """On the last try, what cannot be made is left out: the player gets the rest."""
    try:
        yield
    except STOPPED:
        raise
    except Exception as error:
        if not job.last_attempt:
            raise
        logging.error('Left out %s: %s', what, error)


def work(settings, once=False):
    """Works for the site until Ctrl+C, or until nothing waits. Returns the program's exit code."""
    try:
        Worker(settings, Site(settings.server, settings.token)).run(once)
    except KeyboardInterrupt:
        return 0
    except (SiteAway, WrongToken, Refused) as error:
        logging.error('%s', error)
        return 1
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description='Make the videos the site asks for.')
    parser.add_argument('--once', action='store_true', help='do the jobs that are waiting, then stop')
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(message)s')

    settings = load_settings(make_clips.PROJECT_DIR / 'config.ini')
    logging.info('Working for %s (Ctrl+C to stop)', settings.server)
    return work(settings, args.once)


if __name__ == '__main__':
    sys.exit(main())
