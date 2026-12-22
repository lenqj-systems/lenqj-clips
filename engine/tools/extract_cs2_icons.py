"""Copies the CS2 icons used in the outro from the installed game into video/public/cs2.

The icons belong to Valve, so they are not stored in this repository. Needs the
Source 2 Viewer command-line tool (https://valveresourceformat.github.io):

    python tools/extract_cs2_icons.py path/to/Source2Viewer-CLI.exe
"""

import argparse
import shutil
import subprocess
import tempfile
from pathlib import Path

TARGET = Path(__file__).resolve().parent.parent / 'video/public/cs2'
DEFAULT_GAME = Path('C:/Program Files (x86)/Steam/steamapps/common/Counter-Strike Global Offensive')
EQUIPMENT = 'panorama/images/icons/equipment/'
DEATH_NOTICE = 'panorama/images/hud/deathnotice/'
# Name in the game -> name the outro expects.
ICONS = {
    'ak47': 'ak47', 'awp': 'awp', 'c4': 'c4', 'deagle': 'deagle', 'hegrenade': 'hegrenade',
    'knife_karambit': 'knife_karambit', 'm4a1': 'm4a1', 'icon_headshot': 'headshot',
}


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('viewer', type=Path, help='path to Source2Viewer-CLI.exe')
    parser.add_argument('--game', type=Path, default=DEFAULT_GAME, help='CS2 install folder')
    args = parser.parse_args()
    package = args.game / 'game/csgo/pak01_dir.vpk'
    if not package.is_file():
        raise SystemExit(f'CS2 files not found: {package}')

    with tempfile.TemporaryDirectory() as folder:
        for path in (EQUIPMENT, DEATH_NOTICE):
            subprocess.run([args.viewer, '-i', package, '-o', folder, '-d',
                            '--vpk_filepath', path], check=True, stdout=subprocess.DEVNULL)
        found = {p.stem: p for p in Path(folder).rglob('*.svg')}
        missing = sorted(set(ICONS) - set(found))
        if missing:
            raise SystemExit(f'Icons not found in the game files: {", ".join(missing)}')
        TARGET.mkdir(parents=True, exist_ok=True)
        for source, name in ICONS.items():
            shutil.copyfile(found[source], TARGET / f'{name}.svg')
    print(f'Copied {len(ICONS)} icons to {TARGET}')


if __name__ == '__main__':
    main()
