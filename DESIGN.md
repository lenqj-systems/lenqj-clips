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
    lineHeight: 1.02
    letterSpacing: "-0.022em"
    fontVariation: "'wdth' 108"
  headline:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "48px"
    fontWeight: 780
    lineHeight: 1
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
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 650
    lineHeight: 1.3
  caption:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
  numeric:
    fontFamily: "Hubot Sans, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 650
    fontFeature: "'tnum' 1"
rounded:
  bar: "2px"
  xs: "6px"
  sm: "8px"
  md: "10px"
  lg: "12px"
  frame: "16px"
  panel: "20px"
  sheet: "22px"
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
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.ember-red-hover}"
  button-tonal:
    backgroundColor: "{colors.tonal}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-tonal-hover:
    backgroundColor: "{colors.tonal-hover}"
  button-row:
    backgroundColor: "{colors.tonal}"
    textColor: "{colors.ink}"
    rounded: "14px"
    padding: "12px 14px"
  chip:
    backgroundColor: "{colors.tonal}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "36px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "36px"
  input:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "48px"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "20px"
  play-card-frame:
    backgroundColor: "{colors.ink}"
    rounded: "{rounded.frame}"
    padding: "5px"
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
    rounded: "{rounded.sm}"
    padding: "5px 14px 5px 5px"
  lower-third-title:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    typography: "{typography.title}"
    padding: "7px 22px 9px 14px"
  tab-bar:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.caption}"
    padding: "4px 8px 22px"
  bottom-sheet:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet} {rounded.sheet} 0 0"
    padding: "10px 16px 30px"
  play-card-frame-phone:
    backgroundColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "4px"
  button-tonal-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  format-tile:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "14px"
    padding: "14px"
  format-tile-selected:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "14px"
    padding: "14px"
  switch-on:
    backgroundColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    width: "46px"
    height: "26px"
  switch-off:
    backgroundColor: "{colors.hairline}"
    rounded: "{rounded.pill}"
    width: "46px"
    height: "26px"
---

# Design System: LENQJ

<!-- impeccable:design-map -->
Name: LENQJ
Colors: primary: ember-red #B5121B; tertiary: foil-rose #F3D8E5; neutral: ground #161514; brand: logo-red #FF0000; primary: ember-red-hover #C9161F; tertiary: foil-gold #F4EAC4 (+17 more in the sidecar)
Fonts: Hubot Sans (display, headline, title, title-sm, body, label, caption, numeric)
Spacing: xs 4px, sm 8px, md 12px, lg 16px, xl 20px, column-gap 28px, page-gutter 48px, phone-gutter 20px
Radius: bar 2px, xs 6px, sm 8px, md 10px, lg 12px, frame 16px, panel 20px, sheet 22px, pill 999px
North Star: "The Replay You Own"
Rules:
- The Next Step Rule. Red marks what to do next, never what is selected.
- The Quiet Second Choice Rule. Every choice that is not the next step is a tonal pill: a faint ink fill and no line.
- The Logo Keeps Its Red Rule. The wordmark's J stays Logo Red (#FF0000) and its letters turn light on dark; the interface's Ember Red never recolours the logo, and Logo Red never appears on an interface element. A video's intro, outro and watermark wear Logo Red alone.
- The Own Place Rule. Facts are never joined by a mark: no dot, bar or slash between them. Each has a place of its own (apart in a line, at the two ends under a card, a cell each on the lower third), the one that matters most first; one or two, never what the picture, the title or the page already says.
- (+8 more)
Elevation:
- Card float: 0 1px 2px rgba(0,0,0,.45), 0 18px 36px -14px rgba(0,0,0,.75)
- Menu float: 0 1px 2px rgba(0,0,0,.4), 0 22px 44px -16px rgba(0,0,0,.8)
- Viewer scrim: background: rgba(14,13,12,.9); backdrop-filter: blur(14px)
Don't:
- Don't make a selected state red; selection is Bone Ink.
- Don't outline a button or chip in grey, or colour a tag red: second choices are tonal, and tags sit in a dark pill.
- Don't recolour the logo: its J stays #FF0000 and its letters turn light on dark.
- Don't return to the rejected first look: all-caps oversized type, industrial grain, sharp rectangular cards.
- Don't write corporate phrases or technical explanations (file formats, IDs, render details) into the interface.
- Don't build rows of equal thumbnails and settings panels full of toggles: choices come first (Clean, As played, Cinematic) and the rest sits behind Fine-tune.
- Don't string facts together with dots, bars or slashes: give each its own place, or leave it out.
- Don't draw Steam or FACEIT logos; name them in text.
- Don't use game-overlay colours on interface elements.
- Don't put Download, Share or Post on someone else's play: a teammate's play offers only their link.
- Don't add likes, dislikes or emoji reactions next to +rep, or show +rep as a button on the player's own clip.
- Don't put two scales on one chart, colour a chart by rank, or estimate a stat a demo does not carry (leave it out).
- Don't show a game picker, game filter or game label while CS2 is the only game; a clip names its map instead.
- Don't put a placeholder black on a picture's frame or a shadow on a preview of a finished video: the black belongs to the picture, and previews are flat.
Full: .impeccable/design-full.md (read a section when you need its detail)
