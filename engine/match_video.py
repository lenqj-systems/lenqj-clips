"""Builds the branded videos: intro, highlights, the match's summary when they are all from one, outro.

The animations come from the Remotion project in video/; FFmpeg joins them with
the gameplay clips and adds the watermark.
"""

import json
import logging
from dataclasses import dataclass
from pathlib import Path

from commands import scratch_folder

VIDEO_DIR = Path(__file__).resolve().parent / 'video'
CACHE_DIR = VIDEO_DIR / 'out'
REMOTION = VIDEO_DIR / 'node_modules/@remotion/cli/remotion-cli.js'
# Must match the names and lengths of the compositions in video/src/index.tsx. The site counts on the intro and
# the outro too, to say how long a montage comes out before it is made (app/src/domain/studio.ts).
SUMMARY, TEAM_SUMMARY = 'Summary', 'TeamSummary'
INTRO_SECONDS, SUMMARY_SECONDS, OUTRO_SECONDS = 2.5, 5, 6.5
DEFAULT_ACCENT = '#2CE87A'
WORDS = {
    'ro': {'win': 'Victorie', 'loss': 'Înfrângere', 'draw': 'Egal', 'highlights': 'Highlight-uri',
           'team': 'Fazele echipei'},
    'en': {'win': 'Win', 'loss': 'Loss', 'draw': 'Draw', 'highlights': 'Highlights',
           'team': 'Team highlights'},
}
# Barely smaller than the recordings: for a file that is kept, and maybe edited again.
KEEP = ('-crf', '18')


@dataclass(frozen=True)
class Look:
    """The colour, the address and the language of a video."""
    # The logo's J and everything that moves with it.
    accent: str = DEFAULT_ACCENT
    # Where the watermark and the outro send people.
    address: str = 'lenqj.ro'
    language: str = 'ro'

    @property
    def props(self):
        """What every animation gets; video/src/brand.tsx reads it."""
        return {'accent': self.accent, 'address': self.address}


def sides(match, player):
    """The player's team, then the other one."""
    ours, theirs = match['teamA'], match['teamB']
    return (theirs, ours) if theirs['name'] == player['teamName'] else (ours, theirs)


def build_summary(match, steam_id, moments, language='ro'):
    """The last page of a player's video: how the match went, for them."""
    player = _player(match, steam_id)
    return {
        **_result(match, player, language),
        'player': player['name'],
        'kills': player['killCount'],
        'deaths': player['deathCount'],
        'assists': player['assistCount'],
        'headshots': round(player['headshotPercentage']),
        'adr': round(player['averageDamagePerRound']),
        'highlights': _highlights(moments),
    }


def build_team_summary(match, moments_by_player, language='ro'):
    """The last page of a team's video: how the match went, and what each of them did in it."""
    players = [(_player(match, steam_id), moments) for steam_id, moments in moments_by_player.items()]
    return {
        **_result(match, players[0][0], language),
        'heading': WORDS[language]['team'],
        'players': [{
            'name': player['name'],
            'kills': player['killCount'],
            'adr': round(player['averageDamagePerRound']),
            'highlights': _highlights(moments),
        } for player, moments in players],
    }


def _player(match, steam_id):
    return next(p for p in match['players'] if p['steamId'] == steam_id)


def _result(match, player, language):
    ours, theirs = (side['score'] for side in sides(match, player))
    result = 'win' if ours > theirs else 'loss' if ours < theirs else 'draw'
    return {'map': match['mapName'], 'result': WORDS[language][result], 'score': [ours, theirs]}


def _highlights(moments):
    def text(label):
        return label.replace('clutch', 'CLUTCH ') if label.startswith('clutch') else label.upper()

    return [[f'R{m.round_number}', ' + '.join(map(text, m.labels))] for m in moments]


def _remotion(run, command, composition, target, *options):
    result = run(['node', REMOTION, command, 'src/index.tsx', composition, target,
                  '--log=error', *options], cwd=VIDEO_DIR)
    if result.returncode != 0 or not target.exists():
        raise RuntimeError(f'Rendering {composition} failed.')


