#!/usr/bin/env python3
"""Pack Poly Haven 1k maps into src/tex: one JPEG per surface, r and g - normal, b - brightness (mean 128); bark stays a colour picture.

usage: python3 tools/pack_textures.py <folder with NAME_Diffuse.jpg and NAME_nor_gl.jpg>
"""
import pathlib
import sys

from PIL import Image, ImageChops, ImageFilter, ImageStat

SRC, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent / "src" / "tex"
# name: (source, size, gain of the brightness, quality)
PACK = {"snow": ("snow_02", 768, 1.6, 80), "wall": ("concrete_wall_008", 768, 2.2, 82), "road": ("asphalt_snow", 768, 1.0, 72)}
for name, (src, size, gain, quality) in PACK.items():
    dif = Image.open(SRC / f"{src}_Diffuse.jpg").convert("L").resize((size, size), Image.LANCZOS)
    # slow changes of light go away, or the tile shows as a grid from afar
    wide = Image.new("L", (size * 3, size * 3))
    for i in range(9):
        wide.paste(dif, (i % 3 * size, i // 3 * size))
    slow = wide.filter(ImageFilter.GaussianBlur(size / 6)).crop((size, size, 2 * size, 2 * size))
    flat = ImageChops.subtract(dif, slow, 1, 128)
    mean = ImageStat.Stat(flat).mean[0]
    light = flat.point(lambda v: max(0, min(255, round(128 + (v - mean) * gain))))
    r, g, _ = Image.open(SRC / f"{src}_nor_gl.jpg").convert("RGB").resize((size, size), Image.LANCZOS).split()
    Image.merge("RGB", (r, g, light)).save(OUT / f"{name}.jpg", quality=quality, subsampling=0, optimize=True)
Image.open(SRC / "pine_bark_Diffuse.jpg").convert("RGB").resize((512, 512), Image.LANCZOS).save(OUT / "bark.jpg", quality=78, optimize=True)
for f in sorted(OUT.glob("*.jpg")):
    print(f.name, f.stat().st_size // 1024, "KB")
