"""把用户在对话里直接发来的图收进素材库 library/（和 pin_sync.py 同一套编号 / 去重 / 索引）。
用法：python3 -I tools/lib_add.py spec.json
spec.json：[{"file": "/path/img.jpg", "name": "IMG_5517.png", "desc": "...", "tags": [...], "metaphor": "..."}, ...]
- 按感知哈希和库里已有原图去重；编号接着 Lxxx 往下排；存 library/src/Lxxx.jpg（最长边 ≤ 2400）。
- 有 desc/metaphor 的直接记为 已整理，否则 待整理。
"""
import json, sys
from datetime import date
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / "library"
INDEX = LIB / "index.json"
MAX_SIDE = 2400


def dhash(im, n=12):
    g = im.convert("L").resize((n + 1, n), Image.LANCZOS)
    px = list(g.tobytes())
    bits = 0
    for y in range(n):
        for x in range(n):
            bits = bits << 1 | (px[y * (n + 1) + x] > px[y * (n + 1) + x + 1])
    return bits


def palette(im, k=4):
    q = im.convert("RGB").resize((96, 96)).quantize(colors=k, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[: k * 3]
    counts = sorted(q.getcolors(), reverse=True)
    return ["#%02x%02x%02x" % tuple(pal[i * 3 : i * 3 + 3]) for _, i in counts]


def main():
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    index = json.loads(INDEX.read_text(encoding="utf-8"))
    known = {}
    for it in index:
        p = LIB / it["file"]
        if p.exists():
            with Image.open(p) as im:
                known[it["id"]] = dhash(im)
    nxt = max(int(it["id"][1:]) for it in index) + 1
    for s in spec:
        im = Image.open(s["file"]).convert("RGB")
        h = dhash(im)
        dup = next((k for k, v in known.items() if bin(v ^ h).count("1") <= 10), None)
        if dup:
            print(f"skip {s.get('name')} = {dup}")
            continue
        if max(im.size) > MAX_SIDE:
            r = MAX_SIDE / max(im.size)
            im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
        lid = f"L{nxt:03d}"
        nxt += 1
        im.save(LIB / "src" / f"{lid}.jpg", quality=93)
        known[lid] = h
        done = bool(s.get("desc") and s.get("metaphor"))
        index.append({
            "id": lid, "file": f"src/{lid}.jpg", "size": list(im.size), "desc": s.get("desc", ""),
            "tags": s.get("tags", []), "palette": palette(im), "cutouts": [],
            "status": "已整理" if done else "待整理",
            "source": {"upload": "用户在对话中发送", "name": s.get("name", ""), "added": date.today().isoformat()},
            "metaphor": s.get("metaphor", ""),
        })
        print(lid, s.get("name"), im.size)
    INDEX.write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
