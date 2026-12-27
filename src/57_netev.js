// ===== shared events: fights, rides, moving places and progress that a whole room sees alike =====
// A fight (or a thing that moves by itself) has one owner: the owner's copy decides where the boss is, what it does and how much health is left.
// Everybody else runs the same code for effects and for the hits on themselves, and is corrected by snapshots ten times a second.
// One-off things (an egg found, a valve closed) are "acts": everyone performs them on their own copy.
// EV itself is in 00_core.js, because toast() asks it to keep quiet while old progress is replayed.
const evOn = () => !!NET.room && !!NET.me && NET.players.size > 0;
const evSend = (e) => { if (evOn()) EV.out.push(e); };
const evPl = (id) => NET.players.get(id);
const evFr = (k) => EV.f[k] || (EV.f[k] = { on: false, id: 0, t: 0, s: null, p: null, st: null, loc: 0, rest: 0, hand: 14, tick: 0, in: new Map() });
const evMode = () => MAD.mode || 0;
const evWith = (P) => P.init && (P.mode || 0) === evMode();
// friends that share the place with me, nearest first
function evFriends(r = 1e9) { return evOn() ? [...NET.players.values()].filter(P => evWith(P) && Math.hypot(P.pos.x - PL.x, P.pos.z - PL.z) < r) : []; }
// of the players in one place only one lets the snowmen and knights out
const evLead = (r = 90) => !evFriends(r).some(P => P.id < NET.me.id);
const evTag = (k, i) => evFriends().some(P => P.ride && P.ride[0] === k && (i === undefined || P.ride[1] === i));

// ---------- acts ----------
function evAct(name, w, ...v) { if (evOn() && !EV.remote) EV.out.push(['a', name, w, ...v]); }
function evRunAct(e, from, quiet) {
  const f = ACTS[e[1]]; if (!f) return; EV.remote = true; EV.quiet = !!quiet; EV.from = from;
  try { f(e[2], ...e.slice(3)); } finally { EV.remote = EV.quiet = false; EV.from = 0; }
}

// ---------- fights ----------
// true: the hit goes to the owner of the fight, the caller does nothing more
function evHit(k, x, y, z, ...a) {
  const F = EV.f[k]; if (!F || !evOn() || EV.force || !F.on || !F.id || F.id === NET.me.id) return false;
  EV.out.push(['h', k, F.w, r2(x), r2(y), r2(z), ...a.map(v => typeof v === 'number' ? r2(v) : v)]);
  burst(x, y, z, 8, 'spark', 0.7); tone(420, 0.07, 0.05, 'square'); return true;
}
const evGuest = (k) => { const F = EV.f[k]; return !!F && evOn() && F.on && !!F.id && F.id !== NET.me.id; };
// a victory: everyone who was in the fight gets it
function evWon(k) { const F = evFr(k); F.won = true; if (evOn() && !EV.force) EV.out.push(['w', k, F.w || FIGHTS[k].key()]); }
// whoever steers or pulls the lever takes the thing over
function evClaim(k) { const F = evFr(k); if (!evOn() || F.id === NET.me.id) return; F.id = NET.me.id; F.ct = EV.now; F.p = null; EV.out.push(['o', k, F.w || FIGHTS[k].key(), NET.me.id]); }

