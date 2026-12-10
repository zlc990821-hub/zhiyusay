"""EP06 素材包：library/ 与 EP05 素材 -> episodes/EP06_计算/assets/pack/
一屏一主体：每张图都做成能单独撑起一个镜头的样子（docs/画面美学规范.md 二·五、二·五·一）。
- plate_world.jpg / wire_world.jpg：开场“你住的世界”（EP05 的 L012 背景板）和它“还没加载”的线框版（照片边缘 + 网格）。
- plate_Lxxx.jpg：竖图放进 16:9，两侧用图片自己的底色延展（黑底星空、纯色纸面、天空渐变），不留接缝。
- cut_*.png：抠图（rembg）。eye_L163.png：只取眼睛，椭圆羽化。
- paper_ledger.jpg：验货单用的旧数表纸（程序生成：米黄纸、印刷数表、水渍、纤维）。
用法：python3 -I tools/ep06_pack.py"""
import shutil
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
LIB, EP05 = ROOT / "library", ROOT / "episodes/EP05_观察/assets/pack"
OUT = ROOT / "episodes/EP06_计算/assets/pack"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1920, 1080
rng = np.random.default_rng(6)


def src(sid):
    p = LIB / "src" / f"{sid}.jpg"
    return Image.open(p if p.exists() else LIB / "src" / f"{sid}.png").convert("RGB")


def feather_paste(canvas, im, x0, y0, f=40):
    """paste im onto canvas with horizontally feathered edges"""
    a = np.ones((im.height, im.width), np.float32)
    ramp = np.linspace(0, 1, f, dtype=np.float32)
    a[:, :f] *= ramp; a[:, -f:] *= ramp[::-1]
    m = Image.fromarray((a * 255).astype(np.uint8))
    canvas.paste(im, (x0, y0), m)


def stars(img, n=900, seed=3, box=None):
    r = np.random.default_rng(seed)
    d = ImageDraw.Draw(img)
    for _ in range(n):
        x, y = r.uniform(0, W), r.uniform(0, H)
        if box and box[0] < x < box[2]:
            continue
        b = int(90 + 150 * r.random() ** 3)
        s = r.random() ** 4 * 1.8 + 0.4
        d.ellipse((x - s, y - s, x + s, y + s), fill=(b, b, int(b * 0.95)))
    return img


# 1) 开场世界 + 线框
world = Image.open(EP05 / "plate_L012.jpg").convert("RGB").resize((W, H))
world.save(OUT / "plate_world.jpg", quality=92)
g = np.asarray(world.convert("L").filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32)
gx = np.abs(np.diff(g, axis=1, prepend=g[:, :1])); gy = np.abs(np.diff(g, axis=0, prepend=g[:1]))
e = np.clip((np.hypot(gx, gy) - 3.5) / 9, 0, 1)
wire = np.zeros((H, W, 3), np.float32)
wire[:] = (14, 26, 52)
yy, xx = np.mgrid[0:H, 0:W]
grid = ((xx % 64 < 1) | (yy % 64 < 1)).astype(np.float32) * 0.22
line = np.maximum(e, grid)
wire += line[..., None] * np.array([150, 205, 235], np.float32)
Image.fromarray(np.clip(wire, 0, 255).astype(np.uint8)).save(OUT / "wire_world.jpg", quality=92)

# 2) 复用 EP05
for f in ("moon_disc.png", "cut_L047.png", "cut_L037.png"):
    shutil.copy(EP05 / f, OUT / f)

# 3) L151 钢琴键路：竖图按宽铺满，存成高图，镜头从琴键一路上摇到星（plate_L151_tall.jpg）
im = src("L151"); im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
im.save(OUT / "plate_L151_tall.jpg", quality=92)

# 4) L154 钢琴螺旋（黑底）
im = src("L154"); s = 900; im = im.resize((round(im.width * s / im.height), s), Image.LANCZOS)
c = stars(Image.new("RGB", (W, H), (0, 0, 0)), n=500, seed=9, box=((W - im.width) / 2, 0, (W + im.width) / 2, H))
feather_paste(c, im, (W - im.width) // 2, (H - s) // 2, 30)
c.save(OUT / "plate_L154.jpg", quality=92)

# 5) L166 ESC 键：纸面底色延展，去掉角落水印（出处写进简介）
im = src("L166"); w = round(im.width * H / im.height); im = im.resize((w, H), Image.LANCZOS)
a = np.asarray(im).astype(np.float32)
bg = np.median(np.concatenate([a[:40, :40].reshape(-1, 3), a[:40, -40:].reshape(-1, 3)]), 0)
wm = a[int(H * 0.86):int(H * 0.94), int(w * 0.03):int(w * 0.55)]
noise = rng.normal(0, 2.0, wm.shape)
a[int(H * 0.86):int(H * 0.94), int(w * 0.03):int(w * 0.55)] = bg + noise
c = Image.new("RGB", (W, H), tuple(int(v) for v in bg))
cn = np.asarray(c).astype(np.float32) + rng.normal(0, 2.0, (H, W, 3))
c = Image.fromarray(np.clip(cn, 0, 255).astype(np.uint8))
feather_paste(c, Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), (W - w) // 2, 0, 60)
c.save(OUT / "plate_L166.jpg", quality=92)

# 6) L165 大衣楼：天空按行延展
im = src("L165"); w = round(im.width * H / im.height); im = im.resize((w, H), Image.LANCZOS)
a = np.asarray(im).astype(np.float32)
L = a[:, :12].mean(1); R = a[:, -12:].mean(1)
c = np.zeros((H, W, 3), np.float32)
x0 = (W - w) // 2
for x in range(W):
    k = min(1.0, max(0.0, (x - x0) / max(1, w)))
    c[:, x] = L * (1 - k) + R * k
c = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))
cn = np.asarray(c).astype(np.float32) + rng.normal(0, 2.2, (H, W, 3))
c = Image.fromarray(np.clip(cn, 0, 255).astype(np.uint8))
feather_paste(c, im, x0, 0, 50)
c.save(OUT / "plate_L165.jpg", quality=92)

