"""Generate procedural 32x32 pixel-art tileset, Tiled JSON maps, and 4-direction spritesheets."""

import json
import os
from PIL import Image, ImageDraw


TILE_SIZE = 32
MAP_WIDTH = 24
MAP_HEIGHT = 15

# 1-based Tiled GIDs matching city_32.png (8 columns x 2 rows).
GID_ASPAL = 1
GID_MARKA = 2
GID_TROTOAR = 3
GID_RUMPUT = 4
GID_LAPANGAN = 5
GID_LAPANGAN_GARIS = 6
GID_TROTOAR_KERB = 7
GID_PORTAL = 8
GID_DINDING_SEKOLAH = 9
GID_DINDING_JENDELA = 10
GID_PILAR_GERBANG = 11
GID_TEMBOK_GANG = 12
GID_TEMBOK_GANG_ATAS = 13
GID_POHON_JATI = 14
GID_ATAP_KANTIN = 15
GID_PAGAR_SEKOLAH = 16


def new_tile(bg: tuple[int, int, int, int] = (0, 0, 0, 0)) -> Image.Image:
    return Image.new("RGBA", (TILE_SIZE, TILE_SIZE), bg)


def rect(draw: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int, color: tuple[int, int, int, int]) -> None:
    draw.rectangle([x0, y0, x1, y1], fill=color)


