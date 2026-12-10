import { Script } from 'playcanvas';

export class OceanDriveHud extends Script {
  static scriptName = 'oceanDriveHud';

  /** @attribute */
  units = 'mph';

  initialize() {
    this.rootEl = null;
    if (typeof document === 'undefined') return;
    const el = document.createElement('div');
    el.id = 'ocean-drive-hud';
    el.style.cssText = 'position:fixed;bottom:18px;right:18px;padding:10px 14px;background:rgba(12,16,24,0.72);color:#f4efe6;font-family:system-ui,sans-serif;border-radius:10px;pointer-events:none;z-index:100;min-width:120px;text-align:right;backdrop-filter:blur(6px)';
    el.innerHTML = '<div data-od-speed style="font-size:26px;font-weight:700;line-height:1">0</div><div data-od-meta style="font-size:11px;opacity:0.75;margin-top:4px">MPH · GEAR 1</div>';
    document.body?.appendChild(el);
    this.rootEl = el;
    this._speedEl = el.querySelector('[data-od-speed]');
    this._metaEl = el.querySelector('[data-od-meta]');
  }

  setTelemetry({ speedMps = 0, gear = 1, station = '' } = {}) {
    if (!this._speedEl || !this._metaEl) return;
    const factor = this.units === 'kmh' ? 3.6 : 2.23694;
    const val = Math.round(Math.abs(speedMps) * factor);
    this._speedEl.textContent = String(val);
    const gearLabel = gear < 0 ? 'R' : String(gear);
    const label = this.units === 'kmh' ? 'KM/H' : 'MPH';
    this._metaEl.textContent = station ? `${label} · G${gearLabel} · ${station}` : `${label} · GEAR ${gearLabel}`;
  }

  destroy() {
    this.rootEl?.remove();
    this.rootEl = null;
  }
}
