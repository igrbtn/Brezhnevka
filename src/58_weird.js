// ===== the far city goes strange: the further from home, the more the world bends, glows and breaks =====
// weirdness W is 0 around home and grows to 1 about three kilometres out. Everything here is seeded by
// block coordinates, so friends in one room meet the same anomalies.
const WEIRD = { w: 0, g: 1, bend: { value: 0 }, fovKick: 0, warpT: 0, gravT: 25, said: 0, zoneSaid: {}, sil: null, art: new Set(), nearZone: null };
const weirdAt = (x, z) => clamp((Math.hypot(x, z) - 320) / 2600, 0, 1);
const ART_KINDS = [
  { k: 'yozh', c: 0x9fe8ff }, { k: 'kisel', c: 0x7dff9a }, { k: 'iskra', c: 0xffe066 }, { k: 'pruzhina', c: 0xff8a3d },
  { k: 'luna', c: 0xd8d8ff }, { k: 'glaz', c: 0xff5ad8 }, { k: 'pyl', c: 0xc49bff }
];
const ZONE_COL = { lift: 0x7fd8ff, whirl: 0x9dff7a, shock: 0xffe14a, warp: 0xb060ff };
const ART_KEY = 'brezh.art.v1';
try { for (const id of JSON.parse(localStorage.getItem(ART_KEY)) || []) WEIRD.art.add(id); } catch (e) { /* no saved artifacts */ }
function strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

