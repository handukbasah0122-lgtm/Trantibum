"""Downscale prop illustrations with Nearest-Neighbor and quantize to 64 colors."""

import os
from PIL import Image

from image_cutout import build_cli_parser, iter_named_inputs, remove_background


# Matches user preference: 64x64 for large props, 32x32 for small trash pickup.
PROP_SIZES = {
    "prop_gerobak": 64,
    "prop_coretan": 64,
    "prop_mural": 64,
    "prop_spanduk": 64,
    "prop_pos_jaga": 64,
    "prop_sampah": 32,
}


def quantize_pixel_prop(rgba: Image.Image, target_size: int) -> Image.Image:
    bbox = rgba.getchannel("A").point(lambda a: 255 if a > 32 else 0).getbbox()
    if not bbox:
        return Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))

    cropped = rgba.crop(bbox)
    cw, ch = cropped.size
    pad = 1 if target_size <= 32 else 2
    max_dim = target_size - pad * 2
    scale = min(max_dim / cw, max_dim / ch)
    new_w = max(1, round(cw * scale))
    new_h = max(1, round(ch * scale))

    # Nearest-neighbor downscale keeps pixel edges sharp without alpha blur.
    resized = cropped.resize((new_w, new_h), Image.Resampling.NEAREST)

    canvas = Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))
    canvas.paste(resized, ((target_size - new_w) // 2, (target_size - new_h) // 2), resized)

    # Hard 1-bit alpha mask prevents semi-transparent fringes around pixel art.
    hard_alpha = canvas.getchannel("A").point(lambda a: 255 if a >= 128 else 0)

    # Fill transparent pixels with a foreground color so they do not steal palette slots.
    rgb = canvas.convert("RGB")
    r_pix = rgb.load()
    a_pix = hard_alpha.load()
    fg_color = next(
        (r_pix[x, y] for y in range(target_size) for x in range(target_size) if a_pix[x, y] > 0),
        (0, 0, 0),
    )
    for y in range(target_size):
        for x in range(target_size):
            if a_pix[x, y] == 0:
                r_pix[x, y] = fg_color

    quantized = rgb.quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    result = quantized.convert("RGBA")
    result.putalpha(hard_alpha)
    return result


def process_prop_file(src_path: str, dst_path: str, target_size: int) -> None:
    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    with Image.open(src_path) as img:
        cutout = remove_background(img, despill=False)
        final_img = quantize_pixel_prop(cutout, target_size)
        final_img.save(dst_path, format="PNG", optimize=True)


def main() -> None:
    parser = build_cli_parser("Process raw props into quantized pixel-art PNGs.")
    args = parser.parse_args()
    os.makedirs(args.output_dir, exist_ok=True)
    processed = 0

    for stem, src in iter_named_inputs(args):
        target_size = PROP_SIZES.get(stem, 64)
        dst = os.path.join(args.output_dir, f"{stem}.png")
        process_prop_file(src, dst, target_size)
        processed += 1
        print(f"Saved prop ({target_size}x{target_size}): {dst}")

    print(f"Done. Processed {processed} prop(s).")


if __name__ == "__main__":
    main()
