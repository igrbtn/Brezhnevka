// ===== reusable builders: rooms, doors, windows, lamps, furniture bits =====
function segMinus(u0, u1, cuts) {
  const out = []; let a = u0;
  for (const [c0, c1] of cuts.slice().sort((p, q) => p[0] - q[0])) { if (c0 > a + 1e-4) out.push([a, Math.min(c0, u1)]); a = Math.max(a, c1); }
  if (u1 > a + 1e-4) out.push([a, u1]);
  return out;
}
// Room: 4 inward wall planes with holes, floor, ceiling, wall colliders (door holes stay passable)
// hole: {w:'x0'|'x1'|'z0'|'z1', a0, a1, y0=0, y1}
function room(d) {
  const P = d.parent, H = d.h || CEIL;
  const holes = { x0: [], x1: [], z0: [], z1: [] };
  for (const h of d.holes || []) holes[h.w].push(h);
  const walls = [
    ['z0', d.x0, d.x1, (u, v) => [u, v, d.z0], [0, 0, 1]],
    ['z1', d.x0, d.x1, (u, v) => [u, v, d.z1], [0, 0, -1]],
    ['x0', d.z0, d.z1, (u, v) => [d.x0, v, u], [1, 0, 0]],
    ['x1', d.z0, d.z1, (u, v) => [d.x1, v, u], [-1, 0, 0]]
  ];
  const t = d.colT || 0.06;
  for (const [w, u0, u1, map, n] of walls) {
    if (d.skip && d.skip.includes(w)) continue;
    const hs = holes[w].map(h => [h.a0, h.a1, h.y0 || 0, h.y1]);
    mesh(quadsGeo(rectMinus(u0, u1, 0, H, hs), map, n), (d.wallMats && d.wallMats[w]) || d.wall, 0, 0, 0, P);
    const passes = holes[w].filter(h => (h.y0 || 0) < 0.3).map(h => [h.a0, h.a1]);
    for (const [a, b] of segMinus(u0, u1, passes)) {
      if (w === 'z0') col(P, a, b, 0, H, d.z0 - t, d.z0);
      else if (w === 'z1') col(P, a, b, 0, H, d.z1, d.z1 + t);
      else if (w === 'x0') col(P, d.x0 - t, d.x0, 0, H, a, b);
      else col(P, d.x1, d.x1 + t, 0, H, a, b);
    }
    for (const h of holes[w].filter(h => (h.y0 || 0) < 0.3)) {
      if (h.y1 < H - 0.05) {
        if (w === 'z0') col(P, h.a0, h.a1, h.y1, H, d.z0 - t, d.z0); else if (w === 'z1') col(P, h.a0, h.a1, h.y1, H, d.z1, d.z1 + t);
        else if (w === 'x0') col(P, d.x0 - t, d.x0, h.y1, H, h.a0, h.a1); else col(P, d.x1, d.x1 + t, h.y1, H, h.a0, h.a1);
      }
    }
  }
  if (d.floor) mesh(quadsGeo([[d.x0, d.x1, d.z0, d.z1]], (u, v) => [u, 0, v], [0, 1, 0]), d.floor, 0, 0, 0, P, { cast: false });
  if (d.ceil !== false) mesh(quadsGeo([[d.x0, d.x1, d.z0, d.z1]], (u, v) => [u, H, v], [0, -1, 0]), d.ceil || M.ceil, 0, 0, 0, P);
  // skirting
  if (d.skirt !== false) for (const [w, u0, u1] of walls) {
    if (d.skip && d.skip.includes(w)) continue;
    const cuts = holes[w].filter(h => (h.y0 || 0) < 0.3).map(h => [h.a0 - 0.08, h.a1 + 0.08]);
    for (const [a, b] of segMinus(u0, u1, cuts)) {
      if (w === 'z0') bnd(a, b, 0, 0.07, d.z0, d.z0 + 0.016, M.walnut, P, { cast: false });
      else if (w === 'z1') bnd(a, b, 0, 0.07, d.z1 - 0.016, d.z1, M.walnut, P, { cast: false });
      else if (w === 'x0') bnd(d.x0, d.x0 + 0.016, 0, 0.07, a, b, M.walnut, P, { cast: false });
      else bnd(d.x1 - 0.016, d.x1, 0, 0.07, a, b, M.walnut, P, { cast: false });
    }
  }
}

