// ===== ruins: in some far blocks two houses have sunk on one end and lean up to a third one, whose flat roof is a stunt deck =====
// a sunk roof is driveable (one tilted static box), a short slab bridges it to the deck, the deck has kickers off its far edge
// boost pads on the slopes push cars (and hop walkers) along their arrows
const RUIN_DECK = 3;
function isRuin(bx, bz) { return Math.max(Math.abs(bx), Math.abs(bz)) >= 3 && hash2(bx * 13 + 5, bz * 11 + 7) % 5 === 0; }
function ruinH() { return F1 + FH * RUIN_DECK + 0.6; }
// the sunk house in its own frame: the roof runs from the ground at -x up to deck height at +x, the rest is under ground
// the low edge starts a little under the ground so wheels roll onto it instead of hitting a lip
const RUIN_LIP = -0.25;
function ruinTilt(L, BH) {
  const H = ruinH(), a = Math.asin((H - RUIN_LIP) / L), hx = L / 2;
  const ox = BH * Math.sin(a), oy = RUIN_LIP + hx * Math.sin(a) - BH * Math.cos(a);
  return { a, H, ox, oy, m: new THREE.Matrix4().makeTranslation(ox, oy, 0).multiply(new THREE.Matrix4().makeRotationZ(a)) };
}
let _ruinRes = null;
function ruinRes() {
  if (_ruinRes) return _ruinRes;
  const pad = canvasTex(128, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(20,160,255,0.25)'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(140,240,255,0.95)'; c.lineWidth = 9; c.lineJoin = 'miter';
    for (const x of [14, 78]) { c.beginPath(); c.moveTo(x, 10); c.lineTo(x + 30, h / 2); c.lineTo(x, h - 10); c.stroke(); }
  });
  const padM = new THREE.MeshBasicMaterial({ map: pad, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const hazard = canvasTex(64, 64, (c, w, h) => {
    c.fillStyle = '#f2c018'; c.fillRect(0, 0, w, h); c.fillStyle = '#151515';
    for (let x = -64; x < 64; x += 32) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 16, h); c.lineTo(x + 16 + h, 0); c.lineTo(x + h, 0); c.fill(); }
  });
  const hazM = std({ map: hazard, roughness: 0.8 });
  for (const m of [padM, hazM]) bendMat(m);
  _ruinRes = { pad, padM, hazM };
  return _ruinRes;
}
// facades without entrances, gables, roof; parapets only along the long sides
function ruinShell(parent, L, BH, uOff, parapet) {
  const hx = L / 2, hz = SEC_D / 2;
  mesh(quadsGeo([[0, L, 0, BH]], (u, v) => [u - hx, v, hz], [0, 0, 1], uOff), W_M.front, 0, 0, 0, parent);
  mesh(quadsGeo([[0, L, 0, BH]], (u, v) => [hx - u, v, -hz], [0, 0, -1], uOff), W_M.back, 0, 0, 0, parent);
  for (const s of [-1, 1]) mesh(quadsGeo([[-hz, hz, 0, BH]], (u, v) => [s * hx, v, s * u], [s, 0, 0]), W_M.gable, 0, 0, 0, parent);
  mesh(quadsGeo([[-hx, hx, -hz, hz]], (u, v) => [u, BH, v], [0, 1, 0]), W_M.roof, 0, 0, 0, parent);
  if (parapet) for (const [c, d] of [[hz - 0.25, hz], [-hz, -hz + 0.25]]) bnd(-hx, hx, BH, BH + 0.45, c, d, M.concreteWall, parent);
}
// a pad lying in `parent`'s xz plane at height y, arrows toward the parent's +x
const _rp = new THREE.Vector3(), _rq = new THREE.Vector3();
function boostPad(B, parent, u, w, y, len, wid) {
  const R = ruinRes(), g = new THREE.PlaneGeometry(len, wid).rotateX(-Math.PI / 2), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / 4);
  const m = mesh(g, R.padM, u, y + 0.05, w, parent, { cast: false }); m.renderOrder = 3;
  parent.updateWorldMatrix(true, false);
  const P = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y: 0, dx: 0, dz: 0, t: 0 };
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    parent.localToWorld(_rp.set(u + a * len / 2, y, w + b * wid / 2));
    P.x0 = Math.min(P.x0, _rp.x); P.x1 = Math.max(P.x1, _rp.x); P.z0 = Math.min(P.z0, _rp.z); P.z1 = Math.max(P.z1, _rp.z); P.y += _rp.y / 4;
  }
  parent.localToWorld(_rp.set(u, y, w)); parent.localToWorld(_rq.set(u + 1, y, w));
  const dx = _rq.x - _rp.x, dz = _rq.z - _rp.z, l = Math.hypot(dx, dz) || 1;
  P.dx = dx / l; P.dz = dz / l;
  (B.boosts || (B.boosts = [])).push(P);
}
function buildRuin(B, G, x, z, ry, n, j, kind) {
  const L = n * SEC_L, hx = L / 2, hz = SEC_D / 2, BH = F1 + FH * floorsOf(B, j) + 0.6;
  const bg = group(x, 0, z, ry, G);
  const uOff = 19 * (hash2(B.bx * 7 + j, B.bz * 13) % 4);
  ruinRes();
  if (kind === 'deck') {
    // an intact but sealed house: one solid collider, the flat roof is the deck
    ruinShell(bg, L, BH, uOff, false);
    col(bg, -hx, hx, 0, BH, -hz, hz);
    surf(bg, -hx, hx, -hz, hz, BH);
    for (const [c, d] of [[hz - 0.6, hz], [-hz, -hz + 0.6]]) bndM(-hx, hx, BH, BH + 0.04, c, d, _ruinRes.hazM, bg, { cast: false });
    // kickers off the far edge in line with both slopes and in the middle, a pad before the middle one
    const far = z + hz * Math.cos(ry) * -1, sgn = Math.sign(-Math.cos(ry)) || 1;
    for (const kx of [26, 50, 74]) ramp(B, G, kx, far - sgn * 4, 'z', sgn, 7, 4.2, 1.5, BH);
    const pg = group(50, 0, far - sgn * 9.4, sgn > 0 ? -Math.PI / 2 : Math.PI / 2, G);
    boostPad(B, pg, 0, 0, BH, 3.2, 3.6);
    // crates to smash on the way
    for (const cx of [38, 62]) for (let r = 0; r < 3; r++) for (let i = 0; i <= 2 - r; i++) prop(B, 'box', cx + (i - (2 - r) / 2) * 0.62, BH + 0.26 + r * 0.51, z, { ry: 0 });
    return;
  }
  const T = ruinTilt(L, BH), tg = group(T.ox, T.oy, 0, 0, bg); tg.rotation.z = T.a;
  ruinShell(tg, L, BH, uOff, true);
  bg.updateWorldMatrix(true, true);
  // physics: the whole house as one tilted box, the parapets as kerbs that keep cars on the roof
  const q = tg.getWorldQuaternion(new THREE.Quaternion()), obb = (y, w, h) => {
    const p = tg.localToWorld(new THREE.Vector3(0, y, w));
    B.cols.push({ obb: { p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w], h }, x0: p.x - 1, x1: p.x + 1, y0: 0, y1: 0, z0: p.z - 1, z1: p.z + 1 });
  };
  obb(BH / 2, 0, [hx, BH / 2, hz]);
  for (const s of [-1, 1]) obb(BH + 0.3, s * (hz - 0.125), [hx, 0.3, 0.125]);
  // walking: the slope, and stepped walls under it so the sides stop you
  const xc = hx * Math.cos(T.a), ta = Math.tan(T.a), roofY = (X) => RUIN_LIP + (X + xc) * ta;
  surf(bg, -xc, xc, -hz, hz, RUIN_LIP, T.H, 'x');
  for (let i = 0; i < 10; i++) { const a = -xc + i * xc / 5, b = a + xc / 5, h = roofY(a) - 0.4; if (h > 0.3) col(bg, a, b, 0, h, -hz, hz, { walk: true }); }
  // a fallen slab bridges the top end to the deck
  bndM(xc - 0.4, xc + 2.8, T.H - 0.5, T.H, -hz + 0.5, hz - 0.5, M.concreteWall, bg);
  col(bg, xc - 0.4, xc + 2.8, T.H - 0.5, T.H, -hz + 0.5, hz - 0.5);
  surf(bg, xc - 0.4, xc + 2.8, -hz + 0.5, hz - 0.5, T.H);
  // hazard edge where the slope starts, pads up the slope
  bndM(-hx, -hx + 0.8, BH, BH + 0.03, -hz + 0.3, hz - 0.3, _ruinRes.hazM, tg, { cast: false });
  for (const u of [-hx + 9, -2, hx - 9]) boostPad(B, tg, u, 0, BH, 6, 3.6);
  // broken concrete where the walls go into the ground
  for (let i = 0; i < 14; i++) {
    const X = rr(-xc, xc), s = rnd() < 0.5 ? -1 : 1, k = rr(0.6, 1.6);
    const m = box(k * 1.6, k * 0.7, k, M.concreteWall, X, k * 0.2, s * (hz + rr(0.3, 1.8)), bg);
    m.rotation.set(R_(0.6), rnd() * 6.28, R_(0.6));
  }
}
// pads push whatever is on them along the arrows; the first visit to a ruin block says what it is
const RUIN = { said: false, toastT: 0 };
function ruinTick(dt) {
  if (_ruinRes) _ruinRes.pad.offset.x = -((TT * 1.8) % 1);
  RUIN.toastT -= dt;
  const car = DRIVE.car, P = car ? car.b.position : PL;
  const B = blocks.get(Math.floor(P.x / BLOCK) + ',' + Math.floor(P.z / BLOCK));
  if (!B || !B.boosts) return;
  if (!RUIN.said && !LOC.inSec) { RUIN.said = true; toast(t('ruin.found'), 4.5); }
  for (const D of B.boosts) {
    if (P.x < D.x0 || P.x > D.x1 || P.z < D.z0 || P.z > D.z1 || Math.abs(P.y - D.y) > (car ? 2.5 : 1.2)) continue;
    if (car) {
      const v = car.b.velocity, along = v.x * D.dx + v.z * D.dz;
      if (along < 34) { v.x += D.dx * 55 * dt; v.z += D.dz * 55 * dt; car.b.wakeUp(); }
      for (let i = 0; i < 2; i++) emit(PART.add, P.x + R_(1), P.y - 0.3, P.z + R_(1), -D.dx * 6 + R_(1), 1 + Math.random(), -D.dz * 6 + R_(1), 0.4, 0.5, 0.4, 0.85, 1, 0, 0.5);
    } else if (PL.ground) {
      PL.vy = 6.5; PL.ground = false;
      WEIRD.drift = { x: D.dx * 11, z: D.dz * 11, t: 1 };
    }
    if (RUIN.toastT <= 0) { RUIN.toastT = 2.5; toast(t('ruin.boost'), 1.2); tone(500, 0.35, 0.06, 'triangle'); tone(1000, 0.3, 0.05, 'triangle', 0.08); }
  }
}
