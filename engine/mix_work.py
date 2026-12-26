"""A montage a player put together on the site, from plays they already have there.

Its plays come back from the site as they are, so CS2 has nothing to do with it. What is made on the way stays in
the montage's folder, so another try goes on from there:

    plays/<id>/   its plays, in the site's formats
    mix/          the montage
"""

import logging

from match_video import INTRO_SECONDS, OUTRO_SECONDS, build_video
from platform_api import MIXED
from web_video import FILES, TALL, WEB, WIDE, join_tall


def make_mix(job, folder, look, encoder):
    """Gets the plays, joins them in the player's order, and sends the montage. The site has its picture already."""
    plays = {part: [job.download_play(play, part, folder / 'plays' / play.id / FILES[part]) for play in job.plays]
             for part in (WIDE, TALL)}
    logging.info('Joining %d plays', len(job.plays))
    mix = folder / 'mix'
    wide = mix / FILES[WIDE]
    if not wide.exists():
        build_video(plays[WIDE], None, wide, encoder.ffmpeg, encoder.run, look, WEB)
    files = {WIDE: wide, TALL: join_tall(encoder, plays[TALL], mix)}
    job.videos.send(MIXED, files, INTRO_SECONDS + sum(play.seconds for play in job.plays) + OUTRO_SECONDS)
