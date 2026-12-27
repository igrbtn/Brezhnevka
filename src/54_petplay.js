// ===== games with pets: a stick for dogs, a ball of yarn for cats, play between animals, washing, sleep =====
const PP = { stick: null, yarn: null, cd: 0, last: '', got: 0, caught: 0, games: [], zs: [], far: new Map(), hudT: 0, key: '' };
const PET_ST = [undefined, 'sit', 'lie', 'eat', 'bow', 'wash', 'bat', 'leap'];

function ppStickGeo() { return mergeGeometries([new THREE.CylinderGeometry(0.017, 0.021, 0.52, 10).rotateZ(Math.PI / 2), new THREE.CylinderGeometry(0.007, 0.011, 0.1, 8).rotateZ(-0.7).translate(0.11, 0.045, 0)]); }
function ppMats() {
  if (PP.m) return PP.m; const wood = std({ color: 0x8a5a30, roughness: 0.9 }), yarn = std({ color: 0x18a878, roughness: 0.95 }); bendMat(wood); bendMat(yarn);
  const z = canvasTex(64, 64, (g, w) => { g.clearRect(0, 0, w, w); g.font = '900 52px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#23406e'; g.strokeText('Z', 32, 34); g.fillStyle = '#fff'; g.fillText('Z', 32, 34); });
  return PP.m = { wood, yarn, z };
}
function ppMesh(kind) {
  const L = kind === 1 ? null : [new THREE.SphereGeometry(0.1, 18, 12).toNonIndexed()];
  if (L) for (let i = 0; i < 9; i++) L.push(new THREE.TorusGeometry(0.1, 0.008, 5, 24).rotateX(i * 1.3).rotateY(i * 2.1).toNonIndexed());
  const o = mesh(L ? mergeGeometries(L) : ppStickGeo(), kind === 1 ? ppMats().wood : ppMats().yarn, 0, 0, 0, scene); o.castShadow = true; o.frustumCulled = false; return o;
}
function ppMouth(P) { const o = mesh(ppStickGeo(), ppMats().wood, 0, -P.hr * 0.8, P.hr * 1.12, P.head); o.frustumCulled = false; o.visible = false; return o; }

// ---------- a toy in flight: 1 a stick, 2 a ball of yarn ----------
const ppToy = (kind, x, y, z, vx, vy, vz) => ({ kind, x, y, z, vx, vy, vz, t: 0, st: 'fly', by: null, o: ppMesh(kind) });
function ppDrop(S) { if (!S) return; scene.remove(S.o); S.o.geometry.dispose(); }
function ppFly(S, dt) {
  S.t += dt; const r = S.kind === 1 ? 0.03 : 0.1, ox = S.x, oy = S.y, oz = S.z;
  if (S.st === 'fly') {
    S.vy -= 9.8 * dt; const nx = S.x + S.vx * dt, ny = S.y + S.vy * dt, nz = S.z + S.vz * dt;
    if (Math.hypot(S.vx, S.vz) > 0.05 && (blockedAt(nx, nz, ny - 0.6, ox, oz) || segHit(ox, oy, oz, nx, ny, nz, 0.05))) { S.vx *= -0.35; S.vz *= -0.35; S.y = ny; } else { S.x = nx; S.y = ny; S.z = nz; }
    const g = groundAt(S.x, S.z, Math.max(S.y, oy) + 0.05) + r;
    if (S.y <= g) { S.y = g; if (S.vy < -1.6) { S.vy *= -0.35; S.vx *= 0.55; S.vz *= 0.55; noiseBurst(0.06, S.kind === 1 ? 700 : 300, 2, 0.08); } else { S.vy = 0; S.st = 'lie'; } }
  } else if (S.kind === 2) {
    const k = Math.exp(-dt * 1.1), nx = S.x + S.vx * dt, nz = S.z + S.vz * dt; S.vx *= k; S.vz *= k;
    if (blockedAt(nx, nz, S.y - r, S.x, S.z)) { S.vx *= -0.6; S.vz *= -0.6; } else { S.x = nx; S.z = nz; } const g = groundAt(S.x, S.z, S.y) + r; if (S.y - g > 0.12) { S.st = 'fly'; S.vy = 0; } else S.y = g;
  }
  S.o.position.set(S.x, S.y, S.z);
  if (S.kind === 2) { S.o.rotation.x += (S.z - oz) / r; S.o.rotation.z -= (S.x - ox) / r; } else if (S.st === 'fly') { S.o.rotation.y += dt * 9; S.o.rotation.z = Math.sin(S.t * 7) * 0.5; } else S.o.rotation.z = 0;
}
// where the stick comes down to the height of a jumping dog
function ppLand(S) { const g = groundAt(S.x, S.z, S.y), T = (S.vy + Math.sqrt(Math.max(0, S.vy * S.vy + 19.6 * Math.max(0, S.y - g - 0.95)))) / 9.8; S.land = { x: S.x + S.vx * T, z: S.z + S.vz * T }; }
const ppFree = (cat) => PET.list.filter(A => A.tame && !!A.S.cat === cat && A.st !== 'stay' && A.P && A.P.g.visible);
function ppNext() { const d = !PP.stick && ppFree(false).length, c = !PP.yarn && ppFree(true).length; return d && c ? (PP.last === 'stick' ? 'yarn' : 'stick') : d ? 'stick' : c ? 'yarn' : ''; }
function ppThrow() {
  if (paused || !PET.n || petAway() || PP.cd > 0) return; const k = ppNext(); if (!k) { if (!PP.stick && !PP.yarn) toast(t('pets.no_free'), 3); return; }
  const c = camera.position, d = camera.getWorldDirection(new THREE.Vector3()), h = Math.hypot(d.x, d.z) || 1, fx = d.x / h, fz = d.z / h, home = LOC.inSec || MAD.mode, stick = k === 'stick', v = stick ? (home ? 3 : 8) : home ? 2.6 : 4.5, up = stick ? (home ? 2 : 6.5 + d.y * 3) : 1.6;
  let x = c.x + fx * 0.4, z = c.z + fz * 0.4; if (blockedAt(x, z, PL.y, PL.x, PL.z)) { x = PL.x; z = PL.z; }
  const S = ppToy(stick ? 1 : 2, x, c.y - 0.15, z, fx * v, up, fz * v); PP[k] = S; PP.last = k; PP.cd = 0.5; if (stick) ppLand(S);
  for (const A of ppFree(!stick)) if (A.st === 'play') petGo(A, 'follow'); noiseBurst(0.18, 900, 1, 0.12); ppSend(S);
}
const ppSend = (S) => evAct('toy', S.kind, [S.x, S.y, S.z, S.vx, S.vy, S.vz].map(r2));
function ppEnd(k) { const S = PP[k]; if (!S) return; PP[k] = null; ppDrop(S); evAct('toy', S.kind, 0); for (const A of PET.list) { if (S.by === A && A.P) A.P.stick.visible = false; if (A.st === k) petGo(A, 'follow'); } }

