// ===== the Moon fills up: nine-storey houses fall out of the black sky and stay where they land =====
// a house lands standing (a launch pad on the roof), lying flat, or as a ramp with one end in the dust;
// together they make the map. You walk on them: the ground under the feet is a ray down through tilted boxes.
// meteors keep hitting the dust meanwhile. Coordinates here are local to the Moon group (MOON.x/y/z).
const MH = { list: [], falls: [], mets: [], t: 2, metT: 3, said: false, res: null };
const MH_MAX = 36;
function moonTerr(lx, lz) { return moonH(lx, lz) - Math.max(0, Math.hypot(lx, lz) - MOON.R) * 2; }
function mhRes() {
  if (MH.res) return MH.res;
  const ring = new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), pad = new THREE.CircleGeometry(2.6, 28).rotateX(-Math.PI / 2);
  ring.userData.shared = pad.userData.shared = true;
  return (MH.res = {
    ring, pad,
    warn: new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0, depthWrite: false, fog: false }),
    padM: new THREE.MeshBasicMaterial({ color: 0x40e0ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  });
}
// a real house of the city: its size and facades come from a random block
function mhHouse() {
  for (let k = 0; k < 40; k++) {
    const bx = (Math.random() * 40 | 0) - 20, bz = (Math.random() * 40 | 0) - 20;
    if (noHomes(bx, bz)) continue;
    const plan = blockPlan(bx, bz), j = Math.random() * plan.bld.length | 0, b = plan.bld[j];
    if (!b || b[4]) continue;
    const L = b[3] * SEC_L, BH = F1 + FH * floorsOf({ bx, bz }, j) + 0.6;
    const geo = liteGeo(bx, bz, true, j).applyMatrix4(new THREE.Matrix4().makeRotationY(-b[2]));
    return { geo, h: new THREE.Vector3(L / 2, BH / 2, SEC_D / 2) };
  }
  return null;
}
const _mq = new THREE.Quaternion(), _mq2 = new THREE.Quaternion(), _mx = new THREE.Vector3(1, 0, 0), _my = new THREE.Vector3(0, 1, 0), _mz = new THREE.Vector3(0, 0, 1);
// where and how it ends up: the final centre and rotation
function mhPose(H, x, z, type) {
  const yaw = Math.random() * 6.28, q = new THREE.Quaternion().setFromAxisAngle(_my, yaw), t0 = moonTerr(x, z), h = H.h;
  let y;
  if (type === 'stand') { q.multiply(_mq.setFromAxisAngle(_mx, R_(0.16))); y = t0 + h.y - 1; }
  else {
    // lying, the depth stands up; a ramp tilts along its length and sinks until the low end of its top is at the dust
    const a = type === 'ramp' ? 0.25 + Math.random() * 0.2 : 0;
    q.multiply(_mq.setFromAxisAngle(_mz, a)).multiply(_mq.setFromAxisAngle(_mx, Math.PI / 2));
    if (type === 'ramp') {
      // the low end sits in the lowest dust under its edge, not at the centre's height: no lip to step over
      const c = Math.cos(yaw), s = Math.sin(yaw), lx = x - c * h.x * Math.cos(a), lz = z + s * h.x * Math.cos(a);
      let lo = Infinity;
      for (const k of [-0.9, 0, 0.9]) lo = Math.min(lo, moonTerr(lx + s * h.y * k, lz + c * h.y * k));
      y = lo + h.x * Math.sin(a) - h.z * Math.cos(a) + 0.2;
    } else y = t0 + h.z - 0.6;
  }
  return { p: new THREE.Vector3(x, y, z), q };
}
function mhAdd(x, z, type, falling) {
  const R = mhRes(), hs = mhHouse(); if (!hs) return null;
  const H = { h: hs.h, type, r: hs.h.length(), landed: !falling, inv: new THREE.Quaternion() };
  const pose = mhPose(H, x, z, type);
  H.p = pose.p; H.q = pose.q; H.inv.copy(H.q).invert();
  H.m = new THREE.Mesh(hs.geo, [W_M.front, W_M.gable]); H.m.frustumCulled = false;
  if (type === 'stand') { const pd = new THREE.Mesh(R.pad, R.padM); pd.position.y = hs.h.y + 0.08; H.m.add(pd); H.pad = pd; }
  MAD.moon.g.add(H.m);
  if (falling) {
    H.t = 0; H.dur = 4 + Math.random() * 1.5;
    H.p0 = H.p.clone().add(new THREE.Vector3(R_(60), 240 + Math.random() * 60, R_(60)));
    H.q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(R_(3), R_(3), R_(3)));
    H.spin = new THREE.Vector3(R_(1.2), R_(1.2), R_(1.2));
    H.warn = new THREE.Mesh(R.ring, R.warn.clone()); H.warn.scale.setScalar(Math.max(H.h.x, H.h.z) * 1.1); H.warn.position.set(x, moonTerr(x, z) + 0.15, z); MAD.moon.g.add(H.warn);
    MH.falls.push(H);
  } else { H.m.position.copy(H.p); H.m.quaternion.copy(H.q); MH.list.push(H); }
  return H;
}
// a free spot: off the landing site and the beam home, not on top of another house
function mhSpot(nearPlayer) {
  for (let k = 0; k < 30; k++) {
    let x, z;
    if (nearPlayer) { const a = Math.random() * 6.28, r = 10 + Math.random() * 30; x = PL.x - MOON.x + Math.cos(a) * r; z = PL.z - MOON.z + Math.sin(a) * r; }
    else { const a = Math.random() * 6.28, r = 30 + Math.random() * 220; x = Math.cos(a) * r; z = Math.sin(a) * r; }
    if (Math.hypot(x, z) < 26 || Math.hypot(x, z) > MOON.R - 15) continue;
    if (!abFar(x, z) || !rkFar(x, z)) continue;
    const bm = MAD.moon.beam.position;
    if (Math.hypot(x - bm.x, z - bm.z) < 18) continue;
    if (MH.list.concat(MH.falls).some(H => Math.hypot(H.p.x - x, H.p.z - z) < 14)) continue;
    return [x, z];
  }
  return null;
}
const MH_TYPES = ['stand', 'stand', 'lie', 'ramp', 'ramp'];
function mhEnter() {
  if (MH.list.length || MH.falls.length) return;
  for (let i = 0; i < 9; i++) { const s = mhSpot(false); if (s) mhAdd(s[0], s[1], MH_TYPES[i % MH_TYPES.length], false); }
  MH.t = 3; MH.metT = 4;
}
// the ray straight down from (lx, y0, lz) through every house; inside one means a wall
const _ro = new THREE.Vector3(), _rd = new THREE.Vector3();
function mhRay(H, lx, y0, lz) {
  _ro.set(lx - H.p.x, y0 - H.p.y, lz - H.p.z).applyQuaternion(H.inv);
  _rd.set(0, -1, 0).applyQuaternion(H.inv);
  const h = H.h;
  if (Math.abs(_ro.x) < h.x && Math.abs(_ro.y) < h.y && Math.abs(_ro.z) < h.z) return -1;
  let t0 = 0, t1 = 1e4;
  for (const k of ['x', 'y', 'z']) {
    const o = _ro[k], d = _rd[k], e = h[k];
    if (Math.abs(d) < 1e-6) { if (o < -e || o > e) return null; continue; }
    let a = (-e - o) / d, b = (e - o) / d; if (a > b) { const s = a; a = b; b = s; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return null;
  }
  return t0;
}
function moonG(lx, lz, y0) {
  let g = Math.max(moonTerr(lx, lz), abG(lx, lz, y0));
  for (const H of MH.list) {
    if (Math.abs(H.p.x - lx) > H.r || Math.abs(H.p.z - lz) > H.r) continue;
    const t = mhRay(H, lx, y0, lz);
    if (t !== null && t >= 0) g = Math.max(g, y0 - t);
  }
  return g;
}
function mhInside(lx, y, lz) {
  for (const H of MH.list) {
    if (Math.abs(H.p.x - lx) > H.r || Math.abs(H.p.z - lz) > H.r) continue;
    if (mhRay(H, lx, y, lz) === -1) return H;
  }
  return abInside(lx, y, lz);
}
// walking: a step is blocked when the knees or the head would be inside a house
function mhBlocked(x, z, y) { const lx = x - MOON.x, lz = z - MOON.z, ly = y - MOON.y; return !!(mhInside(lx, ly + 0.8, lz) || mhInside(lx, ly + 1.6, lz)); }
function mhLand(H) {
  MAD.moon.g.remove(H.warn); H.warn.material.dispose();
  H.landed = true; H.m.position.copy(H.p); H.m.quaternion.copy(H.q); MH.list.push(H);
  const wx = MOON.x + H.p.x, wz = MOON.z + H.p.z, gy = MOON.y + moonTerr(H.p.x, H.p.z), d = Math.hypot(PL.x - wx, PL.z - wz);
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * 6.28, r = Math.max(H.h.x, H.h.z) * (0.4 + Math.random() * 0.8), s = 4 + Math.random() * 8;
    emit(PART.soft, wx + Math.cos(a) * r, gy + 0.5, wz + Math.sin(a) * r, Math.cos(a) * s, 1 + Math.random() * 3, Math.sin(a) * s, 2 + Math.random() * 1.5, 1.2 + Math.random() * 1.5, 0.75, 0.76, 0.8, 0.3, 1.5, 0.6);
  }
  PHYS.shake = Math.min(1.4, PHYS.shake + 1.2 * Math.max(0, 1 - d / 160));
  noiseBurst(1.6, 90, 1, 0.5 * Math.max(0.15, 1 - d / 200), 'lowpass', 40); tone(42, 1.0, 0.25 * Math.max(0.1, 1 - d / 200), 'sine');
  mvHouseLanded(); alHouseLanded();
  if (!MH.said) { MH.said = true; toast(t('moon.house_fell'), 4); }
  // landed on you: you ride up onto its top; close by, the shock throws you up
  const lx = PL.x - MOON.x, lz = PL.z - MOON.z;
  if (mhInside(lx, PL.y - MOON.y + 0.8, lz) || mhInside(lx, PL.y - MOON.y + 0.1, lz)) { PL.y = MOON.y + moonG(lx, lz, 400); PL.vy = 3; PL.ground = false; toast(t('moon.on_top'), 3); }
  else if (d < 30 && PL.ground) { PL.vy = 4; PL.ground = false; }
}
function mhTick(dt) {
  const Mn = MAD.moon;
  MH.t -= dt;
  if (MH.t <= 0 && MH.list.length + MH.falls.length < MH_MAX) {
    MH.t = 3 + Math.random() * 3.5;
    const s = mhSpot(Math.random() < 0.3) || mhSpot(false);
    if (s) mhAdd(s[0], s[1], pick(MH_TYPES), true);
  }
  for (let i = MH.falls.length - 1; i >= 0; i--) {
    const H = MH.falls[i]; H.t += dt;
    const k = Math.min(1, H.t / H.dur), e = k * k;
    H.m.position.lerpVectors(H.p0, H.p, e);
    _mq2.setFromEuler(new THREE.Euler(H.spin.x * (1 - k) * 4, H.spin.y * (1 - k) * 4, H.spin.z * (1 - k) * 4)).premultiply(H.q0);
    H.m.quaternion.slerpQuaternions(_mq2, H.q, k * k * (3 - 2 * k));
    H.warn.material.opacity = 0.25 + 0.5 * k * (0.6 + 0.4 * Math.sin(H.t * 14));
    if (Math.random() < 0.6) emit(PART.add, MOON.x + H.m.position.x + R_(4), MOON.y + H.m.position.y - H.h.y, MOON.z + H.m.position.z + R_(4), R_(2), 6, R_(2), 0.5, 1.2, 1, 0.6, 0.25, 0, 2);
    if (k >= 1) { MH.falls.splice(i, 1); mhLand(H); }
  }
  // launch pads on the standing roofs
  const lx = PL.x - MOON.x, lz = PL.z - MOON.z;
  for (const H of MH.list) {
    if (!H.pad) continue;
    H.pad.material.opacity = 0.55 + 0.3 * Math.sin(TT * 5);
    if (!MV.cur && PL.ground && Math.hypot(lx - H.p.x, lz - H.p.z) < 3 && PL.y - MOON.y > H.p.y + H.h.y - 2) { PL.vy = 17; PL.ground = false; tone(400, 0.4, 0.08, 'triangle'); tone(800, 0.5, 0.06, 'triangle', 0.1); toast(t('moon.pad'), 2); }
  }
  // meteors: a burning streak, then dust and a thump
  MH.metT -= dt;
  if (MH.metT <= 0) {
    MH.metT = 1 + Math.random() * 2.5;
    const a = Math.random() * 6.28, r = 8 + Math.random() * 90, tx = lx + Math.cos(a) * r, tz = lz + Math.sin(a) * r;
    const from = new THREE.Vector3(tx + R_(150), moonTerr(tx, tz) + 220, tz + R_(150)), to = new THREE.Vector3(tx, moonG(tx, tz, 300), tz);
    MH.mets.push({ p: from, v: to.clone().sub(from).normalize().multiplyScalar(110), to });
  }
  for (let i = MH.mets.length - 1; i >= 0; i--) {
    const M = MH.mets[i];
    M.p.addScaledVector(M.v, dt);
    for (let k = 0; k < 4; k++) emit(PART.add, MOON.x + M.p.x - M.v.x * dt * k / 4, MOON.y + M.p.y - M.v.y * dt * k / 4, MOON.z + M.p.z - M.v.z * dt * k / 4, R_(1), R_(1), R_(1), 0.5, 0.9, 1, 0.55 + Math.random() * 0.3, 0.2, 0, 1.6);
    if (M.p.y <= M.to.y) {
      MH.mets.splice(i, 1);
      const x = MOON.x + M.to.x, y = MOON.y + M.to.y, z = MOON.z + M.to.z, d = Math.hypot(PL.x - x, PL.z - z);
      burst(x, y + 0.3, z, 40, 'dust', 3);
      for (let k = 0; k < 30; k++) emit(PART.add, x, y + 0.3, z, R_(9), 2 + Math.random() * 7, R_(9), 0.6, 0.35, 1, 0.6, 0.2, 2, 1.2);
      noiseBurst(0.7, 200, 1, 0.3 * Math.max(0.1, 1 - d / 120), 'lowpass', 60);
      PHYS.shake = Math.min(1.2, PHYS.shake + 0.5 * Math.max(0, 1 - d / 40));
      if (d < 7 && PL.ground && !MV.cur) { PL.vy = 5; PL.ground = false; }
      mvKnockAll(M.to, 7, 5);
    }
  }
  if (Mn.beam) Mn.beam.visible = true;
}
