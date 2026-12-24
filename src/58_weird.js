// ===== the far city goes strange: the further from home, the more the world bends, glows and breaks =====
// weirdness W is 0 around home and grows to 1 about three kilometres out. Everything here is seeded by
// block coordinates, so friends in one room meet the same anomalies.
const WEIRD = { w: 0, g: 1, bend: BEND, fovKick: 0, warpT: 0, gravT: 25, said: 0, zoneSaid: {}, sil: null, art: new Set(), nearZone: null, mirror: false, ride: null, kleinT: 0, drift: null, invT: 0, opened: {} };
const mir = () => (WEIRD.mirror ? -1 : 1);
const weirdAt = (x, z) => clamp((Math.hypot(x, z) - 320) / 2600, 0, 1);
const ART_KINDS = [
  { k: 'yozh', c: 0x9fe8ff }, { k: 'kisel', c: 0x7dff9a }, { k: 'iskra', c: 0xffe066 }, { k: 'pruzhina', c: 0xff8a3d },
  { k: 'luna', c: 0xd8d8ff }, { k: 'glaz', c: 0xff5ad8 }, { k: 'pyl', c: 0xc49bff }
];
const ZONE_COL = { lift: 0x7fd8ff, whirl: 0x9dff7a, shock: 0xffe14a, warp: 0xb060ff };
const ART_KEY = 'brezh.art.v1';
try { for (const id of JSON.parse(localStorage.getItem(ART_KEY)) || []) WEIRD.art.add(id); } catch (e) { /* no saved artifacts */ }
function strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

// ---------- bend: far geometry curves upward, the city folds into a bowl ----------
// one tiling texture carries the slopes (rg) and the height (b) of a lumpy surface; at several scales it is drifted snow,
// stretched down a wall it is streaks of rain
let _relief = null;
function reliefTex() {
  if (_relief) return _relief;
  const N = 512, H = new Float32Array(N * N);
  let s = 90210; const rn = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (const [c, a] of [[5, 0.5], [11, 0.3], [23, 0.17], [53, 0.09], [127, 0.05]]) {
    const G = Float32Array.from({ length: c * c }, rn), k = c / N, sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) { const v = y * k, j = v | 0, fy = sm(v - j), j0 = j * c, j1 = (j + 1) % c * c; for (let x = 0; x < N; x++) { const u = x * k, i = u | 0, fx = sm(u - i), i1 = (i + 1) % c, p = G[j0 + i], q = G[j1 + i]; H[y * N + x] += a * ((p + (G[j0 + i1] - p) * fx) * (1 - fy) + (q + (G[j1 + i1] - q) * fx) * fy); } }
  }
  const D = new Uint8Array(N * N * 4), b = v => Math.max(0, Math.min(255, v));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, o = i * 4; D[o] = b(128 + (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * 1500); D[o + 1] = b(128 + (H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]) * 1500); D[o + 2] = b((H[i] - 0.2) / 0.7 * 255); D[o + 3] = 255; }
  const T = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = maxAniso; T.needsUpdate = true;
  return (_relief = T);
}
const rel = (uv) => TSL.texture(reliefTex(), uv).xyz;
const gXZ = () => TSL.positionWorld.xz;
function relSnow(m) {
  const { Fn, vec2, vec3, vec4, float, mix, dot, smoothstep, fract, floor, max, pow, sin, step, output, positionWorld, cameraPosition, materialNormal, materialColor } = TSL, w = gXZ();
  const r1 = rel(w.mul(0.62)).toVar(), r2 = rel(w.yx.mul(vec2(0.113, -0.113)).add(0.37)).toVar(), r3 = rel(w.mul(0.023).add(0.71)).toVar(), up = smoothstep(0.35, 0.85, dot(materialNormal, viewUp())).toVar();
  const ph = photoMix('snow', w, 2.6, r2.z).toVar();
  const sl = r1.xy.sub(0.502).mul(0.16).sub(ph.xy.sub(0.5).mul(1.7)).add(vec2(r2.y.sub(0.502).negate(), r2.x.sub(0.502)).mul(0.62)).add(r3.xy.sub(0.502).mul(0.5));
  m.normalNode = materialNormal.sub(toView(vec3(sl.x, 0, sl.y)).mul(up)).normalize();
  m.colorNode = materialColor.mul(vec4(mix(vec3(1), mix(vec3(0.70, 0.78, 0.92), vec3(1.08, 1.07, 1.05), smoothstep(0.25, 0.7, r1.z.mul(0.3).add(r2.z.mul(0.45)).add(r3.z.mul(0.25)))).mul(ph.z.mul(1.1).add(0.45)), up), 1));
  // single crystals flash near the eye
  const gh = Fn(([p0]) => { const p = fract(p0.mul(0.3183).add(vec3(0.1, 0.17, 0.13))).mul(17).toVar(); return fract(p.x.mul(p.y).mul(p.z).mul(p.x.add(p.y).add(p.z))); });
  m.outputNode = Fn(() => {
    const toC = cameraPosition.sub(positionWorld).toVar(), gd = toC.length().toVar(), g0 = gh(floor(positionWorld.mul(28))).toVar(), tw = pow(max(0, sin(g0.mul(60).add(dot(toC.div(gd), vec3(23, 31, 19))))), 12);
    return vec4(output.rgb.add(step(0.975, g0).mul(tw).mul(output.rgb.mul(SPARK).add(0.02)).mul(9).mul(smoothstep(5, 16, gd).oneMinus())), output.a);
  })();
}
function relWall(m) {
  const { vec2, vec3, vec4, mix, smoothstep, abs, select, step, cameraWorldMatrix, positionWorld, materialNormal, materialColor, materialRoughness } = TSL;
  const wn = abs(cameraWorldMatrix.mul(vec4(materialNormal, 0)).xyz).toVar(), side = wn.x.greaterThan(wn.z), wp = select(side, positionWorld.zy, positionWorld.xy).toVar(), k = step(0.5, materialRoughness);   // glass stays smooth
  const r1 = rel(wp.mul(0.9)).toVar(), dr = rel(wp.mul(vec2(0.31, 0.024)).add(0.2)).z, bl = rel(wp.mul(0.055).add(0.6)).z, tx = select(side, vec3(0, 0, 1), vec3(1, 0, 0));
  const ph = photo('wall', wp.div(4.2)).toVar();
  m.normalNode = materialNormal.sub(toView(tx).mul(r1.x.sub(0.502)).add(viewUp().mul(r1.y.sub(0.502))).mul(0.16).mul(k)).add(toView(tx).mul(ph.x.sub(0.5)).add(viewUp().mul(ph.y.sub(0.5))).mul(2.4).mul(k)).normalize();
  m.colorNode = materialColor.mul(vec4(mix(vec3(1), mix(vec3(0.68, 0.66, 0.64), vec3(1.06), smoothstep(0.22, 0.6, dr)).mul(r1.z.mul(0.2).add(0.88)).mul(mix(vec3(0.86, 0.88, 0.92), vec3(1.05, 1.03, 1.0), bl)).mul(ph.z.mul(2.4).sub(0.2)), k), 1));
}
// grit and packed snow of a winter road; the ice patches (smooth in the roughness map) stay mirrors
function relRoad(m) {
  const { vec3, vec4, mix, smoothstep, materialNormal, materialColor, materialRoughness } = TSL, w = gXZ(), k = smoothstep(0.25, 0.6, materialRoughness).toVar();
  const ph = photoMix('road', w, 3.1, rel(w.mul(0.07)).z).toVar();
  m.normalNode = materialNormal.add(toView(vec3(ph.x.sub(0.5), 0, ph.y.sub(0.5))).mul(1.3).mul(k)).normalize();
  m.colorNode = materialColor.mul(vec4(vec3(mix(1, ph.z.mul(1.7).add(0.15), k.mul(0.8).add(0.2))), 1));
}
function relFrost(m) {
  const { vec3, mix, dot, smoothstep, materialNormal, materialRoughness, materialMetalness } = TSL;
  const r1 = rel(gXZ().mul(0.9)).toVar(), fr = smoothstep(0.62, 0.95, dot(materialNormal, viewUp()).add(r1.z.sub(0.5).mul(0.5))).toVar();
  // over the paint: the colour of an instance comes after colorNode
  m.setupDiffuseColor = function (b) { Object.getPrototypeOf(this).setupDiffuseColor.call(this, b); TSL.diffuseColor.rgb.assign(mix(TSL.diffuseColor.rgb, vec3(0.80, 0.85, 0.94), fr.mul(0.92))); };
  m.roughnessNode = mix(materialRoughness, 0.95, fr); m.metalnessNode = materialMetalness.mul(fr.oneMinus());
  m.normalNode = materialNormal.sub(toView(vec3(r1.x.sub(0.502), 0, r1.y.sub(0.502))).mul(0.4).mul(fr)).normalize();
}
const _bent = new WeakSet();
function bendMat(m) {
  if (!m || _bent.has(m) || m.isSpriteMaterial) return;
  if (!(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshBasicNodeMaterial)) return;
  _bent.add(m); const U = m.userData;
  m.setupPositionView = bentView;
  // flat rings on the ground: past 30 m the bent ground is made of large pieces and cuts them into shards, so they fade before
  if (U.near) m.opacityNode = TSL.materialOpacity.mul(TSL.smoothstep(20, 28, TSL.positionView.xz.length()).oneMinus());
  if (U.beam) m.opacityNode = TSL.materialOpacity.mul(TSL.pow(TSL.abs(TSL.dot(TSL.normalView, TSL.positionViewDirection)).min(1), 4));
  else if (U.sparkle) relSnow(m); else if (U.wall) relWall(m); else if (U.road) relRoad(m); else if (U.frost) relFrost(m);
  m.needsUpdate = true;
}
function bendTree(root) { root.traverse(o => { if (o.material) for (const m of [].concat(o.material)) bendMat(m); }); }

