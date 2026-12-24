// ===== the sword of lightning: sparks on the blade all the time, a bolt with every cut, a storm with the full turn =====
const ZAP = { pool: [], i: 0, t: 0, friend: 0 }; WPN.zap = false; try { WPN.zap = !!localStorage.getItem('brezh.zap'); } catch (e) { /* none yet */ }
function zapGive() { WPN.zap = true; try { localStorage.setItem('brezh.zap', '1'); } catch (e) { /* private mode */ } swordGive(); WPN.i = WPN.list.indexOf('sword'); wpnHud(); }
const ZN = 12, _za = new THREE.Vector3(), _zb = new THREE.Vector3(), _zc = new THREE.Vector3(), _zs = new THREE.Vector3();
function zapInit() {
  for (let i = 0; i < 22; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ZN * 6), 3).setUsage(THREE.DynamicDrawUsage)); const ix = []; for (let k = 0; k < ZN - 1; k++) { const a = k * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); const m = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); m.color.setRGB(0.9, 1.7, 3.4); bendMat(m); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; scene.add(o); ZAP.pool.push({ o, g, m, t: 0, life: 1, a: new THREE.Vector3(), b: new THREE.Vector3(), w: 0.05, j: 0 }); }
}
// a ragged ribbon turned to the camera; it changes its shape twenty times a second and is thin near the eyes, so nothing blinds the player
function zapShape(B) {
  const p = B.g.attributes.position; _za.copy(B.b).sub(B.a); const l = _za.length() || 1, amp = Math.min(0.55, l * 0.07);
  for (let k = 0; k < ZN; k++) { const u = k / (ZN - 1), e = Math.sin(u * Math.PI); _zb.copy(B.a).addScaledVector(_za, u); _zb.x += R_(amp) * e; _zb.y += R_(amp) * e; _zb.z += R_(amp) * e; _zc.copy(camera.position).sub(_zb); _zs.crossVectors(_za, _zc).normalize().multiplyScalar(Math.min(B.w, _zc.length() * 0.007 + 0.002) * (0.5 + e * 0.5)); p.setXYZ(k * 2, _zb.x + _zs.x, _zb.y + _zs.y, _zb.z + _zs.z); p.setXYZ(k * 2 + 1, _zb.x - _zs.x, _zb.y - _zs.y, _zb.z - _zs.z); }
  p.needsUpdate = true;
}
function zapBolt(ax, ay, az, bx, by, bz, w = 0.05, life = 0.22) { if (!ZAP.pool.length) zapInit(); const B = ZAP.pool[ZAP.i = (ZAP.i + 1) % ZAP.pool.length]; B.a.set(ax, ay, az); B.b.set(bx, by, bz); B.w = w; B.t = B.life = life; B.j = 0.05; B.o.visible = true; B.m.opacity = 1; zapShape(B); }
const zapAny = (x, y, z, r) => monNear(x, y, z, r) || bigNear(x, y, z, r) || drgShield(x, y, z, r) || queenNear(x, y, z, r) || giantNearPoint(x, y, z, r) || pirNear(x, y, z, r) || metNearPoint(x, y, z, r) || lunNearPoint(x, y, z, r) || dinNearPoint(x, y, z, r) || seaNearPoint(x, y, z, r);
// from the blade along d until a wall or the first enemy; returns whether it struck one
function zapFire(o, d, reach, dmg, w = 0.06) {
  const h = segHit(o.x, o.y, o.z, o.x + d.x * reach, o.y + d.y * reach, o.z + d.z * reach, 0, true); let l = h ? h.t * reach : reach, hit = false;
  for (let s = 1.6; s < l; s += 0.6) { const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s; if (zapAny(x, y, z, 0.6)) { l = s; hit = true; break; } }
  const x = o.x + d.x * l, y = o.y + d.y * l, z = o.z + d.z * l; let sx = o.x + d.x * 0.7, sy = o.y - 0.12, sz = o.z + d.z * 0.7; if (VM.blade && VM.g && VM.g.visible) { VM.blade.updateWorldMatrix(true, false); _zb.set(0, 0.8, 0).applyMatrix4(VM.blade.matrixWorld); sx = _zb.x; sy = _zb.y; sz = _zb.z; }
  zapBolt(sx, sy, sz, x, y, z, w, 0.24); zapBolt(sx, sy, sz, x, y, z, w * 0.4, 0.3); if (hit) { _zs.set(x - d.x * 0.9, y - d.y * 0.9, z - d.z * 0.9); if (!drgSword(_zs, _za.copy(d))) weaponHit(x, y, z, 1.3, dmg); }
  if (hit || h) { burst(x, y, z, hit ? 26 : 12, 'spark', 1); for (let i = 0; i < 3; i++) zapBolt(x, y, z, x + R_(1.4), y + R_(1.2), z + R_(1.4), w * 0.4, 0.18); }
  return hit;
}
function zapFlash(k) { BOOM_L.position.copy(camera.position); BOOM_L.position.y += 1; BOOM_L.color.setHex(0x80b8ff); BOOM_L.distance = 26; BOOM_L.intensity = 14 * k; }
function zapSwing(o, d) { zapFire(o, d, 34, 3); zapFlash(1); noiseBurst(0.28, 1800, 1.2, 0.3, 'bandpass', 300); tone(95, 0.25, 0.12, 'sawtooth'); }
// the other attack: bolts all around and one into every enemy close by
function zapStorm(o) {
  const d = new THREE.Vector3(), v = d.clone(); for (const M of [...MON.list]) { const [x, y, z] = monCenter(M); d.set(x - o.x, y - o.y, z - o.z); const l = d.length(); if (l < 18 && l > 0.5 && !(M.kind === 'knight' && MUS.crown)) zapFire(o, v.copy(d).divideScalar(l), l + 1, 3.4); }
  camera.getWorldDirection(d); const yaw = Math.atan2(d.x, d.z); for (let i = 0; i < 6; i++) zapFire(o, v.set(Math.sin(yaw + i * 1.047), i ? 0.04 : d.y, Math.cos(yaw + i * 1.047)).normalize(), 20, 3.4, 0.08); zapFlash(3); PHYS.shake = Math.max(PHYS.shake, 0.6); noiseBurst(1.1, 120, 0.9, 0.5, 'lowpass', 900); tone(60, 0.8, 0.16, 'sawtooth');
}
function zapTick(dt) {
  for (const B of ZAP.pool) if (B.o.visible) { B.t -= dt; if (B.t <= 0) { B.o.visible = false; continue; } B.m.opacity = Math.min(1, B.t / B.life * 1.6); B.j -= dt; if (B.j <= 0) { B.j = 0.05; zapShape(B); } }
  if (!WPN.zap || WPN.list[WPN.i] !== 'sword' || !VM.g || !VM.g.visible || !VM.blade || paused) return;
  ZAP.t -= dt; if (ZAP.t > 0) return; ZAP.t = 0.045; VM.blade.updateWorldMatrix(true, false); const m = VM.blade.matrixWorld, a = Math.random() * 0.45 + 0.12, b = Math.min(0.84, a + 0.2 + Math.random() * 0.3); _zs.set(R_(0.05), a, R_(0.03)).applyMatrix4(m); const x = _zs.x, y = _zs.y, z = _zs.z; _zs.set(R_(0.07), b, R_(0.03)).applyMatrix4(m); zapBolt(x, y, z, _zs.x, _zs.y, _zs.z, 0.004, 0.09);
  emit(PART.add, _zs.x, _zs.y, _zs.z, R_(0.5), R_(0.5) + 0.2, R_(0.5), 0.22, 0.014, 0.5, 0.8, 1, 1.5, 1);
}
// a friend with the same sword: sparks on it and bolts when he cuts
function zapFriend(P, dt) {
  if (!P.zap || P.w !== 'sword' || !P.wo || P.pos.distanceTo(camera.position) > 60) { P.zsw = 0; return; }
  P.zt = (P.zt || 0) - dt; if (P.zt <= 0) { P.zt = 0.09; P.wo.updateWorldMatrix(true, false); _zs.set(0, -0.25, 0).applyMatrix4(P.wo.matrixWorld); const x = _zs.x, y = _zs.y, z = _zs.z; _zs.set(0, -1.05, 0).applyMatrix4(P.wo.matrixWorld); zapBolt(x, y, z, _zs.x, _zs.y, _zs.z, 0.018, 0.12); }
  if (P.sw && !P.zsw) { ZAP.friend++; const y = P.pos.y + 1.4, q = Math.cos(P.pitch), n = P.sw === 2 ? 6 : 1; for (let i = 0; i < n; i++) { const a = P.yaw + i * 1.047; zapBolt(P.pos.x, y, P.pos.z, P.pos.x - Math.sin(a) * q * 16, y + Math.sin(P.pitch) * 16, P.pos.z - Math.cos(a) * q * 16, 0.06, 0.25); } } P.zsw = P.sw;
}
