// ===== the meteor shower: streaks across the whole sky, now and then one comes down nearby with a warning ring =====
// a hit leaves a scorched crater and a glowing stone that cools down; the last one is a big one
const MET = { t: 50, on: null, falls: [], marks: [] };
let _metRes = null;
function metRes() {
  if (_metRes) return _metRes;
  const scorch = canvasTex(128, 128, (c, w, h) => {
    const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(10,6,6,0.95)'); gr.addColorStop(0.45, 'rgba(25,14,10,0.85)'); gr.addColorStop(0.7, 'rgba(60,30,15,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const stone = new THREE.IcosahedronGeometry(1, 1), p = stone.attributes.position;
  // the bump depends on the corner position, not the index, so the unindexed faces stay closed
  for (let i = 0; i < p.count; i++) { const h = Math.sin(Math.round(p.getX(i) * 100) * 12.9898 + Math.round(p.getY(i) * 100) * 78.233 + Math.round(p.getZ(i) * 100) * 37.719) * 43758.5453, k = 0.78 + 0.4 * (h - Math.floor(h)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  stone.computeVertexNormals();
  const scorchM = new THREE.MeshBasicMaterial({ map: scorch, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  bendMat(scorchM);
  _metRes = { stone, crater: new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), scorchM, headM: new THREE.SpriteMaterial({ map: T.glow, color: 0xffb060, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }) };
  return _metRes;
}
function meteorShower() {
  if (MET.on || MAD.mode) return;
  MET.on = { t: 0, dur: 28, fallT: 2.5, big: false, streakT: 0 };
  toast(t('mad.meteors'), 3.5);
  tone(1600, 1.2, 0.04, 'sine'); tone(1200, 1.4, 0.04, 'sine', 0.4);
}
// one stone comes down at (x, z): from high up and to the side, a ring on the ground says where
function meteorFall(x, z, big) {
  const R = metRes(), k = big ? 3 : 1;
  const a = Math.random() * 6.28, H = 260, side = 140;
  const head = new THREE.Sprite(R.headM); head.scale.setScalar(6 * k); scene.add(head);
  const warn = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8a20, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  warn.position.set(x, 0.08, z); warn.scale.setScalar(3.5 * k); scene.add(warn);
  MET.falls.push({ x, z, sx: x + Math.cos(a) * side, sz: z + Math.sin(a) * side, H, t: 0, T: big ? 3.2 : 2.2, k, head, warn, big });
  noiseBurst(big ? 3 : 2, 900, 0.7, 0.12 * k, 'bandpass', 200);
}
function meteorLand(F) {
  const R = metRes(), k = F.k;
  scene.remove(F.head); scene.remove(F.warn); F.warn.geometry.dispose(); F.warn.material.dispose();
  explode(F.x, 0, F.z, 1.2 * k);
  burst(F.x, 0.5, F.z, 80 * k, 'dust', 2.5 * k);
  PHYS.shake = Math.min(1.6, PHYS.shake + 0.5 * k);
  const crater = new THREE.Mesh(R.crater, R.scorchM); crater.position.set(F.x, 0.04, F.z); crater.scale.setScalar(3.2 * k); crater.userData.s = 3.2 * k; crater.rotation.y = Math.random() * 6.28; scene.add(crater);
  const rockM = std({ color: 0x2a2220, roughness: 0.95, emissive: 0xff4a10, emissiveIntensity: 1.2, flatShading: true }); bendMat(rockM);
  const rock = new THREE.Mesh(R.stone, rockM); rock.position.set(F.x, 0.35 * k, F.z); rock.scale.setScalar(0.7 * k); rock.rotation.set(R_(3), R_(3), R_(3)); rock.castShadow = true; scene.add(rock);
  MET.marks.push({ crater, rock, life: F.big ? 90 : 40, heat: 1, x: F.x, z: F.z });
  while (MET.marks.length > 14) metDrop(MET.marks.shift());
  const who = DRIVE.car ? DRIVE.car.b.position : _p.set(PL.x, PL.y, PL.z), d = Math.hypot(who.x - F.x, who.z - F.z);
  if (d < 3.6 * k && who.y < 4) { toast(t('mad.meteor_hit'), 2.2); }
  else if (d < 14 * k) { MAD.dodged++; toast(t(F.big ? 'mad.meteor_big' : 'mad.meteor_miss', { n: MAD.dodged }), 2.2); }
}
function metDrop(M) { scene.remove(M.crater); scene.remove(M.rock); M.rock.material.dispose(); }
function meteorTick(dt) {
  const S = MET.on;
  if (S) {
    S.t += dt;
    // background streaks: short-lived sparks laid along a fast line high in the sky
    S.streakT -= dt;
    if (S.t < S.dur && S.streakT <= 0) {
      S.streakT = 0.08 + Math.random() * 0.12;
      const a = Math.random() * 6.28, r = 60 + Math.random() * 220, x = PL.x + Math.cos(a) * r, z = PL.z + Math.sin(a) * r, y = 130 + Math.random() * 100;
      const da = a + 2.2 + R_(0.6), vx = Math.cos(da) * 160, vz = Math.sin(da) * 160, vy = -70;
      for (let i = 0; i < 26; i++) { const f = i / 26 * 0.4; emit(PART.add, x + vx * f, y + vy * f, z + vz * f, vx * 0.05, vy * 0.05, vz * 0.05, 0.4 + f * 1.2, 18 - f * 30, 1, 0.8 + f * 0.4, 0.5 + f, 0, 0); }
    }
    // stones near the player, a little ahead when moving
    S.fallT -= dt;
    if (S.t < S.dur && S.fallT <= 0) {
      S.fallT = 0.9 + Math.random() * 1.4;
      const P = DRIVE.car ? DRIVE.car.b.position : _p.set(PL.x, 0, PL.z), v = DRIVE.car ? DRIVE.car.b.velocity : { x: 0, z: 0 };
      const a = Math.random() * 6.28, r = 6 + Math.random() * 40;
      meteorFall(P.x + v.x * 2 + Math.cos(a) * r, P.z + v.z * 2 + Math.sin(a) * r, false);
    }
    if (!S.big && S.t > S.dur - 4) {
      S.big = true;
      const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
      meteorFall(PL.x + f.x * 55, PL.z + f.z * 55, true);
    }
    if (S.t > S.dur + 4 && !MET.falls.length) { MET.on = null; toast(t('mad.meteors_end'), 2.5); }
  }
  for (let i = MET.falls.length - 1; i >= 0; i--) {
    const F = MET.falls[i]; F.t += dt;
    const k = clamp(F.t / F.T, 0, 1), e = k * k;
    const x = F.sx + (F.x - F.sx) * e, z = F.sz + (F.z - F.sz) * e, y = F.H * (1 - e);
    F.head.position.set(x, y + 1, z);
    F.warn.material.opacity = 0.5 + 0.5 * Math.abs(Math.sin(F.t * (5 + 12 * k)));
    F.warn.scale.setScalar((3.5 - 1.5 * k) * F.k);
    const px = x - (F.x - F.sx) * 0.02, pz = z - (F.z - F.sz) * 0.02;
    for (let j = 0; j < 3 * F.k; j++) emit(PART.add, px + R_(0.6 * F.k), y + 1 + Math.random() * 3 * F.k, pz + R_(0.6 * F.k), R_(2), 2, R_(2), 0.5, 1.2 * F.k, 1, 0.5 + Math.random() * 0.3, 0.1, 0, 0.5, 1);
    if (Math.random() < 0.2) emit(PART.soft, px, y + 2, pz, R_(1), 1, R_(1), 1.4, 0.8 * F.k, 0.2, 0.18, 0.2, -0.3, 0.5, 1.2);
    if (k >= 1) { MET.falls.splice(i, 1); meteorLand(F); }
  }
  // stones cool down, craters fade
  for (let i = MET.marks.length - 1; i >= 0; i--) {
    const M = MET.marks[i]; M.life -= dt; M.heat = Math.max(0, M.heat - dt / 25);
    M.rock.material.emissiveIntensity = 0.05 + 1.15 * M.heat * (0.85 + 0.15 * Math.sin(TT * 7 + i));
    if (M.heat > 0.3 && Math.random() < dt * 4) emit(PART.soft, M.x + R_(0.4), 0.8, M.z + R_(0.4), R_(0.2), 1.2, R_(0.2), 2.5, 0.35, 0.2, 0.2, 0.22, -0.3, 0.6, 1);
    if (M.life < 3) M.crater.scale.setScalar(M.crater.userData.s * Math.max(0.01, M.life / 3));
    if (M.life <= 0) { metDrop(M); MET.marks.splice(i, 1); }
  }
}
function meteorEnd() {
  for (const F of MET.falls) { scene.remove(F.head); scene.remove(F.warn); F.warn.geometry.dispose(); F.warn.material.dispose(); }
  MET.falls.length = 0;
  for (const M of MET.marks) metDrop(M);
  MET.marks.length = 0;
  MET.on = null;
}
