// ===== the rocket home: a Soviet rocket on a pad next to the Moon landing site =====
// sit in, three-two-one, it climbs, drops its four boosters, turns to the Earth and flies off;
// then it comes down tail first on a street of the city and stays there. Sit in again and it takes you back to the Moon.
// While it flies the camera chases it and nothing else moves the player (MAD.mode 'rocket' in the city, RK.fly on the Moon).
const RK = { moon: null, city: null, fly: null, it: null, solids: [], res: null };
const RK_PAD = { x: -26, z: 22 };
function rkRes() {
  if (RK.res) return RK.res;
  const m = (o) => { const M = std(Object.assign({ roughness: 0.55, fog: false }, o)); if (!o.emissive) M.emissive.copy(M.color).multiplyScalar(0.35); return M; };
  const skin = canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#eeeae2'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c8281e'; c.fillRect(0, 40, w, 26); c.fillRect(0, h - 70, w, 18);
    // black and white roll marks, as on the real ones
    c.fillStyle = '#20222a'; for (let i = 0; i < 4; i++) c.fillRect(i * w / 4, h - 140, w / 8, 50);
    c.save(); c.translate(w * 0.62, h * 0.52); c.rotate(-Math.PI / 2);
    c.fillStyle = '#c8281e'; c.font = 'bold 54px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t('rocket.label'), 0, 0);
    c.restore();
  });
  return (RK.res = {
    body: m({ color: 0xffffff, map: skin }), white: m({ color: 0xe8e4dc }), red: m({ color: 0xc8281e }), dark: m({ color: 0x2a2c32, metalness: 0.4 }),
    green: m({ color: 0x5a6a48 }), conc: m({ color: 0x9a9890, roughness: 1 }), tower: m({ color: 0xd04a20, metalness: 0.3 }),
    glass: new THREE.MeshBasicMaterial({ color: 0x9ad8ff, fog: false }),
    flame: new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    flameG: new THREE.ConeGeometry(1, 1, 14, 1, true).rotateX(Math.PI).translate(0, -0.5, 0)
  });
}
// about 26 m tall: the core with the second stage and a red nose, four tapering boosters around it (they fall off in flight)
function rkModel() {
  const R = rkRes(), g = new THREE.Group(), boosters = [];
  cyl(1.4, 1.25, 14, R.body, 0, 9, 0, g, 24);
  cyl(1.25, 1.25, 1.2, R.dark, 0, 16.6, 0, g, 24);
  cyl(1.15, 1.15, 4, R.white, 0, 19.2, 0, g, 24);
  cyl(0.15, 1.15, 4.5, R.red, 0, 23.45, 0, g, 24);
  cyl(0.06, 0.06, 2, R.dark, 0, 26.6, 0, g, 6);
  const win = alBall(R.glass, 0.42, 0, 19.6, -1.08, g, 1, 1, 0.4);
  cyl(0.9, 1.3, 1.6, R.dark, 0, 1.2, 0, g, 16);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4, b = new THREE.Group(); b.position.set(Math.cos(a) * 1.9, 0, Math.sin(a) * 1.9); b.rotation.y = -a; g.add(b);
    cyl(0.35, 1.0, 11, R.green, 0, 7.4, 0, b, 16).rotation.z = -0.06;
    cyl(0.3, 0.75, 1.2, R.dark, 0.05, 1.3, 0, b, 12);
    box(1.6, 1.8, 0.1, R.red, 1.05, 2.6, 0, b);
    boosters.push(b);
  }
  const flame = new THREE.Mesh(R.flameG, R.flame); flame.scale.set(1.6, 8, 1.6); flame.position.y = 0.5; flame.visible = false; g.add(flame);
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { g, boosters, flame, win };
}
// the pad on the Moon: a concrete slab and a red service tower with an arm to the hatch
function rkPadBuild() {
  const R = rkRes(), x = RK_PAD.x, z = RK_PAD.z;
  let hi = -1e9; for (let k = 0; k < 13; k++) { const a = k / 12 * 6.28, r = k ? 6 : 0; hi = Math.max(hi, moonH(x + Math.cos(a) * r, z + Math.sin(a) * r)); }
  const top = hi + 0.5, pg = new THREE.Group(); pg.position.set(x, top, z); MAD.moon.g.add(pg);
  cyl(6.5, 7, 4, R.conc, 0, -2, 0, pg, 32);
  for (const s of [-1, 1]) box(0.5, 0.1, 9, R.red, s * 3, 0.06, 0, pg);
  const tw = new THREE.Group(); tw.position.set(5.2, 0, 0); pg.add(tw);
  for (const [px, pz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) box(0.2, 24, 0.2, R.tower, px, 12, pz, tw);
  for (let i = 1; i < 12; i++) { box(1.8, 0.14, 0.14, R.tower, 0, i * 2, -0.8, tw); box(1.8, 0.14, 0.14, R.tower, 0, i * 2, 0.8, tw); box(0.14, 0.14, 1.8, R.tower, -0.8, i * 2, 0, tw); box(0.14, 0.14, 1.8, R.tower, 0.8, i * 2, 0, tw); }
  box(3.2, 0.25, 1.2, R.tower, -2.2, 18.8, 0, tw);
  alBall(alRes().lamps[0], 0.3, 0, 24.3, 0, tw);
  pg.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  RK.pad = { x, z, top, g: pg };
  RK.solids = [
    { x, z, r: 6.5, y0: top - 6, y1: top, y1o: top, on: true },
    { x: x + 5.2, z, r: 1.2, y0: top, y1: top + 24, y1o: top + 24, on: true },
    { x, z, r: 2.9, y0: top, y1: top + 26, y1o: top + 26, on: true }
  ];
  for (const S of RK.solids) AB.solids.push(S);
}
function rkMoonEnter() {
  if (!RK.pad) rkPadBuild();
  if (!RK.moon) {
    RK.moon = rkModel(); MAD.moon.g.add(RK.moon.g);
    RK.moon.g.position.set(RK.pad.x, RK.pad.top, RK.pad.z); RK.moon.g.rotation.y = Math.PI / 2;
  }
  RK.solids[2].on = true;
}
// falling houses keep off the pad
function rkFar(x, z) { return Math.hypot(x - RK_PAD.x, z - RK_PAD.z) > 22; }
// the hatch is close enough: on the Moon near the pad rocket, in the city near the landed one
function rkNear() {
  if (RK.fly || DRIVE.car || MV.cur || LOC.inSec) return null;
  let ok = false;
  if (MAD.mode === 'moon' && RK.moon) ok = Math.hypot(PL.x - MOON.x - RK.pad.x, PL.z - MOON.z - RK.pad.z) < 5.2 && PL.y - MOON.y < RK.pad.top + 3;
  else if (!MAD.mode && RK.city) ok = Math.hypot(PL.x - RK.city.x, PL.z - RK.city.z) < 10 && PL.y < RK.city.y + 3;
  if (!ok) return null;
  if (!RK.it) RK.it = { label: () => t(MAD.mode === 'moon' ? 'rocket.enter_home' : 'rocket.enter_moon'), act: rkBoard };
  return RK.it;
}
function rkBoard() {
  if (RK.fly) return;
  const fromMoon = MAD.mode === 'moon';
  if (!fromMoon && (MAD.mode || !RK.city)) return;
  const M = fromMoon ? RK.moon : RK.city.m;
  // the flying rocket lives in the scene in world coordinates
  const p = new THREE.Vector3(); M.g.getWorldPosition(p); scene.add(M.g); M.g.position.copy(p);
  if (fromMoon) { RK.moon = null; RK.solids[2].on = false; mvLeave(); } else { RK.city = null; MAD.mode = 'rocket'; }
  RK.fly = { M, from: fromMoon ? 'moon' : 'city', st: 'count', t: 0, n: 4, p, v: 0, dir: new THREE.Vector3(0, 1, 0), ca: Math.random() * 6.28, drop: [] };
  hover = null; $('prompt').style.opacity = 0;
  sfx('door'); tone(300, 0.2, 0.06, 'square');
  toast(t('rocket.seated'), 2);
}
const _rkq = new THREE.Quaternion(), _rku = new THREE.Vector3(0, 1, 0), _rkv = new THREE.Vector3();
function rkFlame(F, on, k) {
  const M = F.M; M.flame.visible = on;
  if (!on) return;
  M.flame.scale.set(1.6 + R_(0.15), (6 + k * 6) * (0.9 + Math.random() * 0.2), 1.6 + R_(0.15));
  const d = F.dir, p = F.p;
  for (let i = 0; i < 6; i++) emit(PART.add, p.x - d.x * 2 + R_(1), p.y - d.y * 2 + R_(1), p.z - d.z * 2 + R_(1), -d.x * 30 + R_(5), -d.y * 30 + R_(5), -d.z * 30 + R_(5), 0.35, 0.9, 1, 0.55 + Math.random() * 0.3, 0.15, 0, 0);
  if (Math.random() < (F.st === 'down' ? 0.15 : 0.7)) emit(PART.soft, p.x - d.x * 6 + R_(2), p.y - d.y * 6, p.z - d.z * 6 + R_(2), R_(2), R_(2), R_(2), 3, 3 + Math.random() * 2, 0.8, 0.8, 0.82, -0.1, 0.8, 1.4);
}
function rkCam(F, dt, dist, up) {
  F.ca += dt * 0.12;
  const p = F.p, c = camera.position;
  c.set(p.x + Math.cos(F.ca) * dist, p.y + up, p.z + Math.sin(F.ca) * dist);
  camera.lookAt(p.x, p.y + 12, p.z);
  PL.x = p.x; PL.z = p.z; PL.y = p.y; PL.eye = c.y;
}
function rkTick(dt) {
  const F = RK.fly; if (!F) return;
  F.t += dt;
  const M = F.M;
  loopSound('rocket', F.st !== 'count' || F.t > 2, { f: 120, q: 0.4, gain: 0.08 });
  if (F.st === 'count') {
    // three, two, one, go
    const n = 3 - Math.floor(F.t);
    if (n !== F.n && n >= 0) { F.n = n; toast(n ? String(n) : t('rocket.go'), 1.2); tone(n ? 660 : 990, 0.25, 0.08, 'square'); }
    if (F.t > 1.5) for (let i = 0; i < 4; i++) emit(PART.soft, F.p.x + R_(4), F.p.y + 0.5, F.p.z + R_(4), R_(6), 1 + Math.random() * 2, R_(6), 3, 2.5 + Math.random() * 2, 0.85, 0.85, 0.87, -0.1, 0.8, 1.5);
    if (F.t > 2.4) rkFlame(F, true, 0.3);
    PHYS.shake = Math.min(0.6, F.t * 0.15);
    rkCam(F, dt, 34, 4);
    if (F.t >= 3.5) { F.st = 'up'; F.t = 0; noiseBurst(2, 100, 1, 0.5, 'lowpass', 40); }
  } else if (F.st === 'up') {
    // climb, drop the boosters, turn toward where it is going
    F.v += (6 + F.t * 4) * dt;
    if (F.from === 'moon' && F.t > 3) {
      const to = _rkv.set(-500, MOON.y + 420, -700).sub(F.p).normalize();
      F.dir.lerp(to, Math.min(1, dt * 0.5)).normalize();
    }
    F.p.addScaledVector(F.dir, F.v * dt);
    M.g.position.copy(F.p); M.g.quaternion.setFromUnitVectors(_rku, F.dir);
    rkFlame(F, true, Math.min(1, F.t / 2));
    PHYS.shake = Math.max(0, 0.5 - F.t * 0.1);
    if (F.t > 4.5 && M.boosters.length) rkSeparate(F);
    rkCam(F, dt, 34 + F.t * 3, -6);
    if (F.t > 9.5) { if (F.from === 'moon') rkToCity(F); else rkToMoon(F); }
  } else if (F.st === 'down') {
    // tail first from high above the city: a burning streak, then the engine brakes it to a soft touch
    let f = 0, s = 0;
    if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (keys.KeyA || keys.ArrowLeft) s -= 1; if (keys.KeyD || keys.ArrowRight) s += 1;
    f -= joy.y; s += joy.x;
    const cl = Math.hypot(camera.position.x - F.p.x, camera.position.z - F.p.z) || 1, fx = (F.p.x - camera.position.x) / cl, fz = (F.p.z - camera.position.z) / cl;
    F.p.x += (fx * f - fz * s) * 10 * dt; F.p.z += (fz * f + fx * s) * 10 * dt;
    const g = groundAt(F.p.x, F.p.z, F.p.y + 0.5), h = F.p.y - g;
    const v = Math.min(200, Math.max(4, h * 0.7));
    F.p.y -= v * dt;
    M.g.position.copy(F.p); M.g.quaternion.identity();
    const heat = clamp((v - 120) / 80, 0, 1) * clamp((h - 300) / 300, 0, 1);
    $('fire').style.opacity = (heat * 0.7).toFixed(2);
    if (heat > 0.05) for (let i = 0; i < 4; i++) emit(PART.add, F.p.x + R_(3), F.p.y + 26 + R_(2), F.p.z + R_(3), R_(4), 60 + Math.random() * 30, R_(4), 0.35, 0.6, 1, 0.45 + Math.random() * 0.3, 0.1, 0, 0);
    rkFlame(F, h < 400, Math.min(1, (400 - h) / 300));
    scene.fog.density = LOD.fog * clamp(1 - h / 600, 0.05, 1);
    rkCam(F, dt, 36, 10 + Math.min(40, h * 0.1));
    if (h < 25 && Math.random() < 0.5) { const a = Math.random() * 6.28; emit(PART.soft, F.p.x + Math.cos(a) * 3, g + 0.3, F.p.z + Math.sin(a) * 3, Math.cos(a) * 12, 1, Math.sin(a) * 12, 2.5, 2.5, 0.9, 0.92, 0.95, -0.05, 0.8, 1.6); }
    if (h <= 0.05) rkLand(F, g);
  }
  for (let i = F.drop.length - 1; i >= 0; i--) {
    const D = F.drop[i]; D.t += dt;
    D.v.y -= (F.from === 'moon' ? 1.62 : 9.8) * dt; D.g.position.addScaledVector(D.v, dt); D.g.rotateX(dt * D.spin); D.g.rotateZ(dt * D.spin * 0.7);
    if (D.t < 1.2) emit(PART.add, D.g.position.x, D.g.position.y, D.g.position.z, R_(2), -4, R_(2), 0.3, 0.6, 1, 0.5, 0.15, 0, 0);
    if (D.t > 6) { scene.remove(D.g); F.drop.splice(i, 1); }
  }
}
// the four boosters fall away in a cross, as on the real ones
function rkSeparate(F) {
  for (const b of F.M.boosters) {
    const p = new THREE.Vector3(); b.getWorldPosition(p);
    const q = new THREE.Quaternion(); b.getWorldQuaternion(q);
    F.M.g.remove(b); scene.add(b); b.position.copy(p); b.quaternion.copy(q);
    const out = p.clone().sub(F.p).setY(0).normalize();
    F.drop.push({ g: b, v: F.dir.clone().multiplyScalar(F.v * 0.8).addScaledVector(out, 6), spin: 1 + Math.random(), t: 0 });
  }
  F.M.boosters.length = 0;
  noiseBurst(0.6, 500, 1, 0.3, 'bandpass', 200); tone(180, 0.3, 0.1, 'square');
  toast(t('rocket.boosters'), 2);
}
function rkWarp() { const el = $('warp'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
// off the Moon: the Moon goes, the city comes, the rocket is high above a street near where you left it
function rkToCity(F) {
  for (const D of F.drop) scene.remove(D.g); F.drop.length = 0;
  mvLeave(); alLeave();
  MAD.moon.g.visible = false; setWorldShown(true);
  const fr = MAD.from || { x: 400, z: 400 }, S = roadSpot(fr.x + R_(60), fr.z + R_(60));
  updateBlocks(S.x, S.z, true);
  F.p.set(S.x, 1300, S.z); F.st = 'down'; F.t = 0; F.dir.set(0, 1, 0);
  MAD.mode = 'rocket';
  camera.far = 3200; camera.updateProjectionMatrix();
  syncDynamic(); rkWarp();
  toast(t('rocket.earth'), 3);
}
function rkLand(F, g) {
  const M = F.M, x = F.p.x, z = F.p.z;
  M.g.position.set(x, g, z); M.flame.visible = false;
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, s = 6 + Math.random() * 10; emit(PART.soft, x + Math.cos(a) * 3, g + 0.4, z + Math.sin(a) * 3, Math.cos(a) * s, 0.5 + Math.random(), Math.sin(a) * s, 1.6, 1.5 + Math.random(), 0.92, 0.93, 0.96, -0.05, 1.2, 1.2); }
  burst(x, g + 0.2, z, 60, 'snow', 2);
  for (const C of CARS.values()) {
    const b = C.b, dx = b.position.x - x, dz = b.position.z - z, d = Math.hypot(dx, dz);
    if (d < 9 && C !== DRIVE.car) { b.wakeUp(); b.velocity.x += dx / (d || 1) * 6; b.velocity.z += dz / (d || 1) * 6; b.velocity.y += 3; }
  }
  sfx('thud'); noiseBurst(1, 150, 1, 0.4, 'lowpass', 60); loopSound('rocket', false);
  $('fire').style.opacity = 0;
  RK.city = { m: M, x, z, y: g };
  RK.fly = null;
  // out of the hatch onto the street, facing the rocket
  const a = Math.atan2(camera.position.z - z, camera.position.x - x), ox = x + Math.cos(a) * 9, oz = z + Math.sin(a) * 9;
  tp(ox, groundAt(ox, oz, g + 2), oz, Math.atan2(-(x - ox), -(z - oz)), 0.25);
  PL.ground = true; PL.vy = 0;
  MAD.mode = null; MAD.fall = null; MAD.beamT = TT + 25;
  camera.far = LOD.R * BLOCK + 160; camera.updateProjectionMatrix();
  syncDynamic();
  toast(t('rocket.landed'), 4);
}
function rkToMoon(F) {
  for (const D of F.drop) scene.remove(D.g); F.drop.length = 0;
  scene.remove(F.M.g); $('fire').style.opacity = 0; loopSound('rocket', false);
  RK.fly = null; MAD.mode = null;
  moonEnter(F.p.x, F.p.z);
}
// back on the ground somehow else (the beam, the home button): a city rocket stays, a flight in progress is cancelled
function rkCancel() {
  const F = RK.fly; if (!F) return;
  for (const D of F.drop) scene.remove(D.g);
  scene.remove(F.M.g); RK.fly = null; loopSound('rocket', false); $('fire').style.opacity = 0;
  if (MAD.mode === 'rocket') MAD.mode = null;
}