function evApply(k, A, F, s) {
  const o = A.o(), fresh = F.fresh; if (!o) return;
  if (s[0] !== o.st) {
    // a change made here a moment ago is most likely on its way there too
    if (!F.fresh && (EV.now - F.loc < 0.4 || o.st !== F.st)) return;
    A.go(s[0], s[2], s); o.st === s[0] && (o.t = s[1]); F.st = o.st;
  } else if (Math.abs(o.t - s[1]) > 0.3 && !(A.free && A.free(s[0]))) o.t = s[1];
  F.fresh = false; if (s[3] !== null && s[3] !== undefined) o.hp = s[3]; if (A.set) A.set(s[5] || [], s, fresh);
  if (s[4]) { F.to = s[4]; if (!F.p) F.p = [...s[4]]; }
}
function evSnap(e, from) {
  const [, k, w, rank, s] = e, A = FIGHTS[k]; if (!A || !Array.isArray(s)) return; const F = evFr(k), me = NET.me.id; if (A.key() !== w) return;
  // two far apart have their own giant and their own ship
  if (A.far && s[4] && A.far(s)) { if (F.id === from) { F.id = me; F.p = null; } return; }
  if (!A.on()) {
    if (EV.now < F.rest || !A.near || !A.near()) return;
    A.start(s); if (!A.on()) return; F.on = true; F.w = w; F.fresh = true; F.id = from; F.p = null; F.st = A.o().st;
  } else if (F.id === me || !F.id) {
    if (F.id === me && EV.now - (F.ct ?? -9) < 1) return; // the old owner has not heard yet that I took it over
    const r = A.rank ? A.rank() : 1; if (rank < r || rank === r && from > me) return; F.id = from; F.p = null; F.fresh = true;
  } else if (F.id !== from) { if (from > F.id && EV.now - F.t < 1) return; F.id = from; F.p = null; }
  F.t = EV.now; evApply(k, A, F, s);
}
function evFight(k, A, dt, flush) {
  const F = evFr(k), on = !!A.on(), me = NET.me.id;
  if (on && !F.on) { F.on = true; F.won = false; F.st = A.o().st; F.loc = EV.now; F.hand = 14; F.w = A.key(); const P = A.world && evFriends().find(q => A.world(q)); F.id = P ? P.id : me; F.t = EV.now; F.fresh = !!P; F.p = null; }
  if (!on) { if (F.on) { F.on = false; if (!F.won && F.id === me) EV.out.push(['x', k, F.w]); if (!F.won && !A.world) F.rest = EV.now + 9; F.id = 0; F.p = null; F.in.clear(); } return; }
  const o = A.o(), w = A.key(); if (w === null) return; F.w = w;
  if (o.st !== F.st) { F.st = o.st; F.loc = EV.now; if (A.claim && F.id !== me && A.claim(o.st)) evClaim(k); }
  if (F.id === me) {
    F.p = null; if (flush && (!A.slow || !A.slow() || EV.n % 5 === 0)) { const p = A.pos && A.pos(); EV.out.push(['s', k, w, A.rank ? A.rank() : 1, [o.st, r2(o.t || 0), r2(o.T || 0), o.hp === undefined ? null : Math.round(o.hp * 1e4) / 1e4, p ? p.map(r3) : 0, A.get ? A.get() : 0]]); }
    // the boss turns to another player from time to time
    if (!A.hold && (F.hand -= dt) < 0) { F.hand = 14; const L = [...F.in].filter(([id, tm]) => EV.now - tm < 3 && evPl(id)).map(q => q[0]).sort((a, b) => a - b); if (L.length) { const to = L.find(id => id > me) || L[0]; F.id = to; F.t = EV.now; EV.out.push(['o', k, w, to]); } }
  } else {
    if (EV.now - F.t > 2.5 || !evPl(F.id)) { F.id = me; F.p = null; F.hand = 14; return; }
    if (flush && EV.n % 10 === 0) EV.out.push(['i', k, w, F.id]);
    if (F.p && F.to) { const q = 1 - Math.exp(-dt * 12), p = F.p, to = F.to; if (Math.hypot(to[0] - p[0], to[1] - p[1], to[2] - p[2]) > 14) F.p = [...to]; else { for (let i = 0; i < 3; i++) p[i] += (to[i] - p[i]) * q; p[3] += angTo(p[3], to[3]) * q; for (let i = 4; i < p.length; i++) p[i] = to[i]; } A.put(F.p, dt); }
  }
}

