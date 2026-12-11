# Highlight engine

Turns Counter-Strike 2 demos into clips and one branded video per match. It records through the
official [CS Demo Manager](https://cs-demo-manager.com) command line, so it needs Windows, Steam
and CS2 on the same PC.

For every demo in `demos/` it finds the rounds where the player got a 3K, a 4K, an ace or won a
clutch (1v2 and up), records each as a clip, and joins them into a video: intro, the clips with a
watermark, a match summary and an outro.

## Setup

1. Install CS Demo Manager (3.21.1 or later), Python 3.14 and Node.js. Keep Steam running.
2. Copy `config.ini.template` to `config.ini` and set `steam_id`.
3. Run `npm install` in `video/`.
4. Copy the CS2 icons for the outro from your game install (they are Valve's, so they are not in
   this repository): `python tools/extract_cs2_icons.py path/to/Source2Viewer-CLI.exe`.
   The tool is at https://valveresourceformat.github.io. Without the icons the outro shows only
   the logo.

## Use

Put `.dem`, `.dem.bz2`, `.dem.gz` or `.dem.zst` files in `demos/`, then run
`python make_clips.py`, or `python make_clips.py --watch` to keep waiting for new demos.

CS2 opens on screen while recording, so leave the PC alone until it closes.

| Output | Where |
|---|---|
| One clip per highlight | `clips/<date>_<map>_<id>/r12_3k.mp4` |
| Data for each clip: kill times, weapons, headshots, tick range, match details | the `.json` next to the clip |
| One video per match | `videos/<date>_<map>_<id>.mp4` |
| Demos already done | `clips/processed.json` |

Finished work is skipped on the next run. To redo a video, delete it; to record a demo again,
remove its entry from `clips/processed.json` and delete its clips.

## Settings

All in `config.ini`. `accent_color` sets the colour of the logo's J, the intro, the outro and the
watermark (default `#2CE87A`).

CS Demo Manager draws a "who is talking" panel into recordings. To hide it, set
`"csdm_voice_indicator": false` in `game/csgo/cfg/csdm_settings.json` inside the CS2 install
(the file appears after the first recording).

## Parts

- `highlights.py` picks the moments from the analyzed match.
- `make_clips.py` is the entry point: finds demos, analyzes, records, keeps track.
- `match_video.py` renders the animations and joins the match video with FFmpeg.
- `video/` holds the animations ([Remotion](https://remotion.dev)): `Intro`, `Summary`, `Outro`,
  the `Overlay` watermark and the standalone `Logo` animation.

Tests: `python -m unittest discover -s tests -t .`