// interior door in a wall. axis 'x': wall runs along x at z=c; axis 'z': wall runs along z at x=c
function door(P, o) {
  const t = o.t || 0.1, h = o.h || 2.05, ft = 0.035, along = o.axis === 'x';
  const xz = (u, n) => along ? [u, n] : [n, u];
  const piece = (u0, u1, y0, y1, n0, n1, mat) => { const [xa, za] = xz(u0, n0), [xb, zb] = xz(u1, n1); return bnd(Math.min(xa, xb), Math.max(xa, xb), y0, y1, Math.min(za, zb), Math.max(za, zb), mat, P); };
  const frameMat = o.frame || M.doorPaint;
  piece(o.a0, o.a0 + ft, 0, h, o.c - t / 2, o.c + t / 2, frameMat);
  piece(o.a1 - ft, o.a1, 0, h, o.c - t / 2, o.c + t / 2, frameMat);
  piece(o.a0, o.a1, h - ft, h, o.c - t / 2, o.c + t / 2, frameMat);
  piece(o.a0, o.a1, 0, 0.012, o.c - t / 2, o.c + t / 2, M.oak);
  for (const s of [-1, 1]) {
    if (o.casing === false || (o.casingSides && !o.casingSides.includes(s))) continue;
    const n0 = o.c + s * t / 2, n1 = n0 + s * 0.014;
    piece(o.a0 - 0.07, o.a0, 0, h + 0.07, n0, n1, frameMat);
    piece(o.a1, o.a1 + 0.07, 0, h + 0.07, n0, n1, frameMat);
    piece(o.a0 - 0.07, o.a1 + 0.07, h, h + 0.07, n0, n1, frameMat);
  }
  const lw = o.a1 - o.a0 - 2 * ft - 0.006, lh = h - ft - 0.012, th = 0.04;
  const atA0 = o.hinge !== 'a1';
  const hu = atA0 ? o.a0 + ft + 0.003 : o.a1 - ft - 0.003, dirU = atA0 ? 1 : -1;
  const sign = along ? (atA0 ? -1 : 1) * o.swing : (atA0 ? 1 : -1) * o.swing;
  const [px, pz] = xz(hu, o.c);
  const leafMat = o.mat || M.doorPaint;
  const m = hinge(P, px, 0.012, pz, (p) => {
    const g = along ? new THREE.BoxGeometry(lw, lh, th) : new THREE.BoxGeometry(th, lh, lw);
    const off = dirU * lw / 2;
    const leaf = mesh(g, leafMat, along ? off : 0, lh / 2, along ? 0 : off, p);
    if (o.glass) {
      const gw = lw - 0.2, gh = lh * 0.55;
      const gl = mesh(along ? new THREE.PlaneGeometry(gw, gh) : new THREE.PlaneGeometry(gw, gh).rotateY(Math.PI / 2), M.glass, along ? off : 0, lh * 0.62, along ? 0 : off, p, { cast: false });
      gl.scale.set(1, 1, 1); leaf.userData.glass = gl;
    }
    for (const s of [-1, 1]) {
      const hx = off + dirU * (lw / 2 - 0.08);
      const [hxx, hzz] = along ? [hx, s * (th / 2 + 0.03)] : [s * (th / 2 + 0.03), hx];
      const lever = along ? box(0.11, 0.018, 0.018, M.brass, hxx - dirU * 0.04, 1.0, hzz, p) : box(0.018, 0.018, 0.11, M.brass, hxx, 1.0, hzz - dirU * 0.04, p);
      lever.castShadow = false;
    }
    if (o.decor) o.decor(p, off, lw, lh, th);
  }, sign * (o.angle || 1.5), Object.assign({ speed: 1.6, sOpen: 'door', sClose: 'thud' }, o.opts || {}));
  // closed leaf blocks the opening
  if (along) col(P, o.a0, o.a1, 0, h, o.c - 0.05, o.c + 0.05, { on: () => m.v < 0.25 });
  else col(P, o.c - 0.05, o.c + 0.05, 0, h, o.a0, o.a1, { on: () => m.v < 0.25 });
  return m;
}
// opening without a leaf: reveals and threshold
function arch(P, o) {
  const t = o.t || 0.1, along = o.axis === 'x';
  const xz = (u, n) => along ? [u, n] : [n, u];
  const piece = (u0, u1, y0, y1, mat) => { const [xa, za] = xz(u0, o.c - t / 2), [xb, zb] = xz(u1, o.c + t / 2); bnd(Math.min(xa, xb), Math.max(xa, xb), y0, y1, Math.min(za, zb), Math.max(za, zb), mat, P); };
  piece(o.a0, o.a0 + 0.02, 0, o.h, M.plaster); piece(o.a1 - 0.02, o.a1, 0, o.h, M.plaster); piece(o.a0, o.a1, o.h - 0.02, o.h, M.plaster); piece(o.a0, o.a1, 0, 0.01, M.oak);
}

