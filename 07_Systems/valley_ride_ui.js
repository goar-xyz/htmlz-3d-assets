import { Script } from 'playcanvas';

/**
 * Minimal overlay HUD for Valley Ride:
 * title card, key hints, checkpoint counter, and summit sunset finish screen.
 */
export class ValleyRideUI extends Script {
  static scriptName = 'valleyRideUI';

  onRideAgain = null;
  _root = null;
  _titleEl = null;
  _hudEl = null;
  _finishEl = null;

  initialize() {
    const root = document.createElement('div');
    root.id = 'valley-ride-ui';
    root.style.cssText = 'position:fixed;inset:0;pointer-events:none;font-family:system-ui,-apple-system,sans-serif;color:#f5efe6;z-index:20;';

    const title = document.createElement('div');
    title.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle,rgba(15,12,10,0.35),rgba(10,8,6,0.75));transition:opacity 0.5s;';
    title.innerHTML = '<h1 style="font-size:clamp(2rem,5vw,3.5rem);letter-spacing:0.12em;font-weight:300;margin:0 0 0.5rem;">VALLEY RIDE</h1><p style="opacity:0.8;font-size:0.95rem;margin:0;">W/Shift Ride · A/D Steer · Space Jump · C Camera · T Time</p>';

    const hud = document.createElement('div');
    hud.style.cssText = 'position:absolute;top:16px;left:20px;font-size:0.85rem;opacity:0.85;text-shadow:0 1px 3px rgba(0,0,0,0.7);display:none;';

    const finish = document.createElement('div');
    finish.style.cssText = 'position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(12,10,8,0.65);pointer-events:auto;';

    root.append(title, hud, finish);
    document.body.appendChild(root);

    this._root = root;
    this._titleEl = title;
    this._hudEl = hud;
    this._finishEl = finish;
    this.on('destroy', () => root.remove());
  }

  showTitle(visible) {
    if (!this._titleEl) return;
    this._titleEl.style.opacity = visible ? '1' : '0';
    this._titleEl.style.display = visible ? 'flex' : 'none';
    if (this._hudEl) this._hudEl.style.display = visible ? 'none' : 'block';
  }

  updateHud(gaitLabel, passedCount, totalCount, hour) {
    if (!this._hudEl) return;
    const hh = Math.floor(hour);
    const mm = Math.floor((hour - hh) * 60);
    const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    this._hudEl.textContent = `${gaitLabel} · Lanterns ${passedCount}/${totalCount} · ${timeStr}`;
  }

  showFinish(elapsedSeconds) {
    if (!this._finishEl) return;
    const mins = Math.floor(elapsedSeconds / 60);
    const secs = Math.floor(elapsedSeconds % 60);
    this._finishEl.innerHTML = `
      <h2 style="font-size:2rem;font-weight:300;letter-spacing:0.1em;margin:0 0 0.4rem;">VALLEY CROSSED</h2>
      <p style="opacity:0.85;margin:0 0 1.2rem;">Time: ${mins}m ${String(secs).padStart(2, '0')}s</p>
      <button id="valley-ride-again" style="padding:10px 24px;border:1px solid rgba(255,255,255,0.4);background:rgba(255,255,255,0.12);color:#fff;border-radius:6px;cursor:pointer;font-size:0.95rem;">Ride Again</button>
    `;
    this._finishEl.style.display = 'flex';
    const btn = this._finishEl.querySelector('#valley-ride-again');
    if (btn) btn.onclick = () => {
      this._finishEl.style.display = 'none';
      this.onRideAgain?.();
    };
  }
}
