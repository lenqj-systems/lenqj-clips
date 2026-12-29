---
name: LENQJ
description: Your best Counter-Strike plays, cut from your demos and shown like a broadcast replay.
colors:
  ember-red: "#B5121B"
  ember-red-hover: "#C9161F"
  logo-red: "#FF0000"
  ground: "#161514"
  surface: "#201E1C"
  surface-raised: "#2A2725"
  surface-hover: "#33302D"
  hairline: "#4D4945"
  outline: "#6E6A64"
  tonal: "rgba(246,245,242,.08)"
  tonal-hover: "rgba(246,245,242,.14)"
  tonal-dim: "rgba(246,245,242,.05)"
  scrim: "rgba(22,21,20,.8)"
  loss-grey: "#7D7872"
  death-grey: "#8A857E"
  sheet-line: "#3A3734"
  ink: "#F6F5F2"
  ink-soft: "#D2CFC9"
  ink-muted: "#A29F98"
  on-red: "#FFFFFF"
  foil-rose: "#F3D8E5"
  foil-gold: "#F4EAC4"
  foil-mint: "#D3F0E4"
  foil-blue: "#D8E0F7"
typography:
  display:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "58px"
    fontWeight: 780
    lineHeight: 1.05
    letterSpacing: "-0.022em"
    fontVariation: "'wdth' 108"
  headline:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "48px"
    fontWeight: 780
    lineHeight: 1.05
    letterSpacing: "-0.022em"
    fontVariation: "'wdth' 108"
  title:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 780
    lineHeight: 1.05
    letterSpacing: "-0.022em"
    fontVariation: "'wdth' 108"
  title-sm:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 650
    lineHeight: 1.2
  body:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.5
  action:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 650
    lineHeight: 1
  label:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 650
    lineHeight: 1.35
  caption:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.35
  numeric:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 650
    fontFeature: "'tnum' 1"
rounded:
  bar: "2px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  column-gap: "28px"
  page-gutter: "48px"
  phone-gutter: "20px"
components:
  button-primary:
    backgroundColor: "{colors.ember-red}"
    textColor: "{colors.on-red}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.ember-red-hover}"
  button-tonal:
    backgroundColor: "{colors.tonal}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-tonal-hover:
    backgroundColor: "{colors.tonal-hover}"
  button-tonal-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-small:
    backgroundColor: "{colors.tonal}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  button-round:
    backgroundColor: "{colors.tonal}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    width: "44px"
    height: "44px"
  button-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  chip:
    backgroundColor: "{colors.tonal}"
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  chip-small:
    backgroundColor: "{colors.tonal}"
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "36px"
  input:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "48px"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "24px"
  play-card-frame:
    backgroundColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "4px"
  play-tag:
    backgroundColor: "{colors.scrim}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "24px"
  lower-third-name:
    backgroundColor: "{colors.ember-red}"
    textColor: "{colors.on-red}"
    rounded: "{rounded.sm} {rounded.sm} 0 0"
    padding: "4px 16px 4px 4px"
  lower-third-title:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    typography: "{typography.title}"
    padding: "8px 24px 8px 16px"
  tab-bar:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.caption}"
    height: "64px"
  bottom-sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl} {rounded.xl} 0 0"
    padding: "8px 20px 20px"
  format-tile:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "16px"
  format-tile-selected:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "16px"
  switch-on:
    backgroundColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    width: "44px"
    height: "24px"
  switch-off:
    backgroundColor: "{colors.hairline}"
    rounded: "{rounded.pill}"
    width: "44px"
    height: "24px"
---

# Design System: LENQJ

## Overview

**Creative North Star: "The Replay You Own"**

Every play the system cuts from a demo is a card the player owns, and the interface shows it the way a big Counter-Strike broadcast shows a replay: the player's name in a red band, the play's title on an off-white plate, the round underneath, and the red hook of the LENQJ logo running under it all. The rest of the interface steps back so those cards and their real game frames carry the screen. It is the direction the owner chose as "C": the broadcast lower third of one candidate on the warm, rounded, keylined cards of another.

The ground is a warm near-black, never blue-black; surfaces rise from it in warm greys, and corners are rounded throughout. One typeface, Hubot Sans, does everything: wide and heavy for titles, plain and medium for reading. The system is deliberately simple to use: each screen has one title and one red button, which is always the next step, and choices come before settings.

The owner rejected two looks on the way here: the first brief's almost-black pages with oversized uppercase type, industrial grain and sharp rectangular cards ("mega low… old style"), and anything that reads as generated ("lookul de AI slop"). The owner also ruled out a corporate SaaS feel, a cold luxury feel and an empty, too-minimal page.

