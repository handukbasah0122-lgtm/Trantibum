import { TILE_SIZE } from '../config.js';
import { ASSET_MANIFEST, USE_REAL_ASSETS } from '../assetManifest.js';

const WALK_DIRECTIONS = [
  { name: 'down', start: 0, end: 3 },
  { name: 'left', start: 4, end: 7 },
  { name: 'right', start: 8, end: 11 },
  { name: 'up', start: 12, end: 15 }
];

/**
 * BootScene:
 * Memuat tileset, peta Tiled JSON, dan spritesheet 4 arah saat USE_REAL_ASSETS = true,
 * sambil mempertahankan tekstur fallback prosedural untuk aset yang belum tersedia (mis. props di Plan 5.2).
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    if (!USE_REAL_ASSETS) {
      return;
    }

    this.load.image('city_32', ASSET_MANIFEST.tilesets.city_32);

    for (const [mapKey, mapPath] of Object.entries(ASSET_MANIFEST.maps)) {
      this.load.tilemapTiledJSON(mapKey, mapPath);
    }

    for (const [sprKey, cfg] of Object.entries(ASSET_MANIFEST.sprites)) {
      this.load.spritesheet(sprKey, cfg.path, {
        frameWidth: cfg.frameWidth,
        frameHeight: cfg.frameHeight
      });
    }

    for (const [propKey, propPath] of Object.entries(ASSET_MANIFEST.props)) {
      this.load.image(propKey, propPath);
    }
  }

  create() {
    this.generateFallbackTextures();

    if (USE_REAL_ASSETS) {
      this.createCharacterAnimations();
    }

    this.scene.start('MenuScene');
  }

  createCharacterAnimations() {
    for (const sprKey of Object.keys(ASSET_MANIFEST.sprites)) {
      if (!this.textures.exists(sprKey)) {
        continue;
      }

      const texture = this.textures.get(sprKey);
      if (texture.frameTotal < 16) {
        continue;
      }

      for (const dir of WALK_DIRECTIONS) {
        const walkKey = `${sprKey}_walk_${dir.name}`;
        if (!this.anims.exists(walkKey)) {
          this.anims.create({
            key: walkKey,
            frames: this.anims.generateFrameNumbers(sprKey, { start: dir.start, end: dir.end }),
            frameRate: 8,
            repeat: -1
          });
        }

        const idleKey = `${sprKey}_idle_${dir.name}`;
        if (!this.anims.exists(idleKey)) {
          this.anims.create({
            key: idleKey,
            frames: [{ key: sprKey, frame: dir.start }],
            frameRate: 1,
            repeat: 0
          });
        }
      }
    }
  }

  /**
   * Menghasilkan tekstur prosedural 32x32 untuk mode Greybox maupun fallback aman
   * bagi key tekstur (seperti props sebelum Plan 5.2) yang belum dimuat dari /assets/.
   */
  generateFallbackTextures() {
    const gfx = this.make.graphics({ x: 0, y: 0, add: false });

    const tiles = [
      ['tile_asphalt', 0x334155, 0x475569],
      ['tile_sidewalk', 0xd6d3d1, 0xa8a29e],
      ['tile_grass', 0x15803d, 0x166534],
      ['tile_wall', 0x7f1d1d, 0x450a0a],
      ['tile_portal', 0x0284c7, 0x38bdf8]
    ];
    for (const [key, fill, border] of tiles) {
      if (!this.textures.exists(key)) {
        this.createTileTexture(gfx, key, fill, border);
      }
    }

    const characters = [
      ['spr_player', 0x2563eb, 0x93c5fd],
      ['spr_satpol', 0x854d0e, 0xfde047],
      ['spr_pkl', 0xea580c, 0xfdba74],
      ['spr_siswa_01', 0x9333ea, 0xd8b4fe],
      ['spr_kantin', 0xdb2777, 0xf9a8d4],
      ['spr_parkir', 0x0d9488, 0x5eead4]
    ];
    for (const [key, body, accent] of characters) {
      if (!this.textures.exists(key)) {
        this.createCharacterTexture(gfx, key, body, accent);
      }
    }

    const props = [
      ['prop_gerobak', 0xb45309, 0xfef08a],
      ['prop_coretan', 0xef4444, 0xfca5a5],
      ['prop_mural', 0x10b981, 0xa7f3d0],
      ['prop_spanduk', 0xdc2626, 0xffffff],
      ['prop_pos_jaga', 0x1d4ed8, 0xfacc15],
      ['prop_sampah', 0x64748b, 0xcbd5e1]
    ];
    for (const [key, fill, stripe] of props) {
      if (!this.textures.exists(key)) {
        this.createPropTexture(gfx, key, fill, stripe);
      }
    }

    if (!this.textures.exists('icon_alert')) {
      gfx.clear();
      gfx.fillStyle(0xfacc15, 1);
      gfx.fillRoundedRect(6, 2, 20, 22, 6);
      gfx.lineStyle(2, 0x0f172a, 1);
      gfx.strokeRoundedRect(6, 2, 20, 22, 6);
      gfx.fillStyle(0x0f172a, 1);
      gfx.fillRect(14, 6, 4, 9);
      gfx.fillRect(14, 17, 4, 4);
      gfx.generateTexture('icon_alert', TILE_SIZE, TILE_SIZE);
    }

    gfx.destroy();
  }

  createTileTexture(gfx, key, fillColor, borderColor) {
    gfx.clear();
    gfx.fillStyle(fillColor, 1);
    gfx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    gfx.lineStyle(1, borderColor, 0.55);
    gfx.strokeRect(0, 0, TILE_SIZE, TILE_SIZE);
    gfx.generateTexture(key, TILE_SIZE, TILE_SIZE);
  }

  createCharacterTexture(gfx, key, bodyColor, accentColor) {
    gfx.clear();
    gfx.fillStyle(bodyColor, 1);
    gfx.fillRoundedRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8, 6);
    gfx.lineStyle(2, 0x0f172a, 1);
    gfx.strokeRoundedRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8, 6);
    gfx.fillStyle(accentColor, 1);
    gfx.fillRect(10, 18, 12, 6);
    gfx.generateTexture(key, TILE_SIZE, TILE_SIZE);
  }

  createPropTexture(gfx, key, fillColor, stripeColor) {
    gfx.clear();
    gfx.fillStyle(fillColor, 1);
    gfx.fillRect(2, 4, TILE_SIZE - 4, TILE_SIZE - 8);
    gfx.lineStyle(2, 0x0f172a, 1);
    gfx.strokeRect(2, 4, TILE_SIZE - 4, TILE_SIZE - 8);
    gfx.fillStyle(stripeColor, 1);
    gfx.fillRect(6, 10, TILE_SIZE - 12, 5);
    gfx.generateTexture(key, TILE_SIZE, TILE_SIZE);
  }
}
