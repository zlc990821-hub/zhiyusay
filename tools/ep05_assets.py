"""EP05 asset prep: crop/resize Met CC0 + NASA images into shader textures (episodes/EP05_观察/assets/tex)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

EP = Path(sys.argv[1] if len(sys.argv) > 1 else "episodes/EP05_观察")
SRC, OUT = EP / "assets/met", EP / "assets/tex"
OUT.mkdir(parents=True, exist_ok=True)

def crop_frac(f, box, maxd=2048):
    im = Image.open(SRC / f).convert("RGB")
    W, H = im.size
    im = im.crop((int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H)))
    s = min(1.0, maxd / max(im.size))
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)

# paintings: keep only the silk (drop mounting)
crop_frac("met_40080.jpg", (48/425, 26/800, 378/425, 776/800)).save(OUT / "plum_wangmian.jpg", quality=92)
crop_frac("met_40433.jpg", (60/339, 42/800, 282/339, 766/800)).save(OUT / "scholar_plum.jpg", quality=92)
crop_frac("met_40002.jpg", (0.02, 0.02, 0.98, 0.98)).save(OUT / "landscape_fankuan.jpg", quality=92)

def cutout(f, out, maxd=1600, thr=(18, 40), crop=None, reject=None):
    """Object on a plain backdrop -> RGBA. Alpha from colour distance to the backdrop (sampled at the border)."""
    im = Image.open(SRC / f).convert("RGB")
    if crop:
        W, H = im.size
        im = im.crop((int(crop[0]*W), int(crop[1]*H), int(crop[2]*W), int(crop[3]*H)))
    s = min(1.0, maxd / max(im.size))
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    # backdrop is a smooth gradient: estimate it with a heavy blur of the border-filled image
    border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    bg_col = np.median(border, 0)
    # vertical gradient of backdrop: per-row median of the outer 6% columns
    k = max(8, a.shape[1] // 16)
    rows = np.median(np.concatenate([a[:, :k], a[:, -k:]], 1), 1)  # (H,3)
    bg = np.repeat(rows[:, None, :], a.shape[1], 1)
    d = np.sqrt(((a - bg) ** 2).sum(-1))
    al = np.clip((d - thr[0]) / (thr[1] - thr[0]), 0, 1)
    # refine with GrabCut: distance-mask seeds probable FG/BG, border = sure BG
    import cv2
    img = np.ascontiguousarray(np.asarray(im)[:, :, ::-1])
    gm = np.full(al.shape, cv2.GC_PR_BGD, np.uint8)
    gm[al > 0.5] = cv2.GC_PR_FGD
    gm[cv2.erode((al > 0.95).astype(np.uint8), np.ones((15, 15), np.uint8)) > 0] = cv2.GC_FGD
    b = 12; gm[:b] = gm[-b:] = cv2.GC_BGD; gm[:, :b] = gm[:, -b:] = cv2.GC_BGD
    bgm, fgm = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(img, gm, None, bgm, fgm, 6, cv2.GC_INIT_WITH_MASK)
    fg = np.where((gm == cv2.GC_FGD) | (gm == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    # keep largest component, soften edge
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
    if n > 1:
        big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); fg = np.where(lab == big, 255, 0).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    if reject is not None:  # per-asset colour rule for leftover backdrop/shadow
        fg[reject(np.asarray(im).astype(np.float32))] = 0
        fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    m = Image.fromarray(fg).filter(ImageFilter.GaussianBlur(1.5))
    rgba = im.copy(); rgba.putalpha(m)
    bb = m.point(lambda v: 255 if v > 30 else 0).getbbox()
    pad = 40
    bb = (max(0, bb[0]-pad), max(0, bb[1]-pad), min(im.width, bb[2]+pad), min(im.height, bb[3]+pad))
    rgba.crop(bb).save(OUT / out)
    print(out, rgba.crop(bb).size, "bg", bg_col.round())

def sat(a):
    mx, mn = a.max(-1), a.min(-1)
    return (mx - mn) / np.maximum(mx, 1)
def lum(a):
    return a @ np.array([0.299, 0.587, 0.114], np.float32)
# key: backdrop is light grey-violet, its shadow mid grey; the iron is darker and slightly warm
def key_reject(a):
    import cv2
    L = lum(a)
    blob = cv2.GaussianBlur(L, (0, 0), 3)  # lit backdrop through the pierced bit = broad light blobs, not thin highlights
    H, W = L.shape
    yy, xx = np.mgrid[0:H, 0:W]
    bit = (yy > 0.57 * H) & (xx > 0.52 * W)  # pierced bit only; the shaft's specular streaks stay
    return ((L > 165) & (sat(a) < 0.12)) | ((a[..., 2] > a[..., 0] + 3) & (L > 115)) | (bit & (L > 118) & (blob > 112))
cutout("met_468908.jpg", "key.png", thr=(14, 34), reject=key_reject)
# head: backdrop/shadow is neutral grey; marble is warm
cutout("met_252884.jpg", "constantine.png", thr=(16, 40), crop=(0, 0, 1, 0.80), reject=lambda a: (sat(a) < 0.09) & (lum(a) < 150))
for p in sorted(OUT.iterdir()):
    print(p.name, Image.open(p).size, p.stat().st_size // 1024, "KB")
