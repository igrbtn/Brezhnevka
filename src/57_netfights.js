// ===== what of every event goes over the network: see 57_netev.js for the rules =====
// key: the same place for everybody (null: not here). o: the object with st, t, T, hp. go: enter a state. get/set: what the state alone does not tell. pos/put: where the body is.
const evBox = (F, r) => !MAD.mode && !LOC.inSec && Math.hypot(PL.x - F.x, PL.z - F.z) < r;
const evXZ = (p) => Math.hypot(p[0] - PL.x, p[2] - PL.z);
const evFollow = (k) => { const F = EV.f[k]; return !!F && !!F.id && F.id !== NET.me.id && EV.now - F.t < 2.5; };
const evBits = (a) => a.reduce((s, v, i) => s | (v ? 1 << i : 0), 0);
// the owner is out of the fight, but friends are still in it: they go on
function evYield(k) { const F = EV.f[k]; if (!F || !evOn() || F.id !== NET.me.id) return false; const q = [...F.in].find(([id, tm]) => EV.now - tm < 3 && evPl(id)); if (!q) return false; F.id = q[0]; F.t = EV.now; EV.out.push(['o', k, F.w, q[0]]); return true; }
const FIGHTS = {
  // whoever touches the ball runs the match
  ball: {
    world: (P) => FB.F.on && !P.mode && Math.hypot(P.pos.x - FB.F.x, P.pos.z - FB.F.z) < 60, hold: () => true, key: () => FB.F.on ? FB.key : null, on: () => FB.F.on && !MAD.mode && evXZ([FB.F.x, 0, FB.F.z]) < 60, o: () => FB,
    slow: () => FB.st === 'idle' && !FB.h && !FB.b.vx && !FB.b.vz, go: (st, T, s) => fbGo(st, T, s), get: () => fbGet(), set: (x) => fbNet(x)
  },
  dino: {
    key: () => DIN.g && DIN.F.on ? DIN.key : null, on: () => !!DIN.boss, o: () => DIN.boss, near: () => evBox(DIN.F, 48) && PL.y < 40,
    start: () => { if (DIN.ride === DIN.rex) dinRide(null); DIN.eggs.fill(true); DIN.go = false; dinStart(); }, go: (st, T) => { dinDo(st, T); if (st !== 'wake') DIN.open = true; },
    get: () => { const B = DIN.boss; return [B.n, r2(B.ax || 0), r2(B.az || 0), r2(B.jx || 0), r2(B.jz || 0)]; }, set: (x) => { const B = DIN.boss; B.n = x[0]; B.ax = x[1]; B.az = x[2]; if (x[3]) { B.jx = x[3]; B.jz = x[4]; } dinHud(); },
    pos: () => { const D = DIN.rex; return [D.x, D.y, D.z, D.a]; }, put: (p) => { const D = DIN.rex; [D.x, D.y, D.z, D.a] = p; },
    hit: (x, y, z, dmg, ram) => dinBossHit(dmg, x, y, z, !!ram), win: () => { const B = DIN.boss, D = DIN.rex; B.st = 'idle'; B.hp = 1e-6; dinBossHit(5, D.x, 3, D.z); }
  },
  luna: {
    key: () => LUN.g && LUN.F.on ? LUN.key : null, on: () => !!LUN.boss && LUN.boss.st !== 'friend', o: () => LUN.boss, near: () => evBox(LUN.F, 50) && !LUN.ride && PL.y < 30, start: () => lunStart(), go: (st, T) => lunDo(st, T),
    get: () => { const B = LUN.boss; return [B.n, evBits(B.bal), r2(B.wave || 0), r2(B.wx || 0), r2(B.wz || 0), B.k || 0, r2(B.jx || 0), r2(B.jz || 0), r2(B.tx || 0), r2(B.tz || 0)]; },
    set: (x) => { const B = LUN.boss; B.n = x[0]; B.bal.forEach((v, i) => { if (!(x[1] >> i & 1)) B.bal[i] = 0; }); if (x[2] && !B.wave) B.wh = false; if (x[2]) { B.wave = x[2]; B.wx = x[3]; B.wz = x[4]; } B.k = x[5]; [B.jx, B.jz, B.tx, B.tz] = x.slice(6); lunHud(); },
    pos: () => { const B = LUN.boss; return [B.x, B.y, B.z, B.a]; }, put: (p) => { const B = LUN.boss; [B.x, B.y, B.z, B.a] = p; },
    hit: (x, y, z, dmg, i) => { const B = LUN.boss; if (dmg >= 0) lunBossHit(dmg, x, y, z); else if (B.st === 'air') B.bal[i] = 0; }, win: () => { const B = LUN.boss; B.hp = 1e-6; lunBossHit(5, LUN.F.x + B.x, 3, LUN.F.z + B.z); }
  },
  sea: {
    key: () => inSea() ? 's' : null, on: () => !!SEA.boss, o: () => SEA.boss, near: () => SEA.wet && Math.hypot(PL.x - SEA.F.x - KRK.x, PL.z - SEA.F.z - KRK.z) < 46, start: () => { SEA.pearls.fill(true); seaStart(); }, go: (st, T) => { seaDo(st, T); if (st === 'slam') SEA.boss.L = []; },
    get: () => { const B = SEA.boss, L = []; SEA.K.arm.forEach((A, i) => { if (A.st) L.push([i, A.st, r2(A.tx || 0), r2(A.ty || 0), r2(A.tz || 0)]); }); return [B.n, B.down, r2(B.h || 0), L]; },
    set: (x) => { const B = SEA.boss; B.n = x[0]; B.down = x[1]; if (x[2]) B.h = x[2]; const S = new Map(x[3].map(q => [q[0], q])); SEA.K.arm.forEach((A, i) => { const q = S.get(i), st = q ? q[1] : 0; if (A.st !== st) { A.st = st; A.t = 0; A.k = st === 2 ? 1 : 0; if (!st) A.hp = 1; } if (q) { A.tx = q[2]; A.ty = q[3]; A.tz = q[4]; } }); if (B.st === 'slam') { B.L = SEA.K.arm.filter(A => A.st === 1).slice(0, 3); B.f = 1; } seaHud(); },
    pos: () => [KRK.x, SEA.boss.y, KRK.z, SEA.boss.a], put: (p) => { SEA.boss.y = p[1]; SEA.boss.a = p[3]; },
    hit: (x, y, z, dmg) => seaBossHit(dmg, x, y, z), win: () => { SEA.boss.st = 'idle'; SEA.boss.hp = 1e-6; seaBossHit(5, SEA.F.x + KRK.x, SEA.F.y + 4, SEA.F.z + KRK.z); }
  },
  mole: {
    key: () => inMetro() ? 'b' : null, on: () => !!MTR.boss && MTR.boss.st !== 'dead', o: () => MTR.boss, near: () => inMetro() && MTR.st !== 'won', start: () => { metBossBuild(); MTR.me = 5; metBossDo('come', 1.8); metDo('boss'); }, go: (st, T) => { const B = MTR.boss; B.ln.visible = B.w.visible = false; metBossDo(st, T); },
    get: () => [MTR.boss.n, MTR.boss.call, evBits(MTR.pil.map(P => P.on))], set: (x) => { const B = MTR.boss; B.n = x[0]; B.call = x[1] || 0; MTR.pil.forEach((P, i) => { if (P.on && P.v >= 1 && !(x[2] >> i & 1)) { P.on = false; P.bt = 0; } }); metHud(); },
    pos: () => { const B = MTR.boss; return [B.x, B.y, B.z, B.a]; }, put: (p) => { const B = MTR.boss; [B.x, B.y, B.z, B.a] = p; }, hit: (x, y, z, dmg) => metBossHit(dmg, x, y, z), win: () => metWin()
  },
  // the train and the state of the whole metro
  metro: {
    world: (P) => P.mode === 'metro', hold: () => true, claim: (st) => st === 'ride' || st === 'trip' || st === 'boss', rank: () => ({ dark: 1, power: 2, wait: 3, ride: 4, cave: 5, boss: 6, won: 7, trip: 8 }[MTR.st] || 0),
    key: () => inMetro() ? 'm' : null, on: () => inMetro(), o: () => MTR,
    go: (st) => { if ((st === 'won' || st === 'trip') && !LINE.st.length) { lineInit(); linePlace(); MTR.lift.visible = true; } if (st === 'boss' && !MTR.boss) { metBossBuild(); MTR.me = 5; metBossDo('come', 1.8); } if (st !== 'dark') MTR.off.fill(true); metDo(st); },
    get: () => [r2(MTR.tx), r2(MTR.tv), MTR.moving || 0, r2(MTR.vm || 0), MTR.goK || '', evBits(MTR.off), MTR.dest || 0],
    set: (x, s, fresh) => {
      MTR.moving = x[2]; if (x[3]) MTR.vm = x[3]; if (x[4]) MTR.goK = x[4]; MTR.off.forEach((v, i) => { if (!v && x[5] >> i & 1) MTR.off[i] = true; }); if (MTR.dest !== x[6]) { MTR.dest = x[6]; metScreen(); }
      const d = x[0] + x[2] * x[1] * 0.07 - MTR.tx; if (Math.abs(d) > 25) metPlace(d); else if (Math.abs(d) > 0.2) metPlace(d * (x[2] ? 0.2 : 0.5)); if (x[2]) MTR.tv += (x[1] - MTR.tv) * 0.3;
      // whoever comes down later is taken to the others
      if (fresh && ['ride', 'cave', 'boss'].includes(MTR.st)) { tp(MTR.T.x, MTR.T.y, MTR.T.z, PL.yaw, 0); PL.ground = true; metFlash(); }
    }
  },
  dragon: {
    key: () => { const C = DRG.d ? DRG.d.C : CST.cur; return C ? C.B.key : null; }, on: () => !!DRG.d && DRG.d.st !== 'die' && DRG.d.st !== 'gone', o: () => DRG.d, near: () => !!CST.cur && CST.cur.up && !DRG.d && !LOC.inSec,
    start: () => { const C = CST.cur; C.foe = 0; if (!C.mem.gate) castleGate(C, true); drgStart(C); }, go: (st, T) => { drgDo(st, T); DRG.d.spin = 0; }, free: (st) => st === 'fly',
    get: () => { const D = DRG.d, q = D.to || [0, 0]; return [r2(q[0]), r2(q[1]), r2(D.a), r2(D.strike || 0), D.shots, r2(D.shotT), D.acts, D.pat || 0, r2(D.breathA)]; },
    set: (x) => { const D = DRG.d; D.to = [x[0], x[1]]; D.a = x[2]; if (x[3]) D.strike = x[3]; if (Math.abs(D.shotT - x[5]) > 0.4) { D.shots = x[4]; D.shotT = x[5]; } D.acts = x[6]; D.pat = x[7]; D.took = 0; D.breathA = x[8]; drgHud(); },
    pos: () => { const D = DRG.d; return [D.x, D.y, D.z, D.ry]; }, put: (p) => { const D = DRG.d; [D.x, D.y, D.z, D.ry] = p; },
    hit: (x, y, z, d, crit, fall) => { const D = DRG.d, air = D.st === 'fly'; drgHurt(d, x, y, z, !!crit); if (fall && air && DRG.d && D.st === 'fly') { drgRoar(0.7); drgLand(true); } }, win: () => drgWin()
  },
  queen: {
    key: () => { const S = SQ.q ? SQ.q.S : SQ.cur; return S ? Math.floor(S.x / BLOCK) + ',' + Math.floor(S.z / BLOCK) : null; }, on: () => !!SQ.q && SQ.q.st !== 'melt' && SQ.q.st !== 'gone', o: () => SQ.q, near: () => !!SQ.cur && !SQ.q && !MAD.mode && !LOC.inSec && !(SQ.cur.show > 0),
    start: () => { const S = SQ.cur; S.mem.got = SQ.N; for (const G of S.mem.gifts) G.on = false; queenStart(S); }, go: (st, T) => { const D = SQ.q; queenDo(st, T); if (st === 'shield') D.msync = false; else for (const O of [...D.mirrors]) { D.mirrors.splice(D.mirrors.indexOf(O), 1); scene.remove(O.m); } D.P.ice.visible = st === 'shield'; },
    get: () => { const D = SQ.q; return [D.pat, D.wards, D.wv || 0, r2(D.a), D.mirrors.map(O => [r2(O.x), r2(O.z)])]; },
    set: (x) => {
      const D = SQ.q; D.pat = x[0]; D.wards = x[1]; D.wv = x[2]; D.a = x[3]; const L = x[4]; queenHud(); if (D.st !== 'shield' || !D.mirrors.length) return;
      if (!D.msync && L.length) { D.msync = true; D.mirrors.forEach((O, i) => { const q = L[i]; if (!q) return; O.x = q[0]; O.z = q[1]; O.a = Math.atan2(D.S.x - O.x, D.S.z - O.z); O.m.position.x = O.x; O.m.position.z = O.z; }); }
      if (D.msync && L.length) for (const O of [...D.mirrors]) if (!L.some(q => Math.hypot(q[0] - O.x, q[1] - O.z) < 0.6)) mirrorBreak(D, O);
    },
    pos: () => { const D = SQ.q; return [D.x, D.y, D.z, D.ry]; }, put: (p) => { const D = SQ.q; [D.x, D.y, D.z, D.ry] = p; }, hit: (x, y, z, r, dmg) => { if (r < 0) queenHurt(dmg, x, y, z); else queenHit(x, y, z, r, dmg); }, win: () => queenWin()
  },
  // the walking house and the ship are always somewhere: whoever fights or steers decides, else the first who sees them
  giant: {
    key: () => 'g', far: (s) => evXZ(s[4]) > 330, rank: () => GNT.ride ? 5 : giantAwake() ? 3 : GNT.st === 'friend' ? 2 : 1, slow: () => !GNT.ride && (GNT.st === 'sleep' || GNT.st === 'friend'), hold: () => GNT.ride || GNT.st !== 'walk',
    on: () => !!GNT.g && !MAD.mode && (GNT.ride || evFollow('giant') || Math.hypot(PL.x - GNT.x, PL.z - GNT.z) < (giantAwake() ? 200 : 84)), o: () => GNT, near: () => !!GNT.g && !MAD.mode, start: () => { evFr('giant').id = -1; evFr('giant').t = EV.now; },
    claim: (st) => st === 'wake', go: (st, T, s) => { const H = s[5][0]; if (GNT.home.x !== H[0] || GNT.home.z !== H[1]) giantReset({ x: H[0], z: H[1] }); if (GNT.ride && st !== 'friend') giantRide(false); if (st === 'wake' || GNT.me <= 0) GNT.me = 5; if (st === 'friend') giantClear(); giantDo(st, T); GNT.did = false; giantHud(); },
    get: () => [[GNT.home.x, GNT.home.z], r2(GNT.vx), r2(GNT.vz), GNT.legs.map(L => r2(L.hp)), evBits(GNT.off), GNT.out ? 1 : 0, r2(GNT.shakeT || 0)],
    set: (x) => { GNT.vx = x[1]; GNT.vz = x[2]; GNT.legs.forEach((L, i) => { L.hp = x[3][i]; }); GNT.off.forEach((v, i) => { if (!v && x[4] >> i & 1) { GNT.off[i] = true; GNT.boilers[i].spin = 1.4; } else if (v && !(x[4] >> i & 1)) GNT.off[i] = false; }); GNT.out = !!x[5]; GNT.shakeT = Math.max(x[6], 0.3); giantHud(); },
    pos: () => [GNT.x, GNT.y, GNT.z, 0], put: (p) => { const h = giantFeet(), dx = p[0] - GNT.x, dy = p[1] - GNT.y, dz = p[2] - GNT.z; giantMove(dx, dy, dz); giantCarry(dx, dy, dz, h); }, hit: (x, y, z, r, dmg) => giantHit(x, y, z, r + 0.6, dmg)
  },
  pirates: {
    key: () => 'p', far: (s) => evXZ(s[4]) > 420, rank: () => PIR.ride ? 5 : pirFight() ? 3 : PIR.st === 'mine' ? 2 : 1, slow: () => !PIR.ride && !pirFight(), hold: () => PIR.ride || PIR.climb !== 0 || PIR.st !== 'duel' && PIR.st !== 'sail' && PIR.st !== 'attack',
    on: () => !!PIR.g && !!PIR.home && !MAD.mode, o: () => PIR, claim: (st) => st === 'attack' || st === 'sail',
    go: (st, T, s) => {
      if (PIR.ride && st !== 'mine') pirRide(false); if (st === 'attack') PIR.hits = 0; if (PIR.me <= 0 || st === 'attack') PIR.me = 5; if ((st === 'far' || st === 'mine') && PIR.st !== 'mine') pirClear();
      if (st === 'sail') { if (!PIR.crew.length) pirCrew(); if (!WPN.list.includes('sword')) swordGive(); } if (st === 'duel' && !PIR.cap) { for (const m of PIR.crew) { m.hp = 0; m.st = 'gone'; m.m.g.visible = false; } pirCapCome(); } pirDo(st); if (st !== 'far' && st !== 'mine' && !s[5][4]) PIR.foot = null;
    },
    get: () => { const Q = PIR.foot, D = PIR.cap; return [r2(PIR.vx), r2(PIR.vy), r2(PIR.vz), r2(PIR.wy), Q ? [r2(Q.x), r2(Q.y), r2(Q.z), r2(Q.yaw), Q.on ? 1 : 0] : 0, PIR.hits, PIR.crew.map(m => [r2(m.x), r2(m.z), r2(m.hp)]), D ? [D.st, r2(D.t), r2(D.T || 1), r3(D.hp), r2(D.x), r2(D.y), r2(D.z), r2(D.a), D.n, D.combo] : 0, [r2(PIR.home.x), r2(PIR.home.z), r2(PIR.a)]]; },
    set: (x) => {
      PIR.vx = x[0]; PIR.vy = x[1]; PIR.vz = x[2]; PIR.wy = x[3]; const q = x[4], S = PIR.foot; if (q) { if (!S || Math.hypot(S.x - q[0], S.z - q[2]) > 0.3) PIR.foot = { x: q[0], y: q[1], z: q[2], yaw: q[3], on: !!q[4] }; else { S.on = !!q[4]; S.yaw = q[3]; } } else if (!PIR.climb) PIR.foot = null;
      PIR.hits = x[5]; PIR.crew.forEach((m, i) => { const c = x[6][i]; if (!c || m.st === 'over' || m.st === 'gone') return; m.x += (c[0] - m.x) * 0.5; m.z += (c[1] - m.z) * 0.5; m.y = pirDeck(m.x, m.z, m.y + 0.5) ?? m.y; m.hp = c[2]; if (m.hp <= 0) { m.st = 'over'; m.t = 0; m.vy = 6; m.side = Math.sign(m.z) || 1; } });
      const D = PIR.cap, c = x[7]; if (D && c) { D.hp = c[3]; if (D.st !== c[0] && !(D.t < 0.35 && c[0] !== 'stun')) { if (c[0] === 'jump') { D.x0 = D.x; D.y0 = D.y; D.z0 = D.z; } D.st = c[0]; D.t = c[1]; D.T = c[2]; if (c[0] !== 'jump') PIR.spot.visible = false; } if (D.st !== 'jump' && D.st !== 'come') { D.x += (c[4] - D.x) * 0.5; D.y = c[5]; D.z += (c[6] - D.z) * 0.5; } D.n = c[8]; D.combo = c[9]; if (D.x1 === undefined) { D.x0 = D.x1 = D.x; D.y0 = D.y1 = D.y; D.z0 = D.z1 = D.z; } }
      const H = x[8]; PIR.a = H[2]; if (Math.hypot(PIR.home.x - H[0], PIR.home.z - H[1]) > 1) PIR.home = { x: H[0], z: H[1] }; pirHud();
    },
    pos: () => [PIR.x, PIR.y, PIR.z, PIR.yaw], put: (p, dt) => { const v = [PIR.vx, PIR.vy, PIR.vz, PIR.wy], k = 1 / dt; PIR.vx = (p[0] - PIR.x) * k; PIR.vy = (p[1] - PIR.y) * k; PIR.vz = (p[2] - PIR.z) * k; PIR.wy = angTo(PIR.yaw, p[3]) * k; pirMove(dt); [PIR.vx, PIR.vy, PIR.vz, PIR.wy] = v; },
    hit: (x, y, z, r, dmg) => { if (r >= 0) pirHit(x, y, z, r + 0.6, dmg); else if (PIR.cap && PIR.cap.st !== 'over') { if (r === -2) { PIR.cap.combo = 0; pirCapDo(PIR.cap, 'stun', 1); } else pirCapHurt(dmg, x, y, z); } }, win: () => { if (PIR.cap && PIR.cap.st !== 'over') { PIR.cap.hp = 1e-6; pirCapHurt(1, PIR.x, PIR.y + 3, PIR.z); } }
  }
};
const evCastle = (key) => { const B = blocks.get(key); return B && B.castle || null; };
const evCMem = (key) => { let m = CST.st.get(key); if (!m) CST.st.set(key, m = { got: [], gate: false, won: CST.won.has(key) }); return m; };
const ACTS = {
  pets: (w, L) => petNet(w, L),
  toy: (w, v) => ppNet(w, v),
  lab: (w, k, n) => { if (LAB.g && LAB.F.on && LAB_IDS.includes(k)) labDo(k, n, false); },
  sat: (w) => { const P = evPl(EV.from); if (P && w === NET.me.id) { toast(t('pass.with', { nick: nickOf(P) }), 3); sfx('ding'); } },
  clk: (w, v) => { if (EV.from === NET.host && Number.isFinite(v) && Math.abs(TT - v) > 0.25) TT = v; },
  egg: (w, i) => { if (!DIN.wins && i >= 0 && i < 5) dinEgg(i); },
  pearl: (w, i) => { if (SEA.wins || !(i >= 0 && i < 6)) return; if (SEA.g) seaPearl(i); else SEA.pearls[i] = true; },
  museum: (w, k) => musUnlock(k),
  ticket: (w, k) => { if (!LUN.wins && k in LUN.got) lunTicket(k); },
  power: (w, i) => { if (MTR.wins || !(i >= 0 && i < 3)) return; if (inMetro() && MTR.st === 'dark') metBreaker(i); else MTR.off[i] = true; },
  mole: (w, tag) => { const m = inMetro() && MTR.list.find(q => q.tag === tag && q.st !== 'dead'); if (m) metMoleHit(m, 99, m.F.x + m.x, m.F.y + m.y + 0.6, m.F.z + m.z); },
  gift: (w, i) => { if (!/^-?\d+,-?\d+$/.test(w)) return; const m = squareMem(w), G = m.gifts[i]; if (!G || !G.on || m.won) return; G.on = false; m.got++; toast(t(m.got < SQ.N ? 'square.got' : 'square.all', { n: m.got, m: SQ.N }), 4); },
  gate: (w, open = true) => { const C = evCastle(w), m = evCMem(w); if (m.gate === !!open) return; if (C && C.gate) castleGate(C, !!open); else m.gate = !!open; },
  crystal: (w, i) => { const C = evCastle(w), m = evCMem(w); if (m.got.includes(i)) return; const K = C && C.crystals.find(q => q.i === i); if (K) castleTake(C, K); else if (i >= 0 && i < 3) m.got.push(i); },
  secret: (w, v) => { const C = evCastle(w); if (C && C.secret) C.secret.target = C.secT = v ? 1 : 0; },
  chest: (w) => { const C = evCastle(w); if (C && C === CST.cur && !DRG.d) castleTreasure(C); },
  valve: (w, i) => { if (evFr('giant').on && giantAwake()) giantValve(i); },
  rk: (w, p, v, tm, k, hue, fuse) => { if (!Array.isArray(p) || !Array.isArray(v) || Math.hypot(p[0] - PL.x, p[2] - PL.z) > 260 || !evPl(EV.from) || !evWith(evPl(EV.from))) return; const d = new THREE.Vector3(...v), s = d.length() || 1, R = rocketFire(new THREE.Vector3(...p), d.multiplyScalar(1 / s), s, k === 2 ? 2 : 1); R.ghost = true; R.t = tm; R.hue = hue; R.fuse = fuse; },
  mh: (w, id, own, d, ice) => { if (own !== NET.me.id) return; const M = MON.list.find(q => !q.gh && q.id === id); if (!M) return; M.by = EV.from; if (ice) M.frozen = 3; monHurt(M, d); M.by = 0; },
  md: (w, id, by) => { const M = MON.list.find(q => q.gh === EV.from && q.id === id); if (M) monGone(M); if (by === NET.me.id) { MON.kills++; localStorage.setItem('brezh.kills', MON.kills); toast(t('mon.kill', { n: MON.kills }), 1.6); } }
};
