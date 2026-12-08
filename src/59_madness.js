// ===== far-zone madness: things fall from the sky, the creature strikes, a beam to the Moon and the long fall back =====
// mode: null on the ground, 'moon' while walking on the Moon, 'fall' while falling back through the atmosphere
const MAD = { mode: null, dropT: 8, dropN: 0, dodged: 0, said: {}, drops: [], strike: null, strikeT: 30, beamT: 0, fall: null, moon: null, chute: null };
const MOON = { x: 0, y: 3000, z: 0, R: 290 };

// ---------- explosions: fireball, flash, smoke, a blast that throws things ----------
// one light lives in the scene from the start so a blast never changes the light count (no shader recompiles)
const BOOM_L = new THREE.PointLight(0xff8a30, 0, 45, 1.4); scene.add(BOOM_L);
const BOOMS = [];
let _boomM = null;
function explode(x, y, z, k = 1) {
  if (!_boomM) _boomM = new THREE.SpriteMaterial({ map: T.glow, color: 0xffa040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const fb = new THREE.Sprite(_boomM.clone()); fb.position.set(x, y + 1, z); scene.add(fb);
  BOOMS.push({ fb, t: 0, k });
  BOOM_L.position.set(x, y + 2, z); BOOM_L.intensity = 2500 * k;
  for (let i = 0; i < 70 * k; i++) { const a = Math.random() * 6.28, s = (4 + Math.random() * 10) * k; emit(PART.add, x, y + 0.6, z, Math.cos(a) * s, 2 + Math.random() * 9 * k, Math.sin(a) * s, 0.5 + Math.random() * 0.6, 0.18 + Math.random() * 0.2, 1, 0.45 + Math.random() * 0.4, 0.08, 4, 1.2, 0.6); }
  for (let i = 0; i < 50 * k; i++) emit(PART.soft, x + R_(1.5), y + 0.5 + Math.random() * 2, z + R_(1.5), R_(3) * k, (2 + Math.random() * 4) * k, R_(3) * k, 2.5 + Math.random() * 2, 0.5 + Math.random() * 0.6, 0.16, 0.15, 0.17, -0.6, 0.8, 1.4);
  burst(x, y + 0.5, z, 50 * k, 'spark', 2 * k); burst(x, y + 0.3, z, 60, 'snow', 2 * k);
  noiseBurst(1.4, 120, 0.8, Math.min(1, 0.6 * k), 'lowpass'); noiseBurst(0.5, 2600, 0.7, 0.3 * k, 'bandpass', 400); tone(42, 1.2, 0.3, 'sine');
  // the blast: props fly, cars jump, the player is thrown
  const R = 9 * k;
  for (const P of PHYS.props.values()) {
    const b = P.b; if (b.type !== CANNON.Body.DYNAMIC) continue;
    const dx = b.position.x - x, dz = b.position.z - z, d = Math.hypot(dx, dz);
    if (d > R) continue;
    const f = (1 - d / R) * 14 * k, l = d || 1;
    b.wakeUp(); b.velocity.x += dx / l * f; b.velocity.z += dz / l * f; b.velocity.y += f * 0.8; b.angularVelocity.set(R_(8), R_(8), R_(8));
  }
  for (const C of CARS.values()) {
    if (C.remoteBy) continue;
    const b = C.b, dx = b.position.x - x, dz = b.position.z - z, d = Math.hypot(dx, dz);
    if (d > R || C === DRIVE.car) continue;
    const f = (1 - d / R) * 10 * k, l = d || 1;
    b.wakeUp(); b.velocity.x += dx / l * f; b.velocity.z += dz / l * f; b.velocity.y += f; b.angularVelocity.set(R_(3), R_(2), R_(3));
  }
  const who = DRIVE.car ? DRIVE.car.b.position : _p.set(PL.x, PL.y, PL.z), d = Math.hypot(who.x - x, who.z - z);
  PHYS.shake = Math.min(1.6, PHYS.shake + clamp(1.4 - d / 30, 0, 1.4) * k);
  if (d < R * 0.6 && Math.abs(who.y - y) < 4) knock(x, z, 8 + 6 * k * (1 - d / R));
}
function boomTick(dt) {
  BOOM_L.intensity *= Math.exp(-dt * 6);
  for (let i = BOOMS.length - 1; i >= 0; i--) {
    const B = BOOMS[i]; B.t += dt;
    const s = (2 + B.t * 26) * B.k;
    B.fb.scale.set(s, s, 1); B.fb.position.y += dt * 3;
    B.fb.material.opacity = clamp(1 - B.t / 0.7, 0, 1);
    B.fb.material.color.setRGB(1, 0.65 - B.t * 0.5, 0.25 - B.t * 0.3);
    if (B.t > 0.7) { scene.remove(B.fb); B.fb.material.dispose(); BOOMS.splice(i, 1); }
  }
}

// ---------- falling cars and pieces of houses ----------
let _dropGeo = null;
const DROP_COL = [0xc0392b, 0x2e86c1, 0xe8c23a, 0x27ae60, 0xdfe6e9];
function dropGeos() {
  if (_dropGeo) return _dropGeo;
  const ni = (g) => g.index ? g.toNonIndexed() : g;
  const body = [new THREE.BoxGeometry(1.8, 0.7, 4.1).translate(0, 0.55, 0), new THREE.BoxGeometry(1.6, 0.6, 2.0).translate(0, 1.2, -0.2)];
  const wheels = [[-0.85, -1.3], [0.85, -1.3], [-0.85, 1.3], [0.85, 1.3]].map(([x, z]) => new THREE.CylinderGeometry(0.34, 0.34, 0.25, 10).rotateZ(Math.PI / 2).translate(x, 0.34, z));
  const car = mergeGeometries([mergeGeometries(body.map(ni)), mergeGeometries(wheels.map(ni))], true).translate(0, -0.7, 0);
  const slab = new THREE.BoxGeometry(6, 2.8, 0.3);
  const winGeo = mergeGeometries([-1.8, 0, 1.8].map(x => ni(new THREE.PlaneGeometry(1.1, 1.3).translate(x, 0.1, 0.16))));
  _dropGeo = { car, slab, win: winGeo, carM: DROP_COL.map(c => std({ color: c, roughness: 0.45, metalness: 0.2 })), winM: std({ color: 0x223044, emissive: 0xffc070, emissiveIntensity: 0.5, roughness: 0.3 }) };
  return _dropGeo;
}
function dropSpawn() {
  // aim near the player and a little ahead when moving
  const P = DRIVE.car ? DRIVE.car.b.position : _p.set(PL.x, 0, PL.z);
  const v = DRIVE.car ? DRIVE.car.b.velocity : { x: 0, z: 0 };
  let x = 0, z = 0, ok = false;
  for (let k = 0; k < 6 && !ok; k++) {
    const a = Math.random() * 6.28, r = 3 + Math.random() * 10;
    x = P.x + v.x * 1.6 + Math.cos(a) * r; z = P.z + v.z * 1.6 + Math.sin(a) * r;
    ok = !blockedAt(x, z, 0.5, x, z) && groundAt(x, z, 1) < 0.3;
  }
  if (!ok) return;
  const G = dropGeos(), isCar = Math.random() < 0.65;
  const g = new THREE.Group(); scene.add(g);
  if (isCar) { const m = new THREE.Mesh(G.car, [pick(G.carM), M.rubber]); m.castShadow = true; g.add(m); }
  else { const m = new THREE.Mesh(G.slab, M.concreteWall); m.castShadow = true; g.add(m); g.add(new THREE.Mesh(G.win, G.winM)); }
  const warn = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  warn.position.set(x, 0.07, z); scene.add(warn);
  const D = { g, warn, x, z, t: 0, fallAt: 1.9, y: 80, vy: -30, spin: new THREE.Vector3(R_(3), R_(3), R_(3)), car: isCar, landed: false, life: 12 };
  g.position.set(x, D.y, z);
  MAD.drops.push(D);
  tone(1400, 0.6, 0.05, 'sine'); tone(1100, 0.6, 0.05, 'sine', 0.5); tone(800, 0.7, 0.06, 'sine', 1.0);
  if (!MAD.said.drop) { MAD.said.drop = 1; toast(t('mad.drop_first'), 3.5); }
}
function dropTick(D, dt) {
  D.t += dt;
  if (!D.landed) {
    const k = clamp(D.t / D.fallAt, 0, 1);
    D.warn.scale.setScalar(4 - 2.8 * k); D.warn.material.opacity = 0.5 + 0.5 * Math.abs(Math.sin(D.t * (6 + 14 * k)));
    // the drop hits the ground exactly when the warning ends
    const left = D.fallAt - D.t;
    D.g.position.y = Math.max(0.35, 0.35 + left * 45 + left * left * 4);
    D.g.rotation.x += D.spin.x * dt; D.g.rotation.y += D.spin.y * dt; D.g.rotation.z += D.spin.z * dt;
    if (left <= 0) dropLand(D);
    return;
  }
  D.life -= dt;
  if (D.burn > 0) { D.burn -= dt; if (Math.random() < dt * 25) emit(PART.add, D.x + R_(0.8), 1.2, D.z + R_(1.5), R_(0.5), 2 + Math.random() * 2, R_(0.5), 0.6, 0.2, 1, 0.5, 0.1, -1, 0.5, 0.3); if (Math.random() < dt * 10) emit(PART.soft, D.x + R_(0.5), 1.6, D.z + R_(0.5), R_(0.3), 2, R_(0.3), 3, 0.4, 0.14, 0.13, 0.15, -0.4, 0.6, 1); }
  if (D.life < 1.5) D.g.position.y -= dt * 1.2;
}
function dropLand(D) {
  D.landed = true; scene.remove(D.warn); D.warn.geometry.dispose(); D.warn.material.dispose();
  D.g.position.y = D.car ? 0.7 : 0.15;
  D.g.rotation.set(D.car ? (Math.random() < 0.3 ? Math.PI : 0) : -Math.PI / 2, Math.random() * 6.28, 0);
  if (D.car) { explode(D.x, 0.2, D.z, 1); D.g.children[0].material = [M.dark || M.rubber, M.rubber]; D.burn = 6; }
  else { burst(D.x, 0.4, D.z, 70, 'snow', 2); burst(D.x, 0.6, D.z, 40, 'spark', 1.5); burst(D.x, 0.3, D.z, 30, 'dust', 2.2); noiseBurst(0.9, 140, 1, 0.7, 'lowpass'); noiseBurst(0.4, 1800, 1, 0.25, 'bandpass', 500); }
  const who = DRIVE.car ? DRIVE.car.b.position : _p.set(PL.x, PL.y, PL.z), d = Math.hypot(who.x - D.x, who.z - D.z);
  PHYS.shake = Math.min(1.2, PHYS.shake + clamp(1.2 - d / 20, 0, 1));
  if (d < (DRIVE.car ? 3.4 : 2.8) && who.y < 3) { knock(D.x, D.z, 9); toast(t('mad.drop_hit'), 2.2); }
  else if (d < 10) { MAD.dodged++; if (MAD.dodged % 3 === 1) toast(t('mad.drop_miss', { n: MAD.dodged }), 1.8); }
}
// thrown away from a point: on foot with a short drift, in a car with a kick
function knock(x, z, power) {
  if (DRIVE.car) {
    const b = DRIVE.car.b, dx = b.position.x - x, dz = b.position.z - z, l = Math.hypot(dx, dz) || 1;
    b.velocity.x += dx / l * power; b.velocity.z += dz / l * power; b.velocity.y += power * 0.6; b.angularVelocity.x += R_(2); b.wakeUp();
  } else {
    const dx = PL.x - x, dz = PL.z - z, l = Math.hypot(dx, dz) || 1;
    PL.vy = power * 0.7; PL.ground = false;
    WEIRD.drift = { x: dx / l * power, z: dz / l * power, t: 0.7 };
  }
  PHYS.shake = Math.min(1.3, PHYS.shake + 0.8);
  noiseBurst(0.25, 400, 1, 0.4, 'lowpass');
}

// ---------- the creature strikes: a dark fist and a wave to jump over ----------
function strikeStart() {
  const S = WEIRD.sil; if (!S || !S.g.visible) return;
  const dx = S.g.position.x - PL.x, dz = S.g.position.z - PL.z, l = Math.hypot(dx, dz) || 1;
  const r = 9 + Math.random() * 6, side = R_(0.6);
  const x = PL.x + (dx / l * Math.cos(side) - dz / l * Math.sin(side)) * r, z = PL.z + (dz / l * Math.cos(side) + dx / l * Math.sin(side)) * r;
  const dark = new THREE.MeshBasicMaterial({ color: 0x07050c, transparent: true, opacity: 0, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(4, 40).rotateX(-Math.PI / 2), dark); shadow.position.set(x, 0.08, z); scene.add(shadow);
  const fist = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4, 160, 20, 1).translate(0, 80, 0), new THREE.MeshBasicMaterial({ color: 0x0a0612 })); fist.position.set(x, 400, z); scene.add(fist);
  const waveM = new THREE.MeshBasicMaterial({ color: 0xb060ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const wave = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.7, 64, 1, true).translate(0, 0.35, 0), waveM); wave.position.set(x, 0, z); wave.visible = false; scene.add(wave);
  MAD.strike = { x, z, t: 0, tele: 2.6, shadow, fist, wave, R: 3.5, hit: false, done: false };
  noiseBurst(2.4, 60, 1, 0.5, 'lowpass', 200);
  if (!MAD.said.strike || TT - MAD.said.strike > 60) { MAD.said.strike = TT; toast(t('mad.creature'), 3); }
}
function strikeTick(dt) {
  const K = MAD.strike; K.t += dt;
  const S = WEIRD.sil, raise = K.t < K.tele ? clamp(K.t / K.tele, 0, 1) : clamp(1 - (K.t - K.tele) / 1.2, 0, 1);
  if (S.arms) S.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.22 + raise * 2.4); });
  if (K.t < K.tele) {
    const k = K.t / K.tele;
    K.shadow.material.opacity = 0.25 + 0.6 * k; K.shadow.scale.setScalar(0.4 + 0.6 * k);
    K.fist.position.y = 400 - 330 * k * k;
    return;
  }
  if (!K.hit) {
    K.hit = true; K.fist.position.y = 0; K.wave.visible = true; K.waveR = K.R;
    explode(K.x, 0.2, K.z, 1.6);
    noiseBurst(1.6, 90, 1, 0.9, 'lowpass'); tone(48, 1.4, 0.25, 'sine');
    PHYS.shake = Math.min(1.5, PHYS.shake + 1.2);
    const who = DRIVE.car ? DRIVE.car.b.position : _p.set(PL.x, PL.y, PL.z);
    K.hitMe = Math.hypot(who.x - K.x, who.z - K.z) < K.R + 0.6;
    if (K.hitMe) { knock(K.x, K.z, 14); toast(t('mad.creature_hit'), 2); }
    for (const P of PHYS.props.values()) { if (P.b.type !== CANNON.Body.DYNAMIC) continue; const d = Math.hypot(P.b.position.x - K.x, P.b.position.z - K.z); if (d < 25) { P.b.wakeUp(); P.b.velocity.y += 8 * (1 - d / 25); } }
  }
  // the wave rolls outward: jump over it or get thrown
  const prev = K.waveR; K.waveR += dt * 20;
  K.wave.scale.set(K.waveR, 1 + Math.sin(K.t * 20) * 0.15, K.waveR);
  K.wave.material.opacity = clamp(1 - K.waveR / 50, 0, 1) * 0.85;
  K.shadow.material.opacity = Math.max(0, K.shadow.material.opacity - dt);
  K.fist.position.y = Math.max(0, (K.t - K.tele - 0.4) * 120);
  const who = DRIVE.car ? DRIVE.car.b.position : _p.set(PL.x, PL.y, PL.z), d = Math.hypot(who.x - K.x, who.z - K.z);
  const low = DRIVE.car ? who.y < 1.2 : PL.y - groundAt(PL.x, PL.z, PL.y + 0.1) < 0.45;
  if (!K.hitMe && d > prev - 0.4 && d <= K.waveR + 0.4 && low) { K.hitMe = true; knock(K.x, K.z, 10); toast(t('mad.creature_hit'), 2); }
  else if (!K.hitMe && !K.jumped && d > prev - 0.4 && d <= K.waveR + 0.4) { K.jumped = true; toast(t('mad.wave_jumped'), 1.6); tone(990, 0.2, 0.08, 'triangle'); }
  if (K.waveR > 52) strikeEnd();
}
function strikeEnd() {
  const K = MAD.strike; if (!K) return;
  for (const m of [K.shadow, K.fist, K.wave]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
  if (WEIRD.sil && WEIRD.sil.arms) WEIRD.sil.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.22; });
  MAD.strike = null;
}

