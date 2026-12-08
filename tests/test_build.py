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
    for name in ("buildApartment", "buildStairs", "buildBlock", "updatePlayer", "window.__game"):
        assert name in code
    if shutil.which("node"):
        mod = tmp_path / "game.mjs"
        mod.write_text(code)
        subprocess.run(["node", "--check", str(mod)], check=True)
    else:
        pytest.skip("node not installed")
