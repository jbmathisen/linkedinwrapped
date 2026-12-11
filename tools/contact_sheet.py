"""Tile a style's slide PNGs into one preview image: python tools/contact_sheet.py output/<style>"""
import sys, glob, os
from PIL import Image
d = sys.argv[1]
files = sorted(glob.glob(os.path.join(d, 'slide-*.png')), key=lambda p: int(p.rsplit('-', 1)[1][:-4]))
tw, th = 432, 540
sheet = Image.new('RGB', (len(files) * (tw + 12) + 12, th + 24), (40, 40, 40))
for i, f in enumerate(files):
    sheet.paste(Image.open(f).convert('RGB').resize((tw, th), Image.LANCZOS), (12 + i * (tw + 12), 12))
out = os.path.join(d, 'contact.jpg'); sheet.save(out, quality=85); print(out)
