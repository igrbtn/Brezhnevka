// ===== aliens on the Moon: little green men come down in saucers, and the mothership is the Moon's boss =====
// same rules as the robot tanks (61_moonveh): coordinates are local to the Moon group, nobody can die here,
// a hit only throws you. The mothership hovers over you, lifts you with its beam, rains plasma and burns a laser line.
const AL = { list: [], bolts: [], ufos: [], t: 20, boss: null, bossT: 75, wins: 0, said: false, el: null, res: null };
const _alv = new THREE.Vector3(), _alu = new THREE.Vector3(0, 1, 0);
function alRes() {
  if (AL.res) return AL.res;
  const m = (o) => { const M = std(Object.assign({ roughness: 0.5, fog: false }, o)); M.metalness = Math.min(M.metalness, 0.25); if (!o.emissive) M.emissive.copy(M.color).multiplyScalar(0.45); return M; };
  const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const flat = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });
  return (AL.res = {
    skin: m({ color: 0x6ad040 }), suit: m({ color: 0x8a5ad0 }), hull: m({ color: 0xb8c0cc, metalness: 0.6, roughness: 0.35 }), dark: m({ color: 0x343a44 }),
    dome: m({ color: 0x60ffb0, emissive: 0x208050, transparent: true, opacity: 0.6 }), burnt: m({ color: 0x141210, roughness: 1 }), ice: m({ color: 0xa0e0ff, emissive: 0x4080a0, transparent: true, opacity: 0.55 }),
    eye: flat(0x040604), tip: flat(0xc0ff60), core: flat(0x60ff90), bolt: flat(0x80ff70),
    lamps: [0xff4060, 0x40ff80, 0x40a0ff, 0xffe040].map(flat),
    beam: glow(0x70ffa0, 0.22), laser: glow(0xff3040, 0.9), ring: glow(0x70ff90, 0.85),
    sph: new THREE.SphereGeometry(1, 16, 12), boltG: new THREE.SphereGeometry(0.28, 10, 8),
    beamG: new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, -0.5, 0),
    laserG: new THREE.CylinderGeometry(0.3, 0.3, 1, 8, 1, true).translate(0, 0.5, 0),
    ringG: new THREE.RingGeometry(0.85, 1, 32).rotateX(-Math.PI / 2)
  });
}
function alBall(m, r, x, y, z, p, sx = 1, sy = 1, sz = 1) {
  const o = new THREE.Mesh(alRes().sph, m); o.scale.set(r * sx, r * sy, r * sz); o.position.set(x, y, z); o.frustumCulled = false; p.add(o); return o;
}
// a little green man: big head, black eyes, two antennae with glowing tips, a toy blaster; looks along -z
function alModel() {
  const R = alRes(), g = new THREE.Group();
  alBall(R.suit, 1, 0, 0.78, 0, g, 0.3, 0.42, 0.26);
  for (const s of [-1, 1]) {
    cyl(0.07, 0.07, 0.5, R.skin, s * 0.12, 0.25, 0, g, 6);
    cyl(0.05, 0.05, 0.45, R.skin, s * 0.33, 0.8, -0.05, g, 6).rotation.z = s * 0.5;
    const e = alBall(R.eye, 1, s * 0.15, 1.5, -0.28, g, 0.15, 0.09, 0.06); e.rotation.z = -s * 0.45;
    cyl(0.015, 0.015, 0.36, R.skin, s * 0.13, 1.97, 0, g, 4).rotation.z = -s * 0.25;
    alBall(R.tip, 0.07, s * 0.18, 2.15, 0, g);
  }
  alBall(R.skin, 1, 0, 1.47, 0, g, 0.36, 0.42, 0.36);
  hat(g, 0, 1.73, 0, 0.27, 0.05, -0.1);
  box(0.12, 0.12, 0.4, R.dark, 0.36, 0.62, -0.25, g); alBall(R.tip, 0.06, 0.36, 0.62, -0.47, g);
  const ice = alBall(R.ice, 1, 0, 1.0, 0, g, 0.6, 1.2, 0.6); ice.visible = false;
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { g, ice };
}
function alAdd(x, z, y) {
  if (MAD.mode !== 'moon') return null;
  const { g, ice } = alModel(); MAD.moon.g.add(g);
  const gy = moonG(x, z, y === undefined ? 400 : y + 1);
  const A = { x, z, y: y === undefined ? gy : Math.max(y, gy), vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, yaw: 0, ground: y === undefined, hopT: Math.random(), cd: 2 + Math.random() * 2, hp: 2, frozen: 0, side: Math.random() < 0.5 ? -1 : 1, g, ice };
  AL.list.push(A); alPlace(A);
  return A;
}
function alDrop(g) { MAD.moon.g.remove(g); g.traverse(o => { if (o.isMesh && o.geometry !== AL.res.sph && o.geometry !== AL.res.beamG) o.geometry.dispose(); }); }
function alPlace(A) { A.g.position.set(A.x, A.y, A.z); A.g.rotation.y = A.yaw; }
function alRemove(A) {
  alDrop(A.g);
  AL.list.splice(AL.list.indexOf(A), 1);
}
function alHurt(A, dmg, how) {
  if (A.dead) return;
  A.hp -= dmg;
  for (let i = 0; i < 20; i++) emit(PART.add, MOON.x + A.x, MOON.y + A.y + 1.2, MOON.z + A.z, R_(5), R_(5) + 2, R_(5), 0.5, 0.22, 0.5, 1, 0.4, 2, 1);
  tone(1200, 0.12, 0.05, 'square');
  if (A.hp <= 0) alKill(A, how);
}
function alKill(A, how) {
  A.dead = true; A.deadT = 2.5; A.frozen = 0; A.ice.visible = false;
  A.kx += R_(4); A.kz += R_(4); A.vy = 3; A.ground = false;
  MV.kills++;
  tone(900, 0.4, 0.06, 'sine'); tone(600, 0.4, 0.06, 'sine', 0.12); tone(300, 0.5, 0.06, 'sine', 0.24);
  if (how) toast(t(`moon.alien_${how}`, { n: MV.kills }), 2);
}
// a hit on someone (the player on foot, or the car he drives): thrown away from p, nobody gets hurt
function alZap(p, r, k) {
  const V = MV.cur, lx = V ? V.x : PL.x - MOON.x, ly = V ? V.y : PL.y - MOON.y, lz = V ? V.z : PL.z - MOON.z;
  const d = Math.hypot(lx - p.x, lz - p.z);
  if (d > r || Math.abs(ly + 1 - p.y) > r + 1) return false;
  const l = d || 1, f = k * (0.5 + 0.5 * (1 - d / r)), dx = d ? (lx - p.x) / l : Math.cos(TT), dz = d ? (lz - p.z) / l : Math.sin(TT);
  if (V) { V.kx += dx * f; V.kz += dz * f; V.vy = Math.max(V.vy, f * 0.6); V.ground = false; }
  else { PL.vy = Math.max(PL.vy, f * 0.8); PL.ground = false; MV.pk[0] = dx * f; MV.pk[1] = dz * f; }
  PHYS.shake = Math.min(1.4, PHYS.shake + 0.6);
  if (MV.hitT <= 0) { MV.hitT = 3; toast(t('moon.zap'), 2); }
  return true;
}
function alBolt(p, v, r, k, ring) {
  const R = alRes(), m = new THREE.Mesh(R.boltG, R.bolt); m.position.copy(p); m.scale.setScalar(r > 2 ? 2 : 1); m.frustumCulled = false; MAD.moon.g.add(m);
  AL.bolts.push({ p: p.clone(), v: v.clone(), r, k, m, ring, t: 0 });
  tone(r > 2 ? 300 : 1400, 0.2, 0.04, 'sawtooth');
}
function alBoltTick(dt) {
  const V = MV.cur, lx = V ? V.x : PL.x - MOON.x, ly = V ? V.y : PL.y - MOON.y, lz = V ? V.z : PL.z - MOON.z, hr = V ? MV_SPEC[V.kind].r : 1;
  for (let i = AL.bolts.length - 1; i >= 0; i--) {
    const B = AL.bolts[i]; B.t += dt;
    let hit = false;
    for (let s = 0; s < 3 && !hit; s++) {
      B.p.addScaledVector(B.v, dt / 3);
      if (B.p.y <= moonG(B.p.x, B.p.z, B.p.y + 0.5) || mhInside(B.p.x, B.p.y, B.p.z)) hit = true;
      else if (Math.hypot(B.p.x - lx, B.p.y - ly - 1, B.p.z - lz) < hr) hit = true;
    }
    B.m.position.copy(B.p);
    if (B.ring) B.ring.material.opacity = 0.5 + 0.4 * Math.sin(TT * 20);
    emit(PART.add, MOON.x + B.p.x, MOON.y + B.p.y, MOON.z + B.p.z, R_(0.5), R_(0.5), R_(0.5), 0.35, B.r > 2 ? 0.7 : 0.3, 0.4, 1, 0.4, 0, 1.4);
    if (!hit && B.t < 5) continue;
    const x = MOON.x + B.p.x, y = MOON.y + B.p.y, z = MOON.z + B.p.z, n = B.r > 2 ? 60 : 20;
    for (let j = 0; j < n; j++) { const a = Math.random() * 6.28, sp = 2 + Math.random() * 3 * B.r; emit(PART.add, x, y + 0.3, z, Math.cos(a) * sp, 1 + Math.random() * 4, Math.sin(a) * sp, 0.6, 0.3, 0.4, 1, 0.4, 2, 1); }
    if (B.r > 2) { noiseBurst(0.6, 200, 1, 0.3, 'lowpass', 60); mvKnockAll(B.p, B.r + 2, 6, MV.cur); }
    alZap(B.p, B.r, B.k);
    MAD.moon.g.remove(B.m); if (B.ring) MAD.moon.g.remove(B.ring);
    AL.bolts.splice(i, 1);
  }
}
function alAlien(A, dt, T) {
  const dx = T.x - A.x, dz = T.z - A.z, d = Math.hypot(dx, dz) || 1;
  if (A.dead) {
    A.deadT -= dt; A.g.rotation.x = Math.min(1.5, A.g.rotation.x + dt * 3);
    if (A.deadT < 1) A.g.scale.setScalar(Math.max(0.01, A.deadT));
    if (Math.random() < dt * 10) emit(PART.add, MOON.x + A.x, MOON.y + A.y + 0.5, MOON.z + A.z, R_(0.5), 1, R_(0.5), 0.8, 0.3, 0.4, 1, 0.4, 0, 1);
  } else if (A.frozen > 0) {
    A.frozen -= dt; A.ice.visible = A.frozen > 0;
  } else {
    A.yaw += mvWrap(Math.atan2(-dx, -dz) - A.yaw) * Math.min(1, dt * 6);
    // they hop in the low gravity: closer when far, back off when you come near, always a little sideways
    if (A.ground && (A.hopT -= dt) <= 0) {
      A.hopT = 0.4 + Math.random() * 0.8;
      if (Math.random() < 0.15) A.side = -A.side;
      const w = d > 22 ? 1 : d < 10 ? -1 : 0, sp = 3 + Math.random() * 2;
      A.vx = (dx / d * w - dz / d * A.side * 0.7) * sp; A.vz = (dz / d * w + dx / d * A.side * 0.7) * sp;
      A.vy = 2 + Math.random() * 1.5; A.ground = false;
    }
    A.cd -= dt;
    if (A.cd <= 0 && d < 45) {
      A.cd = 2 + Math.random() * 2.5;
      const p = _alv.set(A.x - Math.sin(A.yaw) * 0.5, A.y + 0.65, A.z - Math.cos(A.yaw) * 0.5);
      const v = new THREE.Vector3(T.x + R_(1.5) - p.x, T.y + 1 - p.y, T.z + R_(1.5) - p.z).normalize().multiplyScalar(16);
      alBolt(p, v, 1.3, 5);
    }
  }
  if (!A.ground) {
    A.vy -= 1.62 * dt;
    const nx = A.x + (A.vx + A.kx) * dt, nz = A.z + (A.vz + A.kz) * dt;
    if (!mhInside(nx, A.y + 1, nz) && Math.hypot(nx, nz) < MOON.R - 4) { A.x = nx; A.z = nz; } else { A.vx = A.vz = A.kx = A.kz = 0; }
    A.y += A.vy * dt;
    const gy = moonG(A.x, A.z, A.y + 1);
    if (A.y <= gy && A.vy <= 0) { A.y = gy; A.ground = true; A.vx = A.vz = 0; A.kx *= 0.3; A.kz *= 0.3; }
  } else {
    const gy = moonG(A.x, A.z, A.y + 1);
    if (gy < A.y - 0.3) A.ground = false; else A.y = gy;
  }
  alPlace(A);
  if (A.dead && A.deadT <= 0) alRemove(A);
}

