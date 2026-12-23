// ===== football: a yard pitch with boards, two goals and stands; three a side, friends take the places of the field bots =====
// FB.F is the pitch (metres from its centre): x runs from goal to goal. Red (team 1) attacks +x, blue (team 2) attacks -x.
// The one who touched the ball last owns the whole match (evClaim), so a dribble and a kick never wait for the network.
const FP = { L: 30, W: 18, gw: 3.2, gh: 2.3, r: 0.17, X: 32.6, Z: 19, len: 180, max: 5 };
const FB = { g: null, wins: parkWins('brezh.football.v1'), F: parkFrame(54), lights: [], st: 'idle', t: 0, T: 0, m: 0, sc: [0, 0], clk: 0, b: { x: 0, y: FP.r, z: 0, vx: 0, vy: 0, vz: 0 }, h: 0, bots: [], me: 0, cool: 0, ch: 0, q: null, tm: 0, at: null, said: false, cheer: 0, last: 0, save: false, err: [0, 0, 0], kickT: 9, ph: 0 };
const FB_AT = [1, 0], FB_COL = [0xffffff, 0xd8242c, 0x2460d8];
PARKS.push({ busy: () => false, fight: () => !!FB.me });
function isFoot(bx, bz) { return bx === FB_AT[0] && bz === FB_AT[1] || Math.max(Math.abs(bx), Math.abs(bz)) >= 4 && !isRuin(bx, bz) && !isCastle(bx, bz) && !isSquare(bx, bz) && !isGiant(bx, bz) && !isLuna(bx, bz) && !isDino(bx, bz) && !isSea(bx, bz) && hash2(bx * 61 + 7, bz * 37 + 29) % 20 === 0; }
const footNear = (x, z, R) => parkNear(isFoot, x, z, R);
const wpnOff = () => parkBusy() || !!FB.me;
for (let i = 0; i < 6; i++) FB.bots.push({ i: i + 1, team: i < 3 ? 1 : 2, role: i % 3, x: 0, z: 0, a: 0, v: 0, ph: i, k: 9, on: false, hold: 0, dive: 0, nx: 0, nz: 0, na: 0 });
const fbDir = (team) => (team === 1 ? 1 : -1), fbMe = () => 10 + (NET.me && NET.room ? NET.me.id : 0);

