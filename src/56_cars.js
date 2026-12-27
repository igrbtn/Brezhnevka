// ===== drivable cars: every parked car near the player is a physics body, the driven one gets wheels =====
const CARS = new Map();
const DRIVE = { car: null, steer: 0, flipT: 0, brakeHeld: false, camPos: new THREE.Vector3(), spot: null, smokeT: 0, nitro: 1, nitroHeld: false, boost: false, smash: 0 };
const VOFF = 0.6, HALF = [2.05, 0.55, 0.82], OFF_PARK = -0.05, OFF_DRIVE = 0.34;
const WHEELS = [[1.3, 0.75], [1.3, -0.75], [-1.3, 0.75], [-1.3, -0.75]];   // front two steer, rear two drive
const ENGINE_SIGN = 1;
// special vehicles of the strange zone: same chassis box, their own weight, engine, wheels and look
const KINDS = {
  tank: { mass: 2600, force: 2.6, vmax: 80, r: 0.42, rest: 0.3, slip: 3.4, stiff: 40, travel: 0.25, wheels: [[1.5, 0.95], [1.5, -0.95], [-1.5, 0.95], [-1.5, -0.95]] },
  truck: { mass: 1300, force: 1.8, vmax: 140, r: 0.72, rest: 0.55, slip: 2.6, stiff: 22, travel: 0.55, wheels: [[1.45, 1.05], [1.45, -1.05], [-1.45, 1.05], [-1.45, -1.05]] },
  // drives like a car, and Space (the brake button) lifts it off: in the air it hovers, steers and banks
  fly: { mass: 900, force: 1.1, vmax: 130, r: 0.32, rest: 0.32, slip: 2.4, stiff: 34, travel: 0.3, wheels: WHEELS, fly: true },
  // the sleigh from the New Year square flies the same way
  sleigh: { mass: 800, force: 1.2, vmax: 150, r: 0.32, rest: 0.32, slip: 2.4, stiff: 34, travel: 0.3, wheels: WHEELS, fly: true }
};
let carMats = null;
function initCars() {
  carMats = { headOff: std({ color: 0xf0f0e0, emissive: 0xfff2c0, emissiveIntensity: 0 }), headOn: std({ color: 0xffffff, emissive: 0xfff2c0, emissiveIntensity: 4 }), tailOff: std({ color: 0x6a1010, emissive: 0xff2010, emissiveIntensity: 0.15 }), tailOn: std({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 3 }) };
  const s = new THREE.SpotLight(0xfff0d0, 0, 45, 0.55, 0.45, 1.2); scene.add(s); scene.add(s.target); DRIVE.spot = s;
}
function carVisual(color, kind, model = 0) {
  if (kind) return kindVisual(color, kind);
  if (model >= ZH0) return zhigVisual(model);
  const g = new THREE.Group(), T = carTemplate(model), W = carWheel();
  carShellInto(g, model, W_M.car[color]);
  const heads = [mesh(T.head, carMats.headOff, 0, 0, 0, g, { cast: false })], tails = [mesh(T.tail, carMats.tailOff, 0, 0, 0, g, { cast: false })];
  const wheels = WHEELS.map(([x, z]) => {
    const piv = dyn(group(x, 0.32, z, 0, g)), spin = dyn(group(0, 0, 0, 0, piv)), dz = -Math.sign(z) * 0.03;
    mesh(W.tyre, M.rubber, 0, 0, dz, spin); mesh(W.rim, M.chrome, 0, 0, dz, spin, { cast: false }); mesh(W.dark, M.dark, 0, 0, dz, spin, { cast: false });
    return { piv, spin };
  });
  const proxy = mesh(new THREE.BoxGeometry(4.1, 1.5, 1.7), M.dark, 0, 0.75, 0, g); proxy.visible = false;
  return { g, heads, tails, wheels, proxy, model };
}
let _kindM = null;
function kindVisual(color, kind) {
  if (!_kindM) _kindM = { olive: std({ color: 0x4d5c2c, roughness: 0.8 }), dark: std({ color: 0x2a2f22, roughness: 0.9 }), flame: std({ color: 0xffa020, emissive: 0xff5000, emissiveIntensity: 0.6 }), hover: std({ color: 0x80e8ff, emissive: 0x30c8ff, emissiveIntensity: 2.4 }) };
  const K = KINDS[kind], g = new THREE.Group(), m = W_M.car[color], parts = {};
  if (kind === 'tank') {
    rbox(4.4, 0.7, 2.0, 0.12, _kindM.olive, 0, 0.78, 0, g);
    for (const s of [-1, 1]) { box(4.6, 0.62, 0.5, M.rubber, 0, 0.31, s * 1.0, g); for (let i = 0; i < 5; i++) cyl(0.26, 0.26, 0.52, _kindM.dark, -1.8 + i * 0.9, 0.3, s * 1.0, g, 10).rotation.x = Math.PI / 2; }
    box(3.4, 0.08, 1.6, M.snow, -0.3, 1.16, 0, g, { cast: false });
    const tur = dyn(group(-0.2, 1.13, 0, 0, g)); parts.turret = tur;
    rbox(1.9, 0.62, 1.5, 0.2, _kindM.olive, 0, 0.31, 0, tur);
    cyl(0.11, 0.13, 2.6, _kindM.dark, 2.15, 0.35, 0, tur, 10).rotation.z = Math.PI / 2;
    box(1.0, 0.06, 0.9, M.snow, -0.2, 0.65, 0, tur, { cast: false });
  } else if (kind === 'fly') {
    rbox(4.1, 0.6, 1.62, 0.22, m, 0, 0.66, 0, g);
    const dome = sph(1, W_M.carGlass, -0.25, 1.0, 0, g, { cast: false }); dome.scale.set(1.3, 0.5, 0.7);
    for (const s of [-1, 1]) { const w = box(1.4, 0.07, 0.8, m, -0.7, 0.72, s * 1.1, g); w.rotation.y = s * 0.3; }
    box(0.7, 0.62, 0.07, m, -1.85, 1.15, 0, g);
    for (const x of [1.25, -1.25]) mesh(new THREE.TorusGeometry(0.5, 0.08, 8, 20).rotateX(Math.PI / 2), _kindM.hover, x, 0.3, 0, g, { cast: false });
  } else if (kind === 'sleigh') {
    const R = squareRes(), tube = (pts, r, mat) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 26, r, 7), mat, 0, 0, 0, g);
    for (const s of [-1, 1]) { tube([[-1.9, 0.12, s * 0.72], [0, 0.08, s * 0.72], [1.5, 0.12, s * 0.72], [2.15, 0.55, s * 0.72], [1.95, 1, s * 0.72]], 0.05, R.gold); for (const x of [-1.2, 0.3, 1.3]) cyl(0.035, 0.035, 0.4, R.gold, x, 0.3, s * 0.68, g, 6); box(2.9, 0.5, 0.1, R.red, -0.35, 0.78, s * 0.7, g); box(1.2, 0.5, 0.1, R.red, -1.15, 1.22, s * 0.68, g); tube([[1.1, 1.02, s * 0.76], [0.2, 1.06, s * 0.76], [-0.5, 1.35, s * 0.76], [-1.9, 1.62, s * 0.76]], 0.045, R.gold); }
    box(3.2, 0.12, 1.4, R.red, -0.3, 0.52, 0, g); const f = rbox(0.14, 0.75, 1.42, 0.06, R.red, 1.18, 0.85, 0, g); f.rotation.z = -0.3; box(0.12, 1.05, 1.4, R.red, -1.78, 1.1, 0, g).rotation.z = 0.12; box(0.8, 0.2, 1.2, R.white, -0.55, 0.85, 0, g); box(0.16, 0.7, 1.2, R.white, -0.98, 1.2, 0, g);
    const sk = squareSack(R); sk.scale.setScalar(0.62); sk.position.set(-1.38, 0.62, 0); sk.rotation.y = 1.57; g.add(sk);
    for (const s of [-1, 1]) { const b = sph(0.12, R.gold, 1.5, 1.15, s * 0.72, g); b.scale.y = 1.15; }
  } else {
    const up = group(0, 0.78, 0, 0, g); up.scale.set(1, 1, 1.12); carShellInto(up, 2, m);
    for (const s of [-1, 1]) box(2.2, 0.16, 0.02, _kindM.flame, 0.6, 1.42, s * 0.935, g, { cast: false });
    box(0.1, 0.2, 2.0, M.chrome, 2.0, 1.2, 0, g, { cast: false });
  }
  bakeStatic(g);
  const heads = [], tails = [], hy = kind === 'tank' ? 0.9 : K.fly ? 0.66 : 1.45, hx = kind === 'tank' ? 2.2 : kind === 'fly' ? 2.07 : kind === 'sleigh' ? 1.3 : 1.96;
  for (const s of [-1, 1]) {
    const h = sph(0.1, carMats.headOff, hx, hy, s * 0.6, g, { cast: false }); h.userData.keep = true; heads.push(h);
    const t = box(0.04, 0.1, 0.22, carMats.tailOff, -hx, hy, s * 0.65, g, { cast: false }); t.userData.keep = true; tails.push(t);
  }
  const wheels = K.wheels.map(([x, z]) => {
    const piv = dyn(group(x, K.r, z, 0, g)), spin = dyn(group(0, 0, 0, 0, piv));
    if (kind === 'truck') { cyl(K.r, K.r, 0.5, M.rubber, 0, 0, 0, spin, 16).rotation.x = Math.PI / 2; box(K.r * 1.1, 0.08, 0.52, M.chrome, 0, 0, 0, spin, { cast: false }); }
    if (kind === 'fly') cyl(K.r, K.r, 0.22, M.rubber, 0, 0, 0, spin, 12).rotation.x = Math.PI / 2;
    return { piv, spin };
  });
  const proxy = mesh(new THREE.BoxGeometry(4.4, 2.2, 2.1), M.dark, 0, 1.1, 0, g); proxy.visible = false;
  return { g, heads, tails, wheels, proxy, parts };
}
// parked cars are drawn all together: one instanced body tinted per car and one instanced rest (glass, snow, chrome,
// wheels, lamps) - about 8 draw calls for every parked car instead of 16 each. A car that moves gets its own model back.
// each model has its own pair; PARK.lite is a light saloon for the tornado and the flying traffic
// l: the same models for the far side of the yard
const PARK = { body: null, lite: null, m: [], l: [], N: 96 };
function parkPool(bg, bm, rg, rm) {
  const P = { s: slots(PARK.N) };
  P.body = new THREE.InstancedMesh(bg, bm, PARK.N); P.rest = new THREE.InstancedMesh(rg, rm, PARK.N);
  for (const im of [P.body, P.rest]) {
    im.frustumCulled = false; im.castShadow = im === P.body; im.receiveShadow = true;
    for (let i = 0; i < PARK.N; i++) im.setMatrixAt(i, _zeroM);
    scene.add(im);
  }
  for (let i = 0; i < PARK.N; i++) P.body.setColorAt(i, W_M.car[0].color);
  P.body.count = P.rest.count = 0; return P;
}
function parkInit() {
  const bm = W_M.car[0].clone(); bm.color.set(0xffffff); bendMat(bm);
  for (let k = 0; k < CARB.length; k++) {
    const V = carVisual(0, null, k), g = V.g; g.updateMatrixWorld(true); bendMat(CAR_W.plate);
    // everything matt goes into swatches of the plate texture: one material instead of six
    const body = [], rest = new Map(), SW = new Map([[M.rubber, 0], [M.dark, 0], [M.snow, 1], [carMats.tailOff, 2], [carMats.headOff, 3]]);
    g.traverse(o => {
      if (!o.isMesh || o === V.proxy) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      geo.applyMatrix4(o.matrixWorld);
      if (o.material === W_M.car[0]) body.push(geo);
      else {
        let m = o.material; if (SW.has(m)) { const u = geo.attributes.uv, k = (SW.get(m) + 0.5) / 4; for (let i = 0; i < u.count; i++) u.setXY(i, k, 0.25); m = CAR_W.plate; }
        if (!rest.has(m)) rest.set(m, []); rest.get(m).push(geo);
      }
    });
    V.proxy.geometry.dispose();
    const mats = [...rest.keys()], L = carLite(k);
    PARK.m.push(parkPool(mergeGeometries(body), bm, mergeGeometries(mats.map(m => mergeGeometries(rest.get(m))), true), mats)); PARK.l.push(parkPool(L.body, bm, L.rest, L.mats)); if (!k) PARK.lite = L;
  }
  for (let k = 0; k < ZHIG.length; k++) PARK.m.push(zhigPark(k));
  PARK.body = PARK.m[0].body;
}
const _pm = new THREE.Matrix4();
function parkSet(C, on, far = false) {
  if (!PARK.body) parkInit();
  if (on) C.far = far && !!PARK.l[C.V.model || 0];
  const P = (C.far ? PARK.l : PARK.m)[C.V.model || 0];
  if (on) {
    const i = slotGet(P.s); if (i < 0) return;
    C.slot = i; const g = C.V.g;
    _pm.compose(g.position, g.quaternion, g.scale);
    P.body.setMatrixAt(i, _pm); P.rest.setMatrixAt(i, _pm);
    if (!P.own) { P.body.setColorAt(i, W_M.car[C.spec.color].color); P.body.instanceColor.needsUpdate = true; }
    g.visible = false;
  } else {
    if (C.slot === undefined) return;
    P.body.setMatrixAt(C.slot, _zeroM); P.rest.setMatrixAt(C.slot, _zeroM);
    slotPut(P.s, C.slot); C.slot = undefined;
    C.V.g.visible = true;
  }
  C.parked = on;
  P.body.count = P.rest.count = P.s.hi;
  P.body.visible = P.rest.visible = P.s.hi > 0;
  P.body.instanceMatrix.needsUpdate = true; P.rest.instanceMatrix.needsUpdate = true;
}
function spawnCar(spec, owner) {
  const V = carVisual(spec.color, spec.kind, carModelOf(spec.id)); scene.add(V.g);
  const b = new CANNON.Body({ mass: spec.kind ? KINDS[spec.kind].mass : 950, linearDamping: 0.05, angularDamping: 0.3, sleepSpeedLimit: 0.2, sleepTimeLimit: 0.8 });
  b.addShape(new CANNON.Box(V3(HALF[0], HALF[1], HALF[2])), V3(0, OFF_PARK, 0));
  b.position.set(spec.x, VOFF, spec.z); b.quaternion.setFromEuler(0, spec.ry, 0);
  PHYS.world.addBody(b); b.sleep();
  const C = { spec, owner, b, V, veh: null, col: { x0: 0, x1: 0, y0: 0, y1: 1.5, z0: 0, z1: 0 }, hurt: 0 };
  b.userData = { car: C };
  b.addEventListener('collide', (e) => carImpact(C, e));
  tagIt(V.proxy, { label: () => C.remoteBy ? t('pass.sit', { nick: nickOf(C.remoteBy) }) : t('cars.sest_za_rul'), act: () => enterCar(C) });
  CARS.set(spec.id, C); dynCols.push(C.col);
  netOnCar(C);
  syncCarVisual(C);
  return C;
}
function removeCar(C) {
  parkSet(C, false);
  if (C.veh) C.veh.removeFromWorld(PHYS.world);
  PHYS.world.removeBody(C.b); scene.remove(C.V.g);
  C.V.g.traverse(o => { if (o.geometry && o.isMesh && !o.geometry.userData.shared) o.geometry.dispose(); });
  dynCols.splice(dynCols.indexOf(C.col), 1);
  CARS.delete(C.spec.id);
}
function makeVehicle(C) {
  const v = new CANNON.RaycastVehicle({ chassisBody: C.b, indexRightAxis: 2, indexUpAxis: 1, indexForwardAxis: 0 });
  const K = KINDS[C.spec.kind] || { r: 0.32, rest: 0.32, slip: 2.2, stiff: 34, travel: 0.3, wheels: WHEELS };
  for (const [x, z] of K.wheels) v.addWheel({
    radius: K.r, directionLocal: V3(0, -1, 0), suspensionStiffness: K.stiff, suspensionRestLength: K.rest, frictionSlip: K.slip,
    dampingRelaxation: 2.4, dampingCompression: 4.2, maxSuspensionForce: 1e5, rollInfluence: 0.04, axleLocal: V3(0, 0, 1),
    chassisConnectionPointLocal: V3(x, 0, z), maxSuspensionTravel: K.travel, customSlidingRotationalSpeed: -30, useCustomSlidingRotationalSpeed: true
  });
  return v;
}
function setDriveShape(C, driving) { C.b.shapeOffsets[0].y = driving ? OFF_DRIVE : OFF_PARK; C.b.updateBoundingRadius(); C.b.aabbNeedsUpdate = true; }
function enterCar(C) {
  if (DRIVE.car || C.remoteBy && paxSit(C.remoteBy) || !netCanEnter(C)) return;
  if (!C.veh) { C.veh = makeVehicle(C); setDriveShape(C, true); C.veh.addToWorld(PHYS.world); }
  C.parking = false; C.b.allowSleep = false; C.b.wakeUp();
  DRIVE.car = C; C.owner = null;
  for (const h of C.V.heads) h.material = carMats.headOn;
  DRIVE.spot.intensity = 900;
  PL.yaw = 0; PL.pitch = -0.12;
  DRIVE.camPos.copy(camera.position);
  document.body.classList.toggle('fly', !!(KINDS[C.spec.kind] || {}).fly);
  $('speed').style.display = 'block'; $('jumpBtn').textContent = t((KINDS[C.spec.kind] || {}).fly ? 'cars.up' : 'cars.tormoz'); $('useBtn').textContent = t('cars.vyyti'); $('ballBtn').textContent = t(C.spec.kind === 'tank' ? 'cars.fire' : 'cars.nitro');
  sfx('door'); setTimeout(() => sfx('thud'), 350);
  noiseBurst(0.8, 120, 1, 0.3, 'lowpass', 60);
  toast(t(C.spec.kind ? 'cars.kind_' + C.spec.kind : isTouch ? 'cars.help_touch' : 'cars.w_s_gaz'), 4);
}
function exitCar() {
  const C = DRIVE.car; if (!C) return;
  const q = C.b.quaternion, p = C.b.position;
  let spot = null;
  for (const side of [-1.6, 1.6, -2.4, 2.4]) {
    const o = q.vmult(V3(0, 0, side));
    const x = p.x + o.x, z = p.z + o.z;
    // on whatever the car stands on (a roof, a ramp), not on the street under it
    const y = groundAt(x, z, p.y);
    if (!solidAt(x, z, y) || side === 2.4) { spot = [x, z, y]; if (!solidAt(x, z, y)) break; }
  }
  DRIVE.car = null;
  for (const h of C.V.heads) h.material = carMats.headOff;
  for (const t of C.V.tails) t.material = carMats.tailOff;
  DRIVE.spot.intensity = 0;
  for (let i = 0; i < 4; i++) { C.veh.applyEngineForce(0, i); C.veh.setBrake(30, i); }
  C.parking = true; C.b.allowSleep = true;
  const f = q.vmult(V3(1, 0, 0));
  tp(spot[0], spot[2], spot[1], Math.atan2(-f.x, -f.z), 0);
  camera.fov = 70; camera.updateProjectionMatrix();
  document.body.classList.remove('fly', 'grounded'); DRIVE.brakeHeld = keys.KeyS = false;
  $('speed').style.display = 'none'; $('jumpBtn').textContent = t('ui.jump'); $('useBtn').textContent = t('ui.use'); $('ballBtn').textContent = t('ui.ball'); DRIVE.nitroHeld = false;
  loopSound('engine', false); loopSound('skid', false);
  sfx('door'); setTimeout(() => sfx('thud'), 300);
}
function kickProp(C, o) {
  const cv = C.b.velocity, sp = Math.hypot(cv.x, cv.z);
  if (sp < 2.5 || o.mass > 150 || o.kickT > TT) return;
  o.kickT = TT + 0.35;
  const k = 1.25 + Math.random() * 0.4, side = (Math.random() - 0.5) * sp * 0.5;
  o.velocity.set(cv.x * k - cv.z / sp * side, 2.5 + sp * (0.18 + Math.random() * 0.15), cv.z * k + cv.x / sp * side);
  o.angularVelocity.set(R_(sp * 0.8), R_(sp * 0.8), R_(sp * 0.8));
  o.wakeUp();
  cv.x *= 1 - Math.min(0.08, o.mass / 1500); cv.z *= 1 - Math.min(0.08, o.mass / 1500);
  const P = o.userData.prop, snowy = P.spec.type === 'snow';
  burst(o.position.x, o.position.y + 0.2, o.position.z, snowy ? 40 : 18, snowy ? 'snow' : 'dust', Math.min(1.8, sp / 7));
  if (!snowy && sp > 6) burst(o.position.x, o.position.y + 0.3, o.position.z, 14, 'spark', 0.8);
  if (C === DRIVE.car) { PHYS.shake = Math.min(0.8, PHYS.shake + sp * 0.025); DRIVE.smash++; questEvent('smash'); }
  noiseBurst(0.18, P.spec.type === 'bin' || P.spec.type === 'cont' ? 700 : 260, 1.4, Math.min(0.6, sp * 0.04), 'bandpass');
}
const BREAKQ = [], _zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
function carImpact(C, e) {
  const c = e.contact, other = c.bi === C.b ? c.bj : c.bi;
  if (other.userData && other.userData.prop) kickProp(C, other);
  const L = other.userData && other.userData.col && other.userData.col.lamp;
  if (L && !L.dead && Math.hypot(C.b.velocity.x, C.b.velocity.z) > 4) { L.dead = true; L.p.dead = true; L.col.on = () => false; L.v = [C.b.velocity.x, C.b.velocity.z]; L.mine = C === DRIVE.car; BREAKQ.push(L); }
  const v = Math.abs(c.getImpactVelocityAlongNormal());
  if (v < 2.5) return;
  const pt = c.bi === C.b ? c.bi.position.vadd(c.ri) : c.bj.position.vadd(c.rj);
  const hard = other.mass === 0 || (other.userData && other.userData.car) || other.mass > 50;
  if (hard) {
    burst(pt.x, Math.max(0.3, pt.y), pt.z, Math.min(60, v * 5), 'spark', Math.min(1.5, v / 8));
    burst(pt.x, Math.max(0.3, pt.y), pt.z, Math.min(30, v * 3), 'dust', 1);
    if (v > 8) burst(pt.x, pt.y + 0.5, pt.z, 40, 'glass', 1);
    noiseBurst(0.35 + v * 0.02, 180, 0.8, Math.min(0.9, v * 0.08), 'lowpass');
    noiseBurst(0.2, 2500, 1, Math.min(0.3, v * 0.025), 'bandpass', 800);
    if (C === DRIVE.car || (other.userData && other.userData.car === DRIVE.car)) PHYS.shake = Math.min(1.2, PHYS.shake + v * 0.06);
    C.hurt = Math.min(1, C.hurt + v * 0.02);
  } else if (C === DRIVE.car) PHYS.shake = Math.min(0.5, PHYS.shake + v * 0.02);
}
const _fw = new THREE.Vector3(), _cq = new THREE.Quaternion(), _tmpV = new THREE.Vector3();
function updateDriving(dt) {
  const C = DRIVE.car; if (!C) return;
  const v = C.veh, kmh = v.currentVehicleSpeedKmHour;
  let thr = 0, st = 0;
  if (keys.KeyW || keys.ArrowUp) thr += 1; if (keys.KeyS || keys.ArrowDown) thr -= 1;
  if (keys.KeyA || keys.ArrowLeft) st += 1; if (keys.KeyD || keys.ArrowRight) st -= 1;
  thr -= joy.y; st -= joy.x;
  st *= mir();
  thr = clamp(thr, -1, 1); st = clamp(st, -1, 1);
  const K = KINDS[C.spec.kind], fk = K ? K.force : 1, vmax = K ? K.vmax : 120;
  const hand = (keys.Space || DRIVE.brakeHeld) && !(K && K.fly);
  const maxSteer = 0.58 - Math.min(0.33, Math.abs(kmh) / 250);
  DRIVE.steer += (st * maxSteer - DRIVE.steer) * Math.min(1, dt * 7);
  v.setSteeringValue(DRIVE.steer, 0); v.setSteeringValue(DRIVE.steer, 1);
  let force = 0, brake = 0, braking = false;
  const boost = DRIVE.boost = thr > 0.05 && kmh > -3 && DRIVE.nitro > 0.02 && !!(keys.ShiftLeft || keys.ShiftRight || DRIVE.nitroHeld);
  DRIVE.nitro = clamp(DRIVE.nitro + (boost ? -0.33 : 0.1) * dt, 0, 1);
  if (thr > 0.05) { if (kmh < -3) { brake = 45 * fk; braking = true; } else force = (boost ? 7600 : 3400) * fk * thr * Math.max(0, 1 - kmh / (boost ? vmax * 1.45 : vmax)); }
  else if (thr < -0.05) { if (kmh > 3) { brake = 45 * fk; braking = true; } else force = 1800 * fk * thr * Math.max(0, 1 + kmh / 35); }
  else brake = 4;
  for (const i of [2, 3]) v.applyEngineForce(ENGINE_SIGN * force, i);
  for (let i = 0; i < 4; i++) v.setBrake(brake, i);
  for (const i of [2, 3]) { v.wheelInfos[i].frictionSlip = hand ? 1.0 : 2.2; if (hand) v.setBrake(70, i); }
  for (const t of C.V.tails) t.material = braking || hand || thr < -0.05 ? carMats.tailOn : carMats.tailOff;
  if (keys.KeyH && !DRIVE.hornT) { DRIVE.hornT = 0.5; tone(415, 0.5, 0.12, 'sawtooth'); tone(520, 0.5, 0.08, 'sawtooth'); netSend({ t: 'horn' }); }
  if (DRIVE.hornT) DRIVE.hornT = Math.max(0, DRIVE.hornT - dt);
  DRIVE.thr = thr; DRIVE.hand = hand;
  DRIVE.flying = K && K.fly ? flyDrive(C, thr, st, dt) : false;
}
// the flying car: gravity cancelled, Space (or the brake button) climbs, back sinks, nothing slowly sinks;
// in the air the engine pushes along the heading, A/D turn it and the body banks into the turn
const _fe = new THREE.Euler(0, 0, 0, 'YXZ'), _fq = new THREE.Quaternion();
function flyDrive(C, thr, st, dt) {
  const b = C.b, up = keys.Space || DRIVE.brakeHeld;
  const air = !C.veh.wheelInfos.some(w => w.isInContact);
  if (!air && !up) { DRIVE.flyYaw = null; return false; }
  const G = -PHYS.world.gravity.y, want = up ? 9 : thr < -0.05 ? -9 : -1.2;
  let vy = b.velocity.y + G * dt;
  vy += (want - vy) * Math.min(1, dt * 2.5);
  if (b.position.y > 260 && vy > 0) vy = 0;
  b.velocity.y = vy;
  if (!air) return true;
  const q = b.quaternion;
  if (DRIVE.flyYaw == null) { _fw.set(1, 0, 0).applyQuaternion(_cq.set(q.x, q.y, q.z, q.w)); DRIVE.flyYaw = Math.atan2(-_fw.z, _fw.x); }
  DRIVE.flyYaw += st * 1.7 * dt;
  const acc = thr > 0.05 ? thr * (DRIVE.boost ? 42 : 20) : 0, fx = Math.cos(DRIVE.flyYaw), fz = -Math.sin(DRIVE.flyYaw);
  b.velocity.x += fx * acc * dt; b.velocity.z += fz * acc * dt;
  const drag = Math.exp(-dt * (thr < -0.05 ? 1.6 : 0.4));
  b.velocity.x *= drag; b.velocity.z *= drag;
  _fq.setFromEuler(_fe.set(-st * 0.4, DRIVE.flyYaw, -thr * 0.08));
  _cq.set(q.x, q.y, q.z, q.w).slerp(_fq, 1 - Math.exp(-dt * 5));
  q.set(_cq.x, _cq.y, _cq.z, _cq.w); b.angularVelocity.set(0, 0, 0);
  const p = b.position;
  // the sleigh leaves golden dust, the car has blue jets under the two rings
  if (C.spec.kind === 'sleigh') { for (let i = 0; i < 4; i++) { const o = _tmpV.set(-1.8 + R_(0.3), -0.2, R_(0.8)).applyQuaternion(_cq); emit(PART.add, p.x + o.x, p.y + o.y, p.z + o.z, R_(0.8) - b.velocity.x * 0.05, R_(0.6), R_(0.8) - b.velocity.z * 0.05, 1.2, 0.13, 1, 0.75, 0.3, 0.8, 0.8); } if (Math.random() < dt * 2.2) tone(2100 + Math.random() * 900, 0.18, 0.02, 'triangle'); return true; }
  for (const x of [1.25, -1.25]) {
    const o = _tmpV.set(x, -0.3, 0).applyQuaternion(_cq);
    emit(PART.add, p.x + o.x + R_(0.2), p.y + o.y, p.z + o.z + R_(0.2), R_(0.6), -4 - Math.random() * 3, R_(0.6), 0.35, 0.22, 0.35, 0.8, 1, 0, 1.6);
  }
  return true;
}
// the turret follows where the camera looks; F or the ball button fires a shell from the barrel
const TANK = { cd: 0 }, _tf = new THREE.Vector3(), _tc = new THREE.Vector3();
function tankAim(C, dt) {
  TANK.cd -= dt;
  camera.getWorldDirection(_tc);
  const carYaw = Math.atan2(-_fw.z, _fw.x), camYaw = Math.atan2(-_tc.z, _tc.x);
  let want = camYaw - carYaw; want = Math.atan2(Math.sin(want), Math.cos(want));
  const tur = C.V.parts.turret, d = Math.atan2(Math.sin(want - tur.rotation.y), Math.cos(want - tur.rotation.y));
  tur.rotation.y += clamp(d, -2.2 * dt, 2.2 * dt);
}
function tankFire() {
  const C = DRIVE.car; if (!C || C.spec.kind !== 'tank' || TANK.cd > 0) return;
  TANK.cd = 1.1;
  const tur = C.V.parts.turret; tur.updateWorldMatrix(true, false);
  const p = tur.localToWorld(new THREE.Vector3(3.5, 0.35, 0)), o = tur.localToWorld(new THREE.Vector3(0, 0.35, 0));
  _tf.copy(p).sub(o).normalize(); _tf.y += 0.03;
  EV.rk.push(rocketFire(p, _tf, 75, 2));
  for (let i = 0; i < 30; i++) emit(PART.soft, p.x, p.y, p.z, _tf.x * 6 + R_(2), _tf.y * 6 + R_(2), _tf.z * 6 + R_(2), 1.2, 0.6, 0.6, 0.6, 0.62, -0.3, 1.5, 1.2);
  for (let i = 0; i < 20; i++) emit(PART.add, p.x, p.y, p.z, _tf.x * 14 + R_(3), _tf.y * 14 + R_(3), _tf.z * 14 + R_(3), 0.2, 0.4, 1, 0.7, 0.3, 0, 2);
  C.b.velocity.x -= _tf.x * 1.5; C.b.velocity.z -= _tf.z * 1.5;
  PHYS.shake = Math.min(1.2, PHYS.shake + 0.5);
  noiseBurst(0.7, 140, 1, 0.6, 'lowpass', 80); tone(60, 0.5, 0.2, 'sine');
}
function syncCarVisual(C) {
  const b = C.b, g = C.V.g;
  _cq.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
  g.quaternion.copy(_cq);
  g.position.set(b.position.x, b.position.y, b.position.z).add(_tmpV.set(0, -VOFF, 0).applyQuaternion(_cq));
  if (C.veh) C.veh.wheelInfos.forEach((w, i) => {
    const W = C.V.wheels[i];
    W.piv.position.y = VOFF - w.suspensionLength;
    W.piv.rotation.y = w.steering; W.spin.rotation.z = w.rotation * (ENGINE_SIGN < 0 ? 1 : -1);
  });
  // axis aligned footprint for the walking player
  const e = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(_cq)).elements;
  const ex = Math.abs(e[0]) * HALF[0] + Math.abs(e[3]) * HALF[1] + Math.abs(e[6]) * HALF[2];
  const ez = Math.abs(e[2]) * HALF[0] + Math.abs(e[5]) * HALF[1] + Math.abs(e[8]) * HALF[2];
  C.col.x0 = b.position.x - ex; C.col.x1 = b.position.x + ex; C.col.z0 = b.position.z - ez; C.col.z1 = b.position.z + ez;
  C.col.y0 = b.position.y - VOFF; C.col.y1 = b.position.y + 0.95;
}
function insideStatic(x, y, z) { for (const c of worldCols) if (!c.on && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y > c.y0 && y < c.y1) return true; return false; }
// a knocked lamp: the static pole goes away after the physics step, a falling one takes its place
function breakLamps() {
  for (const L of BREAKQ.splice(0)) {
    const B = L.B, sb = PHYS.statics.get(L.col);
    if (sb) { PHYS.world.removeBody(sb); PHYS.statics.delete(L.col); }
    if (!blocks.has(B.key)) continue;
    B.lampIM.setMatrixAt(L.i, _zeroM); B.lampIM.instanceMatrix.needsUpdate = true;
    const pa = B.lampPts.geometry.attributes.at; pa.setY(L.i, -500); pa.needsUpdate = true;
    if (B.lampPool) { const pp = B.lampPool.geometry.attributes.position; for (let k = 0; k < 4; k++) pp.setY(L.i * 4 + k, -500); pp.needsUpdate = true; }
    if (B.lampCone) { const cp = B.lampCone.geometry.attributes.position; for (let k = 0; k < B.coneV; k++) cp.setY(L.i * B.coneV + k, -500); cp.needsUpdate = true; }
    const P = spawnProp({ id: B.key + ':L' + L.i, type: 'pole', x: L.base.x, y: 3.52, z: L.base.z, ry: L.ry, awake: true }, B.key);
    const [vx, vz] = L.v;
    if (P) { P.b.velocity.set(vx * 0.35, 0.5, vz * 0.35); P.b.angularVelocity.set(vz * 0.22, R_(0.6), -vx * 0.22); }
    burst(L.p.x, L.p.y, L.p.z, 50, 'glass', 1.2); burst(L.p.x, L.p.y, L.p.z, 40, 'spark', 1.4); burst(L.base.x, 0.5, L.base.z, 30, 'spark', 1);
    noiseBurst(0.6, 300, 0.8, 0.5, 'lowpass'); noiseBurst(0.3, 3000, 1, 0.25, 'bandpass', 900);
    if (L.mine) { DRIVE.smash++; PHYS.shake = Math.min(1.2, PHYS.shake + 0.5); }
  }
}
function updateCars(dt) {
  breakLamps();
  for (const C of CARS.values()) {
    const still = C.b.sleepState === CANNON.Body.SLEEPING;
    if (!still || !C.drawn) { syncCarVisual(C); C.drawn = true; }
    const park = still && !C.veh && !C.remoteBy && C !== DRIVE.car && !C.spec.kind;
    if (park !== !!C.parked) parkSet(C, park, Math.hypot(C.b.position.x - PL.x, C.b.position.z - PL.z) > 36);
    else if (park && PARK.l[C.V.model || 0]) { const d = Math.hypot(C.b.position.x - PL.x, C.b.position.z - PL.z); if (C.far ? d < 32 : d > 38) { parkSet(C, false); parkSet(C, true, !C.far); } }
    // a car left behind rolls to a stop and loses its wheels again
    if (C.parking && C.b.velocity.length() < 0.6) { C.veh.removeFromWorld(PHYS.world); C.veh = null; setDriveShape(C, false); C.parking = false; netParked(C); }
  }
  const C = DRIVE.car; if (!C) return;
  const b = C.b, kmh = C.veh.currentVehicleSpeedKmHour;
  _fw.set(1, 0, 0).applyQuaternion(_cq.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w));
  // flipped over: put it back on its wheels
  const up = _tmpV.set(0, 1, 0).applyQuaternion(_cq).y;
  DRIVE.flipT = up < 0.35 ? DRIVE.flipT + dt : 0;
  if (DRIVE.flipT > 2.2) { b.quaternion.setFromEuler(0, Math.atan2(-_fw.z, _fw.x), 0); b.position.y += 1.2; b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); DRIVE.flipT = 0; toast(t('cars.postavili_na_kolesa')); }
  PL.x = b.position.x; PL.z = b.position.z; PL.y = 0;
  if (C.spec.kind === 'tank') tankAim(C, dt);
  // chase camera, mouse drag orbits around the car
  if (!drag) PL.yaw *= Math.exp(-dt * 1.6);
  const back = _fw.clone().setY(0).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), PL.yaw);
  const target = new THREE.Vector3(b.position.x, b.position.y, b.position.z);
  const look = target.clone().addScaledVector(_fw, 2).add(new THREE.Vector3(0, 0.9, 0));
  // the big ones get the camera further back and higher
  const big = C.spec.kind ? 1 : 0;
  let dist = 6.4 + big * 1.8 + Math.min(2.5, Math.abs(kmh) / 40);
  let want = target.clone().addScaledVector(back, -dist).add(new THREE.Vector3(0, 2.3 + big - PL.pitch * 4, 0));
  for (let k = 0; k < 8 && insideStatic(want.x, want.y, want.z); k++) { dist *= 0.8; want = target.clone().addScaledVector(back, -dist).add(new THREE.Vector3(0, 2.3 + big, 0)); }
  DRIVE.camPos.lerp(want, 1 - Math.exp(-dt * 7));
  camera.position.copy(DRIVE.camPos);
  const sh = PHYS.shake * PHYS.shake * 0.35;
  camera.position.x += R_(sh); camera.position.y += R_(sh); camera.position.z += R_(sh);
  camera.lookAt(look);
  DRIVE.fovK = (DRIVE.fovK || 0) + ((DRIVE.boost ? 12 : 0) - (DRIVE.fovK || 0)) * Math.min(1, dt * 4);
  camera.fov = 70 + Math.min(22, Math.abs(kmh) * 0.18) + DRIVE.fovK; camera.updateProjectionMatrix();
  // headlight
  const s = DRIVE.spot; s.position.copy(target).addScaledVector(_fw, 2.2).add(new THREE.Vector3(0, 0.1, 0));
  s.target.position.copy(target).addScaledVector(_fw, 14).add(new THREE.Vector3(0, -1.2, 0));
  // snow spray from the driven wheels, exhaust smoke
  let slip = 0;
  C.veh.wheelInfos.forEach((w, i) => {
    if (!w.isInContact) return;
    slip = Math.max(slip, 1 - w.skidInfo);
    const sp = Math.abs(kmh), n = (sp > 8 ? sp / 25 : 0) + (1 - w.skidInfo) * 5 + (i > 1 && Math.abs(DRIVE.thr) > 0.5 && sp < 20 ? 2 : 0);
    const h = w.raycastResult.hitPointWorld;
    for (let k = 0; k < n; k++) emit(PART.soft, h.x + R_(0.15), 0.08, h.z + R_(0.15), -_fw.x * sp * 0.04 + R_(1.2), 0.8 + Math.random() * 2.4, -_fw.z * sp * 0.04 + R_(1.2), 0.7 + Math.random() * 0.6, 0.06 + Math.random() * 0.08, 0.93, 0.96, 1, 6, 1.4, 0.2);
  });
  DRIVE.smokeT -= dt;
  if (DRIVE.smokeT <= 0) {
    DRIVE.smokeT = 0.05 - Math.abs(DRIVE.thr) * 0.03;
    const ex = target.clone().addScaledVector(_fw, -2.15).add(new THREE.Vector3(0, -0.35, 0)).add(_tmpV.set(0, 0, 0.5).applyQuaternion(_cq));
    const g = 0.45 + Math.random() * 0.15;
    emit(PART.soft, ex.x, ex.y, ex.z, -_fw.x * 1.5 + R_(0.3), 0.4 + Math.random() * 0.4, -_fw.z * 1.5 + R_(0.3), 1.2 + Math.random(), 0.1, g, g, g + 0.05, -0.6, 1.2, 0.8);
  }
  if (DRIVE.boost) {
    // nitro flame from the exhaust
    const ex = target.clone().addScaledVector(_fw, -2.2).add(new THREE.Vector3(0, -0.35, 0)).add(_tmpV.set(0, 0, 0.5).applyQuaternion(_cq));
    for (let k = 0; k < 6; k++) { const t = Math.random(); emit(PART.add, ex.x + R_(0.05), ex.y + R_(0.05), ex.z + R_(0.05), -_fw.x * (6 + t * 6) + R_(0.6), R_(0.5), -_fw.z * (6 + t * 6) + R_(0.6), 0.12 + t * 0.14, 0.16 + t * 0.1, 0.4 + t * 0.6, 0.55 + t * 0.4, 1, 0, 2, -0.6); }
    PHYS.shake = Math.max(PHYS.shake, 0.18);
  }
  loopSound('nitro', DRIVE.boost, { f: 220, q: 0.8, gain: 0.09 });
  // engine and tyres
  loopSound('engine', true, { osc: 'sawtooth', f: 45, gain: 0.035 });
  const L = AU.loops.engine;
  if (L && AU.ctx) { const gear = Math.abs(kmh) % 32; L.src.frequency.setTargetAtTime(38 + gear * 2.6 + Math.abs(DRIVE.thr) * 18 + Math.abs(kmh) * 0.35, AU.ctx.currentTime, 0.06); }
  loopSound('skid', slip > 0.35 && Math.abs(kmh) > 6, { f: 1300, q: 1.6, gain: 0.06 });
  if ((KINDS[C.spec.kind] || {}).fly) {
    document.body.classList.toggle('grounded', !DRIVE.flying);
    $('flyUp').classList.toggle('on', !!(keys.Space || DRIVE.brakeHeld)); $('flyDown').classList.toggle('on', !!keys.KeyS);
  }
  $('speed').innerHTML = Math.round(Math.abs(kmh)) + '<small>' + t('cars.kmh') + '</small><div class="nbar"><i style="width:' + Math.round(DRIVE.nitro * 100) + '%"></i></div>' + (DRIVE.flying ? '<div class="smash">' + t('cars.alt', { n: Math.round(b.position.y - groundAt(b.position.x, b.position.z, b.position.y)) }) + '</div>' : '') + (DRIVE.smash ? '<div class="smash">' + t('cars.smashed', { n: DRIVE.smash }) + '</div>' : '');
}
