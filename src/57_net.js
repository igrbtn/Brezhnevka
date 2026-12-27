// ===== multiplayer: rooms by code through the relay, remote players, shared cars and props (docs/multiplayer.md) =====
// Physics runs on every client. Whoever drives a car or knocks a prop sends its pose; everyone else
// moves that body kinematically. The relay only forwards and remembers parked cars and resting props.
const NET = { ws: null, room: null, want: null, me: null, host: null, players: new Map(), creator: false, spawned: false, retry: 0, sendT: 0, propT: 0.05, parked: {}, rest: {}, pings: [], hashCode: null, hashUsed: false, wasDriving: false };
const NET_CODE = /^[A-HJKMNP-Z2-9]{4}$/;
const EMOS = ['hi', 'lol', 'love', 'wow', 'cool'];
{ const h = location.hash.slice(1).toUpperCase(); if (NET_CODE.test(h)) NET.hashCode = h; }

function netUrl() {
  const h = location.hostname;
  if (location.protocol === 'file:' || h === 'localhost' || h === '127.0.0.1') return 'ws://' + (h || 'localhost') + ':' + (+new URLSearchParams(location.search).get('relay') || 8980);
  return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/brezhnevka/ws';
}
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
function netSend(m) { if (NET.ws && NET.ws.readyState === 1 && NET.room) NET.ws.send(JSON.stringify(m)); }
const nickOf = (p) => p ? t(`nick.${p.nick}`) : '';
function secId(sec) { if (!sec) return 0; if (!sec.sid) sec.sid = sec.B.key + '/' + sec.B.sections.indexOf(sec); return sec.sid; }

// ---------- connection ----------
function netOpen(first) {
  if (NET.ws) { const o = NET.ws; NET.ws = null; try { o.close(); } catch (e) { /* already closed */ } }
  let ws;
  try { ws = new WebSocket(netUrl()); } catch (e) { toast(t('net.down'), 3); NET.want = null; netUI(); return; }
  NET.ws = ws; netUI(t('net.connecting'));
  ws.onopen = () => { ws.send(JSON.stringify(first)); };
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } if (NET.ws === ws) netMsg(m); };
  ws.onclose = () => {
    if (NET.ws !== ws) return;
    NET.ws = null;
    const had = NET.room; netDrop();
    if (had && NET.want === had && NET.retry < 6) {
      NET.retry++; toast(t('net.lost'), 2);
      setTimeout(() => { if (!NET.ws && NET.want === had) netOpen({ t: 'join', room: had }); }, 1500 * NET.retry);
    } else if (NET.want) { NET.want = null; toast(t('net.down'), 3); }
    netUI();
  };
}
function netCreate() { NET.creator = true; NET.spawned = true; NET.want = '?'; netOpen({ t: 'create', spawn: netSpawnHere() }); }
function netJoin(code) { NET.creator = false; NET.spawned = false; NET.want = code; netOpen({ t: 'join', room: code }); }
function netLeave() {
  NET.want = null;
  if (NET.ws) { const o = NET.ws; NET.ws = null; try { o.send(JSON.stringify({ t: 'leave' })); o.close(); } catch (e) { /* ignore */ } }
  netDrop(); NET.parked = {}; NET.rest = {};
  history.replaceState(null, '', location.pathname + location.search);
  toast(t('net.left'), 2); netUI();
}
function netDrop() {
  for (const P of NET.players.values()) netRemovePlayer(P, true);
  NET.players.clear(); NET.room = null;
  for (const P of PHYS.props.values()) if (P.netCtl) netReleaseProp(P);
}
function netSpawnHere() {
  const sec = ACT.sec || homeSection;
  const dir = new THREE.Vector3(0, 0, 1).transformDirection(sec.m);
  return [r2(sec.ent.x + dir.x * 2.5), r2(sec.ent.z + dir.z * 2.5), r2(Math.atan2(dir.x, dir.z)), 0];
}
function netLink() { return location.origin + location.pathname + '#' + NET.room; }
function netCopy() {
  const link = netLink();
  try { if (navigator.clipboard) return navigator.clipboard.writeText(link).then(() => true, () => false); } catch (e) { /* insecure context */ }
  return Promise.resolve(false);
}

