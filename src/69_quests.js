// ===== quests: small jobs that lead through the yard, the roof, the city and the Moon; stars open new fireworks =====
// one quest is current, T (or a tap on the panel) takes another; after the last one errands and races go on forever
const QST = { done: new Set(), stars: 0, id: null, p: 0, base: 0, st: 0, d: null, ev: {}, el: null, txt: '', mk: null, beam: null, obj: null, ring: null, t: 0, clock: 0, wait: 1.5, rep: 0 };
const QUEST_KEY = 'brezh.quest.v1';
const inCity = () => (!MAD.mode || underWorld()) && !WEIRD.ride;
const homeSec = (i) => ({ key: '0,0', i });
// where the entrance of a section is, known without building the block
function secSpot(key, i, out = 0.9) {
  const [bx, bz] = key.split(',').map(Number);
  for (const [x, z, ry, n] of blockPlan(bx, bz).bld) {
    if (i >= n) { i -= n; continue; }
    const lx = -n * SEC_L / 2 + SEC_L * (i + 0.5) - 0.75, lz = SEC_D / 2 + out, c = Math.cos(ry), s = Math.sin(ry);
    return { x: bx * BLOCK + x + lx * c + lz * s, z: bz * BLOCK + z - lx * s + lz * c, y: 0 };
  }
  return { x: (bx + 0.5) * BLOCK, z: (bz + 0.5) * BLOCK, y: 0 };
}
const nearCar = (kind) => { let best = null, bd = 1e9; for (const C of CARS.values()) { if (kind ? C.spec.kind !== kind : C.spec.kind) continue; const p = C.b.position, d = Math.hypot(p.x - PL.x, p.z - PL.z); if (d < bd) { bd = d; best = C; } } return best && { x: best.b.position.x, y: best.b.position.y, z: best.b.position.z }; };
// n: how much, cnt: a counter that only grows, all: what was done before the quest counts too, at: where to go, tick: anything special
const QUESTS = [
  { id: 'roof', stars: 1, n: 1, now: () => LOC.onRoof, at: () => { const s = homeSection; return LOC.inSec || !s ? null : { x: s.ent.x, y: 0, z: s.ent.z }; } },
  { id: 'salute', stars: 1, n: 3, cnt: () => QST.ev.roofFire || 0 },
  { id: 'parcel', stars: 2, n: 1, parcel: () => ({ from: homeSec(0), to: homeSec(6), k: 3, s: 1 }) },
  { id: 'lab', all: true, stars: 5, n: LAB_IDS.length, cnt: () => LAB.done.size, at: () => labGoal() },
  { id: 'pet', all: true, stars: 3, n: 1, cnt: () => PET.n, at: () => petGoal() },
  { id: 'smash', stars: 1, n: 15, cnt: () => QST.ev.smash || 0, at: () => (DRIVE.car ? null : nearCar()) },
  { id: 'race', stars: 2, n: 1, race: () => ({ x: 0, z: 0, time: 80 }) },
  { id: 'fly', stars: 1, n: 1, now: () => DRIVE.car && DRIVE.car.b.position.y > 80, at: () => (DRIVE.car ? null : nearCar('fly') || { x: 50, y: 0, z: 45 }) },
  { id: 'newyear', stars: 5, n: 1, cnt: () => SQ.wins, at: () => squareGoal() },
  { id: 'giant', stars: 5, n: 1, cnt: () => GNT.wins, at: () => giantGoal() },
  { id: 'pirates', stars: 5, n: 1, cnt: () => PIR.wins, at: () => pirGoal() },
  { id: 'sea', stars: 5, n: 1, cnt: () => SEA.wins, at: () => seaGoal() },
  { id: 'dino', stars: 5, n: 1, cnt: () => DIN.wins, at: () => dinGoal() },
  { id: 'football', stars: 5, n: 1, cnt: () => FB.wins, at: () => fbGoal() },
  { id: 'luna', stars: 5, n: 1, cnt: () => LUN.wins, at: () => lunGoal() },
  { id: 'museum', stars: 5, n: 1, now: () => MUS.crown && WPN.zap, at: () => musGoal() },
  { id: 'metro', stars: 5, n: 1, cnt: () => MTR.wins, at: () => metGoal() },
  { id: 'line', stars: 5, n: 1, now: () => LINE.seen.size >= LKEYS.length, at: () => metGoal() },
  { id: 'portal', stars: 1, n: 1, cnt: () => QST.ev.portal || 0, at: () => (WEIRD.w > 0.05 ? null : { x: 0, y: 2, z: 70 }) },
  { id: 'castle', stars: 3, n: 1, cnt: () => CST.wins + (QST.ev.castleAgain || 0), at: () => { const C = CST.cur; if (C) return null; const c = castleNear(PL.x, PL.z); return c; } },
  { id: 'dragon', stars: 5, n: 1, cnt: () => DRG.wins, at: () => (DRG.d ? null : CST.cur ? null : castleNear(PL.x, PL.z)) },
  { id: 'art', stars: 1, n: 1, cnt: () => WEIRD.art.size },
  { id: 'monster', stars: 2, n: 5, cnt: () => MON.kills },
  { id: 'moon', stars: 1, n: 1, now: () => MAD.mode === 'moon' },
  { id: 'robots', stars: 2, n: 3, cnt: () => MV.kills },
  { id: 'rocket', stars: 2, n: 1, now: () => !!RK.city && !MAD.mode },
  { id: 'boss', stars: 3, n: 1, cnt: () => BIG.wins + BOSS.wins + AL.wins + AB.wins }
];
const REPEAT = [
  { id: 'errand', stars: 1, n: 1, parcel: () => { const a = randSec(), b = randSec(a); return { from: a, to: b, k: b.k, s: Math.random() < 0.5 ? -1 : 1 }; } },
  { id: 'lap', stars: 1, n: 1, race: () => ({ x: Math.floor(PL.x / BLOCK), z: Math.floor(PL.z / BLOCK), time: Math.max(50, 78 - QST.rep * 2) }) }
];
function randSec(not) {
  const bx = Math.floor(PL.x / BLOCK), bz = Math.floor(PL.z / BLOCK);
  for (let q = 0; q < 40; q++) {
    const x = bx + (Math.random() * 3 | 0) - 1, z = bz + (Math.random() * 3 | 0) - 1; if (noHomes(x, z)) continue;
    const plan = blockPlan(x, z), j = Math.random() * plan.bld.length | 0; let i = Math.random() * plan.bld[j][3] | 0;
    for (let m = 0; m < j; m++) i += plan.bld[m][3];
    const key = x + ',' + z; if (not && not.key === key && not.i === i) continue;
    return { key, i, k: 1 + (Math.random() * floorsOf({ bx: x, bz: z }, j) | 0) };
  }
  return Object.assign(homeSec(2), { k: 5 });
}
const questOf = (id) => QUESTS.find(q => q.id === id) || REPEAT.find(q => q.id === id);
function questSave() { try { localStorage.setItem(QUEST_KEY, JSON.stringify({ done: [...QST.done], stars: QST.stars, id: QST.id, rep: QST.rep, pick: QST.pick })); } catch (e) { /* private mode */ } }
try { const S = JSON.parse(localStorage.getItem(QUEST_KEY)); if (S && Array.isArray(S.done)) { S.done.filter(id => QUESTS.some(q => q.id === id)).forEach(id => QST.done.add(id)); QST.stars = +S.stars || 0; QST.rep = +S.rep || 0; if (typeof S.id === 'string' && questOf(S.id) && !QST.done.has(S.id)) { QST.want = S.id; QST.pick = !!S.pick; } } } catch (e) { /* a fresh start */ }

