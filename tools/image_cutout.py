"""Shared background-removal and input-mapping helpers for portrait and prop pipelines."""

import argparse
from collections import deque
import os
from typing import Iterator
from PIL import Image


IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".webp")


def is_chroma_green(r: int, g: int, b: int) -> bool:
    """Detect chroma-key green while preserving muted olive or leaf tones."""
    return g >= 115 and g > r + 28 and g > b + 28


def is_similar_bg(px: tuple[int, int, int], seed: tuple[int, int, int], tol: int = 38) -> bool:
    return (
        abs(px[0] - seed[0]) <= tol
        and abs(px[1] - seed[1]) <= tol
        and abs(px[2] - seed[2]) <= tol
    )


def has_real_alpha(img: Image.Image) -> bool:
    alpha = img.getchannel("A")
    if alpha.getextrema()[0] >= 250:
        return False
    w, h = img.size
    corners = [
        img.getpixel((0, 0))[3],
        img.getpixel((w - 1, 0))[3],
        img.getpixel((0, h - 1))[3],
        img.getpixel((w - 1, h - 1))[3],
    ]
    return sum(1 for a in corners if a < 32) >= 3


def remove_background(img: Image.Image, despill: bool = False) -> Image.Image:
    """Strip flat or chroma-green backgrounds from borders without punching holes inside sprites."""
    rgba = img.convert("RGBA")
    if has_real_alpha(rgba):
        return rgba

    w, h = rgba.size
    pixels = rgba.load()
    corner_coords = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    corner_rgb = [pixels[x, y][:3] for x, y in corner_coords]
    chroma_mode = any(is_chroma_green(*rgb) for rgb in corner_rgb)
    seed_rgb = corner_rgb[0]

    visited = bytearray(w * h)
    queue: deque[tuple[int, int]] = deque()

    def try_push(x: int, y: int) -> None:
        idx = y * w + x
        if visited[idx]:
            return
        r, g, b, a = pixels[x, y]
        if a < 16:
            visited[idx] = 1
            queue.append((x, y))
            return
        bg_match = is_chroma_green(r, g, b) if chroma_mode else is_similar_bg((r, g, b), seed_rgb)
        if bg_match:
            visited[idx] = 1
            queue.append((x, y))

    for x in range(w):
        try_push(x, 0)
        try_push(x, h - 1)
    for y in range(h):
        try_push(0, y)
        try_push(w - 1, y)

    while queue:
        cx, cy = queue.popleft()
        pixels[cx, cy] = (0, 0, 0, 0)
        if cx > 0:
            try_push(cx - 1, cy)
        if cx + 1 < w:
            try_push(cx + 1, cy)
        if cy > 0:
            try_push(cx, cy - 1)
        if cy + 1 < h:
            try_push(cx, cy + 1)

    if chroma_mode:
        # Remove isolated enclosed chroma-green pockets (such as arm/collar gaps).
        for y in range(h):
            for x in range(w):
                r, g, b, a = pixels[x, y]
                if a != 0 and is_chroma_green(r, g, b) and g > max(r, b) + 45:
                    pixels[x, y] = (0, 0, 0, 0)

        if despill:
            snapshot = rgba.copy()
            spix = snapshot.load()
            for y in range(1, h - 1):
                for x in range(1, w - 1):
                    r, g, b, a = spix[x, y]
                    if a == 0:
                        continue
                    has_empty_neighbor = any(
                        spix[nx, ny][3] == 0
                        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
                    )
                    if has_empty_neighbor and g > max(r, b):
                        despill_g = max(r, b)
                        alpha = 180 if g - despill_g > 35 else a
                        pixels[x, y] = (r, despill_g, b, alpha)

    return rgba


def build_cli_parser(description: str) -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument("--input-dir", help="Directory with raw input images")
    parser.add_argument("--map", nargs="*", help="Explicit pairs formatted as output_stem=source_path")
    parser.add_argument("--output-dir", required=True, help="Target output directory")
    parser.add_argument("--only", nargs="*", help="Optional output stems (without extension) to process")
    return parser


def iter_named_inputs(args: argparse.Namespace) -> Iterator[tuple[str, str]]:
    only_set = set(args.only) if args.only else None
    if args.map:
        for item in args.map:
            stem, src_path = item.split("=", 1)
            if only_set is None or stem in only_set:
                yield stem, src_path
        return

    if not args.input_dir:
        raise SystemExit("Provide either --input-dir or --map.")

    for entry in sorted(os.listdir(args.input_dir)):
        if not entry.lower().endswith(IMAGE_EXTS):
            continue
        stem = os.path.splitext(entry)[0]
        if only_set is not None and stem not in only_set:
            continue
        yield stem, os.path.join(args.input_dir, entry)
