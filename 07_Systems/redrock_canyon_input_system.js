import { Script } from 'playcanvas';

const KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  throttle: ['ArrowUp', 'KeyW'],
  brake: ['ArrowDown', 'KeyS'],
  handbrake: ['Space'],
  look: ['KeyC'],
  reset: ['KeyR'],
  skip: ['Enter', 'NumpadEnter'],
  pause: ['Escape'],
  menuUp: ['ArrowUp', 'KeyW'],
  menuDown: ['ArrowDown', 'KeyS'],
  confirm: ['Enter', 'NumpadEnter', 'Space'],
};

const PAD = {
  south: 0, east: 1, west: 2, north: 3,
  l2: 6, r2: 7, select: 8, start: 9,
  dpadUp: 12, dpadDown: 13,
};

const PAD_MENU_ON = 0.6;
const PAD_MENU_OFF = 0.35;

/**
 * Unified keyboard, standard gamepad, and touch input reducer.
 * Outputs raw analogue driving axes and single-frame edge triggers.
 */
export class RedrockCanyonInputSystem extends Script {
  static scriptName = 'redrockCanyonInputSystem';

  steer = 0;
  throttle = 0;
  brake = 0;
  handbrake = 0;
  lookBack = false;
  resetPressed = false;
  skipPressed = false;
  tapPressed = false;
  pausePressed = false;
  menuUpPressed = false;
  menuDownPressed = false;
  confirmPressed = false;

  /** Optional reference to RedrockCanyonTouchControls script instance */
  touch = null;

  _down = new Set();
  _pressedThisFrame = new Set();
  _padWas = [];
  _padMenu = 0;

  initialize() {
    this._onDown = (e) => {
      if (e.repeat) return;
      this._down.add(e.code);
      this._pressedThisFrame.add(e.code);
      if (Object.values(KEYS).some((list) => list.includes(e.code))) {
        e.preventDefault();
      }
    };
    this._onUp = (e) => this._down.delete(e.code);
    this._onBlur = () => this._down.clear();

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onDown, { passive: false });
      window.addEventListener('keyup', this._onUp);
      window.addEventListener('blur', this._onBlur);
    }

    const touchComp = this.entity.script?.redrockCanyonTouchControls;
    if (touchComp) this.touch = touchComp;
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onDown);
      window.removeEventListener('keyup', this._onUp);
      window.removeEventListener('blur', this._onBlur);
    }
  }

  _held(name) {
    return KEYS[name].some((k) => this._down.has(k));
  }

  _pressed(name) {
    return KEYS[name].some((k) => this._pressedThisFrame.has(k));
  }

  _pickPad() {
    if (typeof navigator === 'undefined') return null;
    const list = navigator.getGamepads?.() || [];
    let fallback = null;
    for (const p of list) {
      if (!p || !p.connected) continue;
      if (p.mapping === 'standard') return p;
      if (!fallback) fallback = p;
    }
    return fallback;
  }

  update() {
    const pad = this._pickPad();

    let steerWant = 0;
    let thr = 0;
    let brk = 0;
    let hb = 0;

    if (this._held('left')) steerWant -= 1;
    if (this._held('right')) steerWant += 1;
    if (this._held('throttle')) thr = 1;
    if (this._held('brake')) brk = 1;
    if (this._held('handbrake')) hb = 1;

    const level = (i) => {
      const b = pad?.buttons[i];
      if (!b) return 0;
      return b.value || (b.pressed ? 1 : 0);
    };

    if (pad) {
      const ax = pad.axes[0] || 0;
      const dz = Math.abs(ax) < 0.14 ? 0 : (ax - Math.sign(ax) * 0.14) / 0.86;
      if (dz) steerWant = Math.sign(dz) * dz * dz;
      thr = Math.max(thr, level(PAD.r2));
      brk = Math.max(brk, level(PAD.l2));
      hb = Math.max(hb, level(PAD.south));
    }

    const touch = this.touch;
    if (touch && touch.live) {
      if (touch.steer !== 0) steerWant = touch.steer;
      thr = Math.max(thr, touch.throttle);
      brk = Math.max(brk, touch.brake);
    }

    this.steer = steerWant;
    this.throttle = thr;
    this.brake = brk;
    this.handbrake = hb;

    const padEdge = (i) => !!pad?.buttons[i]?.pressed && !this._padWas[i];
    this.lookBack = this._held('look') || !!pad?.buttons[PAD.north]?.pressed;
    this.resetPressed = this._pressed('reset') || padEdge(PAD.select);
    this.skipPressed = this._pressed('skip') || padEdge(PAD.west);

    const ay = pad ? (pad.axes[1] || 0) : 0;
    let stick = 0;
    if (Math.abs(ay) < PAD_MENU_OFF) this._padMenu = 0;
    else if (Math.abs(ay) > PAD_MENU_ON && this._padMenu !== Math.sign(ay)) {
      this._padMenu = Math.sign(ay);
      stick = this._padMenu;
    }

    this.pausePressed = this._pressed('pause') || padEdge(PAD.start) || padEdge(PAD.east);
    this.menuUpPressed = this._pressed('menuUp') || padEdge(PAD.dpadUp) || stick < 0;
    this.menuDownPressed = this._pressed('menuDown') || padEdge(PAD.dpadDown) || stick > 0;
    this.confirmPressed = this._pressed('confirm') || padEdge(PAD.south);
    this.tapPressed = touch?.takeTap ? touch.takeTap() : false;

    this._padWas.length = 0;
    if (pad) {
      for (let i = 0; i < pad.buttons.length; i++) {
        this._padWas[i] = pad.buttons[i].pressed;
      }
    }
    this._pressedThisFrame.clear();
  }
}
