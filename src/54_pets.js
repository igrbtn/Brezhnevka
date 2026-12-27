// ===== pets: stray cats and dogs of the home yard. Come up slowly, feed three times, and the animal is yours: =====
// it follows everywhere, waits when told, a dog fetches snowballs, digs up treasures and bites monsters, a cat brings gifts.
// One material for all: the fur pattern is painted into vertex colours, so an animal is one mesh per moving joint.
const PET_KEY = 'brezh.pets.v1', PET_NEED = 3, PET_MAX = 9;
const PETS = [
  { id: 'murka', cat: true, base: 0x8d8a86, mark: 0x4a4744, belly: 0xe8e4de, pat: 'tabby', eye: 0x8fc43a, s: 1.25, at: [47, 45] },
  { id: 'ryzhik', cat: true, base: 0xe08a3a, mark: 0xb85a1c, belly: 0xfaf0e2, pat: 'tabby', eye: 0xd8a020, s: 1.3, at: [62, 52] },
  { id: 'ugolek', cat: true, base: 0x26262c, mark: 0x26262c, belly: 0xf0f0f0, pat: 'socks', eye: 0xf0c020, s: 1.2, at: [32, 50] },
  { id: 'sharik', base: 0xf0ebe2, mark: 0x7a4a28, belly: 0xffffff, pat: 'patch', eye: 0x4a2c14, s: 1, leg: 0.17, L: 0.27, R: 0.125, ear: 'flop', tail: 'up', at: [56, 44] },
  { id: 'polkan', base: 0xb8803e, mark: 0x2a2220, belly: 0xd8b078, pat: 'saddle', eye: 0x3a2010, s: 1.12, leg: 0.24, L: 0.34, R: 0.145, ear: 'up', tail: 'down', at: [70, 47] },
  { id: 'belka', base: 0x6a7280, mark: 0x4a505c, belly: 0xf6f6f6, pat: 'husky', eye: 0x50b0f0, s: 1.08, leg: 0.21, L: 0.31, R: 0.145, ear: 'up', tail: 'curl', at: [38, 56] }
];
const PET = { list: [], food: 3, res: null, F: parkFrame(4), hearts: [], far: new Map(), sendT: 0, still: 0, lx: 0, lz: 0, sp: 0, said: {}, hov: null, balls: [], n: 0 };
const PET_SHOP = { x: 66, z: 41.2 };

