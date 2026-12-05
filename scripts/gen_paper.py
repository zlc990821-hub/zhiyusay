"""生成可平铺的宣纸纹理（透明底的细纤维 + 颗粒），输出 public/static/paper.png。"""
import os, random
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = 256
rng = np.random.default_rng(1205)
alpha = np.zeros((N, N), dtype=np.float32)

# 颗粒
alpha += rng.random((N, N)).astype(np.float32) * 10

# 纤维：随机短曲线，环绕平铺
random.seed(1205)
fib = np.zeros((N, N), dtype=np.float32)
for _ in range(260):
    x, y = random.uniform(0, N), random.uniform(0, N)
    ang = random.uniform(0, 3.1416)
    length = random.uniform(8, 34)
    strength = random.uniform(10, 26)
    for t in np.linspace(0, length, int(length * 2)):
        ang += random.uniform(-0.08, 0.08)
        px = int(x + t * np.cos(ang)) % N
        py = int(y + t * np.sin(ang)) % N
        fib[py, px] = max(fib[py, px], strength)
img = Image.fromarray(np.clip(fib, 0, 255).astype(np.uint8))
img = img.filter(ImageFilter.GaussianBlur(0.6))
alpha += np.asarray(img, dtype=np.float32)

# 大尺度云纹（低频），用于宣纸的不均匀感
low = rng.random((8, 8)).astype(np.float32)
low = np.asarray(Image.fromarray((low * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC), dtype=np.float32) / 255
alpha += low * 8

a = np.clip(alpha * 0.5, 0, 34).astype(np.uint8)
rgba = np.zeros((N, N, 4), dtype=np.uint8)
rgba[..., 0], rgba[..., 1], rgba[..., 2] = 120, 92, 60
rgba[..., 3] = a
out = os.path.join(ROOT, 'public', 'static', 'paper.png')
Image.fromarray(rgba, 'RGBA').save(out, optimize=True)
print(out, round(os.path.getsize(out) / 1024, 1), 'KiB')