// ---------- the Moon ----------
function moonH(x, z) {
  let h = 0;
  for (const C of MAD.moon.craters) {
    const d = Math.hypot(x - C[0], z - C[1]) / C[2];
    if (d < 1) h -= C[3] * (1 - d * d); else if (d < 1.45) h += C[3] * 0.35 * (1 - (d - 1) / 0.45);
  }
  return h + Math.sin(x * 0.11) * Math.cos(z * 0.13) * 0.4;
}
function buildMoon() {
  const g = new THREE.Group(); g.position.set(MOON.x, MOON.y, MOON.z); scene.add(g);
  const craters = [];
  withSeed(4242, () => { for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, r = 20 + rnd() * 250; craters.push([Math.cos(a) * r, Math.sin(a) * r, 4 + rnd() * rnd() * 30, 1 + rnd() * 4]); } });
  MAD.moon = { g, craters };
  const N = 150, S = MOON.R * 2 + 20, L = new THREE.Vector3(-0.6, 0.55, 0.4).normalize();
  const geo = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
    pos.setY(i, moonH(x, z) - Math.max(0, r - MOON.R) * 2);
  }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const lit = Math.max(0, nrm.getX(i) * L.x + nrm.getY(i) * L.y + nrm.getZ(i) * L.z);
    const v = (0.16 + 0.78 * lit) * (0.85 + 0.15 * Math.sin(pos.getX(i) * 0.9) * Math.cos(pos.getZ(i) * 0.7));
    col[i * 3] = v; col[i * 3 + 1] = v; col[i * 3 + 2] = v * 1.04;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  // the Earth hangs in the black sky
  const earth = new THREE.Mesh(new THREE.SphereGeometry(110, 48, 32), new THREE.MeshBasicMaterial({ fog: false, map: canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#1f5fa8'; c.fillRect(0, 0, w, h);
    withSeed(77, () => {
      for (let i = 0; i < 26; i++) { c.fillStyle = pick(['#3d8b3d', '#4f9a45', '#8a7a4a', '#2f7a3a']); c.beginPath(); c.ellipse(rnd() * w, h * 0.2 + rnd() * h * 0.6, 20 + rnd() * 50, 12 + rnd() * 30, rnd() * 3, 0, 6.28); c.fill(); }
      c.fillStyle = '#f4f8ff'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14);
      for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 15 + rnd() * 40, 4 + rnd() * 8, 0, 0, 6.28); c.fill(); }
    });
  }) }));
  earth.position.set(-500, 420, -700); g.add(earth); MAD.moon.earth = earth;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0x6ab0ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.scale.set(330, 330, 1); halo.position.copy(earth.position); g.add(halo);
  // the way home: a blue beam not far from where you land
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 300, 24, 1, true).translate(0, 150, 0), new THREE.MeshBasicMaterial({ color: 0x5ab0ff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.set(28, moonH(28, -12), -12); g.add(beam); MAD.moon.beam = beam;
  // a little lunokhod drives around
  const lk = new THREE.Group(); g.add(lk);
  const metal = std({ color: 0xb8bcc4, metalness: 0.6, roughness: 0.4, fog: false });
  box(1.6, 0.5, 2.0, metal, 0, 0.75, 0, lk); cyl(0.95, 0.95, 0.12, std({ color: 0xd8c080, metalness: 0.7, roughness: 0.3, fog: false }), 0, 1.1, 0, lk, 20);
  for (const sx of [-0.95, 0.95]) for (const sz of [-0.75, 0, 0.75]) cyl(0.3, 0.3, 0.2, std({ color: 0x333333, fog: false }), sx, 0.3, sz, lk, 10).rotation.z = Math.PI / 2;
  MAD.moon.lk = lk;
  g.visible = false;
}
function moonEnter(fromX, fromZ) {
  if (!MAD.moon) buildMoon();
  MAD.mode = 'moon'; MAD.from = { x: fromX, z: fromZ };
  MAD.moon.g.visible = true;
  setWorldShown(false);
  camera.far = 2400; camera.updateProjectionMatrix();
  tp(MOON.x, MOON.y + moonH(0, 0), MOON.z, -2.0, 0.15);
  PL.ground = true;
  const el = $('warp'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  tone(523, 0.6, 0.1, 'triangle'); tone(659, 0.6, 0.1, 'triangle', 0.15); tone(784, 0.9, 0.1, 'triangle', 0.3);
  toast(t('mad.moon'), 4.5);
}
function setWorldShown(on) {
  for (const B of blocks.values()) { B.g.visible = on; if (B.twin) B.twin.visible = on; }
  SKY.ground.visible = on; SKY.snow.visible = on; SKY.moon.visible = on;
  if (WEIRD.sil) WEIRD.sil.g.visible = on && WEIRD.sil.g.visible;
}
function moonTick(dt) {
  const Mn = MAD.moon;
  setWorldShown(false);
  scene.fog.density = 0; SKY.dome.material.uniforms.uW.value = 0; WEIRD.bend.value = 0;
  let f = 0, s = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyA || keys.ArrowLeft) s -= 1; if (keys.KeyD || keys.ArrowRight) s += 1;
  f -= joy.y; s += joy.x; s *= mir();
  const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  const sp = PL.ground ? 3.2 : 4.5, sy = Math.sin(PL.yaw), cy = Math.cos(PL.yaw);
  PL.x += (-sy * f + cy * s) * sp * dt; PL.z += (-cy * f - sy * s) * sp * dt;
  const lx = PL.x - MOON.x, lz = PL.z - MOON.z, gy = MOON.y + moonH(lx, lz) - Math.max(0, Math.hypot(lx, lz) - MOON.R) * 2;
  // jump() sets exactly 3.6; the Moon makes it a long hop
  if (PL.vy === 3.6) PL.vy = 6.4;
  if (PL.ground && PL.y - gy > 0.4 && PL.vy <= 0) PL.ground = false;
  if (!PL.ground) {
    PL.vy -= 1.62 * dt; PL.y += PL.vy * dt;
    if (PL.y <= gy && PL.vy <= 0) { if (PL.vy < -3) burst(PL.x, PL.y + 0.1, PL.z, 30, 'dust', 1.5); PL.y = gy; PL.vy = 0; PL.ground = true; }
  } else PL.y = gy;
  PL.eye = PL.y + EYE;
  camera.position.set(PL.x, PL.eye, PL.z); camera.rotation.set(PL.pitch, PL.yaw, 0);
  if (l > 0.1 && PL.ground && Math.random() < dt * 6) burst(PL.x, PL.y + 0.05, PL.z, 3, 'dust', 0.5);
  // lunokhod circles the landing site
  const a = TT * 0.12; Mn.lk.position.set(Math.cos(a) * 18, 0, Math.sin(a) * 18); Mn.lk.position.y = moonH(Mn.lk.position.x, Mn.lk.position.z); Mn.lk.rotation.y = -a;
  Mn.beam.material.opacity = 0.2 + 0.08 * Math.sin(TT * 3);
  // home through the beam, or off the edge
  const bx = MOON.x + Mn.beam.position.x, bz = MOON.z + Mn.beam.position.z;
  if (Math.hypot(PL.x - bx, PL.z - bz) < 2.2) { toast(t('mad.beam_home'), 3); moonLeave(); }
  else if (Math.hypot(lx, lz) > MOON.R + 12) { toast(t('mad.moon_edge'), 3); moonLeave(); }
}
function moonLeave() {
  MAD.moon.g.visible = false;
  setWorldShown(true);
  const F = MAD.from || { x: 400, z: 400 };
  fallStart(F.x + R_(80), F.z + R_(80));
}

// ---------- falling back through the atmosphere ----------
function fallStart(x, z) {
  const bx = Math.round(x / BLOCK), bz = Math.round(z / BLOCK);
  MAD.mode = 'fall';
  MAD.fall = { tx: bx * BLOCK, tz: bz * BLOCK, t: 0 };
  updateBlocks(bx * BLOCK, bz * BLOCK, true);
  tp(bx * BLOCK + R_(40), 1500, bz * BLOCK + R_(40), PL.yaw, -1.25);
  PL.vy = -20; PL.ground = false;
  camera.far = 3200; camera.updateProjectionMatrix();
  syncDynamic();
  if (!MAD.clouds) {
    const cm = new THREE.SpriteMaterial({ map: T.glow, color: 0xdfe6f5, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
    MAD.clouds = new THREE.Group(); scene.add(MAD.clouds);
    for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(cm); const r = Math.random() * 260, a = Math.random() * 6.28; s.position.set(Math.cos(a) * r, 560 + R_(50), Math.sin(a) * r); s.scale.setScalar(60 + Math.random() * 90); MAD.clouds.add(s); }
  }
  MAD.clouds.visible = true; MAD.clouds.position.set(PL.x, 0, PL.z);
  toast(t('mad.fall'), 4);
  noiseBurst(1.5, 300, 1, 0.5, 'lowpass');
}
function fallTick(dt) {
  const F = MAD.fall; F.t += dt;
  const alt = PL.y;
  // thin air up high: no fog, the city opens up below
  scene.fog.density = LOD.fog * clamp(1 - alt / 600, 0.05, 1);
  WEIRD.bend.value = 0;
  // steering, pulled toward a street crossing near the end
  let f = 0, s = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyA || keys.ArrowLeft) s -= 1; if (keys.KeyD || keys.ArrowRight) s += 1;
  f -= joy.y; s += joy.x; s *= mir();
  const sy = Math.sin(PL.yaw), cy = Math.cos(PL.yaw), sp = MAD.chute ? 5 : 16;
  PL.x += (-sy * f + cy * s) * sp * dt; PL.z += (-cy * f - sy * s) * sp * dt;
  if (alt < 450) { const k = Math.min(1, dt * 0.35); PL.x += (F.tx - PL.x) * k; PL.z += (F.tz - PL.z) * k; }
  // free fall, a burning streak in the thick air, then the canopy
  const term = MAD.chute ? -9 : -95;
  PL.vy += (term - PL.vy) * Math.min(1, dt * (MAD.chute ? 1.6 : 0.25));
  PL.y += PL.vy * dt;
  const heat = clamp((-PL.vy - 55) / 40, 0, 1) * clamp((alt - 380) / 300, 0, 1);
  $('fire').style.opacity = heat.toFixed(2);
  if (heat > 0.05) for (let i = 0; i < 6; i++) emit(PART.add, PL.x + R_(3), PL.y - 4 + R_(2), PL.z + R_(3), R_(4), 40 + Math.random() * 30, R_(4), 0.35, 0.25, 1, 0.45 + Math.random() * 0.3, 0.1, 0, 0);
  loopSound('fall', true, { f: 600, q: 0.5, gain: 0.05 });
  loopGain('fall', 0.03 + Math.min(0.25, -PL.vy / 400));
  if (!MAD.chute && alt < 130) chuteOpen();
  if (MAD.chute) { MAD.chute.position.set(PL.x, PL.y + 5.2, PL.z); MAD.chute.rotation.y += dt * 0.3; }
  const g = groundAt(PL.x, PL.z, PL.y + 0.5);
  PL.eye = PL.y + EYE;
  camera.position.set(PL.x, PL.eye, PL.z); camera.rotation.set(PL.pitch, PL.yaw, Math.sin(F.t * 1.3) * (MAD.chute ? 0.03 : 0.08));
  if (PL.y <= g + 0.01) fallEnd(g);
}
function chuteOpen() {
  const g = new THREE.Group(); scene.add(g);
  const can = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), std({ color: 0xe8e2d0, roughness: 0.8, side: THREE.DoubleSide, map: canvasTex(64, 16, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#d8402a' : '#f0ead8'; c.fillRect(i * w / 8, 0, w / 8, h); } }) }));
  g.add(can);
  const lines = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; lines.push(new THREE.Vector3(Math.cos(a) * 3.1, 1.2, Math.sin(a) * 3.1), new THREE.Vector3(0, -4.4, 0)); }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), new THREE.LineBasicMaterial({ color: 0x333333 })));
  MAD.chute = g;
  PL.pitch = Math.max(PL.pitch, -0.6);
  noiseBurst(0.5, 600, 1, 0.4, 'bandpass', 200);
  toast(t('mad.chute'), 3);
}
function fallEnd(g) {
  PL.y = g; PL.vy = 0; PL.ground = true; PL.eye = PL.y + EYE;
  MAD.mode = null; MAD.fall = null; MAD.beamT = TT + 25;
  if (MAD.chute) { scene.remove(MAD.chute); MAD.chute = null; }
  if (MAD.clouds) MAD.clouds.visible = false;
  $('fire').style.opacity = 0;
  loopSound('fall', false);
  camera.far = LOD.R * BLOCK + 160; camera.updateProjectionMatrix();
  burst(PL.x, 0.2, PL.z, 50, 'snow', 1.6); sfx('thud');
  toast(t('mad.landed'), 2.5);
  syncDynamic();
}