// ---------- the model ----------
function petRes() {
  if (PET.res) return PET.res;
  const fur = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 170 + Math.random() * 85 | 0; g.strokeStyle = `rgba(${v},${v},${v},.5)`; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R_(2), y + 4 + Math.random() * 7); g.stroke(); } }, [2, 2]);
  const m = std({ map: fur, vertexColors: true, roughness: 0.85, emissive: 0xffffff, emissiveMap: fur, emissiveIntensity: 0.03 }), heart = canvasTex(64, 64, (q, w) => { q.clearRect(0, 0, w, w); q.fillStyle = '#ff4f86'; q.beginPath(); q.moveTo(32, 56); q.bezierCurveTo(-8, 28, 8, 2, 32, 20); q.bezierCurveTo(56, 2, 72, 28, 32, 56); q.fill(); });
  bendMat(m); return PET.res = { m, heart };
}
// parts of a joint are collected with a colour (a number or a function of the point) and merged into one mesh
function petKit() {
  const C = new THREE.Color(), J = new Map();
  const add = (j, g, col) => {
    const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { C.set(typeof col === 'function' ? col(p.getX(i), p.getY(i), p.getZ(i)) : col); a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; }
    q.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!J.has(j)) J.set(j, []); J.get(j).push(q); return q;
  };
  const tube = (j, rings, col, seg = 14) => { const t = new THREE.Group(), g = dinTube(rings, petRes().m, t, seg).geometry; return add(j, g, col); };
  const ball = (j, r, x, y, z, col, sx = 1, sy = 1, sz = 1) => add(j, new THREE.SphereGeometry(r, r > 0.05 ? 20 : 10, r > 0.05 ? 14 : 8).scale(sx, sy, sz).translate(x, y, z), col);
  const done = () => { for (const [j, L] of J) { const o = mesh(L.length > 1 ? mergeGeometries(L) : L[0], petRes().m, 0, 0, 0, j); o.frustumCulled = false; } };
  return { add, tube, ball, done };
}
// S is a line of PETS; the nose looks to +z, y = 0 is the ground
function petModel(S) {
  const K = petKit(), g = new THREE.Group(), cat = !!S.cat, leg = cat ? 0.115 : S.leg, L = cat ? 0.19 : S.L, R = cat ? 0.082 : S.R, hr = cat ? 0.088 : R * 0.82, Y = leg * 2 + R * 0.35, P = { g, Y, L, R, leg, hr, S, legs: [] }, pat = S.pat;
  // the pattern of the body: t runs along it from the tail (-1) to the chest (1), v from the belly (-1) to the back (1)
  const coat = (x, y, z) => { const t = z / L, v = y / R, w = Math.sin(x * 40) * 0.15;
    if (pat === 'tabby') return v < -0.55 ? S.belly : Math.sin(t * 11 + Math.abs(x) * 14) > 0.35 && v > -0.35 ? S.mark : S.base;
    if (pat === 'socks') return t > 0.75 && v < 0.2 ? S.belly : S.base;
    if (pat === 'patch') return Math.hypot(t - 0.35, v - 0.5 + w) < 0.5 || Math.hypot(t + 0.7, v - 0.6 + w) < 0.45 ? S.mark : S.base;
    if (pat === 'saddle') return v > 0.05 + w && t < 0.75 ? S.mark : v < -0.6 ? S.belly : S.base;
    return v < -0.15 + w ? S.belly : v > 0.65 ? S.mark : S.base; };
  const B = P.body = group(0, Y, 0, 0, g);
  K.tube(B, [[-L, 0, R * 0.72, R * 0.8], [-L * 0.55, 0, R * 0.98, R * 1.05], [0, -R * 0.04, R * (cat ? 1 : 0.92), R], [L * 0.6, 0, R, R * (cat ? 1.04 : 1.16)], [L, R * 0.28, R * 0.66, R * 0.76]], coat, 20);
  // neck and head
  const N = P.neck = group(0, R * 0.42, L * 0.9, 0, B), nk = cat ? 0.055 : R * 0.85, H = P.head = group(0, nk, nk * 0.75, 0, N), sn = cat ? 0.03 : hr * 0.95, face = pat === 'saddle' ? S.mark : S.belly;
  K.tube(N, [[-nk * 0.7, -nk * 0.7, R * 0.6, R * 0.68], [nk * 0.2, nk * 0.2, R * 0.55, R * 0.58], [nk * 0.9, nk, hr * 0.72, hr * 0.72]], pat === 'saddle' ? S.base : pat === 'husky' ? (x, y, z) => (z > y ? S.belly : S.base) : S.base, 14);
  const skull = (x, y, z) => { if (pat === 'tabby') return y > hr * 0.25 && Math.sin(x * 95) > 0.35 ? S.mark : y < -hr * 0.35 && z > 0 ? S.belly : S.base; if (pat === 'patch') return x > hr * 0.15 ? S.mark : S.base; if (pat === 'husky') return z > hr * 0.2 && (y < hr * 0.12 || Math.abs(Math.abs(x) - hr * 0.42) < hr * 0.2 && y < hr * 0.62) ? S.belly : S.base; if (pat === 'saddle') return z > hr * 0.45 && y < hr * 0.1 ? S.mark : S.base; return S.base; };
  K.ball(H, hr, 0, 0, 0, skull, cat ? 1.12 : 1, cat ? 0.96 : 0.95, cat ? 0.98 : 1.02);
  if (cat) for (const s of [-1, 1]) K.ball(H, 0.03, s * 0.024, -0.03, 0.075, S.belly, 1, 0.8, 0.9); else K.tube(H, [[hr * 0.3, -hr * 0.22, hr * 0.62, hr * 0.56], [hr * 0.9, -hr * 0.3, hr * 0.44, hr * 0.4], [hr * 0.75 + sn, -hr * 0.34, hr * 0.33, hr * 0.28]], face, 14);
  const nz = cat ? 0.104 : hr * 0.98 + sn, ny = cat ? -0.016 : -hr * 0.2; K.ball(H, cat ? 0.011 : hr * 0.17, 0, ny, nz, cat ? 0xe08a90 : 0x141214, 1.3, 0.9, 0.8);
  // eyes: iris, pupil, a glint; a cat has a slit
  const ex = hr * (cat ? 0.46 : 0.42), ey = hr * (cat ? 0.14 : 0.22), ez = hr * (cat ? 0.84 : 0.84), er = hr * (cat ? 0.215 : 0.17), lids = P.lids = group(0, 0, 0, 0, H);
  for (const s of [-1, 1]) {
    K.ball(H, er * 1.18, s * ex, ey, ez - er * 0.25, 0x17130f); K.ball(H, er, s * ex, ey, ez, S.eye); K.ball(H, er * 0.72, s * ex * 1.03, ey, ez + er * 0.5, 0x08080a, cat ? 0.42 : 0.85, 0.95, 0.75); K.ball(H, er * 0.24, s * ex * 1.03 + er * 0.25, ey + er * 0.4, ez + er * 0.92, 0xffffff);
    K.ball(lids, er * 1.28, s * ex, ey, ez + er * 0.06, pat === 'patch' && s > 0 ? S.mark : S.base, 1, 0.95, 1.05);
    const up = cat || S.ear === 'up', eh = hr * (cat ? 0.95 : 1), cone = (r, h, d) => new THREE.ConeGeometry(r, h, 12).scale(1, 1, 0.42).translate(0, h / 2, d);
    if (up) { const q = (o) => o.rotateZ(-s * (cat ? 0.32 : 0.16)).rotateX(-0.12).translate(s * hr * 0.6, hr * 0.62, -hr * 0.02); K.add(H, q(cone(hr * 0.42, eh, 0)), pat === 'saddle' ? S.mark : S.base); K.add(H, q(cone(hr * 0.28, eh * 0.78, hr * 0.12)), cat ? 0xe8a8a4 : S.belly); }
    else K.add(H, new THREE.SphereGeometry(hr * 0.5, 14, 10).scale(0.3, 1.15, 0.8).rotateZ(s * 0.28).translate(s * hr * 0.98, -hr * 0.05, -hr * 0.1), S.mark);
    if (cat) for (let i = -1; i < 2; i++) K.add(H, new THREE.CylinderGeometry(0.0009, 0.0014, 0.085, 4).rotateZ(Math.PI / 2 + s * i * 0.16).translate(s * 0.082, -0.03 + i * 0.01, 0.082), 0xffffff);
  }
  // the lower jaw with a tongue; dogs pant
  const J = P.jaw = group(0, cat ? -0.045 : -hr * 0.5, cat ? 0.05 : hr * 0.5, 0, H); if (cat) K.ball(J, 0.02, 0, 0, 0.02, S.belly, 1, 0.5, 1.2); else { K.tube(J, [[0, 0, hr * 0.36, hr * 0.16], [sn * 0.75, 0, hr * 0.27, hr * 0.11], [sn + hr * 0.1, hr * 0.02, hr * 0.16, hr * 0.08]], face === S.mark ? S.base : S.belly, 10); K.ball(J, hr * 0.2, 0, hr * 0.12, sn * 0.95, 0xe8607a, 0.9, 0.25, 1.9); }
  // the tail: two joints
  const T = P.t1 = group(0, R * 0.42, -L * 0.98, 0, B), tl = cat ? 0.17 : S.tail === 'down' ? L * 0.62 : L * 0.42, tr = cat ? 0.022 : R * (S.tail === 'curl' ? 0.38 : 0.26), tc = pat === 'tabby' ? (x, y, z) => (Math.sin(z * 90) > 0.2 ? S.mark : S.base) : pat === 'saddle' ? S.mark : S.base; K.tube(T, [[0.02, 0, tr * 1.1, tr * 1.1], [-tl * 0.5, 0, tr * 1.1, tr * 1.1], [-tl, 0, tr, tr]], tc, 10);
  const T2 = P.t2 = group(0, 0, -tl, 0, T); K.tube(T2, [[0.02, 0, tr, tr], [-tl * 0.5, 0, tr * (cat ? 0.95 : 1.15), tr * (cat ? 0.95 : 1.15)], [-tl, 0, tr * 0.5, tr * 0.5]], pat === 'socks' || pat === 'patch' || pat === 'husky' ? (x, y, z) => (z < -tl * 0.55 ? S.belly : tc) : tc, 10);
  // legs: front ones first
  const lr = cat ? 0.027 : R * 0.3, sock = pat === 'socks' || pat === 'husky' || pat === 'patch' ? S.belly : S.base;
  for (const [z, f] of [[L * 0.68, 1], [-L * 0.72, 0]]) for (const s of [-1, 1]) {
    const h = group(s * R * 0.52, -R * 0.35, z, 0, B); K.tube(h, [[f ? 0 : 0.01, R * 0.62, lr * 0.7, lr * 0.9], [f ? 0 : 0.01, R * 0.2, lr * (f ? 1.45 : 1.7), lr * (f ? 1.75 : 2.4)], [0, -leg * 0.4, lr * (f ? 1.15 : 1.35), lr * (f ? 1.25 : 1.7)], [0, -leg, lr, lr * 1.05]], pat === 'tabby' ? (x, y) => (Math.sin(y * 120) > 0.55 ? S.mark : S.base) : S.base, 10);
    const q = group(0, -leg, 0, 0, h); K.tube(q, [[0, 0.01, lr, lr * 1.05], [0, -leg * 0.55, lr * 0.85, lr * 0.85], [0.004, -leg + lr * 0.6, lr * 0.95, lr * 0.95]], sock, 10); K.ball(q, lr * 1.22, 0, -leg + lr * 0.62, lr * 0.55, sock, 1, 0.62, 1.35); P.legs.push({ h, q, f, s });
  }
  K.done();
  P.collar = mesh(new THREE.TorusGeometry(R * 0.62, R * 0.09, 8, 22).rotateX(Math.PI / 2 - 0.75), petBits().red, 0, nk * 0.35, nk * 0.3, N); { const b = sph(R * 0.14, petBits().gold, 0, -R * 0.3, R * 0.55, P.collar); b.frustumCulled = false; } P.collar.frustumCulled = false; P.collar.visible = false;
  P.toy = sph(cat ? 0.03 : 0.07, petBits().snow, 0, cat ? -0.05 : -hr * 0.42, nz + 0.03, H); P.toy.visible = false; if (!cat) P.stick = ppMouth(P);
  P.tongue = sph(cat ? 0.013 : hr * 0.12, petBits().tongue, 0.004, cat ? -0.044 : -hr * 0.5, cat ? 0.112 : hr, H); P.tongue.scale.set(1, 0.45, 2); P.tongue.visible = false;
  hat(H, 0, hr * 0.78, -hr * 0.05, hr * 0.62, -0.12, -0.1); P.lids.visible = false;
  g.traverse(o => { if (o.isMesh) o.castShadow = o.parent === B || o.parent === H; o.frustumCulled = false; }); g.scale.setScalar(S.s); bendTree(g); scene.add(g); return P;
}
function petBits() { return PET.bits || (PET.bits = { tongue: std({ color: 0xf07088, roughness: 0.5 }), red: std({ color: 0xd02030, roughness: 0.5, emissive: 0x300408 }), gold: std({ color: 0xffc648, metalness: 0.8, roughness: 0.3, emissive: 0x3a2404 }), snow: std({ color: 0xf4f8ff, roughness: 0.9 }), kibble: std({ color: 0x8a4a24, roughness: 0.9 }), bowl: std({ color: 0x2a7ac0, roughness: 0.4 }) }); }

