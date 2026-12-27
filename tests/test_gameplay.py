"""Gameplay smoke tests: the built page in headless Chromium, driven through window.__game.

Frames are stepped by __game.sim(n, keys), so the results do not depend on the machine speed.
"""
import os
import signal
import pathlib
import subprocess

import pytest

pw = pytest.importorskip("playwright.sync_api")

ROOT = pathlib.Path(__file__).resolve().parents[1]
VERSION = (ROOT / "VERSION").read_text().strip()

QUIET = "g.MAD.bhT=1e9; g.TOR.t=1e9; g.MAD.dropT=1e9; g.MAD.strikeT=1e9; g.BOSS.rest=1e9; g.MET.t=1e9; g.QUAKE.t=1e9; g.MAD.boomT=1e9;"
# a plain parked car (not a tank or truck) near (x, z), the player sits in it and it is put at (px, pz) facing +z
DRIVE = """(x, z, px, pz) => { const g = __game; let C = null, bd = 1e9;
  for (const c of g.CARS.values()) { const d = Math.hypot(c.b.position.x - x, c.b.position.z - z); if (d < bd && !c.remoteBy && !c.spec.kind) { bd = d; C = c; } }
  g.tp(C.b.position.x + 2, 0, C.b.position.z, 0, 0); g.sim(5); g.enterCar(C);
  const b = C.b; b.position.set(px, 1.2, pz); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); b.quaternion.setFromEuler(0, -Math.PI / 2, 0); g.sim(20); }"""


@pytest.fixture(scope="module")
def browser():
    if not os.environ.get("BREZH_NOBUILD"):  # set when several pytest processes share one build
        subprocess.run(["python3", str(ROOT / "build.py")], check=True, capture_output=True)
    with pw.sync_playwright() as p:
        pool = Browsers(p)
        yield pool
        pool.close()


class Browsers:
    """The bundled Chromium with software GL, else the installed Chrome with whatever GPU there is.

    A system Chrome that has gone through some twenty WebGL pages may hang on close, so it is replaced every few pages.
    """

    KINDS = ({"args": ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]},
             {"channel": "chrome", "args": ["--enable-gpu", "--ignore-gpu-blocklist"]})

    def __init__(self, p):
        self.p, self.b, self.n = p, None, 0

    def new_page(self, **kw):
        if self.n % 6 == 0:
            self.close()
            self.b = self.launch()
        self.n += 1
        return self.b.new_page(**kw)

    def launch(self):
        why = None
        for opts in self.KINDS:
            try:
                return self.p.chromium.launch(**opts)
            except Exception as e:  # no such browser on this machine
                why = e
        pytest.skip(f"no browser: {why}")

    def close(self):
        if self.b:
            # after heavy WebGL pages Chrome does not quit by itself; no b.close() after the kill, it may wait forever
            info = self.b.new_browser_cdp_session().send("SystemInfo.getProcessInfo")["processInfo"]
            os.kill(next(i["id"] for i in info if i["type"] == "browser"), signal.SIGKILL)
            self.b = None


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
    # shadow maps are redrawn every few frames, so take the cheapest and the median of a run
    probe = "const c = []; for (let i = 0; i < 40; i++) { g.sim(1); c.push([g.info().calls, g.info().tris]); } c.sort((a, b) => a[0] - b[0]); return { calls: c[0][0], med: c[20][0], tris: c[0][1] }; }"
    home = ev(game, "() => { const g = __game; g.sim(60); " + probe)
    far = ev(game, "() => { const g = __game; g.tp(1503, 0, -2000, 0, 0); g.sim(240); " + probe)
    assert home["med"] < 750 and far["med"] < 1100, (home, far)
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


AIM = """(x, y, z) => { const g = __game, c = g.camera.position, dx = x - c.x, dz = z - c.z, dy = y - c.y;
  g.PL.yaw = Math.atan2(-dx, -dz); g.PL.pitch = Math.atan2(dy, Math.hypot(dx, dz)); g.sim(1); }"""


def test_weapons_beat_monsters_and_a_tank_fires(game):
    ev(game, "() => { __game.tp(1503, 0, -2000, 0, 0); __game.sim(120); __game.MON.t = 1e9; __game.BIG.t = 1e9; }")
    killed = ev(game, f"""() => {{ const g = __game, aim = {AIM}, k0 = g.MON.kills;
      const M = g.monSpawn('snowman', g.PL.x, g.PL.z - 15); M.frozen = 20; g.sim(2);
      aim(M.x, M.y + M.T.cy, M.z); aim(M.x, M.y + M.T.cy, M.z); g.WPN.i = 2; g.WPN.cd = 0; g.wpnPress(); g.sim(60);
      const S = g.monSpawn('shadow', g.PL.x + 4, g.PL.z - 8); S.frozen = 20; g.WPN.i = 1;
      for (let i = 0; i < 40 && g.MON.list.includes(S); i++) {{ aim(S.x, S.y, S.z); g.wpnPress(); g.sim(6); }}
      g.wpnRelease(); return g.MON.kills - k0; }}""")
    assert killed == 2, killed
    fired = ev(game, """() => { const g = __game, C = g.spawnCar({ id: 'test:tank', x: g.PL.x, z: g.PL.z - 6, ry: 0, color: 0, kind: 'tank' }); g.sim(10);
      g.enterCar(C); g.sim(20); g.tankFire(); const n = g.WPN.rockets.length; g.sim(120); g.sim(60, ['KeyW']); g.exitCar(); return n; }""")
    assert fired == 1
    assert not game.errors


@pytest.mark.parametrize("kind", ["king", "serpent"])
def test_big_boss_can_be_beaten(game, kind):
    ev(game, "() => { __game.tp(1503, 0, -2000, 0, 0); __game.sim(120); __game.MON.t = 1e9; __game.BIG.t = 1e9; }")
    won = ev(game, f"""() => {{ const g = __game, aim = {AIM}; g.bigStart('{kind}'); const B = g.BIG.b, w0 = g.BIG.wins; g.sim(120); g.WPN.i = 2;
      for (let i = 0; i < 60 && g.BIG.b === B && !B.dying; i++) {{
        const p = B.kind === 'king' ? [B.x, 13, B.z] : [B.hx, B.hy, B.hz]; B.me = 3; aim(p[0], p[1], p[2]); g.WPN.cd = 0; g.wpnPress(); g.sim(30); }}
      g.sim(240); return [g.BIG.wins - w0, !!g.BIG.b]; }}""")
    assert won == [1, False], won
    assert not game.errors


def test_flying_car_takes_off_flies_and_lands(game):
    r = ev(game, """() => { const g = __game; g.tp(10, 0, 40, 0, 0); g.sim(30);
      const C = [...g.CARS.values()].find(c => c.spec.kind === 'fly'); g.tp(C.b.position.x + 2, 0, C.b.position.z, 0, 0); g.sim(5); g.enterCar(C); g.sim(20);
      const b = C.b; g.sim(150, ['Space']); const up = b.position.y; g.sim(120, ['KeyW']); const v = b.velocity.length();
      g.sim(400, ['KeyS']); const down = b.position.y; g.exitCar(); return [up, v, down]; }""")
    up, v, down = r
    assert up > 12 and v > 15 and down < 1.5, r
    assert not game.errors


def test_flying_car_has_a_takeoff_button_for_the_mouse(game):
    ev(game, """() => { const g = __game; g.tp(10, 0, 40, 0, 0); g.sim(30);
      const C = [...g.CARS.values()].find(c => c.spec.kind === 'fly'); g.tp(C.b.position.x + 2, 0, C.b.position.z, 0, 0); g.sim(5); g.enterCar(C); g.sim(20); window.__C = C; }""")
    assert game.is_visible("#flyUp") and game.is_visible("#flyDown")
    box = game.locator("#flyUp").bounding_box()
    game.mouse.move(box["x"] + 20, box["y"] + 15)
    game.mouse.down()
    up = ev(game, "() => { __game.sim(150); return __C.b.position.y; }")
    game.mouse.up()
    held = ev(game, "() => { const y = __C.b.position.y; __game.sim(200); return __C.b.position.y < y; }")
    assert up > 12 and held
    ev(game, "() => __game.exitCar()")
    assert not game.is_visible("#flyUp")
    assert not game.errors


def test_portal_there_and_back(game):
    # the home portal (0, 70) throws you far out into the strange zone; the orange one there brings you back
    far = ev(game, """() => { const g = __game; g.tp(0, 0, 64, Math.PI, 0); g.sim(10);
      for (let i = 0; i < 60 && Math.hypot(g.PL.x, g.PL.z) < 300; i++) g.sim(5, ['KeyW']); g.sim(60); return Math.hypot(g.PL.x, g.PL.z); }""")
    assert far > 600, far
    home = ev(game, """() => { const g = __game, E = g.PORT.exits[0]; g.sim(90); g.PL.yaw = Math.atan2(-(E.x - g.PL.x), -(E.z - g.PL.z));
      for (let i = 0; i < 120 && Math.hypot(g.PL.x, g.PL.z) > 300; i++) g.sim(5, ['KeyW']); return Math.hypot(g.PL.x, g.PL.z); }""")
    assert home < 120, home
    # a car drives through as well and keeps going
    car = ev(game, f"""() => {{ ({DRIVE})(30, 40, 0, 40); const b = __game.DRIVE.car.b;
      for (let i = 0; i < 60 && b.position.z < 300; i++) __game.sim(5, ['KeyW']); return [b.position.z, b.velocity.length()]; }}""")
    assert car[0] > 600 and car[1] > 5, car
    assert not game.errors


def test_moon_houses_fall_and_can_be_climbed(game):
    r = ev(game, """() => { const g = __game; g.tp(10, 0, 40, 0, 0); g.sim(20); g.moonEnter(10, 40); g.MV.t = 1e9; g.AL.t = 1e9; g.AL.bossT = 1e9; g.sim(30);
      const n0 = g.MH.list.length; g.MH.t = 0; g.sim(420); const n1 = g.MH.list.length;
      g.MH.t = 1e9; g.MH.falls.length = 0; let top = 0;
      // houses fall at random, one of the ramps may start behind a crater rim: any of them will do
      for (const H of g.MH.list.filter(h => h.type === 'ramp')) { if (top > 4) break; g.MH.list.length = 0; g.MH.list.push(H); const ax = new g.THREE.Vector3(1, 0, 0).applyQuaternion(H.q), up = ax.y > 0 ? 1 : -1;
      const dx = ax.x * up, dz = ax.z * up, l = Math.hypot(dx, dz), x = H.p.x - dx / l * (H.h.x + 3), z = H.p.z - dz / l * (H.h.x + 3);
      g.PL.x = x; g.PL.z = z; g.PL.y = 3000 + g.moonG(x, z, 50); g.PL.ground = true; g.PL.vy = 0; g.PL.yaw = Math.atan2(-dx, -dz);
      for (let i = 0; i < 30; i++) { g.sim(15, ['KeyW']); top = Math.max(top, g.PL.y - 3000); } } return [n0, n1, top, g.MAD.mode]; }""")
    n0, n1, top, mode = r
    assert n0 >= 6 and n1 > n0 and top > 4 and mode == 'moon', r
    assert not game.errors


def test_moon_lunokhod_drives_and_tank_kills_robot(game):
    r = ev(game, """() => { const g = __game; g.tp(10, 0, 40, 0, 0); g.sim(20); g.moonEnter(10, 40); g.AL.t = 1e9; g.AL.bossT = 1e9; g.sim(30);
      // fallen houses land at random: none of them in the way of this run
      g.MH.t = 1e9; g.MH.falls.length = 0; g.MH.list.length = 0;
      const V = g.MV.list.find(v => v.kind === 'rover'), x0 = V.x = -9, z0 = V.z = 7; V.yaw = 0.6; V.v = 0; g.sim(60); g.mvEnter(V); g.sim(150, ['KeyW']);
      const moved = Math.hypot(V.x - x0, V.z - z0); g.mvHop(); g.sim(20); const air = V.y - g.moonG(V.x, V.z, V.y + 1.2);
      g.mvExit(); g.sim(5); const T = g.MV.list.find(v => v.kind === 'tank'); g.mvEnter(T); g.sim(5);
      g.MV.t = 1e9; const R = g.mvSpawnRobot(); let f = 0; while (R.drop && f < 900) { g.sim(10); f += 10; }
      // the robot stands 30 m in front of the tank, so no fallen house is in the line of fire
      g.MH.list.length = 0; R.x = T.x - Math.sin(T.yaw) * 30; R.z = T.z - Math.cos(T.yaw) * 30; R.y = g.moonG(R.x, R.z, 50); R.cd = 99;
      for (let i = 0; i < 8 && !R.dead; i++) { g.PL.yaw = Math.atan2(-(R.x - T.x), -(R.z - T.z)) - T.yaw; g.sim(40); T.cd = 0; g.mvFire(); g.sim(90); }
      return [moved, air, f, !!R.dead, g.MV.kills, g.MV.cur === T, g.MAD.mode]; }""")
    moved, air, f, dead, kills, inTank, mode = r
    assert moved > 15 and air > 0.5 and f < 900 and dead and kills >= 1 and inTank and mode == 'moon', r
    assert not game.errors