// window in a frame where the wall plane is z=0, room is +z, street is -z
let draftLevel = 0; const openWindows = new Set();
function windowUnit(F, o = {}) {
  const w = o.w || 1.5, h = o.h || 1.5, y0 = o.y0 == null ? 0.85 : o.y0, d = o.depth || 0.32, x = o.x || 0;
  const yc = y0 + h / 2;
  bnd(x - w / 2 - 0.02, x - w / 2, y0, y0 + h, -d, 0, M.plaster, F);
  bnd(x + w / 2, x + w / 2 + 0.02, y0, y0 + h, -d, 0, M.plaster, F);
  bnd(x - w / 2 - 0.02, x + w / 2 + 0.02, y0 + h, y0 + h + 0.02, -d, 0, M.plaster, F);
  if (o.sill !== false) box(w + 0.34, 0.04, 0.42, M.paint, x, y0 - 0.02, -0.02, F);
  else bnd(x - w / 2, x + w / 2, y0 - 0.02, y0, -d, 0, M.plaster, F);
  if (o.outside !== false) { box(w + 0.1, 0.02, 0.16, M.grey, x, y0 - 0.03, -d - 0.08, F); box(w + 0.04, 0.05, 0.13, M.snow, x, y0, -d - 0.08, F); }
  const fw = 0.05, fd = 0.045, pw = (w - 2 * fw) / 2, ph = h - 2 * fw, fh = 0.42;
  for (const z of [-0.07, -0.24]) {
    bnd(x - w / 2, x - w / 2 + fw, y0, y0 + h, z - fd / 2, z + fd / 2, M.paint, F);
    bnd(x + w / 2 - fw, x + w / 2, y0, y0 + h, z - fd / 2, z + fd / 2, M.paint, F);
    bnd(x - w / 2, x + w / 2, y0, y0 + fw, z - fd / 2, z + fd / 2, M.paint, F);
    bnd(x - w / 2, x + w / 2, y0 + h - fw, y0 + h, z - fd / 2, z + fd / 2, M.paint, F);
    bnd(x - w / 2 + fw, x, y0 + h - fw - fh - 0.04, y0 + h - fw - fh, z - fd / 2, z + fd / 2, M.paint, F);
  }
  const leaf = (p, lw, lh, sgn, inner) => {
    const b = 0.045;
    bnd(0, sgn * b, 0, lh, -0.02, 0.02, M.paint, p); bnd(sgn * (lw - b), sgn * lw, 0, lh, -0.02, 0.02, M.paint, p);
    bnd(0, sgn * lw, 0, b, -0.02, 0.02, M.paint, p); bnd(0, sgn * lw, lh - b, lh, -0.02, 0.02, M.paint, p);
    const g = mesh(new THREE.PlaneGeometry(lw - 2 * b, lh - 2 * b), M.glass, sgn * lw / 2, lh / 2, 0, p, { cast: false, recv: false }); g.renderOrder = 5;
    if (inner && o.sheen) { const s = mesh(new THREE.PlaneGeometry(lw - 2 * b, lh - 2 * b), o.sheen, sgn * lw / 2, lh / 2, 0.006, p, { cast: false, recv: false }); s.renderOrder = 6; }
    if (inner) { const k = box(0.02, 0.09, 0.02, M.brass, sgn * (lw - 0.025), lh * 0.5, 0.035, p); k.castShadow = false; }
  };
  const leafPair = (px, py, lw, lh, sgn, a1, a2) => {
    const pi = group(px, py, -0.07, 0, F), po = group(px, py, -0.24, 0, F);
    leaf(pi, lw, lh, sgn, true); leaf(po, lw, lh, sgn, false);
    return [pi, po, a1, a2];
  };
  if (o.open === false) {
    leafPair(x - w / 2 + fw, y0 + fw, pw, ph - fh - 0.04, 1); leafPair(x + w / 2 - fw, y0 + fw, pw, ph, -1); leafPair(x - w / 2 + fw, y0 + h - fw - fh, pw, fh, 1);
    return;
  }
  const mk = (pair, sgn, label) => {
    const [pi, po] = pair;
    const id = {};
    return openable(dyn(group(0, 0, 0, 0, F)), [pi, po], (v) => { pi.rotation.y = -sgn * 1.45 * v; po.rotation.y = -sgn * 1.15 * v; if (v > 0.05) openWindows.add(id); else openWindows.delete(id); }, { labels: [label, t('builders.zakryt') + label.split(' ').slice(1).join(' ')], sOpen: 'latch', speed: 1.4 });
  };
  const L = leafPair(x - w / 2 + fw, y0 + fw, pw, ph - fh - 0.04, 1);
  const Rr = leafPair(x + w / 2 - fw, y0 + fw, pw, ph, -1);
  const Fo = leafPair(x - w / 2 + fw, y0 + h - fw - fh, pw, fh, 1);
  for (const p of [...L.slice(0, 2), ...Rr.slice(0, 2), ...Fo.slice(0, 2)]) dyn(p);
  mk(L, 1, t('builders.otkryt_okno')); mk(Rr, -1, t('builders.otkryt_okno')); mk(Fo, 1, t('builders.otkryt_fortochku'));
}
function radiator(F, x, z, n = 11) {
  const g = group(x, 0, z, 0, F);
  for (let i = 0; i < n; i++) rbox(0.07, 0.56, 0.12, 0.012, M.radiator, -(n - 1) * 0.044 + i * 0.088, 0.44, 0, g);
  for (const y of [0.66, 0.22]) cyl(0.014, 0.014, n * 0.088, M.radiator, 0, y, 0, g, 10).rotation.z = Math.PI / 2;
  return g;
}
// curtains: vertex animated planes with fixed top edge
const curtains = [];
function curtain(F, w, h, x, y, z, mat, fold, freq, sway, cast) {
  const geo = new THREE.PlaneGeometry(w, h, Math.round(w * 30), 14); geo.translate(0, -h / 2, 0);
  const m = mesh(geo, mat, x, y, z, F, { cast, recv: true }); dyn(m);
  m.userData.cu = { base: geo.attributes.position.array.slice(), h, fold, freq, sway, ph: rnd() * 10 };
  curtains.push(m); return m;
}
function curtainSet(F, o = {}) {
  const w = o.w || 1.5, rodY = o.rodY || 2.47, heavy = o.mat || M.curtain;
  cyl(0.014, 0.014, w + 1.3, M.walnut, 0, rodY, 0.22, F, 10).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) sph(0.03, M.walnut, s * (w / 2 + 0.65), rodY, 0.22, F);
  if (o.tulle !== false) { curtain(F, w / 2 + 0.03, rodY - 0.91, -w / 3, rodY - 0.01, 0.2, M.tulle, 0.018, 46, 0.03, false); curtain(F, w / 2 + 0.03, rodY - 0.91, w / 3, rodY - 0.01, 0.2, M.tulle, 0.018, 46, 0.03, false); }
  const hh = o.heavyH || rodY - 0.05;
  curtain(F, 0.6, hh, -(w / 2 + 0.27), rodY - 0.01, 0.26, heavy, 0.035, 26, 0.012, true);
  curtain(F, 0.6, hh, w / 2 + 0.27, rodY - 0.01, 0.26, heavy, 0.035, 26, 0.012, true);
}
function updateCurtains(t, near) {
  const k = 1 + draftLevel * 3;
  for (const c of curtains) {
    if (!c.parent || !near(c)) continue;
    const u = c.userData.cu, p = c.geometry.attributes.position, b = u.base;
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3], y = b[i * 3 + 1], down = -y / u.h;
      const draft = Math.sin(t * 0.37 + u.ph) * 0.5 + Math.sin(t * 0.91 + u.ph * 2) * 0.3;
      p.setZ(i, Math.sin(x * u.freq) * u.fold * (0.55 + 0.45 * down) + u.sway * k * down * down * (draft + 0.4 * Math.sin(t * 1.3 * k + y * 2 + x * 4)));
      p.setX(i, x + Math.sin(t * 0.6 + u.ph + y * 1.5) * 0.006 * down * k);
    }
    p.needsUpdate = true; c.geometry.computeVertexNormals();
  }
}

