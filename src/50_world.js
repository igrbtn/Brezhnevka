// ===== the endless city: deterministic blocks of nine-storey panel buildings =====
const SEC_L = SEC_W;
const STREETS_X = [t('world.ul_stroiteley'), t('world.ul_gagarina'), t('world.ul_kosmonavtov'), t('world.ul_sadovaya'), t('world.ul_entuziastov'), t('world.ul_molodezhnaya'), t('world.ul_pushkina'), t('world.ul_tereshkovoy'), t('world.ul_lomonosova'), t('world.ul_severnaya')];
const STREETS_Z = [t('world.pr_mira'), t('world.ul_lenina'), t('world.ul_komsomolskaya'), t('world.ul_pobedy'), t('world.ul_shahterov'), t('world.ul_chehova'), t('world.ul_vesennyaya'), t('world.ul_tsiolkovskogo'), t('world.ul_lesnaya'), t('world.ul_zavodskaya')];

// ---------- facade atlas: 4 sections = 76 m by 27 m ----------
function facadeAtlas(back) {
  const W = isTouch ? 2048 : 3072, H = isTouch ? 720 : 1080, sx = W / 76, sy = H / BLD_H, px = W / 2048;
  const ro = document.createElement('canvas'); ro.width = W / 2; ro.height = H / 2; const q = ro.getContext('2d'); q.scale(0.5, 0.5); q.fillStyle = '#b0f000'; q.fillRect(0, 0, W, H);
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const em = document.createElement('canvas'); em.width = W; em.height = H;
  const g = base.getContext('2d'), e = em.getContext('2d');
  const Y = (y) => H - y * sy, X = (x) => x * sx;
  g.fillStyle = '#b9b5ab'; g.fillRect(0, 0, W, H); noise(g, W, H, 14);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  g.fillStyle = '#6d6960'; g.fillRect(0, Y(F1), W, H - Y(F1));
  g.strokeStyle = 'rgba(60,58,52,.55)'; g.lineWidth = 2;
  for (let k = 1; k <= FLOORS + 1; k++) { const y = Y(floorY(k) - 0.05); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  for (let x = 0; x <= 76; x += 3.17) { g.beginPath(); g.moveTo(X(x), Y(F1)); g.lineTo(X(x), Y(BLD_H - 0.6)); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(80,70,60,${rr(0.04, 0.1).toFixed(2)})`; g.fillRect(rr(0, W), Y(BLD_H), rr(10, 30), H * rr(0.3, 0.9)); }
  g.fillStyle = '#8a867c'; g.fillRect(0, 0, W, Y(BLD_H - 0.6));
  // the seams between the panels are sunk
  q.strokeStyle = '#30f000'; q.lineWidth = 4 * px;
  for (let k = 1; k <= FLOORS + 1; k++) { const y = Y(floorY(k) - 0.05); q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke(); }
  for (let x = 0; x <= 76; x += 3.17) { q.beginPath(); q.moveTo(X(x), Y(F1)); q.lineTo(X(x), Y(BLD_H - 0.6)); q.stroke(); }
  const warm = ['#ffcf7a', '#ffb860', '#ffd890', '#f5a050', '#ffe2a8', '#9ab8ff'];
  // every panel a little different from its neighbour
  for (let x = 0; x < 76; x += 3.17) for (let k = 0; k <= FLOORS; k++) { g.fillStyle = rnd() < 0.5 ? `rgba(255,248,230,${(rnd() * 0.07).toFixed(3)})` : `rgba(40,44,60,${(rnd() * 0.1).toFixed(3)})`; g.fillRect(X(x) + 1, Y(floorY(k + 1)) + 1, 3.17 * sx - 2, FH * sy - 2); }
  const GAR = ['#ff4030', '#40ff60', '#50a0ff', '#ffd040', '#ff60d0'];
  const win = (x0, x1, y0, y1, litP, frame = '#dcd8ce') => {
    const l = X(x0), tp = Y(y1), w = X(x1) - l, hh = Y(y0) - tp;
    g.fillStyle = 'rgba(30,30,36,.35)'; g.fillRect(l - 4 * px, tp - 4 * px, w + 8 * px, hh + 7 * px);
    g.fillStyle = frame; g.fillRect(l - 2 * px, tp - 2 * px, w + 4 * px, hh + 4 * px);
    q.fillStyle = '#f0c000'; q.fillRect(l - 5 * px, tp + hh, w + 10 * px, 5 * px); q.fillStyle = '#30a000'; q.fillRect(l - 3 * px, tp - 3 * px, w + 6 * px, hh + 3 * px); q.fillStyle = '#302000'; q.fillRect(l, tp, w, hh);
    { const dg = g.createLinearGradient(0, tp + hh, 0, tp + hh + 26 * px); dg.addColorStop(0, 'rgba(48,44,40,.34)'); dg.addColorStop(1, 'rgba(48,44,40,0)'); g.fillStyle = dg; for (const o of [0, w * 0.5, w - 5 * px]) g.fillRect(l + o, tp + hh, rr(3, 9) * px, 26 * px); }
    const lit = rnd() < litP;
    const gr = g.createLinearGradient(l, tp, l + w * 0.4, tp + hh); gr.addColorStop(0, lit ? '#6a5838' : '#2c3850'); gr.addColorStop(1, lit ? '#4a3a24' : '#10151f');
    g.fillStyle = gr; g.fillRect(l, tp, w, hh);
    if (!lit && litP > 0) { g.fillStyle = 'rgba(150,140,130,.16)'; const cw = w * rr(0.1, 0.34); g.fillRect(l, tp, cw, hh); g.fillRect(l + w - cw, tp, cw, hh); }
    if (lit) {
      const c = pick(warm), tv = c === '#9ab8ff';
      e.save(); e.beginPath(); e.rect(l, tp, w, hh); e.clip();
      e.fillStyle = c; e.fillRect(l, tp, w, hh);
      // the lamp is brighter near the ceiling, furniture and people stand against it
      const eg = e.createRadialGradient(l + w * rr(0.35, 0.65), tp + hh * 0.12, 1, l + w / 2, tp + hh * 0.3, w * 0.8); eg.addColorStop(0, 'rgba(255,250,235,.85)'); eg.addColorStop(0.25, 'rgba(255,255,255,0)'); eg.addColorStop(1, 'rgba(20,8,0,.62)');
      e.fillStyle = eg; e.fillRect(l, tp, w, hh);
      e.fillStyle = tv ? 'rgba(10,14,40,.7)' : 'rgba(50,24,8,.62)';
      const k = rnd();
      if (k < 0.3) { const bx = l + w * rr(0.3, 0.7), s0 = hh * 0.13; e.beginPath(); e.arc(bx, tp + hh * 0.5, s0, 0, 7); e.fill(); e.beginPath(); e.ellipse(bx, tp + hh * 0.95, s0 * 2.1, hh * 0.32, 0, 0, 7); e.fill(); }
      else if (k < 0.6) e.fillRect(l + w * rr(0.1, 0.6), tp + hh * 0.35, w * 0.28, hh);
      else if (k < 0.85) for (let i = 0; i < 5; i++) { e.beginPath(); e.ellipse(l + w * (0.2 + i * 0.15), tp + hh * 0.88, 2.4 * px, hh * rr(0.12, 0.24), rr(-0.4, 0.4), 0, 7); e.fill(); }
      const cw = w * rr(0.12, 0.3), cc = pick(['rgba(120,30,20,.72)', 'rgba(40,50,20,.66)', 'rgba(60,30,0,.55)', 'rgba(20,30,70,.6)']);
      e.fillStyle = cc; e.fillRect(l, tp, cw, hh); e.fillRect(l + w - cw, tp, cw, hh);
      e.strokeStyle = 'rgba(0,0,0,.28)'; e.lineWidth = px; for (let i = 0; i < 4; i++) for (const o of [l, l + w - cw]) { const xx = o + cw * (i + 0.5) / 4; e.beginPath(); e.moveTo(xx, tp); e.lineTo(xx, tp + hh); e.stroke(); }
      // December: some have a string of lights
      if (rnd() < 0.2) for (let i = 0; i < 9; i++) { e.fillStyle = GAR[i % 5]; e.beginPath(); e.arc(l + w * (i + 0.5) / 9, tp + hh * (0.16 + 0.1 * Math.sin(i / 8 * Math.PI)), 1.9 * px, 0, 7); e.fill(); }
      e.restore();
    } else if (litP > 0) { e.fillStyle = '#05070c'; e.fillRect(l, tp, w, hh); }
    for (const t of [g, e]) { t.fillStyle = t === e ? '#000' : frame; t.fillRect(l + w / 2 - 1.2 * px, tp, 2.4 * px, hh); t.fillRect(l, tp + hh * 0.3, w / 2, 2.2 * px); }
    // snow on the sill
    g.fillStyle = '#e6edf8'; g.fillRect(l - 3 * px, tp + hh + px, w + 6 * px, 3 * px);
  };
  for (let s = 0; s < 4; s++) {
    const c = 9.5 + s * 19;
    for (let k = 1; k <= FLOORS; k++) {
      const y = floorY(k);
      if (!back) {
        for (const sg of [-1, 1]) { win(c + sg * 2.6 - (sg < 0 ? 1.5 : 0), c + sg * 2.6 + (sg > 0 ? 1.5 : 0), y + 0.85, y + 2.35, 0.4); win(c + sg * 6.45 - (sg < 0 ? 1.5 : 0), c + sg * 6.45 + (sg > 0 ? 1.5 : 0), y + 0.85, y + 2.35, 0.55); }
        if (k < FLOORS) { const L = y + 1.4; win(c - 0.6, c + 0.6, L + 0.9, L + 2.1, 0); e.fillStyle = '#d8c890'; e.globalAlpha = 0.55; e.fillRect(X(c - 0.6), Y(L + 2.1), X(1.2), Y(L + 0.9) - Y(L + 2.1)); e.globalAlpha = 1; }
      } else {
        for (const sg of [-1, 1]) {
          win(c + sg * 2.45 - (sg < 0 ? 1.5 : 0), c + sg * 2.45 + (sg > 0 ? 1.5 : 0), y + 0.85, y + 2.35, 0.35);
          // loggia: dark recess, kitchen window inside, parapet panel in front
          const lx0 = sg > 0 ? c + 6.5 : c - 9.3, lx1 = sg > 0 ? c + 9.3 : c - 6.5;
          g.fillStyle = '#3a3a3e'; g.fillRect(X(lx0), Y(y + 2.6), X(lx1) - X(lx0), Y(y) - Y(y + 2.6));
          win(sg > 0 ? c + 7.6 : c - 9.0, sg > 0 ? c + 9.0 : c - 7.6, y + 1.0, y + 2.35, 0.5);
          g.fillStyle = '#d2cec2'; g.fillRect(X(lx0), Y(y + 1.0), X(lx1) - X(lx0), Y(y) - Y(y + 1.0));
          g.strokeStyle = 'rgba(80,76,68,.6)'; g.strokeRect(X(lx0), Y(y + 1.0), X(lx1) - X(lx0), Y(y) - Y(y + 1.0));
          e.fillStyle = '#000'; e.fillRect(X(lx0), Y(y + 1.0), X(lx1) - X(lx0), Y(y) - Y(y + 1.0));
        }
      }
    }
    if (!back) { g.fillStyle = '#2a2420'; g.fillRect(X(c - 1.25), Y(2.1), X(1.0), Y(0) - Y(2.1)); }
    else for (let i = 0; i < 2; i++) { g.fillStyle = '#2a2a2a'; g.fillRect(X(c - 8 + i * 15), Y(0.9), X(1), Y(0.4) - Y(0.9)); }
  }
  const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1 / 76, 1 / BLD_H); t.anisotropy = maxAniso; return t; };
  const em2 = mk(em, true);
  // a rim of snow along the roof edge with icicles under it
  g.fillStyle = '#e2eaf6'; g.fillRect(0, 0, W, 4 * px); for (let i = 0; i < 260; i++) g.fillRect(rnd() * W, 0, 1.4 * px, rr(5, 13) * px);
  const rel = mk(ro, false);
  return std({ map: mk(base, true), emissiveMap: em2, emissive: 0xffffff, emissiveIntensity: 1.35, roughness: 1, roughnessMap: rel, bumpMap: rel, bumpScale: 3, metalness: 0 });
}
const W_M = {};
function initWorldMaterials() {
  W_M.front = withSeed(11, () => facadeAtlas(false));
  W_M.back = withSeed(12, () => facadeAtlas(true));
  W_M.gable = std({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b3afa4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,58,52,.5)'; g.lineWidth = 3; for (let y = 0; y < h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } noise(g, w, h, 16); }, [1 / 10, 1 / 10]), roughness: 0.95 });
  M.snow.userData.sparkle = true;
  for (const m of [W_M.front, W_M.back, W_M.gable]) m.userData.wall = true;
  // a roof under trodden snow, bitumen showing through
  W_M.roof = std({ map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#cfd8e6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = rr(60, w - 60), y = rr(60, h - 60), r = rr(16, 58), gr = g.createRadialGradient(x, y, r * 0.2, x, y, r); gr.addColorStop(0, 'rgba(52,54,62,.8)'); gr.addColorStop(0.7, 'rgba(70,74,84,.45)'); gr.addColorStop(1, 'rgba(120,130,146,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.strokeStyle = 'rgba(60,64,74,.28)'; g.lineWidth = 2; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } noise(g, w, h, 20); }, [1 / 13, 1 / 13]), roughness: 0.95 });
  W_M.roof.userData.sparkle = true;
  // a winter road: two dark wheel tracks, packed snow between and beside them, patches of ice that mirror the lamps
  const ice = []; for (let i = 0; i < 26; i++) ice.push([rnd() * 512, rnd() * 512, rr(26, 90), 0.35 + rnd() * 0.5]);
  const blob = (g, x, y, r, sq, c, a) => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { if (x + ox < -r || x + ox > 512 + r || y + oy < -r || y + oy > 512 + r) continue; g.save(); g.translate(x + ox, y + oy); g.scale(1, sq); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(0.55, `rgba(${c},${a * 0.7})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); } };
  const spots = []; for (let i = 0; i < 150; i++) spots.push([rnd() * 512, rnd() * 512, rr(10, 60), rr(0.4, 1), rr(0.1, 0.42)]);
  const road = (g, w, h, rough) => {
    g.fillStyle = rough ? '#00c800' : '#5c6069'; g.fillRect(0, 0, w, h);
    for (const [x, y, r, q, a] of spots) blob(g, x, y, r, q, rough ? '0,240,0' : '196,206,222', a);
    for (const [x, y, r, q] of ice) blob(g, x, y, r, q, rough ? '0,34,0' : '52,60,78', 0.85);
    if (!rough) noise(g, w, h, 26);
  };
  W_M.asphalt = std({ map: canvasTex(512, 512, (g, w, h) => road(g, w, h, false), [1 / 12, 1 / 12]), roughnessMap: canvasTex(512, 512, (g, w, h) => road(g, w, h, true), [1 / 12, 1 / 12], false), roughness: 1, metalness: 0 });
  W_M.path = std({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#9aa0aa'; g.fillRect(0, 0, w, h); noise(g, w, h, 30); g.fillStyle = 'rgba(235,240,248,.55)'; for (let i = 0; i < 40; i++) g.fillRect(rr(0, w), rr(0, h), rr(3, 18), rr(2, 8)); }, [1 / 4, 1 / 4]), roughness: 0.9 });
  W_M.ground = std({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8e0ec'; g.fillRect(0, 0, w, h); noise(g, w, h, 22); g.fillStyle = 'rgba(160,175,200,.18)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(rr(0, w), rr(0, h), rr(6, 30), rr(3, 10), rnd() * 3, 0, 7); g.fill(); } }, [1 / 8, 1 / 8]), roughness: 0.92 });
  W_M.ground.userData.sparkle = true;
  W_M.asphalt.userData.road = W_M.path.userData.road = true;
  W_M.pole = std({ color: 0x4a4c50, roughness: 0.6, metalness: 0.5 });
  W_M.lampHead = std({ color: 0xffe0a0, emissive: 0xffc070, emissiveIntensity: 5 });
  W_M.pool = new THREE.MeshBasicMaterial({ map: T.glow, color: 0xffb060, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  W_M.cone = new THREE.MeshBasicMaterial({ map: canvasTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c8c8c8'); gr.addColorStop(0.25, '#484848'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), color: 0xffb060, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  W_M.glowPts = dotMat({ map: T.glow, color: 0xffc070, size: 3.2, lens: true, blending: THREE.AdditiveBlending });
  W_M.porchGlow = dotMat({ map: T.glow, color: 0xffe0a0, size: 1.4, lens: true, blending: THREE.AdditiveBlending });
  W_M.car = [0xc8c0a8, 0x8a2a24, 0x2a4a7a, 0x3a6a3a, 0xd8b040, 0x6a6a72, 0xe8e8e0].map(c => { const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.07 }); m.userData.frost = true; return m; });
  W_M.carGlass = std({ color: 0x1a2028, roughness: 0.1, metalness: 0.5 });
  W_M.trunkB = std({ map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#d6d2c6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(30,26,24,.85)'; for (let i = 0; i < 46; i++) g.fillRect(rnd() * w, rnd() * h, rr(4, 26), rr(1, 5)); noise(g, w, h, 16); }), roughness: 0.9 });
  W_M.trunk = std({ color: 0x3a2a1e, roughness: 1 });
  W_M.fir = std({ map: firTex(), vertexColors: true, roughness: 0.9, alphaTest: 0.32, side: THREE.DoubleSide }); W_M.fir.alphaToCoverage = true;
  W_M.green = std({ color: 0x2a6a3a, roughness: 0.7 });
  W_M.yellow = std({ color: 0xd8a030, roughness: 0.6 });
  W_M.redP = std({ color: 0xb83a2a, roughness: 0.6 });
  W_M.numAtlas = canvasTex(512, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = '#1d3a6a'; g.fillRect(i * 64, 0, 64, 64); g.strokeStyle = '#e8e8e8'; g.lineWidth = 3; g.strokeRect(i * 64 + 4, 4, 56, 56); g.fillStyle = '#f0f0f0'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), i * 64 + 32, 34); } });
  W_M.num = std({ map: W_M.numAtlas, roughness: 0.5 });
  W_M.entDoor = std({ color: 0x6a3a22, roughness: 0.6 });
  // instanced geometries shared by all blocks
  W_M.firGeo = firGeo();
  W_M.cedar = std({ map: PHOTO.cedar, vertexColors: true, roughness: 0.9, alphaTest: 0.32, side: THREE.DoubleSide }); W_M.cedar.alphaToCoverage = true;
  W_M.cedarGeo = [cedarGeo(0), cedarGeo(1)];
  const birch = [new THREE.CylinderGeometry(0.1, 0.16, 7, 7).translate(0, 3.5, 0)];
  for (let i = 0; i < 11; i++) {
    const L = 2.5 - i * 0.12, tilt = 0.55 + (i % 3) * 0.12, put = (b) => { b.rotateZ(tilt); b.rotateY(i * 2.4); b.translate(0, 2.7 + i * 0.4, 0); birch.push(b); };
    put(new THREE.CylinderGeometry(0.012, 0.045, L, 4, 1, true).translate(0, L / 2, 0));
    for (const [y, a] of [[0.45, 0.7], [0.65, -0.8], [0.85, 0.6]]) put(new THREE.CylinderGeometry(0.004, 0.016, L * 0.42, 3, 1, true).translate(0, L * 0.21, 0).rotateX(a).translate(0, L * y, 0));
  }
  W_M.birchGeo = mergeGeometries(birch.map(g => g.toNonIndexed()));
  W_M.firGeo.userData.shared = W_M.birchGeo.userData.shared = true;
}

