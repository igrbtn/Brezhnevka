// ===== picture: bloom, reflections, shadows of the moon and the street lamps, a small pool of indoor lights =====
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
const POST = { on: false, comp: null, bloom: null, env: null, envs: [], n: 0, indoor: null };
renderer.info.autoReset = false;
// contact shadows: corners, gaps and the ground under things get less of the sky. Half resolution, normals from depth,
// no second pass over the scene. The same step grades the picture.
function shadeNodes(tC, tD) {
  const { Fn, If, Loop, vec2, vec3, vec4, float, uv, dot, cross, normalize, select, abs, min, max, mix, pow, exp, cos, sin, fract, floor, smoothstep, clamp: cl, screenCoordinate } = TSL;
  const uP = TSL.uniform(new THREE.Vector4()), uS = TSL.uniform(new THREE.Vector2()), uK = TSL.uniform(1), uSat = TSL.uniform(0.98), uCon = TSL.uniform(1.07);
  const lz = Fn(([u]) => { const d = tD.sample(u).x.toVar(); d.assign(select(d.lessThan(HAND_Z), d.div(HAND_Z), d)); return uP.x.mul(uP.y).div(uP.y.sub(uP.y.sub(uP.x).mul(d))); });
  // positions are taken at pixel centres, between them the depth is a staircase and flat ground gets stripes
  const P = Fn(([u0]) => { const u = floor(u0.div(uS).mul(2)).add(0.5).mul(uS).mul(0.5).toVar(), z = lz(u).toVar(); return vec3(u.x.mul(2).sub(1).mul(uP.z).mul(z), float(1).sub(u.y.mul(2)).mul(uP.w).mul(z), z.negate()); });
  const ao = Fn(() => {
    const u0 = uv().add(uS.mul(0.25)).toVar(), p = P(u0).toVar(), z = p.z.negate().toVar(), res = float(1).toVar();
    If(z.lessThan(110), () => {
      const dx = vec2(uS.x, 0), dy = vec2(0, uS.y);
      const l = p.sub(P(u0.sub(dx))).toVar(), r = P(u0.add(dx)).sub(p).toVar(), t = p.sub(P(u0.sub(dy))).toVar(), b = P(u0.add(dy)).sub(p).toVar();
      const n = normalize(cross(select(abs(t.z).lessThan(abs(b.z)), t, b), select(abs(l.z).lessThan(abs(r.z)), l, r))).toVar();
      const rad = min(1.1, z.mul(0.3)).toVar(), sr = min(rad.div(z.mul(uP.w)).mul(0.5), 0.22).toVar(), asp = uP.w.div(uP.z), o = float(0).toVar();
      const a0 = fract(fract(dot(floor(screenCoordinate.xy), vec2(0.06711056, 0.00583715))).mul(52.9829189)).mul(6.2832).toVar();
      Loop(12, ({ i }) => {
        const f = float(i).add(0.5).div(12), a = a0.add(float(i).mul(2.39996)), v = P(u0.add(vec2(cos(a).mul(asp), sin(a)).mul(sr).mul(f))).sub(p).toVar(), q = v.length().add(1e-4).toVar();
        o.addAssign(max(0, dot(n, v).div(q).sub(0.07).sub(z.mul(0.0012))).mul(smoothstep(rad.mul(0.2), rad.mul(1.6), q).oneMinus()));
      });
      res.assign(mix(cl(o.div(12).mul(2.6).mul(uK).oneMinus(), 0, 1), 1, smoothstep(60, 110, z)));
    });
    return vec4(res, z, 0, 1);
  })();
  const half = TSL.rtt(ao, null, null, { resolutionScale: 0.5, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const out = Fn(() => {
    const u0 = uv(), c = tC.sample(u0).toVar(), z = lz(u0).toVar(), s = float(0).toVar(), w = float(0).toVar();
    for (let i = -2; i < 2; i++) for (let j = -2; j < 2; j++) { const a = half.sample(u0.add(vec2(i + 0.5, j + 0.5).mul(uS))).xy.toVar(), k = exp(abs(a.y.sub(z)).negate().div(z.mul(0.04).add(0.02))).add(1e-4).toVar(); s.addAssign(a.x.mul(k)); w.addAssign(k); }
    // lamps and lit windows are not shaded by their corners; the shade keeps a little of the colour around it
    const L = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)).toVar(), a = mix(s.div(w), 1, smoothstep(0.9, 2.5, L)).toVar();
    c.rgb.mulAssign(mix(vec3(a), pow(vec3(a), vec3(1.0, 0.96, 0.88)), 0.7)); L.mulAssign(a);
    c.rgb.assign(max(vec3(0), mix(vec3(L), c.rgb, uSat))); c.rgb.mulAssign(pow(max(L, 1e-4).div(0.18), uCon.sub(1)));
    return vec4(c.rgb, 1);
  })();
  return { out, half, uP, uS, uK };
}
function postInit() {
  const p = POST.pass = TSL.pass(scene, camera, { samples: 4 }), S = POST.ao = shadeNodes(p.getTextureNode(), p.getTextureNode('depth')), g = TSL.convertToTexture(S.out);
  // a quarter of the resolution is enough for a glow
  POST.bloom = bloom(g, 0.3, 0.5, 1.1); POST.bloom.setResolutionScale(0.25);
  POST.comp = new THREE.RenderPipeline(renderer, g.add(POST.bloom));
  postSize();
}
const _ps = new THREE.Vector2();
function postSize() { if (POST.ao) { renderer.getDrawingBufferSize(_ps); POST.ao.uS.value.set(1 / Math.floor(_ps.x / 2), 1 / Math.floor(_ps.y / 2)); } }
function postTick() { const t = Math.tan(camera.fov * Math.PI / 360) / camera.zoom; POST.ao.uP.value.set(camera.near, camera.far, t * camera.aspect, t); }
// ---------- shaders are compiled in the background ----------
// the renderer leaves a thing out until its shader is ready, so a new place appears a moment later instead of freezing the
// game. Full-screen passes and reflections are drawn once or cover everything: those wait. n: how many are on the way
const SHD = { n: 0, now: 0 };
{ const B = renderer.backend, make = B.createRenderPipeline.bind(B);
  const sink = { push(p) { SHD.n++; p.then(() => { if (--SHD.n === 0) { SH.warm = 3; SKY.dl.shadow.needsUpdate = true; } }); } };
  B.createRenderPipeline = (o, p) => make(o, p || (SHD.now || o.object.isQuadMesh ? null : sink)); }
