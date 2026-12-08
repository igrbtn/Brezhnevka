// ===== weapons on foot: Q switches, F (or the ball button) fires; all of them are toys: snow, fireworks, frost =====
// rockets and the tank shell are plain moving points checked against the ground, walls, monsters and bosses
const WPN = { i: 0, list: ['snow', 'gun', 'rocket', 'ice'], cd: 0, held: false, rockets: [], gunT: 0, el: null };
function wpnName() { return t(`wpn.${WPN.list[WPN.i]}`); }
function wpnHud() {
  if (!WPN.el) {
    WPN.el = document.createElement('div');
    WPN.el.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:5;pointer-events:none;font:700 12px system-ui,sans-serif;color:#dfe8ff;text-shadow:0 1px 3px #000;opacity:.85';
    document.body.appendChild(WPN.el);
  }
  WPN.el.style.display = DRIVE.car || LOC.inSec ? 'none' : '';
  const txt = t('wpn.hud', { w: wpnName() });
  if (WPN.el.innerHTML !== txt) WPN.el.innerHTML = txt;
  if (!DRIVE.car && $('ballBtn').textContent !== wpnName()) $('ballBtn').textContent = wpnName();
}
function wpnSwitch(d = 1) {
  if (DRIVE.car) return;
  WPN.i = (WPN.i + d + WPN.list.length) % WPN.list.length;
  WPN.held = false;
  toast(t('wpn.switch', { w: wpnName() }), 1.2);
  tone(600 + WPN.i * 140, 0.08, 0.05, 'square');
  wpnHud();
}
function wpnPress() {
  if (DRIVE.car) { if (DRIVE.car.spec.kind === 'tank') tankFire(); return; }
  if (LOC.inSec) { toast(t('physics.snezhki_tolko_na')); return; }
  const w = WPN.list[WPN.i];
  if (w === 'snow') throwSnowball();
  else if (w === 'rocket') { if (WPN.cd <= 0) { WPN.cd = 0.7; const d = new THREE.Vector3(); camera.getWorldDirection(d); rocketFire(camera.position.clone().addScaledVector(d, 0.8), d, 42, 1); } }
  else WPN.held = true;
}
function wpnRelease() { WPN.held = false; }
// one small fast snowball of the snow gun
function gunShot() {
  const d = new THREE.Vector3(); camera.getWorldDirection(d);
  d.x += R_(0.04); d.y += R_(0.04); d.z += R_(0.04); d.normalize();
  const p = camera.position.clone().addScaledVector(d, 0.6);
  const P = spawnProp({ id: 'ball' + Math.random(), type: 'snow', r: 0.07, x: p.x, y: p.y - 0.15, z: p.z, awake: true, thrown: true, life: 2.5, dmg: 0.5 });
  if (!P) return;
  P.b.velocity.set(d.x * 30, d.y * 30 + 1.2, d.z * 30);
  noiseBurst(0.06, 1800, 1, 0.06, 'bandpass', 900);
}
let _rkRes = null;
function rocketFire(p, d, speed, k) {
  if (!_rkRes) {
    const bodyM = std({ color: 0xd02a2a, roughness: 0.5, emissive: 0x401010 }); bendMat(bodyM);
    _rkRes = { geo: new THREE.ConeGeometry(0.09 * 1.6, 0.5, 8).rotateX(Math.PI / 2), bodyM };
  }
  const m = new THREE.Mesh(_rkRes.geo, _rkRes.bodyM); m.scale.setScalar(k); m.position.copy(p); m.lookAt(p.clone().add(d)); scene.add(m);
  WPN.rockets.push({ m, p: p.clone(), v: d.clone().multiplyScalar(speed), t: 0, k, hue: Math.random() });
  noiseBurst(0.35, 900, 1, 0.12 * k, 'bandpass', 300);
}
function rocketBoom(R) {
  const { x, y, z } = R.p, k = R.k;
  scene.remove(R.m);
  explode(x, Math.max(0, y - 0.5), z, 0.55 * k);
  // the fireworks part: a coloured ball of sparks
  const c = new THREE.Color().setHSL(R.hue, 0.9, 0.6);
  for (let i = 0; i < 70 * k; i++) {
    const a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = (6 + Math.random() * 6) * k, q = Math.sqrt(1 - u * u);
    emit(PART.add, x, y, z, Math.cos(a) * q * s, u * s + 2, Math.sin(a) * q * s, 0.8 + Math.random() * 0.6, 0.12 * k, c.r, c.g, c.b, 3, 1.2, 0);
  }
  weaponHit(x, y, z, 5 * k, 4.5 * k);
}
// damage to everything that can be hurt around a point (monsters, the big bosses, the creature)
function weaponHit(x, y, z, r, dmg) {
  let n = monHit(x, y, z, r, dmg) + bigHit(x, y, z, r, dmg);
  if (BOSS.on && BOSS.at && Math.hypot(x - BOSS.at.x, z - BOSS.at.z) < 0.2 * BOSS_H + r) { bossHurt(Math.min(0.12, dmg * 0.025), x, y, z, 'boss.hit'); n++; }
  return n;
}
const _wd = new THREE.Vector3();
function wpnTick(dt) {
  WPN.cd -= dt;
  wpnHud();
  const w = WPN.list[WPN.i], on = WPN.held && !DRIVE.car && !LOC.inSec && !paused;
  if (on && w === 'gun') { WPN.gunT -= dt; if (WPN.gunT <= 0) { WPN.gunT = 0.11; gunShot(); } }
  // the frost ray: a cold line of sparks, freezes whatever it touches
  loopSound('ice', on && w === 'ice', { f: 2400, q: 3, gain: 0.03 });
  if (on && w === 'ice') {
    camera.getWorldDirection(_wd);
    const o = camera.position, len = 26;
    for (let i = 0; i < 10; i++) { const s = 1 + Math.random() * len; emit(PART.add, o.x + _wd.x * s + R_(0.15), o.y - 0.25 + _wd.y * s + R_(0.15), o.z + _wd.z * s + R_(0.15), R_(0.5), R_(0.5), R_(0.5), 0.35, 0.16, 0.55, 0.85, 1, 0, 1); }
    monFreezeRay(o.x, o.y, o.z, _wd.x, _wd.y, _wd.z, len, dt);
    bigFreezeRay(o.x, o.y, o.z, _wd.x, _wd.y, _wd.z, len, dt);
    for (const C of CARS.values()) {
      const b = C.b, dx = b.position.x - o.x, dy = b.position.y - o.y, dz = b.position.z - o.z, s = dx * _wd.x + dy * _wd.y + dz * _wd.z;
      if (s > 0 && s < len && Math.hypot(dx - _wd.x * s, dy - _wd.y * s, dz - _wd.z * s) < 2 && C !== DRIVE.car) { b.velocity.scale(Math.exp(-dt * 6), b.velocity); b.angularVelocity.scale(Math.exp(-dt * 6), b.angularVelocity); }
    }
  }
  for (let i = WPN.rockets.length - 1; i >= 0; i--) {
    const R = WPN.rockets[i]; R.t += dt;
    R.v.y -= 2.5 * dt;
    const steps = 3;
    let boom = false;
    for (let s = 0; s < steps && !boom; s++) {
      R.p.addScaledVector(R.v, dt / steps);
      if (R.p.y <= groundAt(R.p.x, R.p.z, R.p.y + 0.5) + 0.05 || blockedAt(R.p.x, R.p.z, R.p.y - 1, R.p.x, R.p.z)) boom = true;
      else if (monNear(R.p.x, R.p.y, R.p.z, 0.8) || bigNear(R.p.x, R.p.y, R.p.z, 0.8)) boom = true;
      else if (BOSS.on && BOSS.at && R.p.y < BOSS_H && Math.hypot(R.p.x - BOSS.at.x, R.p.z - BOSS.at.z) < 0.2 * BOSS_H * (1 - R.p.y / BOSS_H) + 1) boom = true;
    }
    R.m.position.copy(R.p); R.m.lookAt(_wd.copy(R.p).add(R.v));
    for (let j = 0; j < 3; j++) emit(PART.add, R.p.x + R_(0.05), R.p.y + R_(0.05), R.p.z + R_(0.05), -R.v.x * 0.05 + R_(0.6), -R.v.y * 0.05 + R_(0.6), -R.v.z * 0.05 + R_(0.6), 0.35, 0.14 * R.k, 1, 0.65, 0.2, 0, 1);
    if (Math.random() < 0.5) emit(PART.soft, R.p.x, R.p.y, R.p.z, R_(0.3), 0.4, R_(0.3), 1.2, 0.25 * R.k, 0.7, 0.7, 0.72, -0.3, 0.8, 1);
    if (boom || R.t > 3) { WPN.rockets.splice(i, 1); rocketBoom(R); }
  }
}
function wpnClear() { for (const R of WPN.rockets) scene.remove(R.m); WPN.rockets.length = 0; WPN.held = false; }
