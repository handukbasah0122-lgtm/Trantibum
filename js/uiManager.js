import { EXPRESSIONS, INPUT_STATES, MAP_IDS, TIME_SLOTS } from './config.js';
import { ASSET_MANIFEST, USE_REAL_ASSETS } from './assetManifest.js';
import { stateManager } from './stateManager.js';
import { miniGameManager } from './miniGameManager.js';
import { audioManager } from './audioManager.js';

const MAP_AREA_LABELS = {
  [MAP_IDS.GERBANG]: 'Gerbang SMAN 110 (Jl. Bendungan Melayu)',
  [MAP_IDS.HALAMAN]: 'Halaman & Hutan Jati SMAN 110',
  [MAP_IDS.GANG]: 'Gang Kantin & Jalur Pasar Tugu'
};

const VALID_EXPRESSIONS = new Set(Object.values(EXPRESSIONS));

const EXPRESSION_META = {
  [EXPRESSIONS.NETRAL]: { emoji: '😐', label: 'Netral' },
  [EXPRESSIONS.SENANG]: { emoji: '😄', label: 'Senang' },
  [EXPRESSIONS.KESAL]: { emoji: '😠', label: 'Kesal' },
  [EXPRESSIONS.KAGET]: { emoji: '😲', label: 'Kaget' }
};

const PORTRAIT_INITIALS = {
  player: 'PR',
  bang_udin: 'BU',
  pak_komandan: 'PK',
  raka: 'RK',
  bu_kantin: 'BK',
  mas_parkir: 'MP'
};

const SVG_ICONS = {
  zap: `<svg class="hud-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  shield: `<svg class="hud-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
  users: `<svg class="hud-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  flame: `<svg class="hud-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
  smartphone: `<svg class="hud-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>`
};

/**
 * Pengendali DOM Overlay (HUD Topbar, Delta Animasi, Blocker Input, dan Modal Ponsel Prabu).
 */
class UIManager {
  constructor() {
    this.initialized = false;
    this.unsubscribe = null;
    this.els = {};
    this.activeModalType = null;
    this.activePonselTab = 'missions';
    this.missionsData = null;
    this.dialoguesData = null;
    this.dialogueState = {
      activeDialogue: null,
      currentNode: null,
      hooks: {},
      fullText: '',
      charIndex: 0,
      isTyping: false,
      typeTimer: null
    };
    this.registeredHooks = {};
  }

  init() {
    if (this.initialized) {
      this.syncAll();
      return;
    }

    this.mountDOM();
    this.bindEvents();
    this.unsubscribe = stateManager.subscribe((event) => this.handleStateEvent(event));
    this.initialized = true;
    this.syncAll();
  }

