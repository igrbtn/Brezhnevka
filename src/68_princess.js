// ===== the princess the dragon was guarding: she steps out of its golden sparks, says thank you and kisses the hero on the cheek =====
// everybody in the room meets their own, so nobody has to wait for a turn. PRN.st: null, wait, come, thank, kiss, wave
const PRN = { st: null, t: 0, g: null, P: null, hearts: [], n: 0, x: 0, z: 0, y: 0, a: 0, w: 0, stuck: 0 };
function prnBuild() {
  if (PRN.g) return;
  const g = PRN.g = new THREE.Group(), P = PRN.P = {}, c = (color, o = {}) => std({ color, roughness: 0.6, ...o });
  const skin = c(0xf3cdb0), hair = c(0xe2a63c, { roughness: 0.45 }), silk = c(0xe86a9e, { roughness: 0.35 }), pale = c(0xffd3e4, { roughness: 0.4 }), gold = c(0xffcf5a, { roughness: 0.25, metalness: 0.8, side: THREE.DoubleSide }), dark = c(0x2a1a18, { roughness: 0.3 }), blue = c(0x3f86d8, { roughness: 0.2 }), white = c(0xffffff, { roughness: 0.3 }), lips = c(0xd8364c, { roughness: 0.3 }), blush = c(0xf2a59a);
  const nc = { cast: false }, sp = (r, m, x, y, z, p, k) => { const o = mesh(new THREE.SphereGeometry(r, 20, 14), m, x, y, z, p, nc); if (k) o.scale.set(...k); return o; };
  // the skirt is folded all round
  const sk = lathe([[0.5, 0.02], [0.52, 0.06], [0.45, 0.28], [0.34, 0.55], [0.22, 0.8], [0.145, 0.95], [0.135, 1.0]], 48), a = sk.attributes.position;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + 0.07 * Math.sin(Math.atan2(z, x) * 12) * clamp(1 - y, 0, 1); a.setXYZ(i, x * k, y, z * k); } sk.computeVertexNormals();
  const B = P.body = group(0, 0, 0, 0, g), S = P.skirt = group(0, 0, 0, 0, B); mesh(sk, silk, 0, 0, 0, S);
  mesh(new THREE.TorusGeometry(0.5, 0.025, 8, 48).rotateX(Math.PI / 2), pale, 0, 0.05, 0, S, nc); mesh(new THREE.TorusGeometry(0.142, 0.018, 8, 28).rotateX(Math.PI / 2), gold, 0, 0.98, 0, S, nc);
  const T = P.top = group(0, 1, 0, 0, B); mesh(lathe([[0.135, 0], [0.15, 0.1], [0.165, 0.2], [0.15, 0.29], [0.06, 0.34], [0.05, 0.42]], 28).scale(1, 1, 0.78), silk, 0, 0, 0, T); mesh(lathe([[0.158, 0.27], [0.1, 0.325], [0.052, 0.345], [0.05, 0.43]], 28).scale(1, 1, 0.8), skin, 0, 0.003, 0, T, nc);
  sp(0.022, gold, 0, 0.27, -0.128, T); for (const k of [-1, 1]) sp(0.075, pale, k * 0.165, 0.24, 0, T, [1, 0.9, 1]);
  P.arm = [-1, 1].map(k => { const o = dyn(group(k * 0.175, 0.23, 0, 0, T)); mesh(new THREE.CapsuleGeometry(0.032, 0.2, 4, 10), skin, 0, -0.13, 0, o); const e = group(0, -0.25, 0, 0, o); mesh(new THREE.CapsuleGeometry(0.028, 0.18, 4, 10), white, 0, -0.11, 0, e); sp(0.036, white, 0, -0.23, 0, e, [0.8, 1.1, 0.6]); return { o, e, k }; });
  const H = P.head = dyn(group(0, 0.53, 0, 0, T)); sp(0.135, skin, 0, 0, 0, H, [0.92, 1.08, 0.95]); sp(0.146, hair, 0, 0.025, 0.026, H, [1, 1.06, 1]); mesh(lathe([[0.02, 0.05], [0.13, 0.04], [0.15, -0.12], [0.13, -0.34], [0.07, -0.5], [0.01, -0.54]], 22).scale(1, 1, 0.55), hair, 0, 0, 0.07, H);
  for (const k of [-1, 1]) {
    sp(0.023, white, k * 0.046, 0.01, -0.114, H, [1, 1.1, 0.5]); sp(0.0165, blue, k * 0.045, 0.008, -0.1205, H, [1, 1.1, 0.4]); sp(0.0085, dark, k * 0.045, 0.008, -0.1255, H, [1, 1, 0.4]); sp(0.0038, white, k * 0.045 + 0.005, 0.015, -0.1285, H); { const L = dyn(sp(0.026, skin, k * 0.046, 0.01, -0.114, H, [1.02, 1.14, 0.74])); L.visible = false; (P.lids = P.lids || []).push(L); const q = dyn(mesh(new THREE.TorusGeometry(0.021, 0.0028, 5, 12, 2.4), dark, k * 0.046, 0.014, -0.1335, H, nc)); q.rotation.z = Math.PI + 0.37; q.visible = false; P.lids.push(q); }
    const l = P['l' + k] = dyn(mesh(new THREE.TorusGeometry(0.025, 0.0028, 5, 12, 2.4), dark, k * 0.046, 0.011, -0.122, H, nc)); l.rotation.z = 0.37; sp(0.02, blush, k * 0.07, -0.033, -0.099, H, [1, 0.65, 0.3]); const w = mesh(new THREE.CapsuleGeometry(0.004, 0.032, 3, 6), hair, k * 0.049, 0.066, -0.12, H, nc); w.rotation.z = Math.PI / 2 - k * 0.15;
    for (let i = 0; i < 5; i++) sp(0.034 - i * 0.003, hair, k * (0.128 + i * 0.006), -0.06 - i * 0.05, -0.03 - i * 0.006, H);
  }
  sp(0.0105, skin, 0, -0.02, -0.127, H); P.mouth = dyn(mesh(new THREE.TorusGeometry(0.026, 0.0075, 6, 14, Math.PI), lips, 0, -0.045, -0.12, H, nc)); P.mouth.rotation.z = Math.PI; P.kiss = dyn(sp(0.0115, lips, 0, -0.053, -0.124, H, [1.1, 0.85, 0.8])); P.kiss.visible = false;
  // a New Year hat with a crown around it
  hat(H, 0, 0.1, 0.015, 0.13, 0.08); mesh(new THREE.CylinderGeometry(0.142, 0.136, 0.035, 24, 1, true), gold, 0, 0.12, 0.012, H, nc); for (let i = 0; i < 8; i++) { const u = i * Math.PI / 4; mesh(new THREE.ConeGeometry(0.02, 0.055, 6), gold, Math.sin(u) * 0.139, 0.16, 0.012 + Math.cos(u) * 0.139, H, nc); }
  for (const o of [S, T, H]) bakeStatic(o);
  const tx = canvasTex(64, 64, (q, w) => { q.clearRect(0, 0, w, w); q.fillStyle = '#ff4f86'; q.beginPath(); q.moveTo(32, 56); q.bezierCurveTo(-8, 28, 8, 2, 32, 20); q.bezierCurveTo(56, 2, 72, 28, 32, 56); q.fill(); q.fillStyle = 'rgba(255,255,255,.55)'; q.beginPath(); q.ellipse(20, 20, 6, 4, -0.7, 0, 7); q.fill(); });
  for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); s.visible = false; s.userData.t = 9; scene.add(s); PRN.hearts.push(s); }
  bendTree(g); g.visible = false; scene.add(g);
}
const prnSpark = (n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random() * 0.6; emit(PART.add, PRN.x + Math.cos(a) * r, PRN.y + Math.random() * 1.8, PRN.z + Math.sin(a) * r, R_(0.6), 0.6 + Math.random() * 1.4, R_(0.6), 1.1, 0.12, 1, 0.75, 0.35, -0.6, 0.6); } };
function prnGo(st) { PRN.st = st; PRN.t = 0; }
function prnCome(x, z) { prnBuild(); PRN.x = x; PRN.z = z; PRN.g.visible = false; PRN.said = PRN.smack = false; PRN.stuck = 0; prnGo('wait'); }
function prnEnd() { if (!PRN.st) return; PRN.st = null; PRN.g.visible = false; for (const s of PRN.hearts) s.visible = false; }
function prnHeart(k = 1) { const s = PRN.hearts.reduce((a, b) => a.userData.t > b.userData.t ? a : b); s.userData.t = 0; s.userData.k = k; s.visible = true; s.position.set(PRN.x + R_(0.35), PRN.y + 1.5 + R_(0.2), PRN.z + R_(0.35)); }
function prnTick(dt) {
  for (const s of PRN.hearts) if (s.visible) { const u = s.userData.t += dt; s.position.y += dt * 0.55; s.position.x += Math.sin(u * 4 + s.id) * dt * 0.15; const k = (0.1 + 0.08 * Math.min(1, u * 3)) * s.userData.k; s.scale.set(k, k, 1); s.material.opacity = clamp(2.2 - u, 0, 1); if (u > 2.2) s.visible = false; }
  if (!PRN.st) return;
  if (MAD.mode || DRG.d && DRG.d.st !== 'die') { prnEnd(); return; }
  const P = PRN.P; PRN.t += dt; const dx = PL.x - PRN.x, dz = PL.z - PRN.z, d = Math.hypot(dx, dz) || 0.01, near = d < 1.75 && Math.abs(PL.y - PRN.y) < 1.7 && !DRIVE.car; let go = 0, lean = 0, wave = 0, bow = 0;
  if (PRN.st === 'wait') { if (PRN.t < 5.4) return; PRN.y = groundAt(PRN.x, PRN.z, 1.5); PRN.a = Math.atan2(-dx, -dz); PRN.g.visible = true; if (d > 20) PRN.stuck = 3.2; prnSpark(90); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.5, 0.08, 'triangle', i * 0.09)); toast(t('princess.come'), 3); prnGo('come'); }
  let da = Math.atan2(-dx, -dz) - PRN.a; da = Math.atan2(Math.sin(da), Math.cos(da)); PRN.a += da * Math.min(1, dt * 6);
  switch (PRN.st) {
    case 'come': {
      if (PRN.t < 0.8) { prnSpark(2); break; }
      if (near && d < 1.45) { prnGo(PRN.said ? 'kiss' : 'thank'); break; }
      // straight to the hero, sliding along whatever is in the way; lost for long - appears beside them
      go = 1; const s = Math.max(0, Math.min(d - 1.3, (d > 8 ? 5 : 2.6) * dt)), ux = dx / d, uz = dz / d; let ok = false;
      for (const k of [0, 0.7, -0.7, 1.4, -1.4]) { const x = PRN.x + (ux * Math.cos(k) - uz * Math.sin(k)) * s, z = PRN.z + (ux * Math.sin(k) + uz * Math.cos(k)) * s; if (!blockedAt(x, z, PRN.y, PRN.x, PRN.z)) { PRN.x = x; PRN.z = z; ok = true; break; } }
      PRN.stuck += ok ? dt * 0.25 : dt;
      if (PRN.stuck > 4 && !DRIVE.car && PL.ground) { prnSpark(40); const f = [0, 0.8, -0.8, 1.6, -1.6, 3.1].map(k => [PL.x - Math.sin(PL.yaw + k) * 1.35, PL.z - Math.cos(PL.yaw + k) * 1.35]).find(([x, z]) => !blockedAt(x, z, PL.y, PL.x, PL.z)); if (f) { [PRN.x, PRN.z] = f; PRN.y = PL.y; prnSpark(40); } PRN.stuck = 0; }
      if (PRN.t > 45) { prnSpark(60); prnEnd(); return; } break;
    }
    case 'thank': bow = Math.sin(clamp(PRN.t / 1.3, 0, 1) * Math.PI); if (!PRN.said) { PRN.said = true; toast(t('princess.thanks'), 4.5); [659, 784, 880, 784, 988].forEach((f, i) => tone(f, 0.16, 0.07, 'sine', 0.2 + i * 0.15)); } if (Math.random() < dt * 2) prnHeart(0.8); if (PRN.t > 3.4) prnGo(near ? 'kiss' : 'come'); break;
    case 'kiss': {
      if (!near && !PRN.smack) { prnGo('come'); break; }
      const u = PRN.t; lean = u < 0.7 ? u / 0.7 : u < 1.25 ? 1 : clamp(1 - (u - 1.25) / 0.6, 0, 1); lean = lean * lean * (3 - 2 * lean);
      if (u > 0.85 && !PRN.smack) { PRN.smack = true; PRN.n++; noiseBurst(0.07, 2600, 5, 0.3, 'bandpass', 1300); tone(1500, 0.09, 0.12, 'sine', 0.03); for (let i = 0; i < 12; i++) prnHeart(1 + Math.random()); [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.4, 0.06, 'triangle', 0.15 + i * 0.1)); const K = $('kiss'); K.classList.remove('on'); void K.offsetWidth; K.classList.add('on'); }
      if (u > 1.9) { toast(t('princess.kiss'), 4); prnGo('wave'); } break;
    }
    case 'wave': wave = clamp(PRN.t * 3, 0, 1); if (Math.random() < dt * 1.2) prnHeart(0.8); if (PRN.t > 9 || d > 14) { prnSpark(90); tone(1568, 0.6, 0.07, 'triangle'); prnEnd(); return; } break;
  }
  PRN.w += dt * (go ? 9 : 0); PRN.y += (groundAt(PRN.x, PRN.z, PRN.y + 0.6) - PRN.y) * Math.min(1, dt * 12);
  // up on her toes and to the side of the face: a kiss on the cheek
  const reach = lean * Math.max(0, d - 0.6), rise = lean * clamp(PL.eye - 0.09 - (PRN.y + 1.48), -0.25, 0.4);
  P.body.position.set(lean * 0.27, Math.abs(Math.sin(PRN.w)) * 0.035 * go - bow * 0.13 + rise, -reach); P.body.rotation.x = -lean * 0.12; P.skirt.rotation.z = Math.sin(PRN.w) * 0.05 * go + Math.sin(TT * 1.4) * 0.012; P.top.rotation.x = -bow * 0.3 - lean * 0.08;
  for (const L of P.lids) L.visible = lean > 0.5; P['l-1'].visible = P.l1.visible = lean <= 0.5; P.head.rotation.set(-bow * 0.15 + Math.sin(TT * 1.1) * 0.03, lean * 0.5, lean * 0.16 + Math.sin(TT * 0.8) * 0.04); P.mouth.visible = !(P.kiss.visible = lean > 0.6);
  for (const { o, e, k } of P.arm) { o.rotation.set(go ? Math.sin(PRN.w + k) * 0.4 : -bow * 0.2 + lean * 0.2, 0, k * (0.32 + bow * 0.55)); e.rotation.set(-0.35, 0, 0); if (k > 0 && wave) { o.rotation.z = 0.32 + wave * 2; e.rotation.set(0, 0, wave * (0.35 + Math.sin(TT * 9) * 0.4)); } }
  PRN.g.position.set(PRN.x, PRN.y, PRN.z); PRN.g.rotation.y = PRN.a;
}
