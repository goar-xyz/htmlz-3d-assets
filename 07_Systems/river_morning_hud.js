import { Script } from 'playcanvas';

/**
 * Minimal DOM overlay HUD for fishing cast power, line tension, catch notifications,
 * and time-of-day / quality controls.
 */
export class RiverMorningHud extends Script {
  static scriptName = 'riverMorningHud';

  _root = null;
  _statusEl = null;
  _barEl = null;

  initialize() {
    if (typeof document === 'undefined') return;
    const root = document.createElement('div');
    root.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);font-family:system-ui,sans-serif;color:#f4f1ea;background:rgba(15,20,24,0.72);padding:10px 18px;border-radius:10px;backdrop-filter:blur(6px);pointer-events:none;min-width:240px;text-align:center;z-index:100;';

    const status = document.createElement('div');
    status.style.cssText = 'font-size:13px;letter-spacing:0.03em;margin-bottom:6px;';
    status.textContent = 'Hold Left Click to Cast • 1-4 Time of Day';

    const track = document.createElement('div');
    track.style.cssText = 'width:100%;height:6px;background:rgba(255,255,255,0.18);border-radius:3px;overflow:hidden;';

    const bar = document.createElement('div');
    bar.style.cssText = 'width:0%;height:100%;background:#63c7b2;transition:width 0.05s linear;';
    track.appendChild(bar);
    root.appendChild(status);
    root.appendChild(track);
    document.body?.appendChild(root);

    this._root = root;
    this._statusEl = status;
    this._barEl = bar;

    this.app.on('riverMorning:fishingState', this._onFishingState, this);
    this.app.on('riverMorning:fishCaught', this._onFishCaught, this);
  }

  _onFishingState = (snap) => {
    if (!this._statusEl || !this._barEl) return;
    if (snap.state === 'charging') {
      this._statusEl.textContent = 'Charging Cast...';
      this._barEl.style.width = `${Math.round(snap.power * 100)}%`;
      this._barEl.style.background = '#7bd389';
    } else if (snap.state === 'drifting') {
      this._statusEl.textContent = 'Drifting... (Click to Retrieve)';
      this._barEl.style.width = '0%';
    } else if (snap.state === 'biting') {
      this._statusEl.textContent = 'BITE! Click or Press E to Strike!';
      this._barEl.style.width = '100%';
      this._barEl.style.background = '#f4b942';
    } else if (snap.state === 'fighting') {
      this._statusEl.textContent = `Reeling ${snap.fish?.name || 'Fish'} • Tension`;
      this._barEl.style.width = `${Math.round(snap.tension * 100)}%`;
      this._barEl.style.background = snap.tension > 0.78 ? '#e05a47' : '#63c7b2';
    } else if (snap.state === 'idle') {
      this._statusEl.textContent = 'Hold Left Click to Cast • 1-4 Time of Day';
      this._barEl.style.width = '0%';
    }
  };

  _onFishCaught = (fish) => {
    if (!this._statusEl) return;
    this._statusEl.textContent = `Caught ${fish.name} (${fish.lengthCm} cm)!`;
  };

  destroy() {
    this.app.off('riverMorning:fishingState', this._onFishingState, this);
    this.app.off('riverMorning:fishCaught', this._onFishCaught, this);
    if (this._root && this._root.parentNode) {
      this._root.parentNode.removeChild(this._root);
    }
  }
}
