// ===== main: build, activate sections, loop =====
$('ver').textContent = 'v' + VERSION;
initWorldMaterials();
buildApartment();
buildStairs();
buildSky();
initPhysics();
initCars();
updateBlocks(BLOCK / 2, BLOCK / 2, true);

const _m = new THREE.Matrix4(), _p = new THREE.Vector3();
function aptMatrix(sec, k, s) {
  return new THREE.Matrix4().copy(sec.m).multiply(_m.makeTranslation(s * 1.5, floorY(k), 0)).multiply(new THREE.Matrix4().makeScale(s, 1, 1));
}
function placeApt(k, s) {
  if (SDOORS[ACT.k] && SDOORS[ACT.k][ACT.s]) SDOORS[ACT.k][ACT.s].g.visible = true;
  ACT.k = k; ACT.s = s;
  placeSpace(APT, aptMatrix(ACT.sec, k, s));
  SDOORS[k][s].g.visible = false;
  setAptNumber(aptNumber(ACT.p, k, s), s < 0);
}
function activate(sec, k = 1, s = 1, keepElev) {
  if (ACT.sec) setSectionDoor(ACT.sec, true);
  ACT.sec = sec; ACT.p = sec.p;
  setSectionDoor(sec, false);
  placeSpace(STAIR, sec.m); STAIR.on = true;
  setStairNumbers(sec.p);
  if (!keepElev) { ELEV.y = floorY(1); ELEV.at = 1; ELEV.door = 0; ELEV.state = 'closed'; ELEV.queue = []; loopSound('lift', false); }
  entranceDoor.target = 0; entranceDoor.v = 0; entranceDoor.apply(0);
  APT_DOORS.entrance.target = 0; APT_DOORS.entrance.v = 0; APT_DOORS.entrance.apply(0);
  placeApt(k, s);
}
function aptToWorld(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(APT.group.matrixWorld); }
function goHome() {
  if (!blocks.has('0,0')) { updateBlocks(BLOCK / 2, BLOCK / 2, true); }
  activate(homeSection, 5, 1);
  const p = aptToWorld(5.25, 0, 1.3), q = aptToWorld(5.25, 0, 2.3);
  tp(p.x, p.y, p.z, Math.atan2(-(q.x - p.x), -(q.z - p.z)), -0.05);
  updateBlocks(PL.x, PL.z, true);
}
$('bHome').addEventListener('click', () => { if (DRIVE.car) exitCar(); goHome(); toast('Дома'); });

