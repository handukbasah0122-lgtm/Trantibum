/**
 * Konfigurasi inti, konstanta layar, enum terkunci, dan helper koordinat tile.
 * Mengacu pada MASTER_PRD.md v1.2 (Bagian 0 & 2).
 */

export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
export const TILE_SIZE = 32;
export const DAY_DURATION_SECONDS = 180;
export const SAVE_KEY = 'trantibum_save_v1';

/** Enum Terkunci — dilarang menambah/mengubah nilai di luar kontrak PRD */
export const MAP_IDS = Object.freeze({
  GERBANG: 'map_gerbang',
  HALAMAN: 'map_halaman',
  GANG: 'map_gang'
});

export const INPUT_STATES = Object.freeze({
  EXPLORE: 'EXPLORE',
  DIALOGUE: 'DIALOGUE',
  MINIGAME: 'MINIGAME',
  MODAL: 'MODAL'
});

export const TIME_SLOTS = Object.freeze({
  PAGI: 'PAGI',
  SIANG: 'SIANG',
  SORE: 'SORE'
});

export const EXPRESSIONS = Object.freeze({
  NETRAL: 'netral',
  SENANG: 'senang',
  KESAL: 'kesal',
  KAGET: 'kaget'
});

export const SEVERITIES = Object.freeze({
  RINGAN: 'RINGAN',
  SEDANG: 'SEDANG',
  BERAT: 'BERAT'
});

/**
 * Mengonversi koordinat tile (tx, ty) ke koordinat piksel titik tengah tile.
 * Cocok untuk penempatan sprite dengan origin default (0.5, 0.5).
 */
export function tileToPx(tx, ty) {
  return {
    x: (tx + 0.5) * TILE_SIZE,
    y: (ty + 0.5) * TILE_SIZE
  };
}

/**
 * Mengonversi koordinat tile (tx, ty) ke koordinat piksel sudut kiri-atas tile.
 * Cocok untuk menggambar grid, dinding, atau objek dengan origin (0, 0).
 */
export function tileToTopLeftPx(tx, ty) {
  return {
    x: tx * TILE_SIZE,
    y: ty * TILE_SIZE
  };
}

/**
 * Mengonversi koordinat piksel dunia (px, py) ke koordinat tile (tx, ty).
 */
export function pxToTile(px, py) {
  return {
    tx: Math.floor(px / TILE_SIZE),
    ty: Math.floor(py / TILE_SIZE)
  };
}