def _shared_assets(run, look):
    """Intro, outro and watermark are identical for every match, so render once per look."""
    sources = [p for folder in ('src', 'public') for p in (VIDEO_DIR / folder).rglob('*')]
    newest = max(p.stat().st_mtime for p in sources if p.is_file())
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    props = json.dumps(look.props)
    # An address can end in a port, and Windows takes no colon in a file's name.
    prefix = f'{look.accent[1:]}-{look.address.replace(":", "_")}'
    assets = []
    for composition, name, command, options in (
        ('Intro', 'intro.mp4', 'render', ('--muted', '--crf=16')),
        ('Outro', 'outro.mp4', 'render', ('--muted', '--crf=16')),
        ('Overlay', 'overlay.png', 'still', ('--image-format=png',)),
    ):
        target = CACHE_DIR / f'{prefix}-{name}'
        if not target.exists() or target.stat().st_mtime < newest:
            logging.info('Rendering %s', composition)
            target.unlink(missing_ok=True)
            _remotion(run, command, composition, target, *options, f'--props={props}')
        assets.append(target)
    return assets


def _summary_video(run, page, summary, look, folder):
    props = folder / 'summary.json'
    props.write_text(json.dumps({'heading': WORDS[look.language]['highlights'], **summary, **look.props}),
                     encoding='utf-8')
    target = folder / 'summary.mp4'
    _remotion(run, 'render', page, target, '--muted', '--crf=16', f'--props={props}')
    return target


def _ffmpeg_command(ffmpeg, intro, clips, summary, outro, watermark, target, rate):
    segments = [(intro, INTRO_SECONDS), *((c, None) for c in clips),
                *([(summary, SUMMARY_SECONDS)] if summary else []), (outro, OUTRO_SECONDS)]
    command = [ffmpeg, '-hide_banner', '-loglevel', 'error', '-y']
    for path, _ in segments:
        command += ['-i', path]
    command += ['-i', watermark]

    marks = ''.join(f'[wm{i}]' for i in range(len(clips)))
    # The watermark is a transparent full-frame image.
    filters = [f'[{len(segments)}:v]scale=1920:1080:out_color_matrix=bt709:out_range=tv,format=yuva420p,'
               f'split={len(clips)}{marks}']
    clip_number = 0
    for i, (_, silent_seconds) in enumerate(segments):
        # Everything ends up limited-range BT.709. The recorded clips carry no
        # color tags, so say what they are; the animations are tagged already.
        source = 'in_color_matrix=bt709:in_range=tv:' if silent_seconds is None else ''
        video = (f'[{i}:v]scale=1920:1080:{source}out_color_matrix=bt709:out_range=tv,'
                 f'fps=60,setsar=1,format=yuv420p')
        if silent_seconds is None:
            filters.append(f'{video}[base{i}]')
            filters.append(f'[base{i}][wm{clip_number}]overlay=0:0,format=yuv420p[v{i}]')
            filters.append(f'[{i}:a]aresample=44100,aformat=channel_layouts=stereo[a{i}]')
            clip_number += 1
        else:
            filters.append(f'{video}[v{i}]')
            filters.append(f'anullsrc=r=44100:cl=stereo,atrim=duration={silent_seconds}[a{i}]')
    joined = ''.join(f'[v{i}][a{i}]' for i in range(len(segments)))
    filters.append(f'{joined}concat=n={len(segments)}:v=1:a=1[v][a]')

    return command + [
        '-filter_complex', ';'.join(filters), '-map', '[v]', '-map', '[a]',
        '-c:v', 'libx264', '-preset', 'medium', *rate,
        '-color_range', 'tv', '-colorspace', 'bt709',
        '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', target,
    ]


def build_video(clips, summary, target, ffmpeg, run, look=Look(), rate=KEEP, page=SUMMARY):
    """Without a `summary` the video goes from its last clip to the end: the clips come from more than one match.

    `rate` is how hard FFmpeg squeezes the video, as its own options; `page` is the animation for the summary.
    """
    if not REMOTION.exists():
        raise RuntimeError('Remotion is not installed: run "npm install" in the video folder.')
    intro, outro, watermark = _shared_assets(run, look)
    target.parent.mkdir(parents=True, exist_ok=True)
    # Work in a scratch folder so a failed run leaves no partial video behind.
    with scratch_folder(target.parent) as folder:
        folder = Path(folder)
        summary_video = _summary_video(run, page, summary, look, folder) if summary else None
        joined = folder / target.name
        result = run(_ffmpeg_command(ffmpeg, intro, clips, summary_video, outro,
                                     watermark, joined, rate))
        if result.returncode != 0 or not joined.exists():
            raise RuntimeError('FFmpeg could not join the video.')
        joined.replace(target)
