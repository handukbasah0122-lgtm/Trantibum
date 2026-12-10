"""Generate procedural pixel-art props and 256x256 cel-shaded character portraits via Pillow."""

import os
from PIL import Image, ImageDraw


LINE_DARK = (46, 28, 18, 255)
OUTLINE_PX = (20, 24, 33, 255)


def quantize_rgba_64(img: Image.Image) -> Image.Image:
    """Quantize foreground RGB to 64 colors while keeping 1-bit crisp pixel transparency."""
    w, h = img.size
    hard_alpha = img.getchannel("A").point(lambda a: 255 if a >= 128 else 0)
    rgb = img.convert("RGB")
    r_pix = rgb.load()
    a_pix = hard_alpha.load()
    fg = next(
        (r_pix[x, y] for y in range(h) for x in range(w) if a_pix[x, y] > 0),
        (0, 0, 0),
    )
    for y in range(h):
        for x in range(w):
            if a_pix[x, y] == 0:
                r_pix[x, y] = fg
    q = rgb.quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = q.convert("RGBA")
    out.putalpha(hard_alpha)
    return out


def rect(d: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int, fill, outline=None) -> None:
    d.rectangle([x0, y0, x1, y1], fill=fill, outline=outline)


def generate_props(props_dir: str) -> None:
    os.makedirs(props_dir, exist_ok=True)

    # 1. prop_gerobak (64x64): Indonesian street cilok pushcart
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rect(d, 10, 52, 54, 57, (15, 23, 42, 140))  # Shadow
    # Awning roof
    for sx in range(8, 56, 8):
        col = (220, 38, 38, 255) if ((sx - 8) // 8) % 2 == 0 else (254, 243, 199, 255)
        rect(d, sx, 8, sx + 7, 17, col)
    rect(d, 8, 8, 55, 17, None, OUTLINE_PX)
    rect(d, 10, 18, 12, 26, (120, 53, 15, 255))
    rect(d, 51, 18, 53, 26, (120, 53, 15, 255))
    # Glass display case + cilok pot
    rect(d, 11, 20, 39, 34, (186, 230, 253, 255), OUTLINE_PX)
    rect(d, 15, 26, 35, 32, (245, 158, 11, 255))
    for cx in range(17, 34, 4):
        rect(d, cx, 24, cx + 2, 26, (226, 232, 240, 255))
    rect(d, 40, 23, 52, 34, (148, 163, 184, 255), OUTLINE_PX)  # Steaming pot
    rect(d, 43, 19, 49, 22, (248, 250, 252, 255))
    # Wooden cart body + banner stripe
    rect(d, 9, 34, 54, 49, (180, 83, 9, 255), OUTLINE_PX)
    rect(d, 11, 38, 52, 44, (250, 204, 21, 255))
    rect(d, 14, 40, 49, 42, (185, 28, 28, 255))
    # Wheels & handle
    rect(d, 4, 34, 9, 37, (71, 85, 105, 255), OUTLINE_PX)
    d.ellipse([14, 47, 25, 58], fill=(30, 41, 59, 255), outline=OUTLINE_PX)
    d.ellipse([18, 51, 21, 54], fill=(203, 213, 225, 255))
    d.ellipse([40, 47, 51, 58], fill=(30, 41, 59, 255), outline=OUTLINE_PX)
    d.ellipse([44, 51, 47, 54], fill=(203, 213, 225, 255))
    quantize_rgba_64(img).save(os.path.join(props_dir, "prop_gerobak.png"), optimize=True)

    # 2. prop_coretan (64x64): vandalized wall panel
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rect(d, 4, 8, 59, 57, (241, 245, 249, 255), OUTLINE_PX)
    rect(d, 4, 48, 59, 57, (148, 163, 184, 255), OUTLINE_PX)
    d.line([(10, 20), (24, 36), (34, 18), (48, 38)], fill=(220, 38, 38, 255), width=4)
    d.line([(14, 38), (30, 22), (44, 34), (53, 21)], fill=(147, 51, 234, 255), width=3)
    for dx, dy in ((18, 39), (32, 37), (46, 40)):
        rect(d, dx, dy, dx + 2, dy + 6, (220, 38, 38, 255))
    quantize_rgba_64(img).save(os.path.join(props_dir, "prop_coretan.png"), optimize=True)

    # 3. prop_mural (64x64): clean Adiwiyata mural wall panel
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rect(d, 4, 8, 59, 57, (248, 250, 252, 255), OUTLINE_PX)
    rect(d, 7, 11, 56, 46, (56, 189, 248, 255), OUTLINE_PX)
    d.ellipse([42, 14, 52, 24], fill=(250, 204, 21, 255))  # Sun
    d.polygon([(8, 45), (24, 26), (38, 45)], fill=(22, 163, 74, 255))
    d.polygon([(26, 45), (41, 29), (55, 45)], fill=(21, 128, 61, 255))
    rect(d, 4, 48, 59, 57, (16, 185, 129, 255), OUTLINE_PX)
    quantize_rgba_64(img).save(os.path.join(props_dir, "prop_mural.png"), optimize=True)

    # 4. prop_spanduk (64x64): illegal promo banner covering road sign
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Road sign pole & diamond peeking behind
    rect(d, 30, 8, 33, 59, (100, 116, 139, 255), OUTLINE_PX)
    d.polygon([(32, 7), (45, 20), (32, 33), (19, 20)], fill=(250, 204, 21, 255), outline=OUTLINE_PX)
    # Bamboo banner poles + red-yellow banner
    rect(d, 7, 15, 10, 58, (161, 98, 7, 255), OUTLINE_PX)
    rect(d, 53, 15, 56, 58, (161, 98, 7, 255), OUTLINE_PX)
    rect(d, 9, 20, 54, 43, (220, 38, 38, 255), OUTLINE_PX)
    rect(d, 12, 24, 51, 31, (254, 240, 138, 255))
    rect(d, 15, 34, 48, 39, (255, 255, 255, 255))
    quantize_rgba_64(img).save(os.path.join(props_dir, "prop_spanduk.png"), optimize=True)

    # 5. prop_pos_jaga (64x64): blue/yellow Prabu guard post booth
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rect(d, 9, 53, 54, 58, (15, 23, 42, 140))
    rect(d, 11, 22, 52, 54, (241, 245, 249, 255), OUTLINE_PX)
    rect(d, 11, 38, 52, 54, (29, 78, 216, 255), OUTLINE_PX)
    rect(d, 16, 25, 47, 36, (56, 189, 248, 255), OUTLINE_PX)  # Window
    rect(d, 14, 36, 49, 39, (180, 83, 9, 255), OUTLINE_PX)  # Sill
    # Pitched roof + shield sign
    d.polygon([(6, 22), (32, 7), (57, 22)], fill=(30, 58, 138, 255), outline=OUTLINE_PX)
    rect(d, 27, 42, 36, 50, (250, 204, 21, 255), OUTLINE_PX)
    quantize_rgba_64(img).save(os.path.join(props_dir, "prop_pos_jaga.png"), optimize=True)

    # 6. prop_sampah (32x32): crumpled plastic bottle + wrapper
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rect(d, 6, 22, 26, 25, (15, 23, 42, 120))
    # Crushed bottle
    rect(d, 7, 14, 20, 22, (186, 230, 253, 255), OUTLINE_PX)
    rect(d, 11, 15, 16, 21, (37, 99, 235, 255))
    rect(d, 20, 16, 23, 20, (239, 68, 68, 255), OUTLINE_PX)
    # Snack wrapper
    rect(d, 15, 9, 25, 16, (250, 204, 21, 255), OUTLINE_PX)
    rect(d, 17, 11, 23, 14, (220, 38, 38, 255))
    quantize_rgba_64(img).save(os.path.join(props_dir, "prop_sampah.png"), optimize=True)


def draw_portrait(char_id: str, expr: str, out_path: str) -> None:
    """Render a 256x256 cel-shaded bust-up portrait (2x supersampled from 512x512)."""
    s = 512
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    lw = 8

    palettes = {
        "player": {
            "skin": (236, 187, 150, 255),
            "skin_shade": (208, 152, 114, 255),
            "hair": (28, 28, 34, 255),
            "shirt": (209, 204, 245, 255),
            "vest": (244, 238, 223, 255),
            "vest_shade": (219, 210, 190, 255),
        },
        "pak_komandan": {
            "skin": (218, 165, 127, 255),
            "skin_shade": (188, 132, 95, 255),
            "hair": (42, 40, 44, 255),
            "shirt": (161, 112, 38, 255),
            "vest": (133, 86, 24, 255),
            "vest_shade": (104, 65, 18, 255),
        },
        "bang_udin": {
            "skin": (214, 158, 120, 255),
            "skin_shade": (184, 128, 92, 255),
            "hair": (30, 28, 32, 255),
            "shirt": (234, 88, 12, 255),
            "vest": (248, 250, 252, 255),
            "vest_shade": (203, 213, 225, 255),
        },
        "raka": {
            "skin": (228, 178, 142, 255),
            "skin_shade": (198, 146, 112, 255),
            "hair": (34, 30, 42, 255),
            "shirt": (248, 250, 252, 255),
            "vest": (147, 51, 234, 255),
            "vest_shade": (107, 33, 168, 255),
        },
        "bu_kantin": {
            "skin": (226, 174, 138, 255),
            "skin_shade": (196, 142, 108, 255),
            "hair": (219, 39, 119, 255),
            "shirt": (253, 242, 248, 255),
            "vest": (236, 72, 153, 255),
            "vest_shade": (190, 24, 93, 255),
        },
        "mas_parkir": {
            "skin": (218, 164, 126, 255),
            "skin_shade": (186, 132, 96, 255),
            "hair": (28, 30, 36, 255),
            "shirt": (51, 65, 85, 255),
            "vest": (13, 148, 136, 255),
            "vest_shade": (15, 118, 110, 255),
        },
    }[char_id]

    # Shoulders & torso
    d.rounded_rectangle([76, 326, 436, 530], radius=76, fill=palettes["shirt"], outline=LINE_DARK, width=lw)

    # Outfit specifics
    if char_id == "player":
        # Cream zippered PRABU vest over lavender shirt
        d.polygon([(112, 326), (242, 344), (242, 520), (88, 520)], fill=palettes["vest"], outline=LINE_DARK)
        d.polygon([(400, 326), (270, 344), (270, 520), (424, 520)], fill=palettes["vest"], outline=LINE_DARK)
        d.line([(256, 356), (256, 512)], fill=(148, 163, 184, 255), width=8)
        # Right-chest pocket + vertical black pen (viewer's left)
        d.rectangle([126, 396, 210, 476], fill=palettes["vest_shade"], outline=LINE_DARK, width=5)
        d.rectangle([162, 384, 174, 456], fill=(24, 24, 27, 255), outline=LINE_DARK, width=3)
        # Left-chest PRABU shield emblem (viewer's right)
        d.polygon([(312, 376), (368, 376), (368, 426), (340, 446), (312, 426)], fill=(29, 78, 216, 255), outline=LINE_DARK)
        d.polygon([(340, 382), (348, 404), (332, 404)], fill=(250, 204, 21, 255))
        d.ellipse([326, 406, 354, 430], fill=(250, 204, 21, 255), outline=(120, 53, 15, 255), width=3)
        d.rectangle([302, 436, 378, 452], fill=(234, 179, 8, 255), outline=LINE_DARK, width=3)
    elif char_id == "pak_komandan":
        d.polygon([(186, 326), (256, 382), (326, 326)], fill=palettes["vest"], outline=LINE_DARK)
        d.rectangle([86, 336, 150, 362], fill=palettes["vest_shade"], outline=LINE_DARK, width=5)
        d.rectangle([362, 336, 426, 362], fill=palettes["vest_shade"], outline=LINE_DARK, width=5)
    elif char_id == "bang_udin":
        # Towel draped on shoulder
        d.rounded_rectangle([118, 324, 188, 496], radius=18, fill=palettes["vest"], outline=LINE_DARK, width=6)
    elif char_id == "raka":
        d.polygon([(92, 332), (206, 344), (194, 520), (76, 520)], fill=palettes["vest"], outline=LINE_DARK)
        d.polygon([(420, 332), (306, 344), (318, 520), (436, 520)], fill=palettes["vest"], outline=LINE_DARK)
    elif char_id == "bu_kantin":
        d.rounded_rectangle([146, 382, 366, 524], radius=24, fill=palettes["vest"], outline=LINE_DARK, width=6)
    elif char_id == "mas_parkir":
        d.polygon([(112, 326), (222, 348), (222, 520), (88, 520)], fill=palettes["vest"], outline=LINE_DARK)
        d.polygon([(400, 326), (290, 348), (290, 520), (424, 520)], fill=palettes["vest"], outline=LINE_DARK)
        d.line([(208, 334), (256, 424), (304, 334)], fill=(249, 115, 22, 255), width=9)
        d.ellipse([242, 414, 270, 442], fill=(203, 213, 225, 255), outline=LINE_DARK, width=4)

    # Neck
    d.rectangle([216, 270, 296, 356], fill=palettes["skin_shade"], outline=LINE_DARK, width=lw)

    # Hijab back drape for Bu Kantin
    if char_id == "bu_kantin":
        d.ellipse([110, 62, 402, 396], fill=palettes["hair"], outline=LINE_DARK, width=lw)

    # Ears
    if char_id != "bu_kantin":
        d.ellipse([128, 178, 168, 240], fill=palettes["skin_shade"], outline=LINE_DARK, width=6)
        d.ellipse([344, 178, 384, 240], fill=palettes["skin_shade"], outline=LINE_DARK, width=6)

    # Head
    d.rounded_rectangle([144, 84, 368, 312], radius=98, fill=palettes["skin"], outline=LINE_DARK, width=lw)

    # Hair / Cap
    if char_id == "pak_komandan":
        d.chord([134, 42, 378, 174], 180, 360, fill=palettes["vest"], outline=LINE_DARK, width=lw)
        d.rounded_rectangle([130, 118, 382, 152], radius=14, fill=(40, 34, 28, 255), outline=LINE_DARK, width=6)
        d.ellipse([240, 74, 272, 106], fill=(250, 204, 21, 255), outline=LINE_DARK, width=4)
    elif char_id == "mas_parkir":
        d.chord([138, 52, 374, 180], 180, 360, fill=(30, 41, 59, 255), outline=LINE_DARK, width=lw)
        d.rounded_rectangle([144, 118, 396, 148], radius=14, fill=(15, 23, 42, 255), outline=LINE_DARK, width=6)
    elif char_id == "bu_kantin":
        d.arc([142, 80, 370, 290], 170, 370, fill=palettes["vest_shade"], width=12)
    elif char_id == "raka":
        d.polygon(
            [(134, 166), (144, 84), (206, 56), (256, 74), (318, 50), (376, 98), (378, 168), (324, 126), (256, 142), (192, 120)],
            fill=palettes["hair"],
            outline=LINE_DARK,
        )
    else:
        d.chord([138, 66, 374, 192], 180, 360, fill=palettes["hair"], outline=LINE_DARK, width=lw)
        d.polygon([(144, 134), (204, 110), (264, 138), (326, 112), (368, 138), (358, 102), (154, 102)], fill=palettes["hair"])

    # Facial expressions
    eye_y = 194
    if expr == "senang":
        # Happy curved eyes
        d.arc([178, eye_y - 14, 224, eye_y + 18], 195, 345, fill=LINE_DARK, width=8)
        d.arc([288, eye_y - 14, 334, eye_y + 18], 195, 345, fill=LINE_DARK, width=8)
        d.arc([174, eye_y - 36, 228, eye_y - 14], 195, 345, fill=LINE_DARK, width=6)
        d.arc([284, eye_y - 36, 338, eye_y - 14], 195, 345, fill=LINE_DARK, width=6)
        # Rosy cheeks & wide grin
        d.ellipse([162, 214, 198, 234], fill=(244, 114, 182, 110))
        d.ellipse([314, 214, 350, 234], fill=(244, 114, 182, 110))
        d.chord([214, 238, 298, 286], 0, 180, fill=(255, 255, 255, 255), outline=LINE_DARK, width=6)
    elif expr == "kesal":
        # Angled brows + intense glare + scowl
        d.line([(172, eye_y - 26), (228, eye_y - 8)], fill=LINE_DARK, width=9)
        d.line([(340, eye_y - 26), (284, eye_y - 8)], fill=LINE_DARK, width=9)
        d.ellipse([184, eye_y - 6, 220, eye_y + 18], fill=(255, 255, 255, 255), outline=LINE_DARK, width=5)
        d.ellipse([292, eye_y - 6, 328, eye_y + 18], fill=(255, 255, 255, 255), outline=LINE_DARK, width=5)
        d.ellipse([196, eye_y, 212, eye_y + 14], fill=LINE_DARK)
        d.ellipse([300, eye_y, 316, eye_y + 14], fill=LINE_DARK)
        d.arc([220, 254, 292, 284], 195, 345, fill=LINE_DARK, width=7)
        # Anger mark
        d.line([(334, 128), (346, 140)], fill=(220, 38, 38, 255), width=6)
        d.line([(346, 128), (334, 140)], fill=(220, 38, 38, 255), width=6)
    elif expr == "kaget":
        # High brows + wide eyes + O mouth
        d.arc([172, eye_y - 46, 228, eye_y - 20], 195, 345, fill=LINE_DARK, width=7)
        d.arc([284, eye_y - 46, 340, eye_y - 20], 195, 345, fill=LINE_DARK, width=7)
        d.ellipse([178, eye_y - 16, 224, eye_y + 26], fill=(255, 255, 255, 255), outline=LINE_DARK, width=6)
        d.ellipse([288, eye_y - 16, 334, eye_y + 26], fill=(255, 255, 255, 255), outline=LINE_DARK, width=6)
        d.ellipse([195, eye_y - 1, 209, eye_y + 13], fill=LINE_DARK)
        d.ellipse([303, eye_y - 1, 317, eye_y + 13], fill=LINE_DARK)
        d.ellipse([236, 246, 276, 286], fill=(153, 27, 27, 255), outline=LINE_DARK, width=6)
    else:
        # Netral
        d.line([(176, eye_y - 24), (226, eye_y - 24)], fill=LINE_DARK, width=7)
        d.line([(286, eye_y - 24), (336, eye_y - 24)], fill=LINE_DARK, width=7)
        d.ellipse([182, eye_y - 10, 222, eye_y + 20], fill=(255, 255, 255, 255), outline=LINE_DARK, width=5)
        d.ellipse([290, eye_y - 10, 330, eye_y + 20], fill=(255, 255, 255, 255), outline=LINE_DARK, width=5)
        d.ellipse([194, eye_y - 4, 214, eye_y + 16], fill=LINE_DARK)
        d.ellipse([300, eye_y - 4, 320, eye_y + 16], fill=LINE_DARK)
        d.ellipse([198, eye_y, 205, eye_y + 7], fill=(255, 255, 255, 255))
        d.ellipse([304, eye_y, 311, eye_y + 7], fill=(255, 255, 255, 255))
        d.arc([224, 242, 288, 270], 15, 165, fill=LINE_DARK, width=6)

    # Nose
    d.line([(256, 204), (248, 232), (262, 234)], fill=LINE_DARK, width=5)

    # Mustache for Pak Komandan
    if char_id == "pak_komandan":
        d.chord([206, 232, 258, 266], 180, 360, fill=palettes["hair"], outline=LINE_DARK, width=4)
        d.chord([254, 232, 306, 266], 180, 360, fill=palettes["hair"], outline=LINE_DARK, width=4)

    final_img = img.resize((256, 256), Image.Resampling.LANCZOS)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    final_img.save(out_path, format="PNG", optimize=True)


def main() -> None:
    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    props_dir = os.path.join(root_dir, "assets", "props")
    portraits_dir = os.path.join(root_dir, "assets", "portraits")

    generate_props(props_dir)
    print("Generated 6 quantized props in assets/props/")

    chars = ("player", "pak_komandan", "bang_udin", "raka", "bu_kantin", "mas_parkir")
    exprs = ("netral", "senang", "kesal", "kaget")
    for char_id in chars:
        for expr in exprs:
            out_path = os.path.join(portraits_dir, f"{char_id}_{expr}.png")
            draw_portrait(char_id, expr, out_path)
    print(f"Generated {len(chars) * len(exprs)} portraits (256x256) in assets/portraits/")


if __name__ == "__main__":
    main()
