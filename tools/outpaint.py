"""把竖图扩成 16:9（1920x1080），原图像素原样保留，只生成两侧缺的部分。
模型：Stable Diffusion 1.5 inpainting（CPU，开源免费）。
用法：python3 -I tools/outpaint.py library/wide/jobs.json   （每项：sid, prompt, k, cy, steps, seed, neg_extra；已有输出的跳过）
输出：library/wide/Lxxx_169.jpg（并保留 _gen.png 方便复查）。"""
import argparse, time
from pathlib import Path
import numpy as np
import torch
from PIL import Image, ImageFilter
from diffusers import StableDiffusionInpaintPipeline

ROOT = Path(__file__).resolve().parent.parent
import json
ap = argparse.ArgumentParser(); ap.add_argument("jobs"); ap.add_argument("--force", action="store_true")
ap.add_argument("--recompose", action="store_true", help="不重新生成，只用已有的 Lxxx_gen.png 重新合成（改了合成参数时用）")
ap.add_argument("--only", nargs="*", default=[])
args = ap.parse_args()
torch.set_num_threads(4)
W, H = 1920, 1080
GW, GH = 1024, 576                       # working resolution (16:9, multiple of 8)
NEG = "text, watermark, signature, frame, border, duplicate, people, person, extra objects, blurry, low quality, cartoon, painting"
pipe = None if args.recompose else StableDiffusionInpaintPipeline.from_pretrained("stable-diffusion-v1-5/stable-diffusion-inpainting", torch_dtype=torch.float32, safety_checker=None)
if pipe: pipe.set_progress_bar_config(disable=True)
out_dir = ROOT / "library/wide"; out_dir.mkdir(exist_ok=True)

