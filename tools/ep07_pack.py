"""EP07 素材包：library/ -> episodes/EP07_梦/assets/pack/（不入 git，可重建）
一屏一主体（docs/画面美学规范.md）。主线母题：放映厅（谁在看）+ 嫌疑人软木板（排除法）。
- plate_Lxxx.jpg：满幅背景板。横图按 16:9 裁切；竖图 / 方图放中间，两侧用自身虚化延展或同色纸面延展。
- card_Lxxx.jpg：软木板上的照片（竖 4:5）。
- thumb_Lxxx.jpg：从旧皮箱里飞出来的小照片。
- cork.jpg / paper_xuan.jpg / paper_card.jpg：程序生成的软木板、宣纸、米色卡纸。
用法：python3 -I tools/ep07_pack.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / "library"
OUT = ROOT / "episodes/EP07_梦/assets/pack"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1920, 1080
rng = np.random.default_rng(7)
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


def soft_plate(sid, h=H, blur=44, dim=0.72, f=90):
    wide = LIB / "wide" / f"{sid}_169.jpg"
    if wide.exists():
        return Image.open(wide).convert("RGB").resize((W, H), Image.LANCZOS)
    im = src(sid)
    bg = Image.eval(cover(im).filter(ImageFilter.GaussianBlur(blur)), lambda v: int(v * dim))
    fg = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    feather_paste(bg, fg, (W - fg.width) // 2, (H - h) // 2, f)
    return bg


def paper_plate(sid, h=H, f=40):
    im = src(sid); a0 = np.asarray(im).astype(np.float32)
    col = np.median(np.concatenate([a0[:30, :30].reshape(-1, 3), a0[:30, -30:].reshape(-1, 3), a0[-30:, :30].reshape(-1, 3), a0[-30:, -30:].reshape(-1, 3)]), 0)
    fg = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    c = np.zeros((H, W, 3), np.float32); c[:] = col; c += rng.normal(0, 1.8, (H, W, 3))
    c = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8))
    feather_paste(c, fg, (W - fg.width) // 2, (H - h) // 2, f)
    return c


def strip_plate(sid, f=260):
    """竖图的空白纸面：两边铺一张同色、同起伏的“皱纸”（多尺度模糊噪声），宽羽化接缝"""
    from PIL import ImageFilter
    im = src(sid); fg = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    a = np.asarray(fg).astype(np.float32); band = a[:, round(fg.width * 0.78):]
    col, sd = np.median(band.reshape(-1, 3), 0), band.mean(2).std()
    n = np.zeros((H, W), np.float32)
    for sig, w in ((3, 0.5), (12, 1.0), (40, 0.8)):
        z = Image.fromarray(np.clip(rng.normal(128, 60, (H, W)), 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(sig))
        z = np.asarray(z).astype(np.float32) - 128; n += w * z / (z.std() + 1e-6)
    n = n / n.std() * sd
    c = Image.fromarray(np.clip(col[None, None, :] + n[..., None], 0, 255).astype(np.uint8))
    feather_paste(c, fg, (W - fg.width) // 2, 0, f)
    return c


def save(im, name):
    im.save(OUT / name, quality=92)


# 1) 横图：直接裁成 16:9
# 竖图 / 方图里主体在中段的，也直接裁（虚化延展的两侧太闷）
for sid, fy in (("L193", 0.45), ("L181", 0.5), ("L184", 0.5), ("L089", 0.5), ("L098", 0.5), ("L018", 0.5),
                ("L135", 0.5), ("L152", 0.62), ("L099", 0.3), ("L072", 0.18)):
    save(cover(src(sid), fy=fy), f"plate_{sid}.jpg")
# 2) L145 搬箱子：做成一张冲洗出来的照片（在画面里当实物摆）
im = src("L145"); im.resize((round(im.width * 900 / im.height), 900), Image.LANCZOS).save(OUT / "print_L145.jpg", quality=92)
# 3) 纯色底：同色延展
save(strip_plate("L207"), "plate_L207.jpg")
for sid in ("L041", "L100"):
    save(paper_plate(sid), f"plate_{sid}.jpg")
# L044 旧皮箱：黑底，放小一点留出飞照片的空间
save(paper_plate("L044", h=720, f=60), "plate_L044.jpg")

# 4) 软木板上的照片（4:5）
for sid, fx, fy, z in (("L193", 0.55, 0.35, 1.9), ("L072", 0.5, 0.3, 1.0), ("L044", 0.5, 0.5, 1.0)):
    im = src(sid)
    if z != 1.0:  # 放大取局部：只要云上睡着的人
        w0, h0 = im.width / z, im.height / z
        x0, y0 = (im.width - w0) * fx, (im.height - h0) * fy
        im = im.crop((round(x0), round(y0), round(x0 + w0), round(y0 + h0)))
    cover(im, 600, 750, fy=0.5 if z != 1.0 else fy).save(OUT / f"card_{sid}.jpg", quality=92)
# 皮箱里飞出来的小照片（人、房间、街道……白天见过的东西）
for sid in ("L012", "L024", "L118", "L049", "L103", "L087", "L130", "L005"):
    cover(src(sid), 420, 320).save(OUT / f"thumb_{sid}.jpg", quality=90)
# “拆碎重剪”的三张底图
for sid in ("L012", "L024", "L118"):
    save(cover(src(sid)), f"plate_{sid}.jpg")

# 7) 用户 2026-12-12 发来的素材（L208–L242）：替换代码画的镜头
# 16:9 大图直接用：放映厅、床在公路上、各种梦
for sid in ("L208", "L209", "L210", "L212", "L213", "L214", "L215"):
    save(cover(src(sid)), f"plate_{sid}.jpg")
# 小图放大成整屏：闭眼（S07）、睡着的猫（S11）、台灯下（S27，取灯和人所在的那一段）
save(cover(src("L235")), "plate_L235.jpg")
save(cover(src("L239"), fy=0.4), "plate_L239.jpg")
save(cover(src("L224"), fy=0.62), "plate_L224.jpg")
# 扑出去的橘猫：竖图里只取猫那一段
save(cover(src("L241"), fy=0.75), "plate_L241.jpg")
# 照片卡：睡眠实验老照片（S06）、闹钟（S24 迟到）、洗衣机（S28）、电灯开关（S30）
im = src("L230"); im.resize((round(im.width * 900 / im.height), 900), Image.LANCZOS).save(OUT / "print_L230.jpg", quality=92)
cover(src("L223"), 760, 500, fy=0.55).save(OUT / "card_L223.jpg", quality=92)
im = src("L222"); im.resize((round(im.width * 800 / im.height), 800), Image.LANCZOS).save(OUT / "print_L222.jpg", quality=92)
im = src("L218"); im.resize((round(im.width * 900 / im.height), 900), Image.LANCZOS).save(OUT / "print_L218.jpg", quality=92)

# 5) 软木板
c = np.zeros((H, W, 3), np.float32); c[:] = (150, 104, 62)
for sc, amp in ((3, 26), (9, 16), (40, 10)):
    n = rng.random((H // sc + 2, W // sc + 2)).astype(np.float32)
    n = np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
    c += (n[..., None] - 0.5) * amp * np.array([1.0, 0.85, 0.6])
spk = rng.random((H, W)) > 0.985
c[spk] *= 0.55
c += rng.normal(0, 4, (H, W, 3))
vig = np.clip(np.hypot((xx - W / 2) / (W * 0.6), (yy - H / 2) / (H * 0.6)), 0, 1) ** 2
c *= (1 - 0.45 * vig[..., None])
Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)).save(OUT / "cork.jpg", quality=92)


# 6) 纸：米色卡纸（讲义卡 / 勒维的纸条）、宣纸
def paper(base_rgb, fiber=5, blotch=(26, 24, 20), stains=4, seed=1):
    r = np.random.default_rng(seed)
    b = np.zeros((H, W, 3), np.float32); b[:] = base_rgb
    lo = np.asarray(Image.fromarray((r.random((H // 24, W // 24)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
    b -= (lo[..., None] - 0.5) * np.array(blotch)
    b += r.normal(0, fiber, (H, W))[..., None]
    for _ in range(stains):
        cx, cy, rad = r.uniform(0, W), r.uniform(0, H), r.uniform(90, 260)
        d = np.hypot(xx - cx, yy - cy) / rad
        b -= (np.exp(-((d - 1) / 0.05) ** 2) * 14 + np.clip(1 - d, 0, 1) * 5)[..., None] * np.array([0.6, 0.8, 1.2])
    v = np.clip(np.hypot((xx - W / 2) / (W * 0.62), (yy - H / 2) / (H * 0.62)), 0, 1) ** 2.2
    b *= (1 - 0.32 * v[..., None])
    return Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5))


paper((236, 226, 204), seed=11).save(OUT / "paper_card.jpg", quality=92)
xu = paper((238, 230, 212), fiber=3, blotch=(14, 14, 12), stains=1, seed=12)
d = ImageDraw.Draw(xu); r2 = np.random.default_rng(5)
for _ in range(900):  # 宣纸里的长纤维
    x, y = r2.uniform(0, W), r2.uniform(0, H); a = r2.uniform(0, np.pi); L = r2.uniform(10, 60)
    d.line((x, y, x + L * np.cos(a), y + L * np.sin(a)), fill=(222, 212, 192), width=1)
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
