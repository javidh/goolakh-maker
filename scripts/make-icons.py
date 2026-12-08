#!/usr/bin/env python3
"""Draw the app icon (ui/tokens.md "Brand mark": saffron #FFB21A rounded square, dark #1A1205 dumbbell) as PNGs
with no dependencies: app/icons/icon-192.png, icon-512.png, apple-touch-icon.png (180, square: iOS rounds it).
Usage: python3 scripts/make-icons.py"""
import os, struct, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BG, FG = (0xFF, 0xB2, 0x1A), (0x1A, 0x12, 0x05)


def inside_rr(x, y, x0, y0, x1, y1, r):
    if x < x0 or x > x1 or y < y0 or y > y1:
        return False
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r


def draw(n, rounded):
    s = n / 24.0  # design on a 24 grid
    shapes = [  # dumbbell: bar, inner plates, outer plates (x0, y0, x1, y1, r) on the 24 grid
        (6.5, 11, 17.5, 13, 0.5),
        (4.5, 7, 7, 17, 1), (17, 7, 19.5, 17, 1),
        (2.5, 9, 4.5, 15, 0.8), (19.5, 9, 21.5, 15, 0.8),
    ]
    rows = []
    for y in range(n):
        row = bytearray([0])
        for x in range(n):
            px, py = (x + 0.5) / s, (y + 0.5) / s
            if rounded and not inside_rr(px, py, 0, 0, 24, 24, 5.3):
                row += bytes((0, 0, 0, 0))
                continue
            c = FG if any(inside_rr(px, py, *sh) for sh in shapes) else BG
            row += bytes((*c, 255))
        rows.append(bytes(row))
    raw = zlib.compress(b"".join(rows), 9)
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", n, n, 8, 6, 0, 0, 0)) + chunk(b"IDAT", raw) + chunk(b"IEND", b"")


out = os.path.join(ROOT, "app", "icons")
os.makedirs(out, exist_ok=True)
for name, n, rounded in (("icon-192.png", 192, False), ("icon-512.png", 512, False), ("apple-touch-icon.png", 180, False)):
    with open(os.path.join(out, name), "wb") as f:
        f.write(draw(n, rounded))
    print("wrote", os.path.join("app", "icons", name))