# 7) L163 只取眼睛（椭圆羽化）
im = src("L163"); Wi, Hi = im.size
eye = im.crop((int(Wi * 0.08), int(Hi * 0.0), int(Wi * 0.92), int(Hi * 0.22)))
m = Image.new("L", eye.size, 0)
ImageDraw.Draw(m).ellipse((eye.width * 0.08, eye.height * 0.12, eye.width * 0.92, eye.height * 0.88), fill=255)
m = m.filter(ImageFilter.GaussianBlur(eye.height * 0.12))
eye = eye.convert("RGBA"); eye.putalpha(m)
eye.save(OUT / "eye_L163.png")

# 8) L128 撕开的数表纸：白底，原图居中放在同色纸面上；L169 电脑头抠图（rembg）
im = src("L128"); w = round(im.width * H / im.height); im = im.resize((w, H), Image.LANCZOS)
c = Image.new("RGB", (W, H), (252, 251, 249))
cn = np.asarray(c).astype(np.float32) + rng.normal(0, 1.5, (H, W, 3))
c = Image.fromarray(np.clip(cn, 0, 255).astype(np.uint8))
feather_paste(c, im, (W - w) // 2, 0, 30)
c.save(OUT / "plate_L128.jpg", quality=92)
from rembg import remove, new_session
o = remove(src("L169"), session=new_session("isnet-general-use"))
o.crop(o.getbbox()).save(OUT / "cut_L169.png")

# 9) 验货单的旧数表纸（程序生成）
PW, PH = W, H
base = np.zeros((PH, PW, 3), np.float32); base[:] = (236, 226, 204)
lo = np.asarray(Image.fromarray((rng.random((PH // 24, PW // 24)) * 255).astype(np.uint8)).resize((PW, PH), Image.BICUBIC)).astype(np.float32) / 255
base -= (lo[..., None] - 0.5) * np.array([26, 24, 20])
fib = rng.normal(0, 5, (PH, PW)); base += fib[..., None]
for _ in range(5):  # 水渍
    cx, cy, r = rng.uniform(0, PW), rng.uniform(0, PH), rng.uniform(80, 260)
    d = np.hypot(xx - cx, yy - cy) / r
    ring = np.exp(-((d - 1) / 0.05) ** 2) * 18 + np.clip(1 - d, 0, 1) * 6
    base -= ring[..., None] * np.array([0.6, 0.8, 1.2])
paper = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))
dr = ImageDraw.Draw(paper)
try:
    fnt = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 15)
except OSError:
    fnt = ImageFont.load_default()
r2 = np.random.default_rng(1867)
for col in range(7):  # 淡淡的印刷数表
    x = 70 + col * 262
    dr.line((x - 12, 40, x - 12, PH - 40), fill=(200, 188, 166), width=1)
    for row in range(48):
        y = 50 + row * 21
        txt = f"{r2.integers(10, 99)}  {r2.integers(1000, 9999)}  {r2.random():.4f}"
        dr.text((x, y), txt, font=fnt, fill=(186, 174, 152))
paper = paper.filter(ImageFilter.GaussianBlur(0.5))
v = np.asarray(paper).astype(np.float32)
vig = np.clip(np.hypot((xx - PW / 2) / (PW * 0.62), (yy - PH / 2) / (PH * 0.62)), 0, 1) ** 2.2
v *= (1 - 0.35 * vig[..., None])
Image.fromarray(np.clip(v, 0, 255).astype(np.uint8)).save(OUT / "paper_ledger.jpg", quality=92)

# 总览图
fs = sorted(OUT.glob("*"))
fs = [f for f in fs if f.name != "contact.jpg"]
cw, ch = 384, 236
sheet = Image.new("RGB", (5 * cw, ((len(fs) + 4) // 5) * ch), (40, 40, 40))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = Image.open(f)
    if im.mode == "RGBA":
        bgc = Image.new("RGB", im.size, (90, 90, 90)); bgc.paste(im, mask=im.split()[3]); im = bgc
    im = im.convert("RGB"); im.thumbnail((cw - 6, ch - 26))
    x, y = (i % 5) * cw, (i // 5) * ch
    sheet.paste(im, (x + 3, y + 3)); d.text((x + 6, y + ch - 20), f.name, fill=(255, 210, 120))
sheet.save(OUT.parent / "contact.jpg", quality=85)
print("ok", len(fs))