def test_moon_aliens_and_mothership(game):
    r = ev(game, """() => { const g = __game; g.tp(10, 0, 40, 0, 0); g.sim(20); g.moonEnter(10, 40); g.MV.t = 1e9; g.AL.t = 1e9; g.AL.bossT = 1e9; g.MH.t = 1e9; g.MAD.moon.beam.position.x = 1e4; g.sim(30);
      for (const F of g.MH.falls) F.t = 1e9; const U = g.alUfo(); let f = 0; while (U.st !== 'out' && f < 1200) { g.sim(10); f += 10; }
      const seen = new Set(); for (let i = 0; i < 60 && seen.size < 3; i++) { g.sim(10); for (const a of g.AL.list) if (a.ground) seen.add(a); }
      const landed = seen.size, A = g.AL.list[0];
      for (const a of g.AL.list) a.cd = 1e9;
      g.alHit(A.x, 3000 + A.y + 1, A.z, 1, 4.5); const shot = !!A.dead;
      const B = g.alBossStart(); let w = 0; while (B.st === 'in' && w < 1500) { g.sim(10); w += 10; }
      // the beam: right under the ship the player goes up and is thrown out
      B.atkT = 1e9; B.atk = { kind: 'beam', t: 0 }; const y0 = g.PL.y; let lift = 0;
      for (let i = 0; i < 90 && B.atk; i++) { g.sim(10); lift = Math.max(lift, g.PL.y - y0); }
      // fireworks at the core bring it down; the crash takes the aliens with it
      for (let i = 0; i < 100 && !g.PL.ground; i++) g.sim(10);
      g.alAdd(g.PL.x + 8, g.PL.z, undefined); B.hp = 12;
      for (let i = 0; i < 10 && !B.dying; i++) { B.frozen = 99; g.rocketFire(new g.THREE.Vector3(B.x, 3000 + B.y - 12, B.z), new g.THREE.Vector3(0, 1, 0), 42, 1); g.sim(90); }
      const dying = B.dying; let k = 0; while (g.AL.boss && k < 3000) { g.sim(20); k += 20; }
      return [f, landed, shot, w, lift, !B.atk, dying, !g.AL.boss, g.AL.wins, g.AL.list.filter(a => !a.dead).length, g.MAD.mode]; }""")
    f, landed, shot, w, lift, spat, dying, gone, wins, alive, mode = r
    assert f < 1200 and landed >= 3 and shot, str(r)
    assert w < 1500 and lift > 5 and spat, str(r)
    assert dying and gone and wins == 1 and alive == 0 and mode == 'moon', str(r)
    assert not game.errors


def test_moon_alien_base(game):
    r = ev(game, """() => { const g = __game; g.tp(10, 0, 40, 0, 0); g.sim(20); g.moonEnter(10, 40); g.MV.t = 1e9; g.AL.t = 1e9; g.AL.bossT = 1e9; g.MH.t = 1e9; g.sim(10);
      for (const F of g.MH.falls) F.t = 1e9; g.AB.spawnT = 1e9; const AB = g.AB, C = g.AB.c, core = AB.parts.find(p => p.kind === 'core');
      // stand 40 m out: the turrets turn and fire, the shield dome is solid
      const a = Math.atan2(C.z, C.x) + 2.2, x = C.x + Math.cos(a) * 40, z = C.z + Math.sin(a) * 40;
      g.tp(x, 3000 + g.moonG(x, z, 400), z, Math.atan2(-(C.x - x), -(C.z - z)), 0); g.AL.bolts.length = 0;
      let fired = 0; for (let i = 0; i < 40 && !fired; i++) { g.sim(10); fired = g.AL.bolts.length; }
      for (const P of AB.parts) P.frozen = 1e9;
      AB.spawnT = 1e9; for (const L of g.AL.list) L.dead = true, L.deadT = 0; g.sim(2); g.AL.bolts.length = 0; g.MV.pk[0] = g.MV.pk[1] = 0;
      const solid = g.moonG(C.x + 4, C.z, 400) - C.top;
      // a firework at the reactor bursts on the shield and does nothing
      const shoot = (tx, ty, tz) => { const o = g.camera.position, d = new g.THREE.Vector3(tx - o.x, ty - o.y, tz - o.z), L = d.length(); d.y += 1.25 * (L / 42) ** 2; d.normalize(); g.rocketFire(o.clone().addScaledVector(d, 1), d, 42, 1); g.sim(90); };
      shoot(C.x, 3000 + C.top + 8, C.z); const coreHp = core.hp;
      // fireworks at a pylon break it; then the other two and the shield goes down
      const P0 = AB.parts.filter(p => p.kind === 'pylon').sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0];
      for (let i = 0; i < 6 && !P0.dead; i++) shoot(P0.x, 3000 + C.top + 6, P0.z);
      const p0 = P0.dead, shieldUp = AB.shieldOn;
      for (const P of AB.parts) if (P.kind === 'pylon') while (!P.dead) g.abDamage(P.x, C.top + 5, P.z, 0.3, 4);
      const down = !AB.shieldOn, open = g.moonG(C.x + 4, C.z, 400) - C.top;
      // the reactor: once it blows up, every alien on the Moon goes with it
      g.alAdd(x + 6, z, undefined);
      for (let i = 0; i < 12 && AB.alive; i++) g.abDamage(C.x, C.top + 6, C.z, 0.3, 5);
      let k = 0; while (AB.wins < 1 && k < 600) { g.sim(10); k += 10; }
      return [fired, solid, coreHp, p0, shieldUp, down, open, AB.wins, g.AL.list.filter(a => !a.dead).length, AB.beam.visible, g.MAD.mode]; }""")
    fired, solid, coreHp, p0, shieldUp, down, open_, wins, alive, beam, mode = r
    assert fired > 0 and solid > 5 and coreHp == 40, str(r)
    assert p0 and shieldUp and down and abs(open_) < 0.01, str(r)
    assert wins == 1 and alive == 0 and not beam and mode == 'moon', str(r)
    assert not game.errors


def test_moon_rocket_home_and_back(game):
    r = ev(game, """() => { const g = __game; g.tp(10, 0, 40, 0, 0); g.sim(20); g.moonEnter(10, 40); g.MV.t = 1e9; g.AL.t = 1e9; g.AL.bossT = 1e9; g.MH.t = 1e9; g.sim(10);
      g.MH.falls.length = 0; g.MH.list.length = 0; const P = g.RK.pad, x = P.x - 4.5, z = P.z;
      // the rocket on its pad is solid; next to it the hatch offers a seat
      const solid = g.moonG(P.x + 1, P.z, 400) - P.top;
      g.tp(x, 3000 + g.moonG(x, z, 400), z, 0, 0); g.sim(4); const near = !!g.rkNear();
      g.rkBoard(); g.sim(390); const st = g.RK.fly.st, alt = g.RK.fly.p.y - 3000 - P.top, boosters = g.RK.fly.M.boosters.length;
      let k = 0; while (g.RK.fly && k < 6000) { g.sim(10); k += 10; } g.sim(10);
      const home = [g.MAD.mode, !!g.RK.city, g.PL.y, !!g.rkNear()];
      // the landed rocket flies back to the Moon, where a new one stands on the pad
      g.rkBoard(); let m = 0; while (g.MAD.mode !== 'moon' && m < 1500) { g.sim(10); m += 10; }
      return [solid, near, st, alt, boosters, k, home, g.MAD.mode, !!g.RK.city, !!g.RK.moon, g.PL.y > 2900]; }""")
    solid, near, st, alt, boosters, k, home, mode, city, moon, up = r
    assert solid > 20 and near, str(r)
    assert st == 'up' and alt > 20 and boosters == 4, str(r)
    assert k < 6000 and home[0] is None and home[1] and home[2] < 30 and home[3], str(r)
    assert mode == 'moon' and not city and moon and up, str(r)
    assert not game.errors


def test_physics_checks_only_moving_bodies(game):
    ev(game, "() => { __game.tp(10, 0, 40, 0, 0); __game.sim(60); }")
    # the active-body broadphase keeps its list of moving bodies (class names are minified)
    assert ev(game, "() => Array.isArray(__game.PHYS.world.broadphase.act)")
    ms = ev(game, "() => { const t = performance.now(); for (let i = 0; i < 300; i++) __game.PHYS.world.step(1 / 60, 1 / 60, 1); return (performance.now() - t) / 300; }")
    assert ms < 1.5, ms


WALK = """const go = (x, z, n) => { for (let i = 0; i < n; i++) { const w = g.secToWorld(x, 0, z), dx = w.x - g.PL.x, dz = w.z - g.PL.z;
  if (Math.hypot(dx, dz) < 0.15) return; g.PL.yaw = Math.atan2(-dx, -dz); g.sim(1, ['KeyW']); } };"""


@pytest.mark.parametrize("low", [False, True])
def test_stairs_lead_to_the_roof_and_back(game, low):
    r = ev(game, """(low) => { const g = __game; """ + WALK + """
      let s = g.ACT.sec;
      if (low) for (const B of g.blocks.values()) for (const c of B.sections) if (c.floors < 9) s = c;
      g.activate(s, s.floors, 1); const p = g.secToWorld(-0.8, g.floorY(s.floors), 0); g.tp(p.x, p.y, p.z, 0, 0); g.sim(5);
      go(0.8, 0.6, 200); go(0.8, 4.4, 300); go(-0.8, 4.4, 200); go(-0.8, 0.5, 300);
      const attic = g.LOC.lp.y - g.floorY(s.floors + 1);
      go(4, 0.5, 200); const shut = g.LOC.lp.x;
      g.ATTIC.door.it.act(); g.sim(80); go(5, 0.5, 400);
      const out = [g.LOC.lp.x, g.LOC.onRoof, g.PL.y - s.roofY];
      go(1, 0.5, 400); return { floors: s.floors, attic, shut, out, back: [g.LOC.lp.x, g.LOC.inStair] }; }""".replace("(low) =>", "() =>").replace("if (low)", "if (true)" if low else "if (false)"))
    assert (r["floors"] < 9) == low
    assert abs(r["attic"]) < 0.05
    assert r["shut"] < 1.5, "a closed door holds"
    assert r["out"][0] > 4 and r["out"][1] and abs(r["out"][2]) < 0.05
    assert r["back"][0] < 1.4 and r["back"][1]
    assert not game.errors


def test_nothing_flies_through_walls(game):
    r = ev(game, """() => { const g = __game; g.tp(56, 0, 40, 0, 0); g.sim(60); const o = g.camera.position.clone(), out = [];
      for (let a = 0; a < 12; a++) { const d = new g.THREE.Vector3(Math.sin(a * 0.52), 0.1, Math.cos(a * 0.52)).normalize();
        const h = g.segHit(o.x, o.y, o.z, o.x + d.x * 90, o.y + d.y * 90, o.z + d.z * 90, 0.06), want = h ? h.t * 90 : 1e9;
        const R = g.rocketFire(o.clone(), d, 42, 1); let n = 0; while (g.WPN.rockets.includes(R) && n++ < 260) g.sim(1);
        out.push([want, R.p.distanceTo(o)]); }
      const wall = g.segHit(o.x, o.y, o.z, o.x, o.y, o.z - 60, 0.05).t * 60; let far = 0;
      for (let k = 0; k < 4; k++) { g.throwSnowball(); for (let i = 0; i < 60; i++) { g.sim(1); for (const p of g.PHYS.props.values()) if (p.spec.thrown) far = Math.max(far, o.z - p.b.position.z); } }
      return { out, wall, far }; }""")
    for want, got in r["out"]:
        assert got < want + 0.5
    assert 0 < r["far"] < r["wall"] + 0.2
    assert not game.errors


def test_blast_does_not_reach_through_the_roof(game):
    r = ev(game, """() => { const g = __game; const p = g.secToWorld(-0.8, g.floorY(9), 0); g.activate(g.ACT.sec, 9, 1); g.tp(p.x, p.y, p.z, 0, 0); g.sim(10);
      const y = g.PL.y, q = g.secToWorld(5, 0, 3); g.explode(q.x, g.ACT.sec.roofY + 0.2, q.z, 1); g.sim(3); return [y, g.PL.y, g.PL.vy]; }""")
    assert abs(r[0] - r[1]) < 0.05 and abs(r[2]) < 0.5


def test_quests_run_pay_and_are_saved(game):
    r = ev(game, """() => { const g = __game; g.questStart('salute', true); g.tp(56, 27.2, 33, 2.4, 0.9); g.sim(20);
      while (g.WPN.list[g.WPN.i] !== 'rocket') g.wpnSwitch();
      for (let i = 0; i < 3; i++) { g.wpnPress(); g.sim(130); }
      const a = g.QST.done.has('salute');
      g.questStart('parcel', true); g.sim(2); const D = g.QST.d; g.tp(D.p0.x, 0, D.p0.z, 0, 0); g.sim(5); const got = g.QST.st;
      const s = g.ACT.sec.B.sections[D.to.i]; g.activate(s, D.k, D.s); const w = g.secToWorld(D.s * 1.15, g.floorY(D.k), 0.55); g.tp(w.x, w.y, w.z, 0, 0); g.sim(5);
      return { a, got, b: g.QST.done.has('parcel'), stars: g.QST.stars, save: JSON.parse(localStorage.getItem('brezh.quest.v1')) }; }""")
    assert r["a"] and r["got"] == 1 and r["b"]
    assert r["stars"] >= 3 and "parcel" in r["save"]["done"]
    assert not game.errors


def test_race_through_all_rings(game):
    ev(game, "() => { __game.tp(56, 0, 47, 0, 0); __game.sim(30); }")
    ev(game, "() => (" + DRIVE + ")(50, 45, 0, 10)")
    r = ev(game, """() => { const g = __game; g.questStart('race', true); g.sim(2); const seen = [];
      for (const [x, z] of g.QST.d.pts) { const b = g.DRIVE.car.b; b.position.set(x, 1, z); b.velocity.set(0, 0, 0); g.sim(2); seen.push(g.QST.st); }
      return { seen, done: g.QST.done.has('race') }; }""")
    assert r["done"], r["seen"]
    assert not game.errors


CASTLE = """const g = __game; g.tp(253, 0, -125, 0, 0); g.sim(5); const C = g.blocks.get('2,-1').castle;
  const go = (lx, lz, n = 900) => { for (let i = 0; i < n; i++) { const [X, Z] = C.toL(lx, lz), dx = X - g.PL.x, dz = Z - g.PL.z; if (Math.hypot(dx, dz) < 0.2) break; g.PL.yaw = Math.atan2(-dx, -dz); g.sim(1, ['KeyW']); }
    const [a, b] = C.inv(g.PL.x, g.PL.z); return Math.hypot(a - lx, b - lz) < 0.8 ? g.PL.y : -1; };
  const at = (x, y, z) => { const [X, Z] = C.toL(x, z); g.tp(X, y, Z, 0, 0); g.sim(5); };
  const calm = () => g.MON.list.forEach(m => { m.atkT = 1e9; m.T = { ...m.T, sp: 0 }; });"""


def test_castle_rises_and_its_gate_holds(game):
    r = ev(game, "() => { " + CASTLE + """ const low = [C.up, C.g.position.y]; g.sim(560); at(0, 0, 45);
      const shut = go(0, 20, 500); g.castleGate(C, true); g.sim(200); at(0, 0, 45); const open = go(0, 20, 900);
      return { low, up: C.up, y: C.g.position.y, shut, open, guards: g.MON.list.filter(m => m.kind === 'knight').length }; }""")
    assert r["low"][0] is False and r["low"][1] < -30
    assert r["up"] and r["y"] == 0
    assert r["shut"] == -1 and r["open"] == 0 and r["guards"] == 4
    assert not game.errors


