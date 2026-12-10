import { stateManager } from '../stateManager.js';
import { audioManager } from '../audioManager.js';
import { uiManager } from '../uiManager.js';

/**
 * MenuScene (Plan 4.2):
 * Layar judul HTML/CSS overlay di atas canvas Phaser dengan tombol
 * Main Baru, Lanjutkan, Reset Save, Mute/Unmute, dan Disclaimer.
 */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
    this.menuEl = null;
  }

  create() {
    if (uiManager.initialized) {
      uiManager.setHudVisible(false);
    }

    audioManager.playBgm('bgm_menu');
    this.mountMenuDOM();

    this.events.once('shutdown', () => {
      this.unmountMenuDOM();
    });
  }

  mountMenuDOM() {
    this.unmountMenuDOM();

    const parent = document.getElementById('ui-overlay') || document.body;
    const el = document.createElement('div');
    el.id = 'menu-overlay';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Menu Utama Trantibum Chaos: Duta 404');

    const hasSave = stateManager.hasSave();
    const muted = audioManager.isMuted();

    el.innerHTML = `
      <div class="menu-card">
        <span class="menu-badge">Chapter 1 • SMAN 110 Jakarta (Sepoeltura)</span>
        <h1 class="menu-title">Trantibum Chaos: Duta 404</h1>
        <p class="menu-subtitle">Patroli 7 Hari Menjaga Ketertiban Umum Jl. Bendungan Melayu</p>

        <div class="menu-actions">
          <button type="button" class="menu-btn is-primary" id="btn-menu-new">Main Baru</button>
          <button type="button" class="menu-btn is-continue" id="btn-menu-continue" ${hasSave ? '' : 'disabled'}>
            Lanjutkan
          </button>
          <button type="button" class="menu-btn is-danger" id="btn-menu-reset">Reset Save</button>
          <button type="button" class="menu-btn ${muted ? 'is-muted' : ''}" id="btn-menu-mute">
            ${muted ? 'Suara: Mati (Unmute)' : 'Suara: Aktif (Mute)'}
          </button>
        </div>

        <p class="menu-feedback is-hidden" id="menu-feedback"></p>

        <p class="menu-disclaimer">
          <strong>Disclaimer:</strong> Game ini adalah karya simulasi edukasi independen dan fiksi komedi satir. Tidak berafiliasi dengan instansi pemerintah atau sekolah mana pun.
        </p>
      </div>
    `;

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      audioManager.unlock();
    });

    const btnNew = el.querySelector('#btn-menu-new');
    const btnContinue = el.querySelector('#btn-menu-continue');
    const btnReset = el.querySelector('#btn-menu-reset');
    const btnMute = el.querySelector('#btn-menu-mute');
    const feedbackEl = el.querySelector('#menu-feedback');

    btnNew.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playSfx('sfx_click');
      stateManager.resetGame();
      stateManager.saveGame();
      this.scene.start('WorldScene', { mapId: 'map_gerbang', targetTile: null });
    });

    btnContinue.addEventListener('click', () => {
      if (!stateManager.hasSave()) return;
      audioManager.unlock();
      audioManager.playSfx('sfx_click');
      stateManager.loadGame();
      this.scene.start('WorldScene');
    });

    btnReset.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playSfx('sfx_click');
      stateManager.clearSave();
      btnContinue.disabled = true;
      feedbackEl.textContent = 'Data tersimpan (trantibum_save_v1) berhasil dihapus.';
      feedbackEl.classList.remove('is-hidden');
    });

    btnMute.addEventListener('click', () => {
      audioManager.unlock();
      const nowMuted = audioManager.toggleMute();
      btnMute.textContent = nowMuted ? 'Suara: Mati (Unmute)' : 'Suara: Aktif (Mute)';
      btnMute.classList.toggle('is-muted', nowMuted);
    });

    parent.appendChild(el);
    this.menuEl = el;
  }

  unmountMenuDOM() {
    if (this.menuEl && this.menuEl.parentNode) {
      this.menuEl.remove();
    }
    this.menuEl = null;
  }
}