// ---------- how it looks this moment: sit, lie, eat and pat go smoothly from 0 to 1 ----------
function petPose(A, dt) {
  const P = A.P, cat = !!P.S.cat, e = Math.min(1, dt * 7), k = clamp(A.v / 1.2, 0, 1), run = clamp((A.v - 2.2) / 3, 0, 1);
  for (const n of ['sit', 'lie', 'eat', 'pat']) A.k[n] += (((A.want === 'wash' ? 'sit' : A.want) === n || n === 'pat' && A.patT > 0 ? 1 : 0) - A.k[n]) * e;
  const { sit, lie, eat, pat } = A.k, tilt = -0.62 * sit; A.ph += A.v * dt / (P.leg * P.S.s) * 1.15;
  P.body.position.y = P.Y - P.leg * 0.42 * sit - (P.leg * 1.5) * lie + Math.abs(Math.sin(A.ph)) * P.leg * 0.16 * k + Math.sin(TT * 2.2 + A.i) * 0.0015; P.body.rotation.x = tilt + eat * 0.16 + run * Math.sin(A.ph) * 0.13; P.body.rotation.z = lie * (cat ? 0.12 : 0);
  for (const { h, q, f, s } of P.legs) {
    const u = A.ph + (run > 0.5 ? (f ? 0 : 2.6) + s * 0.25 : (f ? 0 : Math.PI) + (s > 0 ? Math.PI : 0)), sw = Math.sin(u) * (0.42 + run * 0.4) * k;
    if (f) { h.rotation.x = sw * (1 - sit) - tilt - lie * 1.35 - eat * 0.35; q.rotation.x = Math.max(0, -Math.cos(u)) * 0.8 * k + lie * 0.1 - eat * 0.1; } else { h.rotation.x = sw - sit * 0.78 - lie * 1.15; q.rotation.x = Math.max(0, -Math.cos(u)) * 0.9 * k + sit * 1.35 + lie * 1.2; }
  }
  const nod = Math.sin(TT * 9) * eat * 0.12, look = A.look || 0; P.neck.rotation.set(-tilt + eat * 1.25 + nod + lie * (A.nap ? 0.75 : 0.1), look * 0.5, 0); P.head.rotation.set(-eat * 0.35 - pat * 0.25, look * 0.5, pat * Math.sin(TT * 2.4) * 0.22);
  P.lids.visible = !!A.nap || pat > 0.5 || (TT * 0.31 + A.i * 0.37) % 1 < 0.035; P.jaw.rotation.x = A.bark > 0 ? 0.55 : cat ? (A.eatN ? 0.2 : 0) : eat > 0.4 ? Math.abs(Math.sin(TT * 11)) * 0.35 : 0.22 + Math.abs(Math.sin(TT * 7)) * 0.1 * (0.4 + run);
  const joy = A.tame ? 1 : A.trust * 0.3, wag = cat ? Math.sin(TT * 1.6 + A.i) * 0.3 : Math.sin(TT * (6 + joy * 9)) * (0.18 + joy * 0.45); const T = P.S.tail;
  if (cat) { P.t1.rotation.set(sit > 0.5 || lie > 0.5 ? 0.3 - tilt : 0.35 + joy * 0.85, wag * 0.6, 0); P.t2.rotation.set(0.25 + joy * 0.3, wag * 1.2 + (sit + lie) * 0.9, 0); } else { P.t1.rotation.set(T === 'curl' ? 1.7 : T === 'up' ? 0.95 : -0.6 + joy * 0.5, wag, 0); P.t2.rotation.set(T === 'curl' ? 1.9 : T === 'up' ? 0.5 : 0.35, wag * 0.6, 0); }
  ppPose(A, dt); P.collar.visible = !!A.tame; P.g.position.set(A.x, A.y + (A.hop || 0), A.z); P.g.rotation.y = A.a;
}

