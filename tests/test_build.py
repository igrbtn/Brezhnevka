import json
import pathlib
import re
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]


def test_build_produces_single_file(tmp_path):
    subprocess.run(["python3", str(ROOT / "build.py")], check=True)
    html = (ROOT / "dist" / "index.html").read_text()
    assert "/*__CODE__*/" not in html
    assert "__VERSION__" not in html
    assert (ROOT / "VERSION").read_text().strip() in html
    assert chr(0x2014) not in html
    code = re.search(r'<script type="module">(.*)</script>', html, re.S).group(1)
    assert "__game" in code
    # offline: everything is bundled, nothing is fetched from a CDN
    assert "importmap" not in html
    assert "cdn.jsdelivr" not in html
    assert "from\"three\"" not in code and "from 'three'" not in code
    if shutil.which("node"):
        mod = tmp_path / "game.mjs"
        mod.write_text(code)
        subprocess.run(["node", "--check", str(mod)], check=True)
    else:
        pytest.skip("node not installed")


def test_every_ui_string_key_exists():
    strings = json.loads((ROOT / "src" / "locale" / "ru.json").read_text())
    used = set()
    for p in (ROOT / "src").glob("[0-9][0-9]_*.js"):
        used |= set(re.findall(r"\bt\('([a-z0-9_.]+)'", p.read_text()))
    used |= set(re.findall(r'data-i18n="([a-z0-9_.]+)"', (ROOT / "src" / "template.html").read_text()))
    assert not used - strings.keys()
    # no Cyrillic literals left in code: UI text lives in the locale file
    for p in (ROOT / "src").glob("[0-9][0-9]_*.js"):
        for line in p.read_text().splitlines():
            if line.strip().startswith("//"):
                continue
            assert not re.search(r"[а-яА-ЯёЁ]", line), (p.name, line[:80])
