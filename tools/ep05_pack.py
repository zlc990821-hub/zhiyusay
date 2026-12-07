"""EP05 素材包：从 library/ 取素材 -> episodes/EP05_观察/assets/pack/
- 背景板 plate_Lxxx.jpg：1920x1080。竖图按高度放进画面，两侧用“拉丝”（逐行延展边缘像素 + 轻微抖动）补满，
  这正是这批拼贴素材的招牌效果；mode='band' 则横向铺满、按 cy 裁一条 16:9 的带；mode='print' 原图完整居中、背景用自身虚化。
- 有 library/wide/Lxxx_169.jpg（tools/outpaint.py 扩图结果）时优先用它；mode 末尾加 '!' 强制用拉丝/裁带。
- 抠图 cut_*.png：原样复制（限制最长边 1400）。"""
import shutil, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
LIB, OUT = ROOT / "library", ROOT / "episodes/EP05_观察/assets/pack"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1920, 1080

def stretch_plate(sid, scale=1.0, cy=0.5, seed=1):
    im = Image.open(LIB / "src" / f"{sid}.jpg").convert("RGB")
    h = int(H * scale); w = round(im.width * h / im.height)
    im = im.resize((w, h), Image.LANCZOS)
    top = int((h - H) * cy)
    im = im.crop((0, top, w, top + H))
    a = np.asarray(im).astype(np.float32)
    canvas = np.zeros((H, W, 3), np.float32)
    x0 = (W - w) // 2
    canvas[:, x0:x0 + w] = a
    rng = np.random.default_rng(seed)
    for side in (0, 1):
        if side == 0:
            edge = a[:, :10].mean(1); span = range(x0 - 1, -1, -1)
        else:
            edge = a[:, -10:].mean(1); span = range(x0 + w, W)
        # per-row streak colour drifts slowly with distance (smear), slight vertical jitter
        col = edge.copy()
        for k, x in enumerate(span):
            if k % 6 == 0:
                sh = int(rng.integers(-1, 2))
                col = np.roll(col, sh, axis=0) * 0.985 + edge * 0.015
            canvas[:, x] = col
    out = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
    # soften the seam with a narrow horizontal blur band
    blur = out.filter(ImageFilter.BoxBlur(3))
    m = np.zeros((H, W), np.float32)
    for xs in (x0, x0 + w):
        m[:, max(0, xs - 8):min(W, xs + 8)] = 1
    mm = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))
    return Image.composite(blur, out, mm)

def band_plate(sid, cy=0.5, rot=0):
    im = Image.open(LIB / "src" / f"{sid}.jpg").convert("RGB")
    if rot:
        im = im.rotate(rot, expand=True)
    h = round(im.height * W / im.width)
    im = im.resize((W, h), Image.LANCZOS)
    top = int((h - H) * cy)
    return im.crop((0, top, W, top + H))

