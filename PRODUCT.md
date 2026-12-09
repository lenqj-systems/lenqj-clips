# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: React + TypeScript + Vite, chosen by Claude on the owner's request ("your recommendation"). Reason: the owner's first requirement is that everything can be extended and configured without rewrites, so the app is built around typed configuration and plugin registries (games, play types, video templates, output formats, publish destinations) behind a data adapter that runs on mock data until the highlight backend is connected. Runs locally; hosting is undecided.

## Users

Counter-Strike players, as a public product, on two sides of one platform:

- Players: they sign in, upload the demo files of their own matches and get their plays back as finished clips and montages, without recording or editing anything. The same demos also feed a stats tracker of their own play: overall stats, a trust reading and a page per match. Uploads are manual for now; importing a player's matches automatically from FACEIT and Steam is planned once there is API access to them.
- Viewers: the community that comes to watch highlights, clips and fragmovies, follow creators and browse by game and by kind of frag. Every signed-in player is part of it too: after signing in they reach their own plays, the community and the demo upload.

Games in scope from the start: CS2 and CS 1.6, with room for other Counter-Strike versions ("CS2/CS1.6 etc." in the owner's words). The platform must be designed for future multi-game expansion beyond Counter-Strike.

## Product Purpose

An underground esports media platform for gaming highlights and fragmovies, with an automatic video system behind it. A player signs in and uploads the demo of a match; the server does the rest asynchronously: it takes the demo, analyzes it, extracts the player's plays and then makes the montages. The owner already has a highlight base that finds the plays automatically; the product wraps it in that pipeline and in a community where the results are watched. Success: a player uploads a demo and gets back plays and a montage they would actually post, and viewers come to the platform for the best Counter-Strike frags.

The owner widened the scope to a stats tracker (confirmed): the product is "un mix intre tracker care sa ai si posibilitate de montaj", a mix of a tracker and a montage maker. The player's profile shows overall stats from their demos (rating, K/D, ADR, headshots, KAST, maps, weapons), the "trust factor" and the details behind them, and every number leads to the plays behind it and to a montage made from them.

The public homepage (confirmed by the owner) carries: a massive featured fragmovie hero, trending clips, latest uploads, most watched fragmovies, CS2 categories, featured creators and a game selection interface.

## Positioning

Brand stance, in the owner's words: an "edgy, underground esports media platform" whose identity "combine[s] underground Counter-Strike fragmovie culture with modern premium esports branding"; the homepage "should feel like entering an exclusive gaming media community". Market positioning beyond that (against which competitors, for which price) is undecided and not to be invented. Confirmed facts that may carry it later: the input is the game's own demo files (the owner corrected this; the earlier VOD input is dropped), the play detection already exists in the owner's base, the whole pipeline runs without the player stepping in, and CS 1.6 is a first-class game next to CS2.

## Operating Context

- Input (confirmed): demo files of the player's own matches, uploaded by hand after signing in. Planned: the account linked to FACEIT and Steam so matches arrive on their own; there is no API access to either yet, so the interface shows that import as coming, never as working.
- Pipeline (confirmed): the upload sends an asynchronous request to the server; the server takes the demo, analyzes it, extracts the plays, then makes the montages. The interface shows each demo moving through upload, queue, analysis, plays and montage, and the plays appear in the player's account as soon as they are ready, without the player waiting on the page.
- Outputs: the player's plays as clips and a montage per demo (the montages are confirmed in the demo flow). Confirmed earlier for the VOD flow and not yet re-confirmed for demos: a vertical 9:16 short per play and automatic publishing to the player's connected accounts.
- Stats (confirmed in scope; how they are computed is assumed): every stat comes from the demos the player uploaded, nothing else, and says how many matches it covers. The rating is the platform's own number (1.00 is an average player), never presented as HLTV's or FACEIT's. Valve keeps the real Trust Factor hidden, so the interface shows the platform's own estimate, labeled "Our estimate", read from demo signals (matches finished, teamkills, team damage, AFK rounds); Steam signals (account age, VAC and game bans, hours, Steam level) are shown as joining it once Steam is linked. CS 1.6 demos carry no ADR, KAST or assists, so those show as missing, never estimated.
- Montages from the tracker (assumed from the owner's tracker-plus-montage request): besides the automatic montage per demo, the player can ask the server for a montage cut from their stats, such as every ace, every clutch won, the plays from one map or from several picked matches. It is queued and made like any other montage; the player picks what goes in, never edits it.
- Player control (confirmed): none inside the pipeline. The owner removed the keep or drop step ("ideea aia de keep drop nu trebuie"); there is no review, no editor and no manual trimming. The only question the interface may ask is which player in the demo is the uploader, when the server cannot tell on its own (an assumption, listed under open decisions).
- The owner asked to see interface previews first, published as design artifacts; the app itself is not being built yet, and the backend is not wired, so previews run on clearly labeled sample data.
- The first round of review-screen directions (server banners, rarity tiers, pick/ban veto, letterboxed fragmovie) was rejected as dated and too retro ("mega low… old style"); it is kept as an archive only. The media-platform homepage built to the brand brief below is the lead direction. The signed-in screens follow it: the demo upload with its processing queue, the player's own plays, the player's profile with their stats (three variants: a dashboard, a poster, a match-by-match feed) and the page of one match (scoreboard, rounds, plays, montage). Their header reads Community, Profile, Matches, Plays, Upload. The keep or drop review screens built before the demo correction are archived.

## Capabilities and Constraints

- Everything must be extensible and easy to configure: adding a game, a play type, a video template, an output format or a destination should be a configuration or plugin entry, not a code rewrite.
- Open decisions (record answers here when made): how players sign in (Steam sign-in fits Counter-Strike, but there is no Steam API access yet); how the server finds the uploader among the players in a demo (assumed: a Steam ID saved once on the account, with a pick-your-player question when it cannot match, as with many CS 1.6 demos); which demo formats and sizes are accepted (assumed: .dem, plus the compressed .dem.gz, .dem.bz2 and .zip downloads); how long demos are stored; the render backend; whether shorts and automatic publishing stay in the demo flow and which platforms ship first; whether a player's plays are public in the community by default or private until shared; whether videos play on the platform itself or link out to published copies (and where view counts come from); whether the interface red should move to the logo's brighter red; whether a player's profile and stats are public, and whether other players see the trust estimate; the formula behind the platform's rating and which signals feed the trust estimate; which games follow Counter-Strike; pricing; product name; UI languages.
- The repository name "lenqj-clips" is a working name, not a confirmed product name.

## Brand Commitments

Binding brief from the owner for every screen:

- Almost entirely black interface, with a dark red accent.
- Oversized uppercase typography and a strong visual hierarchy.
- Industrial visual elements; subtle noise and grain textures.
- Sharp rectangular video cards; high-contrast cinematic thumbnails.
- Minimal borders and separators.
- Avoid: excessive rounded cards, generic gradients, excessive glassmorphism, typical SaaS dashboard aesthetics.
- Built for future multi-game expansion: games are entries the platform reads, never hard-wired.
- The logo is the anchor ("in jurul logoului asta ne invartim"): the LENQJ wordmark in `brand/lenqj-logo-black-red.svg`, heavy LENQ letters with a red J whose hook runs under the whole word. On the black interface the letters turn light (`brand/lenqj-logo-on-dark.svg`) and the J stays the logo's own red; the logo is never recoloured to the interface's darker red.

## Evidence on Hand

None yet: no real demos, detected plays, users, testimonials, metrics or partner logos are in the repository. All interface content is synthetic sample data and must stay labeled as such; never present invented player counts, ratings, customers or detection accuracy as real.

## Product Principles

1. Automatic first: the player uploads a demo and the system produces everything else, with no approval step. It asks the player only what it cannot work out itself, such as which player in the demo they are.
2. Configuration over code: every game, play type, template, format and destination is data the system reads, so the product grows without rewrites.
3. Every Counter-Strike is first-class: CS 1.6 is not a CS2 afterthought, and the next game plugs in without a rebuild.
4. Honest output: show players what was actually detected and rendered; no inflated claims. A stat says what it is read from, and an estimate is labeled as one.
5. Every number leads to a play: the tracker and the montage maker are one product, so a stat opens the plays behind it and can become a montage.
