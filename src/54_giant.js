// ===== the walking house: an old block of flats that sleeps on a waste lot, gets up in felt boots and walks =====
// shoot two of its knees and it kneels, climb the fire stairs while it walks, freeze when it shakes itself, shut the
// three boilers; then it is a friend and carries you over the roofs. It never turns: the world boxes of its walls and
// decks only slide, so the usual walking code works on it; whoever stands on it is moved along (giantCarry)
const GNT = { g: null, wins: 0, el: null, res: null, cols: [], surfs: [], home: null, tm: 0, x: 0, y: 0, z: 0, st: 'sleep', t: 0, T: 1, me: 5, ride: false, items: [], legs: [], off: [false, false, false], marks: [], junk: [], hint: {}, rest: 0, shakeT: 6, vx: 0, vz: 0 };
const GL = 13, GD = 5.5, GH = 11, GW = 2.2, GB = 5.6, GA = 0.3;   // half length, half depth, height, width of a deck, decks B and A
try { GNT.wins = +(localStorage.getItem('brezh.giant.v1') || 0) || 0; } catch (e) { /* private mode */ }
function isGiant(bx, bz) { return (bx === GNT_AT[0] && bz === GNT_AT[1]) || (Math.max(Math.abs(bx), Math.abs(bz)) >= 4 && !isRuin(bx, bz) && !isCastle(bx, bz) && !isSquare(bx, bz) && hash2(bx * 37 + 3, bz * 17 + 9) % 16 === 0); }
const GNT_AT = [-1, 2], GNT_LEVER = { label: () => t('giant.drive'), act: () => giantRide(true) };
function giantNear(x, z, R = 6) {
  const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK); let best = null, bd = 1e9;
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (isGiant(bx + i, bz + j)) { const X = (bx + i) * BLOCK + 53, Z = (bz + j) * BLOCK + 53, d = Math.hypot(X - x, Z - z); if (d < bd) { bd = d; best = { x: X, y: 0, z: Z, d }; } }
  return best;
}
function buildLot(B, G) {
  mesh(quadsGeo([[14, 92, 14, 92]], (u, v) => [u, 0.03, v], [0, 1, 0]), W_M.path, 0, 0, 0, G, { cast: false });
  const st = new THREE.Group(); G.add(st); const I = castleRes();
  // a building site fence with gaps, pipes, slabs
  for (let i = 0; i < 40; i++) { const s = i % 4, u = 12 + (i >> 2) * 8.4 + 2, a = s < 2, x = a ? u : s === 2 ? 11 : 95, z = a ? (s ? 95 : 11) : u; if ((i * 7) % 5 === 0) continue; bndM(a ? x - 3.6 : x - 0.08, a ? x + 3.6 : x + 0.08, 0, 1.9, a ? z - 0.08 : z - 3.6, a ? z + 0.08 : z + 3.6, i % 3 ? I.wood : M.grey, st); col(G, a ? x - 3.6 : x - 0.08, a ? x + 3.6 : x + 0.08, 0, 1.9, a ? z - 0.08 : z - 3.6, a ? z + 0.08 : z + 3.6); }
  for (const [x, z, r] of [[20, 20, 0.4], [86, 24, 1.8], [22, 86, 2.6]]) { const o = group(x, 0, z, r, st); for (let k = 0; k < 5; k++) { const c = cyl(0.5, 0.5, 6, M.grey, (k % 3 - 1) * 1.05 + (k > 2 ? 0.5 : 0), k > 2 ? 1.4 : 0.5, 0, o, 12); c.rotation.x = Math.PI / 2; } col(G, x - 2.6, x + 2.6, 0, 1.6, z - 2.6, z + 2.6); }
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = rr(24, 37), s = sph(1, M.snow, 53 + Math.cos(a) * r, -0.35, 53 + Math.sin(a) * r, st, { cast: false }); s.scale.set(rr(1, 2.4), rr(0.6, 1), rr(1, 2.4)); }
  bakeStatic(st);
}
function giantRes() {
  if (GNT.res) return GNT.res;
  const carpet = canvasTex(128, 192, (g, w, h) => { g.fillStyle = '#7a1420'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e0b050'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.strokeStyle = '#2a4a8a'; g.strokeRect(20, 20, w - 40, h - 40); for (let i = 0; i < 3; i++) { g.fillStyle = ['#e0b050', '#2a6a4a', '#e0b050'][i]; g.save(); g.translate(w / 2, 45 + i * 51); g.rotate(Math.PI / 4); g.fillRect(-18, -18, 36, 36); g.fillStyle = '#7a1420'; g.fillRect(-9, -9, 18, 18); g.restore(); } });
  const R = GNT.res = {
    felt: std({ color: 0x6a6660, roughness: 1 }), rubber: std({ color: 0x1a1a1e, roughness: 0.35 }), pipe: std({ color: 0x9a5a30, metalness: 0.6, roughness: 0.5 }), slab: std({ color: 0x8c8e94, roughness: 0.95 }), rail: std({ color: 0x3c5a48, metalness: 0.4, roughness: 0.6 }),
    white: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.7, 1.2) }), pupil: new THREE.MeshBasicMaterial({ color: 0x100804 }), mouth: std({ color: 0x140806, roughness: 1 }), knee: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1, 0.3) }), kneeOff: std({ color: 0x3a3a40, metalness: 0.6, roughness: 0.5 }),
    boiler: std({ color: 0xa03018, metalness: 0.5, roughness: 0.45, emissive: 0x601004, emissiveIntensity: 1 }), cold: std({ color: 0x4a5a6a, metalness: 0.5, roughness: 0.5 }), wheel: std({ color: 0xffb020, emissive: 0xa05000, emissiveIntensity: 1.4, metalness: 0.5, roughness: 0.4 }), carpet: std({ map: carpet, roughness: 1, side: THREE.DoubleSide }),
    mark: new THREE.MeshBasicMaterial({ color: 0xff4a20, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  };
  for (const k in R) bendMat(R[k]); return R;
}
function giantBuild() {
  if (GNT.g) return;
  const R = giantRes(), g = GNT.g = new THREE.Group(), st = new THREE.Group(), I = castleRes(); g.add(st); scene.add(g);
  const bx = (x0, x1, y0, y1, z0, z1, m, p = st) => bndM(x0, x1, y0, y1, z0, z1, m, p);
  // boxes in body coordinates, slid into the world every frame; walk: no cannon bodies for something that moves
  const solid = (x0, x1, y0, y1, z0, z1) => GNT.cols.push({ b: [x0, x1, y0, y1, z0, z1], walk: true, giant: true, x0, x1, y0, y1, z0, z1 });
  const top = (x0, x1, z0, z1, ya, yb = ya, ax = 'z') => GNT.surfs.push({ b: [x0, x1, z0, z1, ya, yb], giant: true, ax, x0, x1, z0, z1, ya, yb, a: ax === 'x' ? x0 : z0, b1: 0 });
  const slab = (x0, x1, z0, z1, y) => { bx(x0, x1, y - 0.3, y, z0, z1, R.slab); top(x0, x1, z0, z1, y); solid(x0, x1, y - 0.3, y - 0.03, z0, z1); };
  const rail = (x0, x1, z0, z1, y, y1 = y) => { const ax = x1 - x0 > z1 - z0, L = ax ? x1 - x0 : z1 - z0, n = Math.ceil(L / 1.6); for (let i = 0; i <= n; i++) { const u = i / n, x = ax ? x0 + L * u : (x0 + x1) / 2, z = ax ? (z0 + z1) / 2 : z0 + L * u, h = y + (y1 - y) * u; bx(x - 0.04, x + 0.04, h, h + 1, z - 0.04, z + 0.04, R.rail); if (i < n) { const h2 = y + (y1 - y) * (i + 0.5) / n; for (const e of [0.5, 0.98]) { const l = Math.hypot(L / n, (y1 - y) / n), b = box(ax ? l : 0.07, 0.07, ax ? 0.07 : l, R.rail, ax ? x + L / n / 2 : x, h2 + e, ax ? z : z + L / n / 2, st); if (ax) b.rotation.z = Math.atan2((y1 - y) / n, L / n); else b.rotation.x = -Math.atan2((y1 - y) / n, L / n); } const a = ax ? [x, x + L / n, z0, z1] : [x0, x1, z, z + L / n]; solid(a[0], a[1], Math.min(h, h2) - 0.2, h2 + 1, a[2], a[3]); } } };
  // the house itself with the same facades as its neighbours
  const f = quadsGeo([[0, GL * 2, 0, GH]], (u, v) => [u - GL, v, GD], [0, 0, 1], 0), b = quadsGeo([[0, GL * 2, 0, GH]], (u, v) => [GL - u, v, -GD], [0, 0, -1], 19);
  mesh(f, W_M.front, 0, 0, 0, st); mesh(b, W_M.front, 0, 0, 0, st); for (const s of [-1, 1]) mesh(quadsGeo([[-GD, GD, 0, GH]], (u, v) => [s * GL, v, s * u], [s, 0, 0]), W_M.gable, 0, 0, 0, st);
  bx(-GL, GL, GH - 0.3, GH, -GD, GD, W_M.roof); bx(-GL, GL, -0.6, 0, -GD, GD, R.slab); solid(-GL, GL, -0.6, GH - 0.03, -GD, GD); top(-GL, GL, -GD, GD, GH);
  // deck A all round, the ramp to the ground in front, the back stairs to deck B, the side stairs to the roof
  const X = GL + GW, Z = GD + GW, S0 = -11.5, S1 = 5;
  slab(-X, X, GD, Z, GA); slab(-X, -GL, -Z, GD, GA); slab(GL, X, -Z, GD, GA); slab(-GL, S0, -Z, -GD, GA); slab(S1, GL, -Z, -GD, GA);
  const steps = (x0, x1, z0, z1, ya, yb, ax) => { const L = ax === 'x' ? x1 - x0 : z1 - z0, n = Math.ceil(Math.abs(yb - ya) / 0.24); for (let i = 0; i < n; i++) { const h = ya + (yb - ya) * (i + 0.5) / n + 0.1, u0 = i / n * L, u1 = (i + 1) / n * L; ax === 'x' ? bx(x0 + u0, x0 + u1, h - 0.22, h, z0, z1, R.slab) : bx(x0, x1, h - 0.22, h, z0 + u0, z0 + u1, R.slab); } top(x0, x1, z0, z1, ya, yb, ax); };
  steps(-2.4, 2.4, Z, Z + 3.4, GA, -1.1, 'z'); steps(S0, S1, -Z, -GD, GA, GB, 'x'); slab(S1, X, -Z, -GD, GB); steps(GL, X, -GD, 4, GB, GH, 'z'); slab(GL, X, 4, GD, GH);
  rail(-X, -2.4, Z - 0.1, Z, GA); rail(2.4, X, Z - 0.1, Z, GA); rail(-X, -X + 0.1, -Z, Z, GA); rail(X - 0.1, X, -Z, Z, GA); rail(-X, S0, -Z, -Z + 0.1, GA); rail(S0, S1, -Z, -Z + 0.1, GA, GB); rail(S1, X, -Z, -Z + 0.1, GB); rail(X - 0.1, X, -Z, -GD, GB); rail(X - 0.1, X, -GD, 4, GB, GH); rail(X - 0.1, X, 4, GD, GH); rail(GL, X, GD - 0.1, GD, GH);
  for (const [a, b0, c, d] of [[-GL, GL, GD - 0.12, GD], [-GL, GL, -GD, -GD + 0.12], [-GL, -GL + 0.12, -GD, GD], [GL - 0.12, GL, -GD, 4]]) { bx(a, b0, GH, GH + 0.55, c, d, R.slab); solid(a, b0, GH, GH + 0.55, c, d); }
  // the face: eyes that follow, balcony brows, a mouth with icicles, a carpet for a tongue
  GNT.eyes = [-1, 1].map(s => { const e = dyn(group(s * 5, 7.6, GD + 0.15, 0, g)); const w = mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.3, 32).rotateX(Math.PI / 2), R.white, 0, 0, 0, e); w.userData.keep = true; mesh(new THREE.TorusGeometry(1.8, 0.16, 8, 34), R.slab, 0, 0, 0.12, e); const p = sph(0.72, R.pupil, 0, 0, 0.16, e, { cast: false }); p.scale.z = 0.25; const lid = mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.5, 26, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), R.slab, 0, 0, 0.12, e); const brow = group(0, 2.25, 0.35, 0, e); box(4.2, 0.4, 0.9, R.slab, 0, 0, 0, brow); box(4.2, 0.22, 0.8, M.snow, 0, 0.28, 0, brow); return { e, p, lid, brow, s }; });
  bx(-3.6, 3.6, 2.3, 4.6, GD, GD + 0.12, R.mouth); for (let i = 0; i < 9; i++) { const c = mesh(new THREE.ConeGeometry(0.26, 0.9 + (i % 3) * 0.35, 6), I.ice, -3.1 + i * 0.78, 4.15 - (i % 3) * 0.16, GD + 0.2, st); c.rotation.x = Math.PI; }
  GNT.tongue = dyn(mesh(new THREE.PlaneGeometry(2, 2.6, 1, 6).translate(0, -1.3, 0), R.carpet, 0, 2.9, GD + 0.25, g));
  // the roof: chimney, aerials, a washing line
  bx(-9.6, -7.6, GH, GH + 3.4, -2.6, -0.6, M.brick || R.slab); solid(-9.6, -7.6, GH, GH + 3.4, -2.6, -0.6); bx(-9.8, -7.4, GH + 3.4, GH + 3.7, -2.8, -0.4, R.slab); hat(g, -8.6, GH + 3.85, -1.6, 1.75, 0, -0.08, 0);
  for (const [x, z, h] of [[9, -3, 4], [-3, 3.6, 3.2], [-11.5, 3, 5]]) { cyl(0.05, 0.05, h, R.rail, x, GH + h / 2, z, st, 6); for (let i = 0; i < 4; i++) cyl(0.03, 0.03, 1.5 - i * 0.25, R.rail, x, GH + h - 0.2 - i * 0.35, z, st, 5).rotation.z = Math.PI / 2; }
  { cyl(0.03, 0.03, 8, R.rail, 2, GH + 2, -4, st, 5).rotation.z = Math.PI / 2; for (const x of [-2, 6]) cyl(0.06, 0.06, 2.1, R.rail, x, GH + 1.05, -4, st, 6); [0xd04040, 0xf0f0f0, 0x4070c0, 0xe8c040].forEach((c, i) => box(1.1, 1.2, 0.04, std({ color: c, roughness: 1 }), -0.6 + i * 1.6, GH + 1.4, -4, st)); }
  bakeStatic(st);
  // three boilers: on the left end of deck A, on deck B, in the middle of the roof
  GNT.boilers = [[-X + 0.75, GA, -1, Math.PI / 2], [X - 2.6, GB, -Z + 0.65, 0], [2, GH, 0.6, 0]].map(([x, y, z, a], i) => {
    const o = dyn(group(x, y, z, a, g)), tank = cyl(0.48, 0.48, 1.7, R.boiler, 0, 0.95, 0, o, 18); sph(0.48, R.boiler, 0, 1.8, 0, o).scale.y = 0.5; cyl(0.12, 0.12, 1.4, R.pipe, 0.3, 2.3, -0.1, o, 8); cyl(0.52, 0.52, 0.12, R.pipe, 0, 0.5, 0, o, 18);
    const w = dyn(group(0, 1.15, 0.56, 0, o)); mesh(new THREE.TorusGeometry(0.34, 0.055, 8, 22), R.wheel, 0, 0, 0, w); for (let k = 0; k < 3; k++) box(0.6, 0.05, 0.05, R.wheel, 0, 0, 0, w).rotation.z = k * 1.047; solid(x - 0.5, x + 0.5, y, y + 2, z - 0.5, z + 0.5);
    return { o, it: { label: () => t(GNT.off[i] ? 'giant.valve_done' : 'giant.valve'), act: () => giantValve(i) }, w, tank, x, y, z, a, spin: 0 }; });
  // the captain's lever appears once it is a friend
  { const o = GNT.lever = dyn(group(9, GH, 2, 0, g)); box(1, 1, 0.6, I.wood, 0, 0.5, 0, o); const l = group(0, 1, 0, 0, o); cyl(0.05, 0.05, 0.9, I.iron, 0, 0.4, 0, l, 8); sph(0.13, R.boiler, 0, 0.9, 0, l); l.rotation.x = 0.4;  }
  // legs in felt boots: hip and foot are given, the knee is solved
  const seg = new THREE.CylinderGeometry(0.75, 0.75, 1, 12), bone = () => { const m = new THREE.Mesh(seg, R.slab); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  for (let i = 0; i < 4; i++) {
    const sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1, foot = new THREE.Group(); const boot = mesh(new THREE.CylinderGeometry(1.35, 1.5, 2.6, 18), R.felt, 0, 1.6, 0, foot); const toe = sph(1.5, R.felt, 0, 0.8, 1, foot); toe.scale.set(1, 0.65, 1.35); const gal = sph(1.62, R.rubber, 0, 0.35, 1, foot); gal.scale.set(1, 0.42, 1.38); cyl(1.62, 1.62, 0.7, R.rubber, 0, 0.35, 0, foot, 18); box(0.4, 0.1, 2, M.snow, 0, 1.75, 1.2, foot); scene.add(foot);
    const knee = mesh(new THREE.SphereGeometry(1.15, 20, 14), R.knee, 0, 0, 0, scene); knee.userData.keep = true; for (const o of [foot, knee]) o.traverse(q => { q.frustumCulled = false; }); bendTree(foot);
    GNT.legs.push({ i, sx, sz, foot, knee, a: bone(), b: bone(), x: 0, y: 0, z: 0, k: new THREE.Vector3(), hp: 3, step: -1, from: null, to: null });
  }
  bendTree(g);
}
const giantHere = (x, z, pad = 0) => Math.abs(x - GNT.x) < GL + GW + pad && z - GNT.z > -GD - GW - pad && z - GNT.z < GD + GW + 3.4 + pad;
function giantDo(st, T = 1) { GNT.st = st; GNT.t = 0; GNT.T = T; GNT.y0 = GNT.y; }
function giantTip(k, sec = 3, n = 4) { if ((GNT.hint[k] || 0) >= n) return; GNT.hint[k] = (GNT.hint[k] || 0) + 1; toast(t(`giant.${k}`), sec); }
const giantAwake = () => GNT.g && !['sleep', 'friend'].includes(GNT.st);
function giantReset(home) {
  GNT.home = home; GNT.x = home.x; GNT.z = home.z; GNT.vx = GNT.vz = 0; GNT.ride = false; GNT.off = [false, false, false]; GNT.me = 5; GNT.rest = 0; GNT.hint = {}; giantClear();
  const friend = GNT.wins > 0 && home.x === GNT_AT[0] * BLOCK + 53 && home.z === GNT_AT[1] * BLOCK + 53; if (friend) GNT.off = [true, true, true];
  giantDo(friend ? 'friend' : 'sleep'); GNT.y = GNT.y0 = friend ? 1 : 0; for (const L of GNT.legs) giantFoot(L); refreshCols(); giantHud(); giantMove(0, 0, 0);
}
function giantClear() { for (const o of [...GNT.marks, ...GNT.junk]) { scene.remove(o.m); if (o.w) scene.remove(o.w); } GNT.marks.length = GNT.junk.length = 0; }
function giantFoot(L) { L.x = GNT.x + L.sx * 11.5; L.z = GNT.z + L.sz * 7.6 + 0.5; L.y = giantTop(L.x, L.z); L.step = -1; L.hp = 3; }
// the highest thing under a point that is not the giant itself: roofs count, so the boots walk over houses
function giantTop(x, z) { let h = 0; for (const s of worldSurfs) if (!s.giant) { const v = surfH(s, x, z); if (v !== null && v > h) h = v; } return h; }
function giantMove(dx, dy, dz) {
  GNT.x += dx; GNT.y += dy; GNT.z += dz; const { x, y, z } = GNT;
  for (const c of GNT.cols) { const b = c.b; c.x0 = b[0] + x; c.x1 = b[1] + x; c.y0 = b[2] + y; c.y1 = b[3] + y; c.z0 = b[4] + z; c.z1 = b[5] + z; }
  for (const s of GNT.surfs) { const b = s.b0 || (s.b0 = s.b); s.x0 = b[0] + x; s.x1 = b[1] + x; s.z0 = b[2] + z; s.z1 = b[3] + z; s.ya = b[4] + y; s.yb = b[5] + y; s.a = s.ax === 'x' ? s.x0 : s.z0; s.b = s.ax === 'x' ? s.x1 : s.z1; }
}
// is the player on it: the height of the deck under the feet, or null
function giantFeet() {
  if (DRIVE.car || MAD.mode || LOC.inSec || !giantHere(PL.x, PL.z)) return null;
  let best = null; for (const s of GNT.surfs) { const h = surfH(s, PL.x, PL.z); if (h !== null && h <= PL.y + 0.45 && (best === null || h > best)) best = h; }
  return best;
}
function giantCarry(dx, dy, dz, h) {
  if (h === null) return;
  const on = PL.ground && PL.y - h < 0.4; if (!on && PL.y - h > 3) return;
  PL.x += dx; PL.z += dz; camera.position.x += dx; camera.position.z += dz;
  if (on || PL.y - h < 1.4) { PL.y += dy; PL.eye += dy; camera.position.y += dy; }   // in a jump too, or a rising deck slips past the feet
}
// ---------- hits, hearts, valves ----------
function giantHit(x, y, z, r, dmg) {
  if (!GNT.g || GNT.st !== 'walk') return 0;
  for (const L of GNT.legs) { if (L.hp <= 0 || L.k.distanceTo(_ga.set(x, y, z)) > r + 1.5) continue; if (evHit('giant', x, y, z, r, dmg)) return 1;
    L.hp -= dmg; burst(x, y, z, 16, 'spark', 1.2); tone(300, 0.15, 0.12, 'square');
    if (L.hp <= 0) { burst(L.k.x, L.k.y, L.k.z, 60, 'spark', 2); for (let i = 0; i < 20; i++) emit(PART.soft, L.k.x, L.k.y, L.k.z, R_(5), 2 + R_(3), R_(5), 1.6, 0.6, 0.9, 0.92, 0.95, -0.5, 1, 1.2); const n = GNT.legs.filter(q => q.hp <= 0).length; if (n < 2) toast(t('giant.knee'), 2); else { toast(t('giant.kneel'), 4); giantRoar(0.7); giantDo('kneel', 15); } }
    return 1; }
  return 0;
}
const giantNearPoint = (x, y, z, r) => !!GNT.g && GNT.st === 'walk' && GNT.legs.some(L => L.hp > 0 && L.k.distanceTo(_ga.set(x, y, z)) < r + 1.4);
function giantHurt(x, z, power = 6) {
  if (GNT.safeT > 0 || !giantAwake()) return;
  GNT.safeT = 1.8; GNT.me--; knock(x, z, power); giantHud(); if (GNT.me > 0) { toast(t('giant.hurt', { n: GNT.me }), 2); return; }
  toast(t('giant.lost'), 6); if (evGuest('giant') || evYield('giant')) { GNT.me = 5; GNT.safeT = 8; giantHud(); return; } GNT.rest = 10; giantDo('sit', 3); giantHud();
}
function giantValve(i) {
  if (GNT.off[i] || !giantAwake()) return;
  evAct('valve', 0, i); GNT.off[i] = true; const P = GNT.boilers[i]; P.spin = 1.4; const n = GNT.off.filter(Boolean).length, x = GNT.x + P.x, y = GNT.y + P.y + 2, z = GNT.z + P.z;
  for (let k = 0; k < 40; k++) emit(PART.soft, x, y, z, R_(2), 3 + Math.random() * 4, R_(2), 2, 0.5, 0.92, 0.94, 0.97, -0.6, 1, 1.4); noiseBurst(1.6, 2600, 0.8, 0.35, 'bandpass', 500); for (let k = 0; k < 4; k++) tone(500 - k * 60, 0.12, 0.08, 'square', k * 0.13);
  if (n < 3) { toast(t('giant.valve_off', { n }), 3.5); giantRoar(0.6); GNT.shakeT = 3.2; giantHud(); return; }
  GNT.wins++; try { localStorage.setItem('brezh.giant.v1', GNT.wins); } catch (e) { /* private mode */ }
  toast(t('giant.win'), 7); giantDo('sit', 4); giantClear(); GNT.party = 6; giantHud(); for (const [k, f] of [523, 659, 784, 1047, 1319].entries()) tone(f, 0.6, 0.11, 'triangle', 0.5 + k * 0.16);
}
function giantRoar(v) { noiseBurst(1.5, 130, 1.2, 0.7 * v, 'lowpass', 55); tone(58, 1.4, 0.3 * v, 'sawtooth'); tone(87, 1.2, 0.15 * v, 'sawtooth', 0.1); PHYS.shake = Math.max(PHYS.shake, 0.6 * v); }
function giantHud() {
  if (!GNT.el) { GNT.el = document.createElement('div'); GNT.el.id = 'boss6'; GNT.el.className = 'bossbar'; GNT.el.innerHTML = '<div class="bn"></div><div class="bb"><i></i></div><div class="bh"></div>'; document.body.appendChild(GNT.el); }
  const on = giantAwake() && GNT.st !== 'sit' && !MAD.mode; GNT.el.style.display = on ? 'block' : 'none'; if (!on) return;
  GNT.el.children[0].textContent = t('giant.name'); GNT.el.children[1].firstChild.style.width = (100 - GNT.off.filter(Boolean).length * 33.4).toFixed(1) + '%'; GNT.el.children[2].textContent = '♥'.repeat(Math.max(0, GNT.me));
}
function giantRide(on) {
  if (on === GNT.ride || on && GNT.st !== 'friend') return;
  if (on) evClaim('giant'); GNT.ride = on; WPN.held = false; WPN.charge = 0; if (on) { GNT.yaw0 = PL.yaw; PL.pitch = -0.25; toast(t(isTouch ? 'giant.ride_touch' : 'giant.ride'), 6); giantRoar(0.4); } else { GNT.vx = GNT.vz = 0; tp(GNT.x + 9, GNT.y + GH, GNT.z + 0.6, PL.yaw, 0); }
}
// a stamp with both front boots: shakes everything around
function giantStamp() {
  if (GNT.stampT > 0) return; GNT.stampT = 1.6; giantRoar(0.5);
  for (const L of GNT.legs) if (L.sz > 0) { L.step = 0; L.from = [L.x, L.y, L.z]; L.to = [L.x, L.z]; L.big = true; }
}
const _ga = new THREE.Vector3(), _gb = new THREE.Vector3(), _gc = new THREE.Vector3(), _gup = new THREE.Vector3(0, 1, 0);
function giantLand(L, me) {
  const big = L.big; L.big = false; const d = Math.hypot(me.x - L.x, me.z - L.z), near = clamp(1 - d / 90, 0, 1); PHYS.shake = Math.max(PHYS.shake, GNT.ride ? big ? 0.5 : 0.12 : 0.75 * near);
  noiseBurst(0.5, 90, 0.9, (GNT.ride ? 0.25 : 0.6) * Math.max(0.1, near), 'lowpass', 40); for (let i = 0; i < (big ? 40 : 14); i++) { const a = Math.random() * 6.28, s = 4 + Math.random() * 5; emit(PART.soft, L.x + Math.cos(a) * 2, L.y + 0.3, L.z + Math.sin(a) * 2, Math.cos(a) * s, 0.8 + Math.random() * 2, Math.sin(a) * s, 0.7, 0.4, 0.88, 0.92, 1, 1.5, 1.6, 0.9); }
  // cars under and beside a boot jump away
  const R0 = big ? 13 : 4.5; for (const C of CARS.values()) { const p = C.b.position, l = Math.hypot(p.x - L.x, p.z - L.z); if (l > R0 || Math.abs(p.y - L.y) > 5) continue; C.b.wakeUp(); C.b.velocity.x += (p.x - L.x) / (l || 1) * 7; C.b.velocity.z += (p.z - L.z) / (l || 1) * 7; C.b.velocity.y += 7; C.b.angularVelocity.x += R_(4); C.b.angularVelocity.z += R_(4); }
  if (GNT.ride) { if (big) weaponHit(L.x, L.y + 1, L.z, 12, 6); return; }
  if (GNT.st === 'walk' && d < 3.4 && me.y < L.y + 2.5) giantHurt(L.x, L.z, 7);
}
function giantLegs(dt, me, sp) {
  const low = GNT.y < 1.6, R = giantRes();
  for (const L of GNT.legs) {
    const tx = GNT.x + L.sx * 11.5 + GNT.vx * 0.42, tz = GNT.z + L.sz * 7.6 + 0.5 + GNT.vz * 0.42, pair = GNT.legs[3 - L.i], other = GNT.legs[(L.i ^ 1)];
    if (L.step < 0 && Math.hypot(tx - L.x, tz - L.z) > (sp > 6 ? 3 : 1.7) && other.step < 0 && GNT.legs[L.i ^ 2].step < 0) { L.step = 0; L.from = [L.x, L.y, L.z]; L.to = [tx + GNT.vx * 0.2, tz + GNT.vz * 0.2]; if (pair.step < 0 && Math.hypot(tx - L.x, tz - L.z) > 1.2) { pair.step = 0; pair.from = [pair.x, pair.y, pair.z]; pair.to = [GNT.x + pair.sx * 11.5 + GNT.vx * 0.62, GNT.z + pair.sz * 7.6 + 0.5 + GNT.vz * 0.62]; } }
    if (L.step >= 0) { L.step += dt / (L.big ? 0.8 : sp > 6 ? 0.32 : 0.6); const u = Math.min(1, L.step), e = u * u * (3 - 2 * u), y1 = giantTop(L.to[0], L.to[1]); L.x = L.from[0] + (L.to[0] - L.from[0]) * e; L.z = L.from[2] + (L.to[1] - L.from[2]) * e; L.y = Math.max(L.from[1] + (y1 - L.from[1]) * e, 0) + Math.sin(u * Math.PI) * (L.big ? 6 : 2.6 + Math.abs(y1 - L.from[1]) * 0.35); if (u >= 1) { L.y = y1; L.step = -1; giantLand(L, me); } }
    L.foot.position.set(L.x, L.y, L.z); L.foot.rotation.x = L.step >= 0 ? Math.sin(L.step * Math.PI) * 0.35 : 0;
    // hip, knee, ankle: two bones of equal length, the knee points outwards
    const show = GNT.y > 0.35; L.foot.visible = L.a.visible = L.b.visible = L.knee.visible = show && !!GNT.g.visible; if (!show) continue;
    _ga.set(GNT.x + L.sx * 9.5, GNT.y - 0.3, GNT.z + L.sz * 4.2); _gb.set(L.x, L.y + 2.6, L.z); const d = _ga.distanceTo(_gb), l = Math.max(low ? 4.2 : 5.4, d * 0.54); _gc.copy(_ga).add(_gb).multiplyScalar(0.5); const out = Math.sqrt(Math.max(0, l * l - d * d / 4)); _gc.x += L.sx * out * 0.75; _gc.z += L.sz * out * 0.66; _gc.y += low ? 1.2 : 0.4; L.k.copy(_gc);
    for (const [m, p, q] of [[L.a, _ga, _gc], [L.b, _gc, _gb]]) { _gd.copy(q).sub(p); const n = _gd.length() || 1; m.position.copy(p).addScaledVector(_gd, 0.5); m.scale.set(1, n, 1); m.quaternion.setFromUnitVectors(_gup, _gd.divideScalar(n)); }
    L.knee.position.copy(_gc); L.knee.material = L.hp > 0 && GNT.st !== 'friend' ? R.knee : R.kneeOff; L.knee.scale.setScalar(L.hp > 0 && GNT.st === 'walk' ? 1.1 + 0.1 * Math.sin(TT * 7 + L.i) : 0.85);
  }
}
const _gd = new THREE.Vector3();
// old furniture flies out of the windows; a red circle shows where it lands
function giantThrow(me) {
  const R = giantRes(), k = Math.random() * 3 | 0, m = new THREE.Group();
  if (k === 0) { box(1.8, 0.5, 0.8, R.boiler, 0, 0, 0, m); box(1.8, 0.7, 0.2, R.boiler, 0, 0.5, -0.35, m); } else if (k === 1) { box(0.8, 1.7, 0.8, M.snow, 0, 0, 0, m); box(0.05, 0.6, 0.1, R.rubber, 0.3, 0.3, 0.42, m); } else { box(1, 0.8, 0.7, castleRes().wood, 0, 0, 0, m); box(0.75, 0.55, 0.05, R.white, -0.05, 0, 0.36, m); }
  bendTree(m); const p = new THREE.Vector3(GNT.x + pick2([-9, -2, 4, 10]), GNT.y + 6, GNT.z + (me.z > GNT.z ? GD + 0.6 : -GD - 0.6)), T = 1.5, v = DRIVE.car ? DRIVE.car.b.velocity : { x: PL.vx, z: PL.vz }, x = me.x + v.x * 0.7 + R_(2.5), z = me.z + v.z * 0.7 + R_(2.5), w = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.7, 28).rotateX(-Math.PI / 2), R.mark); w.position.set(x, 0.1, z); scene.add(m, w);
  GNT.junk.push({ m, w, p, v: new THREE.Vector3((x - p.x) / T, (0.6 - p.y + 4.9 * T * T) / T, (z - p.z) / T), t: 0, T, x, z }); noiseBurst(0.3, 2600, 1, 0.2, 'bandpass', 700);
}
function giantJunk(dt, me) {
  for (let i = GNT.junk.length - 1; i >= 0; i--) { const J = GNT.junk[i]; J.t += dt; J.v.y -= 9.8 * dt; J.p.addScaledVector(J.v, dt); J.m.position.copy(J.p); J.m.rotation.set(J.t * 4, J.t * 3, 0); J.w.scale.setScalar(1.5 - 0.5 * Math.min(1, J.t / J.T)); if (J.t < J.T) continue;
    burst(J.x, 0.5, J.z, 40, 'dust', 2); burst(J.x, 0.6, J.z, 20, 'glass', 1.4); noiseBurst(0.4, 700, 0.8, 0.35, 'lowpass', 120); if (Math.hypot(me.x - J.x, me.z - J.z) < 2 && me.y < 2) giantHurt(J.x + R_(0.2), J.z + R_(0.2), 5); scene.remove(J.m); scene.remove(J.w); GNT.junk.splice(i, 1); }
}
const dGiant = (p) => GNT.home ? Math.hypot(p.x - GNT.x, p.z - GNT.z) : 1e9;
function giantTick(dt) {
  GNT.tm -= dt; const me = DRIVE.car ? DRIVE.car.b.position : PL;
  if (GNT.tm <= 0) {
    GNT.tm = 1; const N = MAD.mode ? null : giantNear(me.x, me.z, 5);
    if (N) { if (!GNT.g) { giantBuild(); GNT.near = null; } const dG = GNT.home ? Math.hypot(me.x - GNT.x, me.z - GNT.z) : 1e9; if (!GNT.home || dG > 170 && !evFollow('giant') && (GNT.home.x !== N.x || GNT.home.z !== N.z || GNT.st !== 'sleep' && GNT.st !== 'friend' || Math.hypot(GNT.x - N.x, GNT.z - N.z) > 1)) giantReset(N); }
    const vis0 = GNT.vis; GNT.vis = !!N || GNT.ride || evFollow('giant') && dGiant(me) < 330; if (vis0 !== GNT.vis) refreshCols(); if (GNT.g && !GNT.vis) giantClear();
    if (GNT.g) { const s = GNT.vis && Math.hypot(me.x - GNT.x, me.z - GNT.z) < 150; if (GNT.sh !== s) { GNT.sh = s; GNT.g.traverse(o => { if (o.isMesh) o.castShadow = s; }); } }
  }
  if (!GNT.g) return;
  if (MAD.mode && GNT.ride) giantRide(false);
  const vis = GNT.g.visible = !!GNT.vis && !MAD.mode; if (!vis) { for (const L of GNT.legs) L.foot.visible = L.a.visible = L.b.visible = L.knee.visible = false; giantHud(); return; }
  const R = giantRes(), dist = Math.hypot(me.x - GNT.x, me.z - GNT.z), h0 = giantFeet(), aboard = h0 !== null && PL.y - h0 < 3; GNT.t += dt; GNT.safeT = (GNT.safeT || 0) - dt; GNT.rest -= dt; GNT.stampT = (GNT.stampT || 0) - dt; const u = Math.min(1, GNT.t / GNT.T), ez = u * u * (3 - 2 * u), was = GNT.st;
  let ty = GNT.y, wx = 0, wz = 0, wob = 0, shut = 0;
  switch (GNT.st) {
    case 'sleep': ty = 0; shut = 1; if (Math.random() < dt * 0.8) emit(PART.soft, GNT.x - 8.6, GH + 3.8, GNT.z - 1.6, 0.4, 1.5, 0, 4, 0.8, 0.5, 0.5, 0.55, -0.2, 0.3, 0.8);
      if (GNT.rest <= 0 && dist < 36 && !(SQ.q || DRG.d || BOSS.on || BIG.b || pirFight() || pirBusy())) { GNT.me = 5; GNT.off = [false, false, false]; for (const L of GNT.legs) L.hp = 3; giantDo('wake', 2.6); toast(t('giant.wake'), 4); if (!QST.done.has('giant') && QST.id !== 'giant' && !QST.st && !(QST.p > 0)) questOffer('giant'); giantRoar(1); } break;
    case 'wake': wob = 0.25 * u; shut = 1 - u; PHYS.shake = Math.max(PHYS.shake, 0.35); if (u >= 1) { for (const L of GNT.legs) { giantFoot(L); L.hp = 3; } giantDo('rise', 3); noiseBurst(3, 120, 0.8, 0.6, 'lowpass', 45); } break;
    case 'rise': ty = GNT.y0 + (9 - GNT.y0) * ez; for (let i = 0; i < 5; i++) emit(PART.soft, GNT.x + R_(14), 0.4, GNT.z + R_(7), R_(3), 1 + Math.random() * 2, R_(3), 1.4, 0.8, 0.85, 0.88, 0.95, 1, 1, 1); if (u >= 1) { giantDo('walk'); GNT.shotT = 3; GNT.shakeT = 5; if (!aboard) giantTip('fight', 4.5, 3); } break;
    case 'walk': {
      for (const Q of PHYS.props.values()) if (Q.spec.thrown && !Q.dead) { const p = Q.b.position; if (giantNearPoint(p.x, p.y, p.z, 0.25)) { Q.dead = true; giantHit(p.x, p.y, p.z, 0.3, Q.spec.dmg || 1); if (GNT.st !== 'walk') break; } }
      if (GNT.st !== 'walk') break;
      ty = 9 + Math.sin(GNT.t * 3) * 0.12; const H = GNT.home;
      // on foot below: it comes for you; with you aboard it wanders about its lot
      if (aboard) { if (!GNT.way || Math.hypot(GNT.way[0] - GNT.x, GNT.way[1] - GNT.z) < 2) GNT.way = [H.x + R_(20), H.z + R_(22)]; } else GNT.way = [clamp(me.x, H.x - 24, H.x + 24), clamp(me.z, H.z - 26, H.z + 26)];
      const dx = GNT.way[0] - GNT.x, dz = GNT.way[1] - GNT.z, d = Math.hypot(dx, dz); if (d > 1.5) { wx = dx / d * 2.6; wz = dz / d * 2.6; }
      if (aboard) { giantTip('climb', 4.5, 2); GNT.shakeT -= dt; if (GNT.shakeT <= 0) { giantDo('warn', 1.7); toast(t('giant.freeze'), 2.6); tone(880, 0.15, 0.12, 'square'); tone(880, 0.15, 0.12, 'square', 0.25); } }
      else { GNT.shotT -= dt; if (GNT.shotT <= 0 && dist < 60) { giantThrow(me); GNT.shots = (GNT.shots || 0) + 1; GNT.shotT = GNT.shots % 3 ? 0.55 : 4.2; } }
      break; }
    // it shakes itself like a wet dog: whoever moves flies off
    case 'warn': wob = 0.12 * u; if (u >= 1) giantDo('shake', 1.5); break;
    case 'shake': wob = 0.75; PHYS.shake = Math.max(PHYS.shake, 0.4); if (Math.random() < 0.7) emit(PART.soft, GNT.x + R_(14), GNT.y + 6 + R_(5), GNT.z + R_(7), R_(6), R_(3), R_(6), 1, 0.5, 0.9, 0.94, 1, 4, 1, 0.4);
      if (aboard && GNT.t > 0.15 && (Math.hypot(PL.vx, PL.vz) > 0.8 || !PL.ground)) { giantToss(); break; }
      if (u >= 1) { giantDo('walk'); GNT.shakeT = 6.5; if (aboard) giantTip('held', 1.6, 3); } break;
    case 'kneel': ty = GNT.y0 + (1.05 - GNT.y0) * Math.min(1, GNT.t / 1.6) ** 2; if (GNT.t > 1.6 && !GNT.did) { GNT.did = true; PHYS.shake = 1; noiseBurst(0.9, 100, 0.8, 0.7, 'lowpass', 40); for (let i = 0; i < 40; i++) emit(PART.soft, GNT.x + R_(15), 0.4, GNT.z + R_(8), R_(6), 1 + Math.random() * 2, R_(6), 1, 0.7, 0.88, 0.92, 1, 1.5, 1.4, 1); }
      if (GNT.t > 1.6) { shut = 0.5; GNT.inT = aboard ? (GNT.inT || 0) + dt : 0; if (u >= 1 || GNT.inT > 3) { GNT.did = false; GNT.inT = 0; for (const L of GNT.legs) L.hp = 3; giantDo('rise', 2.6); if (aboard) toast(t('giant.up'), 3.5); giantRoar(0.6); } } break;
    case 'sit': ty = GNT.y0 + (1 - GNT.y0) * ez; if (u >= 1) { if (GNT.off.every(Boolean)) { giantDo('friend'); } else { giantDo('sleep'); for (const L of GNT.legs) L.hp = 3; } } break;
    case 'friend': {
      const G0 = GNT.ride ? Math.max(...[[-12, -6], [0, -6], [12, -6], [-12, 6], [0, 6], [12, 6], [0, 0]].map(([a, b]) => giantTop(GNT.x + a + GNT.vx * 0.9, GNT.z + b + GNT.vz * 0.9))) : 0;
      const goal = GNT.ride ? G0 + 7.5 : GNT.out ? GNT.y : 1; ty = GNT.y + clamp(goal - GNT.y, -7 * dt, 11 * dt) + (GNT.ride ? 0 : 0); if (GNT.ride) GNT.out = giantTop(GNT.x, GNT.z) > 1 || Math.hypot(GNT.x - GNT.home.x, GNT.z - GNT.home.z) > 30;
      if (GNT.ride) { let f = 0, s = 0; if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1; if (keys.KeyA || keys.ArrowLeft) s -= 1; if (keys.KeyD || keys.ArrowRight) s += 1; f -= joy.y; s += joy.x; s *= mir(); const l = Math.max(1, Math.hypot(f, s)), v = keys.ShiftLeft || keys.ShiftRight ? 14 : 9, sy = Math.sin(PL.yaw), cy = Math.cos(PL.yaw); if (G0 + 5 < GNT.y + 1.5) { wx = (-sy * f + cy * s) / l * v; wz = (-cy * f - sy * s) / l * v; } } break; }
  }
  const k = 1 - Math.exp(-dt * (GNT.ride ? 3 : 1.6)); GNT.vx += (wx - GNT.vx) * k; GNT.vz += (wz - GNT.vz) * k; const mv = !['sleep', 'wake', 'kneel', 'sit'].includes(GNT.st); if (!mv) GNT.vx = GNT.vz = 0;
  const dx = GNT.vx * dt, dz = GNT.vz * dt, dy = ty - GNT.y; void was;
  giantMove(dx, dy, dz); giantCarry(dx, dy, dz, h0); giantLegs(dt, me, Math.hypot(GNT.vx, GNT.vz)); giantJunk(dt, me);
  // the body sways a little, only for the eye
  const awake = GNT.st !== 'sleep'; GNT.g.position.set(GNT.x + (wob ? Math.sin(TT * 34) * wob * 0.35 : 0), GNT.y, GNT.z); GNT.g.rotation.z = wob ? Math.sin(TT * 27) * wob * 0.03 : 0;
  GNT.shutV = (GNT.shutV === undefined ? 1 : GNT.shutV) + (shut - (GNT.shutV === undefined ? 1 : GNT.shutV)) * Math.min(1, dt * 3); const blink = awake && TT % 5.3 < 0.16 ? 1 : GNT.shutV, angry = giantAwake() && GNT.st !== 'sit';
  for (const E of GNT.eyes) { const a = Math.atan2(me.x - (GNT.x + E.s * 5), Math.abs(me.z - GNT.z - GD) + 3), b = Math.atan2(me.y + 1 - GNT.y - 7.6, dist + 1); E.p.position.x += (clamp(a * 0.9, -0.85, 0.85) - E.p.position.x) * Math.min(1, dt * 5); E.p.position.y += (clamp(b, -0.8, 0.8) - E.p.position.y) * Math.min(1, dt * 5); E.lid.scale.y = 1; E.lid.position.y = 2.05 * (1 - blink); E.lid.visible = blink > 0.05; E.brow.rotation.z = -E.s * (angry ? -0.32 : 0.1); E.brow.position.y = 2.25 - (angry ? 0.35 : 0) + (1 - blink) * 0.1; }
  R.white.color.setRGB(...(angry ? [2.2, 0.9 + 0.2 * Math.sin(TT * 5), 0.3] : [0.9, 1.9, 1.2])); R.wheel.emissiveIntensity = 1.2 + Math.sin(TT * 6);
  { const p = GNT.tongue.geometry.attributes.position; GNT.tongue.visible = awake; if (awake && dist < 90) { for (let i = 0; i < p.count; i++) p.setZ(i, (0.12 - p.getY(i) * 0.12) * (1 + 0.6 * Math.sin(TT * 3 + p.getY(i) * 2))); p.needsUpdate = true; } }
  // from two blocks away the face and the fittings are a few pixels: a layer the camera does not see, so nobody else's `visible` is touched
  if (!GNT.fine) { GNT.fine = []; GNT.g.traverse(o => { if (o.isMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < 2.3) GNT.fine.push(o); } }); }
  { const far = dist > 150 ? 1 : 0; if (GNT.farL !== far) { GNT.farL = far; for (const o of GNT.fine) o.layers.set(far); } }
  GNT.lever.visible = GNT.st === 'friend' && !GNT.ride;
  GNT.boilers.forEach((P, i) => { P.o.visible = dist < 130; P.tank.material = GNT.off[i] ? R.cold : R.boiler; if (P.spin > 0) { P.spin -= dt; P.w.rotation.z += dt * 9; } if (giantAwake() && !GNT.off[i] && dist < 70 && Math.random() < 0.5) emit(PART.soft, GNT.x + P.x + 0.3 * Math.cos(P.a), GNT.y + P.y + 3, GNT.z + P.z, R_(0.5), 2 + Math.random() * 1.5, R_(0.5), 1.4, 0.25, 0.95, 0.75, 0.6, -0.4, 0.7, 0.8); });
  if (awake && Math.random() < (GNT.ride ? 0.06 : 0.3)) emit(PART.soft, GNT.x - 8.6, GNT.y + GH + 3.8, GNT.z - 1.6, R_(0.4) - GNT.vx * 0.3, 2.2, R_(0.4), 3, 0.7, 0.3, 0.3, 0.33, -0.3, 0.4, 1);
  if (GNT.party > 0) { const a = Math.floor(GNT.party / 0.6); GNT.party -= dt; if (Math.floor(GNT.party / 0.6) !== a) fwBurst(GNT.x + R_(30), GNT.y + 40 + R_(8), GNT.z + R_(30), pick2(FW_KINDS)[0]); }
  if (giantAwake() && dist > 85 && GNT.st !== 'sit' && !evGuest('giant') && !evYield('giant')) { toast(t('giant.fled'), 3); giantReset(GNT.home); GNT.rest = 3; }
  if (GNT.ride) giantCam();
  if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 1e-4 && dist < 90 && POST.n % 2 === 0) SKY.dl.shadow.needsUpdate = true; giantHud();
}
function giantToss() {
  const a = Math.atan2(PL.z - GNT.z, PL.x - GNT.x); PL.vy = 7; PL.ground = false; PL.y += 0.5; WEIRD.drift = { x: Math.cos(a) * 9, z: Math.sin(a) * 13, t: 1.1 }; toast(t('giant.toss'), 3); noiseBurst(0.5, 700, 0.8, 0.4, 'bandpass', 200); GNT.shakeT = 6; giantDo('walk');
}
// seen from behind and above while you steer; the world is small from here
function giantCam() {
  PL.x = GNT.x + 9; PL.y = GNT.y + GH; PL.z = GNT.z + 2.8; PL.vy = PL.vx = PL.vz = 0; PL.ground = true; PL.eye = PL.y + EYE;
  const p = clamp(PL.pitch, -1.1, 0.35), r = 40, cx = GNT.x + Math.sin(PL.yaw) * Math.cos(p) * r, cz = GNT.z + Math.cos(PL.yaw) * Math.cos(p) * r, cy = GNT.y + 10 - Math.sin(p) * r, sh = PHYS.shake * 0.25;
  camera.position.set(cx + R_(sh), Math.max(cy, giantTop(cx, cz) + 1.5, 2) + R_(sh), cz + R_(sh)); camera.lookAt(GNT.x, GNT.y + 9, GNT.z);
}
// what the hand reaches: the valve or the lever in front of you, found by distance (a ray through the whole house is dear)
function giantItem() {
  if (!GNT.g || LOC.inSec || GNT.ride || giantFeet() === null) return null;
  const L = [...GNT.boilers.map(P => [P.it, P.x, P.y, P.z]), ...(GNT.st === 'friend' && !evTag('g') ? [[GNT_LEVER, 9, GH, 2]] : [])], fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw);
  for (const [o, x, y, z] of L) { const dx = GNT.x + x - PL.x, dz = GNT.z + z - PL.z, d = Math.hypot(dx, dz); if (d < 2.4 && Math.abs(GNT.y + y - PL.y) < 1.5 && (dx * fx + dz * fz) * mir() / d > 0.45) return o; }
  return null;
}
function giantGoal() {
  const N = giantNear(PL.x, PL.z); if (!GNT.g || !giantAwake()) return N && N.d < 34 ? null : N;
  if (GNT.st === 'sit') return null; if (giantFeet() === null) return GNT.st === 'kneel' ? { x: GNT.x, y: 0, z: GNT.z + GD + GW + 2 } : null;
  const i = GNT.off.indexOf(false); if (i < 0) return null; const P = GNT.boilers[i]; return { x: GNT.x + P.x, y: GNT.y + P.y, z: GNT.z + P.z };
}
