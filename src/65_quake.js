// ===== the earthquake: the ground shakes, houses tremble, the roads crack ahead of you =====
// each crack lifts a slab of road into a jump ramp with a glowing split behind it; cracks stay a while and sink back
const QUAKE = { t: 55, on: null, cracks: [] };
let _qkRes = null;
function qkRes() {
  if (_qkRes) return _qkRes;
  const split = canvasTex(256, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const edge = (y0, s) => { const p = []; for (let x = 0; x <= w; x += 8) p.push([x, y0 + s * (Math.random() * 10)]); return p; };
    const top = edge(12, 1), bot = edge(52, -1);
    c.beginPath(); c.moveTo(...top[0]); for (const p of top) c.lineTo(...p); for (const p of bot.reverse()) c.lineTo(...p); c.closePath();
    c.fillStyle = '#0b0706'; c.fill();
    const gr = c.createLinearGradient(0, 20, 0, 44); gr.addColorStop(0, 'rgba(255,90,20,0)'); gr.addColorStop(0.5, 'rgba(255,120,30,0.9)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
    c.fillStyle = gr; c.fillRect(0, 26, w, 12);
  });
  const splitM = new THREE.MeshBasicMaterial({ map: split, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  bendMat(splitM);
  // the lifted slab is the same asphalt as the road it came from
  _qkRes = { splitM, slabM: W_M.asphalt, splitG: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) };
  return _qkRes;
}
function quake() {
  if (QUAKE.on || MAD.mode) return;
  QUAKE.on = { t: 0, dur: 18, crackT: 1.5, n: 0 };
  toast(t('mad.quake'), 3.5);
  noiseBurst(2.5, 60, 1, 0.7, 'lowpass', 90);
}
// a point on the nearest road ahead, away from the crossings
function crackSpot() {
  const car = DRIVE.car, P = car ? car.b.position : PL;
  let fx, fz;
  if (car && Math.hypot(car.b.velocity.x, car.b.velocity.z) > 3) { const v = car.b.velocity, l = Math.hypot(v.x, v.z); fx = v.x / l; fz = v.z / l; }
  else { const f = new THREE.Vector3(); camera.getWorldDirection(f); const l = Math.hypot(f.x, f.z) || 1; fx = f.x / l; fz = f.z / l; }
  const d = 24 + Math.random() * 40, px = P.x + fx * d + R_(12), pz = P.z + fz * d + R_(12);
  const rx = Math.round(px / BLOCK) * BLOCK, rz = Math.round(pz / BLOCK) * BLOCK, lo = ROAD / 2 + 9, hi = BLOCK - ROAD / 2 - 9;
  let S;
  if (Math.abs(px - rx) < Math.abs(pz - rz)) {
    const bx = rx / BLOCK, bz = Math.floor(pz / BLOCK);
    if (!roadW(bx, bz)) return null;
    S = { x: rx, z: bz * BLOCK + clamp(pz - bz * BLOCK, lo, hi), axis: 'z', dir: Math.abs(fz) > 0.3 ? Math.sign(fz) : (Math.random() < 0.5 ? -1 : 1) };
  } else {
    const bx = Math.floor(px / BLOCK), bz = rz / BLOCK;
    if (!roadS(bx, bz)) return null;
    S = { x: bx * BLOCK + clamp(px - bx * BLOCK, lo, hi), z: rz, axis: 'x', dir: Math.abs(fx) > 0.3 ? Math.sign(fx) : (Math.random() < 0.5 ? -1 : 1) };
  }
  if (Math.hypot(S.x - P.x, S.z - P.z) < 10 || QUAKE.cracks.some(C => Math.hypot(C.x - S.x, C.z - S.z) < 22)) return null;
  return S;
}
// the slab rises along `dir` on the road `axis` and ends at the split
function crackSpawn(S) {
  const R = qkRes(), along = S.axis === 'z', len = 10, wid = ROAD - 0.4, h = 1.1 + Math.random() * 0.6;
  // under 10 degrees: steeper and the bumper digs in before the front wheels climb
  const m = new THREE.Mesh(rampGeo(len, wid, h), R.slabM); m.position.set(S.x, 0, S.z);
  m.rotation.y = along ? (S.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : (S.dir > 0 ? 0 : Math.PI);
  m.scale.y = 0.01; m.castShadow = m.receiveShadow = true; scene.add(m);
  const sp = new THREE.Mesh(R.splitG, R.splitM), ox = along ? 0 : S.dir * (len / 2 + 1.1), oz = along ? S.dir * (len / 2 + 1.1) : 0;
  sp.position.set(S.x + ox, 0.03, S.z + oz); sp.scale.set(ROAD + 7, 1, 2.4); if (!along) sp.rotation.y = Math.PI / 2;
  scene.add(sp);
  const C = { x: S.x, z: S.z, axis: S.axis, dir: S.dir, len, wid, h, m, sp, t: 0, life: 120, body: null, surf: null, col: null };
  QUAKE.cracks.push(C);
  while (QUAKE.cracks.length > 10) crackDrop(QUAKE.cracks[0]);
  // the ground jumps, dust along the split
  PHYS.shake = Math.min(1.5, PHYS.shake + 0.7);
  noiseBurst(1.2, 120, 1, 0.5, 'lowpass', 70);
  for (let i = 0; i < 40; i++) { const k = R_(ROAD / 2 + 3); emit(PART.soft, sp.position.x + (along ? k : 0), 0.3, sp.position.z + (along ? 0 : k), R_(1.5), 2 + Math.random() * 3, R_(1.5), 2.2, 1.1, 0.45, 0.4, 0.36, -0.6, 0.6, 1.5); }
  const P = DRIVE.car ? DRIVE.car.b.position : PL;
  if (Math.hypot(P.x - C.x, P.z - C.z) < 9) knock(C.x, C.z, 5);
  if (!QUAKE.on || QUAKE.on.n++ === 0) toast(t('mad.crack'), 2.5);
}
// physics and walking only once the slab is up: a ramp collider like the ones in 50_world.js
function crackSolid(C) {
  const along = C.axis === 'z', ang = Math.atan2(C.h, C.len - 0.4), slen = Math.hypot(C.len - 0.4, C.h);
  const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(V3(along ? C.wid / 2 : slen / 2, 0.06, along ? slen / 2 : C.wid / 2)), position: V3(C.x + (along ? 0 : -C.dir * 0.2), C.h / 2, C.z + (along ? -C.dir * 0.2 : 0)) });
  if (along) b.quaternion.setFromEuler(C.dir > 0 ? -ang : ang, 0, 0); else b.quaternion.setFromEuler(0, 0, C.dir > 0 ? ang : -ang);
  // a static body never refreshes its bounds by itself, and the wheel rays only see what the bounds cover
  b.aabbNeedsUpdate = true; b.updateAABB();
  b.userData = { static: true }; PHYS.world.addBody(b); C.body = b;
  const a0 = -C.len / 2, a1 = C.len / 2 - 0.4;
  const lo = Math.min(a0 * C.dir, a1 * C.dir), hiU = Math.max(a0 * C.dir, a1 * C.dir);
  const s = along ? { x0: C.x - C.wid / 2, x1: C.x + C.wid / 2, z0: C.z + lo, z1: C.z + hiU } : { x0: C.x + lo, x1: C.x + hiU, z0: C.z - C.wid / 2, z1: C.z + C.wid / 2 };
  const A = new THREE.Vector3(along ? C.x : C.x + a0 * C.dir, 0, along ? C.z + a0 * C.dir : C.z), Bp = new THREE.Vector3(along ? C.x : C.x + a1 * C.dir, C.h, along ? C.z + a1 * C.dir : C.z);
  setAxis(s, A, Bp); C.surf = s;
  // the high half is a wall when you walk into it from the split side
  const e0 = 0, e1 = C.len / 2 * C.dir, w0 = Math.min(e0, e1), w1 = Math.max(e0, e1);
  C.col = along ? { x0: C.x - C.wid / 2, x1: C.x + C.wid / 2, y0: 0, y1: C.h * 0.5, z0: C.z + w0, z1: C.z + w1 } : { x0: C.x + w0, x1: C.x + w1, y0: 0, y1: C.h * 0.5, z0: C.z - C.wid / 2, z1: C.z + C.wid / 2 };
  dynCols.push(C.col);
  refreshCols();
}
function crackUnsolid(C) {
  if (C.body) { PHYS.world.removeBody(C.body); C.body = null; }
  if (C.col) { dynCols.splice(dynCols.indexOf(C.col), 1); C.col = null; }
  if (C.surf) { C.surf = null; refreshCols(); }
}
function crackDrop(C) {
  crackUnsolid(C);
  scene.remove(C.m); scene.remove(C.sp);
  QUAKE.cracks.splice(QUAKE.cracks.indexOf(C), 1);
}
function quakeTick(dt) {
  const S = QUAKE.on;
  if (S) {
    S.t += dt;
    const k = Math.min(1, S.t / 2) * clamp((S.dur - S.t) / 3, 0, 1);
    PHYS.shake = Math.max(PHYS.shake, 0.25 + 0.4 * k);
    loopSound('quake', k > 0.02, { f: 70, type: 'lowpass', q: 1, gain: 0.02 });
    loopGain('quake', 0.03 + 0.5 * k);
    // houses tremble (only the picture, the colliders stay put)
    const j = 0.07 * k;
    for (const B of blocks.values()) { B.g.position.x = B.bx * BLOCK + R_(j); B.g.position.z = B.bz * BLOCK + R_(j); }
    if (LOD.g) LOD.g.position.set(R_(j * 2), 0, R_(j * 2));
    // loose things hop, only around the player: every woken body costs physics time until it sleeps again
    if (Math.random() < dt * 6 * k) for (const C of CARS.values()) if (!C.remoteBy && C !== DRIVE.car && Math.hypot(C.b.position.x - PL.x, C.b.position.z - PL.z) < 70 && Math.random() < 0.3) { C.b.velocity.y += 1.5 + Math.random() * 2.5; C.b.angularVelocity.x += R_(1); C.b.wakeUp(); }
    if (Math.random() < dt * 4 * k) for (const P of PHYS.props.values()) if (P.b.type === CANNON.Body.DYNAMIC && !P.netCtl && Math.random() < 0.3 && Math.abs(P.b.position.x - PL.x) < 35 && Math.abs(P.b.position.z - PL.z) < 35) { P.b.velocity.y += 1 + Math.random() * 2; P.b.wakeUp(); }
    if (!DRIVE.car && PL.ground && !LOC.inSec && Math.random() < dt * 1.5 * k) { PL.vy = 2.4; PL.ground = false; }
    if (Math.random() < dt * 10 * k) { const a = Math.random() * 6.28, r = 4 + Math.random() * 30; emit(PART.soft, PL.x + Math.cos(a) * r, 0.2, PL.z + Math.sin(a) * r, R_(0.6), 1.2 + Math.random(), R_(0.6), 1.8, 0.8, 0.5, 0.46, 0.42, -0.4, 0.6, 1.2); }
    S.crackT -= dt;
    if (S.t < S.dur - 2 && S.crackT <= 0) {
      const sp = crackSpot();
      S.crackT = sp ? 1.6 + Math.random() * 1.6 : 0.3;
      if (sp) crackSpawn(sp);
    }
    if (S.t > S.dur) quakeEnd(false);
  }
  for (let i = QUAKE.cracks.length - 1; i >= 0; i--) {
    const C = QUAKE.cracks[i]; C.t += dt; C.life -= dt;
    const up = clamp(C.t / 1.2, 0, 1), down = clamp((2 - C.life) / 2, 0, 1);
    C.m.scale.y = Math.max(0.01, (1 - (1 - up) * (1 - up)) * (1 - down));
    if (up >= 1 && !C.body && down === 0) crackSolid(C);
    if (down > 0 && C.body) crackUnsolid(C);
    if (C.t < 1.2 && Math.random() < 0.5) emit(PART.soft, C.sp.position.x + R_(4), 0.3, C.sp.position.z + R_(4), R_(1), 2.5, R_(1), 1.2, 0.8, 0.4, 0.36, 0.32, -0.5, 0.6, 1.2);
    if (Math.random() < dt * 3) emit(PART.add, C.sp.position.x + R_(4), 0.2, C.sp.position.z + R_(4), 0, 1.5 + Math.random(), 0, 1.4, 0.18, 1, 0.45, 0.1, 0, 0.3);
    const far = Math.hypot(C.x - PL.x, C.z - PL.z) > 260;
    if (C.life <= 0 || far) crackDrop(C);
  }
}
function quakeEnd(all) {
  if (QUAKE.on) {
    QUAKE.on = null;
    loopSound('quake', false);
    for (const B of blocks.values()) B.g.position.set(B.bx * BLOCK, 0, B.bz * BLOCK);
    if (LOD.g) LOD.g.position.set(0, 0, 0);
    if (!all) toast(t('mad.quake_end'), 2.5);
  }
  if (all) while (QUAKE.cracks.length) crackDrop(QUAKE.cracks[0]);
}