  mountDOM() {
    const overlay = document.getElementById('ui-overlay') || document.body;

    // Bersihkan elemen lama jika ada
    for (const id of [
      'ui-input-blocker',
      'hud-topbar',
      'hud-teguran-toast',
      'siren-overlay',
      'dialogue-overlay',
      'modal-backdrop'
    ]) {
      const oldEl = document.getElementById(id);
      if (oldEl) oldEl.remove();
    }

    // 1. Pemblokir klik global saat inputState !== EXPLORE
    const blocker = document.createElement('div');
    blocker.id = 'ui-input-blocker';
    blocker.setAttribute('aria-hidden', 'true');

    // 2. Top Bar HUD
    const topbar = document.createElement('header');
    topbar.id = 'hud-topbar';
    topbar.setAttribute('aria-label', 'HUD Status Patroli');
    topbar.innerHTML = `
      <div class="hud-group" id="hud-left">
        <div class="hud-pill" id="hud-day-time">
          <span class="hud-day-label" id="hud-day">Hari ke-1</span>
          <span class="hud-time-badge is-pagi" id="hud-time-slot">PAGI</span>
        </div>

        <div class="hud-pill hud-energy-pill" id="hud-energy" title="Energi Patroli">
          ${SVG_ICONS.zap}
          <div class="hud-energy-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100">
            <div class="hud-energy-fill" id="hud-energy-fill"></div>
          </div>
          <span class="hud-energy-value" id="hud-energy-value">100/100</span>
        </div>
      </div>

      <div class="hud-group" id="hud-right">
        <div class="hud-pill hud-stat-pill" id="hud-stat-ketertiban" data-stat="ketertiban" title="Ketertiban Lingkungan">
          ${SVG_ICONS.shield}
          <span class="hud-stat-label">Tertib</span>
          <span class="hud-stat-val" id="hud-val-ketertiban">40</span>
        </div>

        <div class="hud-pill hud-stat-pill" id="hud-stat-respek_warga" data-stat="respek_warga" title="Respek Warga">
          ${SVG_ICONS.users}
          <span class="hud-stat-label">Respek</span>
          <span class="hud-stat-val" id="hud-val-respek_warga">50</span>
        </div>

        <div class="hud-pill hud-stat-pill" id="hud-stat-emosi_komandan" data-stat="emosi_komandan" title="Emosi Komandan">
          ${SVG_ICONS.flame}
          <span class="hud-stat-label">Emosi</span>
          <span class="hud-stat-val" id="hud-val-emosi_komandan">10</span>
        </div>

        <button id="btn-ponsel-prabu" type="button" aria-label="Buka Ponsel Prabu" title="Ponsel Prabu">
          ${SVG_ICONS.smartphone}
          <span class="btn-ponsel-text">Ponsel</span>
        </button>
      </div>
    `;

    // 3. Overlay Mesin Dialog Visual Novel (Plan 2.2)
    const dialogueOverlay = document.createElement('div');
    dialogueOverlay.id = 'dialogue-overlay';
    dialogueOverlay.setAttribute('role', 'dialog');
    dialogueOverlay.setAttribute('aria-modal', 'true');
    dialogueOverlay.setAttribute('aria-labelledby', 'dialogue-speaker-name');
    dialogueOverlay.innerHTML = `
      <div class="dialogue-wrapper">
        <div class="dialogue-choices is-hidden" id="dialogue-choices"></div>
        <div class="dialogue-box" id="dialogue-box" title="Ketuk untuk skip atau lanjut">
          <div class="dialogue-portrait-slot">
            <div class="portrait-avatar expr-netral" id="dialogue-portrait-avatar" data-character="bang_udin">
              <img class="portrait-img is-hidden" id="dialogue-portrait-img" alt="" width="68" height="68" />
              <span id="dialogue-portrait-initials">BU</span>
              <span class="portrait-expr-badge" id="dialogue-expr-badge" aria-hidden="true">😐</span>
            </div>
            <span class="portrait-expr-label" id="dialogue-expr-label">Netral</span>
          </div>
          <div class="dialogue-content">
            <div class="dialogue-header">
              <span class="dialogue-speaker" id="dialogue-speaker-name">Pembicara</span>
            </div>
            <p class="dialogue-text" id="dialogue-text"></p>
            <span class="dialogue-hint is-hidden" id="dialogue-hint">Ketuk / Spasi untuk lanjut &#9654;</span>
          </div>
        </div>
      </div>
    `;

    // 4. Modal Backdrop + Ponsel Prabu (Plan 3.1) & Rekap Harian
    const modalBackdrop = document.createElement('div');
    modalBackdrop.id = 'modal-backdrop';
    modalBackdrop.setAttribute('role', 'dialog');
    modalBackdrop.setAttribute('aria-modal', 'true');
    modalBackdrop.setAttribute('aria-labelledby', 'prabu-modal-heading');
    modalBackdrop.innerHTML = `
      <div class="prabu-modal" id="ponsel-prabu-modal">
        <div class="prabu-modal-header">
          <h2 class="prabu-modal-title" id="prabu-modal-heading">
            ${SVG_ICONS.smartphone}
            <span>Ponsel Prabu</span>
          </h2>
          <button type="button" class="prabu-modal-close" id="btn-close-prabu-modal" aria-label="Tutup Ponsel Prabu">
            &times;
          </button>
        </div>
        <div class="prabu-modal-body">
          <div class="prabu-summary-strip">
            <div class="prabu-summary-item">
              <span>Waktu</span>
              <strong id="prabu-summary-time">Hari 1 • PAGI</strong>
            </div>
            <div class="prabu-summary-item">
              <span>Energi</span>
              <strong id="prabu-summary-energy">100 / 100</strong>
            </div>
            <div class="prabu-summary-item">
              <span>Tertib / Respek</span>
              <strong id="prabu-summary-social">40 / 50</strong>
            </div>
            <div class="prabu-summary-item">
              <span>Emosi</span>
              <strong id="prabu-summary-emosi">10</strong>
            </div>
          </div>

          <div class="prabu-modal-tabs" role="tablist" aria-label="Menu Ponsel Prabu">
            <button type="button" class="prabu-tab-btn is-active" id="tab-btn-missions" data-tab="missions" role="tab" aria-selected="true">
              Daftar Misi
            </button>
            <button type="button" class="prabu-tab-btn" id="tab-btn-gossip" data-tab="gossip" role="tab" aria-selected="false">
              Gosip Warga
            </button>
          </div>

          <div class="prabu-tab-panel" id="ponsel-tab-missions" role="tabpanel">
            <div class="prabu-mission-list" id="ponsel-missions-list"></div>
          </div>

          <div class="prabu-tab-panel is-hidden" id="ponsel-tab-gossip" role="tabpanel">
            <div class="prabu-gossip-list" id="ponsel-gossip-list"></div>
          </div>

          <div class="prabu-ponsel-feedback is-hidden" id="ponsel-action-feedback"></div>

          <div class="prabu-modal-footer">
            <button type="button" class="prabu-btn-komandan" id="btn-call-komandan-ponsel">Telepon Pak Komandan</button>
            <button type="button" class="prabu-btn-endday" id="btn-end-day-ponsel">Akhiri Patroli / Pulang</button>
            <button type="button" class="prabu-btn-secondary" id="btn-ok-prabu-modal">Tutup</button>
          </div>
        </div>
      </div>

      <div class="prabu-modal is-hidden" id="recap-modal">
        <div class="prabu-modal-header">
          <h2 class="prabu-modal-title" id="recap-modal-heading">
            ${SVG_ICONS.shield}
            <span id="recap-modal-title">Laporan Harian Prabu</span>
          </h2>
        </div>
        <div class="prabu-modal-body">
          <span class="prabu-modal-status" id="recap-reason-badge">Patroli Hari Ini Selesai</span>
          <div class="prabu-recap-alert is-hidden" id="recap-komandan-alert">
            Teguran Keras! Emosi Pak Komandan mencapai 100. Kapasitas Energi esok hari dipotong menjadi 70.
          </div>
          <div class="prabu-modal-summary">
            <div class="prabu-summary-item">
              <span>Ketertiban / Respek</span>
              <strong id="recap-summary-social">40 / 50</strong>
            </div>
            <div class="prabu-summary-item">
              <span>Emosi Komandan</span>
              <strong id="recap-summary-emosi">10</strong>
            </div>
            <div class="prabu-summary-item">
              <span>Misi Tuntas</span>
              <strong id="recap-summary-missions">0</strong>
            </div>
            <div class="prabu-summary-item">
              <span>Tugas Sampingan</span>
              <strong id="recap-summary-sidetasks">0</strong>
            </div>
          </div>
          <p id="recap-cooldown-info">Backup Satpol PP: Siap digunakan besok.</p>
          <div class="prabu-modal-footer">
            <button type="button" class="prabu-btn-primary" id="btn-next-day">Lanjut ke Hari ke-2</button>
          </div>
        </div>
      </div>

      <div class="prabu-modal is-hidden" id="ending-modal">
        <div class="prabu-modal-header">
          <h2 class="prabu-modal-title" id="ending-modal-heading">
            ${SVG_ICONS.shield}
            <span id="ending-modal-title">Akhir Patroli 7 Hari</span>
          </h2>
        </div>
        <div class="prabu-modal-body">
          <span class="ending-badge-pill is-good" id="ending-badge-pill">Ending</span>
          <div class="ending-story-box" id="ending-story-text"></div>
          <div class="prabu-modal-summary">
            <div class="prabu-summary-item">
              <span>Ketertiban Akhir</span>
              <strong id="ending-summary-ketertiban">0</strong>
            </div>
            <div class="prabu-summary-item">
              <span>Respek Warga</span>
              <strong id="ending-summary-respek">0</strong>
            </div>
            <div class="prabu-summary-item">
              <span>Emosi Komandan</span>
              <strong id="ending-summary-emosi">0</strong>
            </div>
            <div class="prabu-summary-item">
              <span>Misi Tuntas</span>
              <strong id="ending-summary-missions">0 / 7</strong>
            </div>
          </div>
          <div class="prabu-modal-footer">
            <button type="button" class="prabu-btn-primary" id="btn-ending-menu">Main Lagi / Kembali ke Menu</button>
          </div>
        </div>
      </div>
    `;

    // 5. Overlay Sirine Backup Satpol PP & Notifikasi Teguran Keras (Plan 3.2)
    const sirenOverlay = document.createElement('div');
    sirenOverlay.id = 'siren-overlay';
    sirenOverlay.setAttribute('aria-hidden', 'true');
    sirenOverlay.innerHTML = `<div class="siren-banner">🚨 Backup Satpol PP Meluncur!</div>`;

    const teguranToast = document.createElement('div');
    teguranToast.id = 'hud-teguran-toast';
    teguranToast.setAttribute('role', 'alert');

    overlay.appendChild(blocker);
    overlay.appendChild(topbar);
    overlay.appendChild(dialogueOverlay);
    overlay.appendChild(modalBackdrop);
    overlay.appendChild(sirenOverlay);
    overlay.appendChild(teguranToast);

    this.els = {
      blocker,
      topbar,
      day: topbar.querySelector('#hud-day'),
      timeSlot: topbar.querySelector('#hud-time-slot'),
      energyPill: topbar.querySelector('#hud-energy'),
      energyTrack: topbar.querySelector('.hud-energy-track'),
      energyFill: topbar.querySelector('#hud-energy-fill'),
      energyValue: topbar.querySelector('#hud-energy-value'),
      statPills: {
        energi: topbar.querySelector('#hud-energy'),
        ketertiban: topbar.querySelector('#hud-stat-ketertiban'),
        respek_warga: topbar.querySelector('#hud-stat-respek_warga'),
        emosi_komandan: topbar.querySelector('#hud-stat-emosi_komandan')
      },
      statValues: {
        ketertiban: topbar.querySelector('#hud-val-ketertiban'),
        respek_warga: topbar.querySelector('#hud-val-respek_warga'),
        emosi_komandan: topbar.querySelector('#hud-val-emosi_komandan')
      },
      btnPonsel: topbar.querySelector('#btn-ponsel-prabu'),
      dialogueOverlay,
      dialogueChoices: dialogueOverlay.querySelector('#dialogue-choices'),
      dialogueBox: dialogueOverlay.querySelector('#dialogue-box'),
      portraitAvatar: dialogueOverlay.querySelector('#dialogue-portrait-avatar'),
      portraitImg: dialogueOverlay.querySelector('#dialogue-portrait-img'),
      portraitInitials: dialogueOverlay.querySelector('#dialogue-portrait-initials'),
      exprBadge: dialogueOverlay.querySelector('#dialogue-expr-badge'),
      exprLabel: dialogueOverlay.querySelector('#dialogue-expr-label'),
      dialogueSpeaker: dialogueOverlay.querySelector('#dialogue-speaker-name'),
      dialogueText: dialogueOverlay.querySelector('#dialogue-text'),
      dialogueHint: dialogueOverlay.querySelector('#dialogue-hint'),
      modalBackdrop,
      modalCard: modalBackdrop.querySelector('#ponsel-prabu-modal'),
      btnCloseModal: modalBackdrop.querySelector('#btn-close-prabu-modal'),
      btnOkModal: modalBackdrop.querySelector('#btn-ok-prabu-modal'),
      btnEndDayPonsel: modalBackdrop.querySelector('#btn-end-day-ponsel'),
      btnCallKomandanPonsel: modalBackdrop.querySelector('#btn-call-komandan-ponsel'),
      tabBtnMissions: modalBackdrop.querySelector('#tab-btn-missions'),
      tabBtnGossip: modalBackdrop.querySelector('#tab-btn-gossip'),
      tabPanelMissions: modalBackdrop.querySelector('#ponsel-tab-missions'),
      tabPanelGossip: modalBackdrop.querySelector('#ponsel-tab-gossip'),
      missionsList: modalBackdrop.querySelector('#ponsel-missions-list'),
      gossipList: modalBackdrop.querySelector('#ponsel-gossip-list'),
      ponselFeedback: modalBackdrop.querySelector('#ponsel-action-feedback'),
      summaryTime: modalBackdrop.querySelector('#prabu-summary-time'),
      summaryEnergy: modalBackdrop.querySelector('#prabu-summary-energy'),
      summarySocial: modalBackdrop.querySelector('#prabu-summary-social'),
      summaryEmosi: modalBackdrop.querySelector('#prabu-summary-emosi'),
      recapCard: modalBackdrop.querySelector('#recap-modal'),
      recapTitle: modalBackdrop.querySelector('#recap-modal-title'),
      recapReason: modalBackdrop.querySelector('#recap-reason-badge'),
      recapKomandanAlert: modalBackdrop.querySelector('#recap-komandan-alert'),
      recapSocial: modalBackdrop.querySelector('#recap-summary-social'),
      recapEmosi: modalBackdrop.querySelector('#recap-summary-emosi'),
      recapMissions: modalBackdrop.querySelector('#recap-summary-missions'),
      recapSideTasks: modalBackdrop.querySelector('#recap-summary-sidetasks'),
      recapCooldown: modalBackdrop.querySelector('#recap-cooldown-info'),
      btnNextDay: modalBackdrop.querySelector('#btn-next-day'),
      endingCard: modalBackdrop.querySelector('#ending-modal'),
      endingTitle: modalBackdrop.querySelector('#ending-modal-title'),
      endingBadge: modalBackdrop.querySelector('#ending-badge-pill'),
      endingStory: modalBackdrop.querySelector('#ending-story-text'),
      endingKetertiban: modalBackdrop.querySelector('#ending-summary-ketertiban'),
      endingRespek: modalBackdrop.querySelector('#ending-summary-respek'),
      endingEmosi: modalBackdrop.querySelector('#ending-summary-emosi'),
      endingMissions: modalBackdrop.querySelector('#ending-summary-missions'),
      btnEndingMenu: modalBackdrop.querySelector('#btn-ending-menu'),
      sirenOverlay,
      teguranToast
    };
  }