// ---------- messages ----------
function netMsg(m) {
  switch (m.t) {
    case 'joined': {
      const first = NET.room !== m.room && !NET.retry;
      NET.room = m.room; NET.want = m.room; NET.retry = 0; NET.me = m.you; NET.host = m.host;
      for (const p of m.players) netAddPlayer(p);
      NET.parked = m.cars || {}; NET.rest = m.props || {};
      for (const C of CARS.values()) if (C !== DRIVE.car) netOnCar(C);
      for (const P of PHYS.props.values()) netOnProp(P);
      history.replaceState(null, '', location.pathname + location.search + '#' + m.room);
      if (!NET.spawned && m.spawn) {
        NET.spawned = true;
        if (DRIVE.car) exitCar();
        updateBlocks(m.spawn[0], m.spawn[1], true);
        tp(m.spawn[0], 0, m.spawn[1], m.spawn[2], 0);
      }
      if (first && NET.creator) netCopy().then(ok => toast(t(ok ? 'net.created' : 'net.created_nocopy', { code: m.room }), 5));
      else if (first) { toast(t('net.joined', { code: m.room, nick: nickOf(m.you) }), 4); sfx('ding'); }
      evHello(); netUI(); break;
    }
    case 'err': NET.want = null; toast(t(m.e === 'full' ? 'net.full' : 'net.nope'), 3); if (NET.ws) { const o = NET.ws; NET.ws = null; o.close(); } netDrop(); netUI(); break;
    case 'pj': netAddPlayer(m.p); evHello(); toast(t('net.came', { nick: nickOf(m.p) }), 2.5); sfx('ding'); netUI(); break;
    case 'pl': { const P = NET.players.get(m.id); if (P) { toast(t('net.left_p', { nick: nickOf(P) }), 2.5); netRemovePlayer(P); NET.players.delete(m.id); } netUI(); break; }
    case 'host': NET.host = m.id; break;
    default: {
      const P = NET.players.get(m.f);
      if (m.t === 'st' && P) netSt(P, m);
      else if (m.t === 'ev') evMsg(m);
      else if (m.t === 'car') netCarMsg(m);
      else if (m.t === 'prop' && Array.isArray(m.l)) for (const e of m.l) netPropMsg(e);
      else if (m.t === 'ball') netRemoteBall(m);
      else if (m.t === 'hit') netHitMsg(m, P);
      else if (m.t === 'emo' && P) netShowEmo(P, m.k);
      else if (m.t === 'ping' && P && Array.isArray(m.p)) { netShowPing(m.p, P); }
      else if (m.t === 'horn' && P) netHornAt(P.pos);
    }
  }
}

// ---------- remote players ----------
function netLabel(text, color) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const g = cv.getContext('2d');
  g.font = 'bold 32px system-ui, sans-serif';
  const w = Math.min(250, g.measureText(text).width + 30);
  g.fillStyle = 'rgba(10,12,18,0.62)';
  if (g.roundRect) { g.beginPath(); g.roundRect((256 - w) / 2, 8, w, 48, 22); g.fill(); } else g.fillRect((256 - w) / 2, 8, w, 48);
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, fog: false }));
  s.scale.set(1.3, 0.325, 1); s.renderOrder = 10;
  return s;
}
function netAvatar(color) {
  const g = new THREE.Group(), c = new THREE.Color(color);
  const coat = std({ color: c, roughness: 0.8 }), dark = std({ color: 0x24252c, roughness: 0.9 }), skin = std({ color: 0xf0c8a0, roughness: 0.7 }), white = std({ color: 0xf4f4f0, roughness: 0.9 });
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const lg = group(s * 0.1, 0.6, 0, 0, g); cyl(0.075, 0.07, 0.58, dark, 0, -0.29, 0, lg, 8); box(0.13, 0.08, 0.22, dark, 0, -0.56, -0.04, lg); legs.push(lg);
    const ag = group(s * 0.29, 1.32, 0, 0, g); cyl(0.06, 0.055, 0.55, coat, 0, -0.26, 0, ag, 8); sph(0.065, skin, 0, -0.55, 0, ag); ag.rotation.z = s * 0.12; arms.push(ag);
  }
  cyl(0.2, 0.27, 0.82, coat, 0, 0.98, 0, g, 12);
  cyl(0.15, 0.17, 0.1, white, 0, 1.38, 0, g, 12);
  sph(0.165, skin, 0, 1.56, 0, g);
  for (const s of [-1, 1]) sph(0.025, dark, s * 0.06, 1.59, -0.15, g, { cast: false });
  hat(g, 0, 1.63, 0, 0.175, 0.1, -0.12);
  return { g, legs, arms };
}
function netAddPlayer(p) {
  if (NET.players.has(p.id)) return NET.players.get(p.id);
  const A = netAvatar(p.color);
  scene.add(A.g); A.g.visible = false;
  const label = netLabel(t(`nick.${p.nick}`), p.color); label.position.y = 2.15; A.g.add(label);
  const P = { id: p.id, nick: p.nick, color: p.color, A, label, pos: new THREE.Vector3(), tgt: new THREE.Vector3(), yaw: 0, tyaw: 0, sec: 0, car: null, init: false, walk: 0, emo: null };
  NET.players.set(p.id, P);
  // screen marker: where the friend is, how far, tap to go there
  const mk = document.createElement('div'); mk.className = 'mk'; mk.style.setProperty('--c', p.color);
  mk.innerHTML = MK_HTML; mk.lastChild.addEventListener('click', (e) => { e.stopPropagation(); netGoTo(P); });
  $('marks').appendChild(mk); P.mk = mk;
  return P;
}
function netRemovePlayer(P) {
  if (P.mk) P.mk.remove();
  if (P.car) netReleaseCar(P.car);
  scene.remove(P.A.g); if (P.bun) scene.remove(P.bun);
  P.A.g.traverse(o => { if (o.isMesh || o.isSprite) { if (o.geometry) o.geometry.dispose(); if (o.material.map && o.isSprite) o.material.map.dispose(); } });
}
function netSt(P, m) {
  if (!Array.isArray(m.p) || m.p.length < 4) return;
  P.tgt.set(+m.p[0], +m.p[1], +m.p[2]); P.tyaw = +m.p[3]; P.sec = m.s || 0;
  const mode = m.m || 0; if (P.mode !== mode) { P.mode = mode; P.init = false; }
  P.ride = Array.isArray(m.r) ? m.r : null; P.w = m.w; P.pitch = +m.u || 0; P.held = !!m.h; P.crown = !!m.q; P.zap = !!m.z; P.sw = m.k || 0;
  if (!P.init || P.pos.distanceTo(P.tgt) > 12) { P.pos.copy(P.tgt); P.yaw = P.tyaw; P.init = true; }
  const car = typeof m.c === 'string' ? m.c : null;
  if (P.car && P.car !== car) netReleaseCar(P.car, m.v);
  P.car = car;
  if (car && Array.isArray(m.cp)) {
    // both took the wheel at the same moment: the lower id drives, the other becomes a passenger
    if (DRIVE.car && DRIVE.car.spec.id === car && P.id < NET.me.id) { exitCar(); setTimeout(() => paxSit(P), 0); }
    const C = CARS.get(car) || netSpawnCar(car, m.ck, m.cp);
    if (C && C !== DRIVE.car) { netLockCar(C, P); C.net = { p: m.cp, v: m.v || [0, 0, 0], t: TT }; }
  }
}