function fbRes() {
  if (FB.res) return FB.res;
  const S = 2048, H = Math.round(S * FP.Z / FP.X), px = S / (FP.X * 2);
  // the turf: mown stripes, blades, worn patches at the goals and in the middle, chalk lines
  const turf = canvasTex(S, H, (g, w, h) => {
    const X = (x) => (x + FP.X) * px, Z = (z) => (z + FP.Z) * px;
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#3f7a31' : '#356c2a'; g.fillRect(i * w / 12, 0, w / 12 + 1, h); }
    for (let i = 0; i < 52000; i++) { g.strokeStyle = ['rgba(28,66,22,.5)', 'rgba(96,150,62,.4)', 'rgba(70,122,48,.5)', 'rgba(140,160,80,.22)'][i & 3]; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 5, y - 3 - rnd() * 5); g.stroke(); }
    for (const [x, z, r] of [[-FP.L + 1, 0, 3.6], [FP.L - 1, 0, 3.6], [0, 0, 2.6], [-FP.L + 8, 0, 1.6], [FP.L - 8, 0, 1.6]]) for (let i = 0; i < 260; i++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * r; g.fillStyle = `rgba(${96 + rnd() * 40},${76 + rnd() * 30},46,.045)`; g.beginPath(); g.ellipse(X(x + Math.cos(a) * q), Z(z + Math.sin(a) * q), 4 + rnd() * 14, 3 + rnd() * 9, 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(244,248,244,.9)'; g.fillStyle = 'rgba(244,248,244,.9)'; g.lineWidth = 0.11 * px; const rect = (x0, z0, x1, z1) => g.strokeRect(X(x0), Z(z0), (x1 - x0) * px, (z1 - z0) * px), arc = (x, z, r, a, b) => { g.beginPath(); g.arc(X(x), Z(z), r * px, a, b); g.stroke(); };
    rect(-FP.L, -FP.W, FP.L, FP.W); g.beginPath(); g.moveTo(X(0), Z(-FP.W)); g.lineTo(X(0), Z(FP.W)); g.stroke(); arc(0, 0, 5, 0, 6.2832); g.beginPath(); g.arc(X(0), Z(0), 0.2 * px, 0, 7); g.fill();
    for (const s of [-1, 1]) { const x = s * FP.L, y = s * (FP.L - 9); rect(Math.min(x, y), -8, Math.max(x, y), 8); const y2 = s * (FP.L - 3.4); rect(Math.min(x, y2), -5, Math.max(x, y2), 5); g.beginPath(); g.arc(X(s * (FP.L - 7)), Z(0), 0.17 * px, 0, 7); g.fill(); s > 0 ? arc(FP.L - 7, 0, 4.2, Math.PI - 1.07, Math.PI + 1.07) : arc(-FP.L + 7, 0, 4.2, -1.07, 1.07); for (const u of [-1, 1]) { const a = s > 0 ? (u > 0 ? Math.PI : Math.PI / 2) : (u > 0 ? -Math.PI / 2 : 0); arc(x, u * FP.W, 0.9, a, a + Math.PI / 2); } }
    // snow blown in along the boards
    for (let i = 0; i < 900; i++) { const e = rnd() < 0.5, d = Math.pow(rnd(), 2.4) * 34, a = rnd(); const x = e ? a * w : (rnd() < 0.5 ? d : w - d), y = e ? (rnd() < 0.5 ? d : h - d) : a * h; g.fillStyle = `rgba(236,242,250,${0.1 + rnd() * 0.25})`; g.beginPath(); g.ellipse(x, y, 5 + rnd() * 16, 3 + rnd() * 9, 0, 0, 7); g.fill(); }
  }); turf.wrapS = turf.wrapT = THREE.ClampToEdgeWrapping;
  // the ball: a truncated icosahedron on the sphere, black where a point is close to one of its 12 corners
  const G = (1 + Math.sqrt(5)) / 2, cor = []; for (const a of [-1, 1]) for (const b of [-G, G]) cor.push([0, a, b], [a, b, 0], [b, 0, a]); const cl = Math.hypot(1, G), fac = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) { const D = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (D(cor[i], cor[j]) < 2.1 && D(cor[j], cor[k]) < 2.1 && D(cor[i], cor[k]) < 2.1) { const c = [0, 1, 2].map(n => cor[i][n] + cor[j][n] + cor[k][n]), l = Math.hypot(...c); fac.push(c.map(v => v / l)); } }
  const ball = canvasTex(512, 256, (g, w, h) => { const im = g.createImageData(w, h), d = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const th = (y + 0.5) / h * Math.PI, ph = (x + 0.5) / w * 6.2832, p = [-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)]; let a = 0, f1 = 0, f2 = 0; for (const c of cor) a = Math.max(a, (p[0] * c[0] + p[1] * c[1] + p[2] * c[2]) / cl); for (const c of fac) { const v = p[0] * c[0] + p[1] * c[1] + p[2] * c[2]; if (v > f1) { f2 = f1; f1 = v; } else if (v > f2) f2 = v; } const seam = a < 0.937 && f1 - f2 < 0.012 || Math.abs(a - 0.937) < 0.004, v = a > 0.937 ? 26 : seam ? 120 : 240, i = (y * w + x) * 4; d[i] = v; d[i + 1] = v; d[i + 2] = v + 4; d[i + 3] = 255; } g.putImageData(im, 0, 0); });
  const net = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(240,244,250,.95)'; g.lineWidth = 5; g.strokeRect(0, 0, w, h); }), mesh2 = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(120,132,140,.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
  const board = canvasTex(2048, 128, (g, w, h) => { g.fillStyle = '#e9ecef'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4f9e'; g.fillRect(0, h - 26, w, 26); g.fillStyle = '#c22a2a'; g.fillRect(0, 0, w, 12); g.font = '800 50px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#23364f'; t('foot.boards').split('|').forEach((s, i, a) => g.fillText(s, (i + 0.5) * w / a.length, h * 0.47)); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(20,24,30,${rnd() * 0.18})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 40, 1 + rnd() * 3); } }, [1, 1]);
  const R = FB.res = {
    turf: std({ map: turf, roughness: 0.96, emissive: 0x0a1406 }), ball: std({ map: ball, roughness: 0.42, emissive: 0xffffff, emissiveMap: ball, emissiveIntensity: 0.14 }), white: std({ color: 0xf2f4f6, roughness: 0.4, emissive: 0x181a1c }), steel: std({ color: 0x7c868e, metalness: 0.75, roughness: 0.42 }), wood: castleRes().wood, board: std({ map: board, roughness: 0.6 }),
    net: std({ map: net, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x303236 }), mesh: std({ map: mesh2, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.6 }), snow: std({ color: 0xeaf0f8, roughness: 0.95 }), lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.8, 4.2) }), red: std({ color: FB_COL[1], roughness: 0.6 }), blue: std({ color: FB_COL[2], roughness: 0.6 }), dark: std({ color: 0x20242a, roughness: 0.6 }),
    team: std({ color: 0xffffff, roughness: 0.75 }), body: std({ vertexColors: true, roughness: 0.75 }), ring: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }), aim: new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }),
    s_red: parkSign(t('foot.red'), '#8c1218', '#ffffff', 512, 128), s_blue: parkSign(t('foot.blue'), '#14408c', '#ffffff', 512, 128), s_gate: parkSign(t('foot.sign'), '#12391c', '#ffffff')
  };
  for (const k in R) if (R[k].isMaterial) bendMat(R[k]); return R;
}
// a coloured part of a figure, ready to be merged
function fbPart(g, c, x = 0, y = 0, z = 0) { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, C = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q.translate(x, y, z); }
function fbFigures(g, R) {
  const cy = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s), sp = (r) => new THREE.SphereGeometry(r, 16, 12), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), N = 7;
  const chest = lathe([[0.02, 1.44], [0.1, 1.42], [0.2, 1.36], [0.235, 1.25], [0.215, 1.05], [0.2, 0.86], [0.02, 0.85]], 18).scale(1, 1, 0.72);
  const head = mergeGeometries([fbPart(sp(0.14).scale(0.92, 1.12, 1), 0xe8bc94, 0, 1.6, 0), fbPart(cy(0.06, 0.07, 0.14), 0xe0b088, 0, 1.45, 0), fbPart(sp(0.145).scale(0.96, 1, 1).translate(0, 0.03, 0.022), 0x4a3222, 0, 1.6, 0), fbPart(sp(0.02), 0x181818, -0.05, 1.62, -0.132), fbPart(sp(0.02), 0x181818, 0.05, 1.62, -0.132), fbPart(sp(0.026), 0xd8a078, 0, 1.58, -0.145), fbPart(cy(0.205, 0.235, 0.22, 16).scale(1, 1, 0.76), 0xf0f2f4, 0, 0.8, 0)]);
  const im = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.castShadow = true; g.add(o); return dyn(o); };
  const V = FB.V = { chest: im(chest, R.team, N), head: im(head, R.body, N), arm: im(cap(0.058, 0.42).translate(0, -0.24, 0), R.team, N * 2), thigh: im(mergeGeometries([fbPart(cap(0.088, 0.24), 0xf0f2f4, 0, -0.17, 0), fbPart(cap(0.072, 0.2), 0xe0b088, 0, -0.27, 0)]), R.body, N * 2), shin: im(mergeGeometries([fbPart(cap(0.062, 0.26), 0xf4f6f8, 0, -0.17, 0), fbPart(new THREE.BoxGeometry(0.11, 0.09, 0.27), 0x16181c, 0, -0.37, -0.05)]), R.body, N * 2) };
  V.hat = hatShoal(V.head, 0, 1.68, 0.01, 0.15, 0.1); g.add(dyn(V.hat)); V.ring = im(new THREE.RingGeometry(0.42, 0.55, 28).rotateX(-Math.PI / 2), R.ring, 11); V.ring.castShadow = false; V.ring.renderOrder = 2;
}
const _fba = new THREE.Matrix4(), _fbb = new THREE.Matrix4(), _fbc = new THREE.Matrix4(), _fbe = new THREE.Euler(), _fbq = new THREE.Quaternion(), _fbp = new THREE.Vector3(), _fbs = new THREE.Vector3(1, 1, 1), _fb0 = new THREE.Vector3(0, 0, 0), _fbC = new THREE.Color();
const fbM = (o, x, y, z, rx, ry, rz) => o.compose(_fbp.set(x, y, z), _fbq.setFromEuler(_fbe.set(rx, ry, rz, 'YXZ')), _fbs);
// one figure: k is the time since its last kick, dive -1..1 a goalkeeper's jump to the side, joy its arms go up
function fbPose(i, on, x, y, z, a, ph, v, col, k = 9, dive = 0, joy = 0) {
  const V = FB.V; if (!on) { _fba.compose(_fb0, _fbq.identity(), _fb0); for (const o of [V.chest, V.head]) o.setMatrixAt(i, _fba); for (const o of [V.arm, V.thigh, V.shin]) for (const s of [0, 1]) o.setMatrixAt(i * 2 + s, _fba); return; }
  const r = clamp(v / 7, 0, 1), sw = Math.sin(ph) * (0.25 + r * 0.75) * clamp(v * 2, 0, 1), bob = Math.abs(Math.cos(ph)) * 0.05 * r + joy * Math.abs(Math.sin(TT * 7 + i)) * 0.25;
  fbM(_fba, x, y + bob + Math.abs(dive) * 0.35, z, -r * 0.16, a, -dive * 1.15); V.chest.setMatrixAt(i, _fba); V.head.setMatrixAt(i, _fba); _fbC.setHex(col); V.chest.setColorAt(i, _fbC);
  const kk = k < 0.35 ? Math.sin(k / 0.35 * Math.PI) : 0;
  for (const s of [0, 1]) {
    const u = s ? 1 : -1, q = u * sw; V.arm.setMatrixAt(i * 2 + s, _fbc.multiplyMatrices(_fba, fbM(_fbb, u * 0.25, 1.34, 0, joy || dive ? 2.7 : q * 1.1 + r * 0.5, 0, u * (0.16 + r * 0.12)))); V.arm.setColorAt(i * 2 + s, _fbC);
    const hip = -q * 0.95 + (s && kk ? kk * 1.3 : 0), knee = -(Math.max(0, Math.cos(ph) * u) * 1.25 * r + 0.08 + (s && kk ? (1 - kk) * 0.3 : 0));
    _fbc.multiplyMatrices(_fba, fbM(_fbb, u * 0.11, 0.8, 0, hip, 0, 0)); V.thigh.setMatrixAt(i * 2 + s, _fbc); _fbc.multiply(fbM(_fbb, 0, -0.38, 0, knee, 0, 0)); V.shin.setMatrixAt(i * 2 + s, _fbc);
  }
}
function fbBuild() {
  if (FB.g) return; const R = fbRes(), g = FB.g = new THREE.Group(), det = FB.det = new THREE.Group(), F = FB.F; g.add(det); scene.add(g); const { bx, solid, wall, light } = parkKit(g, det, F, FB.lights), { L, W, gw, gh, X, Z } = FP;
  { const q = mesh(new THREE.PlaneGeometry(X * 2, Z * 2).rotateX(-Math.PI / 2), R.turf, 0, 0.045, 0, det, { cast: false }); q.receiveShadow = true; }
  // boards and the wire above them, a gate in the middle of each long side
  const face = (w, h, m, x, y, z, a, u, v) => { const q = new THREE.PlaneGeometry(w, h), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); return mesh(q.rotateY(a), m, x, y, z, det, { cast: false }); };
  const side = (x0, x1, z0, z1) => { wall(x0, x1, 0, 1.15, z0, z1, R.white); solid(x0, x1, 1.15, 4.2, z0, z1); const ax = x1 - x0 > z1 - z0, len = ax ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const s of [-1, 1]) face(len, 1.1, R.board, ax ? cx : cx + s * 0.07, 0.58, ax ? cz + s * 0.07 : cz, ax ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2, Math.max(1, Math.round(len / 17)), 1); face(len, 3, R.mesh, cx, 2.66, cz, ax ? 0 : Math.PI / 2, len * 5, 15); const n = Math.round(len / 3.6); for (let i = 0; i <= n; i++) { const u = i / n; bx((ax ? x0 + len * u : cx) - 0.04, (ax ? x0 + len * u : cx) + 0.04, 1.1, 4.2, (ax ? cz : z0 + len * u) - 0.04, (ax ? cz : z0 + len * u) + 0.04, R.steel); } bx(ax ? x0 : cx - 0.03, ax ? x1 : cx + 0.03, 4.16, 4.22, ax ? cz - 0.03 : z0, ax ? cz + 0.03 : z1, R.steel); };
  for (const s of [-1, 1]) { side(s * X - 0.06, s * X + 0.06, -Z, Z); side(-X, -1.5, s * Z - 0.06, s * Z + 0.06); side(1.5, X, s * Z - 0.06, s * Z + 0.06); bx(-1.6, 1.6, 3.3, 4.2, s * Z - 0.06, s * Z + 0.06, R.dark); for (const u of [-1, 1]) mesh(new THREE.PlaneGeometry(3.1, 0.8).rotateY(u > 0 ? 0 : Math.PI), R.s_gate, 0, 3.75, s * Z + u * 0.08, det, { cast: false }); }
  // goals
  for (const s of [-1, 1]) { const x = s * L, y = s * (L + 1.5), pipe = (h, r, px, py, pz, rx, rz) => { const q = mesh(new THREE.CylinderGeometry(r, r, h, 12), R.white, px, py, pz, det); q.rotation.set(rx, 0, rz); return q; };
    for (const u of [-1, 1]) { pipe(gh, 0.06, x, gh / 2, u * gw, 0, 0); pipe(gh * 0.8, 0.03, y, gh * 0.4, u * gw, 0, 0); solid(x - 0.06, x + 0.06, 0, gh, u * gw - 0.06, u * gw + 0.06); solid(Math.min(x, y), Math.max(x, y), 0, gh * 0.8, u * gw - 0.04, u * gw + 0.04); face(1.5, gh, R.net, (x + y) / 2, gh / 2, u * gw, 0, 10, 15); } pipe(gw * 2 + 0.12, 0.06, x, gh, 0, Math.PI / 2, 0); solid(Math.min(y, y - s * 0.08), Math.max(y, y - s * 0.08), 0, gh * 0.8, -gw, gw);
    const n = FB[s < 0 ? 'n0' : 'n1'] = dyn(face(gw * 2, gh, R.net, y, gh / 2, 0, Math.PI / 2, 42, 15)); n.userData.x = y; const top = mesh(new THREE.PlaneGeometry(1.5, gw * 2).rotateX(-Math.PI / 2), R.net, (x + y) / 2, gh, 0, det, { cast: false }), uv = top.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 42); }
  // stands with snowmen, snow heaps, benches for the shirts
  const fans = []; for (const s of [-1, 1]) for (const u of [-1, 1]) { const x0 = u > 0 ? 4 : -26, x1 = u > 0 ? 26 : -4; for (let k = 0; k < 3; k++) { const z = s * (Z + 2 + k * 1.3), h = 0.45 + k * 0.5; wall(x0, x1, 0, h, Math.min(z, z + s * 1.3), Math.max(z, z + s * 1.3), k % 2 ? R.steel : R.wood); bx(x0, x1, h, h + 0.05, z + s * 0.55 - 0.25, z + s * 0.55 + 0.25, u * s > 0 ? R.red : R.blue); for (let x = x0 + 0.7; x < x1 - 0.4; x += 1.05) if (rnd() < 0.62) fans.push([x + (rnd() - 0.5) * 0.3, h, z + s * 0.5, s > 0 ? 0 : Math.PI, rnd() * 6, 0.8 + rnd() * 0.35]); } }
  { const sm = mergeGeometries([fbPart(new THREE.SphereGeometry(0.36, 8, 6), 0xf2f6fc, 0, 0.3, 0), fbPart(new THREE.SphereGeometry(0.25, 8, 6), 0xf2f6fc, 0, 0.8, 0), fbPart(new THREE.SphereGeometry(0.18, 8, 6), 0xf2f6fc, 0, 1.16, 0), fbPart(new THREE.ConeGeometry(0.035, 0.2, 4).rotateX(-Math.PI / 2), 0xf07818, 0, 1.15, -0.24), fbPart(new THREE.OctahedronGeometry(0.03), 0x181818, -0.06, 1.21, -0.16), fbPart(new THREE.OctahedronGeometry(0.03), 0x181818, 0.06, 1.21, -0.16), fbPart(new THREE.TorusGeometry(0.17, 0.05, 4, 9).rotateX(Math.PI / 2), 0xd8242c, 0, 1, 0)]); const o = FB.fans = dyn(new THREE.InstancedMesh(sm, R.body, fans.length)); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 34); o.castShadow = false; det.add(o); FB.fanL = fans; det.add(dyn(hatShoal(o, 0, 1.28, 0, 0.17))); }
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) { const q = sph(1, R.snow, s * (X + 1.6 + rnd()), 0, -15 + i * 5 + rnd() * 2, det, { cast: false }); q.scale.set(1.2 + rnd(), 0.6 + rnd() * 0.7, 1.8 + rnd()); } const w = s < 0 ? R.red : R.blue; for (const u of [-1, 1]) { mesh(new THREE.PlaneGeometry(3.2, 0.8).rotateY(u > 0 ? Math.PI : 0), s < 0 ? R.s_red : R.s_blue, s * 3.7, 2, u * (Z - 0.12), det, { cast: false }); bx(s * 3.7 - 1.3, s * 3.7 + 1.3, 0.4, 0.48, u * (Z - 0.55) - 0.2, u * (Z - 0.55) + 0.2, w); for (const k of [-1, 1]) bx(s * 3.7 + k * 1.1 - 0.05, s * 3.7 + k * 1.1 + 0.05, 0, 0.4, u * (Z - 0.55) - 0.16, u * (Z - 0.55) + 0.16, R.steel); } }
  // floodlights
  for (const s of [-1, 1]) for (const u of [-1, 1]) { const x = s * (X - 5), z = u * (Z + 7); const p = cyl(0.13, 0.22, 13, R.steel, x, 6.5, z, det, 10); p.castShadow = false; solid(x - 0.2, x + 0.2, 0, 13, z - 0.2, z + 0.2, { car: true }); const h = group(x, 13, z, Math.atan2(-x * 0.5, -z), det); h.rotation.order = 'YXZ'; h.rotation.x = 0.55; box(3.2, 1.5, 0.2, R.dark, 0, 0, 0, h, { cast: false }); for (let i = 0; i < 8; i++) mesh(new THREE.CircleGeometry(0.27, 16), R.lamp, -1.17 + (i % 4) * 0.78, i > 3 ? 0.36 : -0.36, 0.12, h, { cast: false }); light(x * 0.62, 10.5, z * 0.5, 0xfff2dc, 420, 46).hi = 16; }
  // the scoreboard over the far stand
  { const c = document.createElement('canvas'); c.width = 768; c.height = 224; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: tx }); bendMat(m); FB.sb = { c, tx, s: '' }; for (const x of [-4, 4]) { bx(x - 0.12, x + 0.12, 0, 6, -Z - 7.1, -Z - 6.9, R.steel); } bx(-5, 5, 5, 8, -Z - 7.2, -Z - 6.8, R.dark); mesh(new THREE.PlaneGeometry(9.6, 2.8), m, 0, 6.5, -Z - 6.78, det, { cast: false }); }
  // the wire and the nets are transparent, so bakeStatic leaves them alone: one mesh for each by hand
  for (const mt of [R.mesh, R.net]) { const L = det.children.filter(o => o.isMesh && o.material === mt && !o.userData.dyn); for (const o of L) { o.updateMatrix(); o.geometry.applyMatrix4(o.matrix); det.remove(o); } mesh(mergeGeometries(L.map(o => o.geometry)), mt, 0, 0, 0, det, { cast: false }); L.forEach(o => o.geometry.dispose()); }
  bakeStatic(det); FB.near = g.children.length; fbFigures(g, R); FB.near = g.children.slice(FB.near).concat(det.children.filter(o => [R.mesh, R.net, R.s_gate, R.s_red, R.s_blue, R.red, R.blue].includes(o.material))); bendTree(g); FB.bm = dyn(mesh(new THREE.SphereGeometry(FP.r, 28, 20), R.ball, 0, 0, 0, g)); FB.bm.frustumCulled = false; FB.arrow = dyn(mesh(new THREE.ConeGeometry(0.16, 0.34, 4).rotateX(Math.PI), R.aim, 0, 0, 0, g, { cast: false })); FB.aim = dyn(mesh(new THREE.PlaneGeometry(0.22, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5), R.aim, 0, 0.07, 0, g, { cast: false }));
  FB.body = parkBody(F); SPIN.push(F); fbReset(); fbFans(0);
}
function fbFans(k) { const o = FB.fans; FB.fanL.forEach(([x, y, z, a, ph, s], i) => { _fbs.setScalar(s); fbM(_fba, x, y + (k ? Math.abs(Math.sin(TT * 6 + ph)) * 0.4 * k : 0), z, 0, a + Math.sin(TT * 1.3 + ph) * 0.12, Math.sin(TT * 2 + ph) * (0.03 + k * 0.1)); o.setMatrixAt(i, _fba); }); _fbs.set(1, 1, 1); o.instanceMatrix.needsUpdate = true; }

