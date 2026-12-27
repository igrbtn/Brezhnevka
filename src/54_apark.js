// ===== shared by the big places (54_luna, 54_dino, 54_sea): frames, beacons, HUD, items =====
// a place is one for the whole city: its group moves to the nearest block of its kind, colliders live in a SPIN frame
const parkFrame = (r) => ({ on: false, x: 0, y: 0, z: 0, c: 1, s: 0, r, cols: [], surfs: [] });
const PARKS = [];   // { busy(), fight() } of every place, so that events do not start on top of each other
const parkBusy = () => PARKS.some(P => P.busy()), parkFight = () => PARKS.some(P => P.fight());
// builders that draw into st and put colliders into F at the same time
function parkKit(g, st, F, lights) {
  const bx = (x0, x1, y0, y1, z0, z1, m, p = st) => bndM(x0, x1, y0, y1, z0, z1, m, p);
  const solid = (x0, x1, y0, y1, z0, z1, o) => { const c = { x0, x1, y0, y1, z0, z1, walk: true, ...o }; F.cols.push(c); return c; };
  const surf0 = (x0, x1, z0, z1, ya, yb = ya, ax = 'x') => { const s = { x0, x1, z0, z1, ya, yb, ax, a: ax === 'x' ? x0 : z0, b: ax === 'x' ? x1 : z1 }; F.surfs.push(s); return s; };
  const wall = (x0, x1, y0, y1, z0, z1, m) => { bx(x0, x1, y0, y1, z0, z1, m); return solid(x0, x1, y0, y1, z0, z1, { car: true }); };
  const deck = (x0, x1, z0, z1, y, m, h = 0.3) => { bx(x0, x1, y - h, y, z0, z1, m); solid(x0, x1, y - h, y - 0.04, z0, z1); return surf0(x0, x1, z0, z1, y); };
  const light = (x, y, z, c, max, dist) => { const l = new THREE.PointLight(c, max, dist, 1.6); l.position.set(x, y, z); l.visible = false; g.add(l); const L = { l, g, p: new THREE.Vector3(), s: 0, max }; lights.push(L); LP.v.push(L); return L; };
  return { bx, solid, surf0, wall, deck, light };
}
// one static body with a box for every collider marked for cars
function parkBody(F) {
  const b = new CANNON.Body({ mass: 0 }); b.userData = { static: true };
  for (const c of F.cols) if (c.car) b.addShape(new CANNON.Box(V3((c.x1 - c.x0) / 2, (c.y1 - c.y0) / 2, (c.z1 - c.z0) / 2)), V3((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, (c.z0 + c.z1) / 2));
  PHYS.world.addBody(b); return b;
}
function parkMoveBody(b, F, on) { b.position.set(F.x, on ? F.y : -500, F.z); b.aabbNeedsUpdate = true; b.updateAABB(); }
function parkNear(is, x, z, R = 6) {
  const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK); let best = null, bd = 1e9;
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (is(bx + i, bz + j)) { const X = (bx + i) * BLOCK + 53, Z = (bz + j) * BLOCK + 53, d = Math.hypot(X - x, Z - z); if (d < bd) { bd = d; best = { x: X, y: 0, z: Z, d, k: (bx + i) + ',' + (bz + j) }; } }
  return best;
}
// a beam and a big letter over the roofs, the higher the farther you are
function parkBeacon(letter, color, css) {
  const g = new THREE.Group(), tex = canvasTex(8, 128, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#000'); q.addColorStop(1, '#fff'); c.fillStyle = q; c.fillRect(0, 0, w, h); }), m = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); m.userData.beam = true; bendMat(m);
  const bm = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 150, 18, 1, true).translate(0, 75, 0), m); bm.frustumCulled = false; g.add(bm);
  const L = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = 'bold 200px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 16; c.strokeStyle = '#ffffff'; c.strokeText(letter, w / 2, h * 0.54); c.fillStyle = css; c.fillText(letter, w / 2, h * 0.54); }); L.wrapS = L.wrapT = THREE.ClampToEdgeWrapping;
  const bs = new THREE.Sprite(new THREE.SpriteMaterial({ map: L, transparent: true, depthWrite: false, fog: false })); g.add(bs); scene.add(g);
  return { g, bm, bs, tick(me, N) {
    g.visible = !MAD.mode && !!N; if (!g.visible) return; const d = Math.hypot(me.x - N.x, me.z - N.z), k = 7 + clamp(d / 40, 0, 7); g.position.set(N.x, 0, N.z);
    m.opacity = clamp((d - 6) / 30, 0, 1) * 0.4; bs.material.opacity = clamp((d - 10) / 20, 0, 1); bs.scale.set(k, k, 1); bs.position.y = clamp(d * 0.66, 30, 130) + Math.sin(TT * 1.6) * 0.8 + WEIRD.bend.value * d * d / (1 + d / 150);
  } };
}
function parkHud(O, id, on, name, k, me) {
  if (!O.el) { O.el = document.createElement('div'); O.el.id = id; O.el.className = 'bossbar'; O.el.innerHTML = '<div class="bn"></div><div class="bb"><i></i></div><div class="bh"></div>'; document.body.appendChild(O.el); }
  O.el.style.display = on ? 'block' : 'none'; if (!on) return;
  O.el.children[0].textContent = name; O.el.children[1].firstChild.style.width = (clamp(k, 0, 1) * 100).toFixed(1) + '%'; O.el.children[2].textContent = '♥'.repeat(Math.max(0, me));
}
// the thing to use that is near and in front: [item, x, y, z, reach] in the axes of F
function parkItem(F, list) {
  for (const [it, x, y, z, r] of list) { const a = F.x + x - PL.x, b = F.z + z - PL.z, d = Math.hypot(a, b); if (d < r && Math.abs(F.y + y - PL.y) < 1.9 && (d < 0.6 || (a * -Math.sin(PL.yaw) + b * -Math.cos(PL.yaw)) * mir() / d > 0.35)) return it; }
  return null;
}
function parkTip(O, k, txt, sec = 4, n = 1) { const H = O.hint || (O.hint = {}); if ((H[k] || 0) >= n) return; H[k] = (H[k] || 0) + 1; toast(txt, sec); }
const parkWins = (key) => { try { return +(localStorage.getItem(key) || 0) || 0; } catch (e) { return 0; } };
function parkWon(O, key) { O.wins++; try { localStorage.setItem(key, O.wins); } catch (e) { /* private mode */ } }
const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// snowballs and shots of the snow gun do not report hits themselves
function parkThrown(near, hit) { for (const Q of PHYS.props.values()) if (Q.spec.thrown && !Q.dead) { const p = Q.b.position; if (near(p.x, p.y, p.z, 0.25)) { Q.dead = true; hit(p.x, p.y, p.z, 0.35, Q.spec.dmg || 1); } } }
const parkSign = (txt, bg, fg, w0 = 1024, h0 = 160) => { const m = canvasTex(w0, h0, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = fg; let s = h * 0.6; do { g.font = `800 ${s}px sans-serif`; s -= 4; } while (g.measureText(txt).width > w - 60 && s > 20); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h * 0.53); }); return std({ map: m, emissiveMap: m, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.6 }); };
// ---------- a signpost at the home entrance: not every beacon can be seen past your own house ----------
const POST_SIGN = { g: null, x: 41.8, z: 45.6, list: [] };
function parkPost() {
  if (POST_SIGN.g) { POST_SIGN.g.visible = !MAD.mode && Math.hypot(PL.x - POST_SIGN.x, PL.z - POST_SIGN.z) < 120; return; }
  const near = { foot: footNear, luna: lunNear, dino: dinNear, sea: seaNear, metro: metNear, castle: castleNear, square: squareNear, giant: giantNear, museum: musNear, lab: labNear }, L = POST_SIGN.list = Object.keys(near).map(k => ({ k, at: near[k](0, 0) })).filter(e => e.at).map(e => ({ ...e, d: Math.hypot(e.at.x - POST_SIGN.x, e.at.z - POST_SIGN.z) })).sort((a, b) => b.d - a.d);
  const css = { foot: '#1c7a34', luna: '#c02080', dino: '#3c7a10', sea: '#0a7aa8', metro: '#c02020', castle: '#2070b0', square: '#1c7a44', giant: '#705030', museum: '#9a6a10', lab: '#0a7a6a' }, n = L.length, H = 96, W = 640;
  const tex = canvasTex(W * 2, H * n, (g) => { L.forEach((e, i) => { for (const back of [0, 1]) { g.save(); g.translate(back * W, i * H); g.fillStyle = css[e.k] || '#305080'; g.fillRect(0, 0, W, H); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; const txt = t(`metro.to_${e.k}`); let s = 50; do { g.font = `800 ${s}px sans-serif`; s -= 3; } while (g.measureText(txt).width > 400); g.textAlign = back ? 'right' : 'left'; g.fillText(txt, back ? W - 30 : 30, H * 0.53); g.font = '700 40px sans-serif'; g.textAlign = back ? 'left' : 'right'; g.fillText(back ? `◀ ${Math.round(e.d / 10) * 10}${t('quest.m')}` : `${Math.round(e.d / 10) * 10}${t('quest.m')} ▶`, back ? 26 : W - 26, H * 0.53); g.restore(); } }); });
  const m = std({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.6 }), geos = []; bendMat(m); const g = POST_SIGN.g = group(POST_SIGN.x, 0, POST_SIGN.z, 0, scene);
  L.forEach((e, i) => { for (const back of [0, 1]) { const q = new THREE.PlaneGeometry(2.6, 0.39), uv = q.attributes.uv; for (let j = 0; j < 4; j++) uv.setXY(j, (uv.getX(j) + back) / 2, (n - 1 - i + uv.getY(j)) / n); if (back) q.rotateY(Math.PI); q.translate(1.25, 0, back ? -0.03 : 0.03).rotateY(-Math.atan2(e.at.z - POST_SIGN.z, e.at.x - POST_SIGN.x)).translate(0, 4.3 - i * 0.45, 0); geos.push(q); } });
  mesh(mergeGeometries(geos), m, 0, 0, 0, g, { cast: false }); const p = cyl(0.07, 0.09, 4.7, castleRes().wood, 0, 2.35, 0, g, 10); bendMat(p.material);
}
