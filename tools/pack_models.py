#!/usr/bin/env python3
"""Pack the downloaded glTF models into src/models/models.json (quantised geometry) and src/tex (small pictures).

usage: python3 -I tools/pack_models.py <folder of zhiguli_soviet_cars> <folder of stylized_cedar_trees>
Both are CC BY 4.0, the authors are named in the game menu and in README.md.
"""
import base64
import json
import pathlib
import sys

import numpy as np
from PIL import Image, ImageFilter

SRC = pathlib.Path(__file__).resolve().parent.parent / "src"
TYPES = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}
SIZE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


class Gltf:
    def __init__(self, folder):
        self.g = json.loads((folder / "scene.gltf").read_text())
        self.b = (folder / "scene.bin").read_bytes()

    def acc(self, i):
        a = self.g["accessors"][i]
        v = self.g["bufferViews"][a["bufferView"]]
        n, t = SIZE[a["type"]], TYPES[a["componentType"]]
        start, w = v.get("byteOffset", 0) + a.get("byteOffset", 0), n * np.dtype(t).itemsize
        step = v.get("byteStride") or w
        raw = np.frombuffer(self.b, np.uint8, step * (a["count"] - 1) + w, start)
        rows = np.lib.stride_tricks.as_strided(raw, (a["count"], w), (step, 1))
        return np.ascontiguousarray(rows).view(t).reshape(-1, n)

    def world(self):
        """mesh index -> 4x4 matrix"""
        out = {}

        def walk(i, m):
            n = self.g["nodes"][i]
            m = m @ np.array(n.get("matrix", np.eye(4).ravel()), float).reshape(4, 4).T
            if "mesh" in n:
                out[n["mesh"]] = m
            for c in n.get("children", []):
                walk(c, m)
        walk(0, np.eye(4))
        return out

    def mesh(self, i):
        p = self.g["meshes"][i]["primitives"][0]
        a = p["attributes"]
        uv = self.acc(a["TEXCOORD_0"]).astype(float).copy()
        uv[:, 1] = 1 - uv[:, 1]
        return self.acc(a["POSITION"]).astype(float), self.acc(a["NORMAL"]).astype(float), uv, self.acc(p["indices"]).reshape(-1, 3).astype(int)


def b64(a):
    return base64.b64encode(a.tobytes()).decode()


def store(pos, nor, uv, tri):
    used, inv = np.unique(tri.ravel(), return_inverse=True)
    pos, nor, uv = pos[used], nor[used], uv[used]
    nor = nor / np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
    k = np.abs(pos).max() / 32767
    return {"k": round(float(k), 9), "p": b64(np.round(pos / k).astype("<i2")), "n": b64(np.round(nor * 127).astype("i1")),
            "u": b64(np.round(np.clip(uv, 0, 1) * 65535).astype("<u2")), "i": b64(inv.astype("<u2"))}


def parts(pos, tri):
    """connected pieces of a mesh as lists of triangles"""
    ids = {}
    key = np.array([ids.setdefault(tuple(np.round(p, 3)), len(ids)) for p in pos])
    up = list(range(len(ids)))

    def root(x):
        while up[x] != x:
            up[x] = up[up[x]]
            x = up[x]
        return x
    for a, b, c in key[tri]:
        up[root(a)] = root(b)
        up[root(b)] = root(c)
    lab = np.array([root(x) for x in key[tri][:, 0]])
    return [tri[lab == v] for v in np.unique(lab)]


def cars(folder, out):
    g = Gltf(folder)
    # mesh 0 is a white saloon: left out, the yard has room for three
    for i, name in enumerate(("blue", "green", "red"), 1):
        pos, nor, uv, tri = g.mesh(i)
        # the game: +x forward, y up, wheels on the ground
        pos, nor = [np.stack([-a[:, 2], a[:, 1], a[:, 0]], 1) for a in (pos, nor)]
        wheels, body = [], []
        for t in parts(pos, tri):
            q = pos[t.ravel()]
            if len(t) == 44 and np.abs(q[:, 2]).min() > 0.6:
                wheels.append(t)
            elif len(t) != 2:   # two triangles inside each wheel close nothing one can see
                body.append(t)
        assert len(wheels) == 4, (name, len(wheels))
        mid = [(pos[t.ravel()].max(0) + pos[t.ravel()].min(0)) / 2 for t in wheels]
        shift = np.array([-np.mean([m[0] for m in mid]), -pos[wheels[0].ravel()][:, 1].min(), 0])
        out["zh_" + name] = store(pos + shift, nor, uv, np.concatenate(body))
        w = next(j for j, m in enumerate(mid) if m[2] > 0 and m[0] > np.mean([n[0] for n in mid]))
        out["zh_" + name + "_w"] = store(pos - mid[w], nor, uv, wheels[w])
        out["zh_" + name]["ax"] = round(float(np.ptp([m[0] for m in mid]) / 2), 3)
        out["zh_" + name]["az"] = round(float(abs(mid[w][2])), 3)
        out["zh_" + name]["ay"] = round(float(mid[w][1] + shift[1]), 3)
    tex = folder / "textures"
    for name, ext in (("blue", "png"), ("green", "png"), ("red", "jpeg")):
        Image.open(tex / f"zhiguli_{name}_baseColor.{ext}").convert("RGB").resize((1024, 1024), Image.LANCZOS).save(SRC / "tex" / f"zh_{name}.webp", quality=74, method=6)
    Image.open(tex / "zhiguli_gray_normal.png").convert("RGB").resize((1024, 1024), Image.LANCZOS).save(SRC / "tex" / "zh_nor.webp", quality=72, method=6)
    Image.open(tex / "zhiguli_gray_metallicRoughness.png").convert("RGB").resize((512, 512), Image.LANCZOS).save(SRC / "tex" / "zh_mr.webp", quality=70, method=6)