// ---------- the match ----------
const fbHome = (B) => { const s = -fbDir(B.team); return B.role ? [s * (B.role === 1 ? 7 : 13), B.role === 1 ? -6 : 6] : [s * (FP.L - 0.8), 0]; };
function fbReset() { const b = FB.b; b.x = b.z = b.vx = b.vy = b.vz = 0; b.y = 0.6; FB.h = 0; FB.save = false; FB.q = null; FB.ch = 0; for (const B of FB.bots) { [B.x, B.z] = fbHome(B); B.nx = B.x; B.nz = B.z; B.a = B.na = -fbDir(B.team) * Math.PI / 2; B.v = 0; B.hold = 0; B.dive = 0; } }
const fbHumans = (team) => (FB.me === team ? 1 : 0) + evFriends().filter(P => P.ride && P.ride[0] === 'f' && P.ride[1] === team).length;
const fbWhistle = (n = 1) => { for (let i = 0; i < n; i++) { tone(2350, i === n - 1 ? 0.5 : 0.16, 0.05, 'square', i * 0.24); tone(2480, i === n - 1 ? 0.5 : 0.16, 0.04, 'square', i * 0.24); } };
function fbGo(st, T, s) {
  if (s && s[5]) fbNet(s[5]); const was = FB.st; FB.st = st; FB.t = 0; FB.T = T; const F = FB.F;
  if (st === 'kick') { fbReset(); FB.beep = -1; if (FB.me) { const L = [NET.me && NET.room ? NET.me.id : 0, ...evFriends().filter(P => P.ride && P.ride[0] === 'f' && P.ride[1] === FB.me).map(P => P.id)].sort((a, b) => a - b), i = Math.max(0, L.indexOf(NET.me && NET.room ? NET.me.id : 0)); fbPut(-fbDir(FB.me) * (3.2 + i * 2.5), [0, 5, -5, 9][i % 4], -fbDir(FB.me) * Math.PI / 2); } }
  else if (st === 'play') fbWhistle();
  else if (st === 'goal') { FB.cheer = 1; FB.h = 0; const mine = FB.me && FB.last === FB.me; if (FB.me || !FB.m) toast(t(!FB.m ? 'foot.goal' : mine ? 'foot.goal_we' : 'foot.goal_they', { a: FB.sc[0], b: FB.sc[1] }), 3); fbWhistle(2); noiseBurst(1.8, 900, 0.5, 0.35, 'bandpass'); const x = F.x + (FB.b.x > 0 ? 1 : -1) * FP.L; for (const u of [-1, 1]) burst(x, 2.6, F.z + u * 3.4, 26, 'spark', 1.4); }
  else if (st === 'over') { fbWhistle(3); FB.cheer = 1; if (FB.me) { const a = FB.sc[FB.me - 1], b = FB.sc[2 - FB.me]; toast(t(a > b ? 'foot.win' : a < b ? 'foot.lose' : 'foot.draw', { a: FB.sc[0], b: FB.sc[1] }), 6); if (a > b) { parkWon(FB, 'brezh.football.v1'); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 0.1, 'triangle', 0.7 + i * 0.13)); for (let i = 0; i < 4; i++) setTimeout(() => { if (!paused && !MAD.mode) fwBurst(F.x + R_(24), 32 + R_(5), F.z + R_(14), 'peony'); }, 500 + i * 600); } } }
  else if (st === 'idle' && was !== 'idle') { FB.m = 0; if (FB.me) fbLeave(true); fbReset(); }
}
function fbPut(x, z, yaw) { PL.x = FB.F.x + x; PL.z = FB.F.z + z; PL.y = 0; PL.vx = PL.vz = PL.vy = 0; PL.yaw = yaw; PL.pitch = 0; PL.ground = true; PL.eye = EYE; }
function fbJoin(team) {
  if (FB.me) return; FB.me = team; FB.cool = 0; FB.ch = 0; if (DRIVE.car) exitCar(); questOffer('football'); toast(t(isTouch ? 'foot.help_touch' : 'foot.help'), 8); $('ballBtn').textContent = t('foot.kick'); $('altBtn').textContent = t('foot.pass');
  if (!FB.m || FB.st === 'over') { evClaim('ball'); FB.m = 1; FB.sc = [0, 0]; FB.clk = FP.len; fbGo('kick', 3.2); } else fbPut(-fbDir(team) * 9, 0, -fbDir(team) * Math.PI / 2);
}
function fbLeave(end) { if (!FB.me) return; FB.me = 0; if (FB.h === fbMe()) FB.h = 0; FB.ch = 0; $('altBtn').textContent = t('wpn.alt'); if (!end) { toast(t('foot.left'), 2.5); if (Math.hypot(PL.x - FB.F.x, PL.z - FB.F.z) < 40) fbPut(0, FP.Z - 2.5, Math.PI); } fbHud(); }
// what the owner tells the others
function fbGet() { const b = FB.b, s = []; for (const B of FB.bots) if (B.on) s.push(B.i, Math.round(B.x * 20), Math.round(B.z * 20), Math.round(B.a * 50), Math.round(B.v * 10), Math.round(B.dive * 10)); return [FB.m, FB.sc[0], FB.sc[1], r2(FB.clk), [b.x, b.y, b.z, b.vx, b.vy, b.vz].map(r2), FB.h, FB.last, s]; }
function fbNet(x) {
  const b = FB.b, p = x[4]; FB.m = x[0]; FB.sc = [x[1], x[2]]; if (Math.abs(FB.clk - x[3]) > 0.4) FB.clk = x[3]; FB.h = x[5]; FB.last = x[6];
  const lag = 0.06, e = [p[0] + p[3] * lag - b.x, p[1] - b.y, p[2] + p[5] * lag - b.z]; if (Math.hypot(...e) > 6) { b.x += e[0]; b.y += e[1]; b.z += e[2]; FB.err = [0, 0, 0]; } else FB.err = e; b.vx = p[3]; b.vy = p[4]; b.vz = p[5];
  const s = x[7] || []; for (let i = 0; i + 5 < s.length; i += 6) { const B = FB.bots[s[i] - 1]; if (!B) continue; B.nx = s[i + 1] / 20; B.nz = s[i + 2] / 20; B.na = s[i + 3] / 50; B.v = s[i + 4] / 10; B.dive = s[i + 5] / 10; if (Math.hypot(B.nx - B.x, B.nz - B.z) > 5) { B.x = B.nx; B.z = B.nz; } }
}
function fbShot(vx, vy, vz, by) { const b = FB.b; b.vx = vx; b.vy = vy; b.vz = vz; b.y = Math.max(b.y, FP.r); FB.h = 0; FB.save = false; FB.lastBy = by; noiseBurst(0.09, 220, 1.4, clamp(Math.hypot(vx, vz) / 30, 0.2, 0.7), 'lowpass'); tone(110, 0.07, 0.12, 'sine'); }