// ---------- small saucers: fly in, hover, beam three of them down, fly away ----------
function alUfoModel() {
  const R = alRes(), g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  cyl(1.3, 3.2, 0.6, R.hull, 0, 0.3, 0, spin, 24); cyl(3.2, 1.6, 0.5, R.dark, 0, -0.25, 0, spin, 24);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; alBall(R.lamps[i % 4], 0.2, Math.cos(a) * 3.1, 0, Math.sin(a) * 3.1, spin); }
  alBall(R.skin, 0.45, 0, 0.85, 0, g); alBall(R.eye, 0.12, -0.17, 0.9, -0.36, g, 1, 0.6, 0.5); alBall(R.eye, 0.12, 0.17, 0.9, -0.36, g, 1, 0.6, 0.5);
  alBall(R.dome, 1.15, 0, 0.55, 0, g, 1, 0.8, 1); hat(g, 0, 1.32, 0, 0.55, 0, -0.1);
  const beam = new THREE.Mesh(R.beamG, R.beam); beam.position.y = -0.5; beam.visible = false; beam.frustumCulled = false; g.add(beam);
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { g, spin, beam };
}
function alUfo() {
  if (MAD.mode !== 'moon') return null;
  const lx = PL.x - MOON.x, lz = PL.z - MOON.z;
  for (let k = 0; k < 20; k++) {
    const a = Math.random() * 6.28, r = 22 + Math.random() * 16, tx = lx + Math.cos(a) * r, tz = lz + Math.sin(a) * r;
    if (Math.hypot(tx, tz) > MOON.R - 20 || mhInside(tx, moonG(tx, tz, 400) - 1, tz)) continue;
    const { g, spin, beam } = alUfoModel(); MAD.moon.g.add(g);
    const fx = tx + Math.cos(a) * 140, fz = tz + Math.sin(a) * 140;
    const U = { g, spin, beam, x: fx, z: fz, y: moonG(tx, tz, 400) + 70, tx, tz, st: 'in', t: 0, hp: 5, n: 0, vy: 0 };
    AL.ufos.push(U); g.position.set(U.x, U.y, U.z);
    if (!AL.said) { AL.said = true; toast(t('moon.aliens'), 5); }
    return U;
  }
  return null;
}
function alUfoHurt(U, dmg) {
  if (U.st === 'fall') return;
  U.hp -= dmg;
  burst(MOON.x + U.x, MOON.y + U.y, MOON.z + U.z, 25, 'spark', 1.5);
  if (U.hp <= 0) { U.st = 'fall'; U.vy = 0; U.beam.visible = false; MV.kills++; toast(t('moon.ufo_kill', { n: MV.kills }), 2.5); }
}
function alUfoTick(U, dt) {
  U.t += dt; U.spin.rotation.y += dt * (U.st === 'fall' ? 9 : 3);
  const gy = moonG(U.x, U.z, U.y), hov = moonG(U.tx, U.tz, 400) + 9;
  if (U.st === 'in') {
    const dx = U.tx - U.x, dz = U.tz - U.z, d = Math.hypot(dx, dz), sp = Math.min(30, d * 1.5 + 2) * dt;
    if (d > 0.3) { U.x += dx / d * Math.min(sp, d); U.z += dz / d * Math.min(sp, d); }
    U.y += (hov - U.y) * Math.min(1, dt * 1.2);
    if (d < 0.5 && Math.abs(U.y - hov) < 1) { U.st = 'drop'; U.t = 0; U.beam.visible = true; tone(500, 1.5, 0.05, 'sine'); tone(750, 1.5, 0.04, 'sine', 0.2); }
  } else if (U.st === 'drop') {
    U.y = hov + Math.sin(U.t * 2) * 0.3;
    U.beam.scale.set(2.2, U.y - 0.5 - gy, 2.2);
    if (U.n < 3 && U.t > 0.6 + U.n * 0.8 && AL.list.filter(A => !A.dead).length < 9) { U.n++; const A = alAdd(U.x + R_(1), U.z + R_(1), U.y - 2); if (A) A.vy = -2; }
    if (U.t > 3.4) { U.st = 'out'; U.t = 0; U.beam.visible = false; U.a = Math.random() * 6.28; }
  } else if (U.st === 'out') {
    U.y += Math.min(25, U.t * 10) * dt; U.x += Math.cos(U.a) * U.t * 12 * dt; U.z += Math.sin(U.a) * U.t * 12 * dt;
    if (U.t > 7) return true;
  } else {
    // shot down: it spins, smokes and falls; on the ground it blows up
    U.vy -= 6 * dt; U.y += U.vy * dt; U.g.rotation.z = Math.min(0.8, U.g.rotation.z + dt);
    emit(PART.soft, MOON.x + U.x, MOON.y + U.y, MOON.z + U.z, R_(0.5), 1, R_(0.5), 2.5, 1, 0.15, 0.14, 0.15, -0.3, 0.8, 1.4);
    if (U.y <= gy + 0.5) {
      explode(MOON.x + U.x, MOON.y + gy, MOON.z + U.z, 1.2);
      for (const A of AL.list) if (!A.dead && Math.hypot(A.x - U.x, A.z - U.z) < 6) alKill(A, null);
      mvKnockAll({ x: U.x, y: gy + 1, z: U.z }, 8, 8);
      return true;
    }
  }
  U.g.position.set(U.x, U.y, U.z);
  return false;
}

