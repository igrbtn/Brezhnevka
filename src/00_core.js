// ===== core: renderer, helpers, collision spaces, interaction, audio =====
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { DynamicLighting } from 'three/addons/lighting/DynamicLighting.js';
import { RectAreaLightTexturesLib } from 'three/addons/lights/RectAreaLightTexturesLib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as CANNON from 'cannon-es';
window.__ok = true;
const L10N = /*__L10N__*/{};
function t(k, p) { let s = L10N[k] ?? k; if (p) for (const n in p) s = s.split('{' + n + '}').join(p[n]); return s; }

const VERSION = '__VERSION__';
const FLOORS = 9, FH = 2.8, F1 = 1.2, CEIL = 2.6;
const SEC_W = 19, SEC_D = 11, BLD_H = F1 + FH * FLOORS + 0.6;
const BLOCK = 100, ROAD = 12;
const R = 0.24, STEP = 0.45, EYE = 1.6, BODY = 1.75;
const floorY = (k) => F1 + (k - 1) * FH;

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rnd = mulberry(20251217);
const rr = (a, b) => a + (b - a) * rnd();
const pick = (a) => a[rnd() * a.length | 0];
function hash2(x, z) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; }
function withSeed(seed, fn) { const save = rnd; rnd = mulberry(seed); try { return fn(); } finally { rnd = save; } }
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- renderer ----------
const isTouch = matchMedia('(pointer: coarse)').matches;
if (isTouch) document.body.classList.add('touch');
// WebGPU where the browser has it, else the same renderer runs on WebGL2; ?gl asks for WebGL2 by hand
const renderer = new THREE.WebGPURenderer({ antialias: true, powerPreference: 'high-performance', forceWebGL: /[?&]gl\b/.test(location.search) });
// lamps live in arrays, so one more or one less does not rebuild every shader; those with shadows and the window light
// are still built in one by one and must never leave the scene (lightsKeep)
// the sun and the sky never leave, so as classes of their own they stay out of the arrays: a phone allows 12 buffers per shader
class SunLight extends THREE.DirectionalLight {}
class SkyLight extends THREE.HemisphereLight {}
SunLight.registerNode(THREE.DirectionalLightNode); SkyLight.registerNode(THREE.HemisphereLightNode);
renderer.lighting = new DynamicLighting({ maxPointLights: 24, maxSpotLights: 8 });
await renderer.init();
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);
THREE.RectAreaLightNode.setLTC(RectAreaLightTexturesLib.init());
const maxAniso = Math.min(8, renderer.getMaxAnisotropy());
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070a12);
scene.fog = new THREE.FogExp2(0x161a28, 0.011);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 420);
camera.rotation.order = 'YXZ';

// ---------- geometry helpers ----------
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; parent.add(m); return m;
}
const box = (w, h, d, mat, x, y, z, p, o) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p, o);
const rbox = (w, h, d, r, mat, x, y, z, p, o) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))), mat, x, y, z, p, o);
const cyl = (rt, rb, h, mat, x, y, z, p, seg = 16, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, p, o);
// a lamp the size of a fist needs no 250 triangles, and there are thousands of them
const sph = (r, mat, x, y, z, p, o) => mesh(r < 0.2 ? new THREE.SphereGeometry(r, 8, 6) : new THREE.SphereGeometry(r, 14, 10), mat, x, y, z, p, o);
// what is hidden stays as it was: three walks through every hidden park and flat each frame otherwise. Shown again, it is
// brought up to date by the same frame
{ const P = THREE.Object3D.prototype, was = P.updateMatrixWorld; P.updateMatrixWorld = function (force) { if (this.visible || force) was.call(this, force); }; }
const bnd = (x0, x1, y0, y1, z0, z1, mat, p, o) => box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, p, o);
function group(x = 0, y = 0, z = 0, ry = 0, parent = scene) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; }
// a profile written from the top down would give a shape turned inside out, so it is walked from the bottom up
const lathe = (pts, seg = 24) => { let v = 0; for (let i = 1; i < pts.length; i++) v += (pts[i][0] + pts[i - 1][0]) ** 2 * (pts[i][1] - pts[i - 1][1]); return new THREE.LatheGeometry((v < 0 ? [...pts].reverse() : pts).map(p => new THREE.Vector2(p[0], p[1])), seg); };
const dyn = (o) => { o.userData.dyn = true; return o; };

