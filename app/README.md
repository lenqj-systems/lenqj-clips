# LENQJ app

The web app: upload a CS2 demo, get your best plays and a montage. It is built from the approved design, direction C, described in `../DESIGN.md`. The product brief is `../PRODUCT.md`.

## Run it

```bash
npm install
```

```bash
npm run dev
```

- `npm run check` runs types, lint, tests and the build.
- `npm test` runs the tests once; `npm run test:watch` keeps them running.
- `npm run build` and `npm run preview` build the site and serve the build.

There are two builds of the same site:

- **Sample** (`npm run dev`, `npm run build`): every approved screen, on made-up data kept in memory.
- **Live** (`npm run dev:live`, `npm run build:live`): real players, demos and videos, from the server in `../server`. It shows only what the server can do. `../server/README.md` says how to run the two together.

Two switches in the address shape the sample (`sampleOptionsFrom` in `src/data/sample/sampleAdapter.ts`):

- `?still` holds the sample demos where they are, for screenshots.
- `?connect=off` or `?connect=needs-code` opens Linked accounts with Steam not linked, or with a match code that stopped working.

## What is built

Every screen of the approved design, for computers and phones:

- **Site:** the homepage, Sign in, Not found.
- **Community:** Discover, Top this week, the challenge, a clip's page with +rep and comments, a creator's page.
- **My plays:** demos (upload, processing, the plays of each demo, the montage), All plays, the team block under each demo.
- **Stats:** overview with trust, positions on the map, friends, aim, a match's page.
- **Team:** the team page, team stats from scrims, a team match, making a team, the invite page, a teammate's claim page.
- **Studio:** edits, the montage, kills picked from a match, setting up a video (style, Fine-tune, camera, sound and skins), the loadout.
- **Premium:** the plans, the free-video limit, the subscription in settings.
- **Linked accounts and sharing:** Steam and FACEIT, the share panel, auto-posting, a public play page, the player's public page.
- **The viewer**, which opens any play, montage or clip over the page it is on.

The live site has the homepage, Steam sign-in, Community with search, top of the week, +rep, follows and comments, My plays, the stats overview and a match's page, sharing, public pages and the viewer. The rest waits for the server: `src/config/site.ts` lists the parts.

## How it is put together

```
src/
  config/    what the platform knows, each a registry: games (CS2 only), formats, destinations, sign-in providers;
             site.ts says what each build offers
  domain/    the data's types, and how numbers, times and names read
  data/      the DataAdapter every screen talks to; http/ asks the server, sample/ answers from memory
  app/       the shell: the page list (features.ts), routes, header, footer, phone tab bar, session, upload, slots.ts
  features/  one folder per area: its pages, its parts, its hooks
  parts/     pieces pages share: Download, Post, Follow, comments, a video's page
  ui/        design-system components: Button, Pill, Menu, Sheet, Tabs, Chips, LowerThird, PlayCard, ClipCard,
             Facts, Picture, MapPlan, Tiles, SwitchRow, ResultPill, CopyLinkButton, copyText, usePublicAddress
  viewer/    the video viewer that opens over any page; the open video is in the address (?view=)
  design/    tokens.css (colours, type, spacing and radii from DESIGN.md) and global.css
  test/      the test setup and renderApp(), which renders the whole site at an address
```

## Extending it

### A page

1. Make `src/features/<name>/<Name>Page.tsx` with a default export.
2. Add one entry to `features` in `src/app/features.ts`: id, path, title, audience (`public`, `signedIn` or `signedOut`), and `nav` if it belongs in the header and the phone's tab bar.

The route, the header and footer links and the tab come from that entry. Link to a page with `pathTo('<id>')`: it is `undefined` while the page does not exist, so nothing links to a missing page.

A page that belongs under a navigation entry without sharing its address names it with `under`: Linked accounts sits under My plays, a clip's page under Community. That entry shows as the current one in the header and the tab bar.

### An area's parts on a shared screen

Shared screens leave places for areas to fill (`src/app/slots.ts`): under a demo in My plays (`matchSection`), beside Download in the viewer (`videoActions`), under a community clip (`clipActions`), under a teammate's play (`watchActions`). An area lists its parts under `slots` in its `features.ts` entry; the shared screen never imports the area.

### A game

Write a `GameDefinition` (`src/config/games/types.ts`) next to `cs2.ts` and register it in `src/config/games/index.ts`. It brings its demo file endings, rounds per half, maps with their pictures and places, play kinds, sources and the stats its demos carry. Game pickers and labels appear on their own once two games are registered (`showsGameChoice()`); until then the screens name the map instead.

### A video format or a place to post

One entry in `src/config/formats.ts` (label, use, aspect) or `src/config/destinations.ts` (the button's words before and after posting). Download menus and post buttons list what is registered.

### The server

Screens talk only to `DataAdapter` (`src/data/adapter.ts`): the core (demos, library, community) plus one namespace per area: `stats`, `team`, `studio`, `plan`, `connections`, `sharing`, `social`, each typed in `src/data/areas/`. `src/data/http/` is the one that asks the server, `src/data/sample/` the one that keeps everything in memory. When something changes on the server, an open line (`liveUpdates.ts`) names what changed and the screens that show it load it again.

To bring a designed part to the live site:

1. Give the server its routes (`../server/README.md`).
2. Write its calls in `src/data/http/areas.ts`.
3. Add its name to `LIVE` in `src/config/site.ts`. Its pages, links and buttons appear.

The sample's tests (`src/data/sample/*.test.ts`) describe how each part behaves; `src/app/live.test.tsx` runs the live site against a stand-in for the server. Two rules hold in both:

- **A video is private or public, never half.** My plays, Sharing, its page and the profile read the same record. Copying a video's link posts it.
- **One conversation per video,** whichever page it is opened on. The sample still keeps two, one for the clip page and one for the public page.

## Rules the code keeps

- Words in the interface are short and plain, with no technical explanations.
- Facts are never joined with a dot or a bar. Hand them over as a list and show them with `<Facts>`, or give each its own place; the lint rule in `eslint.config.js` catches the rest.
- Red (`variant="next"`) is only for the next step on a screen.
- No page address or game name is typed into a screen; both come from the registries.
- Sample content is labelled as sample content.
- After signing in, the site returns only to addresses on this site (`safeReturn`).
- A teammate's plays stay private until they take them and post them; only their own account can take them.

## Pictures

`public/sample/` holds Valve screenshots used as placeholders, credited in `public/sample/SOURCES.md`. On the live site plays and montages have frames from the videos themselves; the homepage's picture and the maps' pictures still come from this folder and must be replaced before launch.