// a spruce: tiers of drooping jagged branches, green underneath, white with snow on top (vertex colours)
// needles on a drooping branch with snow lying along the top; the strip at the bottom is bark for the trunk
function firTex() {
  return withSeed(77, () => { const t = canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    const G = ['#0f2a1a', '#173822', '#1f4a2c', '#2a5a36', '#12301e'];
    const twig = (x, y, a, len, wd) => { g.strokeStyle = '#3a2a1c'; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
      for (let d = 0; d < len; d += 1.5) for (const s of [-1, 1]) { const b = a + s * rr(0.55, 1.0), l = rr(9, 17) * (1 - 0.45 * d / len), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; g.strokeStyle = pick(G); g.lineWidth = rr(1.4, 2.5); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); g.stroke(); } };
    const my = 116, side = [];
    for (let i = 0; i < 13; i++) { const x = 14 + i * 34, L = (118 - i * 7.4) * rr(0.85, 1.05); for (const s of [-1, 1]) side.push([x + (s > 0 ? 12 : 0), my, s * rr(0.72, 0.95), L]); }
    for (const [x, y, a, L] of side) { twig(x, y, a, L, 2.5); for (const k of [0.35, 0.62]) twig(x + Math.cos(a) * L * k, y + Math.sin(a) * L * k, a - Math.sign(a) * 0.6, L * 0.36, 1.5); }
    twig(0, my, 0, w - 20, 5);
    // snow in clumps along the twigs
    const lump = (x, y, r) => { for (let i = 0; i < 7; i++) { g.fillStyle = pick(['#eef4fc', '#dde7f5', '#cbd8ec']); g.beginPath(); g.ellipse(x + rr(-r, r), y + rr(-r, r) * 0.7, rr(2, r * 0.75), rr(1.6, r * 0.5), rnd() * 3, 0, 7); g.fill(); } };
    for (const [x, y, a, L] of side) for (let d = L * 0.12; d < L * 0.9; d += rr(7, 15)) if (rnd() < 0.66) lump(x + Math.cos(a) * d, y + Math.sin(a) * d, rr(4, 9) * (1 - 0.35 * d / L));
    for (let x = 8; x < w - 40; x += 11) if (rnd() < 0.7) lump(x, my, rr(4, 8));
    { const im = PHOTO.bark.image; g.save(); g.translate(0, h); g.rotate(-Math.PI / 2); for (let i = 0; i < 4; i++) g.drawImage(im, 0, 0, im.width / 3, im.height, 0, i * w / 4, 20, w / 4); g.restore(); }
  }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; });
}
// a spruce: whorls of drooping branches, each a folded card of needles; lit as one soft volume, darker towards the trunk
function firGeo() {
  const pos = [], nor = [], col = [], uv = [], V = [], put = (i) => { const v = V[i]; pos.push(v[0], v[1], v[2]); uv.push(v[3], v[4]); nor.push(v[5], v[6], v[7]); col.push(v[8], v[8], v[8]); };
  const T0 = new THREE.CylinderGeometry(0.03, 0.17, 5.6, 6, 1, true).translate(0, 2.8, 0).toNonIndexed(), tp = T0.attributes.position, tn = T0.attributes.normal, tu = T0.attributes.uv;
  for (let i = 0; i < tp.count; i++) { pos.push(tp.getX(i), tp.getY(i), tp.getZ(i)); nor.push(tn.getX(i), tn.getY(i), tn.getZ(i)); uv.push(tu.getY(i), 0.01 + tu.getX(i) * 0.05); col.push(1, 1, 1); }
  let sd = 7; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, K = 14;
  for (let k = 0; k < K; k++) {
    const f = k / (K - 1), y = 0.95 + 5.0 * Math.pow(f, 0.92), n = k < 5 ? 7 : k < 10 ? 6 : k < 12 ? 5 : 4, R0 = 1.95 * Math.pow(1 - f, 0.85) + 0.2;
    for (let i = 0; i < n; i++) {
      const a = k * 2.4 + (i + rn() * 0.35) / n * 6.2832, L = R0 * (0.84 + rn() * 0.28), w = L * 0.36 + 0.09, dr = (0.2 + rn() * 0.12) * (1 - f * 0.6), c = Math.cos(a), s = Math.sin(a), yy = y + (rn() - 0.5) * 0.18, rise = f > 0.8 ? 0.5 : 0.05, b = V.length = 0;
      for (const [u, fall] of [[0, 0], [0.55, dr * 0.55 - rise * 0.5], [1, dr * 1.25 - rise]]) for (const e of [-1, 0, 1]) {
        const r = L * u, q = e * w * (u === 1 ? 0.75 : 1), x = c * r - s * q, z = s * r + c * q, up = 0.75 + f * 0.2, h = Math.hypot(x, z) || 1;
        const nx = x / h * 0.75, nz = z / h * 0.75, nl = Math.hypot(nx, up, nz);
        V.push([x, yy - fall * L - Math.abs(e) * w * 0.42, z, u, 0.085 + (e + 1) / 2 * 0.915, nx / nl, up / nl, nz / nl, 0.5 + 0.55 * u + f * 0.12]);
      }
      void b; for (let g = 0; g < 2; g++) for (let e = 0; e < 2; e++) { const o = g * 3 + e; put(o); put(o + 1); put(o + 3); put(o + 1); put(o + 4); put(o + 3); }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, z] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z));
  return g;
}