def test_castle_can_be_walked_from_the_maze_to_the_spire(game):
    r = ev(game, "() => { " + CASTLE + """ g.castleSolid(C); const { at: cell, far, open, nx } = C.maze, E = (a, b) => a < b ? a + '_' + b : b + '_' + a;
      const prev = { 0: -1 }, q = [0]; while (q.length) { const c = q.shift(); for (const k of [c - 1, c + 1, c - nx, c + nx]) if (!(k in prev) && open.has(E(c, k))) { prev[k] = c; q.push(k); } }
      const path = []; for (let c = far; c >= 0; c = prev[c]) path.unshift(c); at(6, 0, -0.2); calm(); for (const c of path) go(...cell(c), 300);
      const maze = C.mem.got.includes(0);
      at(-32.5, 8.05, 0); const ring = [[-32.5, -32.5], [32.5, -32.5], [32.5, 32.5], [12, 32.5], [9.5, 29.8], [-9.5, 29.8], [-12, 32.5], [-32.5, 32.5]].map(p => go(...p, 1500));
      at(0, 0, -5); C.door.it.act(); g.sim(90); go(0, -12); calm(); const hall = go(-7.5, -10.4); go(-9.6, -10.4); go(-9.6, -23.7); const two = go(-7, -23.4);
      at(1.6, 7, -17.2); C.secret.it.act(); g.sim(150); go(5, -17.2); go(7, -19.2); const secret = C.mem.got.includes(1);
      at(2.55, 7, -10.4); const roof = go(-8, -10.4); at(-4.2, 12, -15.7); go(4.05, -15.7); go(4.05, -23.9); go(-4.05, -23.9); const top = go(-4.05, -15.7); go(-1, -16); go(0, -18.9);
      at(0, 0.6, -20); g.sim(240); g.castleTreasure(C); g.sim(30);
      return { maze, ring, hall, two, secret, roof, top, got: C.mem.got.length, won: C.mem.won, saved: localStorage.getItem('brezh.castle.v1') }; }""")
    assert r["maze"] and r["secret"] and r["got"] == 3
    assert all(7.9 < y < 8.1 for y in r["ring"]), r["ring"]
    assert (r["hall"], r["two"], r["roof"], r["top"]) == (0.6, 7, 12, 22)
    assert r["won"] and "2,-1" in r["saved"]
    assert not game.errors


def test_catapult_lands_on_the_keep(game):
    r = ev(game, "() => { " + CASTLE + """ g.castleSolid(C); at(-14, 0, 18); C.cat.t = 9; g.castleFling(C); g.sim(260); return [g.PL.y, g.PL.ground]; }""")
    assert r == [12, True]


DRAGON = CASTLE + """ g.castleSolid(C); at(0, 0.6, -20.3); C.crystals.length = 0; C.mem.got = [0, 1, 2]; C.throne.target = 1; C.chest.visible = true; g.sim(200);
  const face = (p) => { const D = g.DRG.d; g.PL.yaw = Math.atan2(-(D.x - g.PL.x), -(D.z - g.PL.z)); g.PL.pitch = p; };"""


def test_dragon_comes_after_the_salute_and_falls_to_the_sword(game):
    """A bot plays the whole fight: sends the fireballs back, comes close when the head is low, jumps over the tail."""
    r = ev(game, "() => { " + DRAGON + """ const none = !g.WPN.list.includes('sword'); g.castleTreasure(C); g.sim(600);
      const D = g.DRG.d, came = !!D, sword = g.WPN.list[g.WPN.i]; at(-8, 0, 18); const seen = new Set(); let f = 0, me = 5;
      while (g.DRG.d === D && D.st !== 'die' && f < 60 * 200) {
        seen.add(D.st); D.me = Math.max(D.me, 2); const d = Math.hypot(D.x - g.PL.x, D.z - g.PL.z), up = D.y > 3; face(up ? Math.atan2(D.y + 3 - g.PL.eye, d) : d < 5 ? 0.05 : -0.1);
        const ball = D.balls.find(b => !b.back && b.p.distanceTo(g.camera.position) < 6), k = []; if (ball) { const p = ball.p, o = g.camera.position; g.PL.yaw = Math.atan2(-(p.x - o.x), -(p.z - o.z)); g.PL.pitch = Math.atan2(p.y - o.y, Math.hypot(p.x - o.x, p.z - o.z)); }
        const open = ['stuck', 'stun', 'stuckb', 'idle', 'inhale'].includes(D.st); if (open && d > 5.5) k.push('KeyW'); if (D.st === 'wind') k.push('KeyD'); if (D.st === 'tail' && D.t > 0.62 && g.PL.ground) g.jump();
        if (ball || open) g.wpnPress(); g.wpnRelease(); g.sim(1, k); f++; }
      const dead = D.st === 'die', wins = g.DRG.wins; g.sim(400);
      return { none, came, sword, seen: [...seen], f, dead, wins, gone: !g.DRG.d, saved: localStorage.getItem('brezh.dragon.v1'), quest: g.QST.done.has('dragon') }; }""")
    assert r["none"] and r["came"] and r["sword"] == "sword"
    assert {"fly", "fall", "stun", "idle", "bite", "breath", "tail"} <= set(r["seen"]), r["seen"]
    assert r["dead"] and r["wins"] == 1 and r["saved"] == "1" and r["gone"] and r["quest"], str(r)
    assert 60 * 15 < r["f"] < 60 * 180, r["f"] / 60
    assert not game.errors


def test_dragon_wins_against_someone_who_stands_still_and_can_be_called_again(game):
    r = ev(game, "() => { " + DRAGON + """ g.swordGive(); g.drgStart(C); at(-8, 0, 18); let f = 0, landed = false; const D = g.DRG.d; while (g.DRG.d && f < 60 * 120) { g.sim(20); f += 20; landed = landed || D.st === 'land'; }
      const hp = D.hp, me = D.me; at(0, 0.6, -20.3); C.showT = 0; g.castleTreasure(C); g.sim(600); const again = !!g.DRG.d;
      const R = g.DRG.d; g.sim(300); at(-8, 0, 18); g.drgLand(false); g.sim(110); const w = g.weaponHit(R.x, 2.5, R.z, 5, 9); return { hp, me, landed, again, untouched: R.hp === 1, st: R.st }; }""")
    assert r["hp"] == 1 and r["me"] == 0 and r["landed"] and r["again"] and r["untouched"], str(r)
    assert not game.errors


def test_shots_leave_the_barrel_and_both_mouse_buttons_fire(game):
    """Every shot starts at the muzzle, right of and below the cross, and still lands where the cross points."""
    r = ev(game, """() => { const g = __game; g.tp(-3, 0, 60, 0, 0.05); g.sim(30); const out = [];
      for (const [n, alt] of [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1], [3, 0], [3, 1]]) {
        g.WPN.i = n; g.WPN.cd = g.WPN.altT = g.WPN.gunT = 0; g.PL.pitch = 0; g.sim(2); const near = n === 3 && alt ? 5 : 9;
        const M = g.monSpawn('snowman', g.PL.x, g.PL.z - near); M.frozen = 9; g.PL.pitch = Math.atan2(M.y + 1.4 - g.PL.eye, near); g.sim(1);
        const m = g.wpnMuzzle(), v = m.p.clone().project(g.camera), h = M.hp;
        if (alt) { g.wpnAlt(); g.sim(n ? 40 : 70); g.wpnAltUp(); g.sim(50); } else { g.wpnPress(); g.sim(15); g.wpnRelease(); g.sim(50); }
        out.push([n, alt, v.x > 0.1 && v.y < -0.1, g.MON.list.includes(M) ? h - M.hp : h]); if (g.MON.list.includes(M)) { M.frozen = 0; g.monClear(); } }
      return out; }""")
    assert all(side and dmg > 0 for _, _, side, dmg in r), r
    # headless Chrome does not capture the pointer, so the capture is faked; the clicks are real
    ev(game, """() => { const c = document.querySelector('canvas'); Object.defineProperty(document, 'pointerLockElement', { get: () => c, configurable: true });
      document.dispatchEvent(new Event('pointerlockchange')); }""")
    game.mouse.move(480, 300)
    ev(game, "() => { __game.WPN.i = 1; __game.WPN.altT = 0; }")
    game.mouse.down(button="left")
    held = ev(game, "() => __game.WPN.held")
    game.mouse.down(button="right")
    alt = ev(game, "() => __game.WPN.altT > 0")
    game.mouse.up(button="right")
    game.mouse.up(button="left")
    assert held and alt and not ev(game, "() => __game.WPN.held")
    assert not game.errors


SQUARE = """const g = __game; g.BIG.t = g.MON.t = 1e9; g.tp(153, 0, 215, 0, 0); g.sim(10); const S = g.blocks.get('1,2').square, M = g.squareMem('1,2');
      const at = (x, z) => { const [X, Z] = S.toL(x, z); g.tp(X, 0, Z, Math.atan2(X - S.x, Z - S.z), 0); }; """


def test_new_year_square_from_the_sleigh_to_the_salute(game):
    """The sleigh flies, five sacks are collected in the air, a bot beats the Queen, the tree lights up."""
    r = ev(game, "() => { " + SQUARE + """ at(8, 30); g.sim(30); const quest = g.QST.id, car = [...g.CARS.values()].find(c => c.spec.kind === 'sleigh');
      g.enterCar(car); g.sim(200, ['Space', 'KeyW']); const alt = car.b.position.y, goal = g.squareGoal();
      for (const K of M.gifts) { car.b.position.set(...K.at); car.b.velocity.set(0, 0, 0); g.sim(3); } const got = M.got, early = !!g.SQ.q;
      car.b.position.set(S.x + 3, 1.5, S.z - 38); car.b.velocity.set(0, 0, 0); g.sim(30); g.exitCar(); at(0, 27); g.sim(30); const D = g.SQ.q, came = !!D;
      const seen = new Set(); let f = 0, lost = 0, hp = 5; g.WPN.i = 1;
      while (g.SQ.q === D && D.st !== 'melt' && f < 60 * 240) {
        seen.add(D.st); if (D.me < hp) lost += hp - D.me; hp = D.me = Math.max(D.me, 2); const O = D.mirrors[0] || D, y = D.mirrors[0] ? 2.4 : D.y + 1.8, o = g.camera.position, d = Math.hypot(O.x - o.x, O.z - o.z);
        g.PL.yaw = Math.atan2(-(O.x - o.x), -(O.z - o.z)); g.PL.pitch = Math.atan2(y - o.y, d) + d * 0.0028; g.wpnPress();
        const R = D.rings.find(k => { const e = Math.hypot(g.PL.x - k.x, g.PL.z - k.z) - k.r; return e > 0 && e < 3.2; }); if (R && g.PL.ground) g.jump();
        g.sim(1, [D.spikes.length || D.shards.length ? 'KeyD' : d > 12 ? 'KeyW' : 'KeyA', 'ShiftLeft']); f++; if (Math.hypot(g.PL.x - S.x, g.PL.z - S.z) > 34) at(0, 26); }
      g.wpnRelease(); const melted = D.st === 'melt'; g.sim(400); const show = S.show > 0; g.sim(60 * 36);
      return { quest, alt, goal: goal && goal.y, got, early, came, seen: [...seen], f, lost, melted, show, lit: M.lit, wins: g.SQ.wins, saved: localStorage.getItem('brezh.newyear.v1'), done: g.QST.done.has('newyear'), over: S.show, q: !!g.SQ.q }; }""")
    assert r["quest"] == "newyear" and r["alt"] > 15 and r["goal"] > 25 and r["got"] == 5 and not r["early"] and r["came"], r
    assert {"come", "idle", "cast", "spikes", "wave", "snowmen", "shield", "fall", "stun"} <= set(r["seen"]), r["seen"]
    assert r["melted"] and r["show"] and r["lit"] == 1 and r["wins"] == 1 and r["saved"] == "1" and r["done"] and r["over"] == 0 and not r["q"], r
    print("fight", r["f"] / 60, "s, hearts lost", r["lost"])
    assert 60 * 15 < r["f"] < 60 * 200, r["f"] / 60
    assert not game.errors


def test_snow_queen_beats_someone_who_stands_still_and_comes_back(game):
    r = ev(game, "() => { " + SQUARE + """ for (const K of M.gifts) K.on = false; M.got = 5; at(0, 27); g.sim(30); const D = g.SQ.q; let f = 0;
      while (g.SQ.q === D && D.me > 0 && f < 60 * 120) { g.sim(1); f++; } const me = D.me; g.sim(400); const gone = !g.SQ.q, lit = M.lit; at(0, 27); g.sim(60 * 9); const again = !!g.SQ.q;
      g.disposeBlock(S.B); return { f, me, gone, lit, again, clean: !g.SQ.q, won: M.won }; }""")
    assert r["me"] == 0 and r["gone"] and r["lit"] == 0 and r["again"] and r["clean"] and not r["won"], r
    assert not game.errors


GIANT = """const g = __game, G = g.GNT; g.BIG.t = g.MON.t = 1e9; const N = g.giantNear(0, 0); g.tp(N.x + 3, 0, N.z + 32, 0, 0); g.sim(70);
      const face = (x, z) => { g.PL.yaw = Math.atan2(-(x - g.PL.x), -(z - g.PL.z)); };
      const go = (x, z, max = 900) => { for (let i = 0; i < max; i++) { const X = G.x + x, Z = G.z + z; if (Math.hypot(X - g.PL.x, Z - g.PL.z) < 0.5) return true; face(X, Z); g.sim(1, G.st === 'warn' || G.st === 'shake' ? [] : ['KeyW', 'ShiftLeft']); } return false; }; """