// ---------- the wire ----------
function evMsg(m) {
  if (!Array.isArray(m.l) || !NET.me) return;
  for (const e of m.l) {
    if (!Array.isArray(e)) continue; const k = e[1], A = FIGHTS[k];
    if (e[0] === 'a') evRunAct(e, m.f, m.q);
    else if (e[0] === 'm') evMon(e, m.f);
    else if (!A) continue;
    else if (e[0] === 's') evSnap(e, m.f);
    else { const F = evFr(k), same = F.on && F.w === e[2] && !!A.on();
      if (e[0] === 'h') { if (same && F.id === NET.me.id && A.hit) { F.in.set(m.f, EV.now); EV.from = m.f; A.hit(...e.slice(3)); EV.from = 0; } }
      else if (e[0] === 'i') { if (same) F.in.set(m.f, EV.now); }
      else if (e[0] === 'o') { if (same && !(F.id === NET.me.id && EV.now - (F.ct ?? -9) < 0.5 && NET.me.id < e[3])) { // both took it at once: the lower id keeps it
        F.id = e[3]; F.t = EV.now; F.hand = 14; F.p = null; } }
      else if (e[0] === 'x') { if (same && F.id === m.f) { F.id = NET.me.id; F.p = null; } }
      else if (e[0] === 'w') { if (same && A.win) { EV.force = true; try { A.win(); } finally { EV.force = false; } } }
    }
  }
}
function evFlush() {
  if (!EV.out.length) return; let l = [], n = 0; const q = EV.quietOut ? { q: 1 } : null;
  for (const e of EV.out) { const s = JSON.stringify(e).length + 1; if (n + s > 1850 && l.length) { netSend({ t: 'ev', l, ...q }); l = []; n = 0; } l.push(e); n += s; }
  if (l.length) netSend({ t: 'ev', l, ...q }); EV.out.length = 0;
}
// what is already done here goes to somebody new (and a newcomer tells the others): the progress adds up
function evHello() {
  if (!evOn()) return; EV.remote = false; evFlush(); if (NET.host === NET.me.id) EV.out.push(['a', 'clk', 0, r3(TT)]);
  if (!DIN.wins) DIN.eggs.forEach((v, i) => v && evAct('egg', 0, i)); if (!SEA.wins) SEA.pearls.forEach((v, i) => v && evAct('pearl', 0, i)); if (!LUN.wins) for (const k in LUN.got) if (LUN.got[k]) evAct('ticket', 0, k);
  for (const k in MUS.open) if (MUS.open[k]) evAct('museum', 0, k);
  if (!MTR.wins) MTR.off.forEach((v, i) => v && evAct('power', 0, i)); for (const [k, m] of SQ.st) if (!m.won) (m.gifts || []).forEach((G, i) => { if (!G.on) evAct('gift', k, i); });
  for (const [k, m] of CST.st) { if (m.gate) evAct('gate', k); for (const i of m.got) evAct('crystal', k, i); }
  EV.quietOut = true; evFlush(); EV.quietOut = false;
}

// ---------- monsters: each belongs to the one it came for, the others see and hit a copy ----------
const MONK = ['snowman', 'blob', 'shadow', 'knight'];
function evMonOut() { const L = MON.list.filter(M => !M.gh).slice(0, 14); if (L.length || EV.monN) EV.out.push(['m', L.map(M => [M.id || (M.id = ++EV.nid), MONK.indexOf(M.kind), r2(M.x), r2(M.y), r2(M.z), M.frozen > 0 ? 1 : 0])]); EV.monN = L.length; }
function evMon(e, from) {
  const P = evPl(from); if (!P || !evWith(P) || MAD.mode || !Array.isArray(e[1])) return; const seen = new Set();
  for (const [id, k, x, y, z, ice] of e[1]) {
    if (!MONK[k] || Math.hypot(x - PL.x, z - PL.z) > 130) continue; seen.add(id); let M = MON.list.find(q => q.gh === from && q.id === id);
    if (!M) { const said = MON.said; MON.said = true; M = monSpawn(MONK[k], x, z); MON.said = said; M.gh = from; M.id = id; M.x = x; M.y = y; M.z = z; if (M.kind === 'knight' && CST.cur) M.home = CST.cur; }
    M.nx = x; M.ny = y; M.nz = z; M.seen = EV.now; if (ice) M.frozen = Math.max(M.frozen, 0.5);
  }
  for (const M of MON.list.filter(q => q.gh === from && !seen.has(q.id))) monDrop(M);
}
function monGhost(M, dt) { if (EV.now - M.seen > 2 || !evPl(M.gh)) { monDrop(M); return false; } const q = 1 - Math.exp(-dt * 9); M.x += (M.nx - M.x) * q; M.y += (M.ny - M.y) * q; M.z += (M.nz - M.z) * q; return true; }

