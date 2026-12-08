"""Gameplay smoke tests: the built page in headless Chromium, driven through window.__game.

Frames are stepped by __game.sim(n, keys), so the results do not depend on the machine speed.
"""
import pathlib
import subprocess

import pytest

pw = pytest.importorskip("playwright.sync_api")

ROOT = pathlib.Path(__file__).resolve().parents[1]
VERSION = (ROOT / "VERSION").read_text().strip()

QUIET = "g.MAD.bhT=1e9; g.TOR.t=1e9; g.MAD.dropT=1e9; g.MAD.strikeT=1e9; g.BOSS.rest=1e9; g.MET.t=1e9; g.QUAKE.t=1e9; g.MAD.boomT=1e9;"
# a parked car near (x, z), the player sits in it and it is put at (px, pz) facing +z
DRIVE = """(x, z, px, pz) => { const g = __game; let C = null, bd = 1e9;
  for (const c of g.CARS.values()) { const d = Math.hypot(c.b.position.x - x, c.b.position.z - z); if (d < bd && !c.remoteBy) { bd = d; C = c; } }
  g.tp(C.b.position.x + 2, 0, C.b.position.z, 0, 0); g.sim(5); g.enterCar(C);
  const b = C.b; b.position.set(px, 1.2, pz); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); b.quaternion.setFromEuler(0, -Math.PI / 2, 0); g.sim(20); }"""


@pytest.fixture(scope="module")
def browser():
    subprocess.run(["python3", str(ROOT / "build.py")], check=True, capture_output=True)
    with pw.sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        except Exception as e:  # no browser binary installed
            pytest.skip(f"chromium not available: {e}")
        yield b
        b.close()


@pytest.fixture
def game(browser):
    page = browser.new_page(viewport={"width": 960, "height": 600})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((ROOT / "dist" / "index.html").as_uri())
    page.wait_for_function("window.__game && __game.info", timeout=60000)
    page.evaluate("() => { const g = __game; g.play && g.play(); " + QUIET + " }")
    page.errors = errors
    yield page
    page.close()


def ev(page, js):
    return page.evaluate(js)


def test_loads_and_walks_without_errors(game):
    info = ev(game, "() => __game.info()")
    assert info["v"] == VERSION
    ev(game, "() => { __game.sim(240, ['KeyW']); __game.sim(120, ['KeyA']); }")
    assert not game.errors


def ruin_block(game):
    return ev(game, """() => { for (let r = 3; r < 9; r++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++)
      if (Math.max(Math.abs(x), Math.abs(z)) === r && __game.isRuin(x, z)) return [x, z]; return null; }""")


def test_car_climbs_a_ruin_to_the_deck(game):
    bx, bz = ruin_block(game)
    x0, z0 = bx * 100 + 26, bz * 100
    ev(game, f"() => {{ __game.tp({x0 + 4}, 0, {z0 - 10}, 0, 0); __game.sim(60); }}")
    ev(game, f"() => ({DRIVE})({x0}, {z0}, {x0}, {z0 - 14})")
    top = ev(game, "() => { const b = __game.DRIVE.car.b; let y = 0; for (let i = 0; i < 260; i++) { __game.sim(1, ['KeyW', 'ShiftLeft']); y = Math.max(y, b.position.y); } return y; }")
    # the deck is 9.8 m up; the car sits about 0.6 m above what it drives on
    assert top > 9.5, top
    assert not game.errors


def test_quake_crack_is_a_jump(game):
    ev(game, "() => { __game.tp(200, 0, 15, Math.PI, 0); __game.sim(60); __game.crackSpawn({ x: 200, z: 55, axis: 'z', dir: 1 }); __game.sim(90); }")
    ev(game, f"() => ({DRIVE})(200, 15, 200, 20)")
    top = ev(game, "() => { const b = __game.DRIVE.car.b; let y = 0; for (let i = 0; i < 200; i++) { __game.sim(1, ['KeyW', 'ShiftLeft']); y = Math.max(y, b.position.y); } return y; }")
    assert top > 1.6, top
    # and on foot the slab is a slope you walk up
    ev(game, "() => { __game.exitCar(); __game.sim(10); __game.tp(203, 0, 40, Math.PI, 0); __game.sim(10); }")
    y = ev(game, "() => { let y = 0; for (let i = 0; i < 20; i++) { __game.sim(15, ['KeyW']); y = Math.max(y, __game.PL.y); } return y; }")
    assert y > 0.8, y
    assert not game.errors


@pytest.mark.parametrize("event", ["blackHole", "tornado", "meteorShower", "quake", "bossStart"])
def test_madness_event_runs_and_ends(game, event):
    # out in the strange zone, where all of them happen
    ev(game, "() => { __game.tp(1503, 0, -2000, 0, 0); __game.sim(120); }")
    ev(game, f"() => {{ __game.{event}(); for (let i = 0; i < 12; i++) __game.sim(120, ['KeyW']); }}")
    assert not game.errors


def test_draw_call_budget(game):
    # regression guard for the perf work: home, far zone, and driving fast through it
    home = ev(game, "() => { __game.sim(60); return __game.info(); }")
    far = ev(game, "() => { __game.tp(1503, 0, -2000, 0, 0); __game.sim(240); return __game.info(); }")
    assert home["calls"] < 700 and far["calls"] < 700, (home["calls"], far["calls"])
    assert far["tris"] < 600_000, far["tris"]


def test_landing_on_a_roof_stays_on_top(game):
    # block 2,0 has a 7-floor house along z at x=230 (roof at 21.4 m); a car dropped on it from high up stays there
    ev(game, "() => { __game.tp(240, 0, 40, 0, 0); __game.sim(60); }")
    ev(game, f"() => ({DRIVE})(245, 60, 230, 60)")
    car = ev(game, "() => { const b = __game.DRIVE.car.b; b.position.set(230, 45, 60); b.velocity.set(0, -25, 0); __game.sim(180); return b.position.y; }")
    assert car > 21, car
    # getting out puts you on the roof, not on the street under it
    walker = ev(game, "() => { __game.exitCar(); __game.sim(60); __game.sim(60, ['KeyW']); return __game.PL.y; }")
    assert walker > 21, walker
    # and jumping onto a roof on foot works too
    foot = ev(game, "() => { __game.tp(262, 30, 72, 0, 0); __game.PL.ground = false; __game.sim(240); return __game.PL.y; }")
    assert foot > 9.5, foot
    assert not game.errors