// ---------- what an animal does in a game; true when the game leads it ----------
const ppFace = (A, x, z, dt, k = 8) => { A.a += angTo(A.a, Math.atan2(x - A.x, z - A.z)) * Math.min(1, dt * k); };
function ppLeap(A) { if (!A.leapT) { A.leapT = 1e-3; petVoice(A); } }
function ppHop(A, dt) { if (!A.leapT) return; A.leapT += dt; A.hop = Math.sin(Math.min(1, A.leapT / 0.55) * Math.PI) * (A.S.cat ? 0.28 : 0.6); if (A.leapT > 0.55) A.leapT = A.hop = 0; }
function ppOwn(A, dt, d) {
  if (A.st === 'follow') {
    if (!A.S.cat && PP.stick && !PP.stick.by && d < 30) petGo(A, 'stick'); else if (A.S.cat && PP.yarn && d < 18) petGo(A, 'yarn'); else {
      A.playT = (A.playT ?? 6 + Math.random() * 8) - dt; if (A.playT < 0 && A.giftT > 0 && A.rest > 2 && A.rest < 20) { A.playT = 5; const B = PET.list.find(q => q !== A && q.tame && q.st === 'follow' && q.giftT > 0 && q.rest > 1 && !(q.patT > 0) && Math.hypot(q.x - A.x, q.z - A.z) < 6 && Math.abs(q.y - A.y) < 0.5); if (B) ppGame(A, B); } if (A.st !== 'play') return false; }
  }
  if (A.st === 'play') { ppPlay(A, dt); return true; }
  if (A.st === 'stick') {
    const S = PP.stick; if (!S) { petGo(A, 'follow'); return true; } A.want = A.leapT ? 'leap' : undefined; const q = Math.hypot(S.x - A.x, S.z - A.z), h = S.y - A.y;
    if (S.by === A) {
      if (A.leapT) { A.v = 3; return true; } petWalk(A, PL.x, PL.z, clamp(d * 1.6, 2, 7), dt);
      if (d < 1.7 || A.t > 16) { PP.got++; petHeart(A, 6); petVoice(A); questEvent('fetch'); const star = PP.got % 5 === 0; if (star) petStar(1); toast(t(star ? 'pets.stick_star' : 'pets.stick_back', { name: t(`pets.${A.S.id}`), n: PP.got }), 2.5); ppEnd('stick'); }
    } else if (S.by) { const B = S.by, k = Math.hypot(B.x - A.x, B.z - A.z); if (k > 1) petWalk(A, B.x, B.z, clamp(k * 2, 1, 7.5), dt); else { A.v *= 1 - Math.min(1, dt * 8); ppFace(A, B.x, B.z, dt); } }
    else if (S.st === 'fly' && S.vy > -9) {
      const l = Math.hypot(S.land.x - A.x, S.land.z - A.z); if (l > 0.3) petWalk(A, S.land.x, S.land.z, clamp(l * 6, 2, 10), dt); else { A.v *= 1 - Math.min(1, dt * 9); ppFace(A, S.x, S.z, dt); }
      if (S.vy < 0 && q < 1.5 && h < 2 && h > 0.4) ppLeap(A); if (A.leapT > 0.12 && q < 1.1 && h < 1.5) ppGrab(A, S, true);
    } else { if (q > 0.4) petWalk(A, S.x, S.z, clamp(q * 4, 2, 9), dt); if (q < 0.6) ppGrab(A, S, false); }
    return true;
  }
  if (A.st === 'yarn') { // stalk, pat it with a paw, run after it again
    const Y = PP.yarn; if (!Y) { petGo(A, 'follow'); return true; } const q = Math.hypot(Y.x - A.x, Y.z - A.z), v = Math.hypot(Y.vx, Y.vz); A.batT = Math.max(0, (A.batT || 0) - dt);
    if (A.leapT) { A.want = 'leap'; petWalk(A, Y.x, Y.z, 3, dt); return true; }
    if (q > 0.45) { A.want = undefined; A.hit = 0; petWalk(A, Y.x, Y.z, clamp(q * 2.4, 1.2, 5.6), dt); if (q > 0.9 && q < 1.5 && v < 1.5 && Math.random() < dt * 1.5) ppLeap(A); }
    else { A.v = 0; A.want = 'bat'; ppFace(A, Y.x, Y.z, dt, 10); A.hit = (A.hit || 0) + dt; if (A.hit > 0.55 && !A.batT) { A.batT = 0.4; A.hit = 0; const b = d > 5 ? Math.atan2(PL.x - Y.x, PL.z - Y.z) + R_(0.5) : A.a + R_(1.1), s = 2.2 + Math.random() * 1.6; Y.vx = Math.sin(b) * s; Y.vz = Math.cos(b) * s; Y.vy = 0; noiseBurst(0.07, 500, 2, 0.08); if (Math.random() < 0.3) petVoice(A); ppSend(Y); } }
    return true;
  }
  return false;
}
function ppGrab(A, S, air) {
  S.by = A; S.o.visible = false; A.P.stick.visible = true; A.t = 0; evAct('toy', S.kind, 0); tone(700, 0.08, 0.05, 'triangle');
  if (air) { PP.caught++; petHeart(A, 4); tone(988, 0.2, 0.07, 'triangle', 0.08); toast(t('pets.stick_air', { name: t(`pets.${A.S.id}`) }), 2.5); }
}

