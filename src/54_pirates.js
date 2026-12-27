// ===== the flying pirate ship: sails over the roofs, fires at you, drops a rope ladder; crew and captain are fought on
// deck with a sabre, then the ship is yours =====
// it turns, so its deck is a turned frame (SPIN in 00_core): walls and decks stay in ship coordinates (+x is the bow,
// y 0 the main deck) and every query brings the point there; whoever stands on deck is carried with it
const PIR = { g: null, wins: 0, st: 'far', t: 0, x: 0, y: 40, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, wy: 0, a: 0, home: null, hits: 0, me: 5, rest: 0, balls: [], crew: [], cap: null, bul: null, ring: null, climb: 0, ride: false, foot: null, hint: {}, hurtT: 0, seen: false, off: 0, col: { on: false, x: 0, y: 0, z: 0, c: 1, s: 0, r: 22, cols: [], surfs: [] } };
const PIR_GUNS = [-0.8, 4.2, 6.2], PL_X = 0.9;   // the gap in the rail with the ladder, starboard (z +)
try { PIR.wins = +(localStorage.getItem('brezh.pirates.v1') || 0) || 0; } catch (e) { /* private mode */ }
const pirW = (x, z) => { const F = PIR.col; return [PIR.x + x * F.c + z * F.s, PIR.z - x * F.s + z * F.c]; };
const pirL = (x, z) => { const F = PIR.col, dx = x - PIR.x, dz = z - PIR.z; return [dx * F.c - dz * F.s, dx * F.s + dz * F.c]; };
function pirRes() {
  if (PIR.res) return PIR.res;
  const skull = (g, x, y, k, c) => { g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = g.fillStyle = c; g.lineWidth = 9; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-46 * s, 22); g.lineTo(46 * s, 74); g.stroke(); for (const [a, b] of [[-46 * s, 22], [46 * s, 74]]) { g.beginPath(); g.arc(a - 5, b - 5, 8, 0, 7); g.arc(a + 5, b + 6, 8, 0, 7); g.fill(); } } g.beginPath(); g.arc(0, -14, 36, 0, 7); g.fill(); g.fillRect(-19, 10, 38, 24); g.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) { g.beginPath(); g.arc(14 * s, -12, 10, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 0); g.lineTo(-6, 12); g.lineTo(6, 12); g.fill(); for (let i = -1; i < 2; i++) g.fillRect(i * 10 - 1.5, 20, 3, 14); g.restore(); };
  const cloth = (mark) => canvasTex(256, 256, (g, w, h) => { if (mark) { skull(g, w / 2, h / 2 - 8, 1.25, '#f2ecdc'); g.globalCompositeOperation = 'destination-over'; } g.fillStyle = mark ? '#3a0c12' : '#6a1a20'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 6; i++) g.fillRect(i * 43, 0, 3, h); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#7a5a3a'; g.fillRect(170, 190, 40, 34); g.strokeStyle = '#d8c090'; g.setLineDash([5, 4]); g.strokeRect(172, 192, 36, 30); });
  const R = PIR.res = {
    sail: std({ map: cloth(true), roughness: 1, side: THREE.DoubleSide, emissive: 0x30080a, emissiveIntensity: 0.5 }), sail2: std({ map: cloth(false), roughness: 1, side: THREE.DoubleSide, emissive: 0x30080a, emissiveIntensity: 0.4 }),
    hull: std({ map: castleRes().wood.map, color: 0xc89868, roughness: 0.85, side: THREE.DoubleSide }), trim: std({ color: 0xd8a038, metalness: 0.7, roughness: 0.35, emissive: 0x402800 }), rope: std({ color: 0xb89a68, roughness: 1 }), iron: std({ color: 0x22242a, metalness: 0.8, roughness: 0.4 }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, 0.7) }), keel: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.7, 2.6) }), blade: std({ color: 0xe0e8f0, metalness: 0.9, roughness: 0.2, emissive: 0x304050 }), hot: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.7, 0.3) }),
    skin: std({ color: 0xd8a078, roughness: 0.8 }), beard: std({ color: 0x3a1c10, roughness: 1 }), coat: std({ color: 0xa01820, roughness: 0.8 }), dark: std({ color: 0x1c1c26, roughness: 0.9 }), white: std({ color: 0xe8e4d8, roughness: 0.9 }), blue: std({ color: 0x28508a, roughness: 0.9 }),
    mark: new THREE.MeshBasicMaterial({ color: 0xff4a20, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), wave: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.2, 0.3), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  };
  // the deck is far from the street lamps: everybody glows a little so that faces can be read
  for (const [k, v] of [['skin', 0.4], ['beard', 0.5], ['coat', 0.32], ['white', 0.25], ['blue', 0.35], ['hull', 0.12], ['dark', 0.3]]) { R[k].emissive.copy(R[k].color).multiplyScalar(v); if (R[k].map) R[k].emissiveMap = R[k].map; }
  R.deck = std({ map: castleRes().wood.map, color: 0xd8b080, roughness: 0.9, emissive: 0x4a3420, emissiveMap: castleRes().wood.map }); for (const k in R) bendMat(R[k]); return R;
}
// the hull is lofted through ribs: half width, depth, height of the edge
function pirHull() {
  const ribs = [[-13.6, 3.2, 1.6, 3.4], [-12, 3.8, 3.4, 3.4], [-8, 4.2, 4.6, 3.3], [-5, 4.3, 5, 1], [0, 4.3, 5.1, 1], [5, 4.1, 4.9, 1], [8, 3.6, 4.4, 2.3], [11, 2.4, 3.3, 2.5], [13.4, 0.9, 1.6, 2.8], [14.6, 0.08, -0.6, 3]], N = 9, pos = [], uv = [], idx = [];
  for (const [x, w, d, top] of ribs) for (let j = 0; j <= N * 2; j++) { const v = (j - N) / N, s = Math.sign(v) || 1, a = Math.abs(v), z = w * s * Math.sin(a * Math.PI / 2) ** 0.55 * (a > 0.75 ? 1 : 1), y = a > 0.62 ? (a - 0.62) / 0.38 * (top + 0.6) - 0.6 : -0.6 - (d - 0.6) * (1 - a / 0.62) ** 1.4; pos.push(x, y, z); uv.push(x / 5, j / 5); }
  const M0 = N * 2 + 1; for (let i = 0; i < ribs.length - 1; i++) for (let j = 0; j < N * 2; j++) { const a = i * M0 + j, b = a + M0; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  for (let j = 1; j < N * 2; j++) idx.push(0, j, j + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function pirBuild() {
  if (PIR.g) return;
  const R = pirRes(), I = castleRes(), g = PIR.g = new THREE.Group(), st = new THREE.Group(), F = PIR.col; g.add(st); scene.add(g);
  const bx = (x0, x1, y0, y1, z0, z1, m) => bndM(x0, x1, y0, y1, z0, z1, m, st);
  const solid = (x0, x1, y0, y1, z0, z1) => F.cols.push({ x0, x1, y0, y1, z0, z1, walk: true, ship: true });
  const top = (x0, x1, z0, z1, ya, yb = ya) => F.surfs.push({ x0, x1, z0, z1, ya, yb, ax: 'x', a: x0, b: x1 });
  mesh(pirHull(), R.hull, 0, 0, 0, st);
  for (const [x0, x1, w] of [[-13, 5, 4], [5, 9, 3.4], [9, 12, 2]]) solid(x0, x1, -4, -0.05, -w, w);
  // decks: main 0, forecastle 1.5, quarterdeck 2.5 with two stairs
  bx(-5, 8.4, -0.25, 0, -4.15, 4.15, R.deck); top(-5, 8.4, -4.2, 4.2, 0); bx(8, 13, 1.25, 1.5, -2.9, 2.9, R.deck); top(8, 13, -2.7, 2.7, 1.5); solid(8, 13, 0, 1.45, -4, 4); bx(-13.2, -5, 2.25, 2.5, -4, 4, R.deck); top(-13.2, -5, -4.1, 4.1, 2.5); solid(-13.2, -5, 0, 2.45, -4.2, 4.2);
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) bx(-5 + i * 0.36, -4.64 + i * 0.36, 2.1 - i * 0.27, 2.3 - i * 0.27, s > 0 ? 2.7 : -4, s > 0 ? 4 : -2.7, R.deck); top(-5, -1.76, s > 0 ? 2.6 : -4.1, s > 0 ? 4.1 : -2.6, 2.5, 0); }
  for (const z of [-4.12, 4.12]) { solid(-5.1, -1.6, 0, 4, z - 0.08, z + 0.08); const h = box(4.2, 0.12, 0.2, R.hull, -3.35, 2.2, z, st); h.rotation.z = -0.655; for (let i = 0; i < 4; i++) cyl(0.05, 0.07, 0.9, R.trim, -4.7 + i * 0.85, 2.7 - i * 0.65, z, st, 8); }
  for (let i = 0; i < 5; i++) bx(6.3 + i * 0.36, 6.66 + i * 0.36, 0, 0.3 * (i + 1), -1, 1, R.deck); top(6.2, 8.05, -1.05, 1.05, 0, 1.5);
  // rails with posts, a gap for the ladder
  const rail = (x0, x1, z0, z1, y) => { const ax = x1 - x0 > Math.abs(z1 - z0), L = ax ? x1 - x0 : Math.abs(z1 - z0), n = Math.max(1, Math.round(L / 0.9)); for (let i = 0; i <= n; i++) { const u = i / n; cyl(0.06, 0.09, 0.85, R.trim, x0 + (x1 - x0) * u, y + 0.42, z0 + (z1 - z0) * u, st, 8); } const b = box(Math.hypot(x1 - x0, z1 - z0) + 0.14, 0.14, 0.26, R.hull, (x0 + x1) / 2, y + 0.92, (z0 + z1) / 2, st); b.rotation.y = -Math.atan2(z1 - z0, x1 - x0); const N = Math.max(1, Math.ceil(L / (z0 === z1 || x0 === x1 ? 99 : 0.8))); for (let i = 0; i < N; i++) { const xa = x0 + (x1 - x0) * i / N, xb = x0 + (x1 - x0) * (i + 1) / N, za = z0 + (z1 - z0) * i / N, zb = z0 + (z1 - z0) * (i + 1) / N; solid(Math.min(xa, xb) - 0.08, Math.max(xa, xb) + 0.08, y - 0.2, y + 1.35, Math.min(za, zb) - 0.08, Math.max(za, zb) + 0.08); } };
  rail(-5, 8, -4.1, -4.1, 0); rail(-5, PL_X - 0.8, 4.1, 4.1, 0); rail(PL_X + 0.8, 8, 4.1, 4.1, 0); rail(8, 13, -3.3, -1, 1.5); rail(8, 13, 3.3, 1, 1.5); rail(13, 13, -1, 1, 1.5); rail(8.05, 8.05, -3.3, -1.1, 1.5); rail(8.05, 8.05, 1.1, 3.3, 1.5);
  rail(-13, -5, -4, -4, 2.5); rail(-13, -5, 4, 4, 2.5); rail(-13.1, -13.1, -4, 4, 2.5); rail(-5.05, -5.05, -2.6, 2.6, 2.5);
  // a little gate shuts the gap during the fight, so that a blow does not throw you out of it
  F.cols.push({ x0: PL_X - 0.85, x1: PL_X + 0.85, y0: 0, y1: 1.35, z0: 4.02, z1: 4.18, walk: true, ship: true, on: () => PIR.st === 'sail' || PIR.st === 'duel' }); PIR.gate = dyn(group(PL_X - 0.8, 0, 4.1, 0, g)); for (const y of [0.35, 0.65, 0.95]) box(1.55, 0.09, 0.08, R.hull, 0.8, y, 0, PIR.gate);
  // the captain's cabin: a door and warm windows in the wall under the quarterdeck, more windows astern
  bx(-5.02, -4.94, 0, 2.3, -2.6, 2.6, R.hull); bx(-4.95, -4.88, 0, 1.9, -0.5, 0.5, R.deck); sph(0.06, R.trim, -4.85, 0.95, 0.36, st); for (const z of [-1.7, 1.7]) { bx(-4.95, -4.9, 0.8, 1.6, z - 0.4, z + 0.4, R.glow); bx(-4.92, -4.87, 1.17, 1.23, z - 0.45, z + 0.45, R.trim); bx(-4.92, -4.87, 0.75, 1.65, z - 0.03, z + 0.03, R.trim); } for (let i = -2; i < 3; i++) bx(-13.75, -13.64, 0.5, 1.7, i * 1.15 - 0.38, i * 1.15 + 0.38, R.glow);
  // masts, yards, sails, ropes
  const sail = (x, y0, w, h, m, k) => { const q = mesh(new THREE.PlaneGeometry(w, h, 8, 8).rotateY(Math.PI / 2), m, x, y0 + h / 2, 0, st), p = q.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, k * Math.cos(p.getZ(i) / w * Math.PI) * Math.cos(p.getY(i) / h * Math.PI * 0.9) + 0.25); q.geometry.computeVertexNormals(); for (const y of [y0 - 0.05, y0 + h + 0.05]) cyl(0.12, 0.12, w + 0.8, R.hull, x + 0.2, y, 0, st, 8).rotation.x = Math.PI / 2; };
  cyl(0.24, 0.36, 18, R.hull, 3.2, 8.8, 0, st, 14); cyl(0.2, 0.3, 14, R.hull, -7.6, 9, 0, st, 14); solid(2.85, 3.55, 0, 16, -0.35, 0.35); solid(-7.9, -7.3, 2.5, 14, -0.3, 0.3);
  sail(3.3, 4.4, 9.5, 6.4, R.sail, 1.7); sail(3.3, 11.6, 7, 4, R.sail2, 1.2); sail(-7.5, 7, 7.4, 4.8, R.sail2, 1.3); cyl(1, 0.75, 0.9, R.hull, 3.2, 16.4, 0, st, 14); cyl(0.14, 0.22, 6.5, R.hull, 15.6, 3.6, 0, st, 10).rotation.z = -1.15;
  const rope = (a, b, r = 0.035) => { const A = V3T(...a), B = V3T(...b), L = A.distanceTo(B), m = cyl(r, r, L, R.rope, 0, 0, 0, st, 5); m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(V3T(0, 1, 0), B.sub(A).normalize()); };
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { rope([1.6 + i * 0.9, 1, 4.1 * s], [3.2, 15.6, 0.3 * s]); rope([-9 + i * 0.8, 3.5, 4 * s], [-7.6, 14, 0.2 * s]); } for (let k = 1; k < 9; k++) { const u = k / 10; rope([1.6 + 1.6 * u, 1 + 14.6 * u, (4.1 - 3.8 * u) * s], [4.3 - 1.1 * u, 1 + 14.6 * u, (4.1 - 3.8 * u) * s], 0.025); } } rope([18.4, 4.9, 0], [3.2, 17, 0]); rope([3.2, 17, 0], [-7.6, 15.4, 0]); rope([-7.6, 15.4, 0], [-13.4, 3.4, 0]);
  // cannons through the sides, barrels, lanterns, a gold lady at the bow, a glowing keel stone that keeps it up
  for (const s of [-1, 1]) for (const x of PIR_GUNS) { const c = cyl(0.2, 0.28, 1.9, R.iron, x, 0.55, 3.9 * s, st, 14); c.rotation.x = Math.PI / 2; for (const u of [-0.3, 0.5]) { const t0 = mesh(new THREE.TorusGeometry(0.27, 0.05, 6, 16), R.trim, x, 0.55, (3.9 + u) * s, st); t0.castShadow = false; } box(0.6, 0.35, 0.9, I.wood, x, 0.25, 3.3 * s, st); for (const u of [-0.3, 0.3]) cyl(0.17, 0.17, 0.1, I.wood, x + u, 0.17, 3 * s, st, 12).rotation.z = Math.PI / 2; solid(x - 0.3, x + 0.3, 0, 0.9, s > 0 ? 2.85 : -4, s > 0 ? 4 : -2.85); }
  for (const [x, z] of [[-4.2, 0.95], [7.5, -3.3], [7.5, 3.3]]) { cyl(0.36, 0.36, 0.95, I.wood, x, 0.48, z, st, 14); for (const y of [0.2, 0.76]) cyl(0.385, 0.385, 0.07, R.iron, x, y, z, st, 14); solid(x - 0.33, x + 0.33, 0, 0.95, z - 0.33, z + 0.33); }
  for (const [x, y, z] of [[-13.4, 4.6, -2.6], [-13.4, 4.6, 2.6], [-4.9, 3.9, 0], [12.6, 3.4, 0], [3.65, 3.2, 0]]) { cyl(0.16, 0.2, 0.42, R.glow, x, y, z, st, 8); cyl(0.05, 0.24, 0.16, R.trim, x, y + 0.28, z, st, 8); cyl(0.24, 0.2, 0.07, R.trim, x, y - 0.24, z, st, 8); }
  { const l = group(14.5, 1.7, 0, 0, st); l.rotation.z = -0.5; cyl(0.2, 0.42, 1.6, R.trim, 0, 0, 0, l, 12); sph(0.24, R.trim, 0, 1.05, 0, l); for (const s of [-1, 1]) { const w = box(1.5, 0.7, 0.08, R.trim, -0.7, 0.4, 0.3 * s, l); w.rotation.y = 0.4 * s; } } for (let i = 0; i < 7; i++) { const c = mesh(new THREE.OctahedronGeometry(0.55 + (i % 3) * 0.2), R.keel, -9 + i * 3, -5.2 + Math.abs(i - 3) * 0.45, 0, st); c.scale.y = 1.7; c.userData.keep = true; }
  bakeStatic(st);
  PIR.flag = dyn(mesh(new THREE.PlaneGeometry(3, 2, 10, 4).translate(-1.5, 0, 0), R.sail, 3.2, 18.6, 0, g));
  // the wheel, the chest, the bell
  PIR.wheel = dyn(group(-10, 3.65, 0, 0, g)); mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 26).rotateY(Math.PI / 2), I.wood, 0, 0, 0, PIR.wheel); for (let i = 0; i < 4; i++) box(0.07, 1.75, 0.07, R.trim, 0, 0, 0, PIR.wheel).rotation.x = i * Math.PI / 4; cyl(0.13, 0.2, 1.1, I.wood, -10.2, 3, 0, g, 10); solid(-10.5, -9.9, 2.5, 4, -0.35, 0.35);
  { const o = group(11.4, 1.5, 0, 0, g); box(0.9, 0.55, 1.4, I.wood, 0, 0.28, 0, o); for (const z of [-0.6, 0, 0.6]) box(0.94, 0.57, 0.09, R.trim, 0, 0.28, z, o); PIR.lid = dyn(group(0.45, 0.55, 0, 0, o)); const c = cyl(0.45, 0.45, 1.4, I.wood, -0.45, 0, 0, PIR.lid, 16); c.rotation.x = Math.PI / 2; c.scale.y = 1; PIR.gold = mesh(new THREE.SphereGeometry(0.42, 14, 8, 0, 6.3, 0, 1.57), R.glow, 0, 0.5, 0, o); PIR.gold.scale.set(0.95, 0.4, 1.5); PIR.gold.visible = false; solid(10.9, 11.9, 1.5, 2.5, -0.7, 0.7); }
  cyl(0.17, 0.3, 0.36, R.trim, 3.2, 1.75, 0.62, g, 14); box(0.08, 0.08, 0.7, R.iron, 3.2, 2, 0.35, g);
  // the ladder: two ropes stretched to the ground and as many rungs as fit
  const L = PIR.lad = new THREE.Group(); scene.add(L); PIR.ropes = [-0.32, 0.32].map(s => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6).translate(0, 0.5, 0), R.rope); m.position.x = s; m.frustumCulled = false; L.add(m); return m; }); PIR.rungs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.74, 0.06, 0.09), I.wood, 200); PIR.rungs.frustumCulled = false; const M4 = new THREE.Matrix4(); for (let i = 0; i < 200; i++) PIR.rungs.setMatrixAt(i, M4.makeTranslation(0, i * 0.5 + 0.3, 0)); L.add(PIR.rungs); L.visible = false;
  PIR.ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 48).rotateX(-Math.PI / 2), R.wave); PIR.ring.visible = false; g.add(PIR.ring); PIR.spot = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 36).rotateX(-Math.PI / 2), R.mark); PIR.spot.visible = false; g.add(PIR.spot); PIR.bul = { on: false, m: new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), R.hot), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, back: false, t: 0 }; PIR.bul.m.visible = false; g.add(PIR.bul.m);
  bendTree(g); bendTree(L); SPIN.push(F);
}
const V3T = (x, y, z) => new THREE.Vector3(x, y, z);
// ---------- people: a sailor or the captain, made of simple parts with swinging limbs ----------
function pirMan(boss, i) {
  const R = pirRes(), g = new THREE.Group(), coat = boss ? R.coat : [R.white, R.blue, R.dark][i % 3], b = group(0, 0, 0, 0, g);
  cyl(0.24, 0.3, 0.7, coat, 0, 1.12, 0, b, 12); sph(0.21, R.skin, 0, 1.66, 0, b); box(0.52, 0.1, 0.5, R.trim, 0, 0.8, 0, b); for (const s of [-1, 1]) sph(0.035, R.dark, 0.08 * s, 1.7, 0.18, b, { cast: false });
  if (boss) { cyl(0.32, 0.52, 0.6, coat, 0, 0.62, 0, b, 14); const h = cyl(0.24, 0.27, 0.2, R.dark, 0, 1.94, 0, b, 12); h.castShadow = false; const br = sph(0.46, R.dark, 0, 1.9, 0, b); br.scale.set(1.1, 0.24, 0.7); const f = sph(0.16, R.white, 0.32, 2.1, -0.1, b); f.scale.set(1.7, 0.7, 0.5); f.rotation.z = 0.6; const be = mesh(new THREE.ConeGeometry(0.2, 0.55, 10), R.beard, 0, 1.4, 0.13, b); be.rotation.x = Math.PI - 0.2; for (const s of [-1, 1]) sph(0.13, R.trim, 0.33 * s, 1.42, 0, b).scale.y = 0.5; } else { const h = sph(0.225, i % 2 ? R.coat : R.blue, 0, 1.72, -0.02, b); h.scale.y = 0.8; box(0.09, 0.05, 0.22, i % 2 ? R.coat : R.blue, 0.1, 1.68, -0.26, b); if (i % 2) box(0.12, 0.1, 0.03, R.dark, 0.08, 1.7, 0.2, b); }
  if (boss) hat(b, 0, 2, 0, 0.26, -0.1, -0.12); else hat(b, 0, 1.79, -0.03, 0.225, -0.12, -0.12);
  const limb = (x, y, m, len, r) => { const p = group(x, y, 0, 0, b); cyl(r, r * 0.85, len, m, 0, -len / 2, 0, p, 9); return p; };
  const M0 = { g, b, legs: [limb(-0.13, 0.8, R.dark, 0.7, 0.1), limb(0.13, 0.8, R.dark, 0.7, 0.1)], al: limb(-0.33, 1.4, coat, 0.6, 0.085), ar: limb(0.33, 1.4, coat, 0.6, 0.085) };
  for (const p of M0.legs) box(0.17, 0.12, 0.3, R.dark, 0, -0.72, 0.06, p);
  const sw = group(0, -0.62, 0.02, 0, M0.ar), bl = mesh(new THREE.TorusGeometry(1.1, 0.045, 5, 14, 1), R.blade, 0, 0, 1.15, sw); bl.scale.set(1, 1, 0.45); bl.rotation.set(0, Math.PI / 2, 0); bl.position.set(0, -0.98, 0.35); mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 14), R.trim, 0, 0, 0.12, sw); M0.sw = sw; M0.bl = bl;
  if (boss) { const pi = group(0, -0.6, 0.05, 0, M0.al); box(0.07, 0.1, 0.42, R.iron, 0, 0, 0.16, pi); box(0.07, 0.2, 0.09, I_WOOD(), 0, -0.06, -0.04, pi); g.scale.setScalar(1.28); }
  g.traverse(o => { o.frustumCulled = false; }); bendTree(g); return M0;
}
const I_WOOD = () => castleRes().wood;
function pirDeck(x, z, y = 9) { let h = null; for (const s of PIR.col.surfs) { const v = surfH(s, x, z); if (v !== null && v <= y + 0.5 && (h === null || v > h)) h = v; } return h; }
function pirWalk(m, dx, dz) {
  const ok = (x, z) => { const h = pirDeck(x, z, m.y); if (h === null || Math.abs(h - m.y) > 0.5) return false; for (const c of PIR.col.cols) if (c.y1 > h + 0.5 && c.y0 < h + 1.4 && x > c.x0 - 0.3 && x < c.x1 + 0.3 && z > c.z0 - 0.3 && z < c.z1 + 0.3) return false; return true; };
  if (ok(m.x + dx, m.z + dz)) { m.x += dx; m.z += dz; } else if (ok(m.x + dx, m.z)) m.x += dx; else if (ok(m.x, m.z + dz)) m.z += dz; else { const s = Math.sin(TT * 0.7 + m.i) > 0 ? 1 : -1; if (ok(m.x - dz * s, m.z + dx * s)) { m.x -= dz * s; m.z += dx * s; } }
  const h = pirDeck(m.x, m.z, m.y); if (h !== null) m.y += (h - m.y) * 0.5;
}
// the way to the player over the stairs: aft on both sides, a ramp in the middle to the bow
function pirPath(m, lp) {
  const lv = (x, y) => (x < -1.7 && y > 0.3 ? -1 : x > 6.2 && y > 0.2 ? 1 : 0), a = lv(m.x, m.y), b = lv(lp[0], lp[2]);
  if (a === b) return [lp[0], lp[1]];
  const sz = (Math.abs(m.z) > 0.4 ? Math.sign(m.z) : m.i % 2 ? 1 : -1) * 3.35;
  if (a === -1) return m.x < -5 && Math.abs(m.z - sz) > 0.35 ? [-5.6, sz] : [-1, sz]; if (a === 1) return Math.abs(m.z) > 0.5 ? [8.8, 0] : [5.7, 0];
  if (b === -1) return Math.abs(m.z - sz) > 0.35 ? [-1.2, sz] : [-6, sz]; return Math.abs(m.z) > 0.5 ? [5.7, 0] : [9, 0];
}
function pirCrew() {
  for (const m of PIR.crew) PIR.g.remove(m.m.g); PIR.crew.length = 0;
  for (const [i, [x, z]] of [[6, 1.8], [5.6, -2.3], [-2.4, 0], [9.5, 1.8], [-1, -2.4]].entries()) { const m = pirMan(false, i); PIR.g.add(m.g); PIR.crew.push({ m, i, x, z, y: pirDeck(x, z) || 0, a: 0, hp: 6, st: 'idle', t: 0, w: 0, hit: 0, wait: 0.8 + i * 0.7, vy: 0 }); }
}
// ---------- state ----------
function pirDo(st) { PIR.st = st; PIR.t = 0; pirHud(); }
function pirTip(k, sec = 3.5, n = 2) { if ((PIR.hint[k] || 0) >= n) return; PIR.hint[k] = (PIR.hint[k] || 0) + 1; toast(t(`pirates.${k}`), sec); }
const pirFight = () => ['attack', 'anchor', 'sail', 'duel'].includes(PIR.st);
const pirBusy = () => PIR.ride || PIR.climb !== 0;
// the height of the deck under the feet, or null when not aboard
function pirFeet() {
  if (!PIR.g || !PIR.col.on || DRIVE.car || MAD.mode || LOC.inSec) return null;
  const [x, z] = pirL(PL.x, PL.z); if (x < -14 || x > 14 || Math.abs(z) > 4.6 || PL.y < PIR.y - 0.6 || PL.y > PIR.y + 20) return null;
  const h = pirDeck(x, z, PL.y - PIR.y); return h === null ? null : h + PIR.y;
}
function pirHud() {
  if (!PIR.el) { PIR.el = document.createElement('div'); PIR.el.id = 'boss7'; PIR.el.className = 'bossbar'; PIR.el.innerHTML = '<div class="bn"></div><div class="bb"><i></i></div><div class="bh"></div>'; document.body.appendChild(PIR.el); }
  const on = pirFight() && !MAD.mode; PIR.el.style.display = on ? 'block' : 'none'; if (!on) return;
  const D = PIR.cap, v = PIR.st === 'duel' && D ? D.hp : PIR.crew.length ? PIR.crew.filter(m => m.hp > 0).length / PIR.crew.length : PIR.st === 'attack' ? 1 - PIR.hits / 6 : 1;
  PIR.el.children[0].textContent = t(PIR.st === 'duel' ? 'pirates.captain' : 'pirates.name'); PIR.el.children[1].firstChild.style.width = (clamp(v, 0, 1) * 100).toFixed(1) + '%'; PIR.el.children[2].textContent = '♥'.repeat(Math.max(0, PIR.me));
}
function pirClear() {
  for (const B of PIR.balls) { scene.remove(B.m); if (B.w) scene.remove(B.w); } PIR.balls.length = 0; if (!PIR.g) return;
  for (const m of PIR.crew) PIR.g.remove(m.m.g); PIR.crew.length = 0; if (PIR.cap) { PIR.g.remove(PIR.cap.m.g); PIR.cap = null; } PIR.bul.on = PIR.bul.m.visible = PIR.ring.visible = PIR.spot.visible = false; PIR.foot = null;
}
function pirReset(rest = 0) { if (PIR.ride) pirRide(false); if (PIR.climb) { PIR.climb = 0; } pirClear(); PIR.rest = rest; PIR.hits = 0; PIR.me = 5; PIR.off = 0; pirDo(PIR.wins ? 'mine' : 'far'); }
function pirHurt(x, z, power = 5) {
  if (PIR.hurtT > 0 || !pirFight()) return;
  PIR.hurtT = 1.4; PIR.me--; knock(x, z, power); pirHud(); if (PIR.me > 0) { toast(t('pirates.hurt', { n: PIR.me }), 1.8); return; }
  toast(t('pirates.lost'), 5); if (pirFeet() !== null) { const S = pirSpot({ x: PL.x, y: 0, z: PL.z }) || { x: PL.x, y: 0, z: PL.z }; tp(S.x, S.y, S.z, PL.yaw, 0); } if (evGuest('pirates') || evYield('pirates')) { PIR.me = 5; PIR.hurtT = 8; pirHud(); return; } pirReset(14);
}
// a free patch of ground near a point where a ladder can come straight down
function pirSpot(P) {
  let best = null; for (let i = 0; i < 90; i++) { const r = 3 + i * 0.22, a = i * 2.4, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, y = groundAt(x, z, P.y); if (Math.abs(y - P.y) > 1.2 && P.y > 1 || giantTop(x, z) > y + 0.3 || solidAt(x, z, y)) continue; best = { x, y, z }; break; }
  return best;
}
// the lowest height at which nothing under the hull or just ahead of it is touched
function pirClearY(x, z, ex = 0, ez = 0) { let h = 0; const F = PIR.col; for (const a of [-12, -4, 4, 13]) for (const b of [-4.5, 4.5]) for (const k of [0, 1]) h = Math.max(h, giantTop(x + a * F.c + b * F.s + ex * k, z - a * F.s + b * F.c + ez * k)); return h; }
function pirSail(tx, tz, ty, sp, dt, turn = 0.7, face = null) {
  const dx = tx - PIR.x, dz = tz - PIR.z, d = Math.hypot(dx, dz), v = Math.min(sp, d * 0.7), want = face !== null ? face : d > 3 ? Math.atan2(-dz, dx) : PIR.yaw, k = 1 - Math.exp(-dt * 1.1);
  PIR.vx += ((d > 0.05 ? dx / d * v : 0) - PIR.vx) * k; PIR.vz += ((d > 0.05 ? dz / d * v : 0) - PIR.vz) * k; let e = want - PIR.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); PIR.wy += (clamp(e * 1.2, -turn, turn) - PIR.wy) * k; PIR.vy += (clamp((ty - PIR.y) * 0.8, -7, 9) - PIR.vy) * (1 - Math.exp(-dt * 2));
}
function pirMove(dt) {
  const h = pirFeet(), on = h !== null && (PL.ground || PL.y - h < 1.4) && !pirBusy(), F = PIR.col, l = on ? pirL(PL.x, PL.z) : null;
  PIR.x += PIR.vx * dt; PIR.y += PIR.vy * dt; PIR.z += PIR.vz * dt; const dy = PIR.vy * dt, da = PIR.wy * dt; PIR.yaw += da; F.c = Math.cos(PIR.yaw); F.s = Math.sin(PIR.yaw); F.x = PIR.x; F.y = PIR.y; F.z = PIR.z;
  if (!on) return; const [x, z] = pirW(l[0], l[1]), ax = x - PL.x, az = z - PL.z; PL.x = x; PL.z = z; PL.yaw += da; camera.position.x += ax; camera.position.z += az; camera.rotation.y = PL.yaw;
  PL.y += dy; PL.eye += dy; camera.position.y += dy;   // in a jump too, or a rising deck slips past the feet
}
// ---------- cannonballs: theirs aim at you with a mark on the ground, yours fly to both sides ----------
function pirBall(p, v, own, T, tx, ty, tz) {
  const R = pirRes(), m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 9), R.iron); m.castShadow = true; scene.add(m); let w = null; if (!own) { w = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.3, 32).rotateX(-Math.PI / 2), R.mark); w.position.set(tx, ty + 0.08, tz); scene.add(w); }
  PIR.balls.push({ m, w, p, v, own, t: 0, T, x: tx, y: ty, z: tz }); for (let i = 0; i < 16; i++) emit(PART.soft, p.x, p.y, p.z, v.x * 0.15 + R_(1.5), R_(1.2), v.z * 0.15 + R_(1.5), 1.2, 0.5, 0.75, 0.75, 0.78, -0.3, 1.6, 1.4); emit(PART.add, p.x, p.y, p.z, 0, 0, 0, 0.12, 1.6, 1, 0.6, 0.2, 0, 0, 2);
}
function pirSalvo(me) {
  const [, lz] = pirL(me.x, me.z), s = lz > 0 ? 1 : -1, v = DRIVE.car ? DRIVE.car.b.velocity : { x: PL.vx, z: PL.vz };
  PIR_GUNS.forEach((x, i) => { const [X, Z] = pirW(x, 5 * s), T = 1.7 + i * 0.25, tx = me.x + v.x * 0.8 + R_(3.4), tz = me.z + v.z * 0.8 + R_(3.4), ty = Math.max(0, me.y - 0.1), p = V3T(X, PIR.y + 0.55, Z); pirBall(p, V3T((tx - X) / T, (ty + 0.3 - p.y + 4.9 * T * T) / T, (tz - Z) / T), false, T, tx, ty, tz); });
  noiseBurst(0.7, 200, 0.9, 0.6, 'lowpass', 60); tone(60, 0.5, 0.25, 'sine');
}
function pirBroadside() {
  if (PIR.gun > 0) return; PIR.gun = 1.1; PHYS.shake = Math.max(PHYS.shake, 0.6);
  for (const s of [-1, 1]) for (const x of PIR_GUNS) { const [X, Z] = pirW(x, 5 * s), F = PIR.col, q = 24 + Math.random() * 5; pirBall(V3T(X, PIR.y + 0.55, Z), V3T(F.s * s * q + PIR.vx, 2.5, F.c * s * q + PIR.vz), true, 9); }
  noiseBurst(0.9, 180, 0.9, 0.7, 'lowpass', 50); tone(52, 0.6, 0.3, 'sine');
}
function pirBalls(dt, me) {
  for (let i = PIR.balls.length - 1; i >= 0; i--) {
    const B = PIR.balls[i], ox = B.p.x, oy = B.p.y, oz = B.p.z; B.t += dt; B.v.y -= 9.8 * dt; B.p.addScaledVector(B.v, dt); B.m.position.copy(B.p); if (B.w) B.w.scale.setScalar(1.6 - 0.6 * Math.min(1, B.t / B.T)); emit(PART.soft, ox, oy, oz, 0, 0, 0, 0.5, 0.2, 0.6, 0.6, 0.65, 0, 0, 0.6);
    let end = B.t > B.T, x = B.p.x, y = B.p.y, z = B.p.z; if (B.t > 0.15) { const h = segHit(ox, oy, oz, x, y, z, 0.2); if (h && !(h.c && h.c.ship)) { end = true; x = h.x; y = h.y; z = h.z; } } if (B.own && !end && B.t > 0.2 && (monNear(x, y, z, 0.9) || bigNear(x, y, z, 0.9))) end = true; if (!end) continue;
    scene.remove(B.m); if (B.w) scene.remove(B.w); PIR.balls.splice(i, 1); y = Math.max(y, 0.2);
    if (B.own) { explode(x, y, z, 0.7); weaponHit(x, y, z, 6, 8); continue; }
    burst(x, y, z, 40, 'snow', 1.8); burst(x, y, z, 16, 'spark', 1.2); for (let k = 0; k < 14; k++) emit(PART.soft, x, y, z, R_(4), 1 + Math.random() * 4, R_(4), 1, 0.4, 0.7, 0.72, 0.78, 1, 1.4, 1); noiseBurst(0.5, 160, 0.9, 0.5 * clamp(1.4 - Math.hypot(me.x - x, me.z - z) / 60, 0.1, 1), 'lowpass', 50); castleBlast(x, y, z, 0.5);
    if (Math.hypot(me.x - x, me.z - z) < 2.5 && Math.abs(me.y - y) < 2.2) pirHurt(x + R_(0.2), z + R_(0.2), 6);
  }
}
// ---------- hits by the player's weapons; points come in world coordinates ----------
function pirHit(x, y, z, r, dmg) {
  if (!PIR.g || !PIR.col.on) return 0; const [lx, lz] = pirL(x, z), ly = y - PIR.y; if (lx < -16 - r || lx > 17 + r || Math.abs(lz) > 6 + r || ly < -6 - r || ly > 20 + r) return 0;
  if (PIR.st === 'sail') { for (const m of PIR.crew) { if (m.hp <= 0 || Math.hypot(m.x - lx, m.y + 1 - ly, m.z - lz) > r + 0.75) continue; if (evHit('pirates', x, y, z, r, dmg)) return 1; m.hp -= dmg; m.hit = 0.25; const [px, pz] = pirL(PL.x, PL.z), l = Math.hypot(m.x - px, m.z - pz) || 1; pirWalk(m, (m.x - px) / l * 0.5, (m.z - pz) / l * 0.5); if (m.st === 'wind') { m.st = 'idle'; m.wait = 0.5; } burst(x, y, z, 12, 'spark', 0.8); tone(420, 0.1, 0.09, 'square'); if (m.hp <= 0) { m.st = 'over'; m.t = 0; m.vy = 6; m.side = Math.sign(m.z) || 1; tone(300, 0.5, 0.1, 'sawtooth'); questEvent('pirate'); pirHud(); } return 1; } return 0; }
  if (PIR.st === 'duel') { const D = PIR.cap; if (!D || D.st === 'over' || D.st === 'come' || Math.hypot(D.x - lx, clamp(ly, D.y + 0.3, D.y + 2.2) - ly, D.z - lz) > r + 0.7) return 0; pirCapHurt(Math.min(dmg, 5) * 0.0095 * (D.st === 'stun' ? 2 : 1), x, y, z); return 1; }
  if (PIR.st === 'attack' || PIR.st === 'far') {
    if (!(Math.abs(lz) < 4.4 + r && ly < 3.5 + r || Math.abs(lz) < 5 + r && Math.abs(lx - 3.3) < 1.8 + r || Math.abs(lz) < 4 + r && Math.abs(lx + 7.5) < 1.6 + r)) return 0;
    if (PIR.st === 'far') { PIR.seen = false; if (PIR.rest <= 0) pirAttack(); return 1; }
    if (evHit('pirates', x, y, z, r, dmg)) return 1;
    PIR.hits += Math.max(1, Math.min(3, dmg)); burst(x, y, z, 26, 'dust', 1.5); burst(x, y, z, 10, 'spark', 1); noiseBurst(0.3, 300, 1, 0.4, 'lowpass', 80); pirHud(); if (PIR.hits >= 6) pirAnchor(); return 1;
  }
  return 0;
}
// something thrown touches the ship or someone on it
function pirNear(x, y, z, r) {
  if (!PIR.g || !PIR.col.on || !pirFight() && PIR.st !== 'far') return false; const [lx, lz] = pirL(x, z), ly = y - PIR.y; if (lx < -14 || lx > 15 || Math.abs(lz) > 5.2 || ly < -5 || ly > 16.5) return false;
  if (PIR.st === 'sail') return PIR.crew.some(m => m.hp > 0 && Math.hypot(m.x - lx, m.z - lz) < r + 0.45 && ly > m.y && ly < m.y + 1.95); if (PIR.st === 'duel') { const D = PIR.cap; return !!D && D.st !== 'over' && Math.hypot(D.x - lx, D.z - lz) < r + 0.55 && ly > D.y && ly < D.y + 2.6; } if (PIR.st === 'anchor') return false;
  return ly < 1 && ly > -4 && Math.abs(lz) < 4.3 || ly > 4 && (Math.abs(lx - 4) < 1.4 || Math.abs(lx + 7) < 1.2) && Math.abs(lz) < 4.6;
}
function pirCapHurt(d, x, y, z) {
  if (!PIR.cap || PIR.cap.st === 'over' || evHit('pirates', x, y, z, -1, d)) return;
  const D = PIR.cap; D.hp -= d; D.hit = 0.2; burst(x, y, z, 14, 'spark', 1); tone(D.st === 'stun' ? 700 : 480, 0.1, 0.09, 'square'); pirHud(); if (D.hp > 0) return;
  evWon('pirates'); D.st = 'over'; D.t = 0; D.vy = 7; PIR.bul.on = PIR.bul.m.visible = PIR.ring.visible = PIR.spot.visible = false; PIR.wins++; try { localStorage.setItem('brezh.pirates.v1', PIR.wins); } catch (e) { /* private mode */ }
  toast(t('pirates.win'), 7); PIR.party = 7; pirDo('mine'); PIR.me = 5; PIR.moor = { x: PIR.x, z: PIR.z }; for (const [k, f] of [392, 523, 659, 784, 1047].entries()) tone(f, 0.5, 0.12, 'triangle', 0.4 + k * 0.15);
}
// the sword stops his sabre in the last moment of the swing and sends the bullet back
function pirParry(o, d) {
  if (PIR.st !== 'duel' || !PIR.cap) return; const D = PIR.cap, [X, Z] = pirW(D.x, D.z), dx = X - o.x, dz = Z - o.z, L = Math.hypot(dx, dz) || 1;
  if (D.st === 'wind' && D.t > D.T * 0.35 && L < 3.4 && (dx * d.x + dz * d.z) / L > 0.3) { evHit('pirates', X, PIR.y + D.y + 1.4, Z, -2, 0); D.st = 'stun'; D.t = 0; D.combo = 0; tone(1900, 0.35, 0.14, 'triangle'); tone(2500, 0.25, 0.08, 'triangle', 0.04); burst(o.x + dx / L * 1.2, o.y - 0.1, o.z + dz / L * 1.2, 40, 'spark', 1.4); toast(t('pirates.parry'), 1.8); VM.kick = 0.12; PHYS.shake = Math.max(PHYS.shake, 0.4); return; }
  const B = PIR.bul; if (B.on && !B.back) { const [bx, bz] = pirW(B.x, B.z), ex = bx - o.x, ey = PIR.y + B.y - o.y, ez = bz - o.z, l = Math.hypot(ex, ey, ez); if (l < 3.6 && (ex * d.x + ez * d.z) > l * 0.2) { B.back = true; tone(2100, 0.2, 0.12, 'triangle'); burst(bx, PIR.y + B.y, bz, 24, 'spark', 1); } }
}
// ---------- the fight ----------
function pirAttack() {
  pirDo('attack'); PIR.hits = 0; PIR.me = 5; PIR.shot = 3; PIR.seen = true; toast(t('pirates.come'), 4); noiseBurst(1.2, 200, 1, 0.5, 'lowpass', 60); for (const [k, f] of [196, 196, 233, 196, 262, 247].entries()) tone(f, 0.28, 0.1, 'sawtooth', k * 0.26);
  if (!QST.done.has('pirates') && QST.id !== 'pirates' && !QST.st && !(QST.p > 0)) questOffer('pirates');
}
function pirAnchor() { const n = PIR.crew.length; pirDo('anchor'); PIR.foot = null; PIR.spotT = 0; if (!n) toast(t('pirates.anchor'), 5); }
function pirAboard() {
  PIR.climb = 0; const [x, z] = pirW(PL_X, 2.9); tp(x, PIR.y, z, PIR.yaw, 0); if (PIR.st !== 'anchor') return;
  if (pirWaiting()) { PIR.wt = 0; toast(t('pirates.wait'), 4); return; } pirBegin();
}
// friends below get some time to climb up before the ship sails away
const pirHas = (P) => { const [x, z] = pirL(P.pos.x, P.pos.z); return Math.abs(x) < 14 && Math.abs(z) < 4.6 && P.pos.y > PIR.y - 0.6; };
const pirWaiting = () => evFriends(45).some(P => !P.car && !pirHas(P));
function pirBegin() {
  if (PIR.cap) { pirDo('duel'); return; } if (!PIR.crew.length) pirCrew(); if (!WPN.list.includes('sword')) { swordGive(); toast(t(isTouch ? 'pirates.sabre_touch' : 'pirates.sabre'), 4); } else pirTip('crew', 4, 1); WPN.i = WPN.list.indexOf('sword'); pirDo('sail'); PIR.a = Math.atan2(PIR.z - PIR.home.z, PIR.x - PIR.home.x);
}
function pirClimb(d) { if (PIR.climb) return; if (d < 0 && !PIR.foot) return; PIR.climb = d; PIR.cy = d > 0 ? 0 : 1; WPN.held = false; PL.vx = PL.vz = PL.vy = 0; }
function pirCapCome() { const m = pirMan(true, 0); PIR.g.add(m.g); PIR.cap = { m, i: 9, x: -8.6, z: 0, y: 12, a: Math.PI / 2, hp: 1, st: 'come', t: 0, T: 1, vy: 0, w: 0, hit: 0, n: 0, combo: 0 }; pirDo('duel'); toast(t('pirates.cap'), 5); tone(98, 0.9, 0.16, 'sawtooth'); tone(147, 0.9, 0.1, 'sawtooth', 0.15); }
function pirArm(M0, st, u, w, dt) {
  // sabre arm: carried, raised behind the head, brought down
  const to = st === 'wind' ? -2.9 * Math.min(1, u * 1.6) : st === 'slash' ? -0.4 : st === 'gun' ? -0.3 : -0.75; M0.ar.rotation.x += (to - M0.ar.rotation.x) * Math.min(1, dt * (st === 'slash' ? 26 : 11)); M0.al.rotation.x += ((st === 'gun' ? -1.5 : Math.sin(w) * 0.6) - M0.al.rotation.x) * Math.min(1, dt * 12); M0.legs[0].rotation.x = Math.sin(w) * 0.75; M0.legs[1].rotation.x = -Math.sin(w) * 0.75;
}
function pirCrewTick(dt, lp, aboard) {
  let live = 0, near = 0;
  for (const m of PIR.crew) {
    const G = m.m; m.t += dt; m.hit -= dt; G.b.position.y = 0;
    if (m.st === 'over') { if (m.t > 2.2) { G.g.visible = false; m.st = 'gone'; continue; } m.vy -= 14 * dt; m.y += m.vy * dt; m.z += m.side * 6 * dt; G.g.rotation.x += dt * 7; G.g.position.set(m.x, m.y, m.z); continue; }
    if (m.st === 'gone') continue; live++;
    const dx = lp[0] - m.x, dz = lp[1] - m.z, d = Math.hypot(dx, dz) || 1, same = Math.abs(lp[2] - m.y) < 1.4; let mv = 0; m.wait -= dt; m.a += Math.atan2(Math.sin(Math.atan2(dx, dz) - m.a), Math.cos(Math.atan2(dx, dz) - m.a)) * Math.min(1, dt * 8);
    if (m.st === 'idle') { near++; const ring = near > 2 ? 4 : 1.7; if (aboard && (d > ring || !same)) { mv = d > 5 ? 3.4 : 2.4; const [tx, tz] = pirPath(m, lp), l = Math.hypot(tx - m.x, tz - m.z) || 1; pirWalk(m, (tx - m.x) / l * mv * dt, (tz - m.z) / l * mv * dt); } else if (aboard && d < ring - 0.8) pirWalk(m, -dx / d * 1.6 * dt, -dz / d * 1.6 * dt); if (aboard && near < 3 && d < 2.3 && same && m.wait <= 0) { m.st = 'wind'; m.t = 0; } } else if (m.st === 'wind') { near++; if (m.t > 0.7) { m.st = 'slash'; m.t = 0; noiseBurst(0.2, 1200, 1.2, 0.18, 'bandpass', 2400); if (d < 2.4 && same && aboard) { const [X, Z] = pirW(m.x, m.z); pirHurt(X, Z, 3.4); } } } else if (m.t > 0.35) { m.st = 'idle'; m.wait = 1.3 + Math.random() * 1.3; }
    m.w += dt * mv * 3.4; pirArm(G, m.st, m.t / 0.7, mv ? m.w : 0, dt); G.g.position.set(m.x, m.y + (mv ? Math.abs(Math.sin(m.w)) * 0.06 : 0), m.z); G.g.rotation.set(m.hit > 0 ? -0.35 : 0, m.a, 0); G.bl.material = m.st === 'wind' ? PIR.res.hot : PIR.res.blade;
    for (const o of PIR.crew) if (o !== m && o.hp > 0) { const ex = m.x - o.x, ez = m.z - o.z, e = Math.hypot(ex, ez) || 1; if (e < 1.1) pirWalk(m, ex / e * dt * 1.6, ez / e * dt * 1.6); }
  }
  if (!live && PIR.crew.every(m => m.st === 'gone')) pirCapCome();
}
function pirCapDo(D, st, T = 1) { D.st = st; D.t = 0; D.T = T; }
function pirCapTick(dt, lp, aboard) {
  const D = PIR.cap; if (!D) return; const G = D.m, R = PIR.res; D.t += dt; D.hit -= dt; const u = Math.min(1, D.t / D.T), dx = lp[0] - D.x, dz = lp[1] - D.z, d = Math.hypot(dx, dz) || 1, same = Math.abs(lp[2] - D.y) < 1.6, rage = D.hp < 0.5; let mv = 0, tilt = 0; const [WX, WZ] = pirW(D.x, D.z);
  if (!['stun', 'jump', 'over'].includes(D.st)) D.a += Math.atan2(Math.sin(Math.atan2(dx, dz) - D.a), Math.cos(Math.atan2(dx, dz) - D.a)) * Math.min(1, dt * (D.st === 'wind' ? 4 : 7));
  switch (D.st) {
    case 'come': D.vy -= 16 * dt; D.y += D.vy * dt; if (D.y <= 2.5) { D.y = 2.5; PHYS.shake = Math.max(PHYS.shake, 0.8); noiseBurst(0.5, 110, 0.9, 0.6, 'lowpass', 40); pirCapDo(D, 'idle', 1.4); pirTip('duel', 5, 2); } break;
    case 'idle': if (aboard && d > 2) { mv = rage ? 4 : 3.1; pirWalk(D, dx / d * mv * dt, dz / d * mv * dt); }
      if (aboard && u >= 1) { D.n++; if (D.n % 4 === 3 || !same) pirCapDo(D, 'crouch', 0.6); else if (d > 4.6 || D.n % 5 === 4) pirCapDo(D, 'gun', rage ? 0.8 : 1.1); else if (d < 2.7) { D.combo = rage ? 2 : 1; pirCapDo(D, 'wind', rage ? 0.62 : 0.8); } } break;
    case 'wind': if (D.t < 0.1 && D.t - dt <= 0) tone(1300, 0.12, 0.05, 'triangle'); if (d > 1.8) { mv = 2.2; pirWalk(D, dx / d * mv * dt, dz / d * mv * dt); } if (u >= 1) { noiseBurst(0.24, 1000, 1.2, 0.25, 'bandpass', 2600); if (d < 2.9 && same && aboard) pirHurt(WX, WZ, 4.5); pirCapDo(D, 'slash', 0.32); } break;
    case 'slash': if (u >= 1) { if (--D.combo > 0 && d < 3.4) pirCapDo(D, 'wind', 0.5); else pirCapDo(D, 'idle', rage ? 0.9 : 1.4); } break;
    case 'gun': { const [sx, sz] = [D.x + Math.sin(D.a) * 1, D.z + Math.cos(D.a) * 1]; if (Math.random() < 0.6) { const [X, Z] = pirW(sx, sz); emit(PART.add, X, PIR.y + D.y + 1.6, Z, 0, 0, 0, 0.15, 0.12 + u * 0.2, 1, 0.5, 0.15, 0, 0, 1); } if (u >= 1) { const B = PIR.bul, l = Math.hypot(lp[0] - sx, lp[2] + 1.1 - D.y - 1.6, lp[1] - sz) || 1; Object.assign(B, { on: true, back: false, t: 0, x: sx, y: D.y + 1.6, z: sz, vx: (lp[0] - sx) / l * 11, vy: (lp[2] + 1.1 - D.y - 1.6) / l * 11, vz: (lp[1] - sz) / l * 11 }); noiseBurst(0.3, 500, 0.8, 0.5, 'lowpass', 100); pirTip('bullet', 2.5, 3); pirCapDo(D, 'idle', 1.3); } break; }
    // a leap onto you: get out of the circle, then hop over the ring that runs along the planks
    case 'crouch': tilt = 0.4 * u; if (u >= 1) { D.x0 = D.x; D.z0 = D.z; D.y0 = D.y; const h = pirDeck(lp[0], lp[1], lp[2] + 0.4); D.x1 = h === null ? D.x : lp[0]; D.z1 = h === null ? D.z : lp[1]; D.y1 = h === null ? D.y : h; PIR.spot.visible = true; PIR.spot.position.set(D.x1, D.y1 + 0.06, D.z1); pirCapDo(D, 'jump', 1); noiseBurst(0.3, 600, 1, 0.25, 'bandpass', 1800); } break;
    case 'jump': D.x = D.x0 + (D.x1 - D.x0) * u; D.z = D.z0 + (D.z1 - D.z0) * u; D.y = D.y0 + (D.y1 - D.y0) * u + Math.sin(u * Math.PI) * 4.2; if (u >= 1) { D.y = D.y1; PIR.spot.visible = false; PIR.wave = { r: 0.6, x: D.x, y: D.y, z: D.z, hit: false }; PHYS.shake = Math.max(PHYS.shake, 0.9); noiseBurst(0.6, 100, 0.9, 0.7, 'lowpass', 40); if (d < 1.7 && same) pirHurt(WX, WZ, 5); pirCapDo(D, 'idle', 1.6); pirTip('jump', 2, 3); } break;
    case 'stun': tilt = -0.25; if (Math.random() < 0.4) { const a = TT * 6; emit(PART.add, WX + Math.cos(a) * 0.5, PIR.y + D.y + 2.7, WZ + Math.sin(a) * 0.5, 0, 0, 0, 0.4, 0.12, 1, 0.9, 0.3, 0, 0, 0.6); } if (D.t > 2.2) pirCapDo(D, 'idle', 0.5); break;
    default: break;
  }
  const W = PIR.wave; PIR.ring.visible = !!W; if (W) { W.r += dt * 6.5; PIR.ring.position.set(W.x, W.y + 0.12, W.z); PIR.ring.scale.set(W.r, 1, W.r); R.wave.opacity = clamp(1.2 - W.r / 9, 0, 0.8); const e = Math.hypot(lp[0] - W.x, lp[1] - W.z); if (!W.hit && Math.abs(e - W.r) < 0.45 && Math.abs(lp[2] - W.y) < 0.3 && aboard) { W.hit = true; const [X, Z] = pirW(W.x, W.z); pirHurt(X, Z, 3.5); } if (W.r > 9) PIR.wave = null; }
  D.w += dt * mv * 2.8; pirArm(G, D.st, u, mv ? D.w : 0, dt); G.g.position.set(D.x, D.y, D.z); G.g.rotation.set(tilt + (D.hit > 0 ? -0.2 : 0), D.a, D.st === 'stun' ? Math.sin(TT * 9) * 0.1 : 0); G.bl.material = D.st === 'wind' && u > 0.35 ? R.hot : R.blade;
}
function pirBullet(dt, lp, aboard) {
  const B = PIR.bul, D = PIR.cap; if (!B.on) { B.m.visible = false; return; } B.t += dt; if (B.back && D) { const l = Math.hypot(D.x - B.x, D.y + 1.4 - B.y, D.z - B.z) || 1; B.vx = (D.x - B.x) / l * 19; B.vy = (D.y + 1.4 - B.y) / l * 19; B.vz = (D.z - B.z) / l * 19; if (l < 0.7) { B.on = false; const [X, Z] = pirW(D.x, D.z); if (D.st !== 'over') { pirCapHurt(0.09, X, PIR.y + D.y + 1.4, Z); if (D.st !== 'over') pirCapDo(D, 'stun', 1); } } }
  B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; const [X, Z] = pirW(B.x, B.z); emit(PART.add, X, PIR.y + B.y, Z, 0, 0, 0, 0.3, 0.25, 1, 0.5, 0.15, 0, 0, 0.4); if (!B.back && aboard && Math.hypot(lp[0] - B.x, lp[1] - B.z) < 0.55 && B.y > lp[2] && B.y < lp[2] + 1.8) { B.on = false; pirHurt(X + R_(0.1), Z + R_(0.1), 4); } if (B.t > 3) B.on = false; B.m.visible = B.on; B.m.position.set(B.x, B.y, B.z);
}
// ---------- yours: the wheel ----------
function pirRide(on) {
  if (on === PIR.ride || on && PIR.st !== 'mine') return; if (on) evClaim('pirates'); PIR.ride = on; WPN.held = false; WPN.charge = 0; document.body.classList.toggle('fly', on);
  if (on) { PL.yaw = PIR.yaw - Math.PI / 2; PL.pitch = -0.2; PIR.foot = null; PIR.dyaw = 0; toast(t(isTouch ? 'pirates.ride_touch' : 'pirates.ride'), 6); } else { const [x, z] = pirW(-8.9, 0.9); tp(x, PIR.y + 2.5, z, PIR.yaw - Math.PI / 2, 0); PIR.moor = { x: PIR.x, z: PIR.z }; PIR.vx = PIR.vz = PIR.wy = 0; }
}
function pirSteer(dt) {
  let f = 0, s = 0; if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyA || keys.ArrowLeft) s += 1; if (keys.KeyD || keys.ArrowRight) s -= 1; const dn = keys.KeyS || keys.ArrowDown || joy.y > 0.5, up = keys.Space || DRIVE.brakeHeld; f = Math.max(f, -joy.y); s = clamp(s - joy.x, -1, 1) * mir();
  const F = PIR.col, sp = f * (keys.ShiftLeft || keys.ShiftRight || joy.y < -0.92 ? 30 : 17), k = 1 - Math.exp(-dt * 0.9); PIR.vx += (F.c * sp - PIR.vx) * k; PIR.vz += (-F.s * sp - PIR.vz) * k; PIR.wy += (s * 0.75 - PIR.wy) * (1 - Math.exp(-dt * 2.5)); const low = pirClearY(PIR.x, PIR.z, PIR.vx * 1.4, PIR.vz * 1.4) + 5.8;
  let vy = up ? 9 : dn ? -9 : 0; if (PIR.y < low) vy = Math.max(vy, (low - PIR.y) * 2.5); else if (vy < 0) vy = Math.max(vy, (low - PIR.y) * 1.5); if (PIR.y > 220) vy = Math.min(vy, 0); PIR.vy += (vy - PIR.vy) * (1 - Math.exp(-dt * 3)); PIR.wheel.rotation.x += PIR.wy * dt * 4;
}
function pirCam(da) {
  const [px, pz] = pirW(-9.2, 0); PL.x = px; PL.z = pz; PL.y = PIR.y + 2.5; PL.vx = PL.vy = PL.vz = 0; PL.ground = true; PL.eye = PL.y + EYE; PL.yaw += da;
  const p = clamp(PL.pitch, -1.2, 0.5), r = 36, cx = PIR.x + Math.sin(PL.yaw) * Math.cos(p) * r, cz = PIR.z + Math.cos(PL.yaw) * Math.cos(p) * r, cy = PIR.y + 7 - Math.sin(p) * r, sh = PHYS.shake * 0.25; camera.position.set(cx + R_(sh), Math.max(cy, giantTop(cx, cz) + 1.5) + R_(sh), cz + R_(sh)); camera.lookAt(PIR.x, PIR.y + 6, PIR.z);
}
// what the hand reaches: the ladder from below and above, the wheel, the bell
const PIR_IT = { up: { label: () => t('pirates.up'), act: () => pirClimb(1) }, down: { label: () => t('pirates.down'), act: () => pirClimb(-1) }, helm: { label: () => t('pirates.helm'), act: () => pirRide(true) }, bell: { label: () => t('pirates.bell'), act: () => { evClaim('pirates'); PIR.me = 5; PIR.hint = {}; pirCrew(); PIR.foot = null; pirDo('sail'); PIR.a = Math.atan2(PIR.z - PIR.home.z, PIR.x - PIR.home.x); sfx('bell'); toast(t('pirates.again'), 4); } } };
function pirItem() {
  if (!PIR.g || !PIR.col.on || LOC.inSec || MAD.mode || pirBusy()) return null; const S = PIR.foot;
  if (S && S.on && Math.hypot(PL.x - S.x, PL.z - S.z) < 2.6 && Math.abs(PL.y - S.y) < 2) return PIR_IT.up; if (pirFeet() === null) return null;
  const [x, z] = pirL(PL.x, PL.z), y = PL.y - PIR.y; if (S && S.on && y < 1 && Math.hypot(x - PL_X, z - 4) < 1.7 && PIR.st === 'mine') return PIR_IT.down; if (PIR.st !== 'mine' || PIR.cap && PIR.cap.st !== 'over') return null; if (y > 2 && Math.hypot(x + 10, z) < 1.9) return evTag('p') ? null : PIR_IT.helm; if (y < 1 && Math.hypot(x - 3.2, z - 0.5) < 1.7) return PIR_IT.bell; return null;
}
function pirGoal() { if (MAD.mode) return null; if (PIR.st === 'anchor') return PIR.foot && PIR.foot.on ? { x: PIR.foot.x, y: PIR.foot.y, z: PIR.foot.z } : null; if (PIR.st === 'far') return PIR.g ? { x: PIR.x, y: PIR.y, z: PIR.z } : { x: 130, y: 38, z: 0 }; return null; }
function pirTick(dt) {
  const me = DRIVE.car ? DRIVE.car.b.position : PL; PIR.t += dt; PIR.rest -= dt; PIR.hurtT -= dt; PIR.gun = (PIR.gun || 0) - dt;
  if (MAD.mode) { if (PIR.g && PIR.g.visible) { if (pirFight()) pirReset(10); if (PIR.ride) { PIR.ride = false; document.body.classList.remove('fly'); } PIR.climb = 0; PIR.g.visible = PIR.lad.visible = PIR.col.on = false; pirHud(); } return; }
  if (!PIR.home || Math.hypot(me.x - PIR.home.x, me.z - PIR.home.z) > 420 && !evFollow('pirates') && !pirFight() && !pirBusy() && pirFeet() === null) { PIR.home = PIR.home ? { x: me.x, z: me.z } : { x: 0, z: 0 }; PIR.a = PIR.home.x || PIR.home.z ? 2 : -0.4; PIR.moor = null; PIR.x = PIR.home.x + Math.cos(PIR.a) * 130; PIR.z = PIR.home.z + Math.sin(PIR.a) * 130; PIR.y = 40; if (PIR.wins) PIR.st = 'mine'; }
  const dist = Math.hypot(me.x - PIR.x, me.z - PIR.z); if (!PIR.g) { if (PIR.t < 1.5) return; pirBuild(); PIR.t = 0; }
  const vis = PIR.g.visible = dist < 330 || pirFight(); PIR.col.on = vis && dist < 80;
  const feet = pirFeet(), aboard = feet !== null && PL.y - feet < 3, lp = pirL(PL.x, PL.z); lp.push(PL.y - PIR.y); let lad = 0; const yaw0 = PIR.yaw;
  switch (PIR.st) {
    case 'far': PIR.a += dt * 7 / 130; pirSail(PIR.home.x + Math.cos(PIR.a + 0.12) * 130, PIR.home.z + Math.sin(PIR.a + 0.12) * 130, Math.max(38, pirClearY(PIR.x, PIR.z, PIR.vx * 2, PIR.vz * 2) + 7), 9, dt);
      if (PIR.rest <= 0 && !LOC.inSec && !WEIRD.ride && !GNT.ride && (!PIR.seen && dist < 62 || QST.id === 'pirates' && dist < 95) && !(SQ.q || DRG.d || BOSS.on || BIG.b || giantAwake() || CST.cur || parkBusy() || parkFight() || LAB.F.on || LUN.F.on || DIN.F.on || SEA.P.on) && !(QST.st && QST.id !== 'pirates')) pirAttack(); break;
    case 'attack': { PIR.a = Math.atan2(PIR.z - me.z, PIR.x - me.x) + 0.35; const r = 30; pirSail(me.x + Math.cos(PIR.a) * r, me.z + Math.sin(PIR.a) * r, Math.max(me.y + 12, pirClearY(PIR.x, PIR.z, PIR.vx, PIR.vz) + 7), 14, dt, 0.9, Math.atan2(-(PIR.z - me.z), PIR.x - me.x) - Math.PI / 2);
      if (PIR.t > 3) pirTip('fight', 5, 1); PIR.shot -= dt; if (PIR.shot <= 0 && dist < 65 && !LOC.inSec) { pirSalvo(me); PIR.shot = 4.4; } if (PIR.t > 42 || aboard) { if (aboard) { PIR.st = 'anchor'; pirAboard(); } else pirAnchor(); } if ((dist > 160 || LOC.inSec && PIR.t > 12) && !evGuest('pirates') && !evYield('pirates')) { toast(t('pirates.gone'), 3); pirReset(20); } break; }
    case 'anchor': case 'mine': {
      if (PIR.ride) { pirSteer(dt); break; }
      if (PIR.st === 'anchor' && aboard && !PIR.climb) { PIR.wt = (PIR.wt || 0) + dt; if (!pirWaiting() || PIR.wt > 14) { PIR.wt = 0; pirBegin(); break; } }
      // the ladder comes down beside you, or beside the mooring place once the ship is yours
      const S = PIR.foot, P = PIR.st === 'anchor' ? PL : PIR.moor ? { x: PIR.moor.x, y: 0, z: PIR.moor.z } : { x: -8, y: 0, z: 50 }; PIR.spotT = (PIR.spotT || 0) - dt; if ((!S || PIR.st === 'anchor' && !PIR.climb && !LOC.inSec && !DRIVE.car && Math.hypot(S.x - PL.x, S.z - PL.z) > 26) && PIR.spotT <= 0 && (PIR.st === 'anchor' || dist < 150)) { PIR.spotT = 1; const Q = pirSpot(P); if (Q) { PIR.foot = Q; Q.on = false; Q.yaw = PIR.yaw; } }
      if (!PIR.foot) { pirSail(P.x, P.z, Math.max(PIR.y, 14), 5, dt); if (PIR.st === 'anchor' && PIR.t > 25) pirReset(10); break; }
      const Q = PIR.foot, F = PIR.col, ox = PL_X * F.c + 4.45 * F.s, oz = -PL_X * F.s + 4.45 * F.c; pirSail(Q.x - ox, Q.z - oz, Math.max(Q.y + 9, pirClearY(Q.x - ox, Q.z - oz) + 6.5), 16, dt, 0.4, Q.yaw); const e = Math.hypot(Q.x - ox - PIR.x, Q.z - oz - PIR.z); if (!Q.on && e < 0.6 && Math.abs(PIR.vy) < 0.8) { Q.on = true; if (PIR.st === 'anchor') { noiseBurst(0.4, 900, 1, 0.3, 'bandpass', 300); pirTip('ladder', 5, 3); } } lad = Q.on ? 1 : 0;
      if (PIR.st === 'anchor' && (PIR.t > 90 || dist > 160)) { toast(t('pirates.gone'), 3); pirReset(20); } break; }
    case 'sail': case 'duel': PIR.a += dt * 5 / 130; pirSail(PIR.home.x + Math.cos(PIR.a + 0.1) * 130, PIR.home.z + Math.sin(PIR.a + 0.1) * 130, Math.max(42, pirClearY(PIR.x, PIR.z, PIR.vx * 2, PIR.vz * 2) + 8), 7, dt, 0.25);
      if (aboard) PIR.off = 0; else { PIR.off += dt; if (evFriends(80).some(pirHas)) { if (PIR.off > 2.5) evYield('pirates'); } else if (PIR.off > 2.5 && (PL.ground || DRIVE.car)) { PIR.off = 0; toast(t('pirates.over'), 4); pirAnchor(); } } break;
  }
  if (PIR.st === 'sail') pirCrewTick(dt, lp, aboard); if (PIR.st === 'duel') { pirCapTick(dt, lp, aboard); pirBullet(dt, lp, aboard); }
  if (PIR.cap && PIR.cap.st === 'over') { const D = PIR.cap; D.t += dt; if (D.t < 0.9) { D.vy -= 14 * dt; D.y += D.vy * dt; D.z += 7 * dt; D.m.g.rotation.x += dt * 5; } else { D.y -= 1.6 * dt; D.z += 1.2 * dt; D.m.g.rotation.x = 0; D.m.g.rotation.z = Math.sin(D.t * 2) * 0.2; if (!D.chute) { D.chute = mesh(new THREE.SphereGeometry(1.5, 18, 9, 0, 6.3, 0, 1.4), PIR.res.sail, 0, 3, 0, D.m.g); } D.m.al.rotation.x = D.m.ar.rotation.x = -2.8; } D.m.g.position.set(D.x, D.y, D.z); if (D.t > 14) { PIR.g.remove(D.m.g); PIR.cap = null; } }
  if (pirFight()) for (const Q of PHYS.props.values()) if (Q.spec.thrown && !Q.dead) { const p = Q.b.position; if (pirNear(p.x, p.y, p.z, 0.25)) { Q.dead = true; pirHit(p.x, p.y, p.z, 0.4, Q.spec.dmg || 1); } }
  pirMove(dt); pirBalls(dt, me);
  if (PIR.party > 0) { const a = Math.floor(PIR.party / 0.5); PIR.party -= dt; if (Math.floor(PIR.party / 0.5) !== a) fwBurst(PIR.x + R_(34), PIR.y + 26 + R_(8), PIR.z + R_(34), pick2(FW_KINDS)[0]); }
  if (PIR.wins && PIR.st === 'mine') { PIR.lidV = Math.min(1, (PIR.lidV || 0) + dt); PIR.gold.visible = true; if (Math.random() < 0.08 && dist < 60) { const [X, Z] = pirW(11.4 + R_(0.3), R_(0.5)); emit(PART.add, X, PIR.y + 2.2, Z, 0, 0.6, 0, 1, 0.1, 1, 0.8, 0.3, 0, 0, 0.2); } } else { PIR.lidV = 0; PIR.gold.visible = false; } PIR.lid.rotation.z = -1.7 * PIR.lidV;
  { const w = PIR.st === 'sail' || PIR.st === 'duel' ? 0 : -1.9; PIR.gate.rotation.y += (w - PIR.gate.rotation.y) * Math.min(1, dt * 6); }
  // looks: a light swell, the flag, sparks from the keel stones
  const g = PIR.g; g.position.set(PIR.x, PIR.y, PIR.z); g.rotation.set(Math.sin(TT * 0.8) * 0.012 + clamp(PIR.wy, -1, 1) * -0.05 * (aboard ? 0.2 : 1), PIR.yaw, Math.sin(TT * 0.6) * 0.01); g.rotation.order = 'YZX';
  if (vis && dist < 120) { const p = PIR.flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(TT * 6 + p.getX(i) * 2) * 0.16 * p.getX(i)); p.needsUpdate = true; for (let i = 0; i < 2; i++) { const [X, Z] = pirW(R_(9), 0); emit(PART.add, X, PIR.y - 5.4, Z, R_(0.6), -1.4, R_(0.6), 1.1, 0.16, 0.25, 0.75, 1, 0, 0.4, 0.2); } }
  if (vis && dist < 90 && POST.n % 2 === 0) SKY.dl.shadow.needsUpdate = true;
  PIR.lad.visible = !!(lad && PIR.foot); if (lad && PIR.foot) { const Q = PIR.foot, L = PIR.y - Q.y + 0.9; PIR.lad.position.set(Q.x, Q.y, Q.z); PIR.lad.rotation.y = PIR.yaw; for (const r of PIR.ropes) r.scale.y = L; PIR.rungs.count = Math.min(200, Math.floor(L / 0.5)); if (PIR.climb) { PIR.cy += PIR.climb * dt * 6.5 / Math.max(4, L); const y = Q.y + (PIR.y - Q.y) * clamp(PIR.cy, 0, 1), F = PIR.col; PL.x = Q.x + F.s * 0.45; PL.z = Q.z + F.c * 0.45; PL.y = y; PL.eye = y + EYE; PL.vy = 0; PL.ground = true; camera.position.set(PL.x, PL.eye + Math.abs(Math.sin(PIR.cy * L * 1.6)) * 0.08, PL.z); camera.rotation.set(PL.pitch, PL.yaw, 0); if (Math.floor(PIR.cy * L / 0.9) !== PIR.cs) { PIR.cs = Math.floor(PIR.cy * L / 0.9); sfx('step'); } if (PIR.climb > 0 && PIR.cy >= 1) pirAboard(); else if (PIR.climb < 0 && PIR.cy <= 0) { PIR.climb = 0; tp(Q.x + F.s * 0.8, Q.y, Q.z + F.c * 0.8, PL.yaw, 0); } } } else if (PIR.climb) PIR.climb = 0;
  if (PIR.ride) pirCam(PIR.yaw - yaw0); if (PIR.party > 0 || pirFight()) pirHud();
}
