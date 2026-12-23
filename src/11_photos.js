// ===== photographed surfaces (Poly Haven, CC0), packed by tools/pack_textures.py and put into the page by build.py =====
// r and g carry the slopes, b the brightness around 0.5, so the colours stay ours and one picture does the work of two
const PHOTO = {};
{ const src = Object.fromEntries([...document.querySelectorAll('script[data-tex]')].map(s => { const u = s.textContent; s.remove(); return [s.dataset.tex, u]; }));
  await Promise.all(Object.entries(src).map(async ([k, url]) => {
    const im = new Image(); im.src = url; await im.decode();
    const x = new THREE.Texture(im); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = maxAniso; x.colorSpace = !['snow', 'wall', 'road', 'zh_nor', 'zh_mr'].includes(k) ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.needsUpdate = true;
    PHOTO[k] = x;
  })); }
const photo = (k, uv) => TSL.texture(PHOTO[k], uv).xyz;
// two copies turned and scaled against each other, mixed in patches: no visible grid of tiles
function photoMix(k, w, size, patch) {
  const { vec2, vec3, mix, smoothstep } = TSL, c = 0.8, s = 0.6;
  const a = photo(k, w.div(size)).toVar(), q = photo(k, vec2(w.x.mul(c).sub(w.y.mul(s)), w.x.mul(s).add(w.y.mul(c))).div(size * 1.37)).toVar(), t = q.xy.sub(0.5);
  const back = vec3(t.x.mul(c).add(t.y.mul(s)).add(0.5), t.y.mul(c).sub(t.x.mul(s)).add(0.5), q.z);
  return mix(a, back, smoothstep(0.38, 0.62, patch));
}
