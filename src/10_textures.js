// ===== textures and materials =====
function wallpaper(p) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = p.base; g.fillRect(0, 0, w, h);
    if (p.style === 'flower') {
      g.fillStyle = 'rgba(120,92,58,0.10)'; g.fillRect(0, 0, 10, h); g.fillRect(128, 0, 10, h);
      const motif = (x, y, s) => {
        g.save(); g.translate(x, y); g.fillStyle = p.ink;
        for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -s * 0.55, s * 0.22, s * 0.42, 0, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = p.leaf; g.beginPath(); g.arc(0, 0, s * 0.2, 0, 7); g.fill();
        for (const a of [0.8, 2.35, 3.9, 5.5]) { g.beginPath(); g.ellipse(Math.cos(a) * s * 0.9, Math.sin(a) * s * 0.9, s * 0.1, s * 0.22, a, 0, 7); g.fill(); }
        g.restore();
      };
      for (let r = 0; r < 4; r++) { const y = 32 + r * 64, xs = r % 2 ? [0, 128, 256] : [64, 192]; for (const x of xs) motif(x + 4, y, 15); }
    } else if (p.style === 'stripe') {
      for (let x = 0; x < w; x += 64) { g.fillStyle = p.ink; g.globalAlpha = 0.25; g.fillRect(x, 0, 22, h); g.globalAlpha = 1; g.fillStyle = p.leaf; for (let y = 16; y < h; y += 32) { g.beginPath(); g.ellipse(x + 11, y, 4, 7, 0, 0, 7); g.fill(); } }
    } else if (p.style === 'diamond') {
      g.strokeStyle = p.ink; g.lineWidth = 2; g.globalAlpha = 0.55;
      for (let i = -256; i < 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i, 256); g.lineTo(i + 256, 0); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = p.leaf;
      for (let y = 0; y <= h; y += 64) for (let x = 0; x <= w; x += 64) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.beginPath(); g.arc(x + 32, y + 32, 3, 0, 7); g.fill(); }
    } else {
      g.fillStyle = p.ink;
      for (let y = 16, r = 0; y < h; y += 42, r++) for (let x = (r % 2) * 21 + 10; x < w; x += 42) { g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.lineTo(x + Math.cos(a + 0.63) * 3, y + Math.sin(a + 0.63) * 3); } g.fill(); }
      g.fillStyle = p.leaf; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 1.6, 0, 7); g.fill(); }
    }
    noise(g, w, h, 14);
  }, [2, 2]);
}
// lower part tiles, upper part paint; 256px = 1 m, v spans 0..2.6 m
function tiledWall(tile, tile2, grout, paint, tileH, tileSize = 0.15) {
  return canvasTex(256, 666, (g, w, h) => {
    const top = h - tileH / 2.6 * h, s = tileSize * 256;
    g.fillStyle = paint; g.fillRect(0, 0, w, top);
    g.fillStyle = grout; g.fillRect(0, top, w, h - top);
    for (let y = h, r = 0; y > top; y -= s, r++) for (let x = 0, c = 0; x < w; x += s, c++) {
      g.fillStyle = (tile2 && (r + c) % 7 === 0) ? tile2 : tile; g.fillRect(x + 1.5, y - s + 1.5, s - 3, Math.min(s - 3, y - top - 1.5));
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 3, y - s + 3, s * 0.35, 3);
    }
    g.fillStyle = 'rgba(40,40,40,.5)'; g.fillRect(0, top - 3, w, 4);
    noise(g, w, h, 8);
  }, [1, 1 / 2.6]);
}
function floorTiles(c1, c2, grout, size, checker) {
  return canvasTex(256, 256, (g, w, h) => {
    const s = size * 256; g.fillStyle = grout; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += s, r++) for (let x = 0, c = 0; x < w; x += s, c++) { g.fillStyle = checker && (r + c) % 2 ? c2 : (rnd() < 0.12 ? c2 : c1); g.fillRect(x + 1, y + 1, s - 2, s - 2); }
    noise(g, w, h, 14);
  }, [1, 1]);
}
function woodTex(base, line) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) { g.strokeStyle = line.replace('A', rr(0.06, 0.26).toFixed(2)); g.lineWidth = rr(0.5, 2.4); g.beginPath(); let x = rr(0, w); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) { x += rr(-2.5, 2.5); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 2; i++) { const cx = rr(20, w - 20), cy = rr(20, h - 20); for (let r = 2; r < 16; r += 3) { g.strokeStyle = line.replace('A', '0.22'); g.beginPath(); g.ellipse(cx, cy, r * 0.6, r * 1.7, 0, 0, 7); g.stroke(); } }
  });
}
function rugTex(w, h, p) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = p.field; g.fillRect(0, 0, w, h);
    const dia = (cx, cy, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy - ry); g.lineTo(cx + rx, cy); g.lineTo(cx, cy + ry); g.lineTo(cx - rx, cy); g.closePath(); g.fill(); };
    const s = Math.min(w, h) / 10;
    for (let y = s / 2, r = 0; y < h; y += s, r++) for (let x = (r % 2) * s / 2; x < w; x += s) dia(x, y, s * 0.16, s * 0.16, p.dots);
    const b = Math.min(w, h) * 0.12;
    g.fillStyle = p.border; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h);
    const st = b * 0.9;
    for (let x = b * 0.5; x < w; x += st) for (const y of [b / 2, h - b / 2]) { dia(x, y, b * 0.32, b * 0.32, p.accent); dia(x, y, b * 0.13, b * 0.13, p.light); }
    for (let y = b * 1.4; y < h - b; y += st) for (const x of [b / 2, w - b / 2]) { dia(x, y, b * 0.32, b * 0.32, p.accent); dia(x, y, b * 0.13, b * 0.13, p.light); }
    g.lineWidth = Math.max(2, b * 0.07);
    g.strokeStyle = p.light; g.strokeRect(b * 0.08, b * 0.08, w - b * 0.16, h - b * 0.16); g.strokeRect(b, b, w - 2 * b, h - 2 * b);
    g.strokeStyle = p.accent; g.strokeRect(b * 1.18, b * 1.18, w - 2.36 * b, h - 2.36 * b);
    const long = w >= h, n = 3;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const cx = long ? b + (w - 2 * b) * t : w / 2, cy = long ? h / 2 : b + (h - 2 * b) * t;
      const Rm = (long ? h - 2 * b : w - 2 * b) * 0.4;
      const cols = [p.border, p.light, p.accent, p.field2, p.light, p.accent, p.border];
      cols.forEach((c, k) => { const f = 1 - k / cols.length; dia(cx, cy, Rm * f * (long ? 0.62 : 1), Rm * f * (long ? 1 : 0.62), c); });
    }
    noise(g, w, h, 28);
  });
}