def test_walking_house_is_climbed_and_ridden(game):
    """A bot shoots two knees with snowballs, runs up the ramp and the stairs of a moving house, shuts the boilers, rides it."""
    r = ev(game, "() => { " + GIANT + """ const woke = G.st; g.sim(360); const up = [G.st, G.y]; let shots = 0, lost = 0;
      while (G.st === 'walk' && shots < 60 * 40) { if (G.me < 5) { lost++; G.me = 5; } const o = g.camera.position, L = G.legs.filter(l => l.hp > 0).sort((a, b) => a.k.distanceTo(o) - b.k.distanceTo(o))[0], d = Math.hypot(L.k.x - o.x, L.k.z - o.z);
        face(L.k.x, L.k.z); g.PL.pitch = Math.atan2(L.k.y - o.y, d) + d * 0.006; g.wpnPress(); g.sim(1, d > 14 ? ['KeyW'] : ['KeyD', 'ShiftLeft']); shots++; }
      g.wpnRelease(); const knelt = G.st; g.sim(100); g.PL.x = G.x; g.PL.z = G.z + 16; g.PL.y = 0; g.PL.pitch = 0; const ramp = go(0, 6.6), feet = g.giantFeet(); g.sim(240); const rides = [G.st, g.PL.y - G.y];
      const use = () => { const it = g.giantItem(); if (it) it.act(); return !!it; };
      const path = [go(-14, 6.6), go(-13.45, 0.6), use(), go(-13.4, -3), go(-14.2, -6.7), go(-11.8, -6.7), go(6, -6.7), go(11, -6.3)]; face(G.x + 12.6, G.z - 7); path.push(use(), go(12.6, -5.9), go(14.1, -6), go(14.1, 4.8), go(12.4, 4.8), go(8, 4), go(3.8, 1)); face(G.x + 2, G.z + 0.6); const roof = g.PL.y - G.y; path.push(use());
      const won = [G.wins, localStorage.getItem('brezh.giant.v1'), G.off.length]; g.sim(420); const friend = G.st; path.push(go(9, 3.8)); face(G.x + 9, G.z + 2); path.push(use()); const x0 = G.x, z0 = G.z; let over = 0; g.PL.yaw = 0; for (let i = 0; i < 60 * 20; i++) { g.sim(1, ['KeyW']); over = Math.max(over, G.y); }
      const ride = [G.ride, Math.hypot(G.x - x0, G.z - z0)]; for (let i = 0; i < 60 * 14; i++) { g.sim(1, ['KeyW', 'ShiftLeft']); over = Math.max(over, G.y - 0); } g.jump(); g.sim(60); g.useHover(); g.sim(20);
      return { woke, up, shots, lost, knelt, ramp, feet, rides, path, roof, won, friend, ride, over, off: G.ride, top: g.PL.y - G.y - 11, done: g.QST.done.has('giant') }; }""")
    print(r)
    assert r["woke"] in ("wake", "rise") and r["up"][0] == "walk" and r["up"][1] > 8 and r["knelt"] == "kneel" and r["shots"] < 60 * 60, r
    assert r["ramp"] and abs(r["feet"] - 1.35) < 0.1 and r["rides"][0] != "kneel" and abs(r["rides"][1] - 0.3) < 0.1 and all(r["path"]) and abs(r["roof"] - 11) < 0.1, r
    assert r["won"][:2] == [1, "1"] and r["friend"] == "friend" and r["ride"][0] and r["ride"][1] > 60 and r["over"] > 15 and not r["off"] and abs(r["top"]) < 0.3 and r["done"], r
    assert not game.errors


def test_walking_house_shakes_off_stamps_and_falls_asleep(game):
    r = ev(game, "() => { " + GIANT + """ g.sim(360); g.giantDo('kneel', 1); g.sim(1); G.t = 99; const put = (x, y, z) => { g.PL.x = G.x + x; g.PL.z = G.z + z; g.PL.y = G.y + y; g.PL.vy = 0; g.PL.eye = g.PL.y + 1.6; };
      g.sim(200); put(6, 0.3, 6.6); G.shakeT = 99; g.sim(20); g.giantDo('shake', 1.5); g.sim(80); const stood = g.giantFeet() !== null; g.sim(60); put(6, 0.3, 6.6); g.sim(5); g.giantDo('shake', 1.5); g.sim(120, ['KeyA']); const tossed = g.giantFeet() === null;
      // over the parapet in front: down to the deck, never into the walls
      G.shakeT = 99; put(3, 11, 4.6); g.sim(10); g.PL.yaw = Math.PI; g.jump(); g.sim(120, ['KeyW']); const inside = Math.abs(g.PL.x - G.x) < 12.9 && Math.abs(g.PL.z - G.z) < 5.4 && g.PL.y - G.y < 10.9;
      let f = 0; g.tp(G.x, 0, G.z + 20, 0, 0); while (G.st !== 'sit' && f < 60 * 150) { g.sim(1); f++; } const me = G.me; g.sim(300); const st = G.st;
      g.tp(10, 0, 40, 0, 0); g.sim(200); return { stood, tossed, inside, f, me, st, cols: G.vis, y: G.y }; }""")
    print(r)
    assert r["stood"] and r["tossed"] and not r["inside"] and r["me"] == 0 and r["st"] == "sleep" and r["y"] == 0, r
    assert not game.errors


PIRATES = """const g = __game, P = g.PIR; g.BIG.t = g.MON.t = 1e9; g.tp(60, 0, 46, 0, 0); g.sim(110); g.tp(P.x - 30, 0, P.z + 30, 0, 0); g.sim(20);
      const face = (x, y, z) => { const o = g.camera.position; g.PL.yaw = Math.atan2(-(x - o.x), -(z - o.z)); g.PL.pitch = Math.atan2(y - o.y, Math.hypot(x - o.x, z - o.z)); };
      const deck = (x, y, z) => { const [X, Z] = g.pirW(x, z); g.PL.x = X; g.PL.z = Z; g.PL.y = P.y + y; g.PL.vy = 0; g.PL.eye = g.PL.y + 1.6; };
      const board = () => { let i = 0; for (; i < 60 * 40 && !(P.foot && P.foot.on); i++) g.sim(1); const Q = P.foot; g.tp(Q.x + 1.3, Q.y, Q.z + 0.8, 0, 0); g.sim(4); const it = g.pirItem(); if (it) it.act(); for (i = 0; i < 900 && P.climb; i++) g.sim(1); return !!it; }; """


def test_pirate_ship_is_shot_down_boarded_and_sailed(game):
    """A bot hits the ship with the snow gun, climbs the ladder, beats the crew and the captain with the sword, takes the wheel."""
    r = ev(game, "() => { " + PIRATES + """ const st0 = P.st; g.WPN.i = 1; let f = 0; while (P.st === 'attack' && f < 60 * 60) { P.me = 5; face(P.x, P.y + 2 + 0.006 * Math.hypot(P.x - g.PL.x, P.z - g.PL.z) ** 2, P.z); g.wpnPress(); g.sim(1); f++; }
      g.wpnRelease(); const hits = P.hits, up = board(), first = [P.st, g.PL.y - P.y, g.WPN.list.includes('sword')]; let crew = 0, duel = 0, lost = 0; const seen = new Set();
      while (P.st === 'sail' && crew < 60 * 120) { if (P.me < 5) { lost++; P.me = 5; } const a = g.pirL(g.PL.x, g.PL.z), M = P.crew.filter(m => m.hp > 0).sort((p, q) => Math.hypot(p.x - a[0], p.z - a[1]) - Math.hypot(q.x - a[0], q.z - a[1]))[0]; if (M) { const [x, z] = g.pirW(M.x, M.z); face(x, P.y + M.y + 1.2, z); g.wpnPress(); } g.sim(1, M && Math.hypot(M.x - a[0], M.z - a[1]) > 2 ? ['KeyW'] : []); crew++; }
      const st1 = P.st; while (P.st === 'duel' && duel < 60 * 150) { const D = P.cap; if (P.me < 5) { lost++; P.me = 5; } seen.add(D.st); const [x, z] = g.pirW(D.x, D.z), d = Math.hypot(x - g.PL.x, z - g.PL.z); face(x, P.y + D.y + 1.4, z); if (D.st !== 'wind' || D.t > D.T * 0.3) g.wpnPress(); else g.wpnRelease(); if (P.wave && !P.wave.hit) { const a = g.pirL(g.PL.x, g.PL.z), e = Math.hypot(a[0] - P.wave.x, a[1] - P.wave.z) - P.wave.r; if (e > 0 && e < 1.6) g.jump(); } g.sim(1, d > 2.1 && D.st !== 'over' ? ['KeyW'] : []); duel++; }
      g.wpnRelease(); const won = [P.st, P.wins, localStorage.getItem('brezh.pirates.v1')]; g.sim(60 * 16); deck(-8.9, 2.5, 0.6); g.sim(5); const helm = g.pirItem(); if (helm) helm.act(); const x0 = P.x, z0 = P.z, y0 = P.y; g.sim(60 * 12, ['KeyW', 'Space', 'KeyA']); const trip = [P.ride, Math.hypot(P.x - x0, P.z - z0), P.y - y0]; g.wpnPress(); const balls = P.balls.length;
      g.sim(60 * 8, ['KeyS']); g.useHover(); g.sim(30); const feet = g.pirFeet() - P.y; for (let i = 0; i < 1500 && !(P.foot && P.foot.on); i++) g.sim(1); deck(0.9, 0, 3.4); g.sim(5); const down = g.pirItem(); if (down) down.act(); for (let i = 0; i < 900 && P.climb; i++) g.sim(1); g.sim(20);
      return { st0, f, hits, up, first, crew: crew / 60, st1, duel: duel / 60, lost, seen: [...seen], won, helm: !!helm, trip, balls, feet, down: !!down, y: g.PL.y - (P.foot ? P.foot.y : 0), aboard: g.pirFeet() !== null, done: g.QST.done.has('pirates') }; }""")
    print(r)
    assert r["st0"] == "attack" and r["hits"] >= 6 and r["f"] < 60 * 40 and r["up"] and r["first"][0] == "sail" and abs(r["first"][1]) < 0.2 and r["first"][2], r
    assert r["st1"] == "duel" and {"wind", "stun", "idle"} <= set(r["seen"]) and r["won"] == ["mine", 1, "1"] and r["done"], r
    assert r["helm"] and r["trip"][0] and r["trip"][1] > 20 and r["trip"][2] > 30 and r["balls"] == 6 and abs(r["feet"] - 2.5) < 0.1 and r["down"] and abs(r["y"]) < 1 and not r["aboard"], r
    assert not game.errors


def test_pirate_ship_holds_you_on_deck_while_it_turns(game):
    r = ev(game, "() => { " + PIRATES + """ g.pirAnchor(); board(); P.crew.forEach(m => { m.wait = 1e9; }); let out = 0; const lp = [];
      // run at the rails and stairs in all directions while it sails and turns
      for (const [x, y, z] of [[-1, 0, 0], [5, 0, 2], [-9, 2.5, 1.5], [10, 1.5, 1.5]]) for (let a = 0; a < 6; a++) { deck(x, y, z); g.PL.yaw = a * 1.05 + 0.2; g.sim(90, ['KeyW', 'ShiftLeft']); const l = g.pirL(g.PL.x, g.PL.z); if (g.pirFeet() === null) { out++; lp.push([x, a, ...l, g.PL.y - P.y]); } }
      deck(-1, 0, 0); const a0 = g.pirL(g.PL.x, g.PL.z), w0 = [g.PL.x, g.PL.z]; g.sim(300); const a1 = g.pirL(g.PL.x, g.PL.z), moved = Math.hypot(g.PL.x - w0[0], g.PL.z - w0[1]);
      // overboard: the ship comes back; standing still you lose, and it flies away
      deck(0.9, 0, 6); g.sim(60 * 9); const back = P.st, crew = P.crew.length; const up = board(); const again = P.st; P.crew.forEach(m => { m.wait = 0; }); let f = 0; while (P.st === 'sail' && f < 60 * 90) { g.sim(1); f++; }
      return { out, lp, slip: Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), moved, back, crew, up, again, f: f / 60, end: P.st, left: P.crew.length, y: g.PL.y }; }""")
    print(r)
    assert r["out"] <= 1 and r["slip"] < 0.05 and r["moved"] > 10, r
    assert r["back"] == "anchor" and r["crew"] == 5 and r["up"] and r["again"] == "sail" and r["end"] == "far" and r["left"] == 0 and r["y"] < 1, r
    assert not game.errors


METRO = """const g = __game, M = g.MTR; g.BIG.t = g.MON.t = 1e9; const N = g.metNear(50, 50); g.tp(N.x, 0, N.z - 14, 0, 0); g.sim(80);
      const at = (x, z) => { const o = g.camera.position; g.PL.yaw = Math.atan2(-(x - o.x), -(z - o.z)); }, L = () => [g.PL.x - M.F.x, g.PL.y - M.F.y, g.PL.z - M.F.z];
      const aim = (x, y, z) => { const o = g.camera.position; at(x, z); g.PL.pitch = Math.atan2(y - o.y, Math.hypot(x - o.x, z - o.z)); };
      const go = (x, z, sec = 30, r = 0.7) => { let i = 0; for (; i < sec * 60; i++) { const l = L(); if (Math.hypot(x - l[0], z - l[2]) < r) return true; at(M.F.x + x, M.F.z + z); g.sim(1, ['KeyW']); } return false; };
      const fight = (sec = 30) => { let i = 0; g.WPN.i = 1; for (; i < sec * 60; i++) { const Q = M.list.filter(m => m.st !== 'dead').sort((a, b) => Math.hypot(a.F.x + a.x - g.PL.x, a.F.z + a.z - g.PL.z) - Math.hypot(b.F.x + b.x - g.PL.x, b.F.z + b.z - g.PL.z))[0]; if (!Q) break; aim(Q.F.x + Q.x, Q.F.y + Q.y + 0.7, Q.F.z + Q.z); g.wpnPress(); g.sim(1); } g.wpnRelease(); return i / 60; };
      const down = () => { g.tp(M.at.x + 0.4, 0, M.at.z + 6, 0, 0); g.sim(260); g.tp(M.at.x, 0, M.at.z + 1.4, 0, 0); g.sim(4); const it = g.metItem(); if (it) it.act(); g.sim(4); return !!it; }; """