// ---------- block layout ----------
// a building: block-local centre (x,z), rotation, number of sections; local +z is the entrance side
function blockPlan(bx, bz) {
  const h = hash2(bx, bz), t = (bx === 0 && bz === 0) ? 0 : h % 4;
  if (isLuna(bx, bz) || isDino(bx, bz) || isSea(bx, bz) || isFoot(bx, bz) || isMuseum(bx, bz) || isLab(bx, bz)) return { t: 8, h, park: true, open: true, bld: [], yard: 'none', yc: [53, 53] };
  if (isGiant(bx, bz)) return { t: 7, h, lot: true, open: true, bld: [], yard: 'none', yc: [53, 53] };
  if (isSquare(bx, bz)) return { t: 6, h, square: true, open: true, bld: [], yard: 'none', yc: [53, 53] };
  if (isCastle(bx, bz)) return { t: 5, h, castle: true, open: true, bld: [], yard: 'none', yc: [53, 53] };
  // two sunk houses leaning up to a stunt deck (52_ruins.js)
  if (isRuin(bx, bz)) return { t: 4, h, ruin: true, bld: [[26, 36, -Math.PI / 2, 3, 'ruin'], [74, 36, -Math.PI / 2, 3, 'ruin'], [50, 72, Math.PI, 4, 'deck']], yard: 'play', yc: [50, 40] };
  const P = [
    { bld: [[50, 30, 0, 4], [50, 72, Math.PI, 4]], yard: 'play', yc: [50, 51] },
    { bld: [[44, 30, 0, 4], [86, 62, -Math.PI / 2, 2]], yard: 'park', yc: [44, 60] },
    { bld: [[50, 26, 0, 4], [28, 74, Math.PI, 2], [72, 74, Math.PI, 2]], yard: 'play', yc: [50, 52] },
    { bld: [[30, 50, Math.PI / 2, 4], [74, 30, 0, 2], [74, 72, Math.PI, 2]], yard: 'park', yc: [62, 51] }
  ][t];
  return { t, h, ...P };
}
const blocks = new Map();
let homeSection = null;
const yardAnims = [];
// only the top of a snow bank is above the ground
const bankGeo = () => new THREE.SphereGeometry(1, 14, 4, 0, 6.2832, 0, 0.9);
// a block is built in slices of a few milliseconds, out of sight until it is whole. Between the slices the world goes on, so
// the random row and the owner of new walls belong to the job and are put in place only while it works
function* blockParts(J) {
  const { bx, bz, plan } = J, key = J.key;
  const G = group(bx * BLOCK, 0, bz * BLOCK, 0, scene); G.name = 'block' + key; G.visible = false;
  const B = { key, bx, bz, g: G, cols: [], surfs: [], sections: [], lamps: [], lampL: [], anims: [], porch: [], props: [], cars: [] };
  J.B = BUILD = B; B.park = !!plan.park;
  {
    // roads on the west and south edges; some segments are missing, which turns crossings into T-junctions
    const rw = roadW(bx, bz), rs = roadS(bx, bz);
    mesh(quadsGeo([[-ROAD / 2, ROAD / 2, -ROAD / 2, ROAD / 2]], (u, v) => [u, 0.012, v], [0, 1, 0]), W_M.asphalt, 0, 0, 0, G, { cast: false });
    if (rw) mesh(quadsGeo([[-ROAD / 2, ROAD / 2, ROAD / 2, BLOCK - ROAD / 2]], (u, v) => [u, 0.012, v], [0, 1, 0]), W_M.asphalt, 0, 0, 0, G, { cast: false });
    if (rs) mesh(quadsGeo([[ROAD / 2, BLOCK - ROAD / 2, -ROAD / 2, ROAD / 2]], (u, v) => [u, 0.014, v], [0, 1, 0]), W_M.asphalt, 0, 0, 0, G, { cast: false });
    if (rw) bnd(ROAD / 2, ROAD / 2 + 0.25, 0, 0.14, ROAD / 2, BLOCK - ROAD / 2, M.grey, G);
    if (rs) bnd(ROAD / 2, BLOCK - ROAD / 2, 0, 0.14, ROAD / 2, ROAD / 2 + 0.25, M.grey, G);
    // snow banks along the roads
    if (rw) for (let i = 0; i < 16; i++) { const s = mesh(bankGeo(), M.snow, ROAD / 2 + 0.8, -0.55, rr(8, 92), G, { cast: false }); s.scale.set(0.8, 0.8, rr(2, 4)); }
    if (rs) for (let i = 0; i < 16; i++) { const s = mesh(bankGeo(), M.snow, rr(8, 92), -0.55, ROAD / 2 + 0.8, G, { cast: false }); s.scale.set(rr(2, 4), 0.8, 0.8); }
    if (!rw) funStrip(B, G, 'z');
    if (!rs) funStrip(B, G, 'x');
    yield;
    for (const [j, [x, z, ry, n, kind]] of plan.bld.entries()) { if (kind) buildRuin(B, G, x, z, ry, n, j, kind); else buildBuilding(B, G, x, z, ry, n, j, plan); yield; }
    if (plan.castle) buildCastle(B, G); else if (plan.square) buildSquare(B, G); else if (plan.lot) buildLot(B, G); else if (plan.park) { /* 54_luna and the like put one moving copy here */ } else buildYard(B, G, plan);
    yield;
    // a few parked cars along the walkways
    const used = [];
    for (let i = 0; i < (plan.open ? 0 : 5); i++) {
      const b = plan.bld[i % plan.bld.length], ry = b[2], L = b[3] * SEC_L;
      if (b[4]) continue;
      const lx = rr(-L / 2 + 3, L / 2 - 3), lz = 11.5;
      if (used.some(u => u[0] === b && Math.abs(u[1] - lx) < 5.5)) continue;
      used.push([b, lx]);
      const c = Math.cos(ry), s = Math.sin(ry);
      car(B, G, b[0] + lx * c + lz * s, b[1] - lx * s + lz * c, ry + (rnd() < 0.5 ? 0 : Math.PI));
    }
    // the strange zone has a tank or a monster truck in some blocks, the ruins always a truck beside the foot of a slope
    if (plan.open) { /* its own vehicles only */ }
    else if (plan.ruin) { car(B, G, 38, 1.5, -Math.PI / 2); B.cars[B.cars.length - 1].kind = 'truck'; }
    else if (B.cars.length && weirdAt((bx + 0.5) * BLOCK, (bz + 0.5) * BLOCK) > 0.2 && hash2(bx * 17 + 3, bz * 19 + 5) % 3 === 0) B.cars[0].kind = ['tank', 'truck', 'fly'][hash2(bx, bz * 7) % 3];
    // and one flying car waits at the home house
    else if (bx === 0 && bz === 0 && B.cars.length) { B.cars[0].kind = 'fly'; if (SQ.wins && B.cars.length > 1) B.cars[1].kind = 'sleigh'; }
  }
  rnd = J.out; J.seeded = false; yield;
  // lamp glows: one Points per block, light pools merged into one mesh
  if (B.lamps.length) {
    const im = dyn(new THREE.InstancedMesh(lampGeo(), [W_M.pole, W_M.lampHead], B.lampL.length));
    B.lampL.forEach((L, i) => im.setMatrixAt(i, L.m)); im.castShadow = true; im.receiveShadow = true;
    G.add(im); B.lampIM = im;
    B.lampPts = dots(new Float32Array(B.lamps.flatMap(l => [l.x - bx * BLOCK, l.y, l.z - bz * BLOCK])), W_M.glowPts); G.add(B.lampPts);
    const pools = B.lamps.map(l => new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2).translate(l.x - bx * BLOCK, 0.05, l.z - bz * BLOCK));
    const pm = new THREE.Mesh(mergeGeometries(pools), W_M.pool); pm.renderOrder = 2; G.add(pm); B.lampPool = pm; pools.forEach(p => p.dispose());
  }
  if (B.lamps.length) {
    const cone = B.lamps.map(l => new THREE.ConeGeometry(3.3, 6.6, 18, 1, true).translate(l.x - bx * BLOCK, l.y - 3.35, l.z - bz * BLOCK));
    const cm = new THREE.Mesh(mergeGeometries(cone), W_M.cone); cm.renderOrder = 2; dyn(cm); G.add(cm); B.lampCone = cm; B.coneV = cone[0].attributes.position.count; cone.forEach(p => p.dispose());
  }
  if (B.porch.length) G.add(dots(new Float32Array(B.porch.flatMap(p => [p.x, p.y, p.z])), W_M.porchGlow));
  yield; yield* bakeParts(G);
  weirdBlock(B, G);
  portalBlock(B, G);
  G.visible = true;
  blocks.set(key, B);
}
let blockJob = null;
function blockStart(bx, bz) { const plan = blockPlan(bx, bz), J = { bx, bz, plan, key: bx + ',' + bz, R: mulberry(plan.h), seeded: true, out: null, B: null }; J.it = blockParts(J); return J; }
function blockSlice(J) { const r0 = rnd, b0 = BUILD; J.out = r0; if (J.seeded) rnd = J.R; BUILD = J.B; try { return J.it.next().done; } finally { rnd = r0; BUILD = b0; } }
function buildBlock(bx, bz) {
  const key = bx + ',' + bz, mine = blockJob && blockJob.key === key, J = mine ? blockJob : blockStart(bx, bz);
  if (mine) blockJob = null;
  while (!blockSlice(J)) { /* all at once */ }
  return J.B;
}
// 3, 5, 7 or 9 floors per building; the home house always has 9
function floorsOf(B, j) { if (isRuin(B.bx, B.bz)) return j === 2 ? RUIN_DECK : 5; return (B.bx === 0 && B.bz === 0 && j === 0) ? FLOORS : [3, 5, 5, 7, 9, 9, 9][hash2(B.bx * 31 + j * 7, B.bz * 17 + 3) % 7]; }
function buildBuilding(B, G, x, z, ry, n, j, plan) {
  const L = n * SEC_L, hx = L / 2, hz = SEC_D / 2;
  const fl = floorsOf(B, j), BH = F1 + FH * fl + 0.6;
  const bg = group(x, 0, z, ry, G);
  const uOff = 19 * (hash2(B.bx * 7 + j, B.bz * 13) % 4);
  const ents = [];
  for (let i = 0; i < n; i++) ents.push(-hx + SEC_L / 2 + i * SEC_L);
  // shell: front with entrance holes, back, gables, roof
  const fh = ents.map(c => [c - 1.25 + hx, c - 0.25 + hx, 0, 2.1]);
  mesh(quadsGeo(rectMinus(0, L, 0, BH, fh), (u, v) => [u - hx, v, hz], [0, 0, 1], uOff), W_M.front, 0, 0, 0, bg);
  mesh(quadsGeo([[0, L, 0, BH]], (u, v) => [hx - u, v, -hz], [0, 0, -1], uOff), W_M.back, 0, 0, 0, bg);
  for (const s of [-1, 1]) mesh(quadsGeo([[-hz, hz, 0, BH]], (u, v) => [s * hx, v, s * u], [s, 0, 0]), W_M.gable, 0, 0, 0, bg);
  // the stairwells come out on the roof: a hole over each, covered by its own booth
  mesh(quadsGeo(rectMinus(-hx, hx, -hz, hz, ents.map(c => [c - 1.5, c + 1.5, HATCH.zb, HATCH.zf])), (u, v) => [u, BH, v], [0, 1, 0]), W_M.roof, 0, 0, 0, bg);
  for (const [a, b, c, d] of [[-hx, hx, hz - 0.25, hz], [-hx, hx, -hz, -hz + 0.25], [-hx, -hx + 0.25, -hz, hz], [hx - 0.25, hx, -hz, hz]]) bnd(a, b, BH, BH + 0.45, c, d, M.concreteWall, bg);
  // shell colliders sit outside the wall planes so the interior stays free
  const segs = segMinus(-hx, hx, ents.map(c => [c - 1.25, c - 0.25]));
  for (const [a, b] of segs) col(bg, a, b, 0, BH, hz, hz + 0.3);
  col(bg, -hx, hx, 0, BH, -hz - 0.3, -hz); col(bg, -hx - 0.3, -hx, 0, BH, -hz, hz); col(bg, hx, hx + 0.3, 0, BH, -hz, hz);
  // the roof is solid too: a car or a player landing on it from a jump stays on top
  const cut = (x, z) => { const s = ACT.sec; if (!s || s.bg !== bg) return false; _cutV.set(x, BH, z).applyMatrix4(s.inv); return Math.abs(_cutV.x) < 1.62 && _cutV.z > HATCH.zb && _cutV.z < HATCH.zf; };
  col(bg, -hx, hx, BH - 0.3, BH, -hz, hz, { walk: true, cut }); surf(bg, -hx, hx, -hz, hz, BH, BH, 'z', { cut });
  // for physics a 3 m slab, or a car falling from a jump passes through in one step; walking ignores it (obb), so the top flats stay free
  { bg.updateWorldMatrix(true, false); const p = bg.localToWorld(new THREE.Vector3(0, BH - 1.5, 0)), q = bg.getWorldQuaternion(new THREE.Quaternion());
    B.cols.push({ obb: { p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w], h: [hx, 1.5, hz] }, x0: p.x - 1, x1: p.x + 1, y0: 0, y1: 0, z0: p.z - 1, z1: p.z + 1 }); }
  for (const [a, b, c, d] of [[-hx, hx, hz - 0.25, hz], [-hx, hx, -hz, -hz + 0.25], [-hx, -hx + 0.25, -hz, hz], [hx - 0.25, hx, -hz, hz]]) col(bg, a, b, BH, BH + 0.45, c, d, { walk: true });
  // front walkway
  mesh(quadsGeo([[-hx - 2, hx + 2, hz, hz + 4]], (u, v) => [u, 0.01, v], [0, 1, 0]), W_M.path, 0, 0, 0, bg, { cast: false });
  const streetX = Math.abs(Math.cos(ry)) > 0.5;
  const street = streetX ? STREETS_Z[((B.bz % 10) + 10) % 10] : STREETS_X[((B.bx % 10) + 10) % 10];
  const house = (hash2(B.bx, B.bz) >>> 4) % 60 + 1 + j * 2;
  const doorIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 2.1, 0.08), W_M.entDoor, n * 2);
  bg.add(doorIM);
  ents.forEach((c, i) => {
    const sg = group(c, 0, 0, 0, bg);
    // canopy, bench, number plate, porch light, entrance door
    bnd(-2.0, 0.5, 2.45, 2.6, hz, hz + 1.6, M.concreteWall, sg);
    bnd(-2.0, 0.5, 2.6, 2.66, hz, hz + 1.6, M.snow, sg, { cast: false });
    bnd(-1.9, 0.4, 0, 0.05, hz, hz + 1.8, M.concrete, sg, { cast: false });
    const plate = mesh(new THREE.PlaneGeometry(0.42, 0.42), W_M.num, -0.75, 2.85, hz + 0.01, sg, { cast: false });
    const uv = plate.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i % 8) / 8);
    sph(0.07, W_M.lampHead, -0.75, 2.38, hz + 0.5, sg, { cast: false });
    B.porch.push(toB(sg, -0.75, 2.38, hz + 0.5).sub(new THREE.Vector3(B.bx * BLOCK, 0, B.bz * BLOCK)));
    { const u = toB(sg, 0.9, 0.3, hz + 0.9); prop(B, 'urn', u.x - B.bx * BLOCK, 0.3, u.z - B.bz * BLOCK); }
    benchAt(B, sg, 2.6, hz + 1.4, 0);
    const m4 = new THREE.Matrix4().makeTranslation(c - 0.75, 1.05, hz - 0.05);
    doorIM.setMatrixAt(i, m4);
    const r4 = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(c + 1.66, BH + 1.0, 0.5);
    r4.multiply(new THREE.Matrix4().makeScale(0.88, 0.95, 0.8)); doorIM.setMatrixAt(n + i, r4);
    const sec = { B, bg, i, p: i + 1, n, floors: fl, street, house, doorIM, m4: m4.clone(), r4, roofY: BH };
    sec.cDoor = col(bg, c - 1.25, c - 0.25, 0, 2.1, hz - 0.1, hz + 0.1, { on: () => ACT.sec !== sec });
    bg.updateWorldMatrix(true, false);
    sec.m = new THREE.Matrix4().copy(bg.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(c, 0, 0));
    sec.inv = sec.m.clone().invert();
    sec.ent = new THREE.Vector3(-0.75, 0, hz + 0.6).applyMatrix4(sec.m);
    sec.hatch = new THREE.Vector3(2.4, 0, 0.5).applyMatrix4(sec.m);
    B.sections.push(sec);
    if (B.bx === 0 && B.bz === 0 && j === 0 && i === 1) homeSection = sec;
    // two street lamps per section in front
    for (const lx of [-6.5, 6.5]) lamp(B, sg, lx, hz + 8.5);
    // roof machine room
    bnd(-1.4, 1.4, BH, BH + 2.4, -3.8, -1.72, M.concreteWall, sg); bnd(-1.5, 1.5, BH + 2.4, BH + 2.5, -3.9, -1.72, M.snow, sg);
    col(sg, -1.4, 1.4, BH - 0.6, BH + 2.5, -3.8, -1.62, { walk: true }); surf(sg, -1.4, 1.4, -3.8, -1.7, BH + 2.5);
    // the booth over the stairs with the door to the roof (its inside is ATTIC in 40_stairs.js)
    const H = HATCH, bt = BH + H.H - 0.6;
    for (const [a, b, y0, y1, z0, z1] of [[-1.7, -1.52, BH, bt, -1.72, H.zf], [1.52, 1.7, BH, bt, -1.72, H.z0], [1.52, 1.7, BH, bt, H.z1, H.zf], [1.52, 1.7, BH + H.h, bt, H.z0, H.z1], [-1.7, 1.7, BH, bt, H.zf - 0.02, H.zf + 0.2]]) {
      bnd(a, b, y0, y1, z0, z1, M.concreteWall, sg); col(sg, a, b, y0 - 0.6 * (y0 === BH), y1, z0, z1, { walk: true });
    }
    // one body for the physics instead of eight
    { const p = toB(sg, 0, BH + 1.25, 0.8), q = sg.getWorldQuaternion(new THREE.Quaternion()); B.cols.push({ obb: { p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w], h: [1.6, 1.25, 4.6] }, x0: p.x - 1, x1: p.x + 1, y0: 0, y1: 0, z0: p.z - 1, z1: p.z + 1 }); }
    bnd(-1.85, 1.85, bt, bt + 0.12, -1.85, H.zf + 0.24, M.snow, sg); col(sg, -1.7, 1.7, bt, bt + 0.12, -1.72, H.zf + 0.2, { walk: true }); surf(sg, -1.85, 1.85, -1.85, H.zf + 0.24, bt + 0.12);
    sec.rDoor = col(sg, 1.52, 1.72, BH, BH + H.h, H.z0, H.z1, { on: () => ACT.sec !== sec });
    sph(0.08, W_M.lampHead, 1.8, BH + H.h + 0.12, 0.5, sg, { cast: false });
    B.porch.push(toB(sg, 1.85, BH + H.h + 0.12, 0.5).sub(new THREE.Vector3(B.bx * BLOCK, 0, B.bz * BLOCK)));
    // collective antennas, a vent and a bench to watch the city from
    const ax = -5.5 + (hash2(B.bx * 5 + i, B.bz * 9 + j) % 30) / 10;
    cyl(0.035, 0.045, 4.2, W_M.pole, ax, BH + 2.1, -2, sg, 6); for (const [w, y] of [[1.9, 4.0], [1.5, 3.55], [1.1, 3.1]]) { bnd(ax - 0.02, ax + 0.02, BH + y - 0.02, BH + y + 0.02, -2.5, -1.5, W_M.pole, sg, { cast: false }); for (const z of [-2.4, -2, -1.6]) bnd(ax - w / 2, ax + w / 2, BH + y - 0.015, BH + y + 0.015, z - 0.015, z + 0.015, W_M.pole, sg); }
    col(sg, ax - 0.1, ax + 0.1, BH, BH + 4.2, -2.1, -1.9, { walk: true });
    bnd(5.2, 6.2, BH, BH + 1.1, -3.2, -2.2, M.concreteWall, sg); bnd(5.05, 6.35, BH + 1.1, BH + 1.22, -3.35, -2.05, M.snow, sg); col(sg, 5.2, 6.2, BH, BH + 1.22, -3.2, -2.2, { walk: true }); surf(sg, 5.05, 6.35, -3.35, -2.05, BH + 1.22);
    bnd(3.6, 5.4, BH + 0.42, BH + 0.48, 3.4, 3.85, M.pine, sg); for (const x of [3.8, 5.2]) bnd(x - 0.05, x + 0.05, BH, BH + 0.42, 3.45, 3.8, M.dark, sg, { cast: false }); col(sg, 3.6, 5.4, BH, BH + 0.48, 3.4, 3.85, { walk: true }); surf(sg, 3.6, 5.4, 3.4, 3.85, BH + 0.48);
  });
  doorIM.instanceMatrix.needsUpdate = true;
}
// street lamp geometry (base at y=0), pole and lens as two material groups
let _lampGeo = null;
function lampGeo() {
  if (_lampGeo) return _lampGeo;
  const ni = (g) => g.index ? g.toNonIndexed() : g;
  const pole = new THREE.CylinderGeometry(0.08, 0.12, 7, 8).translate(0, 3.5, 0);
  const arm = new THREE.BoxGeometry(1.4, 0.06, 0.06).rotateZ(0.1).translate(-0.6, 6.9, 0);
  const head = new THREE.BoxGeometry(0.5, 0.14, 0.26).translate(-1.2, 6.86, 0);
  const lens = new THREE.BoxGeometry(0.4, 0.03, 0.18).translate(-1.2, 6.78, 0);
  const strip = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };
  _lampGeo = mergeGeometries([mergeGeometries([pole, arm, head].map(ni).map(strip)), strip(ni(lens))], true);
  _lampGeo.userData.shared = true;
  return _lampGeo;
}
function lamp(B, P, x, z) {
  const g = group(x, 0, z, 0, P);
  const c = col(g, -0.12, 0.12, 0, 7, -0.12, 0.12);
  const p = toB(g, -1.2, 6.7, 0);
  g.updateWorldMatrix(true, false);
  const L = { B, i: B.lamps.length, col: c, p, base: toB(g, 0, 0, 0), m: new THREE.Matrix4().copy(B.g.matrixWorld).invert().multiply(g.matrixWorld), ry: new THREE.Euler().setFromRotationMatrix(g.matrixWorld, 'YXZ').y, dead: false };
  c.lamp = L;
  B.lamps.push(p); B.lampL.push(L);
}
// parked cars are spawned as physics vehicles near the player (56_cars.js); here only the spec
function car(B, G, x, z, ry) {
  B.cars.push({ id: B.key + ':c' + B.cars.length, x: x + B.bx * BLOCK, z: z + B.bz * BLOCK, ry, color: rnd() * W_M.car.length | 0 });
}
// knockable things: world coords, spawned by 55_physics.js
// road segments: the west one is dropped only on even rows, the south one only where no west one
// is dropped at its two ends, so every crossing keeps at least three arms
const evenI = (v) => ((v % 2) + 2) % 2 === 0;
function roadW(bx, bz) { return !(evenI(bz) && hash2(bx * 3 + 1, bz * 5 + 2) % 3 === 0 && !(bx === 0 && bz === 0)); }
function roadS(bx, bz) {
  if (!evenI(bx) || hash2(bx * 7 + 3, bz * 11 + 5) % 3 !== 0 || (bx === 0 && bz === 0)) return true;
  return !(roadW(bx, bz) && roadW(bx, bz - 1) && roadW(bx + 1, bz) && roadW(bx + 1, bz - 1));
}
const rampMat = std({ map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#b88a58'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(40,25,10,.35)'; g.fillRect(0, y, w, 2); } g.fillStyle = '#f2c018'; g.fillRect(0, h - 26, w, 26); g.fillStyle = '#151515'; for (let x = -26; x < w; x += 26) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 13, h); g.lineTo(x + 26, h - 26); g.lineTo(x + 13, h - 26); g.fill(); } }), roughness: 0.8 });
const _rampGeos = new Map();
function rampGeo(L, w, H) {
  const k = L + ',' + w + ',' + H; if (_rampGeos.has(k)) return _rampGeos.get(k);
  const a = -L / 2, b = L / 2 - 0.4, c = L / 2, z0 = -w / 2, z1 = w / 2, pos = [], uv = [];
  // quads as two triangles, wound counter-clockwise seen from outside
  const quad = (p0, p1, p2, p3, u) => { pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); uv.push(...u[0], ...u[1], ...u[2], ...u[0], ...u[2], ...u[3]); };
  const tri = (p0, p1, p2) => { pos.push(...p0, ...p1, ...p2); uv.push(0, 0.5, 0, 0.5, 0, 0.5); };
  quad([a, 0, z1], [b, H, z1], [b, H, z0], [a, 0, z0], [[1, 1], [1, 0.1], [0, 0.1], [0, 1]]);
  quad([b, H, z1], [c, H, z1], [c, H, z0], [b, H, z0], [[1, 0.1], [1, 0], [0, 0], [0, 0.1]]);
  quad([c, H, z1], [c, 0, z1], [c, 0, z0], [c, H, z0], [[1, 0.5], [1, 0.6], [0, 0.6], [0, 0.5]]);
  for (const [zz, s] of [[z1, 1], [z0, -1]]) {
    if (s > 0) { tri([a, 0, zz], [c, 0, zz], [b, H, zz]); quad([b, H, zz], [c, 0, zz], [c, H, zz], [b, H, zz], [[0, .5], [0, .5], [0, .5], [0, .5]]); }
    else { tri([a, 0, zz], [b, H, zz], [c, 0, zz]); quad([b, H, zz], [c, H, zz], [c, 0, zz], [b, H, zz], [[0, .5], [0, .5], [0, .5], [0, .5]]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  _rampGeos.set(k, g); return g;
}
// a wedge ramp in block-local coords: rises along +axis (dir 1) or -axis (dir -1)
function ramp(B, G, x, z, axis, dir, len, wid, hgt, y0 = 0) {
  const along = axis === 'z';
  const m = mesh(rampGeo(len, wid, hgt), rampMat, x, y0, z, G); m.rotation.y = along ? (dir > 0 ? -Math.PI / 2 : Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
  const ang = Math.atan2(hgt, len - 0.4), slen = Math.hypot(len - 0.4, hgt);
  const wx = B.bx * BLOCK + x, wz = B.bz * BLOCK + z;
  // physics: a thin slab along the slope plus a block under the top lip
  B.cols.push({ ramp: { cx: wx + (along ? 0 : -dir * 0.2), cz: wz + (along ? -dir * 0.2 : 0), cy: y0 + hgt / 2, h: [along ? wid / 2 : slen / 2, 0.06, along ? slen / 2 : wid / 2], a: ang, axis, dir }, x0: wx - 1, x1: wx + 1, y0: 0, y1: 0, z0: wz - 1, z1: wz + 1 });
  // walking: a sloped surface and a wall under the high half
  const a0 = -len / 2, a1 = len / 2 - 0.4;
  if (along) {
    const za = z + dir * a0, zb = z + dir * a1;
    surf(G, x - wid / 2, x + wid / 2, Math.min(za, zb), Math.max(za, zb), y0 + (dir > 0 ? 0 : hgt), y0 + (dir > 0 ? hgt : 0), 'z');
    surf(G, x - wid / 2, x + wid / 2, Math.min(z + dir * a1, z + dir * len / 2), Math.max(z + dir * a1, z + dir * len / 2), y0 + hgt);
    col(G, x - wid / 2, x + wid / 2, y0, y0 + hgt * 0.5, Math.min(z, z + dir * len / 2), Math.max(z, z + dir * len / 2));
  } else {
    const xa = x + dir * a0, xb = x + dir * a1;
    surf(G, Math.min(xa, xb), Math.max(xa, xb), z - wid / 2, z + wid / 2, y0 + (dir > 0 ? 0 : hgt), y0 + (dir > 0 ? hgt : 0), 'x');
    surf(G, Math.min(x + dir * a1, x + dir * len / 2), Math.max(x + dir * a1, x + dir * len / 2), z - wid / 2, z + wid / 2, y0 + hgt);
    col(G, Math.min(x, x + dir * len / 2), Math.max(x, x + dir * len / 2), y0, y0 + hgt * 0.5, z - wid / 2, z + wid / 2);
  }
}
// a missing road segment becomes a snowy lot with ramps and stuff to smash
function funStrip(B, G, axis) {
  const P = (u, v) => axis === 'z' ? [v, u] : [u, v];
  const snow = mesh(quadsGeo([[-ROAD / 2, ROAD / 2, ROAD / 2, BLOCK - ROAD / 2]], (u, v) => axis === 'z' ? [u, 0.01, v] : [v, 0.01, u], [0, 1, 0]), M.snow, 0, 0, 0, G, { cast: false });
  snow.receiveShadow = true;
  const [x1, z1] = P(24, 0), [x2, z2] = P(76, 0);
  ramp(B, G, x1, z1, axis, 1, 7, 4.2, 1.5);
  ramp(B, G, x2, z2, axis, -1, 7, 4.2, 1.5);
  // a pyramid of boxes and a crate wall to fly into
  const [px, pz] = P(42, 0);
  for (let r = 0; r < 4; r++) for (let i = 0; i <= 3 - r; i++) { const off = (i - (3 - r) / 2) * 0.62; const [ox, oz] = P(0, off); prop(B, 'box', px + ox, 0.26 + r * 0.51, pz + oz, { ry: 0 }); }
  const [qx, qz] = P(58, 0);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const [ox, oz] = P(0, (i - 2) * 0.66); prop(B, 'crate', qx + ox, 0.31 + r * 0.61, qz + oz, { ry: 0 }); }
  // cone slalom
  for (let i = 0; i < 6; i++) { const [cx, cz] = P(12 + i * 1.8, (i % 2 ? 1.6 : -1.6)); prop(B, 'cone', cx, 0.3, cz); }
  for (let i = 0; i < 6; i++) { const [cx, cz] = P(82 + i * 1.6, (i % 2 ? 1.6 : -1.6)); prop(B, 'cone', cx, 0.3, cz); }
}
function benchAt(B, parent, x, z, r) {
  const g = group(x, 0, z, r, parent), p = toB(g, 0, 0, 0);
  const ry = new THREE.Euler().setFromRotationMatrix(g.matrixWorld, 'YXZ').y;
  parent.remove(g);
  prop(B, 'bench', p.x - B.bx * BLOCK, 0.43, p.z - B.bz * BLOCK, { ry });
}
function prop(B, type, x, y, z, o = {}) { B.props.push(Object.assign({ id: B.key + ':p' + B.props.length, type, x: x + B.bx * BLOCK, y, z: z + B.bz * BLOCK, ry: rnd() * 6.28 }, o)); }
function buildYard(B, G, plan) {
  const [cx, cz] = plan.yc;
  const fir = [], birch = [];
  for (let i = 0; i < 26; i++) {
    const x = rr(10, 90), z = rr(10, 90);
    // keep trees off buildings, paths and the playground
    let ok = Math.hypot(x - cx, z - cz) > 9;
    for (const [bx, bz, ry, n] of plan.bld) {
      const c = Math.cos(ry), s = Math.sin(ry), dx = x - bx, dz = z - bz;
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) < n * SEC_L / 2 + 3 && lz > -SEC_D / 2 - 3 && lz < SEC_D / 2 + 13) ok = false;
    }
    if (!ok) continue;
    (rnd() < 0.45 ? fir : birch).push([x, z, rr(0.8, 1.3), rr(0, 6)]);
    col(G, x - 0.18, x + 0.18, 0, 6.4, z - 0.18, z + 0.18);
  }
  // the home yard has the downloaded trees (12_models)
  const firs = B.bx || B.bz ? [[fir, W_M.firGeo, W_M.fir]] : W_M.cedarGeo.map((geo, k) => [fir.filter((_, i) => i % 2 === k), geo, W_M.cedar]);
  for (const [list, geo, mat] of [...firs, [birch, W_M.birchGeo, W_M.trunkB]]) {
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach(([x, z, s, r], i) => { e.set(0, r, 0); q.setFromEuler(e); m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m); });
    im.castShadow = true; im.receiveShadow = true; G.add(im);
  }
  const Y = group(cx, 0, cz, 0, G);
  if (plan.yard === 'play') {
    // swings
    const sw = group(-4, 0, 0, 0, Y);
    for (const s of [-1, 1]) { const a = cyl(0.05, 0.05, 2.6, W_M.redP, s * 1.2, 1.25, -0.4, sw, 8); a.rotation.x = 0.3; const b = cyl(0.05, 0.05, 2.6, W_M.redP, s * 1.2, 1.25, 0.4, sw, 8); b.rotation.x = -0.3; }
    cyl(0.05, 0.05, 2.5, W_M.redP, 0, 2.45, 0, sw, 8).rotation.z = Math.PI / 2;
    const seat = dyn(group(0, 2.45, 0, 0, sw));
    for (const s of [-1, 1]) cyl(0.012, 0.012, 1.95, M.metal, s * 0.25, -0.98, 0, seat, 4);
    box(0.6, 0.05, 0.3, W_M.yellow, 0, -1.95, 0, seat);
    const SW = { a: 0.05 };
    tagIt(seat, { label: () => t('world.raskachat_kacheli'), act: () => { SW.a = Math.min(1.0, SW.a + 0.45); noiseBurst(0.4, 1800, 8, 0.05, 'bandpass', 1400); } });
    B.anims.push((dt, t) => { seat.rotation.x = SW.a * Math.sin(t * 2.24); SW.a = Math.max(0.03, SW.a * Math.exp(-dt * 0.12)); });
    col(sw, -1.3, 1.3, 0, 2.5, -0.9, 0.9);
    // carousel
    const car0 = dyn(group(4, 0, 0, 0, Y));
    cyl(1.3, 1.3, 0.08, W_M.green, 0, 0.35, 0, car0, 24); cyl(0.06, 0.06, 1.1, M.metal, 0, 0.85, 0, car0, 8);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const r = cyl(0.03, 0.03, 1.2, W_M.yellow, Math.cos(a) * 0.6, 1.0, Math.sin(a) * 0.6, car0, 6); r.rotation.z = Math.PI / 2; r.rotation.y = -a; }
    const CR = { w: 0 };
    tagIt(car0, { label: () => t('world.raskrutit_karusel'), act: () => { CR.w = Math.min(6, CR.w + 2.5); noiseBurst(0.5, 600, 2, 0.08, 'bandpass', 300); } });
    B.anims.push((dt) => { car0.rotation.y += CR.w * dt; CR.w *= Math.exp(-dt * 0.35); });
    col(Y, 2.7, 5.3, 0, 1.0, -1.3, 1.3);
    // slide, sandbox, horizontal bar
    const sl = group(0, 0, -5, 0, Y);
    bnd(-0.4, 0.4, 0, 1.6, -1.6, -0.9, W_M.redP, sl); const ch = box(0.7, 0.05, 2.6, M.chrome, 0, 0.85, 0.15, sl); ch.rotation.x = 0.6;
    col(sl, -0.45, 0.45, 0, 1.6, -1.6, 1.2);
    const sb = group(0, 0, 5, 0, Y);
    for (const [w, d, x, z] of [[3, 0.12, 0, 1.5], [3, 0.12, 0, -1.5], [0.12, 3, 1.5, 0], [0.12, 3, -1.5, 0]]) box(w, 0.3, d, M.pine, x, 0.15, z, sb);
    box(2.9, 0.2, 2.9, M.snow, 0, 0.1, 0, sb, { cast: false });
    // snowman
    snowman(B, cx - 3, cz + 5);
    for (let i = 0; i < 4; i++) prop(B, 'box', cx + 6 + (i % 2) * 0.52, 0.25 + Math.floor(i / 2) * 0.5, cz - 6, { ry: 0 });
    // benches round the yard
    for (const [x, z, r] of [[-7, -3, Math.PI / 2], [7, 3, -Math.PI / 2]]) benchAt(B, Y, x, z, r);
  } else {
    // park: frozen paths, a monument, benches
    mesh(quadsGeo([[-1.5, 1.5, -18, 18]], (u, v) => [u, 0.011, v], [0, 1, 0]), W_M.path, 0, 0, 0, Y, { cast: false });
    mesh(quadsGeo([[-18, 18, -1.5, 1.5]], (u, v) => [u, 0.011, v], [0, 1, 0]), W_M.path, 0, 0, 0, Y, { cast: false });
    cyl(3, 3, 0.4, M.concreteWall, 0, 0.2, 0, Y, 24);
    box(1.2, 3.2, 1.2, M.concreteWall, 0, 2.0, 0, Y);
    const st = group(0, 3.6, 0, 0, Y), bm = std({ color: 0x5a6a5a, metalness: 0.7, roughness: 0.45 });
    // a cosmonaut figure on the pedestal
    sph(0.28, bm, 0, 1.7, 0, st); rbox(0.6, 1.0, 0.4, 0.15, bm, 0, 1.0, 0, st);
    for (const s of [-1, 1]) { cyl(0.11, 0.1, 0.9, bm, s * 0.16, 0.0 + 0.45, 0, st, 8); const a = cyl(0.08, 0.08, 0.8, bm, s * 0.42, 1.55, 0, st, 8); a.rotation.z = -s * 2.6; }
    col(Y, -0.7, 0.7, 0, 6, -0.7, 0.7);
    surf(Y, -3, 3, -3, 3, 0.4);
    for (const [x, z, r] of [[4, -6, Math.PI / 2], [-4, 6, -Math.PI / 2], [6, 4, Math.PI], [-6, -4, 0]]) benchAt(B, Y, x, z, r);
  }
  // garbage containers with a pile of boxes, crates, a snowman in the park, road works
  const gx = rr(20, 76);
  for (let i = 0; i < 3; i++) prop(B, 'cont', gx + i * 1.35, 0.55, 9.5, { ry: 0 });
  for (let i = 0; i < 6; i++) prop(B, i < 3 ? 'box' : 'crate', gx + 4.6 + (i % 3) * 0.62, 0.3 + (i < 3 ? 0 : 0.62), 9.6, { ry: rr(-0.2, 0.2) });
  for (let i = 0; i < 4; i++) prop(B, 'bin', rr(14, 86), 0.38, rr(14, 86));
  if (plan.yard === 'park') { snowman(B, cx + rr(5, 9), cz + rr(-9, -5)); for (let i = 0; i < 3; i++) prop(B, 'crate', cx - 8 + i * 0.7, 0.3, cz + 8); }
  if (rnd() < 0.5) { const z0 = rr(20, 70); for (let i = 0; i < 6; i++) prop(B, 'cone', rr(-2.5, 2.5) * 0, 0.25, z0 + i * 2.5, { ry: 0 }); }
}
function snowman(B, x, z) {
  prop(B, 'snow', x, 0.6, z, { r: 0.6 });
  prop(B, 'snow', x, 1.58, z, { r: 0.42 });
  prop(B, 'snow', x, 2.28, z, { r: 0.3, deco: 'face' });
}
function disposeBlock(B) {
  castleDrop(B); squareDrop(B);
  scene.remove(B.g);
  B.g.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
  blocks.delete(B.key);
}
const _cutV = new THREE.Vector3();
let worldR = 2, curBlock = '';
// fast in a car: full blocks only right around it, the lite city (51_lod.js) covers the rest
// the outer ring of full blocks: a wide arc on high quality, a narrow one (about 55 degrees each side) otherwise
function ring2Lim() { return Q === 2 ? -0.35 : 0.55; }
function fullR() { return DRIVE.car && DRIVE.car.b.velocity.length() > 14 ? 1 : worldR; }
function updateBlocks(px, pz, force) {
  const bx = Math.floor(px / BLOCK), bz = Math.floor(pz / BLOCK), key = bx + ',' + bz;
  if (key === curBlock && !force) return false;
  curBlock = key;
  const need = new Set();
  // the outer ring of full blocks only in front of the camera (51_lod.js builds and drops the rest as the view turns)
  const R = fullR();
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    const k = (bx + dx) + ',' + (bz + dz);
    if (Math.max(Math.abs(dx), Math.abs(dz)) >= 2 && !blocks.has(k) && !frontOf((bx + dx + 0.5) * BLOCK, (bz + dz + 0.5) * BLOCK, ring2Lim())) continue;
    need.add(k);
  }
  for (const B of [...blocks.values()]) if (!need.has(B.key) && !(ACT.sec && ACT.sec.B === B)) disposeBlock(B);
  // nearest blocks first, the rest one per frame (see pendingBlocks)
  const order = [...need].filter(k => !blocks.has(k)).map(k => k.split(',').map(Number)).sort((a, b) => Math.hypot(a[0] - bx, a[1] - bz) - Math.hypot(b[0] - bx, b[1] - bz));
  pendingBlocks.length = 0;
  for (const [x, z] of order) { if (Math.max(Math.abs(x - bx), Math.abs(z - bz)) <= (force ? 1 : 0)) buildBlock(x, z); else pendingBlocks.push([x, z]); }
  refreshWorldCols(bx, bz);
  return true;
}
const pendingBlocks = [];
// BLD.ms: how long the builder may work in one frame; the block the player is about to enter gets more
const BLD = { ms: 3, near: 6 };
function buildPending() {
  const t0 = performance.now();
  while (blockJob || pendingBlocks.length) {
    const [bx, bz] = curBlock.split(',').map(Number), ring = (x, z) => Math.max(Math.abs(x - bx), Math.abs(z - bz));
    if (!blockJob) { const [x, z] = pendingBlocks.shift(); if (blocks.has(x + ',' + z)) continue; blockJob = blockStart(x, z); }
    const J = blockJob, near = ring(J.bx, J.bz) <= 1;
    while (!blockSlice(J)) if (performance.now() - t0 > (near ? BLD.near : BLD.ms)) return;
    blockJob = null;
    // a neighbour of the player's block brings its walls and cars with it; one that was left behind meanwhile goes at once
    if (near) { refreshCols(); syncDynamic(); } else if (ring(J.bx, J.bz) > fullR()) disposeBlock(J.B);
    return;
  }
}
function refreshWorldCols(bx, bz) {
  worldCols = []; worldSurfs = [];
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const B = blocks.get((bx + dx) + ',' + (bz + dz)); if (B) { worldCols.push(...B.cols); worldSurfs.push(...B.surfs); } }
  if (GNT.g && GNT.vis) { worldCols.push(...GNT.cols); worldSurfs.push(...GNT.surfs); }
  for (const C of QUAKE.cracks) if (C.surf) worldSurfs.push(C.surf);
}
function refreshCols() { const [bx, bz] = curBlock.split(',').map(Number); if (curBlock) refreshWorldCols(bx, bz); }
function nearestSection(p, maxD) {
  let best = null, bd = maxD;
  // on a roof the way in is the booth, not the entrance under it
  for (const B of blocks.values()) for (const s of B.sections) { const e = p.y > s.roofY - 1.5 ? s.hatch : s.ent, d = Math.hypot(e.x - p.x, e.z - p.z); if (d < bd) { bd = d; best = s; } }
  return best;
}
function setSectionDoor(sec, visible) {
  const m = visible ? sec.m4 : new THREE.Matrix4().makeScale(0, 0, 0);
  sec.doorIM.setMatrixAt(sec.i, m); sec.doorIM.setMatrixAt(sec.n + sec.i, visible ? sec.r4 : m); sec.doorIM.instanceMatrix.needsUpdate = true;
}

