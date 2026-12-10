import { INPUT_STATES } from './config.js';
import { stateManager } from './stateManager.js';
import { audioManager } from './audioManager.js';

const PANTUN_LINES = [
  'Ke Koja beli ketan, mari tertib demi kenyamanan!',
  'Jalan-jalan ke Bendungan Melayu, gerobak rapi warga pun setuju!',
  'Anak Prabu pantang bikin ricuh, mediasi santai hati pun luluh!'
];

const CLEAN_LABELS = ['Coretan', 'Noda', 'Sampah', 'Spanduk', 'Cat'];

/**
 * Pengelola Mini-Game Modular berbasis HTML Overlay (Plan 3.3).
 * Mengunci inputState ke "MINIGAME" selama permainan berlangsung.
 */
class MiniGameManager {
  constructor() {
    this.overlayEl = null;
    this.isRunning = false;
    this.isFinished = false;
    this.rafId = null;
    this.timerInterval = null;
    this.keyHandler = null;
    this.callbacks = {};
  }

  ensureOverlay() {
    if (this.overlayEl && document.body.contains(this.overlayEl)) {
      return this.overlayEl;
    }

    const parent = document.getElementById('ui-overlay') || document.body;
    const existing = document.getElementById('minigame-overlay');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'minigame-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });

    parent.appendChild(el);
    this.overlayEl = el;
    return el;
  }

  /**
   * Memulai mini-game ("adu_pantun" atau "bersih_tata").
   */
  start(gameKey, callbacks = {}) {
    this.cleanupTimers();
    this.callbacks = callbacks;
    this.isRunning = true;
    this.isFinished = false;

    stateManager.setInputState(INPUT_STATES.MINIGAME);
    const overlay = this.ensureOverlay();
    overlay.classList.add('is-open');

    if (gameKey === 'bersih_tata') {
      this.startBersihTata(overlay);
    } else {
      this.startAduPantun(overlay);
    }
  }

