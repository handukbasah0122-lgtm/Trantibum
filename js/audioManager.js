import { ASSET_MANIFEST } from './assetManifest.js';

const MUTE_STORAGE_KEY = 'trantibum_muted_v1';

const BGM_PATTERNS = {
  bgm_menu: {
    stepMs: 175,
    lead: [523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 659.25, 523.25, 0, 783.99, 880.0, 783.99, 659.25, 587.33, 0],
    bass: [130.81, 130.81, 196.0, 196.0, 146.83, 146.83, 196.0, 196.0, 130.81, 130.81, 164.81, 164.81, 196.0, 196.0, 146.83, 196.0]
  },
  bgm_pagi: {
    stepMs: 195,
    lead: [392.0, 440.0, 523.25, 0, 587.33, 523.25, 440.0, 0, 392.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 0],
    bass: [130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0, 164.81, 0, 196.0, 0, 146.83, 0, 130.81, 0]
  }
};

/**
 * Pengelola Audio penuh (Plan 5.2):
 * Memutar SFX .wav dari assets/audio/ dan synthesizer BGM retro Web Audio API,
 * lengkap dengan auto-unlock AudioContext pada interaksi pertama dan simpan Mute di localStorage.
 */
class AudioManager {
  constructor() {
    this.muted = this.loadMutePreference();
    this.unlocked = false;
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.buffers = new Map();
    this.loadingBuffers = new Map();
    this.currentBgm = null;
    this.bgmTimer = null;
    this.bgmStep = 0;

    this.bindFirstGestureUnlock();
  }

  loadMutePreference() {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  saveMutePreference() {
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // Abaikan jika storage dibatasi di browser privat
    }
  }

  bindFirstGestureUnlock() {
    if (typeof window === 'undefined') return;
    const handler = () => {
      this.unlock();
    };
    window.addEventListener('pointerdown', handler, { once: true, passive: true });
    window.addEventListener('touchstart', handler, { once: true, passive: true });
    window.addEventListener('keydown', handler, { once: true, passive: true });
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.bgmGain = this.ctx.createGain();

    this.sfxGain.gain.value = 0.72;
    this.bgmGain.gain.value = 0.12;
    this.masterGain.gain.value = this.muted ? 0 : 1;

    this.sfxGain.connect(this.masterGain);
    this.bgmGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    this.unlocked = true;
    this.preloadAllSfx();

    if (this.currentBgm && !this.muted && !this.bgmTimer) {
      this.startBgmLoop(this.currentBgm);
    }
    return true;
  }

  preloadAllSfx() {
    for (const [key, path] of Object.entries(ASSET_MANIFEST.audio || {})) {
      if (key.startsWith('sfx_') && path.endsWith('.wav')) {
        this.loadSfxBuffer(key, path);
      }
    }
  }

  loadSfxBuffer(key, path) {
    if (this.buffers.has(key) || this.loadingBuffers.has(key) || !this.ctx) {
      return;
    }

    const promise = fetch(path)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => this.ctx.decodeAudioData(buf))
      .then((decoded) => {
        this.buffers.set(key, decoded);
      })
      .catch(() => {})
      .finally(() => {
        this.loadingBuffers.delete(key);
      });

    this.loadingBuffers.set(key, promise);
  }

  toggleMute() {
    this.muted = !this.muted;
    this.saveMutePreference();

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
    }

    if (this.muted) {
      this.stopBgmLoop();
    } else if (this.currentBgm) {
      this.unlock();
      this.startBgmLoop(this.currentBgm);
    }
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  playBgm(key) {
    const nextKey = key || null;
    if (this.currentBgm === nextKey && this.bgmTimer) {
      return;
    }

    this.currentBgm = nextKey;
    this.stopBgmLoop();

    if (nextKey && !this.muted && this.unlocked) {
      this.startBgmLoop(nextKey);
    }
  }

  startBgmLoop(key) {
    this.stopBgmLoop();
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const pattern = BGM_PATTERNS[key] || BGM_PATTERNS.bgm_pagi;
    this.bgmStep = 0;

    const tick = () => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.bgmStep % pattern.lead.length;
      const leadFreq = pattern.lead[idx];
      const bassFreq = pattern.bass[idx];
      const now = this.ctx.currentTime;

      if (leadFreq > 0) {
        this.triggerSynthNote(leadFreq, 'square', now, 0.13, 0.28);
      }
      if (bassFreq > 0) {
        this.triggerSynthNote(bassFreq, 'triangle', now, 0.16, 0.42);
      }
      this.bgmStep += 1;
    };

    tick();
    this.bgmTimer = setInterval(tick, pattern.stepMs);
  }

  stopBgmLoop() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  triggerSynthNote(freq, type, startTime, duration, volume) {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playSfx(key) {
    if (this.muted) return;
    const mappedKey = key === 'sfx_click' ? 'sfx_blip' : key;
    const ctx = this.ensureContext();

    if (ctx && ctx.state === 'running') {
      const buffer = this.buffers.get(mappedKey);
      if (buffer) {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.sfxGain);
        src.start();
        return;
      }

      const path = ASSET_MANIFEST.audio?.[mappedKey];
      if (path) {
        this.loadSfxBuffer(mappedKey, path);
      }
    }

    const fallbackPath = ASSET_MANIFEST.audio?.[mappedKey];
    if (fallbackPath && typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(fallbackPath);
        audio.volume = 0.55;
        audio.play().catch(() => {});
      } catch {
        // Mode silent aman bila browser memblokir autoplay sebelum interaksi
      }
    }
  }
}

export const audioManager = new AudioManager();