def test_secret_metro_breakers_train_and_mole(game):
    """A bot goes down on foot, switches the power on, rides the train, lures the mole into the columns and beats it."""
    r = ev(game, "() => { " + METRO + """ const inn = [M.up, down(), M.up, g.PL.y]; const path = [go(-54, 2), go(-52.6, 2), go(-27, 2), Math.abs(L()[1]) < 0.1]; const moles = []; let lost = 0; const heal = () => { if (M.me < 5) { lost += 5 - M.me; M.me = 5; } };
      // the breakers one after another; the third hangs over the track
      const br = []; for (const [i, pts] of [[0, [[-26.4, 0], [-26.4, -3.6]]], [2, [[-20, 0], [6, 1], [8, 7.6]]], [1, [[8, 3.6], [12, 1.4], [41, 1.4], [42.6, -0.6]]]]) { for (const [x, z] of pts) { if (Math.abs(L()[1]) > 0.2) g.jump(); path.push(go(x, z, 20, 0.8)); } moles.push(fight()); heal(); const P = M.br[i]; at(M.F.x + P.x, M.F.z + P.z); g.sim(2); const it = g.metItem(); if (it) it.act(); br.push(M.off[i]); }
      const st1 = M.st; path.push(go(30, 1.4)); g.sim(60 * 14); const st2 = [M.st, M.tx]; path.push(go(M.tx, 1.4), go(M.tx, 3.2), go(M.tx, 6.2, 8, 1.2)); const ab = g.metAboard(); let ride = 0, onb = true; for (; M.st !== 'cave' && ride < 60 * 90; ride++) { if (M.list.length) { fight(20); heal(); } g.sim(1); if (M.st === 'ride' && !g.metAboard()) onb = false; }
      const st3 = [M.st, L()[0]]; path.push(go(M.tx, 1.5, 8), go(470, -8)); g.sim(10); const st4 = M.st; const seen = new Set(); let f = 0, stuns = 0, was = '';
      for (; M.st === 'boss' && f < 60 * 240; f++) { heal(); const B = M.boss; if (!B) break; seen.add(B.st); if (B.st === 'stun' && was !== 'stun') stuns++; was = B.st; const l = L(), bx = M.F.x + B.x, bz = M.F.z + B.z;
        if (B.st === 'stun') { aim(bx - Math.sin(B.a) * 1.5, M.F.y + 2.7, bz - Math.cos(B.a) * 1.5); g.wpnPress(); g.sim(1); continue; } g.wpnRelease();
        // stand so that a column is between us
        const P = M.pil.filter(p => p.on && p.v === 1).sort((a, b) => Math.hypot(a.x - l[0], a.z - l[2]) - Math.hypot(b.x - l[0], b.z - l[2]))[0]; if (P && B.st !== 'run') { const e = Math.hypot(P.x - B.x, P.z - B.z) || 1, X = P.x + (P.x - B.x) / e * 3.2, Z = P.z + (P.z - B.z) / e * 3.2; if (Math.hypot(X - l[0], Z - l[2]) > 0.7) { at(M.F.x + X, M.F.z + Z); g.sim(1, ['KeyW', 'ShiftLeft']); continue; } } g.sim(1); }
      g.wpnRelease(); g.sim(90); const won = [M.st, M.wins, localStorage.getItem('brezh.metro.v1'), M.lift.visible];
      // back into the train: it takes you to the station of the fortress, and its exit to the fortress itself
      go(M.tx, 1.5, 20); go(M.tx, 5.6, 8); while (g.metPlaces()[M.dest].k !== 'castle') M.dest++; g.metGo(); const trip = M.st; let tr = 0; for (; M.st === 'trip' && tr < 60 * 40; tr++) g.sim(1); const st5 = [M.st, g.lineTrain(), g.metAboard()]; g.tp(M.F.x + g.lineX('castle') - 21, M.F.y, M.F.z - 3, 1.57, 0); g.sim(3); g.metItem().act(); g.sim(30); const c = g.castleNear(0, 0);
      return { inn, path, moles, lost, br, st1, st2, ab, ride: ride / 60, onb, st3, st4, seen: [...seen], stuns, boss: f / 60, won, trip, st5, out: g.MAD.mode, to: Math.hypot(g.PL.x - c.x, g.PL.z - c.z), y: g.PL.y, done: g.QST.done.has('metro') }; }""")
    print(r)
    assert r["inn"][0] < 1 and r["inn"][1:3] == [True, 1] and r["inn"][3] > 1000 and all(r["path"]) and r["br"] == [True] * 3 and r["st1"] == "power" and r["st2"] == ["wait", 8], r
    assert r["ab"] and r["onb"] and r["st3"][0] == "cave" and abs(r["st3"][1] - 470) < 10 and r["st4"] == "boss" and {"aim", "run", "stun", "under"} <= set(r["seen"]), r
    assert r["won"] == ["won", 1, "1", True] and r["done"] and r["trip"] == "trip" and r["st5"] == ["won", "castle", True] and not r["out"] and r["to"] < 60 and r["y"] < 1, r
    assert not game.errors


def test_secret_metro_losing_and_stations(game):
    """Standing still loses and brings you up into the yard with the city back; every station of the train lets you out on open ground."""
    r = ev(game, "() => { " + METRO + """ const hemi = g.scene.children.find(o => o.isHemisphereLight).intensity; down(); go(-54, 2); go(-52.6, 2); go(-26, 0); [0, 1, 2].forEach(g.metBreaker); for (let i = 0; i < 3; i++) g.metMole(M.F, -20 + i, 0); let f = 0; for (; g.MAD.mode && f < 60 * 60; f++) g.sim(1); g.sim(60);
      const lost = [f / 60, g.MAD.mode, g.PL.y, Math.hypot(g.PL.x - M.at.x, g.PL.z - M.at.z), g.scene.children.find(o => o.isHemisphereLight).intensity / hemi, g.blocks.get('0,1').g.visible]; M.wins = 1; const st = [];
      for (const P of g.metPlaces()) { if (P.k === 'cave') continue; g.metEnter(); g.sim(3); g.metLeave(P); g.sim(5); const x = g.PL.x, z = g.PL.z; let free = 0; for (let a = 0; a < 4; a++) { g.tp(x, 0, z, a * 1.57, 0); g.sim(40, ['KeyW']); if (Math.hypot(g.PL.x - x, g.PL.z - z) > 1.2) free++; } st.push([P.k, Math.hypot(x - P.x, z - P.z) < 9, free, g.PL.y < 12]); }
      return { lost, st }; }""")
    print(r)
    assert r["lost"][0] < 50 and not r["lost"][1] and r["lost"][2] < 0.5 and r["lost"][3] < 9 and abs(r["lost"][4] - 1) < 0.4 and r["lost"][5], r
    assert len(r["st"]) >= 5 and all(s[1] and s[2] >= 2 and s[3] for s in r["st"]), r
    assert not game.errors


def test_metro_is_visible_from_home_and_a_chosen_quest_stays(game):
    """The letter M stands over the roofs seen from the home entrance; an event on the way neither takes the chosen quest nor loses its reward."""
    r = ev(game, """() => { const g = __game, M = g.MTR; g.BIG.t = g.MON.t = 1e9; g.goHome(); const s = g.ACT.sec.ent; g.tp(s.x, 0, s.z + 4, 0, 0); g.sim(120); const N = g.metNear(g.PL.x, g.PL.z);
      const from = g.camera.position, top = M.bs.getWorldPosition(new g.THREE.Vector3()), hit = g.segHit(from.x, from.y, from.z, top.x, top.y, top.z, 0.1);
      const seen = [M.bc.visible, Math.hypot(M.bc.position.x - N.x, M.bc.position.z - N.z) < 1, !hit, M.up];
      g.questOffer('castle'); const offered = g.QST.id; let i = 0; for (; g.QST.id !== 'metro' && i < 30; i++) g.questSkip();
      g.questOffer('pirates'); const kept = g.QST.id; g.sim(3); const s0 = g.QST.stars; g.PIR.wins++; g.sim(3); const paid = [g.QST.stars - s0, g.QST.done.has('pirates'), g.QST.id]; g.tp(M.at.x + 3, 0, M.at.z + 12, 0, 0); g.sim(320); const junk = [...g.PHYS.props.values()].filter(q => Math.abs(q.b.position.x - M.at.x) < 3.5 && Math.abs(q.b.position.z - M.at.z) < 3).length;
      return { seen, offered, kept, paid, up: M.up, junk }; }""")
    print(r)
    assert r["seen"] == [True, True, True, 0] and r["offered"] == "castle" and r["kept"] == "metro" and r["paid"] == [5, True, "metro"] and r["up"] == 1 and r["junk"] == 0, r
    assert not game.errors


def test_amusement_park_rides_games_and_clown(game):
    """Coaster lap, wheel, shooting gallery and hammer give the tickets, the clown is beaten and hands out balloons."""
    r = ev(game, """() => { const g = __game, L = g.LUN; g.BIG.t = g.MON.t = g.PIR.rest = 1e9; g.goHome(); g.tp(-47, 0, -20, 0, 0); g.sim(120); const F = L.F, o = {};
      g.tp(F.x + 10, 0.5, F.z - 32.6, 0, 0); g.sim(10); g.useHover(); o.ride = L.ride; let n = 0; while (L.ride && n++ < 3000) { g.sim(1); o.maxY = Math.max(o.maxY || 0, g.PL.y); } o.lap = L.got.coaster;
      g.tp(F.x - 20, 0.4, F.z - 18, 0, 0); g.sim(10); g.useHover(); g.sim(300); o.wheel = L.ride; g.useHover(); o.out = L.ride;
      g.tp(F.x + 27.5, 0, F.z - 10, -Math.PI / 2, 0); g.sim(10); g.useHover(); o.gal = L.gal.on; for (const D of L.duck) { D.hit = 0; g.lunHit(F.x + D.x, D.y + 0.4, F.z + D.z, 0.3, 1); } for (const D of L.duck) { D.hit = 0; g.lunHit(F.x + D.x, D.y + 0.4, F.z + D.z, 0.3, 1); } g.sim(3); o.gallery = L.got.gallery;
      g.tp(F.x - 10, 0, F.z + 31.5, 0, 0); g.sim(10); n = 0; while (!L.got.hammer && n++ < 900) { if (!L.puck.on && Math.abs(L.pin.position.x + 10) < 0.3) g.useHover(); g.sim(1); } o.hammer = L.got.hammer;
      g.tp(F.x + L.dx - 1.4, 0, F.z + L.dz - 1.4, -2.356, 0); g.sim(10); g.useHover(); o.boss = L.boss && L.boss.st; n = 0;
      while (L.boss && L.boss.st !== 'friend' && n++ < 6000) { const B = L.boss; L.me = 6; let p = [F.x + B.x, B.y + 2.8, F.z + B.z]; if (B.st === 'air') { const i = B.bal.findIndex(Boolean); if (i >= 0) p = g.lunBalP(i); } if (n % 20 === 0) g.weaponHit(p[0], p[1], p[2], 0.3, 1); g.sim(1); }
      o.wins = L.wins; g.tp(F.x + L.boss.x - 1.5, 0, F.z + L.boss.z, -Math.PI / 2, 0); g.sim(10); g.useHover(); g.sim(200, ['Space']); o.fly = g.PL.y; return o; }""")
    assert r["ride"] == "coaster" and r["maxY"] > 25 and r["lap"], r
    assert r["wheel"] == "wheel" and not r["out"], r
    assert r["gal"] and r["gallery"] and r["hammer"], r
    assert r["boss"] == "come" and r["wins"] == 1 and r["fly"] > 5, r


def test_signpost_at_home_points_to_every_place(game):
    """The park is behind the home house, so a signpost at the entrance has to name it; its beacon shows from the open road."""
    r = ev(game, """() => { const g = __game, L = g.LUN, P = g.POST_SIGN; g.goHome(); g.tp(P.x, 0, P.z - 4, Math.PI, 0.2); g.sim(90); const seen = () => { const c = g.camera.position, b = L.bc.bs.getWorldPosition(new g.THREE.Vector3()); return !g.segHit(c.x, c.y, c.z, b.x, b.y, b.z, 0.1); };
      const o = { on: L.bc.g.visible, sign: P.g.visible, names: P.list.map(e => e.k), free: !g.solidAt(P.x, P.z, 0) }; g.tp(0, 0, 40, 0, 0); g.sim(60); o.road = seen(); return o; }""")
    assert r["on"] and r["sign"] and r["free"] and r["road"], r
    assert {"luna", "dino", "sea", "metro", "castle", "square", "giant"} <= set(r["names"]), r


def test_dinosaur_park_eggs_ride_and_tyrannosaurus(game):
    """Five eggs wake the tyrannosaurus, ramming it from a triceratops wins, then it can be ridden through the city."""
    r = ev(game, """() => { const g = __game, D = g.DIN, o = {}; g.BIG.t = g.MON.t = g.PIR.rest = 1e9; g.goHome(); g.tp(253, 0, 212, 0, 0); g.sim(150); const F = D.F, X = D.rex, T = D.trike;
      g.tp(F.x + 33.5, 0, F.z + 25, 0, 0); let n = 0; while (g.PL.z > F.z + 10 && n++ < 500) { if (n % 40 === 0) g.jump(); g.sim(1, ['KeyW']); } o.top = g.PL.y; g.sim(20); let it = g.dinItem(); if (it) it.act(); o.rock = D.eggs[1];
      for (const i of [0, 2, 3]) g.dinEgg(i); g.tp(F.x + 9.5, 0, F.z + 27, -1.5, 0); n = 0; it = null; while (!it && n++ < 1200) { g.sim(1); const p = D.br.P.head.getWorldPosition(new g.THREE.Vector3()); g.PL.yaw = Math.atan2(g.PL.x - p.x, g.PL.z - p.z); it = g.dinItem(); } if (it) it.act(); o.eggs = D.eggs.filter(Boolean).length;
      g.tp(F.x + 6, 0, F.z + 8, 0, 0); n = 0; while (!D.boss && n++ < 600) g.sim(1); o.boss = !!D.boss; if (D.boss) D.boss.hp = 0.3; n = 0;
      while (D.boss && n++ < 4000) { D.me = 6; const k = [], B = D.boss; if (!D.ride) { g.tp(T.x + 1.5, 0, T.z, 0, 0); g.dinRide(T); } const w = Math.atan2(T.x - X.x, T.z - X.z), d = Math.hypot(T.x - X.x, T.z - X.z); g.PL.yaw = ['rush', 'aim', 'back'].includes(B.st) ? w + 1.6 : w; k.push('KeyW'); if (d < 9 && B.st !== 'rush') g.dinRam(); g.sim(1, k); }
      o.wins = D.wins; if (D.ride) g.dinRide(null); g.sim(20); g.tp(X.x + 3, 0, X.z, 0, 0); g.dinRide(X); o.ride = D.ride && D.ride.kind; X.x = F.x - 30; X.z = F.z + 47; X.a = Math.PI / 2; g.PL.yaw = -Math.PI / 2; const x0 = X.x; g.sim(200, ['KeyW', 'ShiftLeft']); o.ran = X.x - x0; g.useHover(); g.sim(30); o.off = !D.ride && g.PL.ground; o.fin = [X.x, X.y, X.z, g.PL.y].every(Number.isFinite); return o; }""")
    assert r["top"] > 3 and r["rock"], r
    assert r["eggs"] == 5 and r["boss"] and r["wins"] == 1, r
    assert r["ride"] == "rex" and r["ran"] > 25 and r["off"] and r["fin"], r