// ---------- per block: anomaly zones, artifacts ----------
function weirdBlock(B, G) {
  bendTree(G);
  const cx = (B.bx + 0.5) * BLOCK, cz = (B.bz + 0.5) * BLOCK, w = weirdAt(cx, cz);
  B.zones = []; B.marks = [];
  if (w < 0.06 || B.castle || B.square || isGiant(B.bx, B.bz) || B.park) return;
  withSeed(hash2(B.bx * 13 + 5, B.bz * 29 + 7), () => {
    const n = Math.min(3, Math.floor(w * 3.2 + rnd()));
    const plan = blockPlan(B.bx, B.bz);
    // glued squares only around every third block, so they never overlap
    const lm = hash2(B.bx * 7 + 3, B.bz * 11 + 1) % 4, host = ((B.bx % 3) + 3) % 3 === 1 && ((B.bz % 3) + 3) % 3 === 1;
    if (host && w > 0.28 && (lm < 2 || w <= 0.42)) B.marks.push(mobiusAt(B, G, plan.yc[0], plan.yc[1], rnd() * Math.PI));
    else if (host && w > 0.42) B.marks.push(kleinAt(B, G, plan.yc[0], plan.yc[1], rnd() * 6.28));
    else if (!host && w > 0.32 && lm === 2) B.marks.push(moonBeamAt(B, G, plan.yc[0], plan.yc[1]));
    const spots = [];
    if (roadW(B.bx, B.bz)) spots.push(() => [0, rr(18, 82)]);
    if (roadS(B.bx, B.bz)) spots.push(() => [rr(18, 82), 0]);
    spots.push(() => [plan.yc[0] + rr(-6, 6), plan.yc[1] + rr(-6, 6)]);
    for (let i = 0; i < n; i++) {
      const [x, z] = pick(spots)();
      if (B.zones.concat(B.marks).some(Z => Math.hypot(Z.x - x - B.bx * BLOCK, Z.z - z - B.bz * BLOCK) < (Z.big || 22))) continue;
      const types = w > 0.25 ? ['lift', 'whirl', 'shock', 'warp'] : ['lift', 'whirl', 'shock'];
      const type = pick(types), R = rr(5.5, 8.5);
      const Z = { B, type, x: x + B.bx * BLOCK, z: z + B.bz * BLOCK, R, id: B.key + ':z' + i, ph: rnd() * 6.28, zap: 0 };
      zoneVisual(Z, G, x, z);
      const kind = ART_KINDS[hash2(B.bx * 5 + i, B.bz * 3) % ART_KINDS.length];
      const aid = B.key + ':a' + i;
      if (!WEIRD.art.has(aid)) {
        const a = rnd() * 6.28, r = type === 'warp' ? R * 0.65 : R * 0.35;
        Z.art = artVisual(aid, kind, G, x + Math.cos(a) * r, type === 'lift' ? 2.6 : 1.1, z + Math.sin(a) * r);
      }
      B.zones.push(Z);
    }
  });
}
function zoneVisual(Z, G, x, z) {
  const col = ZONE_COL[Z.type];
  const bub = new THREE.Mesh(new THREE.SphereGeometry(Z.R, 24, 14), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false }));
  bub.position.set(x, Z.type === 'lift' ? Z.R * 0.6 : Z.R * 0.35, z); G.add(dyn(bub));
  const ring = new THREE.Mesh(new THREE.RingGeometry(Z.R * 0.92, Z.R, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.material.userData.near = true; ring.position.set(x, 0.06, z); G.add(dyn(ring));
  let core = null;
  if (Z.type === 'warp') {
    core = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 14), new THREE.MeshBasicMaterial({ color: 0x050008 }));
    core.position.set(x, 1.4, z); G.add(dyn(core));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(5, 5, 1); core.add(halo);
  }
  let bolt = null;
  if (Z.type === 'shock') {
    bolt = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(16 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xfff6c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    bolt.frustumCulled = false; bolt.visible = false; G.add(dyn(bolt));
  }
  Object.assign(Z, { bub, ring, core, bolt });
  for (const m of [bub, ring, core, bolt]) if (m) bendTree(m);
  Z.B.anims.push((dt, tt) => {
    const k = 1 + Math.sin(tt * 1.7 + Z.ph) * 0.04;
    bub.scale.set(k, 1 / k, k);
    bub.material.opacity = 0.06 + Math.sin(tt * 3.1 + Z.ph) * 0.025;
    ring.material.opacity = 0.25 + Math.sin(tt * 2 + Z.ph) * 0.12;
    if (core) { const s = 1 + Math.sin(tt * 5) * 0.08; core.scale.setScalar(s); }
  });
}
function artVisual(id, kind, G, x, y, z) {
  const g = group(x, y, z, 0, G); dyn(g);
  const mat = std({ color: kind.c, emissive: kind.c, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.2 });
  let geo;
  if (kind.k === 'pruzhina') geo = new THREE.TorusKnotGeometry(0.13, 0.04, 48, 6);
  else if (kind.k === 'yozh') geo = new THREE.OctahedronGeometry(0.2, 0);
  else if (kind.k === 'kisel' || kind.k === 'luna') geo = new THREE.SphereGeometry(0.17, 14, 10);
  else geo = new THREE.IcosahedronGeometry(0.18, 0);
  const m = mesh(geo, mat, 0, 0, 0, g, { cast: false });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: kind.c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(1.4, 1.4, 1); g.add(glow);
  bendTree(g);
  const A = { id, kind, g, m, y, x: x + G.position.x, z: z + G.position.z, taken: false };
  const B = BUILD || null;
  (B ? B.anims : yardAnims).push((dt, tt) => { if (A.taken) return; m.rotation.y += dt * 1.6; m.rotation.x += dt * 0.7; g.position.y = A.y + Math.sin(tt * 2 + x) * 0.15; });
  return A;
}
function takeArt(A) {
  A.taken = true; A.g.visible = false;
  WEIRD.art.add(A.id);
  try { localStorage.setItem(ART_KEY, JSON.stringify([...WEIRD.art])); } catch (e) { /* storage full or private */ }
  burst(A.x, A.g.position.y, A.z, 40, 'spark', 1.2);
  tone(880, 0.25, 0.1, 'triangle'); tone(1320, 0.35, 0.08, 'triangle', 0.12); tone(1760, 0.4, 0.06, 'sine', 0.24);
  toast(t('weird.art_got', { name: t(`art.${A.kind.k}`), n: WEIRD.art.size }), 3.5);
}

