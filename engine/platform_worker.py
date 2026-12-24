"""Makes the plays for the site: takes the demos players upload there and sends their videos back.

    python platform_worker.py          keep running, and take each demo as it comes
    python platform_worker.py --once   do the demos that are waiting now, then stop

CS2 opens on this PC while it records. While you have the game open yourself, demos wait.
"""

import argparse
import ipaddress
import logging
import os
import platform
import shutil
import sys
import time
import urllib.parse
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

import make_clips
from commands import Commands
from demo_files import NotADemo, open_demo
from highlights import Moment, clip_info, find_moments
from match_facts import NotInMatch, build_facts
from match_video import (INTRO_SECONDS, OUTRO_SECONDS, REMOTION, SUMMARY_SECONDS, Look, build_summary,
                         build_video)
from platform_api import LostJob, Refused, Site, SiteAway, WrongToken
from web_video import (FILES, POSTER, TALL, WEB, WIDE, Encoder, encode_play, join_tall,
                       take_picture)

# The red of the site's own logo, so its J looks the same on a video as on the site.
SITE_ACCENT = '#FF0000'
LANGUAGE = 'en'
# The site's name for the video that holds all the plays of a match.
MONTAGE = 'montage'
# How often to ask for work, and to look whether CS2 has been closed.
POLL_SEC = 10
# What an unfinished demo leaves on the disk is kept this long, in case the demo comes back.
KEPT_SEC = 3 * 24 * 60 * 60


@dataclass(frozen=True)
class Settings:
    server: str
    token: str
    csdm: Path
    work_dir: Path
    accent: str = SITE_ACCENT


