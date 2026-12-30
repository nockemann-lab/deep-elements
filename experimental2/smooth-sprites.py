#!/usr/bin/env python3
"""Enlarge the miner's pixel-art frames three times, with smooth outlines.

    python3 smooth-sprites.py "<folder with the 112 px originals>" "<folder to write>"

Each pixel is split along the diagonals its neighbours suggest (the Scale2x
rule, applied twice, with nearly equal colours treated as the same), and the
result is scaled down to 336 px, which rounds off what is left of the steps.
The figure, its colours and its place in the frame do not change.
Needs Pillow and NumPy.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

SIZE = 336


def same(a, b):
    """Alike to the eye: brightness counts more than hue; clear is only like clear."""
    d = a.astype(float) - b.astype(float)
    y = .3 * d[..., 0] + .59 * d[..., 1] + .11 * d[..., 2]
    clear = (a[..., 3] < 128), (b[..., 3] < 128)
    return np.where(clear[0] | clear[1], clear[0] & clear[1], np.abs(y) + .25 * np.abs(d[..., 0] - d[..., 2]) < 14)


def double(im):
    p = np.pad(im, ((1, 1), (1, 1), (0, 0)), mode="edge")
    up, down, left, right = p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]
    out = im.repeat(2, 0).repeat(2, 1)
    flat = same(up, down) | same(left, right)
    for (dy, dx), a, b in (((0, 0), up, left), ((0, 1), up, right), ((1, 0), down, left), ((1, 1), down, right)):
        hit = same(a, b) & ~flat
        out[dy::2, dx::2][hit] = a[hit]
    return out


def smooth(im):
    big = double(double(np.array(im.convert("RGBA")))).astype(float)
    big[..., :3] *= big[..., 3:] / 255                       # so that no dark or light fringe appears
    small = Image.merge("RGBA", [Image.fromarray(big[..., i].round().astype("uint8")) for i in range(4)]).resize((SIZE, SIZE), Image.Resampling.BICUBIC)
    a = np.array(small).astype(float)
    a[..., :3] = np.where(a[..., 3:] > 0, a[..., :3] * 255 / np.maximum(a[..., 3:], 1), 0)
    return Image.fromarray(a.clip(0, 255).round().astype("uint8"), "RGBA")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    source, target = Path(sys.argv[1]), Path(sys.argv[2])
    for path in sorted(source.rglob("*.png")):
        im = Image.open(path)
        if im.size != (112, 112):
            sys.exit(f"{path}: expected a 112 px original, found {im.size}")
        out = target / path.relative_to(source)
        out.parent.mkdir(parents=True, exist_ok=True)
        smooth(im).save(out, optimize=True)
        print(out)
