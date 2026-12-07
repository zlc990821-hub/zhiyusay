"""素材库抠图：library/src/Lxxx.jpg -> library/cut/Lxxx[_tag].png（rembg isnet-general-use）。
用法：python3 -I tools/lib_cutout.py [ID[:x0,y0,x1,y1[:tag]] ...]   框为 0–1 比例，先裁再抠（小主体用）。不带参数=全部整图。"""
import sys
from pathlib import Path
from PIL import Image
from rembg import remove, new_session

ROOT = Path(__file__).resolve().parent.parent / "library"
sess = new_session("isnet-general-use")
jobs = sys.argv[1:] or [p.stem for p in sorted((ROOT / "src").glob("L*.jpg"))]
for j in jobs:
    parts = j.split(":")
    sid = parts[0]
    im = Image.open(ROOT / "src" / f"{sid}.jpg").convert("RGB")
    tag = ""
    if len(parts) > 1 and parts[1]:
        x0, y0, x1, y1 = map(float, parts[1].split(","))
        W, H = im.size
        im = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
        tag = "_" + (parts[2] if len(parts) > 2 else "crop")
    out = remove(im, session=sess, post_process_mask=True)
    bb = out.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    if bb:
        out = out.crop(bb)
    out.save(ROOT / "cut" / f"{sid}{tag}.png")
    print(sid + tag, out.size)