const T = {};
T.wpLiving = wallpaper({ base: '#c4b28c', ink: '#8c6b44', leaf: '#6f7a52', style: 'flower' });
T.wpHall = wallpaper({ base: '#b49a76', ink: '#7a5a3a', leaf: '#5e4a30', style: 'stripe' });
T.wpKids = wallpaper({ base: '#a9bccb', ink: '#e8eef4', leaf: '#5c7590', style: 'stars' });
T.wpBed = wallpaper({ base: '#d2b7a8', ink: '#9a6a62', leaf: '#7b8a5c', style: 'diamond' });
T.wcWall = tiledWall('#d9e6e8', '#9fc0c8', '#b8c0c0', '#8fb4b8', 1.5);
T.bathWall = tiledWall('#8fb8d0', '#e8eef2', '#c8d0d4', '#c8dade', 1.8);
T.kitWall = tiledWall('#f0ece2', '#c95a3a', '#c8c4bc', '#e0cf8a', 1.5);
T.stairWall = canvasTex(64, 256, (g, w, h) => {
  const y = h * (1 - 1.6 / 2.8);
  g.fillStyle = '#e6e2d6'; g.fillRect(0, 0, w, y); g.fillStyle = '#4f7a6a'; g.fillRect(0, y, w, h - y);
  g.fillStyle = '#2e4a40'; g.fillRect(0, y - 2, w, 3); noise(g, w, h, 16);
}, [1, 1 / 2.8]);
T.stairWall.offset.y = -F1 / 2.8;
T.parquet = canvasTex(512, 512, (g, w, h) => {
  const n = 14, pw = w / n;
  for (let col = 0; col < n; col++) {
    let y = -rnd() * h * 0.5;
    while (y < h) {
      const len = h * rr(0.3, 0.5), b = rnd();
      g.fillStyle = `rgb(${120 + b * 32 | 0},${76 + b * 24 | 0},${42 + b * 16 | 0})`; g.fillRect(col * pw, y, pw, len);
      for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(60,34,14,${rr(0.08, 0.22).toFixed(2)})`; g.lineWidth = rr(0.5, 1.6); const x0 = col * pw + rr(2, pw - 2); g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + rr(-3, 3), y + len * 0.3, x0 + rr(-3, 3), y + len * 0.6, x0 + rr(-2, 2), y + len); g.stroke(); }
      g.strokeStyle = 'rgba(28,16,6,.6)'; g.lineWidth = 1.3; g.strokeRect(col * pw + 0.5, y + 0.5, pw - 1, len - 1);
      y += len;
    }
  }
  noise(g, w, h, 10);
}, [1, 1]);
T.lino = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b7905a'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = ((x + y) / 32) % 2 ? '#a77f4c' : '#c29c66'; g.fillRect(x + 1, y + 1, 30, 30); g.strokeStyle = 'rgba(90,60,30,.35)'; for (let k = 6; k < 30; k += 6) { g.beginPath(); g.moveTo(x + 1, y + k); g.lineTo(x + 31, y + k); g.stroke(); } }
  noise(g, w, h, 12);
}, [2, 2]);
T.linoKit = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#8a8f80'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = '#a9a690'; g.beginPath(); g.moveTo(x + 32, y + 4); g.lineTo(x + 60, y + 32); g.lineTo(x + 32, y + 60); g.lineTo(x + 4, y + 32); g.fill(); g.fillStyle = '#6e735f'; g.fillRect(x + 28, y + 28, 8, 8); }
  noise(g, w, h, 14);
}, [2, 2]);
T.bathFloor = floorTiles('#b9a27e', '#7d5a3a', '#6a5a48', 0.1, false);
T.stairFloor = floorTiles('#9a5a42', '#c9b08a', '#5a4030', 0.12, true);
T.concrete = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8d8b86'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? 40 : 200},${rnd() < 0.5 ? 40 : 200},${rnd() < 0.5 ? 40 : 200},0.08)`; g.beginPath(); g.arc(rnd() * w, rnd() * h, rr(1, 6), 0, 7); g.fill(); } noise(g, w, h, 26); }, [0.5, 0.5]);
T.walnut = woodTex('#5a331c', 'rgba(24,11,4,A)');
T.oak = woodTex('#94673f', 'rgba(60,36,16,A)');
T.pine = woodTex('#b98a55', 'rgba(90,56,24,A)');
T.rugWall = rugTex(768, 528, { field: '#7c1e1c', field2: '#3e1210', border: '#1e2a48', accent: '#c59a52', light: '#e8d7b0', dots: 'rgba(232,215,176,0.22)' });
T.rugFloor = rugTex(512, 704, { field: '#5b2a1f', field2: '#2a1310', border: '#2a3a2c', accent: '#b87538', light: '#d8c299', dots: 'rgba(216,194,153,0.2)' });
T.rugBed = rugTex(768, 528, { field: '#2a3a5a', field2: '#121a2a', border: '#6a1e1c', accent: '#c9a45a', light: '#e2d4b4', dots: 'rgba(226,212,180,0.2)' });
T.rugKids = rugTex(512, 384, { field: '#3a6a4a', field2: '#1a3a2a', border: '#c98a2a', accent: '#e8d0a0', light: '#f4ead2', dots: 'rgba(244,234,210,0.25)' });
T.sofa = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#7a5833'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,48,24,.55)'; for (let i = 0; i < w; i += 8) { g.fillRect(i, 0, 2, h); g.fillRect(0, i, w, 2); } g.fillStyle = 'rgba(200,160,100,.25)'; for (let i = 4; i < w; i += 8) for (let j = 4; j < h; j += 8) g.fillRect(i, j, 2, 2); noise(g, w, h, 18); }, [8, 3]);
T.plaid = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#c9b48d'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(140,30,30,.75)'; g.fillRect(0, 10, w, 12); g.fillRect(10, 0, 12, h); g.fillStyle = 'rgba(30,50,40,.6)'; g.fillRect(0, 40, w, 4); g.fillRect(40, 0, 4, h); }, [2, 2]);
function curtainTex(base, stripe) { return canvasTex(128, 128, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = stripe; g.fillRect(x, 0, 6, h); } g.fillStyle = stripe; for (let y = 16; y < h; y += 32) for (let x = 18; x < w; x += 32) { g.beginPath(); g.ellipse(x, y, 5, 9, 0, 0, 7); g.fill(); } noise(g, w, h, 14); }, [3, 2]); }
T.curtain = curtainTex('#6a4626', 'rgba(150,110,60,.25)');
T.curtainKids = curtainTex('#3a5a7a', 'rgba(220,200,120,.3)');
T.curtainBed = curtainTex('#7a3a3a', 'rgba(220,170,120,.22)');
T.tulle = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = 'rgba(245,245,240,0.10)'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 1; for (let i = 0; i < w; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 1.2;
  for (let y = 24; y < h; y += 64) for (let x = 32; x < w; x += 64) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 4, 8, a + Math.PI / 2, 0, 7); g.stroke(); }
}, [4, 4]);
T.book = canvasTex(32, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8c07a'; g.fillRect(0, 10, w, 3); g.fillRect(0, 115, w, 3); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(4, 26, w - 8, 22); g.fillStyle = '#e6d39a'; for (let y = 30; y < 44; y += 4) g.fillRect(8, y, w - 16, 1.5); noise(g, w, h, 20); });
T.glass = canvasTex(256, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.38, 'rgba(255,255,255,0)'); gr.addColorStop(0.44, 'rgba(255,255,255,0.45)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(0.58, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.62, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const left = rnd() < 0.5; let x = left ? rr(0, 50) : rr(206, 256), y = rr(205, 256), a = rr(-Math.PI * 0.9, -Math.PI * 0.1); g.strokeStyle = `rgba(225,238,255,${rr(0.15, 0.45).toFixed(2)})`; g.lineWidth = rr(0.5, 1.3); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += rr(-0.5, 0.5); x += Math.cos(a) * rr(3, 9); y += Math.sin(a) * rr(3, 9); g.lineTo(x, y); } g.stroke(); }
});
T.doily = canvasTex(128, 128, (g) => { g.translate(64, 64); g.strokeStyle = '#f4efe2'; g.fillStyle = '#f4efe2'; for (let r = 8; r < 62; r += 9) { g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } for (let k = 0; k < 24; k++) { g.rotate(Math.PI / 12); g.beginPath(); g.ellipse(0, 50, 4, 10, 0, 0, 7); g.fill(); g.fillRect(-1, 8, 2, 40); } });
T.snow = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e4ebf5'; g.fillRect(0, 0, w, h); noise(g, w, h, 30); }, [1, 1]);
T.glow = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.45)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
T.padded = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#5a2e1e'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(20,8,4,.6)'; g.lineWidth = 2;
  for (let i = -h; i < w + h; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); }
  g.fillStyle = '#d0b060'; for (let y = 0; y <= h; y += 32) for (let x = (y / 32 % 2) * 16; x <= w; x += 32) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  g.strokeStyle = '#d0b060'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); noise(g, w, h, 16);
});
T.bedspread = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a2a2a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = '#c9a050'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.ellipse(x + 32 + Math.cos(a) * 12, y + 32 + Math.sin(a) * 12, 5, 10, a, 0, 7); } g.fill(); g.fillStyle = '#e8d8a8'; g.beginPath(); g.arc(x + 32, y + 32, 6, 0, 7); g.fill(); } g.strokeStyle = '#c9a050'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); noise(g, w, h, 16); }, [1, 1]);
T.oilcloth = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f2ede0'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,110,60,.55)'; for (let i = 0; i < w; i += 32) { g.fillRect(i, 0, 14, h); g.fillRect(0, i, w, 14); } g.fillStyle = '#c03a2a'; for (let y = 24; y < h; y += 32) for (let x = 24; x < w; x += 32) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); } }, [3, 3]);
T.sheet = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#f0ede6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,140,200,.25)'; for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 8; x < w; x += 16) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } }, [3, 3]);
function labelTex(text, w = 128, h = 64, bg = '#1d2a4a', fg = '#e8e8e8', font = 'bold 34px sans-serif') {
  return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); });
}

