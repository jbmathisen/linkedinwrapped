"""Pixel-sort a grayscale thermal image column by column (pure Pillow, no numpy).
Usage: python tools/derive_thermal.py in.jpg out.jpg"""
import sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('L').transpose(Image.Transpose.TRANSPOSE)  # columns become rows
w, h = im.size
data = bytearray(im.tobytes())
lo, hi = 70, 250  # sort only runs inside this brightness band, so dark gaps stay crisp
for r in range(h):
    row = data[r * w:(r + 1) * w]
    x = 0
    while x < w:
        if lo < row[x] < hi:
            e = x
            while e < w and lo < row[e] < hi:
                e += 1
            if e - x > 12:
                row[x:e] = bytes(sorted(row[x:e]))  # dark at top, bright drips down
            x = e
        else:
            x += 1
    data[r * w:(r + 1) * w] = row
Image.frombytes('L', (w, h), bytes(data)).transpose(Image.Transpose.TRANSPOSE).save(dst, quality=90)
print(dst)
