"""把用户 Pinterest 画板里的新图同步进素材库 library/。
- 画板清单：library/pinterest.json  {"feeds": ["https://www.pinterest.com/<用户名>/<画板>.rss", ...]}
  （画板地址后面加 .rss 就是它的订阅源；每次给最新 25 张。画板需为公开。）
- 只读用户指定画板的 RSS 订阅源，不爬搜索页（Pinterest 的 robots.txt 不允许爬虫抓取站内页面）。
- 新图：按感知哈希去重（和库里已有原图比），编号接着 Lxxx 往下排，存 library/src/，写进 index.json，
  status="待整理"——之后由我看图、写隐喻、打标签、抠图，再改成"已整理"。
用法：python3 -I tools/pin_sync.py            # 同步全部画板
      python3 -I tools/pin_sync.py --dry-run  # 只列出新图，不下载
"""
import argparse, html, io, json, re, sys, time, urllib.request
from pathlib import Path
from xml.etree import ElementTree as ET
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / "library"
CFG, INDEX = LIB / "pinterest.json", LIB / "index.json"
UA = "tianyuan-library-sync/1.0 (personal board feed reader)"


def get(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def dhash(im, n=12):
    g = im.convert("L").resize((n + 1, n), Image.LANCZOS)
    px = list(g.tobytes())
    bits = 0
    for y in range(n):
        for x in range(n):
            bits = bits << 1 | (px[y * (n + 1) + x] > px[y * (n + 1) + x + 1])
    return bits


def ham(a, b):
    return bin(a ^ b).count("1")


def best_image(thumb):
    """RSS 里是 236x 缩略图；依次尝试原图 / 1200x / 736x。"""
    m = re.match(r"https://i\.pinimg\.com/\d+x/(.+)\.(jpg|png|webp|gif)$", thumb)
    if not m:
        return None, None
    path = m.group(1)
    cands = [f"https://i.pinimg.com/originals/{path}.{e}" for e in ("jpg", "png", "webp")]
    cands += [f"https://i.pinimg.com/1200x/{path}.jpg", f"https://i.pinimg.com/736x/{path}.jpg"]
    for u in cands:
        try:
            data = get(u)
            im = Image.open(io.BytesIO(data)); im.load()
            return u, im
        except Exception:
            continue
    return None, None


MAX_SIDE = 2400


def has_alpha(im):
    if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
        a = im.convert("RGBA").getchannel("A")
        return a.getextrema()[0] < 250            # 真有透明区域
    return False


def save_image(sid, im):
    """透明底的图（拼贴素材常见）原样存 PNG，并直接当抠图用；其余存 JPG。超大图限制最长边。"""
    if max(im.size) > MAX_SIDE:
        im = im.copy(); im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    if has_alpha(im):
        im = im.convert("RGBA")
        im.save(LIB / "src" / f"{sid}.png", optimize=True)
        bb = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        (im.crop(bb) if bb else im).save(LIB / "cut" / f"{sid}.png", optimize=True)
        return f"src/{sid}.png", [f"cut/{sid}.png"]
    im.convert("RGB").save(LIB / "src" / f"{sid}.jpg", quality=92)
    return f"src/{sid}.jpg", []


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    if not CFG.exists():
        sys.exit(f"缺少 {CFG}：写入 {{\"feeds\": [\"https://www.pinterest.com/<用户名>/<画板>.rss\"]}}")
    feeds = json.loads(CFG.read_text())["feeds"]
    index = json.loads(INDEX.read_text())
    seen_pins = {e.get("source", {}).get("pin") for e in index}
    hashes = []
    for e in index:
        try:
            hashes.append(dhash(Image.open(LIB / e["file"])))
        except Exception:
            pass
    nxt = max(int(e["id"][1:]) for e in index) + 1
    added = []
    for feed in feeds:
        try:
            root = ET.fromstring(get(feed))
        except Exception as ex:
            print("读取失败", feed, ex); continue
        for it in root.iter("item"):
            pin = (it.findtext("guid") or it.findtext("link") or "").strip()
            if not pin or pin in seen_pins:
                continue
            desc_html = html.unescape(it.findtext("description") or "")
            m = re.search(r'src="(https://i\.pinimg\.com/[^"]+)"', desc_html)
            if not m:
                continue
            title = re.sub(r"\s+", " ", html.unescape(it.findtext("title") or "")).strip()[:80]
            if args.dry_run:
                print("新图", pin, title); seen_pins.add(pin); continue
            url, im = best_image(m.group(1))
            time.sleep(1.0)                                   # 慢一点，别给对方添负担
            if im is None:
                print("下载失败", pin); continue
            h = dhash(im)
            if any(ham(h, x) <= 10 for x in hashes):
                print("重复，跳过", pin); seen_pins.add(pin); continue
            sid = f"L{nxt:03d}"; nxt += 1
            src_file, cutouts = save_image(sid, im)
            index.append({"id": sid, "file": src_file, "size": list(im.size), "desc": title, "tags": [],
                          "palette": [], "cutouts": cutouts, "status": "待整理",
                          "source": {"pin": pin, "feed": feed, "image": url, "added": time.strftime("%Y-%m-%d")}})
            hashes.append(h); seen_pins.add(pin); added.append(sid)
            print("入库", sid, im.size, pin)
    if added:
        INDEX.write_text(json.dumps(index, ensure_ascii=False, indent=1))
    print(f"完成：新增 {len(added)} 张", " ".join(added))


if __name__ == "__main__":
    main()