// ---------- sounds: a voice that slides between pitches, quieter with distance ----------
function petTone(pts, gain, type, f = 1400) {
  const c = audio(); if (!c || gain < 0.004) return; const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(), T = c.currentTime + 0.01, end = pts[pts.length - 1][0]; o.type = type; l.type = 'bandpass'; l.Q.value = 0.8; l.frequency.value = f;
  o.frequency.setValueAtTime(pts[0][1], T); for (const [a, h] of pts.slice(1)) o.frequency.linearRampToValueAtTime(h, T + a); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(gain, T + end * 0.2); g.gain.setValueAtTime(gain, T + end * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, T + end); o.connect(l).connect(g).connect(AU.master); o.start(T); o.stop(T + end + 0.05);
}
function petVoice(A, k) {
  const v = clamp(1 - Math.hypot(A.x - PL.x, A.z - PL.z) / 26, 0, 1) ** 1.5, p = 1 + (A.i % 3 - 1) * 0.12; if (v < 0.02) return; A.bark = 0.22;
  if (k === 'purr') { for (let i = 0; i < 5; i++) setTimeout(() => { if (!paused) noiseBurst(0.2, i % 2 ? 95 : 120, 3, 0.3 * v, 'lowpass'); }, i * 210); A.bark = 0; }
  else if (A.S.cat) petTone([[0, 520 * p], [0.12, 860 * p], [0.3, 760 * p], [k === 'long' ? 0.75 : 0.45, 480 * p]], 0.28 * v, 'sawtooth');
  else for (let i = 0; i < (k === 'long' ? 3 : 1); i++) setTimeout(() => { if (paused) return; A.bark = 0.16; petTone([[0, 330 * p], [0.04, 460 * p], [0.15, 210 * p]], 0.4 * v, 'sawtooth', 900); noiseBurst(0.1, 900, 1, 0.16 * v); }, i * 260);
}
function petHeart(A, n = 1) {
  for (let i = 0; i < n; i++) { let s = PET.hearts.find(q => !q.visible); if (!s) { if (PET.hearts.length > 23) return; s = new THREE.Sprite(new THREE.SpriteMaterial({ map: petRes().heart, transparent: true, depthWrite: false })); scene.add(s); PET.hearts.push(s); }
    s.visible = true; s.userData.t = -i * 0.07; s.position.set(A.x + R_(0.25), A.y + 0.45 * A.S.s + Math.random() * 0.2, A.z + R_(0.25)); }
}

