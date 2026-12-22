// ===== portals and the sky traffic =====
// a portal is a glowing ring standing across a road; walk or drive through it and you come out somewhere else:
// far out in the strange zone (an orange return portal appears there), back home, high in the sky, or on the Moon.
// nothing in a portal is physical: crossing its plane inside the ring is checked against the last frame.
const PORT = { exits: [], prev: new Map(), cd: 0, say: '', flash: null, res: null, n: 0 };
const PORT_C = { far: 0xa050ff, home: 0x40ff90, sky: 0x50d0ff, moon: 0xfff0b0, back: 0xffa040 };
const PORT_Y = 3.3;
function portRes() {
  if (PORT.res) return PORT.res;
  const tex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0.08)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 5; g.lineCap = 'round';
    for (let k = 0; k < 5; k++) { g.beginPath(); for (let i = 0; i <= 62; i++) { const a = k * 1.2566 + i * 0.085, x = 64 + Math.cos(a) * i, y = 64 + Math.sin(a) * i; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  });
  const ring = new THREE.TorusGeometry(3.0, 0.28, 10, 40), disc = new THREE.CircleGeometry(2.8, 40);
  ring.userData.shared = disc.userData.shared = true;
  const mats = {};
  for (const k in PORT_C) {
    const r = std({ color: PORT_C[k], emissive: PORT_C[k], emissiveIntensity: 1.8, roughness: 0.4 });
    const d = new THREE.MeshBasicMaterial({ map: tex, color: PORT_C[k], transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    bendMat(r); bendMat(d); mats[k] = { r, d };
  }
  return (PORT.res = { ring, disc, mats });
}
function portMesh(kind, parent, x, z, ry) {
  const R = portRes(), g = group(x, 0, z, ry, parent);
  mesh(R.ring, R.mats[kind].r, 0, PORT_Y, 0, g, { cast: false });
  const d = mesh(R.disc, R.mats[kind].d, 0, PORT_Y, 0, g, { cast: false }); d.renderOrder = 3;
  return { g, d };
}
// one portal in some blocks of the strange zone, on the middle of a road; and one at the home house
function portalBlock(B, G) {
  B.portals = [];
  const bx = B.bx, bz = B.bz, home = bx === 0 && bz === 0, w = weirdAt((bx + 0.5) * BLOCK, (bz + 0.5) * BLOCK);
  if (!home && (w < 0.12 || noHomes(bx, bz) || hash2(bx * 23 + 1, bz * 29 + 3) % 4 !== 0)) return;
  let lx, lz, nx, nz;
  if (roadW(bx, bz)) { lx = 0; lz = home ? 70 : 50; nx = 0; nz = 1; } else if (roadS(bx, bz)) { lx = 50; lz = 0; nx = 1; nz = 0; } else return;
  let kind = home ? 'far' : ['far', 'home', 'sky', 'moon', 'far'][hash2(bx * 5 + 9, bz * 3 + 1) % 5];
  if (kind === 'moon' && w < 0.3) kind = 'far';
  const M = portMesh(kind, G, lx, lz, nx ? Math.PI / 2 : 0);
  B.portals.push({ id: B.key + ':P', x: bx * BLOCK + lx, z: bz * BLOCK + lz, nx, nz, kind, d: M.d, exit: null });
}
function portAll(fn) { for (const B of blocks.values()) if (B.portals) for (const P of B.portals) fn(P); for (const P of PORT.exits) fn(P); }
// the middle of a road near (x, z), away from where the block portals stand
function roadSpot(x, z) {
  const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK);
  for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]]) {
    const X = bx + dx, Z = bz + dz;
    if (noHomes(X, Z)) continue;
    if (roadW(X, Z)) return { x: X * BLOCK, z: Z * BLOCK + 30, nx: 0, nz: 1 };
    if (roadS(X, Z)) return { x: X * BLOCK + 30, z: Z * BLOCK, nx: 1, nz: 0 };
  }
  return { x: bx * BLOCK, z: bz * BLOCK + 30, nx: 0, nz: 1 };
}
function portExit(P, s) {
  if (P.exit && PORT.exits.includes(P.exit)) return P.exit;
  const r = Math.hypot(P.x, P.z) || 1, ux = P.x / r, uz = P.z / r, dist = 700 + hash2(P.x | 0, P.z | 0) % 500;
  const S = roadSpot(P.x + ux * dist, P.z + uz * dist);
  const E = { id: 'X' + (++PORT.n), x: S.x, z: S.z, nx: S.nx, nz: S.nz, kind: 'back', to: { x: P.x, z: P.z, nx: P.nx, nz: P.nz, out: -s } };
  const M = portMesh('back', scene, S.x, S.z, S.nx ? Math.PI / 2 : 0); E.g = M.g; E.d = M.d;
  PORT.exits.push(E);
  if (PORT.exits.length > 4) scene.remove(PORT.exits.shift().g);
  return (P.exit = E);
}
function portFlash(c) {
  let el = PORT.flash;
  if (!el) { el = PORT.flash = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0'; document.body.appendChild(el); }
  const h = '#' + c.toString(16).padStart(6, '0');
  el.style.background = `radial-gradient(circle,#fff 0%,${h} 55%,rgba(0,0,0,0) 100%)`;
  el.style.transition = 'none'; el.style.opacity = 0.95; void el.offsetWidth;
  el.style.transition = 'opacity .8s'; el.style.opacity = 0;
}
const _pqy = new CANNON.Quaternion(), _pax = new CANNON.Vec3(0, 1, 0);
function portalGo(P, s) {
  PORT.cd = 1.2; PORT.prev.clear(); questEvent('portal');
  const C = DRIVE.car, fx = P.nx * s, fz = P.nz * s;
  let kind = P.kind;
  if (C && kind === 'moon') kind = 'sky';
  portFlash(PORT_C[kind]);
  tone(260, 0.5, 0.1, 'sine'); tone(780, 0.6, 0.06, 'triangle', 0.08); noiseBurst(0.7, 2200, 1, 0.14, 'bandpass', 500);
  PHYS.shake = Math.min(1.2, PHYS.shake + 0.4);
  toast(t(`port.go_${kind}`), 3);
  if (kind === 'moon') { moonEnter(P.x, P.z); return; }
  if (kind === 'sky' && !C) { fallStart(P.x + fx * 300, P.z + fz * 300); return; }
  let D;
  if (kind === 'sky') D = { x: P.x + fx * 250, z: P.z + fz * 250, nx: fx, nz: fz, out: 1, y: 200 };
  else if (kind === 'back') D = P.to;
  else if (kind === 'home') D = { x: 0, z: 70, nx: 0, nz: 1, out: 1 };
  else { const E = portExit(P, s); D = { x: E.x, z: E.z, nx: E.nx, nz: E.nz, out: 1 }; }
  const ox = D.nx * D.out, oz = D.nz * D.out, x = D.x + ox * 4.5, z = D.z + oz * 4.5;
  // the turn from the way in to the way out, as an angle in the x-z plane
  const da = Math.atan2(oz, ox) - Math.atan2(fz, fx), c = Math.cos(da), sn = Math.sin(da);
  if (C) {
    const b = C.b, v = b.velocity, vx = v.x * c - v.z * sn, vz = v.x * sn + v.z * c;
    v.x = vx; v.z = vz; b.angularVelocity.set(0, 0, 0);
    b.position.set(x, D.y || Math.max(1, b.position.y), z);
    _pqy.setFromAxisAngle(_pax, -da); b.quaternion.copy(_pqy.mult(b.quaternion));
    DRIVE.flyYaw = null;
    DRIVE.camPos.set(x - ox * 7, b.position.y + 3, z - oz * 7);
  } else {
    const wx = -Math.sin(PL.yaw), wz = -Math.cos(PL.yaw), nx = wx * c - wz * sn, nz = wx * sn + wz * c;
    tp(x, 0, z, Math.atan2(-nx, -nz), PL.pitch);
  }
  updateBlocks(x, z, true); syncDynamic();
  for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, u = Math.random() * 6.28; emit(PART.add, D.x + Math.cos(a) * 2.9 * Math.abs(D.nz), PORT_Y + Math.sin(a) * 2.9, D.z + Math.cos(a) * 2.9 * Math.abs(D.nx), ox * 6 + Math.cos(u) * 2, Math.sin(u) * 2, oz * 6 + Math.sin(u) * 2, 0.8, 0.2, 1, 0.9, 0.6, 0, 1.5); }
}
function portalTick(dt) {
  PORT.cd -= dt;
  const C = DRIVE.car, can = C || (!LOC.inSec && !MAD.mode);
  const sx = C ? C.b.position.x : PL.x, sy = C ? C.b.position.y - VOFF : PL.y, sz = C ? C.b.position.z : PL.z;
  let hit = null;
  portAll(P => {
    const dx = sx - P.x, dz = sz - P.z;
    if (Math.abs(dx) > 150 || Math.abs(dz) > 150) { PORT.prev.delete(P.id); return; }
    P.d.rotation.z -= dt * 2.4;
    if (!can || Math.abs(dx) > 30 || Math.abs(dz) > 30) { PORT.prev.delete(P.id); return; }
    const d = dx * P.nx + dz * P.nz, lat = dz * P.nx - dx * P.nz, pd = PORT.prev.get(P.id);
    PORT.prev.set(P.id, d);
    if (pd !== undefined && (pd < 0) !== (d < 0) && Math.abs(lat) < 2.9 && sy > -1 && sy < 5.8 && Math.abs(d - pd) < 8 && PORT.cd <= 0) hit = [P, d < 0 ? -1 : 1];
    if (PORT.say !== P.id && dx * dx + dz * dz < 18 * 18) { PORT.say = P.id; toast(t(`port.near_${P.kind}`), 3); }
  });
  if (hit) portalGo(hit[0], hit[1]);
}

