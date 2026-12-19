"""Stamp a cache-busting version on local assets so visitors never mix old and new files.
Run after each change to docs/: python scripts/bump_version.py   (uses the current UTC time)."""
import re, time, pathlib
D = pathlib.Path(__file__).resolve().parents[1] / "docs"
V = time.strftime("%Y%m%d%H%M", time.gmtime())
LOCAL = r'((?:src|href)=")((?!https?:|//|#|mailto:)[^"?#]+\.(?:js|css))(?:\?v=[^"]*)?(")'
for f in ["index.html", "shelter.html", "widget.html", "privacy.html"]:
    p = D / f; s = p.read_text(encoding="utf-8")
    s = re.sub(LOCAL, lambda m: f'{m.group(1)}{m.group(2)}?v={V}{m.group(3)}', s)
    s = re.sub(r'const FG_V = "[^"]*";', f'const FG_V = "{V}";', s)
    p.write_text(s, encoding="utf-8")
for f in ["brand.js", "timing.js", "widget.js"]:
    p = D / f; s = p.read_text(encoding="utf-8")
    s = re.sub(r'const FG_V = "[^"]*";', f'const FG_V = "{V}";', s); p.write_text(s, encoding="utf-8")
print("version", V)