// ---------- sky, ground, snow, outdoor lights ----------
const SKY = {};
// night: stars, moonlit clouds, the glow of the city; day: blue with the sun; far from home, an aurora
function skyColor(U) {
  const { Fn, If, vec2, vec3, vec4, float, floor, fract, dot, mix, smoothstep, abs, max, min, pow, sin, step, select, clamp: cl, positionLocal } = TSL;
  const h = Fn(([p0]) => { const p = fract(p0.mul(vec2(123.34, 456.21))).toVar(); p.addAssign(dot(p, p.add(45.32))); return fract(p.x.mul(p.y)); });
  const n2 = Fn(([p]) => { const i = floor(p).toVar(), f0 = fract(p).toVar(), f = f0.mul(f0).mul(f0.mul(-2).add(3)).toVar(); return mix(mix(h(i), h(i.add(vec2(1, 0))), f.x), mix(h(i.add(vec2(0, 1))), h(i.add(vec2(1, 1))), f.x), f.y); });
  const fbm = Fn(([p0]) => { const p = p0.toVar(), s = float(0).toVar(); for (let i = 0, a = 0.5; i < 4; i++, a *= 0.5) { s.addAssign(n2(p).mul(a)); p.assign(p.mul(2.03).add(17)); } return s; });
  return Fn(() => {
    const d = positionLocal.normalize().toVar(), y = d.y, c = vec3(0).toVar(), cov = float(0).toVar(), m = max(dot(d, U.uMoon), 0).toVar();
    const q = d.xz.div(max(y, 0).add(0.16)).toVar(), mv = vec2(U.uT.mul(0.006), U.uT.mul(0.003)), clouds = U.uHi.greaterThan(0.5).and(y.greaterThan(0.015));
    If(U.uD.greaterThan(0.5), () => {
      c.assign(mix(U.uHor, vec3(0.20, 0.42, 0.78), smoothstep(-0.02, 0.6, y))); c.assign(mix(c, vec3(0.74, 0.60, 0.92), U.uW.mul(0.45)));
      If(clouds, () => {
        const f = fbm(q.mul(1.1).add(mv)).toVar(), g = fbm(q.mul(1.1).add(U.uMoon.xz.mul(0.2)).add(mv)), k = smoothstep(0.48, 0.74, f).mul(smoothstep(0.015, 0.2, y));
        c.assign(mix(c, mix(vec3(0.74, 0.79, 0.88), vec3(1.05), cl(f.sub(g).mul(3).add(0.6), 0, 1)), k.mul(0.9)));
      });
      c.addAssign(vec3(1.0, 0.93, 0.75).mul(smoothstep(0.9994, 0.9997, m).mul(2).add(pow(m, 700).mul(0.6)).add(pow(m, 90).mul(0.22)).add(pow(m, 14).mul(0.14))));
      c.assign(pow(c, vec3(2.2)).mul(1.25));
    }).Else(() => {
      c.assign(mix(mix(vec3(0.25, 0.19, 0.25), vec3(0.34, 0.09, 0.36), U.uW), vec3(0.05, 0.075, 0.17), smoothstep(-0.02, 0.5, y)));
      If(clouds, () => {
        // clouds lit from below by the city and from above by the moon
        const f = fbm(q.mul(1.3).add(mv)).toVar(), g = fbm(q.mul(1.3).add(U.uMoon.xz.mul(0.18)).add(mv));
        cov.assign(smoothstep(0.46, 0.78, f).mul(smoothstep(0.015, 0.16, y)));
        const lit = cl(f.sub(g).mul(3).add(0.45), 0, 1), w = mix(mix(vec3(0.13, 0.13, 0.19), vec3(0.27, 0.32, 0.46), lit.mul(smoothstep(0.05, 0.5, y))), vec3(0.27, 0.20, 0.23), smoothstep(0.05, 0.4, y).oneMinus()).toVar();
        c.assign(mix(c, mix(w, w.mul(vec3(1.1, 0.5, 1.2)), U.uW), cov.mul(0.75)));
      });
      // stars: round, of different size, twinkling
      const a = abs(d).toVar(), uv = select(a.y.greaterThan(a.x).and(a.y.greaterThan(a.z)), d.xz.div(a.y), select(a.x.greaterThan(a.z), d.zy.div(a.x), d.xy.div(a.z))).mul(90).toVar();
      const id = floor(uv).toVar(), fr = fract(uv).sub(0.5), r = h(id.add(3.7)).toVar(), o = vec2(h(id), h(id.add(9.1))).sub(0.5).mul(0.6), mag = fract(r.mul(57)).toVar();
      const st = step(0.93, r).mul(smoothstep(0, mag.mul(0.1).add(0.16), fr.sub(o).length()).oneMinus()).mul(mag.mul(0.65).add(0.35)).mul(sin(U.uT.mul(mag.mul(5).add(2)).add(r.mul(90))).mul(0.2).add(0.8));
      c.addAssign(mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.85, 0.65), step(0.7, h(id.add(5)))).mul(st).mul(smoothstep(0.06, 0.4, y)).mul(cov.oneMinus()));
      c.addAssign(vec3(0.30, 0.36, 0.50).mul(pow(m, 220).mul(0.5).add(pow(m, 18).mul(0.16))));
      const au = U.uW.mul(smoothstep(0.04, 0.3, y)).mul(smoothstep(0.3, 0.8, y).oneMinus()).mul(pow(sin(TSL.atan(d.z, d.x).mul(5).add(y.mul(12)).add(U.uT.mul(0.5))).mul(0.5).add(0.5), 3)).toVar();
      c.addAssign(vec3(0.08, 0.6, 0.4).mul(au).mul(0.5).add(vec3(0.4, 0.1, 0.5).mul(au).mul(smoothstep(0.3, 0.6, y)).mul(0.4)));
      c.assign(pow(max(c, vec3(0)), vec3(2.2)));
    });
    return vec4(c, 1);
  })();
}
function buildSky() {
  const U = { uD: TSL.uniform(0), uHor: TSL.uniform(new THREE.Vector3(0.25, 0.19, 0.25)), uW: TSL.uniform(0), uT: TSL.uniform(0), uHi: TSL.uniform(1), uMoon: TSL.uniform(new THREE.Vector3(-0.5, 0.55, -0.67).normalize()) };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 16), new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.material.colorNode = skyColor(U); sky.material.uniforms = U;
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky); SKY.dome = sky;
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.32, 'rgba(240,240,230,1)'); gr.addColorStop(0.36, 'rgba(200,210,240,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(160,160,150,.35)'; for (const [x, y, r] of [[54, 52, 8], [74, 70, 6], [60, 78, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }), fog: false, depthWrite: false }));
  moon.scale.set(30, 30, 1); scene.add(moon); SKY.moon = moon;
  SKY.moonDir = new THREE.Vector3(-0.5, 0.55, -0.67).normalize();
  const hemi = new SkyLight(0x5f74b0, 0x33313c, 0.85); scene.add(hemi); SKY.hemi = hemi;
  const dl = new SunLight(0xa4bcf0, 1.5); dl.position.copy(SKY.moonDir).multiplyScalar(50); scene.add(dl); scene.add(dl.target); SKY.dl = dl;
  const ground = mesh(quadsGeo([[-240, 240, -240, 240]], (u, v) => [u, 0, v], [0, 1, 0]), W_M.ground, 0, 0, 0, scene, { cast: false });
  SKY.ground = ground;
  // street lights near the player
  SKY.spots = [];
  for (let i = 0; i < 3; i++) { const s = new THREE.SpotLight(0xffae58, 0, 32, 1.08, 0.75, 1.6); scene.add(s); scene.add(s.target); SKY.spots.push(s); }
  // snow: a box of flakes that wraps around the camera, culled inside the active section
  const N = isTouch ? 2500 : 6000, pos = new Float32Array(N * 3), rnd3 = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = Math.random() * 50; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = Math.random() * 50; rnd3[i] = Math.random(); }
  const { Fn, vec3, vec4, float, sin, cos, mod, abs, select } = TSL;
  const U2 = SKY.snowU = { uT: TSL.uniform(0), uCam: TSL.uniform(new THREE.Vector3()), uInv: TSL.uniform(new THREE.Matrix4()), uSec: TSL.uniform(0), uFall: TSL.uniform(0), uKeep: TSL.uniform(new THREE.Vector4()), uKeepH: TSL.uniform(-1) };
  const r = TSL.attribute('r', 'float'), B3 = vec3(50, 30, 50);
  const at = Fn(() => {
    const p = TSL.attribute('at', 'vec3').add(vec3(sin(U2.uT.mul(0.4).add(r.mul(20))).mul(1.2).add(U2.uT.mul(0.35)), U2.uFall.mul(r.mul(0.6).add(0.7)).negate(), cos(U2.uT.mul(0.3).add(r.mul(13)))));
    return mod(p.sub(U2.uCam).add(B3.mul(0.5)), B3).add(U2.uCam).sub(B3.mul(0.5));
  })();
  // no snow under the castle roof, inside the active section or below the ground
  const seen = Fn(() => {
    const p = TSL.positionLocal, K = U2.uKeep, l = U2.uInv.mul(vec4(p, 1)).xyz.toVar();
    const roof = p.y.lessThan(U2.uKeepH).and(p.x.greaterThan(K.x)).and(p.x.lessThan(K.y)).and(p.z.greaterThan(K.z)).and(p.z.lessThan(K.w));
    const room = U2.uSec.greaterThan(0.5).and(abs(l.x).lessThan(9.6)).and(abs(l.z).lessThan(5.6)).and(l.y.lessThan(BLD_H));
    return select(roof.or(room).or(p.y.lessThan(0)), float(0), float(1));
  })();
  const sm = dotMat({ at, size: seen.mul(r.mul(0.04).add(0.05)), fog: false }); sm.colorNode = vec4(0.78, 0.84, 0.95, dotFall(0.15, 0.5).oneMinus().mul(0.8));
  const snow = dots(pos, sm, { r: [rnd3, 1] }); snow.frustumCulled = false; scene.add(snow); SKY.snow = snow;
}
const _lampTmp = [];
function updateSky(t, cam, dt) {
  SKY.dome.position.copy(cam.position);
  SKY.moon.position.copy(cam.position).addScaledVector(SKY.moonDir, 300);
  SKY.ground.position.set(Math.round(cam.position.x / 40) * 40, 0, Math.round(cam.position.z / 40) * 40);
  SKY.snowU.uT.value = t; SKY.snowU.uCam.value.copy(cam.position);
  if (ACT.sec) { SKY.snowU.uInv.value.copy(ACT.sec.inv); SKY.snowU.uSec.value = 1; } else SKY.snowU.uSec.value = 0;
  // the three lamps nearest the camera get real spot lights
  _lampTmp.length = 0;
  for (const B of blocks.values()) for (const l of B.lamps) { const d = (l.x - cam.position.x) ** 2 + (l.z - cam.position.z) ** 2; if (d < 3600 && !l.dead) _lampTmp.push([d, l]); }
  _lampTmp.sort((a, b) => a[0] - b[0]);
  SKY.spots.forEach((s, i) => {
    const e = _lampTmp[i];
    if (!e) { s.intensity = 0; return; }
    s.position.copy(e[1]); s.target.position.set(e[1].x, 0, e[1].z);
    s.intensity = isDay() ? 0 : 100;
  });
}
