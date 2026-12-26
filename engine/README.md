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

## For the site

`platform_worker.py` makes the plays for the demos players upload to the site (`../server`). It asks the
site for the next demo, analyzes and records it here, and sends back the match, then each play as soon
as it is cut, then the montage.

After that the same demo comes back for the rest of the team: the plays of each teammate, a montage for
each of them, and one montage of the whole team, in the order the plays happened. A demo that a player
waits for goes first, so the team's turn makes way after the play it is on and carries on later.
`TEAM_PLAYS=0` in `server/.env` leaves the teammates out.

A montage a player put together on the site comes before any demo. Its plays come back from the site as they
are and are joined here, so CS2 does not open for it.

With the site on this PC too, `python start.py` in the project's folder does all of this by itself. With the
site on another computer:

1. Do the setup above. `steam_id` can stay empty: the site says whose plays to look for.
2. Run `npm run setup` in `server/` and fill in `[Platform]` in `config.ini` with the two lines it prints.
   The token is a password; `config.ini` is not in git.
3. Keep Steam running and start `python platform_worker.py`. With `--once` it does the demos that are
   waiting now, then stops.

While you have CS2 open yourself, all of it waits until you close it. Stop the worker with Ctrl+C: its demo goes
back in line and carries on from the plays already made. Unfinished work stays in `work/` for three days.
A match with many plays takes a few GB there while it is being made.

Every video is made for the site twice, 16:9 and 9:16 (the middle of the picture, without the kill feed).
The 9:16 montage is the plays one after another, without the intro, the summary and the outro.

## Settings

All in `config.ini`. `accent_color` sets the colour of the logo's J, the intro, the outro and the
watermark (default `#2CE87A`). The site's videos have their own, in `[Platform]` (default `#FF0000`, the
red of the site's logo).

The watermark and the outro say lenqj.ro. On the site's videos they say the site's own address, which the
server sends with each demo (`PUBLIC_URL` in `server/.env`).

CS Demo Manager draws a "who is talking" panel into recordings. To hide it, set
`"csdm_voice_indicator": false` in `game/csgo/cfg/csdm_settings.json` inside the CS2 install
(the file appears after the first recording).

## Parts

- `highlights.py` picks the moments from the analyzed match.
- `make_clips.py` is the entry point: finds demos, analyzes, records, keeps track.
- `match_video.py` renders the animations and joins the match video with FFmpeg.
- `platform_worker.py` is the entry point for the site: takes one demo after another and decides what to make
  of each, for the player and for their team.
- `demo_work.py` is one demo on this PC: reads it, finds a player's plays, cuts them, joins the montages. What
  it makes stays in the demo's folder, so another try goes on from there.
- `mix_work.py` is one montage a player put together: gets its plays from the site and joins them.
- `one_pc.py` is what `../start.py` runs: it checks the PC, gets the project ready, and runs the site's server
  and the worker together.
- `platform_api.py` talks to the site: asks for work, says it is alive, downloads demos, sends videos in
  parts and tries again when the connection drops.
- `match_facts.py` is what the site gets to know about a match. `tests/facts.json` is an example, checked by
  the site's tests too.
- `web_video.py` makes the files a browser plays, `demo_files.py` unpacks and checks demos, `commands.py`
  runs the other programs and closes them when asked to stop.
- `video/` holds the animations ([Remotion](https://remotion.dev)): `Intro`, `Summary` (a player's last page)
  and `TeamSummary` (a team's), which share `LastPage`, `Outro`, the `Overlay` watermark and the standalone
  `Logo` animation.

Tests: `python -m unittest discover -s tests -t .`
