"""Build index.html from the files in src/.

    python -X utf8 build.py              writes index.html next to this script
    python -X utf8 build.py other.html   writes to another file

The page is one HTML file. This script puts these parts into it, in this order:
the plan (which scenes, and how many screens of scroll each one gets), the words (content.js, content-long.js,
content-site.js), the engine, the thirteen scenes, the interface (ui.js) as classic scripts, then boot.js as a module.
The head of the page (title, description, link preview tags, icon, fonts, styles) is made from the top of
src/page.html. Fonts come from assets/fonts/, three.js and its add-on files from vendor/.
"""
import html
import json
import pathlib
import re
import sys
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"

SITE_URL = "https://harispaartan.github.io/follow-the-row/"
SITE_TITLE = "Follow the Row · Harithas Harikaran"

# The scenes in order, each with its number of screens (one screen is one window height of scroll).
PLAN = [
    ("sheet", 3), ("cleanup", 5), ("inbox", 5), ("model", 4), ("grid", 4), ("report", 4), ("site", 4),
    ("answer", 4), ("eye", 4), ("systems", 4), ("orbit", 4), ("loom", 4), ("wall", 5),
]
WORDS = ["content.js", "content-long.js", "content-site.js"]

# The variable fonts in assets/fonts/, with the weights the page uses.
FONT_FACES = "\n".join(
    '@font-face { font-family: "%s"; font-style: normal; font-weight: %s; font-display: swap; '
    'src: url("assets/fonts/%s-latin-wght-normal.woff2") format("woff2"); }' % (family, weights, file)
    for family, weights, file in [
        ("Inter", "400 600", "inter"),
        ("JetBrains Mono", "400 500", "jetbrains-mono"),
        ("Space Grotesk", "400 600", "space-grotesk"),
    ]
)
# The icon: an amber dash on a dark square.
FAVICON_SVG = (
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='6' fill='#050a0e'/>"
    "<rect x='7' y='14' width='18' height='4' rx='2' fill='#F2A93B'/></svg>"
)


def block(code: str, label: str, module: bool = False) -> str:
    if "</script" in code.lower():
        raise SystemExit(f"{label}: contains a closing script tag, which would end the inline block")
    kind = ' type="module"' if module else ""
    return f"<script{kind}>\n// ---- {label} ----\n{code}\n</script>"


def scene_file(sid: str) -> pathlib.Path:
    found = sorted((SRC / "scenes").glob(f"*-{sid}.js"))
    if len(found) != 1:
        raise SystemExit(f"scene {sid}: expected one file in src/scenes, found {len(found)}")
    return found[0]


def drop_once(text: str, pattern: str) -> str:
    """Remove the one line that matches the pattern; stop if it is not there exactly once."""
    found = re.findall(pattern, text, flags=re.M)
    if len(found) != 1:
        raise SystemExit(f"the page must contain {pattern!r} exactly once, found {len(found)}")
    return re.sub(pattern, "", text, flags=re.M)


def document(page: str) -> str:
    """The page as a complete document: its head part (everything up to the end of its style block) moves
    into a real head, together with the title, the description, the link preview tags, the icon and the fonts."""
    end = page.index("</style>") + len("</style>")
    head, body = page[:end], page[end:].lstrip("\n")
    head = drop_once(head, r"^<title>.*</title>\n")
    # the description is the lead text of the first screen
    lead = re.search(r'<p class="lead">(.*?)</p>', page, flags=re.S)
    if not lead:
        raise SystemExit("the page has no lead text")
    text = html.unescape(re.sub(r"<[^>]+>", "", lead.group(1))).replace(" ", " ")
    description = html.escape(" ".join(text.split()), quote=True)
    favicon = "data:image/svg+xml," + urllib.parse.quote(FAVICON_SVG, safe="")
    title = html.escape(SITE_TITLE)
    lines = [
        "<!doctype html>",
        '<html lang="en">',
        "<head>",
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
        f"<title>{title}</title>",
        f'<meta name="description" content="{description}">',
        f'<meta property="og:title" content="{title}">',
        f'<meta property="og:description" content="{description}">',
        '<meta property="og:type" content="website">',
        f'<meta property="og:url" content="{SITE_URL}">',
        f'<meta property="og:image" content="{SITE_URL}assets/og.png">',
        f'<link rel="icon" href="{favicon}">',
        "<style>\n" + FONT_FACES + "\n</style>",
        head.strip("\n"),
        "</head>",
        "<body>",
        body.rstrip("\n"),
        "</body>",
        "</html>",
        "",
    ]
    return "\n".join(lines)


def main() -> int:
    page = (SRC / "page.html").read_text(encoding="utf-8")
    for marker in ("<!--CLASSIC-->", "<!--BOOT-->"):
        if page.count(marker) != 1:
            raise SystemExit(f"src/page.html must contain {marker} exactly once")

    plan = json.dumps([{"id": sid, "screens": n} for sid, n in PLAN])
    blocks = [block(f"SHOW.plan = {plan};", "the plan")]
    files = [SRC / name for name in WORDS] + [SRC / "engine.js"] + [scene_file(sid) for sid, _ in PLAN] + [SRC / "ui.js"]
    for path in files:
        blocks.append(block(path.read_text(encoding="utf-8"), path.relative_to(SRC).as_posix()))

    page = page.replace("<!--CLASSIC-->", "\n".join(blocks))
    page = page.replace("<!--BOOT-->", block((SRC / "boot.js").read_text(encoding="utf-8"), "boot.js", module=True))

    out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "index.html"
    out.write_text(document(page), encoding="utf-8", newline="\n")
    print(f"wrote {out.name}: {out.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
