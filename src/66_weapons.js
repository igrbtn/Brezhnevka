// ===== weapons on foot: Q switches, F (or the ball button) fires; all of them are toys: snow, fireworks, frost =====
// rockets and the tank shell are plain moving points checked against the ground, walls, monsters and bosses
const WPN = { i: 0, list: ['snow', 'gun', 'rocket', 'ice'], cd: 0, held: false, rockets: [], gunT: 0, el: null };
function wpnName() { return t(`wpn.${WPN.list[WPN.i]}`); }
// the weapon bar: four slots at the bottom, the one in hand lit; a tap (or keys 1-4) takes another
function wpnHud() {
  if (!WPN.el) {
    const el = WPN.el = document.createElement('div');
    // phones: a column on the right edge, clear of the joystick and the buttons
    el.style.cssText = isTouch ? 'position:fixed;right:8px;top:38%;transform:translateY(-50%);z-index:5;display:flex;flex-direction:column;align-items:flex-end;gap:5px;font:700 10px system-ui,sans-serif'
      : 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:5;display:flex;gap:6px;font:700 11px system-ui,sans-serif';
    WPN.list.forEach((w, i) => {
      const b = document.createElement('div');
      b.style.cssText = 'padding:6px 9px;border-radius:9px;border:2px solid rgba(200,220,255,.35);background:rgba(15,22,40,.55);color:#dfe8ff;text-shadow:0 1px 2px #000;cursor:pointer;user-select:none;-webkit-user-select:none';
      b.textContent = (isTouch ? '' : (i + 1) + ' ') + t(`wpn.${w}`);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); audio(); wpnSwitch(i - WPN.i); });
      el.appendChild(b);
    });
    document.body.appendChild(el);
    WPN.shown = -1;
  }
  const show = !DRIVE.car && !MV.cur && !LOC.inSec && MAD.mode !== 'fall' && !RK.fly;
  WPN.el.style.display = show ? 'flex' : 'none';
  if (WPN.shown !== WPN.i) {
    WPN.shown = WPN.i;
    [...WPN.el.children].forEach((b, i) => { const on = i === WPN.i; b.style.borderColor = on ? '#ffd060' : 'rgba(200,220,255,.35)'; b.style.background = on ? 'rgba(120,80,10,.7)' : 'rgba(15,22,40,.55)'; b.style.transform = on ? 'scale(1.12)' : ''; });
  }
  if (!DRIVE.car && !MV.cur && $('ballBtn').textContent !== wpnName()) $('ballBtn').textContent = wpnName();
}
// what is in hand, drawn over everything in the lower right corner
const VM = { g: null, parts: {}, kick: 0, bob: 0 };
function vmBuild() {
  scene.add(camera);
  const g = VM.g = new THREE.Group(); camera.add(g);
  const mk = (o) => { const m = std(Object.assign({ roughness: 0.6, depthTest: false, depthWrite: false }, o)); return m; };
  const mitten = mk({ color: 0x9a2a2a, emissive: 0x2a0808 }), snow = mk({ color: 0xffffff, emissive: 0x606a78 }), metal = mk({ color: 0x7a8088, metalness: 0.5, emissive: 0x15181c });
  const green = mk({ color: 0x3a7a3a, emissive: 0x0c2010 }), red = mk({ color: 0xd02a2a, emissive: 0x401010 }), ice = mk({ color: 0x9ae8ff, emissive: 0x3ab8ff, emissiveIntensity: 1.6 }), blue = mk({ color: 0x3050a0, emissive: 0x0a1430 });
  const part = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.renderOrder = 20; m.frustumCulled = false; parent.add(m); return m; };
  const P = VM.parts;
  P.snow = new THREE.Group(); P.snow.position.z = -0.15; part(new THREE.BoxGeometry(0.11, 0.08, 0.14), mitten, 0, -0.05, 0, P.snow); part(new THREE.SphereGeometry(0.06, 14, 10), snow, 0, 0.02, -0.02, P.snow);
  P.gun = new THREE.Group(); part(new THREE.CylinderGeometry(0.035, 0.045, 0.45, 12).rotateX(Math.PI / 2), metal, 0, 0, -0.12, P.gun); part(new THREE.SphereGeometry(0.07, 12, 8), snow, 0, 0.08, 0.02, P.gun); part(new THREE.BoxGeometry(0.05, 0.1, 0.06), mitten, 0, -0.08, 0.06, P.gun);
  P.rocket = new THREE.Group(); part(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 14).rotateX(Math.PI / 2), green, 0, 0, -0.1, P.rocket); part(new THREE.ConeGeometry(0.05, 0.14, 12).rotateX(-Math.PI / 2), red, 0, 0, -0.45, P.rocket); part(new THREE.BoxGeometry(0.05, 0.1, 0.06), mitten, 0, -0.09, 0.08, P.rocket);
  P.ice = new THREE.Group(); part(new THREE.CylinderGeometry(0.04, 0.05, 0.38, 12).rotateX(Math.PI / 2), blue, 0, 0, -0.08, P.ice); part(new THREE.OctahedronGeometry(0.07), ice, 0, 0, -0.32, P.ice); part(new THREE.BoxGeometry(0.05, 0.1, 0.06), mitten, 0, -0.08, 0.06, P.ice);
  for (const k in P) { P[k].visible = false; g.add(P[k]); }
}
function vmTick(dt) {
  if (!VM.g) vmBuild();
  const show = !DRIVE.car && !MV.cur && !LOC.inSec && MAD.mode !== 'fall' && !RK.fly && !paused;
  VM.g.visible = show;
  if (!show) return;
  const w = WPN.list[WPN.i];
  for (const k in VM.parts) VM.parts[k].visible = k === w && !(w === 'snow' && WPN.cd > 0.2);
  VM.kick *= Math.exp(-dt * 10);
  const moving = !!(keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD) || Math.hypot(joy.x, joy.y) > 0.1;
  VM.bob += dt * (moving ? 9 : 2);
  const a = moving ? 0.012 : 0.004;
  VM.g.position.set(0.2 * clamp(camera.aspect / 1.6, 0.35, 1) + Math.cos(VM.bob * 0.5) * a, -0.19 + Math.abs(Math.sin(VM.bob * 0.5)) * a, -0.42 + VM.kick);
  VM.g.rotation.set(VM.kick * 2, 0.04, 0); VM.g.scale.setScalar(0.5);
  if (w === 'ice' && WPN.held) VM.parts.ice.children[1].rotation.z += dt * 12;
}
function wpnSwitch(d = 1) {
  if (DRIVE.car || MV.cur) return;
  WPN.i = (WPN.i + d + WPN.list.length) % WPN.list.length;
  WPN.held = false;
  toast(t('wpn.switch', { w: wpnName() }), 1.2);
  tone(600 + WPN.i * 140, 0.08, 0.05, 'square');
  wpnHud();
}
function wpnPress() {
  if (MV.cur) { mvFire(); return; }
  if (DRIVE.car) { if (DRIVE.car.spec.kind === 'tank') tankFire(); return; }
  if (LOC.inSec) { toast(t('physics.snezhki_tolko_na')); return; }
  const w = WPN.list[WPN.i];
  if (w === 'snow') { throwSnowball(); WPN.cd = 0.35; VM.kick = 0.12; }
  else if (w === 'rocket') { if (WPN.cd <= 0) { WPN.cd = 0.7; const d = new THREE.Vector3(); camera.getWorldDirection(d); rocketFire(camera.position.clone().addScaledVector(d, 0.8), d, 42, 1); VM.kick = 0.2; } }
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
  let n = monHit(x, y, z, r, dmg) + bigHit(x, y, z, r, dmg) + mvHit(x, y, z, r, dmg) + alHit(x, y, z, r, dmg);
  if (BOSS.on && BOSS.at && Math.hypot(x - BOSS.at.x, z - BOSS.at.z) < 0.2 * BOSS_H + r) { bossHurt(Math.min(0.12, dmg * 0.025), x, y, z, 'boss.hit'); n++; }
  return n;
}
const _wd = new THREE.Vector3();
function wpnTick(dt) {
  WPN.cd -= dt;
  wpnHud(); vmTick(dt);
  if (!WPN.hint && !DRIVE.car && !LOC.inSec && !MAD.mode) {
    WPN.hint = true;
    let seen = false; try { seen = !!localStorage.getItem('brezh.wpnHint'); localStorage.setItem('brezh.wpnHint', '1'); } catch (e) { /* ignore */ }
    if (!seen) toast(t(isTouch ? 'wpn.hint_touch' : 'wpn.hint'), 6);
  }
  const w = WPN.list[WPN.i], on = WPN.held && !DRIVE.car && !MV.cur && !LOC.inSec && !paused;
  if (on && w === 'gun') { WPN.gunT -= dt; if (WPN.gunT <= 0) { WPN.gunT = 0.11; gunShot(); VM.kick = 0.05; } }
  // the frost ray: a cold line of sparks, freezes whatever it touches
  loopSound('ice', on && w === 'ice', { f: 2400, q: 3, gain: 0.03 });
  if (on && w === 'ice') {
    camera.getWorldDirection(_wd);
    const o = camera.position, len = 26;
    for (let i = 0; i < 10; i++) { const s = 1 + Math.random() * len; emit(PART.add, o.x + _wd.x * s + R_(0.15), o.y - 0.25 + _wd.y * s + R_(0.15), o.z + _wd.z * s + R_(0.15), R_(0.5), R_(0.5), R_(0.5), 0.35, 0.16, 0.55, 0.85, 1, 0, 1); }
    monFreezeRay(o.x, o.y, o.z, _wd.x, _wd.y, _wd.z, len, dt);
    bigFreezeRay(o.x, o.y, o.z, _wd.x, _wd.y, _wd.z, len, dt);
    mvFreezeRay(o.x, o.y, o.z, _wd.x, _wd.y, _wd.z, len, dt);
    alFreezeRay(o.x, o.y, o.z, _wd.x, _wd.y, _wd.z, len);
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
      else if (MAD.mode === 'moon' && mvRocketHit(R.p)) boom = true;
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
