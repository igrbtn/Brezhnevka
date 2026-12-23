// ===== the Zhiguli of the home yard: downloaded bodies, models 3-5 next to the three drawn ones of 55_carbody =====
// lamps: [height, distance from the middle, height and width of the light]; the picture has the glass, the light is laid over it
const ZHIG = [
  { n: 'blue', head: [[0.63, 0.65, 0.17, 0.17]], tail: [[0.71, 0.7, 0.2, 0.13]] },
  { n: 'green', head: [[0.63, 0.62, 0.13, 0.13], [0.63, 0.48, 0.13, 0.13]], tail: [[0.6, 0.515, 0.12, 0.25]] },
  { n: 'red', head: [[0.63, 0.65, 0.17, 0.17]], tail: [[0.6, 0.515, 0.12, 0.25]] }
];
const ZH0 = CARB.length;
function zhigT(k) {
  const Z = ZHIG[k]; if (Z.mat) return Z;
  const D = MODELS['zh_' + Z.n]; Z.ax = D.ax; Z.az = D.az; Z.ay = D.ay; Z.body = modelGeo('zh_' + Z.n); Z.wheel = modelGeo('zh_' + Z.n + '_w');
  Z.mat = std({ map: PHOTO['zh_' + Z.n], normalMap: PHOTO.zh_nor, roughnessMap: PHOTO.zh_mr, metalnessMap: PHOTO.zh_mr, color: new THREE.Color(1.75, 1.75, 1.75), roughness: 1, metalness: 0.6, side: THREE.DoubleSide }); Z.mat.userData.frost = true; bendMat(Z.mat);
  const m = new THREE.Mesh(Z.body, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rc = new THREE.Raycaster();
  const lamps = (L, e) => { const a = []; for (const [y, z, h, w] of L) for (const s of [-1, 1]) {
    rc.set(new THREE.Vector3(e * 5, y, s * z), new THREE.Vector3(-e, 0, 0)); const H = rc.intersectObject(m)[0], x = H ? H.point.x : e * 2;
    a.push((h === w ? new THREE.SphereGeometry(h / 2, 10, 6).scale(0.3, 1, 1) : new THREE.BoxGeometry(0.05, h, w)).toNonIndexed().translate(x, y, s * z)); }
    const o = mergeGeometries(a); o.userData.shared = true; return o; };
  Z.head = lamps(Z.head, 1); Z.tail = lamps(Z.tail, -1);
  return Z;
}
// the light shows only when it is on, so the car code goes on switching materials as with any other car
function zhigLamp(geo, on, g) {
  const o = mesh(geo, on, 0, 0, 0, g, { cast: false }); let m = null; o.visible = false; o.userData.keep = true;
  return { get material() { return m; }, set material(v) { m = v; o.visible = v === on; } };
}
function zhigVisual(model) {
  const Z = zhigT(model - ZH0), g = new THREE.Group();
  mesh(Z.body, Z.mat, 0, 0, 0, g);
  const heads = [zhigLamp(Z.head, carMats.headOn, g)], tails = [zhigLamp(Z.tail, carMats.tailOn, g)];
  heads[0].material = carMats.headOff; tails[0].material = carMats.tailOff;
  const wheels = WHEELS.map(([x, z]) => {
    const piv = dyn(group(Math.sign(x) * Z.ax, 0.32, Math.sign(z) * Z.az, 0, g)), spin = dyn(group(0, 0, 0, 0, piv)), w = mesh(Z.wheel, Z.mat, 0, 0, 0, spin);
    w.scale.setScalar(0.32 / Z.ay); if (z < 0) w.rotation.y = Math.PI;
    return { piv, spin };
  });
  const proxy = mesh(new THREE.BoxGeometry(4.1, 1.5, 1.7), M.dark, 0, 0.75, 0, g); proxy.visible = false;
  return { g, heads, tails, wheels, proxy, model };
}
// a parked one is a single instanced piece, body and wheels together; both names of a parked pair point at it
function zhigPark(k) {
  const V = zhigVisual(ZH0 + k), a = []; V.g.updateMatrixWorld(true);
  V.g.traverse(o => { if (o.isMesh && o.material === zhigT(k).mat) { const q = o.geometry.clone(); q.applyMatrix4(o.matrixWorld); a.push(q); } });
  V.proxy.geometry.dispose();
  const im = new THREE.InstancedMesh(mergeGeometries(a), zhigT(k).mat, 16); im.frustumCulled = false; im.castShadow = im.receiveShadow = true;
  for (let i = 0; i < 16; i++) im.setMatrixAt(i, _zeroM);
  im.count = 0; im.visible = false; scene.add(im);
  return { s: slots(16), body: im, rest: im, own: true };
}
