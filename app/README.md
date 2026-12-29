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

Three switches in the address shape the sample (`sampleOptionsFrom` in `src/data/sample/sampleAdapter.ts`):

- `?still` holds the sample demos where they are, for screenshots.
- `?connect=off` or `?connect=needs-code` opens Linked accounts with Steam not linked, or with a match code that stopped working.
- `?team=none` or `?team=invited` starts the player without a team, or with an invite that waits for an answer.

## What is built

Every screen of the approved design, for computers and phones:

- **Site:** the homepage, Sign in, Not found.
- **Community:** Discover, Top this week, the challenge, a clip's page with +rep and comments, a creator's page.
- **My plays:** demos (upload, processing, the plays of each demo, the montage), All plays, the team block under each demo.
- **Stats:** overview with trust, positions on the map, friends, aim, a match's page.
- **Team:** the team page, team stats from scrims, a team match, making a team, the invite page, a teammate's claim page.
- **Studio:** edits, a new montage, the montages the player made, kills picked from a match, setting up a video (style, Fine-tune, camera, sound and skins), the loadout.
- **Premium:** the plans, the free-video limit, the subscription in settings.
- **Linked accounts and sharing:** Steam and FACEIT, the share panel, auto-posting, a public play page, the player's public page.
- **The viewer**, which opens any play, montage or clip over the page it is on.

The live site has the homepage, Steam sign-in, Community with search, top of the week, +rep, follows and comments, My plays with the teammates' plays and the link that hands them over, the team (its page, stats and matches, making one, joining one), the Studio's montages (picking, naming, making, and the list of them), the stats overview and a match's page, sharing, public pages and the viewer. The rest waits for the server: `src/config/site.ts` lists the parts.

## How it is put together

```
src/
  config/    what the platform knows, each a registry: games (CS2 only), formats, destinations, sign-in providers;
             site.ts says what each build offers
  domain/    the data's types, and how numbers, times and names read
  data/      the DataAdapter every screen talks to; http/ asks the server, sample/ answers from memory;
             waiting.ts knows when something is still on its way
  app/       the shell: the page list (features.ts), routes, header, footer, phone tab bar, session, upload, slots.ts
  features/  one folder per area: its pages, its parts, its hooks
  parts/     pieces pages share that know the data: Download, Post, Follow, comments, a video's page, the drop
             zone, and what stands in for a page that did not load or does not exist
  ui/        design-system components, which know only what they are handed
  viewer/    the video viewer that opens over any page; the open video is in the address (?view=)
  design/    tokens.css (the one scale: colours, type, spacing, corners and motion from DESIGN.md), global.css,
             the fonts, and scale.test.ts, which names any stylesheet line that steps off the scale
  test/      the test setup and renderApp(), which renders the whole site at an address
scripts/     what the build adds to the styles (hover only where there is a pointer), and the maker of the zero
```

### What a page is made of

Every page is put together from the same pieces. Reach for these before drawing something new:

| For | Use |
| --- | --- |
| The top of a page: title, way back, one line, what sits at the end | `PageHead` |
| The pages of an area; views inside one page | `PageTabs`; `Tabs` |
| Something to press | `Button`: `next` for the one next step, `tonal` for every other choice, `text` for a quiet link; `sm` beside a heading or inside a row. `IconButton` for an icon on its own. `Icon` in 16, 20 or 24px, with one line thickness |
| Filters | `Chips` |
| Cards in rows, their pictures, titles and facts lined up | `CardGrid`: `columns` for a page, `fit` beside a panel, `sideways` for one row that scrolls on a phone. `WaitingCard` holds a card's place |
| A play, a clip, a play to pick | `PlayCard` (`wide` when it stands alone), `ClipCard`, `PlayFace` |
| A title that can name a match | `WholeScore` around it, so "13–7" never splits over two lines; the shared cards, rows, bands and page heads have it |
| Two or three facts about something | `Facts`. The cards of one row say the same things: `rowFacts` (`viewer/items.ts`) gives all of them the map, or none |
| Headline numbers | `Tiles` |
| A long list on a page with more under it | `ShowAll`: the first few, and one button for the rest |
| Something being made: where it is, and what the player can do about it | `WorkRows` with a `WorkRow` each, and `WorkButtons` in it; `parts/workStage.ts` has the words for the line |
| A video in a list, with its title and facts | `VideoRow`, `lg` where the videos are what the page is for |
| One line of words to type | `TextField`, or `TextInput` where the label stands elsewhere |
| A question before something that cannot be taken back | `AskFirst`, in the place of the button that was pressed; never a dialog |
| A match | `RoundStrip`, `Scoreboards`, `MapPlan`; `domain/rounds.ts` puts its rounds into halves |
| Nothing to show yet | `Empty`, with the way to put something there; `FirstDemo` before the player's first demo |
| It did not load; it is not there | `DidNotLoad`; `Missing` |
| The next step at the thumb, on a phone; a panel that comes up from the bottom | `Dock`; `Sheet`, with a quiet action beside its title |

