// ===== player: look, walk, jump, use things =====
const PL = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, eye: 0, moved: false, vx: 0, vz: 0, bob: 0 };
const keys = {}, joy = { x: 0, y: 0, id: null };
let paused = false;
const cvs = renderer.domElement;
let drag = null;
// desktop: the pointer is captured, the mouse looks around without holding a button, a click uses things
let canLock = !isTouch && 'requestPointerLock' in cvs;
let locked = false, unlockT = 0;
const FS_T = { t: -1e9 };   // when the full screen key or button was last used
// embedded pages may refuse the lock: then the mouse looks around by dragging, as on touch
const noLock = () => { canLock = false; };
document.addEventListener('pointerlockerror', noLock);
function lockPointer() { if (!canLock || locked) return; try { const r = cvs.requestPointerLock(); if (r && r.catch) return r.catch(noLock); } catch (e) { noLock(); } }
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === cvs;
  document.body.classList.toggle('locked', locked);
  // switching full screen may drop the mouse: no menu then, the next click takes it back
  if (!locked) { unlockT = performance.now(); if (started && !paused && unlockT - FS_T.t > 800) showMenu(true); }
});
document.addEventListener('mousemove', (e) => {
  if (!locked || paused) return;
  PL.yaw -= e.movementX * 0.0024 * mir(); PL.pitch = clamp(PL.pitch - e.movementY * 0.0024, -1.45, 1.45);
});
cvs.addEventListener('pointerdown', (e) => {
  audio();
  // captured: the left button shoots, the right one is the other shot; indoors, where nobody shoots, a click uses things
  if (e.pointerType === 'mouse' && canLock) { if (!locked && !paused) lockPointer(); return; }
  if (e.button === 2) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
  try { cvs.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
  cvs.classList.add('drag');
});
// mouse events, not pointer ones: a second button pressed while the first is down gives no pointerdown
addEventListener('mousedown', (e) => {
  if (paused || !(locked || e.button === 2 && e.target === cvs)) return;
  audio(); if (e.button === 0) { if (LOC.inSec) useHover(); else wpnPress(); } else if (e.button === 2) { if (!LOC.inSec) wpnAlt(); }
});
addEventListener('mouseup', (e) => { if (e.button === 0 && locked) wpnRelease(); else if (e.button === 2) wpnAltUp(); });
cvs.addEventListener('contextmenu', (e) => e.preventDefault());
cvs.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  const k = e.pointerType === 'touch' ? 0.0065 : 0.0045;
  PL.yaw -= dx * k * mir(); PL.pitch = clamp(PL.pitch - dy * k, -1.45, 1.45);
});
const endDrag = (e) => { if (!drag || drag.id !== e.pointerId) return; const tap = drag.moved < 7; drag = null; cvs.classList.remove('drag'); if (tap && !FB.me) useHover(); };
cvs.addEventListener('pointerup', endDrag); cvs.addEventListener('pointercancel', (e) => { drag = null; cvs.classList.remove('drag'); });
addEventListener('keydown', (e) => {
  audio(); keys[e.code] = true;
  if (e.code === 'KeyE' || e.code === 'Enter') useHover();
  if (e.code === 'Space') { jump(); e.preventDefault(); }
  if (e.code === 'KeyF' && !e.repeat) wpnPress();
  if (e.code === 'KeyR' && !e.repeat) wpnAlt();
  if (e.code === 'KeyB' && !e.repeat) ppThrow();
  if (e.code === 'KeyQ' && !e.repeat) wpnSwitch(1);
  if (/^Digit[1-5]$/.test(e.code) && !e.repeat && +e.code[5] <= WPN.list.length) wpnSwitch(+e.code[5] - 1 - WPN.i);
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
});
addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyF') wpnRelease(); if (e.code === 'KeyR') wpnAltUp(); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; wpnRelease(); WPN.charge = 0; DRIVE.nitroHeld = false; });
// touch joystick and buttons
const joyEl = $('joy'), knob = $('knob');
joyEl.addEventListener('pointerdown', (e) => { audio(); joy.id = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } joyMove(e); e.stopPropagation(); });
joyEl.addEventListener('pointermove', (e) => { if (joy.id === e.pointerId) joyMove(e); });
const joyEnd = (e) => { if (joy.id !== e.pointerId) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
function joyMove(e) {
  const r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  joy.x = dx; joy.y = dy; knob.style.transform = `translate(${dx * 33}px,${dy * 33}px)`;
}
$('useBtn').addEventListener('pointerdown', (e) => { audio(); e.preventDefault(); useHover(); });
$('jumpBtn').addEventListener('pointerdown', (e) => { audio(); e.preventDefault(); DRIVE.brakeHeld = true; jump(); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('jumpBtn').addEventListener(ev, () => { DRIVE.brakeHeld = false; });
// the same two for the mouse in the flying car; the captured mouse clicks nothing, there the keys written on them work
const flyHold = (id, set) => {
  $(id).addEventListener('pointerdown', (e) => { audio(); e.preventDefault(); set(true); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(ev, () => set(false));
};
flyHold('flyUp', (v) => { DRIVE.brakeHeld = v; }); flyHold('flyDown', (v) => { if (!v) keys.KeyC = keys.KeyS = false; else keys[SEA.wet ? 'KeyC' : 'KeyS'] = true; });
$('ballBtn').addEventListener('pointerdown', (e) => { audio(); e.preventDefault(); if (DRIVE.car && DRIVE.car.spec.kind !== 'tank') DRIVE.nitroHeld = true; else wpnPress(); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('ballBtn').addEventListener(ev, () => { DRIVE.nitroHeld = false; wpnRelease(); });
$('petBtn').addEventListener('pointerdown', (e) => { audio(); e.preventDefault(); ppThrow(); });
$('altBtn').addEventListener('pointerdown', (e) => { audio(); e.preventDefault(); wpnAlt(); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('altBtn').addEventListener(ev, wpnAltUp);
$('wpnBtn').addEventListener('pointerdown', (e) => { audio(); e.preventDefault(); wpnSwitch(1); });
function togglePause() { if (performance.now() - unlockT < 300) return; showMenu(!paused); }
$('bPause').addEventListener('click', () => showMenu(true));
function jump() { if (GNT.ride) { giantStamp(); return; } if (DIN.ride) { dinRam(); return; } if (SEA.wet) return; if (pirBusy() || parkBusy()) return; if (MV.cur) { mvHop(); return; } if (PL.ground && !paused && !DRIVE.car) { PL.vy = 3.6; PL.ground = false; sfx('jump'); } }

function tp(x, y, z, yaw, pitch = 0) { PL.x = x; PL.y = y; PL.z = z; PL.vy = PL.vx = PL.vz = 0; PL.eye = y + EYE; if (yaw !== undefined) PL.yaw = yaw; PL.pitch = pitch; }
function updatePlayer(dt, indoor) {
  let f = 0, s = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyA || keys.ArrowLeft) s -= 1; if (keys.KeyD || keys.ArrowRight) s += 1;
  f -= joy.y; s += joy.x;
  s *= mir();
  const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  if (l > 0.05) PL.moved = true;
  const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(joy.x, joy.y) > 0.92;
  const sp = indoor ? (run ? 3.0 : 1.7) : (run ? 7.5 : 3.6);
  const sy = Math.sin(PL.yaw), cy = Math.cos(PL.yaw);
  // a little inertia: quick to start and stop on the ground, less steering in the air
  const ak = 1 - Math.exp(-dt * (PL.ground ? (indoor ? 18 : 13) : 4));
  PL.vx += ((-sy * f + cy * s) * sp - PL.vx) * ak; PL.vz += ((-cy * f - sy * s) * sp - PL.vz) * ak;
  if (l < 0.05 && Math.hypot(PL.vx, PL.vz) < 0.05) PL.vx = PL.vz = 0;
  const vx = PL.vx, vz = PL.vz;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(vx), Math.abs(vz)) * dt / 0.08));
  for (let i = 0; i < n; i++) {
    const nx = PL.x + vx * dt / n; if (!blockedAt(nx, PL.z, PL.y, PL.x, PL.z)) PL.x = nx; else PL.vx = 0;
    const nz = PL.z + vz * dt / n; if (!blockedAt(PL.x, nz, PL.y, PL.x, PL.z)) PL.z = nz; else PL.vz = 0;
  }
  const g = groundAt(PL.x, PL.z, PL.y);
  if (PL.vy <= 0 && g >= PL.y - (PL.ground ? 0.32 : 0.001) && g <= PL.y + (PL.ground ? STEP : 0.05)) { PL.y = g; PL.vy = 0; PL.ground = true; PL.airFrom = null; }
  else {
    if (PL.ground || PL.airFrom == null) PL.airFrom = PL.y;
    const y0 = PL.y;
    PL.vy -= 9.8 * WEIRD.g * dt; PL.y += PL.vy * dt; PL.ground = false;
    // head bump: slabs are about 0.3 m thick under their walkable top; a lower surface is the next step of a stair, not a ceiling
    const ceil = ceilAt(PL.x, PL.z, PL.airFrom);
    if (PL.vy > 0 && PL.y + BODY > ceil - 0.32 && ceil - 0.32 - BODY > PL.airFrom - 0.1) { PL.y = ceil - 0.32 - BODY; PL.vy = 0; sfx('thud'); }
    // in the air only land on what is under the feet, never on a step overhead
    const g2 = groundAt(PL.x, PL.z, Math.max(PL.y, y0) - STEP + 0.05);
    if (PL.y <= g2 && PL.vy <= 0) { if (PL.vy < -5) sfx('thud'); PL.y = g2; PL.vy = 0; PL.ground = true; }
  }
  // the eye follows the feet smoothly over steps, quickly when riding or falling
  const target = PL.y + EYE;
  PL.eye += (target - PL.eye) * Math.min(1, dt * (Math.abs(target - PL.eye) > 0.6 ? 30 : 14));
  const sh = PHYS.shake * PHYS.shake * 0.12, v = Math.hypot(PL.vx, PL.vz);
  if (PL.ground && v > 0.4) { const b0 = Math.floor(PL.bob / Math.PI); PL.bob += dt * (3.2 + v * 1.15); if (Math.floor(PL.bob / Math.PI) !== b0) sfx(indoor || PL.y > 0.5 && LOC.inSec ? 'step' : 'snowstep'); }
  const by = PL.ground ? (Math.abs(Math.cos(PL.bob)) - 0.6) * 0.045 * clamp(v / 4, 0, 1) : 0;
  camera.position.set(PL.x + R_(sh), PL.eye + by + R_(sh), PL.z + R_(sh));
  camera.rotation.set(PL.pitch, PL.yaw, 0);
}

// interaction ray from the screen centre
const ray = new THREE.Raycaster(); ray.far = 2.4; ray.params.Points.threshold = 0;
let hover = null; const _c0 = new THREE.Vector2(0, 0);
function shown(o) { for (let p = o; p; p = p.parent) if (!p.visible && !(p === o && o.userData.it)) return false; return true; }
function updateHover(targets) {
  ray.setFromCamera(_c0, camera);
  const hits = ray.intersectObjects(targets, true);
  hover = null;
  for (const h of hits) {
    if (!h.object.isMesh || h.object.isInstancedMesh && (h.object.material === W_M.fir || h.object.material === W_M.cedar)) continue;
    if (!shown(h.object)) continue;
    hover = h.object.userData.it || null; break;
  }
  if (!hover && MV.near) hover = MV.near.it;
  if (!hover) hover = paxItem() || labItem() || petItem() || musItem() || fbItem() || seaItem() || lunItem() || dinItem() || metItem() || pirItem() || giantItem() || rkNear();
  const p = $('prompt');
  if (hover) { p.textContent = (isTouch ? t('player.ruka') : 'E: ') + hover.label(); p.style.opacity = 1; } else p.style.opacity = 0;
  $('cross').classList.toggle('on', !!hover); $('useBtn').classList.toggle('on', !!hover);
}
function useHover() { if (paused) return; if (PAX.on) { paxLeave(); return; } if (GNT.ride) { giantRide(false); return; } if (PIR.ride) { pirRide(false); return; } if (FB.me) { fbLeave(); return; } if (LUN.ride) { lunExit(); return; } if (DIN.ride) { dinRide(null); return; } if (SEA.ride) { if (SEA.ride === 'dol') seaRide(null); return; } if (MV.cur) { mvExit(); return; } if (DRIVE.car) { exitCar(); return; } if (hover) hover.act(); }