// ---------- two animals play: a bow, then they chase each other round, taking turns ----------
function ppGame(A, B) { const G = { a: A, b: B, t: 0, an: Math.atan2(A.x - B.x, A.z - B.z), x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, over: false }; for (const q of [A, B]) { petGo(q, 'play'); q.game = G; q.playT = 16 + Math.random() * 20; q.rest = 0; } PP.games.push(G); petVoice(A); return G; }
function ppPlay(A, dt) {
  const G = A.game; if (!G || G.over) { petGo(A, A.tame ? 'follow' : 'idle', 'sit'); A.game = null; return; }
  const B = G.a === A ? G.b : G.a, q = Math.hypot(B.x - A.x, B.z - A.z), first = G.a === A;
  if (G.t < 1.9 || G.t > 7.2) { A.v = 0; ppFace(A, B.x, B.z, dt); A.want = G.t > 7.2 ? 'sit' : first ? (G.t < 1.4 ? 'bow' : undefined) : G.t > 0.7 ? 'bow' : 'sit'; return; }
  A.want = undefined; const run = (Math.floor((G.t - 1.9) / 2.65) % 2 === 0) === first;
  if (run) petWalk(A, G.x + Math.sin(G.an) * 1.5, G.z + Math.cos(G.an) * 1.5, 3.8, dt); else if (q > 0.75) petWalk(A, B.x, B.z, 3.6, dt); else { A.v *= 1 - Math.min(1, dt * 6); if (Math.random() < dt * 2) ppLeap(A); }
  if (A.leapT) A.want = 'leap';
}
// a stray on its own finds something to do
function ppIdle(A) { const r = Math.random(), w = A.S.cat ? (r < 0.35 ? 'wash' : r < 0.55 ? 'nap' : r < 0.8 ? 'sit' : undefined) : r < 0.15 ? 'nap' : r < 0.55 ? 'sit' : undefined; petGo(A, 'idle', w === 'nap' ? 'lie' : w); if (w === 'nap' || w === 'wash') A.wait = 6 + Math.random() * 6; A.nap = w === 'nap'; }
function ppWild(A, dt, d) {
  if (A.st === 'play') { ppPlay(A, dt); return true; }
  if (A.st === 'idle' && !A.nap && d < 45) { A.playT = (A.playT ?? 3 + Math.random() * 9) - dt; if (A.playT < 0) { A.playT = 4; const B = PET.list.find(q => q !== A && !q.tame && q.P && (q.st === 'idle' || q.st === 'walk') && !q.nap && Math.hypot(q.x - A.x, q.z - A.z) < 13 && Math.hypot(q.x - PL.x, q.z - PL.z) > 5.5); if (B) { ppGame(A, B); return true; } } }
  return false;
}

