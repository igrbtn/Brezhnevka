// ===== physics (cannon-es): static city colliders, knockable props, snowballs, particles =====
const PHYS = { world: null, statics: new Map(), props: new Map(), shake: 0, lastSync: null, player: null };
const V3 = (x, y, z) => new CANNON.Vec3(x, y, z);
// nearly every body in the city is static or asleep; only the few moving ones (the driven car, the player,
// kicked props) need pair checks, against everything. Busy moments (a tornado, a quake) fall back to SAP.
class ActiveBroadphase extends CANNON.SAPBroadphase {
  collisionPairs(world, p1, p2) {
    const B = world.bodies, act = this.act || (this.act = []);
    act.length = 0;
    for (let i = 0; i < B.length; i++) { const b = B[i]; b.actBp = b.type !== CANNON.Body.STATIC && b.sleepState !== CANNON.Body.SLEEPING; if (b.actBp) act.push(b); }
    if (act.length > 60) { this.dirty = true; return super.collisionPairs(world, p1, p2); }
    for (const a of act) {
      if (a.aabbNeedsUpdate) a.updateAABB();
      for (let j = 0; j < B.length; j++) {
        const b = B[j];
        if (b === a || (b.actBp && b.id < a.id) || !this.needBroadphaseCollision(a, b)) continue;
        if (b.aabbNeedsUpdate) b.updateAABB();
        this.intersectionTest(a, b, p1, p2);
      }
    }
  }
}
function initPhysics() {
  const w = new CANNON.World({ gravity: V3(0, -9.82, 0) });
  w.broadphase = new ActiveBroadphase(w);
  // with ~900 bodies (mostly city statics) the default dense pair matrix costs n^2/2 writes every substep
  // just to be cleared; the sparse one only stores the pairs that touched
  w.collisionMatrix = new CANNON.ObjectCollisionMatrix(); w.collisionMatrixPrevious = new CANNON.ObjectCollisionMatrix();
  w.allowSleep = true;
  w.solver.iterations = 8;
  w.defaultContactMaterial.friction = 0.35;
  w.defaultContactMaterial.restitution = 0.15;
  // a big slab that follows the player: vehicle rays miss an infinite Plane in SAP broadphase
  const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Box(V3(300, 1, 300)), position: V3(0, -1, 0) });
  ground.userData = { static: true }; w.addBody(ground); PHYS.ground = ground;
  PHYS.world = w;
  // the walking player is a kinematic capsule that shoves things out of the way
  const pb = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC });
  pb.addShape(new CANNON.Sphere(0.3), V3(0, 0.3, 0)); pb.addShape(new CANNON.Sphere(0.28), V3(0, 1.0, 0));
  w.addBody(pb); PHYS.player = pb;
  initPropTypes(); initParticles();
}
// static boxes mirror the block colliders around the player
function syncStatics() {
  PHYS.ground.position.set(Math.round(PL.x / 50) * 50, -1, Math.round(PL.z / 50) * 50); PHYS.ground.aabbNeedsUpdate = true;
  const want = new Set();
  // walk-only colliders (roof parapets, the thin roof slab) have no body: fewer statics keep the broadphase cheap
  for (const c of worldCols) if (!c.on && !c.walk) want.add(c);
  for (const [c, b] of PHYS.statics) if (!want.has(c)) { PHYS.world.removeBody(b); PHYS.statics.delete(c); }
  for (const c of want) if (!PHYS.statics.has(c)) {
    if (c.obb) {
      const o = c.obb, b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(V3(...o.h)), position: V3(...o.p) });
      b.quaternion.set(...o.q); b.aabbNeedsUpdate = true; b.updateAABB();
      b.userData = { static: true }; PHYS.world.addBody(b); PHYS.statics.set(c, b); continue;
    }
    if (c.ramp) {
      const r = c.ramp, b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(V3(...r.h)), position: V3(r.cx, r.cy, r.cz) });
      // tilt so the slab rises along the ramp direction
      if (r.axis === 'z') b.quaternion.setFromEuler(r.dir > 0 ? -r.a : r.a, 0, 0); else b.quaternion.setFromEuler(0, 0, r.dir > 0 ? r.a : -r.a);
      b.aabbNeedsUpdate = true; b.updateAABB();
      b.userData = { static: true }; PHYS.world.addBody(b); PHYS.statics.set(c, b); continue;
    }
    const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(V3((c.x1 - c.x0) / 2, (c.y1 - c.y0) / 2, (c.z1 - c.z0) / 2)), position: V3((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, (c.z0 + c.z1) / 2) });
    b.userData = { static: true, col: c };
    PHYS.world.addBody(b); PHYS.statics.set(c, b);
  }
}