// ---------- the brain ----------
function petSave() { try { localStorage.setItem(PET_KEY, JSON.stringify({ t: PET.list.filter(A => A.tame).map(A => A.S.id), food: PET.food })); } catch (e) { /* private mode */ } }
function petGo(A, st, want) { A.st = st; A.t = 0; A.want = want; A.nap = false; }
const petFree = (x, z, y) => !solidAt(x, z, y) && Math.abs(groundAt(x, z, y + 0.3) - y) < 0.6;
// a step towards (x, z), sliding along what is in the way; false when it cannot
function petWalk(A, x, z, sp, dt) {
  const dx = x - A.x, dz = z - A.z, d = Math.hypot(dx, dz) || 0.01, s = Math.min(d, sp * dt), ux = dx / d, uz = dz / d;
  for (const k of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
    const c = Math.cos(k), n = Math.sin(k), a = ux * c - uz * n, b = ux * n + uz * c, X = A.x + a * s, Z = A.z + b * s; if (blockedAt(X, Z, A.y, A.x, A.z)) continue; const y = groundAt(X, Z, A.y + 0.35); if (A.y - y > 1.3) continue;
    A.x = X; A.z = Z; A.gy = y; A.v += (sp - A.v) * Math.min(1, dt * 8); A.a += angTo(A.a, Math.atan2(a, b)) * Math.min(1, dt * 9); A.stuck = Math.max(0, A.stuck - dt * (k ? 0 : 1)); if (k) A.stuck += dt * 0.6; return true;
  }
  A.stuck += dt; return false;
}
function petBeside(A) { // out of sight behind the player if there is room
  const f = [2.6, 2, -2, 1.5, -1.5, 0.8, -0.8, 0].map((k, i) => [PL.x - Math.sin(PL.yaw + k + A.i * 0.2) * (1.3 + (i ? 0 : 0.4)), PL.z - Math.cos(PL.yaw + k + A.i * 0.2) * (1.3 + (i ? 0 : 0.4))]).find(([x, z]) => !blockedAt(x, z, PL.y, PL.x, PL.z) && Math.abs(groundAt(x, z, PL.y + 0.3) - PL.y) < 0.7);
  if (!f) return false; [A.x, A.z] = f; A.y = A.gy = groundAt(f[0], f[1], PL.y + 0.3); A.stuck = 0; A.v = 0; burst(A.x, A.y + 0.2, A.z, 8, 'snow', 0.5); return true;
}
const petStar = (n) => { QST.stars += n; questSave(); questHud(); };
function petFeed(A) {
  if (PET.food <= 0) { toast(t('pets.no_food'), 4); return; }
  PET.food--; petSave(); const fx = Math.sin(A.a), fz = Math.cos(A.a); A.bowl = { x: A.x + fx * 0.42 * A.S.s, z: A.z + fz * 0.42 * A.S.s }; petGo(A, 'eat', 'eat'); A.v = 0; noiseBurst(0.25, 2600, 2, 0.12);
}
function petTame(A, quiet) {
  A.tame = true; A.trust = PET_NEED; petGo(A, 'follow'); A.giftT = 60 + Math.random() * 60; PET.n = PET.list.filter(q => q.tame).length; if (quiet) return;
  petSave(); petHeart(A, 14); petVoice(A, 'long'); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 0.09, 'triangle', i * 0.12)); toast(t(A.S.cat ? 'pets.tame_cat' : 'pets.tame_dog', { name: t(`pets.${A.S.id}`) }), 7);
}
// what "use" does now: feed a stray, stroke your own, then "wait here", then "come along"
const PET_IT = {
  label: () => { const A = PET.hov, name = t(`pets.${A.S.id}`); return !A.tame ? t('pets.i_feed', { name, n: PET.food }) : A.st === 'stay' ? t('pets.i_come', { name }) : A.patT > 0 ? t('pets.i_stay', { name }) : t('pets.i_pat', { name }); },
  act: () => { const A = PET.hov; if (!A) return; if (!A.tame) { if (A.st !== 'eat') petFeed(A); } else if (A.st === 'stay') { petGo(A, 'follow'); petVoice(A); } else if (A.patT > 0) { petGo(A, 'stay', 'sit'); A.patT = 0; petVoice(A); } else { A.patT = 3.5; A.v = 0; petHeart(A, 5); petVoice(A, A.S.cat ? 'purr' : undefined); } }
};
const PET_SHOP_IT = { label: () => t('pets.i_shop', { n: PET.food, m: PET_MAX }), act: () => { PET.food = PET_MAX; petSave(); toast(t('pets.shop'), 4); tone(1046, 0.12, 0.08, 'triangle'); tone(1318, 0.2, 0.08, 'triangle', 0.1); } };
const petAway = () => !!(DRIVE.car || SEA.wet || SEA.ride || GNT.ride || FB.me || MAD.mode && MAD.mode !== 'metro' || WEIRD.ride) || pirBusy() || parkBusy();
function petItem() {
  if (petAway()) return null; let b = null, bd = 2.3; const fx = -Math.sin(PL.yaw) * mir(), fz = -Math.cos(PL.yaw);
  for (const A of PET.list) { if (!A.P || !A.P.g.visible || A.st === 'flee' || A.st === 'eat' || Math.abs(A.y - PL.y) > 1.4) continue; const x = A.x - PL.x, z = A.z - PL.z, d = Math.hypot(x, z), q = A.tame ? d : d - 2.3; if (d < 2.3 && q < bd && (d < 0.7 || (x * fx + z * fz) / d > 0.55)) { bd = q; b = A; } }
  const shop = !MAD.mode && !LOC.inSec && Math.hypot(PL.x - PET_SHOP.x, PL.z - (PET_SHOP.z + 1.3)) < 2.2 && fz * mir() < 0.2; if (shop && PET.food < 1) return PET_SHOP_IT;
  if (b) { PET.hov = b; return PET_IT; } return shop ? PET_SHOP_IT : null;
}
function petGoal() { if (LOC.inSec) return null; let b = null, bd = 1e9; if (PET.food < 1) return { x: PET_SHOP.x, y: 0, z: PET_SHOP.z + 1.5 }; for (const A of PET.list) if (!A.tame) { const d = Math.hypot(A.x - PL.x, A.z - PL.z); if (d < bd) { bd = d; b = A; } } return b && bd > 5 ? { x: b.x, y: 0, z: b.z } : null; }

