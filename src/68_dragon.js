// ===== the dragon over the fortress: comes for the crown after the salute, only the sword hurts it =====
// in the air it spits fireballs, a cut sends them back and knocks it down; on the ground it bites (the head stays low
// for a moment), breathes fire (step aside or hide) and sweeps its tail (jump). All in world space around the castle C
const DRG = { d: null, wins: 0, el: null, res: null, HP: 1, ME: 5, N: 9, T: 15 };
try { DRG.wins = +(localStorage.getItem('brezh.dragon.v1') || 0) || 0; } catch (e) { /* private mode */ }

function drgRes() {
  if (DRG.res) return DRG.res;
  const scale = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8c1c14'; g.fillRect(0, 0, w, h);
    for (let y = -1; y < 17; y++) for (let x = -1; x < 17; x++) {
      const cx = x * 16 + (y % 2 ? 8 : 0), cy = y * 16, gr = g.createLinearGradient(0, cy, 0, cy + 24);
      const k = 0.8 + Math.random() * 0.4; gr.addColorStop(0, `rgb(${70 * k | 0},${8 * k | 0},${8 * k | 0})`); gr.addColorStop(1, `rgb(${230 * k | 0},${70 * k | 0},${36 * k | 0})`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 9, cy); g.quadraticCurveTo(cx - 9, cy + 18, cx, cy + 24); g.quadraticCurveTo(cx + 9, cy + 18, cx + 9, cy); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(20,0,0,.75)'; g.lineWidth = 1.6; g.stroke();
    }
  }, [3, 3]);
  const skin = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(20, h / 2, 10, 20, h / 2, w); gr.addColorStop(0, '#5a0c0c'); gr.addColorStop(0.6, '#b8351a'); gr.addColorStop(1, '#e88030'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(50,0,0,.35)'; for (let i = 0; i < 26; i++) { g.lineWidth = 0.6 + Math.random() * 1.8; g.beginPath(); let x = 0, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += 34; y += (Math.random() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
  });
  const R = DRG.res = {
    scale: std({ map: scale, bumpMap: scale, bumpScale: 2.2, roughness: 0.42, metalness: 0.15, emissive: 0x2a0402 }), belly: std({ color: 0xe0a848, roughness: 0.55, emissive: 0x2a1604 }),
    skin: std({ map: skin, roughness: 0.65, side: THREE.DoubleSide, emissive: 0x3a0c04 }), horn: std({ color: 0xe8d8b0, roughness: 0.45 }), dark: std({ color: 0x2a0a08, roughness: 0.6 }),
    mouth: std({ color: 0x701018, roughness: 0.5, emissive: 0x300004 }), eye: new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.6, 0.3) }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 2, 0.3) }),
    sph: new THREE.SphereGeometry(1, 22, 16), cone: new THREE.ConeGeometry(1, 1, 8), cyl: new THREE.CylinderGeometry(1, 1, 1, 10)
  };
  // wing skin between the bones, a scalloped back edge; x runs out along the wing, z forward
  const web = (pts) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) p.length > 2 ? s.quadraticCurveTo(p[0], p[1], p[2], p[3]) : s.lineTo(p[0], p[1]); const G = new THREE.ShapeGeometry(s, 8), q = G.attributes.position, u = G.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / 6, q.getY(i) / 6 + 0.5); return G.rotateX(Math.PI / 2); };
  R.web1 = web([[0, 0.5], [3.2, 1.1], [3.3, -2.9], [1.7, -1.7, 0.1, -2.3]]);
  R.web2 = web([[0, 1.1], [5.6, 0.2], [4.3, -0.7, 4.1, -2.4], [2.9, -1.6, 2.2, -3.4], [1.3, -2.2, 0.1, -2.9]]);
  for (const k in R) if (R[k].isMaterial) bendMat(R[k]);
  return R;
}
function drgBuild() {
  const R = drgRes(), g = new THREE.Group(), P = { legs: [], wings: [] };
  const part = (geo, m, x, y, z, sx, sy, sz, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  const B = P.body = new THREE.Group(); g.add(B);
  part(R.sph, R.scale, 0, 2.5, 0, 1.3, 1.25, 2.5, B); part(R.sph, R.scale, 0, 2.8, 1.35, 1.2, 1.25, 1.4, B); part(R.sph, R.belly, 0, 2.16, 0.4, 1.02, 1.06, 2.25, B);
  for (const [i, [s, z]] of [[-1, 1.5], [1, 1.5], [-1, -1.35], [1, -1.35]].entries()) {
    const L = new THREE.Group(); L.position.set(s * 1.05, 2.1, z); B.add(L);
    part(R.sph, R.scale, 0, -0.1, 0, 0.55, 0.9, 0.75, L); const sh = part(R.cyl, R.scale, s * 0.1, -1.1, 0.12, 0.26, 1.5, 0.28, L); sh.rotation.x = i < 2 ? -0.12 : 0.18;
    part(R.sph, R.scale, s * 0.12, -1.9, 0.28, 0.4, 0.2, 0.6, L); for (let c = -1; c < 2; c++) { const k = part(R.cone, R.horn, s * 0.12 + c * 0.24, -1.95, 0.9, 0.1, 0.42, 0.1, L); k.rotation.x = 1.75; }
    P.legs.push(L);
  }
  for (const s of [-1, 1]) {
    const W = new THREE.Group(); W.position.set(s * 0.75, 3.4, 0.9); W.scale.x = s; B.add(W);
    const bone = (x0, z0, x1, z1, r, p) => { const l = Math.hypot(x1 - x0, z1 - z0), o = part(R.cyl, R.dark, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, r, l, r, p); o.rotation.set(Math.PI / 2, 0, -Math.atan2(x1 - x0, z1 - z0)); return o; };
    part(R.web1, R.skin, 0, 0, 0, 1, 1, 1, W); bone(0, 0.5, 3.2, 1.1, 0.16, W);
    const E = new THREE.Group(); E.position.set(3.2, 0, 0); W.add(E); part(R.web2, R.skin, 0, 0, 0, 1, 1, 1, E);
    bone(0, 1.1, 5.6, 0.2, 0.1, E); bone(0, 1.1, 4.1, -2.4, 0.06, E); bone(0, 1.1, 2.2, -3.4, 0.06, E); const cl = part(R.cone, R.horn, 0, 0.1, 1.5, 0.12, 0.7, 0.12, E); cl.rotation.x = 1.3;
    P.wings.push({ W, E, s });
  }
  // the head: skull, snout, a jaw on a hinge, horns, teeth
  const H = P.head = new THREE.Group(); g.add(H);
  part(R.sph, R.scale, 0, 0, 0, 0.62, 0.52, 0.8, H); part(R.sph, R.scale, 0, -0.04, 0.95, 0.42, 0.3, 0.85, H); part(R.sph, R.mouth, 0, -0.14, 0.8, 0.36, 0.16, 0.8, H);
  const J = P.jaw = new THREE.Group(); J.position.set(0, -0.2, 0.1); H.add(J); part(R.sph, R.scale, 0, -0.12, 0.75, 0.36, 0.16, 0.85, J); part(R.sph, R.mouth, 0, -0.04, 0.78, 0.28, 0.1, 0.72, J);
  for (const s of [-1, 1]) {
    part(R.sph, R.eye, s * 0.42, 0.2, 0.42, 0.12, 0.1, 0.16, H); const br = part(R.sph, R.scale, s * 0.42, 0.34, 0.4, 0.2, 0.09, 0.34, H); br.rotation.set(0.35, 0, s * -0.3);
    const h1 = part(R.cone, R.horn, s * 0.34, 0.62, -0.62, 0.15, 1.5, 0.15, H); h1.rotation.set(-1.05, 0, s * -0.25); const h2 = part(R.cone, R.horn, s * 0.55, 0.05, -0.55, 0.1, 0.8, 0.1, H); h2.rotation.set(-1.4, 0, s * -0.8);
    part(R.sph, R.dark, s * 0.15, 0.14, 1.66, 0.07, 0.06, 0.08, H);
    for (let i = 0; i < 5; i++) { const a = part(R.cone, R.horn, s * (0.3 - i * 0.04), -0.24, 0.6 + i * 0.24, 0.045, 0.22 + (i === 3 ? 0.14 : 0), 0.045, H); a.rotation.x = Math.PI; part(R.cone, R.horn, s * (0.26 - i * 0.035), 0.06, 0.45 + i * 0.24, 0.04, 0.18, 0.04, J); }
  }
  hat(H, 0, 0.4, 0.02, 0.44, 0, -0.1);
  P.throat = part(R.sph, R.glow, 0, -0.16, 0.5, 0.01, 0.01, 0.01, H); P.throat.castShadow = false;
  const inst = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.castShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(o); return o; };
  P.seg = inst(R.sph, R.scale, DRG.N + DRG.T); P.under = inst(R.sph, R.belly, DRG.N); P.spike = inst(R.cone, R.horn, DRG.N + DRG.T + 5);
  return { g, P };
}
function drgHud() {
  const D = DRG.d;
  if (!DRG.el) { DRG.el = document.createElement('div'); DRG.el.id = 'boss4'; DRG.el.innerHTML = '<div class="bn"></div><div class="bb"><i></i></div><div class="bh"></div>'; document.body.appendChild(DRG.el); }
  DRG.el.style.display = D && D.st !== 'die' && D.st !== 'gone' ? 'block' : 'none'; if (!D) return;
  DRG.el.children[0].textContent = t('dragon.name'); DRG.el.children[1].firstChild.style.width = (Math.max(0, D.hp) * 100).toFixed(1) + '%'; DRG.el.children[2].textContent = '♥'.repeat(Math.max(0, D.me));
}
function drgRoar(k = 1) { noiseBurst(1.9 * k, 420, 1.4, 0.55 * k, 'bandpass', 110); noiseBurst(1.5 * k, 130, 0.8, 0.5 * k, 'lowpass', 50); for (const [i, f] of [92, 71, 58].entries()) tone(f, 0.8 * k, 0.13 * k, 'sawtooth', i * 0.24); PHYS.shake = Math.max(PHYS.shake, 0.5 * k); }
function drgStart(C) {
  if (DRG.d || MAD.mode || !C || !C.up) return;
  const { g, P } = drgBuild(); scene.add(g); if (WEIRD.bend.value) bendTree(g);
  const [x, z] = C.toL(-120, 150);
  DRG.d = { C, g, P, hp: DRG.HP, me: DRG.ME, st: 'come', t: 0, T: 4.5, x, y: 60, z, ry: 0, from: [x, 60, z], safeT: 0, hurtT: 0, balls: [], shots: 0, shotT: 2, volley: 0, took: 0, acts: 0, head: new THREE.Vector3(0, 5, 4), aim: new THREE.Vector3(), open: 0, flap: 0, fold: 0, roll: 0, a: 2.2, beat: 0, tipT: 0, breathA: 0, spin: 0, hint: {}, k: 1 };
  // the garrison runs, the way out is open, the sword is in the hand
  for (const M of [...MON.list]) if (M.home === C) { burst(M.x, M.y + 1, M.z, 30, 'snow', 1); monDrop(M); }
  C.guards = C.hall = 1; if (C.door) C.door.target = 1;
  swordGive(); WPN.i = WPN.list.indexOf('sword'); WPN.held = false;
  if (MAD.strike) strikeEnd();
  if (!QST.done.has('dragon') && QST.id !== 'dragon' && (!QST.id || !QST.p && !QST.st)) questOffer('dragon');
  toast(t('dragon.come'), 4.5); drgRoar(1); drgHud(); renderer.compile(g, camera, scene);
}
function drgEnd() {
  const D = DRG.d; if (!D) return;
  scene.remove(D.g); for (const k of ['seg', 'under', 'spike']) D.P[k].dispose();
  for (const B of D.balls) scene.remove(B.m);
  loopSound('drgfire', false); DRG.d = null; drgHud();
}
function drgDo(st, T = 1) { const D = DRG.d; if (!D) return; D.st = st; D.t = 0; D.T = T; D.did = false; D.from = [D.x, D.y, D.z]; D.hfrom = D.head.clone(); }
// a tip is said a few times and then left alone
function drgTip(k, sec = 2, n = 3) { const D = DRG.d; if ((D.hint[k] || 0) >= n) return; D.hint[k] = (D.hint[k] || 0) + 1; toast(t(`dragon.${k}`), sec); }
const _dv = new THREE.Vector3(), _dw = new THREE.Vector3(), _dm = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _ds = new THREE.Vector3(), _dup = new THREE.Vector3(0, 1, 0);
const drgW = (D, x, y, z, out = _dv) => { const s = Math.sin(D.ry), c = Math.cos(D.ry); return out.set(D.x + x * c + z * s, D.y + y, D.z - x * s + z * c); };
const drgHead = (D, out) => drgW(D, D.head.x, D.head.y, D.head.z, out);
const drgMe = () => (DRIVE.car ? DRIVE.car.b.position : PL);
// the yard has a well and a catapult: the dragon stands clear of them and of the walls
function drgSpot(C, lx, lz) {
  for (let i = 0; i < 3; i++) for (const [ox, oz, r] of [[-4, 9, 4.6], [-14, 15, 5]]) { const dx = lx - ox, dz = lz - oz, d = Math.hypot(dx, dz) || 0.01; if (d < r) { lx = ox + dx / d * r; lz = oz + dz / d * r; } }
  return [clamp(lx, -21, 4.5), clamp(lz, -2, 20)];
}
function drgLand(fall) {
  const D = DRG.d, me = drgMe(), [px, pz] = D.C.inv(me.x, me.z); let best = null, bd = 1e9;
  // about nine metres from the player, on the side it comes from
  const [dx, dz] = D.C.inv(D.x, D.z), a0 = Math.atan2(dz - pz, dx - px);
  for (let i = 0; i < 12; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.55, [x, z] = drgSpot(D.C, px + Math.cos(a) * 9, pz + Math.sin(a) * 9), d = Math.abs(Math.hypot(x - px, z - pz) - 8.5) + i * 0.15; if (d < bd) { bd = d; best = [x, z]; } }
  D.to = D.C.toL(...best); D.took = 0; D.acts = 0; drgDo(fall ? 'fall' : 'land', fall ? 0.9 : 1.7);
  if (!fall) drgRoar(0.6);
}
// where the body can be cut: [x, y, z, radius, what it is]
function drgSpheres(D) {
  const out = [[...drgHead(D).toArray(), 0.95, 'head']];
  for (const [x, y, z, r] of [[0, 2.5, 1.4, 1.45], [0, 2.4, -0.6, 1.45], [0, 2.3, -2, 1.1]]) { drgW(D, x, y, z); out.push([_dv.x, _dv.y, _dv.z, r, 'body']); }
  if (D.pts) for (let i = 1; i < D.pts.length; i += 2) { const p = D.pts[i]; drgW(D, p[0], p[1], p[2]); out.push([_dv.x, _dv.y, _dv.z, p[3], 'body']); }
  return out;
}
const drgLow = (D) => D.y < 1.5 && D.st !== 'die' && D.st !== 'gone';
function drgShield(x, y, z, r) {
  const D = DRG.d; if (!D || D.st === 'die' || D.st === 'gone') return false;
  for (const [a, b, c, s] of drgSpheres(D)) if (Math.hypot(x - a, y - b, z - c) < s + r) { burst(x, y, z, 14, 'spark', 0.8); drgTip('scales', 2, 4); return true; }
  return false;
}
function drgSword(o, d) {
  const D = DRG.d; if (!D || !drgLow(D)) return false;
  let best = null, bd = 1e9;
  for (const S of drgSpheres(D)) {
    _dw.set(S[0] - o.x, S[1] - o.y, S[2] - o.z); const L = _dw.length() || 1, k = _dw.dot(d) / L, gap = L - S[3];
    if (gap > 2.3 || gap > 0.4 && k < 0.45) continue;
    const v = gap - (S[4] === 'head' ? 1.2 : 0) - k; if (v < bd) { bd = v; best = S; }
  }
  if (!best) return false;
  const head = best[4] === 'head', soft = D.st === 'stuck' || D.st === 'stun';
  _dw.set(o.x - best[0], o.y - best[1], o.z - best[2]).normalize().multiplyScalar(best[3] * 0.9);
  drgHurt((head ? 0.026 : 0.012) * (soft ? 1.25 : 1), best[0] + _dw.x, best[1] + _dw.y, best[2] + _dw.z, head);
  return true;
}
// a fireball in front of the blade flies back
function drgParry(o, d) {
  const D = DRG.d; if (!D) return;
  for (const B of D.balls) {
    if (B.back) continue;
    _dw.copy(B.p).sub(o); const L = _dw.length(); if (L > 4.6 || _dw.dot(d) < L * 0.35) continue;
    B.back = true; B.t = 0; WPN.sw.hit = true; tone(1200, 0.25, 0.12, 'triangle'); tone(1800, 0.35, 0.08, 'triangle', 0.04); burst(B.p.x, B.p.y, B.p.z, 40, 'spark', 1.4); toast(t('dragon.parry'), 1); VM.kick = 0.1; PHYS.shake = Math.max(PHYS.shake, 0.4);
  }
}
function drgHurt(d, x, y, z, crit) {
  const D = DRG.d; if (!D || D.st === 'die' || D.st === 'gone') return;
  if (evHit('dragon', x, y, z, d, crit ? 1 : 0, 0)) return;
  const was = D.hp; D.hp -= d; D.took += d; D.hurtT = 0.22;
  burst(x, y, z, crit ? 22 : 12, 'spark', crit ? 1.4 : 1); for (let i = 0; i < (crit ? 14 : 7); i++) emit(PART.add, x, y, z, R_(4), 1 + Math.random() * 4, R_(4), 0.45, 0.07, 1, 0.35, 0.08, 6, 0.8);
  tone(crit ? 240 : 170, 0.16, 0.14, 'square'); noiseBurst(0.16, crit ? 2400 : 1500, 1, 0.3, 'bandpass', 500); VM.kick = 0.07; drgHud();
  if (D.hp <= 0) { drgWin(); return; }
  if (was > 0.5 && D.hp <= 0.5) { toast(t('dragon.angry'), 2); drgRoar(0.9); }
}
function drgBite(x, z, power = 5.5) {
  const D = DRG.d; if (!D || D.safeT > 0 || D.st === 'die' || D.st === 'gone') return;
  D.safeT = 1.6; D.me--; knock(x, z, power); drgHud();
  if (D.me > 0) { toast(t('dragon.hurt', { n: D.me }), 2); return; }
  toast(t('dragon.lost'), 6); drgRoar(1); drgDo('gone', 5); drgHud();
}
function drgWin() {
  evWon('dragon'); const D = DRG.d; D.hp = 0; D.T0 = D.y; drgDo('die', 6); for (const B of D.balls) scene.remove(B.m); D.balls.length = 0;
  DRG.wins++; try { localStorage.setItem('brezh.dragon.v1', DRG.wins); } catch (e) { /* private mode */ }
  drgHud(); drgRoar(1); toast(t('dragon.win'), 6);
  for (const [i, f] of [523, 659, 784, 1047, 1319, 1568].entries()) tone(f, 0.55, 0.11, 'triangle', 0.9 + i * 0.14);
  D.C.showT = 9; D.C.foe = 0; prnCome(D.x, D.z);
}
let _drgBallM = null;
function drgSpit(D) {
  if (!_drgBallM) _drgBallM = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 2.4, 0.5) });
  const m = new THREE.Mesh(drgRes().sph, _drgBallM); m.scale.setScalar(0.42); scene.add(m);
  const p = drgHead(D, new THREE.Vector3()), me = drgMe(), v = new THREE.Vector3(me.x + R_(0.4), me.y + 1.1, me.z + R_(0.4)).sub(p).normalize().multiplyScalar(D.hp < 0.5 ? 17 : 14);
  p.addScaledVector(v, 0.1); m.position.copy(p); D.balls.push({ m, p, v, t: 0, back: false }); D.open = 1; noiseBurst(0.6, 700, 1, 0.35, 'bandpass', 180);
}
function drgPop(p) {
  burst(p.x, p.y, p.z, 40, 'spark', 1.6); for (let i = 0; i < 40; i++) emit(PART.add, p.x, p.y, p.z, R_(8), R_(6) + 2, R_(8), 0.5 + Math.random() * 0.4, 0.35, 1, 0.45, 0.1, 2, 1.4, 0.8);
  BOOM_L.position.copy(p); BOOM_L.intensity = 700; BOOM_L.distance = 30; BOOM_L.color.setHex(0xff7a20); noiseBurst(0.5, 220, 0.8, 0.4, 'lowpass', 70);
}
function drgBalls(D, dt) {
  const me = drgMe();
  for (let i = D.balls.length - 1; i >= 0; i--) {
    const B = D.balls[i], a = B.p.clone(); B.t += dt;
    if (B.back) B.v.copy(drgHead(D, _dw)).sub(B.p).normalize().multiplyScalar(32);
    B.p.addScaledVector(B.v, dt); B.m.position.copy(B.p); B.m.scale.setScalar(0.42 + 0.06 * Math.sin(B.t * 30));
    for (let j = 0; j < 4; j++) emit(PART.add, B.p.x + R_(0.25), B.p.y + R_(0.25), B.p.z + R_(0.25), -B.v.x * 0.08 + R_(0.8), 0.8 + R_(0.8), -B.v.z * 0.08 + R_(0.8), 0.45, 0.42, B.back ? 0.5 : 1, B.back ? 0.7 : 0.4, B.back ? 1 : 0.06, -1, 1, -0.3);
    let gone = B.t > 6;
    if (B.back) {
      if (B.p.distanceTo(drgHead(D, _dw)) < 1.8) {
        gone = true; const air = !drgLow(D); if (!evHit('dragon', B.p.x, B.p.y, B.p.z, 0.05, 1, 1)) drgHurt(0.05, B.p.x, B.p.y, B.p.z, true);
        if (DRG.d && D.st === 'fly' && air && !evGuest('dragon')) { drgTip('fall', 2.5, 5); drgRoar(0.7); drgLand(true); }
      }
    } else if (Math.hypot(B.p.x - me.x, B.p.y - me.y - 1, B.p.z - me.z) < 1.15) { gone = true; drgBite(B.p.x - B.v.x, B.p.z - B.v.z, 4.5); }
    else if (segHit(a.x, a.y, a.z, B.p.x, B.p.y, B.p.z, 0.2, true) || B.p.y < 0.3) gone = true;
    if (gone) { drgPop(B.p); scene.remove(B.m); D.balls.splice(i, 1); if (DRG.d !== D || D.st === 'die') return; }
  }
}
// fire from the mouth along the heading a, tilted down to the ground in front
function drgFire(D, a, dt) {
  const h = drgHead(D, _dw), me = drgMe(), dx = Math.sin(a), dz = Math.cos(a), hx = h.x + dx * 1.2, hy = h.y - 0.2, hz = h.z + dz * 1.2, fall = (hy - 0.6) / 11;
  for (let i = 0; i < 9; i++) { const s = 13 + Math.random() * 8, u = R_(0.13), c = Math.random(); emit(PART.add, hx + R_(0.2), hy + R_(0.2), hz + R_(0.2), (dx + dz * u) * s, -fall * s + R_(1), (dz - dx * u) * s, 0.55 + Math.random() * 0.3, 0.3 + c * 0.25, 0.75, 0.16 + c * 0.3, 0.02, -2, 0.7, 1.3); }
  if (Math.random() < 0.5) emit(PART.soft, hx + dx * 9, 1, hz + dz * 9, R_(2), 2, R_(2), 1.6, 0.8, 0.2, 0.17, 0.16, -0.8, 0.8, 1.4);
  BOOM_L.position.set(hx + dx * 5, 2.4, hz + dz * 5); BOOM_L.intensity = 150 * (0.8 + 0.2 * Math.sin(TT * 40)); BOOM_L.distance = 32; BOOM_L.color.setHex(0xff7a20); PHYS.shake = Math.max(PHYS.shake, 0.22);
  const px = me.x - hx, pz = me.z - hz, l = Math.hypot(px, pz) || 1, k = (px * dx + pz * dz) / l;
  if (l < 13 && k > Math.cos(0.2 + 0.6 / l) && me.y < 3 && !wallBetween(hx, hy, hz, me.x, me.y + 1, me.z)) drgBite(hx, hz, 5);
}
const drgTurn = (D, to, rate, dt) => { let a = to - D.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); D.ry += clamp(a, -rate * dt, rate * dt); return Math.abs(a); };
function drgTick(dt) {
  const D = DRG.d; if (!D) return;
  const C = D.C, me = drgMe(), P = D.P, [lx, lz] = C.inv(me.x, me.z), dist = Math.hypot(me.x - D.x, me.z - D.z), to = Math.atan2(me.x - D.x, me.z - D.z), rage = D.hp < 0.5 ? 1.3 : 1;
  D.t += dt; D.safeT -= dt; D.hurtT -= dt; const u = Math.min(1, D.t / D.T), ez = u * u * (3 - 2 * u);
  if (MAD.mode || !C.up) { drgEnd(); return; }
  if (D.st !== 'gone' && D.st !== 'die' && Math.hypot(me.x - C.x, me.z - C.z) > 95) { toast(t('dragon.fled'), 3); drgDo('gone', 5); drgHud(); }
  const inside = !DRIVE.car && Math.abs(lx) < 12 && lz > -26 && lz < -8 && PL.y < 11.5, yard = Math.abs(lx) < 30 && lz > -8 && lz < 31 && me.y < 4;
  // war drums
  D.beat -= dt; if (D.beat <= 0 && D.st !== 'die' && D.st !== 'gone') { D.beat = D.hp < 0.5 ? 0.36 : 0.5; D.bn = (D.bn || 0) + 1; tone(D.bn % 4 ? 62 : 82, 0.22, 0.12, 'sine'); if (D.bn % 4 === 3) noiseBurst(0.08, 300, 1, 0.12, 'bandpass'); }
  let air = false, flap = 0; const H = D.aim, A = D.ry; D.open = Math.max(0, D.open - dt * 2.5); let glow = 0, stiff = 6;
  switch (D.st) {
    case 'come': case 'fly': {
      air = true; flap = 5; D.a += dt * 0.42 * rage;
      const [tx, tz] = C.toL(-4 + Math.cos(D.a) * 23, 14 + Math.sin(D.a) * 21), ty = 17 + Math.sin(D.t * 0.8) * 2, ox = D.x, oz = D.z;
      if (D.st === 'come') { D.x = D.from[0] + (tx - D.from[0]) * ez; D.y = D.from[1] + (ty - D.from[1]) * ez; D.z = D.from[2] + (tz - D.from[2]) * ez; if (u >= 1) { drgDo('fly', 1); drgRoar(0.9); drgTip(inside ? 'out' : 'air', 4, 9); D.shotT = 2.5; D.shots = 3; } }
      else { const f = Math.min(1, dt * 1.6); D.x += (tx - D.x) * f; D.y += (ty - D.y) * f; D.z += (tz - D.z) * f; }
      const vx = D.x - ox, vz = D.z - oz; if (Math.hypot(vx, vz) > 1e-4) drgTurn(D, D.shotT < 1.1 && D.shots && !inside ? to : Math.atan2(vx, vz), 2.4, dt);
      D.roll = 0.22; H.set(0, 3.6, 4.6);
      if (D.st === 'come') break;
      if (inside) { D.tipT -= dt; if (D.tipT <= 0) { D.tipT = 9; toast(t('dragon.out'), 3.5); drgRoar(0.4); } break; }
      D.shotT -= dt; if (D.shotT < 0.7) glow = 1 - D.shotT / 0.7;
      if (D.shotT <= 0) {
        if (D.shots > 0) { drgHead(D, _dw); if (!wallBetween(_dw.x, _dw.y, _dw.z, me.x, me.y + 1.2, me.z)) { drgSpit(D); drgTip('air', 2.5, 3); } D.shots--; D.shotT = D.shots ? 1.15 / rage : 1.8; }
        else if (yard) drgLand(false); else { D.shots = 3; D.shotT = 1.5; }
      }
      break;
    }
    case 'land': case 'fall': {
      air = true; flap = D.st === 'land' ? 9 : 0; const k = D.st === 'land' ? ez : u * u;
      D.x = D.from[0] + (D.to[0] - D.from[0]) * k; D.z = D.from[2] + (D.to[1] - D.from[2]) * k; D.y = D.from[1] * (1 - k); drgTurn(D, to, 3, dt); H.set(0, 4.6, 4.2); D.roll = D.st === 'fall' ? 0.9 * (1 - u) : 0;
      if (u >= 1) {
        D.y = 0; PHYS.shake = Math.max(PHYS.shake, 1); noiseBurst(0.9, 110, 0.8, 0.7, 'lowpass', 45); for (let i = 0; i < 36; i++) { const a = Math.random() * 6.28, s = 4 + Math.random() * 6; emit(PART.soft, D.x + Math.cos(a) * 2, 0.3, D.z + Math.sin(a) * 2, Math.cos(a) * s, 0.8 + Math.random() * 2, Math.sin(a) * s, 0.5 + Math.random() * 0.5, 0.35, 0.5, 0.55, 0.7, 1.5, 1.6, 0.7); }
        if (dist < 3.6) drgBite(D.x, D.z, 6); if (DRG.d !== D || D.st === 'gone') return;
        if (D.st === 'fall') drgDo('stun', 3.2); else drgDo('idle', 0.9);
      }
      break;
    }
    case 'idle': {
      const off = drgTurn(D, to, 1.9 * rage, dt); H.set(Math.sin(D.t * 1.3) * 0.3, 4.4 + Math.sin(D.t * 2) * 0.2, 4.3);
      if (dist > 8.5 && yard) { const s = 2.6 * rage * dt, [nx, nz] = C.inv(D.x + Math.sin(D.ry) * s, D.z + Math.cos(D.ry) * s), [wx, wz] = C.toL(...drgSpot(C, nx, nz)); D.walk = (D.walk || 0) + Math.hypot(wx - D.x, wz - D.z) * 1.6; D.x = wx; D.z = wz; }
      if (D.took > 0.2 && D.acts > 1 || D.acts >= 4 || !yard && D.t > 1.5) { drgDo('rise', 1.5); drgRoar(0.6); break; }
      if (D.t > 0.8 / rage) {
        D.acts++;
        if (off > 1.5 && dist < 8) drgDo('tail', 1.5); else if (dist > 7.4) { if (off < 0.6) drgDo('inhale', 0.95 / rage); else D.acts--; } else drgDo(['wind', 'inhale', 'tail', 'wind'][(D.pat = (D.pat || 0) + 1) % 4], 0.9 / rage);
        if (D.st === 'tail') { D.T = 1.5; drgTip('tail', 1.6, 4); } if (D.st === 'inhale') { drgTip('breath', 1.8, 3); noiseBurst(0.9, 200, 1, 0.25, 'bandpass', 900); D.breathA = D.ry; }
      }
      break;
    }
    // the bite: the head goes up and back, strikes where the player stood, and stays on the ground
    case 'wind': drgTurn(D, to, 2.4, dt); H.set(0, 5.6, 2.2); D.open = 1; stiff = 8;
      if (u >= 1) { const l = clamp(dist, 3.6, 7.2); D.strike = l; drgDo('bite', 0.2); noiseBurst(0.3, 600, 1, 0.4, 'bandpass', 200); } break;
    case 'bite': H.set(0, 0.75, D.strike); D.open = 1; stiff = 22;
      if (u >= 1) { drgHead(D, _dw); PHYS.shake = Math.max(PHYS.shake, 0.7); burst(_dw.x, 0.3, _dw.z, 50, 'snow', 1.6); tone(70, 0.3, 0.3, 'sine'); if (Math.hypot(me.x - _dw.x, me.z - _dw.z) < 1.75 && me.y < 2) drgBite(D.x, D.z, 6); if (D.st === 'gone') return; drgDo('stuck', 1.9 / Math.sqrt(rage)); drgTip('head', 1.4, 4); } break;
    case 'stuck': H.set(Math.sin(D.t * 14) * 0.15, 0.75, D.strike); if (u >= 1) drgDo('idle', 1); break;
    case 'stun': H.set(Math.sin(D.t * 2) * 0.8, 0.8, 4.8); D.roll = 0.12 * Math.sin(D.t * 3); if (Math.random() < 0.3) { drgHead(D, _dw); emit(PART.add, _dw.x + Math.cos(D.t * 5) * 0.9, _dw.y + 1, _dw.z + Math.sin(D.t * 5) * 0.9, 0, 0, 0, 0.5, 0.2, 1, 0.9, 0.3, 0, 0); } if (u >= 1) { D.took = 0; drgDo('idle', 1); } break;
    case 'inhale': drgTurn(D, to, 1.6, dt); D.breathA = D.ry; H.set(0, 4.8, 3.2); glow = u; D.open = Math.max(D.open, u * 0.6); if (u >= 1) drgDo('breath', 1.9); break;
    case 'breath': { const k = drgTurn(D, to, 0.72 * rage, dt); void k; H.set(0, 3.2, 4.8); D.open = 1; glow = 1; if (D.t > 0.12) drgFire(D, D.ry, dt); if (DRG.d !== D || D.st === 'gone') return; if (u >= 1) drgDo('stuckb', 1.3); break; }
    case 'stuckb': H.set(0, 1.1, 4.9); if (Math.random() < 0.5) { drgHead(D, _dw); emit(PART.soft, _dw.x, _dw.y + 0.2, _dw.z, R_(0.3), 0.8, R_(0.3), 1.2, 0.25, 0.3, 0.3, 0.32, -0.6, 0.8, 0.8); } if (u >= 1) drgDo('idle', 1); break;
    // a full turn with the tail flat over the ground
    case 'tail': { H.set(0.8, 3.8, 3.6); const k = clamp((D.t - 0.7) / 0.7, 0, 1); if (k > 0) { D.spin = k * k * (3 - 2 * k) * 6.2832; for (let i = 0; i < 4; i++) { const a = D.ry + D.spin + Math.PI, r = 3 + Math.random() * 4.5; emit(PART.soft, D.x + Math.sin(a) * r, 0.2, D.z + Math.cos(a) * r, R_(2), 1 + Math.random(), R_(2), 0.5, 0.25, 0.6, 0.65, 0.8, 2, 1.5, 0.6); } if (!D.did) { D.did = true; noiseBurst(0.7, 400, 1, 0.45, 'bandpass', 120); }
      const a = Math.atan2(me.x - D.x, me.z - D.z) - (D.ry + D.spin + Math.PI); if (k < 1 && dist < 8 && me.y < 0.3 && Math.cos(a) > 0.86) drgBite(D.x, D.z, 6); if (D.st === 'gone') { D.spin = 0; return; } }
      if (u >= 1) { D.spin = 0; drgDo('idle', 1); } break; }
    case 'rise': air = true; flap = 10; D.y = 17 * ez; H.set(0, 4.6, 4); if (u >= 1) { const [x, z] = C.inv(D.x, D.z); D.a = Math.atan2((z - 14) / 21, (x + 4) / 23); D.shots = D.hp < 0.5 ? 4 : 3; D.shotT = 1.6; drgDo('fly', 1); } break;
    case 'gone': air = true; flap = 8; D.spin = 0; D.y = Math.max(D.y, 0) + dt * 9; D.x += Math.sin(D.ry) * dt * (4 + D.t * 6); D.z += Math.cos(D.ry) * dt * (4 + D.t * 6); H.set(0, 3.8, 4.6); if (u >= 1) { drgEnd(); return; } break;
    case 'die': {
      D.spin = 0; D.y = Math.max(0, D.T0 - 12 * D.t * D.t); stiff = 3; H.set(1.4, D.t < 1 ? 5.4 : 0.7, 4.2); D.open = D.t < 1 ? 1 : 0.3; D.roll = 0.35 * clamp((D.t - 0.8) / 0.8, 0, 1);
      if (D.t > 1.4 && !D.did) { D.did = true; PHYS.shake = 1.1; noiseBurst(1, 100, 0.8, 0.7, 'lowpass', 40); burst(D.x, 0.5, D.z, 90, 'snow', 2.6); }
      // it turns into golden sparks from the tail to the head
      if (D.t > 3) { D.k = Math.max(0.01, 1 - (D.t - 3) / 3); for (let i = 0; i < 9; i++) { const S = pick2(drgSpheres(D)); emit(PART.add, S[0] + R_(S[3]), S[1] + R_(S[3]), S[2] + R_(S[3]), R_(0.8), 2 + Math.random() * 3, R_(0.8), 1.4, 0.22, 1, 0.75, 0.25, -1, 0.5); } }
      if (u >= 1) { drgEnd(); return; } break;
    }
  }
  // nobody walks through the body, and snowballs only ring on the scales
  if (!DRIVE.car && drgLow(D)) { for (const z of [1.2, -1]) { drgW(D, 0, 0, z); const dx = PL.x - _dv.x, dz = PL.z - _dv.z, d = Math.hypot(dx, dz) || 0.01; if (d < 1.9 && PL.y < 3) { const nx = _dv.x + dx / d * 1.9, nz = _dv.z + dz / d * 1.9; if (!blockedAt(nx, nz, PL.y, PL.x, PL.z)) { PL.x = nx; PL.z = nz; } } } }
  for (const S of PHYS.props.values()) if (S.spec.thrown && !S.dead) { const p = S.b.position; if (drgShield(p.x, p.y, p.z, 0.15)) S.dead = true; }
  drgBalls(D, dt); if (DRG.d !== D) return;
  void A; drgPose(D, dt, air, flap, glow, stiff);
  if (POST.n % 2 === 0) SKY.dl.shadow.needsUpdate = true;
}
function drgPose(D, dt, air, flap, glow, stiff) {
  const P = D.P, g = D.g; D.head.lerp(D.aim, 1 - Math.exp(-dt * stiff));
  g.position.set(D.x, D.y, D.z); g.rotation.set(0, D.ry + D.spin, 0); g.scale.setScalar(D.k);
  P.body.rotation.z += (D.roll - P.body.rotation.z) * Math.min(1, dt * 4); P.body.position.y = D.st === 'die' && D.t > 1.4 || D.st === 'stun' ? -0.55 : Math.sin(D.t * 2.2) * 0.05;
  D.fold += ((air ? 0 : 1) - D.fold) * Math.min(1, dt * 5); D.flap += dt * flap; const f = air ? Math.sin(D.flap) : 0;
  for (const { W, E, s } of P.wings) { W.rotation.set(0, s * D.fold * 0.75, s * (0.12 + 0.55 * f + D.fold * 0.85)); E.rotation.set(0, D.fold * 1.6, -0.1 + 0.4 * Math.sin(D.flap - 0.9) * (air ? 1 : 0) - D.fold * 1.7); }
  P.legs.forEach((L, i) => { L.rotation.x = air ? 0.75 : Math.sin((D.walk || 0) + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.35 * (D.st === 'idle' ? 1 : 0); });
  // the neck is a curve from the chest to the head, the tail swings behind
  const n = DRG.N, m = DRG.T, H = D.head, pts = D.pts = []; let j = 0, q = 0;
  const put = (o, i, x, y, z, sx, sy, sz, rx, ry) => { _dq.setFromEuler(_fe.set(rx, ry, 0, 'YXZ')); _dm.compose(_dv.set(x, y, z), _dq, _ds.set(sx, sy, sz)); o.setMatrixAt(i, _dm); };
  const cy = Math.max(H.y, 3) * 0.55 + 2.4, cz = 2.7 + (H.z - 2.7) * 0.25;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.4) / n, v = 1 - u, x = 2 * v * u * H.x * 0.4 + u * u * H.x, y = v * v * 3 + 2 * v * u * cy + u * u * (H.y - 0.05), z = v * v * 2 + 2 * v * u * cz + u * u * (H.z - 0.45), r = 0.86 - 0.42 * u;
    const ty = 2 * v * (cy - 3) + 2 * u * (H.y - cy), tz = 2 * v * (cz - 2) + 2 * u * (H.z - cz), pitch = -Math.atan2(ty, tz);
    put(P.seg, j++, x, y, z, r, r, r * 1.25, pitch, 0); put(P.under, i, x, y - r * 0.2 * Math.cos(pitch), z + r * 0.2 * Math.sin(-pitch), r * 0.8, r * 0.88, r * 1.15, pitch, 0);
    put(P.spike, q++, x, y + Math.cos(pitch) * r * 1.1, z + Math.sin(pitch) * r * 1.1, 0.13, 0.55 + 0.25 * v, 0.24, pitch - 0.5, 0); pts.push([x, y, z, r]);
  }
  for (let i = 0; i < 5; i++) put(P.spike, q++, 0, 3.78 + P.body.position.y + (i === 0 ? 0.3 : i === 4 ? -0.35 : 0.05), 1.7 - i * 0.85, 0.16, 0.85, 0.3, -0.5, 0);
  let x = 0, y = 2.4, z = -2, a = 0; const whip = D.st === 'tail' ? (D.t < 0.7 ? D.t / 0.7 * 0.16 : -0.1) : 0;
  for (let i = 0; i < m; i++) {
    const r = 0.95 * (1 - i / m) + 0.1; a += Math.sin(D.t * (air ? 2.6 : 1.7) - i * 0.45) * 0.055 + whip; const down = air ? 0.06 : y > r + 0.12 ? 0.42 : 0;
    x += Math.sin(a) * 0.55; z -= Math.cos(a) * 0.55; y = Math.max(air ? -9 : r * 0.8, y - down * 0.55);
    put(P.seg, j++, x, y, z, r, r, 0.62, 0, -a); if (i < m - 1) put(P.spike, q++, x, y + r * 1.05, z, 0.1, 0.35 + r * 0.35, 0.2, -0.6, -a); else put(P.spike, q++, x + Math.sin(a) * 0.5, y, z - Math.cos(a) * 0.5, 0.42, 1.1, 0.1, -Math.PI / 2, -a); pts.push([x, y, z, r]);
  }
  for (const o of [P.seg, P.under, P.spike]) o.instanceMatrix.needsUpdate = true;
  // the head looks along the neck, up in the air it watches the player
  const low = H.y < 1.5; P.head.position.copy(H); P.head.rotation.set(low ? 0.12 : 0.28 + (D.st === 'wind' ? -0.5 : 0), clamp(H.x * -0.12, -0.4, 0.4), D.st === 'stun' || D.st === 'die' ? 0.35 : 0); if (D.hurtT > 0) P.head.rotation.z += R_(0.12);
  P.jaw.rotation.x = 0.06 + D.open * 0.62; P.throat.scale.setScalar(0.01 + glow * 0.26);
  drgRes().scale.emissive.setHex(D.hurtT > 0 ? 0x702010 : D.hp < 0.5 && D.st !== 'die' ? 0x501004 : 0x2a0402);
  if (glow > 0.2 && Math.random() < 0.7) { drgHead(D, _dw); emit(PART.add, _dw.x + R_(0.8), _dw.y + R_(0.6), _dw.z + R_(0.8), R_(0.6), 1, R_(0.6), 0.35, 0.2, 1, 0.5, 0.1, -1, 0.5); }
}
