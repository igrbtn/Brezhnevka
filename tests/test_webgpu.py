"""The other tests draw with software WebGL2. This one needs a real GPU: a shader over a WebGPU limit is only a console error,
the game goes on without houses and things, so the console is what is checked."""
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
PLACES = """async () => { const g = __game, out = []; g.play(); g.MAD.boomT = g.MAD.dropT = g.MET.t = g.QUAKE.t = g.MON.t = g.BIG.t = 1e9;
  const ready = async () => { for (let i = 0; i < 300; i++) { await new Promise(r => setTimeout(r, 30)); g.sim(1); if (i > 3 && !g.SHD.n) return true; } return false; };
  out.push(await ready()); g.tp(30, 0, 70, 0.6, 0.02); g.sim(30); out.push(await ready());
  const N = g.lunNear(0, 0); g.tp(N.x + 6, 0, N.z + 34, 0.2, 0.12); g.sim(30); out.push(await ready());
  g.setOpt('day', true); g.tp(30, 0, 70, 0.6, 0.02); g.sim(30); out.push(await ready()); return out; }"""


@pytest.mark.parametrize("quality", ["0", "1", "2"])
def test_webgpu_draws_every_quality_without_errors(quality):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(channel="chrome", args=["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-webgpu"])
        except Exception as e:  # no Chrome on this machine
            pytest.skip(f"no Chrome: {e}")
        page = b.new_page(viewport={"width": 800, "height": 450})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text[:300]) if m.type == "error" else None)
        page.add_init_script(f"localStorage.setItem('brezh.q', '{quality}')")
        page.goto((ROOT / "dist" / "index.html").as_uri())
        page.wait_for_function("window.__game && __game.info", timeout=60000)
        if not page.evaluate("() => !!__game.renderer.backend.isWebGPUBackend"):
            b.close()
            pytest.skip("no WebGPU here")
        assert page.evaluate(PLACES) == [True] * 4
        assert not errors, errors[:3]
        b.close()
