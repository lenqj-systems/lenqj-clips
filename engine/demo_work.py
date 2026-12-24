"""One demo on this PC, from the player's file to the videos for the site.

What is made on the way stays in the demo's folder, so another try, or the teammates' turn after the player's
own, goes on from there:

    demo/              the demo, unpacked
    match.json         what CS Demo Manager read in it
    <Steam ID>/clips/  a player's plays as they were recorded
    <Steam ID>/site/   the site's versions of them, and the player's montage
    team/              the montage of the whole team
"""

import json
import logging
import os
from dataclasses import dataclass, replace
from datetime import datetime
from pathlib import Path

import make_clips
from demo_files import open_demo
from highlights import Moment, clip_info, find_moments
from match_facts import build_facts
from match_video import (INTRO_SECONDS, OUTRO_SECONDS, SUMMARY, SUMMARY_SECONDS, TEAM_SUMMARY,
                         build_summary, build_team_summary, build_video)
from platform_api import MONTAGE, TEAM_MONTAGE
from web_video import FILES, POSTER, TALL, WEB, WIDE, Encoder, encode_play, join_tall, take_picture


@dataclass(frozen=True)
class Cut:
    """One play, recorded and in the site's formats."""
    moment: Moment
    clip: Path
    files: dict
    info: dict


class DemoWork:
    """A demo that was read, and what it takes to make videos from it."""

    def __init__(self, job, folder, csdm, look, run, wait_for_game):
        """`wait_for_game` is called before each recording, and returns once CS2 can be opened."""
        self.job = job
        self.folder = folder
        self.look = look
        self.encoder = Encoder(make_clips.FFMPEG, run)
        self._config = make_clips.Config(job.steam_id, folder, folder, csdm, folder, look.accent)
        self._wait_for_game = wait_for_game
        self._map_name = ''
        self._demo = self._get_demo()
        job.say(kind='finding')
        self.match = self._read_match()

    def reel(self, steam_id):
        """Finds a player's plays and tells the site about them."""
        moments = find_moments(self.match, steam_id)
        site = self.job.open_match(steam_id, build_facts(self.match, steam_id, moments))
        self._map_name = site.map_name
        reel = Reel(self, steam_id, moments, site)
        logging.info('%s: %s', reel.name, ', '.join(m.name for m in moments) or 'no highlights')
        return reel

    def own_reel(self):
        """The plays of the player who uploaded the demo, once the site has them."""
        site = self.job.match
        moments = [m for m in find_moments(self.match, self.job.steam_id) if m.name in site.ready]
        return Reel(self, self.job.steam_id, moments, site)

    def record(self, steam_id, moment, target):
        self._wait_for_game()
        logging.info('Recording %s', moment.name)
        make_clips.record(replace(self._config, steam_id=steam_id), self._demo, moment, target, self.encoder.run)

    def send_montage(self, reel):
        """Joins a player's plays into one video, for them."""
        logging.info('Building the montage of %s', reel.name)
        summary = build_summary(self.match, reel.steam_id, reel.made, self.look.language)
        self._join(reel.cuts, _best(reel.cuts), (SUMMARY, summary), reel.folder / 'site' / MONTAGE,
                   reel.site, MONTAGE)

    def send_team_montage(self, reels):
        """Joins the plays of several players into one video, for the one who uploaded the demo."""
        logging.info('Building the montage of the team')
        # Ties stay as they were: in the same round the player's own play comes first, as on the site.
        cuts = sorted((cut for reel in reels for cut in reel.cuts), key=lambda cut: cut.moment.round_number)
        # The player's own best play is on their own montage already.
        cover = _best([cut for reel in reels if reel.steam_id != self.job.steam_id for cut in reel.cuts])
        summary = build_team_summary(self.match, {reel.steam_id: reel.made for reel in reels}, self.look.language)
        self._join(cuts, cover, (TEAM_SUMMARY, summary), self.folder / 'team', self.job.match, TEAM_MONTAGE)

    def _join(self, cuts, cover, closing, folder, site, key):
        """Makes the files of a montage and sends them. `cover` is the play its picture comes from."""
        page, summary = closing
        wide = folder / FILES[WIDE]
        if not wide.exists():
            build_video([cut.clip for cut in cuts], {**summary, 'map': self._map_name}, wide,
                        self.encoder.ffmpeg, self.encoder.run, self.look, WEB, page)
        files = {
            WIDE: wide,
            TALL: join_tall(self.encoder, [cut.files[TALL] for cut in cuts], folder),
            # At its last kill, because the play's own picture is at its first.
            POSTER: take_picture(self.encoder, cover.clip, _kill_time(cover.info, -1), folder),
        }
        site.send(key, files, INTRO_SECONDS + sum(cut.info['duration'] for cut in cuts)
                  + SUMMARY_SECONDS + OUTRO_SECONDS)

    def _get_demo(self):
        """The player's demo, unpacked, under the name and with the date of their own file."""
        place = self.folder / 'demo'
        demo = next(place.glob('*.dem'), None)
        if not demo:
            place.mkdir(exist_ok=True)
            upload = self.folder / 'upload'
            self.job.download_demo(upload)
            demo = open_demo(upload, self.job.file_name, place)
        # CS Demo Manager takes the file's date for the date of the match.
        date = datetime.fromisoformat(self.job.demo_date).timestamp()
        os.utime(demo, (date, date))
        return demo

    def _read_match(self):
        kept = self.folder / 'match.json'
        if not kept.exists():
            make_clips.write_json(kept, make_clips.analyze(self._config, self._demo, self.encoder.run))
        return json.loads(kept.read_text(encoding='utf-8'))


class Reel:
    """One player's plays in a demo, on their way to that player's library."""

    def __init__(self, work, steam_id, moments, site):
        self.steam_id = steam_id
        self.moments = moments
        self.site = site
        self.folder = work.folder / steam_id
        self.name = next(p['name'] for p in work.match['players'] if p['steamId'] == steam_id)
        self.cuts = []
        self.tried = False
        self._work = work

    @property
    def made(self):
        """The moments there is a video of."""
        return [cut.moment for cut in self.cuts]

    def needs(self, moment):
        """Whether the site still waits for this play, or for the montage it is a part of."""
        return self.site.needs(moment.name) or self.site.needs(MONTAGE)

    def cut(self, moment):
        """Records one play, makes the site's versions of it and sends them."""
        self.tried = True
        info = clip_info(self._work.match, self.steam_id, moment)
        clip = self.folder / 'clips' / f'{moment.name}.mp4'
        if not clip.exists():
            self._work.record(self.steam_id, moment, clip)
        files = encode_play(self._work.encoder, clip, _kill_time(info, 0), self.folder / 'site' / moment.name)
        self.site.send(moment.name, files, info['duration'])
        self.cuts.append(Cut(moment, clip, files, info))


def _best(cuts):
    return max(cuts, key=lambda cut: len(cut.info['kills']))


def _kill_time(info, which):
    """When a kill happens, for the picture of a video. A clutch can be won without one."""
    return info['kills'][which]['time'] if info['kills'] else info['duration'] / 2
