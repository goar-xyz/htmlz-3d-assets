import { Script } from 'playcanvas';

/**
 * In-race HUD displaying speedometer (km/h), gear, race timer, position,
 * stage progress bar, and countdown banner for PlayCanvas v2+.
 */
export class RedrockCanyonHud extends Script {
  static scriptName = 'redrockCanyonHud';

  /** @attribute */
  carEntityName = 'RallyCar';

  _el = null;
  _speedEl = null;
  _gearEl = null;
  _timeEl = null;
  _posEl = null;
  _progEl = null;
  _centerEl = null;
  _car = null;
  _race = null;

  initialize() {
    this._car = this.app.root.findByName(this.carEntityName)?.script?.redrockCanyonCarPhysics || null;
    this._race = this.entity.script?.redrockCanyonRaceManager || null;
    if (typeof document === 'undefined') return;

    const el = document.createElement('div');
    el.id = 'redrock-canyon-hud';
    el.style.cssText = 'position:fixed;inset:0;pointer-events:none;font-family:system-ui,sans-serif;color:#fff8ec;z-index:25;display:none;';
    el.innerHTML = `
      <div style="position:absolute;top:18px;left:22px;background:rgba(18,14,22,0.58);padding:10px 16px;border-radius:10px;">
        <div id="rc-hud-pos" style="font-size:22px;font-weight:800;">1 / 1</div>
        <div id="rc-hud-time" style="font-size:14px;opacity:0.9;font-variant-numeric:tabular-nums;">0:00.00</div>
      </div>
      <div style="position:absolute;top:18px;left:50%;transform:translateX(-50%);width:min(320px,42vw);height:8px;background:rgba(18,14,22,0.55);border-radius:999px;overflow:hidden;">
        <div id="rc-hud-prog" style="width:0%;height:100%;background:#ff5a24;"></div>
      </div>
      <div id="rc-hud-center" style="position:absolute;top:36%;left:50%;transform:translate(-50%,-50%);font-size:56px;font-weight:900;text-shadow:0 4px 16px rgba(0,0,0,0.5);"></div>
      <div style="position:absolute;bottom:20px;right:24px;background:rgba(18,14,22,0.62);padding:12px 18px;border-radius:12px;text-align:right;">
        <span id="rc-hud-speed" style="font-size:34px;font-weight:900;font-variant-numeric:tabular-nums;">0</span>
        <span style="font-size:12px;opacity:0.8;margin-left:4px;">KM/H</span>
        <div id="rc-hud-gear" style="font-size:13px;color:#ffc63d;font-weight:700;">GEAR 1</div>
      </div>
    `;
    document.body.appendChild(el);
    this._el = el;
    this._speedEl = el.querySelector('#rc-hud-speed');
    this._gearEl = el.querySelector('#rc-hud-gear');
    this._timeEl = el.querySelector('#rc-hud-time');
    this._posEl = el.querySelector('#rc-hud-pos');
    this._progEl = el.querySelector('#rc-hud-prog');
    this._centerEl = el.querySelector('#rc-hud-center');
  }

  _fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec - m * 60;
    return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
  }

  update() {
    if (!this._el || !this._race) return;
    const active = this._race.state === 'countdown' || this._race.state === 'racing' || this._race.state === 'finished';
    this._el.style.display = active ? 'block' : 'none';
    if (!active) return;

    if (this._car) {
      this._speedEl.textContent = String(Math.round(this._car.speed * 3.6));
      this._gearEl.textContent = `GEAR ${this._car.gear}`;
    }
    this._posEl.textContent = `${this._race.place} / ${this._race.totalRacers}`;
    this._timeEl.textContent = this._fmtTime(this._race.raceTime);
    this._progEl.style.width = `${(this._race.progress * 100).toFixed(1)}%`;

    if (this._race.state === 'countdown') {
      this._centerEl.textContent = String(Math.max(1, Math.ceil(this._race.countdownTimer)));
    } else if (this._race.state === 'finished') {
      this._centerEl.textContent = `FINISH • ${this._fmtTime(this._race.raceTime)}`;
    } else {
      this._centerEl.textContent = '';
    }
  }

  destroy() {
    if (this._el) {
      this._el.remove();
      this._el = null;
    }
  }
}
