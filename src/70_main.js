// ===== main: build, activate sections, loop =====
$('ver').textContent = 'v' + VERSION;
// the start in stages: between them the browser draws the bar. In a hidden tab there are no frames, the timer goes on instead
const stage = (p) => { window.ld(p); return new Promise(r => { const t = setTimeout(r, 90); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); }); };
await stage(50); initWorldMaterials();
await stage(56); buildApartment();
await stage(62); buildStairs(); buildSky();
await stage(65); initPhysics(); initCars(); initWeird(); lightPoolInit(); parkInit(); petInit();
await stage(69); updateBlocks(BLOCK / 2, BLOCK / 2, true);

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
  setStairNumbers(sec.p); setStairFloors(sec.floors || FLOORS);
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
$('bHome').addEventListener('click', () => { rkCancel(); if (DRIVE.car) exitCar(); if (PAX.on) paxOff(); goHome(); toast(t('main.doma')); });

// quality: 'auto' starts low on touch devices and drops a level when the frame rate stays low
const LOC = { onRoof: false, inSec: false, inApt: false, inStair: false, lp: new THREE.Vector3(), ap: new THREE.Vector3() };
const QK = ['ui.q_low', 'ui.q_mid', 'ui.q_high'];
let QMODE = localStorage.getItem('brezh.q') ?? 'auto';
let Q = QMODE === 'auto' ? (isTouch ? 0 : 1) : +QMODE;
// dynamic resolution: below 45 fps the picture gets up to 40% coarser before the quality level drops
let PRB = 1, DR = 1;
function setDR(v) { DR = clamp(v, 0.6, 1); renderer.setPixelRatio(PRB * DR); renderer.setSize(innerWidth, innerHeight); postSize(); }
function applyQuality() {
  PRB = Q === 0 ? Math.min(1, devicePixelRatio) * 0.8 : Q === 1 ? Math.min(1.5, devicePixelRatio) : Math.min(2, devicePixelRatio);
  renderer.setPixelRatio(PRB * DR);
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = Q > 0;
  renderer.shadowMap.needsUpdate = true;
  const cl = LIV.chandLight; cl.castShadow = Q > 0; cl.shadow.camera.far = 7; cl.shadow.mapSize.setScalar(Q === 2 ? 1024 : 512);
  scene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
  worldR = Q === 0 ? 1 : 2;
  SKY.dome.material.uniforms.uHi.value = Q > 0 ? 1 : 0;
  gfxQuality();
  lodApply();
}
function setQualityMode(m) {
  QMODE = m; localStorage.setItem('brezh.q', m);
  Q = m === 'auto' ? (isTouch ? 0 : 1) : +m;
  applyQuality(); updateBlocks(PL.x, PL.z, true);
}
const FPS = { t: 0, n: 0, low: 0 };
function watchFps(dt) {
  if (QMODE !== 'auto' || paused || document.hidden) { FPS.t = 0; FPS.n = 0; return; }
  FPS.t += dt; FPS.n++;
  if (FPS.t < 1) return;
  const fps = FPS.n / FPS.t; FPS.t = 0; FPS.n = 0;
  if (fps < 45 && DR > 0.6) setDR(DR - 0.1); else if (fps > 57 && DR < 1) setDR(DR + 0.05);
  if (Q === 0) return;
  // the coarsest picture did not help: the level itself is too heavy for this machine
  FPS.low = fps < (DR <= 0.61 ? 42 : 26) ? FPS.low + 1 : 0;
  if (FPS.low >= 4) { FPS.low = 0; Q--; DR = 1; applyQuality(); updateBlocks(PL.x, PL.z, true); toast(t('ui.q_down', { q: t(QK[Q]) }), 3); }
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); postSize(); turnTick(); });

