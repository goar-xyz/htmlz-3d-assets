import { Script, math } from 'playcanvas';

/**
 * Mobile touch steering (drag-zone or tilt) and dual-pedal overlay for PlayCanvas v2+.
 * Reports raw hardware positions without smoothing so vehicle physics owns steering rate.
 */
export class RedrockCanyonTouchControls extends Script {
  static scriptName = 'redrockCanyonTouchControls';

  steer = 0;
  throttle = 0;
  brake = 0;
  live = false;

  _tapQueued = false;
  _root = null;
  _steerOriginX = null;

  initialize() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouch) return;

    this.live = true;
    const el = document.createElement('div');
    el.id = 'redrock-canyon-touch-ui';
    el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:20;user-select:none;touch-action:none;';

    const steerZone = document.createElement('div');
    steerZone.style.cssText = 'position:absolute;left:0;bottom:0;width:45%;height:55%;pointer-events:auto;';

    const brakeBtn = document.createElement('div');
    brakeBtn.textContent = 'BRK';
    brakeBtn.style.cssText = 'position:absolute;right:112px;bottom:24px;width:72px;height:72px;border-radius:16px;background:rgba(20,16,24,0.65);border:2px solid rgba(255,255,255,0.28);color:#fff;font:700 13px/72px system-ui,sans-serif;text-align:center;pointer-events:auto;';

    const gasBtn = document.createElement('div');
    gasBtn.textContent = 'GAS';
    gasBtn.style.cssText = 'position:absolute;right:24px;bottom:24px;width:72px;height:96px;border-radius:16px;background:rgba(255,90,36,0.75);border:2px solid rgba(255,255,255,0.4);color:#fff;font:700 14px/96px system-ui,sans-serif;text-align:center;pointer-events:auto;';

    steerZone.addEventListener('pointerdown', (e) => {
      this._steerOriginX = e.clientX;
      this._tapQueued = true;
    });
    steerZone.addEventListener('pointermove', (e) => {
      if (this._steerOriginX === null) return;
      const dx = (e.clientX - this._steerOriginX) / 72;
      this.steer = Math.abs(dx) < 0.08 ? 0 : math.clamp(dx, -1, 1);
    });
    const resetSteer = () => {
      this._steerOriginX = null;
      this.steer = 0;
    };
    steerZone.addEventListener('pointerup', resetSteer);
    steerZone.addEventListener('pointercancel', resetSteer);

    gasBtn.addEventListener('pointerdown', () => { this.throttle = 1; this._tapQueued = true; });
    gasBtn.addEventListener('pointerup', () => { this.throttle = 0; });
    gasBtn.addEventListener('pointercancel', () => { this.throttle = 0; });

    brakeBtn.addEventListener('pointerdown', () => { this.brake = 1; this._tapQueued = true; });
    brakeBtn.addEventListener('pointerup', () => { this.brake = 0; });
    brakeBtn.addEventListener('pointercancel', () => { this.brake = 0; });

    el.append(steerZone, brakeBtn, gasBtn);
    document.body.appendChild(el);
    this._root = el;
  }

  takeTap() {
    const t = this._tapQueued;
    this._tapQueued = false;
    return t;
  }

  destroy() {
    if (this._root) {
      this._root.remove();
      this._root = null;
    }
  }
}
