import { Script } from 'playcanvas';

/**
 * Minimalist HUD and title/pause overlay for Tiny Planet.
 * Displays altitude, flight/walk mode badge, and clean control hints.
 */
export class TinyPlanetHudUi extends Script {
  static scriptName = 'tinyPlanetHudUi';

  /** @attribute */
  titleText = 'Tiny Planet';

  _root = null;
  _statusEl = null;

  initialize() {
    if (typeof document === 'undefined') return;
    const wrap = document.createElement('div');
    wrap.id = 'tiny-planet-hud';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;font-family:system-ui,sans-serif;color:#f5f2eb;z-index:10;';
    wrap.innerHTML = `
      <div style="position:absolute;top:16px;left:20px;background:rgba(12,18,26,0.55);padding:8px 14px;border-radius:10px;backdrop-filter:blur(6px);font-size:13px;">
        <strong>${this.titleText}</strong> &bull; <span id="tp-mode">Walking</span>
      </div>
      <div style="position:absolute;bottom:16px;left:20px;background:rgba(12,18,26,0.45);padding:6px 12px;border-radius:8px;font-size:12px;opacity:0.85;">
        WASD Move &bull; Space Jump &bull; F Toggle Flight &bull; Drag Look
      </div>
    `;
    document.body.appendChild(wrap);
    this._root = wrap;
    this._statusEl = wrap.querySelector('#tp-mode');
  }

  update() {
    if (!this._statusEl) return;
    const player = this.app.root.findByName('Player')?.script?.tinyPlanetPlayerController;
    if (player) {
      this._statusEl.textContent = player.flying ? 'Flying' : player.swimming ? 'Swimming' : 'Walking';
    }
  }

  onDestroy() {
    this._root?.remove();
  }
}