// box with UVs in absolute meters so patterns run continuously across pieces
function boxUVm(geo, cx, cy, cz) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + cx, y = p.getY(i) + cy, z = p.getZ(i) + cz;
    if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z, y); else if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x, z); else uv.setXY(i, x, y);
  }
  uv.needsUpdate = true; return geo;
}
function bndM(x0, x1, y0, y1, z0, z1, mat, p, o) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  return mesh(boxUVm(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), cx, cy, cz), mat, cx, cy, cz, p, o);
}

// rectangle minus rectangular holes -> list of rectangles (strip decomposition)
function rectMinus(u0, u1, v0, v1, holes) {
  const xs = [u0, u1];
  for (const h of holes) { if (h[0] > u0 && h[0] < u1) xs.push(h[0]); if (h[1] > u0 && h[1] < u1) xs.push(h[1]); }
  xs.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1]; if (b - a < 1e-4) continue;
    const mid = (a + b) / 2;
    const cut = holes.filter(h => h[0] < mid && h[1] > mid).map(h => [Math.max(v0, h[2]), Math.min(v1, h[3])]).sort((p, q) => p[0] - q[0]);
    let y = v0;
    for (const [c0, c1] of cut) { if (c0 > y + 1e-4) out.push([a, b, y, c0]); y = Math.max(y, c1); }
    if (v1 > y + 1e-4) out.push([a, b, y, v1]);
  }
  return out;
}
// quads for a wall plane: map(u,v)->[x,y,z], normal n, uv = (u + uOff, v)
function quadsGeo(rects, map, n, uOff = 0) {
  const pos = [], nor = [], uvs = [];
  const nv = new THREE.Vector3(...n);
  // big quads are cut into cells of up to 8 m so the far-away bend of the world (58_weird.js) stays smooth
  const cells = [];
  for (const [a0, b0, c0, d0] of rects) {
    const nu = Math.max(1, Math.ceil((b0 - a0) / 8)), nv = Math.max(1, Math.ceil((d0 - c0) / 8));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) cells.push([a0 + (b0 - a0) * i / nu, a0 + (b0 - a0) * (i + 1) / nu, c0 + (d0 - c0) * j / nv, c0 + (d0 - c0) * (j + 1) / nv]);
  }
  for (const [a, b, c, d] of cells) {
    const P = [map(a, c), map(b, c), map(b, d), map(a, d)], U = [[a, c], [b, c], [b, d], [a, d]];
    const e1 = new THREE.Vector3(...P[1]).sub(new THREE.Vector3(...P[0])), e2 = new THREE.Vector3(...P[2]).sub(new THREE.Vector3(...P[0]));
    const flip = e1.cross(e2).dot(nv) < 0;
    const tri = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    for (const i of tri) { pos.push(...P[i]); nor.push(...n); uvs.push(U[i][0] + uOff, U[i][1]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

// ---------- textures ----------
// instance slots: hand out the lowest free one, so an InstancedMesh draws only up to the highest slot in use (count = hi)
function slots(cap) { return { free: [...Array(cap).keys()].reverse(), hi: 0, used: new Uint8Array(cap) }; }
function slotGet(S) { if (!S.free.length) return -1; const i = S.free.pop(); S.used[i] = 1; if (i >= S.hi) S.hi = i + 1; return i; }
function slotPut(S, i) { S.used[i] = 0; S.free.push(i); S.free.sort((a, b) => b - a); while (S.hi > 0 && !S.used[S.hi - 1]) S.hi--; }
function canvasTex(w, h, draw, repeat, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}
function noise(g, w, h, amt) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}

// ---------- collision spaces ----------
// A Space is a group built at identity; colliders/surfaces are stored in its local frame
// and re-projected to world whenever the group is placed (sections and apartments move).
const spaces = [];
class Space {
  constructor(name) { this.name = name; this.group = new THREE.Group(); this.group.name = name; this.cols = []; this.surfs = []; this.wcols = []; this.wsurfs = []; this.on = false; this.group.visible = false; scene.add(this.group); spaces.push(this); }
}
let BUILD = null;
const _v3 = new THREE.Vector3();
function toB(obj, x, y, z) { obj.updateWorldMatrix(true, false); return _v3.set(x, y, z).applyMatrix4(obj.matrixWorld).clone(); }
function boxIn(obj, x0, x1, y0, y1, z0, z1) {
  obj.updateWorldMatrix(true, false);
  const a = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) {
    _v3.set(x, y, z).applyMatrix4(obj.matrixWorld);
    a[0] = Math.min(a[0], _v3.x); a[1] = Math.max(a[1], _v3.x); a[2] = Math.min(a[2], _v3.y); a[3] = Math.max(a[3], _v3.y); a[4] = Math.min(a[4], _v3.z); a[5] = Math.max(a[5], _v3.z);
  }
  return a;
}
function col(obj, x0, x1, y0, y1, z0, z1, ex) {
  const a = boxIn(obj, x0, x1, y0, y1, z0, z1);
  const c = Object.assign({ x0: a[0], x1: a[1], y0: a[2], y1: a[3], z0: a[4], z1: a[5] }, ex);
  BUILD.cols.push(c); return c;
}
function setAxis(s, A, B) {
  if (Math.abs(B.x - A.x) >= Math.abs(B.z - A.z)) { s.ax = 'x'; s.a = A.x; s.b = B.x; } else { s.ax = 'z'; s.a = A.z; s.b = B.z; }
  s.ya = A.y; s.yb = B.y; if (Math.abs(s.b - s.a) < 1e-6) s.b = s.a + 1;
}
// walkable surface; for ramps ya is at the min end of `axis` (object frame), yb at the max end
function surf(obj, x0, x1, z0, z1, ya, yb = ya, axis = 'z', ex) {
  const a = boxIn(obj, x0, x1, ya, ya, z0, z1);
  const s = Object.assign({ x0: a[0], x1: a[1], z0: a[4], z1: a[5] }, ex);
  const A = axis === 'z' ? toB(obj, (x0 + x1) / 2, ya, z0) : toB(obj, x0, ya, (z0 + z1) / 2);
  const B = axis === 'z' ? toB(obj, (x0 + x1) / 2, yb, z1) : toB(obj, x1, yb, (z0 + z1) / 2);
  setAxis(s, A, B); BUILD.surfs.push(s); return s;
}
function xfBox(m, c) {
  const a = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (const x of [c.x0, c.x1]) for (const y of [c.y0, c.y1]) for (const z of [c.z0, c.z1]) {
    _v3.set(x, y, z).applyMatrix4(m);
    a[0] = Math.min(a[0], _v3.x); a[1] = Math.max(a[1], _v3.x); a[2] = Math.min(a[2], _v3.y); a[3] = Math.max(a[3], _v3.y); a[4] = Math.min(a[4], _v3.z); a[5] = Math.max(a[5], _v3.z);
  }
  const o = Object.create(c); o.x0 = a[0]; o.x1 = a[1]; o.y0 = a[2]; o.y1 = a[3]; o.z0 = a[4]; o.z1 = a[5]; return o;
}
function xfSurf(m, s) {
  const b = xfBox(m, { x0: s.x0, x1: s.x1, y0: 0, y1: 0, z0: s.z0, z1: s.z1 });
  const o = Object.create(s); o.x0 = b.x0; o.x1 = b.x1; o.z0 = b.z0; o.z1 = b.z1;
  const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
  const A = s.ax === 'x' ? new THREE.Vector3(s.a, s.ya, cz) : new THREE.Vector3(cx, s.ya, s.a);
  const B = s.ax === 'x' ? new THREE.Vector3(s.b, s.yb, cz) : new THREE.Vector3(cx, s.yb, s.b);
  setAxis(o, A.applyMatrix4(m), B.applyMatrix4(m)); return o;
}
function placeSpace(sp, matrix) {
  sp.group.matrixAutoUpdate = false; sp.group.matrix.copy(matrix); sp.group.updateMatrixWorld(true);
  const m = sp.group.matrixWorld;
  sp.wcols = sp.cols.map(c => xfBox(m, c)); sp.wsurfs = sp.surfs.map(s => xfSurf(m, s));
}
let worldCols = [], worldSurfs = [];
const dynCols = [];   // colliders of moving physics objects (cars), refreshed every frame
function overlapCol(c, x, z, b0, b1) {
  if (x < c.x0 - R || x > c.x1 + R || z < c.z0 - R || z > c.z1 + R || c.ramp || c.obb || (c.on && !c.on()) || (c.cut && c.cut(x, z))) return false;
  const dy = c.dy ? c.dy() : 0;
  if (b1 <= c.y0 + dy || b0 >= c.y1 + dy) return false;
  const cx = x < c.x0 ? c.x0 : x > c.x1 ? c.x1 : x, cz = z < c.z0 ? c.z0 : z > c.z1 ? c.z1 : z;
  return (x - cx) * (x - cx) + (z - cz) * (z - cz) < R * R;
}
// a collider the player already overlaps is ignored, so closing a door on someone never traps them
// turned frames (the pirate ship): colliders and decks in the frame's own axes, the query is brought there; the player is
// round, so nothing else changes
const SPIN = [];
const spinX = (F, x, z) => (x - F.x) * F.c - (z - F.z) * F.s, spinZ = (F, x, z) => (x - F.x) * F.s + (z - F.z) * F.c;
const spinNear = (F, x, z) => F.on && Math.abs(x - F.x) < F.r && Math.abs(z - F.z) < F.r;
function blockedAt(x, z, y, ox, oz) {
  const b0 = y + 0.38, b1 = y + BODY;
  for (const sp of spaces) if (sp.on) for (const c of sp.wcols) if (overlapCol(c, x, z, b0, b1) && !overlapCol(c, ox, oz, b0, b1)) return true;
  for (const c of worldCols) if (overlapCol(c, x, z, b0, b1) && !overlapCol(c, ox, oz, b0, b1)) return true;
  for (const c of dynCols) if (overlapCol(c, x, z, b0, b1) && !overlapCol(c, ox, oz, b0, b1)) return true;
  for (const F of SPIN) if (spinNear(F, x, z)) { const a = spinX(F, x, z), b = spinZ(F, x, z), p = spinX(F, ox, oz), q = spinZ(F, ox, oz); for (const c of F.cols) if (overlapCol(c, a, b, b0 - F.y, b1 - F.y) && !overlapCol(c, p, q, b0 - F.y, b1 - F.y)) return true; }
  return false;
}
function surfH(s, x, z) {
  if (s.on && !s.on()) return null;
  if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1 || (s.cut && s.cut(x, z))) return null;
  let h;
  if (s.ya === s.yb) h = s.ya; else { let t = ((s.ax === 'x' ? x : z) - s.a) / (s.b - s.a); t = t < 0 ? 0 : t > 1 ? 1 : t; h = s.ya + (s.yb - s.ya) * t; }
  return h + (s.dy ? s.dy() : 0);
}
// is there a wall right here (blockedAt lets out whoever already stands in one)
const solidAt = (x, z, y) => blockedAt(x, z, y, 1e6, 1e6);
function groundAt(x, z, y) {
  let best = 0; const lim = y + STEP;
  for (const sp of spaces) if (sp.on) for (const s of sp.wsurfs) { const h = surfH(s, x, z); if (h !== null && h <= lim && h > best) best = h; }
  for (const s of worldSurfs) { const h = surfH(s, x, z); if (h !== null && h <= lim && h > best) best = h; }
  for (const F of SPIN) if (spinNear(F, x, z)) { const a = spinX(F, x, z), b = spinZ(F, x, z); for (const s of F.surfs) { const h = surfH(s, a, b); if (h !== null && h + F.y <= lim && h + F.y > best) best = h + F.y; } }
  return best;
}
// lowest walkable surface clearly above the feet: the underside of a flight or landing overhead
function ceilAt(x, z, y) {
  let best = Infinity; const lim = y + STEP;
  for (const sp of spaces) if (sp.on) for (const s of sp.wsurfs) { const h = surfH(s, x, z); if (h !== null && h > lim && h < best) best = h; }
  for (const s of worldSurfs) { const h = surfH(s, x, z); if (h !== null && h > lim && h < best) best = h; }
  for (const F of SPIN) if (spinNear(F, x, z)) { const a = spinX(F, x, z), b = spinZ(F, x, z); for (const s of F.surfs) { const h = surfH(s, a, b); if (h !== null && h + F.y > lim && h + F.y < best) best = h + F.y; } }
  return best;
}