// ---------- the player ----------
const fbOwn = () => FB.h === fbMe();
function fbNearBall(r) { const b = FB.b; return Math.hypot(FB.F.x + b.x - PL.x, FB.F.z + b.z - PL.z) < r && Math.abs(b.y - PL.y) < 1.9; }
const fbCan = () => FB.F.on && !MAD.mode && !DRIVE.car && !LOC.inSec && PL.y < 3 && (FB.me ? FB.st === 'play' : !FB.m && FB.st === 'idle');
// true: the button belongs to football now
function fbPress(kind) {
  if (!FB.me && !(fbCan() && (fbOwn() || fbNearBall(1.9)))) return false;
  if (paused) return true; if (kind === 'pass') { FB.q = { k: 'pass', t: 0.45, c: 0 }; fbKick(); } else FB.ch = 0.01; return true;
}
function fbUp() { if (!FB.ch) return false; FB.q = { k: 'shot', t: 0.45, c: clamp(FB.ch / 0.7, 0, 1) }; FB.ch = 0; fbKick(); return true; }
function fbKick() {
  const q = FB.q; if (!q || !fbCan() || !(fbOwn() || FB.cool <= 0 && fbNearBall(1.75) && !(FB.h && FB.h < 10 && FB.bots[FB.h - 1].role === 0))) return; FB.q = null; evClaim('ball'); const b = FB.b, m = mir(); let dx = -Math.sin(PL.yaw) * m, dz = -Math.cos(PL.yaw);
  FB.cool = 0.4; FB.kickT = 0; FB.last = FB.me || FB.last;
  if (q.k === 'pass') {
    let best = null, bs = 0.55; const T = [...FB.bots.filter(B => B.on && B.team === FB.me && B.role).map(B => [B.x, B.z]), ...evFriends().filter(P => P.ride && P.ride[0] === 'f' && P.ride[1] === FB.me).map(P => [P.pos.x - FB.F.x, P.pos.z - FB.F.z])];
    for (const [x, z] of T) { const a = x - b.x, c = z - b.z, d = Math.hypot(a, c), s = (a * dx + c * dz) / (d || 1) - d * 0.008; if (d > 2 && s > bs) { bs = s; best = [a / d, c / d, d]; } }
    if (best) { const v = clamp(6 + best[2] * 0.75, 8, 21); fbShot(best[0] * v, 1.2, best[1] * v, 0); } else fbShot(dx * 11, 6.2, dz * 11, 0); return;
  }
  // a little help: a shot that is almost on target goes on target
  if (FB.me) { const gx = fbDir(FB.me) * FP.L - b.x, d = Math.hypot(gx, b.z), at = dz / (Math.abs(dx) || 1e-6) * Math.abs(gx) + b.z; if (dx * gx > 0 && d < 26 && Math.abs(at) < FP.gw + 3) { const z = clamp(at, -FP.gw + 0.5, FP.gw - 0.5) - b.z, l = Math.hypot(gx, z); dx = gx / l; dz = z / l; } }
  const v = 13 + 13 * q.c, el = clamp(PL.pitch * 0.9 + 0.12 + q.c * 0.08, 0.03, 0.85); fbShot(dx * v * Math.cos(el), v * Math.sin(el), dz * v * Math.cos(el), 0);
}
function fbTouch(dt) {
  FB.cool -= dt; FB.kickT += dt; if (FB.ch) FB.ch += dt; if (FB.q && (FB.q.t -= dt) < 0) FB.q = null; if (!fbCan()) return; const b = FB.b, F = FB.F, x = PL.x - F.x, z = PL.z - F.z, m = mir(), dx = -Math.sin(PL.yaw) * m, dz = -Math.cos(PL.yaw), own = fbOwn();
  if (Math.abs(x) > FP.X || Math.abs(z) > FP.Z) { if (own) FB.h = 0; return; }
  if (!own && FB.cool <= 0 && b.y < 1.1 && Math.hypot(b.x - x, b.z - z) < 1.05) {
    const B = FB.h && FB.h < 10 ? FB.bots[FB.h - 1] : null, P = FB.h >= 10 ? evPl(FB.h - 10) : null; if (B && (B.role === 0 || B.team === FB.me && B.hold < 1.2) || P && P.ride && P.ride[1] === FB.me && FB.me) return;
    evClaim('ball'); FB.h = fbMe(); FB.last = FB.me || FB.last; FB.press = 0; noiseBurst(0.05, 260, 1.2, 0.2, 'lowpass'); if (B) { B.hold = 0; B.stun = 0.7; } parkTip(FB, 'dr', t(isTouch ? 'foot.tip_touch' : 'foot.tip'), 5);
  } else if (own) {
    const v = Math.hypot(PL.vx, PL.vz), r = 0.75 + v * 0.055, X = clamp(x + dx * r, -FP.X + 0.3, FP.X - 0.3), Z = clamp(z + dz * r, -FP.Z + 0.3, FP.Z - 0.3); b.vx = PL.vx + (X - b.x) * 9; b.vz = PL.vz + (Z - b.z) * 9; b.vy = Math.min(b.vy, 0); if (Math.hypot(b.x - x, b.z - z) > 2.6) FB.h = 0;
  }
  fbKick();
}