def test_undersea_station_pearls_kraken_and_dolphin(game):
    """The bathyscaphe goes down, all six pearls can be reached, the kraken falls to thrown snowballs, the dolphin carries, the hole leads back."""
    r = ev(game, """() => { const g = __game, S = g.SEA, o = {}; g.BIG.t = g.MON.t = g.PIR.rest = 1e9; g.goHome(); g.tp(-47, 0, 55, 0, 0); g.sim(100); let it = S.ride ? null : g.seaItem(); if (it) it.act(); o.down = g.MAD.mode; g.sim(600); const F = S.F; o.floor = g.PL.y - F.y; let n = 0;
      g.tp(F.x + 3, F.y + 0.34, F.z, -Math.PI / 2, 0); while (g.PL.x < F.x + 48 && n++ < 900) g.sim(1, ['KeyW']); o.lab = g.PL.x - F.x; g.tp(F.x + 50.4, g.PL.y, F.z + 3.4, 0, 0); g.sim(3); it = g.seaItem(); if (it) it.act();
      g.tp(F.x - 41, F.y + 0.34, F.z, Math.PI / 2, 0); n = 0; while (!(g.PL.ground && g.PL.y > F.y + 3) && n++ < 400) g.sim(1, ['KeyW']); it = g.seaItem(); if (it) it.act(); o.inside = S.pearls.slice(0, 2);
      g.tp(F.x, F.y + 0.34, F.z - 44, 0, 0); g.sim(5); it = g.seaItem(); if (it) it.act(); o.wet = S.wet; const aim = (x, y, z) => { const dx = F.x + x - g.PL.x, dy = F.y + y - g.PL.y - 0.9, dz = F.z + z - g.PL.z, d = Math.hypot(dx, dz); g.PL.yaw = Math.atan2(-dx, -dz); g.PL.pitch = Math.atan2(dy + d * 0.02, d); return Math.hypot(d, dy); };
      for (const i of [2, 3, 4, 5]) { const P = S.pp[i]; g.seaTp(P.x + (i === 3 ? 0 : 9), P.y + 6, P.z + (i === 3 ? -12 : 9), 0, 0); n = 0; while (!S.pearls[i] && n++ < 900) { g.sim(1, aim(P.x, P.y, P.z) > 1.6 ? ['KeyW'] : []); it = g.seaItem(); if (it && n % 10 === 0) it.act(); } } o.pearls = S.pearls.filter(Boolean).length;
      g.seaTp(3, 9, 34, Math.PI, 0); n = 0; while (!S.boss && n++ < 600) g.sim(1); o.boss = !!S.boss; g.sim(240); if (S.boss) S.boss.hp = 0.35; n = 0;
      while (S.boss && n++ < 4000) { S.me = 6; const A = S.K.arm.find(a => a.st === 2 && a.hp > 0), t = A ? [A.tip.x, A.tip.y, A.tip.z] : [g.KRK.x, 5, g.KRK.z], d = aim(...t); if (n % 18 === 0) g.wpnPress(); g.sim(1, d > 24 ? ['KeyW'] : []); g.wpnRelease(); }
      o.wins = S.wins; g.seaRide('dol'); g.PL.yaw = 0.3; g.PL.pitch = 0; const x0 = g.PL.x, z0 = g.PL.z; g.sim(150, ['KeyW']); o.swam = Math.hypot(g.PL.x - x0, g.PL.z - z0); g.seaRide(null); g.seaTp(0, 38, 0, 0, 0); g.sim(60, ['Space']); it = g.seaItem(); if (it) it.act(); g.sim(30); o.back = [g.MAD.mode, g.PL.y, g.solidAt(g.PL.x, g.PL.z, 0)]; o.fin = [g.PL.x, g.PL.y, g.PL.z].every(Number.isFinite); return o; }""")
    assert r["down"] == "sea" and abs(r["floor"] - 0.34) < 0.1 and r["lab"] > 47, r
    assert r["inside"] == [True, True] and r["wet"] and r["pearls"] == 6, r
    assert r["boss"] and r["wins"] == 1 and r["swam"] > 20, r
    assert r["back"][0] is None and r["back"][1] < 1 and not r["back"][2] and r["fin"], r


def test_everybody_wears_a_new_year_hat(game):
    """Friends, monsters, aliens, robots, pirates, bosses, the snowman in the yard and the shoals of fish."""
    r = ev(game, "() => { " + DRAGON + """ const has = (o) => { let n = 0; o.traverse(m => { if ([].concat(m.material || []).includes(g.HAT.res.m)) n++; }); return n > 0; }, o = {};
      for (const k of ['snowman', 'knight', 'blob', 'shadow']) o[k] = has(g.monBuild(k).g); o.friend = has(g.netAvatar('#30a050').g); o.alien = has(g.alModel().g); o.saucer = has(g.alUfoModel().g); o.mothership = has(g.alBossModel().g);
      o.robot = has(g.mvModel({ kind: 'robot' })); o.queen = has(g.queenBuild().g); g.swordGive(); g.drgStart(C); g.sim(30); o.dragon = has(g.DRG.d.g || g.DRG.d.V.g); return o; }""")
    assert len(r) == 11 and all(r.values()), r
    r = ev(game, """() => { const g = __game, o = {}, has = (r) => { let n = 0; r.traverse(m => { if (m.material === g.HAT.res.m) n++; }); return n; }; g.BIG.t = g.MON.t = g.PIR.rest = 1e9; g.goHome(); g.tp(-47, 0, 55, 0, 0); g.sim(100); if (!g.SEA.ride) g.seaEnter(); g.sim(60);
      o.sea = has(g.SEA.g); o.kraken = has(g.SEA.K.g); g.seaLeave(); g.tp(253, 0, 212, 0, 0); g.sim(120); o.dino = g.DIN.all.every(D => has(D.P.g) > 0) && g.DIN.all.length; g.goHome(); return o; }""")
    assert r["sea"] > 9 and r["kraken"] == 1 and r["dino"] >= 6, r


def test_day_and_snow_are_switched_from_the_menu(game):
    r = ev(game, """() => { const g = __game, o = {}, S = g.SKY, sel = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); };
      const snap = () => ({ snow: S.snow.visible, dl: S.dl.intensity, lamps: S.spots.reduce((a, s) => a + s.intensity, 0), win: g.W_M.front.emissiveIntensity, sky: S.dome.material.uniforms.uD.value });
      g.tp(50, 0, 20, 0, 0); g.sim(30); o.eve = snap();
      sel('mDay', '1'); sel('mSnow', '0'); g.sim(30); o.day = snap(); o.saved = [localStorage.getItem('brezh.day'), localStorage.getItem('brezh.snow')];
      g.metEnter(); g.sim(5); o.metro = S.dl.intensity; g.metLeave(); g.sim(5); o.back = snap();
      sel('mDay', '0'); sel('mSnow', '1'); g.sim(30); o.again = snap(); return o; }""")
    assert r["eve"]["snow"] and r["eve"]["lamps"] > 100 and r["eve"]["sky"] == 0, r
    d = r["day"]
    assert not d["snow"] and d["lamps"] == 0 and d["sky"] == 1 and d["dl"] > r["eve"]["dl"] and d["win"] < 0.3, r
    assert r["saved"] == ["1", "0"] and r["metro"] < 0.5, r
    assert r["back"] == d and r["again"] == r["eve"], r


def test_home_yard_has_the_downloaded_cars_and_trees_with_their_authors(game):
    r = ev(game, """() => { const g = __game; g.tp(30, 0, 60, 0, 0); g.sim(60); const C = [...g.CARS.values()].filter(c => !c.spec.kind), home = C.filter(c => c.spec.id.startsWith('0,0:'));
      const c = home[0], L = c.V.heads[0], out = { home: home.map(c => c.V.model), far: Math.max(...C.filter(c => !home.includes(c)).map(c => c.V.model)), off: L.material.emissiveIntensity };
      let trees = 0; g.scene.traverse(o => { if (o.isInstancedMesh && o.material === g.W_M.cedar) trees += o.count; });
      g.enterCar(c); const x = c.b.position.x, z = c.b.position.z; g.sim(90, ['KeyW']); out.went = Math.hypot(c.b.position.x - x, c.b.position.z - z); out.spun = Math.abs(c.V.wheels[2].spin.rotation.z); out.on = L.material.emissiveIntensity;
      out.trees = trees; out.credits = document.querySelector('.cred').textContent; return out; }""")
    assert sorted(set(r["home"])) == [3, 4, 5] and r["far"] < 3 and r["trees"] > 2, r
    assert r["off"] == 0 and r["on"] > 1 and r["went"] > 1 and r["spun"] > 1, r
    assert all(w in r["credits"] for w in ("spacelynxcanfly", "Mandrake", "CC BY 4.0", "Poly Haven")), r


def test_parked_cars_come_in_several_models(game):
    r = ev(game, """() => { const g = __game; g.tp(50, 0, 20, 0, 0); g.sim(60); const C = [...g.CARS.values()].filter(c => !c.spec.kind);
      const near = C.sort((a, b) => Math.hypot(a.b.position.x - 50, a.b.position.z - 20) - Math.hypot(b.b.position.x - 50, b.b.position.z - 20))[0];
      const out = { n: C.length, models: [...new Set(C.map(c => c.V.model))].length, same: C.every(c => c.V.model === g.carModelOf(c.spec.id)), wheels: near.V.wheels.length };
      g.enterCar(near); g.sim(10); out.own = near.V.g.visible && !near.parked; out.lit = near.V.heads[0].material.emissiveIntensity; return out; }""")
    assert r["n"] >= 6 and r["models"] >= 5 and r["same"] and r["wheels"] == 4, r
    assert r["own"] and r["lit"] > 1, r


def test_metro_line_rides_through_every_station(game):
    """After the mole is beaten: every station by train, walking on its platform, calling the train, out to the city and back down by the kiosk."""
    r = ev(game, """() => { const g = __game, M = g.MTR, L = g.LINE, tx = () => document.getElementById('where').textContent; g.BIG.t = g.MON.t = 1e9; M.wins = 1; M.off = [true, true, true]; M.lit = 1;
      g.goHome(); g.tp(50, 0, 42, 0, 0); g.sim(20); g.metEnter(); g.sim(20); const inside = () => { g.tp(M.T.x - 1, M.T.y, M.T.z, Math.PI, 0); g.sim(2); };
      inside(); const first = g.metPlaces()[M.dest].k, st = [], names = new Set();
      for (const k of g.LKEYS) { if (g.metPlaces()[M.dest].k !== k) { st.push([k, 'order', g.metPlaces()[M.dest].k]); break; } const it = g.metItem(); if (it) it.act(); let f = 0, ab = true; for (; M.st === 'trip' && f < 60 * 40; f++) { g.sim(1); ab = ab && g.metAboard(); } names.add(tx());
        // out through the doors and along the platform on foot
        g.tp(M.T.x, M.T.y, M.T.z, 0, 0); g.sim(120, ['KeyW']); const z = g.PL.z - M.F.z, y = g.PL.y - M.F.y; st.push([k, f / 60 < 30, ab, z < 3.5, Math.abs(y) < 0.1, it ? it.label().includes('поехать') : false]); inside(); }
      const seen = L.seen.size, saved = JSON.parse(localStorage.getItem('brezh.line.v1')).length;
      // the train leaves without the player and comes back when called
      M.dest = g.metPlaces().findIndex(p => p.k === 'sea'); g.metGo(); g.sim(5); const X = M.F.x + g.lineX('weird'); g.tp(X + 2.6, M.F.y, M.F.z + 1.7, Math.PI, 0); for (let f = 0; M.st === 'trip' && f < 3000; f++) g.sim(1); const left = g.lineTrain(); g.sim(3); const call = g.metItem(); if (call) call.act(); for (let f = 0; M.st === 'trip' && f < 3000; f++) g.sim(1); const back = g.lineTrain();
      // every exit leads to its place, with a kiosk that takes you down to the same station
      const ex = []; for (const k of g.LKEYS) { if (!g.MAD.mode) { g.tp(50, 0, 42, 0, 0); g.sim(5); g.metEnter(); g.sim(2); } g.tp(M.F.x + g.lineX(k) - 21, M.F.y, M.F.z - 3, 1.57, 0); g.sim(2); g.metItem().act(); g.sim(70); const P = g.metPlaces().find(p => p.k === k), K = L.K, up = [g.MAD.mode, Math.hypot(g.PL.x - P.x, g.PL.z - P.z) < 24, K.k]; g.tp(K.F.x, 0, K.F.z + 3.6, 0, 0); g.sim(60, ['KeyW']); const it = g.metItem(); if (it) it.act(); g.sim(5); ex.push([k, ...up, !!it, g.MAD.mode, g.lineTrain(), g.lineOf(g.PL.x - M.F.x)]); }
      g.metLeave(); return { first, st, names: names.size, seen, saved, left, call: !!call, back, ex, w: g.WEIRD ? g.WEIRD.w : 0 }; }""")
    print(r)
    assert r["first"] == "luna" and len(r["st"]) == 8 and all(all(s[1:]) for s in r["st"]) and r["names"] == 8 and r["seen"] == r["saved"] == 8, r
    assert r["left"] == "sea" and r["call"] and r["back"] == "weird", r
    assert all(e[1:] == [None, True, e[0], True, "metro", e[0], e[0]] for e in r["ex"]), r
    assert not game.errors


FOOT = """const g = __game, F = g.FB; g.BIG.t = g.MON.t = 1e9; const N = g.footNear(0, 0); g.tp(N.x, 0, N.z + 24, 0, 0); g.sim(60);
      const face = (x, z) => { g.PL.yaw = Math.atan2(-(F.F.x + x - g.PL.x), -(F.F.z + z - g.PL.z)); g.PL.pitch = 0; }; """


