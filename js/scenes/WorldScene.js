import { MAP_IDS, tileToPx, pxToTile } from '../config.js';
import { USE_REAL_ASSETS } from '../assetManifest.js';
import { loadMapData, loadNpcsData, buildGreyboxMap, buildTiledMap, buildNpcs } from '../mapLoader.js';
import { stateManager } from '../stateManager.js';
import { uiManager } from '../uiManager.js';
import { audioManager } from '../audioManager.js';
import { TouchControls } from '../touchControls.js';

/**
 * WorldScene (Plan 5.1):
 * Mendukung 3 peta (map_gerbang, map_halaman, map_gang) dengan Tiled JSON + tileset city_32,
 * spritesheet karakter 4 arah, render NPC dari npcs.json, serta zona interaksi (!).
 */
export class WorldScene extends Phaser.Scene {
  constructor() {
    super({ key: 'WorldScene' });
    this.currentMapId = MAP_IDS.GERBANG;
    this.targetTile = null;
    this.isReady = false;
    this.isTransitioning = false;
    this.portalCooldownUntil = 0;
    this.player = null;
    this.facing = 'down';
    this.controls = null;
    this.mapObjects = null;
    this.npcObjects = null;
    this.mapData = null;
    this.npcsData = null;
    this.missionsData = {};
    this.moveSpeed = 148;
    this.interactIndicator = null;
    this.feedbackText = null;
  }

  init(data = {}) {
    const savedState = stateManager.getState();
    this.currentMapId = data.mapId || savedState.currentMap || MAP_IDS.GERBANG;
    this.targetTile = data.targetTile || (data.mapId ? null : savedState.playerTile) || null;
    this.isReady = false;
    this.isTransitioning = false;
  }

