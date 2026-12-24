"""Turns the demos in a folder into highlight clips and one video per match.

    python make_clips.py           process every new demo, then exit
    python make_clips.py --watch   keep running and pick up new demos
"""

import argparse
import configparser
import json
import logging
import os
import re
import subprocess
import sys
import time
from dataclasses import dataclass
from pathlib import Path

from commands import scratch_folder
from demo_files import ARCHIVES, write_whole
from highlights import clip_info, find_moments, match_folder_name
from match_video import DEFAULT_ACCENT, Look, build_summary, build_video

PROJECT_DIR = Path(__file__).resolve().parent
# Downloaded by CS Demo Manager on its first recording.
FFMPEG = Path.home() / '.csdm/ffmpeg/bin/ffmpeg.exe'
VIDEO_OPTIONS = [
    '--recording-system', 'HLAE',
    '--encoder-software', 'FFmpeg',
    '--recording-output', 'video',
    '--width', '1920',
    '--height', '1080',
    '--framerate', '60',
    '--ffmpeg-video-container', 'mp4',
    '--ffmpeg-crf', '18',
    '--ffmpeg-audio-codec', 'aac',
    '--show-only-death-notices',
    '--no-show-x-ray',
    '--no-player-voices',
    '--close-game-after-recording',
    # Hides the grenade trajectory lines that spectators see.
    '--cfg', 'sv_grenade_trajectory_time_spectator 0',
]


@dataclass(frozen=True)
class Config:
    steam_id: str
    demos_dir: Path
    clips_dir: Path
    csdm: Path
    videos_dir: Path
    accent: str = DEFAULT_ACCENT


class GameRunning(RuntimeError):
    pass


def read_section(path, name, optional=False):
    """The settings filled in under one heading of config.ini."""
    parser = configparser.ConfigParser(interpolation=None)
    try:
        # -sig: Notepad can put a mark at the start of the file.
        found = parser.read(path, encoding='utf-8-sig')
    except configparser.DuplicateSectionError as error:
        raise SystemExit(f'[{error.section}] is in {path} twice: keep one.') from None
    except (configparser.Error, UnicodeDecodeError) as error:
        raise SystemExit(f'Cannot read {path}: {error}') from None
    if not found or not parser.has_section(name):
        if optional:
            return {}
        raise SystemExit(f'Missing [{name}] section in {path} (see config.ini.template).')
    return {key: value.strip() for key, value in parser[name].items() if value.strip()}


def csdm_path(section):
    default = Path(os.environ.get('LOCALAPPDATA', '')) / 'Programs/cs-demo-manager/csdm.cmd'
    return Path(section.get('csdm_path') or default)


def find_csdm(section):
    csdm = csdm_path(section)
    if not csdm.is_file():
        raise SystemExit(f'CS Demo Manager CLI not found: {csdm}')
    return csdm


def accent_color(section, default):
    accent = section.get('accent_color', default)
    if not re.fullmatch(r'#[0-9a-fA-F]{6}', accent):
        raise SystemExit('accent_color in config.ini must look like #2CE87A.')
    return accent


def load_config(path):
    section = read_section(path, 'Highlights')
    steam_id = section.get('steam_id', '')
    if len(steam_id) != 17 or not steam_id.isdigit():
        raise SystemExit('steam_id in config.ini must be a 17-digit SteamID64.')

    def folder(key, default):
        # Relative paths are relative to the project; absolute ones are kept.
        return PROJECT_DIR / section.get(key, default)

    return Config(steam_id, folder('demos_folder', 'demos'),
                  folder('clips_folder', 'clips'), find_csdm(section),
                  folder('videos_folder', 'videos'), accent_color(section, DEFAULT_ACCENT))


def find_demos(demos_dir):
    """Returns every .dem under the folder, unpacking archives not yet unpacked."""
    demos = {p.name: p for p in sorted(demos_dir.rglob('*.dem')) if p.is_file()}
    for archive in sorted(demos_dir.rglob('*.dem.*')):
        opener = ARCHIVES.get(archive.suffix)
        if not opener or not archive.is_file() or archive.stem in demos:
            continue
        target = archive.with_suffix('')
        logging.info('Unpacking %s', archive.name)
        try:
            with opener(archive, 'rb') as source:
                write_whole(source, target)
            demos[target.name] = target
        except Exception as error:
            logging.error('Could not unpack %s: %s', archive.name, error)
    return sorted(demos.values())


def is_running(program):
    result = subprocess.run(['tasklist', '/FI', f'IMAGENAME eq {program}', '/NH'],
                            capture_output=True, text=True, errors='replace')
    return program in result.stdout.lower()


def is_cs2_running():
    return is_running('cs2.exe')


def analyze(config, demo, run):
    with scratch_folder() as folder:
        result = run([config.csdm, 'json', demo, '--output-folder', folder])
        exports = list(Path(folder).glob('*.json'))
        if result.returncode != 0 or len(exports) != 1:
            raise RuntimeError(f'Analysis failed (exit code {result.returncode}).')
        return json.loads(exports[0].read_text(encoding='utf-8'))


