// ===== the metro line: after the mole is beaten the train runs from the first station through the cave to eight more =====
// every stop is a real station 260 m from the next one, with its own look, an exit to its place in the city and a kiosk
// up there to come back down. Frames of SPIN as in 54_metro: LINE.st[i].F the station with the tunnel to the east of it
const LKEYS = ['luna', 'sea', 'square', 'giant', 'castle', 'dino', 'ramps', 'weird'];
const LINE = { st: [], seen: new Set(), lead: null, map: null, t: 0, K: { g: null, F: metF(6), at: null, k: null, body: null, spots: {} } };
const LX0 = 800, LSTEP = 260, LH = 23;
const LCOL = { luna: '#e0408a', sea: '#1f9ac8', square: '#2f9a4a', giant: '#c87a30', castle: '#6a7a9a', dino: '#7a9a30', ramps: '#d8a020', weird: '#8a4ad0' };
try { for (const k of JSON.parse(localStorage.getItem('brezh.line.v1') || '[]')) if (LKEYS.includes(k)) LINE.seen.add(k); } catch (e) { /* private mode */ }
const lineX = (k) => k === 'home' ? MST : k === 'cave' ? MC : LX0 + LSTEP * LKEYS.indexOf(k);
const lineOf = (x, r = LH + 2) => { const i = Math.round((x - LX0) / LSTEP); return i >= 0 && i < LKEYS.length && Math.abs(x - LX0 - i * LSTEP) < r ? LKEYS[i] : Math.abs(x - MC) < 30 ? 'cave' : x < 60 ? 'home' : null; };
const lineTrain = () => { const k = lineOf(MTR.tx, 2); return k && Math.abs(MTR.tx - lineX(k)) < 1 ? k : null; };
function lineWhere() { const k = lineOf(PL.x - MTR.F.x); return k === 'cave' ? t('metro.place_cave') : k === 'home' ? t('metro.place') : k ? t(`metro.st_${k}`) : t('metro.tunnel'); }
function lineMapTex() {
  if (LINE.map) return LINE.map;
  return LINE.map = canvasTex(1536, 288, (g, w, h) => {
    g.fillStyle = '#f4efe0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a1a1a'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
    const S = ['home', 'cave', ...LKEYS], X = (i) => 90 + i * (w - 180) / (S.length - 1), y = h * 0.5; g.strokeStyle = '#d02a20'; g.lineWidth = 16; g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(S.length - 1), y); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    S.forEach((k, i) => { g.fillStyle = LCOL[k] || '#d02a20'; g.beginPath(); g.arc(X(i), y, 23, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.stroke(); const ws = t(`metro.to_${k}`).split(' '), up = i % 2; let s = 30; g.fillStyle = '#1c1c22'; g.font = `bold ${s}px sans-serif`; while (Math.max(...ws.map(q => g.measureText(q).width)) > 262) g.font = `bold ${--s}px sans-serif`; ws.forEach((q, j) => g.fillText(q, X(i), up ? y - 48 - (ws.length - 1 - j) * 32 : y + 50 + j * 32)); });
  });
}
const lineTint = (m, c, o = {}) => { const q = m.clone(); q.color.set(c); Object.assign(q, o); return q; };
// ---------- one station ----------
function lineBuild(i) {
  const k = LKEYS[i], R = MTR.res, g = new THREE.Group(), st = new THREE.Group(), F = metF(260), col = LCOL[k], S = { k, i, X: lineX(k), g, F, tick: null }; g.add(st); scene.add(g);
  const bx = (x0, x1, y0, y1, z0, z1, m) => bndM(x0, x1, y0, y1, z0, z1, m, st), solid = (x0, x1, y0, y1, z0, z1) => F.cols.push({ x0, x1, y0, y1, z0, z1, walk: true }), surf = (x0, x1, z0, z1, y) => F.surfs.push({ x0, x1, z0, z1, ya: y, yb: y, ax: 'x', a: x0, b: x1 });
  const light = (x, y, z, c, max, dist) => { const l = new THREE.PointLight(c, max, dist, 1.5); l.position.set(x, y, z); l.visible = false; g.add(l); const L = { l, g, p: new THREE.Vector3(), s: 0, max }; MTR.lights.push(L); LP.v.push(L); };
  const T = LINE_LOOK[k](R), H = LH;
  bx(-H, H, -0.4, 0, -7, 4.4, T.floor); surf(-H, H, -7, 4.4, 0); solid(-H, H, -1.4, -0.04, -7, 4.4); bx(-H, H, -0.02, 0.01, 3.9, 4.1, R.white);
  bx(-H, H, -0.8, -0.4, 4.4, 9, R.gravel); surf(-H, H, 4.4, 9, -0.4); solid(-H, H, -1.8, -0.44, 4.4, 9); for (const u of [-0.75, 0.75]) bx(-H, H, -0.4, -0.27, MTZ + u - 0.05, MTZ + u + 0.05, R.steel); for (let x = -H + 0.5; x < H; x += 1.6) bx(x, x + 0.35, -0.42, -0.34, MTZ - 1.2, MTZ + 1.2, R.rubber);
  bx(-H, H, -0.4, 3.5, 9, 9.3, T.wall); solid(-H, H, -1, 7, 9, 9.3); bx(-H, H, 0, 3.5, -7.3, -7, T.wall); solid(-H, H, -1, 7, -7.3, -7); for (const z of [-7, 8.85]) { bx(-H, H, 3.3, 3.5, z, z + 0.15, R.gold); bx(-H, H, 0.05, 0.6, z, z + 0.12, T.trim); }
  const V = mesh(new THREE.CylinderGeometry(8.3, 8.3, 2 * H, 24, 4, true, 0, Math.PI).rotateZ(Math.PI / 2), T.vault, 0, 3.4, 1, st, { cast: false }); V.scale.y = 0.42;
  for (const s of [-1, 1]) { const x0 = s > 0 ? H : -H - 0.4, x1 = x0 + 0.4; bx(x0, x1, -0.4, 7.2, -7.3, 3.5, T.wall); solid(x0, x1, -1, 7, -7.3, 3.5); bx(x0, x1, 4.1, 7.2, 3.5, 9.3, T.wall); bx(x0, x1, -0.4, 4.1, 8.9, 9.3, T.wall); for (const z of [3.5, 8.9]) bx(x0 - 0.05, x1 + 0.05, -0.4, 4.1, z - 0.12, z + 0.12, R.gold); bx(x0 - 0.05, x1 + 0.05, 4, 4.25, 3.4, 9, R.gold); }
  // names on both walls, the map of the line, a bench, the way out and the button that calls the train
  const name = lineTint(R.name, 0xffffff); name.map = name.emissiveMap = canvasTex(1024, 160, (c, w, h) => { c.fillStyle = '#f4efe0'; c.fillRect(0, 0, w, h); c.fillStyle = col; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14); c.textAlign = 'center'; c.textBaseline = 'middle'; let s = 96; do c.font = `bold ${s--}px sans-serif`; while (c.measureText(t(`metro.st_${k}`)).width > w - 60); c.fillText(t(`metro.st_${k}`), w / 2, h * 0.54); });
  for (const x of [-9, 9]) { mesh(new THREE.PlaneGeometry(7, 1.05), name, x, 2.6, 8.95, st, { cast: false }).rotation.y = Math.PI; mesh(new THREE.PlaneGeometry(5.4, 0.82), name, x * 1.1, 2.75, -6.94, st, { cast: false }); }
  const mm = lineTint(R.name, 0xffffff); mm.map = mm.emissiveMap = lineMapTex(); mesh(new THREE.PlaneGeometry(7, 1.31), mm, 0, 2, -6.93, st, { cast: false }); mesh(new THREE.PlaneGeometry(7, 1.31), mm, 0, 1.9, 8.93, st, { cast: false }).rotation.y = Math.PI; LINE.mm = mm;
  bx(-1.6, 1.6, 0.4, 0.5, -6.7, -6.1, R.seat); for (const u of [-1.3, 1.3]) bx(u - 0.08, u + 0.08, 0, 0.4, -6.6, -6.2, R.gold); solid(-1.6, 1.6, 0, 0.5, -6.7, -6.1);
  bx(-H, -H + 0.12, 0, 2.9, -4.4, -1.6, R.gold); bx(-H, -H + 0.16, 0.05, 2.7, -4.2, -1.8, R.iron); bx(-H, -H + 0.18, 0.05, 2.7, -3.03, -2.97, R.gold); { const o = mesh(new THREE.PlaneGeometry(3.4, 0.55).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(768, 128, (c, w, h) => { c.fillStyle = '#0c5a2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#eafff0'; c.textAlign = 'center'; c.textBaseline = 'middle'; const q = t('metro.exit_sign', { p: t(`metro.to_${k}`) }); let s = 76; do c.font = `bold ${s--}px sans-serif`; while (c.measureText(q).width > w - 40); c.fillText(q, w / 2, h * 0.54); }) }), -H + 0.1, 3.3, -3, st, { cast: false }); o.userData.keep = true; }
  cyl(0.09, 0.14, 1.15, R.iron, 2.6, 0.57, 3, st, 10); box(0.34, 0.3, 0.2, R.hat, 2.6, 1.2, 3, st); sph(0.09, R.red, 2.6, 1.24, 2.88, st, { cast: false }); solid(2.45, 2.75, 0, 1.3, 2.85, 3.15);
  for (const x of [-15, -5, 5, 15]) { cyl(0.03, 0.03, 1.3, R.gold, x, 6.1, 0, st, 6); sph(0.32, R.lamp, x, 5.3, 0, st, { cast: false }); mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 18).rotateX(Math.PI / 2), R.gold, x, 5.3, 0, st, { cast: false }); light(x, 4.5, 0, T.light || 0xffe4b8, 40, 18); }
  S.tick = T.deco({ g, st, bx, solid, light, R }) || null;
  lineTunnel(R, st, g, F, H, i < LKEYS.length - 1 ? LSTEP - H : H + 34, i === LKEYS.length - 1);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); bakeStatic(st); bendTree(g); SPIN.push(F); g.visible = false; return S;
}
function lineTunnel(R, st, g, F, x0, x1, blind) {
  const L = x1 - x0, n = Math.floor(L / 6.2); mesh(new THREE.CylinderGeometry(2.95, 2.95, L, 26, Math.ceil(L / 12), true).rotateZ(Math.PI / 2), R.tube, (x0 + x1) / 2, 1.3, MTZ, st, { cast: false });
  bndM(x0, x1, -0.8, -0.4, 3.4, 8.9, R.gravel, st); F.surfs.push({ x0, x1, z0: 3.4, z1: 8.9, ya: -0.4, yb: -0.4, ax: 'x', a: x0, b: x1 }); for (const u of [-0.75, 0.75]) bndM(x0, x1, -0.4, -0.27, MTZ + u - 0.05, MTZ + u + 0.05, R.steel, st);
  F.cols.push({ x0, x1, y0: -1.8, y1: -0.44, z0: 3.4, z1: 8.9, walk: true }, { x0, x1, y0: -1, y1: 5, z0: 3, z1: 3.6, walk: true }, { x0, x1, y0: -1, y1: 5, z0: 8.7, z1: 9.2, walk: true });
  if (blind) { bndM(x1 - 0.4, x1, -0.6, 4.4, 3, 9.4, R.rock, st); F.cols.push({ x0: x1 - 0.8, x1, y0: -1, y1: 5, z0: 3, z1: 9.4, walk: true }); bndM(x1 - 1.6, x1 - 1.2, 0, 0.5, 4.8, 7.6, R.hat, st); }
  const q = new THREE.InstancedMesh(new THREE.TorusGeometry(2.86, 0.13, 5, 20).rotateY(Math.PI / 2), R.rib, n), l = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.14, 0.12), R.tl, n), m = new THREE.Matrix4(); q.frustumCulled = l.frustumCulled = false; for (let i = 0; i < n; i++) { q.setMatrixAt(i, m.makeTranslation(x0 + 3 + i * 6.2, 1.3, MTZ)); l.setMatrixAt(i, m.makeTranslation(x0 + 5 + i * 6.2, 3, MTZ + (i % 2 ? 2.1 : -2.1))); } g.add(q, l);
}
// ---------- how the stations look: colours and a decoration that may move ----------
const lineCols = (K, m, cap, r = 0.45) => { for (const x of [-18, -12, 12, 18]) { cyl(r, r, 4.9, m, x, 2.45, -3.2, K.st, 14); cyl(r * 1.6, r * 1.1, 0.4, cap, x, 4.7, -3.2, K.st, 14); cyl(r * 1.15, r * 1.5, 0.3, cap, x, 0.15, -3.2, K.st, 14); K.solid(x - r, x + r, 0, 5, -3.2 - r, -3.2 + r); } };
const lineStripe = (a, b, n = 8, slant = 0) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = -n; i < n * 2; i += 2) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo((i + 1) * w / n, 0); g.lineTo((i + 1 + slant) * w / n, h); g.lineTo((i + slant) * w / n, h); g.fill(); } }, [1, 1]);
const LINE_LOOK = {
  luna: (R) => { const red = std({ map: lineStripe('#fff4ea', '#d8283a', 8, 4), roughness: 0.5 }), top = std({ map: lineStripe('#fff4ea', '#e0408a', 16), roughness: 0.6, side: THREE.DoubleSide }), balls = [0xff4060, 0x40a0ff, 0xffd040, 0x50d070, 0xc060ff].map(c => std({ color: c, roughness: 0.25, emissive: c, emissiveIntensity: 0.25 }));
    return { floor: lineTint(R.floor, 0xffb0c8), wall: lineTint(R.wall, 0xffc0d8), trim: balls[0], vault: top, light: 0xffd0e0, deco(K) {
      lineCols(K, red, R.gold); const c = dyn(group(-6.4, 0, -4.4, 0, K.g)); K.solid(-7.9, -4.9, 0, 3, -5.9, -2.9); cyl(1.6, 1.7, 0.25, R.gold, 0, 0.12, 0, c, 24); cyl(0.12, 0.12, 2.6, R.gold, 0, 1.4, 0, c, 10); mesh(new THREE.ConeGeometry(1.8, 0.8, 16), top, 0, 2.9, 0, c); for (let i = 0; i < 6; i++) { const h = group(Math.cos(i * 1.047) * 1.15, 0.9, Math.sin(i * 1.047) * 1.15, -i * 1.047, c); cyl(0.025, 0.025, 2, R.gold, 0, 0.3, 0, h, 6); const b = sph(0.22, balls[i % 5], 0, 0, 0, h); b.scale.set(0.8, 0.9, 1.5); sph(0.13, balls[i % 5], 0, 0.24, 0.32, h); hat(h, 0, 0.35, 0.32, 0.1); }
      for (let j = 0; j < 3; j++) { const x = [6, 14.5, -14.5][j]; for (let i = 0; i < 6; i++) { const a = i * 2.4, X = x + Math.cos(a) * 0.5, Z = -5.6 + Math.sin(a) * 0.5, y = 2.6 + (i % 3) * 0.45; sph(0.28, balls[(i + j) % 5], X, y, Z, K.st); const s = cyl(0.008, 0.008, y - 0.3, R.white, (X + x) / 2, y / 2, (Z - 5.6) / 2, K.st, 4); s.rotation.set(-(Z + 5.6) / y, 0, -(X - x) / y); } }
      const bulbs = [0, 1, 2].map(i => new THREE.MeshBasicMaterial({ color: [0xffd060, 0xff60a0, 0x60d0ff][i] })); for (let i = 0; i < 45; i++) sph(0.08, bulbs[i % 3], -22 + i, 3.75 + Math.abs(Math.sin(i * 0.7)) * -0.25, -6.7, K.st, { cast: false });
      return (dt) => { c.rotation.y += dt * 0.8; }; } }; },
  sea: (R) => { const deep = canvasTex(64, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#4ad0f0'); q.addColorStop(0.5, '#1470a8'); q.addColorStop(1, '#062a4c'); g.fillStyle = q; g.fillRect(0, 0, w, h); }), glass = new THREE.MeshBasicMaterial({ map: deep }), weed = std({ color: 0x2a9a60, roughness: 0.7, emissive: 0x0c4a2a });
    return { floor: lineTint(R.floor, 0x80c8e0), wall: lineTint(R.wall, 0x90d0e8), trim: R.blue, vault: lineTint(R.vault, 0x78c0dc), light: 0xa8e8ff, deco(K) {
      lineCols(K, lineTint(R.wall, 0xf0e4c8), R.gold, 0.4); for (const [x0, x1] of [[-17, -13.5], [-12.5, -4], [4, 12.5], [13.5, 22]]) { K.bx(x0, x1, 0.5, 2.25, -7.02, -6.97, R.iron); const p = mesh(new THREE.PlaneGeometry(x1 - x0 - 0.3, 1.55), glass, (x0 + x1) / 2, 1.38, -6.955, K.st, { cast: false }); p.userData.keep = true; for (let x = x0 + 0.5; x < x1 - 0.4; x += 0.7) { const h = 0.4 + (Math.abs(x * 7.3) % 0.7); mesh(new THREE.ConeGeometry(0.07, h, 5), weed, x, 0.62 + h / 2, -6.9, K.st, { cast: false }).rotation.z = Math.sin(x * 3) * 0.2; } }
      const n = 26, body = mergeGeometries([new THREE.SphereGeometry(0.13, 10, 7).scale(1.7, 1, 0.45).toNonIndexed(), new THREE.ConeGeometry(0.11, 0.2, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.3).translate(-0.28, 0, 0).toNonIndexed()]), im = new THREE.InstancedMesh(body, std({ color: 0xffffff, roughness: 0.4, emissive: 0x606060 }), n), c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0); im.frustumCulled = false; for (let i = 0; i < n; i++) im.setColorAt(i, c.set([0xff8020, 0xffe040, 0x40c0ff, 0xff5080, 0xf0f0f0][i % 5])); K.g.add(im); const hs = hatShoal(im, 0.1, 0.12, 0, 0.07); if (hs && hs.isObject3D && !hs.parent) K.g.add(hs);
      for (const x of [-19, -3.5, 3.5, 19]) { const o = mesh(new THREE.TorusGeometry(0.7, 0.13, 8, 24), R.gold, x, 1.7, 8.9, K.st, { cast: false }); mesh(new THREE.CircleGeometry(0.66, 24).rotateY(Math.PI), glass, x, 1.7, 8.92, K.st, { cast: false }).userData.keep = true; o.userData.keep = false; }
      return () => { for (let i = 0; i < n; i++) { const L = i % 2 ? [4.6, 12] : [-12, -4.6], w = L[1] - L[0], sp = 0.35 + (i % 5) * 0.12, u = (TT * sp / w + i * 0.137) % 2, d = u < 1 ? 1 : -1, f = u < 1 ? u : 2 - u; m.compose(v.set(L[0] + w * f, 0.85 + (i * 0.37 % 1) * 1.1 + Math.sin(TT * 1.3 + i) * 0.05, -6.86), q.setFromAxisAngle(up, d > 0 ? 0 : Math.PI), s); im.setMatrixAt(i, m); } im.instanceMatrix.needsUpdate = true; }; } }; },
  square: (R) => { const snow = lineTint(R.vault, 0xe4eefa), red = std({ color: 0xc01c28, roughness: 0.5, emissive: 0x300406 }), gr = std({ color: 0x1c7a3a, roughness: 0.5, emissive: 0x04240c });
    return { floor: lineTint(R.floor, 0xc8e0f4), wall: lineTint(R.wall, 0xd0e0f0), trim: red, vault: snow, light: 0xe8f0ff, deco(K) {
      const cane = std({ map: lineStripe('#ffffff', '#c81c28', 6, 3), roughness: 0.4 }); lineCols(K, cane, R.gold, 0.35); for (const [x, s] of [[-7, 0.75], [7, 0.75], [-20.5, 0.6], [21, 0.6], [15, 0.55]]) { const f = mesh(W_M.firGeo.clone(), W_M.fir, x, 0, -5.2, K.g, { cast: false }); f.scale.setScalar(s); f.userData.keep = true; K.solid(x - 0.3, x + 0.3, 0, 3, -5.5, -4.9); }
      for (let i = 0; i < 14; i++) { const x = (i % 2 ? 1 : -1) * (5.2 + (i * 1.37) % 4), z = -4 - (i * 0.77) % 2, s = 0.32 + (i % 3) * 0.14, b = [red, gr, R.blue][i % 3]; box(s, s, s, b, x, s / 2, z, K.st); box(s * 1.03, s * 1.03, s * 0.18, R.gold, x, s / 2, z, K.st); box(s * 0.18, s * 1.03, s * 1.03, R.gold, x, s / 2, z, K.st); }
      for (const x of [-10.5, 10.5]) { const s = group(x, 0, -5.4, 0, K.st); sph(0.55, M.snow, 0, 0.45, 0, s); sph(0.4, M.snow, 0, 1.2, 0, s); sph(0.28, M.snow, 0, 1.75, 0, s); const n = mesh(new THREE.ConeGeometry(0.05, 0.3, 6).rotateX(Math.PI / 2), R.hat, 0, 1.75, 0.38, s); n.castShadow = false; for (const e of [-1, 1]) sph(0.035, R.rubber, 0.1 * e, 1.85, 0.25, s); hat(s, 0, 1.95, 0, 0.24); K.solid(x - 0.45, x + 0.45, 0, 2, -5.8, -5); }
      const C = [0xff4040, 0x40ff70, 0x5090ff, 0xffd040].map(c => new THREE.MeshBasicMaterial({ color: c })), B = []; for (let j = 0; j < 4; j++) { const p = []; for (let i = j; i < 88; i += 4) p.push(new THREE.SphereGeometry(0.07, 6, 5).translate(-22 + i * 0.5, 4 - Math.abs(Math.sin(i * 0.5 * 0.52)) * 0.5, i % 8 < 4 ? -6.6 : 8.5)); const o = new THREE.Mesh(mergeGeometries(p), C[j]); K.g.add(o); B.push(o); }
      return () => { B.forEach((o, j) => { o.visible = Math.floor(TT * 2.5 + j) % 4 !== 0; }); }; } }; },
  giant: (R) => { const felt = std({ color: 0x6a6660, roughness: 1 }), gum = std({ color: 0x1c1c20, roughness: 0.6 });
    return { floor: lineTint(R.floor, 0xe0c8a0), wall: std({ color: 0xb8b4a8, map: W_M.gable.map, roughness: 0.95 }), trim: R.seat, vault: lineTint(R.vault, 0xd8c4a0), deco(K) {
      // it stands on the roof of the station: two felt boots come down through the ceiling
      const B = [-9, 9].map((x, i) => { const o = dyn(group(x, 0, -3.4, i ? 0.25 : -0.25, K.g)); cyl(1.25, 1.1, 6.6, felt, 0, 3.6, 0, o, 20); const f = sph(1.25, felt, 0, 0.85, 0.7, o); f.scale.set(0.95, 0.75, 1.5); rbox(2.4, 0.4, 3.6, 0.18, gum, 0, 0.2, 0.55, o); cyl(1.32, 1.32, 0.35, R.hat, 0, 5.2, 0, o, 20); K.solid(x - 1.2, x + 1.2, 0, 6, -4.7, -1.3); return o; });
      for (const x of [-19, 19]) for (let y = 0; y < 2; y++) { K.bx(x - 1.1, x + 1.1, 0.8 + y * 1.35, 1.9 + y * 1.35, -7, -6.93, R.white); K.bx(x - 0.98, x + 0.98, 0.9 + y * 1.35, 1.8 + y * 1.35, -6.95, -6.9, (x > 0) === !!y ? R.tl : gum); K.bx(x - 0.04, x + 0.04, 0.85 + y * 1.35, 1.85 + y * 1.35, -6.92, -6.88, R.white); }
      let was = 0; return () => { const p = TT % 9, o = B[Math.floor(TT / 9) % 2], u = p < 1.6 ? Math.sin(p / 1.6 * Math.PI) : 0; B[0].position.y = B[1].position.y = 0; o.position.y = u * 0.7; if (was > 0 && u === 0) { PHYS.shake = Math.max(PHYS.shake, 0.5); noiseBurst(0.5, 90, 0.9, 0.5, 'lowpass', 40); } was = u; }; } }; },
  castle: (R) => { const C = castleRes();
    return { floor: C.dark, wall: C.stone, trim: C.dark, vault: lineTint(C.stone, 0xb0b4c4, { side: THREE.DoubleSide }), light: 0xffb870, deco(K) {
      lineCols(K, C.stone, C.dark, 0.55); const F = []; for (const x of [-15.8, -7, 7, 15.8]) { mesh(new THREE.PlaneGeometry(1.1, 2.2), C.cloth, x - Math.sign(x) * 1.2, 2.1, -6.9, K.st, { cast: false }).userData.keep = true; for (const z of [-6.8, 8.7]) { cyl(0.06, 0.04, 0.6, C.iron, x, 1.9, z, K.st, 8); const f = mesh(new THREE.ConeGeometry(0.12, 0.45, 8), C.flame, x, 2.4, z, K.g, { cast: false }); F.push(f); } }
      for (const x of [-4.4, 4.4]) { const k = group(x, 0, -5.6, 0, K.st); box(1.2, 0.3, 1, C.dark, 0, 0.15, 0, k); for (const s of [-1, 1]) { cyl(0.13, 0.11, 0.9, C.iron, 0.17 * s, 0.75, 0, k, 10); cyl(0.09, 0.08, 0.75, C.iron, 0.4 * s, 1.5, 0.05, k, 10); sph(0.17, C.iron, 0.36 * s, 1.85, 0, k); } const b = sph(0.34, C.iron, 0, 1.55, 0, k); b.scale.set(1, 1.3, 0.75); cyl(0.2, 0.2, 0.36, C.iron, 0, 2.15, 0, k, 14); box(0.3, 0.05, 0.05, R.rubber, 0, 2.2, 0.19, k); box(0.06, 1.7, 0.02, R.steel, 0.42, 1.05, 0.3, k); box(0.3, 0.05, 0.05, C.gold, 0.42, 1.15, 0.3, k); hat(k, 0, 2.36, 0, 0.2); K.solid(x - 0.6, x + 0.6, 0, 2.4, -6.1, -5); }
      return () => { F.forEach((f, i) => { f.scale.set(1, 0.85 + 0.3 * Math.abs(Math.sin(TT * 9 + i * 2.1)), 1); }); }; } }; },
  dino: (R) => { const D = dinRes(), bone = std({ color: 0xece0c4, roughness: 0.6, emissive: 0x2a2418 }), stone = std({ map: MTR.res.rock.map, color: 0xd8b890, roughness: 1 });
    return { floor: lineTint(R.floor, 0xc8b070), wall: stone, trim: D.leaf, vault: lineTint(R.vault, 0xa8b888), light: 0xfff0b0, deco(K) {
      // a skeleton on a plinth, as in a museum
      K.bx(-12.5, 12.5, 0, 0.35, -6, -2.6, D.wood); K.solid(-12.5, 12.5, 0, 0.35, -6, -2.6); const g = group(0, 0.35, -4.3, 0, K.st), P = [[-11, 0.9], [-8, 1.5], [-5, 2.1], [-2, 2.5], [1, 2.55], [3.5, 2.8], [5.5, 3.6], [7, 3.9]].map(([x, y]) => new THREE.Vector3(x, y, 0)), cv = new THREE.CatmullRomCurve3(P); mesh(new THREE.TubeGeometry(cv, 60, 0.09, 6), bone, 0, 0, 0, g); for (let i = 0; i < 40; i++) { const p = cv.getPoint(i / 39), s = 0.1 + 0.13 * Math.sin(Math.min(1, i / 26) * 1.57); box(0.1, s * 2.4, s, bone, p.x, p.y + s * 0.5, 0, g); }
      for (let i = 0; i < 9; i++) { const x = -1.6 + i * 0.55, r = 0.85 + 0.35 * Math.sin((i + 1) / 10 * Math.PI); const o = mesh(new THREE.TorusGeometry(r, 0.05, 6, 20, Math.PI * 1.55), bone, x, 2.5 - r * 0.92, 0, g); o.rotation.set(0, Math.PI / 2, 0); o.rotation.order = 'YXZ'; o.rotation.z = Math.PI / 2 + 0.7 + Math.PI * 0; }
      const limb = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = cyl(r, r * 0.8, A.distanceTo(B), bone, 0, 0, 0, g, 8); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); }; for (const s of [-1, 1]) { limb([-1.8, 2.3, 0.35 * s], [-1.1, 1.25, 0.55 * s], 0.15); limb([-1.1, 1.25, 0.55 * s], [-1.9, 0.5, 0.55 * s], 0.11); limb([-1.9, 0.5, 0.55 * s], [-1.3, 0.05, 0.55 * s], 0.1); limb([3.2, 2, 0.5 * s], [3.8, 1.4, 0.6 * s], 0.07); limb([3.8, 1.4, 0.6 * s], [4.3, 1.55, 0.55 * s], 0.05); for (let k = -1; k < 2; k++) limb([-1.3, 0.05, 0.55 * s], [-0.8, 0.04, 0.55 * s + k * 0.16], 0.05); }
      const H = group(7.6, 4, 0, 0, g); rbox(1.6, 0.5, 0.75, 0.16, bone, 0.3, 0.15, 0, H); rbox(0.7, 0.75, 0.8, 0.2, bone, -0.5, 0.15, 0, H); const jaw = rbox(1.4, 0.18, 0.6, 0.06, bone, 0.25, -0.42, 0, H); jaw.rotation.z = -0.18; for (const s of [-1, 1]) { sph(0.13, R.rubber, -0.25, 0.3, 0.36 * s, H); for (let i = 0; i < 7; i++) { const q = mesh(new THREE.ConeGeometry(0.05, 0.2, 5), bone, -0.1 + i * 0.17, -0.17, 0.3 * s, H, { cast: false }); q.rotation.x = Math.PI; } } hat(H, -0.45, 0.5, 0, 0.42);
      for (const x of [-20, -16.5, 15.5, 19]) { cyl(0.6, 0.45, 0.6, D.wood, x, 0.3, -5.8, K.st, 12); K.solid(x - 0.5, x + 0.5, 0, 0.7, -6.3, -5.3); for (let i = 0; i < 9; i++) { const q = mesh(new THREE.ConeGeometry(0.16, 1.7, 4).scale(1, 1, 0.25).translate(0, 0.8, 0), D.fern, x, 0.55, -5.8, K.st, { cast: false }); q.rotation.set(0.75, i * 0.7, 0, 'YXZ'); } }
      for (const x of [-14, 13.5]) { const e = sph(0.45, D.egg, x, 0.5, -3.4, K.st); e.scale.y = 1.3; K.solid(x - 0.4, x + 0.4, 0, 1.1, -3.8, -3); } } }; },
  ramps: (R) => { const chk = canvasTex(128, 128, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#f0f0ec' : '#1a1a1e'; g.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } }, [1 / 3, 1 / 3]), or = std({ color: 0xf07818, roughness: 0.5, emissive: 0x401800 });
    return { floor: std({ map: chk, roughness: 0.3 }), wall: lineTint(R.wall, 0xf0d890), trim: or, vault: lineTint(R.vault, 0xe0d0a0), deco(K) {
      lineCols(K, std({ map: lineStripe('#1a1a1e', '#f0c020', 6, 3), roughness: 0.5 }), R.iron, 0.35);
      const T = [[-6.5, 0, 1], [6.5, 1, 3]].map(([x, k, c]) => { cyl(2.6, 2.7, 0.3, R.iron, x, 0.15, -4, K.st, 28); mesh(new THREE.TorusGeometry(2.6, 0.06, 6, 36).rotateX(Math.PI / 2), R.tl, x, 0.3, -4, K.st, { cast: false }); K.solid(x - 2.3, x + 2.3, 0, 1.8, -6.2, -1.9); const o = dyn(group(x, 0.3, -4, 0, K.g)), W = carWheel(), C = carTemplate(k); carShellInto(o, k, W_M.car[c]); mesh(C.head, carMats.headOn, 0, 0, 0, o); mesh(C.tail, carMats.tailOff, 0, 0, 0, o); for (const [a, b] of WHEELS) for (const [q, m] of [[W.tyre, M.rubber], [W.rim, M.chrome], [W.dark, M.dark]]) mesh(q, m, a, 0.32, b - Math.sign(b) * 0.03, o); return o; });
      for (const x of [-21, -15, 15, 21]) for (let j = 0; j < 3; j++) mesh(new THREE.TorusGeometry(0.34, 0.15, 8, 18).rotateX(Math.PI / 2), R.rubber, x, 0.15 + j * 0.28, -5.9, K.st); for (const x of [-10.5, -2.7, 2.7, 10.5]) { const c = mesh(new THREE.ConeGeometry(0.22, 0.7, 12), or, x, 0.38, -2.3, K.st); c.castShadow = false; cyl(0.15, 0.17, 0.12, R.white, x, 0.42, -2.3, K.st, 12); box(0.5, 0.05, 0.5, or, x, 0.03, -2.3, K.st); }
      return (dt) => { T[0].rotation.y += dt * 0.35; T[1].rotation.y -= dt * 0.35; }; } }; },
  weird: (R) => { const pur = std({ color: 0x8a50e0, roughness: 0.3, emissive: 0x401880 }), neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.6, 2.8) });
    return { floor: lineTint(R.floor, 0xa070d8), wall: lineTint(R.wall, 0xb898e8), trim: neon, vault: lineTint(R.vault, 0x8868c0), light: 0xd0a0ff, deco(K) {
      [-18, -12, 12, 18].forEach((x, i) => { const o = cyl(0.42, 0.42, 5.4, R.dark, x, 2.3, -3.8, K.st, 14); o.rotation.z = (i % 2 ? 1 : -1) * 0.22; K.solid(x - 0.5, x + 0.5, 0, 5, -4.3, -3.3); });
      // lamps grow out of the floor, benches hang from the ceiling
      for (const x of [-9, 9]) { cyl(0.04, 0.04, 1.3, R.gold, x, 0.65, -5.5, K.st, 6); sph(0.3, neon, x, 1.5, -5.5, K.st, { cast: false }); box(2, 0.1, 0.6, R.seat, x, 5.6, -2, K.st); for (const u of [-0.8, 0.8]) box(0.12, 0.45, 0.5, R.gold, x + u, 5.85, -2, K.st); K.solid(x - 0.2, x + 0.2, 0, 1.8, -5.7, -5.3); }
      const k = dyn(group(0, 3.9, -3.4, 0, K.g)); mesh(new THREE.TorusKnotGeometry(0.8, 0.2, 110, 12, 2, 3), pur, 0, 0, 0, k); const Q = Array.from({ length: 12 }, (_, i) => { const o = dyn(group(-20 + i * 3.6, 2.4 + (i % 3) * 0.7, -5.4 + (i % 2) * 1.4, i, K.g)); box(0.4, 0.4, 0.4, i % 3 ? pur : neon, 0, 0, 0, o); return o; });
      return (dt) => { k.rotation.x += dt * 0.7; k.rotation.y += dt * 0.5; Q.forEach((o, i) => { o.rotation.x += dt * 0.6; o.rotation.y += dt * 0.4; o.position.y = 2.4 + (i % 3) * 0.7 + Math.sin(TT + i) * 0.25; }); }; } }; }
};
// ---------- the line as a whole ----------
function lineInit() {
  if (LINE.st.length) return; const R = MTR.res; LINE.st = LKEYS.map((k, i) => lineBuild(i));
  const g = new THREE.Group(), st = new THREE.Group(), F = metF(300); g.add(st); scene.add(g); lineTunnel(R, st, g, F, MC + 30, LX0 - LH); bakeStatic(st); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = false; }); bendTree(g); SPIN.push(F); LINE.lead = { k: null, X: 0, g, F }; F.cx = (MC + LX0) / 2;
  for (const s of [-1, 1]) { const m = mesh(new THREE.PlaneGeometry(7, 1.31), LINE.mm, s * -9, 2, s * 8.86, MTR.g, { cast: false }); if (s > 0) m.rotation.y = Math.PI; }
  // the map hangs in the carriage too
  for (const x of [-5.4, 5.4]) { const m = mesh(new THREE.PlaneGeometry(2.7, 0.5), LINE.mm, x, 2.18, 1.265, MTR.tg, { cast: false }); m.rotation.y = Math.PI; }
}
// the frames follow the station the player came down by; only what is near is drawn and collides
function linePlace() { const F = MTR.F; for (const S of [...LINE.st, LINE.lead]) { S.F.x = F.x + S.X; S.F.y = F.y; S.F.z = F.z; S.g.position.set(S.F.x, S.F.y, S.F.z); } }
function lineOff() { for (const S of LINE.st.concat(LINE.lead || [])) { S.F.on = false; S.g.visible = false; } }
function lineTick(dt) {
  if (!LINE.st.length) return; const px = PL.x - MTR.F.x; MTR.g.visible = px < 800;
  for (const S of LINE.st) { S.F.on = px > S.X - 330 && px < S.X + 520; S.g.visible = S.F.on; if (S.tick && Math.abs(px - S.X) < 90) S.tick(dt); } LINE.lead.F.on = LINE.lead.g.visible = px > 300 && px < 1010;
}
function lineArrive(k, aboard) {
  metDo('won'); MTR.moving = 0; MTR.tv = 0; noiseBurst(0.8, 2400, 1, 0.25, 'bandpass', 700); if (!aboard) return;
  let msg = t('metro.arrive', { p: t(`metro.to_${k}`) }); if (LKEYS.includes(k) && !LINE.seen.has(k)) { LINE.seen.add(k); try { localStorage.setItem('brezh.line.v1', JSON.stringify([...LINE.seen])); } catch (e) { /* private mode */ } if (LINE.seen.size < LKEYS.length) msg += '. ' + t('metro.opened', { n: LINE.seen.size, m: LKEYS.length }); }
  toast(msg, 4.5); MTR.dest = metPlaces().findIndex(P => P.k === k); lineNext(true);
}
// skip: the lever never offers the fight with the mole by itself
function lineNext(skip) { const L = MTR.pl || (MTR.pl = metPlaces()), cur = lineTrain(); for (let i = 0; i < L.length; i++) { MTR.dest = (MTR.dest + 1) % L.length; if (L[MTR.dest].k !== cur && !(skip && L[MTR.dest].k === 'cave')) break; } }
function lineGo(k, call) {
  const X = lineX(k); if (call) MTR.tx = X + (k === 'weird' ? -150 : 150); MTR.goK = k; MTR.vm = call ? 24 : clamp(Math.abs(X - MTR.tx) / 9, 17, 115); MTR.moving = Math.sign(X - MTR.tx) || 1; MTR.door = call ? 0 : MTR.door; metDo('trip');
}
const LINE_IT = {
  out: { label: () => t('metro.exit_to', { p: t(`metro.to_${lineOf(PL.x - MTR.F.x)}`) }), act: () => { const k = lineOf(PL.x - MTR.F.x), P = metPlaces().find(q => q.k === k); if (P) metLeave(lineDoor(P)); } },
  call: { label: () => t('metro.call_train'), act: () => { lineGo(lineOf(PL.x - MTR.F.x), true); toast(t('metro.coming'), 3); tone(990, 0.15, 0.08, 'square'); } },
  down: { label: () => t('metro.enter'), act: () => metEnter(LINE.K.k) }
};
function lineItem(near) {
  if (!inMetro()) { const K = LINE.K; return K.F.on && Math.abs(PL.x - K.F.x) < 1.2 && PL.z - K.F.z > -1.4 && PL.z - K.F.z < 2 && PL.y < 1.2 ? LINE_IT.down : null; }
  if (MTR.st !== 'won' && MTR.st !== 'trip') return null; const k = lineOf(PL.x - MTR.F.x), S = LINE.st.find(q => q.k === k); if (S && near(S.F, -LH + 0.2, 0, -3, 2.6)) return LINE_IT.out;
  if (MTR.st === 'won' && k && k !== 'cave' && lineTrain() !== k && near(S ? S.F : MTR.F, S ? 2.6 : MST, 0, S ? 3 : 3.4, S ? 2 : 3.4)) return LINE_IT.call; return null;
}
// the quest of the line points at the train, or at the button that calls it
function lineGoal() { const k = lineOf(PL.x - MTR.F.x), F = MTR.F; if (!k || k === 'cave' || lineTrain() === k) return { x: MTR.T.x, y: MTR.T.y, z: MTR.T.z - 1.2 }; return { x: F.x + lineX(k) + (k === 'home' ? 0 : 2.6), y: F.y, z: F.z + 3 }; }
// ---------- the kiosk in the city: one for all, it stands at the nearest stop ----------
function lineSpot(P) {
  const K = LINE.K; if (K.spots[P.k]) return K.spots[P.k];
  for (let i = 0; i < 200; i++) { const r = 3 + i * 0.07, a = i * 2.4, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; let ok = true; for (let u = -1; u <= 1 && ok; u++) for (let v = -1; v <= 2 && ok; v++) if (solidAt(x + u * 1.8, z + v * 1.8, 0) || groundAt(x + u * 1.8, z + v * 1.8, 1.5) > 0.35 || giantTop(x + u * 1.8, z + v * 1.8) > 0.4) ok = false; if (ok) return K.spots[P.k] = { x, z }; }
  return null;
}
const lineDoor = (P) => { updateBlocks(P.x, P.z, true); const S = P.k === 'home' ? null : lineSpot(P); return S ? { x: S.x, z: S.z + 3, yaw: Math.PI } : P; };
function lineKiosk() {
  const K = LINE.K, R = mtrRes(), g = K.g = new THREE.Group(), st = new THREE.Group(), F = K.F, S = (x0, x1, z0, z1) => F.cols.push({ x0, x1, y0: 0, y1: 3, z0, z1, walk: true }), bx = (...a) => bndM(...a, st); g.add(st);
  bx(-1.7, 1.7, 0, 0.08, -1.7, 1.9, R.concrete); bx(-1.7, 1.7, 0.05, 2.7, -1.7, -1.5, R.wall); S(-1.7, 1.7, -1.7, -1.5); for (const s of [-1, 1]) { bx(s * 1.6 - 0.1, s * 1.6 + 0.1, 0.05, 0.9, -1.5, 1.5, R.wall); bx(s * 1.6 - 0.04, s * 1.6 + 0.04, 0.9, 2.5, -1.4, 1.4, R.glass); bx(s * 1.6 - 0.1, s * 1.6 + 0.1, 0.05, 2.7, 1.35, 1.55, R.dark); S(s * 1.6 - 0.12, s * 1.6 + 0.12, -1.5, 1.55); }
  bx(-1.95, 1.95, 2.65, 2.85, -1.95, 1.95, R.concrete); bx(-1.9, 1.9, 2.85, 2.95, -1.9, 1.9, M.snow); for (let i = 0; i < 5; i++) bx(-1.3, 1.3, 0.08, 0.1 + (4 - i) * 0.003, -1.45 + i * 0.42, -1.1 + i * 0.42, i % 2 ? R.iron : R.rubber); const s = mesh(new THREE.PlaneGeometry(2.8, 0.36), R.sign, 0, 2.45, 1.58, st, { cast: false }); s.userData.keep = true; sph(0.14, R.tl, 0, 2.5, 0, st, { cast: false });
  cyl(0.06, 0.06, 1.5, R.iron, 0, 3.6, 0, st, 8); { const m = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = box(L, 0.2, 0.2, R.red, (a[0] + b[0]) / 2, 4.75 + (a[1] + b[1]) / 2, 0, st); q.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); }; m([-0.6, -0.5], [-0.36, 0.55]); m([-0.36, 0.55], [0, -0.2]); m([0, -0.2], [0.36, 0.55]); m([0.36, 0.55], [0.6, -0.5]); }
  bakeStatic(st); bendTree(g); scene.add(g); SPIN.push(F); K.body = new CANNON.Body({ mass: 0, shape: new CANNON.Box(V3(1.7, 1.5, 1.7)) }); K.body.userData = { static: true }; K.body.position.set(0, -50, 0); PHYS.world.addBody(K.body);
}
function lineTop(dt) {
  const K = LINE.K; if (MAD.mode || !MTR.wins) { K.F.on = false; if (K.g) K.g.visible = false; return; }
  LINE.t -= dt; if (LINE.t <= 0) {
    LINE.t = 0.8; const me = DRIVE.car ? DRIVE.car.b.position : PL, L = LINE.pl || (LINE.pl = metPlaces()); let b = null, bd = 130; for (const P of L) { if (P.k === 'home' || P.k === 'cave') continue; const d = Math.hypot(P.x - me.x, P.z - me.z); if (d < bd) { bd = d; b = P; } }
    if (!b) K.k = null; else if (K.k !== b.k && blocks.has(Math.floor(b.x / BLOCK) + ',' + Math.floor(b.z / BLOCK))) { const S = lineSpot(b); if (S && Math.hypot(S.x - me.x, S.z - me.z) > 2.6) { if (!K.g) lineKiosk(); K.k = b.k; K.F.x = S.x; K.F.y = 0; K.F.z = S.z; K.g.position.set(S.x, 0, S.z); K.body.position.set(S.x, 1.5, S.z); K.body.aabbNeedsUpdate = true; K.body.updateAABB(); if (POST.n) SKY.dl.shadow.needsUpdate = true; } }
  }
  K.F.on = !!K.k; if (K.g) K.g.visible = K.F.on; if (K.body && !K.k && K.body.position.y > 0) { K.body.position.y = -50; K.body.aabbNeedsUpdate = true; K.body.updateAABB(); }
}