def test_football_match_against_the_bots(game):
    """A bot walks in through the gate, picks red, wins the ball, scores with a held shot and wins the match."""
    r = ev(game, "() => { " + FOOT + """ g.sim(150, ['KeyW']); const inside = Math.abs(g.PL.z - N.z) < 19; g.tp(N.x - 3.7, 0, N.z + 18, Math.PI, 0); g.sim(5); const it = g.fbItem(); if (it) it.act(); g.sim(1); const st0 = [F.st, F.me, F.bots.filter(b => b.on).length];
      let f = 0, shots = 0, own = 0, conceded = 0; const seen = new Set();
      for (; F.wins === 0 && f < 60 * 420; f++) { seen.add(F.st); if (F.st === 'idle') break; if (F.st !== 'play') { g.sim(1); continue; } const b = F.b, mine = F.h === 10 + (g.NET.me && g.NET.room ? g.NET.me.id : 0);
        if (mine) { own++; const x = g.PL.x - F.F.x, z = g.PL.z - F.F.z; face(30, (shots % 2 ? 2 : -2)); if (30 - x < 13 && Math.abs(z) < 12) { g.wpnPress(); g.sim(24, ['KeyW']); g.wpnRelease(); shots++; g.sim(1); } else g.sim(1, ['KeyW', 'ShiftLeft']); }
        else { face(b.x + b.vx * 0.2, b.z + b.vz * 0.2); g.sim(1, ['KeyW', 'ShiftLeft']); } }
      const sc = [...F.sc]; g.sim(60 * 8); return { inside, it: !!it, st0, f: f / 60, shots, own, sc, seen: [...seen], wins: F.wins, st: F.st, me: F.me, saved: localStorage.getItem('brezh.football.v1'), done: g.QST.done.has('football') }; }""")
    print(r)
    assert r["inside"] and r["it"] and r["st0"] == ["kick", 1, 5], r
    assert r["wins"] == 1 and r["sc"][0] > r["sc"][1] and {"kick", "play", "goal"} <= set(r["seen"]) and r["st"] == "idle" and r["me"] == 0 and r["saved"] == "1" and r["done"], r
    assert not game.errors


def test_football_ball_stays_in_the_yard(game):
    r = ev(game, "() => { " + FOOT + """ const b = F.b; let bad = 0, goals = 0; for (let i = 0; i < 60; i++) { F.st = 'idle'; F.h = 0; b.x = (i * 7) % 50 - 25; b.z = (i * 5) % 30 - 15; b.y = 0.2; const a = i * 2.4; g.fbShot(Math.cos(a) * 26, (i % 4) * 4, Math.sin(a) * 26, 0); for (let k = 0; k < 150; k++) { g.sim(1); if (Math.abs(b.x) > 32.7 || Math.abs(b.z) > 19.1 || b.y < 0.1 || !isFinite(b.x)) bad++; } if (F.st === 'goal') goals++; }
      // free kicks without a match: walk up to the ball and shoot at the keeper
      F.st = 'idle'; F.h = 0; b.x = 20; b.z = 0; b.y = 0.2; b.vx = b.vy = b.vz = 0; g.tp(F.F.x + 18.6, 0, F.F.z, -Math.PI / 2, 0); F.cool = 0; g.sim(20, ['KeyW']); const has = F.h >= 10; g.wpnPress(); g.sim(30); g.wpnRelease(); g.sim(3); return { bad, goals, has, v: Math.hypot(b.vx, b.vz), props: g.WPN.held }; }""")
    assert r["bad"] == 0 and r["has"] and r["v"] > 15, r


def test_dino_park_fence_closes_at_the_corners(game):
    r = ev(game, """() => { const g = __game, N = g.dinNear(0, 0); g.tp(N.x, 0, N.z + 44, 0, 0); g.sim(30); const L = g.DIN.F.cols.filter(c => c.y0 === 0 && c.y1 === 5 && Math.min(c.x1 - c.x0, c.z1 - c.z0) < 0.4);
      const gap = [0, 1, 2, 3].map(i => { const a = i < 2, w = i % 2 ? 39.5 : -39.5, S = L.filter(c => a ? Math.abs((c.z0 + c.z1) / 2 - w) < 0.01 : Math.abs((c.x0 + c.x1) / 2 - w) < 0.01).map(c => a ? [c.x0, c.x1] : [c.z0, c.z1]).sort((p, q) => p[0] - q[0]); let m = 0; for (let k = 1; k < S.length; k++) m = Math.max(m, S[k][0] - S[k - 1][1]); return [S[0][0], S[S.length - 1][1], m]; }); return gap; }""")
    for i, (lo, hi, gap) in enumerate(r):
        assert abs(lo + 39.65) < 0.05 and abs(hi - 39.65) < 0.05 and (gap < 0.01 or i == 1 and gap < 9), r


def test_princess_thanks_the_hero_after_the_dragon(game):
    """She steps out of the sparks, walks up, thanks, kisses once and leaves; the hero only has to stand there."""
    r = ev(game, "() => { " + DRAGON + """ g.castleTreasure(C); g.sim(1200); at(-6, 0, 16); const D = g.DRG.d; D.me = 99; for (let i = 0; i < 60 && D.st !== 'die'; i++) g.drgHurt(0.03, D.x, D.y + 2, D.z, true); const seen = []; let near = 9, f = 0;
      for (; g.PRN.st && f < 60 * 60; f++) { if (f % 90 === 0 && g.PL.ground) g.jump(); g.sim(1); const P = g.PRN; if (P.st && seen[seen.length - 1] !== P.st) seen.push(P.st); if (P.st === 'kiss') near = Math.min(near, Math.hypot(P.x - g.PL.x, P.z - g.PL.z)); }
      let hats = 0; g.PRN.g.traverse(o => { if (o.isMesh && o.material === g.hatRes().m) hats++; });
      return { seen, n: g.PRN.n, near, shown: g.PRN.g.visible, hats, s: f / 60 }; }""")
    assert r["seen"] == ["wait", "come", "thank", "kiss", "wave"] and r["n"] == 1 and r["near"] < 1.75 and not r["shown"] and r["hats"] and r["s"] < 40, r
    assert not game.errors


def test_picture_has_contact_shadows_and_relief(game):
    r = ev(game, "() => { const g = __game, P = g.POST; if (!P.comp) return null; return [!!P.ao.half, !!P.pass.renderTarget.depthTexture, P.pass.renderTarget.samples === 4, !!g.W_M.front.normalNode, !!g.W_M.front.userData.wall, !!g.W_M.ground.userData.sparkle, !!g.W_M.fir.map]; }")
    assert r is None or all(r), r


MUSEUM = """const g = __game, M = g.MUS, o = {}; g.BIG.t = g.MON.t = g.PIR.rest = 1e9; localStorage.removeItem('brezh.museum.v1'); M.read.clear(); M.crown = M.key = M.open.sword = M.open.crown = false; M.v.sword = M.v.crown = M.seq = 0; g.WPN.zap = false;
  g.tp(153, 0.3, 192, 0, 0); g.sim(260); const F = M.F, at = (x, y, z, yaw) => { g.tp(F.x + x, y, F.z + z, yaw, 0); g.sim(30); }, go = (lx, lz, n = 900) => { for (let i = 0; i < n; i++) { const dx = F.x + lx - g.PL.x, dz = F.z + lz - g.PL.z; if (Math.hypot(dx, dz) < 0.3) return true; g.PL.yaw = Math.atan2(-dx, -dz); g.sim(1, ['KeyW']); } return false; };
  const use = () => { const it = g.musItem(); if (it) it.act(); return it ? it.label() : null; }, press = (c) => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: c })); };"""


def test_museum_can_be_walked_and_every_card_read(game):
    """On foot from the street through a hall of each floor; every exhibit opens its card and none is out of reach."""
    r = ev(game, "() => { " + MUSEUM + """ o.n = M.ex.length; o.route = [go(0, 24), go(-9, 20), go(-16, 20), go(-9, 20), go(-9, -6), go(0, -6), go(0, -22), go(9, -22), go(9.8, 0), go(16, 0)]; o.y = g.PL.y; o.snow = g.SKY.snowU.uKeepH.value;
      const miss = []; for (const e of M.ex) { const free = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [a, b, (e.x0 + e.x1) / 2 + a * ((e.x1 - e.x0) / 2 + 1), (e.z0 + e.z1) / 2 + b * ((e.z1 - e.z0) / 2 + 1)]); let ok = false;
        for (const [a, b, x, z] of free) { if (g.solidAt(F.x + x, F.z + z, e.y + 0.3)) continue; g.PL.x = F.x + x; g.PL.y = e.y; g.PL.z = F.z + z; g.PL.yaw = Math.atan2(a, b); const it = g.musItem(); if (it && M.hov === e.id) { it.act(); ok = true; g.musClose(); break; } } if (!ok) miss.push(e.id); } o.miss = miss; o.read = M.read.size; return o; }""")
    assert r["n"] == 63 and all(r["route"]) and r["y"] > 6 and r["snow"] > 12, r
    assert not r["miss"] and r["read"] == 63, r


def test_museum_halls_stay_passable_between_benches_and_cases(game):
    """Flood the floor of each storey from the atrium: every exhibit must be reachable past the furniture; pictures and small things are large."""
    r = ev(game, "() => { " + MUSEUM + """ const far = []; for (const y of [0.2, 6.2]) { const S = 0.4, seen = new Set(), Q = [[y > 1 ? 10 : 0, y > 1 ? 0 : 22]], key = (x, z) => Math.round(x / S) + ',' + Math.round(z / S), free = (x, z) => [[0, 0], [0.32, 0], [-0.32, 0], [0, 0.32], [0, -0.32]].every(([a, b]) => !g.solidAt(F.x + x + a, F.z + z + b, y + 0.4)); seen.add(key(...Q[0]));
        while (Q.length) { const [x, z] = Q.pop(); for (const [a, b] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { const u = x + a, v = z + b, k = key(u, v); if (Math.abs(u) > 36 || Math.abs(v) > 30 || seen.has(k) || !free(u, v)) continue; seen.add(k); Q.push([u, v]); } }
        for (const e of M.ex) { if (Math.abs(e.y - y) > 0.5) continue; let ok = false; for (let x = e.x0 - 1.5; x <= e.x1 + 1.5 && !ok; x += S) for (let z = e.z0 - 1.5; z <= e.z1 + 1.5; z += S) if (seen.has(key(x, z))) { ok = true; break; } if (!ok) far.push(e.id); } }
      const w = (id) => { const e = M.ex.find(q => q.id === id); return Math.max(e.x1 - e.x0, e.z1 - e.z0); }; return { far, mona: w('mona'), wave: w('wave'), diamond: w('diamond') }; }""")
    assert not r["far"] and r["mona"] > 2 and r["wave"] > 4 and r["diamond"] > 1.7, r


def test_museum_hides_the_sword_of_lightning_and_the_crown(game):
    """Cards read by the year open the niche; five answers give the key of the treasury. The lightning reaches far enemies."""
    r = ev(game, "() => { " + MUSEUM + """ at(34.45, 6.2, -24, 0); o.shut = [go(34.45, -27.4, 120), use()]; ['tesla', 'kite', 'bulb'].forEach(g.musOpen); g.musClose(); o.wrong = M.open.sword; g.MUS_ORDER.forEach(k => g.musOpen(k)); g.musClose(); g.sim(200); o.walk = go(34.45, -27.2, 200); use(); o.zap = g.WPN.zap && g.WPN.list[g.WPN.i] === 'sword';
      at(5.4, 0.2, 13.4, 0); o.need = (use(), !!M.quiz); g.MUS_IDS.slice(0, 9).forEach(k => g.musOpen(k)); g.musClose(); use(); for (let i = 0; i < 5; i++) { press('Digit' + (M.quiz.o.indexOf('a') + 1)); g.sim(70); } o.key = M.key;
      at(0, 0.2, -22.5, Math.PI); use(); g.sim(200); o.in = go(0, -16.6, 200); use(); g.sim(3); o.crown = M.crown; o.hud = !document.getElementById('crownHud').hidden; o.saved = JSON.parse(localStorage['brezh.museum.v1']).crown;
      g.monClear(); g.tp(0, 0, 100, 0, 0); g.sim(30); g.monSpawn('snowman', 0, 82, 0); const K = g.MON.list[g.MON.list.length - 1]; K.T = { ...K.T, sp: 0 }; o.hits = 0; while (g.MON.list.includes(K) && o.hits < 12) { g.PL.yaw = Math.atan2(g.PL.x - K.x, g.PL.z - K.z); g.PL.pitch = -0.03; g.sim(2); press('KeyF'); g.sim(32); o.hits++; } o.dead = !g.MON.list.includes(K); return o; }""")
    assert r["shut"][0] is False and not r["wrong"] and r["walk"] and r["zap"], r
    assert not r["need"] and r["key"] and r["in"] and r["crown"] and r["hud"] and r["saved"], r
    assert r["dead"], r


def test_knights_do_not_touch_who_wears_the_crown(game):
    r = ev(game, "() => { " + CASTLE + """ const hit = (crown) => { g.MUS.crown = crown; g.monClear(); at(0, 0.6, -10); const k = g.monSpawn('knight', g.PL.x + 2, g.PL.z, 0.6); const p = [g.PL.x, g.PL.z]; let m = 0; for (let i = 0; i < 400; i++) { g.sim(1); m = Math.max(m, Math.hypot(g.PL.x - p[0], g.PL.z - p[1])); } return m; };
      const o = { calm: hit(true), angry: hit(false) }; g.monClear(); return o; }""")
    assert r["calm"] < 0.1 and r["angry"] > 0.5, r


def test_no_shape_is_inside_out(game):
    """Closed shapes must have their faces outside, or the player sees the far wall of a body from within."""
    r = ev(game, """() => { const g = __game, V = g.THREE.Vector3, bad = {}, a = new V, b = new V, c = new V; g.BIG.t = g.MON.t = g.PIR.rest = 1e9; g.goHome(); const N = g.dinNear(0, 0); g.tp(N.x, 0, N.z + 10, 0, 0); g.sim(200);
      let seen = 0; g.scene.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const m = [].concat(o.material)[0]; if (m.side !== 0 || m.transparent) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; if (n > 200000 || n < 30) return;
        const key = new Map(), par = [], id = new Int32Array(p.count), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, I = j => ix ? ix.getX(j) : j;
        for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3); let q = key.get(k); if (q === undefined) { q = par.length; par.push(q); key.set(k, q); } id[i] = q; }
        for (let j = 0; j < n; j += 3) { const x = f(id[I(j)]); par[f(id[I(j + 1)])] = x; par[f(id[I(j + 2)])] = x; }
        const C = {}; for (let j = 0; j < n; j += 3) { a.fromBufferAttribute(p, I(j)); b.fromBufferAttribute(p, I(j + 1)); c.fromBufferAttribute(p, I(j + 2)); const r = f(id[I(j)]), q = C[r] || (C[r] = { o: a.clone(), v: 0, s: 0, n: 0 }); a.sub(q.o); b.sub(q.o); c.sub(q.o); const t = a.dot(b.clone().cross(c)) / 6; q.v += t; q.s += Math.abs(t); q.n++; }
        for (const k in C) { const q = C[k]; if (q.n < 12 || q.s < 1e-4) continue; seen++; if (q.v < -0.25 * q.s) { const nm = o.geometry.type + ' #' + (m.color ? m.color.getHexString() : '?') + ' x' + q.n; bad[nm] = (bad[nm] || 0) + 1; } } });
      return { bad, seen, kinds: new Set(g.DIN.all.map(d => d.kind)).size }; }""")
    assert r["kinds"] >= 4 and r["seen"] > 300 and not r["bad"], r