// ---------- bend: far geometry curves upward, the city folds into a bowl ----------
const BEND_VS = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
{ float bd = max(0.0, length(mvPosition.xz) - 14.0); mvPosition.y += uBend * bd * bd; }
gl_Position = projectionMatrix * mvPosition;`;
const _bent = new WeakSet();
function bendMat(m) {
  if (!m || _bent.has(m) || m.isShaderMaterial || m.isSpriteMaterial) return;
  if (!(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isPointsMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return;
  _bent.add(m);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBend = WEIRD.bend;
    sh.vertexShader = 'uniform float uBend;\n' + sh.vertexShader.replace('#include <project_vertex>', BEND_VS);
  };
  m.needsUpdate = true;
}
function bendTree(root) { root.traverse(o => { if (o.material) for (const m of [].concat(o.material)) bendMat(m); }); }

// ---------- per block: anomaly zones, artifacts, the upside-down twin ----------
function weirdBlock(B, G) {
  bendTree(G);
  const cx = (B.bx + 0.5) * BLOCK, cz = (B.bz + 0.5) * BLOCK, w = weirdAt(cx, cz);
  B.zones = [];
  if (w < 0.06) return;
  withSeed(hash2(B.bx * 13 + 5, B.bz * 29 + 7), () => {
    const n = Math.min(3, Math.floor(w * 3.2 + rnd()));
    const plan = blockPlan(B.bx, B.bz);
    const spots = [];
    if (roadW(B.bx, B.bz)) spots.push(() => [0, rr(18, 82)]);
    if (roadS(B.bx, B.bz)) spots.push(() => [rr(18, 82), 0]);
    spots.push(() => [plan.yc[0] + rr(-6, 6), plan.yc[1] + rr(-6, 6)]);
    for (let i = 0; i < n; i++) {
      const [x, z] = pick(spots)();
      if (B.zones.some(Z => Math.hypot(Z.x - x - B.bx * BLOCK, Z.z - z - B.bz * BLOCK) < 22)) continue;
      const types = w > 0.25 ? ['lift', 'whirl', 'shock', 'warp'] : ['lift', 'whirl', 'shock'];
      const type = pick(types), R = rr(5.5, 8.5);
      const Z = { B, type, x: x + B.bx * BLOCK, z: z + B.bz * BLOCK, R, id: B.key + ':z' + i, ph: rnd() * 6.28, zap: 0 };
      zoneVisual(Z, G, x, z);
      const kind = ART_KINDS[hash2(B.bx * 5 + i, B.bz * 3) % ART_KINDS.length];
      const aid = B.key + ':a' + i;
      if (!WEIRD.art.has(aid)) {
        const a = rnd() * 6.28, r = type === 'warp' ? R * 0.65 : R * 0.35;
        Z.art = artVisual(aid, kind, G, x + Math.cos(a) * r, type === 'lift' ? 2.6 : 1.1, z + Math.sin(a) * r);
      }
      B.zones.push(Z);
    }
  });
  // far out the sky holds the same city upside down
  if (w > 0.55 && Q > 0 && hash2(B.bx, B.bz * 3) % 3 !== 0) {
    const tw = G.clone(true);
    tw.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
    tw.scale.y = -1; tw.position.y = 130 + (hash2(B.bx * 9, B.bz) % 50);
    scene.add(tw); B.twin = tw;
  }
}
function zoneVisual(Z, G, x, z) {
  const col = ZONE_COL[Z.type];
  const bub = new THREE.Mesh(new THREE.SphereGeometry(Z.R, 24, 14), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  bub.position.set(x, Z.type === 'lift' ? Z.R * 0.6 : Z.R * 0.35, z); G.add(dyn(bub));
  const ring = new THREE.Mesh(new THREE.RingGeometry(Z.R * 0.92, Z.R, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.position.set(x, 0.06, z); G.add(dyn(ring));
  let core = null;
  if (Z.type === 'warp') {
    core = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 14), new THREE.MeshBasicMaterial({ color: 0x050008 }));
    core.position.set(x, 1.4, z); G.add(dyn(core));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(5, 5, 1); core.add(halo);
  }
  let bolt = null;
  if (Z.type === 'shock') {
    bolt = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(16 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xfff6c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    bolt.frustumCulled = false; bolt.visible = false; G.add(dyn(bolt));
  }
  Object.assign(Z, { bub, ring, core, bolt });
  for (const m of [bub, ring, core, bolt]) if (m) bendTree(m);
  Z.B.anims.push((dt, tt) => {
    const k = 1 + Math.sin(tt * 1.7 + Z.ph) * 0.04;
    bub.scale.set(k, 1 / k, k);
    bub.material.opacity = 0.06 + Math.sin(tt * 3.1 + Z.ph) * 0.025;
    ring.material.opacity = 0.25 + Math.sin(tt * 2 + Z.ph) * 0.12;
    if (core) { const s = 1 + Math.sin(tt * 5) * 0.08; core.scale.setScalar(s); }
  });
}
function artVisual(id, kind, G, x, y, z) {
  const g = group(x, y, z, 0, G); dyn(g);
  const mat = std({ color: kind.c, emissive: kind.c, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.2 });
  let geo;
  if (kind.k === 'pruzhina') geo = new THREE.TorusKnotGeometry(0.13, 0.04, 48, 6);
  else if (kind.k === 'yozh') geo = new THREE.OctahedronGeometry(0.2, 0);
  else if (kind.k === 'kisel' || kind.k === 'luna') geo = new THREE.SphereGeometry(0.17, 14, 10);
  else geo = new THREE.IcosahedronGeometry(0.18, 0);
  const m = mesh(geo, mat, 0, 0, 0, g, { cast: false });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: kind.c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(1.4, 1.4, 1); g.add(glow);
  bendTree(g);
  const A = { id, kind, g, m, y, x: x + G.position.x, z: z + G.position.z, taken: false };
  const B = BUILD || null;
  (B ? B.anims : yardAnims).push((dt, tt) => { if (A.taken) return; m.rotation.y += dt * 1.6; m.rotation.x += dt * 0.7; g.position.y = A.y + Math.sin(tt * 2 + x) * 0.15; });
  return A;
}
function takeArt(A) {
  A.taken = true; A.g.visible = false;
  WEIRD.art.add(A.id);
  try { localStorage.setItem(ART_KEY, JSON.stringify([...WEIRD.art])); } catch (e) { /* storage full or private */ }
  burst(A.x, A.g.position.y, A.z, 40, 'spark', 1.2);
  tone(880, 0.25, 0.1, 'triangle'); tone(1320, 0.35, 0.08, 'triangle', 0.12); tone(1760, 0.4, 0.06, 'sine', 0.24);
  toast(t('weird.art_got', { name: t(`art.${A.kind.k}`), n: WEIRD.art.size }), 3.5);
}

// ---------- the silhouette on the horizon: always the same distance away ----------
function initWeird() {
  for (const m of [...W_M.car, W_M.carGlass, M.snow, M.rubber, M.chrome]) bendMat(m);
  for (const k in PT) if (PT[k] && PT[k].im) for (const m of [].concat(PT[k].im.material)) bendMat(m);
  bendMat(W_M.ground); bendMat(W_M.glowPts); bendMat(W_M.porchGlow); bendMat(W_M.pool);
  // the ground follows the camera in 40 m steps: give it vertices so it can bend
  SKY.ground.geometry.dispose();
  SKY.ground.geometry = quadsGeo([[-240, 240, -240, 240]], (u, v) => [u, 0, v], [0, 1, 0]);
  const g = new THREE.Group(); scene.add(g);
  const dark = new THREE.MeshBasicMaterial({ color: 0x07050c, transparent: true, fog: false });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.2, 0.78, 16).translate(0, 0.39, 0), dark); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12).translate(0, 0.86, 0), dark); g.add(head);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 0.5, 8).translate(0, -0.25, 0), dark); arm.position.set(s * 0.1, 0.72, 0); arm.rotation.z = s * 0.22; g.add(arm); }
  const ringM = new THREE.MeshBasicMaterial({ color: 0xc89bff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.006, 8, 48), ringM); ring.position.y = 0.96; ring.rotation.x = Math.PI / 2 - 0.25; g.add(ring);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffd6a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), eyeM); e.position.set(s * 0.025, 0.87, -0.07); g.add(e); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0x8a50ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glow.position.set(0, 0.55, 0.3); glow.scale.set(1.6, 1.6, 1); g.add(glow);
  g.renderOrder = -5; g.visible = false;
  WEIRD.sil = { g, dark, ringM, eyeM, glow, ring };
}
const SIL_DIR = new THREE.Vector3(0.62, 0, -0.78).normalize();
function updateSilhouette(w, tt) {
  const S = WEIRD.sil, a = clamp((w - 0.04) / 0.3, 0, 1);
  S.g.visible = a > 0.01;
  if (!S.g.visible) return;
  const D = 380 - 110 * w, H = 70 + 300 * w;
  S.g.position.set(PL.x + SIL_DIR.x * D, -H * 0.08, PL.z + SIL_DIR.z * D);
  S.g.scale.setScalar(H);
  S.g.rotation.y = Math.atan2(SIL_DIR.x, SIL_DIR.z);
  S.dark.opacity = a * 0.92;
  S.glow.material.opacity = a * (0.45 + 0.15 * Math.sin(tt * 0.7));
  S.ringM.opacity = a * (0.5 + 0.3 * Math.sin(tt * 1.3));
  S.ring.rotation.z = tt * 0.15;
  const blink = (tt % 7) < 0.18 ? 0 : 1;
  S.eyeM.opacity = a * blink * (0.6 + 0.4 * Math.sin(tt * 2.3));
}

// ---------- per frame ----------
const _wv = new THREE.Vector3(), _base = new THREE.Color(0x161a28), _odd = new THREE.Color(0x2a0f36);
function weirdUpdate(dt) {
  const w = WEIRD.w = weirdAt(PL.x, PL.z), tt = TT;
  WEIRD.bend.value = 0.0032 * w * w;
  scene.fog.color.lerpColors(_base, _odd, w * 0.8);
  scene.fog.density = 0.011 - 0.004 * w;
  SKY.dome.material.uniforms.uW.value = w; SKY.dome.material.uniforms.uT.value = tt;
  // snow slows down, stops and then falls upward
  const up = clamp((w - 0.55) / 0.25, 0, 1);
  SKY.snowU.uFall.value += dt * (1 - 2 * up);
  updateSilhouette(w, tt);
  // first words when the city starts to change
  const lv = w > 0.85 ? 4 : w > 0.6 ? 3 : w > 0.35 ? 2 : w > 0.1 ? 1 : 0;
  if (lv > WEIRD.said) { WEIRD.said = lv; toast(t(`weird.level${lv}`), 4); }
  else if (lv < WEIRD.said - 1) WEIRD.said = lv;
  // gravity hiccups far out
  WEIRD.gravT -= dt;
  if (w > 0.5 && WEIRD.gravT <= 0) { WEIRD.gravT = 25 + Math.random() * 30; WEIRD.g = 0.25; PHYS.world.gravity.y = -9.82 * 0.25; toast(t('weird.gravity'), 3); WEIRD.gravEnd = tt + 5; }
  if (WEIRD.gravEnd && tt > WEIRD.gravEnd) { WEIRD.gravEnd = 0; WEIRD.g = 1; PHYS.world.gravity.y = -9.82; }
  // warp effect fades
  WEIRD.warpT = Math.max(0, WEIRD.warpT - dt);
  if (WEIRD.fovKick > 0.05) { WEIRD.fovKick *= Math.exp(-dt * 2.2); if (!DRIVE.car) { camera.fov = 70 + WEIRD.fovKick; camera.updateProjectionMatrix(); } }
  // floating junk in strange blocks
  if (w > 0.3) for (const P of PHYS.props.values()) {
    if (P.spec.thrown || P.netCtl) continue;
    if (P.hov === undefined) { const pw = weirdAt(P.spec.x, P.spec.z); P.hov = pw > 0.3 && strHash(P.spec.id) % 100 < pw * 40; }
    if (!P.hov) continue;
    const b = P.b, ty = P.spec.y + 1.3 + Math.sin(tt * 0.8 + strHash(P.spec.id) % 7) * 0.5;
    b.wakeUp(); b.velocity.y += ((ty - b.position.y) * 2.5 - b.velocity.y * 1.2 + 9.82 * WEIRD.g) * dt;
    b.angularVelocity.y = 0.6;
  }
  // anomaly zones around the player
  let near = null, nd = 1e9;
  for (const B of blocks.values()) {
    if (!B.zones || !B.zones.length) continue;
    if (Math.abs((B.bx + 0.5) * BLOCK - PL.x) > 140 || Math.abs((B.bz + 0.5) * BLOCK - PL.z) > 140) continue;
    for (const Z of B.zones) {
      const d = Math.hypot(Z.x - PL.x, Z.z - PL.z);
      if (d < nd) { nd = d; near = Z; }
      if (d < 75) zoneTick(Z, dt, tt, d);
    }
  }
  loopSound('anom', !!near && nd < near.R + 18 && !LOC.inSec, { osc: 'triangle', f: near && near.type === 'warp' ? 48 : 66, gain: 0.05, vib: 5 });
}
function zoneTick(Z, dt, tt, d) {
  const col = new THREE.Color(ZONE_COL[Z.type]);
  // particles
  if (Math.random() < dt * 30) {
    const a = Math.random() * 6.28, r = Math.random() * Z.R;
    if (Z.type === 'lift') emit(PART.add, Z.x + Math.cos(a) * r, 0.1, Z.z + Math.sin(a) * r, R_(0.2), 1.2 + Math.random() * 1.5, R_(0.2), 2.2, 0.07, col.r, col.g, col.b, -0.3, 0.2);
    else if (Z.type === 'whirl') { const s = 4; emit(PART.soft, Z.x + Math.cos(a) * r, 0.2 + Math.random(), Z.z + Math.sin(a) * r, -Math.sin(a) * s, 1.5, Math.cos(a) * s, 1.4, 0.07, 0.85, 1, 0.8, 0, 0.6); }
    else if (Z.type === 'warp') { const rr2 = Z.R; emit(PART.add, Z.x + Math.cos(a) * rr2, 0.3 + Math.random() * 2.4, Z.z + Math.sin(a) * rr2, -Math.cos(a) * rr2 / 1.1 - Math.sin(a) * 2, 0.4, -Math.sin(a) * rr2 / 1.1 + Math.cos(a) * 2, 1.0, 0.08, col.r, col.g, col.b, 0, 0); }
    else if (Math.random() < 0.3) burst(Z.x + Math.cos(a) * r, 0.3 + Math.random() * 2, Z.z + Math.sin(a) * r, 6, 'spark', 0.6);
  }
  if (Z.bolt) {
    Z.zap -= dt;
    if (Z.zap <= 0) {
      Z.zap = 0.6 + Math.random() * 2.2;
      const p = Z.bolt.geometry.attributes.position, lx = Z.x - Z.B.bx * BLOCK, lz = Z.z - Z.B.bz * BLOCK;
      let x = lx + R_(Z.R * 0.6), y = 4 + Math.random() * 2, z = lz + R_(Z.R * 0.6);
      for (let i = 0; i < 8; i++) { p.setXYZ(i * 2, x, y, z); x += R_(1.2); y -= 0.55; z += R_(1.2); p.setXYZ(i * 2 + 1, x, y, z); }
      p.needsUpdate = true; Z.bolt.visible = true; Z.boltT = 0.12;
      burst(x + Z.B.bx * BLOCK, Math.max(0.2, y), z + Z.B.bz * BLOCK, 20, 'spark', 1);
      if (d < 40) noiseBurst(0.25, 2400, 0.8, clamp(0.35 - d / 120, 0.02, 0.35), 'highpass', 600);
    }
    if (Z.boltT > 0) { Z.boltT -= dt; if (Z.boltT <= 0) Z.bolt.visible = false; }
  }
  // what the zone does to bodies inside it
  const inR = (x, z, y) => Math.hypot(x - Z.x, z - Z.z) < Z.R && y < Z.R * 1.4;
  const push = (b, k) => {
    const dx = b.position.x - Z.x, dz = b.position.z - Z.z, r = Math.hypot(dx, dz) || 1;
    if (Z.type === 'lift') b.velocity.y += (9.82 * WEIRD.g * 1.25 - b.velocity.y * 0.4) * dt * k;
    else if (Z.type === 'whirl') { b.velocity.x += (-dz / r * 9 - dx / r * 3) * dt * k; b.velocity.z += (dx / r * 9 - dz / r * 3) * dt * k; b.velocity.y += 9.82 * 0.9 * dt * k; b.angularVelocity.y += 3 * dt * k; }
    else if (Z.type === 'shock' && Z.boltT > 0.1) { b.velocity.x += R_(6) * k; b.velocity.y += 4 * k; b.velocity.z += R_(6) * k; }
    else if (Z.type === 'warp') { b.velocity.x -= dx / r * 6 * dt * k; b.velocity.z -= dz / r * 6 * dt * k; }
  };
  for (const P of PHYS.props.values()) {
    if (P.spec.thrown || P.netCtl || P.b.type !== CANNON.Body.DYNAMIC) continue;
    if (!inR(P.b.position.x, P.b.position.z, P.b.position.y)) continue;
    P.b.wakeUp(); push(P.b, 1);
  }
  for (const C of CARS.values()) {
    if (C.remoteBy || !inR(C.b.position.x, C.b.position.z, C.b.position.y)) continue;
    C.b.wakeUp(); push(C.b, C === DRIVE.car ? 0.8 : 1);
  }
  // the player on foot
  if (!DRIVE.car && !LOC.inSec && inR(PL.x, PL.z, PL.y)) {
    if (!WEIRD.zoneSaid[Z.id] || tt - WEIRD.zoneSaid[Z.id] > 20) { WEIRD.zoneSaid[Z.id] = tt; toast(t(`weird.${Z.type}`), 2); }
    if (Z.type === 'lift') { if (PL.ground) { PL.vy = 1.2; PL.ground = false; } PL.vy = Math.min(2.5, PL.vy + 9.8 * WEIRD.g * 1.2 * dt); }
    else if (Z.type === 'whirl') {
      const dx = PL.x - Z.x, dz = PL.z - Z.z, r = Math.hypot(dx, dz) || 1;
      const nx = PL.x - dz / r * 4 * dt, nz = PL.z + dx / r * 4 * dt;
      if (!blockedAt(nx, nz, PL.y, PL.x, PL.z)) { PL.x = nx; PL.z = nz; }
      PL.yaw += 1.2 * dt;
    } else if (Z.type === 'shock' && Z.boltT > 0.08 && PL.ground) { PL.vy = 5; PL.ground = false; PHYS.shake = Math.min(1, PHYS.shake + 0.6); }
  }
  if (DRIVE.car && inR(DRIVE.car.b.position.x, DRIVE.car.b.position.z, DRIVE.car.b.position.y) && (!WEIRD.zoneSaid[Z.id] || tt - WEIRD.zoneSaid[Z.id] > 20)) { WEIRD.zoneSaid[Z.id] = tt; toast(t(`weird.${Z.type}`), 2); }
  // warp: the dark core throws you far away
  if (Z.type === 'warp' && WEIRD.warpT <= 0) {
    const p = DRIVE.car ? DRIVE.car.b.position : _wv.set(PL.x, PL.y, PL.z);
    if (Math.hypot(p.x - Z.x, p.z - Z.z) < (DRIVE.car ? 2.6 : 1.5) && p.y < 3.5) warpFrom(Z);
  }
  // artifacts are picked up by touching them, on foot or by car
  const A = Z.art;
  if (A && !A.taken) {
    const ay = A.g.position.y;
    if (DRIVE.car) { const c = DRIVE.car.b.position; if (Math.hypot(c.x - A.x, c.z - A.z) < 2.4 && Math.abs(c.y - ay) < 2) takeArt(A); }
    else if (Math.hypot(PL.x - A.x, PL.z - A.z) < 1.1 && ay > PL.y - 0.3 && ay < PL.y + 2.1) takeArt(A);
  }
}
function warpFrom(Z) {
  WEIRD.warpT = 4;
  const outward = Math.random() < 0.65, home = Math.atan2(Z.z, Z.x);
  const ang = outward ? home + R_(1.2) : home + Math.PI + R_(1.2);
  const dist = 400 + Math.random() * 800;
  const bx = Math.round((Z.x + Math.cos(ang) * dist) / BLOCK), bz = Math.round((Z.z + Math.sin(ang) * dist) / BLOCK);
  const x = bx * BLOCK, z = bz * BLOCK;
  const moved = Math.round(Math.hypot(x - PL.x, z - PL.z));
  updateBlocks(x, z, true);
  if (DRIVE.car) {
    const b = DRIVE.car.b; b.position.set(x, 1.2, z); b.aabbNeedsUpdate = true;
    DRIVE.fovK = 55; PL.x = x; PL.z = z;
  } else { tp(x, 0, z, PL.yaw, 0); WEIRD.fovKick = 60; }
  syncDynamic();
  const el = $('warp'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  noiseBurst(1.4, 200, 1.2, 0.5, 'bandpass', 4000); tone(110, 1.2, 0.12, 'sawtooth'); tone(55, 1.6, 0.1, 'sine', 0.2);
  PHYS.shake = 1;
  toast(t('weird.warp_far', { d: moved }), 3.5);
}