def clear_sky(gen, small, x0):
    """原图是晴空时，模型在两侧加的云会改变画面气质：把两侧天空里“比同一行原图天空更白”的像素换回该行的天空色。
    天空参考 = 原图中同一行偏蓝的像素的中位数；没有天空的行沿用最近一行的参考。"""
    G = np.asarray(gen).astype(np.float32); O = np.asarray(small).astype(np.float32)
    r, g_, b = O[..., 0], O[..., 1], O[..., 2]
    sky = (b > r + 25) & (b > g_ + 5)
    ref = np.full((GH, 3), np.nan, np.float32)
    for y in range(GH):
        if sky[y].sum() >= 6:
            ref[y] = np.median(O[y][sky[y]], 0)
    ok = ~np.isnan(ref[:, 0])
    if ok.sum() < 10:
        return gen
    idx = np.where(ok)[0]
    for y in range(GH):
        if not ok[y]:
            ref[y] = ref[idx[np.argmin(np.abs(idx - y))]]
    lowest = idx.max()                                  # 原图天空最低的一行再往下一点就不再处理（地面）
    lum = G.mean(2); rlum = ref.mean(1)[:, None]
    # 地面（山、草）偏红偏暗；天空偏蓝；云偏白偏亮。除了地面，两侧天空一律换回该行的原图天空色。
    ground = (lum < rlum + 6) & (G[..., 0] > G[..., 2] - 15)
    skyish = ~ground
    skyish[min(GH, lowest + 12):] = False
    skyish[:, x0:x0 + small.width] = False
    cloud = skyish & (np.abs(G - ref[:, None, :]).max(2) > 6)
    # 先腐蚀一点，避免把山脊边缘的过渡像素也刷成天空；再小半径羽化
    m = Image.fromarray((skyish * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))
    m = np.asarray(m).astype(np.float32)[..., None] / 255
    # 每一侧用原图那一侧边缘的天空色（逐行，竖向平滑），接缝处才不会出现色阶
    fill = np.repeat(ref[:, None, :], GW, 1)
    for cols, xs in ((slice(0, 10), slice(0, x0)), (slice(-10, None), slice(x0 + small.width, GW))):
        e = O[:, cols]; es = sky[:, cols]
        er = ref.copy()
        for y in range(GH):
            if es[y].sum() >= 4:
                er[y] = e[y][es[y]].mean(0)
        er = np.asarray(Image.fromarray(np.clip(er, 0, 255).astype(np.uint8)[:, None, :].repeat(3, 1)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[:, 1, :]
        fill[:, xs] = er[:, None, :]
    G = G * (1 - m) + fill * m
    print("clear_sky: replaced", int(cloud.sum()), "px")
    return Image.fromarray(np.clip(G, 0, 255).astype(np.uint8))


def run(job):
    class A: pass
    a = A(); a.sid = job["sid"]; a.prompt = job["prompt"]; a.k = job.get("k", 1.0); a.cy = job.get("cy", 0.5)
    a.steps = job.get("steps", 25); a.seed = job.get("seed", 7); a.neg = NEG + ", " + job.get("neg_extra", "")
    if (out_dir / f"{a.sid}_169.jpg").exists() and not args.force and not args.recompose:
        print("skip", a.sid); return
    if args.only and a.sid not in args.only:
        return
    src = Image.open(ROOT / "library/src" / f"{a.sid}.jpg").convert("RGB")

    def place(scale_h):
        """scale original to height scale_h*k, crop vertical band of scale_h at cy -> (img, x0)"""
        h = round(scale_h * a.k); w = round(src.width * h / src.height)
        im = src.resize((w, h), Image.LANCZOS)
        top = int((h - scale_h) * a.cy)
        return im.crop((0, top, w, top + scale_h))

    small = place(GH); x0 = (GW - small.width) // 2
    init = Image.new("RGB", (GW, GH))
    # seed the empty sides with the stretched edge colours (a good prior for sky / ground)
    arr = np.asarray(small).astype(np.float32)
    base = np.zeros((GH, GW, 3), np.float32)
    base[:, :x0] = arr[:, :6].mean(1, keepdims=True)
    base[:, x0 + small.width:] = arr[:, -6:].mean(1, keepdims=True)
    base[:, x0:x0 + small.width] = arr
    init = Image.fromarray(base.astype(np.uint8))
    mask = np.ones((GH, GW), np.uint8) * 255
    ov = 10                                   # let the model repaint a thin overlap so the seam is continuous
    mask[:, x0 + ov:x0 + small.width - ov] = 0
    mask_im = Image.fromarray(mask)

    gen_path = out_dir / f"{a.sid}_gen.png"
    if args.recompose:
        if not gen_path.exists():
            print("no gen for", a.sid); return
        gen = Image.open(gen_path).convert("RGB")
    else:
      t0 = time.time()
      g = torch.Generator().manual_seed(a.seed)
      gen = pipe(prompt=a.prompt, negative_prompt=a.neg, image=init, mask_image=mask_im, width=GW, height=GH,
               num_inference_steps=a.steps, guidance_scale=6.5, generator=g).images[0]
      gen.save(gen_path)
      print(f"generated in {time.time() - t0:.0f}s")
    if job.get("clear_sky", "cloud" in job.get("neg_extra", "")):
        gen = clear_sky(gen, small, x0)

    # ── compose at full resolution: generated sides (upscaled) + untouched original in the centre ──
    big = gen.resize((W, H), Image.LANCZOS)
    full = place(H); X0 = (W - full.width) // 2
    G = np.asarray(big).astype(np.float32); O = np.asarray(full).astype(np.float32)
    # colour-match the generated sides to the original along each seam (smooth per-row offset)
    band = 24
    for side in (0, 1):
        if side == 0:
            g_s = G[:, X0:X0 + band].mean(1); o_s = O[:, :band].mean(1); xs = np.arange(0, X0 + band)
            wgt = np.clip(xs / max(X0, 1), 0, 1)                        # 0 at frame edge -> 1 at seam
        else:
            g_s = G[:, X0 + full.width - band:X0 + full.width].mean(1); o_s = O[:, -band:].mean(1)
            xs = np.arange(X0 + full.width - band, W); wgt = np.clip(1 - (xs - X0 - full.width) / max(W - X0 - full.width, 1), 0, 1)
        off = Image.fromarray(np.clip(o_s - g_s + 128, 0, 255).astype(np.uint8)[:, None, :].repeat(4, 1)).filter(ImageFilter.GaussianBlur(6))
        off = np.asarray(off).astype(np.float32)[:, :1, :] - 128
        G[:, xs] += off * wgt[None, :, None] ** 0.7
    # film grain on the generated part to match the original's texture
    hf = O - np.asarray(Image.fromarray(O.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)
    sig = float(hf.std())
    rng = np.random.default_rng(a.seed)
    noise = rng.normal(0, sig, G.shape[:2])[:, :, None] * np.array([1, 1, 1])
    G += noise * 0.9
    # paste original with a soft feather
    alpha = np.zeros((H, W), np.float32); alpha[:, X0:X0 + full.width] = 1
    fe = 36
    for i in range(fe):
        w_ = (i + 1) / (fe + 1)
        alpha[:, X0 + i] = w_; alpha[:, X0 + full.width - 1 - i] = w_
    canvas = G.copy(); canvas[:, X0:X0 + full.width] = canvas[:, X0:X0 + full.width] * (1 - alpha[:, X0:X0 + full.width, None]) + O * alpha[:, X0:X0 + full.width, None]
    Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8)).save(out_dir / f"{a.sid}_169.jpg", quality=93)
    print("saved", out_dir / f"{a.sid}_169.jpg", "orig width", full.width, "of", W)


for job in json.loads(Path(args.jobs).read_text()):
    run(job)