  async create() {
    uiManager.init();
    uiManager.setHudVisible(true);
    audioManager.playBgm('bgm_pagi');
    uiManager.registerDialogueHooks({
      onCallBackup: (_action, completeCallback) => {
        this.cameras.main.shake(260, 0.004);
        uiManager.playSirenEffect(950, () => {
          completeCallback();
        });
      },
      onReturnToMenu: () => {
        this.scene.start('MenuScene');
      }
    });

    const [mapData, npcsData, missionsData] = await Promise.all([
      loadMapData(this.currentMapId),
      loadNpcsData(),
      fetch('data/missions.json').then((res) => (res.ok ? res.json() : {}))
    ]);
    this.mapData = mapData;
    this.npcsData = npcsData;
    this.missionsData = missionsData;

    const { worldFlags, dailySideTasksDone } = stateManager.getState();
    const built = USE_REAL_ASSETS
      ? buildTiledMap(this, mapData, worldFlags, dailySideTasksDone)
      : buildGreyboxMap(this, mapData, worldFlags, dailySideTasksDone);
    const npcs = buildNpcs(this, npcsData, this.currentMapId, worldFlags);

    this.mapObjects = built;
    this.npcObjects = npcs;

    // Batas dunia fisika dan kamera agar baris tile terbawah tidak terpotong di 640x360
    this.physics.world.setBounds(0, 0, built.mapPxW, built.mapPxH);
    this.cameras.main.setBounds(0, 0, built.mapPxW, built.mapPxH);

    // Spawn player sesuai targetTile (jika datang dari portal) atau spawnDefault
    const spawn = this.targetTile || mapData.spawnDefault || { tx: 10, ty: 8 };
    stateManager.setCurrentMap(this.currentMapId, spawn);
    const spawnPx = tileToPx(spawn.tx, spawn.ty);

    this.facing = 'down';
    this.player = this.physics.add.sprite(spawnPx.x, spawnPx.y, 'spr_player', 0);
    this.player.setDepth(6);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(20, 20);
    this.player.body.setOffset(6, 10);
    this.playPlayerIdle();

    // Collider terhadap dinding, properti solid, dan NPC
    if (built.wallGroup) {
      this.physics.add.collider(this.player, built.wallGroup);
    }
    this.physics.add.collider(this.player, built.solidGroup);
    this.physics.add.collider(this.player, npcs.npcGroup);

    // Kamera mengikuti player
    this.cameras.main.startFollow(this.player, true, 0.18, 0.18);
    this.cameras.main.fadeIn(220, 0, 0, 0);

    // Kontrol gabungan Keyboard + Virtual Joystick + Tombol INTERAKSI
    this.controls = new TouchControls();
    const unsubscribeState = stateManager.subscribe((event) => {
      if (event.type === 'dayAdvanced') {
        this.scene.restart({
          mapId: MAP_IDS.GERBANG,
          targetTile: null
        });
        return;
      }

      if (event.type === 'flag') {
        this.syncWorldFlagsToScene();
        return;
      }

      if (event.type === 'load') {
        if (event.state.currentMap !== this.currentMapId) {
          this.scene.restart({
            mapId: event.state.currentMap,
            targetTile: event.state.playerTile || null
          });
        } else {
          this.syncWorldFlagsToScene();
        }
      }
    });

    this.events.once('shutdown', () => {
      unsubscribeState();
      if (this.controls) {
        this.controls.destroy();
        this.controls = null;
      }
    });

    // Indikator interaksi (!) melayang saat dekat NPC atau objek
    this.interactIndicator = this.add.image(0, 0, 'icon_alert').setDepth(20).setVisible(false);

    // Label area aktif di pojok kiri atas (di bawah HUD topbar)
    this.add
      .text(10, 44, mapData.name, {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '11px',
        color: '#f8fafc',
        backgroundColor: 'rgba(15, 23, 42, 0.78)',
        padding: { x: 6, y: 3 }
      })
      .setScrollFactor(0)
      .setDepth(30);

    // Feedback singkat saat menekan tombol INTERAKSI
    this.feedbackText = this.add
      .text(320, 52, '', {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '11px',
        color: '#fef08a',
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        padding: { x: 8, y: 4 }
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(30)
      .setVisible(false);

    // Grace period singkat agar spawn di dekat portal tidak memicu transisi berulang
    this.portalCooldownUntil = this.time.now + 450;
    this.isReady = true;
  }

  update(time, delta) {
    if (!this.isReady || !this.player || !this.controls || this.isTransitioning) {
      return;
    }

    // Input State Locking: hentikan gerak player dan timer harian jika bukan EXPLORE
    if (!stateManager.isExploreMode()) {
      this.player.setVelocity(0, 0);
      this.updatePlayerAnimation(0, 0);
      return;
    }

    const { dayEnded } = stateManager.tickTime(delta / 1000);
    if (dayEnded) {
      this.player.setVelocity(0, 0);
      this.updatePlayerAnimation(0, 0);
      uiManager.openDailyRecap('time_up');
      return;
    }

    if (stateManager.getState().stats.energi <= 0) {
      this.player.setVelocity(0, 0);
      this.updatePlayerAnimation(0, 0);
      uiManager.openDailyRecap('low_energy');
      return;
    }

    const move = this.controls.getMoveVector();
    this.player.setVelocity(move.x * this.moveSpeed, move.y * this.moveSpeed);
    this.updatePlayerAnimation(move.x, move.y);
    stateManager.getState().playerTile = pxToTile(this.player.x, this.player.y);

    // Cek portal perpindahan antar-3 peta
    if (time >= this.portalCooldownUntil) {
      const playerTile = pxToTile(this.player.x, this.player.y);
      const portal = this.findPortalAt(playerTile.tx, playerTile.ty);
      if (portal) {
        this.triggerPortalTransition(portal);
        return;
      }
    }

    // Cek NPC, interactable, atau sideTask terdekat
    const nearest = this.findNearestTarget();
    if (nearest) {
      this.interactIndicator.setPosition(nearest.sprite.x, nearest.sprite.y - 24);
      this.interactIndicator.setVisible(true);
    } else {
      this.interactIndicator.setVisible(false);
    }

    if (this.controls.consumeInteractPressed()) {
      if (nearest) {
        if (nearest.type === 'npc') {
          this.handleNpcInteract(nearest.data);
        } else if (nearest.type === 'interactable') {
          this.handleInteractable(nearest.data);
        } else if (nearest.type === 'sideTask') {
          this.handleSideTaskInteract(nearest);
        }
      } else {
        const tile = pxToTile(this.player.x, this.player.y);
        console.log('[INTERAKSI] Tidak ada target di tile:', tile);
      }
    }
  }

  handleInteractable(item) {
    if (!item) return;
    if (item.action === 'end_day') {
      this.player.setVelocity(0, 0);
      uiManager.openDailyRecap('pos_jaga');
      return;
    }
    this.showQuickFeedback(item.label || 'Objek');
  }

  handleSideTaskInteract(nearest) {
    const task = nearest.data;
    if (!task) return;

    const { dailySideTasksDone } = stateManager.getState();
    if (dailySideTasksDone.includes(task.id)) return;

    const cost = typeof task.energiCost === 'number' ? task.energiCost : 5;
    const gain = typeof task.ketertibanGain === 'number' ? task.ketertibanGain : 2;

    stateManager.applyEffects({ energi: -cost, ketertiban: gain });
    stateManager.markSideTaskDone(task.id);

    if (this.mapObjects && Array.isArray(this.mapObjects.sideTaskSprites)) {
      this.mapObjects.sideTaskSprites = this.mapObjects.sideTaskSprites.filter(
        (s) => s !== nearest.sprite
      );
    }
    nearest.sprite.destroy();

    this.showQuickFeedback(`${task.label} (+${gain} Tertib, -${cost} Energi)`);
  }

  resolveNpcDialogueId(npc) {
    if (!npc) return null;
    const state = stateManager.getState();
    const missionDialogues = npc.missionDialogues || {};

    for (const [missionId, dialogueId] of Object.entries(missionDialogues)) {
      const mission = this.missionsData[missionId];
      const isCompleted = state.completedMissions.includes(missionId);
      if (mission && !isCompleted && mission.day <= state.day) {
        return dialogueId;
      }
    }

    return npc.defaultDialogue || null;
  }

  async handleNpcInteract(npc) {
    const dialogueId = this.resolveNpcDialogueId(npc);
    if (!dialogueId) return;

    this.player.setVelocity(0, 0);

    await uiManager.openDialogue(dialogueId, {
      onDialogueEnd: () => {
        this.syncWorldFlagsToScene();
      }
    });
  }

  /**
   * Menyelaraskan seluruh properti (before/after/null) dan posisi NPC (flagPositions)
   * secara langsung di scene aktif sesuai state.worldFlags terbaru.
   */
  syncWorldFlagsToScene() {
    if (!this.mapData || !this.mapObjects) return;
    const { worldFlags } = stateManager.getState();

    // 1. Sinkronisasi Properti Dunia (before -> after atau hapus total jika after: null)
    for (const prop of this.mapData.props || []) {
      const targetState = worldFlags[prop.flag] ? prop.after : prop.before;
      const existingIndex = this.mapObjects.propSprites.findIndex(
        (s) => s.getData('propId') === prop.id
      );

      if (existingIndex !== -1) {
        const oldSprite = this.mapObjects.propSprites[existingIndex];
        if (this.mapObjects.solidGroup.contains(oldSprite)) {
          this.mapObjects.solidGroup.remove(oldSprite, true, true);
        } else {
          oldSprite.destroy();
        }
        this.mapObjects.propSprites.splice(existingIndex, 1);
      }

      if (!targetState) {
        continue;
      }

      const { x, y } = tileToPx(targetState.tx, targetState.ty);
      let newSprite;

      if (targetState.solid) {
        newSprite = this.mapObjects.solidGroup.create(x, y, targetState.spriteKey);
        newSprite.refreshBody();
      } else {
        newSprite = this.add.image(x, y, targetState.spriteKey);
      }

      newSprite.setDepth(4);
      newSprite.setData('propId', prop.id);
      this.mapObjects.propSprites.push(newSprite);
    }

    // 2. Sinkronisasi Posisi NPC (flagPositions)
    if (this.npcObjects) {
      for (const sprite of this.npcObjects.npcSprites) {
        const npc = sprite.getData('npc');
        if (!npc) continue;

        let resolvedPos = npc.tilePos;
        if (npc.flagPositions) {
          for (const [flagKey, flagPos] of Object.entries(npc.flagPositions)) {
            if (worldFlags[flagKey]) {
              resolvedPos = flagPos;
            }
          }
        }

        const prevTile = npc.activeTile || npc.tilePos;
        if (resolvedPos.tx !== prevTile.tx || resolvedPos.ty !== prevTile.ty) {
          const { x, y } = tileToPx(resolvedPos.tx, resolvedPos.ty);
          sprite.setPosition(x, y);
          sprite.refreshBody();
          sprite.setData('npc', {
            ...npc,
            activeTile: resolvedPos
          });
        }
      }
    }
  }

  findPortalAt(tx, ty) {
    if (!this.mapObjects || !this.mapObjects.portalZones) return null;
    return this.mapObjects.portalZones.find((p) => p.tx === tx && p.ty === ty) || null;
  }

  triggerPortalTransition(portal) {
    this.isTransitioning = true;
    this.player.setVelocity(0, 0);
    this.playPlayerIdle();
    if (this.controls) {
      this.controls.setEnabled(false);
    }

    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.restart({
        mapId: portal.targetMap,
        targetTile: portal.targetTile
      });
    });

    this.cameras.main.fadeOut(220, 0, 0, 0);
  }