// the first drawing of a thing costs a hundred times the next one (its shader text, buffers, bindings). A frame spends no more
// than RB.max ms on newcomers, the nearest first, the rest wait for the next frame. left: how many were put off
const RB = { max: 8, ms: 0, left: 0, had: false };
{ const R = renderer, direct = R._renderObjectDirect;
  R._renderObjectDirect = function (o, m, s, c, l, g, cl, id) {
    if (SHD.now || o.isQuadMesh) return direct.call(R, o, m, s, c, l, g, cl, id);
    const k = m.id * 4096 + R._currentRenderContext.id, S = o._drawn || (o._drawn = new Set());
    if (S.has(k)) return direct.call(R, o, m, s, c, l, g, cl, id);
    if (RB.ms > RB.max) { RB.left++; return undefined; }
    const t0 = performance.now(); direct.call(R, o, m, s, c, l, g, cl, id); RB.ms += performance.now() - t0; S.add(k);
    return undefined;
  }; }
function draw() {
  renderer.info.reset(); RB.ms = RB.left = 0;
  renderer._nodes.nodeFrame.update();   // passes render once per node frame, and tests draw several frames in one tick
  if (POST.on) { postTick(); POST.comp.render(); } else renderer.render(scene, camera);
  // the shadow map is drawn now and then: it has to come back for those it missed
  if (RB.left) { RB.had = true; SKY.dl.shadow.needsUpdate = true; } else if (RB.had) { RB.had = false; SH.warm = 3; SKY.dl.shadow.needsUpdate = true; }
}
// what the shiny things reflect: a night sky, a warm band of the city, a few lamps
function envBuild(day) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  const dome = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide }), { vec3, vec4, mix, smoothstep, select } = TSL, y = TSL.positionLocal.normalize().y;
  const sky = day ? mix(vec3(0.62, 0.72, 0.85), vec3(0.16, 0.36, 0.8), smoothstep(0, 0.6, y)) : mix(vec3(0.42, 0.26, 0.2), vec3(0.05, 0.08, 0.2), smoothstep(0, 0.5, y));
  dome.colorNode = vec4(select(y.lessThan(0), day ? vec3(0.5, 0.52, 0.56) : mix(vec3(0.3, 0.27, 0.3), vec3(0.16, 0.18, 0.26), smoothstep(-0.5, 0, y).oneMinus()), sky), 1);
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), dome));
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 8.5, 3.6) }), moon = new THREE.MeshBasicMaterial({ color: day ? new THREE.Color(30, 27, 20) : new THREE.Color(5, 6, 9) });
  if (!day) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), lamp); m.position.set(Math.cos(a) * 24, 7 + (i % 3) * 3, Math.sin(a) * 24); s.add(m); }
  const mm = new THREE.Mesh(new THREE.SphereGeometry(3, 10, 8), moon); mm.position.set(-22, 24, -29); s.add(mm);
  SHD.now++; const tx = pm.fromScene(s, 0.02).texture; SHD.now--; pm.dispose(); return tx;
}
const SH = { r: 42 };
function gfxQuality() {
  POST.on = Q > 0; W_M.cone.visible = Q > 0;
  if (POST.on && !POST.comp) postInit();
  scene.environment = Q > 0 ? dayEnv() : null;
  // the moon and the nearest street lamp cast shadows
  const d = SKY.dl, c = d.shadow.camera, sz = Q === 2 ? 2048 : 1536;
  d.castShadow = Q > 0; d.shadow.autoUpdate = false; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.06; d.shadow.radius = 2.5;
  c.left = c.bottom = -SH.r; c.right = c.top = SH.r; c.near = 1; c.far = 170; c.updateProjectionMatrix();
  const L = SKY.spots[0]; L.castShadow = Q > 0; L.shadow.autoUpdate = false; L.shadow.bias = -0.0008; L.shadow.normalBias = 0.04; L.shadow.radius = 3; L.shadow.camera.near = 0.6;
  d.shadow.mapSize.set(sz, sz); L.shadow.mapSize.setScalar(Q === 2 ? 1024 : 768);
  LIV.chandLight.shadow.autoUpdate = false;
  postSize(); POST.n = 0;
}
// shadow maps are redrawn only as often as their contents move
const _sx = new THREE.Vector3(), _sy = new THREE.Vector3(), _sf = new THREE.Vector3();
function shadowTick() {
  if (!(Q > 0)) return;
  const n = POST.n++, d = SKY.dl, ind = LOC.inSec;
  const cl = LIV.chandLight;
  // the chandelier draws the flat six times over: only while something in it moves
  if (ind && cl.castShadow && (movers.some(m => m.v !== m.target) || SH.warm > 0)) cl.shadow.needsUpdate = true;
  if (SH.warm > 0) SH.warm--;
  if (n % (ind ? 30 : 2) === 0) {
    // follow the camera in whole texels, or the edges crawl
    const st = 2 * SH.r / d.shadow.mapSize.x;
    camera.getWorldDirection(_sf); _sf.y = 0; if (_sf.lengthSq() > 1e-4) _sf.normalize();
    const px = camera.position.x + _sf.x * SH.r * 0.55, pz = camera.position.z + _sf.z * SH.r * 0.55, py = camera.position.y - 1.6;
    _sx.set(0, 1, 0).cross(SKY.moonDir).normalize(); _sy.copy(SKY.moonDir).cross(_sx);
    const u = px * _sx.x + py * _sx.y + pz * _sx.z, v = px * _sy.x + py * _sy.y + pz * _sy.z, w = px * SKY.moonDir.x + py * SKY.moonDir.y + pz * SKY.moonDir.z;
    d.target.position.set(0, 0, 0).addScaledVector(_sx, Math.round(u / st) * st).addScaledVector(_sy, Math.round(v / st) * st).addScaledVector(SKY.moonDir, w);
    d.position.copy(d.target.position).addScaledVector(SKY.moonDir, 85);
    d.target.updateMatrixWorld(); d.shadow.needsUpdate = true;
  }
  if (!ind && !isDay() && n % 2 === 1) SKY.spots[0].shadow.needsUpdate = true;
}

