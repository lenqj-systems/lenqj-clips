/**
 * The database, step by step. A step that has shipped is never edited: a change is a new step at the end.
 * Times are ISO text in UTC, which sorts as it reads. JSON columns say so.
 */
export const migrations: readonly string[] = [
  `
  CREATE TABLE players (
    id TEXT PRIMARY KEY,
    -- the name in their page's address: /<handle>
    handle TEXT NOT NULL UNIQUE,
    -- how a demo names them, whatever they signed in with
    steam_id TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    avatar TEXT,
    show_stats INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  ) STRICT;

  -- Only the hash of a session's secret is kept: a copy of this file signs nobody in.
  CREATE TABLE sessions (
    secret_hash TEXT PRIMARY KEY,
    player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  ) STRICT;

  -- Steam's answers that were already used to sign in.
  CREATE TABLE used_answers (
    nonce TEXT PRIMARY KEY,
    used_at TEXT NOT NULL
  ) STRICT;

  CREATE TABLE matches (
    id TEXT PRIMARY KEY,
    player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    game_id TEXT NOT NULL,
    -- the match's own fingerprint, the same from every copy of its demo
    checksum TEXT NOT NULL,
    map_id TEXT NOT NULL,
    source_id TEXT NOT NULL,
    played_on TEXT NOT NULL,
    us INTEGER NOT NULL,
    them INTEGER NOT NULL,
    -- JSON: the player's numbers; every round, both scoreboards and the kills by weapon
    stats TEXT NOT NULL,
    detail TEXT NOT NULL,
    -- in the player's library: its first play is ready, or it has none
    shown_at TEXT,
    -- its newest video came in; the player last looked
    fresh_at TEXT,
    seen_at TEXT,
    -- everything that could be cut from it has been
    done_at TEXT,
    created_at TEXT NOT NULL,
    UNIQUE (player_id, checksum)
  ) STRICT;

  CREATE TABLE demos (
    id TEXT PRIMARY KEY,
    player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    game_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    received_bytes INTEGER NOT NULL DEFAULT 0,
    sha256 TEXT,
    -- when the file was last changed on the player's computer: the closest a demo comes to a match's date
    file_date TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('uploading', 'processing', 'rejected', 'failed', 'ready')),
    refusal TEXT,
    match_id TEXT REFERENCES matches(id) ON DELETE SET NULL,
    added_at TEXT NOT NULL,
    changed_at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX demos_by_player ON demos (player_id, state);

  -- Work for the machines that do the heavy part. A worker claims a job for a while and keeps saying it is
  -- alive; when it goes silent the job goes back in line.
  CREATE TABLE jobs (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    -- what the work is about: a demo's id for the kind 'demo'
    subject_id TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('queued', 'running', 'done', 'failed')),
    attempt INTEGER NOT NULL DEFAULT 0,
    -- the current claim: a worker whose claim was given to another is turned away
    lease TEXT,
    lease_until TEXT,
    worker TEXT,
    -- JSON: how far it is
    step TEXT,
    error TEXT,
    created_at TEXT NOT NULL,
    changed_at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX jobs_by_state ON jobs (state, created_at);
  CREATE INDEX jobs_by_subject ON jobs (subject_id);

  -- Every finished or coming video, a play or a montage. Private until posted_at is set.
  CREATE TABLE videos (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('play', 'montage')),
    match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    -- the engine's name for it within its match: "r12_3k", "montage"
    key TEXT NOT NULL,
    title TEXT NOT NULL,
    duration_sec REAL NOT NULL,
    round INTEGER NOT NULL DEFAULT 0,
    tag TEXT NOT NULL DEFAULT '',
    weapon TEXT NOT NULL DEFAULT '',
    kills INTEGER NOT NULL DEFAULT 0,
    -- how good a play is; the best of its match is marked
    weight REAL NOT NULL DEFAULT 0,
    best INTEGER NOT NULL DEFAULT 0,
    -- JSON: the play kinds it counts under
    kinds TEXT NOT NULL DEFAULT '[]',
    ready_at TEXT,
    posted_at TEXT,
    views INTEGER NOT NULL DEFAULT 0,
    rep INTEGER NOT NULL DEFAULT 0,
    UNIQUE (match_id, key)
  ) STRICT;
  CREATE INDEX videos_posted ON videos (posted_at) WHERE posted_at IS NOT NULL;
  CREATE INDEX videos_by_player ON videos (player_id);

  -- The files of a video: a format ('wide', 'tall') or its 'poster'.
  CREATE TABLE video_files (
    video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    part TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    PRIMARY KEY (video_id, part)
  ) STRICT, WITHOUT ROWID;

  CREATE TABLE rep (
    video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    given_at TEXT NOT NULL,
    PRIMARY KEY (video_id, player_id)
  ) STRICT, WITHOUT ROWID;

  CREATE TABLE follows (
    follower_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    followed_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    PRIMARY KEY (follower_id, followed_id)
  ) STRICT, WITHOUT ROWID;
  CREATE INDEX follows_by_followed ON follows (followed_id);

  CREATE TABLE comments (
    id TEXT PRIMARY KEY,
    video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    author_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    written_at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX comments_by_video ON comments (video_id, written_at);

  -- What a video gathered each day, for what is trending.
  CREATE TABLE video_days (
    video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    views INTEGER NOT NULL DEFAULT 0,
    rep INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (video_id, day)
  ) STRICT, WITHOUT ROWID;
  CREATE INDEX video_days_by_day ON video_days (day);

  -- Who already counted as a view today, as a hash salted with that day's secret; both are deleted the next day.
  CREATE TABLE viewers (
    video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    viewer_hash TEXT NOT NULL,
    PRIMARY KEY (video_id, day, viewer_hash)
  ) STRICT, WITHOUT ROWID;
  CREATE TABLE view_salts (
    day TEXT PRIMARY KEY,
    salt TEXT NOT NULL
  ) STRICT;
  `,

  // Teammates' plays: a demo holds the player's whole side.
  `
  -- NULL for someone known only from another player's demo: what was cut of them waits until they sign in.
  ALTER TABLE players ADD COLUMN joined_at TEXT;
  UPDATE players SET joined_at = created_at;

  -- Who uploaded the demo, when it was a teammate and not the player; and the code of the link to its plays.
  ALTER TABLE matches ADD COLUMN uploaded_by TEXT REFERENCES players(id) ON DELETE SET NULL;
  ALTER TABLE matches ADD COLUMN claim_code TEXT;
  CREATE UNIQUE INDEX matches_by_claim ON matches (claim_code) WHERE claim_code IS NOT NULL;
  -- The same match, as each of its players has it.
  CREATE INDEX matches_by_checksum ON matches (checksum);
  CREATE INDEX demos_by_match ON demos (match_id);

  -- Who played on the player's side of a match they uploaded, in the scoreboard's order.
  CREATE TABLE mates (
    match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    steam_id TEXT NOT NULL,
    name TEXT NOT NULL,
    place INTEGER NOT NULL,
    -- how many plays the engine found for them; NULL until it has looked
    plays INTEGER,
    PRIMARY KEY (match_id, steam_id)
  ) STRICT, WITHOUT ROWID;
  CREATE INDEX mates_by_steam_id ON mates (steam_id);
  `,

  // Montages a player puts together themselves, from plays of any of their matches.
  `
  CREATE TABLE new_videos (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('play', 'montage')),
    -- the match it was cut from; NULL for a montage its player put together
    match_id TEXT REFERENCES matches(id) ON DELETE CASCADE,
    player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    -- the engine's name for it within its match: "r12_3k", "montage"; "mix" when it has none
    key TEXT NOT NULL,
    title TEXT NOT NULL,
    duration_sec REAL NOT NULL,
    round INTEGER NOT NULL DEFAULT 0,
    tag TEXT NOT NULL DEFAULT '',
    weapon TEXT NOT NULL DEFAULT '',
    kills INTEGER NOT NULL DEFAULT 0,
    -- how good a play is; the best of its match is marked
    weight REAL NOT NULL DEFAULT 0,
    best INTEGER NOT NULL DEFAULT 0,
    -- JSON: the play kinds it counts under
    kinds TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    ready_at TEXT,
    posted_at TEXT,
    views INTEGER NOT NULL DEFAULT 0,
    rep INTEGER NOT NULL DEFAULT 0,
    UNIQUE (match_id, key)
  ) STRICT;
  INSERT INTO new_videos (id, kind, match_id, player_id, key, title, duration_sec, round, tag, weapon, kills, weight, best, kinds, created_at, ready_at, posted_at, views, rep)
    SELECT v.id, v.kind, v.match_id, v.player_id, v.key, v.title, v.duration_sec, v.round, v.tag, v.weapon, v.kills, v.weight, v.best, v.kinds, m.created_at, v.ready_at, v.posted_at, v.views, v.rep
    FROM videos v JOIN matches m ON m.id = v.match_id ORDER BY v.rowid;
  DROP TABLE videos;
  ALTER TABLE new_videos RENAME TO videos;
  CREATE INDEX videos_posted ON videos (posted_at) WHERE posted_at IS NOT NULL;
  CREATE INDEX videos_by_player ON videos (player_id);

  -- The plays of a montage its player put together, in their order.
  CREATE TABLE montage_plays (
    montage_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    place INTEGER NOT NULL,
    play_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    PRIMARY KEY (montage_id, place)
  ) STRICT, WITHOUT ROWID;
  CREATE INDEX montage_plays_by_play ON montage_plays (play_id);
  `,

  // Teams: players who are together in match after match.
  `
  CREATE TABLE teams (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    -- the team's mark: up to four letters
    tag TEXT NOT NULL,
    -- the code of the team's own link, which lets anyone in
    invite_code TEXT NOT NULL UNIQUE,
    made_at TEXT NOT NULL
  ) STRICT;

  -- Who is in a team, and who was asked. The one who is in longest looks after it.
  CREATE TABLE team_members (
    team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    -- where they stand in the team's list
    place INTEGER NOT NULL,
    -- the code of the link made for them alone; NULL for whoever came in by the team's own
    invite_code TEXT UNIQUE,
    -- NULL while they were only asked
    joined_at TEXT,
    PRIMARY KEY (team_id, player_id)
  ) STRICT, WITHOUT ROWID;
  -- A player is in one team at a time. More than one can ask them.
  CREATE UNIQUE INDEX team_members_in ON team_members (player_id) WHERE joined_at IS NOT NULL;
  CREATE INDEX team_members_by_player ON team_members (player_id);

  -- The team a montage was made for, which has it too. When its player leaves, or the team ends, it is only theirs.
  ALTER TABLE videos ADD COLUMN team_id TEXT REFERENCES teams(id) ON DELETE SET NULL;
  CREATE INDEX videos_by_team ON videos (team_id) WHERE team_id IS NOT NULL;
  `,
]
