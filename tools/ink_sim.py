"""2D stable-fluids ink drop (side view): semi-Lagrangian advection, FFT pressure projection,
vorticity confinement, and ink buoyancy (ink is slightly heavier -> Rayleigh–Taylor fingers).
Writes dye density frames as 16-bit PNG.  Usage: python3 tools/ink_sim.py <outdir> [frames]
Method: Stam, "Stable Fluids" (1999); vorticity confinement: Fedkiw, Stam & Jensen (2001)."""
import sys, os, zlib, struct
import numpy as np

out = sys.argv[1]; F = int(sys.argv[2]) if len(sys.argv) > 2 else 240
os.makedirs(out, exist_ok=True)
NV, ND = 384, 1536          # velocity grid, dye grid (square domain, periodic)
rng = np.random.default_rng(11)

def bilinear(f, x, y):
    n = f.shape[0]
    x = x % n; y = y % n
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int)
    fx = x - x0; fy = y - y0; x0 %= n; y0 %= n
    x1 = (x0 + 1) % n; y1 = (y0 + 1) % n
    return (f[y0, x0] * (1 - fx) * (1 - fy) + f[y0, x1] * fx * (1 - fy) + f[y1, x0] * (1 - fx) * fy + f[y1, x1] * fx * fy)

kx = np.fft.fftfreq(NV)[None, :]; ky = np.fft.fftfreq(NV)[:, None]
k2 = kx ** 2 + ky ** 2; k2[0, 0] = 1
def project(u, v):
    U = np.fft.fft2(u); V = np.fft.fft2(v)
    dot = (kx * U + ky * V) / k2
    U -= kx * dot; V -= ky * dot
    return np.real(np.fft.ifft2(U)), np.real(np.fft.ifft2(V))

def curl(u, v):
    return (np.roll(v, -1, 1) - np.roll(v, 1, 1)) * 0.5 - (np.roll(u, -1, 0) - np.roll(u, 1, 0)) * 0.5

def save_png16(path, a):
    a = np.clip(a, 0, 1); h, w = a.shape
    raw = (a * 65535).astype('>u2')
    rows = b''.join(b'\x00' + raw[i].tobytes() for i in range(h))
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 16, 0, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(rows, 6)) + chunk(b'IEND', b''))

yy, xx = np.mgrid[0:NV, 0:NV].astype(np.float64)
Y, X = np.mgrid[0:ND, 0:ND].astype(np.float64)
s = ND / NV
u = np.zeros((NV, NV)); v = np.zeros((NV, NV))
dye = np.zeros((ND, ND)); heavy = np.zeros((NV, NV))
cx, cy0 = NV / 2, NV * 0.13
dt = 1.0
stats = []
sub = 2
for f in range(F):
    for _ in range(sub):
        t = f + _ / sub
        # the drop enters during the first frames: dye source + downward jet with slight asymmetry
        if t < 9:
            r2 = (xx - cx) ** 2 + (yy - cy0) ** 2
            g = np.exp(-r2 / (2 * 12.0 ** 2))
            v += 0.5 * g * dt
            u += 0.03 * g * (rng.standard_normal() ) * dt
            R2 = (X - cx * s) ** 2 + (Y - cy0 * s) ** 2
            dye += 0.3 * np.exp(-R2 / (2 * (12.0 * s) ** 2))
        # buoyancy: ink slightly heavier than water (y grows downward)
        heavy = bilinear(dye, xx * s, yy * s) if (int(t * sub) % 2 == 0) else heavy
        v += 0.0035 * heavy * dt
        # tiny seeded perturbation so the instabilities are organic (deterministic)
        if f % 20 == 0 and _ == 0:
            n = rng.standard_normal((NV // 24, NV // 24))
            n = np.kron(n, np.ones((24, 24)))
            u += 0.004 * n; v += 0.002 * np.roll(n, 8, 1)
        # vorticity confinement
        w = curl(u, v)
        aw = np.abs(w)
        gx = (np.roll(aw, -1, 1) - np.roll(aw, 1, 1)) * 0.5; gy = (np.roll(aw, -1, 0) - np.roll(aw, 1, 0)) * 0.5
        gl = np.sqrt(gx ** 2 + gy ** 2) + 1e-6
        eps = 0.22
        u += eps * (gy / gl) * w * dt; v -= eps * (gx / gl) * w * dt
        # advect velocity, project
        u2 = bilinear(u, xx - u * dt, yy - v * dt); v2 = bilinear(v, xx - u * dt, yy - v * dt)
        u, v = project(u2 * 0.9995, v2 * 0.9995)
        # advect dye on the fine grid with upsampled velocity
        U = bilinear(u, X / s, Y / s) * s; V = bilinear(v, X / s, Y / s) * s
        dye = bilinear(dye, X - U * dt, Y - V * dt) * 0.9998
    if f % 2 == 0 or f == F - 1:
        pass
    img = 1 - np.exp(-dye * 1.2)
    save_png16(os.path.join(out, f"d{f:04d}.png"), img)
    m = img.sum() + 1e-9
    stats.append({"f": f, "cx": float((img * X).sum() / m / ND), "cy": float((img * Y).sum() / m / ND),
                  "top": float(Y[img > 0.02].min() / ND) if (img > 0.02).any() else 0, "bot": float(Y[img > 0.02].max() / ND) if (img > 0.02).any() else 0})
    if f % 30 == 0: print("frame", f, float(dye.max()), flush=True)

import json
json.dump({"N": ND, "frames": F, "src": [cx / NV, cy0 / NV], "stats": stats}, open(os.path.join(out, "stats.json"), "w"))
