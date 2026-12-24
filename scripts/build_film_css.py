"""Build docs/film.css from design/film.src.css: python scripts/build_film_css.py
The film look sits in a cascade layer with !important on every declaration. For !important rules a layer
outranks unlayered CSS, so it overrides elevate.css whatever the selectors, without touching that file."""
import re, pathlib
R = pathlib.Path(__file__).resolve().parents[1]
s = re.sub(r"/\*.*?\*/", lambda m: m.group(0).replace(";", ","), (R / "design/film.src.css").read_text(encoding="utf-8"), flags=re.S)
def block(m):
    out = []
    for d in filter(str.strip, m.group(1).split(";")):
        out.append(d.strip() + ("" if d.strip().startswith("--") else "!important"))
    return "{" + ";".join(out) + "}"
s = re.sub(r"\{([^{}]*)\}", block, s)
(R / "docs/film.css").write_text("/* FurGuard & Care: the look of the presentation film. Generated from design/film.src.css; edit that file. */\n@layer film{\n" + s + "}\n", encoding="utf-8", newline="\n")
print("film.css written")