// ---------- the mothership: the Moon's boss ----------
function alBossModel() {
  const R = alRes(), g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  cyl(7, 20, 3, R.hull, 0, 1.5, 0, spin, 48); cyl(20.3, 20.3, 0.9, R.dark, 0, -0.45, 0, spin, 48); cyl(20, 12, 2.6, R.hull, 0, -2.2, 0, spin, 48);
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.28; alBall(R.lamps[i % 4], 0.65, Math.cos(a) * 20.6, -0.45, Math.sin(a) * 20.6, spin); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.3; alBall(R.dark, 1.3, Math.cos(a) * 9, -3.6, Math.sin(a) * 9, spin); alBall(R.core, 0.5, Math.cos(a) * 9, -4.7, Math.sin(a) * 9, spin); }
  // the captain sits under the dome and watches you
  alBall(R.skin, 2, 0, 4.2, 0, g, 1, 1.15, 1); alBall(R.eye, 0.55, -0.75, 4.4, -1.75, g, 1, 0.55, 0.4); alBall(R.eye, 0.55, 0.75, 4.4, -1.75, g, 1, 0.55, 0.4);
  alBall(R.dome, 6.5, 0, 2.6, 0, g, 1, 0.65, 1); hat(g, 0, 6.3, 0, 3, 0, -0.1);
  const core = alBall(R.core, 2.6, 0, -3.8, 0, g);
  const beam = new THREE.Mesh(R.beamG, R.beam); beam.position.y = -4; beam.visible = false; beam.frustumCulled = false; g.add(beam);
  const laser = new THREE.Mesh(R.laserG, R.laser); laser.visible = false; laser.frustumCulled = false;
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { g, spin, core, beam, laser };
}
function alHud() {
  if (!AL.el) {
    AL.el = document.createElement('div'); AL.el.id = 'boss3';
    AL.el.innerHTML = '<div class="bn"></div><div class="bb"><i></i></div>';
    document.body.appendChild(AL.el);
  }
  const B = AL.boss;
  AL.el.style.display = B && !B.dying && B.st !== 'in' ? 'block' : 'none';
  if (!B) return;
  AL.el.children[0].textContent = t('moon.boss_name');
  AL.el.children[1].firstChild.style.width = Math.max(0, B.hp).toFixed(1) + '%';
}
function alBossStart() {
  if (AL.boss || MAD.mode !== 'moon') return null;
  const m = alBossModel(), lx = PL.x - MOON.x, lz = PL.z - MOON.z, a = Math.random() * 6.28;
  MAD.moon.g.add(m.g); MAD.moon.g.add(m.laser);
  const B = Object.assign(m, { x: lx + Math.cos(a) * 180, z: lz + Math.sin(a) * 180, y: 140, ang: a, hp: 100, st: 'in', atk: null, atkT: 3, last: '', frozen: 0, hurtT: 0, dying: false, vy: 0, t: 0 });
  B.x = clamp(B.x, -MOON.R, MOON.R); B.z = clamp(B.z, -MOON.R, MOON.R);
  AL.boss = B; AL.bossT = 1e9;
  toast(t('moon.boss'), 5);
  tone(55, 3, 0.25, 'sawtooth'); tone(82, 3, 0.15, 'sawtooth', 0.5); tone(110, 2.5, 0.12, 'square', 1.2);
  B.g.position.set(B.x, B.y, B.z);
  alHud();
  return B;
}
// the hull is a flat lens 40 m across; the green core underneath takes double
function alBossNear(x, y, z, r) {
  const B = AL.boss; if (!B || B.dying) return 0;
  if (Math.hypot(x - B.x, y - (B.y - 3.8), z - B.z) < 2.6 + r) return 2;
  const h = Math.hypot(x - B.x, z - B.z) / (20 + r), v = (y - B.y + 0.5) / (3.5 + r);
  return h * h + v * v < 1 ? 1 : 0;
}
function alBossHurt(dmg, core, x, y, z) {
  const B = AL.boss; if (!B || B.dying || B.st === 'in') return;
  B.hp -= dmg * (core ? 2 : 1); B.hurtT = 0.15;
  burst(MOON.x + x, MOON.y + y, MOON.z + z, core ? 50 : 25, 'spark', core ? 2.5 : 1.5);
  tone(core ? 160 : 220, 0.2, 0.1, 'square');
  if (core && B.coreSaid !== true) { B.coreSaid = true; toast(t('moon.boss_core'), 2.5); }
  if (B.hp < 50 && !B.half) { B.half = true; toast(t('moon.boss_half'), 3); }
  if (B.hp <= 0) {
    B.dying = true; B.vy = 0; B.atk = null; B.beam.visible = false; B.laser.visible = false;
    toast(t('moon.boss_down'), 3); noiseBurst(2, 90, 1, 0.6, 'lowpass', 40);
  }
  alHud();
}
function alBossGround(B) { return moonG(B.x, B.z, 400); }
function alBossAttack(B, dt, T) {
  const A = B.atk; A.t += dt;
  const gy = alBossGround(B);
  if (A.kind === 'beam') {
    // the ship comes over you first, then the green beam lifts you to it, and it spits you out far away
    if (!A.on && A.t > 1 && (Math.hypot(T.x - B.x, T.z - B.z) < 3 || A.t > 6)) A.on = A.t;
    const on = !!A.on;
    B.core.scale.setScalar(2.6 * (1 + (on ? 0.15 : 0.3 * Math.max(0, Math.sin(A.t * 14)))));
    B.beam.visible = on;
    if (on) {
      B.beam.scale.set(5, B.y - 4 - gy, 5);
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = Math.random() * 4.5; emit(PART.add, MOON.x + B.x + Math.cos(a) * r, MOON.y + gy + Math.random() * (B.y - gy), MOON.z + B.z + Math.sin(a) * r, 0, 4, 0, 1, 0.3, 0.4, 1, 0.6, 0, 0.3); }
      loopSound('ufoBeam', true, { osc: 'sine', f: 300, vib: 7, gain: 0.04 });
      const V = MV.cur, ux = V ? V.x : T.x, uz = V ? V.z : T.z, uy = V ? V.y : T.y, d = Math.hypot(ux - B.x, uz - B.z);
      if (d < 5.5 && uy < B.y - 2) {
        const tx = (B.x - ux) * 0.8, tz = (B.z - uz) * 0.8;
        if (V) { V.ground = false; V.vy = Math.min(V.vy + 10 * dt, 5); V.kx = tx; V.kz = tz; }
        else { PL.ground = false; PL.vy = Math.min(PL.vy + 10 * dt, 5); MV.pk[0] = tx; MV.pk[1] = tz; }
        if (!A.said) { A.said = true; toast(t('moon.beam'), 2.5); }
        if (uy > B.y - 9) {
          const a = Math.random() * 6.28;
          if (V) { V.kx = Math.cos(a) * 14; V.kz = Math.sin(a) * 14; V.vy = 4; } else { MV.pk[0] = Math.cos(a) * 14; MV.pk[1] = Math.sin(a) * 14; PL.vy = 4; }
          toast(t('moon.beam_spit'), 2.5); noiseBurst(0.5, 600, 1, 0.3, 'bandpass', 200);
          A.t = 99;
        }
      }
    }
    if (A.on && A.t > A.on + 5) { B.beam.visible = false; B.core.scale.setScalar(2.6); loopSound('ufoBeam', false); return true; }
  } else if (A.kind === 'rain') {
    // rings on the ground first, then plasma falls into each of them
    if (!A.spots) {
      A.spots = [];
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * 6.28, r = i ? 3 + Math.random() * 13 : 0, x = T.x + Math.cos(a) * r, z = T.z + Math.sin(a) * r, y = moonG(x, z, T.y + 6);
        const ring = new THREE.Mesh(alRes().ringG, alRes().ring.clone()); ring.scale.setScalar(3.5); ring.position.set(x, y + 0.15, z); ring.frustumCulled = false; MAD.moon.g.add(ring);
        A.spots.push({ x, y, z, ring, at: 0.6 + i * 0.12 });
      }
      tone(700, 0.8, 0.05, 'triangle');
    }
    for (const S of A.spots) {
      if (S.at <= 0 || A.t < S.at) continue;
      S.at = 0;
      const p = _alv.set(B.x, B.y - 4, B.z), tm = 1.4;
      alBolt(p, new THREE.Vector3((S.x - p.x) / tm, (S.y - p.y) / tm, (S.z - p.z) / tm), 3.5, 7, S.ring);
    }
    if (A.t > 2.2) return true;
  } else if (A.kind === 'drop') {
    B.beam.visible = A.t < 2.4; B.beam.scale.set(2.5, B.y - 4 - gy, 2.5);
    if ((A.n || 0) < 3 && A.t > 0.5 + (A.n || 0) * 0.6) {
      A.n = (A.n || 0) + 1;
      if (AL.list.filter(L => !L.dead).length < 9) { const L = alAdd(B.x + R_(3), B.z + R_(3), B.y - 6); if (L) L.vy = -8; }
    }
    if (A.t > 2.6) { B.beam.visible = false; return true; }
  } else if (A.kind === 'laser') {
    // a red ray from the core sweeps across the ground through where you stand
    if (!A.a) {
      const dx = T.x - B.x, dz = T.z - B.z, d = Math.hypot(dx, dz) || 1;
      A.a = { x: T.x + dz / d * 22, z: T.z - dx / d * 22 }; A.b = { x: T.x - dz / d * 22, z: T.z + dx / d * 22 };
    }
    const k = clamp((A.t - 0.8) / 2.6, 0, 1), px = A.a.x + (A.b.x - A.a.x) * k, pz = A.a.z + (A.b.z - A.a.z) * k, py = moonG(px, pz, 400);
    const o = _alv.set(B.x, B.y - 4, B.z), dir = new THREE.Vector3(px - o.x, py - o.y, pz - o.z), len = dir.length();
    B.laser.visible = true; B.laser.position.copy(o); B.laser.quaternion.setFromUnitVectors(_alu, dir.divideScalar(len));
    B.laser.scale.set(A.t < 0.8 ? 0.3 : 1 + 0.3 * Math.sin(A.t * 40), len, A.t < 0.8 ? 0.3 : 1);
    B.laser.material.opacity = A.t < 0.8 ? 0.3 : 0.9;
    if (A.t >= 0.8) {
      loopSound('ufoLaser', true, { osc: 'sawtooth', f: 90, vib: 11, gain: 0.05 });
      for (let i = 0; i < 4; i++) emit(PART.add, MOON.x + px + R_(0.6), MOON.y + py + 0.2, MOON.z + pz + R_(0.6), R_(3), 2 + Math.random() * 4, R_(3), 0.5, 0.35, 1, 0.3, 0.15, 3, 1);
      if (Math.random() < dt * 30) emit(PART.add, MOON.x + px, MOON.y + py + 0.1, MOON.z + pz, 0, 0.2, 0, 3, 0.6, 1, 0.25, 0.05, 0, 1);
      alZap({ x: px, y: py + 1, z: pz }, 2.4, 8);
      mvKnockAll({ x: px, y: py + 1, z: pz }, 3, 6, MV.cur);
      for (const L of AL.list) if (!L.dead && Math.hypot(L.x - px, L.z - pz) < 2) alKill(L, null);
    }
    if (A.t > 3.6) { B.laser.visible = false; loopSound('ufoLaser', false); return true; }
  }
  return false;
}
function alBossTick(B, dt, T) {
  B.t += dt; B.hurtT -= dt;
  B.spin.rotation.y += dt * (B.dying ? 2.5 : 0.5);
  const R = alRes();
  if (B.dying) {
    // it lists, smokes and comes down; the crash takes every alien with it
    B.vy -= 3 * dt; B.y += B.vy * dt; B.g.rotation.z = Math.min(0.35, B.g.rotation.z + dt * 0.12);
    for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = Math.random() * 18; emit(PART.soft, MOON.x + B.x + Math.cos(a) * r, MOON.y + B.y, MOON.z + B.z + Math.sin(a) * r, R_(1), 2, R_(1), 3, 2 + Math.random() * 2, 0.15, 0.14, 0.15, -0.3, 0.8, 1.4); }
    if (Math.random() < dt * 4) { const a = Math.random() * 6.28, r = Math.random() * 18; explode(MOON.x + B.x + Math.cos(a) * r, MOON.y + B.y - 2, MOON.z + B.z + Math.sin(a) * r, 0.7); }
    B.g.position.set(B.x, B.y, B.z);
    if (B.y - 3 <= alBossGround(B)) {
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; explode(MOON.x + B.x + Math.cos(a) * 12, MOON.y + B.y - 3, MOON.z + B.z + Math.sin(a) * 12, 1.6); }
      explode(MOON.x + B.x, MOON.y + B.y - 3, MOON.z + B.z, 3);
      PHYS.shake = 2;
      mvKnockAll({ x: B.x, y: B.y - 2, z: B.z }, 35, 14);
      for (const L of AL.list) if (!L.dead) alKill(L, null);
      for (const U of AL.ufos) if (U.st !== 'fall') { U.st = 'out'; U.t = 0; U.beam.visible = false; U.a = Math.random() * 6.28; }
      alBossRemove();
      AL.wins++; AL.bossT = 180;
      toast(t('moon.boss_win', { n: AL.wins }), 6);
      tone(523, 0.4, 0.12, 'triangle'); tone(659, 0.4, 0.12, 'triangle', 0.2); tone(784, 0.4, 0.12, 'triangle', 0.4); tone(1046, 0.9, 0.12, 'triangle', 0.6);
    }
    return;
  }
  const lx = T.x, lz = T.z;
  if (B.st === 'in') {
    const gy = moonG(lx, lz, 400);
    const tx = lx + Math.cos(B.ang) * 40, tz = lz + Math.sin(B.ang) * 40, dx = tx - B.x, dz = tz - B.z, d = Math.hypot(dx, dz);
    B.x += dx / (d || 1) * Math.min(d, 35 * dt); B.z += dz / (d || 1) * Math.min(d, 35 * dt);
    B.y += (gy + 26 - B.y) * Math.min(1, dt * 0.8);
    if (d < 3) { B.st = 'fight'; alHud(); }
  } else {
    // circles around you at 40 m, high enough to pass over the houses; during the beam it hangs right above you
    if (B.frozen > 0) B.frozen -= dt;
    else B.ang += dt * 0.15;
    const over = B.atk && B.atk.kind === 'beam', tx = over ? lx : lx + Math.cos(B.ang) * 40, tz = over ? lz : lz + Math.sin(B.ang) * 40;
    const dx = tx - B.x, dz = tz - B.z, d = Math.hypot(dx, dz), sp = (B.frozen > 0 ? 1 : over ? (B.atk.on ? 2.5 : 16) : 12) * dt;
    if (d > 0.1) { B.x += dx / d * Math.min(d, sp); B.z += dz / d * Math.min(d, sp); }
    const r = Math.hypot(B.x, B.z); if (r > MOON.R - 10) { B.x *= (MOON.R - 10) / r; B.z *= (MOON.R - 10) / r; }
    const top = Math.max(alBossGround(B), moonG(lx, lz, 400));
    B.y += (top + 22 + Math.sin(B.t * 0.7) * 1.5 - B.y) * Math.min(1, dt * 0.8);
    if (B.atk) { if (alBossAttack(B, dt, T)) { B.atk = null; B.atkT = 2.5 + Math.random() * 2; } }
    else if (B.frozen <= 0 && (B.atkT -= dt) <= 0) {
      const opts = ['beam', 'rain', 'drop'].concat(B.hp < 50 ? ['laser', 'laser'] : []).filter(k => k !== B.last);
      B.last = opts[Math.floor(Math.random() * opts.length)];
      B.atk = { kind: B.last, t: 0 };
    }
  }
  B.core.material = B.hurtT > 0 ? R.lamps[0] : R.core;
  B.g.position.set(B.x, B.y, B.z);
  if (B.frozen > 0 && Math.random() < dt * 20) emit(PART.add, MOON.x + B.x + R_(18), MOON.y + B.y + R_(2), MOON.z + B.z + R_(18), 0, -0.5, 0, 1, 0.5, 0.55, 0.85, 1, 0, 1);
  loopSound('ufo', true, { osc: 'sine', f: 48, vib: 3, gain: 0.05 });
}
function alBossRemove() {
  const B = AL.boss; if (!B) return;
  alDrop(B.g); MAD.moon.g.remove(B.laser);
  if (B.atk && B.atk.spots) for (const S of B.atk.spots) MAD.moon.g.remove(S.ring);
  AL.boss = null;
  loopSound('ufo', false); loopSound('ufoBeam', false); loopSound('ufoLaser', false);
  alHud();
}

