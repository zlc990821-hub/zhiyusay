"""EP05：把 NASA 的等距柱状贴图（月球颜色 + 高程、夜晚地球）预先渲染成球体 PNG，视频里只做推拉和光的扫动。
输出 episodes/EP05_观察/assets/pack/：
  moon_disc.png  1600x1600，透明底；侧光（左上低角度）打出环形山
  earth_limb.png 2400x2400，透明底；夜面城市灯光 + 一圈大气蓝边，中心经度约 115°E（东亚）"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
A = ROOT / "episodes/EP05_观察/assets"
OUT = A / "pack"


def sphere(N):
    y, x = np.mgrid[-1:1:N * 1j, -1:1:N * 1j]
    r2 = x * x + y * y
    m = r2 <= 1
    z = np.sqrt(np.clip(1 - r2, 0, 1))
    return x, -y, z, m


def sample(tex, lon, lat):
    H, W = tex.shape[:2]
    u = ((lon / (2 * np.pi)) % 1.0) * (W - 1)
    v = np.clip((0.5 - lat / np.pi), 0, 1) * (H - 1)
    return tex[v.astype(int), u.astype(int)]


def moon():
    N = 1600
    col = np.asarray(Image.open(A / "style/moon_color.jpg").convert("RGB")).astype(np.float32) / 255
    hgt = np.asarray(Image.open(A / "style/moon_height.png").convert("L").resize((2048, 1024))).astype(np.float32) / 255
    x, y, z, m = sphere(N)
    lat = np.arcsin(np.clip(y, -1, 1)); lon = np.arctan2(x, z) + np.pi   # 贴图中心是经度 0（正面）
    c = sample(col, lon, lat)
    # 法线扰动：高程梯度
    gy, gx = np.gradient(hgt)
    hx = sample(gx[..., None], lon, lat)[..., 0] * 60; hy = sample(gy[..., None], lon, lat)[..., 0] * 60
    nx, ny, nz = x - hx * z, y + hy * z, z
    n = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    L = np.array([-0.62, 0.32, 0.72]); L /= np.linalg.norm(L)
    d = np.clip((nx * L[0] + ny * L[1] + nz * L[2]) / n, 0, 1)
    shade = 0.10 + 1.05 * d ** 0.85
    img = np.clip(c * shade[..., None] * 1.12, 0, 1)
    a = np.clip((1 - np.sqrt(x * x + y * y)) * N / 2.0, 0, 1) * m
    out = np.dstack([img * 255, a * 255]).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(OUT / "moon_disc.png", optimize=True)


def earth():
    N = 2400
    tex = np.asarray(Image.open(A / "style/earth_night.jpg").convert("RGB")).astype(np.float32) / 255
    x, y, z, m = sphere(N)
    # 稍微仰视：把球绕 x 轴转一点，让东亚在上半球可见
    tilt = np.radians(-22)
    y2 = y * np.cos(tilt) - z * np.sin(tilt); z2 = y * np.sin(tilt) + z * np.cos(tilt)
    lat = np.arcsin(np.clip(y2, -1, 1)); lon = np.arctan2(x, z2) + np.radians(115) + np.pi
    c = sample(tex, lon, lat)
    lights = np.clip((c - 0.06) * 1.6, 0, 1) * np.array([1.0, 0.86, 0.6])
    base = np.array([0.012, 0.02, 0.045])
    rr = np.sqrt(x * x + y * y)
    limb = np.clip((rr - 0.80) / 0.2, 0, 1) ** 2.2
    img = base + lights * (1 - 0.6 * limb[..., None]) + limb[..., None] * np.array([0.10, 0.28, 0.62]) * 0.8
    a = np.clip((1 - rr) * N / 2.0, 0, 1) * m
    core = np.dstack([np.clip(img, 0, 1) * 255, a * 255]).astype(np.uint8)
    im = Image.fromarray(core, "RGBA")
    # 大气辉光：球外一圈柔和的蓝
    glow = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    ring = np.clip(1 - np.abs(rr - 1.0) / 0.035, 0, 1) * (rr > 0.97)
    g = np.dstack([np.full_like(rr, 90), np.full_like(rr, 170), np.full_like(rr, 255), ring * 230]).astype(np.uint8)
    glow = Image.fromarray(g, "RGBA").filter(ImageFilter.GaussianBlur(10))
    glow.alpha_composite(im)
    glow.save(OUT / "earth_limb.png", optimize=True)


import sys
if "earth" not in sys.argv[1:] or "moon" in sys.argv[1:]: moon()
if "moon" not in sys.argv[1:] or "earth" in sys.argv[1:]: earth()
print("ok")