  bindEvents() {
    this.els.btnPonsel.addEventListener('click', () => {
      if (stateManager.isExploreMode()) {
        this.openPonselModal();
      }
    });

    const closeHandler = () => {
      this.closePonselModal();
    };

    this.els.btnCloseModal.addEventListener('click', closeHandler);
    this.els.btnOkModal.addEventListener('click', closeHandler);

    this.els.btnEndDayPonsel.addEventListener('click', () => {
      this.openDailyRecap('manual_ponsel');
    });

    this.els.btnCallKomandanPonsel.addEventListener('click', () => {
      this.handleCallKomandanClick();
    });

    this.els.tabBtnMissions.addEventListener('click', () => {
      this.switchPonselTab('missions');
    });

    this.els.tabBtnGossip.addEventListener('click', () => {
      this.switchPonselTab('gossip');
    });

    this.els.btnNextDay.addEventListener('click', () => {
      this.confirmNextDay();
    });

    this.els.btnEndingMenu.addEventListener('click', () => {
      this.handleReturnToMenu();
    });

    // Klik area gelap backdrop menutup modal Ponsel tanpa tembus ke canvas
    this.els.modalBackdrop.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.target === this.els.modalBackdrop && this.activeModalType === 'ponsel') {
        this.closePonselModal();
      }
    });

    // Blokir klik pada input blocker agar tidak pernah tembus ke canvas
    this.els.blocker.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    // Tombol Escape untuk menutup modal placeholder; Spasi/Enter/E untuk skip/lanjut dialog
    window.addEventListener('keydown', (e) => {
      const currentInput = stateManager.getInputState();
      if (e.code === 'Escape' && currentInput === INPUT_STATES.MODAL && this.activeModalType === 'ponsel') {
        this.closePonselModal();
        return;
      }
      if (
        currentInput === INPUT_STATES.DIALOGUE &&
        (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') &&
        !e.repeat
      ) {
        e.preventDefault();
        this.handleDialogueAdvance();
      }
    });

    // Tap kotak dialog untuk skip typewriter atau lanjut ke node berikutnya
    this.els.dialogueBox.addEventListener('click', () => {
      if (stateManager.getInputState() === INPUT_STATES.DIALOGUE) {
        this.handleDialogueAdvance();
      }
    });

    // Blokir klik pada overlay dialog & sirine agar tidak tembus ke canvas
    this.els.dialogueOverlay.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });

    this.els.sirenOverlay.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
  }

  async openPonselModal() {
    this.activeModalType = 'ponsel';
    this.els.modalCard.classList.remove('is-hidden');
    this.els.recapCard.classList.add('is-hidden');
    if (this.els.endingCard) this.els.endingCard.classList.add('is-hidden');
    this.els.ponselFeedback.classList.add('is-hidden');
    this.els.ponselFeedback.textContent = '';

    this.syncModalSummary();
    this.switchPonselTab(this.activePonselTab || 'missions');
    stateManager.setInputState(INPUT_STATES.MODAL);

    try {
      await this.ensureMissionsLoaded();
    } catch (err) {
      console.warn('[UIManager] Gagal memuat daftar misi:', err);
    }
    this.renderPonselMissions();
    this.renderPonselGossip();
  }

  switchPonselTab(tabName) {
    this.activePonselTab = tabName === 'gossip' ? 'gossip' : 'missions';
    const isMissions = this.activePonselTab === 'missions';

    this.els.tabBtnMissions.classList.toggle('is-active', isMissions);
    this.els.tabBtnGossip.classList.toggle('is-active', !isMissions);
    this.els.tabBtnMissions.setAttribute('aria-selected', String(isMissions));
    this.els.tabBtnGossip.setAttribute('aria-selected', String(!isMissions));

    this.els.tabPanelMissions.classList.toggle('is-hidden', !isMissions);
    this.els.tabPanelGossip.classList.toggle('is-hidden', isMissions);
  }

  async ensureMissionsLoaded() {
    if (this.missionsData) return this.missionsData;
    const response = await fetch('data/missions.json');
    if (!response.ok) {
      throw new Error(`Gagal memuat data misi: data/missions.json (${response.status})`);
    }
    this.missionsData = await response.json();
    return this.missionsData;
  }

  renderPonselMissions() {
    const container = this.els.missionsList;
    if (!container) return;

    const state = stateManager.getState();
    const missions = Object.entries(this.missionsData || {});

    // Aturan carry-over: tampil jika mission.day <= state.day dan belum ada di completedMissions
    const activeMissions = missions
      .filter(([id, mission]) => mission.day <= state.day && !state.completedMissions.includes(id))
      .sort((a, b) => a[1].day - b[1].day);

    container.innerHTML = '';

    if (activeMissions.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'prabu-empty-state';
      empty.textContent =
        'Semua kasus aktif hingga hari ini sudah beres! Kamu bisa keliling cari sampah atau langsung Akhiri Patroli.';
      container.appendChild(empty);
      return;
    }

    for (const [, mission] of activeMissions) {
      const card = document.createElement('article');
      card.className = 'prabu-mission-card';

      const severity = (mission.severity || 'RINGAN').toUpperCase();
      const severityClass =
        severity === 'BERAT' ? 'is-berat' : severity === 'SEDANG' ? 'is-sedang' : 'is-ringan';
      const isCarryOver = mission.day < state.day;
      const areaLabel = MAP_AREA_LABELS[mission.map] || mission.map;

      card.innerHTML = `
        <div class="prabu-mission-head">
          <h3 class="prabu-mission-title"></h3>
          <div class="prabu-mission-badges">
            ${isCarryOver ? '<span class="prabu-badge is-carryover">Carry-Over</span>' : ''}
            <span class="prabu-badge ${severityClass}">${severity}</span>
          </div>
        </div>
        <div class="prabu-mission-meta"></div>
        <p class="prabu-mission-desc"></p>
      `;

      card.querySelector('.prabu-mission-title').textContent = mission.title;
      card.querySelector('.prabu-mission-meta').textContent = `Hari ke-${mission.day} • Lokasi: ${areaLabel}`;
      card.querySelector('.prabu-mission-desc').textContent = mission.description;

      container.appendChild(card);
    }
  }

  renderPonselGossip() {
    const container = this.els.gossipList;
    if (!container) return;

    const state = stateManager.getState();
    const { day, worldFlags, stats } = state;
    const gossips = [];

    if (!worldFlags.gerobak_tertib) {
      gossips.push({
        author: 'Bu Kantin (Grup WA Sepoeltura)',
        text: 'Katanya depan gerbang Jl. Bendungan Melayu macet gara-gara gerobak Bang Udin. Coba ajak ngobrol santai atau adu pantun, jangan langsung dimarahin ya!'
      });
    } else {
      gossips.push({
        author: 'Bang Udin (Cilok)',
        text: 'Makasih ya dek Prabu! Sejak pindah ke pinggir jalan, pembeli malah makin gampang mampir tanpa bikin macet gerbang.'
      });
    }

    if (day >= 2) {
      gossips.push(
        worldFlags.tembok_bersih
          ? {
              author: 'Raka (Anak Tongkrongan)',
              text: 'Mural baru di tembok Hutan Jati udah difoto anak-anak buat story IG. Keren juga ide lu bro.'
            }
          : {
              author: 'Info Piket Hutan Jati',
              text: 'Ada yang lihat Raka lagi galau bawa pilox di area Hutan Jati SMAN 110. Coba samperin ke Halaman Sekolah!'
            }
      );
    }

    if (day >= 3 && !worldFlags.hoaks_terbongkar) {
      gossips.push({
        author: 'Bu Kantin',
        text: 'Duh dek, anak-anak di Gang Kantin pada panik baca pesan berantai WA soal sekolah sebelah. Cepat bantu lurusin faktanya!'
      });
    }

    if (day >= 5 && !worldFlags.spanduk_rapi) {
      gossips.push({
        author: 'Mas Parkir (Jalur Pasar)',
        text: 'Ada spanduk pinjol liar nutupin rambu lalu lintas dekat gerbang. Bahaya banget buat motor yang lewat!'
      });
    }

    if (day >= 6) {
      gossips.push({
        author: 'Warga Tugu Selatan',
        text:
          day === 6
            ? 'Situasi mulai agak panas nih, denger-denger ada akun anonim mancing anak tongkrongan kumpul besok.'
            : 'Hari ke-7! Ujung Jl. Bendungan Melayu lagi rame, pastikan koordinasi yang tepat kalau ada rombongan luar!'
      });
    }

    gossips.push({
      author: 'Catatan Pak Komandan',
      text:
        stats.emosi_komandan >= 70
          ? 'Darah tinggi saya lagi naik! Jangan panggil Satpol PP buat urusan receh atau salah pencet telepon darurat!'
          : 'Ingat pesan saya: utamakan mediasi humanis. Tombol darurat Satpol PP cukup buat kasus berat atau penertiban resmi.'
    });

    container.innerHTML = '';
    for (const item of gossips) {
      const card = document.createElement('article');
      card.className = 'prabu-gossip-card';
      card.innerHTML = `
        <div class="prabu-gossip-author"></div>
        <p class="prabu-gossip-text"></p>
      `;
      card.querySelector('.prabu-gossip-author').textContent = item.author;
      card.querySelector('.prabu-gossip-text').textContent = item.text;
      container.appendChild(card);
    }
  }

  async handleCallKomandanClick() {
    if (typeof this.registeredHooks.onCallKomandan === 'function') {
      this.registeredHooks.onCallKomandan();
      return;
    }

    try {
      await this.ensureMissionsLoaded();
    } catch (err) {
      console.warn('[UIManager] Gagal mengecek misi aktif:', err);
    }

    const state = stateManager.getState();
    const activeMissions = Object.entries(this.missionsData || {}).filter(
      ([id, mission]) => mission.day <= state.day && !state.completedMissions.includes(id)
    );

    if (activeMissions.length === 0) {
      this.activeModalType = null;
      await this.openDialogue('komandan_salah_sambung');
      return;
    }

    if (this.els.ponselFeedback) {
      const [, firstMission] = activeMissions[0];
      this.els.ponselFeedback.textContent = `Masih ada kasus aktif (${firstMission.title}). Temui NPC terkait untuk penanganan atau panggil backup!`;
      this.els.ponselFeedback.classList.remove('is-hidden');
    }
  }

  /**
   * Memainkan efek visual kilatan sirine merah-biru singkat (Plan 3.2),
   * tanpa menghitung perubahan stat apa pun di kode JS.
   */
  playSirenEffect(durationMs = 950, onDone) {
    audioManager.playSfx('sfx_sirene');
    if (!this.els.sirenOverlay) {
      if (typeof onDone === 'function') onDone();
      return;
    }

    this.els.sirenOverlay.classList.add('is-active');
    setTimeout(() => {
      if (this.els.sirenOverlay) {
        this.els.sirenOverlay.classList.remove('is-active');
      }
      if (typeof onDone === 'function') {
        onDone();
      }
    }, durationMs);
  }

  showTeguranKerasNotice() {
    if (!this.els.teguranToast) return;
    this.els.teguranToast.textContent =
      '⚠️ TEGURAN KERAS PAK KOMANDAN! Emosi mencapai 100 — Max Energi besok dipotong jadi 70!';
    this.els.teguranToast.classList.add('is-visible');

    if (this.teguranTimer) {
      clearTimeout(this.teguranTimer);
    }
    this.teguranTimer = setTimeout(() => {
      if (this.els.teguranToast) {
        this.els.teguranToast.classList.remove('is-visible');
      }
    }, 4200);
  }

  closePonselModal() {
    if (stateManager.getInputState() === INPUT_STATES.MODAL && this.activeModalType === 'ponsel') {
      this.activeModalType = null;
      stateManager.setInputState(INPUT_STATES.EXPLORE);
    }
  }

  openDailyRecap(reason = 'manual') {
    if (stateManager.isFinalDay()) {
      this.openEndingModal(reason);
      return;
    }

    const state = stateManager.getState();
    const reasonLabels = {
      time_up: 'Waktu Patroli Hari Ini Habis (Sore Berakhir)',
      low_energy: 'Energi Habis! Waktunya Istirahat',
      pos_jaga: 'Akhiri Patroli via Pos Jaga',
      manual_ponsel: 'Akhiri Patroli via Ponsel Prabu'
    };

    this.activeModalType = 'recap';
    this.els.modalCard.classList.add('is-hidden');
    if (this.els.endingCard) this.els.endingCard.classList.add('is-hidden');
    this.els.recapCard.classList.remove('is-hidden');

    this.els.recapTitle.textContent = `Laporan Prabu — Hari ke-${state.day}`;
    this.els.recapReason.textContent = reasonLabels[reason] || 'Patroli Hari Ini Selesai';
    this.els.recapSocial.textContent = `${state.stats.ketertiban} / ${state.stats.respek_warga}`;
    this.els.recapEmosi.textContent = String(state.stats.emosi_komandan);
    this.els.recapMissions.textContent = String(state.completedMissions.length);
    this.els.recapSideTasks.textContent = String(state.dailySideTasksDone.length);

    const nextCooldown = Math.max(0, (state.backupCooldown || 0) - 1);
    this.els.recapCooldown.textContent =
      nextCooldown > 0
        ? `Backup Satpol PP: Masih cooldown (${nextCooldown} hari tersisa).`
        : 'Backup Satpol PP: Siap digunakan esok hari.';

    this.els.recapKomandanAlert.classList.toggle('is-hidden', state.stats.emosi_komandan < 100);
    this.els.btnNextDay.textContent = `Lanjut ke Hari ke-${state.day + 1}`;

    stateManager.setInputState(INPUT_STATES.MODAL);
  }

  confirmNextDay() {
    if (this.activeModalType !== 'recap') return;
    this.activeModalType = null;
    stateManager.advanceToNextDay();
    stateManager.setInputState(INPUT_STATES.EXPLORE);
  }

  openEndingModal(_reason = 'day7_complete') {
    const state = stateManager.getState();
    const ending = stateManager.evaluateEnding();

    this.activeModalType = 'ending';
    this.els.modalCard.classList.add('is-hidden');
    this.els.recapCard.classList.add('is-hidden');
    this.els.endingCard.classList.remove('is-hidden');

    this.els.endingTitle.textContent = ending.title;
    this.els.endingBadge.textContent = ending.badge;
    this.els.endingBadge.className = `ending-badge-pill ${ending.tone}`;
    this.els.endingStory.textContent = ending.description;
    this.els.endingKetertiban.textContent = String(state.stats.ketertiban);
    this.els.endingRespek.textContent = String(state.stats.respek_warga);
    this.els.endingEmosi.textContent = String(state.stats.emosi_komandan);
    this.els.endingMissions.textContent = `${state.completedMissions.length} / 7`;

    stateManager.setInputState(INPUT_STATES.MODAL);
  }

  handleReturnToMenu() {
    if (this.activeModalType !== 'ending') return;
    this.activeModalType = null;
    this.els.endingCard.classList.add('is-hidden');
    stateManager.setInputState(INPUT_STATES.EXPLORE);

    if (typeof this.registeredHooks.onReturnToMenu === 'function') {
      this.registeredHooks.onReturnToMenu();
    }
  }

  setHudVisible(visible) {
    if (!this.initialized || !this.els.topbar) return;
    this.els.topbar.style.display = visible ? '' : 'none';
    if (!visible) {
      this.activeModalType = null;
      stateManager.setInputState(INPUT_STATES.EXPLORE);
    }
  }

  handleStateEvent(event) {
    const { type, payload } = event;

    if (type === 'inputState') {
      this.syncInputStateUI();
      return;
    }

    if (type === 'stats') {
      this.syncStats();
      if (payload && payload.deltas) {
        for (const [statKey, delta] of Object.entries(payload.deltas)) {
          this.showStatDelta(statKey, delta);
        }
      }
      return;
    }

    if (type === 'time') {
      this.syncTime();
      if (this.activeModalType === 'ponsel') {
        this.renderPonselMissions();
        this.renderPonselGossip();
      }
      return;
    }

    if (type === 'mission' || type === 'flag') {
      if (this.activeModalType === 'ponsel') {
        this.renderPonselMissions();
        this.renderPonselGossip();
      }
      return;
    }

    if (type === 'teguranKeras') {
      this.showTeguranKerasNotice();
      return;
    }

    if (type === 'load' || type === 'reset') {
      this.syncAll();
    }
  }

  syncAll() {
    this.syncTime();
    this.syncStats();
    this.syncInputStateUI();
  }

  syncTime() {
    const { day, timeSlot } = stateManager.getState();
    this.els.day.textContent = `Hari ke-${day}`;
    this.els.timeSlot.textContent = timeSlot;

    this.els.timeSlot.classList.remove('is-pagi', 'is-siang', 'is-sore');
    if (timeSlot === TIME_SLOTS.PAGI) {
      this.els.timeSlot.classList.add('is-pagi');
    } else if (timeSlot === TIME_SLOTS.SIANG) {
      this.els.timeSlot.classList.add('is-siang');
    } else {
      this.els.timeSlot.classList.add('is-sore');
    }
  }

  syncStats() {
    const { stats } = stateManager.getState();
    const pct = stats.maxEnergi > 0 ? Math.round((stats.energi / stats.maxEnergi) * 100) : 0;

    this.els.energyFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    this.els.energyValue.textContent = `${stats.energi}/${stats.maxEnergi}`;
    this.els.energyTrack.setAttribute('aria-valuenow', String(stats.energi));
    this.els.energyTrack.setAttribute('aria-valuemax', String(stats.maxEnergi));
    this.els.energyPill.classList.toggle('is-low', pct <= 25);

    this.els.statValues.ketertiban.textContent = String(stats.ketertiban);
    this.els.statValues.respek_warga.textContent = String(stats.respek_warga);
    this.els.statValues.emosi_komandan.textContent = String(stats.emosi_komandan);

    this.syncModalSummary();
  }

  syncModalSummary() {
    const { day, timeSlot, stats } = stateManager.getState();
    if (!this.els.summaryTime) return;
    this.els.summaryTime.textContent = `Hari ke-${day} • ${timeSlot}`;
    this.els.summaryEnergy.textContent = `${stats.energi} / ${stats.maxEnergi}`;
    this.els.summarySocial.textContent = `${stats.ketertiban} / ${stats.respek_warga}`;
    this.els.summaryEmosi.textContent = String(stats.emosi_komandan);
  }

  syncInputStateUI() {
    const current = stateManager.getInputState();
    const isLocked = current !== INPUT_STATES.EXPLORE;

    this.els.blocker.classList.toggle('is-active', isLocked);
    this.els.dialogueOverlay.classList.toggle('is-open', current === INPUT_STATES.DIALOGUE);
    this.els.modalBackdrop.classList.toggle('is-open', current === INPUT_STATES.MODAL);

    if (current === INPUT_STATES.MODAL) {
      this.syncModalSummary();
    }
  }

  /**
   * Mendaftarkan hook global untuk aksi dialog (start_minigame, call_backup).
   */
  registerDialogueHooks(hooks = {}) {
    this.registeredHooks = { ...this.registeredHooks, ...hooks };
  }

  async ensureDialoguesLoaded() {
    if (this.dialoguesData) return this.dialoguesData;
    const response = await fetch('data/dialogues.json');
    if (!response.ok) {
      throw new Error(`Gagal memuat data dialog: data/dialogues.json (${response.status})`);
    }
    this.dialoguesData = await response.json();
    return this.dialoguesData;
  }

  /**
   * Membuka percakapan berdasarkan ID di data/dialogues.json dan mengunci inputState ke DIALOGUE.
   */
  async openDialogue(dialogueId, hooks = {}) {
    const allDialogues = await this.ensureDialoguesLoaded();
    const dialogue = allDialogues[dialogueId];
    if (!dialogue || !dialogue.nodes || !dialogue.nodes.start) {
      console.warn(`[UIManager] Dialog tidak ditemukan atau tidak valid: "${dialogueId}"`);
      return false;
    }

    this.dialogueState.activeDialogue = dialogue;
    this.dialogueState.currentNode = null;
    this.dialogueState.hooks = { ...this.registeredHooks, ...hooks };

    stateManager.setInputState(INPUT_STATES.DIALOGUE);
    this.showDialogueNode('start');
    return true;
  }

  /**
   * Menampilkan node dialog tertentu serta mengeksekusi effects/setFlag/completeMission di level node.
   */
  showDialogueNode(nodeId) {
    const dialogue = this.dialogueState.activeDialogue;
    if (!dialogue || !dialogue.nodes || !dialogue.nodes[nodeId]) {
      this.closeDialogue();
      return;
    }

    const node = dialogue.nodes[nodeId];
    this.dialogueState.currentNode = node;

    // 1. Eksekusi efek 100% seragam di level node (bukan di choice)
    if (node.effects) {
      stateManager.applyEffects(node.effects);
    }
    if (node.setFlag) {
      stateManager.setWorldFlag(node.setFlag, true);
    }
    if (node.completeMission) {
      stateManager.completeMission(node.completeMission);
    }

    // 2. Render pembicara & potret dengan 4 enum ekspresi valid
    const expr = VALID_EXPRESSIONS.has(node.expression) ? node.expression : EXPRESSIONS.NETRAL;
    const exprMeta = EXPRESSION_META[expr];
    const portraitId = node.portrait || 'bang_udin';

    this.els.dialogueSpeaker.textContent = node.speaker || 'Warga';
    this.els.portraitAvatar.setAttribute('data-character', portraitId);
    this.els.portraitAvatar.className = `portrait-avatar expr-${expr}`;
    this.els.portraitInitials.textContent = PORTRAIT_INITIALS[portraitId] || 'PR';
    this.els.exprBadge.textContent = exprMeta.emoji;
    this.els.exprLabel.textContent = exprMeta.label;
    this.updatePortraitImage(portraitId, expr, node.speaker || portraitId);

    // 3. Sembunyikan pilihan & hint sampai efek typewriter selesai
    this.els.dialogueChoices.innerHTML = '';
    this.els.dialogueChoices.classList.add('is-hidden');
    this.els.dialogueHint.classList.add('is-hidden');

    this.startTypewriter(node.text || '');
  }

  updatePortraitImage(portraitId, expr, speakerName) {
    const imgEl = this.els.portraitImg;
    const initialsEl = this.els.portraitInitials;
    if (!imgEl || !initialsEl) return;

    if (!USE_REAL_ASSETS) {
      imgEl.classList.add('is-hidden');
      initialsEl.classList.remove('is-hidden');
      return;
    }

    const basePath = ASSET_MANIFEST.portraits?.[portraitId] || `assets/portraits/${portraitId}`;
    const src = `${basePath}_${expr}.png`;

    imgEl.onload = () => {
      imgEl.classList.remove('is-hidden');
      initialsEl.classList.add('is-hidden');
    };
    imgEl.onerror = () => {
      imgEl.classList.add('is-hidden');
      initialsEl.classList.remove('is-hidden');
    };
    imgEl.alt = speakerName;
    imgEl.src = src;
  }

  startTypewriter(text) {
    this.stopTypewriter();
    this.dialogueState.fullText = text;
    this.dialogueState.charIndex = 0;
    this.dialogueState.isTyping = true;
    this.els.dialogueText.textContent = '';

    if (!text) {
      this.finishTypewriter();
      return;
    }

    this.dialogueState.typeTimer = setInterval(() => {
      this.dialogueState.charIndex += 1;
      this.els.dialogueText.textContent = this.dialogueState.fullText.slice(0, this.dialogueState.charIndex);
      if (this.dialogueState.charIndex % 3 === 1) {
        audioManager.playSfx('sfx_blip');
      }

      if (this.dialogueState.charIndex >= this.dialogueState.fullText.length) {
        this.finishTypewriter();
      }
    }, 22);
  }

  stopTypewriter() {
    if (this.dialogueState.typeTimer) {
      clearInterval(this.dialogueState.typeTimer);
      this.dialogueState.typeTimer = null;
    }
  }

  finishTypewriter() {
    this.stopTypewriter();
    this.dialogueState.isTyping = false;
    this.els.dialogueText.textContent = this.dialogueState.fullText;

    const node = this.dialogueState.currentNode;
    if (node && Array.isArray(node.choices) && node.choices.length > 0) {
      this.renderChoices(node.choices);
    } else {
      this.els.dialogueHint.classList.remove('is-hidden');
    }
  }

  renderChoices(choices) {
    const container = this.els.dialogueChoices;
    container.innerHTML = '';
    const { backupCooldown } = stateManager.getState();

    for (const choice of choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dialogue-choice-btn';

      const isBackup = choice.action && choice.action.type === 'call_backup';
      const isDisabled = isBackup && backupCooldown > 0;
      btn.disabled = isDisabled;

      const labelSpan = document.createElement('span');
      labelSpan.textContent = choice.label;
      btn.appendChild(labelSpan);

      if (isBackup) {
        const tag = document.createElement('span');
        tag.className = 'dialogue-choice-tag';
        tag.textContent = isDisabled ? `Cooldown (${backupCooldown} Hari)` : 'Backup';
        btn.appendChild(tag);
      } else if (choice.action && choice.action.type === 'start_minigame') {
        const tag = document.createElement('span');
        tag.className = 'dialogue-choice-tag';
        tag.textContent = 'Mini-Game';
        btn.appendChild(tag);
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!btn.disabled) {
          this.handleChoiceClick(choice);
        }
      });

      container.appendChild(btn);
    }

    container.classList.remove('is-hidden');
  }

  handleDialogueAdvance() {
    if (this.dialogueState.isTyping) {
      this.finishTypewriter();
      return;
    }

    const node = this.dialogueState.currentNode;
    if (!node) {
      this.closeDialogue();
      return;
    }

    if (Array.isArray(node.choices) && node.choices.length > 0) {
      return;
    }

    if (node.next) {
      this.showDialogueNode(node.next);
    } else {
      this.closeDialogue();
    }
  }

  handleChoiceClick(choice) {
    if (choice.action) {
      const action = choice.action;
      const hooks = this.dialogueState.hooks || {};

      if (action.type === 'call_backup') {
        if (stateManager.getState().backupCooldown > 0) return;
        stateManager.useBackup();

        const completeCallback = (overrideNode) => {
          stateManager.setInputState(INPUT_STATES.DIALOGUE);
          this.showDialogueNode(overrideNode || action.onCompleteNode);
        };

        if (typeof hooks.onCallBackup === 'function') {
          hooks.onCallBackup(action, completeCallback);
        } else {
          completeCallback();
        }
        return;
      }

      if (action.type === 'start_minigame') {
        const onWin = () => {
          stateManager.setInputState(INPUT_STATES.DIALOGUE);
          this.showDialogueNode(action.onWinNode);
        };
        const onLose = () => {
          stateManager.setInputState(INPUT_STATES.DIALOGUE);
          this.showDialogueNode(action.onLoseNode);
        };

        if (typeof hooks.onStartMinigame === 'function') {
          hooks.onStartMinigame(action, { onWin, onLose });
        } else {
          miniGameManager.start(action.game, { onWin, onLose });
        }
        return;
      }
    }

    if (choice.next) {
      this.showDialogueNode(choice.next);
    } else {
      this.closeDialogue();
    }
  }

  closeDialogue() {
    this.stopTypewriter();
    const onEnd = this.dialogueState.hooks?.onDialogueEnd;
    const lastNode = this.dialogueState.currentNode;

    this.dialogueState.activeDialogue = null;
    this.dialogueState.currentNode = null;
    this.dialogueState.hooks = {};
    this.dialogueState.isTyping = false;

    if (stateManager.getInputState() === INPUT_STATES.DIALOGUE) {
      stateManager.setInputState(INPUT_STATES.EXPLORE);
    }

    if (typeof onEnd === 'function') {
      onEnd(lastNode);
    }

    const state = stateManager.getState();
    if (stateManager.isFinalDay() && state.completedMissions.includes('m_klimaks_2')) {
      this.openEndingModal('mission_complete');
    }
  }

  /**
   * Menampilkan animasi angka delta (+10, -5) pada indikator stat terkait.
   */
  showStatDelta(statKey, delta) {
    if (!delta || typeof delta !== 'number') return;
    const container = this.els.statPills[statKey];
    if (!container) return;

    const badge = document.createElement('span');
    const sign = delta > 0 ? '+' : '';
    const isGood = statKey === 'emosi_komandan' ? delta < 0 : delta > 0;

    badge.className = `hud-delta ${isGood ? 'is-positive' : 'is-negative'}`;
    badge.textContent = `${sign}${delta}`;
    container.appendChild(badge);

    const cleanup = () => {
      if (badge.parentNode) {
        badge.remove();
      }
    };

    badge.addEventListener('animationend', cleanup, { once: true });
    setTimeout(cleanup, 1200);
  }
}

export const uiManager = new UIManager();