def build_tileset(out_path: str) -> None:
    """Create a 256x64 (8x2) crisp pixel-art tileset at 32x32 per tile."""
    sheet = Image.new("RGBA", (TILE_SIZE * 8, TILE_SIZE * 2), (0, 0, 0, 0))

    def place(gid: int, tile: Image.Image) -> None:
        idx = gid - 1
        col = idx % 8
        row = idx // 8
        sheet.paste(tile, (col * TILE_SIZE, row * TILE_SIZE))

    # GID 1: Aspal jalan
    t = new_tile((51, 65, 85, 255))
    d = ImageDraw.Draw(t)
    for px, py, c in (
        (3, 4, (41, 53, 72, 255)),
        (14, 9, (64, 79, 102, 255)),
        (23, 5, (41, 53, 72, 255)),
        (8, 20, (64, 79, 102, 255)),
        (19, 17, (41, 53, 72, 255)),
        (27, 25, (64, 79, 102, 255)),
        (5, 28, (41, 53, 72, 255)),
        (15, 26, (64, 79, 102, 255)),
    ):
        rect(d, px, py, px + 1, py + 1, c)
    place(GID_ASPAL, t)

    # GID 2: Marka putih di atas aspal
    t2 = t.copy()
    d = ImageDraw.Draw(t2)
    rect(d, 4, 13, 27, 18, (241, 245, 249, 255))
    rect(d, 4, 18, 27, 19, (203, 213, 225, 255))
    place(GID_MARKA, t2)

    # GID 3: Trotoar paving blok
    t = new_tile((214, 211, 209, 255))
    d = ImageDraw.Draw(t)
    for row_y in range(0, TILE_SIZE, 8):
        rect(d, 0, row_y, 31, row_y, (168, 162, 158, 255))
        offset = 8 if (row_y // 8) % 2 else 0
        for col_x in range(offset, TILE_SIZE, 16):
            rect(d, col_x, row_y, col_x, min(31, row_y + 7), (168, 162, 158, 255))
            rect(d, (col_x + 2) % 32, row_y + 2, (col_x + 5) % 32, row_y + 3, (231, 229, 228, 255))
    place(GID_TROTOAR, t)

    # GID 4: Rumput Hutan Jati
    t = new_tile((22, 163, 74, 255))
    d = ImageDraw.Draw(t)
    for bx, by in ((3, 6), (16, 4), (25, 11), (7, 19), (20, 22), (12, 28)):
        rect(d, bx, by, bx + 1, by + 2, (21, 128, 61, 255))
        rect(d, bx + 2, by + 1, bx + 3, by + 2, (74, 222, 128, 255))
    place(GID_RUMPUT, t)

    # GID 5: Lantai lapangan sekolah
    t = new_tile((226, 213, 193, 255))
    d = ImageDraw.Draw(t)
    rect(d, 0, 0, 31, 0, (192, 176, 152, 255))
    rect(d, 0, 16, 31, 16, (192, 176, 152, 255))
    rect(d, 0, 0, 0, 31, (192, 176, 152, 255))
    rect(d, 16, 0, 16, 31, (192, 176, 152, 255))
    rect(d, 4, 4, 6, 5, (238, 228, 211, 255))
    rect(d, 20, 20, 22, 21, (238, 228, 211, 255))
    place(GID_LAPANGAN, t)

    # GID 6: Garis lapangan upacara
    t6 = t.copy()
    d = ImageDraw.Draw(t6)
    rect(d, 0, 14, 31, 17, (248, 250, 252, 255))
    rect(d, 0, 13, 31, 13, (202, 138, 4, 255))
    place(GID_LAPANGAN_GARIS, t6)

    # GID 7: Trotoar dengan kerb merah-putih khas jalanan kota
    t7 = new_tile((214, 211, 209, 255))
    d = ImageDraw.Draw(t7)
    rect(d, 0, 0, 31, 25, (214, 211, 209, 255))
    for row_y in (0, 8, 16):
        rect(d, 0, row_y, 31, row_y, (168, 162, 158, 255))
    rect(d, 0, 26, 15, 31, (220, 38, 38, 255))
    rect(d, 16, 26, 31, 31, (248, 250, 252, 255))
    rect(d, 0, 25, 31, 25, (120, 113, 108, 255))
    place(GID_TROTOAR_KERB, t7)

    # GID 8: Pintu portal antar-area (transparan dengan penanda panah/karpet)
    t = new_tile((0, 0, 0, 0))
    d = ImageDraw.Draw(t)
    rect(d, 4, 4, 27, 27, (14, 165, 233, 165))
    rect(d, 6, 6, 25, 25, (56, 189, 248, 185))
    rect(d, 13, 9, 18, 22, (254, 240, 138, 255))
    rect(d, 10, 12, 21, 15, (254, 240, 138, 255))
    place(GID_PORTAL, t)

    # GID 9: Dinding sekolah SMAN 110 (krem + aksen biru sekolah)
    t = new_tile((241, 245, 249, 255))
    d = ImageDraw.Draw(t)
    rect(d, 0, 0, 31, 3, (30, 58, 138, 255))
    rect(d, 0, 4, 31, 22, (248, 250, 252, 255))
    rect(d, 0, 18, 31, 20, (37, 99, 235, 255))
    rect(d, 0, 23, 31, 31, (100, 116, 139, 255))
    rect(d, 0, 23, 31, 23, (51, 65, 85, 255))
    rect(d, 0, 31, 31, 31, (30, 41, 59, 255))
    place(GID_DINDING_SEKOLAH, t)

    # GID 10: Dinding sekolah berjendela
    t10 = t.copy()
    d = ImageDraw.Draw(t10)
    rect(d, 6, 6, 25, 16, (120, 53, 15, 255))
    rect(d, 8, 8, 23, 14, (56, 189, 248, 255))
    rect(d, 15, 8, 16, 14, (120, 53, 15, 255))
    rect(d, 9, 9, 11, 11, (224, 242, 254, 255))
    place(GID_DINDING_JENDELA, t10)

    # GID 11: Pilar gerbang SMAN 110
    t = new_tile((226, 232, 240, 255))
    d = ImageDraw.Draw(t)
    rect(d, 2, 0, 29, 4, (153, 27, 27, 255))
    rect(d, 4, 5, 27, 27, (248, 250, 252, 255))
    rect(d, 4, 5, 5, 27, (148, 163, 184, 255))
    rect(d, 26, 5, 27, 27, (148, 163, 184, 255))
    rect(d, 10, 11, 21, 17, (30, 64, 175, 255))
    rect(d, 12, 13, 19, 15, (250, 204, 21, 255))
    rect(d, 2, 28, 29, 31, (71, 85, 105, 255))
    place(GID_PILAR_GERBANG, t)

    # GID 12: Tembok gang (plester krem + bata merah ekspos)
    t = new_tile((231, 208, 179, 255))
    d = ImageDraw.Draw(t)
    rect(d, 0, 0, 31, 2, (120, 113, 108, 255))
    rect(d, 4, 8, 13, 12, (180, 83, 9, 255))
    rect(d, 4, 13, 11, 16, (154, 52, 18, 255))
    rect(d, 19, 16, 28, 20, (180, 83, 9, 255))
    rect(d, 0, 26, 31, 31, (77, 124, 15, 255))
    rect(d, 0, 31, 31, 31, (41, 37, 36, 255))
    place(GID_TEMBOK_GANG, t)

    # GID 13: Tembok gang dengan atap genteng
    t13 = t.copy()
    d = ImageDraw.Draw(t13)
    rect(d, 0, 0, 31, 9, (180, 83, 9, 255))
    for gx in range(0, 32, 4):
        rect(d, gx, 0, gx, 9, (124, 45, 18, 255))
    rect(d, 0, 9, 31, 10, (67, 20, 7, 255))
    place(GID_TEMBOK_GANG_ATAS, t13)

    # GID 14: Pohon/Semak Hutan Jati
    t = new_tile((22, 101, 52, 255))
    d = ImageDraw.Draw(t)
    rect(d, 3, 2, 28, 23, (21, 128, 61, 255))
    rect(d, 6, 4, 24, 16, (34, 197, 94, 255))
    rect(d, 12, 23, 19, 31, (120, 53, 15, 255))
    rect(d, 14, 23, 16, 31, (146, 64, 14, 255))
    place(GID_POHON_JATI, t)

    # GID 15: Atap Kantin (tenda belang merah-krem)
    t = new_tile((248, 250, 252, 255))
    d = ImageDraw.Draw(t)
    for sx in range(0, 32, 8):
        rect(d, sx, 0, sx + 3, 25, (219, 39, 119, 255))
        rect(d, sx + 4, 0, sx + 7, 25, (254, 243, 199, 255))
    rect(d, 0, 26, 31, 31, (131, 24, 67, 255))
    place(GID_ATAP_KANTIN, t)

    # GID 16: Pagar besi sekolah di atas tembok rendah
    t = new_tile((214, 211, 209, 255))
    d = ImageDraw.Draw(t)
    rect(d, 0, 20, 31, 31, (226, 232, 240, 255))
    rect(d, 0, 20, 31, 21, (100, 116, 139, 255))
    rect(d, 0, 6, 31, 7, (30, 41, 59, 255))
    rect(d, 0, 16, 31, 17, (30, 41, 59, 255))
    for bx in range(2, 32, 5):
        rect(d, bx, 2, bx + 1, 19, (15, 23, 42, 255))
    place(GID_PAGAR_SEKOLAH, t)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    sheet.save(out_path, format="PNG", optimize=True)


def make_grid(fill_gid: int) -> list[list[int]]:
    return [[fill_gid for _ in range(MAP_WIDTH)] for _ in range(MAP_HEIGHT)]


def fill_rect(grid: list[list[int]], tx: int, ty: int, w: int, h: int, gid: int) -> None:
    for y in range(max(0, ty), min(MAP_HEIGHT, ty + h)):
        for x in range(max(0, tx), min(MAP_WIDTH, tx + w)):
            grid[y][x] = gid


def flatten(grid: list[list[int]]) -> list[int]:
    return [gid for row in grid for gid in row]


def build_tiled_map_json(
    ground: list[list[int]],
    decor: list[list[int]],
    walls: list[list[int]],
) -> dict:
    return {
        "compressionlevel": -1,
        "height": MAP_HEIGHT,
        "infinite": False,
        "layers": [
            {
                "data": flatten(ground),
                "height": MAP_HEIGHT,
                "id": 1,
                "name": "ground",
                "opacity": 1,
                "type": "tilelayer",
                "visible": True,
                "width": MAP_WIDTH,
                "x": 0,
                "y": 0,
            },
            {
                "data": flatten(decor),
                "height": MAP_HEIGHT,
                "id": 2,
                "name": "decor",
                "opacity": 1,
                "type": "tilelayer",
                "visible": True,
                "width": MAP_WIDTH,
                "x": 0,
                "y": 0,
            },
            {
                "data": flatten(walls),
                "height": MAP_HEIGHT,
                "id": 3,
                "name": "walls",
                "opacity": 1,
                "properties": [{"name": "collides", "type": "bool", "value": True}],
                "type": "tilelayer",
                "visible": True,
                "width": MAP_WIDTH,
                "x": 0,
                "y": 0,
            },
        ],
        "nextlayerid": 4,
        "nextobjectid": 1,
        "orientation": "orthogonal",
        "renderorder": "right-down",
        "tiledversion": "1.10.2",
        "tileheight": TILE_SIZE,
        "tilesets": [
            {
                "columns": 8,
                "firstgid": 1,
                "image": "../tilesets/city_32.png",
                "imageheight": 64,
                "imagewidth": 256,
                "margin": 0,
                "name": "city_32",
                "spacing": 0,
                "tilecount": 16,
                "tileheight": TILE_SIZE,
                "tilewidth": TILE_SIZE,
            }
        ],
        "tilewidth": TILE_SIZE,
        "type": "map",
        "version": "1.10",
        "width": MAP_WIDTH,
    }


def generate_maps(maps_dir: str, data_maps_dir: str) -> None:
    os.makedirs(maps_dir, exist_ok=True)

    # Read metadata from data/maps/ so walls and portals stay synchronized.
    meta = {}
    for map_id in ("map_gerbang", "map_halaman", "map_gang"):
        with open(os.path.join(data_maps_dir, f"{map_id}.json"), "r", encoding="utf-8") as fh:
            meta[map_id] = json.load(fh)

    # 1. map_gerbang: sidewalk, Jl. Bendungan Melayu road, grass strip
    g = make_grid(GID_ASPAL)
    fill_rect(g, 0, 0, MAP_WIDTH, 6, GID_TROTOAR)
    fill_rect(g, 0, 5, MAP_WIDTH, 1, GID_TROTOAR_KERB)
    fill_rect(g, 0, 12, MAP_WIDTH, 3, GID_RUMPUT)
    for mx in range(1, MAP_WIDTH, 2):
        g[8][mx] = GID_MARKA
    g[1][11] = GID_LAPANGAN
    g[1][12] = GID_LAPANGAN
    d = make_grid(0)
    for p in meta["map_gerbang"]["portals"]:
        d[p["ty"]][p["tx"]] = GID_PORTAL
    w = make_grid(0)
    for wall in meta["map_gerbang"]["walls"]:
        gid = GID_PAGAR_SEKOLAH if wall["ty"] == 0 and wall["w"] >= 10 else GID_TEMBOK_GANG
        if wall["tx"] in (9, 14) and wall["ty"] == 2:
            gid = GID_PILAR_GERBANG
        fill_rect(w, wall["tx"], wall["ty"], wall.get("w", 1), wall.get("h", 1), gid)
    with open(os.path.join(maps_dir, "map_gerbang.json"), "w", encoding="utf-8") as fh:
        json.dump(build_tiled_map_json(g, d, w), fh, indent=2)

    # 2. map_halaman: courtyard (left) + Hutan Jati (right)
    g = make_grid(GID_LAPANGAN)
    fill_rect(g, 14, 0, 10, MAP_HEIGHT, GID_RUMPUT)
    fill_rect(g, 14, 7, 10, 1, GID_TROTOAR)
    fill_rect(g, 5, 5, 4, 7, GID_LAPANGAN_GARIS)
    d = make_grid(0)
    for p in meta["map_halaman"]["portals"]:
        d[p["ty"]][p["tx"]] = GID_PORTAL
    w = make_grid(0)
    for wall in meta["map_halaman"]["walls"]:
        gid = GID_DINDING_JENDELA if wall["ty"] == 2 and wall["tx"] == 3 else GID_DINDING_SEKOLAH
        if wall["tx"] >= 14 and wall["ty"] <= 3:
            gid = GID_POHON_JATI
        elif wall["ty"] == 14:
            gid = GID_PAGAR_SEKOLAH
        fill_rect(w, wall["tx"], wall["ty"], wall.get("w", 1), wall.get("h", 1), gid)
    with open(os.path.join(maps_dir, "map_halaman.json"), "w", encoding="utf-8") as fh:
        json.dump(build_tiled_map_json(g, d, w), fh, indent=2)

    # 3. map_gang: canteen walkway + market alley street
    g = make_grid(GID_TROTOAR)
    fill_rect(g, 0, 8, MAP_WIDTH, 7, GID_ASPAL)
    fill_rect(g, 0, 7, MAP_WIDTH, 1, GID_TROTOAR_KERB)
    for mx in range(2, MAP_WIDTH, 2):
        g[10][mx] = GID_MARKA
    d = make_grid(0)
    for p in meta["map_gang"]["portals"]:
        d[p["ty"]][p["tx"]] = GID_PORTAL
    w = make_grid(0)
    for wall in meta["map_gang"]["walls"]:
        if wall["tx"] == 7 and wall["ty"] == 2:
            gid = GID_ATAP_KANTIN
        elif wall["ty"] == 0:
            gid = GID_TEMBOK_GANG_ATAS
        else:
            gid = GID_TEMBOK_GANG
        fill_rect(w, wall["tx"], wall["ty"], wall.get("w", 1), wall.get("h", 1), gid)
    with open(os.path.join(maps_dir, "map_gang.json"), "w", encoding="utf-8") as fh:
        json.dump(build_tiled_map_json(g, d, w), fh, indent=2)


def draw_character_frame(
    direction: str,
    frame_idx: int,
    spec: dict,
) -> Image.Image:
    """Draw one 32x32 pixel-art character frame for direction (down/left/right/up)."""
    img = new_tile((0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    outline = (24, 24, 27, 255)
    skin = spec["skin"]
    hair = spec["hair"]
    shirt = spec["shirt"]
    shirt_shade = spec["shirt_shade"]
    pants = spec["pants"]
    shoes = (30, 41, 59, 255)

    # Walk cycle: frame 1 lifts left leg, frame 3 lifts right leg; 1px vertical bob on step frames.
    bob = -1 if frame_idx in (1, 3) else 0
    step = 1 if frame_idx == 1 else (-1 if frame_idx == 3 else 0)

    # Ground shadow
    rect(d, 10, 28, 21, 30, (15, 23, 42, 90))

    # Legs and shoes
    if direction in ("down", "up"):
        left_leg_y = 22 + (step if step < 0 else 0)
        right_leg_y = 22 + (-step if step > 0 else 0)
        rect(d, 11, left_leg_y, 14, 27, outline)
        rect(d, 12, left_leg_y, 13, 25, pants)
        rect(d, 12, 26, 13, 27, shoes)
        rect(d, 17, right_leg_y, 20, 27, outline)
        rect(d, 18, right_leg_y, 19, 25, pants)
        rect(d, 18, 26, 19, 27, shoes)
    else:
        lx = 13 - step * 2
        rx = 16 + step * 2
        rect(d, min(lx, rx), 22, max(lx, rx) + 2, 27, outline)
        rect(d, lx + 1, 22, lx + 2, 25, pants)
        rect(d, lx + 1, 26, lx + 2, 27, shoes)
        rect(d, rx + 1, 22, rx + 2, 25, pants)
        rect(d, rx + 1, 26, rx + 2, 27, shoes)

    # Torso
    ty = 14 + bob
    rect(d, 10, ty, 21, ty + 8, outline)
    rect(d, 11, ty + 1, 20, ty + 7, shirt)
    rect(d, 11, ty + 6, 20, ty + 7, shirt_shade)

    # Character-specific outfit overlays
    overlay = spec.get("overlay")
    if overlay == "prabu_vest":
        # Cream Prabu vest over shirt plus blue/gold chest badge on wearer's left.
        vest = (245, 240, 225, 255)
        rect(d, 11, ty + 1, 14, ty + 7, vest)
        rect(d, 17, ty + 1, 20, ty + 7, vest)
        if direction == "down":
            rect(d, 15, ty + 1, 16, ty + 7, (226, 232, 240, 255))
            rect(d, 18, ty + 2, 19, ty + 4, (37, 99, 235, 255))
            rect(d, 18, ty + 3, 19, ty + 3, (250, 204, 21, 255))
        elif direction == "up":
            rect(d, 11, ty + 1, 20, ty + 7, vest)
    elif overlay == "satpol_belt":
        rect(d, 11, ty + 5, 20, ty + 6, (55, 65, 81, 255))
        if direction == "down":
            rect(d, 15, ty + 5, 16, ty + 6, (250, 204, 21, 255))
    elif overlay == "pkl_towel":
        rect(d, 11, ty + 1, 13, ty + 5, (248, 250, 252, 255))
    elif overlay == "apron":
        if direction != "up":
            rect(d, 12, ty + 2, 19, ty + 7, (219, 39, 119, 255))
    elif overlay == "hoodie_open":
        if direction == "down":
            rect(d, 14, ty + 1, 17, ty + 7, (248, 250, 252, 255))

    # Arms with walk swing
    arm_l_y = ty + 1 - step
    arm_r_y = ty + 1 + step
    if direction in ("down", "up"):
        rect(d, 8, arm_l_y, 10, arm_l_y + 6, outline)
        rect(d, 9, arm_l_y + 1, 9, arm_l_y + 4, shirt)
        rect(d, 9, arm_l_y + 5, 9, arm_l_y + 5, skin)
        rect(d, 21, arm_r_y, 23, arm_r_y + 6, outline)
        rect(d, 22, arm_r_y + 1, 22, arm_r_y + 4, shirt)
        rect(d, 22, arm_r_y + 5, 22, arm_r_y + 5, skin)
    else:
        ax = 14 + step * 2
        rect(d, ax, ty + 2, ax + 3, ty + 7, outline)
        rect(d, ax + 1, ty + 3, ax + 2, ty + 5, shirt)
        rect(d, ax + 1, ty + 6, ax + 2, ty + 6, skin)

    # Head
    hy = 4 + bob
    rect(d, 10, hy, 21, hy + 10, outline)
    rect(d, 11, hy + 1, 20, hy + 9, skin)

    # Hair / Hijab / Cap
    hat = spec.get("hat")
    if hat == "hijab":
        rect(d, 10, hy, 21, hy + 4, hair)
        rect(d, 10, hy, 12, hy + 10, hair)
        rect(d, 19, hy, 21, hy + 10, hair)
        if direction == "up":
            rect(d, 11, hy + 1, 20, hy + 10, hair)
    else:
        rect(d, 11, hy + 1, 20, hy + 3, hair)
        if direction == "up":
            rect(d, 11, hy + 1, 20, hy + 8, hair)
        elif direction == "left":
            rect(d, 16, hy + 1, 20, hy + 6, hair)
        elif direction == "right":
            rect(d, 11, hy + 1, 15, hy + 6, hair)
        if hat == "cap":
            cap_col = spec.get("cap_color", (30, 41, 59, 255))
            rect(d, 10, hy, 21, hy + 3, cap_col)
            if direction == "left":
                rect(d, 8, hy + 2, 12, hy + 3, cap_col)
            elif direction == "right":
                rect(d, 19, hy + 2, 23, hy + 3, cap_col)
            elif direction == "down":
                rect(d, 11, hy + 2, 20, hy + 3, cap_col)

    # Eyes and mustache (only when facing front or side)
    if direction == "down":
        rect(d, 13, hy + 5, 13, hy + 6, outline)
        rect(d, 18, hy + 5, 18, hy + 6, outline)
        if spec.get("mustache"):
            rect(d, 13, hy + 8, 18, hy + 8, hair)
    elif direction == "left":
        rect(d, 12, hy + 5, 13, hy + 6, outline)
        if spec.get("mustache"):
            rect(d, 11, hy + 8, 14, hy + 8, hair)
    elif direction == "right":
        rect(d, 18, hy + 5, 19, hy + 6, outline)
        if spec.get("mustache"):
            rect(d, 17, hy + 8, 20, hy + 8, hair)

    return img


def build_spritesheet(out_path: str, spec: dict) -> None:
    """Create a 128x128 4x4 spritesheet with rows ordered down, left, right, up."""
    sheet = Image.new("RGBA", (TILE_SIZE * 4, TILE_SIZE * 4), (0, 0, 0, 0))
    directions = ("down", "left", "right", "up")
    for row_idx, direction in enumerate(directions):
        for frame_idx in range(4):
            frame = draw_character_frame(direction, frame_idx, spec)
            sheet.paste(frame, (frame_idx * TILE_SIZE, row_idx * TILE_SIZE))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    sheet.save(out_path, format="PNG", optimize=True)


def generate_all_sprites(sprites_dir: str) -> None:
    specs = {
        "spr_player.png": {
            "skin": (235, 186, 150, 255),
            "hair": (24, 24, 27, 255),
            "shirt": (248, 250, 252, 255),
            "shirt_shade": (203, 213, 225, 255),
            "pants": (100, 116, 139, 255),
            "overlay": "prabu_vest",
        },
        "spr_satpol.png": {
            "skin": (218, 165, 127, 255),
            "hair": (39, 39, 42, 255),
            "shirt": (161, 98, 7, 255),
            "shirt_shade": (133, 77, 14, 255),
            "pants": (113, 63, 18, 255),
            "overlay": "satpol_belt",
            "hat": "cap",
            "cap_color": (113, 63, 18, 255),
            "mustache": True,
        },
        "spr_pkl.png": {
            "skin": (214, 158, 120, 255),
            "hair": (24, 24, 27, 255),
            "shirt": (234, 88, 12, 255),
            "shirt_shade": (194, 65, 12, 255),
            "pants": (51, 65, 85, 255),
            "overlay": "pkl_towel",
        },
        "spr_siswa_01.png": {
            "skin": (228, 178, 142, 255),
            "hair": (24, 24, 27, 255),
            "shirt": (147, 51, 234, 255),
            "shirt_shade": (107, 33, 168, 255),
            "pants": (100, 116, 139, 255),
            "overlay": "hoodie_open",
        },
        "spr_ibu_kantin.png": {
            "skin": (226, 174, 138, 255),
            "hair": (219, 39, 119, 255),
            "shirt": (253, 242, 248, 255),
            "shirt_shade": (244, 114, 182, 255),
            "pants": (131, 24, 67, 255),
            "overlay": "apron",
            "hat": "hijab",
        },
        "spr_warga.png": {
            "skin": (218, 164, 126, 255),
            "hair": (24, 24, 27, 255),
            "shirt": (13, 148, 136, 255),
            "shirt_shade": (15, 118, 110, 255),
            "pants": (51, 65, 85, 255),
            "hat": "cap",
            "cap_color": (30, 41, 59, 255),
        },
    }

    for filename, spec in specs.items():
        out_path = os.path.join(sprites_dir, filename)
        build_spritesheet(out_path, spec)
        print(f"Generated sprite: {filename} (128x128)")

    # Mirror npcs.json and assetManifest.js keys (spr_kantin, spr_parkir) to avoid 404 in Plan 5.1.
    build_spritesheet(os.path.join(sprites_dir, "spr_kantin.png"), specs["spr_ibu_kantin.png"])
    build_spritesheet(os.path.join(sprites_dir, "spr_parkir.png"), specs["spr_warga.png"])
    print("Generated manifest aliases: spr_kantin.png, spr_parkir.png (128x128)")


def verify_outputs(assets_dir: str, data_maps_dir: str) -> None:
    with Image.open(os.path.join(assets_dir, "tilesets", "city_32.png")) as ts:
        assert ts.size == (256, 64), f"Unexpected tileset size: {ts.size}"

    for map_id in ("map_gerbang", "map_halaman", "map_gang"):
        with open(os.path.join(data_maps_dir, f"{map_id}.json"), "r", encoding="utf-8") as fh:
            meta = json.load(fh)
        with open(os.path.join(assets_dir, "maps", f"{map_id}.json"), "r", encoding="utf-8") as fh:
            tiled = json.load(fh)
        assert tiled["width"] == meta["width"] and tiled["height"] == meta["height"], f"Grid mismatch on {map_id}"
        assert len(tiled["layers"]) == 3
        for layer in tiled["layers"]:
            assert len(layer["data"]) == meta["width"] * meta["height"], f"Bad layer data length in {map_id}"

    for name in (
        "spr_player.png",
        "spr_satpol.png",
        "spr_pkl.png",
        "spr_siswa_01.png",
        "spr_ibu_kantin.png",
        "spr_warga.png",
        "spr_kantin.png",
        "spr_parkir.png",
    ):
        with Image.open(os.path.join(assets_dir, "sprites", name)) as sp:
            assert sp.size == (128, 128) and sp.mode == "RGBA", f"Invalid sprite {name}: {sp.size} {sp.mode}"
    print("Verification passed: tileset, 3 Tiled JSON maps, and 8 spritesheets OK.")


def main() -> None:
    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    assets_dir = os.path.join(root_dir, "assets")
    data_maps_dir = os.path.join(root_dir, "data", "maps")

    tileset_path = os.path.join(assets_dir, "tilesets", "city_32.png")
    build_tileset(tileset_path)
    print("Generated tileset: assets/tilesets/city_32.png (256x64)")

    maps_dir = os.path.join(assets_dir, "maps")
    generate_maps(maps_dir, data_maps_dir)
    print("Generated Tiled JSON maps: map_gerbang.json, map_halaman.json, map_gang.json")

    sprites_dir = os.path.join(assets_dir, "sprites")
    generate_all_sprites(sprites_dir)
    verify_outputs(assets_dir, data_maps_dir)


if __name__ == "__main__":
    main()
