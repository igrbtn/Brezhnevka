// ===== settings of the world from the menu: day or evening, falling snow or not =====
// evening is what everything was painted for; the day swaps the sky, the fog, the sun for the moon and puts the lamps out.
// The Moon keeps its black sky, the metro and the sea keep their own light.
const OPT = { day: localStorage.getItem('brezh.day') === '1', snow: localStorage.getItem('brezh.snow') !== '0' };
const DAYS = { on: null, base: null, h: null, k: 1 };
const _srgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const DAY_K = {
  0: { fog: _srgb(0.25, 0.19, 0.25), odd: _srgb(0.34, 0.09, 0.36), sky: new THREE.Color(0x66779f), gnd: new THREE.Color(0x33313c), hemi: 0.85, sun: new THREE.Color(0xa4bcf0), dl: 1.5, win: 1.35, lamp: 5 },
  1: { fog: _srgb(0.74, 0.83, 0.93), odd: _srgb(0.80, 0.70, 0.90), sky: new THREE.Color(0xc6d6f0), gnd: new THREE.Color(0x9a9488), hemi: 0.95, sun: new THREE.Color(0xffe6c0), dl: 3.9, win: 0.1, lamp: 0 }
};
function setOpt(k, v) { OPT[k] = v; try { localStorage.setItem('brezh.' + k, v ? '1' : '0'); } catch (e) { /* private mode */ } dayTick(1); }
const isDay = () => DAYS.on === 1;
function dayTick(dt) {
  const on = OPT.day && MAD.mode !== 'moon' ? 1 : 0, K = DAY_K[on];
  if (DAYS.on !== on) {
    DAYS.on = on;
    if (!DAYS.base) DAYS.base = [W_M.pool, W_M.cone, W_M.glowPts, W_M.porchGlow].map(m => [m, m.opacity]);
    for (const [m, o] of DAYS.base) m.opacity = on ? 0 : o;
    W_M.front.emissiveIntensity = W_M.back.emissiveIntensity = K.win; W_M.lampHead.emissiveIntensity = K.lamp;
    _base.copy(K.fog); _odd.copy(K.odd);
    const U = SKY.dome.material.uniforms; U.uD.value = on; const h = K.fog.clone().convertLinearToSRGB(); U.uHor.value.set(h.r, h.g, h.b);
    SKY.moon.material.opacity = on ? 0 : 1; SKY.moon.material.transparent = true;
    if (Q > 0) scene.environment = dayEnv();
    FW.flash = 0; DAYS.k = -1;
  }
  SPARK.value = isDay() ? 0.09 : 0.45;
  SKY.snow.visible = OPT.snow && SKY.ground.visible;
  if (underWorld()) return;
  // daylight comes into the flat through the windows, not through the walls
  const want = on && LOC.inSec ? (Q > 0 ? 0.62 : 0.4) : 1;
  DAYS.k = DAYS.k < 0 ? want : DAYS.k + (want - DAYS.k) * Math.min(1, dt * 4);
  SKY.hemi.color.copy(K.sky); SKY.hemi.groundColor.copy(K.gnd); SKY.hemi.intensity = K.hemi * DAYS.k;
  SKY.dl.color.copy(K.sun); SKY.dl.intensity = K.dl * (Q > 0 ? 1 : DAYS.k);
  FW.base = FW.base || { c: new THREE.Color(), i: 1 }; FW.base.c.copy(K.sky); FW.base.i = SKY.hemi.intensity;
}
function dayEnv() { const k = isDay() ? 1 : 0; if (!POST.envs[k]) POST.envs[k] = envBuild(k); return POST.envs[k]; }