def print_plate(sid, h=1000, blur=60, dim=0.3):
    """原图完整不变、居中放（像一张贴在墙上的照片），背景是同一张图放大、虚化、压暗。"""
    im = Image.open(LIB / "src" / f"{sid}.jpg").convert("RGB")
    im = im.crop((3, 3, im.width - 3, im.height - 3))  # 去掉扫描白边
    bg = im.copy()
    k = max(W / bg.width, H / bg.height)
    bg = bg.resize((round(bg.width * k), round(bg.height * k)), Image.LANCZOS)
    bg = bg.crop(((bg.width - W) // 2, (bg.height - H) // 2, (bg.width - W) // 2 + W, (bg.height - H) // 2 + H))
    bg = Image.eval(bg.filter(ImageFilter.GaussianBlur(blur)), lambda v: int(v * dim))
    fg = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    x, y = (W - fg.width) // 2, (H - h) // 2
    sh = Image.new("L", (W, H), 0)
    sh.paste(255, (x + 6, y + 14, x + fg.width + 6, y + h + 14))
    sh = sh.filter(ImageFilter.GaussianBlur(22))
    bg = Image.composite(Image.new("RGB", (W, H), (0, 0, 0)), bg, sh.point(lambda v: int(v * 0.55)))
    bg.paste(fg, (x, y))
    return bg

PLATES = {  # id: (mode, kwargs)
    "L012": ("band", dict(cy=0.62)), "L013": ("band", dict(cy=0.40)), "L016": ("band", dict(cy=0.30)),
    "L018": ("band", dict(cy=0.40)), "L011": ("stretch", dict(scale=1.0, cy=0.5)), "L017": ("band", dict(cy=0.5)),
    "L019": ("band", dict(cy=0.5)), "L022": ("stretch", dict(scale=1.0)), "L025": ("band", dict(cy=0.35)),
    "L027": ("stretch", dict(scale=1.0)), "L026": ("stretch", dict(scale=1.0)), "L023": ("band", dict(cy=0.55)),
    "L003": ("print!", dict()), "L004": ("band", dict(cy=0.45)), "L031": ("band", dict(cy=0.5)),
    "L032": ("band", dict(cy=0.5, rot=90)), "L067": ("band", dict(cy=0.62)), "L057": ("print!", dict(h=1080, blur=50, dim=0.55)), "L001": ("band", dict(cy=0.45)), "L010": ("stretch", dict(scale=1.0)),
}
def field_plate():
    """空场景：L012 的钴蓝天色 + L012 的草地，地平线压在 60% 处，留给科学装置。"""
    src = Image.open(LIB / "src/L012.jpg").convert("RGB")
    s = W / src.width
    big = src.resize((W, round(src.height * s)), Image.LANCZOS)
    g0 = np.array(src.getpixel((40, 30)), np.float32); g1 = np.array(src.getpixel((40, int(src.height * 0.5))), np.float32)
    hz = 650
    y = np.linspace(0, 1, hz)[:, None, None]
    sky = (g0 * (1 - y ** 1.3) + g1 * 1.08 * y ** 1.3) * np.ones((1, W, 1))
    canvas = np.zeros((H, W, 3), np.float32); canvas[:hz] = sky
    grass = np.asarray(big.crop((0, int(big.height * 0.72), W, big.height)).resize((W, H - hz), Image.LANCZOS)).astype(np.float32)
    canvas[hz:] = grass
    # soft haze at the horizon line
    for k in range(-6, 14):
        yy = hz + k
        if 0 <= yy < H:
            a = np.exp(-((k - 2) / 6.0) ** 2) * 0.35
            canvas[yy] = canvas[yy] * (1 - a) + g1 * 1.25 * a
    rng = np.random.default_rng(3)
    canvas += rng.normal(0, 2.2, canvas.shape)
    Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8)).save(OUT / "plate_field.jpg", quality=92)
    print("plate field")

only = set(sys.argv[1:])
if not only or "field" in only:
    field_plate()
for sid, (mode, kw) in PLATES.items():
    if only and sid not in only:
        continue
    wide = LIB / "wide" / f"{sid}_169.jpg"
    if wide.exists() and not mode.endswith("!"):
        # 优先用 AI 扩图后的 16:9（原图像素原样保留在中间，只补两侧）
        Image.open(wide).convert("RGB").resize((W, H), Image.LANCZOS).save(OUT / f"plate_{sid}.jpg", quality=90)
        print("plate", sid, "wide")
        continue
    mode = mode.rstrip("!")
    img = band_plate(sid, **kw) if mode == "band" else print_plate(sid, **kw) if mode == "print" else stretch_plate(sid, **kw)
    img.save(OUT / f"plate_{sid}.jpg", quality=90)
    print("plate", sid, mode)
for p in sorted((LIB / "cut").glob("*.png")):
    im = Image.open(p)
    if max(im.size) > 1400:
        im.thumbnail((1400, 1400), Image.LANCZOS)
    im.save(OUT / f"cut_{p.stem}.png", optimize=True)
print("cutouts copied")
# 整张竖图（镜头上下摇用）：宽 1920
for sid in ["L057"]:
    im = Image.open(LIB / "src" / f"{sid}.jpg").convert("RGB")
    im.resize((W, round(im.height * W / im.width)), Image.LANCZOS).save(OUT / f"src_{sid}.jpg", quality=90)
print("tall sources copied")
