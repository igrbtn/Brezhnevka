// ===== passengers: up to three friends ride in a friend's car, sleigh, tank or on his dinosaur =====
// The driver's copy moves the vehicle as before; a passenger only says "I sit with player N on seat S" (ride tag 'q').
// When the driver gets out or leaves the game, the first passenger takes the wheel, so nobody falls out of the sky.
const PAX = { on: 0, k: 0, id: null, seat: 0, cam: new THREE.Vector3(), lost: 0, who: 0, a: 0 };
PARKS.push({ busy: () => !!PAX.on, fight: () => false });
// seats in the frame of the car (x forward, z to the right); a cabin has dark glass, so friends look out of the roof
const PAX_SEATS = {
  car: [null, [0.15, 0.32, 0.36], [-0.65, 0.32, -0.36], [-0.65, 0.32, 0.36]], fly: [null, [0.2, 0.36, 0.34], [-0.7, 0.36, -0.34], [-0.7, 0.36, 0.34]],
  truck: [null, [0.15, 1.12, 0.4], [-0.65, 1.12, -0.4], [-0.65, 1.12, 0.4]], tank: [null, [-0.35, 0.98, 0.42], [-1.5, 0.55, -0.5], [-1.5, 0.55, 0.5]],
  sleigh: [[-0.4, 0.36, -0.32], [-0.4, 0.36, 0.32], [-1.45, 0.75, -0.32], [-1.45, 0.75, 0.32]]
};
const paxDino = (P) => P.ride && (P.ride[0] === 'x' ? DIN.rex : P.ride[0] === 't' ? DIN.trike : null) || null;
const paxOf = (P) => P.car ? CARS.get(P.car) || null : paxDino(P);
const paxMates = (id) => [...NET.players.values()].filter(P => P.ride && P.ride[0] === 'q' && P.ride[1] === id);
function paxFree(id) { const L = paxMates(id).map(P => P.ride[2]); return [1, 2, 3].find(s => !L.includes(s)) || 0; }
function paxCan(P) { return !!P && evOn() && evWith(P) && !P.sec && !!paxOf(P) && !PAX.on && !DRIVE.car && !LOC.inSec && !MV.cur && !GNT.ride && !pirBusy() && !SEA.wet && !WEIRD.ride && !parkBusy() && !FB.me; }
function paxSit(P) {
  if (!paxCan(P)) return false; const s = paxFree(P.id); if (!s) { toast(t('pass.full'), 2); return false; }
  Object.assign(PAX, { on: P.id, k: P.car ? 'c' : P.ride[0], id: P.car || null, seat: s, lost: 0, px: undefined }); PAX.cam.copy(camera.position); PL.yaw = 0; PL.pitch = -0.12; WPN.held = false; WPN.charge = 0; hover = null;
  $('useBtn').textContent = t('cars.vyyti'); $('ballBtn').textContent = t('pass.horn'); evAct('sat', P.id); sfx('door'); setTimeout(() => sfx('thud'), 300); toast(t(isTouch ? 'pass.help_touch' : 'pass.help', { nick: nickOf(P) }), 5); return true;
}
function paxOff() { PAX.on = 0; PAX.lost = 0; camera.fov = 70; camera.updateProjectionMatrix(); $('useBtn').textContent = t('ui.use'); $('ballBtn').textContent = wpnName(); }
function paxLeave() {
  if (!PAX.on) return; const P = evPl(PAX.on), V = paxPlace(P), a = V ? V.a : 0, x0 = V ? V.x : PL.x, y0 = V ? V.y : PL.y, z0 = V ? V.z : PL.z; let q = null;
  for (const s of [1.9, -1.9, 2.8, -2.8]) { const x = x0 + Math.sin(a) * s, z = z0 + Math.cos(a) * s, y = groundAt(x, z, y0 + 0.3); if (!solidAt(x, z, y)) { q = [x, y, z]; break; } }
  if (!q) q = [x0, groundAt(x0, z0, y0 + 2.5), z0]; paxOff(); tp(q[0], q[1], q[2], a - Math.PI / 2, 0); sfx('door');
}
// the vehicle of a friend: its place on the ground, heading (0 is +x, like a car), speed
const _pxv = new THREE.Vector3(), _pxq = new THREE.Quaternion();
function paxPlace(P) {
  if (!P) return null; const C = P.car && CARS.get(P.car);
  if (C) { const b = C.b, q = b.quaternion; _pxv.set(1, 0, 0).applyQuaternion(_pxq.set(q.x, q.y, q.z, q.w)); return { x: b.position.x, y: b.position.y - VOFF, z: b.position.z, a: Math.atan2(-_pxv.z, _pxv.x), v: b.velocity.length(), big: C.spec.kind ? 1 : 0, fly: !!(KINDS[C.spec.kind] || {}).fly }; }
  const D = paxDino(P); return D ? { x: D.x, y: D.y, z: D.z, a: D.a - Math.PI / 2, v: Math.abs(D.v || 0), big: PAX.k === 'x' ? 5 : 2, fly: false } : null;
}
const PAX_IT = { label: () => t('pass.sit', { nick: nickOf(evPl(PAX.who)) }), act: () => paxSit(evPl(PAX.who)) };
function paxItem() {
  let b = null, bd = 5; if (evOn() && !parkBusy()) for (const P of NET.players.values()) { if (!paxCan(P)) continue; const V = paxPlace(P); if (!V || Math.abs(V.y - PL.y) > 3.5) continue; const d = Math.hypot(V.x - PL.x, V.z - PL.z); if (d < bd) { bd = d; b = P; } }
  if (!b) return null; PAX.who = b.id; return PAX_IT;
}
function paxHorn() { if (PAX.hornT > TT) return; PAX.hornT = TT + 0.6; tone(415, 0.5, 0.12, 'sawtooth'); tone(520, 0.5, 0.08, 'sawtooth'); netSend({ t: 'horn' }); }
// the driver is gone: the first passenger drives on, the others stay with him
function paxOrphan(dt) {
  const id = PAX.id, k = PAX.k, seat = PAX.seat, old = PAX.on, N = [...NET.players.values()].find(P => P.id !== old && evWith(P) && (id ? P.car === id : P.ride && P.ride[0] === k));
  if (N) { PAX.on = N.id; PAX.lost = 0; return; } PAX.lost += dt; const first = !paxMates(old).some(P => P.ride[2] < seat && evWith(P));
  if (first && PAX.lost > 0.15) {
    const C = id && CARS.get(id), D = !id && (k === 'x' ? DIN.rex : DIN.trike);
    if (C && !C.remoteBy) { paxOff(); DRIVE.flyYaw = null; const v = C.b.velocity.clone(); enterCar(C); C.b.velocity.copy(v); toast(t('pass.wheel'), 4); return; } if (D && !(DIN.boss && k === 'x')) { paxOff(); dinRide(D); toast(t('pass.wheel'), 4); return; }
  }
  if (PAX.lost > 1.5) paxLeave();
}
function paxTick(dt) {
  if (!PAX.on) return; const P = evPl(PAX.on), mine = P && evWith(P) && (PAX.id ? P.car === PAX.id : P.ride && P.ride[0] === PAX.k);
  if (!evOn() && !mine && !PAX.id || MAD.mode) { paxLeave(); return; } if (!mine) { paxOrphan(dt); return; } PAX.lost = 0; const V = paxPlace(P); if (!V) { PAX.miss = (PAX.miss || 0) + dt; if (PAX.miss > 2) paxLeave(); return; } PAX.miss = 0; PAX.a = V.a;
  // two sat down at once: the higher id moves over
  if (paxMates(PAX.on).some(q => q.ride[2] === PAX.seat && q.id < NET.me.id)) { const s = paxFree(PAX.on); if (!s) { paxLeave(); return; } PAX.seat = s; }
  PL.x = V.x; PL.z = V.z; PL.y = Math.max(0, V.y); PL.vx = PL.vy = PL.vz = 0; PL.ground = true; PL.airFrom = null; PL.eye = PL.y + EYE;
  if (keys.KeyH) paxHorn(); if (!drag && V.v > 2) PL.yaw *= Math.exp(-dt * 0.7);
  // the same chase camera as the driver's, a bit further back
  const a = V.a + PL.yaw, h = 2.6 + V.big - PL.pitch * 4; let r = 7 + V.big * 1.6 + Math.min(2.5, V.v / 11), x, y, z; for (let i = 0; i < 8; i++) { x = V.x - Math.cos(a) * r; z = V.z + Math.sin(a) * r; y = V.y + VOFF + h; if (!insideStatic(x, y, z)) break; r *= 0.8; }
  if (PAX.px !== undefined) { PAX.cam.x += (V.x - PAX.px) * 0.75; PAX.cam.y += (V.y - PAX.py) * 0.75; PAX.cam.z += (V.z - PAX.pz) * 0.75; } PAX.px = V.x; PAX.py = V.y; PAX.pz = V.z;
  PAX.cam.lerp(_pxv.set(x, y, z), 1 - Math.exp(-dt * 7)); if (PAX.cam.distanceTo(_pxv) > 40) PAX.cam.copy(_pxv); const sh = PHYS.shake * PHYS.shake * 0.35; camera.position.set(PAX.cam.x + R_(sh), PAX.cam.y + R_(sh), PAX.cam.z + R_(sh)); camera.lookAt(V.x + Math.cos(V.a) * 2, V.y + VOFF + 0.9 + V.big * 0.5, V.z - Math.sin(V.a) * 2);
  camera.fov = 70 + Math.min(20, V.v * 0.6); camera.updateProjectionMatrix(); loopSound('engine', !!PAX.id, { osc: 'sawtooth', f: 45, gain: 0.03 }); const L = AU.loops.engine; if (L && AU.ctx) L.src.frequency.setTargetAtTime(42 + V.v * 3 % 80, AU.ctx.currentTime, 0.08);
}
// where a friend is drawn: on a seat of the vehicle, turned with it
const _pxs = new THREE.Vector3(), _pxt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
function paxDraw(P) {
  const q = P.ride && P.ride[0] === 'q', own = q && P.ride[1] === NET.me.id, D = q ? (own ? null : evPl(P.ride[1])) : P, seat = q ? P.ride[2] : 0, g = P.A.g;
  const C = own ? DRIVE.car : D && D.car && CARS.get(D.car);
  if (C) {
    const S = (PAX_SEATS[C.spec.kind] || PAX_SEATS.car)[seat]; if (!S || !evWith(P)) { g.visible = false; return; }
    g.visible = true; g.quaternion.copy(C.V.g.quaternion).multiply(_pxt); g.position.copy(_pxs.set(...S).applyQuaternion(C.V.g.quaternion)).add(C.V.g.position); P.sit = C.spec.kind === 'sleigh'; P.up = !P.sit; if (P.up) P.A.arms.forEach((o, i) => { o.rotation.x = 2.6 + Math.sin(TT * 5 + i * 2 + P.id) * 0.25; }); return;
  }
  const o = own ? DIN.ride : D && paxDino(D); if (!q || !o) { if (q) g.visible = false; return; }
  const rex = o.kind === 'rex', s = (rex ? 0.4 : -0.2) - (rex ? 0.85 : 0.7) * seat; g.visible = true; g.position.set(o.x + Math.sin(o.a) * s, o.y + (rex ? 5.05 : 2.35), o.z + Math.cos(o.a) * s); g.rotation.set(0, o.a + Math.PI, 0); P.sit = true;
}