function petWild(A, dt, d) {
  const near = d < 7 && Math.abs(PL.y - A.y) < 2 && !LOC.inSec && !DRIVE.car && !parkBusy();
  if (A.st === 'eat') { if (A.t > 2.8) { A.trust++; petHeart(A, 3 + A.trust * 2); petGo(A, 'watch', 'sit'); if (A.trust >= PET_NEED) petTame(A); else { petVoice(A); toast(t('pets.more', { name: t(`pets.${A.S.id}`), n: PET_NEED - A.trust }), 3); } } return; }
  if (A.st !== 'flee' && near && d < 4.5 && PET.sp > 4.6 && !A.trust) { petGo(A, 'flee'); petVoice(A); const k = 7 / d; A.gx = A.x + (A.x - PL.x) * k; A.gz = A.z + (A.z - PL.z) * k; parkTip(PET, 'slow', t('pets.slow'), 5, 2); }
  if (A.st === 'flee') { petWalk(A, A.gx, A.gz, 5.4, dt); if (A.t > 1.7 || Math.hypot(A.gx - A.x, A.gz - A.z) < 0.4) petGo(A, 'idle'); return; }
  if (near && d < 5) { if (A.st !== 'watch') { petGo(A, 'watch', 'sit'); petVoice(A); parkTip(PET, 'feed', t('pets.hint'), 6); } A.v = 0; A.a += angTo(A.a, Math.atan2(PL.x - A.x, PL.z - A.z)) * Math.min(1, dt * 4); return; }
  if (A.st === 'watch') petGo(A, 'idle'); ppHop(A, dt); if (ppWild(A, dt, d)) return;
  if (A.st === 'idle') { A.v = 0; if (A.t > A.wait) { A.wait = 2 + Math.random() * 5; const x = A.hx + R_(6), z = A.hz + R_(5); if (petFree(x, z, 0)) { A.gx = x; A.gz = z; petGo(A, 'walk'); A.stuck = 0; } else ppIdle(A); } }
  else if (!petWalk(A, A.gx, A.gz, 0.9, dt) || A.stuck > 1 || Math.hypot(A.gx - A.x, A.gz - A.z) < 0.25) ppIdle(A);
}
function petOwn(A, dt, d) {
  A.patT -= dt; if (A.patT > 0) { A.v = 0; A.want = 'sit'; A.a += angTo(A.a, Math.atan2(PL.x - A.x, PL.z - A.z)) * Math.min(1, dt * 5); return; }
  if (A.st === 'stay') { A.want = A.t > 25 ? 'lie' : A.S.cat && A.t > 5 && A.t < 15 ? 'wash' : 'sit'; A.nap = A.t > 32; A.v = 0; return; }
  A.giftT -= dt; if (A.st === 'lead' && A.stuck > 1.2) { A.gx = A.x; A.gz = A.z; A.stuck = 0; }
  if (A.stuck > 2.2 || d > 26 || Math.abs(PL.y - A.y) > 2.6) { if (PL.ground !== false && (A.st !== 'follow' || A.stuck > 2.2 || d > 26 || A.lost > 1.2)) { if (petBeside(A)) { const has = A.st === 'seek' || A.st === 'fetch' && A.P.toy.visible; A.P.toy.visible = has; if (!has && !(PP.stick && PP.stick.by === A) && A.st !== 'follow') petGo(A, 'follow'); A.lost = 0; } } A.lost = (A.lost || 0) + dt; } else A.lost = 0;
  ppHop(A, dt); if (ppOwn(A, dt, d)) return; const city = !MAD.mode && !LOC.inSec;
  if (A.st === 'follow') {
    if (!A.S.cat && city) {
      const M = MON.list.find(q => q.kind !== 'shadow' && Math.hypot(q.x - A.x, q.z - A.z) < 11 && Math.hypot(q.x - PL.x, q.z - PL.z) < 16); if (M) { A.prey = M; petGo(A, 'hunt'); petVoice(A, 'long'); return; }
      const Q = PET.balls.find(q => !q.by && !q.P.dead && Math.hypot(q.P.b.position.x - A.x, q.P.b.position.z - A.z) < 24 || q.end && !q.by); if (Q) { Q.by = A; A.ball = Q; petGo(A, 'fetch'); petVoice(A); return; }
    }
    if (A.giftT < 0 && city && PET.still > 1.5 && d < 6) { A.giftT = 110 + Math.random() * 80; for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, r = (A.S.cat ? 6 : 8) + Math.random() * 6, x = PL.x + Math.cos(a) * r, z = PL.z + Math.sin(a) * r; if (petFree(x, z, PL.y)) { A.gx = x; A.gz = z; petGo(A, A.S.cat ? 'seek' : 'lead'); petVoice(A, 'long'); if (!A.S.cat) toast(t('pets.lead', { name: t(`pets.${A.S.id}`) }), 5); return; } } }
    const n = PET.n > 1 ? A.slot : 0, k = PL.yaw + Math.PI + (n % 2 ? -1 : 1) * (0.45 + (n >> 1) * 0.5), r = 1.5 + (n >> 1) * 0.5, x = PL.x - Math.sin(k) * r, z = PL.z - Math.cos(k) * r, q = Math.hypot(x - A.x, z - A.z), go = d > 2.7 || PET.sp > 1 && q > 1;
    if (go || A.v > 0.6 && q > 0.5) { A.want = undefined; A.nap = false; A.rest = 0; petWalk(A, x, z, clamp(q * 1.7, 1, d > 9 ? 9.5 : 7.4), dt); }
    else { A.v *= 1 - Math.min(1, dt * 8); if (A.v < 0.1) A.v = 0; A.rest += dt; A.want = A.rest > 22 ? 'lie' : A.S.cat && A.rest > 5 && A.rest < 14 ? 'wash' : A.rest > 1.6 ? 'sit' : undefined; A.nap = A.rest > 28; A.stuck = 0; if (A.rest < 22) A.a += angTo(A.a, Math.atan2(PL.x - A.x, PL.z - A.z)) * Math.min(1, dt * 3); if (A.rest > 6 && Math.random() < dt * 0.05) petVoice(A); }
    return;
  }
  A.want = undefined;
  if (A.st === 'fetch') { // after the ball, take it, bring it back
    const Q = A.ball, p = Q.P.dead ? Q.end : Q.P.b.position; if (!A.P.toy.visible) { if (!p || A.t > 9 || d > 40) { petGo(A, 'follow'); return; } const q = Math.hypot(p.x - A.x, p.z - A.z); petWalk(A, p.x, p.z, 8.2, dt); if (q < 0.7) { if (!Q.P.dead) Q.P.dead = true; A.P.toy.visible = true; A.t = 0; tone(700, 0.08, 0.05, 'triangle'); } }
    else { petWalk(A, PL.x, PL.z, clamp(d * 1.6, 2, 7), dt); if (d < 1.6) { A.P.toy.visible = false; petHeart(A, 6); petVoice(A); burst(A.x, A.y + 0.3, A.z, 10, 'snow', 0.6); PET.got = (PET.got || 0) + 1; questEvent('fetch'); toast(t('pets.fetched', { name: t(`pets.${A.S.id}`), n: PET.got }), 2); petGo(A, 'follow'); } else if (A.t > 14) { A.P.toy.visible = false; petGo(A, 'follow'); } }
  } else if (A.st === 'hunt') {
    const M = A.prey; if (!MON.list.includes(M) || A.t > 25 || Math.hypot(M.x - PL.x, M.z - PL.z) > 24) { petGo(A, 'follow'); return; } const q = Math.hypot(M.x - A.x, M.z - A.z); if (q > M.T.r + 0.5) petWalk(A, M.x, M.z, 6.5, dt); else A.v = 0; A.bite = (A.bite || 0) - dt; if (q < M.T.r + 1 && A.bite <= 0) { A.bite = 0.9; petVoice(A); monHurt(M, 0.7); }
  } else if (A.st === 'seek') { // the cat runs off and comes back with something
    if (!A.P.toy.visible) { petWalk(A, A.gx, A.gz, 4.6, dt); if (Math.hypot(A.gx - A.x, A.gz - A.z) < 0.5 || A.t > 6) { A.P.toy.visible = true; A.t = 0; } } else { petWalk(A, PL.x, PL.z, clamp(d * 1.5, 1.5, 6), dt); if (d < 1.5 || A.t > 12) { A.P.toy.visible = false; petHeart(A, 5); petVoice(A, 'purr'); petStar(1); toast(t(`pets.gift${Math.random() * 4 | 0}`, { name: t(`pets.${A.S.id}`) }), 5); petGo(A, 'follow'); } }
  } else if (A.st === 'lead') { // the dog has smelled something: go after it, it barks at the place and digs when you come
    const q = Math.hypot(A.gx - A.x, A.gz - A.z); if (q > 0.4 && A.t < 9) petWalk(A, A.gx, A.gz, 5, dt); else { A.v = 0; A.want = d > 3.4 ? 'sit' : 'eat'; A.dig = d > 3.4 ? 0 : (A.dig || 0) + dt; if (d > 3.4) { A.a += angTo(A.a, Math.atan2(PL.x - A.x, PL.z - A.z)) * dt * 4; if (Math.random() < dt * 0.9) petVoice(A); } else if (Math.random() < dt * 20) { emit(PART.soft, A.x + Math.sin(A.a) * 0.4, A.y + 0.05, A.z + Math.cos(A.a) * 0.4, -Math.sin(A.a) * 3 + R_(1), 2 + Math.random() * 2, -Math.cos(A.a) * 3 + R_(1), 0.7, 0.08, 0.95, 0.97, 1, 8, 0.5); if (Math.random() < 0.3) noiseBurst(0.1, 1400, 1, 0.06); }
      if (A.dig > 2.2) { A.dig = 0; petStar(2); petHeart(A, 6); petVoice(A, 'long'); burst(A.x + Math.sin(A.a) * 0.5, A.y + 0.3, A.z + Math.cos(A.a) * 0.5, 40, 'spark', 0.8); [784, 988, 1175].forEach((f, i) => tone(f, 0.3, 0.08, 'triangle', i * 0.1)); toast(t(`pets.dug${Math.random() * 4 | 0}`, { name: t(`pets.${A.S.id}`) }), 5); petGo(A, 'follow'); } else if (A.t > 45) petGo(A, 'follow'); }
  }
}