def record(config, demo, moment, target, run):
    """Records into a scratch folder so an interrupted run leaves no partial clip."""
    target.parent.mkdir(parents=True, exist_ok=True)
    with scratch_folder(target.parent) as folder:
        run([config.csdm, 'video', 'resume'])
        result = run([config.csdm, 'video', demo,
                      str(moment.start_tick), str(moment.end_tick),
                      '--focus-player', config.steam_id,
                      '--output', folder, *VIDEO_OPTIONS])
        # CSDM picks the file name itself, inside a random subfolder.
        videos = [p for p in Path(folder).rglob('*.mp4') if p.stat().st_size > 0]
        if result.returncode != 0 or len(videos) != 1:
            raise RuntimeError(f'Recording {moment.name} failed (exit code {result.returncode}).')
        videos[0].replace(target)


def process_demo(config, demo, run=subprocess.run, cs2_running=is_cs2_running):
    match = analyze(config, demo, run)
    moments = find_moments(match, config.steam_id)
    logging.info('%s: %s', demo.name,
                 ', '.join(m.name for m in moments) or 'no highlights')
    clips = []
    match_info = {'demo': demo.name, 'date': match['date'], 'source': match.get('source'),
                  'checksum': match['checksum'],
                  **(build_summary(match, config.steam_id, moments) if moments else {})}
    for moment in moments:
        target = config.clips_dir / match_folder_name(match) / f'{moment.name}.mp4'
        if not target.exists():
            if cs2_running():
                raise GameRunning('CS2 is already open. Close it and run again.')
            logging.info('Recording %s', moment.name)
            record(config, demo, moment, target, run)
            logging.info('Saved %s', target)
        # Data for later edits (fragmovies): kill times, weapons, match details.
        info = target.with_suffix('.json')
        if not info.exists():
            write_json(info, {**clip_info(match, config.steam_id, moment), 'match': match_info})
        clips.append(target)

    if clips:
        video = config.videos_dir / f'{match_folder_name(match)}.mp4'
        if not video.exists():
            logging.info('Building the match video')
            summary = build_summary(match, config.steam_id, moments)
            build_video(clips, summary, video, FFMPEG, run, Look(config.accent))
            logging.info('Saved %s', video)
    return clips


def load_done(config):
    path = config.clips_dir / 'processed.json'
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(path.name + '.part')
    part.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding='utf-8')
    part.replace(path)


def save_done(config, done):
    write_json(config.clips_dir / 'processed.json', done)


def pending(config, demos):
    """Demos not processed yet, plus processed ones missing a match video or clip data."""
    done = load_done(config)

    def needs_work(demo):
        clips = done.get(demo.name)
        if clips is None:
            return True
        if not clips:
            return False
        video = config.videos_dir / f'{Path(clips[0]).parent.name}.mp4'
        return not video.exists() or any(not Path(c).with_suffix('.json').exists() for c in clips)

    return [d for d in demos if needs_work(d)]


def run_once(config, run=subprocess.run, cs2_running=is_cs2_running, skip=None):
    """Processes every new demo and returns how many failed.

    Names of failed demos are added to `skip`, so watch mode does not keep
    relaunching the game for a demo that cannot be recorded.
    """
    skip = set() if skip is None else skip
    done = load_done(config)
    new = [d for d in pending(config, find_demos(config.demos_dir)) if d.name not in skip]
    if not new:
        logging.debug('Nothing new.')
    failed = 0
    for demo in new:
        try:
            clips = process_demo(config, demo, run, cs2_running)
        except GameRunning as error:
            logging.error('%s', error)
            return failed + 1
        except Exception as error:
            logging.error('%s: %s', demo.name, error)
            skip.add(demo.name)
            failed += 1
            continue
        done[demo.name] = [str(c) for c in clips]
        save_done(config, done)
    return failed


def stable_snapshot(demos_dir, sleep=time.sleep):
    """False while files are still being copied into the folder."""
    def sizes():
        return {p: p.stat().st_size for p in demos_dir.rglob('*') if p.is_file()}

    before = sizes()
    sleep(10)
    return before == sizes()


def main(argv=None):
    parser = argparse.ArgumentParser(description='Make highlight clips from CS2 demos.')
    parser.add_argument('--watch', action='store_true', help='keep waiting for new demos')
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(message)s')

    config = load_config(PROJECT_DIR / 'config.ini')
    config.demos_dir.mkdir(parents=True, exist_ok=True)

    if not args.watch:
        if not pending(config, find_demos(config.demos_dir)):
            logging.info('Nothing new in %s', config.demos_dir)
            return 0
        return 1 if run_once(config) else 0

    logging.info('Watching %s (Ctrl+C to stop)', config.demos_dir)
    skip = set()
    try:
        while True:
            if stable_snapshot(config.demos_dir):
                run_once(config, skip=skip)
            time.sleep(20)
    except KeyboardInterrupt:
        return 0


if __name__ == '__main__':
    sys.exit(main())