// ---------- hits from the player's side: shells, rockets, snowballs, the frost ray, cars ----------
// local Moon coordinates; true when something of theirs is there (for shells and rockets to burst on)
function alNear(x, y, z, r) {
  if (AL.list.some(A => !A.dead && Math.hypot(x - A.x, y - A.y - 1, z - A.z) < r + 0.7)) return true;
  if (AL.ufos.some(U => U.st !== 'fall' && Math.hypot(x - U.x, (y - U.y) * 2.5, z - U.z) < r + 3.3)) return true;
  return alBossNear(x, y, z, r) > 0;
}
function alDamage(x, y, z, r, dmg, how) {
  let n = 0;
  for (const A of [...AL.list]) if (!A.dead && Math.hypot(x - A.x, y - A.y - 1, z - A.z) < r + 0.7) { alHurt(A, dmg, how); n++; }
  for (const U of AL.ufos) if (U.st !== 'fall' && Math.hypot(x - U.x, y - U.y, z - U.z) < r + 3.5) { alUfoHurt(U, dmg); n++; }
  const c = alBossNear(x, y, z, r);
  if (c) { alBossHurt(dmg, c === 2, x, y, z); n++; }
  return n + abDamage(x, y, z, r, dmg);
}
// a tank shell bursts: 6 on a direct hit for the small ones, 8 for the mothership
function alBoom(p) {
  for (const A of [...AL.list]) {
    if (A.dead) continue;
    const d = Math.hypot(A.x - p.x, A.y + 1 - p.y, A.z - p.z);
    if (d < 5) alHurt(A, d < 2.5 ? 6 : 3, 'kill');
  }
  for (const U of AL.ufos) if (U.st !== 'fall' && Math.hypot(U.x - p.x, U.y - p.y, U.z - p.z) < 6) alUfoHurt(U, 3);
  const c = alBossNear(p.x, p.y, p.z, 2);
  if (c) alBossHurt(c === 2 ? 5 : 4, c === 2, p.x, p.y, p.z);
  abDamage(p.x, p.y, p.z, 2, 5);
}
// weapons on foot: world coordinates, as weaponHit gets them
function alHit(x, y, z, r, dmg) {
  if (MAD.mode !== 'moon') return 0;
  return alDamage(x - MOON.x, y - MOON.y, z - MOON.z, r, dmg, 'kill');
}
function alFreezeRay(ox, oy, oz, dx, dy, dz, len) {
  if (MAD.mode !== 'moon') return;
  const hitAt = (x, y, z, r) => { const px = MOON.x + x - ox, py = MOON.y + y - oy, pz = MOON.z + z - oz, s = px * dx + py * dy + pz * dz; return s > 0 && s < len && Math.hypot(px - dx * s, py - dy * s, pz - dz * s) < r; };
  for (const A of AL.list) if (!A.dead && hitAt(A.x, A.y + 1, A.z, 1.5)) { A.frozen = 3; A.ice.visible = true; }
  abFreezeRay(hitAt);
  const B = AL.boss;
  // the ray is 26 m: from under the ship it reaches the core and stops the ship for a moment
  if (B && !B.dying && hitAt(B.x, B.y - 3.8, B.z, 4)) { if (B.frozen <= 0) toast(t('moon.boss_frozen'), 2); B.frozen = 1.5; }
}
function alSnowballs() {
  for (const S of PHYS.props.values()) {
    if (!S.spec.thrown || S.dead) continue;
    const p = S.b.position, x = p.x - MOON.x, y = p.y - MOON.y, z = p.z - MOON.z;
    if (y < -50) continue;
    if (alDamage(x, y, z, 0.1, S.spec.dmg || 1, 'snow')) { S.dead = true; burst(p.x, p.y, p.z, 20, 'snow', 1); }
  }
}
function alCars() {
  const V = MV.cur;
  for (const A of AL.list) {
    if (A.dead) continue;
    for (const C of MV.list) {
      const r = MV_SPEC[C.kind].r, d = Math.hypot(A.x - C.x, A.z - C.z);
      if (d > r + 0.5 || Math.abs(A.y - C.y) > 2) continue;
      if (C === V && (Math.abs(C.v) > 4 || C.vy < -3)) { alKill(A, 'crush'); break; }
      const l = d || 1; A.x = C.x + (A.x - C.x) / l * (r + 0.5); A.z = C.z + (A.z - C.z) / l * (r + 0.5);
    }
  }
  // a car flung up by a launch pad rams the mothership from below
  const B = AL.boss;
  if (V && B && !B.dying && B.st !== 'in' && alBossNear(V.x, V.y + 1, V.z, MV_SPEC[V.kind].r)) {
    alBossHurt(10, alBossNear(V.x, V.y + 1, V.z, MV_SPEC[V.kind].r) === 2, V.x, V.y + 1, V.z);
    V.vy = -6; V.kx += (V.x - B.x) * 0.3; V.kz += (V.z - B.z) * 0.3;
    toast(t('moon.boss_ram'), 2.5); PHYS.shake = Math.min(1.5, PHYS.shake + 1);
  }
}
// a house that lands on them is the end of them, as for the robots
function alHouseLanded() {
  for (const A of AL.list) if (!A.dead && (mhInside(A.x, A.y + 0.5, A.z) || mhInside(A.x, A.y + 1.5, A.z))) { A.y = moonG(A.x, A.z, 400); alKill(A, 'house'); }
}
function alTick(dt) {
  const T = mvTarget();
  AL.t -= dt;
  if (AL.t <= 0) {
    AL.t = 25 + Math.random() * 12;
    if (!AL.boss && AL.ufos.length < 2 && AL.list.filter(A => !A.dead).length < 7) alUfo();
  }
  AL.bossT -= dt;
  if (AL.bossT <= 0 && !AL.boss) alBossStart();
  alSnowballs(); alCars();
  for (const A of [...AL.list]) alAlien(A, dt, T);
  for (let i = AL.ufos.length - 1; i >= 0; i--) {
    const U = AL.ufos[i];
    if (alUfoTick(U, dt)) { alDrop(U.g); AL.ufos.splice(i, 1); }
  }
  if (AL.boss) alBossTick(AL.boss, dt, T);
  abTick(dt, T);
  alBoltTick(dt);
}
function alLeave() {
  for (const A of [...AL.list]) alRemove(A);
  for (const U of AL.ufos) alDrop(U.g);
  for (const B of AL.bolts) { MAD.moon.g.remove(B.m); if (B.ring) MAD.moon.g.remove(B.ring); }
  AL.ufos.length = 0; AL.bolts.length = 0;
  alBossRemove(); abReset(); AB.said = false;
  AL.t = 20; AL.bossT = Math.max(Math.min(AL.bossT, 180), 60);
}