// light switch on a wall; local +z faces the room
function lightSwitch(P, x, y, z, ry, name) {
  const r = roomLight(name);
  const g = group(x, y, z, ry, P);
  const mat = std({ color: 0xf0ebe0, roughness: 0.35 });
  rbox(0.085, 0.085, 0.02, 0.008, mat, 0, 0, 0.01, g, { cast: false });
  const rock = rbox(0.036, 0.05, 0.016, 0.005, mat, 0, 0, 0.022, g, { cast: false }); dyn(rock);
  rock.rotation.x = r.on ? -0.28 : 0.28; r.rockers.push(rock);
  tagIt(g, { label: () => rooms[name].on ? t('builders.vyklyuchit_svet') : t('builders.vklyuchit_svet'), act: () => setRoom(name) });
  return g;
}
function pointLight(P, x, y, z, name, max, color = 0xffc27a, dist = 7) {
  const l = new THREE.PointLight(color, 0, dist, 2); l.position.set(x, y, z); P.add(l);
  roomLight(name).lights.push({ l, max }); return l;
}
const plafondMat = (name) => { const m = std({ color: 0xf6f0e2, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.4, transparent: true, opacity: 0.95 }); roomLight(name).emis.push({ m, lo: 0.02, hi: 1.6 }); return m; };
function plafond(P, x, z, name, max = 6, H = CEIL) {
  const m = plafondMat(name);
  cyl(0.06, 0.06, 0.02, M.paint, x, H - 0.01, z, P, 16, { cast: false });
  const d = mesh(new THREE.SphereGeometry(0.17, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m, x, H - 0.02, z, P, { cast: false, recv: false });
  d.scale.y = 0.55;
  pointLight(P, x, H - 0.25, z, name, max);
}
function pendant(P, x, z, name, max = 6, H = CEIL, len = 0.8) {
  cyl(0.004, 0.004, len, M.dark, x, H - len / 2, z, P, 6, { cast: false });
  const m = std({ color: 0xc8582e, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xff9a50, emissiveIntensity: 0 });
  roomLight(name).emis.push({ m, lo: 0, hi: 0.5 });
  mesh(new THREE.CylinderGeometry(0.08, 0.26, 0.22, 24, 1, true), m, x, H - len - 0.08, z, P, { cast: false });
  const b = std({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 0 }); roomLight(name).emis.push({ m: b, lo: 0, hi: 4 });
  sph(0.04, b, x, H - len - 0.14, z, P, { cast: false });
  pointLight(P, x, H - len - 0.2, z, name, max);
}
function smallChandelier(P, x, z, name, max = 7, H = CEIL) {
  const g = group(x, H, z, 0, P);
  cyl(0.006, 0.006, 0.45, M.brass, 0, -0.22, 0, g, 6, { cast: false });
  const sm = plafondMat(name);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.45, 0), new THREE.Vector3(c * 0.12, -0.5, s * 0.12), new THREE.Vector3(c * 0.22, -0.42, s * 0.22)]);
    mesh(new THREE.TubeGeometry(curve, 10, 0.007, 6), M.brass, 0, 0, 0, g, { cast: false });
    mesh(lathe([[0.015, 0], [0.05, 0.03], [0.07, 0.1]]), sm, c * 0.22, -0.43, s * 0.22, g, { cast: false, recv: false });
  }
  pointLight(P, x, H - 0.4, z, name, max);
}

