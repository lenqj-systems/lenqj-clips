---
version: 1
slug: "app"
primary_target: "app"
related_targets: []
---

# Surface brief: the whole app (design previews on the canvas)

Scope: every screen of the platform, previewed as design-canvas boards until the React app is built. Home is Persuade; the signed-in screens (My plays, Match, All plays, Stats, Studio, Pick kills, Edits, Connect) are Operate.

Audience and job: Counter-Strike players upload a demo and get their best plays, a montage and their stats back without editing anything; viewers watch clips and fragmovies. One screen per job, every screen reachable from the header, no dead ends.

Constraints: the owner wants minimal, serious copy with no corporate tone and no technical explanations; the simplest flow; red only as the accent the owner kept. All content is sample data and is labeled so. Pictures are official game screenshots standing in for frames from players' demos.

Memorable moment: your best play shown as a broadcast replay on a white-framed card, with your name in the red band.

Unresolved: see PRODUCT.md open decisions.

## Direction contract

THESIS: Your plays are cards you own, shown the way a broadcast shows a replay. It refuses the category default of a dark dashboard with rows of equal thumbnails and settings panels full of toggles.

OWN-WORLD: Warm near-black ground (#161514) with raised warm greys; one sans (Hubot Sans, wide and heavy for titles); rounded corners; an off-white keyline frame that means "yours" (community clips have none); a red name band and the J-hook line of the logo as the broadcast lower third; a foil frame on the best play only. Red #B5121B marks the next action and the brand accents; a selected thing turns off-white.

STORY: A visitor sees a real play presented like a replay and understands the promise in one look: upload a demo, get your plays. A player sees each demo move from upload to plays without waiting on the page, opens a play, picks a style and renders it.

FIRST VIEWPORT: Home: the headline "Upload a demo. Get your best plays." on the left with the red Upload button; on the right the best-play card with the lower third, a second card peeking behind it, and the filmstrip of the other plays under it. Signed-in screens open on their title and their one primary action.

FORM: a combination the owner chose as C: candidate 5 (broadcast lower third, kill rail) built on the materials of candidate 1 (sticker-capsule cards, keyline, foil). seed:3d7f4407f9fbd7b0

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