// ---------- props ----------
const PT = {};
function initPropTypes() {
  const cardboard = std({ map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#b08850'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,50,20,.5)'; g.fillRect(0, h / 2 - 3, w, 6); g.strokeStyle = 'rgba(60,40,20,.6)'; g.strokeRect(2, 2, w - 4, h - 4); noise(g, w, h, 18); }), roughness: 0.9 });
  const coneTex = canvasTex(32, 64, (g, w, h) => { g.fillStyle = '#ff5a18'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f4f4'; g.fillRect(0, h * 0.3, w, h * 0.15); g.fillRect(0, h * 0.6, w, h * 0.1); });
  const add = (k, geo, mat, shape, mass, cap = 160) => {
    const im = new THREE.InstancedMesh(geo, mat, cap); im.count = 0; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < cap; i++) im.setMatrixAt(i, zero);
    scene.add(im); PT[k] = { im, shape, mass, s: slots(cap) };
  };
  add('box', new THREE.BoxGeometry(0.5, 0.5, 0.5), cardboard, () => new CANNON.Box(V3(0.25, 0.25, 0.25)), 2);
  add('crate', new THREE.BoxGeometry(0.6, 0.6, 0.6), M.pine, () => new CANNON.Box(V3(0.3, 0.3, 0.3)), 7);
  add('cone', mergeGeometries([new THREE.ConeGeometry(0.17, 0.46, 14, 1, true).translate(0, 0.02, 0), new THREE.BoxGeometry(0.4, 0.04, 0.4).translate(0, -0.23, 0)].map(g => g.index ? g.toNonIndexed() : g)), std({ map: coneTex, roughness: 0.6, side: THREE.DoubleSide }), () => new CANNON.Cylinder(0.03, 0.2, 0.5, 8), 1.5);
  add('bin', new THREE.CylinderGeometry(0.27, 0.24, 0.76, 14), std({ color: 0x6a7078, metalness: 0.6, roughness: 0.45 }), () => new CANNON.Cylinder(0.27, 0.24, 0.76, 10), 6);
  add('urn', new THREE.CylinderGeometry(0.3, 0.2, 0.6, 12), M.concreteWall, () => new CANNON.Cylinder(0.3, 0.2, 0.6, 10), 18);
  add('cont', new THREE.BoxGeometry(1.2, 1.1, 0.9), W_M.green, () => new CANNON.Box(V3(0.6, 0.55, 0.45)), 110, 60);
  add('snow', new THREE.SphereGeometry(1, 16, 12), M.snow, null, 0, 300);
  { const ni = (g) => g.index ? g.toNonIndexed() : g;
    const seat = [new THREE.BoxGeometry(1.6, 0.05, 0.4).translate(0, 0.45, 0), new THREE.BoxGeometry(1.6, 0.3, 0.04).translate(0, 0.7, -0.2)];
    const legs = [-0.7, 0.7].map(sx => new THREE.BoxGeometry(0.06, 0.45, 0.4).translate(sx, 0.22, 0));
    const snow = new THREE.BoxGeometry(1.5, 0.04, 0.36).translate(0, 0.49, 0.02);
    const g = mergeGeometries([mergeGeometries(seat.map(ni)), mergeGeometries(legs.map(ni)), ni(snow)], true).translate(0, -0.425, 0);
    add('bench', g, [M.pine, M.dark, M.snow], () => new CANNON.Box(V3(0.8, 0.425, 0.22)), 35, 200); }
  add('pole', lampGeo().clone().translate(0, -3.5, 0), [W_M.pole, W_M.lampHead], () => new CANNON.Box(V3(0.11, 3.5, 0.11)), 90, 40);
  // snowman face rides on the head ball
  const face = mergeGeometries([
    new THREE.ConeGeometry(0.05, 0.3, 8).rotateX(Math.PI / 2).translate(0, 0, 0.42),
    new THREE.SphereGeometry(0.035, 8, 6).translate(-0.1, 0.1, 0.26), new THREE.SphereGeometry(0.035, 8, 6).translate(0.1, 0.1, 0.26),
    new THREE.CylinderGeometry(0.22, 0.25, 0.25, 14).rotateZ(0.2).translate(0, 0.36, 0)
  ].map(g => g.toNonIndexed()), true);
  PT.faceGeo = face; PT.faceMats = [std({ color: 0xe06a20 }), M.dark, M.dark, std({ color: 0x8a8a8a, metalness: 0.6, roughness: 0.4 })];
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s3 = new THREE.Vector3(), _p3 = new THREE.Vector3();
function spawnProp(spec, owner) {
  const T = PT[spec.type]; if (!T) return null;
  const idx = slotGet(T.s); if (idx < 0) return null;
  T.im.count = T.s.hi;
  const r = spec.r || 0.12;
  const shape = spec.type === 'snow' ? new CANNON.Sphere(r) : T.shape();
  const mass = spec.type === 'snow' ? 600 * r * r * r : T.mass;
  const b = new CANNON.Body({ mass, shape, position: V3(spec.x, spec.y, spec.z), linearDamping: 0.05, angularDamping: 0.2, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.6 });
  b.quaternion.setFromEuler(0, spec.ry || 0, 0);
  const P = { spec, T, idx, b, r, owner, scale: spec.type === 'snow' ? r : 1, deco: null, life: spec.life || 0 };
  b.userData = { prop: P };
  if (spec.deco === 'face') { P.deco = new THREE.Mesh(PT.faceGeo, PT.faceMats); P.deco.castShadow = true; scene.add(P.deco); }
  b.addEventListener('collide', (e) => onImpact(P, e));
  PHYS.world.addBody(b);
  if (!spec.awake) b.sleep();
  PHYS.props.set(spec.id, P);
  netOnProp(P);
  return P;
}
function removeProp(P) {
  PHYS.world.removeBody(P.b);
  P.T.im.setMatrixAt(P.idx, _m4.makeScale(0, 0, 0)); P.T.im.instanceMatrix.needsUpdate = true;
  slotPut(P.T.s, P.idx); P.T.im.count = P.T.s.hi;
  if (P.deco) scene.remove(P.deco);
  PHYS.props.delete(P.spec.id);
}
let _impactT = 0;
function onImpact(P, e) {
  netTouch(P, e.body);
  const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
  if (v < 2.2) return;
  const c = e.contact, pt = c.bi === P.b ? c.bi.position.vadd(c.ri) : c.bj.position.vadd(c.rj);
  const snowy = P.spec.type === 'snow';
  burst(pt.x, pt.y, pt.z, snowy ? 26 : 10, snowy ? 'snow' : 'dust', Math.min(1.6, v / 6));
  if (P.spec.thrown) { P.dead = true; burst(pt.x, pt.y, pt.z, 30, 'snow', 1.2); sfx('thud'); return; }
  if (_impactT <= 0) { _impactT = 0.06; noiseBurst(0.12 + v * 0.01, P.spec.type === 'bin' || P.spec.type === 'cont' ? 900 : 300, 1.5, Math.min(0.5, v * 0.05), 'bandpass'); }
}
function updateProps(dt) {
  _impactT -= dt;
  const touched = new Set();
  for (const P of PHYS.props.values()) {
    if (P.dead) { removeProp(P); continue; }
    if (P.life) { P.life -= dt; if (P.life <= 0) { removeProp(P); continue; } }
    const b = P.b;
    // a snowball flies half a metre per step and walls are 0.3 m: follow its path, not only its position
    if (P.spec.thrown && b.position.y < 2000) {
      const o = P.from || (P.from = { x: P.spec.x, y: P.spec.y, z: P.spec.z });
      const h = segHit(o.x, o.y, o.z, b.position.x, b.position.y, b.position.z, P.r * 0.5);
      if (h) {
        if (h.prop) { const v = b.velocity, B = h.prop.b, k = Math.min(1.2, 3 / (B.mass || 1)); B.wakeUp(); B.velocity.x += v.x * k * 0.35; B.velocity.y += 1.2 * k; B.velocity.z += v.z * k * 0.35; }
        burst(h.x, h.y, h.z, P.r < 0.09 ? 14 : 34, 'snow', 1); sfx('thud'); b.position.set(h.x, h.y, h.z); removeProp(P); continue;
      }
      o.x = b.position.x; o.y = b.position.y; o.z = b.position.z;
    }
    if (b.sleepState === CANNON.Body.SLEEPING && P.drawn) continue;
    P.drawn = true;
    _p3.set(b.position.x, b.position.y, b.position.z); _q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    _m4.compose(_p3, _q, _s3.setScalar(P.scale)); P.T.im.setMatrixAt(P.idx, _m4); touched.add(P.T.im);
    if (P.deco) { P.deco.position.copy(_p3); P.deco.quaternion.copy(_q); }
    if (b.position.y < -20) P.dead = true;
  }
  for (const im of touched) im.instanceMatrix.needsUpdate = true;
}
// k: 0 a plain snowball, up to 1 a big one that was grown in the hand
function throwSnowball(k = 0) {
  if (LOC.inSec || DRIVE.car) { toast(t('physics.snezhki_tolko_na')); return; }
  const { p, d } = wpnMuzzle(24);
  const P = spawnProp({ id: 'ball' + Math.random(), type: 'snow', r: 0.1 + 0.22 * k, dmg: 1 + 4 * k, x: p.x, y: p.y, z: p.z, awake: true, thrown: true, life: 6 });
  if (!P) return;
  const v = 19 + 5 * k; P.b.velocity.set(d.x * v, d.y * v + 2.5, d.z * v);
  netBall(P);
  noiseBurst(0.15, 1200, 1, 0.12, 'bandpass', 500);
}

// ---------- particles: one pool with normal blending, one additive for sparks ----------
const PART = {};
function makePool(N, additive) {
  const P = { N, i: 0, pos: new Float32Array(N * 3), vel: new Float32Array(N * 3), life: new Float32Array(N), max: new Float32Array(N), size: new Float32Array(N), col: new Float32Array(N * 3), grav: new Float32Array(N), drag: new Float32Array(N), grow: new Float32Array(N), alpha: new Float32Array(N), sz: new Float32Array(N), fl: new Float32Array(N), idle: false };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P.pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(P.col, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('alpha', new THREE.BufferAttribute(P.alpha, 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('sz', new THREE.BufferAttribute(P.sz, 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    uniforms: { uScale: SKY.snowU.uScale }, transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, vertexColors: true,
    vertexShader: 'attribute float alpha; attribute float sz; uniform float uScale; varying float vA; varying vec3 vC; void main(){ vA = alpha; vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = alpha > 0.0 ? sz * uScale / -mv.z : 0.0; }',
    fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.1, d) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC, a); '
      + 'gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(2.2))' + (additive ? ' * 2.6' : '') + ';\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
  });
  P.pts = new THREE.Points(g, m); P.pts.frustumCulled = false; P.pts.renderOrder = 3; scene.add(P.pts);
  return P;
}
function initParticles() { PART.fl = 0.02; PART.soft = makePool(isTouch ? 2000 : 3000, false); PART.add = makePool(isTouch ? 1500 : 4000, true); }
function emit(pool, x, y, z, vx, vy, vz, life, size, r, g, b, grav = 0, drag = 0.5, grow = 0) {
  const P = pool, i = P.i; P.i = (P.i + 1) % P.N;
  P.pos[i * 3] = x; P.pos[i * 3 + 1] = y; P.pos[i * 3 + 2] = z;
  P.vel[i * 3] = vx; P.vel[i * 3 + 1] = vy; P.vel[i * 3 + 2] = vz; P.fl[i] = PART.fl; P.idle = false;
  P.life[i] = P.max[i] = life; P.size[i] = size; P.grav[i] = grav; P.drag[i] = drag; P.grow[i] = grow;
  P.col[i * 3] = r; P.col[i * 3 + 1] = g; P.col[i * 3 + 2] = b;
}
const R_ = (a) => (Math.random() * 2 - 1) * a;
function burst(x, y, z, n, kind, k = 1) {
  for (let i = 0; i < n; i++) {
    if (kind === 'snow') emit(PART.soft, x + R_(0.2), y + R_(0.2), z + R_(0.2), R_(3) * k, (1 + Math.random() * 3) * k, R_(3) * k, 0.6 + Math.random() * 0.8, 0.06 + Math.random() * 0.09, 0.93, 0.96, 1, 7, 1.2, 0.05);
    else if (kind === 'dust') emit(PART.soft, x + R_(0.2), y + R_(0.1), z + R_(0.2), R_(2) * k, Math.random() * 2 * k, R_(2) * k, 0.8 + Math.random(), 0.12 + Math.random() * 0.15, 0.8, 0.82, 0.88, 1.5, 2, 0.4);
    else if (kind === 'spark') emit(PART.add, x, y, z, R_(6) * k, (1 + Math.random() * 4) * k, R_(6) * k, 0.3 + Math.random() * 0.5, 0.05 + Math.random() * 0.04, 1, 0.7 + Math.random() * 0.3, 0.3, 9.8, 0.3);
    else if (kind === 'glass') emit(PART.add, x + R_(0.4), y + R_(0.2), z + R_(0.4), R_(4) * k, Math.random() * 3 * k, R_(4) * k, 0.8 + Math.random() * 0.6, 0.04, 0.7, 0.85, 1, 9.8, 0.4);
  }
}
function updatePool(P, dt) {
  P.pts.visible = !P.idle;
  if (P.idle) return;
  const pos = P.pos, vel = P.vel;
  let live = 0;
  for (let i = 0; i < P.N; i++) {
    if (P.life[i] <= 0) { P.alpha[i] = 0; continue; }
    P.life[i] -= dt; live++;
    const dr = Math.exp(-P.drag[i] * dt);
    vel[i * 3] *= dr; vel[i * 3 + 1] = vel[i * 3 + 1] * dr - P.grav[i] * dt; vel[i * 3 + 2] *= dr;
    pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
    if (pos[i * 3 + 1] < P.fl[i]) { pos[i * 3 + 1] = P.fl[i]; vel[i * 3 + 1] *= -0.3; vel[i * 3] *= 0.6; vel[i * 3 + 2] *= 0.6; }
    const t = P.life[i] / P.max[i];
    P.alpha[i] = Math.min(1, t * 3) * 0.9;
    P.sz[i] = P.size[i] * (1 + P.grow[i] * (1 - t) * 6);
  }
  P.idle = !live;
  const g = P.pts.geometry;
  g.attributes.position.needsUpdate = true; g.attributes.alpha.needsUpdate = true; g.attributes.sz.needsUpdate = true; g.attributes.color.needsUpdate = true;
}

// ---------- per-frame ----------
const _lastPl = new THREE.Vector3();
function syncDynamic() {
  // spawn props and cars of the 3x3 blocks around the player, drop the ones left behind
  const bx = Math.floor(PL.x / BLOCK), bz = Math.floor(PL.z / BLOCK), near = new Set();
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) near.add((bx + dx) + ',' + (bz + dz));
  for (const B of blocks.values()) {
    if (!near.has(B.key)) continue;
    for (const s of B.props) if (!PHYS.props.has(s.id)) spawnProp(s, B.key);
    for (const s of B.cars) if (!CARS.has(s.id)) spawnCar(s, B.key);
  }
  for (const P of [...PHYS.props.values()]) if (P.owner && !near.has(P.owner)) removeProp(P);
  for (const C of [...CARS.values()]) if (C !== DRIVE.car && (C.owner ? !near.has(C.owner) : C.b.position.distanceTo(V3(PL.x, 0, PL.z)) > 160)) removeCar(C);
  syncStatics();
}
function stepPhysics(dt) {
  const pb = PHYS.player;
  // kinematic player body: velocity toward the current position so hits carry momentum
  const out = !LOC.inSec && !DRIVE.car;
  pb.collisionResponse = out;
  const tx = PL.x, ty = out ? PL.y : -50, tz = PL.z;
  if (Math.hypot(pb.position.x - tx, pb.position.y - ty, pb.position.z - tz) > 3) { pb.position.set(tx, ty, tz); pb.velocity.set(0, 0, 0); }
  else pb.velocity.set((tx - pb.position.x) / dt, (ty - pb.position.y) / dt, (tz - pb.position.z) / dt);
  updateDriving(dt);
  PHYS.world.step(1 / 60, dt, 3);
  updateCars(dt);
  updateProps(dt);
  updatePool(PART.soft, dt); updatePool(PART.add, dt);
  // snow kicked up by running
  if (out && PL.ground && Math.hypot(PL.x - _lastPl.x, PL.z - _lastPl.z) > dt * 4.5) emit(PART.soft, PL.x + R_(0.2), 0.05, PL.z + R_(0.2), R_(0.6), 0.8 + Math.random(), R_(0.6), 0.6, 0.05, 0.93, 0.96, 1, 4, 1.5);
  _lastPl.set(PL.x, PL.y, PL.z);
  PHYS.shake = Math.max(0, PHYS.shake - dt * 2.5);
}
