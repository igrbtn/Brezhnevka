// ===== stairwell with an elevator: one instance, placed into the active section =====
// Section-local frame: x -9.5..9.5, z -5.5..5.5, +z is the entrance facade, y=0 is the street.
const STAIR = new Space('stair');
const ACT = { sec: null, k: 1, s: 1, p: 1 };   // active section, apartment floor and side (-1 left, +1 right)
const TOP = floorY(FLOORS + 1);   // the landing under the roof exit
const ELEV = { y: floorY(1), at: 1, dest: 1, door: 0, state: 'closed', timer: 0, queue: [], speed: 1.5 };
const SDOORS = [];   // static apartment doors [k][side]
let stairLights = [], cabLight = null, entranceDoor = null;
// lower houses reuse the 9-floor stairwell: everything above their roof is clipped away
const STAIR_CLIP = TSL.uniform(1e4), stairMask = TSL.positionWorld.y.lessThanEqual(STAIR_CLIP);
let stairCap = null;
const ATTIC = { g: null, y: TOP, door: null };   // the way out to the roof: moved to the top of whatever house is active
const secFloors = () => (ACT.sec && ACT.sec.floors) || FLOORS;

function flight(G, x0, x1, zS, zE, yS, yE, n, inner) {
  const dz = zE - zS, dy = yE - yS, rise = dy / n;
  for (let i = 0; i < n; i++) {
    const za = zS + dz * i / n, zb = zS + dz * (i + 1) / n, top = yS + rise * (i + 1);
    bnd(x0, x1, top - 0.3, top, Math.min(za, zb), Math.max(za, zb), M.concrete, G);
    bnd(x0, x1, top - 0.005, top + 0.004, Math.min(za, zb), Math.max(za, zb), M.stairFloor, G, { cast: false });
  }
  const len = Math.hypot(dz, dy), s = Math.sign(dz);
  const th = -Math.asin(s * dy / len);
  const slab = box(x1 - x0, 0.14, len, M.concrete, (x0 + x1) / 2, (yS + yE) / 2 - 0.3, (zS + zE) / 2, G); slab.rotation.x = th;
  // railing on the well side
  const rail = box(0.05, 0.04, len, std({ color: 0x4a2a1a, roughness: 0.5 }), inner, (yS + yE) / 2 + 0.92, (zS + zE) / 2, G); rail.rotation.x = th;
  for (let i = 0; i <= n; i++) {
    const z = zS + dz * i / n, y = yS + rise * i;
    box(0.014, 0.9, 0.014, M.metal, inner, y + 0.45 + rise * 0.5, z, G, { cast: false });
  }
}
function buildStairs() {
  BUILD = STAIR; const G = STAIR.group;
  const sw = M.stairWall;
  // side walls with apartment door holes
  for (const s of [-1, 1]) {
    const holes = []; for (let k = 1; k <= FLOORS; k++) holes.push([0.15, 0.95, floorY(k), floorY(k) + 2.05]);
    const x = s * 1.5;
    mesh(quadsGeo(rectMinus(-1.6, 5.2, 0, TOP, holes), (u, v) => [x, v, u], [-s, 0, 0]), sw, 0, 0, 0, G);
    col(G, Math.min(x, x + s * 0.2), Math.max(x, x + s * 0.2), 0, TOP, -1.6, 0.15);
    col(G, Math.min(x, x + s * 0.2), Math.max(x, x + s * 0.2), 0, TOP, 0.95, 5.2);
    for (let k = 1; k <= FLOORS; k++) {
      col(G, Math.min(x, x + s * 0.2), Math.max(x, x + s * 0.2), floorY(k) + 2.05, floorY(k) + FH, 0.15, 0.95);
      const kk = k, ss = s;
      col(G, Math.min(x, x + s * 0.2), Math.max(x, x + s * 0.2), floorY(k), floorY(k) + 2.05, 0.15, 0.95, { on: () => !(ACT.k === kk && ACT.s === ss) });
    }
    col(G, Math.min(x, x + s * 0.2), Math.max(x, x + s * 0.2), 0, floorY(1), 0.15, 0.95);
  }
  // front wall: entrance and stairwell windows
  const fh = [[-1.25, -0.25, 0, 2.1]];
  for (let k = 1; k < FLOORS; k++) { const L = floorY(k) + 1.4; fh.push([-0.6, 0.6, L + 0.9, L + 2.1]); }
  mesh(quadsGeo(rectMinus(-1.5, 1.5, 0, TOP, fh), (u, v) => [u, v, 5.2], [0, 0, -1]), sw, 0, 0, 0, G);
  col(G, -1.5, -1.25, 0, TOP, 5.2, 5.6); col(G, -0.25, 1.5, 0, TOP, 5.2, 5.6); col(G, -1.25, -0.25, 2.1, TOP, 5.2, 5.6);
  bnd(-1.27, -1.25, 0, 2.1, 5.2, 5.5, M.plaster, G); bnd(-0.25, -0.23, 0, 2.1, 5.2, 5.5, M.plaster, G); bnd(-1.27, -0.23, 2.1, 2.12, 5.2, 5.5, M.plaster, G);
  for (let k = 1; k < FLOORS; k++) {
    const F = group(0, floorY(k) + 1.4, 5.2, Math.PI, G);
    windowUnit(F, { w: 1.2, h: 1.2, y0: 0.9, open: false, outside: false });
    radiator(F, 0, 0.1, 7);
  }
  entranceDoor = door(G, { axis: 'x', c: 5.45, t: 0.1, a0: -1.25, a1: -0.25, h: 2.1, swing: 1, hinge: 'a0', mat: std({ color: 0x6a3a22, roughness: 0.6 }), frame: M.doorPaint, opts: { sOpen: 'door', sClose: 'thud', labels: [t('stairs.otkryt_dver_podezda'), t('stairs.zakryt_dver_podezda')] } });
  let edT = 0;
  onFrame((dt) => { if (entranceDoor.target === 1) { edT += dt; if (edT > 6) { entranceDoor.target = 0; sfx('thud'); edT = 0; } } else edT = 0; });
  // back wall with elevator doors
  const bh = []; for (let k = 1; k <= FLOORS; k++) bh.push([-0.45, 0.45, floorY(k), floorY(k) + 2.0]);
  mesh(quadsGeo(rectMinus(-1.5, 1.5, 0, TOP, bh), (u, v) => [u, v, -1.6], [0, 0, 1]), sw, 0, 0, 0, G);
  col(G, -1.5, -0.45, 0, TOP, -1.8, -1.6); col(G, 0.45, 1.5, 0, TOP, -1.8, -1.6);
  col(G, -0.45, 0.45, 0, floorY(1), -1.8, -1.6);
  for (let k = 1; k <= FLOORS; k++) col(G, -0.45, 0.45, floorY(k) + 2.0, floorY(k) + FH, -1.8, -1.6);
  // elevator shaft behind the landing doors: without it the hole showed the street through the gaps
  const shaft = std({ map: T.concrete, color: 0x8a867c, roughness: 0.95, side: THREE.DoubleSide });
  bnd(-0.9, -0.86, -0.3, TOP, -3.5, -1.62, shaft, G, { cast: false });
  bnd(0.86, 0.9, -0.3, TOP, -3.5, -1.62, shaft, G, { cast: false });
  bnd(-0.9, 0.9, -0.3, TOP, -3.54, -3.5, shaft, G, { cast: false });
  bnd(-0.9, 0.9, -0.34, -0.3, -3.54, -1.62, shaft, G, { cast: false });
  bnd(-0.9, 0.9, TOP, TOP + 0.04, -3.54, -1.62, shaft, G, { cast: false });
  // door portals: jambs and head cover the cut edges of the wall
  for (let k = 1; k <= FLOORS; k++) {
    const y = floorY(k);
    for (const sx of [-1, 1]) bnd(sx > 0 ? 0.45 : -0.53, sx > 0 ? 0.53 : -0.45, y, y + 2.08, -1.72, -1.57, M.metal, G, { cast: false });
    bnd(-0.53, 0.53, y + 2.0, y + 2.08, -1.72, -1.57, M.metal, G, { cast: false });
    bnd(-0.45, 0.45, y + 2.08, y + 2.8 - 0.25, -1.72, -1.62, shaft, G, { cast: false });
  }
  // ground floor: vestibule, entrance flight, block under the first flight, mailboxes
  mesh(quadsGeo([[-1.5, 1.5, 1.0, 5.5]], (u, v) => [u, 0.02, v], [0, 1, 0]), M.stairFloor, 0, 0, 0, G, { cast: false });
  flight(G, -1.5, -0.05, 3.2, 1.0, 0, F1, 6, -0.05);
  surf(G, -1.5, -0.05, 1.0, 3.2, F1, 0);
  bnd(0.05, 1.5, 0, F1, 1.0, 3.8, M.concreteWall, G); col(G, 0.0, 1.5, 0, F1, 1.0, 3.8);
  const mb = group(1.5, 0.95, 4.5, -Math.PI / 2, G);
  const mbm = std({ color: 0x5a7a9a, roughness: 0.5, metalness: 0.3 });
  box(1.2, 0.75, 0.2, mbm, 0, 0.375, 0.1, mb);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { box(0.17, 0.2, 0.01, std({ color: 0x6a8aaa, roughness: 0.5, metalness: 0.3 }), -0.5 + c * 0.2, 0.15 + r * 0.24, 0.205, mb, { cast: false }); box(0.08, 0.01, 0.012, M.dark, -0.5 + c * 0.2, 0.2 + r * 0.24, 0.212, mb, { cast: false }); }
  tagIt(mb, { label: () => t('stairs.zaglyanut_v_pochtovyy'), act: () => { sfx('latch'); toast(pick([t('stairs.gazeta_pravda_i'), t('stairs.zhurnal_murzilka'), t('stairs.pusto_tolko_reklama'), t('stairs.otkrytka_ot_babushki')])); } });
  const nb = group(-1.495, 1.45, 4.35, Math.PI / 2, G);
  mesh(new THREE.PlaneGeometry(0.6, 0.42), std({ roughness: 1, map: canvasTex(256, 180, (g, w, h) => { g.fillStyle = '#efe9d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = 'bold 20px serif'; g.textAlign = 'center'; g.fillText(t('stairs.obyavlenie'), w / 2, 30); g.font = '15px serif'; [t('stairs.s_10_po'), t('stairs.goryachey_vody_ne'), t('stairs.sobranie_zhiltsov'), t('stairs.v_subbotu_v'), t('stairs.domkom')].forEach((t, i) => g.fillText(t, w / 2, 60 + i * 23)); }) }), 0, 0, 0, nb, { cast: false });
  // landings, flights, intermediate landings
  for (let k = 1; k <= FLOORS; k++) {
    const y = floorY(k);
    bnd(-1.5, 1.5, y - 0.22, y - 0.005, -1.6, 1.0, M.plaster, G); mesh(quadsGeo([[-1.5, 1.5, -1.6, 1.0]], (u, v) => [u, y, v], [0, 1, 0]), M.stairFloor, 0, 0, 0, G, { cast: false });
    surf(G, -1.5, 1.5, -1.6, 1.0, y); surf(G, -0.45, 0.45, -1.85, -1.6, y);
    {
      const L = y + 1.4;
      flight(G, 0.05, 1.5, 1.0, 3.8, y, L, 8, 0.05);
      surf(G, 0.05, 1.5, 1.0, 3.8, y, L);
      bnd(-1.5, 1.5, L - 0.22, L - 0.005, 3.8, 5.2, M.plaster, G); mesh(quadsGeo([[-1.5, 1.5, 3.8, 5.2]], (u, v) => [u, L, v], [0, 1, 0]), M.stairFloor, 0, 0, 0, G, { cast: false });
      surf(G, -1.5, 1.5, 3.8, 5.2, L);
      flight(G, -1.5, -0.05, 3.8, 1.0, L, floorY(k + 1), 8, -0.05);
      surf(G, -1.5, -0.05, 1.0, 3.8, floorY(k + 1), L);
      col(G, -0.05, 0.05, y, y + FH, 1.0, 3.8);
    }
    col(G, -0.05, 0.05, 0, F1, 1.0, 3.8);
    // floor number, call button, bulbs
    const lbl = mesh(new THREE.PlaneGeometry(0.34, 0.4), std({ map: labelTex(String(k), 64, 76, '#4f7a6a', '#e8e2d0', 'bold 56px sans-serif'), roughness: 0.9 }), -1.0, y + 1.6, -1.595, G, { cast: false });
    lbl.userData.keep = false;
    const cb = group(0.72, y + 1.15, -1.6, 0, G);
    box(0.09, 0.16, 0.02, M.grey, 0, 0, 0.01, cb, { cast: false });
    const btnM = std({ color: 0xb0302a, emissive: 0xff3010, emissiveIntensity: 0 });
    cyl(0.022, 0.022, 0.02, btnM, 0, 0, 0.025, cb, 14).rotation.x = Math.PI / 2;
    const kk = k; dyn(cb);
    tagIt(cb, { label: () => t('stairs.vyzvat_lift'), act: () => { sfx('click'); elevCall(kk); } });
    ELEV['btn' + k] = btnM;
    cyl(0.04, 0.04, 0.02, M.paint, 0, y + CEIL - 0.01, -0.3, G, 12, { cast: false });
    sph(0.045, M.stairBulb, 0, y + CEIL - 0.08, -0.3, G, { cast: false, recv: false });
    if (k < FLOORS) sph(0.045, M.stairBulb, 0, y + 1.4 + 2.3, 4.9, G, { cast: false, recv: false });
    if (k === FLOORS) { bnd(-1.5, 1.5, TOP - 0.22, TOP - 0.005, -1.6, 1.0, M.plaster, G); mesh(quadsGeo([[-1.5, 1.5, -1.6, 1.0]], (u, v) => [u, TOP, v], [0, 1, 0]), M.stairFloor, 0, 0, 0, G, { cast: false }); surf(G, -1.5, 1.5, -1.6, 1.0, TOP); }
    // landing doors of the elevator
    const pair = [];
    for (const s of [-1, 1]) { const lf = dyn(box(0.45, 2.0, 0.04, std({ color: 0x8a8070, roughness: 0.4, metalness: 0.4 }), s * 0.225, y + 1.0, -1.68, G)); pair.push(lf); }
    ELEV['ld' + k] = pair;
    col(G, -0.45, 0.45, y, y + 2.0, -1.75, -1.62, { on: () => !(ELEV.at === kk && ELEV.door > 0.7) });
    // static apartment doors with bells and number plates
    SDOORS[k] = {};
    for (const s of [-1, 1]) {
      const dg = dyn(group(s * 1.5, y, 0.55, 0, G));
      box(0.05, 2.03, 0.82, M.padded, s * 0.03, 1.015, 0, dg);
      // casing on the landing side hides the cut edge of the wall hole
      for (const zz of [-0.44, 0.44]) box(0.016, 2.12, 0.08, M.doorPaint, -s * 0.008, 1.06, zz, dg, { cast: false });
      box(0.016, 0.07, 0.96, M.doorPaint, -s * 0.008, 2.085, 0, dg, { cast: false });
      box(0.06, 0.02, 0.12, M.brass, -s * 0.0, 1.0, -0.3, dg, { cast: false });
      cyl(0.009, 0.009, 0.07, M.brass, 0, 1.55, 0, dg, 8).rotation.z = Math.PI / 2;
      const plate = document.createElement('canvas'); plate.width = 128; plate.height = 64;
      const tex = new THREE.CanvasTexture(plate); tex.colorSpace = THREE.SRGBColorSpace;
      mesh(new THREE.PlaneGeometry(0.11, 0.055).rotateY(-s * Math.PI / 2), std({ map: tex, roughness: 0.4, metalness: 0.3 }), -s * 0.003, 1.72, 0, dg, { cast: false });
      SDOORS[k][s] = { g: dg, plate, tex };
      const bell = group(s * 1.497, y + 1.45, 1.12, -s * Math.PI / 2, G);
      rbox(0.05, 0.07, 0.015, 0.006, std({ color: 0xe8e0d0 }), 0, 0, 0.007, bell, { cast: false });
      cyl(0.012, 0.012, 0.012, M.dark, 0, 0, 0.018, bell, 10).rotation.x = Math.PI / 2;
      const ss = s;
      tagIt(bell, { label: () => t('stairs.pozvonit'), act: () => { sfx('bell'); setTimeout(() => toast(ACT.k === kk && ACT.s === ss ? t('stairs.eto_zhe_nasha') : pick([t('stairs.tishina_nikogo_net'), t('stairs.iz_za_dveri'), t('stairs.gavkaet_sobaka'), t('stairs.iz_za_dveri_2'), t('stairs.slyshno_televizor_no'), t('stairs.sharkayut_tapochki_i')])), 900); } });
    }
  }
  // elevator cabin
  const cab = dyn(group(0, ELEV.y, 0, 0, G)); ELEV.cab = cab;
  const dy = () => ELEV.y;
  for (const [mat, x0, x1, z0, z1] of [[M.elevWall, -0.8, 0.8, -3.4, -3.4]]) bnd(x0, x1, 0, 2.2, z0 - 0.02, z1, mat, cab);
  bnd(-0.82, -0.8, 0, 2.2, -3.4, -1.85, M.elevWall, cab); bnd(0.8, 0.82, 0, 2.2, -3.4, -1.85, M.elevWall, cab);
  bnd(-0.8, -0.4, 0, 2.2, -1.87, -1.85, M.elevWall, cab); bnd(0.4, 0.8, 0, 2.2, -1.87, -1.85, M.elevWall, cab);
  bnd(-0.4, 0.4, 2.05, 2.2, -1.87, -1.85, M.elevWall, cab);
  bnd(-0.8, 0.8, -0.02, 0, -3.4, -1.85, M.elev, cab);
  bnd(-0.8, 0.8, 2.2, 2.22, -3.4, -1.85, M.paint, cab);
  const panelLight = std({ color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: 1.4 });
  box(0.5, 0.01, 0.3, panelLight, 0, 2.19, -2.6, cab, { cast: false });
  cabLight = new THREE.PointLight(0xfff0d8, 1.6, 3.5, 2); cabLight.position.set(0, 1.9, -2.6); cab.add(cabLight);
  ELEV.cd = [];
  for (const s of [-1, 1]) ELEV.cd.push(dyn(box(0.4, 2.05, 0.03, std({ color: 0x9a9080, roughness: 0.35, metalness: 0.5 }), s * 0.2, 1.025, -1.83, cab)));
  const pan = group(0.79, 0.95, -2.05, -Math.PI / 2, cab);
  box(0.16, 0.6, 0.01, M.grey, 0, 0.3, 0.005, pan, { cast: false });
  for (let k = 1; k <= FLOORS; k++) {
    const bm = std({ map: labelTex(String(k), 64, 64, '#2a2a2a', '#f0f0f0', 'bold 44px sans-serif'), emissive: 0xff8020, emissiveIntensity: 0, roughness: 0.4 });
    const r = (k - 1) % 2, row = Math.floor((k - 1) / 2);
    const b = dyn(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 14).rotateY(Math.PI / 2).rotateX(Math.PI / 2), bm, -0.035 + r * 0.07, 0.07 + row * 0.11, 0.012, pan, { cast: false }));
    const kk = k; ELEV['cb' + k] = bm; ELEV['cbm' + k] = b;
    tagIt(b, { label: () => t('stairs.etazh') + kk, act: () => { sfx('click'); elevCall(kk, true); } });
  }
  col(G, -0.9, -0.8, 0, 2.2, -3.4, -1.85, { dy }); col(G, 0.8, 0.9, 0, 2.2, -3.4, -1.85, { dy });
  col(G, -0.8, 0.8, 0, 2.2, -3.5, -3.4, { dy });
  col(G, -0.8, -0.4, 0, 2.2, -1.9, -1.82, { dy }); col(G, 0.4, 0.8, 0, 2.2, -1.9, -1.82, { dy });
  col(G, -0.4, 0.4, 0, 2.05, -1.9, -1.8, { dy, on: () => ELEV.door < 0.7 });
  surf(G, -0.8, 0.8, -3.4, -1.85, 0, 0, 'z', { dy });
  // two lights travel with the player: the landing and the half-landing nearest to them
  for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffe6c0, 4.5, 8, 1.5); G.add(l); stairLights.push(l); }
  bakeStatic(G);
  const clipped = new Map(), shared = new Set(Object.values(M));
  G.traverse(o => {
    if (!o.isMesh) return;
    // shared materials get a clipped copy, the stairwell's own ones (buttons, doors) are clipped in place
    o.material = [].concat(o.material).map(m => { if (!shared.has(m)) { m.maskNode = stairMask; return m; } if (!clipped.has(m)) { const c = m.clone(); c.maskNode = stairMask; clipped.set(m, c); } return clipped.get(m); });
    if (o.material.length === 1) o.material = o.material[0];
  });
  stairCap = dyn(group(0, 0, 0, 0, G));
  const capM = std({ color: 0xd8d4c8, roughness: 1 });
  mesh(new THREE.PlaneGeometry(1.8, 1.94).rotateX(Math.PI / 2), capM, 0, 0, -2.57, stairCap, { cast: false });
  stairCap.visible = false;
  buildAttic(G);
  BUILD = null;
}
// local frame: y=0 is the landing one flight above the last floor, the roof is 0.6 m higher, the door is in the +x wall
const HATCH = { z0: 0.05, z1: 0.95, h: 2.0, x0: -1.5, x1: 1.5, zb: -1.65, zf: 5.25, H: 3.0 };
function buildAttic(G) {
  const A = dyn(group(0, TOP, 0, 0, G)), S = new THREE.Group(), H = HATCH, sw = std({ map: T.concrete, color: 0xb8c4bc, roughness: 0.9, side: THREE.DoubleSide });
  ATTIC.g = A; A.add(S);
  const dy = () => ATTIC.y;
  // inner walls and ceiling; the shell outside belongs to the house (50_world.js buildBuilding)
  mesh(quadsGeo(rectMinus(-1.6, 5.2, 0, H.H - 0.1, [[H.z0, H.z1, 0.6, 0.6 + H.h]]), (u, v) => [1.5, v, u], [-1, 0, 0]), sw, 0, 0, 0, S);
  mesh(quadsGeo([[-1.6, 5.2, 0, H.H - 0.1]], (u, v) => [-1.5, v, u], [1, 0, 0]), sw, 0, 0, 0, S);
  mesh(quadsGeo([[-1.5, 1.5, 0, H.H - 0.1]], (u, v) => [u, v, -1.6], [0, 0, 1]), sw, 0, 0, 0, S);
  mesh(quadsGeo([[-1.5, 1.5, 0, H.H - 0.1]], (u, v) => [u, v, 5.2], [0, 0, -1]), sw, 0, 0, 0, S);
  mesh(quadsGeo([[-1.5, 1.5, -1.6, 5.2]], (u, v) => [u, H.H - 0.1, v], [0, -1, 0]), M.ceil, 0, 0, 0, S);
  // two steps up to the threshold, jambs through the wall
  bnd(0.72, 1.5, 0, 0.3, -0.1, 1.0, M.concrete, S); bnd(1.1, 1.5, 0.3, 0.6, -0.1, 1.0, M.concrete, S); bnd(1.5, 1.74, 0.52, 0.61, H.z0, H.z1, M.concrete, S);
  for (const z of [H.z0, H.z1]) bnd(1.48, 1.74, 0.6, 0.6 + H.h, z - 0.04, z + 0.04, M.doorPaint, S, { cast: false });
  bnd(1.48, 1.74, 0.6 + H.h - 0.04, 0.6 + H.h + 0.04, H.z0, H.z1, M.doorPaint, S, { cast: false });
  surf(G, 0.72, 1.12, -0.1, 1.0, 0.3, 0.3, 'z', { dy }); surf(G, 1.1, 1.8, -0.1, 1.0, 0.6, 0.6, 'z', { dy });
  // a railing over the flight that comes from below
  bnd(0.05, 1.5, 0.9, 0.94, 1.03, 1.07, std({ color: 0x4a2a1a, roughness: 0.5 }), S);
  for (let i = 0; i < 7; i++) box(0.014, 0.9, 0.014, M.metal, 0.12 + i * 0.22, 0.45, 1.05, S, { cast: false });
  col(G, 0.0, 1.5, 0, 1.0, 1.0, 1.1, { dy });
  sph(0.06, M.stairBulb, 0, 2.7, -0.2, S, { cast: false, recv: false });
  const sign = mesh(new THREE.PlaneGeometry(0.75, 0.24).rotateY(-Math.PI / 2), std({ map: labelTex(t('stairs.roof_sign'), 256, 80, '#8a1c18', '#f4ead2', 'bold 44px sans-serif'), roughness: 0.6 }), 1.49, 2.76, 0.5, S, { cast: false });
  sign.userData.keep = false;
  bakeStatic(S);
  const leafM = std({ color: 0x4e6a5c, metalness: 0.35, roughness: 0.55 });
  const d = ATTIC.door = hinge(A, 1.66, 0.61, H.z0 + 0.04, (p) => {
    box(0.05, H.h - 0.06, H.z1 - H.z0 - 0.08, leafM, 0, H.h / 2 - 0.02, (H.z1 - H.z0) / 2 - 0.04, p);
    for (const y of [0.45, 1.45]) box(0.07, 0.07, H.z1 - H.z0 - 0.12, M.metal, 0, y, (H.z1 - H.z0) / 2 - 0.04, p, { cast: false });
    box(0.14, 0.03, 0.12, M.brass, 0, 0.98, 0.72, p, { cast: false });
  }, 1.75, { sOpen: 'door', sClose: 'thud', labels: [t('stairs.roof_open'), t('stairs.roof_close')] });
  col(G, 1.6, 1.72, 0.6, 0.6 + H.h, H.z0, H.z1, { dy, on: () => d.v < 0.6 });
}
// everything of the 9-floor stairwell above the landing under the roof is not there in a lower house
function stairCut(n) {
  const top = floorY(n + 1);
  STAIR.wcols = STAIR.wcols.filter(c => c.dy || c.y0 < top - 0.01);
  for (const c of STAIR.wcols) if (!c.dy && c.y1 > top) c.y1 = top;
  STAIR.wsurfs = STAIR.wsurfs.filter(s => s.dy || Math.max(s.ya, s.yb) < top + 0.01);
}
function setStairFloors(n) {
  ATTIC.y = floorY(n + 1); ATTIC.g.position.y = ATTIC.y;
  ATTIC.door.target = 0; ATTIC.door.v = 0; ATTIC.door.apply(0);
  stairCut(n);
  STAIR_CLIP.value = n < FLOORS ? floorY(n + 1) + 0.006 : 1e4;
  stairCap.visible = n < FLOORS; stairCap.position.y = floorY(n + 1) - 0.015;
  for (let k = 1; k <= FLOORS; k++) ELEV['cbm' + k].visible = k <= n;
  ELEV.queue = ELEV.queue.filter(k => k <= n);
}
function setStairNumbers(p) {
  for (let k = 1; k <= FLOORS; k++) for (const s of [-1, 1]) {
    const d = SDOORS[k][s], g = d.plate.getContext('2d'), n = aptNumber(p, k, s);
    g.fillStyle = '#c8a850'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#5a4010'; g.lineWidth = 4; g.strokeRect(3, 3, 122, 58);
    g.fillStyle = '#2a1a08'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 34);
    d.tex.needsUpdate = true;
  }
}
const aptNumber = (p, k, s) => (p - 1) * FLOORS * 2 + (k - 1) * 2 + (s < 0 ? 1 : 2);
function elevCall(k, inside) {
  if (k > secFloors()) return;
  if (!ELEV.queue.includes(k) && !(ELEV.state !== 'moving' && ELEV.at === k && ELEV.state !== 'closing' && ELEV.door > 0.5)) ELEV.queue.push(k);
  if (ELEV.state === 'closing' && ELEV.at === k) ELEV.state = 'opening';
  if (ELEV.state === 'open' && inside) ELEV.timer = Math.min(ELEV.timer, 1.2);
  if (ELEV.state === 'open' && ELEV.at === k) ELEV.timer = 5;
}
function updateElevator(dt, pl) {
  const E = ELEV;
  for (let k = 1; k <= FLOORS; k++) { const lit = E.queue.includes(k) ? 1.2 : 0; E['btn' + k].emissiveIntensity = lit; E['cb' + k].emissiveIntensity = lit * 0.8; }
  if (E.state === 'closed') {
    if (E.queue.length) { E.dest = E.queue.shift(); E.state = E.dest === E.at ? 'opening' : 'moving'; if (E.state === 'moving') loopSound('lift', true, { type: 'lowpass', f: 180, gain: 0.08 }); }
  } else if (E.state === 'moving') {
    const ty = floorY(E.dest), d = ty - E.y, st = E.speed * dt;
    if (Math.abs(d) <= st) { E.y = ty; E.at = E.dest; E.state = 'opening'; loopSound('lift', false); sfx('ding'); }
    else { E.y += Math.sign(d) * st; E.at = clamp(Math.round((E.y - F1) / FH) + 1, 1, FLOORS); }
  } else if (E.state === 'opening') {
    E.door = Math.min(1, E.door + dt * 1.1); if (E.door >= 1) { E.state = 'open'; E.timer = 5; sfx('slide'); E.queue = E.queue.filter(q => q !== E.at); }
  } else if (E.state === 'open') {
    E.timer -= dt;
    // someone standing in the doorway keeps the doors open
    if (pl && Math.abs(pl.x) < 0.5 && pl.z > -2.05 && pl.z < -1.5 && Math.abs(pl.y - E.y) < 1) E.timer = Math.max(E.timer, 0.8);
    if (E.timer <= 0) { E.state = 'closing'; sfx('slide'); }
  } else if (E.state === 'closing') {
    E.door = Math.max(0, E.door - dt * 1.1); if (E.door <= 0) E.state = 'closed';
  }
  E.cab.position.y = E.y;
  const o = ease(E.door) * 0.4;
  E.cd[0].position.x = -0.2 - o; E.cd[1].position.x = 0.2 + o;
  for (let k = 1; k <= FLOORS; k++) { const pr = E['ld' + k], oo = k === E.at && E.state !== 'moving' ? ease(E.door) * 0.44 : 0; pr[0].position.x = -0.225 - oo; pr[1].position.x = 0.225 + oo; }
}
// the player rides the cabin: returns true when standing inside it (local coords)
const inCabin = (pl) => Math.abs(pl.x) < 0.8 && pl.z > -3.4 && pl.z < -1.85 && Math.abs(pl.y - ELEV.y) < 0.6;
function updateStairLights(pl, t) {
  const nf = secFloors(), fk = clamp(Math.round((pl.y - F1) / FH) + 1, 1, nf + 1);
  stairLights[0].position.set(0, floorY(fk) + CEIL - 0.2, -0.3);
  const hk = clamp(pl.z > 2.5 ? Math.floor((pl.y - F1 + 0.7) / FH) + 1 : fk, 1, nf);
  stairLights[1].position.set(0, floorY(hk) + 1.4 + 2.2, 4.8);
  // the bulb on the 5th floor is about to die
  stairLights[0].intensity = fk === 5 && nf > 5 ? (Math.sin(t * 23) + Math.sin(t * 7.1) > 1.2 ? 0.2 : 2.2) : 4.5;
}
