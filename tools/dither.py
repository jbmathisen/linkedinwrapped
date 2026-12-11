"""1-bit dithering for theme backgrounds (pure Pillow, no numpy).

  python tools/dither.py in.png out.png [--mode atkinson|bayer|fs] [--scale 2] [--size 1080x1350] [--gamma 1.0] [--contrast 1.15]

The image is cover-cropped to --size, dithered at size/scale, then scaled back up with nearest
neighbour so each dither dot is a crisp scale x scale block. Output is a black/white PNG; themes
recolor it (black -> ink, white -> paper) with an SVG filter, so one file serves every palette.
"""
import argparse
from PIL import Image, ImageOps, ImageEnhance

p = argparse.ArgumentParser()
p.add_argument('src'); p.add_argument('dst')
p.add_argument('--mode', default='atkinson', choices=['atkinson', 'bayer', 'fs'])
p.add_argument('--scale', type=int, default=2)
p.add_argument('--size', default='1080x1350')
p.add_argument('--gamma', type=float, default=1.0)
p.add_argument('--contrast', type=float, default=1.15)
a = p.parse_args()

W, H = map(int, a.size.split('x'))
w, h = W // a.scale, H // a.scale
im = ImageOps.fit(Image.open(a.src).convert('L'), (w, h), Image.LANCZOS)
im = ImageEnhance.Contrast(ImageOps.autocontrast(im, cutoff=0.5)).enhance(a.contrast)
if a.gamma != 1.0:
    im = im.point(lambda v: round(255 * (v / 255) ** a.gamma))

if a.mode == 'fs':
    out = im.convert('1')  # Pillow's built-in Floyd-Steinberg
else:
    px = [float(v) for v in im.tobytes()]
    if a.mode == 'atkinson':
        # Atkinson spreads only 6/8 of the error, which keeps highlights and shadows clean.
        for y in range(h):
            row = y * w
            for x in range(w):
                i = row + x
                old = px[i]
                new = 255.0 if old >= 128 else 0.0
                px[i] = new
                e = (old - new) / 8
                for dx, dy in ((1, 0), (2, 0), (-1, 1), (0, 1), (1, 1), (0, 2)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < w and yy < h:
                        px[yy * w + xx] += e
    else:
        bayer = [[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
                 [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25], [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]]
        for y in range(h):
            for x in range(w):
                i = y * w + x
                px[i] = 255.0 if px[i] > (bayer[y % 8][x % 8] + 0.5) * 4 else 0.0
    out = Image.frombytes('L', (w, h), bytes(255 if v >= 128 else 0 for v in px)).convert('1')

out.resize((W, H), Image.NEAREST).save(a.dst, optimize=True)
print(a.dst)
