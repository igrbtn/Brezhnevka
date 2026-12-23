// ===== the far city: box houses with real facades out to the fog, full blocks only close and in front =====
// detail: blocks within 1 of the player always, the ring at 2 only in front of the camera (worldR);
// lite: one merged mesh per block (facades, gables and roofs, roads) out to LOD.R blocks, nothing far behind.
// a lite block hides as soon as its full block exists, so houses look like boxes first and fill in as you come.
const LOD = { lite: new Map(), queue: [], R: 5, fog: 0.004, g: null, ground: null, t: 0, f: new THREE.Vector3() };
function lodRadius() { return Q === 0 ? 3 : Q === 1 ? 5 : 7; }
function lodApply() {
  LOD.R = lodRadius();
  // exp2 fog reaches about 97% at the edge of the lite ring, so the last row dissolves into the sky
  LOD.fog = 1.9 / (LOD.R * BLOCK);
  if (!MAD.mode) { camera.far = LOD.R * BLOCK + 160; camera.updateProjectionMatrix(); }
  if (!LOD.g) { LOD.g = new THREE.Group(); scene.add(LOD.g); }
  if (LOD.ground) { scene.remove(LOD.ground); LOD.ground.geometry.dispose(); }
  // a coarse ground under the near one, wide enough for the lite ring
  const S = 2 * (LOD.R * BLOCK + 200), N = Math.ceil(S / 32);
  const geo = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i));
  LOD.ground = new THREE.Mesh(geo, W_M.ground); LOD.ground.position.y = -0.3; LOD.ground.receiveShadow = false;
  scene.add(LOD.ground);
  for (const k of [...LOD.lite.keys()]) liteDrop(k);
  LOD.t = 0;
}
// houses: true - houses only, 'roads' - roads only; onlyJ - one house centred on its middle (black hole debris)
function liteGeo(bx, bz, houses, onlyJ) {
  const plan = blockPlan(bx, bz), Bq = { bx, bz }, fac = [], rest = [], road = [];
  if (houses !== 'roads') plan.bld.forEach(([x, z, ry, n, kind], j) => {
    if (onlyJ !== undefined && j !== onlyJ) return;
    const L = n * SEC_L, hx = L / 2, hz = SEC_D / 2, BH = F1 + FH * floorsOf(Bq, j) + 0.6;
    const uOff = 19 * (hash2(bx * 7 + j, bz * 13) % 4);
    const m4 = onlyJ !== undefined ? new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeTranslation(0, -BH / 2, 0)) : new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    if (kind === 'ruin') m4.multiply(ruinTilt(L, BH).m);
    const put = (arr, g) => { g.applyMatrix4(m4); arr.push(g); };
    put(fac, quadsGeo([[0, L, 0, BH]], (u, v) => [u - hx, v, hz], [0, 0, 1], uOff));
    put(fac, quadsGeo([[0, L, 0, BH]], (u, v) => [hx - u, v, -hz], [0, 0, -1], uOff));
    for (const s of [-1, 1]) put(rest, quadsGeo([[-hz, hz, 0, BH]], (u, v) => [s * hx, v, s * u], [s, 0, 0]));
    put(rest, quadsGeo([[-hx, hx, -hz, hz]], (u, v) => [u, BH, v], [0, 1, 0]));
  });
  if (!fac.length) for (const a of [fac, rest]) a.push(quadsGeo([[0, 0.01, 0, 0.01]], (u, v) => [50 + u, -9, 50 + v], [0, 1, 0]));   // a fortress block: an empty field from afar
  if (houses === true) { const g = mergeGeometries([mergeGeometries(fac), mergeGeometries(rest)], true); for (const a of [...fac, ...rest]) a.dispose(); return g; }
  road.push(quadsGeo([[-ROAD / 2, ROAD / 2, -ROAD / 2, ROAD / 2]], (u, v) => [u, 0.012, v], [0, 1, 0]));
  if (roadW(bx, bz)) road.push(quadsGeo([[-ROAD / 2, ROAD / 2, ROAD / 2, BLOCK - ROAD / 2]], (u, v) => [u, 0.012, v], [0, 1, 0]));
  if (roadS(bx, bz)) road.push(quadsGeo([[ROAD / 2, BLOCK - ROAD / 2, -ROAD / 2, ROAD / 2]], (u, v) => [u, 0.014, v], [0, 1, 0]));
  if (houses === 'roads') { const g = mergeGeometries(road); road.forEach(a => a.dispose()); return g; }
  const g = mergeGeometries([mergeGeometries(fac), mergeGeometries(rest), mergeGeometries(road)], true);
  for (const a of [...fac, ...rest, ...road]) a.dispose();
  return g;
}
function liteDrop(k) { const m = LOD.lite.get(k); if (!m) return; LOD.g.remove(m); m.geometry.dispose(); LOD.lite.delete(k); }
// in front: the block centre lies within about 110 degrees of where the camera looks
function frontOf(cx, cz, lim) {
  const dx = cx - PL.x, dz = cz - PL.z, l = Math.hypot(dx, dz);
  if (l < BLOCK * 1.2) return true;
  return (dx * LOD.f.x + dz * LOD.f.z) / l > lim;
}
// what is drawn: every visible lite block in one mesh, three calls for the whole far city instead of three per block.
// The blocks themselves stay as sources and for the black hole, on a layer the camera does not see
function lodPack() {
  const src = [...LOD.lite.values()].filter(m => m.visible), A = [[], [], []];
  let nv = 0, ni = 0;
  for (const m of src) { nv += m.geometry.attributes.position.count; for (const g of m.geometry.groups) ni += g.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni);
  let v = 0;
  for (const m of src) {
    const { position: p, normal: n, uv: u } = m.geometry.attributes, x = m.position.x, z = m.position.z;
    N.set(n.array, v * 3); U.set(u.array, v * 2);
    for (let i = 0; i < p.count; i++) { const o = (v + i) * 3; P[o] = p.array[i * 3] + x; P[o + 1] = p.array[i * 3 + 1]; P[o + 2] = p.array[i * 3 + 2] + z; }
    for (const g of m.geometry.groups) A[g.materialIndex].push([g.start, g.count, v]);
    v += p.count;
  }
  const geo = new THREE.BufferGeometry(); let c = 0;
  A.forEach((L, k) => { const s = c; for (const [st, n, b] of L) for (let i = 0; i < n; i++) I[c++] = b + st + i; geo.addGroup(s, c - s, k); });
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setIndex(new THREE.BufferAttribute(I, 1));
  if (!LOD.pack) { LOD.pack = new THREE.Mesh(geo, [W_M.front, W_M.gable, W_M.asphalt]); LOD.pack.frustumCulled = false; LOD.g.add(LOD.pack); }
  else { LOD.pack.geometry.dispose(); LOD.pack.geometry = geo; }
}
// things of a yard no bigger than a bucket are a pixel or two from afar; same layer trick, `visible` stays with its owners
const _fp = new THREE.Vector3();
function fineTick() {
  for (const B of blocks.values()) {
    if (!B.g) continue;
    if (!B.fine) { B.fine = []; B.g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.it && radiusOf(o) < 0.45) B.fine.push(o); }); }
    for (const o of B.fine) { const e = o.matrixWorld.elements, l = Math.hypot(e[12] - camera.position.x, e[13] - camera.position.y, e[14] - camera.position.z) > 55 ? 1 : 0; if (o.userData.far !== l) { o.userData.far = l; o.layers.set(l); } }
  }
}
function radiusOf(o) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.radius * o.getWorldScale(_fp).x; }
// the insides of the stairwell are not to be seen from across the yard, only its walls and windows
function stairFine() {
  const far = !LOC.inSec && ACT.sec && ACT.sec.ent.distanceTo(_fp.set(PL.x, 0, PL.z)) > 14 ? 1 : 0;
  if (STAIR.far === far) return; STAIR.far = far;
  if (!STAIR.fine) { STAIR.fine = []; STAIR.group.traverse(o => { if (o.isMesh && radiusOf(o) < 1.2) STAIR.fine.push(o); }); }
  for (const o of STAIR.fine) o.layers.set(far);
}
function lodTick(dt) {
  if (!LOD.g) return;
  const on = MAD.mode !== 'moon' && !underWorld();
  LOD.g.visible = on; LOD.ground.visible = on;
  if (!on) return;
  camera.getWorldDirection(LOD.f); LOD.f.y = 0; LOD.f.normalize();
  LOD.ground.position.x = Math.round(PL.x / 32) * 32; LOD.ground.position.z = Math.round(PL.z / 32) * 32;
  LOD.t -= dt;
  if (LOD.t <= 0) {
    LOD.t = 0.4;
    const R = LOD.R, bx0 = Math.floor(PL.x / BLOCK), bz0 = Math.floor(PL.z / BLOCK), need = new Map();
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
      const bx = bx0 + dx, bz = bz0 + dz, cx = (bx + 0.5) * BLOCK, cz = (bz + 0.5) * BLOCK;
      const d = Math.hypot(cx - PL.x, cz - PL.z) / BLOCK;
      if (d > R + 0.3) continue;
      if (d > 2.6 && !frontOf(cx, cz, -0.35)) continue;
      need.set(bx + ',' + bz, d);
    }
    for (const k of [...LOD.lite.keys()]) if (!need.has(k)) liteDrop(k);
    LOD.queue = [...need].filter(([k]) => !LOD.lite.has(k)).sort((a, b) => a[1] - b[1]).map(([k]) => k);
    // full blocks behind the camera on the outer ring go away after a few seconds
    for (const B of [...blocks.values()]) {
      const cheb = Math.max(Math.abs(B.bx - bx0), Math.abs(B.bz - bz0));
      if (cheb < 2 || (ACT.sec && ACT.sec.B === B)) { B.behind = 0; continue; }
      if (!frontOf((B.bx + 0.5) * BLOCK, (B.bz + 0.5) * BLOCK, ring2Lim() - 0.3)) B.behind = (B.behind || 0) + 0.4; else B.behind = 0;
      if (B.behind > 3) disposeBlock(B);
    }
    // and the ones that came into view get built
    if (fullR() > 1) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      const k = (bx0 + dx) + ',' + (bz0 + dz);
      if (blocks.has(k) || Math.max(Math.abs(dx), Math.abs(dz)) < 2) continue;
      if (frontOf((bx0 + dx + 0.5) * BLOCK, (bz0 + dz + 0.5) * BLOCK, ring2Lim()) && !pendingBlocks.some(([x, z]) => x === bx0 + dx && z === bz0 + dz)) pendingBlocks.push([bx0 + dx, bz0 + dz]);
    }
  }
  for (let n = 0; n < 2 && LOD.queue.length; n++) {
    const k = LOD.queue.shift(); if (LOD.lite.has(k)) continue;
    const [bx, bz] = k.split(',').map(Number);
    const m = new THREE.Mesh(liteGeo(bx, bz), [W_M.front, W_M.gable, W_M.asphalt]);
    m.position.set(bx * BLOCK, 0, bz * BLOCK); m.matrixAutoUpdate = false; m.updateMatrix(); m.layers.set(1);
    LOD.g.add(m); LOD.lite.set(k, m);
  }
  let sig = '';
  for (const [k, m] of LOD.lite) { m.visible = !blocks.has(k) && !(MAD.bh && MAD.bh.keys.has(k)); if (m.visible) sig += k + ';'; }
  if (sig !== LOD.sig && (!LOD.queue.length || !LOD.pack)) { LOD.sig = sig; lodPack(); }
  if (LOD.t === 0.4) fineTick();
}
