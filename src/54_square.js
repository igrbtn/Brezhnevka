// ===== the New Year square: a tree taller than the houses, dark because the Snow Queen has stolen the holiday =====
// five sacks of presents drift over the roofs in ice bubbles, a flying sleigh brings them back, then the Queen comes;
// when she melts the tree lights up from the ground to the star and the clock strikes twelve. S below is the square
// of a block, all fight state lives in SQ.q, positions are world ones, S.toL turns square coordinates into them
const SQ = { cur: null, q: null, wins: 0, tree: null, res: null, el: null, st: new Map(), said: false, N: 5, H: 44 };
try { SQ.wins = +(localStorage.getItem('brezh.newyear.v1') || 0) || 0; } catch (e) { /* private mode */ }
function isSquare(bx, bz) { return (bx === 1 && bz === 2) || (Math.max(Math.abs(bx), Math.abs(bz)) >= 3 && !isRuin(bx, bz) && !isCastle(bx, bz) && hash2(bx * 29 + 7, bz * 31 + 5) % 14 === 0); }
function squareNear(x, z, R = 6) {
  const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK); let best = null, bd = 1e9;
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (isSquare(bx + i, bz + j)) { const X = (bx + i) * BLOCK + 53, Z = (bz + j) * BLOCK + 53, d = Math.hypot(X - x, Z - z); if (d < bd) { bd = d; best = { x: X, y: 0, z: Z, d, key: (bx + i) + ',' + (bz + j) }; } }
  return best;
}
// what has been done on a square outlives its block
function squareMem(key) {
  let m = SQ.st.get(key); if (m) return m;
  const [bx, bz] = key.split(',').map(Number), cx = bx * BLOCK + 53, cz = bz * BLOCK + 53;
  m = { got: 0, won: SQ.wins > 0 && key === '1,2', lit: 0, rest: 0, gifts: [] };
  for (let i = 0; i < SQ.N; i++) { const h = hash2(bx * 41 + i * 7, bz * 43 + i * 3) >>> 0, a = i / SQ.N * 6.2832 + (h % 100) / 160, r = 62 + (h >>> 7) % 60; m.gifts.push({ i, x: cx + Math.cos(a) * r, y: 36 + (h >>> 13) % 26, z: cz + Math.sin(a) * r, ph: h % 63 / 10, on: !m.won }); }
  if (m.won) { m.got = SQ.N; m.lit = 1; }
  SQ.st.set(key, m); return m;
}
const SQ_COL = [0xff3a30, 0xffc030, 0x40ff70, 0x4aa0ff, 0xff60d0];
function squareRes() {
  if (SQ.res) return SQ.res;
  const stripes = (a, b) => canvasTex(128, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 16, 0, 16, h); } });
  const iceT = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#9cc8e4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,255,255,${0.1 + Math.random() * 0.4})`; g.lineWidth = 0.6 + Math.random() * 1.6; g.beginPath(); const x = Math.random() * w, y = Math.random() * h, r = 30 + Math.random() * 160, a = Math.random() * 6; g.arc(x, y, r, a, a + 0.4 + Math.random()); g.stroke(); }
  }, [1 / 9, 1 / 9]);
  const R = SQ.res = {
    wood: castleRes().wood, gold: castleRes().gold, stone: castleRes().stone, ice: std({ map: iceT, color: 0xb8dcf4, roughness: 0.07, metalness: 0.1, emissive: 0x06182a }),
    crys: std({ color: 0xa8e4ff, roughness: 0.08, transparent: true, opacity: 0.72, emissive: 0x2a80c0, emissiveIntensity: 0.7 }), roofR: std({ map: stripes('#c8202c', '#f4ecdc'), roughness: 0.8 }), roofG: std({ map: stripes('#1c7a44', '#f4ecdc'), roughness: 0.8 }),
    warm: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2, 0.8) }), tree: std({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x050d08 }), trunk: std({ color: 0x3a2616, roughness: 1 }),
    red: std({ color: 0xc81c28, roughness: 0.5, emissive: 0x280406 }), sack: std({ color: 0xa81824, roughness: 0.95, emissive: 0x200306 }), white: std({ color: 0xf6f8ff, roughness: 0.9, emissive: 0x181c24 }),
    lamps: SQ_COL.map(c => new THREE.MeshBasicMaterial({ color: c })), star: new THREE.MeshBasicMaterial({ color: 0x40404c }), ball: std({ color: 0xffffff, metalness: 0.7, roughness: 0.2 }),
    bubble: new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.3, roughness: 0.05, emissive: 0x3a90d0, emissiveIntensity: 0.5, depthWrite: false }),
    dress: std({ color: 0xbfe4ff, roughness: 0.25, metalness: 0.2, emissive: 0x1c4a80, emissiveIntensity: 0.9, side: THREE.DoubleSide }), skin: std({ color: 0xe4ecff, roughness: 0.6, emissive: 0x28344c }), hair: std({ color: 0xf4faff, roughness: 0.5, emissive: 0x304058 }),
    eye: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 2.4, 4) }), shard: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 2.4, 3.6) }), mark: new THREE.MeshBasicMaterial({ color: 0x50c8ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  };
  R.face = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f8f0d8'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = '#8a5a14'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.stroke();
    g.fillStyle = '#20140a'; g.font = '700 30px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const a = i / 12 * 6.2832; g.fillText(s, 128 + Math.sin(a) * 94, 128 - Math.cos(a) * 94); });
  });
  R.faceM = std({ map: R.face, emissiveMap: R.face, emissive: 0xffe0a0, emissiveIntensity: 0.7 });
  R.sign = std({ map: canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#8a1420'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd870'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#ffe6a0'; g.font = '800 72px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('square.sign'), w / 2, h / 2 + 4); }), emissive: 0xffffff, emissiveIntensity: 0.55 });
  R.sign.emissiveMap = R.sign.map;
  for (const k in R) if (R[k].isMaterial) bendMat(R[k]); R.lamps.forEach(bendMat);
  return R;
}
// one tree for the whole city, it stands on the nearest square and is seen over the roofs
const treeR = (y) => Math.max(0.15, 11.5 * (1 - (y - 3) / 42) ** 0.9);
function squareTree() {
  if (SQ.tree) return SQ.tree;
  const R = squareRes(), g = new THREE.Group(), pos = [], nor = [], col = [], c = new THREE.Color(), G = [0x0f2a1a, 0x17402a, 0x1f5234], W = [0xe8f0fa, 0xc4d4ea];
  const tri = (a, b, d, cs) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1) || 1; [a, b, d].forEach((p, i) => { pos.push(...p); nor.push(n[0] / l, n[1] / l + 0.35, n[2] / l); c.setHex(cs[i]); col.push(c.r, c.g, c.b); }); };
  for (let k = 0; k < 22; k++) {
    const y = 4.6 + k * 1.82, r = treeR(y - 1.2) * 1.05, n = Math.max(7, Math.round(r * 3.2));
    for (let i = 0; i < n; i++) {
      const h = (i * 7 + k * 13) % 11 / 11, a = (i + (k % 2) * 0.5 + h * 0.3) / n * 6.2832, w = 3.6 / n, q = r * (0.86 + h * 0.2), P = (b, rr, yy) => [Math.cos(b) * rr, yy, Math.sin(b) * rr];
      const top = P(a, r * 0.12, y + 0.9), L = P(a - w, q * 0.66, y - 0.7), Q0 = P(a + w, q * 0.66, y - 0.7), tip = P(a, q, y - 1.5 - h * 0.5), mid = P(a, q * 0.62, y - 0.05), g0 = G[(i + k) % 3], sn = W[(i + k) % 2], bare = (i * 5 + k * 3) % 3 === 0;
      tri(top, mid, L, [g0, g0, g0]); tri(top, Q0, mid, [g0, g0, g0]); tri(mid, tip, L, [g0, bare ? g0 : sn, g0]); tri(mid, Q0, tip, [g0, g0, bare ? g0 : sn]);
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  mesh(geo, R.tree, 0, 0, 0, g); mesh(new THREE.CylinderGeometry(0.4, 1.1, 40, 10).translate(0, 20, 0), R.trunk, 0, 0, 0, g);
  // garlands wind up the cone; instances go from the ground to the top, so the count is the height of the light
  const per = isTouch ? 110 : 190, bulb = new THREE.IcosahedronGeometry(0.24, 0), M4 = new THREE.Matrix4(), T = SQ.tree = { g, bulbs: [], per, star: null, key: '', lit: -1 };
  R.lamps.forEach((m, j) => { const im = new THREE.InstancedMesh(bulb, m, per); for (let i = 0; i < per; i++) { const u = (i + 0.5) / per, y = 3.6 + 39.5 * (1 - (1 - u) ** 1.35), a = u * 62 + j * 1.2566, r = treeR(y) * 1.04; im.setMatrixAt(i, M4.makeTranslation(Math.cos(a) * r, y - 0.4, Math.sin(a) * r)); } T.bulbs.push(im); g.add(im); });
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 14, 10), R.ball, 110); for (let i = 0; i < 110; i++) { const u = i / 110, y = 4 + 36 * (1 - (1 - u) ** 1.4), a = i * 2.4, r = treeR(y) * 1.0; balls.setMatrixAt(i, M4.makeTranslation(Math.cos(a) * r, y - 1.1, Math.sin(a) * r)); balls.setColorAt(i, c.setHex([0xd02030, 0xe8b030, 0x3060d0, 0xc0c8d8][i % 4])); } g.add(balls);
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.95 : 2.3; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
  T.star = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.4, bevelSegments: 1 }).translate(0, 0, -0.2), R.star, 0, 45.6, 0, g);
  g.traverse(o => { o.frustumCulled = false; }); bendTree(g); scene.add(g);
  return T;
}
function buildSquare(B, G) {
  const R = squareRes(), key = B.key, ry = roadS(B.bx, B.bz) ? Math.PI : -Math.PI / 2, g = dyn(group(53, 0, 53, ry, G)), st = new THREE.Group(); g.add(st);
  const S = B.square = { B, g, ry, x: B.bx * BLOCK + 53, z: B.bz * BLOCK + 53, mem: squareMem(key), lights: [], key, sacks: [], mv0: movers.length };
  S.toL = (x, z) => { const s = Math.sin(ry), c = Math.cos(ry); return [S.x + x * c + z * s, S.z - x * s + z * c]; };
  S.inv = (x, z) => { const s = Math.sin(ry), c = Math.cos(ry), a = x - S.x, b = z - S.z; return [a * c - b * s, a * s + b * c]; };
  const solid = (x0, x1, y0, y1, z0, z1, m) => { bndM(x0, x1, y0, y1, z0, z1, m, st); return col(g, x0, x1, y0, y1, z0, z1); }, deco = (x0, x1, y0, y1, z0, z1, m) => bndM(x0, x1, y0, y1, z0, z1, m, st);
  const light = (x, y, z, c, max, dist) => { const l = new THREE.PointLight(c, max, dist, 1.7); l.position.set(x, y, z); l.visible = false; g.add(l); S.lights.push({ l, g, p: new THREE.Vector3(), s: 0, max }); };
  mesh(quadsGeo([[-41, 41, -41, 41]], (u, v) => [u, 0.03, v], [0, 1, 0]), W_M.path, 0, 0, 0, st, { cast: false });
  mesh(new THREE.RingGeometry(12.5, 29, 72, 2).rotateX(-Math.PI / 2), R.ice, 0, 0.045, 0, st, { cast: false });
  { const uv = st.children.at(-1).geometry.attributes, p = uv.position; for (let i = 0; i < p.count; i++) uv.uv.setXY(i, p.getX(i), p.getZ(i)); }
  // a low snow kerb around the ice with four ways in, and a round bank under the tree
  for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * 6.2832; if (Math.min(...[0, 1, 2, 3].map(k => Math.abs(Math.atan2(Math.sin(a - k * 1.5708), Math.cos(a - k * 1.5708))))) < 0.16) continue; const o = sph(1, M.snow, Math.cos(a) * 29.6, -0.35, Math.sin(a) * 29.6, st, { cast: false }); o.scale.set(1.1, 0.75, 2.5); o.rotation.y = -a; }
  { const o = mesh(new THREE.CylinderGeometry(9.5, 12.6, 0.3, 48), M.snow, 0, 0.12, 0, st, { cast: false }); void o; surf(g, -8.5, 8.5, -8.5, 8.5, 0.27); }
  col(g, -1, 1, 0, 40, -1, 1); for (const [y0, y1, h] of [[4.4, 13, 5.6], [13, 23, 4], [23, 33, 2.4], [33, 44, 1]]) col(g, -h, h, y0, y1, -h, h);
  // the clock tower behind the tree
  const TZ = -35; solid(-3.4, 3.4, 0, 24, TZ - 3.4, TZ + 3.4, R.stone); deco(-3.8, 3.8, 0, 1.2, TZ - 3.8, TZ + 3.8, R.stone); deco(-3.9, 3.9, 23.6, 24.4, TZ - 3.9, TZ + 3.9, R.stone);
  { const cone = mesh(new THREE.ConeGeometry(4.9, 9, 4).rotateY(Math.PI / 4), castleRes().tile, 0, 28.9, TZ, st); void cone; const s = mesh(new THREE.OctahedronGeometry(0.7), R.gold, 0, 34, TZ, st); s.scale.y = 1.7; col(g, -1.8, 1.8, 24, 32, TZ - 1.8, TZ + 1.8); }
  S.hands = []; S.fine = []; for (const [x, z, a] of [[0, 3.46, 0], [3.46, 0, Math.PI / 2], [-3.46, 0, -Math.PI / 2]]) {
    const f = dyn(group(x, 19.6, TZ + z, a, g)); S.fine.push(f); const o = mesh(new THREE.CircleGeometry(2.6, 40), R.faceM, 0, 0, 0, f, { cast: false }); o.userData.keep = true;
    const mk = (w, l) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.05).translate(0, l * 0.42, 0.06), M.dark); f.add(h); return h; }; S.hands.push([mk(0.24, 1.5), mk(0.16, 2.2)]); }
  // the bell under the clock: celebrate again
  { const b = dyn(group(0, 1.9, TZ + 3.75, 0, g)); const bell = mesh(lathe([[0.02, 0.5], [0.16, 0.46], [0.24, 0.2], [0.42, 0], [0.38, 0]], 18), R.gold, 0, 0, 0.1, b); bell.userData.keep = true; box(0.12, 0.12, 0.5, R.wood, 0, 0.55, 0, b); S.bell = b; S.fine.push(b); tagIt(b, { label: () => t(S.mem.won ? 'square.bell' : 'square.bell_off'), act: () => squareBell(S) }); }
  // stalls with striped roofs, four on each side
  const stall = (x, z, a, i) => {
    const o = group(x, 0, z, a, st), W0 = R.wood, m = i % 2 ? R.roofG : R.roofR; box(3.6, 1.05, 0.7, W0, 0, 0.52, 0.9, o); box(3.6, 2.6, 0.12, W0, 0, 1.3, -1, o); for (const s of [-1, 1]) { box(0.12, 2.6, 2, W0, s * 1.75, 1.3, 0, o); box(0.12, 2.5, 0.12, W0, s * 1.75, 1.25, 1.2, o); }
    const r0 = box(4.1, 0.08, 1.7, m, 0, 2.86, 0.72, o); r0.rotation.x = 0.35; const r1 = box(4.1, 0.08, 1.7, m, 0, 2.86, -0.82, o); r1.rotation.x = -0.35; box(4.1, 0.14, 0.5, M.snow, 0, 3.17, -0.05, o, { cast: false });
    for (let k = 0; k < 7; k++) { const q = sph(0.07, R.warm, -1.65 + k * 0.55, 2.42 - (k % 2) * 0.07, 1.5, o, { cast: false }); q.userData.keep = false; }
    for (let k = 0; k < 6; k++) { const c = [R.red, R.gold, R.white, R.roofG][(k + i) % 4]; if (k % 2) sph(0.15, c, -1.4 + k * 0.55, 1.2, 0.9, o); else box(0.32, 0.28, 0.32, c, -1.4 + k * 0.55, 1.19, 0.9, o); }
    const s = Math.sin(a), c = Math.cos(a), X = Math.abs(c) * 1.85 + Math.abs(s) * 1.2, Z = Math.abs(s) * 1.85 + Math.abs(c) * 1.2; col(g, x - X, x + X, 0, 3, z - Z, z + Z); light(x + s * 1.4, 2.2, z + c * 1.4, 0xffa850, 6, 9);
  };
  [-14, -5, 5, 14].forEach((z, i) => { stall(-35.5, z, Math.PI / 2, i); stall(35.5, z, -Math.PI / 2, i + 1); });
  // the arch at the entrance
  for (const s of [-1, 1]) { solid(s * 6.4 - 0.5, s * 6.4 + 0.5, 0, 6.4, 36.5, 37.5, R.wood); const c = sph(0.7, R.gold, s * 6.4, 6.9, 37, st); void c; for (let k = 0; k < 8; k++) sph(0.09, R.lamps[k % 5], s * 6.4 + (k % 2 ? 0.4 : -0.4), 0.8 + k * 0.7, 37.56, st, { cast: false }); }
  mesh(new THREE.PlaneGeometry(12, 1.5), R.sign, 0, 6.1, 37.4, st, { cast: false }); mesh(new THREE.PlaneGeometry(12, 1.5).rotateY(Math.PI), R.sign, 0, 6.1, 36.75, st, { cast: false }); deco(-6, 6, 5.35, 6.85, 36.8, 37.35, R.wood);
  // ice figures and small firs in the corners
  for (const [x, z] of [[-31, 29], [31, 29], [-31, -28], [31, -28]]) { const o = group(x, 0, z, rnd() * 6, st); box(2, 0.7, 2, castleRes().ice, 0, 0.35, 0, o); for (let k = 0; k < 7; k++) { const c = mesh(new THREE.ConeGeometry(0.34 - k * 0.02, 2.4 + (k * 5 % 4) * 0.5, 5), castleRes().ice, Math.cos(k * 0.9) * 0.5, 1.8, Math.sin(k * 0.9) * 0.5, o); c.rotation.set(Math.sin(k * 0.9) * 0.4, k, -Math.cos(k * 0.9) * 0.4); } col(g, x - 1, x + 1, 0, 3, z - 1, z + 1); light(x, 2.6, z, 0x70c0ff, 7, 12); }
  { const spots = []; for (const s of [-1, 1]) for (const z of [-24, -19.5, 20, 25, 33]) spots.push([s * 36, z]); spots.push([-12, -36], [12, -36], [-20, -35], [20, -35]); const im = new THREE.InstancedMesh(W_M.firGeo, W_M.fir, spots.length), m = new THREE.Matrix4(); spots.forEach(([x, z], i) => { const k = 0.8 + rnd() * 0.5; im.setMatrixAt(i, m.makeScale(k, k, k).setPosition(x, 0, z)); col(g, x - 0.18, x + 0.18, 0, 6, z - 0.18, z + 0.18); }); im.castShadow = im.receiveShadow = true; g.add(im); }
  // the sacks that are already back lie under the tree
  for (let i = 0; i < SQ.N; i++) { const a = 1.5708 + (i - 2) * 0.42, o = dyn(squareSack(R)); o.position.set(Math.cos(a) * 9.4, 0.25, Math.sin(a) * 9.4); o.rotation.y = i * 1.3; o.visible = i < S.mem.got; g.add(o); S.sacks.push(o); }
  bakeStatic(st);
  { const [x, z] = S.toL(17, 34); car(B, G, x - B.bx * BLOCK, z - B.bz * BLOCK, ry + Math.PI / 2); B.cars.at(-1).kind = 'sleigh'; }
  S.movers = movers.slice(S.mv0); S.lights.forEach(L => LP.v.push(L));
}
function squareSack(R) {
  const g = new THREE.Group(), s = sph(0.85, R.sack, 0, 0.75, 0, g); s.scale.set(1, 1.05, 1); cyl(0.22, 0.45, 0.4, R.sack, 0, 1.7, 0, g, 12); const r = mesh(new THREE.TorusGeometry(0.3, 0.07, 8, 16).rotateX(Math.PI / 2), R.gold, 0, 1.58, 0, g); void r;
  box(0.5, 0.5, 0.5, R.roofG, 0.75, 0.25, 0.45, g).rotation.y = 0.5; box(0.52, 0.52, 0.1, R.gold, 0.75, 0.25, 0.45, g).rotation.y = 0.5; box(0.4, 0.34, 0.4, R.roofR, -0.7, 0.17, 0.5, g); bakeStatic(g); return g;
}
function squareDrop(B) {
  const S = B.square; if (!S) return;
  if (SQ.q && SQ.q.S === S) queenEnd();
  LP.v = LP.v.filter(L => !S.lights.includes(L)); if (SQ.cur === S) SQ.cur = null;
}
const squareMe = () => (DRIVE.car ? DRIVE.car.b.position : PL);
function squareBell(S) {
  if (SQ.q || S.show > 0) return;
  tone(330, 1.6, 0.16, 'triangle'); tone(660, 1.2, 0.08, 'sine');
  if (!S.mem.won) { toast(t(S.mem.got < SQ.N ? 'square.need' : 'square.queen_soon', { n: SQ.N - S.mem.got }), 4); return; }
  squareParty(S);
}
// ---------- the holiday: light climbs the tree with twelve strokes, then the salute ----------
const SQ_TUNE = [[67, 1], [76, 1], [76, 1], [74, 1], [76, 1], [72, 1], [67, 1], [67, 1], [67, 1], [76, 1], [76, 1], [77, 1], [74, 1], [79, 3], [79, 1], [69, 1], [69, 1], [77, 1], [77, 1], [76, 1], [74, 1], [72, 1], [67, 1], [76, 1], [76, 1], [74, 1], [76, 1], [72, 3]];
function squareParty(S) { S.show = 34; S.strike = 0; S.mem.lit = 0; S.tune = 0; S.note = 0; toast(t('square.midnight'), 4); }
function squarePartyTick(S, dt) {
  S.show -= dt; const u = 34 - S.show, n = Math.min(12, Math.floor(u / 1.05));
  S.mem.lit = clamp(u / 12.6, 0, 1);
  if (n > S.strike) { S.strike = n; tone(196, 1.8, 0.2, 'triangle'); tone(392, 1.4, 0.1, 'sine'); tone(587, 0.9, 0.05, 'sine'); if (n < 12) toast(String(n), 0.8); else { toast(t('square.happy'), 7); for (let i = 0; i < 3; i++) setTimeout(() => sfx('bell'), i * 220); } }
  if (u > 13) {
    if (u < 27 && Math.floor(u / 0.62) !== Math.floor((u - dt) / 0.62)) { const a = Math.random() * 6.28, r = 26 + Math.random() * 26; fwBurst(S.x + Math.cos(a) * r, 46 + R_(12), S.z + Math.sin(a) * r, pick2(FW_KINDS)[0]); }
    // the tune about the little tree
    S.note -= dt; if (S.note <= 0 && S.tune < SQ_TUNE.length) { const [m, l] = SQ_TUNE[S.tune++], f = 440 * 2 ** ((m - 69) / 12); tone(f, 0.34 * l, 0.12, 'triangle'); tone(f * 2, 0.25 * l, 0.04, 'sine'); tone(f / 2, 0.3 * l, 0.05, 'sine'); S.note = 0.36 * l; }
    for (let i = 0; i < 3; i++) { const o = pick2(S.sacks), [x, z] = S.toL(o.position.x, o.position.z); emit(PART.add, x, 1.8, z, R_(1.2), 3 + Math.random() * 3, R_(1.2), 1.3, 0.16, ...pick2([[1, 0.8, 0.3], [1, 0.4, 0.4], [0.4, 0.8, 1], [0.5, 1, 0.5]]), 3, 0.5); }
  }
  const me = squareMe(); for (let i = 0; i < 5; i++) emit(PART.add, me.x + R_(14), me.y + 7 + R_(3), me.z + R_(14), R_(0.4), -1.4, R_(0.4), 4, 0.09, 1, 0.78, 0.3, 0.1, 0.4);
  if (S.show <= 0) { S.show = 0; S.mem.lit = 1; }
}
// ---------- the Queen ----------
// up close she glides round the tree: a fan of shards (a sword sends them back), spikes under the feet, a ring to jump
// over, snowmen; at two thirds and one third of her health she hides behind three mirrors
function queenBuild() {
  const R = squareRes(), g = new THREE.Group(), P = {}, body = P.body = new THREE.Group(); g.add(body);
  mesh(lathe([[1.5, 0], [1.32, 0.18], [0.95, 0.9], [0.55, 1.6], [0.3, 2.05], [0.36, 2.4], [0.44, 2.62], [0.2, 2.86], [0.1, 2.95]], 26), R.dress, 0, 0, 0, body);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, c = mesh(new THREE.ConeGeometry(0.13, 0.75, 4), R.crys, Math.cos(a) * 1.38, 0.1, Math.sin(a) * 1.38, body); c.rotation.set(Math.sin(a) * 2.5, 0, -Math.cos(a) * 2.5); }
  const cape = P.cape = mesh(new THREE.CylinderGeometry(0.42, 1.9, 2.7, 18, 4, true, Math.PI * 0.62, Math.PI * 0.76), R.crys, 0, 1.4, -0.12, body); void cape;
  const head = P.head = new THREE.Group(); head.position.set(0, 3.2, 0); body.add(head); sph(0.29, R.skin, 0, 0, 0, head).scale.set(0.88, 1.1, 0.92);
  for (const s of [-1, 1]) { const e = sph(0.05, R.eye, s * 0.1, 0.03, 0.235, head); e.scale.set(1.3, 0.7, 0.6); const h = sph(0.24, R.hair, s * 0.2, -0.28, -0.12, head); h.scale.set(0.6, 2.3, 0.7); const a = P['arm' + s] = new THREE.Group(); a.position.set(s * 0.4, 2.55, 0); body.add(a); mesh(new THREE.CapsuleGeometry(0.085, 0.95, 5, 10).translate(0, -0.55, 0), R.dress, 0, 0, 0, a); sph(0.11, R.skin, 0, -1.15, 0, a); }
  sph(0.32, R.hair, 0, 0.1, -0.08, head).scale.set(1, 0.95, 0.95); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36, c = mesh(new THREE.ConeGeometry(0.055, 0.62 - Math.abs(i - 4) * 0.075, 4), R.crys, Math.sin(a) * 0.27, 0.42 + (0.31 - Math.abs(i - 4) * 0.037), Math.cos(a) * 0.2 - 0.04, head); c.rotation.set(Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.35); }
  hat(head, 0, 0.36, 0.03, 0.37, -0.05, -0.1);
  const staff = P.staff = new THREE.Group(); staff.position.set(0, -1.15, 0.05); P.arm1.add(staff); cyl(0.04, 0.05, 3, R.hair, 0, 0.3, 0, staff, 8); P.gem = mesh(new THREE.OctahedronGeometry(0.26), R.eye, 0, 2, 0, staff); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832, c = mesh(new THREE.ConeGeometry(0.06, 0.7, 4), R.crys, Math.cos(a) * 0.3, 2.05, Math.sin(a) * 0.3, staff); c.rotation.set(-Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3); }
  P.ice = mesh(new THREE.SphereGeometry(1, 20, 14), R.bubble, 0, 1.8, 0, g, { cast: false }); P.ice.scale.set(2.3, 2.7, 2.3); P.ice.visible = false;
  g.traverse(o => { if (o.isMesh) { o.castShadow = o !== P.ice; o.frustumCulled = false; } });
  return { g, P };
}
function queenHud() {
  const D = SQ.q;
  if (!SQ.el) { SQ.el = document.createElement('div'); SQ.el.id = 'boss5'; SQ.el.className = 'bossbar'; SQ.el.innerHTML = '<div class="bn"></div><div class="bb"><i></i></div><div class="bh"></div>'; document.body.appendChild(SQ.el); }
  SQ.el.style.display = D && D.st !== 'melt' && D.st !== 'gone' ? 'block' : 'none'; if (!D) return;
  SQ.el.children[0].textContent = t('square.queen'); SQ.el.children[1].firstChild.style.width = (Math.max(0, D.hp) * 100).toFixed(1) + '%'; SQ.el.children[2].textContent = '♥'.repeat(Math.max(0, D.me));
}
function queenDo(st, T = 1) { const D = SQ.q; if (!D) return; D.st = st; D.t = 0; D.T = T; D.n = 0; D.from = [D.x, D.y, D.z]; }
function queenTip(k, sec = 2.4, n = 3) { const D = SQ.q; if ((D.hint[k] || 0) >= n) return; D.hint[k] = (D.hint[k] || 0) + 1; toast(t(`square.${k}`), sec); }
function queenStart(S) {
  if (SQ.q || DRG.d || BIG.b || BOSS.on || MAD.mode) return;
  const { g, P } = queenBuild(); scene.add(g); bendTree(g);
  SQ.q = { S, g, P, hp: 1, me: 5, x: S.x, y: 34, z: S.z, ry: 0, a: 1.57, safeT: 0, hurtT: 0, hint: {}, shards: [], spikes: [], rings: [], mirrors: [], wards: 0, pat: 0, beat: 0, k: 1, open: 0 };
  queenDo('come', 5); toast(t('square.come'), 4.5); queenHud(); if (MAD.strike) strikeEnd(); renderer.compile(g, camera, scene);
  for (const [i, f] of [330, 392, 494, 659].entries()) tone(f, 2.4, 0.09, 'sine', i * 0.5); noiseBurst(5, 900, 0.8, 0.3, 'bandpass', 300);
}
function queenEnd() {
  const D = SQ.q; if (!D) return; scene.remove(D.g); for (const o of [...D.shards, ...D.spikes, ...D.rings, ...D.mirrors]) scene.remove(o.m); for (const s of D.spikes) scene.remove(s.w);
  for (const M of [...MON.list]) if (M.home === D.S) monDrop(M);
  D.g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); SQ.q = null; queenHud();
}
const queenOn = (D) => D && D.st !== 'melt' && D.st !== 'gone' && D.st !== 'come';
// every weapon: snowballs, rockets, the sword. n: how many things were hit
function queenHit(x, y, z, r, dmg) {
  const D = SQ.q; if (!queenOn(D)) return 0;
  for (const O of [...D.mirrors]) if (Math.hypot(x - O.x, z - O.z) < r + 1.3 && y < 4.6 + r) { if (evHit('queen', x, y, z, r, dmg)) return 1; O.hp -= dmg; O.hit = 0.2; burst(x, y, z, 26, 'glass', 1.2); tone(1500 + Math.random() * 600, 0.2, 0.09, 'triangle'); if (O.hp <= 0) mirrorBreak(D, O); return 1; }
  if (Math.hypot(x - D.x, (y - D.y - 1.7) * 0.55, z - D.z) > r + 1.05) return 0;
  if (D.mirrors.length || D.st === 'shield') { burst(x, y, z, 14, 'spark', 0.7); queenTip('mirrors', 3, 6); return 1; }
  if (evHit('queen', x, y, z, r, dmg)) return 1;
  queenHurt(Math.min(0.07, dmg * 0.0065) * (D.st === 'stun' ? 1.4 : 1), x, y, z); return 1;
}
function queenNear(x, y, z, r) { const D = SQ.q; return queenOn(D) && (Math.hypot(x - D.x, (y - D.y - 1.7) * 0.55, z - D.z) < r + 1.05 || D.mirrors.some(O => Math.hypot(x - O.x, z - O.z) < r + 1 && y < 4.6)); }
function mirrorBreak(D, O) {
  D.mirrors.splice(D.mirrors.indexOf(O), 1); scene.remove(O.m); burst(O.x, 2, O.z, 110, 'glass', 2); burst(O.x, 2, O.z, 40, 'snow', 1.6); noiseBurst(0.7, 4200, 1.4, 0.4, 'bandpass', 1500); PHYS.shake = Math.max(PHYS.shake, 0.5);
  if (D.mirrors.length) toast(t('square.mirror', { n: D.mirrors.length }), 1.8); else { toast(t('square.open'), 2.6); queenDo('fall', 0.9); }
}
function queenHurt(d, x, y, z) {
  const D = SQ.q, was = D.hp; D.hp -= d; D.hurtT = 0.2; burst(x, y, z, 14, 'glass', 1.1); burst(x, y, z, 6, 'spark', 1); tone(880, 0.12, 0.08, 'square'); tone(620, 0.16, 0.06, 'triangle', 0.04); queenHud();
  if (D.hp <= 0) { queenWin(); return; }
  for (const lim of [0.66, 0.33]) if (was > lim && D.hp <= lim) { D.hp = lim; queenHud(); queenDo('shield', 1.6); toast(t('square.mirrors'), 3); noiseBurst(1.2, 3000, 1, 0.3, 'bandpass', 600); return; }
}
function queenBite(x, z, power = 4.5) {
  const D = SQ.q; if (!queenOn(D) || D.safeT > 0) return;
  D.safeT = 1.7; D.me--; knock(x, z, power); burst(squareMe().x, squareMe().y + 1, squareMe().z, 40, 'glass', 1); queenHud();
  if (D.me > 0) { toast(t('square.hurt', { n: D.me }), 1.8); return; }
  toast(t('square.lost'), 6); D.S.mem.rest = 8; queenDo('gone', 4); queenHud(); for (const f of [660, 554, 440, 330]) tone(f, 0.5, 0.09, 'sine', (660 - f) / 500);
}
function queenWin() {
  evWon('queen'); const D = SQ.q, S = D.S; D.hp = 0; queenDo('melt', 6); queenHud(); for (const o of [...D.shards, ...D.spikes, ...D.rings]) scene.remove(o.m); for (const s of D.spikes) scene.remove(s.w); D.shards.length = D.spikes.length = D.rings.length = 0;
  for (const M of [...MON.list]) if (M.home === S) { burst(M.x, M.y + 1, M.z, 40, 'snow', 1.4); monDrop(M); }
  S.mem.won = true; SQ.wins++; try { localStorage.setItem('brezh.newyear.v1', SQ.wins); } catch (e) { /* private mode */ }
  toast(t('square.win'), 5); for (const [i, f] of [523, 659, 784, 1047, 1319].entries()) tone(f, 0.6, 0.1, 'triangle', i * 0.16);
}
// a shard in front of the blade flies back
function queenParry(o, d) {
  const D = SQ.q; if (!D) return;
  for (const B of D.shards) { if (B.back) continue; _qa.copy(B.p).sub(o); const L = _qa.length(); if (L > 4.2 || _qa.dot(d) < L * 0.35) continue; B.back = true; B.t = 0; tone(1700, 0.2, 0.1, 'triangle'); burst(B.p.x, B.p.y, B.p.z, 20, 'glass', 1); VM.kick = 0.08; }
}
const _qa = new THREE.Vector3(), _qb = new THREE.Vector3();
let _qGeo = null;
const queenGeo = () => _qGeo || (_qGeo = { shard: new THREE.OctahedronGeometry(0.2).scale(1, 1, 3.4), spike: new THREE.ConeGeometry(0.75, 3.4, 6).translate(0, 1.7, 0), small: new THREE.ConeGeometry(0.4, 2, 5).translate(0, 1, 0), mark: new THREE.RingGeometry(1.05, 1.35, 30).rotateX(-Math.PI / 2), ring: new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2) });
function queenShards(D, n, sp) {
  const R = squareRes(), me = squareMe(), a0 = Math.atan2(me.x - D.x, me.z - D.z), y0 = D.y + 2.3, flat = Math.hypot(me.x - D.x, me.z - D.z) || 1, vy = (me.y + 1.1 - y0) / flat;
  for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.17, m = new THREE.Mesh(queenGeo().shard, R.shard), v = new THREE.Vector3(Math.sin(a), vy, Math.cos(a)).multiplyScalar(sp), p = new THREE.Vector3(D.x + Math.sin(a) * 1.3, y0, D.z + Math.cos(a) * 1.3); m.position.copy(p); m.lookAt(_qa.copy(p).add(v)); scene.add(m); D.shards.push({ m, p, v, t: 0, back: false }); }
  D.open = 1; noiseBurst(0.4, 3200, 1.4, 0.3, 'bandpass', 900);
}
function queenSpike(D, x, z, w = 0.95) {
  const R = squareRes(), G0 = queenGeo(), m = new THREE.Group(), k = new THREE.Mesh(G0.mark, R.mark); const a = new THREE.Mesh(G0.spike, R.crys); m.add(a); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(G0.small, R.crys); b.position.set(Math.cos(i * 1.6) * 0.7, 0, Math.sin(i * 1.6) * 0.7); b.rotation.set(Math.sin(i * 1.6) * 0.35, 0, -Math.cos(i * 1.6) * 0.35); m.add(b); }
  const y = groundAt(x, z, 1); m.position.set(x, y - 4, z); k.position.set(x, y + 0.09, z); scene.add(m, k); D.spikes.push({ m, w: k, x, y, z, t: -w, W: w, did: false });
}
function queenStuff(D, dt) {
  const me = squareMe(), on = queenOn(D);
  for (let i = D.shards.length - 1; i >= 0; i--) {
    const B = D.shards[i], a = B.p.clone(); B.t += dt; if (B.back) B.v.copy(_qb.set(D.x, D.y + 1.8, D.z)).sub(B.p).normalize().multiplyScalar(30);
    B.p.addScaledVector(B.v, dt); B.m.position.copy(B.p); B.m.lookAt(_qa.copy(B.p).add(B.v)); if (Math.random() < 0.7) emit(PART.add, B.p.x, B.p.y, B.p.z, R_(0.4), R_(0.4), R_(0.4), 0.4, 0.14, 0.4, 0.8, 1, 0, 1);
    let gone = B.t > 3;
    if (B.back) { if (B.p.distanceTo(_qb.set(D.x, D.y + 1.8, D.z)) < 1.4) { gone = true; queenHit(B.p.x, B.p.y, B.p.z, 0.6, 3); if (SQ.q !== D || !D.shards.length) return; } }
    else if (Math.hypot(B.p.x - me.x, (B.p.y - me.y - 1) * 0.7, B.p.z - me.z) < 0.8) { gone = true; queenBite(B.p.x - B.v.x, B.p.z - B.v.z, 3.5); }
    else if (segHit(a.x, a.y, a.z, B.p.x, B.p.y, B.p.z, 0.1, true) || B.p.y < 0.1) gone = true;
    if (gone) { burst(B.p.x, B.p.y, B.p.z, 12, 'glass', 0.8); scene.remove(B.m); D.shards.splice(i, 1); }
  }
  for (let i = D.spikes.length - 1; i >= 0; i--) {
    const K = D.spikes[i]; K.t += dt; K.w.scale.setScalar(K.t < 0 ? 1.25 + 0.25 * K.t / K.W : 0.001);
    if (K.t >= 0) { K.m.position.y = K.y - 4 + 4 * (K.t < 0.1 ? K.t / 0.1 : K.t < 1.1 ? 1 : Math.max(0, 1 - (K.t - 1.1) / 0.5)); if (!K.did) { K.did = true; burst(K.x, K.y + 0.4, K.z, 24, 'snow', 1.3); noiseBurst(0.25, 1800, 1, 0.25, 'bandpass', 500); if (Math.hypot(me.x - K.x, me.z - K.z) < 1.35 && me.y < K.y + 2.4) queenBite(K.x + R_(0.2), K.z + R_(0.2), 5); } }
    if (K.t > 1.6) { scene.remove(K.m); scene.remove(K.w); D.spikes.splice(i, 1); }
  }
  for (let i = D.rings.length - 1; i >= 0; i--) {
    const K = D.rings[i]; K.r += 11 * dt; K.m.scale.set(K.r, 1, K.r); const d = Math.hypot(me.x - K.x, me.z - K.z);
    for (let j = 0; j < 8; j++) { const a = Math.random() * 6.28; emit(PART.add, K.x + Math.cos(a) * K.r, 0.35, K.z + Math.sin(a) * K.r, Math.cos(a) * 3, 1 + Math.random() * 1.5, Math.sin(a) * 3, 0.35, 0.22, 0.5, 0.85, 1, 4, 1); }
    if (on && !K.did && Math.abs(d - K.r) < 0.45) { K.did = true; if (me.y < 0.55 && !(DRIVE.car && me.y > 1.2)) queenBite(K.x, K.z, 5); }
    if (K.r > 30) { scene.remove(K.m); D.rings.splice(i, 1); }
  }
  for (const O of D.mirrors) { O.t += dt; O.hit = Math.max(0, O.hit - dt); O.m.position.y = -5 * Math.max(0, 1 - O.t / 0.8) ** 2; O.m.rotation.y = O.a + Math.sin(TT * 0.8 + O.a) * 0.3 + R_(O.hit * 0.4); if (Math.random() < 0.25) { _qa.set(D.x - O.x, D.y + 1.5 - 2.5, D.z - O.z); emit(PART.add, O.x, 2.5, O.z, _qa.x, _qa.y, _qa.z, 0.95, 0.13, 0.4, 0.8, 1, 0, 0); } }
}
function queenTick(dt) {
  const D = SQ.q; if (!D) return; const S = D.S, P = D.P, me = squareMe(), dist = Math.hypot(me.x - D.x, me.z - D.z), to = Math.atan2(me.x - D.x, me.z - D.z), rage = D.hp <= 0.33 ? 1.35 : D.hp <= 0.66 ? 1.15 : 1;
  if (MAD.mode) { queenEnd(); return; }
  D.t += dt; D.safeT -= dt; D.hurtT -= dt; D.open = Math.max(0, D.open - dt * 2); const u = Math.min(1, D.t / D.T), ez = u * u * (3 - 2 * u);
  if (queenOn(D) && Math.hypot(me.x - S.x, me.z - S.z) > 75) { toast(t('square.fled'), 3); S.mem.rest = 6; queenDo('gone', 3); queenHud(); }
  if (queenOn(D)) { D.beat -= dt; if (D.beat <= 0) { D.beat = 0.42 / rage; D.bn = (D.bn || 0) + 1; const N = [220, 262, 330, 262, 208, 262, 330, 415]; tone(N[D.bn % 8] * (D.bn % 32 > 15 ? 0.89 : 1), 0.4, 0.045, 'triangle'); if (D.bn % 4 === 0) tone(55, 0.3, 0.1, 'sine'); } }
  const pa = Math.atan2(me.z - S.z, me.x - S.x), glide = (r, y, k) => { let da = pa - D.a; da = Math.atan2(Math.sin(da), Math.cos(da)); D.a += clamp(da, -0.5 * dt * rage, 0.5 * dt * rage); const tx = S.x + Math.cos(D.a) * r, tz = S.z + Math.sin(D.a) * r, f = 1 - Math.exp(-dt * k); D.x += (tx - D.x) * f; D.z += (tz - D.z) * f; D.y += (y - D.y) * f; };
  let lift = 0, bow = 0;
  switch (D.st) {
    case 'come': { const a = 1.5708 + (1 - ez) * 9, r = 15 * ez + 0.5, [x, z] = S.toL(Math.cos(a) * r, Math.sin(a) * r); D.x = x; D.z = z; D.y = 38 * (1 - ez) + 0.5; D.ry = D.t < 4 ? D.ry + dt * 5 : to; D.a = Math.atan2(D.z - S.z, D.x - S.x); lift = 1; for (let i = 0; i < 8; i++) emit(PART.soft, D.x + R_(2), D.y + R_(2), D.z + R_(2), R_(3), R_(2), R_(3), 1.3, 0.3, 0.8, 0.92, 1, 0.5, 1, 0.5); if (u >= 1) { queenDo('idle', 1.4); queenTip('fight', 3.5, 9); } break; }
    case 'idle': { const r = clamp(Math.hypot(me.x - S.x, me.z - S.z) - 4, 14.5, 24); glide(r, 0.45 + Math.sin(D.t * 2.2) * 0.2, 1.4); D.ry = to;
      if (u >= 1 && dist < 45) { const A = ['cast', 'spikes', 'wave', 'cast', D.hp <= 0.66 ? 'snowmen' : 'spikes'][D.pat++ % 5]; queenDo(A, A === 'spikes' ? 3 : A === 'wave' ? 1.1 : 0.9); if (A === 'wave') queenTip('jump', 1.8, 3); if (A === 'spikes') queenTip('run', 1.8, 2); } break; }
    case 'cast': lift = u; D.ry = to; glide(clamp(Math.hypot(D.x - S.x, D.z - S.z), 14.5, 24), 0.7, 2); if (u >= 1) { queenShards(D, D.hp <= 0.33 ? 7 : 5, 13 * rage); if (WPN.list[WPN.i] === 'sword') queenTip('parry', 2.2, 2); if (++D.wards % 2 && D.hp <= 0.66) queenDo('cast', 0.55); else queenDo('idle', 1.7 / rage); } break;
    case 'spikes': lift = 0.8; D.ry = to; if (D.t > D.n * 0.55 / rage && D.n < 5) { D.n++; const v = DRIVE.car ? DRIVE.car.b.velocity : { x: PL.vx, z: PL.vz }; queenSpike(D, me.x + v.x * 0.35, me.z + v.z * 0.35); if (D.hp <= 0.33) queenSpike(D, me.x + R_(4), me.z + R_(4)); } if (u >= 1) queenDo('idle', 1.2 / rage); break;
    case 'wave': D.ry = to; D.y += ((u < 0.7 ? 3 : 0.3) - D.y) * Math.min(1, dt * (u < 0.7 ? 5 : 16)); lift = 1; if (u >= 1) { const m = new THREE.Mesh(queenGeo().ring, squareRes().mark); m.position.set(D.x, 0.3, D.z); scene.add(m); D.rings.push({ m, x: D.x, z: D.z, r: 1, did: false }); PHYS.shake = Math.max(PHYS.shake, 0.6); noiseBurst(0.6, 180, 0.9, 0.5, 'lowpass', 60); burst(D.x, 0.4, D.z, 60, 'snow', 1.8); if (D.hp <= 0.5 && (D.wv = (D.wv || 0) + 1) % 2) queenDo('wave', 0.7); else queenDo('idle', 1.8 / rage); } break;
    case 'snowmen': lift = u; D.ry = to; if (u >= 1) { let n = MON.list.filter(M => M.home === S).length; for (let i = 0; i < 2 && n < 3 && !evGuest('queen'); i++, n++) { const a = D.a + (i ? 0.35 : -0.35), M = monSpawn('snowman', S.x + Math.cos(a) * 21, S.z + Math.sin(a) * 21, 1); M.home = S; burst(M.x, 1, M.z, 50, 'snow', 1.6); } queenDo('idle', 1.6); } break;
    case 'shield': glide(10.5, 7.5, 2.2); D.ry = to; lift = 1; P.ice.visible = true;
      if (u >= 1 && !D.n) { D.n = 1; const R = squareRes(); for (let i = 0; i < 3; i++) { const a = pa + (i - 1) * 1.15, r = 21 + (i % 2) * 3, m = new THREE.Group(), x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r; box(2.3, 4, 0.22, R.crys, 0, 2.4, 0, m); box(1.8, 3.4, 0.26, R.eye, 0, 2.4, 0, m).material = R.bubble; for (let j = 0; j < 7; j++) { const q = (j - 3) * 0.36, c = mesh(new THREE.ConeGeometry(0.2, 1.5 - Math.abs(j - 3) * 0.2, 5), R.crys, q * 1.05, 4.7 - Math.abs(j - 3) * 0.12, 0, m); c.rotation.z = -q * 0.45; } box(2.8, 0.5, 1, R.crys, 0, 0.25, 0, m); bendTree(m); m.position.set(x, -5, z); scene.add(m); D.mirrors.push({ m, x, z, a: Math.atan2(S.x - x, S.z - z), hp: 5, hit: 0, t: 0 }); } D.shotT = 2; }
      if (D.n) { D.shotT -= dt * rage; if (D.shotT <= 0) { D.shotT = 2.4; queenShards(D, 3, 12); } } break;
    case 'fall': P.ice.visible = false; D.y = D.from[1] * (1 - u * u); D.ry += dt * 6; if (u >= 1) { D.y = 0; PHYS.shake = Math.max(PHYS.shake, 0.8); burst(D.x, 0.4, D.z, 70, 'snow', 2); noiseBurst(0.6, 140, 0.9, 0.5, 'lowpass', 50); queenDo('stun', 3.8); } break;
    case 'stun': bow = 1; if (Math.random() < 0.4) emit(PART.add, D.x + Math.cos(D.t * 5) * 0.8, D.y + 3, D.z + Math.sin(D.t * 5) * 0.8, 0, 0, 0, 0.5, 0.2, 1, 0.9, 0.4, 0, 0); if (u >= 1) { D.pat = 4; queenDo('idle', 1); } break;
    // anger turns into water and light
    case 'melt': D.ry += dt * (1 + D.t * 1.5); D.y = 0.3 + ez * 5; lift = 1; D.k = D.t > 4 ? Math.max(0.01, 1 - (D.t - 4) / 2) : 1; for (let i = 0; i < 8; i++) emit(PART.add, D.x + R_(1), D.y + 0.4 + Math.random() * 3, D.z + R_(1), R_(1), 1 + Math.random() * 2, R_(1), 1.5, 0.2, 1, 0.8 - Math.random() * 0.2, 0.35, -0.5, 0.5); if (u >= 1) { queenEnd(); squareParty(S); return; } break;
    case 'gone': D.y += dt * (4 + D.t * 10); D.ry += dt * 6; lift = 1; if (u >= 1) { queenEnd(); return; } break;
  }
  if (!DRIVE.car && queenOn(D) && D.y < 2 && dist < 1.4 && PL.y < 2.5) { const nx = D.x + (PL.x - D.x) / (dist || 1) * 1.4, nz = D.z + (PL.z - D.z) / (dist || 1) * 1.4; if (!blockedAt(nx, nz, PL.y, PL.x, PL.z)) { PL.x = nx; PL.z = nz; } }
  for (const Q0 of PHYS.props.values()) if (Q0.spec.thrown && !Q0.dead) { const p = Q0.b.position; if (queenNear(p.x, p.y, p.z, 0.25)) { Q0.dead = true; queenHit(p.x, p.y, p.z, 0.3, Q0.spec.dmg || 1); if (SQ.q !== D) return; } }
  queenStuff(D, dt); if (SQ.q !== D) return;
  D.g.position.set(D.x + (D.hurtT > 0 ? R_(0.08) : 0), D.y, D.z); D.g.rotation.y = D.ry; D.g.scale.setScalar(D.k); P.body.rotation.x += ((bow ? 0.5 : 0.06) - P.body.rotation.x) * Math.min(1, dt * 5); P.body.rotation.z = Math.sin(TT * 1.6) * 0.05;
  D.lift = (D.lift || 0) + (lift - (D.lift || 0)) * Math.min(1, dt * 7); P.arm1.rotation.set(-0.5 - D.lift * 1.1, 0, 0.35); P['arm-1'].rotation.set(-0.2 - D.lift * 1.5, 0, -0.4 - D.lift * 0.4); P.staff.rotation.x = 0.5 + D.lift * 1.0; P.gem.rotation.y = TT * 3; P.gem.scale.setScalar(1 + D.open * 0.8 + D.lift * 0.3);
  P.cape.scale.set(1 + Math.sin(TT * 3) * 0.04, 1, 1 + Math.sin(TT * 2.3) * 0.06); squareRes().dress.emissive.setHex(D.hurtT > 0 ? 0x80b0e0 : D.st === 'melt' ? 0xc08030 : 0x1c4a80);
  if (POST.n % 2 === 0) SKY.dl.shadow.needsUpdate = true;
}
// ---------- every frame: the tree follows the nearest square, sacks drift, the clock goes ----------
const SQS = { t: 0, near: null, gifts: [] };
function squareTick(dt) {
  SQS.t -= dt; const me = squareMe();
  if (SQS.t <= 0) { SQS.t = 1; SQS.near = MAD.mode ? null : squareNear(me.x, me.z, 5); }
  const N = SQS.near, T = N && squareTree(), mem = N && squareMem(N.key);
  if (SQ.tree) SQ.tree.g.visible = !!N && !MAD.mode;
  let cur = null; for (const B of blocks.values()) if (B.square && Math.hypot(me.x - B.square.x, me.z - B.square.z) < 45) cur = B.square; SQ.cur = MAD.mode ? null : cur;
  if (!N) { for (const o of SQS.gifts) o.visible = false; if (SQ.q) queenEnd(); return; }
  if (T.key !== N.key) { T.key = N.key; T.g.position.set(N.x, 0, N.z); }
  // light: the count of bulbs is the height, each colour breathes in its own time; a dark tree has a faint blue breath
  const lit = mem.lit; if (T.lit !== lit) { T.lit = lit; for (const im of T.bulbs) { im.count = lit > 0 ? Math.max(1, Math.round(T.per * lit)) : T.per; im.visible = lit > 0 || im === T.bulbs[0]; } }
  const sh = N.d < 130; if (T.sh !== sh) { T.sh = sh; T.g.traverse(o => { if (o.isMesh) o.castShadow = sh && !T.bulbs.includes(o) && o !== T.star; }); }
  squareRes().lamps.forEach((m, i) => { if (lit > 0) m.color.setHex(SQ_COL[i]).multiplyScalar(2.6 + 1.9 * Math.sin(TT * 2.4 + i * 1.26)); else m.color.setRGB(0.05, 0.08, 0.13 + 0.05 * Math.sin(TT + i)); });
  if (lit >= 1) squareRes().star.color.setRGB(5 + Math.sin(TT * 3), 2.6, 0.5); else squareRes().star.color.setRGB(0.1, 0.12, 0.2); T.star.rotation.y += dt * 0.5;
  // the stolen sacks: a bubble each, wandering in a circle over the roofs
  if (!SQS.gifts.length) for (let i = 0; i < SQ.N; i++) { const g = squareSack(squareRes()); const b = mesh(new THREE.SphereGeometry(2.3, 20, 14), squareRes().bubble, 0, 0.9, 0, g, { cast: false }); void b; bendTree(g); scene.add(g); SQS.gifts.push(g); }
  mem.gifts.forEach((K, i) => {
    const o = SQS.gifts[i]; o.visible = false; if (!K.on) return;
    const a = TT * 0.22 + K.ph, x = K.x + Math.cos(a) * 9, y = K.y + Math.sin(TT * 0.9 + K.ph) * 1.5, z = K.z + Math.sin(a) * 9; o.position.set(x, y, z); o.rotation.y = TT * 0.8 + K.ph; K.at = [x, y, z];
    const d = Math.hypot(me.x - x, me.y - y, me.z - z); o.visible = d < 240; if (d < 240 && Math.random() < 0.5) emit(PART.add, x + R_(2), y + R_(2), z + R_(2), 0, 0.6, 0, 1.4, 0.3, 0.7, 0.85, 1, 0, 0.5);
    if (d > (DRIVE.car ? 6.5 : 3)) return;
    K.on = false; mem.got++; evAct('gift', N.key, i); burst(x, y, z, 90, 'glass', 2.2); burst(x, y, z, 50, 'spark', 2); for (const [j, f] of [784, 988, 1175, 1568].entries()) tone(f, 0.35, 0.1, 'triangle', j * 0.09);
    toast(t(mem.got < SQ.N ? 'square.got' : 'square.all', { n: mem.got, m: SQ.N }), 4);
  });
  for (const B of blocks.values()) {
    const S = B.square; if (!S) continue; const d = Math.hypot(me.x - S.x, me.z - S.z);
    const near = d < 150; for (const o of S.fine) o.visible = near; S.sacks.forEach((o, i) => { o.visible = near && i < S.mem.got; });
    for (const [h, m] of S.hands) { const min = S.mem.won ? (S.show > 0 ? 55 + Math.min(5, (34 - S.show) / 2.5) : 60 + (TT / 60) % 60) : 55 + 0.4 * Math.sin(TT * 2); m.rotation.z = -min / 60 * 6.2832; h.rotation.z = -(11 + min / 60) / 12 * 6.2832; }
    S.bell.rotation.x = S.show > 21 ? Math.sin(TT * 6) * 0.5 : 0; for (const L of S.lights) L.l.intensity = L.max;
    if (S.show > 0) squarePartyTick(S, dt);
    if (d > 60 || SQ.q || S.show > 0) continue;
    if (!S.said && !S.mem.won) { S.said = true; if (S.mem.got < SQ.N) toast(t('square.hello'), 6); if (!QST.done.has('newyear') && QST.id !== 'newyear' && !QST.st && !(QST.p > 0)) questOffer('newyear'); }
    S.mem.rest -= dt;
    if (S.mem.got >= SQ.N && !S.mem.won && d < 34 && S.mem.rest <= 0 && me.y < 6) queenStart(S);
  }
  queenTick(dt);
}
// where the quest sends: to the square, to the sleigh, after the next sack, back to the tree
function squareGoal() {
  const N = squareNear(PL.x, PL.z), me = squareMe(); if (!N || SQ.q) return null; const m = squareMem(N.key);
  if (m.got >= SQ.N) return N.d < 30 ? null : N;
  const fly = DRIVE.car && KINDS[DRIVE.car.spec.kind] && KINDS[DRIVE.car.spec.kind].fly;
  if (!fly) { let b = null, bd = 160; for (const C of CARS.values()) if (KINDS[C.spec.kind] && KINDS[C.spec.kind].fly) { const p = C.b.position, d = Math.hypot(p.x - me.x, p.z - me.z) - (C.spec.kind === 'sleigh' ? 60 : 0); if (d < bd) { bd = d; b = { x: p.x, y: p.y, z: p.z }; } } return N.d < 130 && b ? b : N; }
  let b = null, bd = 1e9; for (const K of m.gifts) if (K.on && K.at) { const d = Math.hypot(K.at[0] - me.x, K.at[1] - me.y, K.at[2] - me.z); if (d < bd) { bd = d; b = { x: K.at[0], y: K.at[1] - 2, z: K.at[2] }; } } return b || N;
}
