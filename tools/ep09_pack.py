"""EP09 素材包：library/ -> episodes/EP09_记忆/assets/pack/（不入 git，可重建）
主线母题：一个人的四层（身 · 迹 · 我 · 观）；迹 = 一卷写在时间里的胶片，格子里是库里的小照片。
用法：python3 -I tools/ep09_pack.py"""

from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / "library"
OUT = ROOT / "episodes/EP09_记忆/assets/pack"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1920, 1080
rng = np.random.default_rng(9)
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


# 1) 背景板（满幅）
save(soft_plate("L100", blur=40, dim=0.5), "plate_L100.jpg")   # 剪影里装着一片天（“我”里面还剩下什么）
save(soft_plate("L226", blur=36, dim=0.55), "plate_L226.jpg")  # 俯拍：一个人坐在满地的剪报里（迹）
save(soft_plate("L150"), "plate_L150.jpg")                     # 骑车的人、公路、亮星（身：学会了就不用想）
save(cover(src("L101"), fy=0.45), "plate_L101.jpg")            # 花在前，脸在后、虚掉（花是被看见的，看见它的是观）
save(cover(src("L181"), fy=0.5), "plate_L181.jpg")             # 一束光打进暗室（观）
save(soft_plate("L149", blur=30, dim=0.55), "plate_L149.jpg")  # 举着镜子挡住脸，镜子里是远处一个人（盯着往事认成自己）
save(soft_plate("L151"), "plate_L151.jpg")                     # 琴键铺成的路（手还会弹琴，脚认得路）
save(cover(src("L103"), fy=0.4), "plate_L103.jpg")             # 窗边的光、花（感情还在）
save(soft_plate("L220", blur=36, dim=0.5), "plate_L220.jpg")   # 发光的人离开身体（人走之后去了哪儿）
save(soft_plate("L063", blur=36, dim=0.6), "plate_L063.jpg")   # 山坡上一条 S 形的路，路边一个黑衣人（过去是路，你是走路的）
save(soft_plate("L095", blur=34, dim=0.6), "plate_L095.jpg")   # 镜子里是一个星空做的自己（那个还在的你）
save(soft_plate("L204"), "plate_L204.jpg")                     # 路通向月亮（继续探索）
# 2) 黑底素材
for sid, h in (("L221", 1000), ("L033", 900)):
    im = src(sid); im.resize((round(im.width * h / im.height), h), Image.LANCZOS).save(OUT / f"print_{sid}.jpg", quality=92)
# 3) 记忆小照片（4:3，放进相框 / 胶片格）
MEM = {"L045": 0.35, "L102": 0.4, "L012": 0.6, "L136": 0.35, "L214": 0.5,
       "L109": 0.4, "L176": 0.5, "L193": 0.5, "L239": 0.5, "L115": 0.6, "L135": 0.5, "L170": 0.5, "L172": 0.5,
       "L014": 0.55, "L035": 0.35, "L147": 0.3, "L089": 0.5, "L096": 0.4, "L118": 0.5, "L182": 0.5}
for sid, fy in MEM.items():
    save(cover(src(sid), 480, 360, fy=fy), f"mem_{sid}.jpg")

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