// ---------- cars ----------
// a car from a block that is not loaded here is made from what its driver tells about it
function netSpawnCar(id, ck, p) {
  const B = blocks.get(id.split(':')[0]);
  const spec = B && B.cars.find(s => s.id === id);
  if (spec) return spawnCar(spec, null); if (!Array.isArray(ck) || !W_M.car[ck[0]] || ck[1] && !Object.hasOwn(KINDS, ck[1]) || id.length > 40 || CARS.size > 90 || !p.every(Number.isFinite) || Math.hypot(p[0] - PL.x, p[2] - PL.z) > 400) return null;
  return spawnCar({ id, x: p[0], z: p[2], ry: 0, color: ck[0], kind: ck[1] || undefined }, null);
}
function netLockCar(C, P) {
  if (C.remoteBy === P) return;
  if (C.veh) { C.veh.removeFromWorld(PHYS.world); C.veh = null; C.parking = false; }
  C.remoteBy = P; C.owner = null; setDriveShape(C, true);
  C.b.type = CANNON.Body.KINEMATIC; C.b.allowSleep = false; C.b.wakeUp();
  for (const h of C.V.heads) h.material = carMats.headOn;
}
function netReleaseCar(id, v) {
  const C = CARS.get(id); if (!C || !C.remoteBy) return;
  C.remoteBy = null; C.net = null; setDriveShape(C, false);
  C.b.type = CANNON.Body.DYNAMIC; C.b.allowSleep = true; C.b.wakeUp();
  if (Array.isArray(v)) C.b.velocity.set(+v[0] || 0, +v[1] || 0, +v[2] || 0);
  C.b.angularVelocity.set(0, 0, 0);
  for (const h of C.V.heads) h.material = carMats.headOff;
}
function netPose(b, p) {
  b.position.set(+p[0], +p[1], +p[2]); b.quaternion.set(+p[3], +p[4], +p[5], +p[6]); b.quaternion.normalize();
  b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); b.aabbNeedsUpdate = true;
}
function bodyPose(b) { const p = b.position, q = b.quaternion; return [r2(p.x), r2(p.y), r2(p.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w)]; }
function netOnCar(C) {
  const p = NET.parked[C.spec.id]; if (!p || C.remoteBy) return;
  netPose(C.b, p); C.b.sleep(); C.drawn = false;
}
function netCarMsg(m) {
  if (typeof m.id !== 'string' || !Array.isArray(m.p)) return;
  NET.parked[m.id] = m.p;
  const C = CARS.get(m.id);
  if (!C || C === DRIVE.car) return;
  if (C.remoteBy) netReleaseCar(m.id);
  if (C.veh) { C.veh.removeFromWorld(PHYS.world); C.veh = null; C.parking = false; setDriveShape(C, false); }
  netPose(C.b, m.p); C.b.sleep(); C.drawn = false;
}
// called when our own car has rolled to a stop after we got out
function netParked(C) {
  if (!NET.room) return;
  const p = bodyPose(C.b); NET.parked[C.spec.id] = p;
  netSend({ t: 'car', id: C.spec.id, p });
}
function netCanEnter(C) {
  if (!C.remoteBy) return true;
  toast(t('net.busy', { nick: nickOf(C.remoteBy) }), 2); return false;
}
const _nq = new CANNON.Quaternion();
function netDriveRemote(C, dt) {
  const n = C.net; if (!n) return;
  const age = Math.min(0.3, TT - n.t), b = C.b, p = n.p, v = n.v;
  const tx = +p[0] + (+v[0] || 0) * age, ty = +p[1] + (+v[1] || 0) * age, tz = +p[2] + (+v[2] || 0) * age;
  if (Math.hypot(tx - b.position.x, tz - b.position.z) > 8) { b.position.set(tx, ty, tz); b.velocity.set(0, 0, 0); }
  else b.velocity.set((tx - b.position.x) * 8 + (+v[0] || 0), (ty - b.position.y) * 8 + (+v[1] || 0), (tz - b.position.z) * 8 + (+v[2] || 0));
  _nq.set(+p[3], +p[4], +p[5], +p[6]); _nq.normalize();
  b.quaternion.slerp(_nq, 1 - Math.exp(-dt * 12), b.quaternion);
  b.angularVelocity.set(0, 0, 0);
  const sp = Math.hypot(+v[0] || 0, +v[2] || 0);
  for (const W of C.V.wheels) W.spin.rotation.z -= sp * dt / 0.32;
}

