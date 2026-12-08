// ===== the other rooms of the apartment (apartment-local coords, see 32_apartment.js) =====
const KIT = { burners: [], kettleT: 0, whistle: false, tapOn: false, sinkOn: false };
const BATH = { tapOn: false, level: 0.12, sinkOn: false };
const KIDS = {};

function buildHall(A) {
  plafond(A, 1.35, 0.5, 'hall', 4);
  lightSwitch(A, 0.2, 1.45, 1.12, Math.PI / 2, 'hall');
  lightSwitch(A, 2.5, 1.45, 1.17, -Math.PI / 2, 'wc');
  // coat rack with coats, hat shelf, felt boots
  const cr = group(0.8, 0, 1.3, Math.PI, A);
  box(1.0, 0.1, 0.02, M.walnut, 0, 1.72, 0.01, cr);
  box(1.0, 0.02, 0.26, M.walnut, 0, 1.95, 0.13, cr);
  for (let i = 0; i < 5; i++) cyl(0.008, 0.008, 0.08, M.brass, -0.4 + i * 0.2, 1.72, 0.05, cr, 6).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const c = rbox(0.34, rr(0.85, 1.0), 0.12, 0.05, M.coat[i], -0.36 + i * 0.24, 1.25, 0.12 + (i % 2) * 0.03, cr); c.rotation.z = rr(-0.05, 0.05); }
  rbox(0.22, 0.1, 0.22, 0.05, std({ color: 0x4a3a2a, roughness: 1 }), -0.25, 2.01, 0.12, cr);
  rbox(0.2, 0.12, 0.2, 0.06, std({ color: 0x6a6a72, roughness: 1 }), 0.2, 2.02, 0.12, cr);
  box(0.9, 0.3, 0.26, M.walnut, 0, 0.15, 0.13, cr);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const b = cyl(0.045, 0.05, 0.38, M.felt, -0.3 + i * 0.3 + s * 0.05, 0.49, 0.15, cr, 10); b.rotation.x = 0.1; }
  col(A, 0.25, 1.35, 0, 1.9, 0.98, 1.3);
  // mirror with a shelf, meter box, runner, doormat
  const mr = group(1.95, 0, -0.3, 0, A);
  box(0.5, 0.7, 0.02, M.walnut, 0, 1.55, 0.01, mr); box(0.44, 0.64, 0.005, M.mirror, 0, 1.55, 0.023, mr, { cast: false });
  box(0.5, 0.02, 0.14, M.walnut, 0, 1.18, 0.07, mr);
  rbox(0.16, 0.04, 0.05, 0.01, M.dark, -0.1, 1.21, 0.07, mr);
  const meter = group(0.2, 2.28, 0.55, Math.PI / 2, A);
  box(0.4, 0.35, 0.12, M.grey, 0, 0, 0.06, meter); box(0.12, 0.16, 0.01, std({ color: 0xe0e0d8 }), 0, 0.02, 0.125, meter);
  box(1.6, 0.004, 0.6, std({ color: 0x6a2a24, roughness: 1 }), 1.35, 0.003, 0.5, A, { cast: false });
  box(0.5, 0.01, 0.35, std({ color: 0x3a3a2a, roughness: 1 }), 0.5, 0.005, 0.55, A, { cast: false });
}

function buildWC(A) {
  const w = group(3.22, 0, 0.7, -Math.PI / 2, A); // local +z faces the door (-x)
  mesh(lathe([[0.1, 0], [0.12, 0], [0.11, 0.1], [0.08, 0.2], [0.17, 0.33], [0.19, 0.4], [0, 0.4]], 24), M.porcelain, 0, 0, 0.05, w).scale.z = 1.25;
  const seat = mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24), std({ color: 0x2a1a10, roughness: 0.4 }), 0, 0.42, 0.06, w); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.2;
  hinge(w, 0, 0.44, -0.12, (p) => { const l = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 24), std({ color: 0x2a1a10, roughness: 0.4 }), 0, 0.01, 0.18, p); l.scale.z = 1.15; }, -1.5, { axis: 'x', labels: [t('rooms.podnyat_kryshku'), t('rooms.opustit_kryshku')], sOpen: 'thud' });
  box(0.42, 0.24, 0.18, std({ color: 0x5a6a6a, roughness: 0.5 }), 0, 1.95, -0.2, w);
  cyl(0.02, 0.02, 1.55, M.metal, 0, 1.12, -0.25, w, 8);
  const chainG = group(0.15, 1.85, -0.1, 0, w);
  cyl(0.003, 0.003, 0.55, M.metal, 0, -0.27, 0, chainG, 4);
  const hnd = cyl(0.014, 0.012, 0.07, M.porcelain, 0, -0.58, 0, chainG, 8);
  dyn(chainG);
  tagIt([chainG], { label: () => t('rooms.smyt'), act: () => { sfx('flush'); KIT.flushT = 1.2; } });
  onFrame((dt) => { if (KIT.flushT > 0) { KIT.flushT -= dt; chainG.position.y = 1.85 - Math.sin(Math.min(1, KIT.flushT) * Math.PI) * 0.08; } });
  hnd.castShadow = false;
  col(A, 2.95, 3.5, 0, 0.45, 0.42, 0.98);
  const roll = group(3.49, 0.75, 0.25, -Math.PI / 2, A);
  cyl(0.055, 0.055, 0.1, M.paper, 0, 0, 0.07, roll, 14).rotation.z = Math.PI / 2;
  box(0.2, 0.26, 0.01, std({ map: canvasTex(64, 80, (g, ww, hh) => { g.fillStyle = '#ddd5bf'; g.fillRect(0, 0, ww, hh); g.fillStyle = 'rgba(40,40,40,.5)'; for (let y = 6; y < hh; y += 4) g.fillRect(4, y, ww - 8, 1.5); }), roughness: 1 }), 0.15, 0.3, 0.012, roll, { cast: false });
  plafond(A, 3.05, 0.5, 'wc', 3);
}

