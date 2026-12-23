"""Makes src/design/fonts/lenqj-zero.woff2: the site's typeface, only its zero, without the bar through it.

Hubot Sans draws 0 as a ring with a bar and has no plain alternate, so "80" reads "8θ" and "zyr0" reads
as a code. This keeps the ring as drawn, at every weight and width, proportional and tabular, and drops
the bar. src/design/fonts.css puts it first in the stack for U+0030 only.

Run it again only when the font package changes:

    pip install fonttools brotli
    python scripts/make_zero_font.py

Hubot Sans is under the SIL Open Font License with "Hubot" as a reserved name, so this copy carries
another name and the licence sits beside it (src/design/fonts/OFL.txt).
"""

from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

APP = Path(__file__).resolve().parent.parent
PACKAGE = APP / "node_modules/@fontsource-variable/hubot-sans"
SOURCE = PACKAGE / "files/hubot-sans-latin-wdth-normal.woff2"
OUT = APP / "src/design/fonts"
NAME = "LENQJ Zero"

#: Beyond its points every glyph has four more in `gvar`: the edges its spacing is measured from.
PHANTOM_POINTS = 4


def drop_bar(font: TTFont, name: str) -> None:
    """Removes the bar, the last contour of a zero, and what each weight and width does to it."""
    glyph = font["glyf"][name]
    ends = glyph.endPtsOfContours
    if glyph.numberOfContours != 3 or ends[2] - ends[1] != 4:
        raise SystemExit(f"{name} is no longer a ring with a four-point bar: look at it before going on")
    first, last = ends[1] + 1, ends[2]
    for variation in font["gvar"].variations[name]:
        if len(variation.coordinates) != last + 1 + PHANTOM_POINTS:
            raise SystemExit(f"{name} varies in points it does not have")
        del variation.coordinates[first : last + 1]
    glyph.coordinates = GlyphCoordinates(list(glyph.coordinates)[:first])
    glyph.flags = glyph.flags[:first]
    glyph.endPtsOfContours = ends[:2]
    glyph.numberOfContours = 2
    glyph.recalcBounds(font["glyf"])


def rename(font: TTFont) -> None:
    """Another name for a changed copy; the copyright and licence lines stay as they are."""
    names = {1: NAME, 2: "Regular", 3: f"{NAME} 1.0", 4: NAME, 6: NAME.replace(" ", "")}
    for record in list(font["name"].names):
        if record.nameID in names:
            record.string = names[record.nameID]
        elif record.nameID not in (0, 5, 13, 14):
            font["name"].names.remove(record)


def main() -> None:
    options = subset.Options()
    options.layout_features = ["tnum"]
    options.name_IDs = ["*"]
    options.notdef_outline = False
    options.hinting = False
    options.flavor = "woff2"
    font = subset.load_font(str(SOURCE), options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=[ord("0")])
    subsetter.subset(font)
    zeros = [glyph for glyph in font.getGlyphOrder() if glyph.startswith("zero")]
    if sorted(zeros) != ["zero", "zero.tf"]:
        raise SystemExit(f"expected a proportional and a tabular zero, found {zeros}")
    for glyph in zeros:
        drop_bar(font, glyph)
    # The names of the weights and widths go with the names they pointed at; the axes stay.
    del font["STAT"]
    font["fvar"].instances = []
    for axis in font["fvar"].axes:
        axis.axisNameID = 1
    rename(font)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / "lenqj-zero.woff2"
    subset.save_font(font, str(target), options)
    licence = (PACKAGE / "LICENSE").read_text(encoding="utf-8")
    (OUT / "OFL.txt").write_text(licence, encoding="utf-8")
    print(f"{target.relative_to(APP)}  {target.stat().st_size} bytes")


if __name__ == "__main__":
    main()
