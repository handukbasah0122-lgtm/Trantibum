import { TILE_SIZE, MAP_IDS, tileToPx, tileToTopLeftPx } from './config.js';
import { USE_REAL_ASSETS } from './assetManifest.js';

/**
 * Mengambil file metadata peta permanen dari data/maps/{mapId}.json.
 * Terpisah dari ekspor visual Tiled di assets/maps/.
 */
export async function loadMapData(mapId) {
  const response = await fetch(`data/maps/${mapId}.json`);
  if (!response.ok) {
    throw new Error(`Gagal memuat metadata peta: data/maps/${mapId}.json (${response.status})`);
  }
  return response.json();
}

/**
 * Mengambil daftar NPC dari data/npcs.json.
 */
export async function loadNpcsData() {
  const response = await fetch('data/npcs.json');
  if (!response.ok) {
    throw new Error(`Gagal memuat data NPC: data/npcs.json (${response.status})`);
  }
  return response.json();
}

function getGreyboxFloorKey(mapId, tx, ty) {
  if (mapId === MAP_IDS.HALAMAN) {
    return tx >= 14 ? 'tile_grass' : 'tile_sidewalk';
  }
  if (mapId === MAP_IDS.GANG) {
    return ty <= 7 ? 'tile_sidewalk' : 'tile_asphalt';
  }
  if (ty <= 5) return 'tile_sidewalk';
  if (ty >= 12) return 'tile_grass';
  return 'tile_asphalt';
}

/**
 * Membangun objek gameplay permanen (props, interactables, sideTasks, portals)
 * dari metadata data/maps/ agar dipakai bersama oleh mode Greybox dan mode Tiled.
 */
function buildGameplayObjects(scene, mapData, worldFlags = {}, dailySideTasksDone = []) {
  const portalZones = mapData.portals || [];
  const solidGroup = scene.physics.add.staticGroup();
  const propSprites = [];

  for (const prop of mapData.props || []) {
    const isFlagActive = Boolean(worldFlags[prop.flag]);
    const activeState = isFlagActive ? prop.after : prop.before;

    if (!activeState) {
      continue;
    }

    const { x, y } = tileToPx(activeState.tx, activeState.ty);
    let sprite;

    if (activeState.solid) {
      sprite = solidGroup.create(x, y, activeState.spriteKey);
      sprite.refreshBody();
    } else {
      sprite = scene.add.image(x, y, activeState.spriteKey);
    }

    sprite.setDepth(4);
    sprite.setData('propId', prop.id);
    propSprites.push(sprite);
  }

  const interactableSprites = [];
  for (const item of mapData.interactables || []) {
    const { x, y } = tileToPx(item.tx, item.ty);
    let sprite;

    if (item.solid) {
      sprite = solidGroup.create(x, y, item.spriteKey);
      sprite.refreshBody();
    } else {
      sprite = scene.add.image(x, y, item.spriteKey);
    }

    sprite.setDepth(4);
    sprite.setData('interactable', item);
    interactableSprites.push(sprite);
  }

  const sideTaskSprites = [];
  for (const task of mapData.sideTasks || []) {
    if (dailySideTasksDone.includes(task.id)) {
      continue;
    }
    const { x, y } = tileToPx(task.tx, task.ty);
    const sprite = scene.add.image(x, y, 'prop_sampah').setDepth(3);
    sprite.setData('sideTask', task);
    sideTaskSprites.push(sprite);
  }

  return {
    solidGroup,
    propSprites,
    interactableSprites,
    sideTaskSprites,
    portalZones
  };
}

/**
 * Merender peta mode Greybox dari metadata JSON dan membangun Arcade Physics collider.
 */
