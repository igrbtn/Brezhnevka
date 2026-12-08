#!/usr/bin/env python3
"""Concatenate src/*.js into src/template.html -> dist/index.html (single file, opens from file://)."""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
BANNED = chr(0x2014)


def build() -> pathlib.Path:
    version = (ROOT / "VERSION").read_text().strip()
    parts = sorted(p for p in SRC.glob("*.js") if re.match(r"\d\d_", p.name))
    code = "\n".join(f"// ---- {p.name} ----\n{p.read_text()}" for p in parts)
    html = (SRC / "template.html").read_text()
    if "/*__CODE__*/" not in html:
        sys.exit("template has no /*__CODE__*/ placeholder")
    html = html.replace("/*__CODE__*/", code.replace("__VERSION__", version))
    if BANNED in html:
        sys.exit("em-dash found in output")
    out = ROOT / "dist" / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(html)
    return out


if __name__ == "__main__":
    o = build()
    print(f"{o} {o.stat().st_size // 1024} KB")