// ---------- props ----------
function netTouch(P, o) {
  if (!NET.room || P.spec.thrown || P.netCtl || !o) return;
  const op = o.userData && o.userData.prop;
  if (o === PHYS.player || (DRIVE.car && o === DRIVE.car.b) || (op && (op.spec.mine || op.mineT > TT - 3))) P.mineT = TT;
}
function netOnProp(P) {
  const p = NET.rest[P.spec.id]; if (!p) return;
  netPose(P.b, p); P.b.sleep(); P.drawn = false;
}
function netReleaseProp(P) {
  P.netCtl = null; P.b.type = CANNON.Body.DYNAMIC; P.b.wakeUp();
}
function netPropMsg(e) {
  if (!Array.isArray(e) || typeof e[0] !== 'string' || e.length < 9) return;
  const pose = e.slice(1, 8);
  if (e[8] === 1) NET.rest[e[0]] = pose;
  const P = PHYS.props.get(e[0]); if (!P) return;
  P.mineT = 0;
  if (e[8] === 1) { if (P.netCtl) netReleaseProp(P); netPose(P.b, pose); P.b.sleep(); P.drawn = false; return; }
  if (!P.netCtl) { P.b.type = CANNON.Body.KINEMATIC; P.b.wakeUp(); }
  P.netCtl = { p: pose, t: TT };
}
function netMoveProps(dt) {
  for (const P of PHYS.props.values()) {
    const n = P.netCtl; if (!n) continue;
    if (TT - n.t > 2) { netReleaseProp(P); continue; }
    const b = P.b, p = n.p;
    if (b.position.distanceTo(V3(+p[0], +p[1], +p[2])) > 6) { b.position.set(+p[0], +p[1], +p[2]); b.velocity.set(0, 0, 0); }
    else b.velocity.set((+p[0] - b.position.x) * 10, (+p[1] - b.position.y) * 10, (+p[2] - b.position.z) * 10);
    _nq.set(+p[3], +p[4], +p[5], +p[6]); _nq.normalize();
    b.quaternion.slerp(_nq, 1 - Math.exp(-dt * 14), b.quaternion);
    b.angularVelocity.set(0, 0, 0);
  }
}
function netSendProps() {
  const l = [];
  for (const P of PHYS.props.values()) {
    if (!P.mineT || P.spec.thrown || P.netCtl) continue;
    const b = P.b, still = b.sleepState === CANNON.Body.SLEEPING || (TT - P.mineT > 12 && b.velocity.lengthSquared() < 0.05);
    const pose = bodyPose(b);
    if (still) { P.mineT = 0; NET.rest[P.spec.id] = pose; }
    l.push([P.spec.id, ...pose, still ? 1 : 0]);
    if (l.length >= 20) break;
  }
  if (l.length) netSend({ t: 'prop', l });
}