// ---------- the shop: a kiosk by the entrances ----------
function petShop() {
  const { x, z } = PET_SHOP, g = PET.shop = group(x, 0, z, 0, scene), R = petBits(), W = castleRes().wood, F = PET.F; box(2.6, 2.3, 1.7, std({ color: 0x3a8a6a, roughness: 0.7 }), 0, 1.15, 0, g); box(2.9, 0.16, 2.1, W, 0, 2.38, 0.1, g); box(2.96, 0.14, 2.16, M.snow, 0, 2.52, 0.1, g); box(1.9, 0.95, 0.06, std({ color: 0xffe0a0, emissive: 0xffc060, emissiveIntensity: 0.8, roughness: 0.5 }), 0, 1.45, 0.84, g); box(2.1, 0.08, 0.42, W, 0, 0.94, 1, g);
  mesh(new THREE.PlaneGeometry(2.6, 0.5), parkSign(t('pets.sign'), '#0e5a40', '#ffffff', 768, 150), 0, 2.78, 1, g, { cast: false }); box(2.7, 0.6, 0.06, W, 0, 2.78, 0.95, g);
  for (let i = 0; i < 4; i++) { cyl(0.1, 0.07, 0.08, i % 2 ? R.bowl : R.red, -0.75 + i * 0.5, 1.02, 1, g, 14); sph(0.075, R.kibble, -0.75 + i * 0.5, 1.05, 1, g).scale.y = 0.5; } for (let i = 0; i < 5; i++) box(0.22, 0.34, 0.12, [R.red, R.bowl, R.gold][i % 3], -0.8 + i * 0.4, 1.2, 0.9, g);
  bakeStatic(g); bendTree(g); F.x = x; F.z = z; F.on = true; F.cols.push({ x0: -1.35, x1: 1.35, y0: 0, y1: 2.5, z0: -0.9, z1: 0.95, walk: true }); SPIN.push(F);
  PET.bowl = group(0, 0, 0, 0, scene); cyl(0.11, 0.075, 0.07, R.bowl, 0, 0.035, 0, PET.bowl, 18); PET.kib = sph(0.09, R.kibble, 0, 0.055, 0, PET.bowl); bendTree(PET.bowl); PET.bowl.visible = false;
}
function petInit() {
  petShop(); let S = null; try { S = JSON.parse(localStorage.getItem(PET_KEY)); } catch (e) { /* a fresh start */ } if (S && isFinite(S.food)) PET.food = clamp(S.food | 0, 0, PET_MAX);
  PETS.forEach((s, i) => { const A = { S: s, i, P: null, x: s.at[0], y: 0, z: s.at[1], gy: 0, a: Math.random() * 6.28, v: 0, ph: 0, st: 'idle', t: 0, want: 'sit', k: { sit: 1, lie: 0, eat: 0, pat: 0 }, trust: 0, tame: false, hx: s.at[0], hz: s.at[1], gx: 0, gz: 0, wait: Math.random() * 4, stuck: 0, patT: 0, rest: 0, bark: 0, giftT: 90, slot: 0 }; PET.list.push(A); if (S && Array.isArray(S.t) && S.t.includes(s.id)) petTame(A, true); });
}
// friends show their animals: a few numbers four times a second (57_netfights.js, act "pets")
function petNet(w, L) {
  const P = evPl(EV.from); if (!P || !Array.isArray(L)) return; let M = PET.far.get(P.id); if (!M) PET.far.set(P.id, M = { P, t: 0, m: new Map() }); M.t = TT; const seen = new Set();
  for (const e of L.slice(0, PETS.length)) { if (!Array.isArray(e) || !PETS[e[0]] || !e.every(Number.isFinite)) continue; const [i, x, y, z, a, v, st, hop = 0, toy = 0] = e; seen.add(i); let A = M.m.get(i); if (!A) M.m.set(i, A = { S: PETS[i], i, P: petModel(PETS[i]), x, y, z, a, v: 0, ph: 0, k: { sit: 0, lie: 0, eat: 0, pat: 0 }, tame: true, trust: 3, bark: 0, patT: 0 }); A.nx = x; A.ny = y; A.nz = z; A.na = a; A.nv = v; A.want = PET_ST[st & 7]; A.nap = !!(st & 8); A.nhop = hop; A.P.toy.visible = toy === 1; if (A.P.stick) A.P.stick.visible = toy === 2; if (Math.hypot(x - A.x, z - A.z) > 9) { A.x = x; A.y = y; A.z = z; } }
  for (const [i, A] of M.m) A.off = !seen.has(i);
}
function petTick(dt) {
  if (!PET.list.length) return; ppTick(dt); { const v = Math.hypot(PL.x - PET.lx, PL.z - PET.lz) / Math.max(dt, 1e-3); if (v < 30) PET.sp += (Math.min(v, 7) - PET.sp) * Math.min(1, dt * 6); } PET.lx = PL.x; PET.lz = PL.z; PET.still = PET.sp < 0.4 ? PET.still + dt : 0;
  const away = petAway(), city = !MAD.mode; let slot = 0, bowl = null; PET.shop.visible = city && Math.hypot(PL.x - PET_SHOP.x, PL.z - PET_SHOP.z) < 130; PET.F.on = city;
  // thrown snowballs are remembered for the dogs until they melt or somebody runs for them
  if (PET.n) for (const Q of PHYS.props.values()) if (Q.spec.thrown && !Q.pet && !Q.dead) { Q.pet = true; if (PET.balls.length < 4 && !(Q.spec.net || Q.net)) PET.balls.push({ P: Q, t: 0, by: null, end: null }); }
  for (const q of [...PET.balls]) { q.t += dt; if (!q.P.dead) q.end = { x: q.P.b.position.x, z: q.P.b.position.z }; if (q.t > 12 || q.by && q.by.st !== 'fetch') PET.balls.splice(PET.balls.indexOf(q), 1); }
  for (const A of PET.list) {
    if (A.tame) A.slot = slot++;
    if (A.tame && A.st !== 'stay' ? away : !city) { if (A.P) A.P.g.visible = false; A.gone = true; A.leapT = A.hop = 0; continue; }
    const d = Math.hypot(PL.x - A.x, PL.z - A.z); if (!A.tame && d > 60 || A.st === 'stay' && d > 60) { if (A.P) A.P.g.visible = false; continue; }
    if (A.gone) { A.gone = false; if (A.tame && A.st !== 'stay') { petGo(A, 'follow'); if (!petBeside(A)) { A.x = PL.x; A.z = PL.z; A.y = A.gy = PL.y; } } }
    if (!A.P) { A.P = petModel(A.S); if (!A.tame && solidAt(A.x, A.z, 0)) for (let r = 1; r < 9; r += 0.7) { const a = r * 2.4, x = A.hx + Math.cos(a) * r, z = A.hz + Math.sin(a) * r; if (petFree(x, z, 0)) { A.x = A.hx = x; A.z = A.hz = z; break; } } if (A.tame) petBeside(A); }
    A.P.g.visible = true; A.t += dt; A.bark -= dt; if (A.tame) petOwn(A, dt, d); else petWild(A, dt, d);
    if (A.gy === undefined) A.gy = A.y; if (A.v < 0.05) A.gy = groundAt(A.x, A.z, A.y + 0.3); A.y += (A.gy - A.y) * Math.min(1, dt * 14);
    A.look = (A.look || 0) + ((d < 6 && A.v < 0.3 && A.want !== 'eat' ? clamp(angTo(A.a, Math.atan2(PL.x - A.x, PL.z - A.z)), -0.9, 0.9) : 0) - (A.look || 0)) * Math.min(1, dt * 5); petPose(A, dt); if (A.st === 'eat') bowl = A;
  }
  PET.bowl.visible = !!bowl; if (bowl) { PET.bowl.position.set(bowl.bowl.x, bowl.y, bowl.bowl.z); PET.kib.scale.y = Math.max(0.05, 0.6 - bowl.t * 0.2); if (Math.random() < dt * 5) noiseBurst(0.05, 1900, 3, 0.05); }
  for (const s of PET.hearts) if (s.visible) { const u = s.userData.t += dt; s.position.y += dt * 0.6; s.position.x += Math.sin(u * 5 + s.id) * dt * 0.2; const k = 0.08 + 0.1 * clamp(u * 4, 0, 1); s.scale.set(k, k, 1); s.material.opacity = clamp((1.6 - u) * 1.5, 0, 1); if (u > 1.6) s.visible = false; }
  if (evOn() && (PET.sendT -= dt) < 0) { PET.sendT = 0.25; const L = PET.list.filter(A => A.tame && A.P && A.P.g.visible).map(A => [A.i, r2(A.x), r2(A.y), r2(A.z), r2(A.a), r2(A.v), Math.max(0, PET_ST.indexOf(A.want)) + (A.nap ? 8 : 0), r2(A.hop || 0), A.P.stick && A.P.stick.visible ? 2 : A.P.toy.visible ? 1 : 0]); if (L.length || PET.sent) evAct('pets', 0, L); PET.sent = L.length; }
  for (const [id, M] of PET.far) { const here = evPl(id) === M.P && TT - M.t < 3 && evWith(M.P); for (const A of M.m.values()) { A.P.g.visible = here && !A.off && Math.hypot(A.nx - PL.x, A.nz - PL.z) < 70; if (!A.P.g.visible) continue; const q = 1 - Math.exp(-dt * 7); A.x += (A.nx - A.x) * q; A.y += (A.ny - A.y) * q; A.z += (A.nz - A.z) * q; A.a += angTo(A.a, A.na) * q; A.v += (A.nv - A.v) * q; A.hop = (A.hop || 0) + ((A.nhop || 0) - (A.hop || 0)) * Math.min(1, dt * 12); petPose(A, dt); } if (evPl(id) !== M.P) { for (const A of M.m.values()) { scene.remove(A.P.g); A.P.g.traverse(o => { if (o.isMesh && o.geometry !== hatRes().geo) o.geometry.dispose(); }); } PET.far.delete(id); } }
}