function buildKids(A) {
  plafond(A, 1.85, 3.3, 'kids', 5);
  lightSwitch(A, 2.42, 1.45, 1.4, 0, 'kids');
  const F = group(1.85, 0, 5.2, Math.PI, A);
  windowUnit(F); radiator(F, 0, 0.1, 9); curtainSet(F, { mat: M.curtainKids });
  // bed
  const bed = group(0.65, 0, 3.45, 0, A);
  box(0.86, 0.3, 2.0, M.pine, 0, 0.2, 0, bed); box(0.86, 0.7, 0.04, M.pine, 0, 0.35, -1.0, bed); box(0.86, 0.45, 0.04, M.pine, 0, 0.23, 1.0, bed);
  rbox(0.8, 0.14, 1.94, 0.04, M.sheet, 0, 0.42, 0, bed);
  rbox(0.84, 0.06, 1.3, 0.03, std({ color: 0x3a5a8a, roughness: 1 }), 0, 0.5, 0.3, bed);
  rbox(0.55, 0.12, 0.35, 0.05, M.sheet, 0, 0.55, -0.75, bed);
  const bear = group(0.1, 0.56, -0.5, 0.3, bed), bm = std({ color: 0x8a5a2a, roughness: 1 });
  sph(0.09, bm, 0, 0.1, 0, bear); sph(0.065, bm, 0, 0.24, 0.02, bear); for (const s of [-1, 1]) { sph(0.025, bm, s * 0.05, 0.3, 0.02, bear); sph(0.035, bm, s * 0.08, 0.05, 0.06, bear); }
  sph(0.012, M.dark, 0, 0.24, 0.08, bear);
  col(A, 0.2, 1.1, 0, 0.6, 2.43, 4.48);
  // desk, lamp, globe
  const desk = group(3.2, 0, 4.25, -Math.PI / 2, A);
  box(1.15, 0.03, 0.6, M.oak, 0, 0.72, 0, desk);
  for (const x of [-0.54, 0.54]) box(0.03, 0.71, 0.55, M.oak, x, 0.355, 0, desk);
  slider(desk, 0.25, 0.6, -0.28, (p) => { bnd(-0.24, 0.24, 0, 0.1, -0.02, 0, M.oak, p); bnd(-0.22, 0.22, 0.01, 0.09, -0.5, -0.02, M.pine, p, { cast: false }); box(0.1, 0.015, 0.015, M.brass, 0, 0.05, -0.03, p); }, 0, 0, -0.3);
  const lampM = std({ color: 0x2a6a4a, roughness: 0.4, emissive: 0xffe0a0, emissiveIntensity: 0 });
  const DL = roomLight('desklamp'); DL.emis.push({ m: lampM, lo: 0, hi: 0.6 });
  const lamp = group(-0.35, 0.735, 0.1, 0.4, desk);
  cyl(0.07, 0.08, 0.02, M.dark, 0, 0.01, 0, lamp, 16); cyl(0.008, 0.008, 0.35, M.chrome, 0, 0.18, 0, lamp, 6);
  const sh = mesh(new THREE.ConeGeometry(0.09, 0.13, 20, 1, true), lampM, 0, 0.36, -0.06, lamp); sh.rotation.x = -0.5;
  const lb = std({ color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: 0 }); DL.emis.push({ m: lb, lo: 0, hi: 3 }); sph(0.025, lb, 0, 0.33, -0.05, lamp, { cast: false });
  pointLight(lamp, 0, 0.25, -0.1, 'desklamp', 1.2, 0xffe2a8, 3);
  tagIt(lamp, { label: () => rooms.desklamp.on ? t('rooms.vyklyuchit_lampu') : t('rooms.vklyuchit_lampu'), act: () => setRoom('desklamp') });
  const globe = group(0.3, 0.735, 0.05, 0, desk);
  cyl(0.05, 0.06, 0.02, M.dark, 0, 0.01, 0, globe, 16); cyl(0.005, 0.005, 0.12, M.brass, 0, 0.07, 0, globe, 6);
  const gtex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#3a6aa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8b070'; for (let i = 0; i < 18; i++) { g.beginPath(); g.ellipse(rnd() * w, rr(20, 108), rr(8, 30), rr(6, 20), rnd() * 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(255,255,255,.3)'; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
  const ball = dyn(mesh(new THREE.SphereGeometry(0.1, 24, 16), std({ map: gtex, roughness: 0.4 }), 0, 0.2, 0, globe)); ball.rotation.z = 0.4;
  let spin = 0; tagIt(ball, { label: () => t('rooms.krutanut_globus'), act: () => { spin = 8; sfx('drawer'); } });
  onFrame((dt) => { if (spin > 0.01) { ball.rotation.y += spin * dt; spin *= Math.exp(-dt * 0.8); } });
  for (let i = 0; i < 3; i++) box(0.21, 0.015, 0.29, std({ color: [0x2a4a8a, 0x8a2a2a, 0x2a6a3a][i], roughness: 0.8 }), -0.05 + i * 0.01, 0.745 + i * 0.016, -0.05, desk);
  cyl(0.03, 0.03, 0.09, std({ color: 0x8a2a2a }), 0.48, 0.78, 0.15, desk, 12);
  col(A, 2.9, 3.5, 0, 0.75, 3.67, 4.83);
  chair(A, 2.55, 4.25, Math.PI / 2, M.pine);
  // wardrobe, shelf, poster, rug, toys
  const wr = cabinet(A, 3.22, 0, 2.15, -Math.PI / 2, 1.0, 1.9, 0.54, { mat: M.pine, shelves: [1.55] });
  cyl(0.01, 0.01, 0.95, M.chrome, 0, 1.45, 0, wr.g, 8).rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) rbox(0.04, rr(0.6, 0.85), 0.36, 0.02, [M.coat[i % 4], std({ color: 0xc83a3a })][i % 2], -0.35 + i * 0.16, 1.05, 0, wr.g);
  const shelfG = group(0.2, 0, 3.35, Math.PI / 2, A);
  box(1.1, 0.02, 0.2, M.pine, 0, 1.45, 0.1, shelfG); bookRow(shelfG, -0.55, 0.3, 1.46, 0.01, 0.22, 0.18);
  const rk = group(0.42, 1.46, 0.1, 0, shelfG);
  cyl(0.03, 0.03, 0.3, std({ color: 0xd8d8d8, metalness: 0.5, roughness: 0.3 }), 0, 0.15, 0, rk, 12);
  mesh(new THREE.ConeGeometry(0.03, 0.09, 12), M.red, 0, 0.345, 0, rk);
  for (let i = 0; i < 3; i++) { const f = box(0.004, 0.08, 0.05, M.red, Math.cos(i * 2.1) * 0.03, 0.04, Math.sin(i * 2.1) * 0.03, rk); f.rotation.y = -i * 2.1; }
  framePic(A, 3.5 - 0.005, 1.6, 3.2, -Math.PI / 2, 0.5, 0.7, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1030'); gr.addColorStop(1, '#2a3a7a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * w, rnd() * h * 0.7, 1.5, 1.5);
    g.fillStyle = '#c8302a'; g.beginPath(); g.moveTo(w / 2, h * 0.2); g.lineTo(w / 2 + 12, h * 0.45); g.lineTo(w / 2 + 12, h * 0.7); g.lineTo(w / 2 - 12, h * 0.7); g.lineTo(w / 2 - 12, h * 0.45); g.fill();
    g.fillStyle = '#ffb040'; g.beginPath(); g.moveTo(w / 2 - 9, h * 0.7); g.lineTo(w / 2, h * 0.86); g.lineTo(w / 2 + 9, h * 0.7); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.fillText(t('rooms.kosmos'), w / 2, h - 10);
  });
  mesh(new THREE.PlaneGeometry(1.6, 1.2).rotateX(-Math.PI / 2), M.rugKids, 1.9, 0.004, 3.3, A, { cast: false });
  const car = group(2.2, 0, 3.0, 0.7, A), cm = std({ color: 0x2a7ad0, roughness: 0.3 });
  rbox(0.2, 0.06, 0.1, 0.02, cm, 0, 0.05, 0, car); rbox(0.1, 0.05, 0.09, 0.02, cm, -0.02, 0.1, 0, car);
  for (const [x, z] of [[-0.06, 0.05], [0.06, 0.05], [-0.06, -0.05], [0.06, -0.05]]) cyl(0.022, 0.022, 0.015, M.rubber, x, 0.022, z, car, 10).rotation.x = Math.PI / 2;
  // a ball you can kick around the room
  const bt = canvasTex(128, 64, (g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = ['#d83a2a', '#f0e0a0', '#2a6ad0'][i % 3]; g.fillRect(i * w / 6, 0, w / 6, h); } });
  KIDS.ball = dyn(mesh(new THREE.SphereGeometry(0.11, 24, 16), std({ map: bt, roughness: 0.5 }), 1.6, 0.11, 2.9, A));
  KIDS.bv = new THREE.Vector2(); KIDS.bounds = [0.35, 3.3, 1.55, 5.05];
}