  playPlayerIdle() {
    if (!USE_REAL_ASSETS || !this.player) return;
    const idleKey = `spr_player_idle_${this.facing}`;
    if (this.anims.exists(idleKey)) {
      this.player.anims.play(idleKey, true);
    }
  }

  updatePlayerAnimation(vx, vy) {
    if (!USE_REAL_ASSETS || !this.player) return;
    const isMoving = Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05;
    if (!isMoving) {
      this.playPlayerIdle();
      return;
    }

    if (Math.abs(vx) > Math.abs(vy)) {
      this.facing = vx < 0 ? 'left' : 'right';
    } else {
      this.facing = vy < 0 ? 'up' : 'down';
    }

    const walkKey = `spr_player_walk_${this.facing}`;
    if (this.anims.exists(walkKey)) {
      this.player.anims.play(walkKey, true);
    }
  }

  findNearestTarget() {
    const maxDist = 46;
    let closest = null;
    let minDist = maxDist;

    if (this.npcObjects) {
      for (const sprite of this.npcObjects.npcSprites) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, sprite.x, sprite.y);
        if (dist <= minDist) {
          minDist = dist;
          const npc = sprite.getData('npc');
          closest = {
            sprite,
            type: 'npc',
            label: npc?.name || 'NPC',
            data: npc
          };
        }
      }
    }

    if (this.mapObjects) {
      for (const sprite of this.mapObjects.interactableSprites) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, sprite.x, sprite.y);
        if (dist <= minDist) {
          minDist = dist;
          const item = sprite.getData('interactable');
          closest = {
            sprite,
            type: 'interactable',
            label: item?.label || 'Objek',
            data: item
          };
        }
      }

      for (const sprite of this.mapObjects.sideTaskSprites) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, sprite.x, sprite.y);
        if (dist <= minDist) {
          minDist = dist;
          const task = sprite.getData('sideTask');
          closest = {
            sprite,
            type: 'sideTask',
            label: task?.label || 'Side Task',
            data: task
          };
        }
      }
    }

    return closest;
  }

  showQuickFeedback(message) {
    if (!this.feedbackText) return;
    this.feedbackText.setText(message);
    this.feedbackText.setVisible(true);

    if (this.feedbackTimer) {
      this.feedbackTimer.remove(false);
    }
    this.feedbackTimer = this.time.delayedCall(1800, () => {
      if (this.feedbackText) {
        this.feedbackText.setVisible(false);
      }
    });
  }
}
