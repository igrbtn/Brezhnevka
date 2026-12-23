// ===== living room: the original evening room, now interactive =====
// local frame: x -2.1..2.1, z -2.75..2.75, window wall at z=-2.75, door wall at z=+2.75
const LIV = { sheen: null, tvOn: true, radioOn: false };
function buildLiving(LR) {
  const X0 = -2.1, X1 = 2.1, Z0 = -2.75, Z1 = 2.75, H = CEIL;
  const RL = roomLight('living');
  // window, sill items, radiator, curtains
  LIV.sheen = new THREE.MeshBasicMaterial({ map: T.glass, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xb8c8e0 });
  const WF = group(0, 0, Z0, 0, LR);
  windowUnit(WF, { sheen: LIV.sheen });
  radiator(WF, 0, 0.1);
  cyl(0.016, 0.016, H, M.radiator, -0.98, H / 2, 0.12, WF, 10);
  curtainSet(WF, { mat: M.curtain });
  box(1.38, 0.035, 0.11, M.paper, 0, 0.85 + 0.075, -0.155, WF, { cast: false });
  for (let i = 0; i < 6; i++) sph(0.022, std({ color: [0xc0302a, 0x2a6ac0, 0xd0a030, 0x30a060][i % 4], metalness: 0.6, roughness: 0.25 }), -0.6 + i * 0.24, 0.96, -0.155, WF, { cast: false });
  const pot = group(0.48, 0.85, 0.06, 0, WF);
  mesh(lathe([[0, 0], [0.055, 0], [0.075, 0.13], [0.08, 0.14], [0, 0.14]]), M.terracotta, 0, 0, 0, pot);
  for (let i = 0; i < 9; i++) { const l = mesh(new THREE.SphereGeometry(0.055, 10, 6), M.leaf, rr(-0.08, 0.08), rr(0.18, 0.3), rr(-0.06, 0.08), pot); l.scale.set(1, 0.35, 1); l.rotation.set(rr(-0.4, 0.4), 0, rr(-0.4, 0.4)); }
  for (let i = 0; i < 4; i++) sph(0.03, std({ color: 0xd8282a, roughness: 0.6 }), rr(-0.06, 0.06), rr(0.33, 0.38), rr(-0.04, 0.06), pot);
  col(LR, -1.35, 1.35, 0, 1.2, Z0, Z0 + 0.33);
  // cold glow from the street through the window
  const win = new THREE.RectAreaLight(0x7f9cd8, 2.2, 1.5, 1.5); win.position.set(0, 1.6, Z0 - 0.02); LIV.win = win; LR.add(win); win.lookAt(LR.localToWorld(new THREE.Vector3(0, 1.2, 2)));
  RL.extra.push((L) => { LIV.sheen.opacity = 0.14 + 0.2 * L; LIV.sheen.color.setRGB(0.62 + 0.38 * L, 0.72 + 0.12 * L, 0.88 - 0.25 * L); });

  // chandelier
  const ch = group(0, H, 0, 0, LR);
  cyl(0.2, 0.22, 0.02, M.plaster, 0, -0.01, 0, ch, 32, { cast: false });
  cyl(0.06, 0.07, 0.03, M.brass, 0, -0.015, 0, ch, 20, { cast: false });
  cyl(0.008, 0.008, 0.42, M.brass, 0, -0.23, 0, ch, 8, { cast: false });
  sph(0.045, M.brass, 0, -0.47, 0, ch, { cast: false });
  mesh(new THREE.ConeGeometry(0.025, 0.08, 12), M.brass, 0, -0.53, 0, ch, { cast: false }).rotation.x = Math.PI;
  const shade = M.shade.clone(), bulb = M.bulb.clone();
  RL.emis.push({ m: shade, lo: 0.05, hi: 1.7 }, { m: bulb, lo: 0.1, hi: 3.5 });
  const shadeGeo = lathe([[0.016, 0], [0.034, 0.01], [0.058, 0.04], [0.074, 0.085], [0.079, 0.125]]);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.47, 0), new THREE.Vector3(c * 0.12, -0.54, s * 0.12), new THREE.Vector3(c * 0.24, -0.5, s * 0.24), new THREE.Vector3(c * 0.28, -0.44, s * 0.28)]);
    mesh(new THREE.TubeGeometry(curve, 16, 0.008, 6), M.brass, 0, 0, 0, ch, { cast: false });
    cyl(0.02, 0.012, 0.025, M.brass, c * 0.28, -0.44, s * 0.28, ch, 12, { cast: false });
    mesh(shadeGeo, shade, c * 0.28, -0.43, s * 0.28, ch, { cast: false, recv: false });
    mesh(new THREE.SphereGeometry(0.024, 12, 8), bulb, c * 0.28, -0.39, s * 0.28, ch, { cast: false, recv: false });
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffc078, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  glow.position.set(0, H - 0.42, 0); glow.scale.set(1.1, 1.1, 1); LR.add(glow); RL.sprites.push({ s: glow, max: 0.45 });
  LIV.chandLight = pointLight(LR, 0, H - 0.4, 0, 'living', 10, 0xffb86a, 0);
  const cl = LIV.chandLight; cl.shadow.mapSize.set(512, 512); cl.shadow.bias = -0.003; cl.shadow.radius = 4; cl.shadow.camera.near = 0.1;
  lightSwitch(LR, 0.62, 1.45, Z1 - 0.004, Math.PI, 'living');

  // stenka along the east wall, local +z faces the room
  const st = group(X1 - 0.225, 0, 0.15, -Math.PI / 2, LR);
  box(2.9, 2.2, 0.02, M.walnut, 0, 1.1, -0.215, st);
  for (const x of [-1.45, -0.55, 0.45, 1.45]) box(0.022, 2.2, 0.45, M.walnut, x, 1.1, 0, st);
  box(2.93, 0.03, 0.47, M.walnut, 0, 2.215, 0.005, st);
  box(2.9, 0.06, 0.4, M.dark, 0, 0.03, -0.02, st);
  box(2.9, 0.02, 0.44, M.walnut, 0, 0.07, 0, st);
  // A: wardrobe with clothes
  box(0.88, 0.02, 0.4, M.walnut, -1.0, 0.08, 0, st);
  cyl(0.01, 0.01, 0.86, M.chrome, -1.0, 1.85, 0, st, 8).rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++) rbox(0.05, rr(0.8, 1.15), 0.36, 0.02, M.coat[i % 4], -1.35 + i * 0.13, 1.85 - 0.5, 0, st);
  for (const [hx, sg] of [[-1.44, 1], [-0.56, -1]]) hinge(st, hx, 0.08, 0.215, (p) => { bnd(sg > 0 ? 0 : -0.435, sg > 0 ? 0.435 : 0, 0, 2.11, -0.01, 0.01, M.walnut, p); cyl(0.007, 0.007, 0.18, M.brass, sg * 0.4, 1.0, 0.025, p, 8); }, -sg * 1.6, { speed: 2, sOpen: 'drawer', sClose: 'latch' });
  box(0.62, 0.2, 0.42, std({ color: 0x5c3a22, roughness: 0.7 }), -1.0, 2.33, -0.02, st);
  // B: cabinet, open niche, vitrine, top door
  for (const y of [0.75, 1.25, 1.9]) box(0.99, 0.02, 0.44, M.walnut, -0.05, y, 0, st);
  for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 24), M.porcelain, -0.3, 0.1 + i * 0.014, -0.03, st);
  for (const [hx, sg] of [[-0.54, 1], [0.44, -1]]) hinge(st, hx, 0.08, 0.215, (p) => { bnd(sg > 0 ? 0 : -0.49, sg > 0 ? 0.49 : 0, 0, 0.66, -0.01, 0.01, M.walnut, p); sph(0.012, M.brass, sg * 0.45, 0.52, 0.02, p); }, -sg * 1.6, { speed: 2.4, sOpen: 'drawer', sClose: 'latch' });
  bookRow(st, -0.54, 0.44, 0.76, -0.2, 0.26, 0.2);
  box(0.98, 0.006, 0.4, M.crystal, -0.05, 1.57, -0.01, st, { cast: false });
  for (let i = 0; i < 6; i++) wineglass(st, -0.42 + i * 0.12, 1.26, -0.05 + (i % 2) * 0.08, 0.9);
  for (let i = 0; i < 5; i++) tumbler(st, -0.4 + i * 0.13, 1.58, -0.04 + (i % 2) * 0.07);
  mesh(lathe([[0, 0], [0.05, 0], [0.07, 0.08], [0.05, 0.2], [0.06, 0.28]], 24), M.crystal, 0.33, 1.58, 0, st, { cast: false });
  for (const [hx, sg] of [[-0.54, 1], [0.44, -1]]) hinge(st, hx, 1.26, 0.222, (p) => {
    bnd(sg > 0 ? 0 : -0.49, sg > 0 ? 0.49 : 0, 0, 0.02, -0.008, 0.008, M.walnut, p); bnd(sg > 0 ? 0 : -0.49, sg > 0 ? 0.49 : 0, 0.61, 0.63, -0.008, 0.008, M.walnut, p);
    bnd(sg > 0 ? 0 : -0.02, sg > 0 ? 0.02 : 0, 0, 0.63, -0.008, 0.008, M.walnut, p); bnd(sg > 0 ? 0.47 : -0.49, sg > 0 ? 0.49 : -0.47, 0, 0.63, -0.008, 0.008, M.walnut, p);
    mesh(new THREE.PlaneGeometry(0.45, 0.59), M.glass, sg * 0.245, 0.315, 0, p, { cast: false, recv: false });
  }, -sg * 1.5, { speed: 2.2, sOpen: 'latch', sClose: 'latch' });
  hinge(st, -0.54, 1.91, 0.215, (p) => { bnd(0, 0.98, 0, 0.29, -0.01, 0.01, M.walnut, p); }, -1.4, { speed: 2.2, axis: 'y', sOpen: 'drawer' });
  // C: drawers, shelves with books, top door
  for (let i = 0; i < 3; i++) slider(st, 0.95, 0.085 + i * 0.22, 0.205, (p) => { bnd(-0.485, 0.485, 0, 0.21, 0, 0.02, M.walnut, p); box(0.16, 0.018, 0.02, M.brass, 0, 0.12, 0.025, p); bnd(-0.45, 0.45, 0.02, 0.18, -0.38, 0, M.pine, p, { cast: false }); }, 0, 0, 0.3);
  for (const y of [0.75, 1.32, 1.9]) box(0.99, 0.02, 0.44, M.walnut, 0.95, y, 0, st);
  bookRow(st, 0.46, 1.44, 0.76, -0.2, 0.28, 0.2);
  bookRow(st, 0.46, 1.12, 1.33, -0.2, 0.26, 0.2);
  const ship = group(1.28, 1.33, 0, 0, st);
  box(0.22, 0.05, 0.06, M.oak, 0, 0.03, 0, ship); cyl(0.004, 0.004, 0.26, M.dark, 0, 0.18, 0, ship, 6);
  mesh(new THREE.PlaneGeometry(0.14, 0.17), M.paper, 0.01, 0.17, 0.005, ship);
  hinge(st, 0.46, 1.91, 0.215, (p) => { bnd(0, 0.98, 0, 0.29, -0.01, 0.01, M.walnut, p); }, -1.4, { speed: 2.2, sOpen: 'drawer' });
  col(LR, X1 - 0.48, X1, 0, 2.3, -1.3, 1.6);

  // TV on a stand in the corner by the window
  const tv = group(1.6, 0, -2.2, -0.9, LR);
  for (const [x, z] of [[-0.34, -0.17], [0.34, -0.17], [-0.34, 0.17], [0.34, 0.17]]) cyl(0.018, 0.011, 0.16, M.walnut, x, 0.08, z, tv, 8);
  box(0.8, 0.42, 0.45, M.walnut, 0, 0.37, 0, tv);
  for (const x of [-0.198, 0.198]) box(0.39, 0.38, 0.01, M.oak, x, 0.37, 0.228, tv);
  doily(tv, 0, 0.582, 0, 0.28);
  rbox(0.66, 0.52, 0.48, 0.02, std({ map: T.walnut, color: 0x9a7058, roughness: 0.35 }), 0, 0.845, -0.02, tv);
  box(0.63, 0.49, 0.01, M.plastic, 0, 0.845, 0.222, tv);
  const tvC = document.createElement('canvas'); tvC.width = 64; tvC.height = 48;
  LIV.tvG = tvC.getContext('2d'); LIV.tvTex = new THREE.CanvasTexture(tvC); LIV.tvTex.colorSpace = THREE.SRGBColorSpace;
  LIV.screen = std({ color: 0x050608, emissive: 0xffffff, emissiveMap: LIV.tvTex, emissiveIntensity: 0.9, roughness: 0.12 });
  mesh(new RoundedBoxGeometry(0.44, 0.34, 0.03, 3, 0.03), LIV.screen, -0.07, 0.86, 0.218, tv, { cast: false });
  const knobs = [];
  for (let i = 0; i < 3; i++) { const k = cyl(0.017, 0.017, 0.02, M.ivory, 0.23, 0.98 - i * 0.07, 0.235, tv, 14); k.rotation.x = Math.PI / 2; knobs.push(k); }
  tagIt(knobs, { label: () => LIV.tvOn ? t('living.vyklyuchit_televizor') : t('living.vklyuchit_televizor'), act: () => { LIV.tvOn = !LIV.tvOn; sfx('click'); } });
  box(0.1, 0.12, 0.005, std({ color: 0x3a3530, roughness: 1 }), 0.23, 0.69, 0.228, tv);
  doily(tv, 0, 1.107, 0, 0.2);
  box(0.06, 0.03, 0.05, M.plastic, -0.1, 1.12, -0.05, tv);
  for (const s of [-1, 1]) { const a = cyl(0.003, 0.003, 0.5, M.chrome, -0.1 + s * 0.12, 1.34, -0.05, tv, 6); a.rotation.z = -s * 0.5; }
  mesh(lathe([[0, 0], [0.035, 0], [0.045, 0.06], [0.02, 0.13], [0.03, 0.17]], 20), std({ color: 0x2a5a8a, roughness: 0.2 }), 0.18, 1.108, 0, tv);
  col(LR, 1.15, X1, 0, 1.4, Z0, -1.7);
  LIV.tvLight = new THREE.PointLight(0x9ab4ff, 0.5, 4, 2); LIV.tvLight.position.set(-0.07, 0.86, 0.6); tv.add(LIV.tvLight);

  // sofa, wall rug, floor rug, slippers
  const sofa = group(X0 + 0.44, 0, 0.3, Math.PI / 2, LR);
  for (const [x, z] of [[-0.9, -0.34], [0.9, -0.34], [-0.9, 0.34], [0.9, 0.34]]) cyl(0.02, 0.014, 0.1, M.walnut, x, 0.05, z, sofa, 8);
  rbox(1.86, 0.24, 0.84, 0.03, M.fabricDark, 0, 0.22, 0, sofa);
  rbox(1.84, 0.15, 0.66, 0.05, M.fabric, 0, 0.405, 0.08, sofa);
  rbox(1.84, 0.52, 0.2, 0.06, M.fabric, 0, 0.6, -0.32, sofa);
  for (const x of [-0.965, 0.965]) rbox(0.08, 0.5, 0.86, 0.025, M.walnut, x, 0.37, 0, sofa);
  const p1 = rbox(0.42, 0.36, 0.12, 0.05, M.pillow, -0.55, 0.64, -0.15, sofa); p1.rotation.set(-0.25, 0, 0.12);
  const p2 = rbox(0.4, 0.34, 0.12, 0.05, std({ color: 0x3e5a3a, roughness: 0.9 }), 0.6, 0.63, -0.15, sofa); p2.rotation.set(-0.25, 0, -0.1);
  rbox(0.46, 0.06, 0.6, 0.02, M.plaid, 0.05, 0.505, 0.1, sofa);
  col(LR, X0, X0 + 0.9, 0, 0.9, -0.72, 1.32);
  const rug = mesh(new THREE.PlaneGeometry(1.95, 1.34), M.rugWall, X0 + 0.006, 1.58, 0.3, LR, { cast: false }); rug.rotation.y = Math.PI / 2;
  mesh(new THREE.PlaneGeometry(1.6, 2.2).rotateX(-Math.PI / 2), M.rugFloor, -0.42, 0.004, 0.35, LR, { cast: false });
  for (const [x, z, r] of [[-1.02, 0.85, 1.7], [-1.0, 1.05, 1.45]]) rbox(0.1, 0.05, 0.26, 0.025, std({ color: 0x6a2a3a, roughness: 1 }), x, 0.03, z, LR).rotation.y = r;

  // table with tea, fir branches and the evening paper
  const table = group(-0.2, 0, -1.225, 0, LR);
  rbox(1.1, 0.035, 0.76, 0.012, M.walnut, 0, 0.745, 0, table);
  box(1.0, 0.08, 0.66, M.walnut, 0, 0.685, 0, table);
  for (const [x, z] of [[-0.48, -0.31], [0.48, -0.31], [-0.48, 0.31], [0.48, 0.31]]) cyl(0.026, 0.018, 0.69, M.walnut, x, 0.345, z, table, 10);
  doily(table, 0, 0.764, 0, 0.24);
  mesh(lathe([[0, 0], [0.045, 0], [0.04, 0.05], [0.03, 0.17], [0.04, 0.22]], 20), M.crystal, 0, 0.764, 0, table, { cast: false });
  for (let i = 0; i < 5; i++) { const b = mesh(new THREE.ConeGeometry(0.06, 0.26, 7), M.fir, rr(-0.05, 0.05), 0.98 + rr(-0.03, 0.05), rr(-0.05, 0.05), table); b.rotation.set(rr(-0.6, 0.6), 0, rr(-0.6, 0.6)); }
  sph(0.025, std({ color: 0xc8302a, metalness: 0.7, roughness: 0.2 }), 0.05, 0.93, 0.06, table);
  sph(0.02, std({ color: 0xd8b040, metalness: 0.7, roughness: 0.2 }), -0.06, 1.0, -0.02, table);
  const gh = group(0.32, 0.764, 0.18, 0, table);
  mesh(lathe([[0, 0], [0.034, 0], [0.036, 0.012], [0.03, 0.02], [0.032, 0.075], [0.036, 0.08]], 20), M.chrome, 0, 0, 0, gh);
  mesh(lathe([[0, 0.01], [0.029, 0.01], [0.032, 0.11]], 18), M.crystal, 0, 0, 0, gh, { cast: false });
  cyl(0.028, 0.028, 0.07, M.tea, 0, 0.05, 0, gh, 18, { cast: false });
  cyl(0.002, 0.002, 0.16, M.chrome, 0.012, 0.09, 0, gh, 4).rotation.z = 0.15;
  mesh(lathe([[0, 0], [0.04, 0], [0.055, 0.05], [0.05, 0.06], [0, 0.06]], 20), M.porcelain, -0.36, 0.764, 0.2, table);
  const np = mesh(new THREE.PlaneGeometry(0.3, 0.42).rotateX(-Math.PI / 2), std({ map: canvasTex(128, 180, (g, w, h) => {
    g.fillStyle = '#e4ddc8'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = 'bold 16px serif'; g.fillText(t('living.vecherniy'), 10, 20);
    g.fillStyle = 'rgba(40,40,40,.55)'; for (let c = 0; c < 3; c++) for (let y = 34; y < h - 6; y += 5) g.fillRect(8 + c * 40, y, 34 - (rnd() < 0.15 ? 12 : 0), 2);
    g.fillStyle = 'rgba(60,60,60,.5)'; g.fillRect(48, 40, 70, 46);
  }), roughness: 1 }), -0.25, 0.766, -0.12, table, { cast: false });
  np.rotation.y = 0.35;
  col(LR, -0.77, 0.37, 0, 0.8, -1.62, -0.83);
  chair(LR, -0.2, -0.52, Math.PI);
  chair(LR, -1.0, -1.25, Math.PI / 2);

  // chest of drawers with radio and phone, shelf and clock above
  const km = drawers(LR, -1.05, 0.08, Z1 - 0.23, Math.PI, 0.9, 0.72, 0.44, 3);
  for (const [x, z] of [[-0.41, -0.18], [0.41, -0.18], [-0.41, 0.18], [0.41, 0.18]]) cyl(0.016, 0.012, 0.08, M.walnut, x, -0.04, z, km, 8);
  doily(km, -0.18, 0.722, 0, 0.2);
  const radio = group(-0.2, 0.72, -0.02, 0, km);
  rbox(0.36, 0.2, 0.16, 0.012, M.oak, 0, 0.1, 0, radio);
  box(0.2, 0.14, 0.005, std({ color: 0x8a7a5a, roughness: 1 }), -0.06, 0.1, 0.081, radio);
  LIV.dial = std({ color: 0xd8c8a0, emissive: 0xffa040, emissiveIntensity: 0.05 });
  box(0.1, 0.03, 0.005, LIV.dial, 0.11, 0.14, 0.081, radio);
  const rk = [];
  for (const y of [0.08, 0.04]) { const k = cyl(0.014, 0.014, 0.015, M.ivory, 0.11, y, 0.085, radio, 12); k.rotation.x = Math.PI / 2; rk.push(k); }
  tagIt(radio, { label: () => LIV.radioOn ? t('living.vyklyuchit_radio') : t('living.vklyuchit_radio'), act: () => { LIV.radioOn = !LIV.radioOn; sfx('click'); } });
  const phone = group(0.22, 0.72, 0.02, 0.2, km);
  rbox(0.2, 0.09, 0.22, 0.03, M.red, 0, 0.045, 0, phone);
  const hs = mesh(new THREE.CapsuleGeometry(0.026, 0.15, 4, 10), M.red, 0, 0.115, -0.03, phone); hs.rotation.z = Math.PI / 2;
  const dial = cyl(0.058, 0.058, 0.01, M.ivory, 0, 0.083, 0.06, phone, 24); dial.rotation.x = 0.35;
  tagIt(phone, { label: () => t('living.snyat_trubku'), act: () => { tone(425, 1.2, 0.08); toast(t('living.gudok_nikto_ne')); } });
  const shelf = group(-1.05, 0, Z1 - 0.1, Math.PI, LR);
  for (const y of [1.32, 1.7]) { box(0.86, 0.02, 0.2, M.walnut, 0, y, 0, shelf); bookRow(shelf, -0.42, 0.42, y + 0.01, -0.09, 0.24, 0.17); }
  for (const x of [-0.44, 0.44]) box(0.02, 0.52, 0.2, M.walnut, x, 1.55, 0, shelf);
  const clockFace = canvasTex(256, 256, (g) => {
    g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    g.fillStyle = '#222'; g.font = 'bold 26px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 116 - 1, 128 - Math.cos(a) * 116 - 1, i % 5 ? 2 : 4, i % 5 ? 2 : 4); }
  });
  const clock = group(-1.05, 2.12, Z1 - 0.03, Math.PI, LR);
  mesh(new THREE.TorusGeometry(0.15, 0.015, 10, 40), M.walnut, 0, 0, 0, clock);
  mesh(new THREE.CircleGeometry(0.145, 40), std({ map: clockFace, roughness: 0.5 }), 0, 0, 0.002, clock, { cast: false });
  const hand = (len, w, z, mat) => { const g = new THREE.BoxGeometry(w, len, 0.003); g.translate(0, len / 2 - 0.015, 0); return dyn(mesh(g, mat, 0, 0, z, clock, { cast: false })); };
  LIV.hands = [hand(0.08, 0.008, 0.006, M.dark), hand(0.115, 0.005, 0.009, M.dark), hand(0.12, 0.002, 0.012, std({ color: 0xa02020 }))];
  col(LR, -1.5, -0.6, 0, 0.9, Z1 - 0.46, Z1);

  // calendar, photos, floor lamp
  const cal = group(0.12, 1.56, Z1 - 0.004, Math.PI, LR);
  mesh(new THREE.PlaneGeometry(0.2, 0.27), std({ roughness: 1, map: canvasTex(128, 172, (g, w, h) => {
    g.fillStyle = '#f2eee2'; g.fillRect(0, 0, w, h); g.fillStyle = '#b02a20'; g.fillRect(0, 0, w, 34);
    g.fillStyle = '#fff'; g.font = 'bold 17px sans-serif'; g.textAlign = 'center'; g.fillText(t('living.dekabr'), 64, 24);
    g.fillStyle = '#b02a20'; g.font = 'bold 64px serif'; g.fillText('17', 64, 104);
    g.fillStyle = '#333'; g.font = '13px sans-serif'; g.fillText(t('living.voskresene'), 64, 130); g.fillText('1978', 64, 154);
  }) }), 0, 0, 0, cal, { cast: false });
  const portrait = (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b89a6a'); gr.addColorStop(1, '#6a5232'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2a18'; g.beginPath(); g.ellipse(w / 2, h * 0.42, w * 0.16, h * 0.15, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(w / 2, h * 0.95, w * 0.36, h * 0.3, 0, 0, 7); g.fill(); noise(g, w, h, 30); };
  framePic(LR, X0 + 0.005, 1.7, -1.35, Math.PI / 2, 0.22, 0.3, portrait);
  framePic(LR, X0 + 0.005, 1.62, -1.85, Math.PI / 2, 0.3, 0.22, (g, w, h) => { g.fillStyle = '#7a8a8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a4a3a'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.3, h * 0.45); g.lineTo(w * 0.55, h * 0.7); g.lineTo(w * 0.8, h * 0.35); g.lineTo(w, h); g.fill(); noise(g, w, h, 30); });
  const tor = group(-1.88, 0, 1.75, 0, LR);
  for (let i = 0; i < 3; i++) { const l = cyl(0.008, 0.008, 0.3, M.dark, Math.cos(i * 2.1) * 0.1, 0.13, Math.sin(i * 2.1) * 0.1, tor, 6); l.rotation.set(Math.sin(i * 2.1) * 0.6, 0, -Math.cos(i * 2.1) * 0.6); }
  cyl(0.01, 0.01, 1.3, M.brass, 0, 0.9, 0, tor, 8);
  const tsm = M.lampShade.clone(); const TL = roomLight('torsher'); TL.emis.push({ m: tsm, lo: 0, hi: 0.9 });
  mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.3, 24, 1, true), tsm, 0, 1.58, 0, tor);
  pointLight(tor, 0, 1.5, 0, 'torsher', 1.6, 0xffb060, 4);
  tagIt(tor, { label: () => rooms.torsher.on ? t('living.vyklyuchit_torsher') : t('living.vklyuchit_torsher'), act: () => setRoom('torsher') });
  col(LR, -2.1, -1.66, 0, 1.8, 1.53, 1.97);
}
function drawTV(t) {
  const g = LIV.tvG; if (!g) return 0;
  const prog = Math.floor(t / 7), seg = t % 7;
  const hue = [205, 30, 120, 215, 340][prog % 5], base = 30 + Math.sin(t * 1.3) * 5 + Math.sin(t * 7.1) * 2;
  g.fillStyle = `hsl(${hue},${prog % 2 ? 18 : 28}%,${base}%)`; g.fillRect(0, 0, 64, 48);
  g.fillStyle = `hsl(${hue + 20},20%,${base + 18}%)`; g.fillRect(0, 0, 64, 16 + Math.sin(t * 0.4) * 3);
  g.fillStyle = 'rgba(30,24,20,.75)'; g.beginPath(); g.ellipse(32 + Math.sin(t * 0.7) * 2, 30, 7, 8, 0, 0, 7); g.fill();
  g.fillRect(18 + Math.sin(t * 0.7) * 2, 37, 28, 12);
  for (let y = 0; y < 48; y += 2) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y, 64, 1); }
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${(Math.random() * 0.12).toFixed(2)})`; g.fillRect(Math.random() * 64, Math.random() * 48, 1, 1); }
  if (seg < 0.12) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, 64, 48); }
  LIV.tvTex.needsUpdate = true;
  return base / 40;
}
