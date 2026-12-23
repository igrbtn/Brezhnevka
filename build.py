#!/usr/bin/env python3
"""Concatenate src/NN_*.js, bundle with three and cannon-es via esbuild, inline into src/template.html.

Output dist/index.html is a single self-contained file: it opens from file://, from Telegram and offline.
Needs `npm install` once (pinned versions in package.json).
"""
import base64
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
BANNED = chr(0x2014)
ESBUILD = ROOT / "node_modules" / ".bin" / "esbuild"


def build(minify: bool = True) -> pathlib.Path:
    version = (ROOT / "VERSION").read_text().strip()
    parts = sorted(p for p in SRC.glob("*.js") if re.match(r"\d\d_", p.name))
    code = "\n".join(f"// ---- {p.name} ----\n{p.read_text()}" for p in parts)
    code = code.replace("__VERSION__", version)
    strings = json.loads((SRC / "locale" / "ru.json").read_text())
    if "/*__L10N__*/{}" not in code:
        sys.exit("core has no /*__L10N__*/{} placeholder")
    code = code.replace("/*__L10N__*/{}", json.dumps(strings, ensure_ascii=False))
    kinds = {".jpg": "jpeg", ".webp": "webp"}
    pics = {p.stem: f"data:image/{kinds[p.suffix]};base64," + base64.b64encode(p.read_bytes()).decode() for p in sorted((SRC / "tex").iterdir()) if p.suffix in kinds}
    if "/*__MODELS__*/{}" not in code:
        sys.exit("models have no /*__MODELS__*/{} placeholder")
    code = code.replace("/*__MODELS__*/{}", (SRC / "models" / "models.json").read_text())
    entry = ROOT / "dist" / ".entry.js"
    entry.parent.mkdir(exist_ok=True)
    entry.write_text(code)
    if not ESBUILD.exists():
        sys.exit("esbuild not found: run `npm install` first")
    args = [str(ESBUILD), str(entry), "--bundle", "--format=esm", "--target=es2022",
            "--legal-comments=none", "--log-level=warning"]
    if minify:
        args.append("--minify")
    js = subprocess.run(args, check=True, capture_output=True, text=True, cwd=ROOT).stdout
    entry.unlink()
    html = (SRC / "template.html").read_text()
    for mark in ("/*__CODE__*/", "/*__TEX__*/", "/*__TITLE__*/", "/*__LOAD__*/"):
        if mark not in html:
            sys.exit(f"template has no {mark} placeholder")
    # pictures go before the code in tags of their own: as each one arrives over the network, the bar moves
    tags = [f'<script type="text/plain" data-tex="{k}">{v}</script><script>ld({4 + 26 * (i + 1) // len(pics)})</script>' for i, (k, v) in enumerate(pics.items())]
    html = html.replace("/*__TEX__*/", "\n".join(tags)).replace("/*__TITLE__*/", strings["load.title"]).replace("/*__LOAD__*/", strings["load.text"])
    # a literal </script> inside the bundle would close the tag early
    js = js.replace("</script", "<\\/script")
    html = html.replace("/*__CODE__*/", js)
    if BANNED in html:
        sys.exit("em-dash found in output")
    out = ROOT / "dist" / "index.html"
    out.write_text(html)
    return out


if __name__ == "__main__":
    o = build(minify="--dev" not in sys.argv)
    print(f"{o} {o.stat().st_size // 1024} KB")