// ---------- snowballs ----------
function netBall(P) {
  P.spec.mine = true;
  if (!NET.room) return;
  const b = P.b;
  netSend({ t: 'ball', p: [r2(b.position.x), r2(b.position.y), r2(b.position.z)], v: [r2(b.velocity.x), r2(b.velocity.y), r2(b.velocity.z)] });
}
function netRemoteBall(m) {
  if (!Array.isArray(m.p) || !Array.isArray(m.v)) return;
  const P = spawnProp({ id: 'rb' + Math.random(), type: 'snow', r: 0.1, x: +m.p[0], y: +m.p[1], z: +m.p[2], awake: true, thrown: true, life: 6, from: m.f });
  if (P) P.b.velocity.set(+m.v[0], +m.v[1], +m.v[2]);
}
function netBallHits() {
  for (const B of PHYS.props.values()) {
    if (!B.spec.mine || B.dead) continue;
    const bp = B.b.position;
    for (const P of NET.players.values()) {
      if (!P.A.g.visible || P.car) continue;
      const dy = bp.y - P.pos.y;
      if (dy < 0 || dy > 1.85 || Math.hypot(bp.x - P.pos.x, bp.z - P.pos.z) > 0.42) continue;
      B.dead = true;
      burst(bp.x, bp.y, bp.z, 40, 'snow', 1.3); sfx('thud');
      netSend({ t: 'hit', id: P.id, p: [r2(bp.x), r2(bp.y), r2(bp.z)] });
      toast(t('net.hit_them', { nick: nickOf(P) }), 1.6);
      break;
    }
  }
}
function netHitMsg(m, from) {
  if (!Array.isArray(m.p)) return;
  const [x, y, z] = m.p.map(Number);
  let best = null, bd = 3;
  for (const B of PHYS.props.values()) if (B.spec.from === m.f && !B.dead) { const d = B.b.position.distanceTo(V3(x, y, z)); if (d < bd) { bd = d; best = B; } }
  if (best) best.dead = true;
  burst(x, y, z, 40, 'snow', 1.3);
  if (NET.me && m.id === NET.me.id) {
    toast(t('net.hit_by', { nick: nickOf(from) }), 2);
    PHYS.shake = Math.min(1, PHYS.shake + 0.6); sfx('thud');
    for (let i = 0; i < 30; i++) emit(PART.soft, camera.position.x + R_(0.4), camera.position.y + R_(0.3), camera.position.z + R_(0.4), R_(1.5), Math.random() * 1.5, R_(1.5), 0.8, 0.06, 0.95, 0.97, 1, 5, 1.5);
  }
}

