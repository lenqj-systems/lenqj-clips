# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: React + TypeScript + Vite, chosen by Claude on the owner's request ("your recommendation"). Reason: the owner's first requirement is that everything can be extended and configured without rewrites, so the app is built around typed configuration and plugin registries (games, play types, video templates, output formats, publish destinations) behind a data adapter that runs on mock data until the highlight backend is connected. Runs locally; hosting is undecided.

## Users

Counter-Strike players, as a public product, on two sides of one platform:

- Players: they sign in, upload the demo files of their own matches and get their plays back as finished clips and montages, without recording or editing anything. The same demos also feed a stats tracker of their own play: overall stats, a trust reading and a page per match. Matches can also come in on their own once the player links Steam and FACEIT (designed, not built; see Operating Context), and a Studio lets them make a video of their own from any match.
- Viewers: the community that comes to watch highlights, clips and fragmovies, follow creators and browse by game and by kind of frag. Every signed-in player is part of it too: after signing in they reach their own plays, the community and the demo upload.

Games in scope from the start: CS2 and CS 1.6, with room for other Counter-Strike versions ("CS2/CS1.6 etc." in the owner's words). The platform must be designed for future multi-game expansion beyond Counter-Strike.

## Product Purpose

An underground esports media platform for gaming highlights and fragmovies, with an automatic video system behind it. A player signs in and uploads the demo of a match; the server does the rest asynchronously: it takes the demo, analyzes it, extracts the player's plays and then makes the montages. The owner already has a highlight base that finds the plays automatically; the product wraps it in that pipeline and in a community where the results are watched. Success: a player uploads a demo and gets back plays and a montage they would actually post, and viewers come to the platform for the best Counter-Strike frags.

The owner widened the scope to a stats tracker (confirmed): the product is "un mix intre tracker care sa ai si posibilitate de montaj", a mix of a tracker and a montage maker. The player's profile shows overall stats from their demos (rating, K/D, ADR, headshots, KAST, maps, weapons), the "trust factor" and the details behind them, and every number leads to the plays behind it and to a montage made from them.

The public homepage (confirmed by the owner) carries: a massive featured fragmovie hero, trending clips, latest uploads, most watched fragmovies, CS2 categories, featured creators and a game selection interface.

## Positioning

Brand stance, in the owner's words: an "edgy, underground esports media platform" whose identity "combine[s] underground Counter-Strike fragmovie culture with modern premium esports branding"; the homepage "should feel like entering an exclusive gaming media community". Market positioning beyond that (against which competitors, for which price) is undecided and not to be invented. Confirmed facts that may carry it later: the input is the game's own demo files (the owner corrected this; the earlier VOD input is dropped), the play detection already exists in the owner's base, the whole pipeline runs without the player stepping in, and CS 1.6 is a first-class game next to CS2.

## Operating Context

- Input (confirmed): demo files of the player's own matches, uploaded by hand after signing in.
- Matches on their own (designed from the owner's references, not built or tested against either service): Steam through Valve's match history sharing, which any site can use: the player saves the authentication code for their match history and the code of their newest match, the server walks forward from that code to each new match, and an account of ours logged into the game asks for each demo's download link. Adding that account as a Steam friend is optional; it sees when a match ends and messages the player when their plays are ready, and without it the server checks every 30 minutes. When the saved code stops working the screen asks for the newest one again. Limits shown to the player: Valve keeps demos about four weeks, only matches on Valve servers come in, nothing before the first code. FACEIT: the match list comes from FACEIT, and a browser extension of ours fetches each new demo behind the player's FACEIT login and sends it to us (the owner's idea, taken from a reference site). CS 1.6, LAN and older demos stay a manual upload.
- Mark a round while playing (idea from a reference, assumed feasible): typing !lenqj in the match chat makes the server cut that round when the demo comes in. To verify: which chat lines the demo records (team chat may be missing from server-side demos).
- Pipeline (confirmed): the upload sends an asynchronous request to the server; the server takes the demo, analyzes it, extracts the plays, then makes the montages. The interface shows each demo moving through upload, queue, analysis, plays and montage, and the plays appear in the player's account as soon as they are ready, without the player waiting on the page.
- Outputs: the player's plays as clips and a montage per demo (the montages are confirmed in the demo flow). Confirmed earlier for the VOD flow and not yet re-confirmed for demos: a vertical 9:16 short per play and automatic publishing to the player's connected accounts.
- Stats (confirmed in scope; how they are computed is assumed): every stat comes from the demos the player uploaded, nothing else, and says how many matches it covers. The rating is the platform's own number (1.00 is an average player), never presented as HLTV's or FACEIT's. Valve keeps the real Trust Factor hidden, so the interface shows the platform's own estimate, labeled "Our estimate", read from demo signals (matches finished, teamkills, team damage, AFK rounds); Steam signals (account age, VAC and game bans, hours, Steam level) are shown as joining it once Steam is linked. CS 1.6 demos carry no ADR, KAST or assists, so those show as missing, never estimated.
- Montages from the tracker (assumed from the owner's tracker-plus-montage request): besides the automatic montage per demo, the player can ask the server for a montage cut from their stats, such as every ace, every clutch won, the plays from one map or from several picked matches. It is queued and made like any other montage; the player picks what goes in, never edits it.
- Player control (confirmed): none inside the automatic pipeline. The owner removed the keep or drop step ("ideea aia de keep drop nu trebuie"); there is no review, no editor and no manual trimming. The only question the interface may ask is which player in the demo is the uploader, when the server cannot tell on its own (an assumption, listed under open decisions).
- Studio (an optional second path, from the owner's references: a site's HUD, crosshair and signature settings, another's studio, weapon loadouts and edits; the ideas are taken, never their look, names or copy): after processing, the player picks kills on the map of a match, in any number and from any rounds, then sets up the video and the server renders it. The settings: which HUD pieces show (top panel, radar and its size, money and chat together, equipment, X-ray), the kill feed (only my kills, keep on screen), HUD color and size, the crosshair (the one in the demo, ours, a CS2 crosshair code, none), skins per loadout for agents, knife, gloves and weapons, shown only in the video, a color look, camera (fly-in intro, slow motion, third-person replay, night maps), sky and smoke color, music genres cut on the beat with a music and game sound mix, and the player's stamp: intro, nameplate, round, outro, thumbnail and country flag in one style. Settings can be imported from the CS2 config file. "Use these for every video" makes them the player's defaults, automatic plays and montages included. Three layouts are on the table: tabs beside a preview, clicking the pieces on the frame, and starting from a ready look.
- Edits (from a reference): ready-made edits cut to a track (genre, tempo, length, which kind of kill goes where), filled from the player's kills of the last four weeks, with each kill swappable. An edit the player lacks kills for says what is missing instead of rendering. Tracks are assumed to come from a licensed library of our own.
- The owner asked to see interface previews first, published as design artifacts; the app itself is not being built yet, and the backend is not wired, so previews run on clearly labeled sample data.
- The first round of review-screen directions (server banners, rarity tiers, pick/ban veto, letterboxed fragmovie) was rejected as dated and too retro ("mega low… old style"); it is kept as an archive only. The media-platform homepage built to the brand brief below is the lead direction. The signed-in screens follow it: the demo upload with its processing queue, linking Steam and FACEIT, the player's own plays, the player's profile with their stats (three variants: a dashboard, a poster, a match-by-match feed), the page of one match (scoreboard, rounds, plays, montage), and the Studio: picking kills on the map, setting up the video (three variants) and edits. Their header reads Community, Profile, Matches, Plays, Studio, Upload. The keep or drop review screens built before the demo correction are archived.

## Capabilities and Constraints

- Everything must be extensible and easy to configure: adding a game, a play type, a video template, an output format or a destination should be a configuration or plugin entry, not a code rewrite.
- Open decisions (record answers here when made): how players sign in (Sign in through Steam fits Counter-Strike: any site can offer it, and it gives the player's Steam ID without asking); how the server finds the uploader among the players in a demo (assumed: a Steam ID saved once on the account, with a pick-your-player question when it cannot match, as with many CS 1.6 demos); which demo formats and sizes are accepted (assumed: .dem, plus the compressed .dem.gz, .dem.bz2 and .zip downloads); how long demos are stored; the render backend; whether shorts and automatic publishing stay in the demo flow and which platforms ship first; whether a player's plays are public in the community by default or private until shared; whether videos play on the platform itself or link out to published copies (and where view counts come from); whether the interface red should move to the logo's brighter red; whether a player's profile and stats are public, and whether other players see the trust estimate; the formula behind the platform's rating and which signals feed the trust estimate; which Studio layout to keep, and whether Studio settings apply to automatic videos by default; whether the renderer can put chosen skins, agents and gloves on a demo's playback; where the music comes from and its licensing; whether rendering is limited per player (a reference uses paid plans and weekly tokens; the designs show no prices); ideas seen in the references and not in scope: aim stats such as reaction time and crosshair placement, and community verdicts on suspected cheaters; which games follow Counter-Strike; pricing; product name; UI languages.
- The repository name "lenqj-clips" is a working name, not a confirmed product name.

## Brand Commitments

Binding brief from the owner for every screen:

- Almost entirely black interface, with a dark red accent.
- Oversized uppercase typography and a strong visual hierarchy.
- Industrial visual elements; subtle noise and grain textures.
- Sharp rectangular video cards; high-contrast cinematic thumbnails made from real game frames, never drawn scenes ("vreau sa pui imagini reale frumoase").
- Minimal borders and separators.
- Avoid: excessive rounded cards, generic gradients, excessive glassmorphism, typical SaaS dashboard aesthetics.
- Built for future multi-game expansion: games are entries the platform reads, never hard-wired.
- The logo is the anchor ("in jurul logoului asta ne invartim"): the LENQJ wordmark in `brand/lenqj-logo-black-red.svg`, heavy LENQ letters with a red J whose hook runs under the whole word. On the black interface the letters turn light (`brand/lenqj-logo-on-dark.svg`) and the J stays the logo's own red; the logo is never recoloured to the interface's darker red.

## Evidence on Hand

None yet: no real demos, detected plays, users, testimonials, metrics or partner logos are in the repository. All interface content is synthetic sample data and must stay labeled as such; never present invented player counts, ratings, customers or detection accuracy as real. The pictures in the design previews are official Valve screenshots of CS2, CS 1.6 and CS:Source, standing in for frames rendered from players' demos, and are labeled that way.

## Product Principles

1. Automatic first: the player uploads a demo, or it comes in on its own, and the system produces everything else, with no approval step. It asks the player only what it cannot work out itself, such as which player in the demo they are. Making a video by hand in the Studio is optional, never required.
2. Configuration over code: every game, play type, template, format and destination is data the system reads, so the product grows without rewrites.
3. Every Counter-Strike is first-class: CS 1.6 is not a CS2 afterthought, and the next game plugs in without a rebuild.
4. Honest output: show players what was actually detected and rendered; no inflated claims. A stat says what it is read from, and an estimate is labeled as one.
5. Every number leads to a play: the tracker and the montage maker are one product, so a stat opens the plays behind it and can become a montage.
