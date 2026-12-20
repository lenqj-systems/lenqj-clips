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

Everything runs on sample data in memory; there is no server yet. Add `?still` to an address to hold the sample demos where they are, for screenshots.

## What is built

The homepage, Sign in, Community, My plays (Demos and All plays), the video viewer and the Not found page, for computers and phones.

## How it is put together

```
src/
  config/    what the platform knows, each a registry: games (CS2 only), formats, destinations, sign-in providers
  domain/    the data's types, and how numbers, times and names read
  data/      the DataAdapter every screen talks to; sample/ answers from memory with a pretend server
  app/       the shell: the page list (features.ts), routes, header, footer, phone tab bar, session, upload
  features/  one folder per page
  parts/     pieces pages share: Download, Post, Follow
  ui/        design-system components: Button, Pill, Menu, Sheet, Tabs, Chips, LowerThird, PlayCard, Picture
  viewer/    the video viewer that opens over any page; the open video is in the address (?view=)
  design/    tokens.css (colours, type, spacing and radii from DESIGN.md) and global.css
  test/      the test setup and renderApp(), which renders the whole site at an address
```

## Extending it

### A page

1. Make `src/features/<name>/<Name>Page.tsx` with a default export.
2. Add one entry to `features` in `src/app/features.ts`: id, path, title, audience (`public`, `signedIn` or `signedOut`), and `nav` if it belongs in the header and the phone's tab bar.

The route, the header and footer links and the tab come from that entry. Link to a page with `pathTo('<id>')`: it is `undefined` while the page does not exist, so nothing links to a missing page.

### A game

Write a `GameDefinition` (`src/config/games/types.ts`) next to `cs2.ts` and register it in `src/config/games/index.ts`. It brings its demo file endings, rounds per half, maps with their pictures and places, play kinds, sources and the stats its demos carry. Game pickers and labels appear on their own once two games are registered (`showsGameChoice()`); until then the screens name the map instead.

### A video format or a place to post

One entry in `src/config/formats.ts` (label, use, aspect) or `src/config/destinations.ts` (the button's words before and after posting). Download menus and post buttons list what is registered.

### The real server

Implement `DataAdapter` (`src/data/adapter.ts`) over HTTP, with server-sent events calling the topic listeners when demos move or the library changes. Pass it to `<App adapter={...}>` in `src/main.tsx` instead of `createSampleAdapter()`. The sample adapter's tests (`src/data/sample/sampleAdapter.test.ts`) describe the behaviour a server adapter must keep.

## Rules the code keeps

- Words in the interface are short and plain, with no technical explanations.
- Red (`variant="next"`) is only for the next step on a screen.
- No page address or game name is typed into a screen; both come from the registries.
- Sample content is labelled as sample content.
- After signing in, the site returns only to addresses on this site (`safeReturn`).

## Pictures

`public/sample/` holds Valve screenshots used as placeholders, credited in `public/sample/SOURCES.md`. They must be replaced with frames from players' demos before launch.