// ---------- the beam to the Moon (a landmark in far blocks) ----------
function moonBeamAt(B, G, x, z) {
  const g = group(x, 0, z, 0, G); dyn(g);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 420, 24, 1, true).translate(0, 210, 0), new THREE.MeshBasicMaterial({ color: 0xeef2ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  g.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.0, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xeef2ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.position.y = 0.07; g.add(ring);
  const K = { B, type: 'moonbeam', g, x: x + B.bx * BLOCK, z: z + B.bz * BLOCK, big: 18 };
  B.anims.push((dt, tt) => { beam.material.opacity = 0.18 + 0.08 * Math.sin(tt * 2.2); ring.scale.setScalar(1 + (tt % 1) * 0.3); });
  return K;
}
function beamTick(K, dt) {
  if (Math.random() < dt * 12) emit(PART.add, K.x + R_(1.2), 0.2, K.z + R_(1.2), 0, 4 + Math.random() * 4, 0, 2.5, 0.08, 0.9, 0.93, 1, 0, 0);
  if (!MAD.mode && !DRIVE.car && !LOC.inSec && TT > MAD.beamT && PL.y < 1.2 && Math.hypot(PL.x - K.x, PL.z - K.z) < 1.8) moonEnter(K.x, K.z);
}

// ---------- per frame, called at the end of weirdUpdate ----------
function madUpdate(dt) {
  boomTick(dt);
  if (MAD.mode === 'moon') { moonTick(dt); return; }
  if (MAD.mode === 'fall') { fallTick(dt); return; }
  // a saved game from the Moon or mid-fall comes back as a fall
  if (PL.y > 600 && !LOC.inSec) { fallStart(PL.x, PL.z); return; }
  const w = WEIRD.w;
  const outside = !LOC.inSec && !WEIRD.ride && !paused;
  MAD.dropT -= dt;
  if (outside && w > 0.4 && MAD.dropT <= 0) { MAD.dropT = 4 + Math.random() * 7 * (1.4 - w); dropSpawn(); }
  for (let i = MAD.drops.length - 1; i >= 0; i--) {
    const D = MAD.drops[i]; dropTick(D, dt);
    if (D.landed && (D.life <= 0 || Math.hypot(D.x - PL.x, D.z - PL.z) > 200)) { scene.remove(D.g); MAD.drops.splice(i, 1); }
  }
  MAD.strikeT -= dt;
  if (!MAD.strike && outside && w > 0.6 && MAD.strikeT <= 0) { MAD.strikeT = 18 + Math.random() * 20; strikeStart(); }
  if (MAD.strike) strikeTick(dt);
  // now and then something goes off in the distance
  MAD.boomT = (MAD.boomT || 6) - dt;
  if (outside && w > 0.5 && MAD.boomT <= 0) {
    MAD.boomT = 5 + Math.random() * 9;
    const a = Math.random() * 6.28, r = 25 + Math.random() * 50, x = PL.x + Math.cos(a) * r, z = PL.z + Math.sin(a) * r;
    if (!blockedAt(x, z, 0.5, x, z)) explode(x, groundAt(x, z, 2), z, 0.8 + Math.random() * 0.8);
  }
}