// ---------- segment against everything solid ----------
// where a flying thing going from a to b first meets a wall, a roof, a tree, a car or a prop: { t, x, y, z, c, prop }.
// r is its radius; los: only walls count and the ones the ray starts in are skipped (is there a wall between two points)
const _hit = { t: 1, x: 0, y: 0, z: 0, c: null, prop: null, on: false };
let _seg = null;
function slab(o, d, lo, hi, w) {
  if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
  let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const k = a; a = b; b = k; }
  if (a > w[0]) w[0] = a; if (b < w[1]) w[1] = b;
  return w[0] <= w[1];
}
const _w = [0, 1];
function segBox(ax, ay, az, dx, dy, dz, x0, x1, y0, y1, z0, z1) {
  _w[0] = -1e9; _w[1] = 1e9;
  if (!slab(ax, dx, x0, x1, _w) || !slab(ay, dy, y0, y1, _w) || !slab(az, dz, z0, z1, _w)) return -1;
  if (_w[1] < 0 || _w[0] > 1) return -1;
  return _w[0] <= 0 ? 0 : _w[0];
}
const _segQ = new THREE.Quaternion(), _segO = new THREE.Vector3(), _segD = new THREE.Vector3();
function colObb(c) {
  if (c.obb) return c.obb;
  if (!c._o) {
    const r = c.ramp, q = new THREE.Quaternion();
    if (r.axis === 'z') q.setFromEuler(new THREE.Euler(r.dir > 0 ? -r.a : r.a, 0, 0)); else q.setFromEuler(new THREE.Euler(0, 0, r.dir > 0 ? r.a : -r.a));
    c._o = { p: [r.cx, r.cy, r.cz], q: [q.x, q.y, q.z, q.w], h: r.h };
  }
  return c._o;
}
function segCol(c) {
  const s = _seg, H = _hit;
  if (c.on && !c.on()) return;
  let t;
  if (c.ramp || c.obb) {
    const o = colObb(c), far = Math.max(o.h[0], o.h[1], o.h[2]) * 1.8 + s.r;
    if (o.p[0] < s.x0 - far || o.p[0] > s.x1 + far || o.p[2] < s.z0 - far || o.p[2] > s.z1 + far) return;
    _segQ.set(-o.q[0], -o.q[1], -o.q[2], o.q[3]);
    _segO.set(s.ax - o.p[0], s.ay - o.p[1], s.az - o.p[2]).applyQuaternion(_segQ); _segD.set(s.dx, s.dy, s.dz).applyQuaternion(_segQ);
    t = segBox(_segO.x, _segO.y, _segO.z, _segD.x, _segD.y, _segD.z, -o.h[0] - s.r, o.h[0] + s.r, -o.h[1] - s.r, o.h[1] + s.r, -o.h[2] - s.r, o.h[2] + s.r);
  } else {
    if (c.x0 > s.x1 || c.x1 < s.x0 || c.z0 > s.z1 || c.z1 < s.z0) return;
    const dy = c.dy ? c.dy() : 0;
    t = segBox(s.ax, s.ay, s.az, s.dx, s.dy, s.dz, c.x0 - s.r, c.x1 + s.r, c.y0 + dy - s.r, c.y1 + dy + s.r, c.z0 - s.r, c.z1 + s.r);
  }
  if (t < 0 || t >= H.t && H.on || (s.los && t === 0)) return;
  if (c.cut && c.cut(s.ax + s.dx * t, s.az + s.dz * t)) return;
  H.t = t; H.c = c; H.prop = null; H.on = true;
}
function segHit(ax, ay, az, bx, by, bz, r = 0, los = false) {
  const H = _hit, dx = bx - ax, dy = by - ay, dz = bz - az;
  H.t = 1; H.c = H.prop = null; H.on = false;
  _seg = { ax, ay, az, dx, dy, dz, r, los, x0: Math.min(ax, bx) - r, x1: Math.max(ax, bx) + r, z0: Math.min(az, bz) - r, z1: Math.max(az, bz) + r };
  for (const c of worldCols) segCol(c);
  for (const sp of spaces) if (sp.on) for (const c of sp.wcols) segCol(c);
  for (const F of SPIN) if (spinNear(F, ax, az) || spinNear(F, bx, bz)) {
    const w = _seg, a = spinX(F, ax, az), c0 = spinZ(F, ax, az), b = spinX(F, bx, bz), d = spinZ(F, bx, bz);
    _seg = { ax: a, ay: ay - F.y, az: c0, dx: b - a, dy, dz: d - c0, r, los, x0: Math.min(a, b) - r, x1: Math.max(a, b) + r, z0: Math.min(c0, d) - r, z1: Math.max(c0, d) + r };
    for (const c of F.cols) segCol(c); _seg = w;
  }
  if (!los) {
    const own = DRIVE.car && DRIVE.car.col;
    for (const c of dynCols) if (c !== own) segCol(c);
    const L2 = dx * dx + dy * dy + dz * dz || 1;
    for (const P of PHYS.props.values()) {
      if (P.spec.thrown || P.spec.type === 'pole') continue;
      const p = P.b.position, ex = p.x - ax, ey = p.y - ay, ez = p.z - az, R0 = P.b.boundingRadius * 0.8 + r;
      const t = clamp((ex * dx + ey * dy + ez * dz) / L2, 0, 1), gx = ex - dx * t, gy = ey - dy * t, gz = ez - dz * t;
      if (gx * gx + gy * gy + gz * gz < R0 * R0 && (!H.on || t < H.t)) { H.t = t; H.c = null; H.prop = P; H.on = true; }
    }
    // the street itself
    if (by < r && dy < 0) { const t = clamp((r - ay) / dy, 0, 1); if (!H.on || t < H.t) { H.t = t; H.c = H.prop = null; H.on = true; } }
  }
  if (!H.on) return null;
  H.x = ax + dx * H.t; H.y = ay + dy * H.t; H.z = az + dz * H.t;
  return H;
}
const wallBetween = (ax, ay, az, bx, by, bz) => { const h = segHit(ax, ay, az, bx, by, bz, 0, true); return !!h && h.t < 0.93; };