// ---------- poses on top of the usual ones, each fades in and out ----------
const ppMix = (r, x, y, z, w) => { r.x += (x - r.x) * w; if (y !== null) r.y += (y - r.y) * w; if (z !== null) r.z += (z - r.z) * w; };
function ppPose(A, dt) {
  const P = A.P, cat = !!P.S.cat, m = A.m || (A.m = { bow: 0, wash: 0, bat: 0, leap: 0, nap: 0 }); let any = 0;
  for (const n in m) { m[n] += (((n === 'nap' ? A.nap : A.want === n) ? 1 : 0) - m[n]) * Math.min(1, dt * (n === 'leap' ? 18 : 7)); if (m[n] < 0.004) m[n] = 0; any += m[n]; }
  for (const l of P.legs) l.h.rotation.z = 0; P.tongue.visible = false; if (!any) return;
  const { bow, wash, bat, leap, nap } = m, B = P.body, N = P.neck.rotation, H = P.head.rotation;
  if (bow) { B.position.y += (P.Y * 0.8 - B.position.y) * bow; ppMix(B.rotation, 0.42, null, Math.sin(TT * 11) * 0.06, bow); for (const { h, q, f } of P.legs) { ppMix(h.rotation, f ? -1.62 : -0.42, null, null, bow); ppMix(q.rotation, f ? 0.12 : 0.1, null, null, bow); } ppMix(N, -0.75, null, null, bow); ppMix(P.t1.rotation, 1.25, null, null, bow); }
  if (bat) { const u = Math.sin(TT * 13) * 0.35; B.position.y += (P.Y * 0.95 - B.position.y) * bat; ppMix(B.rotation, -0.3, null, null, bat); for (const { h, q, f, s } of P.legs) { ppMix(h.rotation, f ? (s < 0 ? -1.25 + u : -0.35) : -0.25, null, null, bat); ppMix(q.rotation, f ? (s < 0 ? 0.5 : 0.35) : 0.75, null, null, bat); } ppMix(N, 0.75, null, null, bat); ppMix(P.t1.rotation, 1.1, null, null, bat); }
  if (leap) { ppMix(B.rotation, -0.5, null, null, leap); for (const { h, q, f, s } of P.legs) { ppMix(h.rotation, (f ? -1.15 : 1) + s * 0.12, null, null, leap); ppMix(q.rotation, f ? 0.75 : 0.35, null, null, leap); } ppMix(N, 0.25, null, null, leap); ppMix(P.t1.rotation, 0.9, null, null, leap); if (!cat && !P.stick.visible) P.jaw.rotation.x = 0.7 * leap; }
  if (wash) { const u = Math.sin(TT * 7); for (const { h, q, f, s } of P.legs) if (f && s > 0) { ppMix(h.rotation, -0.43 + u * 0.06, null, 0.12, wash); ppMix(q.rotation, -1.75, null, null, wash); } ppMix(N, 0.8, 0, null, wash); ppMix(H, -0.05 + u * 0.16, 0.15, 0.22, wash); if (wash > 0.6) { P.lids.visible = true; P.tongue.visible = u > -0.5; } }
  if (nap && cat) { ppMix(N, 0.55, 0.5, null, nap); ppMix(H, 0.1, 0.35, 0.35, nap); ppMix(P.t1.rotation, 0.2, 1, null, nap); ppMix(P.t2.rotation, 0, 1.5, null, nap); }
}