function buildBedroom(A) {
  smallChandelier(A, 1.7, -3.35, 'bed', 6);
  lightSwitch(A, 2.05, 1.45, -1.5, Math.PI, 'bed');
  const F = group(1.7, 0, -5.2, 0, A);
  windowUnit(F); radiator(F, 0, 0.1, 9); curtainSet(F, { mat: M.curtainBed });
  const bed = group(1.12, 0, -3.2, Math.PI / 2, A); // head at -z local -> x=0.2
  box(1.62, 1.0, 0.06, M.walnut, 0, 0.5, -0.93, bed); box(1.62, 0.55, 0.05, M.walnut, 0, 0.28, 0.93, bed);
  box(1.58, 0.3, 1.86, M.walnut, 0, 0.22, 0, bed);
  rbox(1.54, 0.18, 1.82, 0.05, M.sheet, 0, 0.45, 0, bed);
  rbox(1.62, 0.08, 1.5, 0.03, M.bedspread, 0, 0.56, 0.18, bed);
  for (let i = 0; i < 3; i++) { const s = 0.62 - i * 0.13; rbox(s, 0.13, s * 0.75, 0.06, M.sheet, 0, 0.62 + i * 0.12, -0.62 + i * 0.03, bed); }
  mesh(new THREE.PlaneGeometry(0.5, 0.32), M.doily, 0, 0.99, -0.57, bed, { cast: false }).rotation.x = -0.3;
  col(A, 0.2, 2.08, 0, 0.7, -4.02, -2.38);
  for (const z of [-4.25, -2.15]) { const n = drawers(A, 0.42, 0, z, Math.PI / 2, 0.4, 0.5, 0.38, 2); doily(n, 0, 0.502, 0, 0.14); }
  const alarm = group(0.42, 0.5, -2.1, Math.PI / 2, A);
  cyl(0.05, 0.05, 0.03, M.red, 0, 0.07, 0, alarm, 20).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) sph(0.02, M.chrome, s * 0.03, 0.125, 0, alarm);
  tagIt(alarm, { label: () => t('rooms.zavesti_budilnik'), act: () => { for (let i = 0; i < 8; i++) tone(2600, 0.06, 0.12, 'square', i * 0.09); } });
  const wr = cabinet(A, 2.92, 0, -3.4, -Math.PI / 2, 1.4, 2.0, 0.56, { shelves: [1.7] });
  cyl(0.01, 0.01, 1.35, M.chrome, 0, 1.6, 0, wr.g, 8).rotation.z = Math.PI / 2;
  for (let i = 0; i < 7; i++) rbox(0.05, rr(0.7, 1.2), 0.4, 0.02, M.coat[i % 4], -0.55 + i * 0.18, 1.6 - 0.55, 0, wr.g);
  // dressing table with folding mirrors
  const tr = group(2.85, 0, -4.98, 0, A);
  box(0.6, 0.04, 0.42, M.walnut, 0, 0.72, 0, tr); box(0.56, 0.68, 0.38, M.walnut, 0, 0.36, 0, tr);
  box(0.32, 0.6, 0.02, M.walnut, 0, 1.06, -0.17, tr); box(0.29, 0.56, 0.005, M.mirror, 0, 1.06, -0.157, tr, { cast: false });
  for (const s of [-1, 1]) hinge(tr, s * 0.16, 0.8, -0.17, (p) => { bnd(s > 0 ? 0 : -0.16, s > 0 ? 0.16 : 0, 0, 0.5, -0.01, 0.01, M.walnut, p); bnd(s > 0 ? 0.01 : -0.15, s > 0 ? 0.15 : -0.01, 0.02, 0.48, 0.01, 0.014, M.mirror, p, { cast: false }); }, -s * 0.7, { labels: [t('rooms.raskryt_zerkalo'), t('rooms.slozhit_zerkalo')], sOpen: 'latch' });
  for (let i = 0; i < 3; i++) mesh(lathe([[0, 0], [0.02, 0], [0.02, 0.06], [0.006, 0.08], [0.006, 0.1]], 12), std({ color: [0xc8a0d0, 0x80c0b0, 0xe0b070][i], transparent: true, opacity: 0.7 }), -0.15 + i * 0.12, 0.74, 0.08, tr, { cast: false });
  col(A, 2.53, 3.2, 0, 1.4, -5.2, -4.75);
  const rug = mesh(new THREE.PlaneGeometry(1.8, 1.25), M.rugBed, 0.205, 1.55, -3.2, A, { cast: false }); rug.rotation.y = Math.PI / 2;
  mesh(new THREE.PlaneGeometry(1.4, 1.0).rotateX(-Math.PI / 2), M.rugFloor, 1.75, 0.004, -2.2, A, { cast: false });
}

