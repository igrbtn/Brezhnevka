// ===== two more bosses of the strange zone, by turns: the Snow King and the Fire Serpent =====
// the King stands 25 m tall, throws giant snowballs with a warning ring and calls snowmen; the Serpent circles in the
// sky and dives at you breathing fire. Both have a health bar, the player has three hearts; losing sends the boss away
const BIG = { t: 150, b: null, next: 'king', wins: +(localStorage.getItem('brezh.bigwins') || 0), el: null, res: null };
function bigHud() {
  if (BIG.el) return;
  BIG.el = document.createElement('div'); BIG.el.id = 'boss2';
  BIG.el.innerHTML = '<div class="bn"></div><div class="bb"><i></i></div><div class="bh"></div>';
  document.body.appendChild(BIG.el);
}
function bigBar() {
  bigHud();
  const B = BIG.b;
  BIG.el.style.display = B && !B.dying ? 'block' : 'none';
  if (!B) return;
  BIG.el.children[0].textContent = t(`big.${B.kind}`);
  BIG.el.children[1].firstChild.style.width = (Math.max(0, B.hp) * 100).toFixed(1) + '%';
  BIG.el.children[2].textContent = '♥'.repeat(Math.max(0, B.me));
}
function bigRes() {
  if (BIG.res) return BIG.res;
  const R = {
    snow: std({ color: 0xf2f6ff, roughness: 0.85 }), gold: std({ color: 0xffc830, metalness: 0.8, roughness: 0.3, emissive: 0x402800 }),
    eye: new THREE.MeshBasicMaterial({ color: 0x40c0ff }), coal: std({ color: 0x141414 }), stick: std({ color: 0x4a3220 }),
    scale: std({ color: 0xc83a18, roughness: 0.5, emissive: 0x9a2a06, emissiveIntensity: 1.6 }), horn: std({ color: 0xffe0a0, roughness: 0.6 }), fireEye: new THREE.MeshBasicMaterial({ color: 0xffee40 }),
    ring: new THREE.MeshBasicMaterial({ color: 0x80c8ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
    sph: new THREE.SphereGeometry(1, 20, 14), cone: new THREE.ConeGeometry(1, 1, 8), cyl: new THREE.CylinderGeometry(1, 1, 1, 10), ringG: new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2)
  };
  for (const k in R) if (R[k].isMaterial) bendMat(R[k]);
  BIG.res = R;
  return R;
}
const _bigF = new THREE.Vector3();
function bigStart(kind) {
  if (BIG.b || BOSS.on || MAD.mode || DRG.d || SQ.q || giantAwake() || GNT.ride || pirFight() || pirBusy() || parkBusy() || parkFight()) return;
  const R = bigRes(), g = new THREE.Group(); scene.add(g);
  camera.getWorldDirection(_bigF); _bigF.y = 0; _bigF.normalize();
  const B = { kind, g, hp: 1, me: 3, t: 0, atkT: 4, safeT: 0, hurtT: 0, dying: 0, x: PL.x + _bigF.x * 60, z: PL.z + _bigF.z * 60, y: 0, balls: [], parts: {} };
  const ball = (m, r, x, y, z, p = g) => { const o = new THREE.Mesh(R.sph, m); o.scale.setScalar(r); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  if (kind === 'king') {
    // a giant snowman with a crown, a cape of icicles and two stick arms
    ball(R.snow, 6, 0, 5.5, 0); ball(R.snow, 4.4, 0, 13.5, 0); B.parts.head = ball(R.snow, 3.1, 0, 19.6, 0);
    for (const s of [-1, 1]) ball(R.eye, 0.5, s * 1.1, 20.3, 2.7);
    const nose = new THREE.Mesh(R.cone, std({ color: 0xe0661a })); bendMat(nose.material); nose.scale.set(0.6, 3, 0.6); nose.rotation.x = Math.PI / 2; nose.position.set(0, 19.6, 4.3); g.add(nose);
    const crown = new THREE.Mesh(R.cyl, R.gold); crown.scale.set(2.2, 1.2, 2.2); crown.position.y = 23; g.add(crown);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, s = new THREE.Mesh(R.cone, R.gold); s.scale.set(0.45, 1.4, 0.45); s.position.set(Math.cos(a) * 2, 24.2, Math.sin(a) * 2); g.add(s); }
    hat(g, 0, 23.3, 0, 1.95, -0.05, -0.08);
    for (let i = 0; i < 4; i++) ball(R.coal, 0.45, 0, 11.5 + i * 1.6, 4.2 - Math.abs(i - 1.5) * 0.3);
    B.parts.arms = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * 4, 15, 0); const a = new THREE.Mesh(R.cyl, R.stick); a.scale.set(0.3, 9, 0.3); a.position.y = 4; pv.add(a); pv.rotation.z = -s * 0.9; g.add(pv); return pv; });
    B.hits = [[0, 5.5, 6], [0, 13.5, 4.4], [0, 19.6, 3.1]];
  } else {
    // a chain of glowing segments that follows the head along its path
    const N = 16;
    B.seg = new THREE.InstancedMesh(R.sph, R.scale, N); B.seg.frustumCulled = false; B.seg.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(B.seg);
    B.head = new THREE.Group(); scene.add(B.head);
    ball(R.scale, 2.2, 0, 0, 0, B.head);
    for (const s of [-1, 1]) { ball(R.fireEye, 0.4, s * 0.9, 0.7, 1.7, B.head); const h = new THREE.Mesh(R.cone, R.horn); h.scale.set(0.35, 1.8, 0.35); h.position.set(s * 1, 1.9, -0.6); h.rotation.x = -0.6; B.head.add(h); }
    hat(B.head, 0, 1.75, 0.15, 1.25, -0.1, -0.1);
    const jaw = ball(R.scale, 1.4, 0, -0.9, 1.4, B.head); jaw.scale.set(1.3, 0.5, 1.4);
    B.trail = []; B.ang = Math.random() * 6.28; B.hx = B.x; B.hy = 24; B.hz = B.z; B.dive = null; B.N = N;
  }
  BIG.b = B;
  if (MAD.strike) strikeEnd();
  if (TOR.s) tornadoEnd();
  MET.on = null;
  bigBar();
  toast(t(`big.start_${kind}`), 4.5);
  noiseBurst(2, 80, 1, 0.7, 'lowpass', 140); tone(kind === 'king' ? 55 : 82, 1.8, 0.2, 'sawtooth');
  PHYS.shake = Math.min(1.4, PHYS.shake + 0.8);
}
function bigEnd() {
  const B = BIG.b; if (!B) return;
  scene.remove(B.g);
  if (B.seg) { scene.remove(B.seg); B.seg.dispose(); scene.remove(B.head); }
  for (const S of B.balls) { scene.remove(S.m); scene.remove(S.ring); }
  BIG.b = null;
  bigBar();
}
// hit points along the body: [x, y, z, radius]
function bigSpheres(B) {
  if (B.kind === 'king') return B.hits.map(([x, y, r]) => [B.x, y, B.z, r]);
  const out = [[B.hx, B.hy, B.hz, 2.4]];
  for (let i = 0; i < B.N; i++) { const p = B.trail[Math.min(B.trail.length - 1, (i + 1) * 6)]; if (p) out.push([p[0], p[1], p[2], 1.8 - i * 0.06]); }
  return out;
}
function bigNear(x, y, z, r) { const B = BIG.b; if (!B || B.dying) return false; for (const [a, b, c, s] of bigSpheres(B)) if (Math.hypot(x - a, y - b, z - c) < s + r) return true; return false; }
function bigHurt(d, x, y, z) {
  const B = BIG.b; if (!B || B.dying) return;
  B.hp -= d; B.hurtT = 0.25;
  burst(x, y, z, 30, 'spark', 2); burst(x, y, z, 20, 'snow', 2);
  tone(160 + Math.random() * 80, 0.3, 0.1, 'sawtooth');
  bigBar();
  if (B.hp <= 0) bigWin();
}
function bigHit(x, y, z, r, dmg) { if (bigNear(x, y, z, r)) { bigHurt(Math.min(0.12, dmg * 0.025), x, y, z); return 1; } return 0; }
function bigFreezeRay(ox, oy, oz, dx, dy, dz, len, dt) {
  const B = BIG.b; if (!B || B.dying) return;
  for (const [a, b, c, s] of bigSpheres(B)) {
    const px = a - ox, py = b - oy, pz = c - oz, k = px * dx + py * dy + pz * dz;
    if (k > 0 && k < len + s && Math.hypot(px - dx * k, py - dy * k, pz - dz * k) < s + 0.5) { B.atkT += dt * 0.6; bigHurt(0.02 * dt, a, b, c); return; }
  }
}
function bigPlayerHit(x, z, power) {
  const B = BIG.b; if (!B || B.safeT > 0) return;
  knock(x, z, power);
  B.safeT = 1.5; B.me--;
  bigBar();
  if (B.me > 0) { toast(t('big.hurt', { n: B.me }), 2); return; }
  toast(t(`big.lost_${B.kind}`), 4);
  bigEnd();
}
function bigWin() {
  const B = BIG.b; B.dying = 3;
  BIG.wins++; localStorage.setItem('brezh.bigwins', BIG.wins);
  bigBar();
  toast(t(`big.win_${B.kind}`, { n: BIG.wins }), 5);
  tone(660, 0.4, 0.1, 'triangle'); tone(880, 0.4, 0.1, 'triangle', 0.18); tone(1320, 0.8, 0.1, 'triangle', 0.36);
}
// a giant snowball from the King's hand to where the player will be, a ring on the ground says where
function kingThrow(B) {
  const R = bigRes(), P = DRIVE.car ? DRIVE.car.b.position : PL, v = DRIVE.car ? DRIVE.car.b.velocity : { x: 0, z: 0 };
  const tx = P.x + v.x * 1.2 + R_(3), tz = P.z + v.z * 1.2 + R_(3);
  const m = new THREE.Mesh(R.sph, R.snow); m.scale.setScalar(1.6); scene.add(m);
  const ring = new THREE.Mesh(R.ringG, R.ring); ring.position.set(tx, 0.1, tz); ring.scale.setScalar(4.5); scene.add(ring);
  const s = B.balls.length % 2 ? 1 : -1, c = Math.cos(B.g.rotation.y), sn = Math.sin(B.g.rotation.y);
  B.balls.push({ m, ring, sx: B.x + s * 7 * c, sy: 22, sz: B.z - s * 7 * sn, tx, tz, t: 0, T: 2.3 });
  noiseBurst(0.6, 300, 1, 0.2, 'bandpass', 150);
}
function bigTick(dt) {
  const w = WEIRD.w, B = BIG.b, outside = !LOC.inSec && !WEIRD.ride && !paused && !MAD.mode;
  BIG.t -= dt;
  if (!B) {
    if (outside && w > 0.5 && BIG.t <= 0 && !BOSS.on) { BIG.t = 150 + Math.random() * 90; bigStart(BIG.next); BIG.next = BIG.next === 'king' ? 'serpent' : 'king'; }
    return false;
  }
  B.t += dt; B.safeT -= dt; B.hurtT -= dt;
  if (B.dying) {
    B.dying -= dt;
    const S = bigSpheres(B), p = pick(S);
    if (Math.random() < dt * 8) explode(p[0] + R_(p[3]), Math.max(0, p[1] - 1), p[2] + R_(p[3]), 0.8);
    const k = Math.max(0.01, B.dying / 3);
    if (B.kind === 'king') B.g.scale.setScalar(k); else { B.head.scale.setScalar(k); B.seg.scale.setScalar(1); B.hy -= dt * 6; }
    if (B.dying <= 0) bigEnd();
    else if (B.kind === 'serpent') serpentDraw(B, dt, k);
    return true;
  }
  const car = DRIVE.car, P = car ? car.b.position : _p.set(PL.x, PL.y, PL.z), pd = Math.hypot(P.x - B.x, P.z - B.z);
  if (!outside || pd > 260) { toast(t(`big.fled_${B.kind}`), 3); bigEnd(); return false; }
  // the player's snowballs
  for (const S of PHYS.props.values()) {
    if (!S.spec.thrown || S.dead) continue;
    const p = S.b.position;
    if (bigNear(p.x, p.y, p.z, 0.3)) { S.dead = true; bigHurt(0.012 * (S.spec.dmg || 1), p.x, p.y, p.z); }
  }
  if (!BIG.b) return false;
  B.atkT -= dt;
  if (B.kind === 'king') {
    // walks slowly toward you but keeps some distance, turns to face you
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    if (d > 26) { const nx = B.x + dx / d * 1.6 * dt, nz = B.z + dz / d * 1.6 * dt; B.x = nx; B.z = nz; }
    B.g.position.set(B.x, 0, B.z); B.g.rotation.y = Math.atan2(dx, dz);
    B.g.rotation.z = Math.sin(B.t * 0.9) * 0.03 + (B.hurtT > 0 ? R_(0.03) : 0);
    const swing = B.atkT < 0.8 ? (0.8 - B.atkT) * 2 : 0;
    B.parts.arms.forEach((a, i) => { a.rotation.x = -swing * (i === B.balls.length % 2 ? 1 : 0.2); });
    if (B.atkT <= 0) {
      B.atkT = Math.max(2, 4.2 - (1 - B.hp) * 2);
      kingThrow(B);
      if (Math.random() < 0.35 && MON.list.length < 8) for (let i = 0; i < 2; i++) monSpawn('snowman', B.x + R_(10), B.z + R_(10));
    }
    // ramming his feet
    if (car && pd < 8.5 && Math.hypot(car.b.velocity.x, car.b.velocity.z) > 6 && B.hurtT <= 0) { bigHurt(Math.min(0.12, Math.hypot(car.b.velocity.x, car.b.velocity.z) / 250), P.x, 2, P.z); knock(B.x, B.z, 12); }
    else if (!car && pd < 6.5) { const s = 6.5 / pd; PL.x = B.x + (PL.x - B.x) * s; PL.z = B.z + (PL.z - B.z) * s; }
  } else serpentTick(B, dt, P, car);
  for (let i = B.balls.length - 1; i >= 0; i--) {
    const S = B.balls[i]; S.t += dt;
    const k = Math.min(1, S.t / S.T);
    S.m.position.set(S.sx + (S.tx - S.sx) * k, S.sy * (1 - k) + 14 * Math.sin(k * Math.PI) + 1.6 * k, S.sz + (S.tz - S.sz) * k);
    S.m.rotation.x += dt * 4;
    S.ring.material.opacity = 0.5 + 0.5 * Math.abs(Math.sin(S.t * (5 + 10 * k)));
    if (k >= 1) {
      scene.remove(S.m); scene.remove(S.ring); B.balls.splice(i, 1);
      burst(S.tx, 1, S.tz, 120, 'snow', 3); burst(S.tx, 0.5, S.tz, 40, 'dust', 2);
      noiseBurst(0.8, 200, 1, 0.5, 'lowpass', 90); PHYS.shake = Math.min(1.2, PHYS.shake + 0.5);
      if (Math.hypot(P.x - S.tx, P.z - S.tz) < 4.5 && P.y < 5) bigPlayerHit(S.tx, S.tz, 9);
      else if (Math.hypot(P.x - S.tx, P.z - S.tz) < 10) toast(t('big.dodged'), 1.2);
      if (!BIG.b) return false;
    }
  }
  return true;
}
// circles high, then a dive along a line through the player, breathing fire on the way down
const _sm = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _sp = new THREE.Vector3(), _ss = new THREE.Vector3();
function serpentTick(B, dt, P, car) {
  if (!B.dive && B.atkT <= 0) {
    B.atkT = Math.max(3.5, 6.5 - (1 - B.hp) * 3);
    const a = Math.atan2(P.z - B.hz, P.x - B.hx);
    B.dive = { t: 0, T: 3.2, ax: B.hx, ay: B.hy, az: B.hz, px: P.x, pz: P.z, a };
    tone(90, 1, 0.15, 'sawtooth'); noiseBurst(1, 500, 1, 0.3, 'bandpass', 200);
  }
  let nx, ny, nz;
  if (B.dive) {
    const D = B.dive; D.t += dt;
    const k = D.t / D.T, ex = D.px + Math.cos(D.a) * 45, ez = D.pz + Math.sin(D.a) * 45;
    // from where it was, down to 3 m over the player, and up again beyond
    if (k < 0.5) { const u = k * 2; nx = D.ax + (D.px - D.ax) * u; nz = D.az + (D.pz - D.az) * u; ny = D.ay + (3.5 - D.ay) * Math.sin(u * Math.PI / 2); }
    else { const u = (k - 0.5) * 2; nx = D.px + (ex - D.px) * u; nz = D.pz + (ez - D.pz) * u; ny = 3.5 + (24 - 3.5) * (1 - Math.cos(u * Math.PI / 2)); }
    // fire while low
    if (k > 0.25 && k < 0.7) {
      const vx = nx - B.hx, vy = ny - B.hy, vz = nz - B.hz, l = Math.hypot(vx, vy, vz) || 1;
      for (let i = 0; i < 8; i++) { const s = 6 + Math.random() * 10; emit(PART.add, nx + R_(0.5), ny - 1, nz + R_(0.5), vx / l * s + R_(2), -4 - Math.random() * 4, vz / l * s + R_(2), 0.6 + Math.random() * 0.4, 0.5, 1, 0.35 + Math.random() * 0.4, 0.05, 2, 0.6, 1.5); }
      loopSound('fire', true, { f: 600, q: 0.6, gain: 0.08 });
      for (let s = 0; s < 4; s++) { const fx = nx + vx / l * s * 3, fz = nz + vz / l * s * 3; if (Math.hypot(P.x - fx, P.z - fz) < 3.2 && P.y < ny + 1) bigPlayerHit(fx, fz, 7); }
      if (!BIG.b) return;
    } else loopSound('fire', false);
    if (D.t >= D.T) { B.dive = null; B.ang = Math.atan2(nz - P.z, nx - P.x); }
    // low enough to be rammed
    if (car && ny < 6 && Math.hypot(P.x - nx, P.z - nz) < 4 && B.hurtT <= 0) bigHurt(Math.min(0.1, Math.hypot(car.b.velocity.x, car.b.velocity.z) / 300 + 0.03), nx, ny, nz);
  } else {
    B.ang += dt * 0.45;
    const tx = P.x + Math.cos(B.ang) * 38, tz = P.z + Math.sin(B.ang) * 38, ty = 22 + Math.sin(B.t * 0.7) * 4;
    const f = Math.min(1, dt * 1.5);
    nx = B.hx + (tx - B.hx) * f; ny = B.hy + (ty - B.hy) * f; nz = B.hz + (tz - B.hz) * f;
    loopSound('fire', false);
  }
  const vx = nx - B.hx, vy = ny - B.hy, vz = nz - B.hz;
  B.hx = nx; B.hy = ny; B.hz = nz; B.x = nx; B.z = nz;
  if (Math.hypot(vx, vz) > 1e-4) { B.head.rotation.set(-Math.atan2(vy, Math.hypot(vx, vz)), Math.atan2(vx, vz), 0); }
  serpentDraw(B, dt, 1);
}
function serpentDraw(B, dt, k) {
  B.head.position.set(B.hx, B.hy, B.hz);
  B.trail.unshift([B.hx, B.hy, B.hz]);
  if (B.trail.length > B.N * 6 + 2) B.trail.length = B.N * 6 + 2;
  for (let i = 0; i < B.N; i++) {
    const p = B.trail[Math.min(B.trail.length - 1, (i + 1) * 6)];
    _sp.set(p[0], p[1] + Math.sin(B.t * 6 - i * 0.6) * 0.3, p[2]);
    _ss.setScalar((1.8 - i * 0.06) * k);
    _sm.compose(_sp, _sq, _ss); B.seg.setMatrixAt(i, _sm);
  }
  B.seg.instanceMatrix.needsUpdate = true;
  if (Math.random() < 0.6) { const p = pick(B.trail); emit(PART.add, p[0] + R_(1), p[1] + R_(1), p[2] + R_(1), R_(0.5), 0.5, R_(0.5), 0.6, 0.3, 1, 0.5, 0.1, -1, 0.5); }
}
