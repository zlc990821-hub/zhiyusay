import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
d = sys.argv[1]; out = sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 3; w = int(sys.argv[4]) if len(sys.argv) > 4 else 640
fs = sorted(glob.glob(os.path.join(d, 't*.jpg')))
h = w * 9 // 16; rows = (len(fs) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * h), (20, 20, 20)); dr = ImageDraw.Draw(S)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 18)
except: font = None
for k, f in enumerate(fs):
    im = Image.open(f).resize((w, h), Image.LANCZOS); x, y = (k % cols) * w, (k // cols) * h; S.paste(im, (x, y))
    dr.text((x + 6, y + 4), os.path.basename(f)[1:-4], fill=(255, 80, 80), font=font)
S.save(out, quality=88); print(out, S.size)