// ---------- landmarks: a Moebius strip road and a Klein bottle ----------
function paramGeo(nu, nv, f) {
  const pos = [], uv = [], idx = [], p = new THREE.Vector3();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { f(i / nu, j / nv, p); pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
let _mobTex = null;
function mobiusTex() {
  if (_mobTex) return _mobTex;
  _mobTex = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#2b2d33'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = '#d8d2c0'; g.fillRect(0, 3, w, 3); g.fillRect(0, h - 6, w, 3);
    g.fillStyle = '#f2c94c'; for (let x = 8; x < w; x += 64) g.fillRect(x, h / 2 - 2, 36, 4);
  });
  _mobTex.wrapS = THREE.RepeatWrapping; _mobTex.repeat.set(14, 1);
  return _mobTex;
}
// the strip stands like an arch; at its lowest point the twist lies flat, a road you walk across
function mobiusAt(B, G, x, z, ry) {
  const R = 8, hw = 2.6;
  const pt = (u, v, o) => { const r = R + v * hw * Math.cos(u / 2); return o.set(r * Math.cos(u), r * Math.sin(u), v * hw * Math.sin(u / 2)); };
  const geo = paramGeo(120, 4, (a, b, o) => pt(a * Math.PI * 2, b * 2 - 1, o));
  const g = group(x, R + 0.12, z, ry, G); dyn(g);
  const inner = group(0, 0, 0, 0, g); inner.rotation.z = Math.PI / 2;
  const m = mesh(geo, std({ map: mobiusTex(), roughness: 0.8, side: THREE.DoubleSide, emissive: 0x302048, emissiveIntensity: 0.6 }), 0, 0, 0, inner, { cast: false });
  const edge = [];
  for (let i = 0; i <= 240; i++) { const o = pt(i / 240 * Math.PI * 4, 1.02, new THREE.Vector3()); edge.push(o); }
  inner.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(edge), new THREE.LineBasicMaterial({ color: 0xff6ad5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  // a toy car drives along the middle line and comes back on the other side
  const ant = group(0, 0, 0, 0, inner);
  box(1.0, 0.45, 1.9, std({ color: 0xe8c23a, roughness: 0.5 }), 0, 0.32, 0, ant);
  box(0.9, 0.35, 1.0, std({ color: 0x9ad0ff, emissive: 0x2a4a70, roughness: 0.2 }), 0, 0.7, -0.1, ant);
  bendTree(g);
  const K = { B, type: 'mobius', g, R, x: x + B.bx * BLOCK, z: z + B.bz * BLOCK, y: R + 0.12, ry, big: 26, h: GLUE_H, ph: rnd() * 10 };
  seams(K, G, x, z);
  const T = new THREE.Vector3(), Pv = new THREE.Vector3(), N = new THREE.Vector3(), Mx = new THREE.Matrix4(), c = new THREE.Vector3();
  B.anims.push((dt, tt) => {
    const u = ((tt + K.ph) * 0.18) % (Math.PI * 4);
    T.set(-Math.sin(u), Math.cos(u), 0);
    Pv.set(Math.cos(u / 2) * Math.cos(u), Math.cos(u / 2) * Math.sin(u), Math.sin(u / 2)).normalize();
    N.crossVectors(T, Pv).normalize();
    Mx.makeBasis(Pv, N, T); ant.quaternion.setFromRotationMatrix(Mx);
    pt(u, 0, c); ant.position.copy(c).addScaledVector(N, 0.05);
    m.material.emissiveIntensity = 0.5 + Math.sin(tt * 1.3) * 0.2;
  });
  return K;
}
// classic bottle immersion; the long axis stands up, the neck dives back through the body
const KLEIN_S = 1.8;
function kleinPt(u, v, o) {
  let x, z;
  const r = 2 * (1 - Math.cos(u) / 2);
  if (u < Math.PI) { x = 3 * Math.cos(u) * (1 + Math.sin(u)) + r * Math.cos(u) * Math.cos(v); z = -8 * Math.sin(u) - r * Math.sin(u) * Math.cos(v); }
  else { x = 3 * Math.cos(u) * (1 + Math.sin(u)) + r * Math.cos(v + Math.PI); z = -8 * Math.sin(u); }
  return o.set(x * KLEIN_S, (z + 10) * KLEIN_S, -r * Math.sin(v) * KLEIN_S);
}
const kleinCore = (u, o) => o.set(3 * Math.cos(u) * (1 + Math.sin(u)) * KLEIN_S, (-8 * Math.sin(u) + 10) * KLEIN_S, 0);
function kleinAt(B, G, x, z, ry) {
  const geo = paramGeo(96, 28, (a, b, o) => kleinPt(a * Math.PI * 2, b * Math.PI * 2, o));
  const g = group(x, 0, z, ry, G); dyn(g);
  const glass = mesh(geo, std({ color: 0x8fd8ff, emissive: 0x1d4a80, emissiveIntensity: 0.8, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.33, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, g, { cast: false });
  glass.renderOrder = 3;
  const wire = new THREE.Mesh(paramGeo(48, 12, (a, b, o) => kleinPt(a * Math.PI * 2, b * Math.PI * 2, o)), new THREE.MeshBasicMaterial({ color: 0x9ff0ff, wireframe: true, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(wire);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  const base = kleinCore(Math.PI / 2, new THREE.Vector3());
  ring.position.set(base.x, 0.07, 0); g.add(ring);
  bendTree(g);
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const K = { B, type: 'klein', g, x: x + B.bx * BLOCK, z: z + B.bz * BLOCK, ry, big: 30, h: GLUE_H, px: x + B.bx * BLOCK + base.x * cs, pz: z + B.bz * BLOCK - base.x * sn, ph: rnd() * 6 };
  seams(K, G, x, z);
  B.anims.push((dt, tt) => {
    ring.scale.setScalar(1 + (tt * 0.8 % 1) * 0.25); ring.material.opacity = 0.35 + 0.3 * Math.sin(tt * 3);
    glass.material.emissiveIntensity = 0.7 + 0.25 * Math.sin(tt * 0.9 + K.ph);
    wire.rotation.y = Math.sin(tt * 0.4) * 0.03;
  });
  return K;
}
const _kp = new THREE.Vector3(), _kq = new THREE.Vector3();
function kleinWorld(K, u, o) {
  kleinCore(u, o);
  const cs = Math.cos(K.ry), sn = Math.sin(K.ry), lx = o.x, lz = o.z;
  return o.set(K.x + lx * cs + lz * sn, o.y, K.z - lx * sn + lz * cs);
}
function markTick(K, dt, tt) {
  if (K.h) glueTick(K);
  if (K.type === 'mobius') {
    if (Math.random() < dt * 8) { const a = Math.random() * 6.28; emit(PART.add, K.x + Math.cos(a) * 3, 0.2, K.z + Math.sin(a) * 3, 0, 0.8, 0, 1.6, 0.06, 1, 0.42, 0.84, 0, 0.1); }
  } else if (K.type === 'moonbeam') beamTick(K, dt);
  else if (K.type === 'klein') {
    if (Math.random() < dt * 14) { const u = Math.random() * Math.PI * 2; kleinWorld(K, u, _kq); emit(PART.add, _kq.x, _kq.y, _kq.z, R_(0.4), R_(0.4), R_(0.4), 1.4, 0.09, 0.62, 0.94, 1, 0, 0); }
    if (!WEIRD.ride && !DRIVE.car && !LOC.inSec && tt > WEIRD.kleinT && PL.y < 1.2 && Math.hypot(PL.x - K.px, PL.z - K.pz) < 2.1) {
      WEIRD.ride = { K, t: 0, dur: 5 };
      toast(t('weird.klein'), 3); tone(220, 2.5, 0.08, 'sine'); tone(330, 2.5, 0.06, 'triangle', 0.4); noiseBurst(1.2, 600, 1, 0.3, 'bandpass', 2000);
    }
  }
}
// ---------- glued space: around the arch the city is a Moebius strip, around the bottle a Klein bottle ----------
// a square of side 2h: leaving through the east or west edge brings you back through the opposite edge,
// reflected across the middle line, so you come back mirror-reversed (the world flips left and right);
// in the Klein square the north and south edges are glued too, without a flip
const GLUE_H = 140;
let _seamTex = null;
function seamTex() {
  if (_seamTex) return _seamTex;
  _seamTex = canvasTex(128, 64, (c, w, h) => {
    for (let x = 0; x < w; x++) { const a = 0.25 + 0.25 * Math.sin(x * 0.4) + 0.2 * Math.sin(x * 0.13 + 1); c.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`; c.fillRect(x, 0, 1, h); }
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  _seamTex.wrapS = THREE.RepeatWrapping; _seamTex.repeat.set(10, 1);
  return _seamTex;
}
function seams(K, G, x, z) {
  const h = K.h, list = [];
  const curtain = (col, along) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * h, 26, 36, 1).translate(0, 13, 0), new THREE.MeshBasicMaterial({ map: seamTex().clone(), color: col, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.material.map.needsUpdate = true; list.push(m); G.add(dyn(m)); return m;
  };
  for (const s of [-1, 1]) { const m = curtain(0xff6ad5); m.position.set(x + s * h, 0, z); m.rotation.y = Math.PI / 2; }
  if (K.type === 'klein') for (const s of [-1, 1]) { const m = curtain(0x6ad8ff); m.position.set(x, 0, z + s * h); }
  for (const m of list) bendTree(m);
  K.B.anims.push((dt, tt) => { const open = glueOpen(K); for (let i = 0; i < list.length; i++) { list[i].visible = !open; list[i].material.map.offset.x = tt * (i % 2 ? 0.05 : -0.05); list[i].material.opacity = 0.35 + 0.15 * Math.sin(tt * 1.5 + i); } });
}
const _ge = new THREE.Euler(0, 0, 0, 'YXZ');
// once a square has carried you across, it comes unglued for three minutes: the walls go out and you can walk away
function glueOpen(K) { return TT - (WEIRD.opened[K.B.key + K.type] ?? -1e9) < 180; }
function glueTick(K) {
  const C = DRIVE.car, p = C ? C.b.position : _kp.set(PL.x, PL.y, PL.z);
  const lx = p.x - K.x, lz = p.z - K.z, h = K.h;
  const inside = Math.abs(lx) <= h && Math.abs(lz) <= h;
  const open = glueOpen(K);
  if (inside && !K.inside && !open && (!WEIRD.zoneSaid[K.B.key + K.type] || TT - WEIRD.zoneSaid[K.B.key + K.type] > 60)) { WEIRD.zoneSaid[K.B.key + K.type] = TT; toast(t(`weird.glue_${K.type}`), 5); }
  if (K.inside && !inside && open) { if (WEIRD.mirror) setMirror(false); }
  else if (K.inside && !inside) {
    let nx = p.x, nz = p.z, flip = false;
    if (Math.abs(lx) > h && Math.abs(lz) <= h) { nx = p.x - Math.sign(lx) * 2 * h; nz = K.z - lz; flip = true; }
    else if (K.type === 'klein' && Math.abs(lz) > h && Math.abs(lx) <= h) nz = p.z - Math.sign(lz) * 2 * h;
    if (nx !== p.x || nz !== p.z) { glueMove(nx, nz, flip); K.inside = true; WEIRD.opened[K.B.key + K.type] = TT; toast(t('weird.glue_open'), 4); return; }
  }
  K.inside = inside;
}
function glueMove(nx, nz, flip) {
  const C = DRIVE.car;
  if (C) {
    const b = C.b; b.position.x = nx; b.position.z = nz; b.aabbNeedsUpdate = true;
    if (flip) { b.velocity.z = -b.velocity.z; _ge.setFromQuaternion(_gq.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)); b.quaternion.setFromEuler(_ge.x, Math.PI - _ge.y, _ge.z, 'YXZ'); }
    PL.x = nx; PL.z = nz;
  } else {
    PL.x = nx; PL.z = nz;
    if (flip) PL.yaw = Math.PI - PL.yaw;
  }
  updateBlocks(nx, nz, true); syncDynamic();
  if (flip) setMirror(!WEIRD.mirror);
  else { tone(520, 0.3, 0.06, 'triangle'); const el = $('warp'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
}
const _gq = new THREE.Quaternion();

function setMirror(on) {
  WEIRD.mirror = on;
  renderer.domElement.classList.toggle('mirror', on);
  const el = $('warp'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  tone(on ? 660 : 440, 0.5, 0.1, 'triangle'); tone(on ? 440 : 660, 0.6, 0.08, 'triangle', 0.15);
  toast(t(on ? 'weird.mobius' : 'weird.mobius_back'), 3);
}
// the ride through the bottle: up from the bulb, along the neck, out through its own wall
function rideTick(dt) {
  const Rd = WEIRD.ride, K = Rd.K;
  Rd.t += dt;
  const k = Math.min(1, Rd.t / Rd.dur), e = k * k * (3 - 2 * k);
  const u = Math.PI / 2 + e * (Math.PI + 0.05);
  kleinWorld(K, u, _kp); kleinWorld(K, u + 0.05, _kq);
  PL.x = _kp.x; PL.z = _kp.z; PL.y = _kp.y - EYE; PL.eye = _kp.y; PL.vy = 0;
  const tx = _kq.x - _kp.x, ty = _kq.y - _kp.y, tz = _kq.z - _kp.z;
  camera.position.copy(_kp);
  camera.rotation.set(Math.atan2(ty, Math.hypot(tx, tz)), Math.atan2(-tx, -tz), Math.sin(Rd.t * 2.2) * 0.5);
  if (Math.random() < dt * 40) emit(PART.add, _kp.x + R_(1.5), _kp.y + R_(1.5), _kp.z + R_(1.5), 0, 0, 0, 0.8, 0.06, 0.62, 0.94, 1, 0, 0);
  if (k >= 1) {
    WEIRD.ride = null; WEIRD.kleinT = TT + 14;
    PL.yaw = Math.atan2(-tx, -tz); PL.pitch = -0.2; PL.vy = 3; PL.ground = false;
    WEIRD.g = 0.18; PHYS.world.gravity.y = -9.82 * 0.18; WEIRD.gravEnd = TT + 9;
    const ox = PL.x - K.x, oz = PL.z - K.z, ol = Math.hypot(ox, oz) || 1;
    WEIRD.drift = { x: ox / ol * 3.2, z: oz / ol * 3.2, t: 6 };
    WEIRD.invT = 10; renderer.domElement.classList.add('inv');
    toast(t('weird.klein_out'), 4); noiseBurst(0.8, 300, 1.4, 0.4, 'lowpass'); tone(880, 0.4, 0.1, 'triangle');
  }
}

// ---------- the silhouette on the horizon: always the same distance away ----------
function initWeird() {
  for (const m of [...W_M.car, W_M.carGlass, M.snow, M.rubber, M.chrome]) bendMat(m);
  for (const k in PT) if (PT[k] && PT[k].im) for (const m of [].concat(PT[k].im.material)) bendMat(m);
  bendMat(W_M.cone); bendMat(W_M.ground); bendMat(W_M.glowPts); bendMat(W_M.porchGlow); bendMat(W_M.pool);
  // the ground follows the camera in 40 m steps: give it vertices so it can bend
  SKY.ground.geometry.dispose();
  SKY.ground.geometry = quadsGeo([[-240, 240, -240, 240]], (u, v) => [u, 0, v], [0, 1, 0]);
  const g = new THREE.Group(); scene.add(g);
  const dark = new THREE.MeshBasicMaterial({ color: 0x07050c, transparent: true, fog: false });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.2, 0.78, 16).translate(0, 0.39, 0), dark); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12).translate(0, 0.86, 0), dark); g.add(head);
  const hatM = new THREE.MeshBasicMaterial({ map: hatRes().map, color: 0x9a8a98, transparent: true, fog: false }); { const h = new THREE.Mesh(hatRes().geo, hatM); h.position.set(0, 0.91, 0); h.scale.setScalar(0.062); g.add(h); }
  const arms = [];
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 0.5, 8).translate(0, -0.25, 0), dark); arm.position.set(s * 0.1, 0.72, 0); arm.rotation.z = s * 0.22; g.add(arm); arms.push(arm); }
  const ringM = new THREE.MeshBasicMaterial({ color: 0xc89bff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.006, 8, 48), ringM); ring.position.y = 0.96; ring.rotation.x = Math.PI / 2 - 0.25; g.add(ring);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffd6a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), eyeM); e.position.set(s * 0.025, 0.87, -0.07); g.add(e); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0x8a50ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glow.position.set(0, 0.55, 0.3); glow.scale.set(1.6, 1.6, 1); g.add(glow);
  g.renderOrder = -5; g.visible = false;
  WEIRD.sil = { g, dark, hatM, ringM, eyeM, glow, ring, arms };
}
const SIL_DIR = new THREE.Vector3(0.62, 0, -0.78).normalize();
function updateSilhouette(w, tt) {
  const S = WEIRD.sil, a = clamp((w - 0.04) / 0.3, 0, 1);
  if (bossPlace(S, w, tt)) return;
  S.g.visible = a > 0.01;
  if (!S.g.visible) return;
  const D = 380 - 110 * w, H = 70 + 300 * w;
  S.g.position.set(PL.x + SIL_DIR.x * D, -H * 0.08, PL.z + SIL_DIR.z * D);
  S.g.scale.setScalar(H);
  S.g.rotation.y = Math.atan2(SIL_DIR.x, SIL_DIR.z);
  S.dark.opacity = S.hatM.opacity = a * 0.92;
  S.glow.material.opacity = a * (0.45 + 0.15 * Math.sin(tt * 0.7));
  S.ringM.opacity = a * (0.5 + 0.3 * Math.sin(tt * 1.3));
  S.ring.rotation.z = tt * 0.15;
  const blink = (tt % 7) < 0.18 ? 0 : 1;
  S.eyeM.opacity = a * blink * (0.6 + 0.4 * Math.sin(tt * 2.3));
}

// ---------- per frame ----------
// fog takes the colour of the sky at the horizon (50_world.js buildSky), so the far city fades into the sky
const _wv = new THREE.Vector3(), _base = new THREE.Color().setRGB(0.25, 0.19, 0.25, THREE.SRGBColorSpace), _odd = new THREE.Color().setRGB(0.34, 0.09, 0.36, THREE.SRGBColorSpace);
function weirdUpdate(dt) {
  const w = WEIRD.w = underWorld() ? 0 : weirdAt(PL.x, PL.z), tt = TT;
  if (WEIRD.ride) rideTick(dt);
  if (WEIRD.drift) { const D = WEIRD.drift; D.t -= dt; const nx = PL.x + D.x * dt, nz = PL.z + D.z * dt; if (!DRIVE.car && !blockedAt(nx, nz, PL.y, PL.x, PL.z)) { PL.x = nx; PL.z = nz; } if (D.t <= 0 || PL.ground) WEIRD.drift = null; }
  if (WEIRD.invT > 0) { WEIRD.invT -= dt; if (WEIRD.invT <= 0) renderer.domElement.classList.remove('inv'); }
  // the arena of a fight is nearly flat so the giant stands on the ground
  WEIRD.bend.value = 0.0026 * w * w * (BOSS.on || BOSS.dying ? 0.25 : 1);
  scene.fog.color.lerpColors(_base, _odd, w);
  scene.fog.density = LOD.fog * (1 + 0.5 * w);
  SKY.dome.material.uniforms.uW.value = w; SKY.dome.material.uniforms.uT.value = tt;
  // snow slows down, stops and then falls upward
  const up = clamp((w - 0.55) / 0.25, 0, 1);
  SKY.snowU.uFall.value += dt * (1 - 2 * up);
  updateSilhouette(w, tt);
  // first words when the city starts to change
  const lv = w > 0.85 ? 4 : w > 0.6 ? 3 : w > 0.35 ? 2 : w > 0.1 ? 1 : 0;
  if (lv > WEIRD.said) { WEIRD.said = lv; toast(t(`weird.level${lv}`), 4); }
  else if (lv < WEIRD.said - 1) WEIRD.said = lv;
  // gravity hiccups far out
  WEIRD.gravT -= dt;
  if (w > 0.5 && WEIRD.gravT <= 0) { WEIRD.gravT = 25 + Math.random() * 30; WEIRD.g = 0.25; PHYS.world.gravity.y = -9.82 * 0.25; toast(t('weird.gravity'), 3); WEIRD.gravEnd = tt + 5; }
  if (WEIRD.gravEnd && tt > WEIRD.gravEnd) { WEIRD.gravEnd = 0; WEIRD.g = 1; PHYS.world.gravity.y = -9.82; }
  // warp effect fades
  WEIRD.warpT = Math.max(0, WEIRD.warpT - dt);
  if (WEIRD.fovKick > 0.05) { WEIRD.fovKick *= Math.exp(-dt * 2.2); if (!DRIVE.car) { camera.fov = 70 + WEIRD.fovKick; camera.updateProjectionMatrix(); } }
  // floating junk in strange blocks
  let nHov = 0;
  if (w > 0.3) for (const P of PHYS.props.values()) {
    if (P.spec.thrown || P.netCtl || nHov >= 24) continue;
    if (Math.abs(P.b.position.x - PL.x) > 45 || Math.abs(P.b.position.z - PL.z) > 45) continue;
    if (P.hov === undefined) { const pw = weirdAt(P.spec.x, P.spec.z); P.hov = pw > 0.3 && strHash(P.spec.id) % 100 < pw * 40; }
    if (!P.hov) continue;
    nHov++;
    const b = P.b, ty = P.spec.y + 1.3 + Math.sin(tt * 0.8 + strHash(P.spec.id) % 7) * 0.5;
    b.wakeUp(); b.velocity.y += ((ty - b.position.y) * 2.5 - b.velocity.y * 1.2 + 9.82 * WEIRD.g) * dt;
    b.angularVelocity.y = 0.6;
  }
  // anomaly zones around the player
  let near = null, nd = 1e9;
  for (const B of blocks.values()) {
    if (!B.zones || (!B.zones.length && !(B.marks && B.marks.length))) continue;
    if (Math.abs((B.bx + 0.5) * BLOCK - PL.x) > 260 || Math.abs((B.bz + 0.5) * BLOCK - PL.z) > 260) continue;
    if (B.marks) for (const K of B.marks) if (Math.abs(K.x - PL.x) < (K.h || 50) + 40 && Math.abs(K.z - PL.z) < (K.h || 50) + 40) markTick(K, dt, tt);
    for (const Z of B.zones) {
      const d = Math.hypot(Z.x - PL.x, Z.z - PL.z);
      if (d < nd) { nd = d; near = Z; }
      if (d < 75) zoneTick(Z, dt, tt, d);
    }
  }
  loopSound('anom', !!near && nd < near.R + 18 && !LOC.inSec && !MAD.mode, { osc: 'triangle', f: near && near.type === 'warp' ? 48 : 66, gain: 0.05, vib: 5 });
  madUpdate(dt);
}
function zoneTick(Z, dt, tt, d) {
  const col = Z.col || (Z.col = new THREE.Color(ZONE_COL[Z.type]));
  // particles
  if (Math.random() < dt * 30) {
    const a = Math.random() * 6.28, r = Math.random() * Z.R;
    if (Z.type === 'lift') emit(PART.add, Z.x + Math.cos(a) * r, 0.1, Z.z + Math.sin(a) * r, R_(0.2), 1.2 + Math.random() * 1.5, R_(0.2), 2.2, 0.07, col.r, col.g, col.b, -0.3, 0.2);
    else if (Z.type === 'whirl') { const s = 4; emit(PART.soft, Z.x + Math.cos(a) * r, 0.2 + Math.random(), Z.z + Math.sin(a) * r, -Math.sin(a) * s, 1.5, Math.cos(a) * s, 1.4, 0.07, 0.85, 1, 0.8, 0, 0.6); }
    else if (Z.type === 'warp') { const rr2 = Z.R; emit(PART.add, Z.x + Math.cos(a) * rr2, 0.3 + Math.random() * 2.4, Z.z + Math.sin(a) * rr2, -Math.cos(a) * rr2 / 1.1 - Math.sin(a) * 2, 0.4, -Math.sin(a) * rr2 / 1.1 + Math.cos(a) * 2, 1.0, 0.08, col.r, col.g, col.b, 0, 0); }
    else if (Math.random() < 0.3) burst(Z.x + Math.cos(a) * r, 0.3 + Math.random() * 2, Z.z + Math.sin(a) * r, 6, 'spark', 0.6);
  }
  if (Z.bolt) {
    Z.zap -= dt;
    if (Z.zap <= 0) {
      Z.zap = 0.6 + Math.random() * 2.2;
      const p = Z.bolt.geometry.attributes.position, lx = Z.x - Z.B.bx * BLOCK, lz = Z.z - Z.B.bz * BLOCK;
      let x = lx + R_(Z.R * 0.6), y = 4 + Math.random() * 2, z = lz + R_(Z.R * 0.6);
      for (let i = 0; i < 8; i++) { p.setXYZ(i * 2, x, y, z); x += R_(1.2); y -= 0.55; z += R_(1.2); p.setXYZ(i * 2 + 1, x, y, z); }
      p.needsUpdate = true; Z.bolt.visible = true; Z.boltT = 0.12;
      burst(x + Z.B.bx * BLOCK, Math.max(0.2, y), z + Z.B.bz * BLOCK, 20, 'spark', 1);
      if (d < 40) noiseBurst(0.25, 2400, 0.8, clamp(0.35 - d / 120, 0.02, 0.35), 'highpass', 600);
    }
    if (Z.boltT > 0) { Z.boltT -= dt; if (Z.boltT <= 0) Z.bolt.visible = false; }
  }
  // what the zone does to bodies inside it
  const inR = (x, z, y) => Math.hypot(x - Z.x, z - Z.z) < Z.R && y < Z.R * 1.4;
  const push = (b, k) => {
    const dx = b.position.x - Z.x, dz = b.position.z - Z.z, r = Math.hypot(dx, dz) || 1;
    if (Z.type === 'lift') b.velocity.y += (9.82 * WEIRD.g * 1.25 - b.velocity.y * 0.4) * dt * k;
    else if (Z.type === 'whirl') { b.velocity.x += (-dz / r * 9 - dx / r * 3) * dt * k; b.velocity.z += (dx / r * 9 - dz / r * 3) * dt * k; b.velocity.y += 9.82 * 0.9 * dt * k; b.angularVelocity.y += 3 * dt * k; }
    else if (Z.type === 'shock' && Z.boltT > 0.1) { b.velocity.x += R_(6) * k; b.velocity.y += 4 * k; b.velocity.z += R_(6) * k; }
    else if (Z.type === 'warp') { b.velocity.x -= dx / r * 6 * dt * k; b.velocity.z -= dz / r * 6 * dt * k; }
  };
  for (const P of PHYS.props.values()) {
    if (P.spec.thrown || P.netCtl || P.b.type !== CANNON.Body.DYNAMIC) continue;
    if (!inR(P.b.position.x, P.b.position.z, P.b.position.y)) continue;
    P.b.wakeUp(); push(P.b, 1);
  }
  for (const C of CARS.values()) {
    if (C.remoteBy || !inR(C.b.position.x, C.b.position.z, C.b.position.y)) continue;
    C.b.wakeUp(); push(C.b, C === DRIVE.car ? 0.8 : 1);
  }
  // the player on foot
  if (!DRIVE.car && !LOC.inSec && inR(PL.x, PL.z, PL.y)) {
    if (!WEIRD.zoneSaid[Z.id] || tt - WEIRD.zoneSaid[Z.id] > 20) { WEIRD.zoneSaid[Z.id] = tt; toast(t(`weird.${Z.type}`), 2); }
    if (Z.type === 'lift') { if (PL.ground) { PL.vy = 1.2; PL.ground = false; } PL.vy = Math.min(2.5, PL.vy + 9.8 * WEIRD.g * 1.2 * dt); }
    else if (Z.type === 'whirl') {
      const dx = PL.x - Z.x, dz = PL.z - Z.z, r = Math.hypot(dx, dz) || 1;
      const nx = PL.x - dz / r * 4 * dt, nz = PL.z + dx / r * 4 * dt;
      if (!blockedAt(nx, nz, PL.y, PL.x, PL.z)) { PL.x = nx; PL.z = nz; }
      PL.yaw += 1.2 * dt;
    } else if (Z.type === 'shock' && Z.boltT > 0.08 && PL.ground) { PL.vy = 5; PL.ground = false; PHYS.shake = Math.min(1, PHYS.shake + 0.6); }
  }
  if (DRIVE.car && inR(DRIVE.car.b.position.x, DRIVE.car.b.position.z, DRIVE.car.b.position.y) && (!WEIRD.zoneSaid[Z.id] || tt - WEIRD.zoneSaid[Z.id] > 20)) { WEIRD.zoneSaid[Z.id] = tt; toast(t(`weird.${Z.type}`), 2); }
  // warp: the dark core throws you far away
  if (Z.type === 'warp' && WEIRD.warpT <= 0) {
    const p = DRIVE.car ? DRIVE.car.b.position : _wv.set(PL.x, PL.y, PL.z);
    if (Math.hypot(p.x - Z.x, p.z - Z.z) < (DRIVE.car ? 2.6 : 1.5) && p.y < 3.5) warpFrom(Z);
  }
  // artifacts are picked up by touching them, on foot or by car
  const A = Z.art;
  if (A && !A.taken) {
    const ay = A.g.position.y;
    if (DRIVE.car) { const c = DRIVE.car.b.position; if (Math.hypot(c.x - A.x, c.z - A.z) < 2.4 && Math.abs(c.y - ay) < 2) takeArt(A); }
    else if (Math.hypot(PL.x - A.x, PL.z - A.z) < 1.1 && ay > PL.y - 0.3 && ay < PL.y + 2.1) takeArt(A);
  }
}
function warpFrom(Z) {
  WEIRD.warpT = 4;
  const outward = Math.random() < 0.65, home = Math.atan2(Z.z, Z.x);
  const ang = outward ? home + R_(1.2) : home + Math.PI + R_(1.2);
  const dist = 400 + Math.random() * 800;
  const bx = Math.round((Z.x + Math.cos(ang) * dist) / BLOCK), bz = Math.round((Z.z + Math.sin(ang) * dist) / BLOCK);
  const x = bx * BLOCK, z = bz * BLOCK;
  const moved = Math.round(Math.hypot(x - PL.x, z - PL.z));
  updateBlocks(x, z, true);
  if (DRIVE.car) {
    const b = DRIVE.car.b; b.position.set(x, 1.2, z); b.aabbNeedsUpdate = true;
    DRIVE.fovK = 55; PL.x = x; PL.z = z;
  } else { tp(x, 0, z, PL.yaw, 0); WEIRD.fovKick = 60; }
  syncDynamic();
  const el = $('warp'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  noiseBurst(1.4, 200, 1.2, 0.5, 'bandpass', 4000); tone(110, 1.2, 0.12, 'sawtooth'); tone(55, 1.6, 0.1, 'sine', 0.2);
  PHYS.shake = 1;
  toast(t('weird.warp_far', { d: moved }), 3.5);
}
