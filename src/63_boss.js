// ===== the creature can be reached: far from home it stops on its spot, comes down to 45 m as you walk up and fights =====
// you hit it with snowballs (the head hurts more) or ram it with a car; it answers with the fist, the wave and falling cars
const BOSS = { at: null, hp: 1, me: 3, on: false, t: 0, atkT: 3, ramT: 0, hurtT: 0, safeT: 0, rest: 0, dying: 0, el: null, mk: null, said: false, wins: +(localStorage.getItem('brezh.wins') || 0) };
const BOSS_H = 45, BOSS_FIGHT = 130;
function bossHud() {
  if (BOSS.el) return;
  BOSS.el = document.createElement('div'); BOSS.el.id = 'boss';
  BOSS.el.innerHTML = '<div class="bn"></div><div class="bb"><i></i></div><div class="bh"></div>';
  document.body.appendChild(BOSS.el);
  BOSS.el.firstChild.textContent = t('boss.name');
  BOSS.mk = document.createElement('div'); BOSS.mk.className = 'mk'; BOSS.mk.style.setProperty('--c', '#b070ff');
  BOSS.mk.innerHTML = '<b></b><span></span>'; $('marks').appendChild(BOSS.mk);
}
function bossBar() {
  if (!BOSS.el) return;
  BOSS.el.style.display = BOSS.on ? 'block' : 'none';
  BOSS.el.children[1].firstChild.style.width = (Math.max(0, BOSS.hp) * 100).toFixed(1) + '%';
  BOSS.el.children[2].textContent = '♥'.repeat(Math.max(0, BOSS.me));
}
// the creature's spot: placed ahead the first time the zone is strange enough, moved only when you wander far off
function bossPlace(S, w, tt) {
  if (BOSS.rest > 0 && !BOSS.dying) { S.g.visible = false; return true; }
  if (!BOSS.at || MAD.mode) return false;
  const dx = BOSS.at.x - PL.x, dz = BOSS.at.z - PL.z, d = Math.hypot(dx, dz);
  const far = 70 + 300 * w, k = clamp((d - BOSS_FIGHT) / (380 - BOSS_FIGHT), 0, 1);
  // it shrinks as you come: a mountain on the horizon, a 45 m giant up close
  let H = BOSS_H + (far - BOSS_H) * k;
  if (BOSS.dying) H *= clamp(BOSS.dying / 2.5, 0.05, 1);
  S.g.visible = true;
  S.g.scale.setScalar(H);
  S.g.position.set(BOSS.at.x, -H * 0.08 * k + bendLift(BOSS.at.x, BOSS.at.z) * (1 - k), BOSS.at.z);
  S.g.rotation.y = Math.atan2(dx, dz);
  S.g.rotation.z = Math.sin(tt * 0.8) * 0.03 + (BOSS.hurtT > 0 ? R_(0.05) : 0);
  S.dark.opacity = S.hatM.opacity = 0.95;
  S.glow.material.opacity = 0.45 + 0.15 * Math.sin(tt * 0.7);
  S.ringM.opacity = 0.5 + 0.3 * Math.sin(tt * 1.3); S.ring.rotation.z = tt * 0.15;
  S.eyeM.color.set(BOSS.on ? 0xff3030 : 0xffd6a0);
  S.eyeM.opacity = (tt % 7) < 0.18 ? 0 : 0.8 + 0.2 * Math.sin(tt * 2.3);
  return true;
}
const _bm = new THREE.Vector3(), _bf = new THREE.Vector3();
function bossMark(show, d) {
  if (!BOSS.mk) return;
  if (!show || paused) { BOSS.mk.style.display = 'none'; return; }
  _bm.set(BOSS.at.x, 25, BOSS.at.z);
  camera.getWorldDirection(_bf);
  const behind = (_bm.x - camera.position.x) * _bf.x + (_bm.y - camera.position.y) * _bf.y + (_bm.z - camera.position.z) * _bf.z < 0;
  _bm.project(camera);
  let x = _bm.x, y = _bm.y;
  if (behind) { x = -x; y = -1; }
  const m = 0.86, off = behind || Math.abs(x) > m || Math.abs(y) > m;
  if (off) { const s = m / Math.max(Math.abs(x), Math.abs(y), 1e-3); x *= s; y *= s; }
  if (WEIRD.mirror) x = -x;
  BOSS.mk.style.display = '';
  BOSS.mk.style.transform = `translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-y * 0.5 + 0.5) * innerHeight).toFixed(1)}px)`;
  BOSS.mk.firstChild.style.transform = off ? `rotate(${Math.atan2(-y, x).toFixed(3)}rad)` : 'rotate(1.5708rad)';
  const txt = t('boss.mark', { d: Math.round(d) + ' ' + t('net.m') });
  if (BOSS.mk.lastChild.textContent !== txt) BOSS.mk.lastChild.textContent = txt;
}
function bossStart() {
  BOSS.on = true; BOSS.me = 3; BOSS.atkT = 3.5; BOSS.t = 0;
  if (MAD.strike) strikeEnd();
  if (MAD.bh) blackHoleEnd();
  if (TOR.s) tornadoEnd();
  MET.on = null;
  if (QUAKE.on) quakeEnd(false);
  bossBar();
  toast(t('boss.start'), 4.5);
  noiseBurst(2.2, 70, 1, 0.8, 'lowpass', 160); tone(46, 2, 0.25, 'sawtooth'); tone(69, 1.6, 0.15, 'sawtooth', 0.3);
  PHYS.shake = Math.min(1.4, PHYS.shake + 0.9);
}
function bossStop() {
  BOSS.on = false;
  if (MAD.strike) strikeEnd();
  bossBar();
}
function bossHurt(dmg, x, y, z, key) {
  BOSS.hp -= dmg; BOSS.hurtT = 0.3;
  burst(x, y, z, 40, 'spark', 2);
  for (let i = 0; i < 30; i++) emit(PART.add, x, y, z, R_(8), R_(8), R_(8), 0.7, 0.6, 0.75, 0.35, 1, 0, 1);
  tone(180 + Math.random() * 60, 0.35, 0.12, 'sawtooth'); noiseBurst(0.5, 90, 1, 0.3, 'lowpass');
  toast(t(key), 1.2);
  bossBar();
  if (BOSS.hp <= 0) bossWin();
}
// the player is hit by the fist, the wave or a falling car (59_madness.js calls this)
function bossPlayerHit() {
  if (!BOSS.on || BOSS.safeT > 0) return;
  BOSS.safeT = 1.5; BOSS.me--;
  bossBar();
  if (BOSS.me > 0) { toast(t('boss.hurt', { n: BOSS.me }), 2); return; }
  bossStop();
  BOSS.hp = 1;
  toast(t('boss.lost'), 4);
  warpFrom({ x: PL.x, z: PL.z });
  BOSS.at = null;
}
function bossWin() {
  BOSS.dying = 2.5; BOSS.wins++;
  localStorage.setItem('brezh.wins', BOSS.wins);
  bossStop();
  toast(t('boss.win', { n: BOSS.wins }), 5);
  tone(660, 0.4, 0.1, 'triangle'); tone(880, 0.4, 0.1, 'triangle', 0.18); tone(1320, 0.8, 0.1, 'triangle', 0.36);
}
function bossTick(dt) {
  const w = WEIRD.w;
  BOSS.hurtT -= dt; BOSS.safeT -= dt; BOSS.ramT -= dt;
  if (BOSS.dying > 0) {
    // it bursts apart from the feet up
    BOSS.dying -= dt;
    if (Math.random() < dt * 6) explode(BOSS.at.x + R_(8), Math.random() * 30, BOSS.at.z + R_(8), 1.2 + Math.random());
    for (let i = 0; i < 10; i++) emit(PART.add, BOSS.at.x + R_(9), Math.random() * 40, BOSS.at.z + R_(9), R_(6), 4 + Math.random() * 10, R_(6), 1.4, 1.2, 0.6, 0.3, 1, -1, 0.3);
    if (BOSS.dying <= 0) { BOSS.dying = 0; BOSS.rest = 150; BOSS.at = null; BOSS.hp = 1; }
    bossMark(false);
    return true;
  }
  if (BOSS.rest > 0) { BOSS.rest -= dt; bossMark(false); return false; }
  if (w < 0.5) { if (BOSS.on) bossStop(); BOSS.at = null; bossMark(false); return false; }
  bossHud();
  if (!BOSS.at || Math.hypot(BOSS.at.x - PL.x, BOSS.at.z - PL.z) > 700) {
    const D = 380 - 110 * w;
    // on a crossing, so the roads give an open way up to it and a clear throw
    BOSS.at = { x: Math.round((PL.x + SIL_DIR.x * D) / BLOCK) * BLOCK, z: Math.round((PL.z + SIL_DIR.z * D) / BLOCK) * BLOCK };
    if (!BOSS.said) { BOSS.said = true; toast(t('boss.anchor'), 4); }
  }
  const A = BOSS.at, d = Math.hypot(A.x - PL.x, A.z - PL.z);
  bossMark(d > 70 && !LOC.inSec, d);
  if (!BOSS.on && d < BOSS_FIGHT && !LOC.inSec && !BIG.b) bossStart();
  if (BOSS.on && (d > BOSS_FIGHT + 120 || LOC.inSec)) { bossStop(); toast(t('boss.fled'), 3); }
  if (!BOSS.on) return false;
  BOSS.t += dt;
  // snowballs: the body is a cone from 0.2 H at the feet to 0.07 H at the shoulders, the head a ball at 0.86 H
  const top = 0.78 * BOSS_H, hr = 0.075 * BOSS_H, hy = 0.86 * BOSS_H;
  for (const P of PHYS.props.values()) {
    if (!P.spec.thrown || P.dead) continue;
    const p = P.b.position, hd = Math.hypot(p.x - A.x, p.z - A.z);
    if (Math.hypot(hd, p.y - hy) < hr + 0.4) { P.dead = true; bossHurt(0.08, p.x, p.y, p.z, 'boss.head'); continue; }
    if (p.y < top && hd < (0.2 - 0.13 * p.y / top) * BOSS_H + 0.8) { P.dead = true; bossHurt(0.04, p.x, p.y, p.z, 'boss.hit'); }
  }
  if (!BOSS.on) return true;
  // its feet are solid: a car hitting them fast enough hurts it, on foot you are pushed out
  const foot = 0.2 * BOSS_H;
  if (DRIVE.car) {
    const b = DRIVE.car.b, hd = Math.hypot(b.position.x - A.x, b.position.z - A.z), sp = Math.hypot(b.velocity.x, b.velocity.z);
    if (hd < foot + 2.4 && BOSS.ramT <= 0) {
      BOSS.ramT = 1.2;
      knock(A.x, A.z, 12);
      if (sp > 6) bossHurt(Math.min(0.15, sp / 250), b.position.x, 2, b.position.z, 'boss.ram');
    }
  } else {
    const hd = Math.hypot(PL.x - A.x, PL.z - A.z);
    if (hd < foot + 0.5) { const s = (foot + 0.5) / (hd || 1); PL.x = A.x + (PL.x - A.x) * s; PL.z = A.z + (PL.z - A.z) * s; }
  }
  if (!BOSS.on) return true;
  // it gets angrier as it loses
  BOSS.atkT -= dt;
  if (BOSS.atkT <= 0 && !MAD.strike) {
    BOSS.atkT = Math.max(2.2, 5 - (1 - BOSS.hp) * 2.6);
    if (Math.random() < 0.6) strikeStart(true); else { dropSpawn(); if (BOSS.hp < 0.6) dropSpawn(); }
  }
  if (MAD.strike) strikeTick(dt);
  return true;
}