// ---------- the ball ----------
function fbBall(dt, own) {
  const b = FB.b, { L, gw, gh, r } = FP, hb = FB.h && FB.h < 10 ? FB.bots[FB.h - 1] : null;
  if (hb) { const s = hb.role ? 0.7 : 0.38, dx = -Math.sin(hb.a), dz = -Math.cos(hb.a), q = 1 - Math.exp(-dt * 16); b.x += (hb.x + dx * s - b.x) * q; b.z += (hb.z + dz * s - b.z) * q; b.y += ((hb.role ? r : 1.05) - b.y) * q; b.vx = dx * hb.v; b.vz = dz * hb.v; b.vy = 0; return; }
  for (let i = 0; i < 2; i++) {
    const h = dt / 2, px = b.x, pz = b.z; b.vy -= 9.8 * h; const dr = Math.exp(-h * (b.y > r + 0.03 ? 0.14 : 0.62)); b.vx *= dr; b.vz *= dr; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
    if (b.y < r) { b.y = r; if (b.vy < -1.2) { if (b.vy < -2.5) noiseBurst(0.05, 200, 1.2, clamp(-b.vy / 30, 0.05, 0.3), 'lowpass'); b.vy *= -0.62; b.vx *= 0.93; b.vz *= 0.93; } else b.vy = 0; if (Math.hypot(b.vx, b.vz) < 0.12) b.vx = b.vz = 0; }
    const X = FP.X - r - 0.1, Z = FP.Z - r - 0.1; if (Math.abs(b.x) > X) { b.x = Math.sign(b.x) * X; fbBang(b.vx); b.vx *= -0.6; } if (Math.abs(b.z) > Z) { b.z = Math.sign(b.z) * Z; fbBang(b.vz); b.vz *= -0.6; } if (b.y > 9) { b.y = 9; b.vy = Math.min(b.vy, 0); }
    // posts and the bar
    const s = Math.sign(b.x), R = r + 0.06; if (Math.abs(Math.abs(b.x) - L) < 0.6) {
      for (const u of [-1, 1]) if (b.y < gh) { const a = b.x - s * L, c = b.z - u * gw, d = Math.hypot(a, c); if (d < R && d > 1e-4) { const nx = a / d, nz = c / d, v = b.vx * nx + b.vz * nz; b.x = s * L + nx * R; b.z = u * gw + nz * R; if (v < 0) { b.vx -= 1.65 * v * nx; b.vz -= 1.65 * v * nz; fbPing(v); } } }
      if (Math.abs(b.z) < gw) { const a = b.x - s * L, c = b.y - gh, d = Math.hypot(a, c); if (d < R && d > 1e-4) { const nx = a / d, ny = c / d, v = b.vx * nx + b.vy * ny; b.x = s * L + nx * R; b.y = gh + ny * R; if (v < 0) { b.vx -= 1.65 * v * nx; b.vy -= 1.65 * v * ny; fbPing(v); } } }
    }
    const ax = Math.abs(b.x); if (ax > L && ax < L + 1.5 && Math.abs(b.z) < gw && b.y < gh) {
      if (Math.abs(px) <= L + r || FB.in) { FB.in = true; if (ax > L + 1.5 - r) { FB.bulge = [s, clamp(Math.abs(b.vx) / 26, 0.1, 0.7)]; b.x = s * (L + 1.5 - r); b.vx *= -0.08; b.vz *= 0.3; b.vy *= 0.4; } if (Math.abs(b.z) > gw - r) { b.z = Math.sign(b.z) * (gw - r); b.vz *= -0.2; } if (ax > L + r && own && (FB.st === 'play' || FB.st === 'idle')) { fbScored(s > 0 ? 1 : 2); return; } }
      else { b.x = px; b.z = pz; b.vx *= -0.4; b.vz *= -0.4; }
    } else FB.in = false;
  }
}
const fbBang = (v) => { if (Math.abs(v) > 3) noiseBurst(0.12, 140, 1.4, clamp(Math.abs(v) / 26, 0.08, 0.6), 'lowpass'); }, fbPing = (v) => { if (Math.abs(v) > 2) { tone(640, 0.5, clamp(Math.abs(v) / 90, 0.04, 0.2), 'triangle'); tone(1510, 0.3, 0.04, 'sine'); } };
function fbScored(team) { FB.last = team; FB.h = 0; if (FB.m) FB.sc[team - 1]++; fbGo('goal', FB.m ? 3.6 : 2.4); }

