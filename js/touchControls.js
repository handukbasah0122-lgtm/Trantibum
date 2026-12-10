import { stateManager } from './stateManager.js';

/**
 * Pengendali input gabungan Keyboard (WASD/Arrow + E/Space/Enter)
 * dan Virtual Joystick + 1 Tombol INTERAKSI (HTML fixed overlay).
 */
export class TouchControls {
  constructor() {
    this.enabled = stateManager.isExploreMode();
    this.joyVector = { x: 0, y: 0 };
    this.keys = new Set();
    this.interactQueued = false;
    this.activePointerId = null;
    this.maxRadius = 34;
    this.deadzone = 0.16;

    this.mountDOM();
    this.bindEvents();
    this.setEnabled(stateManager.isExploreMode());

    this.unsubscribeState = stateManager.subscribe((event) => {
      if (event.type === 'inputState' || event.type === 'load' || event.type === 'reset') {
        this.setEnabled(stateManager.isExploreMode());
      }
    });
  }

  mountDOM() {
    const overlay = document.getElementById('ui-overlay') || document.body;

    // Bersihkan jika sudah ada instance sebelumnya
    const existing = document.getElementById('touch-controls');
    if (existing) {
      existing.remove();
    }

    const wrapper = document.createElement('div');
    wrapper.id = 'touch-controls';
    wrapper.innerHTML = `
      <div id="joystick-zone" aria-label="Joystick Gerak">
        <div class="joystick-base">
          <div class="joystick-knob"></div>
        </div>
      </div>
      <button id="btn-interact" type="button" aria-label="Tombol Interaksi">
        INTERAKSI
      </button>
    `;

    overlay.appendChild(wrapper);

    this.containerEl = wrapper;
    this.joystickZoneEl = wrapper.querySelector('#joystick-zone');
    this.joystickBaseEl = wrapper.querySelector('.joystick-base');
    this.joystickKnobEl = wrapper.querySelector('.joystick-knob');
    this.interactBtnEl = wrapper.querySelector('#btn-interact');
  }

  bindEvents() {
    // --- Virtual Joystick Pointer Events ---
    this.joystickZoneEl.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.activePointerId !== null) return;
      e.preventDefault();
      this.activePointerId = e.pointerId;
      this.joystickZoneEl.setPointerCapture(e.pointerId);
      this.joystickZoneEl.classList.add('is-active');
      this.updateJoystickFromEvent(e);
    });

    this.joystickZoneEl.addEventListener('pointermove', (e) => {
      if (!this.enabled || e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      this.updateJoystickFromEvent(e);
    });

    const releaseJoystick = (e) => {
      if (e.pointerId !== this.activePointerId) return;
      this.activePointerId = null;
      this.resetJoystick();
    };

    this.joystickZoneEl.addEventListener('pointerup', releaseJoystick);
    this.joystickZoneEl.addEventListener('pointercancel', releaseJoystick);

    // --- Tombol INTERAKSI ---
    this.interactBtnEl.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this.interactBtnEl.classList.add('is-pressed');
      this.interactQueued = true;
    });

    const releaseInteractBtn = () => {
      this.interactBtnEl.classList.remove('is-pressed');
    };
    this.interactBtnEl.addEventListener('pointerup', releaseInteractBtn);
    this.interactBtnEl.addEventListener('pointercancel', releaseInteractBtn);
    this.interactBtnEl.addEventListener('pointerleave', releaseInteractBtn);

    // --- Keyboard WASD / Arrow & E / Space / Enter ---
    this.onKeyDown = (e) => {
      if (!this.enabled) return;
      const code = e.code;
      this.keys.add(code);

      if ((code === 'Space' || code === 'Enter' || code === 'KeyE') && !e.repeat) {
        this.interactQueued = true;
      }
    };

    this.onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this.onBlur = () => {
      this.keys.clear();
      this.activePointerId = null;
      this.resetJoystick();
    };

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  destroy() {
    if (this.unsubscribeState) {
      this.unsubscribeState();
      this.unsubscribeState = null;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    if (this.containerEl && this.containerEl.parentNode) {
      this.containerEl.remove();
    }
  }

  updateJoystickFromEvent(e) {
    const rect = this.joystickBaseEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = e.clientX - centerX;
    let dy = e.clientY - centerY;
    const dist = Math.hypot(dx, dy);

    if (dist > this.maxRadius) {
      dx = (dx / dist) * this.maxRadius;
      dy = (dy / dist) * this.maxRadius;
    }

    this.joystickKnobEl.style.transform = `translate(${dx}px, ${dy}px)`;

    const normX = dx / this.maxRadius;
    const normY = dy / this.maxRadius;
    const mag = Math.hypot(normX, normY);

    if (mag < this.deadzone) {
      this.joyVector.x = 0;
      this.joyVector.y = 0;
    } else {
      this.joyVector.x = normX;
      this.joyVector.y = normY;
    }
  }

  resetJoystick() {
    this.joyVector.x = 0;
    this.joyVector.y = 0;
    this.joystickZoneEl.classList.remove('is-active');
    this.joystickKnobEl.style.transform = 'translate(0px, 0px)';
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.keys.clear();
      this.activePointerId = null;
      this.interactQueued = false;
      this.resetJoystick();
      this.containerEl.classList.add('is-disabled');
    } else {
      this.containerEl.classList.remove('is-disabled');
    }
  }

  /**
   * Mengembalikan vektor gerak ter-normalisasi { x, y } dengan rentang [-1, 1]
   * untuk gerakan 4/8 arah yang mulus.
   */
  getMoveVector() {
    if (!this.enabled) {
      return { x: 0, y: 0 };
    }

    let kx = 0;
    let ky = 0;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky += 1;

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      return { x: kx / len, y: ky / len };
    }

    return { x: this.joyVector.x, y: this.joyVector.y };
  }

  /**
   * Mengambil status tekan tombol INTERAKSI sekali per klik/tap.
   */
  consumeInteractPressed() {
    if (!this.enabled || !this.interactQueued) {
      return false;
    }
    this.interactQueued = false;
    return true;
  }
}
