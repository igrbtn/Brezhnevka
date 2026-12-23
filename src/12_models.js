// ===== downloaded models (CC BY 4.0, authors in the menu), packed by tools/pack_models.py =====
const MODELS = /*__MODELS__*/{};
const _geoOf = {};
function modelGeo(name) {
  if (_geoOf[name]) return _geoOf[name];
  const D = MODELS[name], raw = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, g = new THREE.BufferGeometry();
  const attr = (a, n, k) => new THREE.BufferAttribute(Float32Array.from(a, v => v * k), n);
  g.setAttribute('position', attr(new Int16Array(raw(D.p)), 3, D.k)); g.setAttribute('normal', attr(new Int8Array(raw(D.n)), 3, 1 / 127)); g.setAttribute('uv', attr(new Uint16Array(raw(D.u)), 2, 1 / 65535));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(D.i)), 1)); g.userData.shared = true;
  return (_geoOf[name] = g);
}
// a snowy spruce of the home yard: the branches twice, the second set turned, lit as one soft volume like the drawn spruces
function cedarGeo(n) {
  const G = modelGeo('cedar' + n), P = G.attributes.position, U = G.attributes.uv, N = G.attributes.normal, I = G.index.array, leaf = [], bark = [];
  for (let i = 0; i < I.length; i += 3) (U.getX(I[i]) > 0.5 ? leaf : bark).push(I[i], I[i + 1], I[i + 2]);
  const pos = [], nor = [], uv = [], col = [];
  for (const i of bark) { pos.push(P.getX(i) * 0.68, P.getY(i), P.getZ(i) * 0.68); nor.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(U.getX(i), U.getY(i)); col.push(1, 1, 1); }
  for (const [a, k, dy] of [[0, 1, 0], [1.9, 0.94, 0.16], [4.1, 0.86, -0.12], [3, 1.12, -0.95]]) {
    const c = Math.cos(a) * k, s = Math.sin(a) * k;
    for (const i of leaf) {
      const x = P.getX(i) * c + P.getZ(i) * s, z = P.getZ(i) * c - P.getX(i) * s, y = P.getY(i) + dy, h = Math.hypot(x, z) || 1, v = 0.52 + 0.4 * Math.min(1, h / 1.4) + 0.1 * y / 7;
      pos.push(x, y, z); nor.push(x / h * 0.7, 0.71, z / h * 0.7); uv.push(U.getX(i), U.getY(i)); col.push(v, v, v);
    }
  }
  const g = new THREE.BufferGeometry(); g.userData.shared = true;
  for (const [k, a, z] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z));
  return g;
}
