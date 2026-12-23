// ===== shader building blocks shared by materials, sky, snow and particles =====
// Written in TSL: the renderer turns it into WGSL for WebGPU or GLSL for browsers without it.
const BEND = TSL.uniform(0), SPARK = TSL.uniform(0.45);
// far geometry curves upward, the city folds into a bowl. A method, not a node: three copies it onto the node material it makes
function bentView() {
  const p = TSL.modelViewMatrix.mul(TSL.positionLocal).xyz.toVar(), d = p.xz.length().sub(30).max(0).toVar();
  p.y.addAssign(BEND.mul(d).mul(d).div(d.div(150).add(1)));
  return p;
}
// what is in hand takes the nearest sliver of the depth range, so it is solid and never sinks into a wall
const HAND_Z = 0.02;
function handClip() {
  const c = TSL.cameraProjectionMatrix.mul(TSL.vec4(TSL.positionView, 1)).toVar();
  c.z.assign(renderer.coordinateSystem === THREE.WebGPUCoordinateSystem ? c.z.mul(HAND_Z) : c.z.add(c.w).mul(HAND_Z).sub(c.w));
  return c;
}
const viewUp = () => TSL.cameraViewMatrix.mul(TSL.vec4(0, 1, 0, 0)).xyz;
const toView = (v) => TSL.cameraViewMatrix.mul(TSL.vec4(v, 0)).xyz;

// ---------- dots: WebGPU draws points one pixel wide, so a cloud of dots is one instanced mesh of little squares ----------
// at: centres; more: { name: [array, size] } for per-dot values
function dots(at, mat, more = {}) {
  const g = new THREE.InstancedBufferGeometry(), n = at.length / 3;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 3));
  for (const k in more) g.setAttribute(k, new THREE.InstancedBufferAttribute(more[k][0], more[k][1]));
  g.instanceCount = n;
  const b = new THREE.Box3().setFromArray(at); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
  const m = dyn(new THREE.Mesh(g, mat)); m.raycast = () => {}; return m;
}
// size: metres across; lens: the old PointsMaterial size, which did not depend on the field of view
function dotMat({ at = TSL.attribute('at', 'vec3'), size, lens = false, ...o }) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, ...o });
  m.positionNode = at;
  m.vertexNode = TSL.Fn(() => {
    const P = TSL.cameraProjectionMatrix, c = P.mul(TSL.vec4(TSL.positionView, 1)).toVar(), px = P.element(0).x, py = P.element(1).y;
    c.xy.addAssign(TSL.positionGeometry.xy.mul(size).mul(lens ? TSL.vec2(px.div(py), 1) : TSL.vec2(px, py)));
    return c;
  })();
  return m;
}
const dotFall = (a, b) => TSL.smoothstep(a, b, TSL.uv().sub(0.5).length());