export function buildGreyboxMap(scene, mapData, worldFlags = {}, dailySideTasksDone = []) {
  const tileSize = mapData.tileSize || TILE_SIZE;
  const mapPxW = mapData.width * tileSize;
  const mapPxH = mapData.height * tileSize;

  for (let tx = 0; tx < mapData.width; tx++) {
    for (let ty = 0; ty < mapData.height; ty++) {
      const { x, y } = tileToTopLeftPx(tx, ty);
      const floorKey = getGreyboxFloorKey(mapData.id, tx, ty);
      scene.add.image(x, y, floorKey).setOrigin(0, 0).setDepth(0);
    }
  }

  for (const portal of mapData.portals || []) {
    const { x, y } = tileToTopLeftPx(portal.tx, portal.ty);
    scene.add.image(x, y, 'tile_portal').setOrigin(0, 0).setAlpha(0.75).setDepth(1);
  }

  const wallGroup = scene.physics.add.staticGroup();
  if (!USE_REAL_ASSETS && Array.isArray(mapData.walls)) {
    for (const wall of mapData.walls) {
      const w = wall.w || 1;
      const h = wall.h || 1;
      for (let dx = 0; dx < w; dx++) {
        for (let dy = 0; dy < h; dy++) {
          const { x, y } = tileToPx(wall.tx + dx, wall.ty + dy);
          const tileWall = wallGroup.create(x, y, 'tile_wall');
          tileWall.setDepth(2);
          tileWall.refreshBody();
        }
      }
    }
  }

  const gameplayObjects = buildGameplayObjects(scene, mapData, worldFlags, dailySideTasksDone);

  return {
    mapPxW,
    mapPxH,
    wallGroup,
    ...gameplayObjects
  };
}

/**
 * Merender layer visual dan collision Tiled dari assets/maps/ menggunakan tileset city_32,
 * lalu menggabungkannya dengan objek gameplay permanen dari data/maps/.
 */
export function buildTiledMap(scene, mapData, worldFlags = {}, dailySideTasksDone = []) {
  if (!scene.cache.tilemap.exists(mapData.id) || !scene.textures.exists('city_32')) {
    return buildGreyboxMap(scene, mapData, worldFlags, dailySideTasksDone);
  }

  const map = scene.make.tilemap({ key: mapData.id });
  const tileset = map.addTilesetImage('city_32', 'city_32');

  const groundLayer = map.createLayer('ground', tileset, 0, 0);
  if (groundLayer) {
    groundLayer.setDepth(0);
  }

  const decorLayer = map.createLayer('decor', tileset, 0, 0);
  if (decorLayer) {
    decorLayer.setDepth(1);
  }

  const wallsLayer = map.createLayer('walls', tileset, 0, 0);
  if (wallsLayer) {
    wallsLayer.setDepth(2);
    wallsLayer.setCollisionByExclusion([-1, 0]);
  }

  const gameplayObjects = buildGameplayObjects(scene, mapData, worldFlags, dailySideTasksDone);

  return {
    mapPxW: map.widthInPixels,
    mapPxH: map.heightInPixels,
    wallGroup: wallsLayer,
    tilemap: map,
    ...gameplayObjects
  };
}

/**
 * Merender NPC di peta aktif berdasarkan npcs.json (mendukung tilePos + override flagPositions).
 */
export function buildNpcs(scene, npcsData, mapId, worldFlags = {}) {
  const npcGroup = scene.physics.add.staticGroup();
  const npcSprites = [];

  for (const [npcId, npc] of Object.entries(npcsData || {})) {
    if (npc.map !== mapId) {
      continue;
    }

    let resolvedPos = npc.tilePos;
    if (npc.flagPositions) {
      for (const [flagKey, flagPos] of Object.entries(npc.flagPositions)) {
        if (worldFlags[flagKey]) {
          resolvedPos = flagPos;
        }
      }
    }

    const spriteKey = npc.spriteKey || 'spr_siswa_01';
    const { x, y } = tileToPx(resolvedPos.tx, resolvedPos.ty);
    const sprite = npcGroup.create(x, y, spriteKey, 0);
    sprite.setDepth(5);
    sprite.refreshBody();

    const idleKey = `${spriteKey}_idle_down`;
    if (USE_REAL_ASSETS && scene.anims.exists(idleKey)) {
      sprite.anims.play(idleKey);
    }

    sprite.setData('npc', {
      id: npcId,
      ...npc,
      activeTile: resolvedPos
    });

    npcSprites.push(sprite);
  }

  return { npcGroup, npcSprites };
}