def test_screen_marks_have_a_real_box(game):
    """A zero-size arrow with a css filter left copies of itself all over the screen in Chrome."""
    r = ev(game, """() => { const g = __game, d = document.createElement('div'); d.className = 'mk'; d.style.setProperty('--c', '#4a90ff'); d.innerHTML = g.MK_HTML; document.getElementById('marks').appendChild(d);
      g.mkTurn(d, 1.5708); const s = d.firstChild, q = s.getBoundingClientRect(), o = { w: q.width, h: q.height, filter: getComputedStyle(s).filter, turn: s.firstChild.getAttribute('transform'), fill: getComputedStyle(s.firstChild).fill }; d.remove(); return o; }""")
    assert r == {"w": 32, "h": 32, "filter": "none", "turn": "rotate(90)", "fill": "rgb(74, 144, 255)"}, r


PETS = "const g = __game; " + QUIET + """ g.PIR.rest = 1e9; const T = g.PET, at = (A, d = 1.6) => { g.tp(A.x, 0, A.z + d, 0, 0); g.sim(30); g.PL.yaw = Math.atan2(g.PL.x - A.x, g.PL.z - A.z); };
  const tame = (A) => { T.food = 9; for (let i = 0; i < 8 && !A.tame; i++) { T.food = 9; at(A); const it = g.petItem(); if (it) { T.hov = A; it.act(); } g.sim(190); } };"""


def test_a_stray_is_fed_and_becomes_a_friend(game):
    """Slow approach, three meals, then it follows, waits when told, and is remembered after a reload."""
    r = ev(game, "() => { " + PETS + """ g.goHome(); g.tp(52, 0, 45, Math.PI, 0); g.sim(60); const o = {}, A = T.list[1], D = T.list[3];
      // running at a cat frightens it
      A.st = 'idle'; g.tp(A.x, 0, A.z + 9, 0, 0); let n = 0; while (A.st !== 'flee' && n++ < 200) { T.sp = 6; g.sim(1, ['KeyW']); T.sp = 6; } o.fled = A.st === 'flee'; g.sim(200);
      T.food = 0; at(A); let it = g.petItem(); o.label = it && it.label(); if (it) it.act(); o.hungry = A.trust === 0;
      g.tp(g.PET_SHOP.x, 0, g.PET_SHOP.z + 2, 0, 0); g.sim(10); it = g.petItem(); if (it) it.act(); o.food = T.food;
      tame(A); tame(D); o.tame = [A.tame, D.tame, T.n]; g.sim(5);
      // they come along
      g.tp(20, 0, 46, Math.PI / 2, 0); g.sim(400); o.far = [A, D].map(q => +Math.hypot(q.x - g.PL.x, q.z - g.PL.z).toFixed(1));
      // stroke, then "wait", then "come"
      at(A, 1.2); A.st = 'follow'; it = g.petItem(); T.hov = A; it.act(); o.pat = A.patT > 0; T.hov = A; it.act(); o.stay = A.st; g.tp(52, 0, 45, 0, 0); g.sim(200); o.left = Math.hypot(A.x - g.PL.x, A.z - g.PL.z) > 10; T.hov = A; it.act(); g.sim(500); o.back = +Math.hypot(A.x - g.PL.x, A.z - g.PL.z).toFixed(1);
      o.quest = g.QST.done.has('pet') || g.QST.id !== 'pet'; o.save = JSON.parse(localStorage.getItem('brezh.pets.v1')); return o; }""")
    assert r["fled"] and "Рыжик" in r["label"] and r["hungry"] and r["food"] == 9, r
    assert r["tame"] == [True, True, 2] and max(r["far"]) < 4, r
    assert r["pat"] and r["stay"] == "stay" and r["left"] and r["back"] < 4, r
    assert r["save"]["t"] == ["ryzhik", "sharik"], r
    game.reload()
    game.wait_for_function("window.__game && __game.info", timeout=60000)
    assert ev(game, "() => { const g = __game; g.play(); g.sim(60); return g.PET.list.filter(A => A.tame).map(A => A.S.id); }") == ["ryzhik", "sharik"]
    assert not game.errors


def test_pets_help_and_go_everywhere(game):
    r = ev(game, "() => { " + PETS + """ g.goHome(); g.tp(52, 0, 45, 0, 0); g.sim(60); const o = {}, A = T.list[1], D = T.list[4]; g.petTame(A); g.petTame(D); g.tp(20, 0, 46, Math.PI / 2, 0.1); g.sim(300);
      // the dog runs for a snowball and brings it back
      g.PL.yaw = -Math.PI / 2; g.throwSnowball(); let n = 0, seen = new Set(); while (!T.got && n++ < 1500) { g.sim(1); seen.add(D.st); } o.fetch = [T.got || 0, seen.has('fetch')];
      // it leads to a treasure, the cat brings a gift
      const s0 = g.QST.stars; T.still = 9; g.sim(120); D.giftT = -1; n = 0; while (D.st !== 'lead' && n++ < 1000) g.sim(1); o.lead = D.st; n = 0; while (D.st === 'lead' && n++ < 2400) { if (n % 60 === 0) g.tp(D.x + 1.5, 0, D.z, 0, 0); g.sim(1); } const s1 = g.QST.stars; o.dug = s1 - s0;
      g.sim(300); A.giftT = -1; n = 0; while (A.st !== 'seek' && n++ < 1000) g.sim(1); o.seek = A.st; n = 0; while (A.st === 'seek' && n++ < 1500) g.sim(1); o.gift = g.QST.stars - s1;
      // the flat, the roof, the car
      g.goHome(); g.sim(200); o.home = [A, D].map(q => [Math.abs(q.y - g.PL.y) < 0.6, Math.hypot(q.x - g.PL.x, q.z - g.PL.z) < 4, q.P.g.visible]);
      g.tp(56, 27.2, 33, 0, 0); g.sim(300); o.roof = [A, D].map(q => Math.abs(q.y - g.PL.y) < 0.6);
      g.tp(20, 0, 46, 0, 0); g.sim(200); let C = null; for (const c of g.CARS.values()) if (!c.spec.kind && !c.remoteBy) { C = c; break; } g.tp(C.b.position.x + 2, 0, C.b.position.z, 0, 0); g.sim(5); g.enterCar(C); g.sim(30); o.car = D.P.g.visible; g.exitCar(); g.sim(60); o.out = [D.P.g.visible, Math.hypot(D.x - g.PL.x, D.z - g.PL.z) < 5];
      return o; }""")
    assert r["fetch"] == [1, True], r
    assert r["lead"] == "lead" and r["dug"] == 2 and r["seek"] == "seek" and r["gift"] == 1, r
    assert all(all(q) for q in r["home"]) and all(r["roof"]), r
    assert r["car"] is False and all(r["out"]), r
    assert not game.errors


def test_pets_play_stick_yarn_and_each_other(game):
    r = ev(game, "() => { " + PETS + """ g.goHome(); g.tp(30, 0, 46, 0, 0); g.sim(60); const o = {}, by = Object.fromEntries(T.list.map(A => [A.S.id, A])), P = g.PP; o.none = (g.ppThrow(), !P.stick && !P.yarn);
      const run = (f, m = 1500) => { let n = 0; while (!f() && n++ < m) g.sim(1); return f() ? 1 : 0; }, quiet = () => { for (const A of T.list) A.giftT = 99; };
      g.petTame(by.belka); g.petTame(by.murka); g.sim(120); quiet(); g.PL.yaw = -Math.PI / 2; g.PL.pitch = 0.1; g.sim(5);
      g.ppThrow(); o.stick = !!P.stick; o.held = run(() => P.stick && P.stick.by === by.belka); o.mouth = by.belka.P.stick.visible; o.back = run(() => P.got === 1); o.empty = !P.stick && !by.belka.P.stick.visible;
      quiet(); g.ppThrow(); const Y = P.yarn; o.yarn = !!Y; o.bat = run(() => by.murka.m.bat > 0.9); o.kick = run(() => by.murka.batT > 0.3 && Math.hypot(Y.vx, Y.vz) > 1.5); o.gone = run(() => !P.yarn);
      // told to wait: nobody runs
      for (const A of [by.belka, by.murka]) g.petGo(A, 'stay', 'sit'); g.sim(40); g.ppThrow(); o.wait = !P.stick && !P.yarn; for (const A of [by.belka, by.murka]) g.petGo(A, 'follow');
      // the cat washes itself, then the two play, then the cat sleeps
      const hold = () => { quiet(); for (const A of T.list) A.playT = 9; }; g.sim(120); o.wash = run(() => (hold(), by.murka.m.wash > 0.9)); o.tongue = run(() => (hold(), by.murka.P.tongue.visible), 200);
      g.ppGame(by.belka, by.murka); o.bow = run(() => by.belka.m.bow > 0.8, 200); o.chase = run(() => by.belka.v > 2 || by.murka.v > 2, 300); o.end = run(() => by.belka.st === 'follow' && by.murka.st === 'follow', 900);
      o.nap = run(() => (hold(), by.murka.nap && by.murka.m.nap > 0.9), 3000); o.z = run(() => (hold(), P.zs.some(s => s.visible)), 600);
      // thrown at a wall it stays on this side
      for (const x of [30, 39.75]) { for (const k of ['stick', 'yarn']) if (P[k]) P[k].t = 99; g.tp(x, 0, 40, 0, 0); g.sim(90); quiet(); P.last = 'yarn'; g.PL.yaw = 0; g.sim(3); g.ppThrow(); const S = P.stick; let z = 99; for (let i = 0; i < 80; i++) { g.sim(1); z = Math.min(z, S ? S.z : 0); } o['wall' + x] = z > 35.4; }
      // a car takes everything away
      let C = null; for (const c of g.CARS.values()) if (!c.spec.kind && !c.remoteBy) { C = c; break; } g.enterCar(C); g.sim(10); o.car = !P.stick && !P.yarn; g.exitCar(); g.sim(30);
      return o; }""")
    assert not {k: v for k, v in r.items() if not v}, r
    assert not game.errors


def test_strays_find_something_to_do(game):
    r = ev(game, "() => { " + PETS + """ g.goHome(); g.tp(20, 0, 46, 0, 0); const seen = new Set(); for (let i = 0; i < 400; i++) { g.sim(30); for (const A of T.list) { if (A.st === 'play') seen.add('play'); if (A.nap) seen.add('nap'); if (A.want === 'wash') seen.add('wash'); } if (seen.size === 3) break; } return [...seen].sort(); }""")
    assert r == ["nap", "play", "wash"], r
    assert not game.errors


def test_yard_of_experiments(game):
    """Every button works, the numbers are real, the trampoline and the wind move the player, and the quest is won."""
    r = ev(game, "() => { const g = __game, L = g.LAB, o = {}; g.PIR.rest = 1e9; " + QUIET + """ g.sim(5); const N = g.labNear(0, 0); g.tp(N.x - 30, 0, N.z, Math.PI / 2, 0); g.sim(90); o.on = L.F.on; o.cards = [];
      const stand = (k) => { const P = g.LAB_POS[k]; g.tp(N.x + P.x, 0, N.z + P.z + P.s * 9.8, P.s > 0 ? 0 : Math.PI, 0); g.sim(8); return g.labItem(); };
      for (const k of g.LAB_IDS) { const it = stand(k); if (!it) { o.cards.push(k); continue; } it.act(); g.sim(6); const e = document.getElementById('mcard'); if (!e.classList.contains('on') || /lab\\.|mus\\./.test(e.textContent)) o.cards.push(k + ': ' + e.textContent); }
      g.sim(30); o.done = L.done.size; o.quest = g.QST.done.has('lab') && g.QST.stars >= 5;
      // without air the feather keeps up with the ball, with air it does not
      const gap = (n) => { stand('vacuum'); g.labDo('vacuum', n, false); g.sim(168); return L.X.feather.position.y - L.X.ball.position.y; }; o.air = gap(0); o.vac = gap(1);
      // a minute after the start the pendulums are in one row again
      g.labDo('wave', 0, false); g.labShow(1.2); g.labShow(17); const sp = () => { const a = L.X.wave.map(q => q.rotation.x); return Math.max(...a) - Math.min(...a); }; o.mid = sp(); g.labShow(43); o.row = sp();
      // jumping on the Moon and on Jupiter
      const jump = (n) => { const P = g.LAB_POS.jump; g.labDo('jump', n, false); g.tp(N.x + P.x, 0.33, N.z + P.z, 0, 0); let h = 0; for (let i = 0; i < 900; i++) { g.sim(1); h = Math.max(h, g.PL.y); } return h; }; o.earth = jump(2); o.moon = jump(0); o.jup = jump(1);
      const W = g.LAB_POS.wind; g.labDo('wind', 0, false); g.tp(N.x + W.x, 0, N.z + W.z, 0, 0); g.sim(400); let a = 99, b = 0; for (let i = 0; i < 400; i++) { g.sim(1); a = Math.min(a, g.PL.y); b = Math.max(b, g.PL.y); } o.wind = [a, b]; g.labDo('wind', 1, false); g.sim(400); o.land = g.PL.y; return o; }""")
    assert r["on"] and r["cards"] == [] and r["done"] == 10 and r["quest"], r
    assert r["air"] > 2 and abs(r["vac"]) < 0.3, r
    assert r["mid"] > 0.4 and r["row"] < 0.02, r
    assert 1.5 < r["earth"] < 4 and r["moon"] > r["earth"] * 3 and r["jup"] < r["earth"] * 0.6, r
    assert r["wind"][0] > 2 and r["wind"][1] < 12 and r["land"] < 1, r
    assert not game.errors
