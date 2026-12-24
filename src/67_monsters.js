// ===== monsters of the strange zone: evil snowmen walk, shadows fly and swoop, snow blobs hop at you =====
// no bodies in cannon: they walk on the same surfaces and walls as the player and are hit by distance checks
const MON = { list: [], t: 6, kills: +(localStorage.getItem('brezh.kills') || 0), res: null, hitT: 0, said: false };
const MON_T = {
  snowman: { hp: 3, sp: 2.4, r: 0.9, cy: 1.4 },
  shadow: { hp: 2, sp: 6.5, r: 0.8, cy: 0 },
  blob: { hp: 4, sp: 3, r: 1.1, cy: 0.8 },
  knight: { hp: 4, sp: 2.7, r: 0.75, cy: 1.2 }
};
function monRes() {
  if (MON.res) return MON.res;
  const R = {
    snow: std({ color: 0xeef2fa, roughness: 0.9 }), coal: std({ color: 0x151515, roughness: 0.8 }), carrot: std({ color: 0xe0661a, roughness: 0.7 }),
    stick: std({ color: 0x4a3220, roughness: 0.9 }), blob: std({ color: 0x9fd4ff, roughness: 0.35, emissive: 0x103050 }),
    eye: new THREE.MeshBasicMaterial({ color: 0xff3020 }), shade: new THREE.MeshBasicMaterial({ color: 0x0a0612, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false }),
    ice: new THREE.MeshStandardMaterial({ color: 0xa8e4ff, transparent: true, opacity: 0.45, roughness: 0.1, emissive: 0x2a6a90 }),
    sph: new THREE.SphereGeometry(1, 16, 12), cone: new THREE.ConeGeometry(0.1, 0.5, 8).rotateX(Math.PI / 2), cylG: new THREE.CylinderGeometry(0.04, 0.05, 1, 6),
    wing: new THREE.PlaneGeometry(1.6, 0.9), box: new THREE.BoxGeometry(1, 1, 1)
  };
  for (const k in R) if (R[k].isMaterial) bendMat(R[k]);
  MON.res = R;
  return R;
}
function monBuild(kind) {
  const R = monRes(), g = new THREE.Group(), parts = {};
  const ball = (m, r, x, y, z, p = g) => { const o = new THREE.Mesh(R.sph, m); o.scale.setScalar(r); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  if (kind === 'snowman') {
    ball(R.snow, 0.85, 0, 0.8, 0); ball(R.snow, 0.62, 0, 1.95, 0);
    parts.head = ball(R.snow, 0.45, 0, 2.85, 0);
    for (const s of [-1, 1]) ball(R.eye, 0.08, s * 0.17, 2.95, 0.38);
    const n = new THREE.Mesh(R.cone, R.carrot); n.position.set(0, 2.82, 0.62); g.add(n);
    for (const s of [-1, 1]) { const a = new THREE.Mesh(R.cylG, R.stick); a.scale.set(1, 1.3, 1); a.position.set(s * 0.95, 2.35, 0.1); a.rotation.z = s * 0.9; g.add(a); (parts.arms || (parts.arms = [])).push(a); }
    hat(g, 0, 3.12, -0.03, 0.36, -0.12, -0.1);
    for (let i = 0; i < 3; i++) ball(R.coal, 0.07, 0, 1.75 + i * 0.2, 0.6);
  } else if (kind === 'shadow') {
    parts.body = ball(R.shade, 0.6, 0, 0, 0); parts.body.scale.set(0.55, 0.75, 0.6);
    for (const s of [-1, 1]) ball(R.eye, 0.09, s * 0.16, 0.18, 0.42);
    hat(g, 0, 0.34, 0, 0.27, -0.1, -0.1);
    parts.wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * 0.3, 0.1, 0); const w = new THREE.Mesh(R.wing, R.shade); w.position.x = s * 0.8; pv.add(w); g.add(pv); return pv; });
  } else if (kind === 'knight') {
    const A = R.armour || (R.armour = std({ color: 0x9fb4cc, metalness: 0.75, roughness: 0.3, emissive: 0x0a1622 })), C = R.cape || (R.cape = std({ color: 0x8a1622, roughness: 1, side: THREE.DoubleSide }));
    bendMat(A); bendMat(C);
    const add = (geo, m, x, y, z, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
    parts.legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * 0.2, 0.9, 0); add(new THREE.CylinderGeometry(0.15, 0.12, 0.85, 10), A, 0, -0.42, 0, l); add(R.box, A, 0, -0.84, 0.07, l).scale.set(0.22, 0.12, 0.38); g.add(l); return l; });
    add(new THREE.CylinderGeometry(0.42, 0.3, 0.85, 14), A, 0, 1.35, 0); for (const s of [-1, 1]) ball(A, 0.21, s * 0.46, 1.7, 0);
    add(new THREE.CylinderGeometry(0.22, 0.25, 0.42, 14), A, 0, 2.02, 0); ball(A, 0.22, 0, 2.22, 0); add(R.box, R.eye, 0, 2.06, 0.225).scale.set(0.3, 0.05, 0.03); hat(g, 0, 2.27, -0.02, 0.235, -0.12, -0.1);
    add(new THREE.PlaneGeometry(0.8, 1.3), C, 0, 1.2, -0.38).rotation.x = 0.12;
    const arm = parts.sword = new THREE.Group(); arm.position.set(0.52, 1.65, 0); g.add(arm); add(new THREE.CylinderGeometry(0.1, 0.09, 0.7, 8), A, 0, -0.32, 0.05, arm); add(R.box, R.ice, 0, -0.1, 0.75, arm).scale.set(0.05, 0.12, 1.4); add(R.box, A, 0, -0.55, 0.2, arm).scale.set(0.34, 0.07, 0.07);
    const sh = add(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 18).rotateX(Math.PI / 2), C, -0.55, 1.3, 0.32); sh.rotation.y = -0.3; ball(A, 0.12, -0.56, 1.3, 0.38);
  } else {
    parts.body = ball(R.blob, 1.05, 0, 0.8, 0);
    for (const s of [-1, 1]) { ball(R.snow, 0.22, s * 0.35, 1.25, 0.82); ball(R.eye, 0.1, s * 0.35, 1.27, 1.0); }
    hat(g, 0, 1.68, -0.1, 0.5, -0.15, -0.15);
    const mouth = ball(R.coal, 0.3, 0, 0.72, 0.9); mouth.scale.set(0.45, 0.14, 0.12);
  }
  const ice = new THREE.Mesh(R.box, R.ice); ice.visible = false; g.add(ice);
  ice.scale.set(kind === 'blob' ? 2.4 : 1.9, kind === 'snowman' ? 3.4 : 2, kind === 'blob' ? 2.4 : 1.9); ice.position.y = kind === 'snowman' ? 1.7 : kind === 'knight' ? 1.2 : kind === 'blob' ? 0.9 : 0;
  parts.ice = ice;
  scene.add(g);
  return { g, parts };
}
function monSpawn(kind, x, z, fy = 2) {
  const T = MON_T[kind], V = monBuild(kind);
  const M = { kind, T, g: V.g, parts: V.parts, x, z, y: kind === 'shadow' ? 6 : groundAt(x, z, fy), vy: 0, hp: T.hp, atkT: 1.5, frozen: 0, hurtT: 0, hopT: 1 + Math.random(), t: Math.random() * 6 };
  V.g.position.set(x, M.y, z);
  MON.list.push(M);
  if (!MON.said) { MON.said = true; toast(t('mon.first'), 4); }
  return M;
}
function monDrop(M) { scene.remove(M.g); MON.list.splice(MON.list.indexOf(M), 1); }
function monGone(M) {
  const y = M.y + (M.T.cy || 0.3);
  burst(M.x, y, M.z, 50, 'snow', 1.6); burst(M.x, y, M.z, 20, 'spark', 1);
  for (let i = 0; i < 25; i++) emit(PART.add, M.x, y, M.z, R_(5), 2 + Math.random() * 5, R_(5), 0.7, 0.18, 1, 0.4, 0.3, 4, 0.8);
  tone(320, 0.15, 0.08, 'square'); tone(520, 0.2, 0.06, 'square', 0.08);
  monDrop(M);
}
// a monster that came for a friend dies on his side, he tells who did it
function monDie(M, fly) {
  if (M.gh) { evAct('mh', 0, M.id, M.gh, 99, 0); monGone(M); return; }
  evSend(['a', 'md', 0, M.id, M.by || 0]); monGone(M); if (M.by) return;
  MON.kills++; localStorage.setItem('brezh.kills', MON.kills);
  toast(t(fly ? 'mon.rammed' : 'mon.kill', { n: MON.kills }), 1.6);
}
function monHurt(M, d) {
  if (M.gh) { M.pend = (M.pend || 0) + d; if (d >= 0.2 || M.pend >= 0.12) { evAct('mh', 0, M.id, M.gh, r2(M.pend), M.frozen > 2 ? 1 : 0); M.pend = 0; } M.hurtT = 0.18; burst(M.x, M.y + (M.T.cy || 0.3), M.z, d >= 0.2 ? 12 : 1, 'snow', 1); return; }
  M.hp -= d; M.hurtT = 0.18;
  burst(M.x, M.y + (M.T.cy || 0.3), M.z, 12, 'snow', 1);
  if (M.hp <= 0) monDie(M, false); else tone(220, 0.08, 0.05, 'triangle');
}
function monCenter(M) { return [M.x, M.y + M.T.cy, M.z]; }
function monNear(x, y, z, r) { for (const M of MON.list) { const [cx, cy, cz] = monCenter(M); if (Math.hypot(x - cx, y - cy, z - cz) < M.T.r + r) return true; } return false; }
function monHit(x, y, z, r, dmg) {
  let n = 0;
  for (const M of [...MON.list]) { const [cx, cy, cz] = monCenter(M), d = Math.hypot(x - cx, y - cy, z - cz); if (d < M.T.r + r) { monHurt(M, dmg * (1 - 0.5 * d / (M.T.r + r))); n++; } }
  return n;
}
function monFreezeRay(ox, oy, oz, dx, dy, dz, len, dt) {
  for (const M of [...MON.list]) {
    const [cx, cy, cz] = monCenter(M), px = cx - ox, py = cy - oy, pz = cz - oz, s = px * dx + py * dy + pz * dz;
    if (s < 0 || s > len || Math.hypot(px - dx * s, py - dy * s, pz - dz * s) > M.T.r + 0.6) continue;
    if (M.frozen <= 0) tone(1500, 0.1, 0.04, 'sine');
    M.frozen = 3; monHurt(M, 0.7 * dt);
  }
}
function monClear() { while (MON.list.length) monDrop(MON.list[0]); }
function monTick(dt, fight) {
  const w = WEIRD.w, outside = !LOC.inSec && !WEIRD.ride && !paused && !MAD.mode;
  const cap = Math.round(2 + 6 * clamp((w - 0.3) / 0.5, 0, 1));
  MON.t -= dt; MON.hitT -= dt;
  if (outside && w > 0.3 && MON.t <= 0 && MON.list.length < cap) {
    MON.t = 4 + Math.random() * 5;
    const a = Math.random() * 6.28, r = 35 + Math.random() * 20, x = PL.x + Math.cos(a) * r, z = PL.z + Math.sin(a) * r;
    const kinds = w > 0.45 ? ['snowman', 'snowman', 'blob', 'shadow'] : ['snowman', 'blob'];
    if (!solidAt(x, z, 0.5) && groundAt(x, z, 3) < 2) monSpawn(pick(kinds), x, z);
  }
  if (!MON.list.length) return;
  const car = DRIVE.car, P = car ? car.b.position : _p.set(PL.x, PL.y, PL.z), sp = car ? Math.hypot(car.b.velocity.x, car.b.velocity.z) : 0;
  // snowballs from the player hit them like they hit the creature
  for (const B of PHYS.props.values()) {
    if (!B.spec.thrown || B.dead) continue;
    const p = B.b.position;
    for (const M of MON.list) { const [cx, cy, cz] = monCenter(M); if (Math.hypot(p.x - cx, p.y - cy, p.z - cz) < M.T.r + 0.25) { B.dead = true; monHurt(M, B.spec.dmg || 1); break; } }
  }
  for (const M of [...MON.list]) {
    const calm = M.kind === 'knight' && MUS.crown;   // knights bow to the crown
    M.t += dt; M.atkT -= dt; M.hurtT -= dt; M.frozen -= dt; if (M.gh && !monGhost(M, dt)) continue;
    const dx = P.x - M.x, dz = P.z - M.z, d = Math.hypot(dx, dz) || 1;
    if ((d > 150 || !outside) && !M.gh) { monDrop(M); continue; }
    M.parts.ice.visible = M.frozen > 0;
    const froze = M.frozen > 0, k = M.kind;
    if (!froze && !M.gh) {
      const step = M.T.sp * dt * (k === 'blob' && M.y > groundAt(M.x, M.z, M.y + 0.5) + 0.1 ? 2.2 : 1);
      let nx = M.x + dx / d * step, nz = M.z + dz / d * step;
      if (k === 'shadow') {
        // circles in, then swoops down at you
        const sw = d < 14 ? 1 : 0;
        nx += -dz / d * step * 0.6 * (1 - sw); nz += dx / d * step * 0.6 * (1 - sw);
        const want = sw ? P.y + 1.2 : 5 + Math.sin(M.t * 1.7) * 1.5;
        M.y += (want - M.y) * Math.min(1, dt * 2.2);
        M.x = nx; M.z = nz;
      } else if (d > (calm ? 5 : M.T.r + 0.8)) {
        if (!blockedAt(nx, nz, M.y, M.x, M.z)) { M.x = nx; M.z = nz; }
        else if (!blockedAt(nx, M.z, M.y, M.x, M.z)) M.x = nx;
        else if (!blockedAt(M.x, nz, M.y, M.x, M.z)) M.z = nz;
      }
      if (k !== 'shadow') {
        const gy = groundAt(M.x, M.z, M.y + 0.5);
        M.hopT -= dt;
        if (k === 'blob' && M.hopT <= 0 && M.y <= gy + 0.05) { M.hopT = 1.1 + Math.random(); M.vy = 6.5; tone(140, 0.1, 0.04, 'sine'); }
        M.vy -= 18 * dt; M.y += M.vy * dt;
        if (M.y <= gy) { M.y = gy; M.vy = 0; }
      }
    }
    // a car going fast sends it flying
    if (car && sp > 7 && Math.hypot(P.x - M.x, P.z - M.z) < M.T.r + 2.1 && Math.abs(P.y - M.y - M.T.cy) < 3) { monDie(M, true); continue; }
    // close enough: it hits
    const reach = Math.hypot(P.x - M.x, P.z - M.z) < M.T.r + (car ? 2.4 : 1.1) && Math.abs(P.y - M.y - M.T.cy) < 2.5;
    if (!froze && !calm && reach && M.atkT <= 0) {
      M.atkT = 1.6;
      knock(M.x, M.z, k === 'snowman' ? 7 : 5);
      if (MON.hitT <= 0) { MON.hitT = 2; toast(t(`mon.hit_${k}`), 1.4); }
    }
    // look at the player, a little life in the pose
    M.g.position.set(M.x, M.y, M.z);
    M.g.rotation.y = Math.atan2(dx, dz);
    const hs = M.hurtT > 0 ? 1.15 : 1;
    if (k === 'snowman') { M.g.rotation.z = froze ? 0 : Math.sin(M.t * 5) * 0.08; for (const a of M.parts.arms) a.rotation.x = froze ? 0 : Math.sin(M.t * 5) * 0.6; M.g.scale.setScalar(hs); }
    else if (k === 'shadow') { const f = froze ? 0.2 : Math.sin(M.t * 14) * 0.7; M.parts.wings[0].rotation.z = f; M.parts.wings[1].rotation.z = -f; M.g.scale.setScalar(hs); }
    else if (k === 'knight') { const w = froze || d < (calm ? 5.2 : M.T.r + 0.9) ? 0 : Math.sin(M.t * 7) * 0.55; M.parts.legs[0].rotation.x = w; M.parts.legs[1].rotation.x = -w; M.g.rotation.x = calm && d < 6 ? 0.28 + Math.sin(M.t * 1.4) * 0.08 : 0; M.parts.sword.rotation.x = calm ? 0.9 : M.atkT > 1.3 ? 1.1 : froze ? 0 : -0.5 + Math.sin(M.t * 3) * 0.15; M.g.scale.setScalar(hs); }
    else { const sq = 1 + Math.min(0.3, Math.abs(M.vy) * 0.04); M.g.scale.set(hs / Math.sqrt(sq), hs * sq, hs / Math.sqrt(sq)); }
  }
}