// ---------- flying cars over the strange zone: lanes of instanced cars with blue jets ----------
const FLYS = { cars: [], body: null, rest: null, pts: null, N: 24 };
const _flySM = new THREE.Matrix4(), _flySQ = new THREE.Quaternion(), _flySP = new THREE.Vector3(), _flySS = new THREE.Vector3(1, 1, 1), _flySE = new THREE.Euler(0, 0, 0, 'YXZ');
function skyInit() {
  if (!PARK.body) parkInit();
  FLYS.body = new THREE.InstancedMesh(PARK.body.geometry, PARK.body.material, FLYS.N);
  FLYS.rest = new THREE.InstancedMesh(PARK.rest.geometry, PARK.rest.material, FLYS.N);
  for (const im of [FLYS.body, FLYS.rest]) { im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (const m of [].concat(im.material)) bendMat(m); scene.add(im); }
  const pm = new THREE.PointsMaterial({ map: T.glow, color: 0x60d8ff, size: 6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  bendMat(pm);
  FLYS.pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLYS.N * 6), 3)), pm);
  FLYS.pts.frustumCulled = false; scene.add(FLYS.pts);
  for (let i = 0; i < FLYS.N; i++) {
    FLYS.body.setColorAt(i, pick(W_M.car).color);
    const dir = i % 4, along = dir < 2;
    FLYS.cars.push({ dx: along ? (dir ? 1 : -1) : 0, dz: along ? 0 : (dir === 2 ? 1 : -1), x: PL.x + R_(300), z: PL.z + R_(300), h: 30 + (i % 6) * 6 + R_(2), v: 14 + Math.random() * 18, ph: Math.random() * 6.28 });
  }
  FLYS.body.instanceColor.needsUpdate = true;
}
function skyTick(dt) {
  const on = WEIRD.w > 0.15 && !LOC.inSec && !MAD.mode;
  if (!on) { if (FLYS.body) FLYS.body.visible = FLYS.rest.visible = FLYS.pts.visible = false; return; }
  if (!FLYS.body) skyInit();
  FLYS.body.visible = FLYS.rest.visible = FLYS.pts.visible = true;
  const pa = FLYS.pts.geometry.attributes.position;
  for (let i = 0; i < FLYS.N; i++) {
    const c = FLYS.cars[i];
    c.x += c.dx * c.v * dt; c.z += c.dz * c.v * dt; c.ph += dt;
    if (c.x - PL.x > 300) c.x -= 600; else if (c.x - PL.x < -300) c.x += 600;
    if (c.z - PL.z > 300) c.z -= 600; else if (c.z - PL.z < -300) c.z += 600;
    const y = c.h + Math.sin(c.ph * 0.9) * 1.2, yaw = Math.atan2(-c.dz, c.dx);
    _flySQ.setFromEuler(_flySE.set(Math.sin(c.ph * 0.7) * 0.08, yaw, 0));
    _flySM.compose(_flySP.set(c.x, y, c.z), _flySQ, _flySS);
    FLYS.body.setMatrixAt(i, _flySM); FLYS.rest.setMatrixAt(i, _flySM);
    for (let k = 0; k < 2; k++) { _flySP.set(k ? -1.25 : 1.25, 0.1, 0).applyQuaternion(_flySQ); pa.setXYZ(i * 2 + k, c.x + _flySP.x, y + _flySP.y, c.z + _flySP.z); }
  }
  FLYS.body.instanceMatrix.needsUpdate = FLYS.rest.instanceMatrix.needsUpdate = pa.needsUpdate = true;
}
