"""Two players in one room: the real relay on localhost and two pages, stepped in turns.

The relay runs without its rate limit, because sim() goes faster than real time.
"""
import os
import pathlib
import shutil
import socket
import subprocess
import time

import pytest

pw = pytest.importorskip("playwright.sync_api")
from test_gameplay import QUIET, Browsers  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]
pytestmark = pytest.mark.skipif(not shutil.which("node") or not (ROOT / "server/node_modules").exists(), reason="needs node and npm ci in server/")


class Duo:
    def __init__(self, br, init=""):
        self.err = []
        self.a, self.b = [self.page(br, init) for _ in range(2)]
        self.a.evaluate("() => __game.netCreate()")
        self.a.wait_for_function("__game.NET.room", timeout=8000)
        self.b.evaluate("c => __game.netJoin(c)", self.a.evaluate("() => __game.NET.room"))
        self.b.wait_for_function("__game.NET.players.size === 1", timeout=8000)
        self.a.wait_for_function("__game.NET.players.size === 1", timeout=8000)
        self.step(30)

    def page(self, br, init):
        # each player has his own localStorage
        pg = br.new_page(viewport={"width": 640, "height": 360})
        pg.on("pageerror", lambda e: self.err.append(str(e)[:400]))
        pg.goto((ROOT / "dist/index.html").as_uri() + f"?relay={br.port}")
        pg.wait_for_function("window.__game && __game.info", timeout=20000)
        pg.evaluate("() => { const g = __game; g.play(); g.QST.done.add('x'); " + QUIET + " g.MON.t = 1e9; g.BIG.t = 1e9; g.sim(5); " + init + " }")
        return pg

    def step(self, n, ka=(), kb=()):
        for _ in range(max(1, n // 6)):
            self.a.evaluate("k => { __game.sim(6, k); }", list(ka))
            self.b.evaluate("k => { __game.sim(6, k); }", list(kb))
            time.sleep(0.004)

    def until(self, page, cond, n=1200, each=None):
        for _ in range(n // 30):
            if each:
                each()
            self.step(30)
            if page.evaluate("() => { const g = __game; return !!(" + cond + "); }"):
                return True
        return False

    def both(self, js):
        return [p.evaluate("() => { const g = __game; " + js + " }") for p in (self.a, self.b)]

    def close(self):
        self.a.close()
        self.b.close()
        assert not self.err, self.err[:4]


@pytest.fixture(scope="module")
def browser():
    if not os.environ.get("BREZH_NOBUILD"):
        subprocess.run(["python3", str(ROOT / "build.py")], check=True, capture_output=True)
    with socket.socket() as s:  # several test processes run side by side, each with its own relay
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    relay = subprocess.Popen(["node", "relay.js"], cwd=ROOT / "server", env={**os.environ, "RATE": "100000", "PORT": str(port)}, stdout=subprocess.DEVNULL)
    try:
        with pw.sync_playwright() as p:
            pool = Browsers(p)
            pool.port = port
            time.sleep(0.5)
            yield pool
            pool.close()
    finally:
        relay.terminate()


@pytest.fixture
def duo(browser):
    d = Duo(browser)
    yield d
    d.close()


LUNA = "const F = g.LUN.F;"


def test_two_ride_the_carousel_and_the_coaster(duo):
    duo.both("g.tp(-47, 0, -47 + 40, 0, 0); g.sim(60);")
    for _ in range(12):  # the host sends its clock now and then, on a busy machine the message comes later
        duo.step(60)
        clocks = duo.both("return g.TT;")
        if abs(clocks[0] - clocks[1]) < 0.4:
            break
    assert abs(clocks[0] - clocks[1]) < 0.4, clocks
    # each sits on the nearest free horse
    duo.both(LUNA + " const h = g.lunHorseAt(2); g.tp(h[0], 0.36, h[2], 0, 0);")
    duo.a.evaluate("() => { const g = __game; g.lunRide('horse'); }")
    duo.step(30)
    duo.b.evaluate("() => { const g = __game; let h = g.lunHorseAt(2); g.tp(h[0], 0.36, h[2], 0, 0); g.lunRide('horse'); if (g.LUN.ride) throw new Error('taken horse'); h = g.lunHorseAt(4); g.tp(h[0], 0.36, h[2], 0, 0); g.lunRide('horse'); }")
    duo.step(30)
    ha, hb = duo.both("return g.LUN.ride === 'horse' ? g.LUN.hi : -1;")
    assert ha >= 0 and hb >= 0 and ha != hb, (ha, hb)
    # the pole of one's own horse is not in the rider's face
    assert min(duo.both("const h = g.lunHorseAt(g.LUN.hi); return Math.hypot(g.camera.position.x - h[0], g.camera.position.z - h[2]);")) > 0.5
    gap = duo.b.evaluate("() => { const g = __game, P = [...g.NET.players.values()][0], h = g.lunHorseAt(P.ride[1]); return [P.A.g.visible, P.sit, Math.hypot(P.A.g.position.x - h[0], P.A.g.position.z - h[2])]; }")
    assert gap[0] and gap[1] and gap[2] < 0.3, gap
    duo.both("g.lunExit();")
    duo.step(20)
    # the train waits for the friend, then both go
    duo.both(LUNA + " g.tp(F.x + 10, 0.5, F.z - 33, 0, 0);")
    duo.step(30)
    duo.a.evaluate("() => __game.lunRide('coaster')")
    duo.step(30)
    duo.b.evaluate("() => __game.lunRide('coaster')")
    duo.step(12)
    assert duo.both("return g.LUN.seat;") == [0, 1]
    duo.step(480)
    s = duo.both("return [g.LUN.ride, g.LUN.s];")
    assert s[0][0] == s[1][0] == "coaster" and s[0][1] > 20 and abs(s[0][1] - s[1][1]) < 6, s


def test_eggs_and_the_rex_are_shared(duo):
    duo.both("const F = { x: 253, z: 153 }; g.tp(F.x, 0, F.z + 30, 0, 0); g.sim(90);")
    duo.step(60)
    duo.a.evaluate("() => { for (const i of [0, 1, 2]) __game.dinEgg(i); }")
    duo.b.evaluate("() => { for (const i of [3, 4]) __game.dinEgg(i); }")
    duo.step(30)
    assert duo.both("return g.DIN.eggs.filter(Boolean).length;") == [5, 5]
    assert duo.until(duo.a, "g.DIN.boss", 900), duo.both("return [g.DIN.rest, g.DIN.go, g.DIN.F.on, g.PL.x, g.PL.z];")
    duo.step(240)
    st = duo.both("g.DIN.me = 99; return [g.DIN.boss && g.DIN.boss.st, g.evFr('dino').id, g.NET.me.id, g.DIN.rex.x, g.DIN.rex.z];")
    assert st[0][0] and st[1][0] and st[0][1] == st[1][1], st
    assert abs(st[0][3] - st[1][3]) < 4 and abs(st[0][4] - st[1][4]) < 4, st
    guest = duo.a if st[0][1] != st[0][2] else duo.b
    hp = duo.both("return g.DIN.boss.hp;")
    guest.evaluate("() => { const g = __game; for (let i = 0; i < 6; i++) g.dinHit(g.DIN.rex.x, g.DIN.rex.y + 3, g.DIN.rex.z, 1, 5); }")
    duo.step(30)
    hp2 = duo.both("return g.DIN.boss.hp;")
    assert hp2[0] < hp[0] - 0.02 and abs(hp2[0] - hp2[1]) < 0.02, (hp, hp2)
    guest.evaluate("() => { const g = __game; for (let i = 0; i < 200; i++) g.dinHit(g.DIN.rex.x, g.DIN.rex.y + 3, g.DIN.rex.z, 1, 5); }")
    assert duo.until(duo.a, "!g.DIN.boss && g.DIN.wins", 300) and duo.b.evaluate("() => __game.DIN.wins") == 1


# every fight goes the same way: A starts it, B joins by standing near, both see one boss, B's hits count, both win
def shared_fight(duo, key, boss, hit, wins, steps=150):
    assert duo.until(duo.b, f"g.EV.f.{key} && g.EV.f.{key}.on && {boss}", 900), (key, duo.both(f"return [g.EV.f.{key} && g.EV.f.{key}.on, !!({boss}), g.MAD.mode, g.PL.x, g.PL.y, g.PL.z];"))
    duo.step(steps)
    duo.until(duo.b, f"!['come', 'wake'].includes(({boss}).st)", 600)
    own = duo.both(f"const p = g.FIGHTS.{key}.on() ? g.FIGHTS.{key}.pos() : null; return [g.EV.f.{key}.id, g.NET.me.id, p, ({boss}).st];")
    assert own[0][0] == own[1][0] and own[0][2] and own[1][2], own
    assert all(abs(x - y) < 6 for x, y in zip(own[0][2][:3], own[1][2][:3])), own
    guest = duo.a if own[0][0] != own[0][1] else duo.b
    before = duo.both(f"return ({boss}).hp;")
    # a shark or a bomb may take the first shots
    for _ in range(6):
        guest.evaluate("() => { const g = __game; " + hit(3) + " }")
        duo.step(24)
        after = duo.both(f"return ({boss}) ? ({boss}).hp : 0;")
        if after[0] < before[0]:
            break
    assert after[0] < before[0] and abs(after[0] - after[1]) < 0.03, (key, before, after)
    for _ in range(30):
        guest.evaluate("() => { const g = __game; if (g.FIGHTS." + key + ".on()) { " + hit(12) + " } }")
        duo.step(12)
        if duo.both(f"return {wins};") == [1, 1]:
            return
    raise AssertionError((key, duo.both(f"return [{wins}, ({boss}) && ({boss}).hp, ({boss}) && ({boss}).st];")))


def test_clown_is_beaten_together(duo):
    duo.both("const N = g.lunNear(0, 0); g.tp(N.x, 0, N.z + 8, 0, 0); g.sim(60); g.LUN.me = 99;")
    duo.a.evaluate("() => { const g = __game; for (const k in g.LUN.got) g.ACTS.ticket(0, k); g.lunStart(); g.LUN.me = 99; }")
    duo.step(12)
    duo.b.evaluate("() => { __game.LUN.me = 99; }")
    shared_fight(duo, "luna", "g.LUN.boss", lambda n: f"g.LUN.me = 99; const B = g.LUN.boss; for (let i = 0; i < {n}; i++) if (B && B.st !== 'friend') g.lunHit(g.LUN.F.x + B.x, B.y + 3, g.LUN.F.z + B.z, 1.5, 5);", "g.LUN.wins")


def test_undersea_together(duo):
    """The second player is somewhere else and comes down by tapping the friend's marker."""
    duo.a.evaluate("() => { const g = __game, N = g.seaNear(0, 0); g.tp(N.x, 0, N.z + 9, 0, 0); g.sim(60); g.seaEnter(); g.sim(700); for (const i of [0, 1, 2]) g.seaPearl(i); }")
    duo.step(30)
    duo.b.evaluate("() => { const g = __game; g.netGoTo([...g.NET.players.values()][0]); }")
    duo.step(30)
    d = duo.b.evaluate("() => { const g = __game, P = [...g.NET.players.values()][0]; return [g.MAD.mode, Math.hypot(P.pos.x - g.PL.x, P.pos.z - g.PL.z), P.A.g.visible, g.SEA.pearls.filter(Boolean).length]; }")
    assert d[0] == "sea" and d[1] < 4 and d[2] and d[3] == 3, d
    duo.both("g.seaLock(); g.seaTp(g.KRK.x + 14, 9, g.KRK.z, 0, 0); g.SEA.rest = 0; g.SEA.me = 99;")
    duo.b.evaluate("() => { const g = __game; for (const i of [3, 4, 5]) g.seaPearl(i); g.SEA.rest = 0; }")
    keep = "() => { const g = __game; g.SEA.me = 99; g.seaTp(g.KRK.x + 14, 9, g.KRK.z, 0, 0); }"
    assert duo.until(duo.a, "g.SEA.boss", 900, lambda: (duo.a.evaluate(keep), duo.b.evaluate(keep)))
    shared_fight(duo, "sea", "g.SEA.boss", lambda n: f"g.SEA.me = 99; for (let i = 0; i < {n}; i++) g.seaHit(g.SEA.F.x + g.KRK.x, g.SEA.F.y + g.SEA.boss.y + 6, g.SEA.F.z + g.KRK.z, 6, 5);", "g.SEA.wins", 260)


def test_metro_and_the_mole_together(duo):
    duo.both("const N = g.metNear(0, 0); g.tp(N.x + 6, 0, N.z + 12, 0, 0); g.sim(60); g.metEnter(); g.sim(10); g.MTR.me = 99;")
    duo.step(30)
    duo.a.evaluate("() => { __game.metBreaker(0); __game.metBreaker(1); }")
    duo.step(30)
    duo.b.evaluate("() => { __game.metBreaker(2); }")
    duo.step(60)
    st = duo.both("return [g.MTR.st, g.MTR.off.filter(Boolean).length];")
    assert st[0] == st[1] and st[0][1] == 3 and st[0][0] in ("power", "wait"), st
    assert duo.until(duo.a, "g.MTR.st === 'wait'", 1200)
    into = "g.tp(g.MTR.T.x, g.MTR.T.y, g.MTR.T.z, 0, 0); g.MTR.me = 99;"
    duo.both(into)
    assert duo.until(duo.b, "g.MTR.st === 'ride'", 600)
    duo.step(480)
    tx = duo.both("g.MTR.me = 99; return [g.MTR.st, g.MTR.tx, g.metAboard()];")
    assert tx[0][0] == tx[1][0] == "ride" and abs(tx[0][1] - tx[1][1]) < 3 and tx[0][2] and tx[1][2], tx
    assert duo.until(duo.a, "g.MTR.st === 'cave'", 3000, lambda: duo.both("g.MTR.me = 99;")), duo.both("return [g.MTR.st, g.MTR.tx];")
    duo.both("g.MTR.me = 999; g.tp(g.MTR.F.x + 470, g.MTR.F.y, g.MTR.F.z - 12, 0, 0);")
    mole(duo)


def mole(duo):
    assert duo.until(duo.b, "g.MTR.boss && g.EV.f.mole && g.EV.f.mole.on", 600)
    duo.step(150)
    own = duo.both("g.MTR.me = 999; return [g.EV.f.mole.id, g.NET.me.id, g.MTR.boss.x, g.MTR.boss.z, g.MTR.boss.st];")
    assert own[0][0] == own[1][0] and abs(own[0][2] - own[1][2]) < 5 and abs(own[0][3] - own[1][3]) < 5, own
    # the owner's mole is nearly beaten, the guest finishes it off
    o, g_ = (duo.a, duo.b) if own[0][0] == own[0][1] else (duo.b, duo.a)
    o.evaluate("() => { __game.MTR.boss.hp = 0.03; }")
    duo.step(24)
    assert g_.evaluate("() => __game.MTR.boss.hp") < 0.05
    g_.evaluate("() => { const g = __game, M = g.MTR; for (let i = 0; i < 12; i++) g.metBossHit(5, M.F.x + M.boss.x, M.F.y + 2, M.F.z + M.boss.z); }")
    duo.step(60)
    assert duo.both("return [g.MTR.wins, g.MTR.st];") == [[1, "won"], [1, "won"]]
    # the line: one goes by train, the other sees it arrive
    duo.both("g.tp(g.MTR.T.x, g.MTR.T.y, g.MTR.T.z, 0, 0);")
    duo.step(12)
    duo.b.evaluate("() => { const g = __game; g.MTR.dest = g.metPlaces().findIndex(p => p.k === 'sea'); g.metGo(); }")
    assert duo.until(duo.a, "g.MTR.st === 'trip'", 300), duo.both("return [g.MTR.st, g.MTR.dest, g.MTR.moving, g.MTR.goK, g.MTR.tx, g.lineTrain(), g.EV.f.metro.id, g.NET.me.id, g.MAD.mode, g.metAboard(), g.metPlaces().map(p => p.k).join()];")
    assert duo.until(duo.a, "g.MTR.st === 'won'", 3600)
    duo.step(30)
    assert duo.both("return [g.lineTrain(), g.metAboard()];") == [["sea", True], ["sea", True]]


def test_square_gifts_and_the_queen_together(duo):
    duo.both("const N = g.squareNear(0, 0); g.tp(N.x, 0, N.z + 27, 0, 0); g.sim(60);")
    # each takes a part of the sacks
    duo.a.evaluate("() => { const g = __game, M = g.squareMem('1,2'); for (const i of [0, 1, 2]) { const K = M.gifts[i]; g.tp(K.at[0], K.at[1], K.at[2], 0, 0); g.sim(1); } const N = g.squareNear(0, 0); g.tp(N.x, 0, N.z + 27, 0, 0); }")
    duo.step(24)
    assert duo.b.evaluate("() => __game.squareMem('1,2').got") == 3
    duo.b.evaluate("() => { const g = __game, M = g.squareMem('1,2'); for (const i of [3, 4]) { const K = M.gifts[i]; g.tp(K.at[0], K.at[1], K.at[2], 0, 0); g.sim(1); } const N = g.squareNear(0, 0); g.tp(N.x, 0, N.z + 27, 0, 0); }")
    assert duo.until(duo.a, "g.SQ.q", 600) and duo.until(duo.b, "g.SQ.q", 300)
    # nobody runs out of hearts while the test waits
    duo.both("g.SQ.q.me = 99;")
    hit = lambda n: f"g.SQ.q.me = 99; for (let i = 0; i < {n}; i++) {{ const D = g.SQ.q, O = D.mirrors[0] || D; g.queenHit(O.x, D.mirrors[0] ? 2 : D.y + 1.8, O.z, 0.4, 12); }}"
    shared_fight(duo, "queen", "g.SQ.q", hit, "g.SQ.wins", 420)


def test_castle_and_the_dragon_together(duo):
    duo.both("const N = g.castleNear(0, 0); g.tp(N.x, 0, N.z, 0, 0); g.sim(90); const C = g.CST.cur, [x, z] = C.toL(-8, 16); g.tp(x, 0.2, z, 0, 0); g.sim(5);")
    duo.a.evaluate("() => { const g = __game; for (const K of g.CST.cur.crystals.slice(0, 2)) g.castleTake(g.CST.cur, K); g.castleGate(g.CST.cur, true); }")
    duo.step(24)
    assert duo.b.evaluate("() => [__game.CST.cur.mem.got.length, __game.CST.cur.mem.gate]") == [2, True]
    n = duo.both("return g.MON.list.filter(M => M.kind === 'knight').length + '/' + g.MON.list.filter(M => M.gh).length;")
    assert n[0] == "4/0" and n[1] == "4/4" or n[0] == "4/4" and n[1] == "4/0", n
    duo.b.evaluate("() => { __game.castleTreasure(__game.CST.cur); }")
    assert duo.until(duo.a, "g.DRG.d", 1200), duo.both("return [g.CST.cur && g.CST.cur.showT, !!g.DRG.d];")
    shared_fight(duo, "dragon", "g.DRG.d", lambda n: f"const D = g.DRG.d; D.me = 99; for (let i = 0; i < {n}; i++) g.drgHurt(0.03, D.x, D.y + 2, D.z, true);", "g.DRG.wins", 360)


def test_giant_is_beaten_and_ridden_together(duo):
    duo.both("const N = g.giantNear(0, 0); g.tp(N.x + 3, 0, N.z + 32, 0, 0); g.sim(70); g.GNT.me = 99;")
    assert duo.until(duo.b, "g.GNT.st === 'walk'", 900, lambda: duo.both("g.GNT.me = 99;")), duo.both("return [g.GNT.st, g.GNT.x, g.GNT.z];")
    duo.step(120)
    p = duo.both("g.GNT.me = 99; return [g.EV.f.giant.id, g.NET.me.id, g.GNT.x, g.GNT.y, g.GNT.z, g.GNT.st];")
    assert p[0][0] == p[1][0] and all(abs(p[0][i] - p[1][i]) < 1.5 for i in (2, 3, 4)), p
    guest = duo.a if p[0][0] != p[0][1] else duo.b
    guest.evaluate("() => { const g = __game; for (const L of g.GNT.legs.slice(0, 2)) for (let i = 0; i < 4; i++) g.giantHit(L.k.x, L.k.y, L.k.z, 0.4, 1); }")
    assert duo.until(duo.a, "g.GNT.st === 'kneel'", 180), duo.both("return [g.GNT.st, g.GNT.legs.map(L => L.hp)];")
    duo.a.evaluate("() => { __game.giantValve(0); __game.giantValve(1); }")
    duo.step(12)
    duo.b.evaluate("() => { __game.giantValve(2); }")
    duo.step(30)
    assert duo.both("return g.GNT.wins;") == [1, 1]
    assert duo.until(duo.a, "g.GNT.st === 'friend'", 900)
    duo.step(30)
    # B steers, A stands on the roof and travels along
    duo.a.evaluate("() => { const g = __game; g.tp(g.GNT.x + 9, g.giantFeet ? g.GNT.y + 22 : 0, g.GNT.z, 0, 0); }")
    duo.step(60)
    up = duo.a.evaluate("() => [__game.giantFeet(), __game.PL.y, __game.GNT.y]")
    x0 = duo.both("return [g.GNT.x, g.GNT.z];")
    duo.b.evaluate("() => __game.giantRide(true)")
    duo.step(420, kb=["KeyW"])
    x1 = duo.both("return [g.GNT.x, g.GNT.z, g.GNT.ride, g.giantFeet() !== null];")
    d = ((x1[0][0] - x0[0][0]) ** 2 + (x1[0][1] - x0[0][1]) ** 2) ** 0.5
    assert d > 12 and abs(x1[0][0] - x1[1][0]) < 3 and x1[1][2] and not x1[0][2], (up, x0, x1)
    assert x1[0][3], (up, x1)


def test_pirates_are_fought_and_sailed_together(duo):
    duo.both("g.tp(50, 0, 42, 0, 0); g.sim(150);")
    duo.a.evaluate("() => { __game.pirAttack(); }")
    assert duo.until(duo.b, "g.PIR.st === 'attack'", 300)
    # sim() outruns the real network, so on a busy machine one packet may be late: the two ships must come together, not at once
    for _ in range(10):
        duo.step(120)
        p = duo.both("g.PIR.me = 99; return [g.EV.f.pirates.id, g.NET.me.id, g.PIR.x, g.PIR.y, g.PIR.z];")
        if same := p[0][0] == p[1][0] and all(abs(p[0][i] - p[1][i]) < 4 for i in (2, 3, 4)):
            break
    assert same, p
    duo.b.evaluate("() => { const g = __game; for (let i = 0; i < 8; i++) g.pirHit(g.PIR.x, g.PIR.y, g.PIR.z, 1, 1); }")
    assert duo.until(duo.a, "g.PIR.st === 'anchor'", 300), duo.both("return [g.PIR.st, g.PIR.hits];")
    assert duo.until(duo.a, "g.PIR.foot && g.PIR.foot.on", 2400)
    duo.step(30)
    climb = "() => { const g = __game, S = g.PIR.foot; g.tp(S.x + 0.5, S.y, S.z + 0.5, 0, 0); g.sim(2); const i = g.pirItem(); if (i) i.act(); return !!i; }"
    assert duo.a.evaluate(climb)
    duo.step(60)
    assert duo.b.evaluate(climb), duo.both("return [g.PIR.st, g.PIR.foot, g.PL.x, g.PL.z];")
    assert duo.until(duo.b, "g.PIR.st === 'sail'", 1500), duo.both("return [g.PIR.st, g.pirFeet()];")
    duo.step(60)
    on = duo.both("g.PIR.me = 99; return [g.pirFeet() !== null, g.PIR.crew.length];")
    assert on[0][0] and on[1][0] and on[0][1] == on[1][1] > 0, on
    for _ in range(40):
        duo.both("g.PIR.me = 99; if (g.PIR.st === 'sail') for (const m of g.PIR.crew) if (m.hp > 0) { const [x, z] = g.pirW(m.x, m.z); g.pirHit(x, g.PIR.y + m.y + 1, z, 0.6, 9); }")
        duo.step(30)
        if duo.both("return g.PIR.st;") == ["duel", "duel"]:
            break
    duo.step(200)
    assert duo.both("g.PIR.me = 99; return g.PIR.st;") == ["duel", "duel"]
    for _ in range(40):
        duo.b.evaluate("() => { const g = __game; if (g.PIR.st === 'duel') for (let i = 0; i < 6; i++) g.pirCapHurt(0.03, g.PIR.x, g.PIR.y + 3, g.PIR.z); }")
        duo.step(12)
        if duo.both("return g.PIR.wins;") == [1, 1]:
            break
    assert duo.both("return [g.PIR.wins, g.PIR.st];") == [[1, "mine"], [1, "mine"]]


def test_monsters_shots_weapons_and_worlds(duo):
    duo.both("const s = g.roadSpot(420, 420); g.tp(s.x, 0, s.z, 0, 0); g.sim(60); g.MON.t = 1e9;")
    duo.a.evaluate("() => { const g = __game; const M = g.monSpawn('snowman', g.PL.x + 9, g.PL.z); M.frozen = 60; g.WPN.i = 1; }")
    duo.step(36)
    s = duo.b.evaluate("() => { const g = __game, M = g.MON.list[0], P = [...g.NET.players.values()][0]; return [g.MON.list.length, !!M && !!M.gh, P.wk, g.MON.kills]; }")
    assert s[0] == 1 and s[1] and s[2] == "gun", s
    duo.b.evaluate("() => { const g = __game, M = g.MON.list[0]; for (let i = 0; i < 4; i++) g.weaponHit(M.x, M.y + 1.4, M.z, 0.4, 1); }")
    duo.step(36)
    assert duo.both("return g.MON.list.length;") == [0, 0]
    assert duo.b.evaluate("() => __game.MON.kills") == s[3] + 1 and duo.a.evaluate("() => __game.MON.kills") == 0
    # a rocket is seen by the friend
    duo.a.evaluate("() => { const g = __game; g.PL.pitch = 0.9; g.WPN.i = 2; g.sim(2); g.wpnPress(); g.wpnRelease(); g.sim(3); }")
    duo.step(6)
    assert duo.b.evaluate("() => __game.WPN.rockets.length") >= 1
    duo.step(150)
    # one goes down to the metro: the figure is gone, the marker says where
    duo.a.evaluate("() => { __game.metEnter(); }")
    duo.step(18)
    m = duo.b.evaluate("() => { const g = __game, P = [...g.NET.players.values()][0]; return [P.A.g.visible, P.mk.textContent, P.mk.style.display]; }")
    assert not m[0] and "в метро" in m[1] and m[2] == "", m


def test_football_two_against_each_other(duo):
    duo.both("const N = g.footNear(0, 0); g.tp(N.x, 0, N.z + 14, 0, 0); g.sim(60);")
    duo.step(30)
    duo.a.evaluate("() => __game.fbJoin(1)")
    duo.step(30)
    duo.b.evaluate("() => __game.fbJoin(2)")
    assert duo.until(duo.b, "g.FB.st === 'play'", 600), duo.both("return [g.FB.st, g.FB.t, g.EV.f.ball && g.EV.f.ball.id];")
    duo.step(12)
    s = duo.both("return [g.FB.m, g.FB.bots.filter(b => b.on).length, g.fbHumans(1), g.fbHumans(2)];")
    assert s == [[1, 4, 1, 1]] * 2, s
    # B takes the ball and owns the match, A sees the same ball
    duo.b.evaluate("() => { const g = __game, F = g.FB; F.h = 0; F.b.x = -20; F.b.z = 0; g.evClaim('ball'); g.tp(F.F.x - 19.2, 0, F.F.z, Math.PI / 2, 0); F.cool = 0; g.sim(4, ['KeyW']); }")
    duo.step(6)
    o = duo.both("return [g.EV.f.ball.id, g.NET.me.id, g.FB.h, g.FB.b.x, g.FB.b.z];")
    assert o[0][0] == o[1][0] == o[1][1] and o[0][2] == o[1][2] == 10 + o[1][1] and abs(o[0][3] - o[1][3]) < 1.2, o
    # and scores: both see the goal and the same score
    duo.b.evaluate("() => { const g = __game, F = g.FB; F.bots[0].z = 9; F.b.x = -27; F.b.z = 0; F.b.y = 0.4; F.st = 'play'; g.fbShot(-22, 1, 0, 0); }")
    assert duo.until(duo.a, "g.FB.sc[1] === 1", 240), duo.both("return [g.FB.sc, g.FB.b, g.FB.st];")
    duo.step(24)
    assert duo.both("return [g.FB.sc[0], g.FB.sc[1]];") == [[0, 1], [0, 1]]
    # the time is over: B's team wins, A's does not
    assert duo.until(duo.a, "g.FB.st === 'play'", 900)
    duo.both("g.FB.clk = 0.2; g.FB.h = 0; g.FB.b.x = 0; g.FB.b.vx = 0;")
    assert duo.until(duo.a, "g.FB.st === 'over'", 240)
    duo.step(30)
    assert duo.both("return [g.FB.wins, g.FB.sc.join()];") in ([[0, "0,1"], [1, "0,1"]],)


def test_friends_see_the_crown_and_the_lightning(duo):
    """Both stand in the museum; a door opened by one is open for the other, crown and sparks are on the friend's figure."""
    duo.both("g.WPN.zap = g.MUS.crown = false; g.MUS.open.crown = false; g.tp(153, 0.3, 192, 0, 0); g.sim(200);")
    duo.a.evaluate("() => { const g = __game; g.tp(g.MUS.F.x, 0.2, g.MUS.F.z + 14, 0, 0); g.MUS.crown = true; g.zapGive(); g.musUnlock('crown'); }")
    duo.b.evaluate("() => { const g = __game; g.tp(g.MUS.F.x, 0.2, g.MUS.F.z + 24, 0, 0); }")
    duo.step(90)
    duo.a.evaluate("() => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'KeyF' })); }")
    seen = duo.until(duo.b, "g.ZAP.friend > 0", 240)
    r = duo.b.evaluate("() => { const g = __game, P = [...g.NET.players.values()][0]; return [!!P.co, P.crown, P.zap, P.w, g.MUS.open.crown, g.MUS.crown]; }")
    assert seen and r == [True, True, True, "sword", True, False], (seen, r)
    duo.a.evaluate("() => { __game.MUS.crown = false; }")
    duo.step(60)
    assert duo.b.evaluate("() => ![...__game.NET.players.values()][0].co")


def test_friends_ride_and_fly_in_one_car(duo):
    """A friend sits down next to the driver, flies along, and takes the wheel when the driver gets out."""
    duo.both("g.PIR.rest = 1e9; g.MAD.strikeT = g.MAD.dropT = g.MET.t = g.TOR.t = g.QUAKE.t = g.BOSS.rest = 1e9; g.tp(20, 0, 46, 0, 0); g.sim(60);")
    duo.a.evaluate("() => { const g = __game; const C = [...g.CARS.values()].find(c => c.spec.kind === 'fly'); g.tp(C.b.position.x + 2, 0, C.b.position.z, 0, 0); g.sim(3); g.enterCar(C); }")
    duo.step(60)
    r = duo.b.evaluate("""() => { const g = __game, P = [...g.NET.players.values()][0], p = g.CARS.get(P.car).b.position; g.tp(p.x + 2.5, 0, p.z, 0, 0); g.sim(3);
      const it = g.paxItem(), label = it && it.label(); if (it) it.act(); g.sim(3); return [label, g.PAX.on === P.id, g.PAX.seat, !!g.DRIVE.car]; }""")
    assert r[0] and r[0].startswith("Сесть к другу") and r[1:] == [True, 1, False], r
    # up and away together, far beyond the blocks around home
    duo.step(480, ka=["Space"])
    duo.step(600, ka=["KeyW", "ShiftLeft"])
    a, b = duo.both("const P = [...g.NET.players.values()][0], C = g.DRIVE.car || g.CARS.get(P.car), p = C.b.position; return { p: [p.x, p.y, p.z], me: [g.PL.x, g.PL.z], cam: Math.hypot(g.camera.position.x - p.x, g.camera.position.y - p.y, g.camera.position.z - p.z), seen: P.A.g.visible, at: P.A.g.position.toArray() };")
    assert a["p"][1] > 5 and abs(a["p"][0] - 20) + abs(a["p"][2] - 46) > 100, a
    assert sum((x - y) ** 2 for x, y in zip(a["p"], b["p"])) ** 0.5 < 6 and b["cam"] < 20, (a, b)
    assert a["seen"] and sum((x - y) ** 2 for x, y in zip(a["p"], a["at"])) ** 0.5 < 2.5, a
    # the driver jumps out in the air: the passenger drives on, and the driver can sit down behind him
    y0 = b["p"][1]
    duo.a.evaluate("() => __game.exitCar()")
    assert duo.until(duo.b, "g.DRIVE.car && !g.PAX.on", 240)
    duo.step(90, kb=["Space"])
    assert duo.b.evaluate("() => __game.DRIVE.car.b.position.y") > y0 - 6
    duo.a.evaluate("() => { const g = __game; g.netGoTo([...g.NET.players.values()][0]); }")
    duo.step(30)
    assert duo.both("return [!!g.PAX.on, !!g.DRIVE.car, [...g.CARS.values()].filter(C => C.spec.kind === 'fly' && Math.hypot(C.b.position.x - g.PL.x, C.b.position.z - g.PL.z) < 9).length];") == [[True, False, 1], [False, True, 1]]
    # and gets off with the same key
    duo.a.evaluate("() => __game.useHover()")
    duo.step(30)
    assert duo.both("return [g.PAX.on, !!g.DRIVE.car];") == [[0, False], [0, True]]


def test_two_at_one_wheel_and_on_one_dinosaur(duo):
    duo.both("g.tp(20, 0, 46, 0, 0); g.sim(60);")
    duo.both("const C = [...g.CARS.values()].filter(c => !c.spec.kind).sort((a, b) => a.spec.id < b.spec.id ? -1 : 1)[0]; g.tp(C.b.position.x + 2, 0, C.b.position.z, 0, 0); g.sim(3); g.enterCar(C);")
    duo.step(90)
    s = duo.both("return [!!g.DRIVE.car, !!g.PAX.on];")
    assert s == [[True, False], [False, True]], s
    duo.b.evaluate("() => __game.useHover()")
    duo.a.evaluate("() => __game.exitCar()")
    duo.step(30)
    duo.both("const N = g.dinNear(0, 0); g.tp(N.x + 12, 0, N.z + 10, 0, 0); g.sim(90);")
    duo.a.evaluate("() => { const g = __game; g.dinRide(g.DIN.trike); }")
    duo.step(60)
    assert duo.b.evaluate("() => { const g = __game, P = [...g.NET.players.values()][0]; g.paxSit(P); return !!g.PAX.on; }")
    duo.step(200, ka=["KeyW"])
    d = duo.both("const P = [...g.NET.players.values()][0], D = g.DIN.trike; return [Math.hypot(D.x - g.PL.x, D.z - g.PL.z), P.sit, P.A.g.visible, Math.hypot(P.A.g.position.x - D.x, P.A.g.position.z - D.z)];")
    assert all(q[0] < 3 and q[1] and q[2] and q[3] < 2 for q in d), d
    duo.a.evaluate("() => __game.dinRide(null)")
    assert duo.until(duo.b, "g.DIN.ride === g.DIN.trike", 240)


def test_friends_see_each_others_pets(duo):
    duo.both("g.tp(20, 0, 46, 0, 0); g.sim(30);")
    duo.a.evaluate("() => { const g = __game; g.petTame(g.PET.list[1]); g.petTame(g.PET.list[5]); }")
    duo.step(240)
    r = duo.b.evaluate("""() => { const g = __game, M = [...g.PET.far.values()][0]; return M ? [...M.m.values()].map(A => [A.S.id, A.P.g.visible, A.P.collar.visible, Math.hypot(A.x - g.PL.x, A.z - g.PL.z) < 6]) : []; }""")
    assert sorted(r) == [["belka", True, True, True], ["ryzhik", True, True, True]], r
    # they stay outside while the owner drives, and come back
    duo.a.evaluate("() => { const g = __game; const C = [...g.CARS.values()].find(c => !c.spec.kind); g.enterCar(C); }")
    duo.step(60)
    assert duo.b.evaluate("() => [...[...__game.PET.far.values()][0].m.values()].filter(A => A.P.g.visible).length") == 0


def test_friends_see_the_stick_and_the_catch(duo):
    duo.both("g.tp(20, 0, 46, 0, 0); g.sim(30);")
    duo.a.evaluate("() => { const g = __game; g.petTame(g.PET.list[5]); }")
    duo.step(180)
    duo.a.evaluate("() => { const g = __game; g.PL.yaw = -Math.PI / 2; g.PL.pitch = 0.1; g.sim(2); g.ppThrow(); }")
    seen = set()
    for _ in range(40):
        duo.step(12)
        r = duo.b.evaluate("() => { const g = __game, M = [...g.PET.far.values()][0], A = M && M.m.get(5); return [g.PP.far.size, !!A && A.P.stick.visible]; }")
        seen |= ({"fly"} if r[0] else set()) | ({"mouth"} if r[1] else set())
        if len(seen) == 2:
            break
    assert seen == {"fly", "mouth"}, seen


def test_an_experiment_runs_for_everybody(duo):
    duo.both("const N = g.labNear(0, 0), P = g.LAB_POS.foam; g.tp(N.x + P.x, 0, N.z + P.z + P.s * 9.8, P.s > 0 ? 0 : Math.PI, 0); g.sim(90);")
    duo.a.evaluate("() => __game.labItem().act()"); duo.step(60)
    r = duo.b.evaluate("() => { const S = __game.LAB.S.foam; return [S.n, S.t < 5, __game.LAB.done.size]; }")
    assert r == [1, True, 0], r
