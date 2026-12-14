"""EP08 素材包：library/ -> episodes/EP08_高维/assets/pack/（不入 git，可重建）
主线母题：一张纸上画的小人（我们 = 平面国里的正方形）。一屏一主体（docs/画面美学规范.md）。
- plate_Lxxx.jpg：满幅背景板（横图裁 16:9；竖图放中间，两侧自身虚化延展）。
- print_Lxxx.jpg：黑底的抠图类素材，按高度缩放后原样摆进画面。
- paper_white.jpg：素描纸（铅笔小人、平面国）；paper_xuan.jpg：宣纸（庄子）。
用法：python3 -I tools/ep08_pack.py"""

from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / "library"
OUT = ROOT / "episodes/EP08_高维/assets/pack"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1920, 1080
rng = np.random.default_rng(8)
yy, xx = np.mgrid[0:H, 0:W]


def src(sid):
    p = LIB / "src" / f"{sid}.jpg"
    return Image.open(p if p.exists() else LIB / "src" / f"{sid}.png").convert("RGB")


def cover(im, w=W, h=H, fx=0.5, fy=0.5):
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x0 = round((im.width - w) * fx); y0 = round((im.height - h) * fy)
    return im.crop((x0, y0, x0 + w, y0 + h))


def feather_paste(canvas, im, x0, y0, f=40):
    a = np.ones((im.height, im.width), np.float32)
    ramp = np.linspace(0, 1, f, dtype=np.float32)
    a[:, :f] *= ramp; a[:, -f:] *= ramp[::-1]
    canvas.paste(im, (x0, y0), Image.fromarray((a * 255).astype(np.uint8)))


def soft_plate(sid, h=H, blur=44, dim=0.62, f=110):
    wide = LIB / "wide" / f"{sid}_169.jpg"
    if wide.exists():
        return Image.open(wide).convert("RGB").resize((W, H), Image.LANCZOS)
    im = src(sid)
    bg = Image.eval(cover(im).filter(ImageFilter.GaussianBlur(blur)), lambda v: int(v * dim))
    fg = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    feather_paste(bg, fg, (W - fg.width) // 2, (H - h) // 2, f)
    return bg


def save(im, name):
    im.save(OUT / name, quality=92)


# 1) 背景板
save(cover(src("L191"), fy=0.12), "plate_L191.jpg")      # 地平线上一双巨大的眼睛（四维生物在看你）
save(soft_plate("L122"), "plate_L122.jpg")               # 巨大的孩子低头看路上的小人（结尾回扣）
save(cover(src("L181"), fy=0.5), "plate_L181.jpg")       # 有光的房间（四维球穿过房间）
save(soft_plate("L203"), "plate_L203.jpg")               # 黑球投下一道光柱（天元猜想：切片 / 投影）
save(cover(src("L224"), fy=0.62), "plate_L224.jpg")      # 夜里一盏台灯（施莱夫利的书桌）
save(cover(src("L188"), fy=0.5), "plate_L188.jpg")       # 背影望向远方（那个球，就是我们）
save(soft_plate("L040", blur=30, dim=0.5), "plate_L040.jpg")  # 草坡走到空白边上（还没找到）
# 2) 黑底抠图：巨手把小人拎起来（把你拎出去，翻一面）
im = src("L038"); im.resize((round(im.width * 1000 / im.height), 1000), Image.LANCZOS).save(OUT / "print_L038.jpg", quality=92)


# 3) 纸
def paper(base_rgb, fiber=5, blotch=(26, 24, 20), stains=4, seed=1, vig=0.32):
    r = np.random.default_rng(seed)
    b = np.zeros((H, W, 3), np.float32); b[:] = base_rgb
    lo = np.asarray(Image.fromarray((r.random((H // 24, W // 24)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
    b -= (lo[..., None] - 0.5) * np.array(blotch)
    b += r.normal(0, fiber, (H, W))[..., None]
    for _ in range(stains):
        cx, cy, rad = r.uniform(0, W), r.uniform(0, H), r.uniform(90, 260)
        d = np.hypot(xx - cx, yy - cy) / rad
        b -= (np.exp(-((d - 1) / 0.05) ** 2) * 10 + np.clip(1 - d, 0, 1) * 4)[..., None] * np.array([0.6, 0.8, 1.2])
    v = np.clip(np.hypot((xx - W / 2) / (W * 0.62), (yy - H / 2) / (H * 0.62)), 0, 1) ** 2.2
    b *= (1 - vig * v[..., None])
    return Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5))


# 素描纸：偏白、细颗粒（铅笔画的底），四周不压暗（镜头会把整张纸倾斜）
sk = paper((242, 238, 229), fiber=4, blotch=(12, 12, 10), stains=0, seed=21, vig=0.0)
a = np.asarray(sk).astype(np.float32)
tooth = np.asarray(Image.fromarray(np.clip(rng.normal(128, 70, (H, W)), 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32)
a -= ((tooth - 128) / 128 * 5)[..., None]
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT / "paper_white.jpg", quality=93)
xu = paper((238, 230, 212), fiber=3, blotch=(14, 14, 12), stains=1, seed=12)
d = ImageDraw.Draw(xu); r2 = np.random.default_rng(5)
for _ in range(900):  # 宣纸里的长纤维
    x, y = r2.uniform(0, W), r2.uniform(0, H); ang = r2.uniform(0, np.pi); L = r2.uniform(10, 60)
    d.line((x, y, x + L * np.cos(ang), y + L * np.sin(ang)), fill=(222, 212, 192), width=1)
xu.filter(ImageFilter.GaussianBlur(0.4)).save(OUT / "paper_xuan.jpg", quality=92)

# 总览图
fs = sorted(f for f in OUT.glob("*") if f.name != "contact.jpg")
cw, ch = 384, 236
sheet = Image.new("RGB", (5 * cw, ((len(fs) + 4) // 5) * ch), (40, 40, 40))
dd = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = Image.open(f).convert("RGB"); im.thumbnail((cw - 6, ch - 26))
    x, y = (i % 5) * cw, (i // 5) * ch
    sheet.paste(im, (x + 3, y + 3)); dd.text((x + 6, y + ch - 20), f.name, fill=(255, 210, 120))
sheet.save(OUT.parent / "contact.jpg", quality=85)
print("ok", len(fs))