function questEvent(k) {
  QST.ev[k] = (QST.ev[k] || 0) + 1;
  if (k === 'firework' && LOC.onRoof) QST.ev.roofFire = (QST.ev.roofFire || 0) + 1;
}
function questNext(from) {
  const open = QUESTS.filter(q => !QST.done.has(q.id));
  if (!open.length) return REPEAT[(REPEAT.findIndex(q => q.id === from) + 1) % REPEAT.length].id;
  const i = QUESTS.findIndex(q => q.id === from);
  return (open.find(q => QUESTS.indexOf(q) > i) || open[0]).id;
}
function questStart(id, quiet) {
  const q = questOf(id); if (!q) return;
  QST.id = id; QST.p = 0; QST.st = 0; QST.d = null; QST.clock = 0; QST.base = q.all ? 0 : q.cnt ? q.cnt() : 0;
  if (q.parcel) QST.d = q.parcel();
  if (q.race) {
    const R = q.race(), x = R.x * BLOCK, z = R.z * BLOCK, B = BLOCK;
    QST.d = { time: R.time, pts: [[x, z + 25], [x, z + 60], [x + 4, z + B - 4], [x + 45, z + B], [x + B - 4, z + B - 4], [x + B, z + 50], [x + B - 4, z + 4], [x + 50, z], [x + 4, z + 4]] };
  }
  questSave(); questHud();
  if (!quiet) { toast(t(`quest.${id}`), 2.5); tone(660, 0.1, 0.06, 'triangle'); tone(880, 0.16, 0.06, 'triangle', 0.1); }
}
function questSkip() { if (!paused) { QST.pick = true; questStart(questNext(QST.id)); } }
// an event on the way offers its quest, but never takes away the one the player has chosen with T
function questOffer(id) { if (!QST.pick && !(FB.me && id !== 'football')) questStart(id, true); }
// a victory over an event counts even while another quest is on
const QST_EV = ['newyear', 'giant', 'pirates', 'metro', 'luna', 'dino', 'sea', 'castle', 'dragon', 'football', 'lab', 'pet'], QST_SEEN = {};
function questSide() {
  for (const id of QST_EV) { const q = questOf(id), c = q.cnt(), was = QST_SEEN[id]; QST_SEEN[id] = c; if (was === undefined || c <= was || q.all && c < q.n || id === QST.id || QST.done.has(id)) continue; QST.done.add(id); QST.stars += q.stars; if (QST.want === id) QST.want = null; toast(t('quest.done', { name: t(`quest.${id}`), n: q.stars }), 5); questSave(); questHud(); }
}
function questDone(q) {
  const s0 = QST.stars; QST.stars += q.stars;
  if (QUESTS.includes(q)) QST.done.add(q.id); else QST.rep++;
  for (const [i, f] of [523, 659, 784, 1047].entries()) tone(f, 0.35, 0.1, 'triangle', i * 0.11);
  const fresh = FW_KINDS.find(k => k[1] > s0 && k[1] <= QST.stars);
  if (fresh) FW.fresh = fresh[0];
  toast(t('quest.done', { name: t(`quest.${q.id}`), n: q.stars }) + (fresh ? ' ' + t('quest.unlock', { name: t(`fw.${fresh[0]}`) }) : ''), 5);
  // the yard celebrates too
  if (inCity() && !LOC.inSec) { const fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw); for (let i = 0; i < 3; i++) setTimeout(() => { if (!paused && inCity()) fwBurst(PL.x + fx * 45 + R_(16), PL.y + 34 + R_(6), PL.z + fz * 45 + R_(16), i ? 'peony' : (fresh ? fresh[0] : 'ring')); }, 200 + i * 450); }
  QST.pick = false; QST.id = null; QST.wait = 3.5; QST.want = questNext(q.id); questSave(); questHud();
}

