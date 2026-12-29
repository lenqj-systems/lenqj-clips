# LENQJ server

Connects the site (`../app`) to the highlights engine (`../engine`). Players sign in with Steam and upload a CS2 demo here; the engine takes the demo, sends back the plays, the montage and the match's stats, and the player's page shows them as they arrive.

```
player's browser                 server/                      Windows PC with CS2
                                                              engine/platform_worker.py
  upload a demo    ──────────▶   keeps it, puts it in line
                                          ◀──────────────     asks for the next demo
  "round 14 of 20" ◀──────────   passes on where it is        analyzes, records, cuts
  plays, one by one ◀─────────   stores them  ◀──────────     sends the match, then each video
```

One Node.js program, one SQLite file, and a folder with the demos and the videos. It also serves the built site, so everything runs on one address.

## Try it on one PC

On the Windows PC that has CS2, with Steam open and signed in. It needs [Node.js](https://nodejs.org) 22.18 or later, [Python](https://www.python.org/downloads/) 3.14 or later and [CS Demo Manager](https://cs-demo-manager.com) 3.21.1 or later. Then, in the project's folder:

```bash
python start.py
```

It says what the PC still needs, if anything. The first start installs the packages, writes `.env` and builds the site, which takes a few minutes. Then the site opens on http://localhost:8787 and the engine waits for demos: sign in with Steam and upload a demo you played in. CS2 opens to record it, so leave the PC alone until it closes.

Ctrl+C stops both. A demo it was working on goes back in line and carries on at the next start.

### By hand

The same, one part at a time, for when the server and the engine run on different computers. The engine's PC also needs the setup in `../engine/README.md`.

1. Build the site:

   ```bash
   cd app
   npm install
   npm run build:live
   ```

2. Start the server. `npm run setup` writes `.env` with a token of its own and prints two lines for the engine:

   ```bash
   cd server
   npm install
   npm run setup
   npm start
   ```

3. Fill in `[Platform]` in `engine\config.ini` with the two printed lines (add the heading if your file has none) and start the worker:

   ```bash
   cd engine
   python platform_worker.py
   ```

4. Open http://localhost:8787, sign in with Steam and upload a demo you played in.

To work on the site with the server behind it, set `PUBLIC_URL=http://localhost:5173` in `.env`, start the server, run `npm run dev:live` in `app/` and open http://localhost:5173. The server takes changes only from the address in `PUBLIC_URL`, so set it back afterwards.

## Put it on a domain

The server can run anywhere; only the engine needs Windows and CS2. The engine reaches out to the server, so the PC it runs on needs no open port.

The steps use `clips.lenqj.ro` as the example. The site needs an address of its own, so a subdomain works and a folder such as `lenqj.ro/clips` does not.

1. In the domain's DNS settings, add an `A` record named `clips` that points to the machine the server runs on. What already runs on `lenqj.ro` stays as it is.

2. In `server/.env`:

   - `PUBLIC_URL=https://clips.lenqj.ro`, without a path. Links, sign-in and the address on the videos all follow it.
   - `TRUST_PROXY=1`, and keep `HOST=127.0.0.1`.

3. In front of the server, a web server with a certificate that passes everything on to port 8787. Caddy gets the certificate by itself, and this is its whole configuration:

   ```
   clips.lenqj.ro {
   	reverse_proxy 127.0.0.1:8787
   }
   ```

   With nginx, also set `client_max_body_size 40m`: demos arrive in parts of up to 32 MB.

4. In `engine\config.ini`, `server = https://clips.lenqj.ro`.

Run one copy of the server per data folder, and let the system restart it when the machine starts. Back up `data/` (the players, their matches and videos) and `.env`.

### Move to another domain

1. Point the new domain at the same machine. Change `PUBLIC_URL` in `.env` and `server` in `engine\config.ini`, then restart both. New videos carry the new address, and players sign in once more.

2. Keep the old address and let it send people on: links already shared use it, and so do the videos already downloaded. With Caddy:

   ```
   lenqj-clips.ro {
   	reverse_proxy 127.0.0.1:8787
   }

   clips.lenqj.ro {
   	redir https://lenqj-clips.ro{uri} permanent
   }
   ```

## Settings

All in `.env`; `.env.example` explains each one. `.env` and `data/` stay out of git.

| Setting | Default | What it is |
|---|---|---|
| `PUBLIC_URL` | `http://localhost:8787` | The address people open; the videos carry it too, once it is an `https://` one |
| `HOST`, `PORT` | `127.0.0.1`, `8787` | Where the server listens |
| `TRUST_PROXY` | off | `1` behind a reverse proxy |
| `DATA_DIR` | `data` | The database, the demos and the videos |
| `SITE_DIR` | `../app/dist-live` | The built site |
| `WORKER_TOKEN` | written by `npm run setup` | The engine's password, at least 32 characters |
| `STEAM_API_KEY` | none | Optional; without it names and avatars come from public profile pages |
| `TEAM_PLAYS` | on | `0` leaves out the plays of the player's teammates, which take the engine several times longer than the player's own |
| `MAX_DEMO_MB` | `1500` | The largest demo |
| `DEMOS_AT_ONCE` | `5` | How many one player can have on the way |
| `MONTAGES_AT_ONCE` | `3` | How many montages one player can have in the making, their team's included |
| `MIN_FREE_GB` | `5` | Disk space that uploads never use |

## What happens to a demo

1. It arrives in parts. A broken connection costs one part: the same file, picked again, carries on where it stopped. An upload nobody finishes is deleted after 7 days.
2. The whole file is checked and goes in line. The worker that asks next gets it, and has to say every 20 seconds that it is still there. After 3 minutes of silence the demo goes back in line.
3. The match comes first, then each play as soon as it is cut, then the montage. A second try goes on from what is already here.
4. The player's own part is done here, and the demo goes in line once more, for their teammates: the plays of each, a montage for each, and one of the whole team. Demos that players wait for go first; this one makes way after the play it is on. A teammate who has signed in here finds the match in their own My plays, the others get a link that hands it over. `TEAM_PLAYS=0` leaves this step out.
5. When all of it is done, the demo file is deleted; the match and its videos stay.
6. A file that is not a demo, or a demo the player is not in, is refused and the player reads why. If something breaks on our side it is tried 3 times, and then the player can send it back with **Try again**.

## What happens to a montage a player puts together

1. The player picks 2 to 20 of their own finished plays, from any of their matches, and may name the montage. Any other video is refused as if it did not exist.
2. It goes in line ahead of the demos, as it is quick work next to recording one. Until it is made, its picture is that of its strongest play, and it keeps it. Its length is that of its plays, the intro and the outro; once made, what the engine measured.
3. The engine fetches the plays from here and joins them, so CS2 stays closed.
4. It can be cancelled at any point; the engine hears so the next time it speaks. If something breaks it is tried 3 times, and then the player can send it back with **Try again**.
5. A finished one is a video like any other: private until posted, and deleted for good when its player deletes it. The plays in it stay.

## What makes a team

1. A player names it and picks others they have played with. Each of them gets a link of their own, and whoever has signed in here before also finds the invite on their Team page. The team has one more link, for anyone.
2. Nobody is in until they say so. A personal link works only for the player it was made for, matched by Steam ID.
3. A match is the team's when three or more of its players were on the same side. The last 30 days are looked up in the libraries of those who have joined. Who was invited counts among the three, so a new team starts with what it has already played.
4. The stats are worked out from those matches when the page is asked for; nothing is stored twice.
5. A match's montage is a montage like the ones in the Studio: joined from the plays of who has joined, once per match, posted by whoever asked for it.

## How it is put together

```
src/
  app.ts        the routes, and who may call them
  services.ts   every part, made once and passed on; tests replace the clock, Steam and the disk here
  contract.ts   the shapes of the answers, taken from the site's own types: the two cannot drift apart
  auth/         Steam sign-in and sessions
  demos/        uploads, from the first byte to the line
  jobs/         the line of work; it knows nothing about demos, so a new kind of work is a new name
  worker/       what the engine calls: take a demo, say how far it is, send the match and the videos
  games/        what is specific to CS2: demo files, maps, weapons, and how plays are named
  matches/      the library and the stats
  team/         the plays of a player's teammates and the links that hand them over; teams, their invites, matches and montages
  studio/       the montages players put together from their own plays
  videos/       the files, who may watch them, views
  community/    posting, +rep, follows, comments, search, public pages
  events/       tells open pages what changed
  store/        SQLite and its migrations
  site/         serves the built site, with a preview for links shared in chats
```

- **A private video** opens only for its owner, who sees its picture even before the video is whole. Posting it, or copying its link, opens it to everyone; Make private closes it again.
- **A teammate's play** can also be watched by the player whose demo it came from, and by who is in a team with them if the play is from a team match. Downloading and posting stay with its owner, and only the account that is that player in the demo can take what waits behind a link.
- **Changes** are only taken from the site's own address, so another page cannot act for a signed-in player.
- **The database** changes only by adding a step at the end of `src/store/migrations.ts`; it runs at the next start.

## Extending it

- **A game:** one file like `src/games/cs2.ts`, registered in `src/games/index.ts`, plus its entry in the site (`../app/README.md`).
- **A part of the site that is only designed so far** (the Studio's edits, Premium and the rest): its routes here, its calls in `../app/src/data/http/areas.ts`, then its name in `LIVE` in `../app/src/config/site.ts`. Its pages, links and buttons appear with that name.
- **Another kind of work** for a machine, such as rendering an edit: a new kind with its `Trade` (`src/worker/line.ts`), which says what the engine needs to know and what happens when it is done, added to `posts` in `src/services.ts`. The order there is the order the work is done in. `src/studio/montages.ts` is a short example.

## Not here yet

- The Studio's edits, picked kills, looks and loadout, Premium, matches that come in from Steam or FACEIT on their own, posting to other sites. The live site does not show them.
- Deleting a match, a comment or an account, and reporting a comment.

## Checks

`npm run check` runs types, lint and tests. It needs `npm install` in `app/` too, because the tests read the server's answers with the site's own code. The engine's half of the conversation is tested in `../engine/tests`; both halves read `../engine/tests/facts.json`.