**Key Characteristics:**
- Warm near-black ground (#161514) with warm grey surfaces and rounded corners.
- A 4px off-white keyline frame marks a play as yours; clips by others have none.
- The broadcast lower third and the logo's J-hook are the signature.
- Red appears only on the next action, the lower third and the J-hook, the count badge on My plays, and the fill of a progress bar.
- Buttons, chips and tags are pills: red for the next step, a quiet tonal fill for every other choice, a dark pill for tags on pictures.
- Real game frames for every thumbnail; sample content is labeled.
- Short, plain, serious copy in sentence case, with no period on a line of its own.
- One scale for every size, space, corner and motion, held in one file and guarded by a test.

## Colors

One accent on warm neutrals: a deep ember red over a ground of warm charcoal, with off-white doing the work of "selected" and "yours".

### Primary
- **Ember Red** (#B5121B): the next action on a screen (Upload a demo, Download, Make this edit, Next, Link Steam), the name band of the lower third, the J-hook under the active nav item and tab, the count badge on My plays, the mark of a round that holds one of the player's plays, and the fill of every progress bar (upload, reading a demo, playback). White text on it passes 6.8:1.
- **Ember Red Hover** (#C9161F): hover state of red buttons only.

### Tertiary
- **Foil** (#F3D8E5, #F4EAC4, #D3F0E4, #D8E0F7): a pale iridescent gradient that replaces the off-white keyline on the single best play of a set, with a moving holographic sheen on hover. Never used as a fill or a text colour.

### Neutral
- **Warm Charcoal Ground** (#161514): page background and the fact cells of the lower third.
- **Ember Ash Surface** (#201E1C): side panels, cards of the Trust and Maps blocks, the round cells of a match.
- **Raised Ash** (#2A2725): rows inside panels, hover on list rows, the "making your video" block, dividers on the ground.
- **Hover Ash** (#33302D): hover on small icon buttons, and the track of every progress bar.
- **Hairline** (#4D4945): the dashed drop zone, input borders.
- **Outline** (#6E6A64): rings of unselected checks and radio dots, Loss pills and loss squares, and the other kills in a rounds strip; never the border of a button or chip.
- **Tonal Fill** (rgba(246,245,242,.08)): every secondary button and unselected chip. It rises to **Tonal Hover** (rgba(246,245,242,.14)) under the pointer and drops to **Tonal Dim** (rgba(246,245,242,.05)) when the button is disabled.
- **Picture Scrim** (rgba(22,21,20,.8)): the dark pill under tags and durations on pictures.
- **Loss Grey** (#7D7872): lost rounds in charts and the other players' bars in a ranking.
- **Death Grey** (#8A857E): deaths on the positions plan and in its area bars; a step lighter than Loss Grey so a dot holds 4:1 on Raised Ash.
- **Sheet Line** (#3A3734): a line that has to show inside a chart or a bottom sheet (the rings of the aim target, the rows of the head to head).
- **Bone Ink** (#F6F5F2): primary text, the keyline frame of your plays, the title plate of the lower third, and every selected state (chips, style choices, win bars). Under a pointer it brightens to white.
- **Film Black** (#000000): behind a video or a picture until it shows, and nowhere else.
- **Soft Ink** (#D2CFC9): secondary text, inactive nav items, the first of a pair of facts.
- **Muted Ink** (#A29F98): captions, counts, labels of tiles; at least 5.6:1 on every surface it sits on.
- **Logo Red** (#FF0000): the J of the LENQJ wordmark, and the intro, outro and watermark of the videos, where the logo leads. Nothing else.

### Named Rules
**The Next Step Rule.** Red marks what to do next, never what is selected. A selected chip, tab label, style or colour turns Bone Ink; only one red button sits in any block.

**The Quiet Second Choice Rule.** Every choice that is not the next step is a tonal pill: a faint ink fill and no line. Lines stay for fields, the keyline of the player's own plays and the rings of unselected checks.

**The Logo Keeps Its Red Rule.** The wordmark's J stays Logo Red (#FF0000) and its letters turn light on dark; the interface's Ember Red never recolours the logo, and Logo Red never appears on an interface element. A video's intro, outro and watermark wear Logo Red alone.

**The Overlay Stays In The Video Rule.** The game-overlay colours in the video preview (T gold #EAD18A, CT blue #B9D5EC, crosshair green #5BFF7B, the kill-feed red #E0262F) belong to the picture of the video, never to the interface around it.

## Typography

**Display Font:** Hubot Sans (with system-ui, sans-serif), width 108, weight 780
**Body Font:** Hubot Sans (with system-ui, sans-serif), width 100, weights 500 and 650

**Character:** One variable family stretched wide and heavy for titles and the lower-third plate, plain and medium for reading; the width axis does the work that a second typeface would otherwise do. Two things are ours: the zero is plain (the typeface draws a bar through it, so "80" read as "8θ"), and words stand 0.06em further apart than the typeface sets them.

### Hierarchy
Nine sizes (12, 14, 16, 20, 24, 30, 36, 48, 58px), three weights (500 to read, 650 for what stands out, 780 for titles) and four line heights (1.05, 1.2, 1.35, 1.5), with nothing in between. Titles shrink with the page, from one step to another.

- **Display** (780, 58px, 1.05, -0.022em; 36px on a phone): the homepage's promise ("Upload a CS2 demo, get your best plays"), a player's name on their page, the score of a match. Beside the plays the promise keeps to two lines, so it shrinks with the page; at 1100px and below the plays go under it.
- **Headline** (780, 48px, 1.05; 36px on a phone): the one title of each signed-in screen (My plays, Stats, Studio, Link your matches) and a match name (Inferno 13–7).
- **Title** (780, 30px, 1.05; 24px on a phone): section heads (Trending this week, Your plays, with a count after them in Muted Ink) and the play title on the lower-third plate. The title of the video a page is about and the big stat values take the step above, 36px.
- **Title Small** (650, 20px, 1.2): panel heads (Your plays, Your montage, Music, Trust).
- **Body** (500, 16px, 1.5): sentences under titles and in panels, kept to one or two lines; the title of a row and the label of a button are the same size at 650.
- **Label** (650, 14px, 1.35): card titles, chips, small buttons; at 500, the notes beside them.
- **Caption** (500, 12px, 1.35): the facts under small cards ("Round 17" and "AK-47"), heads of tables, tags on pictures, the Sample content mark.

Text drawn on the picture of a video (the game overlay in the preview, the intro and outro cards) follows the picture's width instead, and its small words stop shrinking at 11 or 12px.
### Named Rules
**The One Scale Rule.** Every size, weight, line height, space, corner and duration is a step in `app/src/design/tokens.css`; a value between two steps takes the nearer one. `scale.test.ts` names the line that does not. Text drawn on the picture of a video is a share of its width instead.

**The Sentence Case Rule.** Titles, buttons and labels are sentence case. No all-caps labels and no letter-spaced eyebrows.

**The Open Ending Rule.** A headline, a label, a button and a sentence that stands alone end without a period ("Your plays didn’t load"). A text of two sentences or more keeps them ("Ranked by +rep. New week on Monday.").

**The Tabular Numbers Rule.** Every digit on the site is tabular, set once at the base: columns and timers never jitter, a score and a stat are written alike, and the 1 in a name ("sl1ce") never reads as an l. No component sets its own figures.

**The Balanced Lines Rule.** Titles balance their lines (`text-wrap: balance`) and every other text avoids a lone last word (`text-wrap: pretty`, set once at the base). A score never splits over two lines: "Inferno 13–7 team montage" breaks at a space.

**The Own Place Rule.** Facts are never joined by a mark: no dot, bar or slash between them. Each has a place of its own, and position, room and weight tell them apart. The one that matters most comes first, in Soft Ink, and the rest follow in Muted Ink: side by side with 16px between them in a line, at the two ends under a card or in a row, in a cell each on the lower third. A number leads its unit ("**268K** followers", the figure in Bone Ink at 650). Say one or two, never what the picture, the heading or the page already says (under "3K with the AK-47" stands the round, not the weapon again; under "Ace on Nuke" no map); a narrow card has room for one. The cards of one row say the same things: when one clip has no known map, no card of that row shows a map. A comma belongs only inside a natural phrase ("FACEIT, 5 Dec"), and a screen reader hears one between facts. The browser tab is the one exception ("My plays – LENQJ").

## Layout

Screens are designed at 1440px wide with 48px side gutters and a 72px header. Each signed-in screen opens on its title and its one primary action; sections follow in a single column with roughly 56 to 64px between them. Every space is a step of 4px (2 and 6px only inside a small control). Work screens pair a fluid main column with a fixed side panel (380 to 420px, never growing with its content) separated by 24 to 32px, so nothing jumps when a state changes. Play cards are 9:16 and run five to seven to a row; wide pictures (the player, fragmovies, demos) are 16:9. Long lists show a first page and a "Show more" button rather than scrolling inside boxes.

The top of a page is one block with one height, whatever is in it: the way back, the title, one line under it, and at the far end a search, an invite or what is left this month. The tabs under it stay where they are when the player moves around.

Along a row of cards the pictures end together, the titles start together and so do the facts, however many lines a title takes. A list's text keeps to the page's edge; the tint of a row under the pointer runs 12px past it (8px on a phone). Lines go between rows, never after the last.

### Tablet and small laptop (721 to 1240px)

The desktop layout with less room, never the phone's. Up to 1240px the side panels on Stats give up width first (340px), so the map and the names keep theirs. At 1000px and below:

- What you watch (a video, an edit, the settings' preview) goes above its panel, at full width.
- What you pick from (plays for a montage, kills in a match) keeps its panel beside it, 300px wide, so the choice and its list stay on one screen.
- The map stacks over its list of areas; the friends list drops its bars and keeps the names and the numbers.
- Follow goes under a creator's name, and the footer's note under its links.

The two scoreboards of a match stand side by side only above 1240px, and from 1100px down its rounds show one half above the other, 12 columns each, so a round's tag always fits its column. Cards beside a panel keep their size (144px at least): fewer fit in a row, never one alone.

A name, a score or a price never breaks inside: the column gets wider or its neighbour gives way. An address may break after its slash, never inside the name, and is never cut short.

### Phone (390px)

The phone has the same screens, in the same order, with the same words; only the arrangement changes.

- **Frame:** one column with 20px gutters, a 64px sticky header (logo, Sample content mark, red Upload) and the 64px bottom tab bar; the footer ends the page clear of it.
- **Sheets for menus:** download formats and the montage list open as bottom sheets over a dimmed page: a grab handle, 20px top corners, options at least 56px tall. A sheet that holds a panel has its title at the left and one quiet action at the right end ("Clear").
- **The red action docks:** on work screens (the video look, an edit) the one red button sits full width at the bottom, above everything; in the montage picker a bar above the tab bar shows the count and the red button (Next, or Make the montage where a video has no look to set).
- **Cards:** play cards run three to a row with a 4px keyline; chips and carousels stay on one row, run from edge to edge and scroll sideways, stopping at a card.
- **The bars stay clear:** nothing that is scrolled to, or reached with the keyboard, ends up under the header, the docked button or the tab bar.
- **Touch:** targets answer over at least 44px even where they are drawn smaller (a 36px chip, an icon in a field), input text is 16px so the page never zooms, long codes end in an ellipsis, and nothing needs hover.
- **Formats:** Download lists 9:16 first on the phone and 16:9 first on desktop.
- **Computer-only steps say so:** the FACEIT extension shows "Add it on your computer" instead of a button.
- **Short tab names:** where four tabs would not fit, the phone shortens their names rather than scroll the chosen one out of view (Studio: Edits, Montage, Match, Loadout, Yours); the counts go too.
- **Your team:** the teammate rows drop their thumbnails; the team montage runs full width under them, and the page a teammate's link opens stacks in one column.

## Elevation & Depth

Depth comes from warm tonal steps (ground, surface, raised ash) rather than shadows. Shadows appear on only two things: the off-white keyline cards, which float above the ground like printed cards, and menus that open over content. The play viewer dims and blurs the page behind it.

### Shadow Vocabulary
- **Card float** (`box-shadow: 0 1px 2px rgba(0,0,0,.45), 0 18px 36px -14px rgba(0,0,0,.75)`): under every keyline or foil play card.
- **Menu float** (`box-shadow: 0 1px 2px rgba(0,0,0,.4), 0 22px 44px -16px rgba(0,0,0,.8)`): under the Download menu.
- **Viewer scrim** (`background: rgba(14,13,12,.9); backdrop-filter: blur(14px)`): behind the play viewer.

### Named Rules
**The Cards Float, Panels Don't Rule.** Panels and rows sit flat on tonal steps; only cards and menus cast a shadow. A ring in the colour of the ground around a mark (a dot on a map, a face over another) separates it; it is not a shadow.

**The Picture Owns Its Black Rule.** A picture frame only rounds and clips: the black that shows while a picture loads sits on the picture itself, never on its frame. A preview of a finished video (the plan columns, Your intro and outro) is a picture, not a card: flat, with no shadow, so the intro card burned into it never reads as a card inside a card.

**The Inset Rule.** A filled or lined surface keeps its content off its edges: filled rows pad 8px above and below inside their minimum height, the lower third's name band pads its avatar instead of fixing a height, and a hairline divider sits at least 4px above the control under it.

**The Whole Ring Rule.** The focus ring is always seen whole. A row that scrolls sideways keeps 4px above and below for it, tabs on a phone wear it inside their own box, and what is half out of a row comes in when the keyboard reaches it.

## Shapes

Everything is gently rounded and nothing is cut or angled. Buttons, chips, tags, badges and pills are fully round. The rest takes one of five corners (thin bars and lines take 2px): 4px for the innermost, 8px for small things (a tag on a map, a menu's rows, the lower third), 12px for rows, fields and thumbnails, 16px for the frames of videos and cards, 20px for panels and sheets. A corner inside another is the outer one less the room between them: a play card is 16px, its keyline takes 4px, so the picture inside is 12px. The one recurring geometric signature is the logo's J-hook: a thin red line that runs under a word and turns up at its right end, used under the active nav item (2px, 8px corner) and as the 3px frame that wraps the lower third.

## Motion

One curve, `cubic-bezier(.16,1,.3,1)`, and three durations: 160ms for what answers a pointer or a finger, 240ms for what opens (menus, tips, short messages), 480ms for what travels (a card that lifts, a sheet, a bar). Only colours, opacity, transforms and shadows move, each named. The lower third's entrance is the one authored motion; a skeleton breathes while it waits and a bar of unknown length runs, and with reduced motion all of it stands still.

## Components

### Buttons
- **Shape:** fully round and 48px tall, 40px beside a heading or inside a row. An icon on its own is a 44px circle, 36px inside a row or a field, and both answer over 44px. Rows and select fields that act as buttons (Fine-tune; Camera, sound and skins; the phone's format and player pickers) keep the 12px corners of a row.
- **Primary:** Ember Red fill, white label (650, 16px; 14px on the small one), 20px side padding (16px on the small one and on a phone). One per block, and only for the next step.
- **Hover / Focus / Press:** red deepens to #C9161F; everything that can be pressed answers the pointer (a fill rises, a line lightens, a title underlines in red, a ring to pick half fills), and only where there is a pointer, so nothing stays lit after a tap. Every control shows a 2px Bone Ink focus ring 2px out. Fills and colours ease over 160ms, and a button or chip shrinks to 97% while pressed; with reduced motion it does not shrink.
- **Tonal:** a Tonal Fill with no visible line (the 1.5px border stays, transparent, so nothing moves) and a Bone Ink label; under the pointer the fill rises to Tonal Hover and the label turns white. Over video on the phone the fill stays dark (rgba(22,21,20,.6)). Used for every second choice (Watch clips, Cancel, Post to community, Show more, Add all, Copy link).
- **Pressed:** a tonal button that holds a state (Posted, or Share while its panel is open) fills with Bone Ink and takes the ground colour as text; on hover it brightens to white and keeps its dark label.
- **Text:** Soft Ink label that turns white and underlines on hover (Change the look, Clear, See them).
- **Disabled:** stays visible and says why. A filled button greys on Raised Ash with the reason on it ("2 plays short"); a tonal button drops to Tonal Dim with a Muted Ink label, with the reason in the line under it ("Post it once mihu and kapa have theirs").

### Icons
One drawn set on a 20px grid, at three sizes: 16px beside a line of text, 20px in a button or a menu, 24px on its own in a bar or on a picture. The line is 1.7px on the screen at every size, so icons side by side look like one set. An icon takes the colour of the text it stands with, and one that adds nothing to its label is left out.

### Chips
- **Style:** fully round, 40px tall (36px inside a panel or beside a heading), a Tonal Fill with no line, Soft Ink label with a Muted Ink count (All 48, Aces 2); under the pointer the fill rises and the label turns white.
- **State:** selected chips fill with Bone Ink and take the ground colour as text. Filters sit in one row above what they filter.

### Cards / Containers
- **Play card:** a 9:16 real game frame inside a 4px Bone Ink keyline (16px corners), the kind of play (Ace, 4K, 1v3) bottom left and the duration bottom right, both in Picture Scrim pills, the title (14px, 650) and one or two facts underneath, at the card's two ends. On a card too narrow for both pills (three across on a phone), the duration steps up a line on the right so the kind reads whole ("Deagle", never "Dea…"). On hover the card lifts 4px and its title underlines in red.
- **Best play:** the same card with the Foil frame, a holographic sheen and a "Best play" pill.
- **Community clip:** no keyline; the creator's name sits in a Picture Scrim pill on the picture. The red name band belongs to the lower third alone.
- **Teammate's play:** no keyline, because it is not yours; small 9:16 thumbnails in the teammate's row, and their name in the lower third when it opens.
- **Team montage:** a 16:9 frame without keyline, the faces of the players in it overlapping at top left, a play button, the duration and a tick per play.
- **Panel:** Ember Ash Surface, 20px corners, 24px padding (16px at the sides on a phone), flat.
- **Ranked row:** a place in Muted Ink figures (24px column), a 132px 16:9 thumbnail with its duration, the title (16px, 650) over the creator and map, and the +rep count on the right. The player's own row carries the keyline on its thumbnail.
- **Winner card:** a play card without keyline; what it won has the top of the picture to itself ("Ace of the week"), and the creator's name and the duration share the bottom.

### Inputs / Fields
- **Style:** 48px tall, ground fill, 1.5px Hairline border, 12px corners, red caret.
- **Focus:** 2px Bone Ink ring; the border lightens on hover.
- **Error:** a warning icon and one plain sentence under the field ("This code stopped working. Paste the code of your newest match.").
- **Switch:** a row at least 64px tall under a hairline: the label (16px, 650) over one Muted Ink line on the left, a 44×24 track with a 16px knob on the right. On, the track is Bone Ink and the knob takes the ground colour, on the right; off, the track is Hairline and the knob Bone Ink, on the left. Never red.

### Navigation
- **Header:** 72px; the logo on the left, then Community, My plays, Stats, Team, Studio (16px). The current item is Bone Ink at 650 with the red J-hook under it; the others are Soft Ink at 500. My plays carries a red count badge when new plays arrive. On the right: the Sample content mark, the red Upload a demo button and the avatar. Signed out, the header reads Clips, Fragmovies, Creators and Sign in. While something the page asked for is on its way, a 2px Ember Red line runs along the header's bottom edge; it waits 0.4s first, so a quick answer never flashes. On a tablet held upright (721 to 1000px) it tightens: 16px between the items, the button says Upload, and the Sample content mark stays in the footer.
- **Tabs:** label plus Muted Ink count; the active tab is Bone Ink at 650 with a 3px red bar under it.
- **Footer:** the logo, then the header's pages and Sign out in Soft Ink, with the note on the right (sample content, whose pictures they are). On a phone the tab bar already holds the pages, so the footer lists the account's: Your page, Linked accounts, Sharing, Your plan, Sign out. Signed out it reads Clips, Fragmovies, Creators and Sign in.
- **Tab bar (phone):** fixed at the bottom on the ground colour with a Raised Ash line above it: Community, My plays, Stats, Team, Studio in five equal columns, each a 24px icon over a 12px label. The current one is Bone Ink with the J-hook under its label, the others Muted Ink; My plays carries the red count badge. Tapping the current tab goes back to its first view.

### Lower third (signature)
The broadcast replay band on a picture: a red name band (the 28px avatar with 4px of red around it; the name 16px at 780), an off-white plate with the play title in the Title style, a charcoal cell for each fact (14px, Soft Ink, 2px of picture between them), and the 3px red J-hook line wrapping the plate's right and bottom edges. It wipes in from the left in three steps (0.6 to 0.8s, staggered 120ms) and is the system's one authored motion; with reduced motion it simply appears. In a small frame, and on a phone, it takes a size down: name 14px, title 20px, facts 12px.

### Progress and status
Status is a short line over a 4px Ember Red bar on a Hover Ash track: what is happening at the left, how far it is at the right end ("Uploading" and "64%", "Finding your plays" and "Round 14 of 19"). A file that is not a CS2 demo stays in the list with a warning mark, one plain line in Bone Ink ("This isn’t a CS2 demo") and a tonal Remove; it is never red. Nothing else on the page waits or spins.

Demos and montages on their way are the same rows: the name at the left with its picture or file, the line in the middle, what can be done at the right end (Cancel; Try again and Remove once something broke). How far something is shows only when it is known: a bar without a number runs on its own. In line, the row says how many are ahead ("2 montages ahead", then "Next in line"). One line beside the heading says that the page can be closed.

### Asking first
Before something that cannot be taken back, the question takes the place of the button that was pressed, in the same row: the question (16px, 650) over one Muted Ink line when more comes of it ("It leaves the community too"), then the red answer that goes on ("Delete") and the tonal one that changes nothing ("Keep it"). Never a dialog. It takes the focus, and Escape says no.

### Empty, loading, failed
- **The first demo:** an account with nothing in it opens My plays and Stats on one thing to do: the drop zone across the page, with "Drop your first CS2 demo here" ("Upload your first CS2 demo" on a phone), one line on what comes of it and the red Choose a file. No tabs, filters or zeros around it.
- **Nothing yet:** one Soft Ink line that says what will stand there ("Post a play and it shows up here") and, when the player can do something about it, the red step that does it (Go to My plays).
- **On its way:** the title, the tabs and the filters are there at once; cards hold their places in Raised Ash, so nothing jumps when they come.
- **Did not load:** one line that names it ("Your plays didn’t load") with a tonal Try again, in the place where it would stand; the rest of the page keeps working. A whole page that did not load, or does not exist, says so as its title with the way on in red.

### Your team
Under the player's own plays of a demo, after a hairline: "Your team" (Title Small) and one line ("Their plays stay private until they post them"). One row per teammate, at least 80px: a 44px avatar, the name over the play count ("3 plays", "No plays") in a fixed 152px column, up to three 36×64 thumbnails, and on the right one of: "Has them" ("Has it" for one play) with a tick in Soft Ink when they are on the platform, a tonal "Copy link" that turns to "Link copied" with a tick, or nothing when they have no plays. The team montage sits in a fixed 520px column beside the rows: "Team montage", two facts ("9 plays" and "4 players"), a tonal Download (the red stays with the player's own montage above) and Post to community, disabled with its reason until every player in it has their plays. Their plays are cut after the player's own. Until the engine has looked for them there is nothing to say per person, so the rows give way to the faces, overlapping at 40px, with the names beside them, under "Their plays come next". While it works, the montage's column holds one progress bar on the heading's line ("Cutting your team’s plays", "2 of 3"), and each play appears in its row as soon as it is ready.

### The link's page
What a teammate sees when they open their link, signed out: the visitor's header; the title in their name ("mihu, you have 3 plays", Display), one line saying whose demo the plays came from, the red Sign in with Steam, a tonal Sign in with FACEIT and the privacy line; their plays on the right as keyline cards, the best one in Foil, because they are theirs. After signing in the same page says "They’re yours, mihu" with their montage, the red Download, Post to community and Open My plays; without a montage, Open My plays is the red one. The plays stand three in a row at 9:16; two stand larger; a single one shows its whole 16:9 frame, and the words speak of one ("It stays private until you post it"). Signed in as somebody else it reads "3 plays for mihu" and says who can take them ("You’re signed in as lenqj. Only mihu’s own account can take them."). Once they were taken, everyone else reads "mihu has these plays" with nothing to watch, and, signed out, the way in for mihu. On a phone, here and on a team's invite, the words and the red button come first and the plays follow, so the next step is in sight without scrolling and the plays still show under it.

### Community
Three tabs under the title and search (Discover, Top this week, Challenge), in the Tabs style.

- **Clip facts:** under a clip, its views or +rep at the left and its map at the right end ("2.4M views" and "Nuke", "44.1K +rep" and "Ancient"); in a row of fragmovies, who made it and its views; a title that names the map, or a picture with no known map, shows no place. The site is CS2 only and built to extend: a game picker, game filters and game labels appear only once the site supports two games, and until then the map stands where a game label would.

- **+rep:** the one reaction, a button-sized toggle reading "+rep 61K". Not given, it is a tonal pill; given, it fills with Bone Ink and takes the ground colour as text, never red; pressing it again takes it back. On your own clip it is only the count, and signed out it leads to sign in.
- **Top this week:** the kind chips with their counts and one line ("Ranked by +rep. New week on Monday."); number one as a 16:9 picture with its lower third and a "No. 1 this week" pill, and places 2 to 6 as ranked rows beside it, as tall together as the picture. When the player's own best of the week is not among them it takes the last row's room, pinned under a hairline ("Your best this week") with its place. Last week follows as six winner cards.
- **Challenge:** a Surface panel with 20px corners: the challenge name at Display size, the rule in one sentence, the days left and the entries, the red "Enter a play" and the line "Entering posts it to the community"; at the far end the entry that leads, as a picture with its lower third and a "No. 1 so far" pill. Entering puts the player's own plays that fit in that place ("Your AWP plays"), as keyline cards with a round check in the corner; the chosen one is ticked in Bone Ink and the pictures of the others step back into the dark, beside the red "Enter this play" and a text Cancel. On the phone they open in a bottom sheet. Once entered, the panel names the entry and offers Change. Top entries are play cards with their places, and last week's winner is one row under them.
- **Comments:** under a community clip the viewer offers Follow, +rep and the count ("8 comments"), which opens the clip's own page at its comments. There they stand under the video, or beside it when nothing else fills that column: the field first, so there is no scrolling to answer, then the newest comment. Each has a 32px initial or portrait, the name in 650 with its age in Muted Ink, and the text under them. Post turns red once there is something to post and stays greyed while the field is empty. On the phone the comments open in a bottom sheet with the field at its foot.
- **Player page:** a back link to Community, then the name block (a 152px portrait with 20px corners, the name in Display, "268K followers", the weeks won as chips with a tick, and a tonal Follow, which fills with Bone Ink as "Following") beside a 540px card of their best clip, its title under the picture. Clips follow in rows of six, then videos in rows of three, each heading with its count. On the phone it is one column with Follow full width.

### Viewer
A dialog over the dimmed, blurred page: a counter (6 of 7), previous, next and close buttons, the 16:9 picture with its lower third, a play and pause button, and one line with the source and the actions: Download, Post to community and Share on the player's own plays and montages, Follow, +rep and the comments on someone else's clip. Posting is a toggle: once posted it reads "Posted" in Bone Ink, and pressing it again makes the video private. A teammate's play gets one sentence and their link instead ("Private until mihu posts it", "Copy mihu’s link").

On the phone the viewer fills the screen: the picture covers it, a tap pauses, close and the counter sit at the top, previous and next on the right edge, and the lower third, the source line and the actions at the bottom over a dark fade, with a 4px red progress line along the bottom edge of the picture. The actions stay on one row down to 320px: Download first, then "Post", and Edit video and Share as round icons.

### Sharing
- **Share panel:** Share sits with the actions under one of the player's own plays, never a teammate's. It opens a 340px Surface panel above the button (a bottom sheet on the phone): "Share", then two format tiles side by side, Link ("Chats and Discord") and Story ("9:16 for Instagram"), each with the outline of the shape it makes. The chosen tile gets a Bone Ink line, a Raised Ash fill and a ticked round check. Link shows the address in a ground-coloured field, the red Copy link (it turns to "Link copied" with a tick) and "Copying the link posts it to the community"; once posted, "Anyone can watch it" with a tonal Make private. Story shows the story in small beside "With your name and link on it" and offers the red Download story. Under both, after a hairline: Post to, a row per platform (YouTube: Post, then Posting, then Posted; TikTok, not linked: Link) and the text link Post automatically. The panel opens on the format used last.
- **Story card:** the play as a 9:16 picture with 16px corners: the logo at the top, a smaller lower third without its entrance, and the address of the player's page at the bottom. In the share panel it shows as a miniature: the full-size story scaled down inside one labelled picture, its burned-in text hidden from assistive tech.
- **Public play page:** what a link opens, signed out: a header with the logo, the Sample content mark, Sign in and the red Upload a demo; the play large with its controls, Play in the middle and the lower third only while it runs, since the title stands right under it; the title and two facts ("48K views" and "Posted 2 days ago"); who made it with Follow, then +rep, Copy link and the comments with "Sign in to comment". Beside it, More from frostbyte as rows (thumbnail, title, views and when) and a closing panel: "Your demos have plays like this" with the red Upload a demo. Everything that needs an account leads to sign in.
- **Public profile:** the player page of Community, with the stats the player chose to show as headline numbers across the page, above the plays, headed Stats with "21 matches" at the right end. The best play stands beside the name only when there is more than one. On a player's own page the cards carry no name and the rows say when, not who.
- **Sharing page:** two Surface cards with 20px corners side by side, and a list under them. Your page: the avatar, the address, how many follow and what is on it, tonal Copy link and View page, the Stats and Trust switches, then "Plays show there once you post them". Post automatically: a block per platform with its name, one line ("Linked as frostbyte", "Your plays, posted when they’re ready", "Signing in") and its state in a pill ("Linked" with a tick, "Not linked"); a linked platform adds two switches (Best play from each demo, Montage from each demo) and a text "Unlink YouTube", the others a tonal "Link TikTok". Posted: a row per post with a 112×63 thumbnail, the title, where and when, and its state: Live with a tick, Posting with a 4px bar and its percent, or "Couldn’t post" with a warning icon and a tonal Try again.
- **Phone:** Share is a round icon beside Download and Post. The panel becomes a bottom sheet in the same order, with the story as a small card beside its line; the public pages and Sharing are one column.

### Your montages
- **New montage:** the player's plays as cards with a numbered circle, and beside them the panel "Your montage" with a quiet Clear: a row per play in its order (number, a 56px thumbnail that gives way when the row is narrow, the title over its match, then up, down and remove as round buttons), the name with the one we would give it as the hint, the music where there are tracks, and "3 plays" at the left with the finished length ("0:47", its intro and outro counted) at the right end over the red button. Empty, it says "Pick 2 or more plays" in plain text.
- **The list:** what is on its way on top, then a Surface row per finished montage: a 200px 16:9 thumbnail with the keyline, the name (24px, 780) over "3 plays" and "2 min ago", then Download, Post to community and a round More with Edit a copy and Delete. Download is red on the newest one only. Up to 1000px the buttons go under the name; on a phone Download and Post share the line.

### Advanced Studio
- **Match cards:** From a match lists the player's matches four to a row: the match's picture, a Won, Lost or Draw pill, the title and two facts ("FACEIT, 5 Dec" and "27 kills"); a card with picks carries a white "5 picked" pill. Eight show, then Show more.
- **Rounds strip:** a button per round, split into the two halves with their score above. Each shows its number, five 12x4px pips from the bottom up (Bone Ink for kills in the cut, Outline Grey for the other kills, Hover Ash for none), a 4px bar (Bone Ink won, Hairline lost) and an 8px Ember Red square when the round holds one of the player's plays. The open round is Raised Ash with a 1.5px Bone Ink ring; a round without kills is disabled, its number in Outline Grey. A legend under the strip names all five marks, and the play's name is in each round's label, not on the strip. Rounds narrow from 44px to 32px before anything moves; below that the strip scrolls sideways, so the halves never run into each other.
- **Kill markers:** on the plan of the map, each kill of the open round is a 28px numbered circle with a 2px Bone Ink ring and a 2px ground halo: Ground with a Bone Ink number until picked, then Bone Ink with a Ground number. Markers sit inside their area, never over an area's name and never closer than 30px; the other rounds' kills are 6px dots (Bone Ink once picked, Outline Grey otherwise) and the areas with kills this round turn Hover Ash with a bolder name. A marker and its row pick the same kill, and maps without a plan show the round's picture and the list alone.
- **Kill rows:** the number in the same circle, the weapon over the victim, the area over "Headshot" when it was one, and a check that fills Bone Ink when picked; Add all becomes Remove all. The round's play sits above the rows as one button: its kind in a tonal pill, a play icon and its name.
- **Your cut:** a 420px Surface panel beside the picker: a row per round (thumbnail, "Round 8", "3 kills" and "M4A1-S", a remove button), Clear, the music chips, the total ("10 kills" at the left, "0:37" at the right end) and Next, red only from two kills. Empty, it says so in plain text, with no box in the box: "Pick 2 or more kills" and "They play in match order".
- **Camera, sound and skins:** a third level behind Fine-tune, with the way back at its top: a row of chips per setting (Camera, Intro, Slow motion, Game sound, Skins) and "Edit your loadout". The Fine-tune row shows the current choice in words ("First person, game sound full, skins as played"). The video's length follows the intro and slow motion, and a line under the player names what only the finished video shows ("Third person, slow motion and your loadout show in the finished video").
- **Loadout:** two columns of Surface cards (Agents, Knife and gloves, Rifles, Pistols); a row per item with its skin under the name (Muted Ink when Default) opens the item's skins as chips, and Back to default clears them. One line says when the loadout shows.
- **Phone:** the rounds strip scrolls sideways with 40px rounds; the plan's markers are 20px and the areas carry no names; Your cut docks above the tab bar with the count and Next and opens as a bottom sheet; a loadout row opens its skins in a bottom sheet; the Studio tabs read Edits, Montage, Match, Loadout, Yours so all five fit.

### Teams
- **Team mark:** the tag (up to four letters, Display font) on a Bone Ink square with rounded corners, in ground-coloured letters. The other team's mark is Raised Ash with Bone Ink letters, and an opponent the demo does not name gets no mark. While the name is empty the preview shows a dashed Outline square and "Team name" in Muted Ink.
- **Make a team:** Name and Tag fields side by side (the tag follows the name until the player types one), then the players as whole-row toggles: a 44px avatar, the name over "21 matches with you", and a 28px round check on the right, Bone Ink with a dark tick when picked and an Outline ring when not. The red Make the team shows only once there is a name and two players; until then it is a grey button marked disabled, with one status line saying what is missing ("Add a name", "Pick at least two players"). A preview card beside the form (above it on the phone) shows the mark, name, player count, faces and the last 30 days as three numbers that follow the picks. Once made: "Late Round is ready", "Invite sent" for players already on the platform, a Copy link for each of the others, and the red Open the team page.
- **Team page head:** the mark, the name at Headline size and the record ("**11–5** in the last 30 days", nothing before the first match), with a tonal Invite on the right that opens the team's link and Copy link (a bottom sheet on the phone); a full team has no Invite. Overview and Stats tabs sit under it.
- **Players:** a Surface panel (bare on the phone) with a row per player: a 48px avatar, the name with You or an outlined Invited tag, two facts ("1.11 rating", "37 plays"), and Copy link for everyone who is only invited, with or without an account here. A text Edit in the panel's corner, only for the player who looks after the team, turns the row ends into Remove (Leave on their own) and itself into Done; for everyone else the corner reads Leave. The question takes the place of the row ("Remove d4n?", "Their link stops working"). In a list narrower than 360px Copy link drops its icon, so the name and the numbers stay whole.
- **No team yet:** "No team yet" in Display, "Montages and stats from the matches you play together" and the red Make a team. With an invite waiting, the page is the invite: Join the team (red) and Decline, with Make your own team as a text button under them; several invites are a list, each opening its own page. Team carries the red count badge while one waits.
- **Before the first match:** where the montages and the numbers will be, one line ("Matches with three or more of you show up here") and the red Upload a demo.
- **Before the first montage:** the newest match that can have one stands where the montages will be, as the same panel it has on its own page (the picture, "5 plays from 3 players", the red Make the montage) under the match's name. While there is none to make, one line says what it waits for ("Montages start once your teammates join", "Montages start once the plays are in"). The matches move up under it, beside the players, so the column is never empty; once there is a montage they go back across the page.
- **Records:** won–lost, with draws said after it ("3–1, 1 draw"), or alone when nothing was decided ("1 draw", never "0–0"). In a narrow column a record with wins or losses leaves its draws out.
- **Results strip:** the last 30 days as one square per match, oldest first, Bone Ink for a win, an Outline ring for a loss and an Outline square for a draw, with the record on the right ("11–5") and the first and last dates under it. The strip is read as one labelled picture.
- **Map rows:** the map name, an 8px bar with a 2px Outline tick at 50%, and won–lost; on Stats each row adds the CT and T rounds won. **Rounds won** groups the same rows under small Muted Ink headings (By side, After the first kill, By buy), each ending in its share and what it is out of, in columns of their own ("79%", "134 of 170").
- **Montages:** the newest one large, with the lower third on it and what can be done with it under it, then the older ones two to a row with the faces of who is in them. Three show, then Show all 6, so the matches are never far down.
- **Matches table:** a 16:9 thumbnail, the title over where it was played (a scrim reads "Scrim vs Grey Harbor"), the date in its own column, the best player (avatar, name and rating, "You" for the player), the faces of the players with plays and their count, and the result as a Win pill (Bone Ink), a Loss pill (outlined) or a Draw pill (Raised Ash). On a tablet the date joins where it was played; on the phone, and beside the players on a small laptop, a match is two lines (the title; where and when, then the plays) and its result. Eight show, then Show all 21.
- **Score heading:** on one match, both marks and names around the score in tabular figures (Display, 48px on the phone), with a Hairline dash read as "to"; an opponent with no name is left out, except on the phone, where "Opponents" keeps the score in the middle; on the phone the names sit under and beside it at 14px and take a second line before they lose a word; then a Win, Loss or Draw pill and two facts (the map, then where and when: "Scrim, 26 Nov").
- **First-kill dot:** in a match's rounds strip each round shows its number, an 8px dot (filled Bone Ink for our first kill, an open Muted Ink ring for theirs) and a won or lost bar. A round that holds a play is a button that opens it, with the kind of play in an Ember Red tag at its foot ("Ace"); on the phone, where the tag has no room, a 1.5px Ember Red outline instead. A legend names all five marks. The player's own matches wear the same strip, with their kills as pips in place of the dot.
- **Team montage on a match:** not made, a Surface panel under the plays with a 16:9 picture (the faces of who is in it, the expected length), one line ("13 plays from 4 players") and the red Make the montage; while it is made, the picture under a dark veil and "Next in line" or "Making the team montage" over the progress bar, with Try again if it fails; made, the picture plays, and Download (red) and Post to community sit under it, with the reason it waits ("Post it once d4n has theirs"). After the reason come the missing player's Copy link, or one per player with their name on it ("d4n’s link", "kapa’s link"), and the text button Make one without d4n ("without them" for more), as long as two of the team are left. On a phone the reason has a line of its own and the links start under it. Posting stays with whoever made it.
- **Invite page:** like the link's page: the mark, "d4n, join Late Round" in Display, the faces of who is in beside two lines (who, and the record), the red Sign in with Steam, a tonal Sign in with FACEIT, and three of the player's own plays from team matches as keyline cards, the best one in Foil. Signed in it reads "You’re in, d4n", says how many plays are now in My plays, and offers the red Open the team page and a tonal Open My plays. Opened by somebody else it reads "An invite for d4n", shows the plays without keylines, and says whose account can use it; for a player in another team, that they have to leave it first.
- **Phone:** the head keeps the mark, name and Invite in one row; a match opens on the score, its numbers and the montage before the plays; plays run three to a row with the player and round under each; Make the team docks above the tab bar with its status line.

### Premium
- **Plans:** one comparison sheet in three columns (340px of labels, then Free and Premium). The label column opens with "Premium" in Display, one line ("More videos, your own intro, no mark") and the Monthly / Yearly switch ("2 months free" beside Yearly), and ends with the always-free line after a check. Each plan's column is headed by the same play as it comes out on that plan: Free with the lower third, the Lenqj mark and a "1080p30" tag; Premium with the player's intro card and "1440p60". Under the picture: the plan's name, the price in Display figures with its unit (yearly adds "€4.17 a month" under it), then the action: Free's is "Your plan", a quiet pill that is not a button (a visitor sees none), Premium's the red Get Premium with "Cancel anytime" under it. The Premium column sits on Smoke Grey with rounded corners and its values are Bone Ink at 650 after a check; Free's are Soft Ink. Hairline rules separate the rows. Get Premium reads "Opening checkout" and is marked busy until the payment page takes over.
- **Done:** the Premium picture, "You’re Premium" in Display, what is now on as a list with checks, the red Open Studio and a tonal Set your intro.
- **Free videos counter (Studio):** three 20x4 segments, Bone Ink for each free video left and Hairline for each used, the count as a status line ("2 of 3 free videos left this month"; with none: "No free videos left until 1 January") and a text link, Premium with an arrow icon. Right of the Studio heading on desktop, under it on the phone. A date never breaks across two lines.
- **Limit panel:** in place of the button that would make a new video: one line ("**No free videos left.** Your next one comes on 1 January."), the red Get Premium and a tonal "Make it on 1 January", both across the panel. Saving turns it into a Raised Ash note with a check, "Saved for 1 January" over "We’ll make it then" and a tonal Undo. Changing a video already made never shows it. On the phone it docks at the bottom like the action it replaces.
- **Intro and outro cards:** the player's intro is their portrait beside the name, with the team and the rating under it; the outro centres the portrait over the name, the page address and the score. Both are part of the video, so every size in them is a share of the picture's width. They sit on the Picture Scrim with a 2px Bone Ink line, over the player's best play dimmed, with the 1440p60 tag. Intro and Outro are a two-way switch above the picture; a switch per line sits under it, and any change says "Saved. Your next videos use it."
- **Plan card:** Smoke Grey with 20px corners: "Your plan" with an Active pill (Bone Ink) or an Ending pill (outlined), the plan at the left and its price at the right end, the next payment as a status line, Studio videos used as a 4px bar ("7 of 30 this month"), the card with a text Change ("Opening the payment page" while it opens), a tonal "Switch to yearly and save €9.89" (then "Stay on monthly") and a text Cancel Premium. Cancelling asks first: "Cancel Premium?", what stays until the end of the period and what Free means, a red Cancel Premium and a tonal Keep it. Once cancelled the pill reads Ending and the red Keep Premium takes the buttons' place.
- **Receipts:** rows of date and amount with a tonal PDF button that turns into "Downloaded" with a check.
- **Phone:** the plans show the Premium picture, the price and the billing switch, then Free and Premium as two columns under each row's label; Get Premium docks above the tab bar with "Cancel anytime" under it. The subscription puts the plan first, then the intro and outro, then the receipts.

### Charts
One axis per chart; a row of chips switches the measure (Rating, K/D, ADR, Headshots), never a second scale. Grids are faint and reference lines dashed. Text in a chart wears the text inks, never a series colour. Every mark answers hover and focus with a small Hover Ash tooltip that is hidden at rest and fades in, and nothing the screen needs lives only in a tooltip.

- **Progress:** every match is a 10px dot with a 2px surface ring, filled Bone Ink when won and open when lost; a 2px Bone Ink line is the average of the last five; the 1.00 average is a dashed line. A legend names all four. Hovering draws a vertical crosshair and a tooltip in two columns, names at the left and their figures at the right ("Inferno 13–7" and "5 Dec", "Rating" and "1.52", "Last 5 average" and "1.29"); a dot opens its match.
- **Histogram (reaction time):** seven Soft Ink bars with rounded tops, grown from one baseline, the median bin labelled above ("Median 512 ms") and each bar's tooltip giving its duels and range ("133 duels at 500–600 ms").
- **Target (crosshair placement):** rings at 5°, 10° and 15° around a cross, a Bone Ink dot per duel, the median as a dashed ring with its label, and the 10° and 15° labels in small pills under the centre where few dots fall. One plain sentence of advice sits under it.
- **Plan (positions):** a map drawn as Raised Ash areas with 8px corners, each named in Muted Ink, dots in Bone Ink for kills and Death Grey for deaths, the picked area lifted to Hover Ash and outlined in Bone Ink. The Areas list beside it (kills and deaths, a bar per area) picks the same area. On the phone only the picked area is named, in a Hover Ash pill.
- **Ranking (friends):** a row per player with place, portrait, name and matches, an 8px bar and the value; the player's own row has a Bone Ink bar and a "You" pill, the rest Loss Grey. The picked friend's row has a Bone Ink outline.
- **Head to head:** a three-column table (stat, you, them) in tabular figures; the better number is Bone Ink at 650, the other Muted Ink at 500. On the phone it opens in a bottom sheet, with its lines in Sheet Line so they show.
- **Meters** (the trust estimate) are four flat steps with labels, never a colour alone.

## Do's and Don'ts

### Do:
- **Do** give each screen one title and one Ember Red (#B5121B) button: the next step.
- **Do** make every button, chip and tag a pill, and give every second choice the same quiet tonal fill.
- **Do** put the 4px Bone Ink (#F6F5F2) keyline on the player's own plays only, and the Foil frame on the single best play of a set.
- **Do** use real game frames for every thumbnail and label sample content as such.
- **Do** keep copy short, plain and serious: "Upload a demo", "Finding your plays", "This isn’t a CS2 demo", "Make the video"; no period on a line of its own.
- **Do** take every size, space, corner and duration from the scale, and add a step to it only when a whole kind of thing needs one.
- **Do** say what a stat is read from.
- **Do** keep side panels at a fixed width so the page never shifts when a state changes.
- **Do** say where a play came from: "from zyr0" on a demo a teammate uploaded, the uploader's name on the page a link opens.
- **Do** keep +rep the only reaction, and let it rank the week.
- **Do** tie every stat to the plays behind it: a reaction time leads to "Your fastest", an area of the map to its plays, a match dot to its match.
- **Do** say what is missing instead of drawing an empty chart: "Play two more matches on Overpass to see where you kill"
- **Do** keep the heading order on every screen: the screen's title, then each block (a demo's header is a heading around its toggle), then its parts (Your montage, Your team).
- **Do** put the player's name and the address of their page on anything that leaves the platform: the story carries both.

### Don't:
- **Don't** make a selected state red; selection is Bone Ink.
- **Don't** outline a button or chip in grey, or colour a tag red: second choices are tonal, and tags sit in a dark pill.
- **Don't** recolour the logo: its J stays #FF0000 and its letters turn light on dark.
- **Don't** return to the rejected first look: all-caps oversized type, industrial grain, sharp rectangular cards.
- **Don't** write corporate phrases or technical explanations (file formats, IDs, render details) into the interface.
- **Don't** build rows of equal thumbnails and settings panels full of toggles: choices come first (Clean, As played, Cinematic) and the rest sits behind Fine-tune.
- **Don't** string facts together with dots, bars or slashes (map, source, date, kills in one line): give each its own place, or leave it out.
- **Don't** draw Steam or FACEIT logos; name them in text.
- **Don't** use game-overlay colours on interface elements.
- **Don't** put Download, Share or Post on someone else's play: a teammate's play offers only their link.
- **Don't** add likes, dislikes or emoji reactions next to +rep, or show +rep as a button on the player's own clip.
- **Don't** put two scales on one chart, colour a chart by rank, or estimate a stat a demo does not carry (leave it out).
- **Don't** show a game picker, game filter or game label while CS2 is the only game; a clip names its map instead.
- **Don't** put a placeholder black on a picture's frame or a shadow on a preview of a finished video: the black belongs to the picture, and previews are flat.
