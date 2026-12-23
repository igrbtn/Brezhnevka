// ===== car bodies: a saloon, a hatchback and a small jeep, drawn from a side profile with real wheel arches =====
// one baked template per model (geometry shared by every car of it); lamps are one mesh each so their material can switch
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
const CARB = [
  { r: -2.02, f: 2.03, belt: 0.94, deck: 0.93, hood: 0.86, rb: -1.22, rt: -0.8, ft: 0.3, fb: 0.86, xm: -0.18, roof: 1.42, zt: 0.6, arch: 0.4, trim: 'chrome' },
  { r: -1.94, f: 2.0, belt: 0.93, deck: 0.9, hood: 0.76, rb: -1.8, rt: -1.22, ft: 0.24, fb: 1.0, xm: -0.32, roof: 1.38, zt: 0.59, arch: 0.4, trim: 'rubber' },
  { r: -1.86, f: 1.94, belt: 1.04, deck: 1.0, hood: 0.98, rb: -1.72, rt: -1.52, ft: 0.34, fb: 0.78, xm: -0.36, roof: 1.62, zt: 0.63, arch: 0.45, trim: 'rubber' }
];
// small rounded parts with one bevel segment: a parked car is drawn dozens of times
const rb1 = (w, h, d, r, mat, x, y, z, p, o) => mesh(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), mat, x, y, z, p, o);
const CAR_T = [], CAR_W = {}, CZ = 0.83, CTILT = 0.071;
const carSideZ = (y) => CZ * (1 - 0.06 * (y - 0.24) / 0.7);
// the home yard has the downloaded Zhiguli (55_zhiguli), each of the three in turn
const carModelOf = (id) => { if (String(id).startsWith('0,0:c')) return ZH0 + (+String(id).slice(5) || 0) % ZHIG.length; let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h >>> 3) % 3; };
function carShell(D, lite) {
  const s = new THREE.Shape(), a = D.arch, th = Math.asin((0.32 - 0.24) / a);
  s.moveTo(D.r + 0.1, 0.27); s.lineTo(D.r + 0.01, 0.36); s.lineTo(D.r, 0.62); s.lineTo(D.r + 0.03, D.deck - 0.07); s.quadraticCurveTo(D.r + 0.05, D.deck, D.r + 0.13, D.deck);
  s.lineTo(D.rb, D.belt); s.lineTo(D.fb, D.belt); s.quadraticCurveTo((D.fb + D.f) / 2, D.belt - 0.005, D.f - 0.22, D.hood); s.quadraticCurveTo(D.f - 0.04, D.hood - 0.03, D.f - 0.03, D.hood - 0.1);
  s.lineTo(D.f, 0.52); s.lineTo(D.f - 0.02, 0.33); s.lineTo(D.f - 0.12, 0.24);
  for (const x of [1.3, -1.3]) s.absarc(x, 0.32, a, -th, Math.PI + th, false);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 2 * CZ - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelOffset: -0.035, bevelSegments: lite ? 1 : 3, curveSegments: lite ? 4 : 9 }).translate(0, 0, -(CZ - 0.05));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = clamp((Math.abs(x) - 1.74) / 0.28, 0, 1); p.setZ(i, p.getZ(i) * carSideZ(p.getY(i)) / CZ * (1 - 0.07 * k * k)); }
  return toCreasedNormals(g, 0.7);
}
function carTemplate(k) {
  if (CAR_T[k]) return CAR_T[k];
  const D = CARB[k], paint = W_M.car[0], g = new THREE.Group(), B = M.rubber, C = M.chrome, T = M[D.trim], S = [-1, 1], nc = { cast: false };
  if (!CAR_W.plate) CAR_W.plate = std({ map: canvasTex(128, 64, (c, w, H) => { const h = H / 2; ['#141414', '#dfe7f3', '#6a1010', '#f0f0e0'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * 32, h, 32, h); }); c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 2; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = '#111'; c.font = 'bold 23px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t('cars.plate'), w / 2, h / 2 + 1); }), roughness: 0.5 });
  mesh(carShell(D), paint, 0, 0, 0, g);
  // dark wheel wells and belly behind the arches
  for (const x of [1.3, -1.3]) cyl(D.arch + 0.02, D.arch + 0.02, 1.16, M.dark, x, 0.32, 0, g, 18, nc).rotation.x = Math.PI / 2;
  box(3.5, 0.1, 1.3, M.dark, 0, 0.24, 0, g, nc);
  // glasshouse
  const zb = carSideZ(D.belt) - 0.05, yb = D.belt - 0.03, yt = D.roof - 0.02, zt = D.zt;
  const q = [[D.rb, yb, -zb], [D.fb, yb, -zb], [D.fb, yb, zb], [D.rb, yb, zb], [D.rt, yt, -zt], [D.ft, yt, -zt], [D.ft, yt, zt], [D.rt, yt, zt]], v = [];
  for (const [a, b, c, d] of [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]]) for (const i of [a, b, c, a, c, d]) v.push(...q[i]);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gg.computeVertexNormals(); mesh(gg, W_M.carGlass, 0, 0, 0, g);
  const beam = (a, b, w, d, m) => { const A = new THREE.Vector3(...a), E = new THREE.Vector3(...b), L = A.distanceTo(E), o = mesh(new THREE.BoxGeometry(w, L, d), m, 0, 0, 0, g, nc); o.position.copy(A).add(E).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), E.sub(A).normalize()); return o; };
  for (const s of S) {
    beam([D.fb, yb, s * zb], [D.ft, yt, s * zt], 0.07, 0.05, paint); beam([D.xm, yb, s * zb], [D.xm, yt, s * zt], 0.08, 0.035, paint);
    beam([D.rb + (k ? 0.07 : 0.03), yb, s * zb], [D.rt + (k ? 0.09 : 0.03), yt, s * zt], k ? 0.24 : 0.12, 0.045, paint);
    if (k === 0) beam([D.rb + 0.36, yb, s * zb], [D.rt + 0.17, yt, s * zt], 0.025, 0.03, B);
    beam([D.rt, yt, s * zt], [D.ft, yt, s * zt], 0.06, 0.05, paint);
    beam([D.rb + 0.05, D.belt + 0.005, s * (zb + 0.012)], [D.fb - 0.02, D.belt + 0.005, s * (zb + 0.012)], 0.025, 0.02, T);
  }
  rbox(D.ft - D.rt + 0.12, 0.07, 2 * zt + 0.07, 0.033, paint, (D.ft + D.rt) / 2, D.roof, 0, g);
  // doors, handles, moulding, sills, mirrors
  for (const s of S) {
    const line = (x, y0, y1, w) => { const y = (y0 + y1) / 2, o = box(w, y1 - y0, 0.006, M.dark, x, y, s * (carSideZ(y) + 0.001), g, nc); o.rotation.x = -s * CTILT; };
    line(0.8, 0.32, D.belt - 0.03, 0.013); line(D.xm, 0.32, D.belt - 0.03, 0.013); if (k === 0) line(-0.84, 0.7, D.belt - 0.03, 0.013);
    for (const x of k === 0 ? [D.xm + 0.14, -0.74] : [D.xm + 0.14]) box(0.15, 0.025, 0.03, T, x, D.belt - 0.13, s * (carSideZ(D.belt - 0.13) + 0.012), g, nc);
    const my = k === 2 ? 0.62 : 0.6, mo = box(1.74, k ? 0.05 : 0.022, 0.016, k ? B : C, 0, my, s * (carSideZ(my) + 0.004), g, nc); mo.rotation.x = -s * CTILT;
    box(1.7, 0.07, 0.04, B, 0, 0.27, s * (CZ - 0.02), g, nc);
    rb1(0.09, 0.11, 0.15, 0.03, k ? B : C, D.fb - 0.1, D.belt + 0.09, s * (zb + 0.12), g, nc); box(0.03, 0.03, 0.1, B, D.fb - 0.1, D.belt + 0.04, s * (zb + 0.04), g, nc);
  }
  // bumpers with their corners, grille, plates, wipers, exhaust
  for (const [x, e] of [[D.f, 1], [D.r, -1]]) {
    rb1(0.12, 0.13, 1.56, 0.04, T, x + e * 0.035, 0.42, 0, g); for (const s of S) rb1(0.34, 0.12, 0.07, 0.03, T, x - e * 0.12, 0.42, s * 0.79, g, nc);
    if (k === 0) for (const s of S) box(0.05, 0.2, 0.07, B, x + e * 0.09, 0.43, s * 0.42, g, nc);
    const pl = box(0.012, 0.11, 0.46, CAR_W.plate, x + e * (e > 0 ? 0.1 : 0.02), e > 0 ? 0.42 : 0.62, 0, g, nc), pu = pl.geometry.attributes.uv; for (let i = 0; i < pu.count; i++) pu.setY(i, 0.5 + pu.getY(i) * 0.5);
  }
  const gy = k === 1 ? 0.6 : k === 2 ? 0.74 : 0.66, gh = k === 1 ? 0.11 : k === 2 ? 0.24 : 0.2, gx = D.f - 0.012;
  box(0.03, gh, k === 1 ? 0.76 : 0.84, k === 0 ? C : B, gx, gy, 0, g, nc); box(0.034, gh - 0.035, k === 1 ? 0.72 : 0.8, M.dark, gx + 0.002, gy, 0, g, nc);
  for (let i = -5; i <= 5; i++) box(0.04, gh - 0.04, 0.012, k === 1 ? B : C, gx + 0.003, gy, i * 0.068, g, nc);
  const wa = Math.atan2(D.fb - D.ft, D.roof - D.belt);
  for (const s of S) { const w = box(0.012, 0.42, 0.016, B, D.fb - 0.1, D.belt + 0.09, s * 0.3 + 0.12, g, nc); w.rotation.set(1.15, 0, 0); w.rotation.order = 'ZXY'; w.rotation.z = wa; w.position.x = D.fb - Math.tan(wa) * 0.1 + 0.02; }
  cyl(0.03, 0.03, 0.3, C, D.r + 0.04, 0.26, -0.45, g, 8, nc).rotation.z = Math.PI / 2;
  if (k === 2) for (const s of S) box(D.ft - D.rt - 0.2, 0.03, 0.03, C, (D.ft + D.rt) / 2, D.roof + 0.07, s * 0.5, g, nc);
  // a cap of snow on the roof, what is left of it on the bonnet and the boot
  const sn = (w, d, x, y, z, a) => { const o = mesh(new THREE.SphereGeometry(0.5, 12, 4, 0, 6.2832, 0, 1.5708), M.snow, x, y, z, g, nc); o.scale.set(w, 0.1, d); o.rotation.z = a; };
  sn(D.ft - D.rt - 0.02, 2 * zt - 0.04, (D.ft + D.rt) / 2, D.roof + 0.025, 0, 0);
  sn(0.62, 1.05, (D.fb + D.f) / 2 - 0.12, (D.belt + D.hood) / 2 + 0.005, 0.05, -Math.atan2(D.belt - D.hood, D.f - D.fb - 0.22)); if (k === 0) sn(0.5, 1.15, D.r + 0.44, D.deck - 0.005, -0.03, 0);
  bakeStatic(g);
  const parts = g.children.map(o => { o.geometry.userData.shared = true; return { geo: o.geometry, mat: o.material, cast: o.castShadow }; });
  // lamps
  const disc = (r, x, y, z) => new THREE.SphereGeometry(r, 10, 6).scale(0.45, 1, 1).translate(x, y, z), slab = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const hd = [], tl = [];
  for (const s of S) {
    if (k === 0) hd.push(disc(0.09, D.f - 0.01, 0.67, s * 0.66), disc(0.085, D.f - 0.01, 0.67, s * 0.49)); else if (k === 1) hd.push(slab(0.05, 0.12, 0.3, D.f - 0.02, 0.61, s * 0.56)); else hd.push(disc(0.105, D.f - 0.005, 0.75, s * 0.58));
    tl.push(k === 1 ? slab(0.04, 0.13, 0.32, D.r + 0.005, 0.74, s * 0.56) : k === 0 ? slab(0.04, 0.15, 0.3, D.r + 0.005, 0.74, s * 0.57) : slab(0.04, 0.13, 0.22, D.r + 0.005, 0.8, s * 0.6));
  }
  const one = (a) => { const o = mergeGeometries(a.map(x => x.index ? x.toNonIndexed() : x)); o.userData.shared = true; return o; };
  return CAR_T[k] = { parts, head: one(hd), tail: one(tl) };
}
// a tyre with rounded shoulders, a pressed steel rim with holes and a hub cap; both faces, so left and right share it
function carWheel() {
  if (CAR_W.tyre) return CAR_W;
  const tyre = new THREE.LatheGeometry([[0.2, -0.085], [0.295, -0.09], [0.32, -0.06], [0.32, 0.06], [0.295, 0.09], [0.2, 0.085]].map(([r, y]) => new THREE.Vector2(r, y)), 18).rotateX(Math.PI / 2);
  const rim = [new THREE.CylinderGeometry(0.205, 0.205, 0.14, 16)], dark = [];
  for (const s of [-1, 1]) {
    rim.push(new THREE.TorusGeometry(0.198, 0.014, 4, 16).rotateX(Math.PI / 2).translate(0, s * 0.08, 0), new THREE.SphereGeometry(0.075, 8, 4).scale(1, 0.45, 1).translate(0, s * 0.07, 0));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; dark.push(new THREE.CircleGeometry(0.027, 6).rotateX(-s * Math.PI / 2).translate(Math.cos(a) * 0.135, s * 0.073, Math.sin(a) * 0.135)); }
  }
  const one = (a) => { const o = mergeGeometries(a.map(x => x.toNonIndexed())).rotateX(Math.PI / 2); o.userData.shared = true; return o; };
  tyre.userData.shared = true; CAR_W.tyre = tyre; CAR_W.rim = one(rim); CAR_W.dark = one(dark); return CAR_W;
}
function carShellInto(g, k, paint) { for (const P of carTemplate(k).parts) mesh(P.geo, P.mat === W_M.car[0] ? paint : P.mat, 0, 0, 0, g, { cast: P.cast }); }
// the same car for the sky, the tornado and the far end of a yard, a tenth of the triangles: body, and glass, wheels and lamps in two groups
function carLite(k = 0) {
  const T = carTemplate(k), D = CARB[k], ni = (g) => { g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
  const sw = (g, k) => { g = ni(g); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (k + 0.5) / 4, 0.25); return g; };
  const body = mergeGeometries([ni(carShell(D, true)), ni(new THREE.BoxGeometry(D.ft - D.rt + 0.1, 0.06, 2 * D.zt + 0.06).translate((D.ft + D.rt) / 2, D.roof, 0))]);
  const m = [sw(T.head, 3), sw(T.tail, 2), sw(new THREE.BoxGeometry(3.6, 0.12, 1.3).translate(0, 0.27, 0), 0), sw(new THREE.BoxGeometry(4.2, 0.12, 1.6).translate(0, 0.42, 0), 0)];
  for (const [x, z] of WHEELS) m.push(sw(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 10).rotateX(Math.PI / 2).translate(x, 0.32, z), 0));
  return { body, rest: mergeGeometries([ni(T.parts.find(P => P.mat === W_M.carGlass).geo), mergeGeometries(m)], true), mats: [W_M.carGlass, CAR_W.plate] };
}