// save: where the player is, and which entrance and apartment were active
const SAVE_KEY = 'brezh.save.v1';
function saveGame() {
  if (!started) return;
  try {
    if (DRIVE.car) { const p = DRIVE.car.b.position; PL.x = p.x; PL.z = p.z; PL.y = 0; }
    let sec = null;
    if (ACT.sec) for (const B of blocks.values()) { const i = B.sections.indexOf(ACT.sec); if (i >= 0) { sec = [B.key, i]; break; } }
    localStorage.setItem(SAVE_KEY, JSON.stringify({ x: underWorld() ? (inSea() ? SEA : MTR).exit.x : PL.x, y: underWorld() ? 0 : PL.y, z: underWorld() ? (inSea() ? SEA : MTR).exit.z : PL.z, yaw: PL.yaw, sec, k: ACT.k, s: ACT.s, inside: LOC.inSec }));
  } catch (e) { /* private mode or full storage: just play without saving */ }
}
function loadGame() {
  let S = null;
  try { S = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { S = null; }
  if (!S || !isFinite(S.x) || !isFinite(S.z)) return false;
  updateBlocks(S.x, S.z, true);
  if (S.sec) {
    const B = blocks.get(S.sec[0]), sec = B && B.sections[S.sec[1]];
    if (sec) activate(sec, S.k || 1, S.s || 1);
  }
  if (S.inside && !S.sec) return false;
  // outside: whatever solid is under the saved height, a roof included
  tp(S.x, S.inside ? S.y : groundAt(S.x, S.z, Math.min(S.y || 0, 60)), S.z, S.yaw, 0);
  return true;
}
addEventListener('pagehide', saveGame);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });

