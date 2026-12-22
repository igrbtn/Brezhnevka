// ===== New Year hats: everybody who has a head wears one =====
// one geometry and one material for all; colour comes from uv (left half red, right half white), so baking and instancing keep it
const HAT = { res: null };
function hatGeo(rad, rows) {
  // the brim lies at y = 0 with radius 1, the cone rises and droops to one side
  const path = [[0, 0], [0, 0.55], [0.06, 1.05], [0.3, 1.5], [0.72, 1.62], [1.08, 1.36]].map(p => new THREE.Vector3(p[0], p[1], 0)), c = new THREE.CatmullRomCurve3(path), v = new THREE.Vector3(), t = new THREE.Vector3();
  const cone = new THREE.CylinderGeometry(1, 1, 1, rad, rows, true), p = cone.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getY(i) + 0.5, r = 0.94 * (1 - u) + 0.1; c.getPoint(u, v); c.getTangent(u, t); const x = p.getX(i) * r, z = p.getZ(i) * r; p.setXYZ(i, v.x + t.y * x, v.y - t.x * x, z); }
  const brim = new THREE.TorusGeometry(0.98, 0.2, rad > 8 ? 8 : 4, rad).rotateX(Math.PI / 2), pom = new THREE.IcosahedronGeometry(0.27, rad > 8 ? 2 : 0).translate(1.1, 1.28, 0);
  const paint = (g, u) => { const q = g.index ? g.toNonIndexed() : g, a = q.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u, 0.5); return q; };
  cone.computeVertexNormals(); return mergeGeometries([paint(cone, 0.25), paint(brim, 0.75), paint(pom, 0.75)]);
}
function hatRes() {
  if (HAT.res) return HAT.res;
  const map = canvasTex(8, 4, (g, w, h) => { g.fillStyle = '#d81824'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#ffffff'; g.fillRect(w / 2, 0, w / 2, h); }); map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const m = std({ map, roughness: 0.85, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.22, side: THREE.DoubleSide }); bendMat(m);
  return HAT.res = { map, m, geo: hatGeo(18, 9), low: hatGeo(7, 4) };
}
// a hat of brim radius r on parent p, tilted by rx, rz and turned by ry (the tip droops towards +x)
function hat(p, x, y, z, r, rx = 0, rz = 0, ry = 0) { const R = hatRes(), o = mesh(R.geo, R.m, x, y, z, p); o.scale.setScalar(r); o.rotation.set(rx, ry, rz); o.frustumCulled = false; return o; }
// hats for a shoal: the same matrices as the bodies, the hat sits at (x, y, z) of the body
function hatShoal(im, x, y, z, r, rx = 0) { const R = hatRes(), o = new THREE.InstancedMesh(R.low.clone().scale(r, r, r).rotateX(rx).translate(x, y, z), R.m, im.count); o.instanceMatrix = im.instanceMatrix; o.frustumCulled = false; return o; }