function buildBath(A) {
  plafond(A, 4.1, -2.4, 'bath', 3.5);
  lightSwitch(A, 4.3, 1.45, -1.4, 0, 'bath');
  // bathtub with a tap and a rising water surface
  const tub = group(4.1, 0, -3.05, 0, A);
  rbox(1.56, 0.56, 0.7, 0.06, M.enamel, 0, 0.28, 0, tub);
  for (const [w, d, x, z] of [[1.5, 0.03, 0, 0.32], [1.5, 0.03, 0, -0.32], [0.03, 0.66, 0.74, 0], [0.03, 0.66, -0.74, 0]]) box(w, 0.04, d, M.porcelain, x, 0.58, z, tub);
  box(1.44, 0.4, 0.58, std({ color: 0xffffff, roughness: 0.1 }), 0, 0.37, 0, tub, { cast: false });
  BATH.water = dyn(mesh(new THREE.PlaneGeometry(1.42, 0.56).rotateX(-Math.PI / 2), M.water, 0, BATH.level, 0, tub, { cast: false }));
  const tap = group(0, 0.85, -0.33, 0, tub);
  box(0.24, 0.04, 0.04, M.chrome, 0, 0, 0.02, tap); cyl(0.012, 0.012, 0.16, M.chrome, 0, -0.02, 0.1, tap, 8).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const k = cyl(0.025, 0.025, 0.03, std({ color: s < 0 ? 0x2a6ad0 : 0xd03a2a }), s * 0.1, 0.03, 0.03, tap, 10); k.castShadow = false; }
  BATH.stream = dyn(mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.5, 8, 1, true), M.water, 0, -0.27, 0.18, tap, { cast: false }));
  BATH.stream.visible = false;
  tagIt(tap, { label: () => BATH.tapOn ? t('rooms.zakryt_kran') : t('rooms.otkryt_kran'), act: () => { BATH.tapOn = !BATH.tapOn; sfx('latch'); } });
  const plug = group(0.62, 0.6, 0, 0, tub);
  cyl(0.003, 0.003, 0.18, M.chrome, 0, -0.08, 0, plug, 4); cyl(0.02, 0.02, 0.012, M.rubber, 0, -0.18, 0, plug, 10);
  tagIt(plug, { label: () => t('rooms.vydernut_probku'), act: () => { BATH.drain = 4; sfx('drawer'); } });
  col(A, 3.32, 4.88, 0, 0.6, -3.4, -2.7);
  // washbasin, mirror cabinet, machine, basin on the wall
  const sk = group(3.3, 0, -2.05, Math.PI / 2, A);
  mesh(lathe([[0, 0], [0.04, 0], [0.18, 0.12], [0.2, 0.14], [0.19, 0.15], [0, 0.15]], 24), M.porcelain, 0, 0.7, 0.22, sk).scale.z = 0.75;
  cyl(0.05, 0.08, 0.7, M.porcelain, 0, 0.35, 0.2, sk, 16);
  const st = group(0, 0.95, 0.05, 0, sk);
  cyl(0.01, 0.01, 0.12, M.chrome, 0, 0, 0.06, st, 8).rotation.x = Math.PI / 2;
  BATH.sinkStream = dyn(mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.13, 8, 1, true), M.water, 0, -0.07, 0.11, st, { cast: false })); BATH.sinkStream.visible = false;
  tagIt(st, { label: () => BATH.sinkOn ? t('rooms.zakryt_kran') : t('rooms.otkryt_kran'), act: () => { BATH.sinkOn = !BATH.sinkOn; sfx('latch'); } });
  const mc = cabinet(sk, 0, 1.25, 0.08, 0, 0.45, 0.55, 0.14, { doors: 1, shelves: [0.27], col: false });
  mc.doors[0].it.label = () => mc.doors[0].target ? t('rooms.zakryt_shkafchik') : t('rooms.otkryt_shkafchik');
  box(0.4, 0.5, 0.004, M.mirror, 0, 1.25 + 0.275, 0.165, sk, { cast: false }).userData.keep = true;
  for (let i = 0; i < 3; i++) cyl(0.02, 0.02, 0.1, std({ color: [0xe0c040, 0x40a0c0, 0xe06040][i] }), -0.12 + i * 0.08, 1.33, 0.06, mc.g, 10);
  col(A, 3.3, 3.72, 0, 1.0, -2.3, -1.8);
  const wm = group(4.65, 0, -1.85, 0, A);
  cyl(0.2, 0.2, 0.62, M.enamel, 0, 0.31, 0, wm, 24); cyl(0.17, 0.17, 0.02, std({ color: 0x5a8ab0 }), 0, 0.63, 0, wm, 24);
  col(A, 4.45, 4.85, 0, 0.65, -2.05, -1.65);
  const basin = group(4.885, 1.55, -2.2, -Math.PI / 2, A);
  mesh(lathe([[0, 0], [0.18, 0], [0.24, 0.1], [0.25, 0.11]], 24), std({ color: 0xa8acb0, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }), 0, 0, 0.12, basin).rotation.x = Math.PI / 2;
  rbox(0.35, 0.5, 0.03, 0.01, std({ color: 0xc84a4a, roughness: 1 }), 0.0, -0.45, 0.02, group(4.885, 1.4, -2.9, -Math.PI / 2, A));
  // small window into the kitchen
  const sw = group(4.95, 2.0, -2.3, Math.PI / 2, A);
  for (const [w, h, x, y] of [[0.62, 0.04, 0, 0.25], [0.62, 0.04, 0, -0.25], [0.04, 0.5, 0.3, 0], [0.04, 0.5, -0.3, 0]]) box(w, h, 0.1, M.paint, x, y, 0, sw);
  mesh(new THREE.PlaneGeometry(0.56, 0.46), M.glass, 0, 0, 0, sw, { cast: false, recv: false });
  cyl(0.02, 0.02, CEIL, M.metal, 3.38, CEIL / 2, -3.32, A, 8);
}