// books, glasses and small things
const bookColors = ['#7a2620', '#2f4a3a', '#2a3550', '#6b4a2a', '#8a7a4a', '#4a2a3a', '#355a5a', '#a0522d', '#1f2f2f', '#6a6a5a', '#8b3a3a', '#3a4a6a', '#c8b48a'];
function bookRow(parent, x0, x1, y, zBack, maxH, maxD) {
  const list = []; let x = x0 + 0.01;
  while (x < x1 - 0.03) {
    if (rnd() < 0.05) { x += rr(0.04, 0.1); continue; }
    const t = rr(0.018, 0.05), h = rr(0.15, maxH), d = rr(maxD * 0.75, maxD);
    if (x + t > x1) break;
    list.push({ x: x + t / 2, y: y + h / 2, z: zBack + d / 2, w: t, h, d, c: bookColors[rnd() * bookColors.length | 0] });
    x += t + 0.002;
  }
  if (!list.length) return;
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.book, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  list.forEach((b, i) => { p.set(b.x, b.y, b.z); s.set(b.w, b.h, b.d); m.compose(p, q, s); im.setMatrixAt(i, m); c.set(b.c); c.offsetHSL(0, 0, rr(-0.04, 0.04)); im.setColorAt(i, c); });
  im.castShadow = im.receiveShadow = true; parent.add(im);
}
function wineglass(parent, x, y, z, s = 1) { const m = mesh(lathe([[0, 0], [0.03, 0.002], [0.03, 0.006], [0.004, 0.012], [0.004, 0.07], [0.02, 0.08], [0.032, 0.12], [0.034, 0.16]], 18), M.crystal, x, y, z, parent, { cast: false }); m.scale.setScalar(s); }
function tumbler(parent, x, y, z) { mesh(lathe([[0, 0], [0.028, 0], [0.032, 0.09]], 18), M.crystal, x, y, z, parent, { cast: false }); }
function chair(P, x, z, ry, seatMat = M.fabric) {
  const g = group(x, 0, z, ry, P);
  for (const [a, b] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) cyl(0.017, 0.015, 0.45, M.walnut, a, 0.225, b, g, 8);
  rbox(0.43, 0.05, 0.43, 0.015, seatMat, 0, 0.47, 0, g);
  for (const a of [-0.19, 0.19]) cyl(0.017, 0.017, 0.46, M.walnut, a, 0.7, -0.19, g, 8);
  rbox(0.4, 0.13, 0.025, 0.01, M.walnut, 0, 0.84, -0.19, g);
  box(0.38, 0.035, 0.02, M.walnut, 0, 0.62, -0.19, g);
  col(g, -0.22, 0.22, 0, 0.9, -0.22, 0.22);
  return g;
}
function stool(P, x, z) {
  const g = group(x, 0, z, rr(0, 1), P);
  cyl(0.17, 0.17, 0.035, M.pine, 0, 0.45, 0, g, 20);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; const l = cyl(0.016, 0.016, 0.46, M.pine, Math.cos(a) * 0.11, 0.22, Math.sin(a) * 0.11, g, 6); l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); }
  col(g, -0.18, 0.18, 0, 0.47, -0.18, 0.18);
}
function doily(P, x, y, z, r) { mesh(new THREE.CylinderGeometry(r, r, 0.002, 32), M.doily, x, y, z, P, { cast: false }); }
function framePic(P, x, y, z, ry, w, h, draw) {
  const g = group(x, y, z, ry, P);
  box(w + 0.05, h + 0.05, 0.02, M.walnut, 0, 0, 0.01, g);
  mesh(new THREE.PlaneGeometry(w, h), std({ map: canvasTex(128, Math.round(128 * h / w), draw), roughness: 0.6 }), 0, 0, 0.021, g, { cast: false });
  return g;
}
// cabinet body with hinged doors on the front (+z), returns {g, doors}
function cabinet(P, x, y, z, ry, w, h, d, o = {}) {
  const g = group(x, y, z, ry, P), mat = o.mat || M.walnut;
  bnd(-w / 2, w / 2, 0, h, -d / 2, -d / 2 + 0.015, mat, g);
  bnd(-w / 2, -w / 2 + 0.018, 0, h, -d / 2, d / 2 - 0.02, mat, g); bnd(w / 2 - 0.018, w / 2, 0, h, -d / 2, d / 2 - 0.02, mat, g);
  bnd(-w / 2, w / 2, 0, 0.018, -d / 2, d / 2 - 0.02, mat, g); bnd(-w / 2, w / 2, h - 0.018, h, -d / 2, d / 2 - 0.02, mat, g);
  for (const sy of o.shelves || []) bnd(-w / 2 + 0.018, w / 2 - 0.018, sy, sy + 0.016, -d / 2 + 0.015, d / 2 - 0.03, mat, g);
  const n = o.doors || 2, dw = w / n, doors = [];
  for (let i = 0; i < n; i++) {
    const left = n === 1 ? !o.rightHinge : i % 2 === 0;
    const hx = left ? -w / 2 + i * dw : -w / 2 + (i + 1) * dw;
    const sgn = left ? 1 : -1;
    doors.push(hinge(g, hx, 0, d / 2 - 0.01, (p) => {
      bnd(sgn > 0 ? 0.002 : -dw + 0.002, sgn > 0 ? dw - 0.002 : -0.002, 0.004, h - 0.004, 0, 0.018, o.doorMat || mat, p);
      const k = box(0.012, 0.09, 0.02, M.brass, sgn * (dw - 0.05), h > 1 ? Math.min(1.0 - y, h * 0.5) : h * 0.5, 0.03, p); k.castShadow = false;
      if (o.glass) mesh(new THREE.PlaneGeometry(dw - 0.08, h - 0.08), M.glass, sgn * dw / 2, h / 2, 0.02, p, { cast: false });
    }, -sgn * 1.6, { speed: 2.4, sOpen: 'drawer', sClose: 'latch' }));
  }
  if (o.col !== false) col(g, -w / 2, w / 2, 0, h, -d / 2, d / 2);
  return { g, doors };
}
function drawers(P, x, y, z, ry, w, h, d, n, mat = M.walnut) {
  const g = group(x, y, z, ry, P);
  bnd(-w / 2, w / 2, 0, h, -d / 2, d / 2 - 0.02, mat, g);
  const dh = h / n;
  for (let i = 0; i < n; i++) slider(g, 0, i * dh, d / 2 - 0.02, (p) => {
    bnd(-w / 2 + 0.01, w / 2 - 0.01, 0.006, dh - 0.006, 0, 0.022, mat, p);
    bnd(-w / 2 + 0.04, w / 2 - 0.04, 0.03, dh * 0.7, -d + 0.06, 0, M.pine, p, { cast: false });
    box(0.14, 0.016, 0.02, M.brass, 0, dh * 0.55, 0.032, p).castShadow = false;
  }, 0, 0, d * 0.7);
  col(g, -w / 2, w / 2, 0, h, -d / 2, d / 2);
  return g;
}