Some things then happen on their own:

- **Loading.** A page asks through a hook in `data/hooks.ts`; while an answer is on its way the header shows a thin line. A page that asks several things reads them as one with `together(...)`.
- **Hover.** Write `:hover` plainly. The build keeps it to devices with a pointer, so nothing stays lit after a tap.
- **A picture that does not load** leaves its dark ground, and a portrait the player's initial; no broken marks.
- **Focus.** Where a press takes its own button away, as when a play moves to the top of a montage, `useKeepFocus` or the row itself hands the focus on. What the Tab key reaches comes into view whole, clear of the header and of the phone's bars (`app/useFocusInView.ts`). A row that scrolls sideways leaves `--ring-room` above and below for the ring.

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

Screens talk only to `DataAdapter` (`src/data/adapter.ts`): the core (demos, library, community) plus one namespace per area: `stats`, `teammates`, `team`, `studio`, `plan`, `connections`, `sharing`, `social`, each typed in `src/data/areas/`. `src/data/http/` is the one that asks the server, `src/data/sample/` the one that keeps everything in memory. When something changes on the server, an open line (`liveUpdates.ts`) names what changed and the screens that show it load it again.

To bring a designed part to the live site:

1. Give the server its routes (`../server/README.md`).
2. Write its calls in `src/data/http/areas.ts`.
3. Add its name to `LIVE` in `src/config/site.ts`. Its pages, links and buttons appear. An area can come in pieces: Studio is live with its montages, while `edits`, `kills`, `looks` and `loadout` are parts of their own, and its pages ask `offered(part)` for what they may show.

The sample's tests (`src/data/sample/*.test.ts`) describe how each part behaves; `src/app/live.test.tsx` runs the live site against a stand-in for the server. Two rules hold in both:

- **A video is private or public, never half.** My plays, Sharing, its page and the profile read the same record. Copying a video's link posts it.
- **One conversation per video,** whichever page it is opened on. The sample still keeps two, one for the clip page and one for the public page.

## Rules the code keeps

- Words in the interface are short and plain, with no technical explanations. A headline, a label, a button and a sentence on its own end without a period.
- Sizes, weights, line heights, spaces, corners, times and colours are read from `src/design/tokens.css`. When something falls between two steps, take the nearer one; add a step only for a whole kind of thing. `npm test` names the line that has a value of its own. What is drawn on the picture of a video is a share of its width instead (`cqw`).
- Digits keep one width, bold text one weight, and no text leaves one short word alone on its last line. All three are set once, in `src/design/global.css`, so there is no class to remember.
- Facts are never joined with a dot or a bar. Hand them over as a list and show them with `<Facts>`, or give each its own place; the lint rule in `eslint.config.js` catches the rest.
- Red (`variant="next"`) is only for the next step on a screen.
- No page address or game name is typed into a screen; both come from the registries.
- Sample content is labelled as sample content.
- After signing in, the site returns only to addresses on this site (`safeReturn`).
- A teammate's plays stay private until they take them and post them; only their own account can take them.

## Type

The typeface is Hubot Sans, from its package. Its zero has a bar through it, so the site draws its own: `src/design/fonts/lenqj-zero.woff2`, made by `scripts/make_zero_font.py` and used for that one character. Fonts are always files of their own in the build, because the server lets a page load fonts only from the site.

## Pictures

`public/sample/` holds Valve screenshots used as placeholders, credited in `public/sample/SOURCES.md`. On the live site plays and montages have frames from the videos themselves; the homepage's picture and the maps' pictures still come from this folder and must be replaced before launch.