// ---------- the panel and the pointer ----------
function questUi() {
  const el = QST.el = $('quest'); el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); audio(); questSkip(); });
  addEventListener('keydown', (e) => { if (e.code === 'KeyT' && !e.repeat && e.target.tagName !== 'INPUT') questSkip(); });
  QST.mk = $('qmark');
  const bm = new THREE.MeshBasicMaterial({ map: canvasTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), color: 0xffc040, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); bm.userData.beam = true;
  bendMat(bm);
  QST.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 46, 20, 1, true).translate(0, 23, 0), bm); QST.beam.frustumCulled = false; QST.beam.visible = false; scene.add(QST.beam);
  const g = QST.obj = new THREE.Group(), paper = std({ color: 0xc89858, roughness: 0.9, emissive: 0x3a2408 }), rib = std({ color: 0xd02a2a, emissive: 0x500808 });
  box(0.5, 0.36, 0.36, paper, 0, 0, 0, g); box(0.52, 0.38, 0.07, rib, 0, 0, 0, g); box(0.07, 0.38, 0.38, rib, 0, 0, 0, g); g.visible = false; bendTree(g); scene.add(g);
  const rm = std({ color: 0xffc040, emissive: 0xffa020, emissiveIntensity: 2.4 }); bendMat(rm);
  QST.ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.16, 8, 36), rm); QST.ring.visible = false; scene.add(QST.ring);
}
function questHud() {
  if (!QST.el) return;
  const q = QST.id && questOf(QST.id);
  let s = '';
  if (q) {
    const part = q.parcel && QST.st ? `quest.${q.id}_2` : `quest.${q.id}_d`;
    const n = q.race ? (QST.st ? `${QST.st}/${QST.d.pts.length} · ${Math.max(0, Math.ceil(QST.d.time - QST.clock))}` : '') : q.n > 1 ? `${Math.min(q.n, QST.p)}/${q.n}` : '';
    s = `<b>${t(`quest.${q.id}`)}</b><em>${n}</em><i>★ ${QST.stars}</i><p>${t(part, QST.d ? { k: QST.d.k, side: t(QST.d.s > 0 ? 'quest.right' : 'quest.left') } : null)}</p><small>${t(isTouch ? 'quest.other_touch' : 'quest.other')}</small>`;
  }
  if (s !== QST.txt) { QST.txt = s; QST.el.innerHTML = s; QST.el.style.display = s ? 'block' : 'none'; }
}
const _qv = new THREE.Vector3();
function questPoint(T, dt) {
  const on = !!T && inCity() && !paused, B = QST.beam;
  B.visible = on && !LOC.inSec && !(questOf(QST.id) || {}).race; QST.mk.style.display = on ? 'block' : 'none';
  if (!on) return;
  B.position.set(T.x, T.y || 0, T.z); B.rotation.y += dt * 0.6;
  const cp = camera.position, d = Math.hypot(T.x - cp.x, T.z - cp.z); B.material.opacity = clamp((d - 3) / 25, 0, 1) * 0.45;
  _qv.set(T.x, (T.y || 0) + 2.2, T.z).project(camera);
  let x = _qv.x * mir(), y = _qv.y; const behind = _qv.z > 1;
  if (behind) { x = -x; y = -1; }
  const m = Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.72); if (m > 1 || behind) { x /= m || 1; y /= m || 1; }
  QST.mk.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - y) / 2 * innerHeight).toFixed(0)}px)`;
  const s = Math.round(d) + t('quest.m'); if (QST.mk.textContent !== s) QST.mk.textContent = s;
}
function questTick(dt) {
  if (!started) return;
  if (!QST.el) questUi(); questSide();
  const show = MAD.mode !== 'fall' && !RK.fly && !DRIVE.car || QST.id && (questOf(QST.id).race || questOf(QST.id).cnt || questOf(QST.id).now);
  QST.el.style.visibility = show ? 'visible' : 'hidden';
  if (!QST.id) { questPoint(null); QST.obj.visible = QST.ring.visible = false; QST.wait -= dt; if (QST.wait <= 0) questStart(QST.want || questNext(null)); return; }
  const q = questOf(QST.id), me = DRIVE.car ? DRIVE.car.b.position : PL;
  let T = null, ok = false;
  if (q.cnt) { const p = q.cnt() - QST.base; if (p > QST.p && p < q.n) tone(880, 0.12, 0.06, 'triangle'); QST.p = p; ok = p >= q.n; }
  if (q.now && q.now()) ok = true;
  if (q.at) T = q.at();
  if (q.parcel) {
    const D = QST.d;
    if (!QST.st) {
      T = D.p0 || (D.p0 = secSpot(D.from.key, D.from.i, 3)); const O = QST.obj; O.visible = inCity(); O.position.set(T.x, 0.75 + Math.sin(TT * 2.5) * 0.1, T.z); O.rotation.y += dt * 1.4;
      if (inCity() && Math.hypot(me.x - T.x, me.z - T.z) < (DRIVE.car ? 3 : 1.5) && me.y < 2) { QST.st = 1; burst(T.x, 1, T.z, 24, 'spark', 0.7); tone(784, 0.15, 0.08, 'triangle'); tone(1047, 0.2, 0.08, 'triangle', 0.1); toast(t('quest.got'), 2); }
    } else {
      QST.obj.visible = false; T = D.p1 || (D.p1 = secSpot(D.to.key, D.to.i, 0.6));
      const s = ACT.sec, here = s && s.B.key === D.to.key && s.B.sections.indexOf(s) === D.to.i;
      if (here && LOC.inSec) { T = null; const lp = LOC.lp; ok = Math.abs(lp.y - floorY(D.k)) < 0.5 && Math.hypot(lp.x - D.s * 1.2, lp.z - 0.55) < 1.1; if (ok) sfx('bell'); }
    }
  } else QST.obj.visible = false;
  if (q.race) {
    const D = QST.d, P = D.pts[QST.st]; T = { x: P[0], y: 0, z: P[1] };
    const N = D.pts[(QST.st + 1) % D.pts.length], r = QST.ring; r.visible = inCity(); r.position.set(P[0], 2.6, P[1]); r.rotation.y = Math.atan2(N[0] - P[0], N[1] - P[1]);
    if (!DRIVE.car && !QST.st) { const c = nearCar(); if (c && Math.hypot(c.x - PL.x, c.z - PL.z) < 90) T = c; }
    if (QST.st) {
      QST.clock += dt; PORT.cd = Math.max(PORT.cd, 0.5);   // no portal may swallow a racer
      if (QST.clock > D.time || !inCity()) { toast(t('quest.late'), 3); tone(220, 0.5, 0.1, 'sawtooth'); QST.st = 0; QST.clock = 0; }
    }
    if (DRIVE.car && Math.hypot(me.x - P[0], me.z - P[1]) < 5.5 && me.y < 9) {
      QST.st++; tone(600 + QST.st * 70, 0.18, 0.09, 'triangle'); burst(P[0], 2.4, P[1], 30, 'spark', 1.2);
      if (QST.st >= D.pts.length) { ok = true; QST.st = 0; }
    }
  } else QST.ring.visible = false;
  if (ok) { QST.ring.visible = QST.obj.visible = false; questPoint(null); questDone(q); return; }
  questPoint(T, dt); questHud();
}