// ---------- rides and what a friend holds ----------
// my own ride, for the others
function evRide() {
  if (PAX.on) return ['q', PAX.on, PAX.seat];
  if (FB.me) return ['f', FB.me]; if (LUN.ride === 'horse') return ['h', LUN.hi]; if (LUN.ride === 'wheel') return ['w', ((LUN.cab % WHL.n) + WHL.n) % WHL.n]; if (LUN.ride === 'coaster') return ['c', r2(LUN.s), r2(LUN.v), LUN.seat || 0, r2(Math.max(0, LUN.wait || 0))];
  if (DIN.ride) return [DIN.ride.kind === 'rex' ? 'x' : 't', r2(DIN.ride.a), r2(DIN.ride.v)]; if (GNT.ride) return ['g']; if (PIR.ride) return ['p']; if (SEA.ride === 'dol') return ['d', r2(SEA.dol.a), r2(SEA.dol.p)]; if (SEA.wet) return ['s'];
  if (LUN.balls > 0 && !MAD.mode && !DRIVE.car && !LOC.inSec) return ['b']; return 0;
}
function evState(m) {
  if (MAD.mode) m.m = MAD.mode; const r = evRide(); if (r) m.r = r; m.w = WPN.list[WPN.i]; m.u = r2(PL.pitch); if (MUS.crown) m.q = 1; if (WPN.zap) m.z = 1;
  if (WPN.held && !DRIVE.car && !LOC.inSec && !wpnOff() && !pirBusy() && !GNT.ride) m.h = 1; if (WPN.sw) m.k = WPN.sw.spin ? 2 : 1;
}
let _evW = null;
function evWeapon(P, w) {
  if (P.wk === w) return; P.wk = w; if (P.wo) { P.A.arms[1].remove(P.wo); P.wo = null; } if (w === 'snow' || !w) return;
  if (!_evW) _evW = { dark: std({ color: 0x3a3e46, metalness: 0.6, roughness: 0.4 }), red: std({ color: 0xd02a2a, roughness: 0.5, emissive: 0x401010 }), green: std({ color: 0x3a6a3a, roughness: 0.6 }), ice: std({ color: 0x9ae8ff, emissive: 0x3ab8ff, emissiveIntensity: 1.4, roughness: 0.2 }), steel: std({ color: 0xc8dcf0, metalness: 0.8, roughness: 0.25, emissive: 0x1a3a58 }), gold: std({ color: 0xffc850, metalness: 0.6, roughness: 0.3 }), snow: std({ color: 0xf4f8ff, roughness: 0.9 }) };
  const R = _evW, g = P.wo = group(0, -0.55, 0, 0, P.A.arms[1]);
  if (w === 'gun') { cyl(0.05, 0.05, 0.6, R.dark, 0, -0.25, 0, g, 10); cyl(0.06, 0.06, 0.05, R.red, 0, -0.54, 0, g, 10); sph(0.1, R.snow, 0, -0.05, 0.1, g); }
  else if (w === 'rocket') { cyl(0.09, 0.09, 0.8, R.green, 0, -0.2, 0, g, 12); cyl(0.1, 0.1, 0.06, R.gold, 0, -0.58, 0, g, 12); mesh(new THREE.ConeGeometry(0.08, 0.2, 10).rotateX(Math.PI), R.red, 0, -0.7, 0, g); }
  else if (w === 'ice') { cyl(0.045, 0.06, 0.6, R.dark, 0, -0.2, 0, g, 10); mesh(new THREE.OctahedronGeometry(0.12), R.ice, 0, -0.6, 0, g); }
  else if (w === 'sword') { box(0.06, 0.95, 0.02, R.steel, 0, -0.62, 0, g); box(0.26, 0.05, 0.06, R.gold, 0, -0.13, 0, g); }
  g.traverse(o => { if (o.isMesh) bendMat(o.material); });
}
const _eq = new THREE.Quaternion(), _em = new THREE.Matrix4();
function evSit(P, x, y, z, yaw) { const g = P.A.g; g.position.set(x, y, z); g.rotation.set(0, yaw, 0); P.pos.set(x, y, z); P.sit = true; }
function evAvatar(P, dt) {
  if (!!P.crown !== !!P.co) { if (P.crown) P.co = crownMesh(P.A.g, 2.42, 1.15); else { P.A.g.remove(P.co); P.co = null; } } if (P.co) { P.co.rotation.y = TT * 1.2; P.co.position.y = 2.42 + Math.sin(TT * 2) * 0.03; } zapFriend(P, dt);
  const g = P.A.g, A = P.A, r = P.ride, F = LUN.F, k = r ? r[0] : 0; P.sit = false;
  if (k === 'h' && LUN.g && F.on) { const h = lunHorseAt(r[1]); evSit(P, h[0], h[1], h[2], h[3]); }
  else if (k === 'w' && LUN.g && LUN.g.visible) { const a = LUN.wa + r[1] / WHL.n * 6.2832; evSit(P, F.x + WHL.x + Math.sin(a) * WHL.r - 0.45, WHL.y - Math.cos(a) * WHL.r - 2.2, F.z + WHL.z, P.yaw); }
  else if (k === 'c' && LUN.g && F.on) {
    // the train here goes where the friend's train is
    if (P.cs === undefined || Math.abs(P.cs - r[1]) > 12) P.cs = r[1]; P.cs += r[2] * dt; P.cs += (r[1] - P.cs) * Math.min(1, dt * 3); if (LUN.ride !== 'coaster' && !r[3]) { LUN.s = P.cs; LUN.v = r[2]; LUN.idle = 0; }
    lunAtS((LUN.ride === 'coaster' ? LUN.s : P.cs) - r[3] * 2.5 + 0.4); _em.makeBasis(_lr, _lu, _lt.clone().negate()); _eq.setFromRotationMatrix(_em); g.position.set(F.x + _lp.x + _lu.x * 0.15, _lp.y + _lu.y * 0.15, F.z + _lp.z + _lu.z * 0.15); g.quaternion.copy(_eq); P.pos.copy(g.position); P.sit = true;
  } else if ((k === 't' || k === 'x') && DIN.g) { const D = k === 'x' ? DIN.rex : DIN.trike, q = Math.min(1, dt * 10); if (D !== DIN.ride && !(k === 'x' && DIN.boss)) { D.x = P.pos.x; D.y = P.pos.y; D.z = P.pos.z; D.a += angTo(D.a, r[1]) * q; D.v = r[2]; D.by = EV.now; D.away = 0; D.P.g.visible = true; dinPose(D, dt); } evSit(P, D.x + Math.sin(r[1]) * (k === 'x' ? 0.4 : -0.2), P.pos.y + (k === 'x' ? 5.05 : 2.35), D.z + Math.cos(r[1]) * (k === 'x' ? 0.4 : -0.2), r[1] + Math.PI); P.pos.y = D.y; }
  else if (k === 'd' && SEA.dol) { const D = SEA.dol; if (SEA.ride !== 'dol') { D.x = P.pos.x - SEA.F.x; D.y = P.pos.y - SEA.F.y + 0.5; D.z = P.pos.z - SEA.F.z; D.a += angTo(D.a, r[1]) * Math.min(1, dt * 8); D.p = r[2]; D.by = EV.now; } g.rotation.set(0, r[1] + Math.PI, 0); P.sit = true; }
  else if (k === 'q' || P.car) paxDraw(P);
  else if (k === 's') { g.rotation.order = 'YXZ'; g.rotation.set(-1.15, P.yaw, 0); g.position.y += 0.7; }
  else if (g.rotation.x || g.rotation.z) g.rotation.set(0, P.yaw, 0);
  if (P.bun) P.bun.visible = k === 'b' && g.visible; if (k === 'b' && LUN.bun) { if (!P.bun) { P.bun = LUN.bun.clone(); scene.add(P.bun); } P.bun.visible = g.visible; P.bun.position.copy(g.position); }
  if (P.sit) { A.legs[0].rotation.x = 1.45; A.legs[1].rotation.x = 1.45; A.arms[0].rotation.x = 0.9; A.arms[1].rotation.x = 0.9; } else if (k === 's') { const u = TT * 6; A.legs[0].rotation.x = Math.sin(u) * 0.5; A.legs[1].rotation.x = -Math.sin(u) * 0.5; }
  if (!g.visible) return; const armed = !P.sit && !P.sec && !P.car && k !== 'q'; evWeapon(P, armed ? P.w : null); const arm = A.arms[1];
  if (P.wo) { arm.rotation.x = 1.42 + clamp(P.pitch || 0, -1, 1); arm.rotation.z = 0; if (P.wk === 'sword') { P.swt = P.sw ? (P.swt || 0) + dt : 0; const u = P.swt ? P.swt / SWORD_T % 1 : 0; arm.rotation.x = P.sw ? 2.5 - 1.9 * u : 0.9; arm.rotation.z = P.sw ? 0.7 - 1.4 * u : 0; if (P.sw === 2) g.rotation.y = P.yaw + u * 6.2832; } }
  if (P.held && P.wo && (P.wk === 'gun' || P.wk === 'ice')) {
    const pt = P.pitch || 0, dx = -Math.sin(P.yaw) * Math.cos(pt), dy = Math.sin(pt), dz = -Math.cos(P.yaw) * Math.cos(pt), x = g.position.x + Math.cos(P.yaw) * 0.29 + dx * 1.1, y = g.position.y + 1.32 + dy * 1.1, z = g.position.z - Math.sin(P.yaw) * 0.29 + dz * 1.1, ice = P.wk === 'ice';
    for (let i = 0; i < (ice ? 3 : 1); i++) if (ice || (P.gt = (P.gt || 0) - dt) < 0) { if (!ice) P.gt = 0.09; const v = ice ? 24 : 30, s = ice ? 1.6 : 0.8; emit(PART.add, x, y, z, dx * v + R_(s), dy * v + R_(s), dz * v + R_(s), ice ? 0.5 : 0.8, ice ? 0.12 : 0.09, ice ? 0.5 : 0.9, ice ? 0.85 : 0.95, 1, ice ? 0 : 5, 0.2); }
  }
}

// ---------- every frame, after all the events ----------
function evTick(dt) {
  EV.now += dt; if (!evOn()) { EV.out.length = EV.rk.length = 0; for (const k in EV.f) { const F = EV.f[k]; F.on = false; F.id = 0; } return; }
  for (const P of NET.players.values()) evAvatar(P, dt);
  EV.t -= dt; const flush = EV.t <= 0; if (flush) { EV.t = Math.max(0, EV.t + 0.1); EV.n++; }
  for (const k in FIGHTS) evFight(k, FIGHTS[k], dt, flush);
  if (!flush) return; if (EV.n % 2 === 0) evMonOut(); if (EV.n % 40 === 0 && NET.host === NET.me.id) EV.out.push(['a', 'clk', 0, r3(TT)]);
  for (const R of EV.rk) if (WPN.rockets.includes(R)) EV.out.push(['a', 'rk', 0, [r2(R.p.x), r2(R.p.y), r2(R.p.z)], [r2(R.v.x), r2(R.v.y), r2(R.v.z)], r2(R.t), R.k, r2(R.hue), r2(R.fuse)]); EV.rk.length = 0;
  evFlush();
}
