import { Script } from 'playcanvas';

/**
 * Minimal overlay HUD displaying tropical time of day, weather, and movement hints.
 */
export class TropicalIslandHud extends Script {
  static scriptName = 'tropicalIslandHud';

  _root = null;
  _clockEl = null;

  initialize() {
    this.timeOfDayEntity = null;
    this.weatherEntity = null;
    if (typeof document === 'undefined') return;

    const div = document.createElement('div');
    div.id = 'tropical-island-hud';
    div.style.cssText = 'position:fixed;top:14px;left:14px;padding:8px 12px;border-radius:8px;background:rgba(10,18,24,0.55);color:#f3f6f8;font:13px/1.4 system-ui,sans-serif;pointer-events:none;z-index:20;';
    this._clockEl = document.createElement('div');
    const hint = document.createElement('div');
    hint.style.cssText = 'opacity:0.78;font-size:11px;margin-top:2px;';
    hint.textContent = 'WASD Move · Shift Sprint · Space Jump · Drag Look';
    div.appendChild(this._clockEl);
    div.appendChild(hint);
    document.body?.appendChild(div);
    this._root = div;
  }

  update() {
    if (!this._clockEl) return;
    const tod = this.timeOfDayEntity?.script?.tropicalIslandTimeOfDay;
    const wx = this.weatherEntity?.script?.tropicalIslandWeather;
    const h = tod ? tod.hour : 9.5;
    const hh = String(Math.floor(h)).padStart(2, '0');
    const mm = String(Math.floor((h % 1) * 60)).padStart(2, '0');
    const cond = wx && wx.rainIntensity > 0.3 ? 'Tropical Squall' : 'Trade Winds';
    this._clockEl.textContent = `${hh}:${mm} · ${cond}`;
  }

  destroy() {
    this._root?.remove();
    this._root = null;
  }
}