// ---------- indoor lights ----------
// the flat and the stairwell have 17 point lights and every pixel paid for all of them, lit or not.
// The originals only keep their settings; a few real ones take the settings of those that matter where you stand.
const LP = { v: [], keep: [], pool: [], n: 7, st: null };
function lightPoolInit() {
  for (const l of [LIV.chandLight, LIV.win]) { const a = new THREE.Object3D(); a.position.copy(l.position); a.quaternion.copy(l.quaternion); l.parent.add(a); scene.add(l); LP.keep.push([l, a]); }
  for (const g of [APT.group, STAIR.group]) g.traverse(o => { if (o.isPointLight && o !== LIV.chandLight) { o.visible = false; LP.v.push({ l: o, g, p: new THREE.Vector3(), s: 0 }); } });
  for (let i = 0; i < LP.n; i++) { const l = new THREE.PointLight(0xffffff, 0, 5, 2); scene.add(l); LP.pool.push(l); }
}
// the chandelier and the window light belong to the flat but may not be hidden with it: they are taken out of sight instead
function lightsKeep() {
  for (const [l, a] of LP.keep) {
    if (!APT.group.visible) { l.position.set(0, -9000, 0); continue; }
    a.getWorldPosition(l.position); if (l.isRectAreaLight) { a.getWorldDirection(_sf); l.lookAt(_sf.negate().add(l.position)); }
  }
}
function lightPoolTick() {
  lightsKeep();
  const ind = LOC.inSec, st = ind ? LP.n : Q > 0 ? 5 : 2;
  // two fixed counts, indoors and out: a change of the number of lights rebuilds every shader
  if (LP.st !== st) { LP.st = st; LP.pool.forEach((l, i) => { l.visible = i < st; }); SKY.spots.forEach((s, i) => { s.visible = !ind || i === 0; }); }
  for (const V of LP.v) {
    V.s = 0;
    if (!V.g.visible || V.l.intensity < 0.01) continue;
    let up = true; for (let p = V.l.parent; p && p !== V.g; p = p.parent) if (!p.visible) { up = false; break; }
    if (!up) continue;
    V.l.getWorldPosition(V.p);
    const d = V.p.distanceTo(camera.position), dy = Math.abs(V.p.y - camera.position.y);
    if (dy > (V.hi || 4.5)) continue;
    V.s = V.l.intensity / (3 + d * d);
  }
  LP.v.sort((a, b) => b.s - a.s);
  for (let i = 0; i < st; i++) {
    const V = LP.v[i], l = LP.pool[i];
    if (!V || V.s <= 0) { l.intensity = 0; continue; }
    l.position.copy(V.p); l.color.copy(V.l.color); l.intensity = V.l.intensity; l.distance = V.l.distance; l.decay = V.l.decay;
  }
}
function gfxTick() {
  const ind = LOC.inSec;
  if (ind !== POST.indoor) { POST.indoor = ind; SH.warm = 3; POST.n = 0; }
  dayTick(1 / 60);
  if (POST.bloom) POST.bloom.strength.value = ind ? 0.08 : isDay() && !underWorld() ? 0.08 : 0.3;
  scene.environmentIntensity = MAD.mode === 'moon' ? 0.15 : inMetro() ? 0.22 : inSea() ? 0.4 : ind ? 0.3 : isDay() ? 0.7 : 0.55;
  lightPoolTick(); shadowTick();
}
