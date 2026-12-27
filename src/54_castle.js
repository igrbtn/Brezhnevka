// ===== the fortress: some blocks are an empty snow field until you come near, then a castle rises from under the snow =====
// ice moat, gatehouse with a portcullis, a wall walk through four corner towers, an ice maze, a catapult,
// a keep of three levels with a secret room and a spire; three crystals open the treasure in the throne hall
const CST = { h: 40, res: null, st: new Map(), won: new Set(), wins: 0, shows: [], key: 'brezh.castle.v1', cur: null };
try { for (const k of JSON.parse(localStorage.getItem(CST.key)) || []) if (typeof k === 'string') CST.won.add(k); } catch (e) { /* none yet */ }
CST.wins = CST.won.size;
// one always stands two blocks from home, the rest are found by travelling
function isCastle(bx, bz) { return (bx === 2 && bz === -1) || (Math.max(Math.abs(bx), Math.abs(bz)) >= 3 && !isRuin(bx, bz) && hash2(bx * 19 + 11, bz * 23 + 3) % 10 === 0); }
const noHomes = (bx, bz) => isRuin(bx, bz) || isCastle(bx, bz) || isSquare(bx, bz) || isGiant(bx, bz) || isLuna(bx, bz) || isDino(bx, bz) || isSea(bx, bz) || isFoot(bx, bz) || isMuseum(bx, bz) || isLab(bx, bz);
function castleNear(x, z) {
  const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK); let best = null, bd = 1e9;
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if (isCastle(bx + i, bz + j)) { const X = (bx + i) * BLOCK + 53, Z = (bz + j) * BLOCK + 53, d = Math.hypot(X - x, Z - z); if (d < bd) { bd = d; best = { x: X, y: 0, z: Z, d }; } }
  return best;
}
function castleRes() {
  if (CST.res) return CST.res;
  const stoneT = (base, dark) => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = dark; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
      const x = c * 112 + (r % 2 ? 56 : 0) + 8, y = r * 64, l = 104, sh = Math.random() * 34 - 17 | 0;
      const wrap = x + l > w ? [0, -w] : [0];
      for (const o of wrap) { g.fillStyle = `rgb(${base.map(v => v + sh).join(',')})`; g.beginPath(); g.roundRect(x + o, y + 3, l, 58, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(x + o + 6, y + 4, l - 12, 4); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + o + 6, y + 54, l - 12, 6); }
    }
    noise(g, w, h, 26);
  }, [1 / 4.5, 1 / 4.5]);
  const plank = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = `hsl(26,38%,${19 + Math.random() * 9}%)`; g.fillRect(i * w / 6, 0, w / 6 - 2, h); for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(i * w / 6 + Math.random() * 38, 0, 1.5, h); } } noise(g, w, h, 16); }, [1 / 1.6, 1 / 1.6]);
  const tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1c2c4c'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 9; c++) { g.fillStyle = `hsl(218,44%,${22 + Math.random() * 13}%)`; g.beginPath(); g.arc(c * 32 + (r % 2 ? 16 : 0), r * 32 + 8, 18, 0, 3.1416); g.fill(); } }, [6, 4]);
  const glass = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#07080c'; g.fillRect(0, 0, w, h); g.beginPath(); g.moveTo(16, h - 8); g.lineTo(16, 130); g.quadraticCurveTo(20, 30, w / 2, 8); g.quadraticCurveTo(w - 20, 30, w - 16, 130); g.lineTo(w - 16, h - 8); g.closePath(); g.clip();
    const C = ['#d8402c', '#e8a020', '#2c6ad8', '#30a060', '#8a3ac0', '#f0d060', '#40b8d8'];
    for (let y = 0; y < h; y += 40) for (let x = 0; x < w; x += 40) { g.fillStyle = C[Math.random() * 7 | 0]; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + 38, y + 2); g.lineTo(x + 2, y + 38); g.fill(); g.fillStyle = C[Math.random() * 7 | 0]; g.beginPath(); g.moveTo(x + 38, y + 4); g.lineTo(x + 38, y + 38); g.lineTo(x + 4, y + 38); g.fill(); }
    g.strokeStyle = '#ffe8a0'; g.lineWidth = 9; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.moveTo(w / 2, 190); g.lineTo(w / 2 + Math.cos(a) * 76, 190 + Math.sin(a) * 76); } g.stroke();
  });
  const banner = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#7c1420'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8b848'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); g.fillRect(0, h - 12, w, 12); g.strokeStyle = '#f4dc90'; g.lineWidth = 8; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.52; g.moveTo(w / 2, 100); g.lineTo(w / 2 + Math.cos(a) * 42, 100 + Math.sin(a) * 42); } g.stroke(); });
  const books = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2a190e'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) { let x = 6; while (x < w - 12) { const b = 7 + Math.random() * 11, t0 = 40 + Math.random() * 14; g.fillStyle = `hsl(${Math.random() * 360 | 0},45%,${22 + Math.random() * 22}%)`; g.fillRect(x, r * 64 + 60 - t0, b, t0); g.fillStyle = 'rgba(255,220,130,.6)'; g.fillRect(x + 1, r * 64 + 60 - t0 * 0.7, b - 2, 2); x += b + 1; } } });
  const iceT = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#cfe8f8'); gr.addColorStop(0.5, '#7fb0d8'); gr.addColorStop(1, '#a8d0ec'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { let x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.28; g.strokeStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.45})`; g.lineWidth = 0.8 + Math.random() * 2.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += Math.random() * 1.2 - 0.6; x += Math.cos(a) * 34; y += Math.sin(a) * 34; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(40,80,130,.3)'; for (let y = 0; y < h; y += 170) { g.fillRect(0, y, w, 4); for (let x = (y / 170 % 2) * 128; x < w; x += 256) g.fillRect(x, y, 4, 170); }
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 0, 7); g.fill(); }
  }, [1 / 2.7, 1 / 2.7]);
  const R = CST.res = {
    stone: std({ map: stoneT([124, 126, 138], '#3a3c46'), roughness: 0.95 }), dark: std({ map: stoneT([92, 92, 106], '#26262e'), roughness: 0.95 }),
    wood: std({ map: plank, roughness: 0.85 }), tile: std({ map: tile, roughness: 0.6 }), iron: std({ color: 0x33363e, metalness: 0.75, roughness: 0.45 }),
    gold: std({ color: 0xffc648, metalness: 0.85, roughness: 0.28, emissive: 0x3a2404 }), carpet: std({ color: 0x8a1622, roughness: 1 }), cloth: std({ map: banner, roughness: 1, side: THREE.DoubleSide }),
    glass: std({ map: glass, emissiveMap: glass, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.3 }), books: std({ map: books, roughness: 0.9 }),
    ice: std({ map: iceT, color: 0xc8e4fa, roughness: 0.16, metalness: 0.05, emissive: 0x0a2036 }), moat: std({ color: 0x5c86a8, roughness: 0.08, metalness: 0.1, emissive: 0x04101a }),
    flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.1, 0.5) }), hay: std({ color: 0xc8a050, roughness: 1 }),
    crystal: [0x40c8ff, 0xff50b0, 0x70ff70].map(c => std({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.1 }))
  };
  for (const k in R) for (const m of [].concat(R[k])) bendMat(m);
  return R;
}
function buildCastle(B, G) {
  const M0 = castleRes(), S = M0.stone, D = M0.dark, W0 = M0.wood, key = B.key, mv0 = movers.length;
  // the gate looks at whichever road there is
  const ry = roadS(B.bx, B.bz) ? Math.PI : -Math.PI / 2;
  const g = dyn(group(53, 0, 53, ry, G)), st = new THREE.Group(); g.add(st);
  const mem = CST.st.get(key) || { got: [], gate: false, won: CST.won.has(key) }; CST.st.set(key, mem);
  const C = B.castle = { B, g, ry, up: false, v: 0, mem, cols: [], surfs: [], lights: [], crystals: [], guards: 0, hall: false, x: B.bx * BLOCK + 53, z: B.bz * BLOCK + 53, props: [] };
  const was = BUILD; BUILD = C;
  const toL = (x, z) => { const s = Math.sin(ry), c = Math.cos(ry); return [C.x + x * c + z * s, C.z - x * s + z * c]; };
  C.toL = toL; C.inv = (x, z) => { const s = Math.sin(ry), c = Math.cos(ry), a = x - C.x, b = z - C.z; return [a * c - b * s, a * s + b * c]; };
  const wall = (x0, x1, y0, y1, z0, z1, m = S, ex) => { bndM(x0, x1, y0, y1, z0, z1, m, st); return col(g, x0, x1, y0, y1, z0, z1, ex); };
  const thin = (x0, x1, y0, y1, z0, z1, m = S) => wall(x0, x1, y0, y1, z0, z1, m, { walk: true });
  const slab = (x0, x1, z0, z1, y, m = D, h = 0.4) => { bndM(x0, x1, y - h, y, z0, z1, m, st); col(g, x0, x1, y - h, y - 0.02, z0, z1, { walk: true }); surf(g, x0, x1, z0, z1, y); };
  const deco = (x0, x1, y0, y1, z0, z1, m) => bndM(x0, x1, y0, y1, z0, z1, m, st);
  // steps along an axis; the walker climbs a smooth slope, the body under it is solid
  const stairs = (x0, x1, z0, z1, ya, yb, ax, m = S, deep = 0) => {
    const L = ax === 'z' ? z1 - z0 : x1 - x0, n = Math.ceil(Math.abs(yb - ya) / 0.28), base = deep ? null : Math.min(ya, yb);
    for (let i = 0; i < n; i++) {
      const u0 = i / n * L, u1 = (i + 1) / n * L, h = ya + (yb - ya) * (i + 0.5) / n + 0.12, lo = deep ? h - deep : base;
      if (h - lo < 0.02) continue;
      const q = ax === 'z' ? [x0, x1, lo, h, z0 + u0, z0 + u1] : [x0 + u0, x0 + u1, lo, h, z0, z1];
      deco(...q, m); const top = Math.min(ya + (yb - ya) * i / n, ya + (yb - ya) * (i + 1) / n) - 0.3; if (top - lo > 0.15 || deep) col(g, q[0], q[1], deep ? lo : lo, Math.max(top, lo + 0.05), q[4], q[5], { walk: true });
    }
    surf(g, x0, x1, z0, z1, ya, yb, ax);
  };
  const cone = (x, y, z, r, h, seg = 20) => { const o = mesh(new THREE.ConeGeometry(r, h, seg), M0.tile, x, y + h / 2, z, st); const c = mesh(new THREE.ConeGeometry(r * 0.42, h * 0.42, seg), M.snow, x, y + h * 0.795, z, st); c.scale.set(1.06, 1.02, 1.06); return o; };
  const flames = [];
  const torch = (x, y, z, max = 7, dist = 11) => { cyl(0.05, 0.03, 0.5, M0.iron, x, y - 0.25, z, st, 6, { cast: false }); flames.push([x, y, z]); const l = new THREE.PointLight(0xff8a3a, max, dist, 1.7); l.position.set(x, y + 0.25, z); l.visible = false; g.add(l); C.lights.push({ l, g, p: new THREE.Vector3(), s: 0, max, ph: x * 3 + z }); };
  const merlons = (x0, x1, z0, z1, y, h = 0.9) => { const ax = x1 - x0 > z1 - z0, L = ax ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 2.1)); if (ax) deco(x0, x1, y, y + 0.35, z0, z1, S); else deco(x0, x1, y, y + 0.35, z0, z1, S); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * L, w = 0.58; if (ax) { deco(x0 + u - w, x0 + u + w, y + 0.35, y + h, z0, z1, S); deco(x0 + u - w - 0.03, x0 + u + w + 0.03, y + h, y + h + 0.08, z0 - 0.03, z1 + 0.03, M.snow); } else { deco(x0, x1, y + 0.35, y + h, z0 + u - w, z0 + u + w, S); deco(x0 - 0.03, x1 + 0.03, y + h, y + h + 0.08, z0 + u - w - 0.03, z0 + u + w + 0.03, M.snow); } } col(g, x0, x1, y, y + h, z0, z1, { walk: true }); };
  const flag = (x, y, z, h = 4) => { cyl(0.05, 0.07, h, M0.iron, x, y + h / 2, z, st, 6); const f = dyn(mesh(new THREE.PlaneGeometry(2, 1.1, 8, 1).translate(1, 0, 0), M0.cloth, x, y + h - 0.6, z, g)); (C.flags || (C.flags = [])).push(f); };
  const H = 34, T0 = 31, WY = 8;

  // ---- moat of dark ice, snow banks, the bridge
  mesh(quadsGeo(rectMinus(-41, 41, -41, 41, [[-H, H, -H, H]]), (u, v) => [u, 0.03, v], [0, 1, 0]), M0.moat, 0, 0, 0, st, { cast: false });
  mesh(quadsGeo([[-T0, T0, -T0, T0]], (u, v) => [u, 0.035, v], [0, 1, 0]), W_M.path, 0, 0, 0, st, { cast: false });
  for (let i = 0; i < 46; i++) { const side = i % 4, u = rr(-40, 40), o = rr(35.5, 40), [x, z] = [[u, o], [u, -o], [o, u], [-o, u]][side]; if (side === 0 && Math.abs(u) < 5) continue; const c = mesh(new THREE.ConeGeometry(rr(0.2, 0.6), rr(0.6, 2.1), 5), M0.ice, x, 0.4, z, st); c.rotation.set(R_(0.5), rnd() * 6, R_(0.5)); }
  bndM(-3, 3, 0.05, 0.3, 35, 42.5, W0, st); surf(g, -3, 3, 35, 41.5, 0.3); surf(g, -3, 3, 41.5, 42.9, 0.3, 0, 'z'); surf(g, -3, 3, 28.4, 35, 0.3); surf(g, -3, 3, 27, 28.4, 0, 0.3, 'z');
  deco(-3, 3, 0.04, 0.3, 28.4, 35, D);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const o = cyl(0.05, 0.05, 1.45, M0.iron, s * 2.85, 1.4 + i * 1.02, 40.8 - i * 0.98, st, 5); o.rotation.x = -0.82; }

  // ---- the ring wall with a walk on top
  wall(-H, -7.9, 0, WY - 0.02, T0, H); wall(7.9, H, 0, WY - 0.02, T0, H); wall(-H, H, 0, WY - 0.02, -H, -T0); wall(-H, -T0, 0, WY - 0.02, -T0, T0); wall(T0, H, 0, WY - 0.02, -T0, T0);
  for (const q of [[-H, -7.9, T0, H], [7.9, H, T0, H], [-H, H, -H, -T0], [-H, -T0, -T0, T0], [T0, H, -T0, T0]]) { deco(q[0], q[1], WY - 0.02, WY, q[2], q[3], W_M.roof); surf(g, ...q, WY); }
  merlons(-29.5, -8, H - 0.5, H, WY); merlons(8, 29.5, H - 0.5, H, WY); merlons(-29.5, 29.5, -H, -H + 0.5, WY); merlons(-H, -H + 0.5, -29.5, 29.5, WY); merlons(H - 0.5, H, -29.5, 29.5, WY);
  // buttresses and lamps along the inner side
  for (const s of [-1, 1]) for (const z of [-18, 24]) torch(s * 30.7, 3, z, 9, 14);

  // ---- corner towers: solid to the walk, open above it
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * H, z = sz * H, r = 5;
    const o = mesh(new THREE.CylinderGeometry(r, r + 0.7, WY, 24), S, x, WY / 2, z, st), uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 34, uv.getY(i) * WY);
    col(g, x - 5, x + 5, 0, WY - 0.02, z - 2.1, z + 2.1); col(g, x - 2.1, x + 2.1, 0, WY - 0.02, z - 5, z + 5); col(g, x - 3.7, x + 3.7, 0, WY - 0.02, z - 3.7, z + 3.7);
    for (const [a, b] of [[5, 2.1], [2.1, 5], [3.7, 3.7]]) surf(g, x - a, x + a, z - b, z + b, WY + 0.01);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, ca = Math.cos(a), sa = Math.sin(a); if (ca * sx < -0.15 || sa * sz < -0.15) continue; const X = x + ca * 4.6, Z = z + sa * 4.6; const m = box(0.5, 0.95, 1.5, S, X, WY + 0.47, Z, st); m.rotation.y = -a; col(g, X - 0.5, X + 0.5, WY, WY + 0.95, Z - 0.5, Z + 0.5, { walk: true }); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * 6.2832, X = x + Math.cos(a) * 4.3, Z = z + Math.sin(a) * 4.3; cyl(0.24, 0.28, 4, D, X, WY + 2, Z, st, 8); }
    cyl(5.2, 5.2, 0.4, D, x, WY + 4.1, z, st, 24); cone(x, WY + 4.3, z, 6, 7.5); flag(x, WY + 11.4, z, 3.2); torch(x, WY + 2.6, z, 9, 15);
  }

  // ---- gatehouse
  for (const s of [-1, 1]) { const a = s < 0 ? -8 : 3, b = s < 0 ? -3 : 8; wall(a, b, 0, 14, 31.02, 38); merlons(a, b, 37.5, 38, 14); merlons(a, b, 31.02, 31.5, 14); merlons(a, a + 0.5, 31.5, 37.5, 14); merlons(b - 0.5, b, 31.5, 37.5, 14); flag((a + b) / 2, 14, 34.5, 5); torch(s * 3.6, 3.4, 38.35, 10, 15); torch(s * 2.7, 3.2, 32, 6, 9); mesh(new THREE.PlaneGeometry(2.2, 5), M0.cloth, s * 5.5, 9, 38.05, st, { cast: false }); }
  wall(-3, 3, 5.4, 11, 32, 37); merlons(-3, 3, 36.5, 37, 11); mesh(new THREE.PlaneGeometry(1.8, 3.4), M0.glass, 0, 8.4, 37.03, st, { cast: false });
  slab(-11, 11, 28.4, 31.03, WY); merlons(-11, 11, 28.4, 28.8, WY, 0.8); for (const x of [-10, -4.6, 4.6, 10]) thin(x - 0.4, x + 0.4, 0, WY - 0.4, 28.4, 29.2);
  // the portcullis: a lever by the bridge lifts it, two good hits bring it down
  const gate = dyn(new THREE.Group()); g.add(gate);
  for (let i = 0; i < 9; i++) { box(0.14, 5.2, 0.14, M0.iron, -2.8 + i * 0.7, 2.7, 35, gate); const p = mesh(new THREE.ConeGeometry(0.12, 0.3, 4).rotateX(Math.PI), M0.iron, -2.8 + i * 0.7, 0.05, 35, gate); p.castShadow = false; }
  for (let i = 0; i < 6; i++) box(5.9, 0.14, 0.18, M0.iron, 0, 0.6 + i * 0.9, 35, gate);
  C.gateCol = col(g, -3, 3, 0, 5.4, 34.85, 35.15); C.gateHp = 2; bakeStatic(gate);
  C.gate = mover((v) => { gate.position.y = v * 4.9; }, 0.45, gate);
  const lever = dyn(group(3.9, 0, 41.8, 0, g)); box(0.5, 1, 0.5, S, 0, 0.5, 0, lever);
  const arm = group(0, 1, 0, 0, lever); cyl(0.04, 0.04, 0.9, M0.iron, 0, 0.45, 0, arm, 6); sph(0.11, M0.gold, 0, 0.92, 0, arm); arm.rotation.x = 0.7;
  tagIt(lever, { label: () => t(mem.gate ? 'castle.gate_shut' : 'castle.gate_open'), act: () => castleGate(C, !mem.gate) }); C.arm = arm; col(g, 3.6, 4.2, 0, 1.2, 41.5, 42.1, { walk: true });

  // ---- stairs up to the wall walk, left front and right back
  stairs(-30.98, -28.8, 6, 22, WY, 0, 'z'); slab(-30.98, -28.8, 3, 6.02, WY); thin(-30.98, -28.8, 0, 7.5, 3, 6);
  stairs(28.8, 30.98, -26, -10, WY, 0, 'z'); slab(28.8, 30.98, -29, -25.98, WY); thin(28.8, 30.98, 0, 7.5, -29, -26);

  // ---- the ice maze: a depth-first labyrinth, the first crystal is in the cell farthest from the way in
  {
    const cw = 2.5, nx = 7, nz = 11, X0 = 9.5, Z0 = -1.5, hh = 2.7, open = new Set(), seen = new Set([0]), dist = [0], stack = [0], E = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
    while (stack.length) {
      const c = stack[stack.length - 1], cx = c % nx, cz = c / nx | 0, o = [];
      if (cx > 0) o.push(c - 1); if (cx < nx - 1) o.push(c + 1); if (cz > 0) o.push(c - nx); if (cz < nz - 1) o.push(c + nx);
      const f = o.filter(k => !seen.has(k)); if (!f.length) { stack.pop(); continue; }
      const k = pick(f); seen.add(k); dist[k] = dist[c] + 1; open.add(E(c, k)); stack.push(k);
    }
    // a few extra gaps so there is more than one way
    for (let i = 0; i < 5; i++) { const c = (rnd() * (nx - 1) | 0) + nx * (rnd() * nz | 0); if (c % nx < nx - 1) open.add(E(c, c + 1)); }
    const run = (x0, x1, z0, z1) => { deco(x0, x1, 0, hh, z0, z1, M0.ice); deco(x0 - 0.04, x1 + 0.04, hh, hh + 0.12, z0 - 0.04, z1 + 0.04, M.snow); col(g, x0, x1, 0, hh + 0.1, z0, z1, { walk: true }); };
    const w = 0.18;
    for (let j = 0; j <= nz; j++) { let s = -1; for (let i = 0; i <= nx; i++) { const solid = i < nx && (j === 0 || j === nz || !open.has(E((j - 1) * nx + i, j * nx + i))); if (solid && s < 0) s = i; if (!solid && s >= 0) { run(X0 + s * cw - w, X0 + i * cw + w, Z0 + j * cw - w, Z0 + j * cw + w); s = -1; } } }
    for (let i = 0; i <= nx; i++) { let s = -1; for (let j = 0; j <= nz; j++) { const solid = j < nz && (i === nx || (i === 0 ? j !== 0 : !open.has(E(j * nx + i - 1, j * nx + i)))); if (solid && s < 0) s = j; if (!solid && s >= 0) { run(X0 + i * cw - w, X0 + i * cw + w, Z0 + s * cw + w, Z0 + j * cw - w); s = -1; } } }
    const far = dist.indexOf(Math.max(...dist)), at = (c) => [X0 + (c % nx + 0.5) * cw, Z0 + ((c / nx | 0) + 0.5) * cw];
    C.maze = { at, far, open, nx, nz }; const [fx, fz] = at(far); castleCrystal(C, 0, fx, 1.1, fz);
    for (const c of [24, 40, 60]) { const [x, z] = at(c); torch(x + cw / 2 - 0.35, 2.2, z, 5, 8); }
    deco(X0 - 0.5, X0 - 0.35, 0, 2.6, Z0 - 0.4, Z0 - 0.1, W0); 
  }

  // ---- courtyard: a well, the smithy, market stalls, hay, the catapult
  cyl(1.1, 1.2, 0.9, S, -4, 0.45, 9, st, 16); cyl(0.85, 0.85, 0.05, M0.moat, -4, 0.8, 9, st, 16); for (const s of [-1, 1]) box(0.14, 2.4, 0.14, W0, -4 + s, 1.2, 9, st); cone(-4, 2.4, 9, 1.7, 1.1, 4); col(g, -5, -3, 0, 0.95, 8, 10, { walk: true });
  wall(-28, -20, 0, 3.2, 27.2, 27.6, D); thin(-28, -27.6, 0, 3.2, 23, 27.2, D); thin(-20.4, -20, 0, 3.2, 25, 27.2, D); slab(-28.4, -19.6, 22.4, 28, 3.6, W0, 0.3); deco(-28.5, -19.5, 3.6, 3.72, 22.3, 28.1, M.snow); for (const x of [-27.8, -20.2]) box(0.25, 3.3, 0.25, W0, x, 1.65, 22.7, st);
  bndM(-25.4, -23, 0, 1, 25.6, 27.2, S, st); col(g, -25.4, -23, 0, 1, 25.6, 27.2, { walk: true }); deco(-25, -23.4, 1, 1.12, 25.9, 27, M0.flame); torch(-24.2, 1.7, 26.4, 14, 14); box(0.9, 0.35, 0.4, M0.iron, -22, 0.95, 24.6, st); cyl(0.3, 0.35, 0.8, W0, -22, 0.4, 24.6, st, 10);
  for (const [j, x] of [-18, -12.5].entries()) { box(3, 0.9, 1.1, W0, x, 0.45, 25.4, st); col(g, x - 1.5, x + 1.5, 0, 0.9, 24.85, 25.95, { walk: true }); for (const s of [-1, 1]) box(0.1, 2.6, 0.1, W0, x + s * 1.45, 1.3, 26.4, st); const r = box(3.4, 0.08, 2.2, j ? M0.carpet : M0.tile, x, 2.6, 25.6, st); r.rotation.x = 0.28; for (let i = 0; i < 9; i++) sph(0.1, j ? M0.gold : M0.carpet, x - 1.1 + i * 0.27, 0.98, 25.2 + (i % 2) * 0.25, st, { cast: false }); }
  for (const [x, z] of [[-27, -2], [-25.4, -3], [-26.4, -0.4], [-24, -20], [-22.6, -21]]) { const h = cyl(0.65, 0.65, 1.2, M0.hay, x, 0.65, z, st, 14); h.rotation.z = Math.PI / 2; h.rotation.y = rnd() * 3; col(g, x - 0.6, x + 0.6, 0, 1.2, z - 0.6, z + 0.6, { walk: true }); surf(g, x - 0.6, x + 0.6, z - 0.6, z + 0.6, 1.2); }
  for (let i = 0; i < 10; i++) { const [x, z] = toL(-22 + (i % 5) * 0.62, 14 + (i / 5 | 0) * 0.1); C.props.push(['box', x - B.bx * BLOCK, 0.26 + (i / 5 | 0) * 0.52, z - B.bz * BLOCK]); }
  {
    const K = dyn(group(-14, 0, 15, 0, g)); for (const s of [-1, 1]) { box(0.25, 0.3, 3.4, W0, s * 0.8, 0.45, 0, K); for (const z of [-1.3, 1.3]) { const w = cyl(0.45, 0.45, 0.16, W0, s * 1.05, 0.45, z, K, 14); w.rotation.z = Math.PI / 2; } const p = box(0.2, 2, 0.2, W0, s * 0.8, 1.3, -0.2, K); p.rotation.x = 0.25; }
    box(1.8, 0.2, 0.2, W0, 0, 2.1, -0.4, K);
    const a = group(0, 0.7, -0.5, 0, K); box(0.18, 0.18, 3, W0, 0, 0, 1.3, a); cyl(0.65, 0.4, 0.25, M0.iron, 0, 0.12, 2.7, a, 14); C.cat = { a, t: 9 };
    tagIt(K, { label: () => t('castle.catapult'), act: () => castleFling(C) }); col(g, -15.1, -12.9, 0, 1.1, 13.3, 16.7, { walk: true });
  }

  // ---- the keep
  const KY = 0.6, Y2 = 7, Y3 = 12, KX = 12, ZB = -26, ZF = -8;
  bndM(-KX - 0.5, KX + 0.5, 0, KY - 0.02, ZB - 0.5, ZF + 0.5, D, st); surf(g, -KX, KX, ZB, ZF + 0.5, KY); stairs(-3, 3, ZF + 0.5, ZF + 2.3, KY, 0, 'z');
  col(g, -KX - 0.5, -3, 0, KY - 0.05, ZF, ZF + 0.5, { walk: true }); col(g, 3, KX + 0.5, 0, KY - 0.05, ZF, ZF + 0.5, { walk: true });
  wall(-KX, KX, 0, Y3 - 0.02, ZB, ZB + 1.5); wall(-KX, -KX + 1.5, 0, Y3 - 0.02, ZB + 1.5, ZF - 1.5); wall(KX - 1.5, KX, 0, Y3 - 0.02, ZB + 1.5, ZF - 1.5);
  wall(-KX, -1.7, 0, Y3 - 0.02, ZF - 1.5, ZF); wall(1.7, KX, 0, Y3 - 0.02, ZF - 1.5, ZF); wall(-1.7, 1.7, 4.8, Y3 - 0.02, ZF - 1.5, ZF);
  deco(-KX + 1.5, KX - 1.5, KY - 0.02, KY + 0.01, ZB + 1.5, ZF - 1.5, D); deco(-1.3, 1.3, KY, KY + 0.03, ZB + 4, ZF + 0.4, M0.carpet);
  // corner turrets
  for (const sx of [-1, 1]) for (const z of [ZB, ZF]) { const x = sx * KX; const o = mesh(new THREE.CylinderGeometry(2.1, 2.1, 17, 18), S, x, 8.5, z, st), uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 13, uv.getY(i) * 17); cone(x, 17, z, 2.7, 5.5, 18); col(g, x - 1.7, x + 1.7, 0, 17, z - 1.7, z + 1.7); flag(x, 22.2, z, 2.4); }
  // stained glass on both faces of the walls
  const pane = (x, y, z, a, w = 1.7, h = 3.4) => mesh(new THREE.PlaneGeometry(w, h).rotateY(a), M0.glass, x, y, z, st, { cast: false });
  for (const x of [-7.4, 7.4]) for (const y of [3.4, 9.2]) { pane(x, y, ZF + 0.02, 0); pane(x, y, ZF - 1.52, Math.PI); pane(x, y, ZB - 0.02, Math.PI); }
  for (const x of [-3.5, 0, 3.5]) pane(x, 9.4, ZF + 0.02, 0, 1.5, 3);
  for (const z of [-21, -17, -13]) for (const s of [-1, 1]) for (const y of [3.6, 9.4]) { pane(s * (KX + 0.02), y, z, s * Math.PI / 2, 1.5, 3); if (!(s < 0 && y < 5)) pane(s * (KX - 1.52), y, z, -s * Math.PI / 2, 1.5, 3); }
  // the doors
  const wing = [-1, 1].map(s => { const h = dyn(group(s * 1.7, KY, ZF - 0.75, 0, g)); box(1.68, 4.1, 0.16, W0, -s * 0.85, 2.08, 0, h); for (const y of [0.7, 2, 3.4]) box(1.6, 0.12, 0.2, M0.iron, -s * 0.85, y, 0, h, { cast: false }); const r = mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 14), M0.gold, -s * 1.45, 1.35, 0.12, h, { cast: false }); r.userData.keep = true; return h; });
  C.door = openable(wing[0], wing, (v) => { wing[0].rotation.y = 1.7 * v; wing[1].rotation.y = -1.7 * v; }, { speed: 1.1, sOpen: 'slide', sClose: 'thud', labels: [t('castle.door_open'), t('castle.door_shut')] });
  dyn(wing[1]); col(g, -1.7, 1.7, KY, 4.8, ZF - 0.95, ZF - 0.55, { on: () => C.door.v < 0.6 });
  // ground floor: the throne hall
  for (const x of [-5.2, 5.2]) for (const z of [-21, -16.5, -12]) { cyl(0.42, 0.5, Y2 - KY, S, x, (Y2 + KY) / 2, z, st, 14); box(1.2, 0.3, 1.2, S, x, KY + 0.15, z, st); box(1.2, 0.35, 1.2, S, x, Y2 - 0.55, z, st); col(g, x - 0.45, x + 0.45, KY, Y2 - 0.4, z - 0.45, z + 0.45); torch(x + (x < 0 ? 0.62 : -0.62), 3, z, 6, 10); }
  for (const x of [7.8]) { box(1.2, 0.1, 9, W0, x, KY + 0.85, -16.5, st); for (const z of [-20.4, -12.6]) box(1, 0.8, 0.14, W0, x, KY + 0.4, z, st); col(g, x - 0.6, x + 0.6, KY, KY + 0.9, -21, -12, { walk: true }); surf(g, x - 0.6, x + 0.6, -21, -12, KY + 0.9); for (let i = 0; i < 9; i++) { cyl(0.13, 0.1, 0.05, M0.gold, x - 0.3, KY + 0.93, -20.4 + i, st, 10, { cast: false }); cyl(0.05, 0.04, 0.16, M0.gold, x + 0.3, KY + 0.98, -20.1 + i, st, 8, { cast: false }); } for (const s of [-1, 1]) { box(0.35, 0.06, 8.6, W0, x + s * 1, KY + 0.45, -16.5, st); } }
  for (const x of [-3.4, 3.4]) mesh(new THREE.PlaneGeometry(1.8, 3.8), M0.cloth, x, 4.4, ZB + 1.56, st, { cast: false });
  slab(-3.4, 3.4, ZB + 1.5, ZB + 4.2, KY + 0.6, S, 0.62); surf(g, -3.4, 3.4, ZB + 4.2, ZB + 5.2, KY + 0.6, KY, 'z'); deco(-3.4, 3.4, KY, KY + 0.3, ZB + 4.2, ZB + 4.7, S);
  // the throne slides away when all three crystals are found
  const thr = dyn(group(0, KY + 0.6, ZB + 2.5, 0, g)); box(1.5, 0.55, 1.2, S, 0, 0.28, 0, thr); box(1.5, 2.6, 0.3, M0.gold, 0, 1.3, -0.5, thr); box(1.1, 0.1, 0.9, M0.carpet, 0, 0.6, 0.05, thr); box(1.1, 1.6, 0.06, M0.carpet, 0, 1.5, -0.33, thr); for (const s of [-1, 1]) { box(0.2, 0.7, 1, M0.gold, s * 0.72, 0.9, 0.05, thr); sph(0.16, M0.gold, s * 0.72, 2.75, -0.5, thr); }
  M0.crystal.forEach((m, i) => { const o = mesh(new THREE.OctahedronGeometry(0.13), m, -0.4 + i * 0.4, 2.35, -0.3, thr, { cast: false }); o.visible = mem.got.includes(i); o.userData.keep = true; (C.gems || (C.gems = []))[i] = o; });
  C.throne = mover((v) => { thr.position.x = -2.4 * v; }, 0.35, thr);
  col(g, -0.8, 0.8, KY, KY + 3.2, ZB + 1.9, ZB + 3.1, { on: () => C.throne.v < 0.5 }); col(g, -3.2, -1.6, KY, KY + 3.2, ZB + 1.9, ZB + 3.1, { on: () => C.throne.v >= 0.5 });
  tagIt(thr, { label: () => t(mem.won ? 'castle.throne_won' : 'castle.throne', { n: mem.got.length }), act: () => { if (mem.got.length < 3) toast(t('castle.need', { n: 3 - mem.got.length }), 3); } });
  const ch = C.chest = dyn(group(0, KY + 0.6, ZB + 2.5, 0, g)); box(1.2, 0.5, 0.8, W0, 0, 0.25, 0, ch); for (const s of [-1, 0, 1]) box(0.08, 0.54, 0.84, M0.gold, s * 0.5, 0.26, 0, ch, { cast: false }); for (let i = 0; i < 22; i++) sph(0.09, M0.gold, R_(0.45), 0.5 + rnd() * 0.12, R_(0.28), ch, { cast: false });
  const lid = group(0, 0.5, -0.4, 0, ch); box(1.22, 0.16, 0.84, W0, 0, 0.08, 0.41, lid); box(0.2, 0.2, 0.08, M0.gold, 0, 0.04, 0.84, lid); C.lid = mover((v) => { lid.rotation.x = -1.9 * v; }, 0.8, ch); ch.visible = false;
  const crown = C.crown = dyn(group(0, KY + 1.9, ZB + 2.5, 0, g)); cyl(0.26, 0.24, 0.16, M0.gold, 0, 0, 0, crown, 20); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; const p = mesh(new THREE.ConeGeometry(0.06, 0.24, 6), M0.gold, Math.cos(a) * 0.24, 0.18, Math.sin(a) * 0.24, crown); p.castShadow = false; sph(0.035, M0.crystal[i % 3], Math.cos(a) * 0.24, 0.31, Math.sin(a) * 0.24, crown, { cast: false }); } crown.visible = false;
  tagIt(ch, { label: () => t(mem.won ? 'castle.again' : 'castle.chest'), act: () => castleTreasure(C) });
  // chandelier
  { const w = mesh(new THREE.TorusGeometry(1.5, 0.08, 8, 28).rotateX(Math.PI / 2), M0.iron, 0, 5.1, -16.5, st); w.castShadow = false; for (let i = 0; i < 4; i++) { const o = cyl(0.02, 0.02, 2, M0.iron, Math.cos(i * 1.57) * 0.75, 5.85, -16.5 + Math.sin(i * 1.57) * 0.75, st, 4, { cast: false }); o.rotation.set(-Math.sin(i * 1.57) * 0.7, 0, Math.cos(i * 1.57) * 0.7); } for (let i = 0; i < 10; i++) flames.push([Math.cos(i * 0.628) * 1.5, 5.2, -16.5 + Math.sin(i * 0.628) * 1.5]); const l = new THREE.PointLight(0xffa050, 26, 16, 1.6); l.position.set(0, 4.7, -16.5); l.visible = false; g.add(l); C.lights.push({ l, g, p: new THREE.Vector3(), s: 0, max: 26, ph: 1 }); }
  // stairs to the second floor along the left wall
  stairs(-10.5, -8.7, -23, -11, Y2, KY, 'z', S);
  slab(-8.7, 10.5, ZB + 1.5, ZF - 1.5, Y2, W0); slab(-10.5, -8.7, ZB + 1.5, -22.98, Y2, W0); thin(-8.75, -8.6, Y2, Y2 + 0.95, -21.6, ZF - 1.5, W0);
  // second floor: armoury, library, and what is behind one of the bookcases
  thin(3, 3.4, Y2, Y3 - 0.4, ZB + 1.5, -18.2); thin(3, 3.4, Y2, Y3 - 0.4, -16.2, ZF - 1.5); thin(3, 3.4, 9.6, Y3 - 0.4, -18.2, -16.2);
  const shelf = (x, z, a, p, w = 1.9) => { const s = group(x, Y2, z, a, p); box(w, 2.6, 0.42, W0, 0, 1.3, 0, s); const b = mesh(new THREE.PlaneGeometry(w - 0.16, 2.4), M0.books, 0, 1.3, 0.215, s, { cast: false }); b.userData.keep = false; return s; };
  for (const z of [-23, -20.8, -13.4, -15.2]) { shelf(2.78, z, -Math.PI / 2, st, 1.8); col(g, 2.55, 3, Y2, Y2 + 2.6, z - 0.9, z + 0.9, { walk: true }); }
  const sec = dyn(shelf(2.95, -17.2, -Math.PI / 2, g, 2.0)); const bk = box(0.09, 0.36, 0.14, M0.carpet, 0.3, 1.45, 0.25, sec, { cast: false }); bk.material = std({ color: 0xff3a2a, emissive: 0x8a1408 }); bendMat(bk.material);
  C.secret = openable(sec, sec, (v) => { sec.position.z = -17.2 + 2.05 * v; }, { speed: 0.6, sOpen: 'slide', sClose: 'slide', labels: [t('castle.book'), t('castle.book_shut')] });
  col(g, 2.7, 3.2, Y2, Y2 + 2.6, -18.2, -16.2, { on: () => C.secret.v < 0.6 });
  castleCrystal(C, 1, 7.4, Y2 + 1.3, -20); cyl(0.5, 0.6, 0.7, S, 7.4, Y2 + 0.35, -20, st, 12); torch(9.9, Y2 + 2.2, -17, 8, 10); torch(9.9, Y2 + 2.2, -23, 5, 8);
  for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = rr(0.8, 2.3); sph(rr(0.06, 0.12), M0.gold, 7.4 + Math.cos(a) * r, Y2 + 0.05, -20 + Math.sin(a) * r, st, { cast: false }); }
  for (let i = 0; i < 4; i++) { const x = -6.5 + i * 2.2, z = ZB + 1.75; cyl(0.03, 0.03, 2.6, W0, x, Y2 + 1.4, z, st, 6); mesh(new THREE.ConeGeometry(0.1, 0.4, 6), M0.iron, x, Y2 + 2.9, z, st); const sh = cyl(0.42, 0.42, 0.08, i % 2 ? M0.carpet : M0.tile, x + 1, Y2 + 1.9, z - 0.05, st, 20); sh.rotation.x = Math.PI / 2; const o = sph(0.1, M0.gold, x + 1, Y2 + 1.9, z + 0.04, st); o.scale.z = 0.5; }
  box(2.6, 0.12, 1.3, W0, -3.4, Y2 + 0.85, -18, st); for (const [a, b] of [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5]]) box(0.12, 0.8, 0.12, W0, -3.4 + a, Y2 + 0.4, -18 + b, st); col(g, -4.7, -2.1, Y2, Y2 + 0.9, -18.65, -17.35, { walk: true }); sph(0.32, M0.tile, -2.8, Y2 + 1.25, -18, st); torch(-3.8, Y2 + 1.2, -18, 14, 13); torch(2.2, Y2 + 3, -19.4, 10, 11); torch(-10.2, Y2 + 2.4, -23.4, 9, 10); torch(2.2, Y2 + 3, -14.3, 9, 10);
  // up to the roof along the front wall
  stairs(-6.6, 2.4, -11.2, ZF - 1.52, Y3, Y2, 'x', W0, 0.35);
  for (const [a, b, c, d] of [[-10.5, 10.5, ZB + 1.5, -11.2], [-10.5, -6.6, -11.2, ZF - 1.5], [2.4, 10.5, -11.2, ZF - 1.5]]) slab(a, b, c, d, Y3, D);
  deco(-10.5, 10.5, Y3, Y3 + 0.02, ZB + 1.5, -11.25, W_M.roof); surf(g, -KX, KX, ZB, ZB + 1.5, Y3); surf(g, -KX, KX, ZF - 1.5, ZF, Y3); surf(g, -KX, -KX + 1.5, ZB, ZF, Y3); surf(g, KX - 1.5, KX, ZB, ZF, Y3);
  thin(-6.6, 2.5, Y3, Y3 + 0.85, -11.3, -11.15, W0); thin(2.4, 2.55, Y3, Y3 + 0.85, -11.2, ZF - 1.5, W0);
  merlons(-10.2, 10.2, ZF - 0.45, ZF, Y3); merlons(-10.2, 10.2, ZB, ZB + 0.45, Y3); merlons(-KX, -KX + 0.45, ZB + 1.8, ZF - 1.8, Y3); merlons(KX - 0.45, KX, ZB + 1.8, ZF - 1.8, Y3);
  // the spire: stairs wind around it to the top
  const SX = 3.4, SA = -23.2, SB = -16.4, Y4 = 22; wall(-SX, SX, Y3, Y4 - 0.4, SA, SB); const F = 1.35, dh = (Y4 - Y3) / 4;
  stairs(-SX, SX, SB, SB + F, Y3, Y3 + dh, 'x', D, 0.4); slab(SX, SX + F, SB, SB + F, Y3 + dh, D);
  stairs(SX, SX + F, SA, SB, Y3 + 2 * dh, Y3 + dh, 'z', D, 0.4); slab(SX, SX + F, SA - F, SA, Y3 + 2 * dh, D);
  stairs(-SX, SX, SA - F, SA, Y3 + 3 * dh, Y3 + 2 * dh, 'x', D, 0.4); slab(-SX - F, -SX, SA - F, SA, Y3 + 3 * dh, D);
  stairs(-SX - F, -SX, SA, SB, Y3 + 3 * dh, Y4, 'z', D, 0.4); slab(-SX - F, -SX + 0.02, SB - 0.02, SB + F, Y4, D);
  slab(-SX, SX, SA, SB, Y4, D); slab(-SX, SX, SB - 0.02, SB + F, Y4, D);
  merlons(-SX - F, SX, SB + F - 0.3, SB + F, Y4); merlons(SX - 0.3, SX, SA, SB + F - 0.3, Y4); merlons(-SX + 0.02, SX - 0.3, SA, SA + 0.3, Y4);
  for (const [x, z] of [[-SX + 0.5, SA + 0.5], [SX - 0.5, SA + 0.5], [SX - 0.5, SB - 0.3], [-SX + 0.5, SB - 0.3]]) { cyl(0.18, 0.22, 3.4, S, x, Y4 + 1.7, z, st, 8); col(g, x - 0.2, x + 0.2, Y4, Y4 + 3.4, z - 0.2, z + 0.2, { walk: true }); }
  cone(0, Y4 + 3.4, (SA + SB) / 2, 5, 9, 24); flag(0, Y4 + 12.2, (SA + SB) / 2, 4.5); cyl(0.5, 0.6, 0.6, S, 0, Y4 + 0.3, (SA + SB) / 2, st, 12); castleCrystal(C, 2, 0, Y4 + 1.25, (SA + SB) / 2);
  for (const y of [15, 18.5]) { pane(0, y, SB + 0.02, 0, 1.4, 2.4); } torch(SX - 0.7, Y4 + 2.6, SB - 0.6, 9, 14); torch(-SX - 0.2, Y3 + 2.4, SB + 0.4, 7, 12); torch(9.5, Y3 + 1.9, ZF - 0.9, 7, 12); torch(0, 4.2, ZF + 0.35, 10, 14);

  // all the fire in one mesh
  const fg = flames.map(([x, y, z], i) => { const f = new THREE.OctahedronGeometry(0.11, 1); f.scale(1, 2.1, 1); f.translate(x, y + 0.14, z); return f; });
  const fm = dyn(new THREE.Mesh(mergeGeometries(fg), M0.flame)); g.add(fm); fg.forEach(f => f.dispose());
  bakeStatic(st);
  BUILD = was;
  C.movers = movers.slice(mv0);
  C.box = { x0: Math.min(...[toL(-KX, ZB), toL(KX, ZF)].map(p => p[0])), x1: Math.max(...[toL(-KX, ZB), toL(KX, ZF)].map(p => p[0])), z0: Math.min(...[toL(-KX, ZB), toL(KX, ZF)].map(p => p[1])), z1: Math.max(...[toL(-KX, ZB), toL(KX, ZF)].map(p => p[1])), h: Y3 - 0.4 };
  if (mem.got.length > 2) { C.throne.target = C.throne.v = 1; C.throne.apply(1); ch.visible = true; }
  if (mem.gate) { C.gate.target = C.gate.v = 1; C.gate.apply(1); arm.rotation.x = -0.7; }
  g.position.y = -CST.h; g.visible = false;
}
function castleCrystal(C, i, x, y, z) {
  if (C.mem.got.includes(i)) return;
  const o = dyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.34), CST.res.crystal[i])); o.scale.y = 1.5; o.position.set(x, y, z); C.g.add(o);
  const [X, Z] = C.toL(x, z); C.crystals.push({ i, o, x: X, y, z: Z });
}
// solid only when it is all the way up
function castleSolid(C) {
  C.up = true; C.v = 1; C.g.position.y = 0; C.g.visible = true;
  C.B.cols.push(...C.cols); C.B.surfs.push(...C.surfs); if (C.mem.gate) castleGateCol(C, false);
  C.lights.forEach(L => LP.v.push(L));
  BUILD = C.B; for (const [ty, x, y, z] of C.props) prop(C.B, ty, x, y, z, { ry: 0 }); BUILD = null;
  refreshCols(); syncDynamic(); SH.warm = 3;
}
function castleGateCol(C, shut) {
  const a = C.B.cols, i = a.indexOf(C.gateCol);
  if (shut && i < 0) a.push(C.gateCol); else if (!shut && i >= 0) a.splice(i, 1); else return;
  refreshCols(); syncStatics();
}
function castleGate(C, open) {
  C.mem.gate = open; evAct('gate', C.B.key, open ? 1 : 0); C.gate.target = open ? 1 : 0; if (C.arm) C.arm.rotation.x = open ? -0.7 : 0.7;
  if (!open) castleGateCol(C, true);
  noiseBurst(2, 300, 3, 0.25, 'bandpass', 180); for (let i = 0; i < 7; i++) tone(90 + (i % 2) * 25, 0.12, 0.08, 'square', i * 0.26);
  toast(t(open ? 'castle.gate_opens' : 'castle.gate_shuts'), 2);
}
// a blast near the gate breaks it in for those who did not find the lever
function castleBlast(x, y, z, k) {
  for (const B of blocks.values()) {
    const C = B.castle; if (!C || !C.up || C.mem.gate) continue;
    const [a, b] = C.inv(x, z); if (Math.abs(a) > 4 || Math.abs(b - 35) > 4.5 || y > 7) continue;
    C.gateHp -= k >= 0.8 ? 2 : 1;
    if (C.gateHp <= 0) { castleGate(C, true); PHYS.shake = 1; } else toast(t('castle.gate_hit'), 1.6);
  }
}
function castleFling(C) {
  if (C.cat.t < 1.5) return;
  C.cat.t = 0; const [x, z] = C.toL(-14, 17.2), [tx, tz] = C.toL(-7.5, -13.5);
  PL.x = x; PL.z = z; PL.y = 1.2; PL.vy = 19.5; PL.vx = PL.vz = 0; PL.ground = false; PL.airFrom = 40;
  const T = (19.5 + Math.sqrt(19.5 * 19.5 - 2 * 9.8 * WEIRD.g * 10.8)) / (9.8 * WEIRD.g); WEIRD.drift = { x: (tx - x) / T, z: (tz - z) / T, t: T + 0.2 };
  sfx('slide'); tone(160, 0.5, 0.12, 'sawtooth'); toast(t('castle.fling'), 2);
}
function castleTreasure(C) {
  if (DRG.d) { toast(t('dragon.first'), 2.5); return; }
  if (C.lid.target) { if (C.showT > 0) return; } else sfx('door');
  evAct('chest', C.B.key); C.lid.target = 1; C.showT = 9; C.foe = 1; C.crown.visible = true;
  if (!C.mem.won) { C.mem.won = true; CST.won.add(C.B.key); CST.wins++; try { localStorage.setItem(CST.key, JSON.stringify([...CST.won])); } catch (e) { /* private mode */ } } else questEvent('castleAgain');
  for (const [i, f] of [392, 523, 659, 784, 1047, 1319].entries()) tone(f, 0.5, 0.11, 'triangle', i * 0.13);
  toast(t('castle.won'), 5);
}
function castleDrop(B) {
  const C = B.castle; if (!C) return;
  if (DRG.d && DRG.d.C === C) drgEnd();
  for (const m of C.movers) { const i = movers.indexOf(m); if (i >= 0) movers.splice(i, 1); }
  LP.v = LP.v.filter(L => !C.lights.includes(L)); if (CST.cur === C) CST.cur = null;
  for (const Mo of [...MON.list]) if (Mo.home === C) monDrop(Mo);
}
function castleKnight(C, x, z, y) { const [X, Z] = C.toL(x, z), K = monSpawn('knight', X, Z, y); K.home = C; }
function castleTake(C, K) {
  C.crystals.splice(C.crystals.indexOf(K), 1); C.g.remove(K.o); K.o.geometry.dispose(); C.mem.got.push(K.i); evAct('crystal', C.B.key, K.i); C.gems[K.i].visible = true;
  burst(K.x, K.y, K.z, 50, 'spark', 1.4); for (const [i, f] of [660, 880, 1320].entries()) tone(f, 0.4, 0.09, 'triangle', i * 0.1);
  const n = C.mem.got.length; toast(t(n < 3 ? 'castle.crystal' : 'castle.all', { n }), 4);
  if (n > 2) { C.throne.target = 1; C.chest.visible = true; sfx('slide'); }
}
function castleTick(dt) {
  let cur = null;
  for (const B of blocks.values()) {
    const C = B.castle; if (!C) continue;
    const P = DRIVE.car ? DRIVE.car.b.position : PL, d = Math.hypot(P.x - C.x, P.z - C.z);
    if (!C.up) {
      if (MAD.mode || d > 135) continue;
      // come by portal or by loading a save: it is simply there
      if (d < 50 && C.v === 0 || C.v >= 1) { castleSolid(C); if (C.v2) { sfx('thud'); PHYS.shake = 1.1; } continue; }
      if (C.v === 0) { toast(t('castle.rise'), 5); if (!QST.done.has('castle') && !pirFight() && !QST.p && !QST.st && QST.id) questOffer('castle'); C.v2 = true; C.g.visible = true; noiseBurst(8, 70, 0.8, 0.7, 'lowpass', 40); for (const [i, f] of [98, 117, 147, 196].entries()) tone(f, 3.5, 0.07, 'sawtooth', i * 1.6); }
      C.v = Math.min(1, C.v + dt / 7.5); const e = 1 - (1 - C.v) ** 2; C.g.position.y = -CST.h * (1 - e); PHYS.shake = Math.max(PHYS.shake, 0.55 * clamp(1.4 - d / 130, 0, 1));
      if (POST.n % 2 === 0) SKY.dl.shadow.needsUpdate = true;
      for (let i = 0; i < 9; i++) { const a = Math.random() * 4 | 0, u = R_(38), o = 35 + Math.random() * 5, [x, z] = C.toL(...[[u, o], [u, -o], [o, u], [-o, u]][a]); emit(PART.soft, x, 0.4, z, R_(3), 2 + Math.random() * 5, R_(3), 1.6 + Math.random() * 1.4, 0.8 + Math.random() * 1.4, 0.86, 0.9, 1, 3, 0.8, 1.2); }
      continue;
    }
    if (d < 45) cur = C;
    const [lx, lz] = C.inv(PL.x, PL.z);
    if (C.gate.v > 0.6 && C.mem.gate) castleGateCol(C, false);
    for (const L of C.lights) L.l.intensity = L.max * (0.86 + 0.14 * Math.sin(TT * 11 + L.ph) * Math.sin(TT * 7.3 + L.ph * 2));
    for (const f of C.flags) { const p = f.geometry.attributes.position; if (d < 80) { for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(TT * 5 - p.getX(i) * 2.4) * 0.16 * p.getX(i)); p.needsUpdate = true; } }
    C.cat.t += dt; C.cat.a.rotation.x = C.cat.t < 0.18 ? -1.5 * C.cat.t / 0.18 : -1.5 * clamp(1 - (C.cat.t - 0.6) / 0.9, 0, 1);
    // the garrison wakes up when someone walks in
    if (!DRIVE.car || d < 30) {
      const lead = evLead(45); if (!C.guards && Math.abs(lx) < 30 && Math.abs(lz) < 30 && P.y < 7) { C.guards = 1; for (const [x, z] of [[-9, 2], [4, 4], [-20, 8], [2, 20]]) if (lead) castleKnight(C, x, z, 0.5); toast(t(MUS.crown ? 'castle.crown' : 'castle.guards'), MUS.crown ? 5 : 3); }
      if (!C.hall && Math.abs(lx) < 10.5 && lz < -10 && lz > -24 && PL.y < 5) { C.hall = true; for (const [x, z] of [[-3, -19], [3, -19], [3.2, -14]]) if (lead) castleKnight(C, x, z, 0.8); }
    }
    if (C.secret && C.secret.target !== (C.secT || 0)) { C.secT = C.secret.target; evAct('secret', C.B.key, C.secT); }
    for (const K of [...C.crystals]) {
      K.o.rotation.y += dt * 1.6; K.o.position.y = K.y + Math.sin(TT * 2 + K.i) * 0.1;
      if (DRIVE.car || Math.hypot(PL.x - K.x, PL.z - K.z) > 1.35 || Math.abs(PL.y + 1 - K.y) > 1.7) continue;
      castleTake(C, K);
    }
    if (C.showT > 0) {
      const a = Math.floor(C.showT / 0.7); C.showT -= dt;
      // under the crown lies a sword, and the salute wakes the one who wants the gold back
      if (C.foe === 1 && C.showT < 5) { C.foe = 2; swordGive(); WPN.i = WPN.list.indexOf('sword'); toast(t(isTouch ? 'dragon.sword_touch' : 'dragon.sword'), 4); tone(1760, 0.6, 0.08, 'triangle'); tone(2640, 0.8, 0.05, 'triangle', 0.08); }
      if (C.foe && C.showT <= 0) { C.foe = 0; drgStart(C); } C.crown.rotation.y += dt * 2; C.crown.position.y = 2.5 + clamp((9 - C.showT) / 3, 0, 1) * 0.6;
      if (Math.floor(C.showT / 0.7) !== a) { const [x, z] = C.toL(pick2([-34, 34]), pick2([-34, 34])); fwBurst(x + R_(6), 42 + R_(8), z + R_(6), pick2(FW_KINDS)[0]); }
      for (let i = 0; i < 2; i++) { const [x, z] = C.toL(R_(0.5), -23.5 + R_(0.3)); emit(PART.add, x, 1.9, z, R_(0.6), 1.5 + Math.random() * 2, R_(0.6), 1.1, 0.12, 1, 0.8, 0.3, 0.6, 0.6, 0); }
    }
  }
  CST.cur = cur;
  if (CST.res) CST.res.flame.color.setRGB(5, 2.1, 0.5).multiplyScalar(0.85 + 0.2 * Math.sin(TT * 13) * Math.sin(TT * 8.7));
  const U = SKY.snowU; if (cur) { U.uKeep.value.set(cur.box.x0, cur.box.x1, cur.box.z0, cur.box.z1); U.uKeepH.value = cur.box.h; } else U.uKeepH.value = -1;
}
