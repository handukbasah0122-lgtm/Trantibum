import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import { stateManager } from './stateManager.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { WorldScene } from './scenes/WorldScene.js';

// Auto-load GameState dari localStorage (trantibum_save_v1) jika tersedia
stateManager.loadGame();

/**
 * Entry point inisialisasi Phaser 3.80.1 (Plan 4.2).
 * Wajib mode CANVAS, pixelArt: true, roundPixels: true, dan 640x360 Scale.FIT.
 */
const phaserConfig = {
  type: Phaser.CANVAS,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game-container',
  backgroundColor: '#000000',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false
    }
  },
  scene: [BootScene, MenuScene, WorldScene]
};

const game = new Phaser.Game(phaserConfig);

function saveIfWorldActive() {
  if (game.scene && game.scene.isActive('WorldScene')) {
    stateManager.saveGame();
  }
}

window.addEventListener('beforeunload', saveIfWorldActive);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    saveIfWorldActive();
  }
});