const std = (o) => new THREE.MeshStandardMaterial(o);
const M = {
  wpLiving: std({ map: T.wpLiving, roughness: 0.95, shadowSide: THREE.DoubleSide }),
  wpHall: std({ map: T.wpHall, roughness: 0.95, shadowSide: THREE.DoubleSide }),
  wpKids: std({ map: T.wpKids, roughness: 0.95, shadowSide: THREE.DoubleSide }),
  wpBed: std({ map: T.wpBed, roughness: 0.95, shadowSide: THREE.DoubleSide }),
  wcWall: std({ map: T.wcWall, roughness: 0.4, shadowSide: THREE.DoubleSide }),
  bathWall: std({ map: T.bathWall, roughness: 0.35, shadowSide: THREE.DoubleSide }),
  kitWall: std({ map: T.kitWall, roughness: 0.5, shadowSide: THREE.DoubleSide }),
  stairWall: std({ map: T.stairWall, roughness: 0.7, shadowSide: THREE.DoubleSide }),
  concreteWall: std({ map: T.concrete, color: 0xc8c2b4, roughness: 0.95, shadowSide: THREE.DoubleSide }),
  ceil: std({ color: 0xe6e1d6, roughness: 1, shadowSide: THREE.DoubleSide }),
  parquet: std({ map: T.parquet, roughness: 0.45 }),
  lino: std({ map: T.lino, roughness: 0.6 }),
  linoKit: std({ map: T.linoKit, roughness: 0.55 }),
  bathFloor: std({ map: T.bathFloor, roughness: 0.35 }),
  stairFloor: std({ map: T.stairFloor, roughness: 0.6 }),
  concrete: std({ map: T.concrete, roughness: 0.95 }),
  walnut: new THREE.MeshPhysicalMaterial({ map: T.walnut, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28 }),
  oak: new THREE.MeshPhysicalMaterial({ map: T.oak, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  pine: std({ map: T.pine, roughness: 0.6 }),
  paint: std({ color: 0xeee8da, roughness: 0.42 }),
  doorPaint: std({ color: 0xe8e2d2, roughness: 0.45 }),
  plaster: std({ color: 0xe0dbcf, roughness: 0.95, shadowSide: THREE.DoubleSide }),
  radiator: std({ color: 0xdcd3bf, roughness: 0.5 }),
  brass: std({ color: 0xb8903e, metalness: 0.35, roughness: 0.35 }),
  chrome: std({ color: 0xc4c8cc, metalness: 0.45, roughness: 0.22 }),
  fabric: std({ map: T.sofa, roughness: 1 }),
  fabricDark: std({ color: 0x3d2c1a, roughness: 1 }),
  pillow: std({ color: 0x7a2826, roughness: 0.85 }),
  plaid: std({ map: T.plaid, roughness: 1 }),
  rugWall: std({ map: T.rugWall, roughness: 1 }),
  rugFloor: std({ map: T.rugFloor, roughness: 1 }),
  rugBed: std({ map: T.rugBed, roughness: 1 }),
  rugKids: std({ map: T.rugKids, roughness: 1 }),
  curtain: std({ map: T.curtain, roughness: 1, side: THREE.DoubleSide }),
  curtainKids: std({ map: T.curtainKids, roughness: 1, side: THREE.DoubleSide }),
  curtainBed: std({ map: T.curtainBed, roughness: 1, side: THREE.DoubleSide }),
  tulle: std({ map: T.tulle, transparent: true, roughness: 1, side: THREE.DoubleSide, depthWrite: false }),
  glass: std({ color: 0x9fb2c4, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }),
  crystal: new THREE.MeshPhysicalMaterial({ color: 0xe4f0ff, roughness: 0.04, transparent: true, opacity: 0.38, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
  plastic: std({ color: 0x24252a, roughness: 0.45 }),
  ivory: std({ color: 0xece3cd, roughness: 0.35 }),
  red: std({ color: 0x9e2a22, roughness: 0.38 }),
  snow: std({ map: T.snow, roughness: 0.92 }),
  dark: std({ color: 0x1b1816, roughness: 1 }),
  grey: std({ color: 0x5a5e64, metalness: 0.5, roughness: 0.5 }),
  metal: std({ color: 0x8a9096, metalness: 0.6, roughness: 0.35 }),
  leaf: std({ color: 0x2f5a2a, roughness: 0.75 }),
  fir: std({ color: 0x1f4426, roughness: 0.9 }),
  terracotta: std({ color: 0x9a4a2a, roughness: 0.9 }),
  doily: std({ map: T.doily, transparent: true, alphaTest: 0.3, roughness: 1, side: THREE.DoubleSide }),
  book: std({ map: T.book, roughness: 0.8 }),
  paper: std({ color: 0xe9e3d2, roughness: 0.95 }),
  tea: std({ color: 0x6b2a0a, transparent: true, opacity: 0.85, roughness: 0.1 }),
  enamel: std({ color: 0xf1efe8, roughness: 0.25 }),
  porcelain: std({ color: 0xf4f4f0, roughness: 0.15 }),
  water: std({ color: 0x9cc4e0, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.1, depthWrite: false }),
  mirror: std({ color: 0x9aa4ad, metalness: 1, roughness: 0.04 }),
  padded: std({ map: T.padded, roughness: 0.6 }),
  bedspread: std({ map: T.bedspread, roughness: 0.9 }),
  sheet: std({ map: T.sheet, roughness: 0.95 }),
  oilcloth: std({ map: T.oilcloth, roughness: 0.3 }),
  felt: std({ color: 0x3a3634, roughness: 1 }),
  rubber: std({ color: 0x151515, roughness: 0.8 }),
  flame: std({ color: 0x2244ff, emissive: 0x4a7aff, emissiveIntensity: 2.5, transparent: true, opacity: 0.85, depthWrite: false }),
  shade: std({ color: 0xf2e5c6, emissive: 0xffc27a, emissiveIntensity: 0, roughness: 0.6, transparent: true, opacity: 0.93, side: THREE.DoubleSide }),
  bulb: std({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 0 }),
  lampShade: std({ color: 0xc9a77a, roughness: 1, side: THREE.DoubleSide, emissive: 0xffb060, emissiveIntensity: 0 }),
  stairBulb: std({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 2.2 }),
  elev: std({ color: 0x7a5a3a, roughness: 0.5 }),
  elevWall: std({ map: T.oak, color: 0xb08a60, roughness: 0.45 }),
  stairDoor: std({ color: 0xffffff, roughness: 0.5 }),
  coat: [0x3a3a4a, 0x5a3a2a, 0x2a4a3a, 0x6a5a3a].map(c => std({ color: c, roughness: 1 }))
};
M.water.side = THREE.DoubleSide;
// walls are single planes 0.1 m apart; from inside a doorway the camera sits between two of them
for (const k of ['wpLiving', 'wpHall', 'wpKids', 'wpBed', 'wcWall', 'bathWall', 'kitWall', 'stairWall', 'concreteWall', 'ceil']) M[k].side = THREE.DoubleSide;