// quality
const QN = ['Качество: низкое', 'Качество: среднее', 'Качество: высокое'];
let Q = +(localStorage.getItem('brezh.q') ?? (isTouch ? 0 : 1));
function applyQuality() {
  renderer.setPixelRatio(Q === 0 ? Math.min(1, devicePixelRatio) * 0.8 : Q === 1 ? Math.min(1.5, devicePixelRatio) : Math.min(2, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = Q > 0;
  const cl = LIV.chandLight; cl.castShadow = Q > 0; cl.shadow.camera.far = 7; cl.shadow.mapSize.set(Q === 2 ? 1024 : 512, Q === 2 ? 1024 : 512);
  if (cl.shadow.map) { cl.shadow.map.dispose(); cl.shadow.map = null; }
  scene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
  worldR = Q === 0 ? 1 : 2;
  $('bQuality').textContent = QN[Q].split(': ')[1].replace(/^./, c => c.toUpperCase());
  localStorage.setItem('brezh.q', Q);
}
$('bQuality').addEventListener('click', () => { Q = (Q + 1) % 3; applyQuality(); updateBlocks(PL.x, PL.z, true); toast(QN[Q]); });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

applyQuality();
goHome();
for (const r of ['living', 'torsher', 'kit', 'corr']) setRoom(r, true, false);

// where the player is relative to the active section
const LOC = { inSec: false, inApt: false, inStair: false, lp: new THREE.Vector3(), ap: new THREE.Vector3() };
function locate() {
  const L = LOC; L.inSec = L.inApt = L.inStair = false;
  if (!ACT.sec) return;
  L.lp.set(PL.x, PL.y, PL.z).applyMatrix4(ACT.sec.inv);
  const lp = L.lp;
  L.inSec = Math.abs(lp.x) < 9.6 && lp.z > -5.6 && lp.z < 5.45 && lp.y > -1;
  L.inStair = L.inSec && Math.abs(lp.x) < 1.58;
  L.inApt = L.inSec && !L.inStair;
  if (L.inApt) L.ap.set(PL.x, PL.y, PL.z).applyMatrix4(_m.copy(APT.group.matrixWorld).invert());
}
function followDoor() {
  const lp = LOC.lp, d = APT_DOORS.entrance;
  if (!LOC.inStair || d.v > 0 || d.target > 0) return;
  const k = clamp(Math.round((lp.y - F1) / FH) + 1, 1, FLOORS);
  if (Math.abs(lp.y - floorY(k)) > 0.3 || lp.z > 1.3 || Math.abs(lp.x) < 0.35) return;
  const s = lp.x > 0 ? 1 : -1;
  if (k !== ACT.k || s !== ACT.s) placeApt(k, s);
}
let whereT = 0;
function updateWhere(dt) {
  whereT -= dt; if (whereT > 0) return; whereT = 0.25;
  const sec = ACT.sec; let txt = '';
  if (LOC.inApt) txt = `${sec.street}, д. ${sec.house}, кв. ${aptNumber(sec.p, ACT.k, ACT.s)} · ${ACT.k} этаж`;
  else if (LOC.inStair) { const k = clamp(Math.round((LOC.lp.y - F1) / FH) + 1, 1, FLOORS); txt = `${sec.street}, д. ${sec.house}, подъезд ${sec.p} · ${LOC.lp.y < F1 - 0.3 ? 'вход' : k + ' этаж'}${inCabin(LOC.lp) ? ' · лифт' : ''}`; }
  else { const n = nearestSection(PL, 40); txt = n ? `${n.street}, д. ${n.house}, подъезд ${n.p}` : (Math.abs(((PL.x % BLOCK) + BLOCK) % BLOCK - 0) < 8 || Math.abs(((PL.x % BLOCK) + BLOCK) % BLOCK - BLOCK) < 8 ? STREETS_X[((Math.floor((PL.x + BLOCK / 2) / BLOCK) % 10) + 10) % 10] : STREETS_Z[((Math.floor((PL.z + BLOCK / 2) / BLOCK) % 10) + 10) % 10]); }
  $('where').textContent = txt;
}

// ---------- loop ----------
const clock = new THREE.Clock(); let TT = 0, frameN = 0, hintT = 16;
const hoverTargets = [];
function step(dt) {
  TT += dt; frameN++;
  locate();
  const indoor = LOC.inSec;
  // switch the active section when walking up to another entrance
  if (!LOC.inSec) { const s = nearestSection(PL, 7); if (s && s !== ACT.sec) { activate(s, 1, 1); locate(); } }
  followDoor();
  APT.on = APT.group.visible = LOC.inSec;
  STAIR.on = !!ACT.sec; STAIR.group.visible = ACT.sec && (LOC.inSec || ACT.sec.ent.distanceTo(_p.set(PL.x, 0, PL.z)) < 40);
  updateMovers(dt);
  for (const f of devices) f(dt, TT);
  updateElevator(dt, LOC.inSec ? LOC.lp : null);
  if (!DRIVE.car) updatePlayer(dt, indoor);
  if (updateBlocks(PL.x, PL.z) || frameN % 30 === 0) syncDynamic(); else if (frameN % 3 === 0) buildPending();
  stepPhysics(dt);
  for (const B of blocks.values()) for (const a of B.anims) a(dt, TT);
  if (APT.group.visible) {
    updateRooms(dt);
    updateCurtains(TT, () => true);
    updateApartmentDevices(dt, TT, LOC.inApt ? LOC.ap : null);
    const b = LIV.tvOn ? drawTV(TT) : 0;
    LIV.tvLight.intensity = b * 0.9; LIV.screen.emissiveIntensity = LIV.tvOn ? 0.9 : 0.02;
    draftLevel += ((openWindows.size ? 1 : 0) - draftLevel) * Math.min(1, dt * 0.8);
    loopSound('wind', draftLevel > 0.15 && LOC.inApt, { f: 500, q: 0.6, gain: 0.05 });
  } else loopSound('wind', false);
  if (STAIR.group.visible) updateStairLights(LOC.inSec ? LOC.lp : _p.set(0, 0, 5), TT);
  updateSky(TT, camera, dt);
  loopSound('street', !indoor, { f: 260, type: 'lowpass', gain: 0.05 });
  hoverTargets.length = 0;
  if (APT.group.visible) hoverTargets.push(APT.group);
  if (STAIR.group.visible) hoverTargets.push(STAIR.group);
  const B = blocks.get(curBlock); if (B && !LOC.inSec) hoverTargets.push(B.g);
  if (!LOC.inSec) for (const C of CARS.values()) if (Math.hypot(C.b.position.x - PL.x, C.b.position.z - PL.z) < 7) hoverTargets.push(C.V.g);
  if (DRIVE.car) { hover = null; $('prompt').style.opacity = 0; } else if (frameN % 2 === 0) updateHover(hoverTargets);
  updateWhere(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
  if (hintT > 0) { hintT -= dt * (PL.moved ? 2 : 1); if (hintT <= 0) $('hint').style.opacity = 0; }
  if (PL.y < -20) goHome();
}
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  if (!paused) step(dt);
  renderer.render(scene, camera);
}
frame();

// test hooks
window.__game = {
  THREE, CANNON, PHYS, CARS, DRIVE, keys, roadW, roadS, enterCar, exitCar, throwSnowball, burst, scene, camera, PL, ACT, ELEV, LOC, APT_DOORS, rooms, blocks, spaces, setRoom, get worldCols() { return worldCols; }, tp, goHome, activate, placeApt, useHover, elevCall,
  get hover() { return hover ? hover.label() : null; },
  look(yaw, pitch) { PL.yaw = yaw; PL.pitch = pitch; },
  // deterministic stepping for automated tests (rAF is throttled in hidden tabs)
  sim(n, codes = []) { for (const c of codes) keys[c] = true; for (let i = 0; i < n; i++) step(1 / 60); for (const c of codes) keys[c] = false; renderer.render(scene, camera); return this.info(); },
  aptToWorld, secToWorld: (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(ACT.sec.m),
  info: () => ({ v: VERSION, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, blocks: blocks.size, pos: [PL.x, PL.y, PL.z].map(v => +v.toFixed(2)), where: $('where').textContent })
};