// ---------- the bots, run by the owner ----------
function fbAI(dt) {
  const b = FB.b, play = FB.st === 'play', F = FB.F; for (const team of [1, 2]) { const n = fbHumans(team); for (const B of FB.bots) if (B.team === team) B.on = B.role === 0 || !!FB.m && (n === 0 || n === 1 && B.role === 1); }
  const hum = (team) => { const o = []; if (FB.me === team) o.push([PL.x - F.x, PL.z - F.z]); for (const P of evFriends()) if (P.ride && P.ride[0] === 'f' && P.ride[1] === team) o.push([P.pos.x - F.x, P.pos.z - F.z]); return o; }, men = [0, 1, 2].map(k => k ? [...FB.bots.filter(B => B.on && B.team === k && B.role).map(B => [B.x, B.z]), ...hum(k)] : []);
  const hold = FB.h && FB.h < 10 ? FB.bots[FB.h - 1] : null, hp = FB.h >= 10 ? (FB.h === fbMe() ? FB.me : (evPl(FB.h - 10) || { ride: [0, 0] }).ride?.[1]) : 0, side = hold ? hold.team : hp || 0;
  const go = (B, x, z, sp) => { x = clamp(x, -FP.L, FP.L); z = clamp(z, -FP.W, FP.W); const a = x - B.x, c = z - B.z, d = Math.hypot(a, c), w = d < 0.25 ? 0 : Math.min(sp, d * 3); B.v += clamp(w - B.v, -14 * dt, 10 * dt); if (d > 0.05) { B.x += a / d * Math.min(d, B.v * dt); B.z += c / d * Math.min(d, B.v * dt); } if (B.v > 0.6 && B.role) B.a += angTo(B.a, Math.atan2(-a, -c)) * Math.min(1, dt * 9); else B.a += angTo(B.a, Math.atan2(-(b.x - B.x), -(b.z - B.z))) * Math.min(1, dt * 7); };
  for (const B of FB.bots) {
    if (!B.on) continue; const D = fbDir(B.team), mine = hold === B; B.k += dt; B.stun = Math.max(0, (B.stun || 0) - dt); B.cool = Math.max(0, (B.cool || 0) - dt); B.dive *= Math.exp(-dt * 3.2); if (!play && FB.st !== 'idle') { const [x, z] = FB.st === 'kick' ? fbHome(B) : [B.x, B.z]; go(B, x, z, 4); continue; }
    const db = Math.hypot(b.x - B.x, b.z - B.z);
    if (B.role === 0) {
      if (mine) { B.hold += dt; B.v = 0; B.a += angTo(B.a, -D * Math.PI / 2) * Math.min(1, dt * 6); if (B.hold > 1.3) { const T = (FB.m ? men[B.team] : []).filter(p => Math.hypot(p[0] - B.x, p[1] - B.z) > 6), p = T.length ? T[Math.random() * T.length | 0] : [B.x + D * 16, R_(8)], a = p[0] - B.x, c = p[1] - B.z, d = Math.hypot(a, c) || 1, v = clamp(7 + d * 0.5, 9, 17); B.hold = 0; B.cool = 1; B.k = 0; FB.last = B.team; fbShot(a / d * v, 4.5, c / d * v, B.i); } continue; }
      const gx = -D * (FP.L - 0.7), away = Math.abs(b.x - gx), rush = play && away < 6.5 && Math.abs(b.z) < 6 && !hold && !hp && Math.hypot(b.vx, b.vz) < 8; if (rush) go(B, b.x, b.z, 5.4); else go(B, gx + D * clamp(away * 0.05, 0, 1.6), clamp(b.z * clamp(7 / (away + 3), 0.12, 0.8), -FP.gw + 0.5, FP.gw - 0.5), 4.4);
      // a shot: one try for each
      const sp = Math.hypot(b.vx, b.vz), to = -D * b.vx > 0; if (!FB.h && B.cool <= 0 && b.y < 2.5) { const lat = b.z - B.z; if (sp < 7 && db < 0.95) { FB.h = B.i; B.hold = 0; } else if (to && !FB.save && Math.abs(b.x - B.x) < 0.3 + sp * 0.03 && Math.abs(lat) < 2.1) { FB.save = true; B.dive = clamp(lat * D * 0.8, -1, 1); if (Math.random() < clamp(1.12 - sp / 27 - Math.abs(lat) * 0.16, 0.12, 0.92)) { B.z += lat * 0.7; if (sp < 17) { FB.h = B.i; B.hold = 0; } else fbShot(-b.vx * 0.3, 3, b.vz * 0.4 + Math.sign(lat || 1) * 5, B.i); if (FB.me) toast(t('foot.save'), 1.4); } } }
      continue;
    }
    if (mine) {
      B.hold += dt; const gx = D * FP.L, dg = Math.hypot(gx - B.x, B.z); let opp = null, od = 99; for (const p of men[3 - B.team]) { const d = Math.hypot(p[0] - B.x, p[1] - B.z); if (d < od) { od = d; opp = p; } }
      let z = B.z * 0.6; if (opp && od < 5 && (opp[0] - B.x) * D > -0.5) z = B.z + (B.z > opp[1] ? 5 : -5); go(B, B.x + D * 6, z, 4.7); if (B.v > 1) FB.last = B.team;
      if (B.hold > 0.7 && (dg < 9 || dg < 16 && Math.random() < dt * 1.4)) { const e = 0.6 + dg * 0.09, tz = (Math.random() < 0.5 ? -1 : 1) * 2.1 + R_(e), a = gx - b.x, c = tz - b.z, d = Math.hypot(a, c), v = 13 + Math.random() * 6; B.hold = 0; B.cool = 0.7; B.k = 0; FB.last = B.team; fbShot(a / d * v, 1.5 + Math.random() * 3, c / d * v, B.i); }
      else if (B.hold > 0.6 && (od < 2.4 && Math.random() < dt * 2.4 || Math.random() < dt * 0.35)) { const T = men[B.team].filter(p => { const d = Math.hypot(p[0] - B.x, p[1] - B.z); return d > 4 && d < 20 && (p[0] - B.x) * D > -6; }); if (T.length) { const p = T[Math.random() * T.length | 0], a = p[0] + D * 1.5 - b.x, c = p[1] - b.z, d = Math.hypot(a, c), v = clamp(6 + d * 0.75, 8, 18); B.hold = 0; B.cool = 0.6; B.k = 0; fbShot(a / d * v, 1, c / d * v, B.i); } }
      continue;
    }
    const mates = FB.bots.filter(q => q.on && q.team === B.team && q.role), first = mates.every(q => q === B || Math.hypot(b.x - q.x, b.z - q.z) >= db);
    if (side !== B.team && first && !(hold && !hold.role)) { go(B, b.x + b.vx * 0.25, b.z + b.vz * 0.25, B.stun > 0 ? 1.5 : side ? 5.3 : 5.8); }
    else if (side === B.team) { const s = B.z >= 0 ? 1 : -1; go(B, b.x + D * (5 + B.role * 2), s * 7 + Math.sin(TT * 0.7 + B.i) * 2, 5); }
    else go(B, (b.x - D * FP.L) / 2 + D * 2 - D * B.role, b.z * 0.45 + (B.role === 1 ? -3 : 3), 5);
    // taking the ball: a free one at once, from somebody's feet after a short struggle
    if (play && db < 1.05 && b.y < 1.2 && B.cool <= 0 && B.stun <= 0) { if (!FB.h) { if (Math.hypot(b.vx, b.vz) < 13 || Math.random() < 0.25) { FB.h = B.i; B.hold = 0; } } else if (side && side !== B.team && !(hold && !hold.role)) { B.st = (B.st || 0) + dt; if (B.st > 0.55) { B.st = 0; if (hold) { hold.stun = 0.8; hold.hold = 0; } else if (fbOwn()) FB.cool = 0.9; FB.h = B.i; B.hold = 0; noiseBurst(0.08, 240, 1.3, 0.3, 'lowpass'); } } } else B.st = 0;
  }
  // nobody stands inside another
  const L = FB.bots.filter(B => B.on && B.role); for (const A of L) for (const p of [...L.filter(q => q !== A).map(q => [q.x, q.z]), ...hum(1), ...hum(2)]) { const a = A.x - p[0], c = A.z - p[1], d = Math.hypot(a, c); if (d < 0.7 && d > 1e-3) { A.x += a / d * (0.7 - d) * 0.5; A.z += c / d * (0.7 - d) * 0.5; } }
}