// menu
for (const el of document.querySelectorAll('[data-i18n]')) el.innerHTML = t(el.dataset.i18n);
let started = false;
function showMenu(on) {
  paused = on;
  $('menu').classList.toggle('off', !on);
  $('mPlay').textContent = t(started || localStorage.getItem(SAVE_KEY) ? 'ui.continue' : 'ui.play');
  $('mNew').classList.toggle('hide', !started && !localStorage.getItem(SAVE_KEY));
  $('mQuality').value = QMODE; $('mDay').value = OPT.day ? '1' : '0'; $('mSnow').value = OPT.snow ? '1' : '0';
  if (on) { saveGame(); for (const k in keys) keys[k] = false; if (locked) document.exitPointerLock(); }
  turnTick(); netUI();
}
// phones and tablets play sideways. Android turns the picture itself (only in full screen), an iPhone and an iPad do not let
// a page do that: there a card asks to turn the device, the game waits behind it, and one may still go on upright
const TURN = { ok: false };
function turnWait() { return isTouch && !paused && !TURN.ok && innerHeight > innerWidth; }
function turnTick() { document.body.classList.toggle('turn', turnWait()); }
async function goWide() {
  const turns = isTouch && screen.orientation && screen.orientation.lock, pref = fsPref();
  if (pref === '0' || !turns && pref !== '1') return;
  if (!fsOn()) await fsEnter(); else await fsAfter();
}
// full screen: a button in the corner, a line in the menu, the key V. The choice is kept and comes back with "Play".
// An iPhone gives full screen to video only: there the way is an icon on the home screen, and the button tells how
const FS_KEY = 'brezh.fs', fsEl = document.documentElement, fsReq = fsEl.requestFullscreen || fsEl.webkitRequestFullscreen;
const fsApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const fsCan = () => !!fsReq && (document.fullscreenEnabled || document.webkitFullscreenEnabled) === true;
const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function fsPref() { try { return localStorage.getItem(FS_KEY); } catch (e) { return null; } }
function fsKeep(v) { try { localStorage.setItem(FS_KEY, v); } catch (e) { /* private mode */ } }
// what is only allowed in full screen: the sideways lock on Android; Esc comes to the game and opens the menu, held down it leaves
async function fsAfter() {
  try { if (isTouch && screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) { /* not allowed here: the card asks instead */ }
  try { if (navigator.keyboard && navigator.keyboard.lock) await navigator.keyboard.lock(['Escape']); } catch (e) { /* Esc just leaves */ }
}
async function fsEnter() {
  if (!fsCan()) return false;
  try { await fsReq.call(fsEl, { navigationUI: 'hide' }); } catch (e) { return false; }
  await fsAfter(); return true;
}
function fsHelp() { return t(/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ui.fs_iphone' : 'ui.fs_none'); }
async function fsToggle() {
  FS_T.t = performance.now();
  if (fsOn()) { fsKeep('0'); (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  if (await fsEnter()) fsKeep('1'); else if (paused) { $('mFsHelp').textContent = fsHelp(); $('mFsHelp').hidden = false; } else toast(fsHelp(), 8);
}
function fsUI() {
  const on = fsOn(); document.body.classList.toggle('fs', on);
  $('mFull').textContent = t(on ? 'ui.fs_off' : 'ui.fs_on'); $('bFull').title = $('mFull').textContent; $('bFull').setAttribute('aria-label', $('mFull').textContent);
  $('mFull').hidden = $('bFull').hidden = fsApp();
}
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, fsUI);
$('mFull').addEventListener('click', fsToggle);
$('bFull').addEventListener('click', (e) => { e.currentTarget.blur(); fsToggle(); });
addEventListener('keydown', (e) => { if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && e.target.tagName !== 'INPUT') fsToggle(); });
fsUI();
$('turnOk').addEventListener('click', () => { TURN.ok = true; turnTick(); });
function startPlay(fresh) {
  audio();
  if (!started) {
    started = true;
    if (fresh || !loadGame()) goHome(); else toast(t('ui.welcome_back'), 2);
  } else if (fresh) { if (DRIVE.car) exitCar(); goHome(); }
  // the mouse first: asking for full screen uses up the click
  showMenu(false); clock.getDelta(); const got = lockPointer(); if (got) got.then(goWide); else goWide();
}
$('mPlay').addEventListener('click', () => { startPlay(false); netAfterPlay(); });
$('mNew').addEventListener('click', () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } startPlay(true); netAfterPlay(); });
$('mQuality').addEventListener('change', (e) => { setQualityMode(e.target.value); toast(t('ui.q_toast', { q: e.target.selectedOptions[0].textContent }), 2); });

$('mDay').addEventListener('change', (e) => setOpt('day', e.target.value === '1'));
$('mSnow').addEventListener('change', (e) => setOpt('snow', e.target.value === '1'));

// all big places near home are built now, and everything around is drawn once behind the bar: from above the yard, from the
// street, from the room. Whatever is still missing after that comes in small portions during the game (RB in 53_post.js)
async function warmUp() {
  const L = [lunBuild, dinBuild, fbBuild, seaTopBuild, squareTree, metPavilion, pirBuild, giantBuild, musBuild, labBuild];
  for (let i = 0; i < L.length; i++) { await stage(74 + i * 13 / L.length); const off = scene.children.length; L[i](); for (const o of scene.children.slice(off)) if (o.isGroup) o.visible = false; }
  while (pendingBlocks.length || blockJob) { BLD.ms = BLD.near = 40; buildPending(); await stage(87); } BLD.ms = 3; BLD.near = 6;
  // each place finds its spot in the city, the far houses rise
  await stage(87); locate(); for (const f of [lunTick, dinTick, fbTick, seaTick, musTick, labTick]) f(0.001);
  for (let i = 0; i < 40 && (!i || LOD.queue.length); i++) lodTick(0.01);
  const pos = camera.position.clone(), rot = camera.quaternion.clone(), was = [APT, STAIR].map(o => o.group.visible), T0 = performance.now(), X = BLOCK / 2;
  const look = [[X, 60, X + 50, X, 0, X - 20], [3, 2, 60, 3, 4, -60], [X, 40, X - 40, X, 0, X + 60], null]; RB.max = 40;
  for (let v = 0; v < look.length; v++) {
    const q = look[v]; if (q) { camera.position.set(q[0], q[1], q[2]); camera.lookAt(q[3], q[4], q[5]); } else { camera.position.set(PL.x, PL.y + EYE, PL.z); camera.rotation.set(-0.05, PL.yaw, 0, 'YXZ'); }
    APT.group.visible = STAIR.group.visible = true;
    for (let n = 0; n < 60 && performance.now() - T0 < 5000; n++) { draw(); await stage(88 + v * 3 + Math.min(2, n * 0.2)); if (!RB.left && !SHD.n) break; }
  }
  [APT, STAIR].forEach((o, i) => { o.group.visible = was[i]; }); RB.max = 8; camera.position.copy(pos); camera.quaternion.copy(rot); window.ld(100);
}
applyQuality();
goHome();
for (const r of ['living', 'torsher', 'kit', 'corr']) setRoom(r, true, false);
showMenu(true); await warmUp();

// where the player is relative to the active section
function locate() {
  const L = LOC; L.inSec = L.inApt = L.inStair = L.onRoof = false;
  if (!ACT.sec || MAD.mode) return;
  L.lp.set(PL.x, PL.y, PL.z).applyMatrix4(ACT.sec.inv);
  const lp = L.lp;
  // on the roof you are outside, except in the booth over the stairs
  const roof = ACT.sec.roofY, booth = Math.abs(lp.x) < 1.62 && lp.z > HATCH.zb && lp.z < HATCH.zf && lp.y < roof + 1.8;
  L.inSec = Math.abs(lp.x) < 9.6 && lp.z > -5.6 && lp.z < 5.45 && lp.y > -1 && (lp.y < roof - 0.7 || booth);
  L.onRoof = !L.inSec && Math.abs(lp.x) < 9.6 && Math.abs(lp.z) < 5.6 && Math.abs(lp.y - roof) < 3;
  L.inStair = L.inSec && (booth || Math.abs(lp.x) < 1.58);
  L.inApt = L.inSec && !L.inStair;
  if (L.inApt) L.ap.set(PL.x, PL.y, PL.z).applyMatrix4(_m.copy(APT.group.matrixWorld).invert());
}
function followDoor() {
  const lp = LOC.lp, d = APT_DOORS.entrance;
  if (!LOC.inStair || d.v > 0 || d.target > 0) return;
  const k = clamp(Math.round((lp.y - F1) / FH) + 1, 1, secFloors());
  if (Math.abs(lp.y - floorY(k)) > 0.3 || lp.z > 1.3 || Math.abs(lp.x) < 0.35) return;
  const s = lp.x > 0 ? 1 : -1;
  if (k !== ACT.k || s !== ACT.s) placeApt(k, s);
}
let whereT = 0;
function updateWhere(dt) {
  whereT -= dt; if (whereT > 0) return; whereT = 0.25;
  const sec = ACT.sec; let txt = '';
  if (LOC.inApt) txt = t('where.apt', { street: sec.street, house: sec.house, apt: aptNumber(sec.p, ACT.k, ACT.s), floor: ACT.k });
  else if (LOC.inStair) { const k = clamp(Math.round((LOC.lp.y - F1) / FH) + 1, 1, secFloors()); txt = t('where.stair', { street: sec.street, house: sec.house, p: sec.p, at: LOC.lp.y < F1 - 0.3 ? t('where.entrance') : LOC.lp.y > floorY(secFloors() + 1) - 0.5 ? t('where.attic') : t('where.floor', { k }) }) + (inCabin(LOC.lp) ? t('where.lift') : ''); }
  else if (CST.cur && !MAD.mode) txt = t('castle.name');
  else if (SQ.cur) txt = t('square.name');
  else if (inSea()) txt = t(SEA.wet || SEA.ride ? 'sea.place' : 'sea.place_in');
  else if (DIN.F.on && Math.hypot(PL.x - DIN.F.x, PL.z - DIN.F.z) < 46) txt = t('dino.place');
  else if (FB.F.on && Math.hypot(PL.x - FB.F.x, PL.z - FB.F.z) < 46) txt = t('foot.place');
  else if (musIn()) { const H = MUS.halls.find(q => q.f === (PL.y > 4.5 ? 1 : 0) && Math.abs(PL.x - MUS.F.x - q.x) < 12 && Math.abs(PL.z - MUS.F.z - q.z) < 10); txt = H ? t(`mus.h.${H.id}`) : t('mus.place'); }
  else if (LUN.F.on && Math.hypot(PL.x - LUN.F.x, PL.z - LUN.F.z) < 48) txt = t('luna.place');
  else if (inMetro()) txt = lineWhere();
  else if (PIR.ride || PIR.g && pirFeet() !== null) txt = t('pirates.place');
  else if (GNT.g && (GNT.ride || giantHere(PL.x, PL.z, 25))) txt = t('giant.place');
  else if (LOC.onRoof) txt = t('where.roof', { street: sec.street, house: sec.house });
  else { const n = nearestSection(PL, 40); txt = n ? t('where.street', { street: n.street, house: n.house, p: n.p }) : (Math.abs(((PL.x % BLOCK) + BLOCK) % BLOCK - 0) < 8 || Math.abs(((PL.x % BLOCK) + BLOCK) % BLOCK - BLOCK) < 8 ? STREETS_X[((Math.floor((PL.x + BLOCK / 2) / BLOCK) % 10) + 10) % 10] : STREETS_Z[((Math.floor((PL.z + BLOCK / 2) / BLOCK) % 10) + 10) % 10]); }
  $('where').textContent = txt;
}

// ---------- loop ----------
const clock = { t: performance.now(), getDelta() { const n = performance.now(), d = (n - this.t) / 1000; this.t = n; return d; } }; let TT = 0, frameN = 0, hintT = 16;
const hoverTargets = [];
function step(dt) {
  TT += dt; frameN++;
  locate();
  const indoor = LOC.inSec;
  // switch the active section when walking up to another entrance
  if (!LOC.inSec && !MAD.mode) { const s = nearestSection(PL, 7); if (s && s !== ACT.sec) { activate(s, 1, 1); locate(); } }
  followDoor();
  APT.on = APT.group.visible = LOC.inSec;
  STAIR.on = !!ACT.sec; STAIR.group.visible = ACT.sec && (LOC.inSec || ACT.sec.ent.distanceTo(_p.set(PL.x, 0, PL.z)) < (PL.y > 8 ? 25 : 40));
  if (STAIR.group.visible) stairFine();
  updateMovers(dt);
  for (const f of devices) f(dt, TT);
  updateElevator(dt, LOC.inSec ? LOC.lp : null);
  weirdUpdate(dt);
  if (!DRIVE.car && !WEIRD.ride && (!MAD.mode || underWorld()) && !SEA.wet && !GNT.ride && !pirBusy() && !parkBusy()) updatePlayer(dt, indoor);
  if (underWorld()) { /* the city above sleeps */ } else if (updateBlocks(PL.x, PL.z) || frameN % 30 === 0) syncDynamic(); else if (pendingBlocks.length || blockJob) buildPending();
  lodTick(dt);
  netUpdate(dt);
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
  gfxTick();
  fwTick(dt);
  paxTick(dt); castleTick(dt); drgTick(dt); prnTick(dt); petTick(dt); squareTick(dt); giantTick(dt); pirTick(dt); metTick(dt); lunTick(dt); dinTick(dt); seaTick(dt); fbTick(dt); musTick(dt); labTick(dt); zapTick(dt); lunFloat(dt); evTick(dt);
  questTick(dt);
  loopSound('street', !indoor, { f: 260, type: 'lowpass', gain: 0.05 });
  hoverTargets.length = 0;
  if (APT.group.visible) hoverTargets.push(APT.group);
  if (STAIR.group.visible) hoverTargets.push(STAIR.group);
  const B = blocks.get(curBlock); if (B && !LOC.inSec) hoverTargets.push(B.g);
  if (!LOC.inSec) for (const C of CARS.values()) if (Math.hypot(C.b.position.x - PL.x, C.b.position.z - PL.z) < 7) hoverTargets.push(C.V.g);
  if (DRIVE.car || PAX.on) { hover = null; $('prompt').style.opacity = 0; } else if (frameN % (isTouch ? 5 : 3) === 0) updateHover(hoverTargets);
  updateWhere(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
  if (hintT > 0) { hintT -= dt * (PL.moved ? 2 : 1); if (hintT <= 0) $('hint').style.opacity = 0; }
  if (PL.y < -20) goHome();
  if (frameN % 600 === 0) saveGame();
}
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  if (!paused && !turnWait()) { step(dt); watchFps(dt); }
  draw();
}
frame();

// test hooks
window.__game = {
  MK_HTML, mkTurn, LAB, LAB_IDS, LAB_POS, LAB_G, isLab, labNear, labDo, labItem, labShow, labGoal, labBuild, PAX, PAX_SEATS, paxSit, paxLeave, paxItem, PP, ppThrow, ppGame, ppIdle, PET, PETS, PET_SHOP, petItem, petModel, petPose, petTame, petGo, petGoal, petFree,
  showMenu, fsToggle, fsOn, SHD, RB, BLD, buildPending, updateBlocks, building: () => !!blockJob || pendingBlocks.length > 0, EV, NET, FIGHTS, ACTS, evHello, evFr, netJoin, netCreate, netGoTo, lunHorseAt, lunHorseNear, squareItem: () => SQ.cur, castleTake,
  get TT() { return TT; },
  LINE, LKEYS, lineX, lineOf, lineTrain, lineGo, lineItem, lineSpot, lineNext,
  OPT, setOpt, isDay, DAYS, SKY, W_M, PARK, CARB, carModelOf, carVisual,
  HAT, monBuild, netAvatar, alModel, alUfoModel, alBossModel, mvModel, pirMan, queenBuild, SEA, isSea, seaNear, seaEnter, seaLeave, seaLock, seaItem, seaStart, seaDo, seaHit, seaRide, seaPearl, seaGoal, seaTp, seaH, KRK, WRK, SEA_IT,
  FB, FP, isFoot, footNear, fbJoin, fbLeave, fbPress, fbUp, fbItem, fbGo, fbHumans, fbShot, evClaim,
  DIN, isDino, dinNear, dinStart, dinRide, dinRam, dinItem, dinHit, dinDo, dinEgg, dinGoal, dinHome,
  MUS, MUS_IDS, MUS_ORDER, musNear, musItem, musOpen, musClose, musQuiz, musAnswer, musUnlock, musIn, musTakeSword, musTakeCrown, ZAP, zapGive, zapFire, zapStorm,
  LUN, solidAt, isLuna, lunNear, lunRide, lunExit, lunItem, lunStart, lunHit, lunDo, lunTrack, lunGoal, lunBalP, lunAtS, PARKS, POST_SIGN,
  MTR, isMetro, metNear, metEnter, metLeave, metBreaker, metItem, metGo, metGoal, metHit, metAboard, metBossDo, metBossHit, metPlaces, metDo, metMole, metPlace, metBossBuild,
  PIR, pirDo, pirItem, pirFeet, pirRide, pirAttack, pirAnchor, pirHit, pirW, pirL, pirGoal, pirClimb, pirReset, pirCapDo, pirCapHurt, pirCapCome, pirBroadside,
  GNT, isGiant, giantNear, giantHit, giantValve, giantRide, giantDo, giantFeet, giantHere, giantGoal, giantTop, giantItem, useHover,
  SQ, isSquare, squareNear, squareMem, squareBell, squareParty, squareGoal, queenStart, queenHit, queenDo,
  wpnMuzzle, wpnAlt, wpnAltUp, VM,
  jump, drgLand, weaponHit, THREE, CANNON, renderer, draw, segHit, floorY, HATCH, ATTIC, FW, fwBurst, CST, isCastle, castleNear, castleSolid, castleFling, castleGate, castleTreasure, PRN, prnCome, hatRes, DRG, drgStart, drgHurt, drgDo, swordGive, QST, questStart, questOffer, questSkip, questEvent, POST, PHYS, PART, emit, CARS, DRIVE, keys, roadW, roadS, enterCar, exitCar, throwSnowball, burst, scene, camera, PL, ACT, ELEV, LOC, APT_DOORS, rooms, blocks, spaces, setRoom, get worldCols() { return worldCols; }, tp, goHome, activate, placeApt, useHover, elevCall, LOD, buildBlock, disposeBlock, liteGeo, syncDynamic, WEIRD, weirdAt, warpFrom, MAD, explode, blackHole, TOR, tornado, MET, meteorShower, WPN, wpnSwitch, wpnPress, wpnRelease, rocketFire, MON, monSpawn, monClear, BIG, bigStart, bigEnd, KINDS, tankFire, spawnCar, PORT, portalGo, portAll, roadSpot, FLYS, MH, mhAdd, moonG, MV, mvAdd, mvEnter, mvExit, mvFire, mvHop, mvSpawnRobot, AL, alAdd, alUfo, alBossStart, alHit, alBoom, AB, abDamage, abCenter, RK, rkNear, rkBoard, QUAKE, quake, crackSpot, crackSpawn, isRuin, RUIN, ruinTilt, BOSS, bossStart, PARK, moonEnter, fallStart, dropSpawn, strikeStart, NET, netCreate, netJoin, netLeave, netEmo, netPingHere,
  get hover() { return hover ? hover.label() : null; },
  look(yaw, pitch) { PL.yaw = yaw; PL.pitch = pitch; },
  // deterministic stepping for automated tests (rAF is throttled in hidden tabs)
  play() { startPlay(false); },
  // simulated frames take no time, so the builder gets a whole block for each
  sim(n, codes = []) { for (const c of codes) keys[c] = true; BLD.ms = BLD.near = 60; for (let i = 0; i < n; i++) step(1 / 60); BLD.ms = 3; BLD.near = 6; for (const c of codes) keys[c] = false; draw(); return this.info(); },
  aptToWorld, secToWorld: (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(ACT.sec.m),
  info: () => ({ v: VERSION, calls: renderer.info.render.drawCalls, tris: renderer.info.render.triangles, blocks: blocks.size, pos: [PL.x, PL.y, PL.z].map(v => +v.toFixed(2)), where: $('where').textContent })
};
