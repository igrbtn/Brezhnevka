// ===== picture: bloom, reflections, shadows of the moon and the street lamps, a small pool of indoor lights =====
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
const POST = { on: false, comp: null, bloom: null, env: null, envs: [], n: 0, indoor: null };
renderer.info.autoReset = false;
// contact shadows: corners, gaps and the ground under things get less of the sky. Half resolution, normals from depth,
// no second pass over the scene. The same pass grades the picture.
class ShadePass extends Pass {
  constructor() {
    super();
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.U = { tD: { value: null }, uP: { value: new THREE.Vector4() }, uS: { value: new THREE.Vector2() }, uK: { value: 1 } };
    this.V = { tC: { value: null }, tA: { value: this.rt.texture }, tD: this.U.tD, uP: this.U.uP, uS: this.U.uS, uSat: { value: 0.98 }, uCon: { value: 1.07 } };
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', lz = 'uniform highp sampler2D tD; uniform vec4 uP; float lz(vec2 u){ return uP.x * uP.y / (uP.y - (uP.y - uP.x) * texture2D(tD, u).x); }\n';
    this.qa = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.U, depthTest: false, depthWrite: false, vertexShader: vs, fragmentShader: `varying vec2 vUv; uniform vec2 uS; uniform float uK; ${lz}
      vec3 P(vec2 u){ float z = lz(u); return vec3((u * 2.0 - 1.0) * uP.zw * z, -z); }
      void main(){
        vec3 p = P(vUv); float z = -p.z; if (z > 110.0) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; }
        vec2 dx = vec2(uS.x, 0.0), dy = vec2(0.0, uS.y);
        vec3 l = p - P(vUv - dx), r = P(vUv + dx) - p, d = p - P(vUv - dy), t = P(vUv + dy) - p;
        vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(t.z) ? d : t));
        float R = min(1.1, z * 0.3), sr = R / (z * uP.w) * 0.5, asp = uP.w / uP.z, a0 = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) * 6.2832, o = 0.0;
        sr = min(sr, 0.22);
        for (int i = 0; i < 12; i++) { float f = (float(i) + 0.5) / 12.0, a = a0 + float(i) * 2.39996; vec3 v = P(vUv + vec2(cos(a) * asp, sin(a)) * sr * f) - p; float q = length(v) + 1e-4;
          o += max(0.0, dot(n, v) / q - 0.07 - z * 0.0012) * smoothstep(R * 1.6, R * 0.2, q); }
        gl_FragColor = vec4(mix(clamp(1.0 - o / 12.0 * 2.6 * uK, 0.0, 1.0), 1.0, smoothstep(60.0, 110.0, z)), z, 0.0, 1.0);
      }` }));
    this.qc = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.V, depthTest: false, depthWrite: false, vertexShader: vs, fragmentShader: `varying vec2 vUv; uniform sampler2D tC, tA; uniform vec2 uS; uniform float uSat, uCon; ${lz}
      void main(){
        vec4 c = texture2D(tC, vUv); float z = lz(vUv), s = 0.0, w = 0.0;
        for (int i = -2; i < 2; i++) for (int j = -2; j < 2; j++) { vec2 a = texture2D(tA, vUv + (vec2(float(i), float(j)) + 0.5) * uS).xy; float k = exp(-abs(a.y - z) / (0.04 * z + 0.02)) + 1e-4; s += a.x * k; w += k; }
        float ao = s / w, L = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
        // lamps and lit windows are not shaded by their corners; the shade keeps a little of the colour around it
        ao = mix(ao, 1.0, smoothstep(0.9, 2.5, L)); vec3 k3 = mix(vec3(ao), pow(vec3(ao), vec3(1.0, 0.96, 0.88)), 0.7);
        c.rgb *= k3; L *= ao; c.rgb = max(vec3(0.0), mix(vec3(L), c.rgb, uSat)); c.rgb *= pow(max(L, 1e-4) / 0.18, uCon - 1.0);
        gl_FragColor = c;
      }` }));
  }
  setSize(w, h) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.rt.setSize(a, b); this.U.uS.value.set(1 / a, 1 / b); }
  render(r, wb, rb) {
    const t = Math.tan(camera.fov * Math.PI / 360) / camera.zoom; this.U.tD.value = rb.depthTexture; this.U.uP.value.set(camera.near, camera.far, t * camera.aspect, t);
    r.setRenderTarget(this.rt); this.qa.render(r); this.V.tC.value = rb.texture; r.setRenderTarget(this.renderToScreen ? null : wb); this.qc.render(r);
  }
}
function postInit() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  POST.comp = new EffectComposer(renderer, rt);
  POST.comp.addPass(new RenderPass(scene, camera));
  POST.comp.addPass(POST.ao = new ShadePass());
  // half resolution is enough for a glow and four times cheaper
  POST.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.5, 1.1);
  const set = POST.bloom.setSize.bind(POST.bloom); POST.bloom.setSize = (w, h) => set(w / 2, h / 2);
  POST.comp.addPass(POST.bloom);
  POST.comp.addPass(new OutputPass());
}
function postSize() { if (POST.comp) { POST.comp.setPixelRatio(renderer.getPixelRatio()); POST.comp.setSize(innerWidth, innerHeight); } }
function draw() {
  renderer.info.reset();
  if (POST.on) POST.comp.render(); else renderer.render(scene, camera);
}
// what the shiny things reflect: a night sky, a warm band of the city, a few lamps
function envBuild(day) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; void main(){ float y = vP.y; vec3 c = mix(vec3(0.42, 0.26, 0.2), vec3(0.05, 0.08, 0.2), smoothstep(0.0, 0.5, y)); ${day ? 'c = mix(vec3(0.62, 0.72, 0.85), vec3(0.16, 0.36, 0.8), smoothstep(0.0, 0.6, y));' : ''} if (y < 0.0) c = ${day ? 'vec3(0.5, 0.52, 0.56);' : ''} ${day ? 'if (y < -9.0) c =' : ''} mix(vec3(0.3, 0.27, 0.3), vec3(0.16, 0.18, 0.26), smoothstep(0.0, -0.5, y)); gl_FragColor = vec4(c, 1.0); }` })));
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 8.5, 3.6) }), moon = new THREE.MeshBasicMaterial({ color: day ? new THREE.Color(30, 27, 20) : new THREE.Color(5, 6, 9) });
  if (!day) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), lamp); m.position.set(Math.cos(a) * 24, 7 + (i % 3) * 3, Math.sin(a) * 24); s.add(m); }
  const mm = new THREE.Mesh(new THREE.SphereGeometry(3, 10, 8), moon); mm.position.set(-22, 24, -29); s.add(mm);
  const tx = pm.fromScene(s, 0.02).texture; pm.dispose(); return tx;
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
  for (const [l, n] of [[d, sz], [L, Q === 2 ? 1024 : 768]]) if (l.shadow.mapSize.x !== n) { l.shadow.mapSize.set(n, n); if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } }
  LIV.chandLight.shadow.autoUpdate = false;
  postSize(); POST.n = 0; prewarm();
}
// going out of the door switches the set of lights, and with it every shader: build both sets now, not at the door
function prewarm() {
  if (!LP.v.length) return;
  const was = LOC.inSec, rt = renderer.getRenderTarget();
  if (POST.on) renderer.setRenderTarget(POST.comp.renderTarget1);
  for (const f of [!was, was]) { LOC.inSec = f; lightPoolTick(); renderer.compile(scene, camera); }
  renderer.setRenderTarget(rt);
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
const LP = { v: [], pool: [], n: 7, st: null };
function lightPoolInit() {
  for (const g of [APT.group, STAIR.group]) g.traverse(o => { if (o.isPointLight && o !== LIV.chandLight) { o.visible = false; LP.v.push({ l: o, g, p: new THREE.Vector3(), s: 0 }); } });
  for (let i = 0; i < LP.n; i++) { const l = new THREE.PointLight(0xffffff, 0, 5, 2); scene.add(l); LP.pool.push(l); }
}
function lightPoolTick() {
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
  if (POST.bloom) POST.bloom.strength = ind ? 0.13 : isDay() && !underWorld() ? 0.08 : 0.3;
  scene.environmentIntensity = MAD.mode === 'moon' ? 0.15 : inMetro() ? 0.22 : inSea() ? 0.4 : ind ? 0.3 : isDay() ? 0.7 : 0.55;
  lightPoolTick(); shadowTick();
}