  startAduPantun(overlay) {
    let timeLeft = 20;
    let hits = 0;
    const targetHits = 3;
    let lives = 3;

    let needlePos = 10;
    let direction = 1;
    let zoneStart = 38;
    const zoneWidth = 24;
    let lastTs = performance.now();

    overlay.innerHTML = `
      <div class="mg-card">
        <div class="mg-header">
          <h2 class="mg-title">Adu Pantun &amp; Mediasi</h2>
          <div class="mg-stats">
            <span class="mg-pill" id="mg-lives-pill">Nyawa: 3</span>
            <span class="mg-pill is-timer" id="mg-timer-pill">20s</span>
          </div>
        </div>
        <div class="mg-body">
          <p class="mg-instruction">
            Ketuk <strong>Lontarkan Pantun!</strong> (atau tekan Spasi) tepat saat jarum berada di <strong>zona hijau</strong> sebanyak 3 kali!
          </p>
          <div class="mg-pantun-quote" id="mg-pantun-quote">Siapkan rima terbaikmu, Duta Prabu...</div>
          <div class="mg-timing-track">
            <div class="mg-timing-zone" id="mg-timing-zone"></div>
            <div class="mg-timing-needle" id="mg-timing-needle"></div>
          </div>
          <div class="mg-pantun-progress" id="mg-pantun-progress">
            <span class="mg-dot"></span>
            <span class="mg-dot"></span>
            <span class="mg-dot"></span>
          </div>
          <button type="button" class="mg-action-btn" id="mg-btn-pantun">Lontarkan Pantun!</button>
          <div class="mg-result-banner is-hidden" id="mg-result-banner"></div>
        </div>
      </div>
    `;

    const livesEl = overlay.querySelector('#mg-lives-pill');
    const timerEl = overlay.querySelector('#mg-timer-pill');
    const quoteEl = overlay.querySelector('#mg-pantun-quote');
    const zoneEl = overlay.querySelector('#mg-timing-zone');
    const needleEl = overlay.querySelector('#mg-timing-needle');
    const dots = overlay.querySelectorAll('.mg-dot');
    const btnPantun = overlay.querySelector('#mg-btn-pantun');
    const resultEl = overlay.querySelector('#mg-result-banner');

    const randomizeZone = () => {
      zoneStart = 12 + Math.floor(Math.random() * (88 - zoneWidth - 12));
      zoneEl.style.left = `${zoneStart}%`;
      zoneEl.style.width = `${zoneWidth}%`;
    };
    randomizeZone();

    const triggerHitCheck = () => {
      if (!this.isRunning || this.isFinished) return;

      const inZone = needlePos >= zoneStart && needlePos <= zoneStart + zoneWidth;
      if (inZone) {
        if (dots[hits]) dots[hits].classList.add('is-hit');
        quoteEl.textContent = `"${PANTUN_LINES[hits % PANTUN_LINES.length]}"`;
        hits += 1;

        if (hits >= targetHits) {
          this.finish(true, resultEl, 'Pantun jitu! Warga langsung luluh!');
          return;
        }
        randomizeZone();
      } else {
        lives -= 1;
        livesEl.textContent = `Nyawa: ${lives}`;
        quoteEl.textContent = 'Waduh, rimanya meleset! Fokus ke zona hijau!';
        if (lives <= 0) {
          this.finish(false, resultEl, 'Nyawa habis! Mediasi belum berhasil.');
        }
      }
    };

    btnPantun.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      triggerHitCheck();
    });

    this.keyHandler = (e) => {
      if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
        e.preventDefault();
        triggerHitCheck();
      }
    };
    window.addEventListener('keydown', this.keyHandler);

    const step = (now) => {
      if (!this.isRunning || this.isFinished) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const speed = 95 + hits * 18;
      needlePos += direction * speed * dt;
      if (needlePos >= 98) {
        needlePos = 98;
        direction = -1;
      } else if (needlePos <= 2) {
        needlePos = 2;
        direction = 1;
      }
      needleEl.style.left = `${needlePos}%`;
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);

    this.timerInterval = setInterval(() => {
      if (!this.isRunning || this.isFinished) return;
      timeLeft -= 1;
      timerEl.textContent = `${timeLeft}s`;
      timerEl.classList.toggle('is-urgent', timeLeft <= 5);

      if (timeLeft <= 0) {
        this.finish(false, resultEl, 'Waktu habis! Coba atur timing lagi.');
      }
    }, 1000);
  }

  startBersihTata(overlay) {
    let timeLeft = 16;
    const totalSpots = 8;
    let cleaned = 0;
    let isSwiping = false;

    overlay.innerHTML = `
      <div class="mg-card">
        <div class="mg-header">
          <h2 class="mg-title">Aksi Bersih &amp; Tata</h2>
          <div class="mg-stats">
            <span class="mg-pill" id="mg-clean-count">0 / ${totalSpots}</span>
            <span class="mg-pill is-timer" id="mg-timer-pill">${timeLeft}s</span>
          </div>
        </div>
        <div class="mg-body">
          <p class="mg-instruction">
            <strong>Tap atau usap cepat</strong> seluruh coretan &amp; gangguan sebelum waktu habis!
          </p>
          <div class="mg-clean-board" id="mg-clean-board"></div>
          <div class="mg-result-banner is-hidden" id="mg-result-banner"></div>
        </div>
      </div>
    `;

    const countEl = overlay.querySelector('#mg-clean-count');
    const timerEl = overlay.querySelector('#mg-timer-pill');
    const boardEl = overlay.querySelector('#mg-clean-board');
    const resultEl = overlay.querySelector('#mg-result-banner');

    // Sebar 8 target dalam grid 4x2 dengan sedikit variasi acak agar tidak saling bertumpuk
    for (let i = 0; i < totalSpots; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const leftPct = 14 + col * 24 + (Math.random() * 6 - 3);
      const topPct = 28 + row * 44 + (Math.random() * 8 - 4);

      const spot = document.createElement('button');
      spot.type = 'button';
      spot.className = 'mg-clean-spot';
      spot.style.left = `${leftPct}%`;
      spot.style.top = `${topPct}%`;
      spot.textContent = CLEAN_LABELS[i % CLEAN_LABELS.length];
      boardEl.appendChild(spot);
    }

    const cleanSpot = (target) => {
      if (!this.isRunning || this.isFinished) return;
      if (!target || !target.classList.contains('mg-clean-spot') || target.classList.contains('is-cleaned')) {
        return;
      }
      target.classList.add('is-cleaned');
      cleaned += 1;
      countEl.textContent = `${cleaned} / ${totalSpots}`;

      if (cleaned >= totalSpots) {
        this.finish(true, resultEl, 'Kinclong! Area kembali bersih & tertata!');
      }
    };

    boardEl.addEventListener('pointerdown', (e) => {
      isSwiping = true;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      cleanSpot(el);
    });

    boardEl.addEventListener('pointermove', (e) => {
      if (!isSwiping) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      cleanSpot(el);
    });

    const stopSwipe = () => {
      isSwiping = false;
    };
    boardEl.addEventListener('pointerup', stopSwipe);
    boardEl.addEventListener('pointercancel', stopSwipe);
    boardEl.addEventListener('pointerleave', stopSwipe);

    this.timerInterval = setInterval(() => {
      if (!this.isRunning || this.isFinished) return;
      timeLeft -= 1;
      timerEl.textContent = `${timeLeft}s`;
      timerEl.classList.toggle('is-urgent', timeLeft <= 5);

      if (timeLeft <= 0) {
        this.finish(false, resultEl, 'Waktu habis! Masih ada noda tersisa.');
      }
    }, 1000);
  }

  finish(isWin, resultEl, message) {
    if (this.isFinished) return;
    this.isFinished = true;
    this.cleanupTimers();
    audioManager.playSfx(isWin ? 'sfx_win' : 'sfx_lose');

    if (resultEl) {
      resultEl.textContent = message;
      resultEl.classList.remove('is-hidden', 'is-win', 'is-lose');
      resultEl.classList.add(isWin ? 'is-win' : 'is-lose');
    }

    const { onWin, onLose } = this.callbacks;

    setTimeout(() => {
      this.close();
      if (isWin && typeof onWin === 'function') {
        onWin();
      } else if (!isWin && typeof onLose === 'function') {
        onLose();
      }
    }, 850);
  }

  cleanupTimers() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timerInterval !== null) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.keyHandler) {
      window.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = null;
    }
  }

  close() {
    this.cleanupTimers();
    this.isRunning = false;
    this.isFinished = false;
    this.callbacks = {};

    if (this.overlayEl) {
      this.overlayEl.classList.remove('is-open');
      this.overlayEl.innerHTML = '';
    }
  }
}

export const miniGameManager = new MiniGameManager();
