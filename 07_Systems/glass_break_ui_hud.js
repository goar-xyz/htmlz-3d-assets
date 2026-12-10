import { Script } from 'playcanvas';

/**
 * Minimalist HUD: center crosshair, shot/hit counter, and click-to-aim overlay.
 */
export class GlassBreakUiHud extends Script {
  static scriptName = 'glassBreakUiHud';

  _root = null;
  _score = null;

  initialize() {
    if (typeof document === 'undefined') return;
    this._root = document.createElement('div');
    this._root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:100;font-family:sans-serif;';
    const xhair = document.createElement('div');
    xhair.style.cssText = 'position:absolute;top:50%;left:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border:1.5px solid rgba(255,255,255,0.85);border-radius:50%;';
    this._score = document.createElement('div');
    this._score.style.cssText = 'position:absolute;top:16px;right:20px;color:#f5ebd6;font-size:15px;font-weight:600;text-shadow:0 1px 4px rgba(0,0,0,0.6);';
    this._score.textContent = '0 / 8';
    this._root.appendChild(xhair);
    this._root.appendChild(this._score);
    document.body?.appendChild(this._root);
  }

  update() {
    if (!this._score) return;
    const cam = this.app.root.findByName('Camera');
    const sh = cam?.script?.glassBreakShootingSystem;
    if (sh) {
      this._score.textContent = `${sh.hits} / 8  (${sh.shots} shots)`;
    }
  }

  destroy() {
    this._root?.remove();
  }
}
