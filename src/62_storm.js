// ===== the car tornado: a funnel wanders through the far city with a ring of cars and sucks in everything near it =====
// the flying cars are two instanced meshes on the parked-car geometry (56_cars.js), so the whole storm is a handful of draw calls
const TOR = { t: 35, s: null, N: 22 };
// the world bend lives in the vertex shader (58_weird.js); unbent things are lifted by hand to sit on the bent ground
function bendLift(x, z) { const bd = Math.max(0, Math.hypot(x - camera.position.x, z - camera.position.z) - 30); return WEIRD.bend.value * bd * bd / (1 + bd / 150); }
let _torTex = null;
function torTex() {
  if (_torTex) return _torTex;
  _torTex = canvasTex(128, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) {
      const x = Math.random() * w, y = Math.random() * h, l = 20 + Math.random() * 70;
      c.strokeStyle = `rgba(225,215,240,${(0.05 + Math.random() * 0.3).toFixed(2)})`; c.lineWidth = 1 + Math.random() * 5;
      for (const ox of [0, -w]) { c.beginPath(); c.moveTo(x + ox, y); c.lineTo(x + ox + l, y + l * 0.22); c.stroke(); }
    }
  }, [2, 1]);
  return _torTex;
}
function tornado() {
  if (TOR.s || MAD.mode) return;
  if (!PARK.body) parkInit();
  const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
  const side = R_(45), x = PL.x + f.x * 110 - f.z * side, z = PL.z + f.z * 110 + f.x * side;
  const g = new THREE.Group(); scene.add(g);
  const layers = [];
  for (let k = 0; k < 6; k++) {
    const rb = 3 + k * 3.4, rt = 3 + (k + 1) * 3.4;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, 16, 28, 1, true).translate(0, k * 14 + 8, 0),
      new THREE.MeshBasicMaterial({ map: torTex(), color: 0xa89cb8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    g.add(m); layers.push(m);
  }
  const cloud = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), new THREE.MeshBasicMaterial({ color: 0x2a2433, transparent: true, opacity: 0, depthWrite: false }));
  cloud.scale.set(42, 9, 42); cloud.position.y = 92; g.add(cloud);
  const body = new THREE.InstancedMesh(PARK.body.geometry, PARK.body.material, TOR.N), rest = new THREE.InstancedMesh(PARK.rest.geometry, PARK.rest.material, TOR.N);
  for (const im of [body, rest]) { im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im); }
  const cars = [];
  for (let i = 0; i < TOR.N; i++) {
    body.setColorAt(i, pick(W_M.car).color);
    const h = 4 + Math.random() * 70;
    cars.push({ a: Math.random() * 6.28, h, r: 4 + h * 0.3 + R_(3), w: 1.3 + Math.random() * 0.9, e: new THREE.Euler(R_(3), R_(3), R_(3)), sp: new THREE.Vector3(R_(2), R_(2), R_(2)) });
  }
  TOR.s = { x, z, hd: Math.atan2(PL.z - z, PL.x - x), g, layers, cloud, body, rest, cars, t: 0, dur: 45, liftT: 0 };
  toast(t('mad.tornado'), 3.5);
  noiseBurst(2.5, 300, 0.6, 0.4, 'bandpass', 900);
}
const _tq = new THREE.Quaternion(), _tp = new THREE.Vector3(), _ts = new THREE.Vector3(), _tm = new THREE.Matrix4();
function tornadoTick(dt) {
  const S = TOR.s; S.t += dt;
  const up = clamp(S.t / 4, 0, 1), end = clamp((S.t - S.dur) / 3, 0, 1), vis = up * (1 - end);
  // wanders, slowly turning toward the player: you can outrun it
  const want = Math.atan2(PL.z - S.z, PL.x - S.x);
  let dh = want - S.hd; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  S.hd += clamp(dh, -0.25 * dt, 0.25 * dt) + R_(0.4) * dt;
  S.x += Math.cos(S.hd) * 5 * dt; S.z += Math.sin(S.hd) * 5 * dt;
  S.g.position.set(S.x, bendLift(S.x, S.z), S.z);
  S.layers.forEach((m, k) => { m.rotation.y += dt * (3.2 - k * 0.35); m.material.opacity = vis * (0.66 - k * 0.06); m.position.x = Math.sin(S.t * 0.9 + k * 0.7) * k * 0.9; });
  S.cloud.material.opacity = vis * 0.75; S.cloud.rotation.y += dt * 0.4;
  // the cars go round and round, faster near the ground
  for (let i = 0; i < S.cars.length; i++) {
    const c = S.cars[i];
    c.a += c.w * dt * (1.6 - c.h / 90);
    const h = c.h * up + Math.sin(S.t * 1.3 + i) * 2, r = c.r * (1 + end * 3) + Math.sin(S.t * 0.9 + i) * 0.8;
    c.e.x += c.sp.x * dt; c.e.y += c.sp.y * dt; c.e.z += c.sp.z * dt;
    _tp.set(S.x + Math.cos(c.a) * r, h, S.z + Math.sin(c.a) * r);
    _tq.setFromEuler(c.e); _ts.setScalar(Math.max(0.001, 1 - end));
    _tm.compose(_tp, _tq, _ts); S.body.setMatrixAt(i, _tm); S.rest.setMatrixAt(i, _tm);
  }
  S.body.instanceMatrix.needsUpdate = true; S.rest.instanceMatrix.needsUpdate = true;
  if (vis > 0.3) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = 4 + Math.random() * 6; emit(PART.soft, S.x + Math.cos(a) * r, 0.5 + Math.random() * 3, S.z + Math.sin(a) * r, -Math.sin(a) * 14, 6 + Math.random() * 8, Math.cos(a) * 14, 1.1, 0.45, 0.36, 0.34, 0.42, -3, 0.4, 0.9); }
  const pd = Math.hypot(PL.x - S.x, PL.z - S.z);
  loopSound('tor', vis > 0.05, { f: 380, type: 'bandpass', q: 0.5, gain: 0.02 });
  loopGain('tor', 0.02 + 0.28 * vis * clamp(1 - pd / 160, 0, 1));
  if (vis > 0.5) {
    // real cars and props near it get sucked in and thrown up
    const pull = (b, k) => {
      const dx = S.x - b.position.x, dz = S.z - b.position.z, d = Math.hypot(dx, dz) || 1;
      if (d > 40) return;
      const f = (1 - d / 40) * k;
      b.wakeUp();
      b.velocity.x += (dx / d * 18 - dz / d * 26) * f * dt; b.velocity.z += (dz / d * 18 + dx / d * 26) * f * dt;
      if (d < 14) b.velocity.y = Math.min(16, b.velocity.y + (9.82 + 20 * (1 - d / 14)) * k * dt);
      if (b.position.y > 40) { b.velocity.x -= dx / d * 30 * dt; b.velocity.z -= dz / d * 30 * dt; }
    };
    for (const C of CARS.values()) if (!C.remoteBy) pull(C.b, C === DRIVE.car ? 0.55 : 1);
    for (const P of PHYS.props.values()) if (P.b.type === CANNON.Body.DYNAMIC && !P.netCtl && !P.spec.thrown) pull(P.b, 1);
    // on foot: dragged in, then picked up and spun out
    S.liftT -= dt;
    if (!DRIVE.car && !LOC.inSec && pd < 45) {
      const k = (1 - pd / 45) * 6, nx = PL.x + (S.x - PL.x) / pd * k * dt, nz = PL.z + (S.z - PL.z) / pd * k * dt;
      if (!blockedAt(nx, nz, PL.y, PL.x, PL.z)) { PL.x = nx; PL.z = nz; }
      if (pd < 8 && S.liftT <= 0) {
        S.liftT = 4; PL.vy = 13; PL.ground = false;
        WEIRD.drift = { x: -(S.z - PL.z) / pd * 14 + (PL.x - S.x) / pd * 6, z: (S.x - PL.x) / pd * 14 + (PL.z - S.z) / pd * 6, t: 1.5 };
        PHYS.shake = Math.min(1.2, PHYS.shake + 0.6);
        toast(t('mad.tornado_up'), 2.2); tone(520, 0.5, 0.08, 'triangle'); tone(780, 0.5, 0.06, 'triangle', 0.15);
      }
    }
  }
  if (S.t > S.dur + 3) tornadoEnd();
}
function tornadoEnd() {
  const S = TOR.s; if (!S) return;
  loopSound('tor', false);
  scene.remove(S.g); S.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  // the instanced cars share the parked-car geometry and materials: only drop the meshes
  for (const im of [S.body, S.rest]) { scene.remove(im); im.dispose(); }
  TOR.s = null;
  toast(t('mad.tornado_gone'), 2.5);
}
