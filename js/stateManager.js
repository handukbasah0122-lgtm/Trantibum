import { DAY_DURATION_SECONDS, INPUT_STATES, MAP_IDS, SAVE_KEY, TIME_SLOTS } from './config.js';

const VALID_INPUT_STATES = new Set(Object.values(INPUT_STATES));
const VALID_TIME_SLOTS = new Set(Object.values(TIME_SLOTS));
const VALID_MAP_IDS = new Set(Object.values(MAP_IDS));

/**
 * Membuat struktur awal GameState sesuai kontrak MASTER_PRD.md (Bagian 2.3 A).
 */
export function createInitialState() {
  return {
    day: 1,
    timeSlot: TIME_SLOTS.PAGI,
    timeSeconds: 0,
    inputState: INPUT_STATES.EXPLORE,
    currentMap: MAP_IDS.GERBANG,
    playerTile: { tx: 10, ty: 7 },
    stats: {
      energi: 100,
      maxEnergi: 100,
      ketertiban: 40,
      respek_warga: 50,
      emosi_komandan: 10
    },
    backupCooldown: 0,
    completedMissions: [],
    dailySideTasksDone: [],
    worldFlags: {
      gerobak_tertib: false,
      tembok_bersih: false,
      hoaks_terbongkar: false,
      geng_bolos_insaf: false,
      spanduk_rapi: false,
      provokasi_redam: false,
      konflik_damai: false
    }
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Pengelola state global, state machine inputState, stat life-sim, dan save/load.
 */
class StateManager {
  constructor() {
    this.state = createInitialState();
    this.listeners = new Set();
  }

  getState() {
    return this.state;
  }

  getInputState() {
    return this.state.inputState;
  }

  isExploreMode() {
    return this.state.inputState === INPUT_STATES.EXPLORE;
  }

  /**
   * Mendaftarkan listener perubahan state.
   * Mengembalikan fungsi unsubscribe.
   */
  subscribe(listener) {
    if (typeof listener !== 'function') {
      return () => {};
    }
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(type, payload = {}) {
    for (const listener of this.listeners) {
      listener({ type, state: this.state, payload });
    }
  }

  /**
   * Mengubah inputState global ("EXPLORE", "DIALOGUE", "MINIGAME", "MODAL").
   * Saat bukan "EXPLORE", kontrol, gerak player, dan timer harian otomatis pause.
   */
  setInputState(nextState) {
    if (!VALID_INPUT_STATES.has(nextState)) {
      console.warn(`[StateManager] inputState tidak valid: "${nextState}"`);
      return false;
    }

    const prev = this.state.inputState;
    if (prev === nextState) {
      return true;
    }

    this.state.inputState = nextState;
    this.emit('inputState', { prev, current: nextState });
    return true;
  }

  /**
   * Menerapkan perubahan stat (effects) sekaligus menghitung delta aktual
   * untuk animasi HUD (+10, -5).
   */
  applyEffects(effects = {}) {
    if (!effects || typeof effects !== 'object') {
      return {};
    }

    const stats = this.state.stats;
    const deltas = {};

    if (typeof effects.maxEnergi === 'number' && effects.maxEnergi !== 0) {
      const prevMax = stats.maxEnergi;
      stats.maxEnergi = clamp(prevMax + effects.maxEnergi, 10, 100);
      stats.energi = clamp(stats.energi, 0, stats.maxEnergi);
      if (stats.maxEnergi !== prevMax) {
        deltas.maxEnergi = stats.maxEnergi - prevMax;
      }
    }

    const statBounds = {
      energi: [0, stats.maxEnergi],
      ketertiban: [0, 100],
      respek_warga: [0, 100],
      emosi_komandan: [0, 100]
    };

    const prevEmosi = stats.emosi_komandan;
    for (const [key, [min, max]] of Object.entries(statBounds)) {
      const amount = effects[key];
      if (typeof amount !== 'number' || amount === 0) continue;

      const prevVal = stats[key];
      const nextVal = clamp(prevVal + amount, min, max);
      stats[key] = nextVal;

      const actualDelta = nextVal - prevVal;
      if (actualDelta !== 0) {
        deltas[key] = actualDelta;
      }
    }

    if (Object.keys(deltas).length > 0) {
      this.emit('stats', { deltas, stats: { ...stats } });
      if (prevEmosi < 100 && stats.emosi_komandan >= 100) {
        this.emit('teguranKeras', { emosi_komandan: stats.emosi_komandan });
      }
      this.saveGame();
    }

    return deltas;
  }

  applyStatDelta(statKey, delta) {
    return this.applyEffects({ [statKey]: delta });
  }

  /**
   * Memajukan timer waktu harian hanya ketika inputState === "EXPLORE".
   * Mengembalikan { dayEnded: boolean } saat durasi hari mencapai DAY_DURATION_SECONDS.
   */
  tickTime(deltaSeconds) {
    if (!this.isExploreMode()) {
      return { dayEnded: false };
    }
    if (typeof deltaSeconds !== 'number' || deltaSeconds <= 0) {
      return { dayEnded: false };
    }

    this.state.timeSeconds += deltaSeconds;
    const progress = this.state.timeSeconds / DAY_DURATION_SECONDS;

    let nextSlot = TIME_SLOTS.PAGI;
    if (progress >= 2 / 3) {
      nextSlot = TIME_SLOTS.SORE;
    } else if (progress >= 1 / 3) {
      nextSlot = TIME_SLOTS.SIANG;
    }

    if (nextSlot !== this.state.timeSlot) {
      this.setTimeSlot(nextSlot);
    }

    return {
      dayEnded: this.state.timeSeconds >= DAY_DURATION_SECONDS
    };
  }

  setTimeSlot(slot) {
    if (!VALID_TIME_SLOTS.has(slot)) {
      console.warn(`[StateManager] timeSlot tidak valid: "${slot}"`);
      return false;
    }
    if (this.state.timeSlot === slot) return true;
    this.state.timeSlot = slot;
    this.emit('time', { day: this.state.day, timeSlot: this.state.timeSlot });
    this.saveGame();
    return true;
  }

  setDay(day) {
    const nextDay = Math.max(1, Math.floor(Number(day) || 1));
    this.state.day = nextDay;
    this.emit('time', { day: this.state.day, timeSlot: this.state.timeSlot });
    this.saveGame();
  }

  setCurrentMap(mapId, playerTile = null) {
    if (VALID_MAP_IDS.has(mapId)) {
      this.state.currentMap = mapId;
    }
    if (playerTile && typeof playerTile.tx === 'number' && typeof playerTile.ty === 'number') {
      this.state.playerTile = { tx: playerTile.tx, ty: playerTile.ty };
    }
    this.emit('map', {
      currentMap: this.state.currentMap,
      playerTile: this.state.playerTile
    });
    this.saveGame();
  }

  setWorldFlag(flagKey, value = true) {
    if (!flagKey) return;
    this.state.worldFlags[flagKey] = Boolean(value);
    this.emit('flag', { key: flagKey, value: this.state.worldFlags[flagKey] });
    this.saveGame();
  }

  completeMission(missionId) {
    if (!missionId) return;
    if (!this.state.completedMissions.includes(missionId)) {
      this.state.completedMissions.push(missionId);
      this.emit('mission', { missionId });
      this.saveGame();
    }
  }

  markSideTaskDone(taskId) {
    if (!taskId) return;
    if (!this.state.dailySideTasksDone.includes(taskId)) {
      this.state.dailySideTasksDone.push(taskId);
      this.saveGame();
    }
  }

  useBackup() {
    this.state.backupCooldown = 1;
    this.emit('backup', { backupCooldown: this.state.backupCooldown });
    this.saveGame();
  }

  /**
   * Berpindah ke hari berikutnya dari Rekap Harian:
   * - kurangi backupCooldown sebesar 1 (minimum 0)
   * - reset dailySideTasksDone menjadi []
   * - pulihkan energi ke maxEnergi (70 jika emosi_komandan >= 100, else 100)
   * - auto-save ke localStorage
   */
  advanceToNextDay() {
    this.state.day += 1;
    this.state.timeSlot = TIME_SLOTS.PAGI;
    this.state.timeSeconds = 0;
    this.state.backupCooldown = Math.max(0, (this.state.backupCooldown || 0) - 1);
    this.state.dailySideTasksDone = [];

    const kenaTeguran = this.state.stats.emosi_komandan >= 100;
    this.state.stats.maxEnergi = kenaTeguran ? 70 : 100;
    this.state.stats.energi = this.state.stats.maxEnergi;
    if (kenaTeguran) {
      this.state.stats.emosi_komandan = 50;
    }

    this.state.currentMap = MAP_IDS.GERBANG;
    this.state.playerTile = { tx: 10, ty: 7 };

    this.saveGame();
    this.emit('time', { day: this.state.day, timeSlot: this.state.timeSlot });
    this.emit('stats', { deltas: {}, stats: { ...this.state.stats } });
    this.emit('dayAdvanced', { day: this.state.day });
  }

  saveGame() {
    try {
      const snapshot = {
        ...this.state,
        inputState: INPUT_STATES.EXPLORE
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
      return true;
    } catch (err) {
      console.warn('[StateManager] Gagal menyimpan ke localStorage:', err);
      return false;
    }
  }

  loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;

      const parsed = JSON.parse(raw);
      const base = createInitialState();

      this.state = {
        ...base,
        ...parsed,
        inputState: INPUT_STATES.EXPLORE,
        playerTile: { ...base.playerTile, ...(parsed.playerTile || {}) },
        stats: { ...base.stats, ...(parsed.stats || {}) },
        worldFlags: { ...base.worldFlags, ...(parsed.worldFlags || {}) },
        completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
        dailySideTasksDone: Array.isArray(parsed.dailySideTasksDone) ? parsed.dailySideTasksDone : []
      };

      this.emit('load', {});
      return true;
    } catch (err) {
      console.warn('[StateManager] Gagal memuat save dari localStorage:', err);
      return false;
    }
  }

  isFinalDay() {
    return this.state.day >= 7;
  }

  /**
   * Evaluasi 3 Ending utama di akhir Hari ke-7 (Plan 4.2):
   * 1. Duta Legendaris: ketertiban >= 75 && respek_warga >= 70
   * 2. Si Paling Cepu: ketertiban >= 75 && respek_warga < 70
   * 3. Kelurahan Chaos: ketertiban < 75
   */
  evaluateEnding() {
    const { ketertiban, respek_warga } = this.state.stats;

    if (ketertiban >= 75 && respek_warga >= 70) {
      return {
        id: 'duta_legendaris',
        tone: 'is-good',
        badge: 'Ending A • Terbaik',
        title: 'Duta Legendaris',
        description:
          'Luar biasa. Dalam 7 hari, kamu berhasil bikin lingkungan SMAN 110 dan Jl. Bendungan Melayu jadi super tertib tanpa bikin warga maupun temen sekolah jengkel. Bang Udin jualan makin laris di tempat aman, tembok Hutan Jati penuh mural keren, dan Pak Komandan akhirnya bisa tidur nyenyak tanpa minum obat darah tinggi. Kamu resmi jadi Duta Prabu panutan se-Jakarta Utara.'
      };
    }

    if (ketertiban >= 75 && respek_warga < 70) {
      return {
        id: 'si_paling_cepu',
        tone: 'is-neutral',
        badge: 'Ending B • Kaku',
        title: 'Si Paling Cepu',
        description:
          'Lingkungan SMAN 110 dan sekitarnya emang jadi bersih dan tertib banget. Nggak ada gerobak nutup jalan, nggak ada coretan, nggak ada yang berani bolos. Tapi setiap kali kamu lewat kantin, semua orang mendadak diem dan pura-pura sibuk main HP. Kamu sukses menjaga aturan, tapi lupa satu hal penting. Ketertiban bakal jauh lebih awet kalau dibangun pakai empati, bukan rasa takut.'
      };
    }

    return {
      id: 'kelurahan_chaos',
      tone: 'is-bad',
      badge: 'Ending C • Kacau',
      title: 'Kelurahan Chaos',
      description:
        'Waduh, 7 hari patroli berlalu tapi Jl. Bendungan Melayu masih aja rame sama drama. Gerobak masih parkir suka-suka, spanduk liar masih melambai, dan Pak Komandan akhirnya minta cuti panjang buat nenangin pikiran. Jangan menyerah ya, coba main lagi dan atur strategi mediasi serta koordinasi yang lebih pas.'
    };
  }

  hasSave() {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch (_err) {
      return false;
    }
  }

  clearSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (err) {
      console.warn('[StateManager] Gagal menghapus save dari localStorage:', err);
    }
    this.resetGame();
  }

  resetGame() {
    this.state = createInitialState();
    this.emit('reset', {});
  }
}

export const stateManager = new StateManager();
