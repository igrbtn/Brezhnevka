// ===== the museum: a real building of two floors, twelve halls around a high atrium, 63 exhibits after real ones, a card for each =====
// two things are hidden here: a sword of lightning (the hall of electricity) and a crown (under the grand stairs)
// MUS.F is the building, not turned; numbers are metres from the centre of the block, the entrance looks to +z
const MUS_KEY = 'brezh.museum.v1', MUS_AT = [1, 1], MW = 36, MD = 30, MA = 12, MY = 0.2, MY2 = 6.2, MTOP = 12.2, MUST = { x: 3, z0: -20, z1: -8 };
const MUS = { g: null, F: parkFrame(62), lights: [], at: null, tm: 0, halls: [], ex: [], read: new Set(), crown: false, key: false, open: { sword: false, crown: false }, v: { sword: 0, crown: 0 }, seq: 0, card: null, quiz: null, said: false };
try { const S = JSON.parse(localStorage.getItem(MUS_KEY)); if (S) { (S.read || []).forEach(k => MUS.read.add(k)); MUS.crown = !!S.crown; MUS.key = !!S.key; } } catch (e) { /* nothing saved */ }
function musSave() { try { localStorage.setItem(MUS_KEY, JSON.stringify({ read: [...MUS.read], crown: MUS.crown, key: MUS.key })); } catch (e) { /* private mode */ } }
PARKS.push({ busy: () => false, fight: () => false });
function isMuseum(bx, bz) { return bx === MUS_AT[0] && bz === MUS_AT[1] || Math.max(Math.abs(bx), Math.abs(bz)) >= 4 && !isRuin(bx, bz) && !isCastle(bx, bz) && !isSquare(bx, bz) && !isGiant(bx, bz) && !isLuna(bx, bz) && !isDino(bx, bz) && !isSea(bx, bz) && !isFoot(bx, bz) && hash2(bx * 71 + 17, bz * 43 + 31) % 18 === 0; }
const musNear = (x, z, R) => parkNear(isMuseum, x, z, R);
// halls: side, band along z, floor, colour, exhibits by slot: centre, outer wall, two far corners, two near corners, by the door
const MUS_HALLS = [
  ['fossil', -1, 1, 0, 0x6a5a3c, ['mammoth', 'trike', 'trilobite', 'ammonite', 'amber']],
  ['egypt', -1, 0, 0, 0x8a6a2c, ['mummy', 'mask', 'pyramid', 'rosetta', 'bastet']],
  ['greece', -1, -1, 0, 0x33587a, ['discus', 'venus', 'antikythera', 'amphora', 'colosseum']],
  ['knights', 1, 1, 0, 0x6c2a2a, ['trebuchet', 'armour', 'shields', 'samurai']],
  ['silk', 1, 0, 0, 0x1c6a6c, ['caravan', 'afrasiab', 'registan', 'buddha', 'sextant']],
  ['china', 1, -1, 0, 0x8a2c22, ['wall', 'terracotta', 'compass', 'porcelain', 'paper']],
  ['space', -1, 1, 1, 0x1c2450, ['planets', 'vostok', 'sputnik', 'voyager', 'lunokhod']],
  ['stones', -1, 0, 1, 0x4a2c66, ['hoba', 'amethyst', 'gold', 'salt', 'diamond']],
  ['ocean', -1, -1, 1, 0x12506e, ['squid', 'megalodon', 'coelacanth', 'coral', 'trieste']],
  ['art', 1, 1, 1, 0x5c3440, [null, 'wave', 'mona', 'starry', 'square', 'pearl', 'sunflowers']],
  ['inventions', 1, 0, 1, 0x34583a, ['rocket', 'eniac', 'press', 'phone', 'flyer']],
  ['electro', 1, -1, 1, 0x26406e, ['tesla', 'volta', null, 'leyden', 'kite', 'bulb']]
];
const MUS_HALL0 = [['trex', -5.6, 3, 0], ['whale', 0, -4, 0], ['foucault', 0, 18, 0]];
const MUS_WALL = new Set(['afrasiab', 'mona', 'starry', 'wave', 'square', 'sunflowers', 'pearl']);
// id: [scale of the exhibit, height of its pedestal, 1 - under glass | side of the pedestal]. The models are made in their own size, the halls are large
const MUS_BIG = {
  mammoth: [1.25], trike: [1.7, 0.5], trilobite: [2.2, 0.6, 1], ammonite: [2, 0.8, 1], amber: [2.6, 0.85, 1], mummy: [1.65, 0.45], mask: [2.3, 0.8, 1], pyramid: [1.75, 0.6], rosetta: [1.75, 0.4], bastet: [2.6, 0.8, 1],
  discus: [1.9, 0.5], venus: [1.55, 0.5], antikythera: [2.2, 0.75, 1], amphora: [2, 0.6, 1], colosseum: [1.75, 0.6], trebuchet: [1.9, 0.5], armour: [1.5, 0.35], shields: [1.6], samurai: [1.5, 0.35],
  caravan: [1.45], registan: [1.7, 0.6], buddha: [1.85, 0.5], sextant: [1.65, 0.5], wall: [1.9, 0.6], terracotta: [1.4], compass: [2.6, 0.8, 1], porcelain: [2.2, 0.75, 1], paper: [1.9, 0.75, 1],
  planets: [1.35], vostok: [1.4], sputnik: [2.1, 0.6, 1.5], voyager: [2.3, 0.6, 1], lunokhod: [1.55], hoba: [1.5], amethyst: [1.8, 0.4], gold: [2.8, 0.85, 1], salt: [2.4, 0.8, 1], diamond: [3, 0.9, 1],
  squid: [1.65], megalodon: [1.7, 0.35], coelacanth: [1.85, 0.65], coral: [1.85, 0.6], trieste: [1.7, 0.6], rocket: [1.5], eniac: [1.4], press: [1.55], phone: [2.5, 0.75, 1], flyer: [1.55, 0.5], tesla: [1.7], volta: [2.4, 0.7, 1], leyden: [2.2, 0.7, 1], kite: [1.45, 0.4], bulb: [2.9, 0.75, 1]
};
const MUS_PIC = { mona: 1.88, starry: 1.58, wave: 1.7, square: 1.7, sunflowers: 1.67, pearl: 1.88, afrasiab: 1.65 };
const MUS_ORDER = ['leyden', 'kite', 'volta', 'bulb', 'tesla'];   // by the year: whoever reads the cards in this order opens the niche
const MUS_IDS = [...MUS_HALL0.map(e => e[0]), ...MUS_HALLS.flatMap(h => h[5].filter(Boolean))], MUS_Q = 12;
// a sheet of texts, one row each; geometry of row k comes from musText
function musSheet(list, w, h, cols, bg, fg, lit = 0.45) {
  const rows = Math.ceil(list.length / cols), m = canvasTex(w * cols, h * rows, (g) => { list.forEach((txt, i) => { const x = i % cols * w, y = Math.floor(i / cols) * h; g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, w - 14, h - 14); g.fillStyle = fg; let s = h * 0.5; do { g.font = `700 ${s}px sans-serif`; s -= 2; } while (g.measureText(txt).width > w - 40 && s > 12); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + w / 2, y + h * 0.53); }); });
  const mat = std({ map: m, emissiveMap: m, emissive: 0xffffff, emissiveIntensity: lit, roughness: 0.7 }); bendMat(mat);
  return { mat, geo(k, W, H) { const q = new THREE.PlaneGeometry(W, H), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (k % cols + uv.getX(i)) / cols, 1 - (Math.floor(k / cols) + 1 - uv.getY(i)) / rows); return q; } };
}
function musRes() {
  if (MUS.res) return MUS.res;
  const c = (color, roughness = 0.7, metalness = 0, o) => std({ color, roughness, metalness, ...o }), gl = (color, k = 1.2) => std({ color, emissive: color, emissiveIntensity: k, roughness: 0.4 });
  const tiles = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#d8d0c0' : '#a89c88'; g.fillRect(i * 128, j * 128, 128, 128); } g.strokeStyle = 'rgba(90,80,66,.35)'; for (let i = 0; i < 26; i++) { g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += rnd() * 44 - 22, y += rnd() * 44 - 22); g.stroke(); } noise(g, w, h, 8); }, [1 / 2.4, 1 / 2.4]);
  const parq = canvasTex(256, 256, (g, w, h) => { for (let r = 0; r < 8; r++) for (let k = -1; k < 3; k++) { const v = 118 + rnd() * 34; g.fillStyle = `rgb(${v + 26},${v - 12},${v - 56})`; g.fillRect(k * 128 + (r % 2) * 64 + 1, r * 32 + 1, 126, 30); } noise(g, w, h, 12); }, [1 / 2, 1 / 2]);
  const R = MUS.res = {
    marble: c(0xc4bdb0, 0.45), dark: c(0x2e2a28, 0.6), bone: c(0xd8c8a4, 0.75), sand: c(0xcdb07a, 0.95), ivory: c(0xf2ead2, 0.55), black: c(0x16161a, 0.45), steel: c(0xb4bcc8, 0.28, 0.85), gold: c(0xe8b23a, 0.25, 0.85, { emissive: 0x4a3000, emissiveIntensity: 0.5 }), red: c(0xb42a28, 0.6), fossil: c(0x6e5238, 0.6), pearl: c(0xd8b48c, 0.3, 0.3), fur: c(0x6a3e22, 1), furD: c(0x4c2a18, 1), snow: c(0xf0f4fa, 0.9), amber: c(0xe08a18, 0.15, 0, { emissive: 0xa04a00, emissiveIntensity: 0.6 }), lapis: c(0x2348a0, 0.45), white: c(0xf6f4ee, 0.5), stoneY: c(0xd6b98a, 0.9), bronze: c(0x8a6432, 0.35, 0.8), basalt: c(0x3c3e44, 0.7), statue: c(0xd8d2c6, 0.6), wood: c(0x7a4c28, 0.7), verdi: c(0x4a8a72, 0.6, 0.5), clay: c(0xc0693a, 0.75), green: c(0x3e7040, 0.9), teal: c(0x18a0a0, 0.35), lime: c(0xd8ccb0, 0.8), silk: c(0xd84a78, 0.35), camel: c(0xb8864c, 0.95), terra: c(0xa87450, 0.9), terraD: c(0x7c5238, 0.9), china: c(0xf6f8fc, 0.15), chrome: c(0xe8eef4, 0.08, 1), scorch: c(0x54443a, 0.95), moon: c(0x8c8c90, 1), glow: gl(0xffd890, 2), sun: gl(0xffb030, 2.2), earth: c(0x2a78c8, 0.5), violet: c(0x7a3ac8, 0.15, 0.1, { emissive: 0x3a0a80, emissiveIntensity: 0.7 }), violetL: c(0xb890f0, 0.15, 0.1, { emissive: 0x4a20a0, emissiveIntensity: 0.4 }), iron: c(0x5c3a2a, 0.65, 0.6), salt: c(0xf4e6e2, 0.2), saltP: c(0xf0b0a0, 0.2), ice: c(0xd8f2ff, 0.03, 0.2, { emissive: 0x2a70a0, emissiveIntensity: 0.45 }), squid: c(0xb8443c, 0.45), fish: c(0x34588c, 0.4), orange: c(0xf08020, 0.55), copper: c(0xc8683a, 0.3, 0.85), bulb: c(0xffe6b0, 0.1, 0, { emissive: 0xffa030, emissiveIntensity: 0.8 }), yellow: c(0xf0c020, 0.5),
    pics: std({ map: mxSheet(), roughness: 0.75 }), tiles: std({ map: tiles, roughness: 0.3 }), parq: std({ map: parq, roughness: 0.45 }), wall: c(0xe2d8c6, 0.95, 0, { emissive: 0xe2d8c6, emissiveIntensity: 0.02 }), ext: c(0xd8c8a6, 0.95), trim: c(0xf4ecdc, 0.8), ceil: c(0xf2eee6, 0.95, 0, { emissive: 0xf2eee6, emissiveIntensity: 0.03 }), win: gl(0xffd9a0, 0.9), lamp: gl(0xfff0d0, 0.75), roof: c(0x39584e, 0.6), carpet: c(0x8a1e2a, 0.95), velvet: c(0x7a2438, 0.95), leaf: c(0x2f6a38, 0.8),
    glass: std({ color: 0xd8ecf4, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.13, depthWrite: false })
  };
  R.pics.emissiveMap = R.pics.map; R.pics.emissive.setHex(0xffffff); R.pics.emissiveIntensity = 0.3;
  for (const k in R) bendMat(R[k]);
  R.halls = musSheet([t('mus.name'), t('mus.secret_s'), ...MUS_HALLS.map(h => t(`mus.h.${h[0]}`))], 1024, 128, 2, '#3a2a1a', '#ffe0a0');
  R.shows = musSheet(MUS_HALLS.map(h => h[0]).filter(k => k !== 'art').map(k => t(`mus.v.${k}`)), 1024, 96, 1, '#3a2a1a', '#ffe0a0', 0.2);
  R.names = musSheet(MUS_IDS.map(k => t(`mus.x.${k}.n`)), 512, 112, 4, '#f4ecd8', '#3a2a1a', 0.12);
  return R;
}
function crownMesh(p, y, k = 1) { const M0 = castleRes(), c = dyn(group(0, y, 0, 0, p)); cyl(0.26, 0.24, 0.16, M0.gold, 0, 0, 0, c, 20); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; mesh(new THREE.ConeGeometry(0.06, 0.24, 6), M0.gold, Math.cos(a) * 0.24, 0.18, Math.sin(a) * 0.24, c); sph(0.035, M0.crystal[i % 3], Math.cos(a) * 0.24, 0.31, Math.sin(a) * 0.24, c, { cast: false }); } c.scale.setScalar(k); bendTree(c); return c; }
// ---------- the building ----------
function musBuild() {
  if (MUS.g) return; const R = musRes(), g = MUS.g = new THREE.Group(), st = new THREE.Group(), det = MUS.det = new THREE.Group(), F = MUS.F; g.add(st); g.add(det); scene.add(g);
  const K = MUS.K = parkKit(g, st, F, MUS.lights), { bx, solid, surf0, light } = K, T = 0.2;
  // a wall along ax at the place at, with doors [centre, width, height]
  const wl = (ax, at, a0, a1, y0, y1, doors, m, p = st, h = T) => { const put = (a, b, c, d) => { if (b - a < 0.01) return; const q = ax === 'x' ? [a, b, c, d, at - h, at + h] : [at - h, at + h, c, d, a, b]; bx(...q, m, p); solid(...q, { car: y0 < 3 }); }; let a = a0; for (const [c, w, H] of [...doors].sort((u, v) => u[0] - v[0])) { put(a, c - w / 2, y0, y1); put(c - w / 2, c + w / 2, y0 + H, y1); a = c + w / 2; } put(a, a1, y0, y1); };
  const slab = (x0, x1, z0, z1, y, m) => { bx(x0, x1, y - 0.06, y, z0, z1, m, det); bx(x0, x1, y - 0.3, y - 0.06, z0, z1, R.ceil, det); solid(x0, x1, y - 0.3, y - 0.04, z0, z1); surf0(x0, x1, z0, z1, y); };
  // outer walls, portico, roof
  bx(-MW - 1.5, MW + 1.5, 0, 0.12, -MD - 1.5, MD + 8, R.trim); surf0(-MW - 1.5, MW + 1.5, -MD - 1.5, MD + 8, 0.12);
  bx(-MW, MW, 0.12, MY, -MD, MD, R.tiles, det); surf0(-MW, MW, -MD, MD, MY);
  wl('x', MD, -MW, MW, 0, MTOP, [[0, 6, 4.8]], R.ext); wl('x', -MD, -MW, MW, 0, MTOP, [], R.ext); wl('z', -MW, -MD, MD, 0, MTOP, [], R.ext); wl('z', MW, -MD, MD, 0, MTOP, [], R.ext);
  for (const y of [5.8, 11.9]) { for (const z of [-MD - 0.35, MD + 0.35]) bx(-MW - 0.5, MW + 0.5, y, y + 0.4, z - 0.25, z + 0.25, R.trim); for (const x of [-MW - 0.35, MW + 0.35]) bx(x - 0.25, x + 0.25, y, y + 0.4, -MD - 0.5, MD + 0.5, R.trim); }
  for (const y of [1.4, 7.5]) { for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = s * (13.5 + i * 4); for (const z of [-1, 1]) { bx(x - 0.95, x + 0.95, y, y + 3, z * (MD + 0.24) - 0.03, z * (MD + 0.24) + 0.03, R.win); bx(x - 1.15, x + 1.15, y - 0.25, y - 0.05, z * (MD + 0.3) - 0.12, z * (MD + 0.3) + 0.12, R.trim); bx(x - 0.04, x + 0.04, y, y + 3, z * (MD + 0.29) - 0.03, z * (MD + 0.29) + 0.03, R.trim); } } for (let i = 0; i < 13; i++) { const z = -26 + i * 4.33; for (const s of [-1, 1]) { bx(s * (MW + 0.24) - 0.03, s * (MW + 0.24) + 0.03, y, y + 3, z - 0.95, z + 0.95, R.win); bx(s * (MW + 0.3) - 0.12, s * (MW + 0.3) + 0.12, y - 0.25, y - 0.05, z - 1.15, z + 1.15, R.trim); } } }
  for (let i = 0; i < 8; i++) { const x = -10.5 + i * 3; cyl(0.48, 0.58, 9.6, R.trim, x, 5.1, 35.2, st, 20); bx(x - 0.75, x + 0.75, 0.12, 0.45, 34.45, 35.95, R.trim); bx(x - 0.7, x + 0.7, 9.8, 10.2, 34.5, 35.9, R.trim); solid(x - 0.55, x + 0.55, 0, 10, 34.65, 35.75, { car: true }); }
  bx(-12, 12, 10.2, 11.8, 30.2, 36.2, R.ext); bx(-12.4, 12.4, 11.8, 12.2, 30, 36.6, R.trim); { const s = new THREE.Shape(); s.moveTo(-12.2, 0); s.lineTo(12.2, 0); s.lineTo(0, 4); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false }), R.ext, 0, 12.2, 30.3, st); for (const k of [-1, 1]) { const q = box(13, 0.3, 6.8, R.roof, k * 6.1, 14.4, 33.3, st); q.rotation.z = -k * 0.317; } }
  mesh(R.halls.geo(0, 11.2, 1.4), R.halls.mat, 0, 11, 36.24, st, { cast: false });
  { bx(-MW, MW, 11.9, MTOP, -MD, MD, R.ceil); bx(-MW - 0.3, MW + 0.3, MTOP, MTOP + 0.5, -MD - 0.3, MD + 0.3, R.roof); surf0(-MW, MW, -MD, MD, MTOP + 0.5); solid(-MW, MW, 11.9, MTOP + 0.45, -MD, MD); }
  for (let i = 0; i < 5; i++) bx(-4, 4, 11.84, 11.9, -21 + i * 10 - 3, -21 + i * 10 + 3, R.lamp, det);
  { const d = mesh(new THREE.SphereGeometry(9, 32, 14, 0, 6.2832, 0, Math.PI / 2), R.roof, 0, MTOP + 1.9, -2, st); d.scale.y = 0.72; cyl(9.2, 9.2, 1.6, R.ext, 0, MTOP + 1.2, -2, st, 32); cyl(0.5, 0.6, 1.4, R.trim, 0, MTOP + 8.8, -2, st, 12); sph(0.5, R.gold, 0, MTOP + 9.8, -2, st); }
  // inside: the second floor, walls with doors
  for (const s of [-1, 1]) { const o = (a, b) => s < 0 ? [-b, -a] : [a, b]; slab(...o(MA, MW), -MD, MD, MY2, R.parq); slab(...o(8, MA), -20, 24, MY2, R.tiles); for (const y of [MY, MY2]) { wl('z', s * MA, -MD, MD, y, y + 5.7, [[-20, 4.4, 3.7], [0, 4.4, 3.7], [20, 4.4, 3.7]], R.wall, det); for (const z of [-10, 10]) wl('x', z, ...o(MA + T, MW - T), y, y + 5.7, [[s * 24, 3.4, 3.4]], R.wall, det); bx(...o(MW - T - 0.03, MW - T), y, y + 5.7, -MD + T, MD - T, R.wall, det); for (const z of [-1, 1]) bx(...o(MA, MW - T), y, y + 5.7, z < 0 ? -MD + T : MD - T - 0.03, z < 0 ? -MD + T + 0.03 : MD - T, R.wall, det); } }
  slab(-MA, MA, -MD, MUST.z0, MY2, R.tiles); slab(-MA, MA, 24, MD, MY2, R.tiles); for (const z of [-1, 1]) bx(-MA, MA, z < 0 ? MY : 6.2, 11.9, z < 0 ? -MD + T : MD - T - 0.03, z < 0 ? -MD + T + 0.03 : MD - T, R.wall, det); for (const s of [-1, 1]) bx(s < 0 ? -MA : 3, s < 0 ? -3 : MA, MY, 5.9, MD - T - 0.03, MD - T, R.wall, det);
  const rail = (x0, x1, z0, z1) => { bx(x0, x1, MY2 + 0.95, MY2 + 1.05, z0, z1, R.wood, det); solid(x0, x1, MY2, MY2 + 1.05, z0, z1); const n = Math.round(Math.max(x1 - x0, z1 - z0) / 0.5), ax = x1 - x0 > z1 - z0; for (let i = 0; i <= n; i++) cyl(0.035, 0.035, 0.95, R.gold, ax ? x0 + (x1 - x0) * i / n : (x0 + x1) / 2, MY2 + 0.48, ax ? (z0 + z1) / 2 : z0 + (z1 - z0) * i / n, det, 6, { cast: false }); };
  for (const s of [-1, 1]) { rail(s * 8 - 0.06, s * 8 + 0.06, -20, 24); rail(s < 0 ? -8 : 3.2, s < 0 ? -3.2 : 8, -20.06, -19.94); for (const z of [-19.6, -9, 1.5, 12.5, 23.6]) { cyl(0.26, 0.3, 5.7, R.marble, s * 8.2, 3.05, z, det, 18); solid(s * 8.2 - 0.3, s * 8.2 + 0.3, MY, 5.9, z - 0.3, z + 0.3); } } rail(-8, 8, 23.94, 24.06);
  // the grand stairs and what is under them
  { const n = 30, L = (MUST.z1 - MUST.z0) / n; for (let i = 0; i < n; i++) { const y = MY2 - (i + 0.5) * 6 / n; bx(-MUST.x, MUST.x, y - 0.22, y + 0.04, MUST.z0 + i * L, MUST.z0 + (i + 1) * L + 0.02, R.marble, det); bx(-1.5, 1.5, y + 0.04, y + 0.06, MUST.z0 + i * L, MUST.z0 + (i + 1) * L, R.carpet, det); } surf0(-MUST.x, MUST.x, MUST.z0, MUST.z1, MY2, MY, 'z'); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const y = MY2 - i * 0.5, x = s * 3.1; for (let k = 0; k < 4; k++) bx(x - 0.1, x + 0.1, MY, y - k * 0.125 - 0.05, MUST.z0 + i + k / 4, MUST.z0 + i + (k + 1) / 4, R.wall, det); if (i === 5) for (const [h, w, m] of [[0.95, 0.13, R.wood], [0.08, 0.14, R.marble]]) { const q = box(w * 2, 0.13, Math.hypot(12, 6), m, x, MY + 3 + h, MUST.z0 + 6, det); q.rotation.x = Math.atan2(6, 12); } for (const e of [0.25, 0.75]) cyl(0.03, 0.03, 0.9, R.gold, x, y - e * 0.5 + 0.5, MUST.z0 + i + e, det, 6, { cast: false }); solid(x - 0.1, x + 0.1, MY, y + 0.65, MUST.z0 + i, MUST.z0 + i + 1); } }
  wl('x', -20, -3, 3, MY, 5.9, [[0, 2, 2.5]], R.wall, det, 0.12); wl('x', -12, -3, 3, MY, 2.1, [], R.wall, det, 0.1); solid(-1, 1, MY, 2.7, -20.12, -19.88, { on: () => MUS.v.crown < 0.8 }); MUS.dCrown = dyn(group(0, 0, -20, 0, det)); rbox(1.98, 2.48, 0.2, 0.03, R.wood, 0, MY + 1.24, 0, MUS.dCrown); mxTorus(MUS.dCrown, R.gold, 0.22, 0.035, 0, 1.6, -0.12); sph(0.07, R.gold, 0, 1.6, -0.12, MUS.dCrown); mesh(R.halls.geo(1, 1.8, 0.22).rotateY(Math.PI), R.halls.mat, 0, 2.3, -0.12, MUS.dCrown, { cast: false });
  rbox(0.9, 1, 0.9, 0.04, R.marble, 0, MY + 0.5, -15, det); solid(-0.45, 0.45, MY, MY + 1, -15.45, -14.55); bx(-1.4, 1.4, MY, MY + 0.02, -19.8, -13, R.carpet, det); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { mxEl(det, i % 2 ? R.gold : R.lapis, 0.12, 0.12, 0.12, s * 2.5, MY + 0.9, -18.6 + i * 1.4); cyl(0.12, 0.16, 0.8, R.marble, s * 2.5, MY + 0.4, -18.6 + i * 1.4, det, 12); } MUS.crownO = crownMesh(det, 1.5, 1.2); MUS.crownO.position.z = -15; light(0, 2.8, -16.4, 0xffc860, 14, 8);
  // the niche in the hall of electricity
  wl('z', 33, -29.8, -26.4, MY2, MY2 + 5.7, [], R.wall, det, 0.1); wl('x', -26.4, 33.1, 35.8, MY2, MY2 + 5.7, [[34.45, 1.9, 2.6]], R.wall, det, 0.1); solid(33.5, 35.4, MY2, MY2 + 2.6, -26.5, -26.3, { on: () => MUS.v.sword < 0.8 }); MUS.dSword = dyn(group(34.45, MY2, -26.4, 0, det)); rbox(1.88, 2.58, 0.16, 0.02, R.basalt, 0, 1.29, 0, MUS.dSword); MUS.leds = MUS_ORDER.map((k, i) => { const m = std({ color: 0x20242c, emissive: 0x50b0ff, emissiveIntensity: 0, roughness: 0.3 }); bendMat(m); sph(0.09, m, -0.64 + i * 0.32, 1.5, 0.1, MUS.dSword, { cast: false }); return m; });
  cyl(0.45, 0.55, 0.8, R.basalt, 34.45, MY2 + 0.4, -28.2, det, 20); solid(33.95, 34.95, MY2, MY2 + 0.8, -28.7, -27.7); { const S = MUS.swordO = dyn(group(34.45, MY2 + 1.25, -28.2, 0, det)); box(0.09, 1, 0.025, R.chrome, 0, 0.62, 0, S); mxCone(S, R.chrome, 0.045, 0.16, 0, 1.2, 0, 0, 0, 4); box(0.42, 0.06, 0.07, R.gold, 0, 0.1, 0, S); cyl(0.028, 0.028, 0.24, R.dark, 0, -0.05, 0, S, 10); sph(0.05, R.gold, 0, -0.2, 0, S); box(0.03, 0.85, 0.03, R.ice, 0, 0.6, 0, S); } light(34.45, MY2 + 2.8, -28, 0x60a8ff, 18, 9);
  // signs over the doors, colours and lamps of the halls, benches
  MUS_HALLS.forEach(([id, s, b, f, col], i) => { const y = f ? MY2 : MY, z = b * 20, H = { id, s, b, f, x: s * 24, z, y, g: new THREE.Group(), list: MUS_HALLS[i][5] }; H.g.visible = false; det.add(H.g); MUS.halls.push(H); const m = std({ color: col, roughness: 0.95, emissive: col, emissiveIntensity: 0.12 }); bendMat(m);
    mesh(R.halls.geo(i + 2, 4.2, 0.525).rotateY(-s * Math.PI / 2), R.halls.mat, s * (MA - T - 0.04), y + 4.15, z, det, { cast: false }); mesh(R.halls.geo(i + 2, 4.2, 0.525).rotateY(s * Math.PI / 2), R.halls.mat, s * (MA + T + 0.04), y + 4.15, z, det, { cast: false });
    const o = (a, c) => s < 0 ? [-c, -a] : [a, c]; bx(...o(MW - T - 0.08, MW - T - 0.03), y, y + 4.4, z - 9.7, z + 9.7, m, H.g); for (const e of [-1, 1]) { const w = z + e * (b && e === b ? 9.75 : 9.76); for (const [p, q] of [[12.3, 22.2], [25.8, 35.7]]) bx(...o(p, q), y, y + 4.4, w - 0.03, w + 0.03, m, H.g); } bx(...o(14.5, 33.5), y, y + 0.015, z - 8, z + 8, m, H.g);
    for (const u of [18, 30]) bx(s * u - 1.6, s * u + 1.6, y + 5.64, y + 5.7, z - 4, z + 4, R.lamp, H.g); light(s * 18.5, y + 4.6, z, 0xfff0d8, 30, 18); light(s * 29.5, y + 4.6, z, 0xfff0d8, 30, 18); });
  for (const [x, y, z] of [[0, 5, 26], [5, 5.2, 10], [-5, 5.2, -3], [6, 5.2, -14], [-6, 5.2, -25], [0, 10.6, 12], [0, 10.6, -24]]) light(x, y, z, 0xffecc8, 50, 20);
  // the desk of the keeper: a quiz for whoever has read the cards
  { const D = MUS.desk = { x: 5.4, z: 12 }; rbox(2.6, 1.05, 0.8, 0.05, R.wood, D.x, MY + 0.53, D.z, det); rbox(2.8, 0.08, 1, 0.03, R.marble, D.x, MY + 1.08, D.z, det); solid(D.x - 1.4, D.x + 1.4, MY, MY + 1.12, D.z - 0.5, D.z + 0.5); const k = group(D.x, MY, D.z - 0.95, 0, det); mxEl(k, R.lapis, 0.27, 0.45, 0.2, 0, 1.0, 0); mxEl(k, R.camel, 0.16, 0.19, 0.17, 0, 1.6, 0); mxEl(k, R.white, 0.14, 0.17, 0.09, 0, 1.47, 0.1); for (const s of [-1, 1]) { mxTorus(k, R.black, 0.05, 0.009, s * 0.06, 1.63, 0.165); mxEl(k, R.black, 0.02, 0.022, 0.012, s * 0.06, 1.63, 0.16); mxRod(k, R.lapis, [s * 0.27, 1.25, 0], [s * 0.3, 1.0, 0.35], 0.06, 0.05); mxRod(k, R.dark, [s * 0.1, 0, 0], [s * 0.1, 0.65, 0], 0.07); } hat(k, 0, 1.72, 0, 0.18); for (let i = 0; i < 4; i++) box(0.4, 0.05, 0.28, [R.red, R.green, R.lapis, R.clay][i], D.x - 0.8, MY + 1.15 + i * 0.05, D.z, det).rotation.y = i * 0.2; }
  bx(-1.6, 1.6, MY, MY + 0.015, 20.6, 29.6, R.carpet, det); for (const [x, z] of [[-9.8, 10], [9.8, -10], [-9.8, -10], [9.8, 20]]) { rbox(0.6, 0.1, 2.4, 0.03, R.wood, x, MY + 0.5, z, det); for (const e of [-0.9, 0.9]) box(0.5, 0.45, 0.1, R.dark, x, MY + 0.23, z + e, det); solid(x - 0.3, x + 0.3, MY, MY + 0.55, z - 1.2, z + 1.2); }
  { const B = MUS.bob = dyn(group(0, 11.8, 18, 0, det)); cyl(0.012, 0.012, 10.7, R.steel, 0, -5.35, 0, B, 5, { cast: false }); sph(0.2, R.gold, 0, -10.75, 0, B); mxCone(B, R.gold, 0.05, 0.16, 0, -11.0, 0, Math.PI); }
  { const H = { id: 'hall', f: -1, x: 0, z: 0, y: MY, g: new THREE.Group(), list: [] }; H.g.visible = false; det.add(H.g); MUS.halls.unshift(H); }
  bakeStatic(st); bendTree(g); SPIN.push(F); MUS.body = parkBody(F); MUS.work = musWork();
}
// an exhibit larger than its pedestal was made for: the thing grows, the pedestal stays low and only gets as wide as needed
function musFit(H, G, R, [k, h, o = 0], x, y, z, ry) {
  const P = G.userData.ped; if (!P) { G.scale.setScalar(k); return; }
  const I = new THREE.Group(), bb = new THREE.Box3(); for (const c of [...G.children]) if (!P.m.includes(c)) I.add(c); I.updateMatrixWorld(true); bb.setFromObject(I);
  const f = (a, b) => o > 1 ? o : Math.max(1.2, 2 * k * Math.max(-a, b) + (o ? 0.5 : 0.3)), w = f(bb.min.x, bb.max.x), d = f(bb.min.z, bb.max.z), [p, q] = P.m;
  I.scale.setScalar(k); I.position.y = h - P.h * k; G.add(I); p.scale.set(w / P.w, h / P.h, d / P.d); p.position.y = h / 2; q.scale.set((w + 0.16) / (P.w + 0.12), 1.2, (d + 0.16) / (P.d + 0.12)); q.position.y = 0.06;
  if (o === 1) musCase(H, G, R, w - 0.14, h, d - 0.14, (bb.max.y - P.h) * k + 0.25, x, y, z, ry);
}
// a glass case of w x t x d on the height h: thin gold edges here, all the panes of a hall become one mesh later
function musCase(H, G, R, w, h, d, t0, x, y, z, ry) {
  const e = 0.035, E = (a, b, c, u, v, q) => box(a, b, c, R.gold, u, v, q, G, { cast: false });
  for (const s of [-1, 1]) { for (const u of [-1, 1]) E(e, t0, e, s * w / 2, h + t0 / 2, u * d / 2); for (const v of [h + e / 2, h + t0]) { E(w + e, e, e, 0, v, s * d / 2); E(e, e, d, s * w / 2, v, 0); } }
  (H.glass || (H.glass = [])).push(new THREE.BoxGeometry(w, t0, d).translate(0, h + t0 / 2, 0).rotateY(ry).translate(x, y, z));
}
// benches where nothing stands, a long case of small finds by the door
function musFurnish(H, R, solid) {
  const y = H.y + 0.015, busy = MUS.ex.filter(E => E.y === y && Math.abs(E.x - H.x) < 12.2 && Math.abs(E.z - H.z) < 10).map(E => [E.x0, E.x1, E.z0, E.z1]);
  const take = (u, v, hx, hz, gap) => { const x = H.x + H.s * u, z = H.z + v; if (busy.some(([a, b, c, d]) => x + hx + gap > a && x - hx - gap < b && z + hz + gap > c && z - hz - gap < d)) return null; busy.push([x - hx, x + hx, z - hz, z + hz]); return [x, z]; };
  const bench = (u, v, ax, gap = 1.15) => { const hx = ax ? 0.36 : 1.3, hz = ax ? 1.3 : 0.36, q = take(u, v, hx, hz, gap); if (!q) return false; const g = group(q[0], y, q[1], ax ? Math.PI / 2 : 0, H.g); rbox(2.6, 0.14, 0.72, 0.06, R.velvet, 0, 0.47, 0, g); box(2.5, 0.07, 0.62, R.wood, 0, 0.37, 0, g); for (const s of [-1, 1]) { box(0.08, 0.34, 0.56, R.gold, s * 1.05, 0.17, 0, g); } solid(q[0] - hx, q[0] + hx, y, y + 0.54, q[1] - hz, q[1] + hz); return true; };
  if (H.id === 'art') {
    const q = take(0, 0, 1.9, 1.9, 0), g = group(q[0], y, q[1], 0, H.g); cyl(1.9, 1.9, 0.14, R.velvet, 0, 0.47, 0, g, 36); cyl(1.8, 1.75, 0.4, R.wood, 0, 0.2, 0, g, 36); mesh(lathe([[0, 0], [0.85, 0], [0.7, 0.62], [0.78, 0.7], [0, 0.7]], 32), R.velvet, 0, 0.5, 0, g); cyl(0.5, 0.38, 0.4, R.gold, 0, 1.38, 0, g, 24); cyl(0.45, 0.45, 0.05, R.dark, 0, 1.57, 0, g, 20);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.6 + (i % 4) * 0.22, h = 3.3 - (i % 4) * 0.32, c = Math.cos(a), s = Math.sin(a); mxPath(g, R.leaf, [[0, 1.55, 0], [c * r * 0.3, 1.55 + (h - 1.55) * 0.7, s * r * 0.3], [c * r * 0.75, h, s * r * 0.75], [c * r * 1.25, h - 0.3, s * r * 1.25]], 0.05, 0.015); mxEl(g, R.leaf, 0.42, 0.03, 0.13, c * r, h - 0.1, s * r, 0, -a, 0); }
    solid(q[0] - 1.35, q[0] + 1.35, y, y + 0.55, q[1] - 1.35, q[1] + 1.35); solid(q[0] - 0.6, q[0] + 0.6, y, y + 1.6, q[1] - 0.6, q[1] + 0.6);
    for (const [u, v, a] of [[7.2, 0, 1], [6.6, 5, 0], [6.6, -5, 0], [-6.4, 5, 0], [-6.4, -5, 0]]) bench(u, v, a, 0.6); return;
  }
  { const v = 5.6, q = take(-11.2, v, 0.5, 1.7, 0.5) , i = MUS_HALLS.map(h => h[0]).filter(k => k !== 'art').indexOf(H.id);
    if (q) { const ry = H.s * Math.PI / 2, g = group(q[0], y, q[1], ry, H.g); rbox(3.4, 0.62, 1, 0.03, R.wood, 0, 0.45, 0, g); box(3.2, 0.14, 0.86, R.dark, 0, 0.07, 0, g); box(3.24, 0.03, 0.86, R.white, 0, 0.775, 0, g, { cast: false }); mesh(R.shows.geo(i, 3, 0.28), R.shows.mat, 0, 0.5, 0.507, g, { cast: false }); musCase(H, g, R, 3.34, 0.77, 0.94, 0.62, q[0], y, q[1], ry); const I = group(0, 0.79, 0, 0, g); MX_FINDS[H.id](I, R); solid(q[0] - 0.5, q[0] + 0.5, y, y + 1.4, q[1] - 1.7, q[1] + 1.7); } }
  let n = 0; for (const [u, v, a] of [[-11.2, -5.6, 1], [4.4, -4.6, 0], [4.4, 4.6, 0], [-5, 3.9, 0], [-5, -3.9, 0], [3.2, -7.6, 1], [3.2, 7.6, 1], [-3, 7.6, 1], [-3, -7.6, 1], [11.2, 4.2, 1], [11.2, -4.2, 1]]) if (n < 3 && bench(u, v, a, u < -11 ? 0.5 : 0.85)) n++;
}
// the exhibits are made a little every frame while you walk up to the building
function* musWork() {
  const R = MUS.res, { solid } = MUS.K, bb = new THREE.Box3();
  { const parts = MUS.det.children.filter(o => !MUS.halls.some(H => H.g === o) && !o.userData.dyn && !o.isLight), sh = new THREE.Group(); MUS.det.add(sh); for (const o of parts) sh.add(o); yield; yield* bakeParts(sh); }
  const put = (H, id, x, y, z, ry, wall) => {
    const G = new THREE.Group(); MX[id](G, R); if (wall) { const k = MUS_PIC[id]; G.scale.set(k, k, 1); } else if (H.f >= 0) musFit(H, G, R, MUS_BIG[id], x, y, z, ry);
    G.position.set(x, wall ? y + 2.62 - 2.3 * MUS_PIC[id] : y, z); G.rotation.y = ry; H.g.add(G); G.updateMatrixWorld(true); bb.setFromObject(G); const o = MUS.g.position, c = Math.cos(ry), s = Math.sin(ry); let x0 = bb.min.x - o.x, x1 = bb.max.x - o.x, z0 = bb.min.z - o.z, z1 = bb.max.z - o.z;
    const fly = id === 'whale'; if (fly) { x0 = 4.6; x1 = 5.4; z0 = -3.4; z1 = -2.6; } if (id === 'planets') { x0 = x - 2.4; x1 = x + 2.4; z0 = z - 2.4; z1 = z + 2.4; } if (id === 'trex') { x0 = x - 1.5; x1 = x + 1.5; z0 = z - 6.2; z1 = z + 6.2; }
    if (!wall && !fly) solid(x0, x1, y, Math.min(bb.max.y, y + 3), z0, z1); const E = { id, x0, x1, z0, z1, y: fly ? MY : y, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }; MUS.ex.push(E);
    // the name plate in front of it
    const side = Math.abs(s) > 0.5, hz = side ? (x1 - x0) / 2 : (z1 - z0) / 2, hx = Math.max(0, Math.min(1.6, (side ? z1 - z0 : x1 - x0) / 2 - 0.3)), q = wall ? group(E.x, E.y + 0.72, E.z, ry, H.g) : group(E.x + s * (hz + 0.3) - c * hx, E.y, E.z + c * (hz + 0.3) + s * hx, ry, H.g), geo = R.names.geo(MUS_IDS.indexOf(id), 1.5, 0.33);
    if (wall) { mesh(geo, R.names.mat, 0, 0, 0.1, q, { cast: false }); box(1.56, 0.39, 0.05, R.dark, 0, 0, 0.05, q); const w = side ? (z1 - z0) / 2 : (x1 - x0) / 2; mxRod(q, R.gold, [-w * 0.6, 3.72, 0.42], [w * 0.6, 3.72, 0.42], 0.05); for (const e of [-0.4, 0.4]) mxRod(q, R.gold, [w * e, 3.72, 0.42], [w * e, 3.6, 0.02], 0.02); for (const e of [-1, 1]) { cyl(0.035, 0.035, 0.85, R.gold, e * w, -0.3, 0.75, q, 8); cyl(0.14, 0.16, 0.04, R.gold, e * w, -0.7, 0.75, q, 14); sph(0.06, R.gold, e * w, 0.15, 0.75, q); } mxPath(q, R.velvet, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [(i / 4 - 1) * w, 0.06 - Math.sin(i / 8 * Math.PI) * 0.42, 0.75]), 0.03); const X = E.x + s * 0.75, Z = E.z + c * 0.75; solid(X - (side ? 0.05 : w), X + (side ? 0.05 : w), y, y + 1, Z - (side ? w : 0.05), Z + (side ? w : 0.05)); } else { mesh(geo.rotateX(-0.85), R.names.mat, 0, 0.98, 0.02, q, { cast: false }); box(1.56, 0.03, 0.39, R.dark, 0, 0.955, 0, q).rotation.x = 0.72; cyl(0.03, 0.03, 0.92, R.gold, 0, 0.47, 0, q, 8); }
  };
  for (const H of MUS.halls) {
    if (H.id === 'hall') for (const [id, x, z, ry] of MUS_HALL0) { put(H, id, x, id === 'whale' ? 9.4 : MY, z, ry); yield; }
    for (let i = 0; i < H.list.length; i++) { const id = H.list[i]; if (!id) continue; const w = MUS_WALL.has(id), [u, v, a] = [[0, 0, 0], [w ? 11.68 : 8.4, 0, 0], [6.6, -(w ? 9.68 : 7), 1], [6.6, w ? 9.68 : 7, 2], [-6.6, -(w ? 9.68 : 7), 1], [-6.6, w ? 9.68 : 7, 2], [-11.76, -6, 3]][i]; put(H, id, H.x + H.s * u, H.y + 0.015, H.z + v, a === 0 ? -H.s * Math.PI / 2 : a === 1 ? 0 : a === 2 ? Math.PI : H.s * Math.PI / 2, w); yield; }
    if (H.f >= 0) { musFurnish(H, R, solid); yield; }
    yield* bakeParts(H.g); if (H.glass) { const q = mesh(mergeGeometries(H.glass), R.glass, 0, 0, 0, H.g, { cast: false, recv: false }); q.renderOrder = 2; H.glass = null; } bendTree(H.g); H.ready = true; yield;
  }
}
// ---------- cards, quiz, what is hidden ----------
function musEl() { return MUS.el || (MUS.el = $('mcard')); }
function musShow(html, cls = '') { const e = musEl(); e.className = 'on ' + cls; e.innerHTML = html; }
function musClose() { MUS.card = MUS.quiz = null; musEl().className = ''; }
function musOpen(id) {
  MUS.quiz = null; MUS.card = { id, x: PL.x, z: PL.z }; const isNew = !MUS.read.has(id), k = `mus.x.${id}.`; if (isNew) { MUS.read.add(id); musSave(); tone(880, 0.12, 0.06, 'triangle'); tone(1320, 0.2, 0.05, 'triangle', 0.08); } else tone(660, 0.08, 0.04, 'triangle');
  musShow(`<b class="mn">${t(k + 'n')}</b><i class="mw">${t(k + 'w')}</i><p>${t(k + 't')}</p><p class="mf"><b>${t('mus.fact')}</b> ${t(k + 'f')}</p><small>${t('mus.count', { n: MUS.read.size, m: MUS_IDS.length })}<span>${t(isTouch ? 'mus.close_touch' : 'mus.close_key')}</span></small>`);
  if (isNew && MUS.read.size === MUS_IDS.length) { QST.stars += 10; questSave(); toast(t('mus.all'), 6); for (let i = 0; i < 5; i++) fwBurst(MUS.F.x + R_(25), 34 + R_(6), MUS.F.z + 44, pick(['peony', 'ring', 'heart', 'star'])); }
  const i = MUS_ORDER.indexOf(id); if (i < 0 || MUS.open.sword) return;
  if (i === MUS.seq) { MUS.seq++; tone(500 + i * 150, 0.4, 0.09, 'sawtooth'); if (MUS.seq === MUS_ORDER.length) musUnlock('sword'); } else if (i !== MUS.seq - 1) { if (MUS.seq > 0) { toast(t('mus.order_no'), 3); tone(140, 0.3, 0.08, 'square'); } MUS.seq = i === 0 ? 1 : 0; }
}
function musUnlock(k) { if (!(k in MUS.open) || MUS.open[k]) return; MUS.open[k] = true; if (k === 'sword') MUS.seq = MUS_ORDER.length; evAct('museum', 0, k); toast(t(`mus.open_${k}`), 5); sfx('slide'); }
function musQuiz() {
  if (MUS.read.size < 8) { toast(t('mus.quiz_need', { n: 8 - MUS.read.size }), 4); return; }
  const L = [...Array(MUS_Q).keys()]; for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } MUS.card = null; MUS.quiz = { L: L.slice(0, 5), i: 0, ok: 0, x: PL.x, z: PL.z, wait: 0 }; musAsk();
}
function musAsk() {
  const Q = MUS.quiz, q = Q.L[Q.i]; Q.o = ['a', 'b', 'c'].sort(() => Math.random() - 0.5); Q.wait = 0;
  musShow(`<i class="mw">${t('mus.quiz_n', { n: Q.i + 1, m: Q.L.length })}</i><b class="mn">${t(`mus.q${q}.q`)}</b>${Q.o.map((k, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd>${t(`mus.q${q}.${k}`)}</button>`).join('')}<small>${t(isTouch ? 'mus.quiz_touch' : 'mus.quiz_key')}</small>`, 'quiz');
}
function musAnswer(i) {
  const Q = MUS.quiz; if (!Q || Q.wait || !Q.o[i]) return; const ok = Q.o[i] === 'a', B = musEl().querySelectorAll('button'); B[i].className = ok ? 'ok' : 'no'; B[Q.o.indexOf('a')].className = 'ok'; if (ok) { Q.ok++; tone(880, 0.15, 0.08, 'triangle'); tone(1320, 0.25, 0.07, 'triangle', 0.1); } else tone(160, 0.35, 0.09, 'square'); Q.wait = ok ? 0.9 : 2;
}
function musQuizTick(dt) {
  const Q = MUS.quiz; if (!Q || !Q.wait) return; Q.wait -= dt; if (Q.wait > 0) return; Q.i++; if (Q.i < Q.L.length) { musAsk(); return; }
  const n = Q.ok; musClose(); if (n < 4) { toast(t('mus.quiz_no', { n }), 5); return; } if (!MUS.key) { MUS.key = true; musSave(); } toast(t(MUS.crown ? 'mus.quiz_again' : 'mus.quiz_ok', { n }), 7); [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 0.08, 'triangle', i * 0.12));
}
addEventListener('keydown', (e) => { if (!MUS.quiz || !/^Digit[1-3]$/.test(e.code)) return; e.stopImmediatePropagation(); musAnswer(+e.code[5] - 1); }, true);
$('mcard').addEventListener('click', (e) => { const b = e.target.closest('button'); if (MUS.quiz) { if (b) musAnswer(+b.dataset.i); } else musClose(); });
function musTakeSword() { zapGive(); toast(t(isTouch ? 'mus.sword_touch' : 'mus.sword'), 7); BOOM_L.position.set(PL.x, PL.y + 2, PL.z); BOOM_L.intensity = 30; BOOM_L.distance = 14; BOOM_L.color.setHex(0x70b0ff); for (let i = 0; i < 8; i++) { const a = i * 0.785; zapBolt(PL.x + Math.sin(a) * 4, PL.y + 4, PL.z + Math.cos(a) * 4, PL.x, PL.y + 1, PL.z, 0.05, 0.5); } noiseBurst(1.2, 90, 1, 0.5, 'lowpass', 700); }
function musTakeCrown() { MUS.crown = true; musSave(); toast(t('mus.crown'), 7); burst(PL.x, PL.y + 1.6, PL.z, 60, 'spark', 1.4); [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, 0.09, 'triangle', i * 0.13)); }
const MUS_IT = { card: { label: () => t('mus.i_card', { name: t(`mus.x.${MUS.hov}.n`) }), act: () => musOpen(MUS.hov) }, close: { label: () => t('mus.i_close'), act: () => musClose() }, desk: { label: () => t('mus.i_quiz'), act: () => musQuiz() }, door: { label: () => t(MUS.key ? 'mus.i_door' : 'mus.i_locked'), act: () => { if (MUS.key) musUnlock('crown'); else toast(t('mus.locked'), 5); } }, niche: { label: () => t('mus.i_niche'), act: () => toast(t('mus.niche'), 6) }, sword: { label: () => t('mus.i_sword'), act: () => musTakeSword() }, crown: { label: () => t('mus.i_crown'), act: () => musTakeCrown() } };
function musItem() {
  const F = MUS.F; if (!F.on || MAD.mode || DRIVE.car || LOC.inSec) return null; if (MUS.card || MUS.quiz) return MUS_IT.close; const x = PL.x - F.x, z = PL.z - F.z; if (Math.abs(x) > MW || Math.abs(z) > MD) return null;
  const L = []; if (!WPN.zap && MUS.v.sword > 0.8) L.push([MUS_IT.sword, 34.45, MY2, -28.2, 2.4]); if (!MUS.crown && MUS.v.crown > 0.8) L.push([MUS_IT.crown, 0, MY, -15, 2.4]); if (!MUS.open.crown) L.push([MUS_IT.door, 0, MY, -20, 2.6]); if (!MUS.open.sword) L.push([MUS_IT.niche, 34.45, MY2, -26.4, 2.4]); L.push([MUS_IT.desk, MUS.desk.x, MY, MUS.desk.z, 2.4]);
  const it = parkItem(F, L); if (it) return it; let b = null, bd = 1.9; const fx = -Math.sin(PL.yaw) * mir(), fz = -Math.cos(PL.yaw);
  for (const E of MUS.ex) { if (Math.abs(E.y - PL.y) > 1.9) continue; const a = clamp(x, E.x0, E.x1) - x, c = clamp(z, E.z0, E.z1) - z, d = Math.hypot(a, c); if (d > bd) continue; const p = E.x - x, q = E.z - z, l = Math.hypot(p, q) || 1; if (d > 0.3 && (p * fx + q * fz) / l < 0.25) continue; bd = d; b = E; }
  if (!b) return null; MUS.hov = b.id; return MUS_IT.card;
}
function musGoal() { const N = musNear(PL.x, PL.z); return !N || N.d < 34 ? null : { x: N.x, y: 0, z: N.z + 32 }; }
const musIn = () => MUS.F.on && Math.abs(PL.x - MUS.F.x) < MW && Math.abs(PL.z - MUS.F.z) < MD && PL.y < MTOP;
// ---------- every frame ----------
function musTick(dt) {
  const me = DRIVE.car ? DRIVE.car.b.position : PL, F = MUS.F; MUS.tm -= dt; if (MUS.tm <= 0) { MUS.tm = 0.8; MUS.at = MAD.mode ? null : musNear(me.x, me.z, 5); if (MUS.at && MUS.at.d < 340) { musBuild(); if (MUS.key0 !== MUS.at.k) { MUS.key0 = MUS.at.k; F.x = MUS.at.x; F.z = MUS.at.z; parkMoveBody(MUS.body, F, true); MUS.g.position.set(F.x, 0, F.z); } } }
  if (!MUS.bc) MUS.bc = parkBeacon(t('mus.letter'), 0xffc040, '#b07810'); MUS.bc.tick(me, MUS.at);
  const h = $('crownHud'); if (h.hidden === MUS.crown) h.hidden = !MUS.crown;
  if (!MUS.g) return; const N = MUS.at, d = N ? Math.hypot(me.x - F.x, me.z - F.z) : 1e9; MUS.g.visible = !!N && !MAD.mode && d < 420; F.on = MUS.g.visible && d < 100; if (MUS.card || MUS.quiz) { const C = MUS.card || MUS.quiz; if (!F.on || LOC.inSec || DRIVE.car || Math.hypot(PL.x - C.x, PL.z - C.z) > 3) musClose(); } musQuizTick(dt); const near = MUS.g.visible && d < 85; if (MUS.near !== near) { MUS.near = MUS.det.visible = near; } if (!near) return;
  const inside = musIn();
  if (MUS.work) { const t0 = performance.now(), lim = inside ? 12 : 3; do { if (MUS.work.next().done) { MUS.work = null; break; } } while (performance.now() - t0 < lim); }
  const x = PL.x - F.x, z = PL.z - F.z, up = PL.y > 4.5 ? 1 : 0;
  for (const H of MUS.halls) H.g.visible = !!H.ready && (H.f < 0 ? d < 60 : inside && (H.f === up || PL.y > MY + 0.5 && PL.y < MY2 - 0.5 || Math.abs(x) < 9 && H.f > up) && Math.max(0, Math.abs(x - H.x) - 12, Math.abs(z - H.z) - 10) < 21 && !(Math.abs(x) > MA && Math.sign(x) !== H.s && Math.abs(z - H.z) > 12));
  for (const L of MUS.lights) L.l.intensity = L.max;
  for (const k of ['sword', 'crown']) MUS.v[k] += ((MUS.open[k] ? 1 : 0) - MUS.v[k]) * Math.min(1, dt * 1.6); MUS.dCrown.position.y = -2.62 * MUS.v.crown; MUS.dSword.position.y = MY2 - 2.75 * MUS.v.sword; MUS.dSword.visible = MUS.v.sword < 0.97; MUS.dCrown.visible = MUS.v.crown < 0.97;
  MUS.leds.forEach((m, i) => { m.emissiveIntensity = i < MUS.seq ? 3 : 0; });
  // the pendulum swings in one plane while the floor turns under it, faster here than in life
  { const a = Math.sin(TT * 0.96) * 0.13, p = TT * 0.02; MUS.bob.rotation.set(Math.cos(p) * a, 0, Math.sin(p) * a); }
  MUS.crownO.visible = !MUS.crown; MUS.crownO.rotation.y += dt; MUS.crownO.position.y = 1.62 + Math.sin(TT * 2) * 0.05; MUS.swordO.visible = !WPN.zap; MUS.swordO.rotation.y += dt * 0.8;
  if (inside && up && x > MA && z < -9) { MUS.arc = (MUS.arc || 0) - dt; if (MUS.arc <= 0) { MUS.arc = 0.12 + Math.random() * 0.5; const X = F.x + 24, Z = F.z - 20, a = Math.random() * 6.28; zapBolt(X + Math.cos(a) * 0.4, MY2 + 3.8, Z + Math.sin(a) * 0.4, X + Math.cos(a) * 2, MY2 + 2.4 + Math.random() * 2, Z + Math.sin(a) * 2, 0.025, 0.12); if (!WPN.zap && MUS.v.sword > 0.5) zapBolt(F.x + 34.45, MY2 + 1.4, F.z - 28.2, F.x + 34.45 + R_(0.7), MY2 + 1.6 + Math.random(), F.z - 28.2 + R_(0.7), 0.02, 0.12); } }
  if (!CST.cur && d < 75) { SKY.snowU.uKeep.value.set(F.x - MW, F.x + MW, F.z - MD, F.z + MD); SKY.snowU.uKeepH.value = MTOP + 0.4; }
  if (!MUS.said && inside) { MUS.said = true; toast(t('mus.hello'), 7); if (!QST.done.has('museum') && QST.id !== 'museum' && !QST.st && !(QST.p > 0)) questOffer('museum'); }
}