// ---------- movers and interaction ----------
const movers = [];
function mover(apply, speed = 2.2, node) {
  const m = { v: 0, target: 0, apply, speed };
  if (node) dyn(node);
  movers.push(m); apply(0); return m;
}
function updateMovers(dt) {
  for (const m of movers) if (m.v !== m.target) {
    const d = m.speed * dt;
    m.v = m.target > m.v ? Math.min(m.target, m.v + d) : Math.max(m.target, m.v - d);
    m.apply(ease(m.v));
  }
}
function tagIt(objs, it) { for (const o of [].concat(objs)) o.traverse(n => { if (n.isMesh) n.userData.it = it; }); return it; }
function openable(node, parts, apply, o = {}) {
  const m = mover(apply, o.speed || 2.2, node);
  const labels = o.labels || [t('core.otkryt'), t('core.zakryt')];
  m.it = tagIt(parts || node, {
    label: () => m.target ? labels[1] : labels[0],
    act: () => { m.target = m.target ? 0 : 1; sfx(m.target ? (o.sOpen || 'door') : (o.sClose || o.sOpen || 'door')); if (o.onToggle) o.onToggle(m.target); }
  });
  return m;
}
// hinged leaf: pivot at (x,y,z) in parent, `build(pivot)` adds the leaf, rotates `axis` by angle*v
function hinge(parent, x, y, z, build, angle, o = {}) {
  const p = group(x, y, z, 0, parent); build(p);
  const ax = o.axis || 'y';
  return openable(p, o.parts || p, (v) => { p.rotation[ax] = angle * v; }, o);
}
function slider(parent, x, y, z, build, dx, dy, dz, o = {}) {
  const p = group(x, y, z, 0, parent); build(p);
  return openable(p, o.parts || p, (v) => { p.position.set(x + dx * v, y + dy * v, z + dz * v); }, Object.assign({ sOpen: 'drawer', labels: [t('core.vydvinut'), t('core.zadvinut')] }, o));
}
const devices = [];
const onFrame = (fn) => devices.push(fn);