// ---------- every frame ----------
function ppNet(w, v) {
  if (!evPl(EV.from) || w !== 1 && w !== 2) return; const k = `${EV.from}:${w}`, S = PP.far.get(k); if (S) { ppDrop(S); PP.far.delete(k); }
  if (Array.isArray(v) && v.length === 6 && v.every(Number.isFinite) && evWith(evPl(EV.from)) && Math.hypot(v[0] - PL.x, v[2] - PL.z) < 80) PP.far.set(k, ppToy(w, ...v));
}
function ppTick(dt) {
  PP.cd -= dt; const away = petAway();
  for (const k of ['stick', 'yarn']) { const S = PP[k]; if (!S) continue; if (!S.by) ppFly(S, dt); else S.t += dt; const far = Math.hypot(S.x - PL.x, S.z - PL.z) > 45 && !S.by; if (away || far || (k === 'yarn' ? S.t > 17 : S.t > (S.by ? 40 : 14)) || S.by && S.by.st !== 'stick') { const L = PET.list.filter(A => A.st === k); ppEnd(k); if (k === 'yarn' && !away && L.length) { for (const A of L) petHeart(A, 5); petVoice(L[0], 'purr'); } } }
  for (const G of [...PP.games]) { G.t += dt; G.an += dt * 2.1; const tame = G.a.tame, x = Math.hypot(G.x - PL.x, G.z - PL.z); if (G.t > 8.4 || [G.a, G.b].some(q => q.st !== 'play' || q.game !== G || q.patT > 0 || q.stuck > 1.5) || tame && (x > 8 || PET.sp > 3 || away)) { G.over = true; PP.games.splice(PP.games.indexOf(G), 1); if (G.t > 8.4) petHeart(G.a, 2); } }
  for (const [k, S] of PP.far) { ppFly(S, dt); if (S.t > 14 || !evPl(+k.split(':')[0])) { ppDrop(S); PP.far.delete(k); } }
  // nobody walks through anybody: animals gently push each other apart
  const L = PET.list.filter(A => A.P && A.P.g.visible); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const A = L[i], B = L[j], x = B.x - A.x, z = B.z - A.z, q = Math.hypot(x, z), r = (A.S.cat ? 0.3 : 0.42) + (B.S.cat ? 0.3 : 0.42); if (q > r || Math.abs(A.y - B.y) > 0.6) continue; const ux = q > 0.01 ? x / q : Math.sin(i), uz = q > 0.01 ? z / q : Math.cos(i), k = Math.min(r - q, dt * 2.2);
    for (const [Q, s] of [[A, -1], [B, 1]]) { if (Q.st === 'stay' || Q.st === 'eat') continue; const X = Q.x + ux * k * s, Z = Q.z + uz * k * s; if (!blockedAt(X, Z, Q.y, Q.x, Q.z) && Math.abs(groundAt(X, Z, Q.y + 0.35) - Q.y) < 0.5) { Q.x = X; Q.z = Z; } }
  }
  const zz = (A) => { if (!A.nap || !A.P || !A.P.g.visible || Math.hypot(A.x - PL.x, A.z - PL.z) > 16 || Math.random() > dt * 0.9) return; let s = PP.zs.find(q => !q.visible); if (!s) { if (PP.zs.length > 11) return; s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ppMats().z, transparent: true, depthWrite: false })); scene.add(s); PP.zs.push(s); } s.visible = true; s.userData.t = 0; s.position.set(A.x + Math.sin(A.a) * 0.3, A.y + 0.4 * A.S.s, A.z + Math.cos(A.a) * 0.3); };
  for (const A of PET.list) zz(A); for (const M of PET.far.values()) for (const A of M.m.values()) zz(A);
  for (const s of PP.zs) if (s.visible) { const u = s.userData.t += dt, k = 0.07 + u * 0.05; s.position.y += dt * 0.28; s.position.x += Math.sin(u * 3) * dt * 0.1; s.scale.set(k, k, 1); s.material.opacity = clamp(u * 4, 0, 1) * clamp((2.6 - u) * 1.4, 0, 1); if (u > 2.6) s.visible = false; }
  if ((PP.hudT -= dt) < 0) { PP.hudT = 0.2; const k = PET.n && !away && !paused ? ppNext() || (PP.stick || PP.yarn ? PP.key : '') : ''; if (k !== PP.key || !PP.el) { PP.key = k; PP.el = $('petBtn'); PP.el.classList.toggle('on', !!k); if (k) $('petBtnT').textContent = t(k === 'stick' ? 'pets.b_stick' : 'pets.b_yarn'); } }
}