// ---------- emotes, "here" marker, horn ----------
const EMO_TEX = {};
function emoCanvas(k) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.94)'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
  g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#3a2410';
  const face = (fill) => { g.fillStyle = fill; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.fill(); g.stroke(); };
  if (k === 'hi') {
    g.fillStyle = '#ffc94a';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(42 + i * 14, 44, 7, 22, (i - 1.5) * 0.12, 0, 7); g.fill(); g.stroke(); }
    g.beginPath(); g.ellipse(32, 72, 8, 18, -0.9, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(62, 78, 28, 24, 0, 0, 7); g.fill(); g.stroke();
  } else if (k === 'lol') {
    face('#ffc94a');
    for (const x of [48, 80]) { g.beginPath(); g.moveTo(x - 9, 56); g.lineTo(x, 48); g.lineTo(x + 9, 56); g.stroke(); }
    g.fillStyle = '#7a2010'; g.beginPath(); g.moveTo(40, 70); g.quadraticCurveTo(64, 108, 88, 70); g.closePath(); g.fill(); g.stroke();
  } else if (k === 'love') {
    g.fillStyle = '#ff3b5c'; g.beginPath(); g.moveTo(64, 104);
    g.bezierCurveTo(12, 70, 22, 22, 64, 44); g.bezierCurveTo(106, 22, 116, 70, 64, 104); g.fill();
  } else if (k === 'wow') {
    face('#ffc94a');
    g.fillStyle = '#3a2410'; for (const x of [48, 80]) { g.beginPath(); g.arc(x, 54, 7, 0, 7); g.fill(); }
    g.beginPath(); g.ellipse(64, 86, 10, 14, 0, 0, 7); g.fill();
  } else {
    g.fillStyle = '#ffb820'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 50; g.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); }
    g.closePath(); g.fill(); g.stroke();
  }
  return cv;
}
function emoTex(k) {
  if (!EMO_TEX[k]) { const tx = new THREE.CanvasTexture(emoCanvas(k)); tx.colorSpace = THREE.SRGBColorSpace; EMO_TEX[k] = tx; }
  return EMO_TEX[k];
}
function netShowEmo(P, k) {
  if (!EMOS.includes(k)) return;
  if (P.emo) P.A.g.remove(P.emo.s);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emoTex(k), transparent: true, depthTest: false, fog: false }));
  s.renderOrder = 11; s.position.y = 2.6; P.A.g.add(s);
  P.emo = { s, t: 0 };
  tone(660 + EMOS.indexOf(k) * 80, 0.15, 0.06, 'triangle');
}
function netEmo(k) {
  if (!NET.room || paused) return;
  netSend({ t: 'emo', k });
  const el = $('emoMe'); el.style.backgroundImage = 'url(' + emoCanvas(k).toDataURL() + ')';
  el.classList.add('on'); clearTimeout(netEmo.tm); netEmo.tm = setTimeout(() => el.classList.remove('on'), 1300);
  tone(660 + EMOS.indexOf(k) * 80, 0.15, 0.06, 'triangle');
  $('emoBar').classList.remove('open');
}
const _pr = new THREE.Raycaster();
function netPingHere() {
  if (!NET.room || paused) return;
  if (DRIVE.car) { DRIVE.hornT = 0.5; tone(415, 0.5, 0.12, 'sawtooth'); tone(520, 0.5, 0.08, 'sawtooth'); netSend({ t: 'horn' }); return; }
  _pr.setFromCamera(_c0, camera); _pr.far = 160;
  const targets = [];
  for (const B of blocks.values()) targets.push(B.g);
  if (LOC.inSec) targets.push(APT.group, STAIR.group);
  const hit = _pr.intersectObjects(targets, true).find(h => h.object.visible && !h.object.isPoints && !h.object.isSprite);
  let p;
  if (hit) p = hit.point;
  else {
    const d = _pr.ray.direction, o = _pr.ray.origin;
    const k = d.y < -0.02 ? Math.min(160, -o.y / d.y) : 60;
    p = o.clone().addScaledVector(d, k);
  }
  const arr = [r2(p.x), r2(p.y), r2(p.z)];
  netSend({ t: 'ping', p: arr });
  netShowPing(arr, { nick: NET.me.nick, color: NET.me.color });
}
function netShowPing(p, P) {
  const g = new THREE.Group(); g.position.set(+p[0], +p[1], +p[2]); scene.add(g);
  const mat = new THREE.MeshBasicMaterial({ color: P.color, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 70, 12, 1, true).translate(0, 35, 0), mat); g.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.85, 28).rotateX(-Math.PI / 2).translate(0, 0.04, 0), mat.clone()); g.add(ring);
  const label = netLabel(t('net.here_by', { nick: nickOf(P) }), P.color); label.position.y = 2.4; label.scale.multiplyScalar(1.4); g.add(label);
  NET.pings.push({ g, t: 8, beam, ring, label });
  while (NET.pings.length > 8) netDropPing(NET.pings.shift());
  tone(990, 0.12, 0.08, 'sine'); tone(1320, 0.18, 0.06, 'sine', 0.1);
}
function netDropPing(K) { scene.remove(K.g); K.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
function netHornAt(pos) {
  const d = Math.hypot(pos.x - PL.x, pos.z - PL.z), k = clamp(1 - d / 90, 0, 1);
  if (k < 0.05) return;
  tone(415, 0.5, 0.12 * k, 'sawtooth'); tone(520, 0.5, 0.08 * k, 'sawtooth');
}

// ---------- friend markers ----------
const _mv = new THREE.Vector3(), _cf = new THREE.Vector3();
function netAt(P) { const C = P.car && CARS.get(P.car); return C ? C.b.position : P.pos; }
// the arrow is an svg in a box of its own size and turns inside it: a zero-size element with a css filter left copies of itself
// all over the screen in Chrome, because only the empty box was repainted
const MK_HTML = '<svg viewBox="-16 -16 32 32"><path d="M9 0L-7 9V-9Z"/></svg><span></span>';
function mkTurn(el, a) { const s = `rotate(${Math.round(a * 57.296)})`; if (el._a !== s) { el._a = s; el.firstChild.firstChild.setAttribute('transform', s); } }
function netMark(P, mySec) {
  const el = P.mk;
  if (!el) return;
  if (!P.init || paused) { el.style.display = 'none'; return; }
  // a friend in another world: his line stays under the top edge
  if (!evWith(P)) { const i = [...NET.players.values()].indexOf(P); el.style.display = ''; el.style.transform = `translate(${innerWidth / 2}px,${innerHeight * 0.16 + i * 30}px)`; mkTurn(el, -1.5708); const s = t('net.other_place', { nick: nickOf(P), d: t({ moon: 'net.w_moon', metro: 'net.w_metro', sea: 'net.w_sea', 0: 'net.w_city' }[P.mode || 0] || 'net.w_other') }); if (el.lastChild.textContent !== s) el.lastChild.textContent = s; return; }
  const at = netAt(P), d = Math.hypot(at.x - PL.x, at.z - PL.z);
  const inHouse = !!P.sec && P.sec !== mySec;
  if (d < 14 && !inHouse) { el.style.display = 'none'; return; }
  _mv.set(at.x, at.y + 2.4, at.z);
  camera.getWorldDirection(_cf);
  const behind = (_mv.x - camera.position.x) * _cf.x + (_mv.y - camera.position.y) * _cf.y + (_mv.z - camera.position.z) * _cf.z < 0;
  _mv.project(camera);
  let x = _mv.x, y = _mv.y;
  if (behind) { x = -x; y = -1; }
  const m = 0.86, off = behind || Math.abs(x) > m || Math.abs(y) > m;
  if (off) { const s = m / Math.max(Math.abs(x), Math.abs(y), 1e-3); x *= s; y *= s; }
  if (WEIRD.mirror) x = -x;
  el.style.display = '';
  el.style.transform = `translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-y * 0.5 + 0.5) * innerHeight).toFixed(1)}px)`;
  mkTurn(el, off ? Math.atan2(-y, x) : 1.5708);
  const txt = t('net.mark', { nick: nickOf(P), d: d < 1000 ? Math.round(d) + ' ' + t('net.m') : (d / 1000).toFixed(1) + ' ' + t('net.km') }) + (inHouse ? ' - ' + t('net.in_house') : '');
  if (el.lastChild.textContent !== txt) el.lastChild.textContent = txt;
}
// go down (or up) into the world where the friend is; true: go on with the usual jump next to him
function netWorld(P) {
  const m = P.mode || 0; if (m === evMode() && !m) return true;
  if (GNT.ride || pirBusy() || parkBusy()) { toast(t('net.tp_car'), 2.5); return false; }
  if (m !== 'metro' && m !== 'sea' && m) { toast(t('net.far_moon', { nick: nickOf(P) }), 3.5); return false; }
  if (MAD.mode && MAD.mode !== m) { if (MAD.mode === 'metro') metLeave(); else if (MAD.mode === 'sea') seaLeave(); else { toast(t('net.tp_out'), 2.5); return false; } }
  if (!m) return true;
  const go = P.tgt, wet = P.ride && (P.ride[0] === 's' || P.ride[0] === 'd');
  if (!MAD.mode) { if (m === 'metro') metEnter(); else { seaEnter(); SEA.ride = null; } }
  if (m === 'sea') SEA.wet = !!wet; tp(go.x + 0.7, go.y, go.z + 0.7, P.yaw, 0); PL.ground = !wet; toast(t('net.tp_to', { nick: nickOf(P) }), 2.5); return false;
}
function netGoTo(P) {
  if (DRIVE.car) { toast(t('net.tp_car'), 2.5); return; }
  if (LOC.inSec) { toast(t('net.tp_out'), 2.5); return; }
  if (P.sec) { toast(t('net.tp_house', { nick: nickOf(P) }), 2.5); return; }
  if (!netWorld(P)) return;
  const ride = P.car || paxDino(P);
  const at = netAt(P), a = Math.random() * 6.28;
  const x = at.x + Math.cos(a) * 2, z = at.z + Math.sin(a) * 2;
  updateBlocks(x, z, true);
  tp(x, P.car ? 0 : Math.max(0, at.y), z, Math.atan2(-(at.x - x), -(at.z - z)), 0);
  syncDynamic();
  const el = $('warp'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  tone(660, 0.3, 0.08, 'triangle'); tone(990, 0.4, 0.06, 'triangle', 0.1);
  toast(t('net.tp_to', { nick: nickOf(P) }), 2.5);
  if (ride && paxFree(P.id)) paxSit(P); // a friend on the move: right into the seat next to him
}

// ---------- per frame ----------
function netUpdate(dt) {
  for (let i = NET.pings.length - 1; i >= 0; i--) {
    const K = NET.pings[i]; K.t -= dt;
    const a = clamp(K.t / 1.5, 0, 1);
    K.beam.material.opacity = 0.4 * a; K.ring.material.opacity = 0.6 * a; K.label.material.opacity = a;
    K.ring.scale.setScalar(1 + (TT * 1.5 % 1) * 0.6);
    if (K.t <= 0) { netDropPing(K); NET.pings.splice(i, 1); }
  }
  if (!NET.room) return;
  if (!!DRIVE.car !== NET.wasDriving) { NET.wasDriving = !!DRIVE.car; $('pingBtn').textContent = t(DRIVE.car ? 'net.horn_btn' : 'net.here_btn'); }
  const mySec = secId(ACT.sec), k = 1 - Math.exp(-dt * 10);
  for (const P of NET.players.values()) {
    const g = P.A.g;
    netMark(P, mySec);
    g.visible = evWith(P) && !P.car && (!P.sec || P.sec === mySec);
    const prev = P.pos.clone();
    P.pos.lerp(P.tgt, k);
    let dy = P.tyaw - P.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); P.yaw += dy * k;
    g.position.copy(P.pos); g.rotation.y = P.yaw;
    const sp = Math.hypot(P.pos.x - prev.x, P.pos.z - prev.z) / Math.max(dt, 1e-3);
    P.walk += dt * (4 + sp * 2.2);
    const sw = Math.sin(P.walk) * Math.min(1, sp / 3) * 0.6;
    P.A.legs[0].rotation.x = sw; P.A.legs[1].rotation.x = -sw; P.A.arms[0].rotation.x = -sw * 0.8; P.A.arms[1].rotation.x = sw * 0.8;
    if (P.emo) {
      P.emo.t += dt; const e = P.emo;
      e.s.position.y = 2.6 + e.t * 0.25; e.s.scale.setScalar(0.6 + Math.min(1, e.t * 6) * 0.3); e.s.material.opacity = clamp(3 - e.t, 0, 1);
      if (e.t > 3) { g.remove(e.s); e.s.material.dispose(); P.emo = null; }
    }
  }
  for (const C of CARS.values()) if (C.remoteBy) netDriveRemote(C, dt);
  netMoveProps(dt);
  netBallHits();
  NET.sendT -= dt;
  if (NET.sendT <= 0) {
    NET.sendT += 0.1; if (NET.sendT < 0) NET.sendT = 0.1;
    const m = { t: 'st', p: [r2(PL.x), r2(PL.y), r2(PL.z), r2(PL.yaw)], s: LOC.inSec ? secId(ACT.sec) : 0 };
    if (DRIVE.car) { const b = DRIVE.car.b; m.c = DRIVE.car.spec.id; m.ck = [DRIVE.car.spec.color, DRIVE.car.spec.kind || 0]; m.cp = bodyPose(b); m.v = [r2(b.velocity.x), r2(b.velocity.y), r2(b.velocity.z)]; }
    evState(m); netSend(m);
  }
  NET.propT -= dt;
  if (NET.propT <= 0) { NET.propT += 0.1; if (NET.propT < 0) NET.propT = 0.1; netSendProps(); }
}

// ---------- UI ----------
function netUI(status) {
  document.body.classList.toggle('net', !!NET.room);
  const room = $('room'); room.textContent = '';
  if (NET.room) {
    const b = document.createElement('b'); b.textContent = t('net.room') + ' ' + NET.room; room.appendChild(b);
    const all = [{ ...NET.me, me: true }, ...NET.players.values()];
    for (const p of all) { const i = document.createElement('i'); i.style.color = p.color; i.textContent = nickOf(p) + (p.me ? ' (' + t('net.you') + ')' : ''); room.appendChild(i); }
  }
  $('mFriend').textContent = t(NET.want ? 'net.leave' : 'net.friend');
  $('mCodeRow').classList.toggle('hide', !!NET.want);
  $('mNet').textContent = status || (NET.room ? t('net.status', { code: NET.room, nick: nickOf(NET.me), n: NET.players.size + 1 }) : '');
  if (!NET.want && NET.hashCode && !NET.hashUsed) { $('mPlay').textContent = t('net.join_code', { code: NET.hashCode }); $('mCode').value = NET.hashCode; }
}
// after the main menu's play button: a #CODE link joins that room
function netAfterPlay() {
  if (NET.hashCode && !NET.hashUsed && !NET.want) { NET.hashUsed = true; netJoin(NET.hashCode); }
}
{
  const bar = $('emoBar'), list = $('emoList');
  EMOS.forEach((k, i) => {
    const b = document.createElement('button'); b.style.backgroundImage = 'url(' + emoCanvas(k).toDataURL() + ')';
    const kb = document.createElement('kbd'); kb.textContent = String((i + 6) % 10); b.appendChild(kb);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); audio(); netEmo(k); });
    list.appendChild(b);
  });
  $('emoTog').style.backgroundImage = 'url(' + emoCanvas('hi').toDataURL() + ')';
  $('emoTog').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); bar.classList.toggle('open'); });
  $('pingBtn').textContent = t('net.here_btn');
  $('pingBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); audio(); netPingHere(); });
  $('room').addEventListener('click', () => netCopy().then(ok => toast(ok ? t('net.copied') : t('net.created_nocopy', { code: NET.room }), 2)));
  addEventListener('keydown', (e) => {
    if (!NET.room || e.target.tagName === 'INPUT') return;
    const n = e.code.startsWith('Digit') ? (+e.code.slice(5) + 4) % 10 : -1; // 6 7 8 9 0: the digits 1-5 are the weapons
    if (n >= 0 && n < EMOS.length && !e.repeat) netEmo(EMOS[n]);
    if (e.code === 'KeyG') netPingHere();
  });
  $('mFriend').addEventListener('click', () => {
    if (NET.want) { netLeave(); return; }
    startPlay(false); netCreate();
  });
  const joinCode = () => {
    const c = $('mCode').value.trim().toUpperCase().replace('#', '');
    if (!NET_CODE.test(c)) { $('mNet').textContent = t('net.bad_code'); return; }
    NET.hashUsed = true; startPlay(false); netJoin(c);
  };
  $('mJoin').addEventListener('click', joinCode);
  $('mCode').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') joinCode(); });
}