// ---------- hud, items, quest ----------
function fbHud() {
  if (!FB.el) { FB.el = document.createElement('div'); FB.el.id = 'fbHud'; FB.el.innerHTML = '<b class="r"></b><i></i><b class="b"></b><span></span><div><u></u></div>'; document.body.appendChild(FB.el); }
  const on = FB.F.on && !!FB.m && !!FB.g && Math.hypot(PL.x - FB.F.x, PL.z - FB.F.z) < 48 && !MAD.mode; FB.el.style.display = on ? 'flex' : 'none'; const s = `${Math.floor(Math.max(0, FB.clk) / 60)}:${String(Math.floor(Math.max(0, FB.clk) % 60)).padStart(2, '0')}`, k = `${FB.m}|${FB.sc}|${s}`;
  if (on) { const c = FB.el.children; if (FB.hk !== k) { c[0].textContent = t('foot.red'); c[1].textContent = `${FB.sc[0]} : ${FB.sc[1]}`; c[2].textContent = t('foot.blue'); c[3].textContent = s; } c[4].style.opacity = FB.ch > 0.08 ? 1 : 0; c[4].firstChild.style.width = clamp(FB.ch / 0.7, 0, 1) * 100 + '%'; }
  if (FB.hk !== k && FB.sb) { const { c, tx } = FB.sb, g = c.getContext('2d'); g.fillStyle = '#0a0d10'; g.fillRect(0, 0, 768, 224); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 40px sans-serif'; g.fillStyle = '#ff5a5a'; g.fillText(t('foot.red'), 170, 38); g.fillStyle = '#6aa0ff'; g.fillText(t('foot.blue'), 598, 38); g.font = '800 130px monospace'; g.fillStyle = '#ffb82e'; g.fillText(FB.m ? `${FB.sc[0]}:${FB.sc[1]}` : '-:-', 384, 118); g.font = '700 46px monospace'; g.fillStyle = '#ffe9b0'; g.fillText(FB.m ? s : t('foot.free'), 384, 200); tx.needsUpdate = true; }
  FB.hk = k;
}
const FB_IT = { red: { label: () => t(FB.m && FB.st !== 'over' ? 'foot.i_red_in' : 'foot.i_red'), act: () => fbJoin(1) }, blue: { label: () => t(FB.m && FB.st !== 'over' ? 'foot.i_blue_in' : 'foot.i_blue'), act: () => fbJoin(2) } };
function fbItem() { if (!FB.F.on || FB.me || MAD.mode || DRIVE.car || LOC.inSec) return null; const z = (PL.z > FB.F.z ? 1 : -1) * (FP.Z - 0.6); return parkItem(FB.F, [[FB_IT.red, -3.7, 0, z, 2.7], [FB_IT.blue, 3.7, 0, z, 2.7]]); }
function fbGoal() { const N = footNear(PL.x, PL.z); if (!N || FB.me) return FB.me ? null : N; return { x: N.x - 3.7, y: 0, z: N.z + FP.Z - (N.d < 45 ? 0.6 : -2) }; }

// ---------- every frame ----------
function fbTick(dt) {
  const me = DRIVE.car ? DRIVE.car.b.position : PL, F = FB.F; FB.tm -= dt; if (FB.tm <= 0) { FB.tm = 0.8; FB.at = MAD.mode ? null : footNear(me.x, me.z, 5); if (FB.at && FB.at.d < 320) { fbBuild(); if (FB.key !== FB.at.k) { FB.key = FB.at.k; F.x = FB.at.x; F.z = FB.at.z; if (FB.me) fbLeave(); FB.m = 0; FB.st = 'idle'; fbReset(); parkMoveBody(FB.body, F, true); FB.g.position.set(F.x, 0, F.z); } } }
  if (!FB.bc) FB.bc = parkBeacon(t('foot.letter'), 0xf4f0c0, '#1c7a34'); FB.bc.tick(me, FB.at); if (!FB.g) return;
  const d = FB.at ? Math.hypot(me.x - F.x, me.z - F.z) : 1e9; FB.g.visible = !!FB.at && !MAD.mode && d < 300; F.on = FB.g.visible && d < 85; for (const o of FB.near) o.visible = d < 95; FB.bm.visible = d < 95; FB.fans.visible = d < 130; if (!F.on) { if (FB.me) fbLeave(true); if (FB.m) { FB.m = 0; FB.st = 'idle'; fbReset(); } fbHud(); return; }
  for (const L of FB.lights) L.l.intensity = L.max * (isDay() ? 0.05 : 1); if (POST.n % 2 === 0) SKY.dl.shadow.needsUpdate = true;
  if (!FB.said && d < 40 && !LOC.inSec) { FB.said = true; questOffer('football'); toast(t('foot.hello'), 6); }
  if (FB.me && (d > 46 || DRIVE.car || LOC.inSec)) fbLeave();
  const guest = evGuest('ball'), own = !guest; FB.t += dt; fbTouch(dt);
  if (FB.st === 'play' && FB.clk > 0) FB.clk -= dt;
  if (guest) { for (const team of [1, 2]) { const n = fbHumans(team); for (const B of FB.bots) if (B.team === team) B.on = B.role === 0 || !!FB.m && (n === 0 || n === 1 && B.role === 1); } const q = 1 - Math.exp(-dt * 11); for (const B of FB.bots) { B.x += (B.nx - B.x) * q; B.z += (B.nz - B.z) * q; B.a += angTo(B.a, B.na) * q; B.k += dt; } }
  else { fbAI(dt); if (FB.m && !fbHumans(1) && !fbHumans(2)) { fbGo('idle', 0); } else if (FB.st === 'kick' && FB.t >= FB.T) fbGo('play', 0); else if (FB.st === 'goal' && FB.t >= FB.T) { if (!FB.m) { fbReset(); FB.st = 'idle'; FB.t = 0; } else if (Math.max(...FB.sc) >= FP.max || FB.clk <= 0) fbGo('over', 7); else fbGo('kick', 2.6); } else if (FB.st === 'play' && FB.clk <= 0) fbGo('over', 7); else if (FB.st === 'over' && FB.t >= FB.T) fbGo('idle', 0); }
  if (FB.st === 'kick') { const n = Math.ceil(FB.T - FB.t); if (n !== FB.beep && n > 0) { FB.beep = n; tone(n > 1 ? 520 : 780, 0.12, 0.08, 'square'); } }
  const b = FB.b, px = b.x, pz = b.z; if (FB.st !== 'kick') fbBall(dt, own); else { b.x = b.z = 0; b.y += (FP.r - b.y) * Math.min(1, dt * 8); b.vx = b.vy = b.vz = 0; }
  if (guest) { const q = Math.min(1, dt * 9), e = FB.err; b.x += e[0] * q; b.y = Math.max(FP.r, b.y + e[1] * q); b.z += e[2] * q; e[0] *= 1 - q; e[1] *= 1 - q; e[2] *= 1 - q; }
  // what is seen
  const M = FB.bm, mx = b.x - px, mz = b.z - pz, ml = Math.hypot(mx, mz); M.position.set(b.x, b.y + 0.045, b.z); if (ml > 1e-5) M.quaternion.premultiply(_fbq.setFromAxisAngle(_fbp.set(mz / ml, 0, -mx / ml), ml / FP.r));
  for (const n of [FB.n0, FB.n1]) { const s = Math.sign(n.userData.x); if (FB.bulge && FB.bulge[0] === s) { n.position.x = n.userData.x + s * FB.bulge[1] * 0.5; FB.bulge[1] *= Math.exp(-dt * 5); if (FB.bulge[1] < 0.01) FB.bulge = null; } else n.position.x = n.userData.x; }
  const V = FB.V, joy = FB.st === 'goal' || FB.st === 'over'; let rn = 0; const ring = (x, z, c) => { _fba.makeTranslation(x, 0.075, z); V.ring.setMatrixAt(rn, _fba); V.ring.setColorAt(rn++, _fbC.setHex(c)); };
  for (const B of FB.bots) { B.ph += B.v * dt * 2.1; fbPose(B.i, B.on, B.x, 0.045, B.z, B.a, B.ph, B.v, B.role ? FB_COL[B.team] : B.team === 1 ? 0xf0a818 : 0x28a060, B.k, B.dive, joy && FB.last === B.team ? 1 : 0); if (B.on && FB.m) ring(B.x, B.z, FB_COL[B.team]); }
  const v = Math.hypot(PL.vx, PL.vz); FB.ph += v * dt * 2; if (FB.me) { const mv = v > 0.6 && FB.kickT > 0.3 ? Math.atan2(-PL.vx, -PL.vz) : PL.yaw; FB.a = (FB.a || 0) + angTo(FB.a || 0, mv) * Math.min(1, dt * 12); ring(PL.x - F.x, PL.z - F.z, 0xffe060); }
  fbPose(0, !!FB.me, PL.x - F.x, PL.y + 0.045, PL.z - F.z, FB.a || 0, FB.ph, v, FB_COL[FB.me], FB.kickT, 0, joy && FB.last === FB.me ? 1 : 0);
  for (const P of evFriends()) if (P.ride && P.ride[0] === 'f') ring(P.pos.x - F.x, P.pos.z - F.z, FB_COL[P.ride[1]]);
  V.ring.count = rn; for (const k in V) { V[k].instanceMatrix.needsUpdate = true; if (V[k].instanceColor) V[k].instanceColor.needsUpdate = true; }
  FB.arrow.visible = !!FB.me; FB.arrow.position.set(b.x, b.y + 0.75 + Math.sin(TT * 5) * 0.08, b.z); FB.arrow.rotation.y = TT * 2; FB.aim.visible = !!FB.me && fbOwn(); if (FB.aim.visible) { FB.aim.position.set(b.x, 0.08, b.z); FB.aim.rotation.y = PL.yaw; FB.aim.scale.z = 1.5 + clamp(FB.ch / 0.7, 0, 1) * 4; }
  FB.cheer = Math.max(0, FB.cheer - dt * 0.25); if (d < 60 && (POST.n % 3 === 0 || FB.cheer > 0)) fbFans(FB.cheer > 0 ? 1 : 0); fbHud();
  // the camera stands behind the player, so that the ball at the feet is seen
  if (FB.me && !paused) { const s = Math.sin(PL.yaw), c = Math.cos(PL.yaw), p = clamp(PL.pitch, -0.6, 0.5), D = 4.4; camera.position.set(clamp(PL.x + s * D, F.x - FP.X - 5, F.x + FP.X + 5), PL.y + clamp(2.75 - p * 2.6, 1.1, 5), PL.z + c * D); camera.rotation.set(p * 0.8 - 0.2, PL.yaw, 0); }
}
