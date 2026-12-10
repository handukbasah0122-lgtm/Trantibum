"""Cut out backgrounds and fit character portraits cleanly to 256x256 transparent PNGs."""

import os
from PIL import Image

from image_cutout import build_cli_parser, iter_named_inputs, remove_background


TARGET_SIZE = 256


def fit_bust_portrait(rgba: Image.Image, size: int = TARGET_SIZE) -> Image.Image:
    bbox = rgba.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox()
    if not bbox:
        return Image.new("RGBA", (size, size), (0, 0, 0, 0))

    cropped = rgba.crop(bbox)
    cw, ch = cropped.size
    margin_x = 12
    margin_top = 10
    scale = min((size - margin_x * 2) / cw, (size - margin_top) / ch)
    new_w = max(1, round(cw * scale))
    new_h = max(1, round(ch * scale))

    resized = cropped.resize((new_w, new_h), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(resized, ((size - new_w) // 2, size - new_h), resized)
    return canvas


def process_portrait_file(src_path: str, dst_path: str, size: int = TARGET_SIZE) -> None:
    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    with Image.open(src_path) as img:
        cutout = remove_background(img, despill=True)
        final_img = fit_bust_portrait(cutout, size=size)
        final_img.save(dst_path, format="PNG", optimize=True)


def main() -> None:
    parser = build_cli_parser("Process raw portraits into 256x256 transparent PNGs.")
    args = parser.parse_args()
    os.makedirs(args.output_dir, exist_ok=True)
    processed = 0

    for stem, src in iter_named_inputs(args):
        dst = os.path.join(args.output_dir, f"{stem}.png")
        process_portrait_file(src, dst)
        processed += 1
        print(f"Saved portrait: {dst}")

    print(f"Done. Processed {processed} portrait(s).")


if __name__ == "__main__":
    main()