function buildKitchen(A) {
  pendant(A, 6.4, -2.75, 'kit', 6);
  lightSwitch(A, 5.8, 1.45, -1.5, Math.PI, 'kit');
  const F = group(6.8, 0, -4.0, 0, A);
  windowUnit(F, { w: 1.4, outside: false, depth: 0.1 }); radiator(F, 0, 0.1, 9);
  cyl(0.014, 0.014, 1.6, M.walnut, -0.2, 2.47, 0.2, F, 8).rotation.z = Math.PI / 2;
  curtain(F, 0.7, 0.8, -0.35, 2.46, 0.18, M.tulle, 0.015, 40, 0.02, false); curtain(F, 0.7, 0.8, 0.35, 2.46, 0.18, M.tulle, 0.015, 40, 0.02, false);
  // counter run along the far wall, local +z faces the room (-x)
  const K = group(7.5, 0, -2.9, -Math.PI / 2, A); // local x = world z (reversed)
  const top = std({ color: 0xd8d0c0, roughness: 0.4 });
  cabinet(K, -0.8, 0, 0, 0, 0.5, 0.82, 0.58, { mat: M.enamel, doors: 1 });
  box(0.52, 0.03, 0.6, top, -0.8, 0.835, 0, K);
  // gas stove with burners, oven
  const sv = group(-0.25, 0, 0, 0, K);
  rbox(0.5, 0.85, 0.58, 0.02, M.enamel, 0, 0.425, 0, sv);
  box(0.48, 0.01, 0.55, std({ color: 0x2a2a2a, roughness: 0.6 }), 0, 0.855, 0, sv);
  const bpos = [[-0.12, -0.13], [0.12, -0.13], [-0.12, 0.12], [0.12, 0.12]];
  bpos.forEach(([x, z], i) => {
    const r = mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 18), M.dark, x, 0.865, z, sv); r.rotation.x = Math.PI / 2;
    for (let k = 0; k < 4; k++) { const b = box(0.13, 0.012, 0.012, M.dark, x, 0.875, z, sv); b.rotation.y = k * Math.PI / 4; }
    const fl = dyn(group(x, 0.875, z, 0, sv)); fl.visible = false;
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; mesh(new THREE.ConeGeometry(0.008, 0.035, 5), M.flame, Math.cos(a) * 0.045, 0.012, Math.sin(a) * 0.045, fl, { cast: false, recv: false }); }
    const kn = cyl(0.02, 0.02, 0.025, M.ivory, -0.18 + i * 0.12, 0.76, 0.3, sv, 12); kn.rotation.x = Math.PI / 2;
    const B = { on: false, fl, kn };
    const pk = mesh(new THREE.BoxGeometry(0.11, 0.1, 0.1), M.dark, -0.18 + i * 0.12, 0.76, 0.3, sv); pk.visible = false;
    tagIt([kn, pk], { label: () => B.on ? t('rooms.vyklyuchit_konforku') : t('rooms.zazhech_konforku'), act: () => { B.on = !B.on; fl.visible = B.on; kn.rotation.z = B.on ? 1.2 : 0; sfx(B.on ? 'ignite' : 'click'); } });
    dyn(kn); KIT.burners.push(B);
  });
  hinge(sv, -0.22, 0.08, 0.29, (p) => { bnd(0, 0.44, 0, 0.55, 0, 0.02, M.enamel, p); mesh(new THREE.PlaneGeometry(0.3, 0.25), std({ color: 0x1a1a1a, roughness: 0.1 }), 0.22, 0.3, 0.021, p, { cast: false }); box(0.3, 0.02, 0.03, M.chrome, 0.22, 0.5, 0.035, p); }, 0, { axis: 'x', labels: [t('rooms.otkryt_duhovku'), t('rooms.zakryt_duhovku')], sOpen: 'drawer', sClose: 'thud' });
  // swap oven to rotate down around its bottom edge
  const ovP = sv.children[sv.children.length - 1];
  const ovM = movers[movers.length - 1]; ovM.apply = (v) => { ovP.rotation.z = 0; ovP.rotation.x = v * 1.4; };
  ovP.position.set(-0.22, 0.08, 0.29);
  // kettle and pot
  const ket = group(-0.12, 0.875, -0.13, 0.5, sv);
  mesh(lathe([[0, 0], [0.09, 0], [0.1, 0.04], [0.095, 0.12], [0.05, 0.16], [0.02, 0.17], [0, 0.17]], 20), std({ color: 0xd84a2a, roughness: 0.3 }), 0, 0, 0, ket);
  const sp = cyl(0.012, 0.02, 0.12, std({ color: 0xd84a2a, roughness: 0.3 }), 0.12, 0.08, 0, ket, 8); sp.rotation.z = -1.0;
  mesh(new THREE.TorusGeometry(0.06, 0.008, 6, 16, Math.PI), M.dark, 0, 0.18, 0, ket);
  KIT.steam = dyn(new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })));
  KIT.steam.position.set(0.18, 0.2, 0); KIT.steam.scale.set(0.25, 0.25, 1); ket.add(KIT.steam);
  const pot = group(0.12, 0.875, 0.12, 0, sv);
  mesh(lathe([[0, 0], [0.1, 0], [0.105, 0.13], [0.1, 0.13], [0.095, 0.01], [0, 0.01]], 20), std({ color: 0xe8e0d0, roughness: 0.3, side: THREE.DoubleSide }), 0, 0, 0, pot);
  // sink unit with tap
  cabinet(K, 0.3, 0, 0, 0, 0.56, 0.82, 0.58, { mat: M.enamel, doors: 2 });
  box(0.58, 0.03, 0.6, top, 0.3, 0.835, 0, K);
  box(0.42, 0.005, 0.36, std({ color: 0xaab0b8, metalness: 0.8, roughness: 0.25 }), 0.3, 0.852, 0.02, K, { cast: false });
  const kt = group(0.3, 0.86, -0.24, 0, K);
  cyl(0.012, 0.012, 0.3, M.chrome, 0, 0.15, 0, kt, 8); cyl(0.01, 0.01, 0.2, M.chrome, 0, 0.3, 0.1, kt, 8).rotation.x = Math.PI / 2;
  KIT.stream = dyn(mesh(new THREE.CylinderGeometry(0.007, 0.01, 0.28, 8, 1, true), M.water, 0, 0.16, 0.2, kt, { cast: false })); KIT.stream.visible = false;
  tagIt(kt, { label: () => KIT.tapOn ? t('rooms.zakryt_kran') : t('rooms.otkryt_kran'), act: () => { KIT.tapOn = !KIT.tapOn; sfx('latch'); } });
  // fridge with a light inside
  const fr = group(0.83, 0, -0.03, 0, K);
  rbox(0.6, 1.5, 0.58, 0.06, M.enamel, 0, 0.75, -0.01, fr);
  box(0.52, 1.35, 0.48, std({ color: 0xf8f8f8, emissive: 0xfff6e0, emissiveIntensity: 0.0 }), 0, 0.78, 0.01, fr, { cast: false });
  KIT.fridgeIn = fr.children[fr.children.length - 1].material;
  for (const y of [0.45, 0.85, 1.15]) box(0.5, 0.01, 0.45, M.glass, 0, y, 0.02, fr, { cast: false });
  for (let i = 0; i < 3; i++) { cyl(0.03, 0.03, 0.2, std({ color: 0xf4f4f4, roughness: 0.2 }), -0.15 + i * 0.07, 0.96, 0.05, fr, 10); cyl(0.031, 0.031, 0.02, std({ color: 0x2a8a3a }), -0.15 + i * 0.07, 1.07, 0.05, fr, 10); }
  rbox(0.3, 0.08, 0.08, 0.03, std({ color: 0xa84a4a, roughness: 0.6 }), 0.05, 0.5, 0.05, fr);
  for (let i = 0; i < 6; i++) sph(0.022, std({ color: 0xf0e6d0 }), -0.18 + (i % 3) * 0.05, 1.18, -0.05 + Math.floor(i / 3) * 0.05, fr);
  const fd = hinge(fr, 0.3, 0.02, 0.28, (p) => { rbox(0.6, 1.46, 0.06, 0.03, M.enamel, -0.3, 0.73, 0.03, p); box(0.04, 0.3, 0.05, M.chrome, -0.54, 0.95, 0.08, p); box(0.25, 0.04, 0.01, M.chrome, -0.3, 1.3, 0.062, p); }, 1.7, { labels: [t('rooms.otkryt_holodilnik'), t('rooms.zakryt_holodilnik')], sOpen: 'drawer', sClose: 'thud' });
  onFrame(() => { KIT.fridgeIn.emissiveIntensity = fd.v * 0.9; if (fd.v > 0.1) loopSound('fridge', true, { f: 120, type: 'lowpass', gain: 0.04 }); else loopSound('fridge', false); });
  col(A, 7.15, 7.8, 0, 1.6, -3.98, -1.7);
  // wall cabinets and gas pipe
  for (const x of [-0.6, 0.15]) cabinet(K, x, 1.5, -0.13, 0, 0.7, 0.62, 0.32, { mat: M.enamel, doors: 2, shelves: [0.3], col: false });
  for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 20), M.porcelain, -0.75 + i * 0.01, 1.52 + i * 0.012, -0.13, K);
  cyl(0.012, 0.012, 2.3, std({ color: 0xd8b030, roughness: 0.5 }), 0.05, 1.2, -0.27, K, 8).rotation.z = Math.PI / 2;
  // table, stools, little things
  const tb = group(5.45, 0, -2.85, 0, A);
  box(0.8, 0.035, 1.0, M.oilcloth, 0, 0.74, 0, tb);
  for (const [x, z] of [[-0.36, -0.46], [0.36, -0.46], [-0.36, 0.46], [0.36, 0.46]]) cyl(0.022, 0.02, 0.72, M.pine, x, 0.36, z, tb, 8);
  mesh(lathe([[0, 0], [0.12, 0], [0.15, 0.08], [0.14, 0.08], [0.11, 0.01], [0, 0.01]], 20), std({ color: 0x8a6a3a, roughness: 0.9, side: THREE.DoubleSide }), 0.1, 0.758, 0.2, tb);
  for (let i = 0; i < 3; i++) rbox(0.07, 0.04, 0.12, 0.02, std({ color: 0xc89a5a }), 0.06 + i * 0.05, 0.79, 0.2, tb).rotation.y = i;
  for (const [x, z] of [[-0.2, -0.25], [0.15, -0.3]]) { mesh(lathe([[0, 0], [0.03, 0], [0.04, 0.08], [0, 0.08]], 16), M.porcelain, x, 0.758, z, tb); }
  col(A, 5.05, 5.85, 0, 0.78, -3.35, -2.35);
  stool(A, 6.15, -2.6); stool(A, 5.45, -2.05);
  // radio point on the wall with a tiny melody
  const rt = group(5.0, 1.65, -3.6, Math.PI / 2, A);
  rbox(0.2, 0.15, 0.08, 0.02, std({ color: 0x8a6a4a, roughness: 0.6 }), 0, 0, 0.04, rt);
  box(0.14, 0.09, 0.005, std({ color: 0x4a3a2a }), 0, 0, 0.081, rt);
  tagIt(rt, { label: () => KIT.radio ? t('rooms.vyklyuchit_radiotochku') : t('rooms.vklyuchit_radiotochku'), act: () => { KIT.radio = !KIT.radio; sfx('click'); KIT.radioT = 0; } });
  // pendulum wall clock
  const hc = group(5.0, 1.85, -1.85, Math.PI / 2, A);
  box(0.2, 0.24, 0.06, M.walnut, 0, 0, 0.03, hc); mesh(new THREE.CircleGeometry(0.075, 24), M.ivory, 0, 0.02, 0.061, hc);
  KIT.pend = dyn(group(0, -0.12, 0.065, 0, hc)); cyl(0.003, 0.003, 0.35, M.brass, 0, -0.17, 0, KIT.pend, 4); cyl(0.035, 0.035, 0.01, M.brass, 0, -0.36, 0, KIT.pend, 16).rotation.x = Math.PI / 2;
  const cal = group(5.0, 1.55, -3.05, Math.PI / 2, A);
  mesh(new THREE.PlaneGeometry(0.22, 0.3), std({ roughness: 1, map: canvasTex(96, 128, (g, w, h) => { g.fillStyle = '#f2eee2'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a5a9a'; g.fillRect(0, 0, w, 40); g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('1979', w / 2, 26); g.fillStyle = '#444'; for (let y = 50; y < h - 6; y += 10) for (let x = 8; x < w - 8; x += 12) g.fillRect(x, y, 7, 5); }) }), 0, 0, 0.003, cal, { cast: false });
  // balcony door to the loggia
  door(A, { axis: 'x', c: -4.05, t: 0.1, a0: 5.3, a1: 6.0, h: 2.1, swing: 1, hinge: 'a0', glass: true, mat: M.paint, frame: M.paint });
  cyl(0.02, 0.02, CEIL, M.metal, 7.72, CEIL / 2, -1.58, A, 8);
}

function buildCorridor(A) {
  plafond(A, 2.0, -0.9, 'corr', 3.5); plafond(A, 5.5, -0.9, 'corr', 3.5);
  lightSwitch(A, 1.62, 1.45, -0.4, Math.PI, 'corr');
  box(6.8, 0.004, 0.6, std({ color: 0x5a3a5a, roughness: 1 }), 4.0, 0.003, -0.9, A, { cast: false });
  // mezzanine cupboard over the end of the corridor
  const an = group(7.4, 2.05, -0.9, -Math.PI / 2, A);
  bnd(-0.5, 0.5, 0, 0.55, -0.4, 0.38, M.walnut, an);
  for (const [hx, sg] of [[-0.5, 1], [0.5, -1]]) hinge(an, hx, 0.02, 0.39, (p) => { bnd(sg > 0 ? 0 : -0.5, sg > 0 ? 0.5 : 0, 0, 0.5, 0, 0.02, M.walnut, p); box(0.012, 0.08, 0.02, M.brass, sg * 0.45, 0.25, 0.03, p); }, -sg * 1.5, { speed: 2.4, sOpen: 'drawer', sClose: 'latch', labels: [t('rooms.otkryt_antresol'), t('rooms.zakryt_antresol')] });
  const shoe = group(1.0, 0, -1.25, 0, A);
  box(0.7, 0.35, 0.28, M.walnut, 0, 0.175, 0, shoe);
  for (let i = 0; i < 3; i++) rbox(0.1, 0.08, 0.26, 0.04, M.felt, -0.2 + i * 0.2, 0.39, 0, shoe);
  col(A, 0.65, 1.35, 0, 0.4, -1.4, -1.1);
}

function buildLoggia(A) {
  bnd(5.0, 7.8, 0, 1.0, -5.5, -5.4, M.concreteWall, A);
  bnd(4.98, 7.82, 1.0, 1.06, -5.52, -5.38, M.walnut, A);
  col(A, 5.0, 7.8, 0, 1.06, -5.52, -5.38);
  box(2.75, 0.04, 0.6, M.snow, 6.4, 0.02, -5.15, A, { cast: false });
  for (let i = 0; i < 5; i++) { const s = sph(0.25, M.snow, rr(5.2, 7.6), -0.12, rr(-5.35, -5.0), A); s.scale.set(rr(1, 2), 0.6, 1); }
  for (const x of [7.6, 7.68]) { const s = box(0.07, 1.8, 0.02, std({ color: 0xc83a2a, roughness: 0.5 }), x, 0.9, -4.45, A); s.rotation.x = 0.1; }
  const sl = group(5.6, 0, -4.7, 0.3, A); box(0.36, 0.03, 0.8, M.pine, 0, 0.22, 0, sl);
  for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.35, 0.012, 6, 20, Math.PI), M.metal, s * 0.16, 0.2, 0, sl); r.rotation.y = Math.PI / 2; r.rotation.z = Math.PI; }
  const sh = group(7.7, 0, -4.9, -Math.PI / 2, A);
  box(0.5, 0.02, 0.2, M.pine, 0, 0.8, 0.1, sh); box(0.5, 0.02, 0.2, M.pine, 0, 1.2, 0.1, sh);
  for (let i = 0; i < 6; i++) { const y = i < 3 ? 0.81 : 1.21; cyl(0.045, 0.045, 0.16, std({ color: [0xb83a2a, 0x8aa040, 0xd8902a][i % 3], transparent: true, opacity: 0.85 }), -0.16 + (i % 3) * 0.15, y + 0.08, 0.1, sh, 12); }
  cyl(0.003, 0.003, 2.7, std({ color: 0xdddddd }), 6.4, 2.3, -5.0, A, 4).rotation.z = Math.PI / 2;
  const shirt = rbox(0.4, 0.5, 0.03, 0.02, std({ color: 0xe8e8ff, roughness: 1 }), 6.0, 2.03, -5.0, A); shirt.rotation.y = 0.1;
  col(A, 7.5, 7.8, 0, 1.4, -5.4, -4.3);
}

function updateApartmentDevices(dt, t, pLocal) {
  // kettle whistles after boiling on the back-left burner
  const b0 = KIT.burners[0];
  if (b0 && b0.on) KIT.kettleT += dt; else KIT.kettleT = Math.max(0, KIT.kettleT - dt * 2);
  const boil = KIT.kettleT > 12;
  if (boil !== KIT.whistle) { KIT.whistle = boil; loopSound('kettle', boil, { osc: 'sine', f: 2100, vib: 6, gain: 0.05 }); }
  if (KIT.steam) { KIT.steam.material.opacity = boil ? 0.35 + 0.15 * Math.sin(t * 9) : 0; KIT.steam.position.y = 0.2 + (t * 0.3 % 0.15); }
  const anyFlame = KIT.burners.some(b => b.on);
  loopSound('gas', anyFlame, { f: 2500, q: 0.5, gain: 0.025 });
  for (const b of KIT.burners) if (b.on) b.fl.scale.set(1, 0.8 + Math.random() * 0.5, 1);
  KIT.stream.visible = KIT.tapOn; BATH.stream.visible = BATH.tapOn; BATH.sinkStream.visible = BATH.sinkOn;
  loopSound('water', KIT.tapOn || BATH.tapOn || BATH.sinkOn, { f: 900, q: 0.4, gain: 0.07 });
  if (BATH.tapOn) BATH.level = Math.min(0.54, BATH.level + dt * 0.006);
  if (BATH.drain > 0) { BATH.drain -= dt; BATH.level = Math.max(0.1, BATH.level - dt * 0.03); if (BATH.drain <= 0) BATH.drain = 0; }
  BATH.water.position.y = BATH.level;
  if (KIT.pend) KIT.pend.rotation.z = Math.sin(t * Math.PI) * 0.18;
  if (KIT.radio) { KIT.radioT -= dt; if (KIT.radioT <= 0) { const notes = [523, 659, 784, 659, 587, 698, 880, 698]; const i = (KIT.radioI = ((KIT.radioI || 0) + 1) % notes.length); tone(notes[i], 0.5, 0.05, 'triangle'); tone(notes[i] / 2, 0.6, 0.03, 'sine'); KIT.radioT = 0.5; } }
  if (LIV.radioOn) { LIV.radioT = (LIV.radioT || 0) - dt; if (LIV.radioT <= 0) { const ch = [[261, 329, 392], [220, 277, 329], [246, 311, 370], [196, 246, 293]]; const c = ch[(LIV.radioI = ((LIV.radioI || 0) + 1) % 4)]; c.forEach((f, k) => tone(f, 1.5, 0.025, 'sine', k * 0.12)); LIV.radioT = 1.6; } }
  LIV.dial.emissiveIntensity = LIV.radioOn ? 1.2 : 0.05;
  // kick the ball
  if (KIDS.ball && pLocal) {
    const b = KIDS.ball.position, v = KIDS.bv, dx = b.x - pLocal.x, dz = b.z - pLocal.z, d = Math.hypot(dx, dz);
    if (d < 0.38 && Math.abs(pLocal.y) < 0.5) { const k = (0.38 - d) * 14 + 1.2; v.x += dx / (d || 1) * k * dt * 10; v.y += dz / (d || 1) * k * dt * 10; }
    b.x += v.x * dt; b.z += v.y * dt;
    const [x0, x1, z0, z1] = KIDS.bounds;
    if (b.x < x0) { b.x = x0; v.x = Math.abs(v.x) * 0.6; } if (b.x > x1) { b.x = x1; v.x = -Math.abs(v.x) * 0.6; }
    if (b.z < z0) { b.z = z0; v.y = Math.abs(v.y) * 0.6; } if (b.z > z1) { b.z = z1; v.y = -Math.abs(v.y) * 0.6; }
    v.multiplyScalar(Math.exp(-dt * 0.9));
    KIDS.ball.rotation.z -= v.x * dt / 0.11; KIDS.ball.rotation.x += v.y * dt / 0.11;
  }
}
