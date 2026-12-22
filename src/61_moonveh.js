// ===== on the Moon: lunokhods and tanks to drive, robot tanks that land from the sky and hunt you =====
// no cannon here: a car is a point with a heading over moonG (the dust and the fallen houses), so ramps throw it,
// launch pads fling it high and walls stop it. Coordinates are local to the Moon group, like in 61_moon.
const MV = { list: [], shells: [], cur: null, near: null, t: 10, kills: 0, said: false, cam: new THREE.Vector3(), res: null, hitT: 0, pk: [0, 0] };
const MV_SPEC = {
  rover: { vmax: 15, acc: 7, turn: 1.8, r: 1.7, hop: 7, cam: 7 },
  tank: { vmax: 10, acc: 5, turn: 1.2, r: 2.3, hop: 4, cam: 9 },
  robot: { vmax: 7, acc: 4, turn: 1.0, r: 2.3, hop: 4, cam: 9 }
};
const _mvd = new THREE.Vector3(), _mvc = new THREE.Vector3();
const mvWrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function mvRes() {
  if (MV.res) return MV.res;
  // the Moon has no lamp for them: they glow a little in their own colour, metal kept low (no reflections here)
  const m = (o) => { const M = std(Object.assign({ roughness: 0.5, fog: false }, o)); M.metalness = Math.min(M.metalness, 0.25); if (!o.emissive) M.emissive.copy(M.color).multiplyScalar(0.45); return M; };
  return (MV.res = {
    silver: m({ color: 0xc8ccd4, metalness: 0.7, roughness: 0.35 }),
    gold: m({ color: 0xd8b060, metalness: 0.8, roughness: 0.3 }),
    dark: m({ color: 0x2a2c30, roughness: 0.8 }),
    panel: m({ color: 0x1a3a8a, metalness: 0.4, roughness: 0.3, emissive: 0x08143a }),
    eye: m({ color: 0x80f0ff, emissive: 0x40c0ff, emissiveIntensity: 1.5 }),
    white: m({ color: 0xe8ecf0, roughness: 0.55 }),
    blue: m({ color: 0x2a5ad0, roughness: 0.5 }),
    robot: m({ color: 0x4a4e58, metalness: 0.6, roughness: 0.45 }),
    red: m({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 2 }),
    burnt: m({ color: 0x141210, roughness: 1 }),
    shellP: new THREE.MeshBasicMaterial({ color: 0xffe070, fog: false }),
    shellR: new THREE.MeshBasicMaterial({ color: 0xff4030, fog: false }),
    shellG: new THREE.SphereGeometry(0.3, 10, 8)
  });
}
// models look along local -z, the same way the player does at yaw 0
function mvModel(V) {
  const R = mvRes(), g = new THREE.Group();
  V.wh = [];
  if (V.kind === 'rover') {
    for (const sx of [-1.05, 1.05]) for (const sz of [-1.1, -0.37, 0.37, 1.1]) {
      const w = new THREE.Group(); w.position.set(sx, 0.38, sz); g.add(w); V.wh.push(w);
      cyl(0.38, 0.38, 0.22, R.dark, 0, 0, 0, w, 14).rotation.z = Math.PI / 2;
      cyl(0.16, 0.16, 0.26, R.silver, 0, 0, 0, w, 8).rotation.z = Math.PI / 2;
    }
    box(1.9, 0.14, 2.7, R.dark, 0, 0.62, 0, g);
    cyl(0.95, 0.8, 0.7, R.silver, 0, 1.02, 0, g, 22).scale.z = 1.25;
    // the lid with the solar panel is open up and back, as on the real one
    const lid = new THREE.Group(); lid.position.set(0, 1.38, 1.0); lid.rotation.x = -0.9; g.add(lid);
    cyl(1.0, 1.0, 0.05, R.gold, 0, 0, 1.0, lid, 22); cyl(0.96, 0.96, 0.02, R.panel, 0, 0.035, 1.0, lid, 22);
    cyl(0.02, 0.02, 1.3, R.silver, 0.55, 2.0, -0.4, g, 5); cyl(0, 0.12, 0.2, R.silver, 0.55, 2.7, -0.4, g, 8);
    for (const sx of [-0.3, 0.3]) box(0.18, 0.13, 0.1, R.eye, sx, 1.08, -1.2, g);
  } else {
    const robot = V.kind === 'robot', hull = robot ? R.robot : R.white;
    for (const sx of [-1.25, 1.25]) {
      box(0.7, 0.8, 4.4, R.dark, sx, 0.42, 0, g);
      for (let i = 0; i < 5; i++) cyl(0.3, 0.3, 0.74, R.silver, sx, 0.35, -1.6 + i * 0.8, g, 10).rotation.z = Math.PI / 2;
    }
    box(1.9, 0.7, 4.0, hull, 0, 0.95, 0, g);
    box(1.9, 0.45, 0.9, hull, 0, 0.95, -2.15, g).rotation.x = 0.55;
    if (!robot) box(1.92, 0.12, 4.02, R.blue, 0, 1.12, 0, g);
    const tur = new THREE.Group(); tur.position.set(0, 1.3, 0.3); g.add(tur); V.tur = tur;
    cyl(0.85, 1.05, 0.62, hull, 0, 0.31, 0, tur, 18);
    cyl(0.1, 0.13, 3.0, R.dark, 0, 0.35, -1.9, tur, 10).rotation.x = Math.PI / 2;
    box(0.32, 0.32, 0.4, R.dark, 0, 0.35, -3.35, tur);
    if (robot) {
      hat(tur, 0, 0.66, 0, 0.72, 0, -0.1); box(0.9, 0.22, 0.12, R.red, 0, 0.42, -0.86, tur);
      cyl(0.02, 0.02, 1.0, R.silver, 0.5, 1.0, 0.4, tur, 5);
      V.lamp = box(0.16, 0.16, 0.16, R.red, 0.5, 1.55, 0.4, tur);
    }
  }
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return g;
}
function mvAdd(kind, x, z, yaw, own) {
  const V = { kind, own, x, z, y: moonG(x, z, 400), yaw, v: 0, vy: 0, kx: 0, kz: 0, ground: true, pitch: 0, roll: 0, turYaw: 0, cd: 2 + Math.random() * 2, hp: 6, slopeV: 0, boost: 0, boostCd: 0, frozen: 0, bumpT: 0, ai: { t: 0, x, z } };
  V.g = mvModel(V); MAD.moon.g.add(V.g);
  V.it = { label: () => t(`moon.enter_${kind}`), act: () => mvEnter(V) };
  MV.list.push(V); mvPlace(V);
  return V;
}
function mvPlace(V) {
  V.g.position.set(V.x, V.y, V.z); V.g.rotation.set(V.pitch, V.yaw, V.roll, 'YXZ');
  if (V.tur) V.tur.rotation.y = V.turYaw;
}
// three to drive next to the landing site, a few more roam the Moon on their own
function mvSeed() {
  if (MV.list.length) return;
  mvAdd('rover', -9, 7, 0.6, 'free'); mvAdd('tank', -14, -9, 2.2, 'free'); mvAdd('rover', 11, 12, -0.8, 'free');
  for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = 60 + Math.random() * 120; mvAdd('rover', Math.cos(a) * r, Math.sin(a) * r, Math.random() * 6.28, 'free').wander = true; }
  MV.t = 10;
}
function mvBump(V) {
  if (Math.abs(V.v) > 5) {
    const x = MOON.x + V.x, z = MOON.z + V.z;
    burst(x, MOON.y + V.y + 1, z, 20, 'spark', 1.2); noiseBurst(0.3, 300, 1, 0.25, 'lowpass', 80);
    if (V === MV.cur) PHYS.shake = Math.min(1.2, PHYS.shake + 0.4);
  }
  V.v *= -0.3; V.kx *= -0.3; V.kz *= -0.3;
  if (V !== MV.cur) V.bumpT = 0.9;
}
function mvLand(V, gy) {
  if (V.vy < -4) {
    const x = MOON.x + V.x, y = MOON.y + gy, z = MOON.z + V.z, k = Math.min(1, -V.vy / 20);
    for (let i = 0; i < 30 + 40 * k; i++) { const a = Math.random() * 6.28, s = 2 + Math.random() * 6 * k; emit(PART.soft, x + Math.cos(a), y + 0.3, z + Math.sin(a), Math.cos(a) * s, 0.5 + Math.random() * 2, Math.sin(a) * s, 1.5 + Math.random(), 0.6 + Math.random() * 0.8, 0.75, 0.76, 0.8, 0.3, 1.5, 0.6); }
    noiseBurst(0.5, 160, 1, 0.3 * k + 0.1, 'lowpass', 50);
    if (V === MV.cur) PHYS.shake = Math.min(1.2, PHYS.shake + 0.6 * k);
  }
  V.y = gy; V.vy = 0; V.ground = true; V.slopeV = 0;
}
function mvMove(V, thr, st, dt) {
  const S = MV_SPEC[V.kind], vmax = S.vmax * (V.boost > 0 ? 1.8 : 1);
  V.boost -= dt; V.boostCd -= dt;
  if (V.ground) {
    const dv = thr * vmax - V.v, a = (thr ? S.acc : S.acc * 0.5) * (V.v * dv < 0 ? 2 : 1);
    V.v += clamp(dv, -a * dt, a * dt);
    const k = V.kind === 'rover' ? clamp(Math.abs(V.v) / 4, 0.3, 1) : 1;
    V.yaw -= st * S.turn * k * dt * (V.v < -0.5 ? -1 : 1);
  } else V.yaw -= st * 0.6 * dt;
  const fx = -Math.sin(V.yaw), fz = -Math.cos(V.yaw), mx = fx * V.v + V.kx, mz = fz * V.v + V.kz;
  const n = Math.max(1, Math.ceil(Math.hypot(mx, mz) * dt / 0.5)), sg = V.v >= 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const nx = V.x + mx * dt / n, nz = V.z + mz * dt / n, px = nx + fx * S.r * 0.7 * sg, pz = nz + fz * S.r * 0.7 * sg;
    if (mhInside(nx, V.y + 0.9, nz) || mhInside(px, V.y + 0.9, pz) || Math.hypot(nx, nz) > MOON.R - 3) { mvBump(V); break; }
    V.x = nx; V.z = nz;
  }
  const dk = Math.exp(-dt * (V.ground ? 2.5 : 0.2)); V.kx *= dk; V.kz *= dk;
  const gy = moonG(V.x, V.z, V.y + 1.2);
  if (V.ground) {
    // the ground drops away faster than gravity pulls: off a ramp, the car keeps the climb it had
    if (gy < V.y - 0.3) { V.ground = false; V.vy = V.slopeV * 1.15; }
    else { V.slopeV += (clamp((gy - V.y) / dt, -15, 15) - V.slopeV) * Math.min(1, dt * 12); V.y = gy; }
  }
  if (!V.ground) {
    V.vy -= 1.62 * dt; V.y += V.vy * dt;
    if (V.vy > 0 && mhInside(V.x, V.y + 1.6, V.z)) V.vy = 0;
    if (V.y <= gy && V.vy <= 0) mvLand(V, gy);
  }
  if (V.ground) for (const H of MH.list) {
    if (H.pad && Math.hypot(V.x - H.p.x, V.z - H.p.z) < 3.4 && V.y > H.p.y + H.h.y - 2) {
      V.vy = 22; V.ground = false; tone(300, 0.5, 0.08, 'triangle'); tone(600, 0.6, 0.06, 'triangle', 0.1);
      if (V === MV.cur) toast(t('moon.pad'), 2);
      break;
    }
  }
  // lean with the ground under the wheels, nose follows the flight in the air
  let pT, rT;
  if (V.ground) {
    const c = Math.cos(V.yaw), s = Math.sin(V.yaw), L = 1.4, W = 1.0, y0 = V.y + 1.2;
    const gF = moonG(V.x - s * L, V.z - c * L, y0), gB = moonG(V.x + s * L, V.z + c * L, y0);
    const gR = moonG(V.x + c * W, V.z - s * W, y0), gL = moonG(V.x - c * W, V.z + s * W, y0);
    pT = clamp(Math.atan2(gF - gB, 2 * L), -0.45, 0.45); rT = clamp(Math.atan2(gR - gL, 2 * W), -0.45, 0.45);
  } else { pT = clamp(V.vy * 0.03, -0.5, 0.5); rT = V.roll * 0.98; }
  const lk = Math.min(1, dt * 8); V.pitch += (pT - V.pitch) * lk; V.roll += (rT - V.roll) * lk;
  for (const w of V.wh) w.rotation.x -= V.v * dt / 0.38;
  if (V.ground && Math.abs(V.v) > 3 && Math.random() < dt * 14) {
    const x = MOON.x + V.x - fx * 1.6 * sg + R_(0.8), z = MOON.z + V.z - fz * 1.6 * sg + R_(0.8);
    emit(PART.soft, x, MOON.y + V.y + 0.2, z, -fx * V.v * 0.15 + R_(0.6), 0.4 + Math.random(), -fz * V.v * 0.15 + R_(0.6), 1.4 + Math.random(), 0.4 + Math.random() * 0.4, 0.75, 0.76, 0.8, 0.3, 1.5, 0.6);
  }
  mvPlace(V);
}
function mvHud(on, V) {
  if (on) {
    $('speed').style.display = 'block'; $('jumpBtn').textContent = t('moon.hop'); $('useBtn').textContent = t('cars.vyyti');
    $('ballBtn').textContent = t(V.kind === 'tank' ? 'cars.fire' : 'moon.boost');
  } else {
    camera.fov = 70; camera.updateProjectionMatrix();
    $('speed').style.display = 'none'; $('jumpBtn').textContent = t('ui.jump'); $('useBtn').textContent = t('ui.use'); $('ballBtn').textContent = t('ui.ball');
    loopSound('engine', false);
  }
}
function mvEnter(V) {
  if (MV.cur || V.own !== 'free' || V.dead || MAD.mode !== 'moon') return;
  MV.cur = V; V.own = 'me'; V.wander = false; MV.near = null; hover = null;
  MV.cam.copy(camera.position); PL.yaw = 0; PL.pitch = -0.12;
  mvHud(true, V);
  sfx('door'); tone(300, 0.2, 0.06, 'square'); tone(450, 0.2, 0.06, 'square', 0.12);
  toast(t(`moon.drive_${V.kind}`), 5);
}
function mvExit() {
  const V = MV.cur; if (!V) return;
  const c = Math.cos(V.yaw), s = Math.sin(V.yaw);
  let x = V.x + c * 2.8, z = V.z - s * 2.8;
  for (const side of [2.8, -2.8, 4.2, -4.2]) {
    const ax = V.x + c * side, az = V.z - s * side;
    if (!mhInside(ax, moonG(ax, az, V.y + 1.5) + 0.8, az)) { x = ax; z = az; break; }
  }
  MV.cur = null; V.own = 'free'; V.v *= 0.3;
  tp(MOON.x + x, MOON.y + moonG(x, z, V.y + 1.5), MOON.z + z, V.yaw, 0); PL.ground = true;
  mvHud(false);
  sfx('door');
}
function mvHop() {
  const V = MV.cur; if (!V || !V.ground || paused) return;
  V.vy = MV_SPEC[V.kind].hop; V.ground = false;
  burst(MOON.x + V.x, MOON.y + V.y + 0.2, MOON.z + V.z, 25, 'dust', 1.2); tone(220, 0.3, 0.08, 'triangle');
}
// F: the tank fires, the lunokhod lights its rocket and leaps forward
function mvFire() {
  const V = MV.cur; if (!V || paused) return;
  if (V.kind === 'tank') {
    if (V.cd > 0) return;
    V.cd = 0.9;
    // the chase camera looks down at the hull: the barrel is level at the default pitch, dragging up lifts it
    const a = V.yaw + V.turYaw, el = clamp(0.015 + (PL.pitch + 0.12) * 0.8, -0.1, 0.85);
    mvShell(V, _mvd.set(-Math.sin(a), el, -Math.cos(a)).normalize().multiplyScalar(55), 'me');
    V.v -= 1.5;
    PHYS.shake = Math.min(1.2, PHYS.shake + 0.5);
    noiseBurst(0.7, 140, 1, 0.6, 'lowpass', 80); tone(60, 0.5, 0.2, 'sine');
  } else {
    if (V.boostCd > 0) return;
    V.boost = 1.4; V.boostCd = 3; V.v = Math.max(V.v, 6) + 8;
    if (V.ground) { V.vy = 2.5; V.ground = false; }
    noiseBurst(0.9, 900, 1, 0.25, 'bandpass', 300);
  }
}
function mvShell(V, vel, own) {
  const R = mvRes();
  V.tur.updateWorldMatrix(true, false);
  const p = V.tur.localToWorld(new THREE.Vector3(0, 0.35, -3.6)).sub(MAD.moon.g.position);
  const m = new THREE.Mesh(R.shellG, own === 'me' ? R.shellP : R.shellR); m.position.copy(p); MAD.moon.g.add(m);
  MV.shells.push({ p, v: vel.clone(), own, from: V, m, t: 0 });
  const x = MOON.x + p.x, y = MOON.y + p.y, z = MOON.z + p.z, d = vel.clone().normalize();
  for (let i = 0; i < 24; i++) emit(PART.soft, x, y, z, d.x * 6 + R_(2), d.y * 6 + R_(2), d.z * 6 + R_(2), 1.2, 0.6, 0.6, 0.6, 0.62, -0.3, 1.5, 1.2);
  for (let i = 0; i < 16; i++) emit(PART.add, x, y, z, d.x * 14 + R_(3), d.y * 14 + R_(3), d.z * 14 + R_(3), 0.2, 0.4, 1, own === 'me' ? 0.8 : 0.3, 0.2, 0, 2);
  if (own !== 'me') noiseBurst(0.5, 180, 1, 0.3 * Math.max(0.2, 1 - Math.hypot(PL.x - x, PL.z - z) / 90), 'lowpass', 70);
}
function mvKnockAll(p, r, k, skip) {
  for (const V of MV.list) {
    if (V === skip) continue;
    const dx = V.x - p.x, dz = V.z - p.z, d = Math.hypot(dx, dz);
    if (d > r || Math.abs(V.y + 1 - p.y) > r) continue;
    const f = (1 - d / r) * k, l = d || 1;
    V.kx += dx / l * f; V.kz += dz / l * f; V.vy = Math.max(V.vy, f * 0.8); V.ground = false;
  }
}
function mvBoom(S) {
  const p = S.p, x = MOON.x + p.x, y = MOON.y + p.y, z = MOON.z + p.z;
  explode(x, y - 0.3, z, 0.6);
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, s = 3 + Math.random() * 7; emit(PART.soft, x, y + 0.3, z, Math.cos(a) * s, 1 + Math.random() * 4, Math.sin(a) * s, 2 + Math.random(), 0.8 + Math.random(), 0.75, 0.76, 0.8, 0.3, 1.5, 0.6); }
  if (S.own === 'me') {
    for (const V of MV.list) {
      if (V.kind !== 'robot' || V.dead) continue;
      const d = Math.hypot(V.x - p.x, V.y + 1 - p.y, V.z - p.z);
      if (d < 5) mvHurt(V, d < 2.8 ? 6 : 3, 'kill');
    }
    alBoom(p);
    mvKnockAll(p, 6, 7, MV.cur);
  } else {
    mvKnockAll(p, 6, 7, S.from);
    const lx = PL.x - MOON.x, lz = PL.z - MOON.z, d = Math.hypot(lx - p.x, lz - p.z);
    if (d < 5 && Math.abs(PL.y - MOON.y + 1 - p.y) < 5) {
      const l = d || 1;
      if (!MV.cur) { PL.vy = 6; PL.ground = false; MV.pk[0] = (lx - p.x) / l * 6; MV.pk[1] = (lz - p.z) / l * 6; }
      PHYS.shake = Math.min(1.4, PHYS.shake + 0.8);
      if (MV.hitT <= 0) { MV.hitT = 3; toast(t('moon.hit'), 2); }
    }
  }
}
function mvHurt(V, dmg, how) {
  if (V.kind !== 'robot' || V.dead) return;
  V.hp -= dmg;
  burst(MOON.x + V.x, MOON.y + V.y + 1.5, MOON.z + V.z, 30, 'spark', 1.5);
  if (V.hp <= 0) mvKill(V, how);
}
function mvKill(V, how) {
  V.dead = true; V.deadT = 10; V.v = 0;
  const R = mvRes(); V.g.traverse(o => { if (o.isMesh) o.material = R.burnt; });
  explode(MOON.x + V.x, MOON.y + V.y, MOON.z + V.z, 1.3);
  V.vy = 7; V.ground = false;
  MV.kills++;
  toast(t(`moon.robot_${how}`, { n: MV.kills }), 2.5);
}
function mvRemove(V) {
  MAD.moon.g.remove(V.g);
  V.g.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  MV.list.splice(MV.list.indexOf(V), 1);
}
// damage from the weapons on foot (rockets): world coordinates, as weaponHit gets them
function mvHit(x, y, z, r, dmg) {
  if (MAD.mode !== 'moon') return 0;
  let n = 0;
  for (const V of [...MV.list]) {
    if (V.kind !== 'robot' || V.dead) continue;
    if (Math.hypot(MOON.x + V.x - x, MOON.y + V.y + 1 - y, MOON.z + V.z - z) < r + 2) { mvHurt(V, dmg, 'kill'); n++; }
  }
  return n;
}
function mvRocketHit(p) {
  const lx = p.x - MOON.x, ly = p.y - MOON.y, lz = p.z - MOON.z;
  if (ly <= moonG(lx, lz, ly + 0.5) + 0.05 || mhInside(lx, ly, lz)) return true;
  return alNear(lx, ly, lz, 0.5) || MV.list.some(V => V.kind === 'robot' && !V.dead && Math.hypot(lx - V.x, ly - V.y - 1, lz - V.z) < 2.3);
}
function mvFreezeRay(ox, oy, oz, dx, dy, dz, len, dt) {
  if (MAD.mode !== 'moon') return;
  for (const V of MV.list) {
    if (V.kind !== 'robot' || V.dead) continue;
    const px = MOON.x + V.x - ox, py = MOON.y + V.y + 1 - oy, pz = MOON.z + V.z - oz, s = px * dx + py * dy + pz * dz;
    if (s > 0 && s < len && Math.hypot(px - dx * s, py - dy * s, pz - dz * s) < 2.5) V.frozen = 2.5;
  }
}
// a robot tank comes down on retro rockets somewhere around you
function mvSpawnRobot() {
  const lx = PL.x - MOON.x, lz = PL.z - MOON.z;
  for (let k = 0; k < 20; k++) {
    const a = Math.random() * 6.28, r = 70 + Math.random() * 50, x = lx + Math.cos(a) * r, z = lz + Math.sin(a) * r;
    if (Math.hypot(x, z) > MOON.R - 25) continue;
    const V = mvAdd('robot', x, z, Math.atan2(x - lx, z - lz), 'robot');
    V.y += 150; V.vy = -30; V.ground = false; V.drop = true; V.cd = 4;
    if (!MV.said) { MV.said = true; toast(t('moon.robots'), 5); }
    return V;
  }
  return null;
}
function mvTarget() {
  if (MV.cur) return MV.cur;
  return { x: PL.x - MOON.x, y: PL.y - MOON.y, z: PL.z - MOON.z };
}
function mvAI(V, dt) {
  if (V.drop) {
    const gap = V.y - moonG(V.x, V.z, V.y + 1);
    if (gap < 28 && V.vy < -6) V.vy += 36 * dt;
    for (let i = 0; i < 3; i++) emit(PART.add, MOON.x + V.x + R_(1.2), MOON.y + V.y - 0.2, MOON.z + V.z + R_(1.2), R_(1), -10 - Math.random() * 8, R_(1), 0.4, 0.5, 1, 0.6, 0.2, 0, 2);
    mvMove(V, 0, 0, dt);
    if (V.ground) V.drop = false;
    return;
  }
  if (V.frozen > 0) {
    V.frozen -= dt; mvMove(V, 0, 0, dt);
    if (Math.random() < dt * 20) emit(PART.add, MOON.x + V.x + R_(1.5), MOON.y + V.y + 1 + R_(1), MOON.z + V.z + R_(1.5), 0, 0.5, 0, 0.6, 0.15, 0.55, 0.85, 1, 0, 1);
    return;
  }
  const T = mvTarget(), dx = T.x - V.x, dz = T.z - V.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz);
  let thr = d > 120 ? 0 : d > 32 ? 0.9 : d < 16 ? -0.5 : 0, st = -clamp(mvWrap(want - V.yaw) * 2, -1, 1);
  if (V.bumpT > 0) { V.bumpT -= dt; thr = -0.6; st = 1; }
  mvMove(V, thr, st, dt);
  const te = mvWrap(want - V.yaw - V.turYaw); V.turYaw += clamp(te, -1.5 * dt, 1.5 * dt);
  if (V.lamp) V.lamp.visible = Math.sin(TT * 8 + V.x) > 0;
  V.cd -= dt;
  if (V.cd <= 0 && d < 75 && Math.abs(te) < 0.12) {
    V.cd = 3.2 + Math.random() * 2;
    // a slow lob that lands where the target is now, give or take a little
    V.tur.updateWorldMatrix(true, false);
    const p = V.tur.localToWorld(_mvc.set(0, 0.35, -3.6)).sub(MAD.moon.g.position);
    const tx = T.x + R_(3), tz = T.z + R_(3), hx = tx - p.x, hz = tz - p.z, D = Math.hypot(hx, hz) || 1, hs = 30, tm = D / hs;
    const vy = (T.y + 1 - p.y + 0.5 * 1.62 * tm * tm) / tm;
    mvShell(V, _mvd.set(hx / D * hs, vy, hz / D * hs), 'robot');
  }
}
function mvWander(V, dt) {
  const lx = PL.x - MOON.x, lz = PL.z - MOON.z;
  V.ai.t -= dt;
  if (V.ai.t <= 0 || Math.hypot(V.ai.x - V.x, V.ai.z - V.z) < 6) { const a = Math.random() * 6.28, r = 30 + Math.random() * 200; V.ai.x = Math.cos(a) * r; V.ai.z = Math.sin(a) * r; V.ai.t = 15; }
  const near = !MV.cur && Math.hypot(lx - V.x, lz - V.z) < 9;
  const want = Math.atan2(-(V.ai.x - V.x), -(V.ai.z - V.z));
  let thr = near ? 0 : 0.45, st = -clamp(mvWrap(want - V.yaw) * 2, -1, 1);
  if (V.bumpT > 0) { V.bumpT -= dt; thr = -0.5; st = 1; }
  mvMove(V, thr, st, dt);
}
function mvDrive(dt) {
  const V = MV.cur, S = MV_SPEC[V.kind];
  let thr = 0, st = 0;
  if (keys.KeyW || keys.ArrowUp) thr += 1; if (keys.KeyS || keys.ArrowDown) thr -= 1;
  if (keys.KeyA || keys.ArrowLeft) st -= 1; if (keys.KeyD || keys.ArrowRight) st += 1;
  thr -= joy.y; st += joy.x; st *= mir();
  mvMove(V, clamp(thr, -1, 1), clamp(st, -1, 1), dt);
  V.cd -= dt;
  if (V.kind === 'tank') {
    camera.getWorldDirection(_mvd);
    const e = mvWrap(Math.atan2(-_mvd.x, -_mvd.z) - V.yaw - V.turYaw);
    V.turYaw += clamp(e, -2.4 * dt, 2.4 * dt); V.tur.rotation.y = V.turYaw;
  }
  if (V.boost > 0) for (let i = 0; i < 4; i++) {
    const fx = -Math.sin(V.yaw), fz = -Math.cos(V.yaw);
    emit(PART.add, MOON.x + V.x - fx * 1.5 + R_(0.2), MOON.y + V.y + 1.1, MOON.z + V.z - fz * 1.5 + R_(0.2), -fx * 8 + R_(0.6), R_(0.5), -fz * 8 + R_(0.6), 0.25, 0.3, 1, 0.6, 0.2, 0, 2);
  }
  PL.x = MOON.x + V.x; PL.z = MOON.z + V.z; PL.y = MOON.y + V.y; PL.vy = 0; PL.ground = true; PL.eye = PL.y + EYE;
  // chase camera; with the tank the mouse aims, so it does not swing back behind the hull
  if (V.kind !== 'tank' && !drag) PL.yaw *= Math.exp(-dt * 1.6);
  const a = V.yaw + PL.yaw, fx = -Math.sin(a), fz = -Math.cos(a), tx = PL.x, ty = PL.y + 1.2, tz = PL.z;
  let dist = S.cam + Math.min(2.5, Math.abs(V.v) / 6), wx = 0, wy = 0, wz = 0;
  for (let k = 0; k < 8; k++) {
    wx = tx - fx * dist; wz = tz - fz * dist; wy = ty + 2.6 - PL.pitch * 4;
    if (!mhInside(wx - MOON.x, wy - MOON.y, wz - MOON.z)) break;
    dist *= 0.75;
  }
  wy = Math.max(wy, MOON.y + moonG(wx - MOON.x, wz - MOON.z, wy - MOON.y + 1) + 0.6);
  MV.cam.lerp(_mvc.set(wx, wy, wz), 1 - Math.exp(-dt * 7));
  const sh = PHYS.shake * PHYS.shake * 0.35;
  camera.position.copy(MV.cam).add(_mvc.set(R_(sh), R_(sh), R_(sh)));
  camera.lookAt(tx + fx * 3, ty + 0.6, tz + fz * 3);
  camera.fov = 70 + Math.min(18, Math.abs(V.v) * 0.8); camera.updateProjectionMatrix();
  $('speed').innerHTML = Math.round(Math.abs(V.v) * 3.6) + '<small>' + t('cars.kmh') + '</small>' + (MV.kills ? '<div class="smash">' + t('moon.kills', { n: MV.kills }) + '</div>' : '');
  loopSound('engine', true, { osc: 'sawtooth', f: 45, gain: 0.03 });
  const L = AU.loops.engine;
  if (L && AU.ctx) L.src.frequency.setTargetAtTime(40 + Math.abs(V.v) * 5 + Math.abs(thr) * 15, AU.ctx.currentTime, 0.06);
}
// a house that lands on a car puts it on its roof; a robot under it is done for
function mvHouseLanded() {
  for (const V of [...MV.list]) {
    if (!mhInside(V.x, V.y + 0.5, V.z) && !mhInside(V.x, V.y + 1.5, V.z)) continue;
    V.y = moonG(V.x, V.z, 400); V.vy = 2; V.ground = false;
    if (V.kind === 'robot' && !V.dead) mvKill(V, 'house');
    else if (V === MV.cur) toast(t('moon.on_top'), 3);
  }
}
function mvTick(dt) {
  MV.hitT -= dt;
  MV.t -= dt;
  if (MV.t <= 0) {
    MV.t = 14 + Math.random() * 10;
    if (MV.list.filter(V => V.kind === 'robot' && !V.dead).length < 3) mvSpawnRobot();
  }
  for (const V of [...MV.list]) {
    if (V.dead) {
      mvMove(V, 0, 0, dt); V.deadT -= dt;
      if (Math.random() < dt * 12) emit(PART.soft, MOON.x + V.x + R_(0.8), MOON.y + V.y + 1.5, MOON.z + V.z + R_(0.8), R_(0.4), 1.2 + Math.random(), R_(0.4), 3, 0.8 + Math.random() * 0.6, 0.15, 0.14, 0.15, -0.3, 0.8, 1.4);
      if (V.deadT <= 0) mvRemove(V);
      continue;
    }
    if (V === MV.cur) continue;
    if (V.kind === 'robot') mvAI(V, dt);
    else if (V.wander) mvWander(V, dt);
    else if (!(V.ground && Math.abs(V.v) < 0.01 && Math.abs(V.kx) + Math.abs(V.kz) < 0.01)) mvMove(V, 0, 0, dt);
  }
  // cars push each other apart; driving fast into a robot, or landing on it, crushes it
  for (let i = 0; i < MV.list.length; i++) for (let j = i + 1; j < MV.list.length; j++) {
    const A = MV.list[i], B = MV.list[j], dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 0.01;
    const rr = (MV_SPEC[A.kind].r + MV_SPEC[B.kind].r) * 0.8;
    if (d >= rr || Math.abs(A.y - B.y) > 2.5) continue;
    for (const [me, it] of [[A, B], [B, A]]) {
      if (me === MV.cur && it.kind === 'robot' && !it.dead && (Math.abs(me.v) > 8 || me.vy < -4)) mvHurt(it, 6, 'crush');
    }
    const o = (rr - d) / 2;
    A.x -= dx / d * o; A.z -= dz / d * o; B.x += dx / d * o; B.z += dz / d * o;
    if (Math.abs(A.v) + Math.abs(B.v) > 6) noiseBurst(0.25, 400, 1, 0.2, 'lowpass', 100);
    A.v *= 0.5; B.v *= 0.5;
    mvPlace(A); mvPlace(B);
  }
  for (let i = MV.shells.length - 1; i >= 0; i--) {
    const S = MV.shells[i]; S.t += dt;
    let hit = false;
    const lx = PL.x - MOON.x, ly = PL.y - MOON.y, lz = PL.z - MOON.z;
    for (let k = 0; k < 3 && !hit; k++) {
      S.v.y -= 1.62 * dt / 3; S.p.addScaledVector(S.v, dt / 3);
      if (S.p.y <= moonG(S.p.x, S.p.z, S.p.y + 0.5) || mhInside(S.p.x, S.p.y, S.p.z)) hit = true;
      else if (MV.list.some(V => V !== S.from && !V.dead && Math.hypot(S.p.x - V.x, S.p.y - V.y - 1, S.p.z - V.z) < MV_SPEC[V.kind].r)) hit = true;
      else if (S.own === 'me' && alNear(S.p.x, S.p.y, S.p.z, 0.3)) hit = true;
      else if (S.own === 'robot' && !MV.cur && Math.hypot(S.p.x - lx, S.p.y - ly - 1, S.p.z - lz) < 1.3) hit = true;
    }
    S.m.position.copy(S.p);
    const red = S.own === 'robot';
    for (let k = 0; k < 2; k++) emit(PART.add, MOON.x + S.p.x + R_(0.1), MOON.y + S.p.y + R_(0.1), MOON.z + S.p.z + R_(0.1), R_(0.4), R_(0.4), R_(0.4), 0.4, 0.35, 1, red ? 0.3 : 0.8, red ? 0.15 : 0.3, 0, 1.4);
    if (hit || S.t > 7) { MV.shells.splice(i, 1); MAD.moon.g.remove(S.m); mvBoom(S); }
  }
  if (MV.cur) { MV.near = null; return; }
  // on foot: thrown by a shell, pushed out of the cars, and the nearest free one offers a seat
  const lx = PL.x - MOON.x, lz = PL.z - MOON.z, ly = PL.y - MOON.y;
  if (Math.abs(MV.pk[0]) + Math.abs(MV.pk[1]) > 0.05) {
    const nx = PL.x + MV.pk[0] * dt, nz = PL.z + MV.pk[1] * dt;
    if (!mhBlocked(nx, nz, PL.y)) { PL.x = nx; PL.z = nz; }
    const k = Math.exp(-dt * (PL.ground ? 4 : 0.5)); MV.pk[0] *= k; MV.pk[1] *= k;
  }
  let best = null, bd = 1e9;
  for (const V of MV.list) {
    const d = Math.hypot(lx - V.x, lz - V.z), r = MV_SPEC[V.kind].r;
    if (d < r * 0.85 && ly > V.y - 1 && ly < V.y + 2) { const l = d || 1; PL.x = MOON.x + V.x + (lx - V.x) / l * r * 0.85; PL.z = MOON.z + V.z + (lz - V.z) / l * r * 0.85; }
    if (V.own === 'free' && !V.dead && d < r + 2.2 && Math.abs(ly - V.y) < 3 && d < bd) { bd = d; best = V; }
  }
  MV.near = best;
}
function mvLeave() {
  if (MV.cur) { MV.cur.own = 'free'; MV.cur = null; mvHud(false); }
  MV.near = null;
  for (const S of MV.shells) MAD.moon.g.remove(S.m);
  MV.shells.length = 0;
}