def cedars(folder, out):
    g = Gltf(folder)
    W = g.world()
    for n, (br, bark) in enumerate(((0, 1), (2, 3))):
        got = []
        for m in (br, bark):
            pos, nor, uv, tri = g.mesh(m)
            M = W[m][:3, :3]
            got.append([pos @ M.T + W[m][:3, 3], nor @ np.linalg.inv(M), uv, tri])
        # the authors' trees lean: turn the line from the foot to the top upright
        p = got[1][0]
        lo, hi = p[p[:, 1] < p[:, 1].min() + 0.4].mean(0), p[p[:, 1] > p[:, 1].max() - 0.1].mean(0)
        y = (hi - lo) / np.linalg.norm(hi - lo)
        x = np.cross(y, [0, 0, 1.0])
        x /= np.linalg.norm(x)
        R = np.stack([x, y, np.cross(x, y)])
        k = 6.9 / np.linalg.norm(hi - lo)
        off, P, N, U, T = 0, [], [], [], []
        for j, (pos, nor, uv, tri) in enumerate(got):
            uv = uv.copy()
            uv[:, 0] = np.clip(uv[:, 0], 0, 1) * 0.5 + (0.5 if j == 0 else 0)   # atlas: bark on the left, a branch on the right
            P.append((pos - lo) @ R.T * k)
            N.append(nor @ R.T)
            U.append(uv)
            T.append(tri + off)
            off += len(pos)
        out[f"cedar{n}"] = store(np.concatenate(P), np.concatenate(N), np.concatenate(U), np.concatenate(T))
    tex, S = folder / "textures", 512
    bark = np.asarray(Image.open(tex / "Bark_baseColor.png").convert("RGB").resize((S, S), Image.LANCZOS)).astype(float) * (1.35, 1.5, 1.75)
    im = Image.open(tex / "branch_baseColor.png").convert("RGBA")
    a = np.asarray(im.getchannel("A").resize((S, S), Image.LANCZOS)).astype(float) / 255
    full = np.asarray(im).astype(float)
    pre = Image.fromarray((full[..., :3] * full[..., 3:] / 255).astype(np.uint8)).resize((S, S), Image.LANCZOS)
    # colour runs out under the transparent part, or far branches get a black rim
    c = np.asarray(pre).astype(float)
    for r in (2, 6, 20, 60):
        blur = np.asarray(Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float)
        w = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255
        fill = blur / np.maximum(w, 0.004)[..., None]
        c = np.where((a > 0.5)[..., None], c, np.where((w > 0.02)[..., None], fill, c)) if r == 2 else np.where((c.sum(2) < 9)[..., None], np.clip(fill, 0, 255), c)
    c = c * (0.62, 0.60, 1.0) + (4, 6, 16)      # a winter green, not a summer one
    rng = np.random.default_rng(5)
    noise = np.asarray(Image.fromarray((rng.random((64, 64)) * 255).astype(np.uint8)).resize((S, S), Image.BICUBIC)).astype(float) / 255
    fine = np.asarray(Image.fromarray((rng.random((200, 200)) * 255).astype(np.uint8)).resize((S, S), Image.BICUBIC)).astype(float) / 255
    snow = np.clip((noise * 0.7 + fine * 0.3 - 0.47) * 9, 0, 1)[..., None]
    c = c * (1 - snow) + np.array((224, 233, 247.0)) * (0.82 + 0.18 * fine[..., None]) * snow
    rgba = np.zeros((S, 2 * S, 4), np.uint8)
    rgba[:, :S, :3], rgba[:, :S, 3] = np.clip(bark, 0, 255), 255
    rgba[:, S:, :3], rgba[:, S:, 3] = np.clip(c, 0, 255), np.clip(a * 255, 0, 255)
    Image.fromarray(rgba).save(SRC / "tex" / "cedar.webp", quality=76, method=6, exact=True)


if __name__ == "__main__":
    models = {}
    cars(pathlib.Path(sys.argv[1]), models)
    cedars(pathlib.Path(sys.argv[2]), models)
    (SRC / "models").mkdir(exist_ok=True)
    f = SRC / "models" / "models.json"
    f.write_text(json.dumps(models, separators=(",", ":")))
    for p in [f, *sorted((SRC / "tex").glob("*.webp"))]:
        print(p.name, p.stat().st_size // 1024, "KB")