// ---------- room lights ----------
const rooms = {};
function roomLight(name) { return rooms[name] || (rooms[name] = { name, on: false, lv: 0, flick: 0, lights: [], emis: [], sprites: [], rockers: [], extra: [] }); }
function setRoom(name, on, sound = true) {
  const r = roomLight(name); const nv = on === undefined ? !r.on : on;
  if (nv && !r.on) r.flick = 0.22;
  r.on = nv; for (const k of r.rockers) k.rotation.x = nv ? -0.28 : 0.28;
  if (sound) sfx('click');
}
function updateRooms(dt) {
  for (const r of Object.values(rooms)) {
    r.lv += ((r.on ? 1 : 0) - r.lv) * (1 - Math.exp(-dt * (r.on ? 9 : 14)));
    let L = r.lv;
    if (r.flick > 0) { r.flick -= dt; L *= 0.55 + 0.45 * Math.random(); }
    for (const l of r.lights) l.l.intensity = l.max * L;
    for (const e of r.emis) e.m.emissiveIntensity = e.lo + (e.hi - e.lo) * L;
    for (const s of r.sprites) s.s.material.opacity = s.max * L;
    for (const f of r.extra) f(L);
  }
}

// ---------- audio (all synthesized) ----------
const AU = { ctx: null, noise: null, master: null, loops: {} };
function audio() {
  if (!AU.ctx) {
    try {
      const C = window.AudioContext || window.webkitAudioContext; AU.ctx = new C();
      AU.master = AU.ctx.createGain(); AU.master.gain.value = 0.7; AU.master.connect(AU.ctx.destination);
      const n = AU.ctx.sampleRate * 2, b = AU.ctx.createBuffer(1, n, AU.ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      AU.noise = b;
    } catch (e) { return null; }
  }
  if (AU.ctx.state === 'suspended') AU.ctx.resume();
  return AU.ctx;
}
function noiseBurst(dur, f, q, gain, type = 'bandpass', sweep) {
  const c = audio(); if (!c) return;
  const s = c.createBufferSource(); s.buffer = AU.noise;
  const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = c.createGain(); const t = c.currentTime;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  s.connect(fl).connect(g).connect(AU.master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(freq, dur, gain, type = 'sine', delay = 0) {
  const c = audio(); if (!c) return;
  const o = c.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = c.createGain(); const t = c.currentTime + delay;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(AU.master); o.start(t); o.stop(t + dur + 0.05);
}
const SFX = {
  click: () => noiseBurst(0.035, 2400, 1, 0.6),
  door: () => { noiseBurst(0.45, 500, 5, 0.1, 'bandpass', 260); noiseBurst(0.07, 160, 1, 0.25, 'lowpass'); },
  thud: () => noiseBurst(0.18, 130, 1, 0.5, 'lowpass'),
  drawer: () => noiseBurst(0.25, 900, 2, 0.14, 'bandpass', 450),
  latch: () => noiseBurst(0.06, 1600, 3, 0.35),
  bell: () => { tone(880, 0.45, 0.22, 'triangle'); tone(698, 0.7, 0.22, 'triangle', 0.32); },
  ding: () => { tone(1318, 1.2, 0.16); tone(1046, 1.4, 0.12, 'sine', 0.25); },
  flush: () => { noiseBurst(2.6, 700, 0.6, 0.35, 'lowpass', 220); noiseBurst(0.3, 300, 1, 0.3, 'lowpass'); },
  ignite: () => noiseBurst(0.15, 3200, 2, 0.28),
  slide: () => noiseBurst(0.9, 400, 2, 0.08, 'bandpass', 900),
  snowstep: () => noiseBurst(0.11, 1500 + Math.random() * 500, 0.8, 0.045, 'bandpass', 700),
  step: () => noiseBurst(0.06, 190, 1, 0.06, 'lowpass'),
  jump: () => noiseBurst(0.12, 300, 1, 0.12, 'lowpass')
};
function sfx(n) { try { if (SFX[n]) SFX[n](); } catch (e) { /* audio is optional */ } }
// looping sounds: noise through a filter or an oscillator
function loopSound(key, on, o = {}) {
  const c = audio(); if (!c) return;
  let L = AU.loops[key];
  if (on && !L) {
    const g = c.createGain(); g.gain.value = 0.0001; g.connect(AU.master);
    let src;
    if (o.osc) { src = c.createOscillator(); src.type = o.osc; src.frequency.value = o.f || 200; if (o.vib) { const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = o.vib; lg.gain.value = o.f * 0.02; lfo.connect(lg).connect(src.frequency); lfo.start(); } src.connect(g); }
    else { src = c.createBufferSource(); src.buffer = AU.noise; src.loop = true; const fl = c.createBiquadFilter(); fl.type = o.type || 'bandpass'; fl.frequency.value = o.f || 800; fl.Q.value = o.q || 0.7; src.connect(fl).connect(g); }
    src.start();
    g.gain.exponentialRampToValueAtTime(o.gain || 0.1, c.currentTime + 0.25);
    AU.loops[key] = L = { g, src };
  } else if (!on && L) {
    L.g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.3);
    L.src.stop(c.currentTime + 0.35); delete AU.loops[key];
  }
}
function loopGain(key, v) { const L = AU.loops[key]; if (L && AU.ctx) L.g.gain.setTargetAtTime(Math.max(0.0001, v), AU.ctx.currentTime, 0.2); }

// ---------- static batching ----------
// merges static meshes per material so a whole apartment costs a few dozen draw calls
function bakeStatic(root) { for (const _ of bakeParts(root)) void _; }
function* bakeParts(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), remove = [], all = []; root.traverse(o => { all.push(o); });
  const put = (o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.it || o.userData.keep || Array.isArray(o.material) || o.material.transparent) return;
    for (let p = o; p && p !== root; p = p.parent) if (p.userData.dyn) return;
    const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, geos: [] });
    buckets.get(key).geos.push(g); remove.push(o);
  };
  for (let i = 0; i < all.length; i++) { put(all[i]); if (i % 24 === 23) yield; }
  for (const o of remove) o.parent.remove(o);
  for (const b of buckets.values()) {
    const geo = mergeGeometries(b.geos, false); b.geos.forEach(g => g.dispose());
    if (!geo) continue;
    const m = new THREE.Mesh(geo, b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; m.matrixAutoUpdate = false; root.add(m); yield;
  }
}

// ---------- UI helpers ----------
const $ = (id) => document.getElementById(id);
let toastT = 0;
// shared events (57_netev.js); quiet: old progress is being replayed, no messages
const EV = { f: {}, out: [], rk: [], t: 0, n: 0, now: 0, nid: 0, monN: 0, force: false, remote: false, quiet: false, quietOut: false, from: 0 };
function toast(text, sec = 2.2) { if (EV.quiet) return; const t = $('toast'); t.textContent = text; t.style.opacity = 1; toastT = sec; }