@dataclass(frozen=True)
class Cut:
    """One play, recorded and ready for the site."""
    moment: Moment
    clip: Path
    files: dict
    info: dict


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
        """Does one demo after another: the ones waiting now, or whatever comes, for good."""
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
        """Works on one demo. Whatever happens to it, the next one can go ahead."""
        folder = self.settings.work_dir / job.demo_id
        logging.info('Demo %s', job.file_name)
        try:
            if self.attempt(job, folder):
                shutil.rmtree(folder, ignore_errors=True)
        except (LostJob, SiteAway, Refused) as error:
            # The site puts a demo back in line by itself when a PC goes silent. What is made so far
            # stays here, for when it comes back.
            logging.warning('Stopped working on %s: %s', job.file_name, error)
        except KeyboardInterrupt:
            self.let_go(job)
            raise

    def attempt(self, job, folder):
        """One try at a demo. True when it is over for good, one way or another."""
        run = self.commands(folder / 'output.txt')
        try:
            folder.mkdir(parents=True, exist_ok=True)
            with job.alive():
                self.make_plays(job, folder, run)
            return True
        except NotADemo as error:
            logging.info('%s', error)
            job.refuse('not-a-demo')
            return True
        except NotInMatch as error:
            logging.info('%s', error)
            job.refuse('not-in-demo')
            return True
        except (LostJob, SiteAway, WrongToken):
            raise
        except Exception as error:
            logging.error('%s', error)
            # The site refused something we made: it would refuse it again.
            job.give_back(f'{error}\n{run.last_words()}'.strip(), again=not isinstance(error, Refused))
            return False

    def make_plays(self, job, folder, run):
        """From a player's file to their plays, each sent as soon as it is ready, and their montage."""
        if job.game != 'cs2':
            raise RuntimeError(f'This engine does not know the game "{job.game}".')
        demo = self.get_demo(job, folder)
        config = make_clips.Config(job.steam_id, folder, folder, self.settings.csdm, folder,
                                   self.settings.accent)
        encoder = Encoder(make_clips.FFMPEG, run)

        job.say(kind='finding')
        match = make_clips.analyze(config, demo, run)
        moments = find_moments(match, job.steam_id)
        logging.info('%s: %s', match['mapName'], ', '.join(m.name for m in moments) or 'no highlights')
        site = job.open_match(build_facts(match, job.steam_id, moments))
        if not site['goOn']:
            logging.info('The player already has this match.')
            return

        cuts = []
        for number, moment in enumerate(moments, 1):
            # A play the site already has is only needed again for a montage that it has not.
            if moment.name in job.ready and MONTAGE in job.ready:
                continue
            job.say(kind='cutting', play=number, plays=len(moments))
            try:
                cuts.append(self.cut(job, config, demo, match, moment, folder, encoder))
            except (LostJob, SiteAway, WrongToken):
                raise
            except Exception as error:
                # On the last try the player gets what can be made.
                if not job.last_attempt:
                    raise
                logging.error('Left out %s: %s', moment.name, error)
        if moments and not cuts and not job.ready:
            raise RuntimeError('None of the plays could be made.')

        if cuts and MONTAGE not in job.ready:
            job.say(kind='montage')
            self.montage(job, match, site['mapName'], cuts, folder, encoder)
        job.done()
        logging.info('Done: %s', job.file_name)

    def get_demo(self, job, folder):
        """The player's demo, unpacked, under the name and with the date of their own file."""
        place = folder / 'demo'
        demo = next(place.glob('*.dem'), None)
        if not demo:
            place.mkdir(exist_ok=True)
            upload = folder / 'upload'
            job.download_demo(upload)
            demo = open_demo(upload, job.file_name, place)
        # CS Demo Manager takes the file's date for the date of the match.
        date = datetime.fromisoformat(job.demo_date).timestamp()
        os.utime(demo, (date, date))
        return demo

    def cut(self, job, config, demo, match, moment, folder, encoder):
        """Records one play, makes the site's versions of it and sends them."""
        info = clip_info(match, job.steam_id, moment)
        clip = folder / 'clips' / f'{moment.name}.mp4'
        if not clip.exists():
            self.wait_for_game(job)
            logging.info('Recording %s', moment.name)
            make_clips.record(config, demo, moment, clip, encoder.run)
        # The picture shows the first kill; a clutch can be won without one.
        picture_at = info['kills'][0]['time'] if info['kills'] else info['duration'] / 2
        files = encode_play(encoder, clip, picture_at, folder / 'site' / moment.name)
        if moment.name not in job.ready:
            job.send_video(moment.name, files, info['duration'])
            logging.info('Sent %s', moment.name)
        return Cut(moment, clip, files, info)

    def montage(self, job, match, map_name, cuts, folder, encoder):
        """Joins the plays into one video and sends it."""
        logging.info('Building the montage')
        place = folder / 'site' / MONTAGE
        wide = place / FILES[WIDE]
        if not wide.exists():
            look = Look(self.settings.accent, job.site_address or Look.address, LANGUAGE)
            summary = build_summary(match, job.steam_id, [cut.moment for cut in cuts], look.language)
            build_video([cut.clip for cut in cuts], {**summary, 'map': map_name}, wide,
                        encoder.ffmpeg, encoder.run, look, WEB)
        # The best play again, but at its last kill, so the two pictures differ.
        best = max(cuts, key=lambda cut: len(cut.info['kills']))
        picture_at = best.info['kills'][-1]['time'] if best.info['kills'] else best.info['duration'] / 2
        files = {
            WIDE: wide,
            TALL: join_tall(encoder, [cut.files[TALL] for cut in cuts], place),
            POSTER: take_picture(encoder, best.clip, picture_at, place),
        }
        seconds = (INTRO_SECONDS + sum(cut.info['duration'] for cut in cuts)
                   + SUMMARY_SECONDS + OUTRO_SECONDS)
        job.send_video(MONTAGE, files, seconds)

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
        """Stopped by hand: the demo goes back to its place in line at once."""
        try:
            job.release()
        except Exception as error:
            logging.debug('Could not hand the demo back: %s', error)

    def sweep(self):
        """Clears away what is left of demos that never came back."""
        for folder in self.settings.work_dir.glob('*'):
            if folder.is_dir() and time.time() - folder.stat().st_mtime > KEPT_SEC:
                shutil.rmtree(folder, ignore_errors=True)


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
    parser = argparse.ArgumentParser(description='Make the plays for the demos uploaded to the site.')
    parser.add_argument('--once', action='store_true', help='do the demos that are waiting, then stop')
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(message)s')

    settings = load_settings(make_clips.PROJECT_DIR / 'config.ini')
    logging.info('Working for %s (Ctrl+C to stop)', settings.server)
    return work(settings, args.once)


if __name__ == '__main__':
    sys.exit(main())
