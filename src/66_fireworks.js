// ===== fireworks: shells that burst in the open sky, each kind its own figure; new kinds are earned with quest stars =====
const FW = { last: '', later: [], flash: 0, col: new THREE.Color(), base: null, n: 0, big: false };
const FW_KINDS = [['peony', 0], ['ring', 2], ['willow', 4], ['crackle', 7], ['heart', 10], ['star', 13], ['saturn', 16]];
function fwPick() {
  const open = FW_KINDS.filter(k => QST.stars >= k[1]).map(k => k[0]);
  // the newest one is shown first, then any but the last
  const k = FW.fresh || pick2(open.length > 1 ? open.filter(k => k !== FW.last) : open);
  FW.fresh = null; FW.last = k; return k;
}
const pick2 = (a) => a[Math.random() * a.length | 0];
const _fr = new THREE.Vector3(), _fu = new THREE.Vector3(), _fc = new THREE.Color(), _fc2 = new THREE.Color();
function fwBurst(x, y, z, kind = 'peony', hue = Math.random()) {
  FW.n++;
  const k = isTouch ? 0.55 : 1, C = _fc.setHSL(hue, 0.95, 0.6, THREE.SRGBColorSpace), r = C.r, g = C.g, b = C.b, D = _fc2.setHSL((hue + 0.45) % 1, 0.95, 0.65, THREE.SRGBColorSpace);
  const E = (vx, vy, vz, life, size, cr = r, cg = g, cb = b, grav = 2.2, drag = 1.15) => emit(PART.add, x, y, z, vx * 1.4, vy * 1.4, vz * 1.4, life * 1.1, size * 1.35, cr, cg, cb, grav, drag, 0);
  // flat figures turn their face to the one who watches
  _fr.set(1, 0, 0).applyQuaternion(camera.quaternion); _fu.set(0, 1, 0);
  const flat = (u, v, life = 1.9, size = 0.42, c) => E(_fr.x * u + R_(0.25), v + 1 + R_(0.25), _fr.z * u + R_(0.25), life + Math.random() * 0.35, size, c ? c.r : r, c ? c.g : g, c ? c.b : b, 1.6, 1.0);
  const ball = (n, s0, s1, life, size, c, grav, drag) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), s = s0 + Math.random() * (s1 - s0); E(Math.cos(a) * q * s, u * s, Math.sin(a) * q * s, life * (0.75 + Math.random() * 0.5), size, c ? c.r : r, c ? c.g : g, c ? c.b : b, grav, drag); } };
  if (kind === 'peony') { ball(230 * k, 17, 20, 1.7, 0.42); ball(90 * k, 6, 10, 1.3, 0.36, D); }
  else if (kind === 'ring') { const t1 = Math.random() * 6.28; for (let i = 0; i < 130 * k; i++) { const a = i / (130 * k) * 6.2832; E(Math.cos(a) * 20, Math.sin(a) * 9 * Math.cos(t1) + 1, Math.sin(a) * 20 * 0.9, 1.7 + Math.random() * 0.3, 0.45); } ball(80 * k, 4, 9, 1.4, 0.36, D); }
  else if (kind === 'willow') { _fc2.setRGB(1, 0.72, 0.3); ball(300 * k, 11, 16, 3.4, 0.34, _fc2, 3.6, 0.95); }
  else if (kind === 'crackle') { ball(130 * k, 14, 18, 1.2, 0.4); for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), s = 9 + Math.random() * 4; FW.later.push({ t: 0.65 + Math.random() * 0.7, x: x + Math.cos(a) * q * s, y: y + u * s, z: z + Math.sin(a) * q * s }); } }
  else if (kind === 'heart') { _fc2.setRGB(1, 0.16, 0.3); for (let i = 0; i < 170 * k; i++) { const a = i / (170 * k) * 6.2832, s = 1.05; flat(16 * Math.sin(a) ** 3 * s, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s, 2.1, 0.46, _fc2); } }
  else if (kind === 'star') { _fc2.setRGB(1, 0.2, 0.12); for (let i = 0; i < 190 * k; i++) { const f = i / (190 * k) * 10, j = Math.floor(f), w = f - j, p = (m) => { const a = m * Math.PI / 5 + Math.PI / 2, R0 = m % 2 ? 7.5 : 19; return [Math.cos(a) * R0, Math.sin(a) * R0]; }, [u0, v0] = p(j), [u1, v1] = p(j + 1); flat(u0 + (u1 - u0) * w, v0 + (v1 - v0) * w, 2.1, 0.46, _fc2); } }
  else { ball(170 * k, 11, 12.5, 1.9, 0.42, D); for (let i = 0; i < 130 * k; i++) { const a = i / (130 * k) * 6.2832; E(Math.cos(a) * 23, Math.cos(a + 0.6) * 5 + 1, Math.sin(a) * 23, 1.9, 0.42); } }
  // the snow and the houses take the colour for a moment
  FW.flash = 1; FW.col.setRGB(r, g, b);
  BOOM_L.color.setRGB(r, g, b); BOOM_L.distance = 150; BOOM_L.position.set(x, y, z); BOOM_L.intensity = 800;
  // the bang arrives after the light
  const d = camera.position.distanceTo(_fu.set(x, y, z)), dl = Math.min(900, d / 340 * 1000), v = clamp(1.1 - d / 260, 0.15, 1);
  setTimeout(() => { noiseBurst(1.1, 150, 0.7, 0.7 * v, 'lowpass', 60); noiseBurst(0.25, 1600, 0.8, 0.22 * v, 'bandpass', 500); if (kind === 'crackle' || kind === 'willow') noiseBurst(1.3, 5200, 2, 0.06 * v, 'bandpass', 3000); }, dl);
}
function fwTick(dt) {
  if (!FW.base) FW.base = { c: SKY.hemi.color.clone(), i: SKY.hemi.intensity };
  if (FW.flash > 0) {
    FW.flash = Math.max(0, FW.flash - dt * 1.1); const f = FW.flash * FW.flash;
    SKY.hemi.color.copy(FW.base.c).lerp(FW.col, f * 0.45); SKY.hemi.intensity = FW.base.i * (1 + f * 0.35);
  }
  for (let i = FW.later.length - 1; i >= 0; i--) {
    const L = FW.later[i]; L.t -= dt; if (L.t > 0) continue;
    FW.later.splice(i, 1);
    for (let j = 0; j < 14; j++) emit(PART.add, L.x, L.y, L.z, R_(6), R_(6), R_(6), 0.3 + Math.random() * 0.3, 0.32, 1, 0.92, 0.7, 2, 1.5);
  }
}
