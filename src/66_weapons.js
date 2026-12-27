// ===== weapons on foot: Q switches, the left button or F fires, the right one or R is the other shot; all of them are toys: snow, fireworks, frost =====
// rockets and the tank shell are plain moving points checked against the ground, walls, monsters and bosses
const WPN = { i: 0, list: ['snow', 'gun', 'rocket', 'ice'], cd: 0, held: false, rockets: [], gunT: 0, altT: 0, charge: 0, el: null, sw: null };
// the sword from the castle chest is the fifth weapon and stays for good
function swordGive() {
  if (WPN.list.includes('sword')) return;
  WPN.list.push('sword'); try { localStorage.setItem('brezh.sword', '1'); } catch (e) { /* private mode */ }
}
try { if (localStorage.getItem('brezh.sword')) WPN.list.push('sword'); } catch (e) { /* none yet */ }
function wpnName() { return t(`wpn.${WPN.list[WPN.i]}`); }
// the weapon bar: four slots at the bottom, the one in hand lit; a tap (or keys 1-4) takes another
function wpnHud() {
  if (WPN.el && WPN.el.children.length !== WPN.list.length) { WPN.el.remove(); WPN.el = null; }
  if (!WPN.el) {
    const el = WPN.el = document.createElement('div');
    // phones: a column on the right edge, clear of the joystick and the buttons
    el.style.cssText = isTouch ? 'position:fixed;right:8px;top:35%;transform:translateY(-50%);z-index:5;display:flex;flex-direction:column;align-items:flex-end;gap:5px;font:700 10px system-ui,sans-serif'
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
  const show = !DRIVE.car && !MV.cur && !GNT.ride && !pirBusy() && !wpnOff() && !LOC.inSec && MAD.mode !== 'fall' && !RK.fly;
  WPN.el.style.display = show ? 'flex' : 'none'; $('altBtn').style.display = isTouch && (show || FB.me) ? 'block' : 'none';
  if (WPN.shown !== WPN.i) {
    WPN.shown = WPN.i;
    [...WPN.el.children].forEach((b, i) => { const on = i === WPN.i; b.style.borderColor = on ? '#ffd060' : 'rgba(200,220,255,.35)'; b.style.background = on ? 'rgba(120,80,10,.7)' : 'rgba(15,22,40,.55)'; b.style.transform = on ? 'scale(1.12)' : ''; });
  }
  if (!DRIVE.car && !MV.cur && !GNT.ride && !pirBusy() && !wpnOff() && $('ballBtn').textContent !== wpnName()) $('ballBtn').textContent = wpnName();
}
// what is in hand, drawn over everything in the lower right corner
const VM = { g: null, parts: {}, kick: 0, bob: 0 };
function vmBuild() {
  scene.add(camera);
  const g = VM.g = new THREE.Group(); camera.add(g);
  // drawn last and squeezed towards the eye in depth (handClip), so it is solid and never sinks into a wall
  const mk = (o) => std(Object.assign({ roughness: 0.6, transparent: true, envMapIntensity: 1.6 }, o));
  const knit = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4, y + 6); c.lineTo(x + 8, y); c.stroke(); } }, [3, 3]);
  const wool = mk({ map: knit, color: 0xb02c2c, roughness: 1, emissive: 0x240606 }), cuff = mk({ map: knit, color: 0xe8dcc8, roughness: 1, emissive: 0x1c1a16 }), coat = mk({ color: 0x2c3c58, roughness: 0.95, emissive: 0x080c14 });
  const snow = mk({ color: 0xf4f8ff, roughness: 0.9, emissive: 0x20262e }), metal = mk({ color: 0x9aa2ac, metalness: 0.85, roughness: 0.32 }), dark = mk({ color: 0x24262c, metalness: 0.4, roughness: 0.5 });
  const green = mk({ color: 0x3a6a3a, metalness: 0.3, roughness: 0.5, emissive: 0x040a04 }), red = mk({ color: 0xd02a2a, emissive: 0x300808, roughness: 0.4 }), gold = mk({ color: 0xffc850, metalness: 0.6, roughness: 0.3, emissive: 0x302004 }), ice = mk({ color: 0x9ae8ff, emissive: 0x3ab8ff, emissiveIntensity: 1.8, roughness: 0.1 }), blue = mk({ color: 0x3a5cb0, metalness: 0.5, roughness: 0.35 });
  const part = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.renderOrder = 20; m.frustumCulled = false; parent.add(m); return m; };
  // a mitten on a sleeve; grip: the fist is closed around a handle
  const hand = (parent, x, y, z, grip) => {
    const h = new THREE.Group(); h.position.set(x, y, z); parent.add(h);
    const palm = part(new THREE.SphereGeometry(0.075, 18, 14), wool, 0, 0, 0, h); palm.scale.set(grip ? 0.82 : 1, grip ? 0.95 : 0.62, 1.12);
    if (grip) { const f = part(new THREE.SphereGeometry(0.05, 14, 10), wool, -0.03, 0.045, -0.03, h); f.scale.set(1.1, 0.7, 1.2); }
    const th = part(new THREE.CapsuleGeometry(0.024, 0.05, 6, 10), wool, -0.068, grip ? 0.05 : 0.03, -0.02, h); th.rotation.set(-0.7, 0, 0.5);
    const c = part(new THREE.CylinderGeometry(0.06, 0.064, 0.07, 16), cuff, 0.012, -0.035, 0.1, h); c.rotation.x = -1.15;
    const s = part(new THREE.CylinderGeometry(0.068, 0.11, 0.5, 16), coat, 0.05, -0.15, 0.35, h); s.rotation.set(-1.15, 0, 0.12);
    return h;
  };
  const P = VM.parts;
  P.snow = new THREE.Group(); P.snow.position.z = -0.15; hand(P.snow, 0, -0.05, 0, false);
  { const g0 = new THREE.SphereGeometry(0.066, 26, 18), q = g0.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1 + 0.05 * Math.sin(q.getX(i) * 90) * Math.cos(q.getY(i) * 70 + q.getZ(i) * 80); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } g0.computeVertexNormals(); part(g0, snow, 0, 0.045, -0.015, P.snow); }
  P.gun = new THREE.Group(); part(new THREE.CylinderGeometry(0.032, 0.036, 0.42, 16).rotateX(Math.PI / 2), metal, 0, 0, -0.16, P.gun); part(new THREE.TorusGeometry(0.036, 0.009, 8, 18), red, 0, 0, -0.36, P.gun); part(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 16).rotateX(Math.PI / 2), dark, 0, 0, 0.03, P.gun); part(new THREE.CylinderGeometry(0.075, 0.03, 0.09, 16, 1, true), dark, 0, 0.085, 0.02, P.gun); part(new THREE.SphereGeometry(0.068, 16, 10), snow, 0, 0.12, 0.02, P.gun); hand(P.gun, 0.01, -0.09, 0.09, true);
  P.rocket = new THREE.Group(); part(new THREE.CylinderGeometry(0.062, 0.062, 0.58, 20, 1, true).rotateX(Math.PI / 2), green, 0, 0, -0.1, P.rocket); for (const z of [-0.38, -0.16, 0.18]) part(new THREE.TorusGeometry(0.064, 0.008, 8, 22), gold, 0, 0, z, P.rocket); part(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 18).rotateX(Math.PI / 2), gold, 0, 0, -0.4, P.rocket); part(new THREE.ConeGeometry(0.052, 0.13, 18).rotateX(-Math.PI / 2), red, 0, 0, -0.51, P.rocket); part(new THREE.BoxGeometry(0.012, 0.05, 0.02), dark, 0, 0.08, -0.3, P.rocket); hand(P.rocket, 0.01, -0.1, 0.08, true);
  P.ice = new THREE.Group(); part(new THREE.CylinderGeometry(0.036, 0.052, 0.36, 16).rotateX(Math.PI / 2), blue, 0, 0, -0.08, P.ice); VM.crystal = part(new THREE.OctahedronGeometry(0.07), ice, 0, 0, -0.34, P.ice); for (const z of [-0.2, -0.1, 0]) part(new THREE.TorusGeometry(0.052, 0.008, 8, 18), ice, 0, 0, z, P.ice); for (let i = 0; i < 3; i++) { const c = part(new THREE.CylinderGeometry(0.006, 0.01, 0.16, 6).rotateX(Math.PI / 2), metal, Math.cos(i * 2.1 + 0.5) * 0.06, Math.sin(i * 2.1 + 0.5) * 0.06, -0.31, P.ice); c.rotation.z = 0; } hand(P.ice, 0.01, -0.09, 0.08, true);
  // the sword: a flat blade with a fuller, a gold guard, and the arc it draws in the air
  P.sword = new THREE.Group(); { const S = VM.blade = new THREE.Group(); P.sword.add(S); { const arm = hand(P.sword, 0, 0, 0, true).children.at(-1); arm.scale.y = 2; arm.position.add(new THREE.Vector3(0.02, -0.1, 0.23)); }
    const steel = VM.steel = mk({ color: 0xc8dcf0, metalness: 0.9, roughness: 0.16, emissive: 0x2a6aa8, emissiveIntensity: 0.6 });
    const sh = new THREE.Shape(); sh.moveTo(-0.034, 0); sh.lineTo(-0.028, 0.6); sh.lineTo(0, 0.72); sh.lineTo(0.028, 0.6); sh.lineTo(0.034, 0); sh.closePath();
    part(new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelSegments: 1 }), steel, 0, 0.1, -0.003, S);
    VM.fuller = part(new THREE.BoxGeometry(0.01, 0.5, 0.024), ice, 0, 0.36, 0, S);
    part(new THREE.CapsuleGeometry(0.016, 0.2, 6, 10).rotateZ(Math.PI / 2), gold, 0, 0.09, 0, S); for (const s of [-1, 1]) part(new THREE.SphereGeometry(0.024, 12, 10), gold, s * 0.12, 0.09, 0, S);
    part(new THREE.CylinderGeometry(0.017, 0.017, 0.18, 12), dark, 0, 0, 0, S); part(new THREE.SphereGeometry(0.028, 14, 10), gold, 0, -0.1, 0, S); part(new THREE.OctahedronGeometry(0.022), red, 0, 0.09, 0.02, S);
    VM.arcM = new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    VM.arc = part(new THREE.RingGeometry(0.42, 0.86, 30, 1, 0.35, 2.4), VM.arcM, -0.2, -0.12, -0.25, g); VM.arc.visible = false;
  }
  for (const k in P) { P[k].visible = false; g.add(P[k]); }
  g.traverse(o => { if (o.material) o.material.setupModelViewProjection = handClip; });
}
function vmTick(dt) {
  if (!VM.g) vmBuild();
  const show = !DRIVE.car && !MV.cur && !GNT.ride && !pirBusy() && !wpnOff() && !LOC.inSec && MAD.mode !== 'fall' && !RK.fly && !paused;
  VM.g.visible = show;
  if (!show) return;
  const w = WPN.list[WPN.i];
  for (const k in VM.parts) VM.parts[k].visible = k === w && !(w === 'snow' && WPN.cd > 0.2);
  VM.parts.snow.scale.setScalar(1 + 1.1 * clamp(WPN.charge / 1.1, 0, 1));
  VM.kick *= Math.exp(-dt * 10);
  const moving = !!(keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD) || Math.hypot(joy.x, joy.y) > 0.1;
  VM.bob += dt * (moving ? 9 : 2);
  const a = moving ? 0.012 : 0.004;
  VM.g.position.set(0.2 * clamp(camera.aspect / 1.6, 0.35, 1) + Math.cos(VM.bob * 0.5) * a, -0.19 + Math.abs(Math.sin(VM.bob * 0.5)) * a, -0.42 + VM.kick);
  VM.g.rotation.set(VM.kick * 2, 0.04, 0); VM.g.scale.setScalar(0.5);
  if (w === 'ice' && WPN.held) VM.crystal.rotation.z += dt * 12;
  const K = WPN.sw, S = VM.parts.sword; VM.arc.visible = !!K && w === 'sword';
  if (w !== 'sword') return;
  const zap = WPN.zap, fire = DRG.wins > 0 && !zap; VM.steel.emissive.setHex(zap ? 0x3a90ff : fire ? 0xff6a10 : 0x2a6aa8); VM.steel.emissiveIntensity = zap ? 0.9 + Math.random() * 0.5 : 0.6; VM.arcM.color.setHex(zap ? 0x70b8ff : fire ? 0xffa040 : 0x9ad8ff);
  if (K && K.spin) { VM.blade.rotation.set(-0.9, 0, 0.3); S.rotation.set(-0.45, 0.25, 0.55); S.position.set(-0.22, -0.1, -0.12); VM.arc.visible = false; return; }
  if (!K) { VM.blade.rotation.set(0, 0, 0); S.rotation.set(-0.35, 0.25, 0.2); S.position.set(0, 0, 0); return; }
  // drawn back, a fast cut across, and home again
  const u = K.t / SWORD_T, q = u < 0.2 ? -u / 0.2 * 0.35 : u < 0.55 ? -0.35 + 1.35 * (1 - (1 - (u - 0.2) / 0.35) ** 2) : 1 - (u - 0.55) / 0.45, d = K.dir;
  VM.blade.rotation.x = -0.5 * Math.max(0, q); S.rotation.set(-0.35 - 0.1 * Math.max(0, q), 0.25, 0.2 + 0.6 * q); VM.blade.rotation.z = (d > 0 ? 0.85 : 0.5) * q; S.position.set(-0.3 * Math.max(0, q), (d > 0 ? 0.04 : -0.1) * q, -0.16 * Math.max(0, q));
  VM.arc.rotation.set(d > 0 ? -0.5 : 0.5, 0.2, d > 0 ? 0.15 : -0.25); VM.arcM.opacity = u > 0.2 ? 0.28 * Math.max(0, 1 - (u - 0.2) / 0.6) : 0;
}
function wpnSwitch(d = 1) {
  if (DRIVE.car || MV.cur || GNT.ride || pirBusy() || wpnOff()) return;
  WPN.i = (WPN.i + d + WPN.list.length) % WPN.list.length;
  WPN.held = false;
  toast(t('wpn.switch', { w: wpnName() }), 1.2);
  tone(600 + WPN.i * 140, 0.08, 0.05, 'square');
  wpnHud();
}
// where the shot leaves the weapon in the hand and where it goes: to whatever the cross points at
const MUZZLE = { snow: [0, 0.045, -0.17], gun: [0, 0, -0.4], rocket: [0, 0, -0.6], ice: [0, 0, -0.42] };
const _muz = new THREE.Vector3(), _ma = new THREE.Vector3();
function wpnMuzzle(reach = 60) {
  const o = camera.position, d = camera.getWorldDirection(new THREE.Vector3()), p = new THREE.Vector3(), m = MUZZLE[WPN.list[WPN.i]];
  if (VM.g && m) { camera.updateMatrixWorld(true); VM.g.localToWorld(p.set(...m)); if (segHit(o.x, o.y, o.z, p.x, p.y, p.z, 0.03, true)) p.copy(o).addScaledVector(d, 0.1); }
  else p.copy(o).addScaledVector(d, 0.2);
  _ma.copy(o).addScaledVector(d, reach); const h = segHit(o.x, o.y, o.z, _ma.x, _ma.y, _ma.z, 0); let l = h ? Math.max(2.5, h.t * reach) : reach;
  for (const M of MON.list) { const [x, y, z] = monCenter(M); _muz.set(x - o.x, y - o.y, z - o.z); const s = _muz.dot(d); if (s > 1 && s < l && _muz.lengthSq() - s * s < (M.T.r + 0.3) ** 2) l = s; }
  return { p, d: _ma.copy(o).addScaledVector(d, l).sub(p).normalize().clone(), l };
}
// the other shot: a big snowball that grows while held, a snow shotgun, three rockets, a ring of frost, a full turn of the sword
function wpnAlt() {
  if (fbPress('pass')) return;
  if (GNT.ride) { giantStamp(); return; } if (PIR.ride) { pirBroadside(); return; } if (DIN.ride) { dinRam(); return; } if (PIR.climb || wpnOff()) return;
  if (MV.cur) { mvHop(); return; }
  if (DRIVE.car) { DRIVE.nitroHeld = true; return; }
  if (paused || LOC.inSec) { if (LOC.inSec) toast(t('physics.snezhki_tolko_na')); return; }
  const w = WPN.list[WPN.i];
  if (w === 'snow') { if (WPN.cd <= 0) WPN.charge = 0.01; return; }
  if (WPN.altT > 0) return;
  if (w === 'gun') { WPN.altT = 0.75; VM.kick = 0.22; for (let i = 0; i < 9; i++) gunShot(0.17, i > 0); const M = wpnMuzzle(); burst(M.p.x + M.d.x * 0.8, M.p.y + M.d.y * 0.8, M.p.z + M.d.z * 0.8, 10, 'snow', 0.4); noiseBurst(0.3, 500, 1, 0.35, 'bandpass', 160); }
  else if (w === 'rocket') { WPN.altT = 1.8; WPN.cd = 0.7; for (const a of [-0.09, 0, 0.09]) wpnRocket(a); VM.kick = 0.3; }
  else if (w === 'ice') {
    WPN.altT = 2.6; VM.kick = 0.16; const o = camera.position;
    for (let i = 0; i < 24; i++) for (const y of [-0.25, 0.1]) { const a = i / 24 * 6.2832, k = Math.hypot(1, y), x = Math.cos(a) / k, z = Math.sin(a) / k, h = segHit(o.x, o.y, o.z, o.x + x * 11, o.y + y / k * 11, o.z + z * 11, 0, true), l = h ? h.t * 11 : 11; monFreezeRay(o.x, o.y, o.z, x, y / k, z, l, 0.25); bigFreezeRay(o.x, o.y, o.z, x, y / k, z, l, 0.1); mvFreezeRay(o.x, o.y, o.z, x, y / k, z, l, 0.1); alFreezeRay(o.x, o.y, o.z, x, y / k, z, l); }
    for (let i = 0; i < 160; i++) { const a = Math.random() * 6.28, s = 13 + Math.random() * 5; emit(PART.add, PL.x + Math.cos(a), PL.y + 0.3 + Math.random() * 0.9, PL.z + Math.sin(a), Math.cos(a) * s, R_(0.8), Math.sin(a) * s, 0.7, 0.2, 0.5, 0.85, 1, 0, 1.2); }
    noiseBurst(0.8, 2600, 1.5, 0.3, 'bandpass', 500); tone(1400, 0.5, 0.08, 'sine'); tone(2100, 0.6, 0.05, 'sine', 0.06);
  } else if (w === 'sword' && !WPN.sw) { WPN.altT = 1.3; swordSwing(); WPN.sw.spin = true; }
}
function wpnAltUp() {
  DRIVE.nitroHeld = false; const c = WPN.charge; if (!c) return; WPN.charge = 0;
  if (DRIVE.car || MV.cur || GNT.ride || pirBusy() || wpnOff() || LOC.inSec || paused) return;
  throwSnowball(clamp(c / 1.1, 0, 1)); WPN.cd = 0.45; VM.kick = 0.2;
}
// side: radians off the aim, for the volley
function wpnRocket(side = 0) {
  const M = wpnMuzzle(), look = camera.getWorldDirection(_muz).y, d = M.d; if (side) d.applyAxisAngle(_ma.set(0, 1, 0), side);
  const R = rocketFire(M.p, d, 42, 1); R.from.copy(camera.position);
  if (look > 0.4 && !MAD.mode && !BIG.b && !BOSS.on) R.fuse = 1.45 + Math.abs(side) * 2;
  EV.rk.push(R);
  for (let i = 0; i < 8; i++) emit(PART.add, M.p.x, M.p.y, M.p.z, d.x * 3 + R_(1.2), d.y * 3 + R_(1.2), d.z * 3 + R_(1.2), 0.2, 0.05, 1, 0.6, 0.2, 0, 2);
}
function wpnPress() {
  if (PAX.on) { paxHorn(); return; }
  if (fbPress('shot')) return;
  if (GNT.ride) { giantStamp(); return; } if (PIR.ride) { pirBroadside(); return; } if (DIN.ride) { dinRam(); return; } if (PIR.climb || wpnOff()) return;
  if (MV.cur) { mvFire(); return; }
  if (DRIVE.car) { if (DRIVE.car.spec.kind === 'tank') tankFire(); return; }
  if (LOC.inSec) { toast(t('physics.snezhki_tolko_na')); return; }
  const w = WPN.list[WPN.i];
  if (w === 'snow') { if (WPN.charge) return; throwSnowball(); WPN.cd = 0.35; VM.kick = 0.12; }
  else if (w === 'rocket') { if (WPN.cd <= 0) { WPN.cd = 0.7; wpnRocket(); VM.kick = 0.2; } }
  else { WPN.held = true; if (w === 'sword') swordSwing(); }
}
// a cut takes SWORD_T seconds; it lands in the middle of the move on everything in front within reach
const SWORD_T = 0.42, _sd = new THREE.Vector3();
function swordSwing() {
  if (WPN.sw) return;
  WPN.sw = { t: 0, dir: (WPN.swDir = -(WPN.swDir || -1)), hit: false };
  noiseBurst(0.22, 900, 1.2, 0.2, 'bandpass', 2600);
}
function swordTick(dt, on) {
  const K = WPN.sw;
  if (!K) { if (on) swordSwing(); return; }
  K.t += dt;
  camera.getWorldDirection(_sd); const o = camera.position;
  if (K.spin) {
    // all around: sparks draw the circle, everything within reach is cut once
    const u = clamp(K.t / SWORD_T, 0, 1), yaw = Math.atan2(_sd.x, _sd.z); for (let i = 0; i < 9; i++) { const a = yaw + u * 6.2832 + Math.random() * 0.7, r = 1.5 + Math.random() * 0.9; emit(PART.add, o.x + Math.sin(a) * r, o.y - 0.5, o.z + Math.cos(a) * r, Math.cos(a) * 2, R_(0.3), -Math.sin(a) * 2, 0.3, 0.12, DRG.wins ? 1 : 0.5, 0.75, DRG.wins ? 0.3 : 1, 0, 1); }
    for (let i = 0; i < 6; i++) { _sd.set(Math.sin(yaw + i * 1.047), 0, Math.cos(yaw + i * 1.047)); if (K.t < SWORD_T * 0.8) { drgParry(o, _sd); queenParry(o, _sd); pirParry(o, _sd); } }
    if (!K.hit && K.t > SWORD_T * 0.35) { K.hit = true; for (let i = 0; i < 6; i++) { _sd.set(Math.sin(yaw + i * 1.047), 0, Math.cos(yaw + i * 1.047)); if (drgSword(o, _sd)) break; } weaponHit(o.x, o.y - 0.5, o.z, 2.8, DRG.wins ? 5 : 3.4); VM.kick = 0.06; }
    if (K.hit && !K.zap && WPN.zap) { K.zap = true; zapStorm(o); }
    if (K.t >= SWORD_T) WPN.sw = null; return;
  }
  if (K.t > SWORD_T * 0.2 && K.t < SWORD_T * 0.8) { drgParry(o, _sd); queenParry(o, _sd); pirParry(o, _sd); }
  if (!K.hit && K.t > SWORD_T * 0.35) {
    K.hit = true; if (WPN.zap) zapSwing(o, _sd.clone()); camera.getWorldDirection(_sd);
    if (!drgSword(o, _sd)) { const h = segHit(o.x, o.y, o.z, o.x + _sd.x * 1.7, o.y + _sd.y * 1.7, o.z + _sd.z * 1.7, 0, true), l = h ? h.t * 1.7 : 1.7; if (weaponHit(o.x + _sd.x * l, o.y - 0.3 + _sd.y * l, o.z + _sd.z * l, 1.3, DRG.wins ? 4 : 2.6)) VM.kick = 0.06; else if (h) { burst(h.x, h.y, h.z, 10, 'spark', 0.5); tone(1900, 0.12, 0.05, 'triangle'); } }
  }
  if (K.t >= SWORD_T) WPN.sw = null;
}
function wpnRelease() { WPN.held = false; fbUp(); }
// one small fast snowball of the snow gun
function gunShot(spread = 0.04, quiet) {
  const { p, d } = wpnMuzzle();
  d.x += R_(spread); d.y += R_(spread); d.z += R_(spread); d.normalize();
  const P = spawnProp({ id: 'ball' + Math.random(), type: 'snow', r: 0.07, x: p.x, y: p.y, z: p.z, awake: true, thrown: true, life: 2.5, dmg: 0.5 });
  if (!P) return;
  P.b.velocity.set(d.x * 30, d.y * 30 + 1.2, d.z * 30);
  if (quiet) return;
  for (let i = 0; i < 3; i++) emit(PART.soft, p.x, p.y, p.z, d.x * 2 + R_(0.5), d.y * 2 + R_(0.5), d.z * 2 + R_(0.5), 0.25, 0.03, 0.93, 0.96, 1, 0, 2, 0.15);
  noiseBurst(0.06, 1800, 1, 0.06, 'bandpass', 900);
}
let _rkRes = null;
function rocketFire(p, d, speed, k) {
  if (!_rkRes) {
    const bodyM = std({ color: 0xd02a2a, roughness: 0.5, emissive: 0x401010 }); bendMat(bodyM);
    _rkRes = { geo: new THREE.ConeGeometry(0.09 * 1.6, 0.5, 8).rotateX(Math.PI / 2), bodyM };
  }
  const m = new THREE.Mesh(_rkRes.geo, _rkRes.bodyM); m.scale.setScalar(k); m.position.copy(p); m.lookAt(p.clone().add(d)); scene.add(m);
  const R = { m, p: p.clone(), from: p.clone(), v: d.clone().multiplyScalar(speed), t: 0, k, hue: Math.random(), fuse: 3 };
  WPN.rockets.push(R);
  noiseBurst(0.35, 900, 1, 0.12 * k, 'bandpass', 300);
  return R;
}
function rocketBoom(R) {
  const { x, y, z } = R.p, k = R.k;
  scene.remove(R.m);
  // up in the open sky it is a firework, against something solid it is a bang with sparks
  if (R.sky) { fwBurst(x, y, z, fwPick(), R.hue); if (R.ghost) return; weaponHit(x, y, z, 9, 4.5 * k); questEvent('firework', { x, y, z }); return; }
  explode(x, Math.max(0, y - 0.5), z, 0.55 * k, !!R.ghost);
  const c = new THREE.Color().setHSL(R.hue, 0.9, 0.6);
  PART.fl = MAD.mode === 'moon' ? 0.02 : groundAt(x, z, y + 0.3) + 0.02;
  for (let i = 0; i < 70 * k; i++) {
    const a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = (6 + Math.random() * 6) * k, q = Math.sqrt(1 - u * u);
    emit(PART.add, x, y, z, Math.cos(a) * q * s, u * s + 2, Math.sin(a) * q * s, 0.8 + Math.random() * 0.6, 0.12 * k, c.r, c.g, c.b, 3, 1.2, 0);
  }
  PART.fl = 0.02;
  if (R.ghost) return;
  const L = R.hitC && R.hitC.lamp;
  if (L && !L.dead) { L.dead = true; L.p.dead = true; L.col.on = () => false; L.v = [R.v.x * 0.2, R.v.z * 0.2]; L.mine = false; BREAKQ.push(L); }
  weaponHit(x, y, z, 5 * k, 4.5 * k);
}
// damage to everything that can be hurt around a point (monsters, the big bosses, the creature)
function weaponHit(x, y, z, r, dmg) {
  let n = monHit(x, y, z, r, dmg) + bigHit(x, y, z, r, dmg) + mvHit(x, y, z, r, dmg) + alHit(x, y, z, r, dmg) + queenHit(x, y, z, r, dmg) + giantHit(x, y, z, r, dmg) + pirHit(x, y, z, r, dmg) + metHit(x, y, z, r, dmg) + lunHit(x, y, z, r, dmg) + dinHit(x, y, z, r, dmg) + seaHit(x, y, z, r, dmg);
  if (BOSS.on && BOSS.at && Math.hypot(x - BOSS.at.x, z - BOSS.at.z) < 0.2 * BOSS_H + r) { bossHurt(Math.min(0.12, dmg * 0.025), x, y, z, 'boss.hit'); n++; }
  return n;
}
const _wd = new THREE.Vector3();
function wpnTick(dt) {
  WPN.cd -= dt; WPN.altT -= dt;
  if (WPN.charge) { WPN.charge += dt; if (WPN.list[WPN.i] !== 'snow' || DRIVE.car || LOC.inSec) WPN.charge = 0; else if (WPN.charge < 1.1 && Math.random() < 0.4) { const M = wpnMuzzle(); emit(PART.soft, M.p.x + R_(0.12), M.p.y + R_(0.12), M.p.z + R_(0.12), 0, 0, 0, 0.3, 0.02, 0.93, 0.96, 1, 0, 1); } }
  wpnHud(); vmTick(dt);
  if (!WPN.hint && !DRIVE.car && !LOC.inSec && !MAD.mode) {
    WPN.hint = true;
    let seen = false; try { seen = !!localStorage.getItem('brezh.wpnHint2'); localStorage.setItem('brezh.wpnHint2', '1'); } catch (e) { /* ignore */ }
    if (!seen) toast(t(isTouch ? 'wpn.hint_touch' : 'wpn.hint'), 6);
  }
  const w = WPN.list[WPN.i], on = WPN.held && !DRIVE.car && !MV.cur && !GNT.ride && !pirBusy() && !wpnOff() && !LOC.inSec && !paused;
  swordTick(dt, on && w === 'sword');
  if (on && w === 'gun') { WPN.gunT -= dt; if (WPN.gunT <= 0) { WPN.gunT = 0.11; gunShot(); VM.kick = 0.05; } }
  // the frost ray: a cold line of sparks, freezes whatever it touches
  loopSound('ice', on && w === 'ice', { f: 2400, q: 3, gain: 0.03 });
  if (on && w === 'ice') {
    camera.getWorldDirection(_wd);
    const o = camera.position, wall = segHit(o.x, o.y, o.z, o.x + _wd.x * 26, o.y + _wd.y * 26, o.z + _wd.z * 26, 0, true), len = wall ? Math.max(1.5, wall.t * 26) : 26;
    const M = wpnMuzzle(26), far = Math.max(1, _muz.copy(o).addScaledVector(_wd, len).distanceTo(M.p));
    for (let i = 0; i < 11; i++) { const s = 0.05 + Math.random() * far, j = Math.min(0.15, 0.015 + s * 0.03); emit(PART.add, M.p.x + M.d.x * s + R_(j), M.p.y + M.d.y * s + R_(j), M.p.z + M.d.z * s + R_(j), R_(0.5) * Math.min(1, s / 4), R_(0.5) * Math.min(1, s / 4), R_(0.5) * Math.min(1, s / 4), 0.35, 0.03 + Math.min(0.13, s * 0.025), 0.55, 0.85, 1, 0, 1); }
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
      if (s) R.from.copy(R.p);
      R.p.addScaledVector(R.v, dt / steps);
      // the path since the last check, so nothing thin is skipped: walls, roofs, trees, lamps, cars, boxes, the street
      const h = MAD.mode === 'moon' ? null : segHit(R.from.x, R.from.y, R.from.z, R.p.x, R.p.y, R.p.z, 0.06 * R.k);
      if (h) { const l = R.v.length() || 1; R.hitC = h.c; R.p.set(h.x - R.v.x / l * 0.25, Math.max(0.05, h.y - R.v.y / l * 0.25), h.z - R.v.z / l * 0.25); boom = true; }
      else if (R.p.y <= groundAt(R.p.x, R.p.z, R.p.y + 0.5) + 0.05) boom = true;
      else if (MAD.mode === 'moon' && mvRocketHit(R.p)) boom = true;
      else if (monNear(R.p.x, R.p.y, R.p.z, 0.8) || bigNear(R.p.x, R.p.y, R.p.z, 0.8) || drgShield(R.p.x, R.p.y, R.p.z, 0.6) || queenNear(R.p.x, R.p.y, R.p.z, 0.7) || giantNearPoint(R.p.x, R.p.y, R.p.z, 0.7) || pirNear(R.p.x, R.p.y, R.p.z, 0.5) || metNearPoint(R.p.x, R.p.y, R.p.z, 0.5) || lunNearPoint(R.p.x, R.p.y, R.p.z, 0.5) || dinNearPoint(R.p.x, R.p.y, R.p.z, 0.4) || seaNearPoint(R.p.x, R.p.y, R.p.z, 0.4)) boom = true;
      else if (BOSS.on && BOSS.at && R.p.y < BOSS_H && Math.hypot(R.p.x - BOSS.at.x, R.p.z - BOSS.at.z) < 0.2 * BOSS_H * (1 - R.p.y / BOSS_H) + 1) boom = true;
    }
    R.from.copy(R.p);
    R.m.position.copy(R.p); R.m.lookAt(_wd.copy(R.p).add(R.v));
    for (let j = 0; j < 3; j++) emit(PART.add, R.p.x + R_(0.05), R.p.y + R_(0.05), R.p.z + R_(0.05), -R.v.x * 0.05 + R_(0.6), -R.v.y * 0.05 + R_(0.6), -R.v.z * 0.05 + R_(0.6), 0.35, 0.14 * R.k, 1, 0.65, 0.2, 0, 1);
    if (Math.random() < 0.5) emit(PART.soft, R.p.x, R.p.y, R.p.z, R_(0.3), 0.4, R_(0.3), 1.2, 0.25 * R.k, 0.7, 0.7, 0.72, -0.3, 0.8, 1);
    if (boom || R.t > R.fuse) { R.sky = !boom && R.k < 1.5; WPN.rockets.splice(i, 1); rocketBoom(R); }
  }
}
function wpnClear() { for (const R of WPN.rockets) scene.remove(R.m); WPN.rockets.length = 0; WPN.held = false; WPN.charge = 0; }
