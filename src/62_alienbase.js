// ===== the alien base on the Moon: a metal plate on a mound, a reactor under a force field =====
// three pylons hold the shield, three turrets guard it, a hangar sends out little green men.
// Break the pylons, the shield goes down, then the reactor: the whole base blows up and every alien with it.
// Coordinates are local to the Moon group; the domes and towers are solid for everyone (moonG/mhInside ask abG/abInside).
const AB = { c: null, g: null, parts: [], solids: [], shieldOn: true, shieldK: 1, flashT: 0, alive: true, said: false, hint: false, hintT: 0, spawnT: 6, waveT: 3, boomT: 0, rebuildT: 0, wins: 0, beam: null, shield: null, wave: null, res: null };
const AB_R = 34, AB_SH = 11;
function abRes() {
  if (AB.res) return AB.res;
  const m = (o) => { const M = std(Object.assign({ roughness: 0.6, fog: false }, o)); if (!o.emissive) M.emissive.copy(M.color).multiplyScalar(0.4); return M; };
  const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const hex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 5;
    const s = w / 4;
    for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) {
      const cx = i * s + (j % 2 ? s / 2 : 0), cy = j * s * 0.87;
      c.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 6 * 6.28 + 0.52; c.lineTo(cx + Math.cos(a) * s * 0.55, cy + Math.sin(a) * s * 0.55); } c.stroke();
    }
  }, [10, 4], false);
  return (AB.res = {
    plate: m({ color: 0x3c434c, metalness: 0.3 }), dust: m({ color: 0x8a8a8e, roughness: 1 }),
    line: new THREE.MeshBasicMaterial({ color: 0x50ff90, fog: false }), crystal: new THREE.MeshBasicMaterial({ color: 0x70ffa0, fog: false }),
    shield: new THREE.MeshBasicMaterial({ color: 0x60ffa0, map: hex, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }),
    sky: glow(0x60ff90, 0.16), link: glow(0x80ffb0, 0.5), door: new THREE.MeshBasicMaterial({ color: 0x0a1410, fog: false }),
    ice: m({ color: 0xa0e0ff, emissive: 0x4080a0, transparent: true, opacity: 0.55 })
  });
}
// a flat spot far enough from the landing site and the beam home: the plate sits on the highest dust under it
function abCenter() {
  if (AB.c || !MAD.moon) return AB.c;
  let best = null;
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * 6.28 + 0.4, r = 120 + (i % 3) * 22, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x - 28, z + 12) < AB_R + 50) continue;
    let hi = -1e9, lo = 1e9;
    for (const [rr, n] of [[0, 1], [12, 8], [24, 14], [AB_R, 18], [AB_R + 6, 18]]) {
      for (let k = 0; k < n; k++) {
        const b = k / n * 6.28, h = moonH(x + Math.cos(b) * rr, z + Math.sin(b) * rr);
        if (rr <= AB_R) hi = Math.max(hi, h);
        lo = Math.min(lo, h);
      }
    }
    if (!best || hi - lo < best.s) best = { x, z, s: hi - lo, hi, lo };
  }
  const top = best.hi + 0.3, lip = top - best.lo + 1.5;
  AB.c = { x: best.x, z: best.z, top, lip, rs: AB_R + lip / 0.35 };
  return AB.c;
}
// the ground of the base: the plate, the dusty slope around it, the tops of the domes and towers
function abG(lx, lz, y0) {
  const C = AB.c; if (!C) return -1e9;
  const d = Math.hypot(lx - C.x, lz - C.z);
  if (d > C.rs) return -1e9;
  let g = d < AB_R ? C.top : C.top - (d - AB_R) * 0.35;
  for (const S of AB.solids) {
    if (!S.on) continue;
    const h = Math.hypot(lx - S.x, lz - S.z); if (h >= S.r) continue;
    const top = S.dome ? S.y0 + Math.sqrt(S.r * S.r - h * h) : S.y1;
    if (y0 >= top - 0.01) g = Math.max(g, top);
  }
  return g;
}
function abInside(lx, y, lz) {
  if (!AB.c) return null;
  for (const S of AB.solids) {
    if (!S.on) continue;
    const h = Math.hypot(lx - S.x, lz - S.z); if (h >= S.r) continue;
    if (S.dome ? y > S.y0 - 1 && Math.hypot(h, y - S.y0) < S.r : y >= S.y0 && y <= S.y1) return S;
  }
  return null;
}
// keeps the falling houses off the base
function abFar(x, z) { const C = abCenter(); return !C || Math.hypot(x - C.x, z - C.z) > C.rs + 14; }
function abSolid(x, z, r, y0, y1, dome) { const S = { x, z, r, y0, y1, y1o: y1, dome, on: true }; AB.solids.push(S); return S; }
function abPart(kind, x, z, r, y0, y1, hp, g, extra) {
  const P = Object.assign({ kind, x, z, r, y0, y1, hp, max: hp, g, dead: false, frozen: 0, hurtT: 0, cd: 1 + Math.random() * 2 }, extra);
  g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.userData.m0 = o.material; } });
  AB.parts.push(P); return P;
}
function abBuild() {
  const C = abCenter(), R = abRes(), A = alRes(), g = new THREE.Group(), y = C.top;
  g.position.set(C.x, 0, C.z); MAD.moon.g.add(g); AB.g = g;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(AB_R, 64).rotateX(-Math.PI / 2), R.plate); disc.position.y = y; g.add(disc);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(AB_R, C.rs, C.lip, 64, 1, true), R.dust); skirt.position.y = y - C.lip / 2; g.add(skirt);
  for (const r of [AB_SH + 0.4, 22, AB_R - 0.6]) { const l = new THREE.Mesh(new THREE.RingGeometry(r - 0.18, r, 72).rotateX(-Math.PI / 2), R.line); l.position.y = y + 0.03; g.add(l); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28; alBall(A.lamps[i % 4], 0.3, Math.cos(a) * (AB_R - 1.5), y + 0.2, Math.sin(a) * (AB_R - 1.5), g); }
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  // the reactor: a glowing column with rings around it and an orb on top
  const rg = new THREE.Group(); g.add(rg);
  cyl(3.2, 3.8, 1.2, A.dark, 0, y + 0.6, 0, rg, 24);
  const col = cyl(1.1, 1.1, 8, R.crystal, 0, y + 5, 0, rg, 16);
  const rings = [];
  for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.2, 8, 32), A.hull); t.position.y = y + 3 + i * 2.4; rg.add(t); rings.push(t); }
  const orb = alBall(A.core, 1.5, 0, y + 10, 0, rg);
  abPart('core', C.x, C.z, 2.4, y, y + 11.5, 40, rg, { rings, orb, col, S: abSolid(C.x, C.z, 2.4, y, y + 9.5) });
  AB.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 700, 16, 1, true).translate(0, 350, 0), R.sky); AB.beam.position.y = y + 11; AB.beam.frustumCulled = false; g.add(AB.beam);
  AB.shield = new THREE.Mesh(new THREE.SphereGeometry(AB_SH, 48, 18, 0, 6.29, 0, Math.PI / 2), R.shield); AB.shield.position.y = y; AB.shield.frustumCulled = false; g.add(AB.shield);
  AB.shieldS = abSolid(C.x, C.z, AB_SH, y, 0, true);
  const wave = new THREE.Mesh(A.ringG, A.ring.clone()); wave.position.y = y + 0.4; wave.visible = false; wave.frustumCulled = false; g.add(wave); AB.wave = wave;
  const a0 = Math.PI / 2;
  // three pylons hold the shield: a mast, a spinning crystal and a green line to the top of the dome
  for (let k = 0; k < 3; k++) {
    const a = a0 + k * 2.094, x = Math.cos(a) * 19, z = Math.sin(a) * 19, pg = new THREE.Group(); pg.position.set(x, y, z); g.add(pg);
    box(2.6, 1, 2.6, A.dark, 0, 0.5, 0, pg);
    cyl(0.45, 0.8, 8, A.hull, 0, 5, 0, pg, 10);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.14, 6, 24), A.hull); ring.position.y = 6.5; ring.rotation.x = Math.PI / 2; pg.add(ring);
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), R.crystal); cr.position.y = 9.7; cr.scale.y = 1.5; pg.add(cr);
    const to = new THREE.Vector3(-x, AB_SH - 0.3, -z), fr = new THREE.Vector3(0, 9.7, 0), dir = to.clone().sub(fr), len = dir.length();
    const link = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 6, 1, true).translate(0, 0.5, 0), R.link);
    link.position.copy(fr); link.quaternion.setFromUnitVectors(_alu, dir.divideScalar(len)); link.scale.y = len; pg.add(link);
    abPart('pylon', C.x + x, C.z + z, 1.5, y, y + 11.5, 10, pg, { ring, cr, link, S: abSolid(C.x + x, C.z + z, 1.3, y, y + 8.5) });
  }
  // three turrets between the pylons: a fat base, a head that turns to you and a barrel
  for (let k = 0; k < 3; k++) {
    const a = a0 + 1.047 + k * 2.094, x = Math.cos(a) * 27, z = Math.sin(a) * 27, tg = new THREE.Group(); tg.position.set(x, y, z); g.add(tg);
    cyl(1.6, 2.1, 2.4, A.dark, 0, 1.2, 0, tg, 16);
    const head = new THREE.Group(); head.position.y = 3; tg.add(head);
    alBall(A.hull, 1.25, 0, 0, 0, head, 1, 0.8, 1);
    for (const s of [-1, 1]) { cyl(0.22, 0.22, 2.6, A.dark, s * 0.45, 0.1, -1.6, head, 8).rotation.x = Math.PI / 2; alBall(A.core, 0.2, s * 0.45, 0.1, -2.95, head); }
    alBall(A.lamps[0], 0.25, 0, 0.6, -0.9, head);
    const ice = alBall(R.ice, 1, 0, 0, 0, head, 1.8, 1.5, 2.6); ice.visible = false;
    abPart('turret', C.x + x, C.z + z, 1.9, y, y + 4.3, 8, tg, { head, ice, yaw: a + Math.PI / 2, S: abSolid(C.x + x, C.z + z, 1.8, y, y + 4) });
  }
  // the hangar: a dome with a door facing out; the green men come out of it
  {
    const x = Math.cos(a0) * 28.5, z = Math.sin(a0) * 28.5, hg = new THREE.Group(); hg.position.set(x, y, z); hg.rotation.y = -a0 - Math.PI / 2; g.add(hg);
    const dm = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 12, 0, 6.29, 0, Math.PI / 2), A.hull); hg.add(dm);
    box(3, 3.2, 0.4, R.door, 0, 1.6, -4.45, hg);
    const strip = box(3.4, 0.25, 0.3, R.line, 0, 3.4, -4.1, hg);
    abPart('hangar', C.x + x, C.z + z, 5, y, y + 5.2, 15, hg, { strip, door: { x: C.x + Math.cos(a0) * 35.5, z: C.z + Math.sin(a0) * 35.5 }, S: abSolid(C.x + x, C.z + z, 5, y, 0, true) });
  }
}
function abEnter() {
  if (!abCenter()) return;
  if (!AB.g) abBuild();
  AB.hint = false; AB.hintT = 7;
}
// the burnt look keeps the shape; glowing parts go dark
function abBurn(g) { const A = alRes(); g.traverse(o => { if (o.isMesh) o.material = A.burnt; }); }
function abUnburn(g) { g.traverse(o => { if (o.isMesh && o.userData.m0) o.material = o.userData.m0; }); }
function abReset() {
  if (!AB.g) return;
  for (const P of AB.parts) {
    abUnburn(P.g); P.dead = false; P.hp = P.max; P.frozen = 0; P.g.rotation.z = 0;
    P.S.y1 = P.S.y1o; P.S.on = true;
    for (const k of ['ice']) if (P[k]) P[k].visible = false;
    for (const k of ['head', 'link', 'cr', 'orb', 'strip']) if (P[k]) P[k].visible = true;
  }
  AB.shieldOn = true; AB.shieldK = 1; AB.shield.visible = true; AB.shieldS.on = true;
  AB.alive = true; AB.boomT = 0; AB.rebuildT = 0; AB.beam.visible = true; AB.wave.visible = false;
  AB.spawnT = 6; AB.waveT = 3;
}
function abShieldFlash(x, y, z) {
  AB.flashT = 0.35;
  burst(MOON.x + x, MOON.y + y, MOON.z + z, 20, 'spark', 1.2);
  tone(1600, 0.15, 0.05, 'sine'); tone(2400, 0.12, 0.03, 'sine', 0.05);
  if (!AB.shieldSaid) { AB.shieldSaid = true; toast(t('moon.base_shield'), 4); }
}
function abHurt(P, dmg, x, y, z) {
  P.hp -= dmg; P.hurtT = 0.15;
  burst(MOON.x + x, MOON.y + y, MOON.z + z, 25, 'spark', 1.5);
  tone(P.kind === 'core' ? 140 : 260, 0.2, 0.08, 'square');
  if (P.hp <= 0) abBreak(P);
}
function abBreak(P) {
  P.dead = true; P.frozen = 0; MV.kills++;
  const C = AB.c, wx = MOON.x + P.x, wz = MOON.z + P.z;
  explode(wx, MOON.y + C.top + 2, wz, P.kind === 'hangar' ? 1.6 : 1.1);
  for (const k of ['ice', 'link', 'cr', 'head', 'strip']) if (P[k]) P[k].visible = false;
  abBurn(P.g);
  if (P.kind === 'pylon') {
    // the mast snaps and leans over; what is left is a stump you can climb
    P.g.rotation.z = 0.35; P.S.y1 = C.top + 3.5;
    const left = AB.parts.filter(Q => Q.kind === 'pylon' && !Q.dead).length;
    if (left) toast(t('moon.base_pylon', { n: left }), 3);
    else abShieldDown();
  } else if (P.kind === 'turret') { P.S.y1 = C.top + 2.4; toast(t('moon.base_turret', { n: MV.kills }), 2.5); }
  else if (P.kind === 'hangar') toast(t('moon.base_hangar'), 3);
  else if (P.kind === 'core') abBlowUp();
}
function abShieldDown() {
  AB.shieldOn = false; AB.shieldS.on = false;
  toast(t('moon.base_shield_down'), 4);
  noiseBurst(1.2, 400, 1, 0.35, 'bandpass', 120); tone(880, 0.8, 0.08, 'sawtooth'); tone(440, 1, 0.08, 'sawtooth', 0.3);
}
function abBlowUp() {
  AB.alive = false; AB.boomT = 3.2;
  for (const P of AB.parts) if (P.kind === 'core') { P.orb.visible = false; P.S.y1 = AB.c.top + 2; }
  toast(t('moon.base_boom'), 3);
  noiseBurst(1.5, 120, 1, 0.5, 'lowpass', 50);
}
function abWin() {
  const C = AB.c, wx = MOON.x + C.x, wz = MOON.z + C.z, wy = MOON.y + C.top;
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; explode(wx + Math.cos(a) * 16, wy + 2, wz + Math.sin(a) * 16, 1.6); }
  explode(wx, wy + 4, wz, 3.5);
  PHYS.shake = 2;
  mvKnockAll({ x: C.x, y: C.top + 1, z: C.z }, 45, 14);
  for (const P of AB.parts) if (!P.dead) { P.dead = true; abBurn(P.g); for (const k of ['ice', 'link', 'cr', 'head', 'strip']) if (P[k]) P[k].visible = false; if (P.kind === 'pylon') P.g.rotation.z = 0.35; }
  AB.shieldOn = false; AB.shieldS.on = false; AB.beam.visible = false;
  for (const L of AL.list) if (!L.dead) alKill(L, null);
  for (const U of AL.ufos) if (U.st !== 'fall') { U.st = 'out'; U.t = 0; U.beam.visible = false; U.a = Math.random() * 6.28; }
  AB.wins++; AB.rebuildT = 240;
  toast(t('moon.base_win', { n: AB.wins }), 6);
  tone(523, 0.4, 0.12, 'triangle'); tone(659, 0.4, 0.12, 'triangle', 0.2); tone(784, 0.4, 0.12, 'triangle', 0.4); tone(1046, 0.9, 0.12, 'triangle', 0.6);
}
// hits from shells, rockets, snowballs: local coordinates. While the shield is up it takes them for the reactor
function abDamage(x, y, z, r, dmg) {
  if (!AB.g || !AB.alive) return 0;
  const C = AB.c;
  if (Math.hypot(x - C.x, z - C.z) > AB_R + 6 + r) return 0;
  let n = 0;
  for (const P of AB.parts) {
    if (P.dead || (P.kind === 'core' && AB.shieldOn)) continue;
    if (Math.hypot(x - P.x, z - P.z) < P.r + r && y > P.y0 - r && y < P.y1 + r) { abHurt(P, dmg, x, y, z); n++; }
  }
  if (!n && AB.shieldOn && y > C.top - 1 && Math.hypot(x - C.x, y - C.top, z - C.z) < AB_SH + r + 0.5) { abShieldFlash(x, y, z); n++; }
  return n;
}
function abFreezeRay(hitAt) {
  for (const P of AB.parts) if (P.kind === 'turret' && !P.dead && hitAt(P.x, AB.c.top + 3, P.z, 2)) { P.frozen = 4; P.ice.visible = true; }
}
function abTick(dt, T) {
  if (!AB.g) return;
  const C = AB.c, d = Math.hypot(T.x - C.x, T.z - C.z);
  if (!AB.hint && (AB.hintT -= dt) <= 0) { AB.hint = true; if (AB.alive) toast(t('moon.base_far'), 5); }
  if (!AB.said && AB.alive && d < 110) { AB.said = true; toast(t('moon.base'), 6); }
  // the shield shimmers, flares when hit, and fades away when the last pylon breaks
  AB.flashT -= dt;
  AB.shieldK += ((AB.shieldOn ? 1 : 0) - AB.shieldK) * Math.min(1, dt * 2);
  AB.shield.visible = AB.shieldK > 0.02;
  AB.shield.material.opacity = AB.shieldK * (0.28 + 0.06 * Math.sin(TT * 4) + (AB.flashT > 0 ? 0.4 : 0));
  AB.shield.material.map.offset.y = TT * 0.05;
  AB.shield.scale.setScalar(AB.shieldOn ? 1 : 0.6 + 0.4 * AB.shieldK);
  AB.beam.material.opacity = AB.shieldOn ? 0.14 + 0.04 * Math.sin(TT * 2) : 0.1 + 0.12 * Math.max(0, Math.sin(TT * 9));
  for (const P of AB.parts) {
    P.hurtT -= dt;
    if (P.dead) {
      if (Math.random() < dt * 3) emit(PART.soft, MOON.x + P.x + R_(1), MOON.y + C.top + 3, MOON.z + P.z + R_(1), R_(0.4), 1.2, R_(0.4), 3, 1.5, 0.15, 0.14, 0.15, -0.2, 0.8, 1.2);
      continue;
    }
    if (P.kind === 'core') {
      P.rings.forEach((r, i) => { r.rotation.x = Math.sin(TT * 0.7 + i) * 0.6; r.rotation.y += dt * (1 + i * 0.5); });
      P.orb.scale.setScalar(1.5 * (1 + 0.12 * Math.sin(TT * 6)));
      P.orb.material = P.hurtT > 0 ? alRes().lamps[0] : alRes().core;
      // with the shield down the reactor throws you back with a green ring now and then
      if (!AB.shieldOn && d < 16 && (AB.waveT -= dt) <= 0) {
        AB.waveT = 3.5; AB.wave.visible = true; AB.wave.t = 0;
        tone(200, 0.5, 0.08, 'sawtooth'); alZap({ x: C.x, y: C.top + 1, z: C.z }, 13, 9);
      }
    } else if (P.kind === 'pylon') {
      P.cr.rotation.y += dt * 2; P.ring.rotation.z += dt * 3; P.cr.position.y = 9.7 + Math.sin(TT * 2 + P.x) * 0.25;
      P.link.material.opacity = 0.35 + 0.25 * Math.sin(TT * 8 + P.z);
      P.cr.material = P.hurtT > 0 ? alRes().lamps[0] : abRes().crystal;
    } else if (P.kind === 'turret') {
      if (P.frozen > 0) { P.frozen -= dt; P.ice.visible = P.frozen > 0; continue; }
      if (d > 75 && Math.hypot(T.x - P.x, T.z - P.z) > 70) continue;
      // the head turns to you slowly; it fires two bolts when it is looking at you
      const want = Math.atan2(-(T.x - P.x), -(T.z - P.z)), e = mvWrap(want - P.yaw);
      P.yaw += clamp(e, -dt * 1.6, dt * 1.6); P.head.rotation.y = P.yaw;
      if ((P.cd -= dt) <= 0 && Math.abs(e) < 0.2) {
        P.cd = 1.8 + Math.random() * 1.2;
        const s = Math.sin(P.yaw), c = Math.cos(P.yaw);
        for (const k of [-1, 1]) {
          const p = new THREE.Vector3(P.x - s * 3.4 + c * 0.45 * k, C.top + 3.1, P.z - c * 3.4 - s * 0.45 * k);
          const v = new THREE.Vector3(T.x + R_(1) - p.x, T.y + 1 - p.y, T.z + R_(1) - p.z).normalize().multiplyScalar(22);
          alBolt(p, v, 1.3, 6);
        }
      }
    } else if (P.kind === 'hangar') {
      P.strip.material = (TT * 2 | 0) % 2 ? abRes().line : alRes().lamps[3];
      if (d < 90 && (AB.spawnT -= dt) <= 0) {
        AB.spawnT = 10 + Math.random() * 5;
        if (AL.list.filter(L => !L.dead).length < 8) { alAdd(P.door.x + R_(1), P.door.z + R_(1)); tone(600, 0.3, 0.05, 'sine'); }
      }
    }
  }
  if (AB.wave.visible) {
    AB.wave.t += dt; const k = AB.wave.t / 0.6;
    AB.wave.scale.setScalar(1 + k * 13); AB.wave.material.opacity = 0.9 * (1 - k);
    if (k >= 1) AB.wave.visible = false;
  }
  // the reactor goes up in a chain of blasts, then the big one
  if (AB.boomT > 0) {
    AB.boomT -= dt;
    if (Math.random() < dt * 6) { const a = Math.random() * 6.28, r = Math.random() * 25; explode(MOON.x + C.x + Math.cos(a) * r, MOON.y + C.top + 1, MOON.z + C.z + Math.sin(a) * r, 0.8); }
    PHYS.shake = Math.min(1, PHYS.shake + dt);
    if (AB.boomT <= 0) abWin();
  }
  if (!AB.alive && AB.boomT <= 0 && AB.rebuildT > 0 && (AB.rebuildT -= dt) <= 0) {
    if (d > 80) { abReset(); AB.said = false; toast(t('moon.base_back'), 4); } else AB.rebuildT = 5;
  }
}
