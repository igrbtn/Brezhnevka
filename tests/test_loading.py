"""The start shows a bar, the city is built in slices, and nothing about it depends on how the slices fall."""
from pathlib import Path

from test_gameplay import browser  # noqa: F401, F811 - a fixture

PAGE = (Path(__file__).resolve().parent.parent / "dist" / "index.html").as_uri()
READY = "window.__game && __game.info"
PLAN = """() => { const g = __game, r = {}; for (const [k, B] of g.blocks) { let n = 0, h = 0; B.g.traverse(o => { if (o.isMesh) n += o.geometry.attributes.position.count * (o.count || 1); });
  for (const c of B.cols) h += Math.abs(c.x0) + 2 * Math.abs(c.z1) + 3 * c.y1; r[k] = [B.cols.length, B.cars.map(c => [c.x.toFixed(3), c.z.toFixed(3), c.color, c.kind || '']), B.props.length, n, h.toFixed(2)]; } return r; }"""


def test_bar_fills_up_and_goes_away(browser):  # noqa: F811
    page = browser.new_page(viewport={"width": 900, "height": 600})
    page.add_init_script("""window.seen = []; Object.defineProperty(window, 'ld', { get() { return window._ld && (p => { seen.push(p); window._ld(p); }); }, set(f) { window._ld = f; } });""")
    page.goto(PAGE)
    page.wait_for_function(READY, timeout=60000)
    seen = page.evaluate("seen")
    assert len(seen) > 20 and seen[-1] == 100 and seen == sorted(seen), seen
    page.wait_for_function("getComputedStyle(document.getElementById('load')).opacity === '0'", timeout=5000)
    page.click("#mPlay")
    assert page.evaluate("getComputedStyle(document.getElementById('menu')).display") == "none"
    page.close()


def test_a_block_built_in_slices_is_the_same_as_one_built_at_once(browser):  # noqa: F811
    got = []
    for ms in (0, 1000):
        page = browser.new_page(viewport={"width": 640, "height": 400})
        page.goto(PAGE)
        page.wait_for_function(READY, timeout=60000)
        # a zero budget gives one slice per call; random numbers used in between must not leak into the block
        got.append(page.evaluate("""([ms]) => { const g = __game; g.play(); g.tp(450, 0, 50, 0, 0); g.sim(1); g.tp(550, 0, 50, 0, 0); let n = 0;
          g.updateBlocks(550, 50); g.BLD.ms = g.BLD.near = ms; while (g.building() && n < 5000) { g.buildPending(); Math.random(); n++; } return [n, (%s)()]; }""" % PLAN, [ms]))
        page.close()
    (slow, a), (fast, b) = got
    assert slow > fast * 5, (slow, fast)
    keys = [k for k in a if k in b and k.startswith(("5,", "6,"))]
    assert len(keys) >= 4
    for k in keys:
        assert a[k] == b[k], k


def test_new_things_are_drawn_in_portions_and_all_arrive(browser):  # noqa: F811
    page = browser.new_page(viewport={"width": 900, "height": 600})
    page.goto(PAGE)
    page.wait_for_function(READY, timeout=60000)
    left = page.evaluate("""async () => { const g = __game; g.play(); g.tp(1050, 0, 1050, 0.6, 0); g.RB.max = 1; g.sim(1); let most = 0, n = 0;
      do { await new Promise(r => setTimeout(r, 10)); g.sim(1); most = Math.max(most, g.RB.left); n++; } while ((g.RB.left || g.SHD.n) && n < 900); return [most, g.RB.left, n]; }""")
    assert left[0] > 5 and left[1] == 0, left
    page.close()


def test_far_parked_cars_are_light_and_near_ones_are_whole(browser):  # noqa: F811
    page = browser.new_page(viewport={"width": 640, "height": 400})
    page.goto(PAGE)
    page.wait_for_function(READY, timeout=60000)
    r = page.evaluate("""() => { const g = __game; g.play(); g.tp(203, 0, 30, 0, 0); g.sim(200);
      const L = () => [...g.CARS.values()].filter(C => C.parked && g.PARK.l[C.V.model || 0]).map(C => [Math.hypot(C.b.position.x - g.PL.x, C.b.position.z - g.PL.z), C.far]);
      const a = L(), C = [...g.CARS.values()].find(C => C.parked && C.far); g.tp(C.b.position.x + 4, 0, C.b.position.z, 0, 0); g.sim(60); return [a, C.far, C.parked]; }""")
    assert any(f for _, f in r[0]) and all(f == (d > 35) for d, f in r[0] if d < 31 or d > 39), r
    assert r[1] is False and r[2]
    page.close()
