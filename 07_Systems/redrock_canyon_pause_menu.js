import { Script } from 'playcanvas';

/**
 * Pause menu overlay with Resume and Restart Stage actions for PlayCanvas v2+.
 */
export class RedrockCanyonPauseMenu extends Script {
  static scriptName = 'redrockCanyonPauseMenu';

  _el = null;
  _race = null;

  initialize() {
    this._race = this.entity.script?.redrockCanyonRaceManager || null;
    if (typeof document === 'undefined') return;

    const el = document.createElement('div');
    el.id = 'redrock-canyon-pause';
    el.style.cssText = 'position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(16,12,20,0.72);backdrop-filter:blur(6px);color:#fff;font-family:system-ui,sans-serif;z-index:35;';
    el.innerHTML = `
      <h2 style="margin:0 0 24px;font-size:32px;letter-spacing:0.12em;">PAUSED</h2>
      <div style="display:flex;flex-direction:column;gap:12px;min-width:210px;">
        <button id="rc-resume-btn" style="padding:12px 24px;font-weight:700;border:none;border-radius:8px;background:#ff5a24;color:#fff;cursor:pointer;">RESUME</button>
        <button id="rc-restart-btn" style="padding:12px 24px;font-weight:700;border:1px solid rgba(255,255,255,0.28);border-radius:8px;background:rgba(255,255,255,0.1);color:#fff;cursor:pointer;">RESTART STAGE</button>
      </div>
    `;
    el.querySelector('#rc-resume-btn')?.addEventListener('click', () => this._race?.togglePause?.());
    el.querySelector('#rc-restart-btn')?.addEventListener('click', () => this._race?.startCountdown?.());
    document.body.appendChild(el);
    this._el = el;
  }

  update() {
    if (!this._el || !this._race) return;
    this._el.style.display = this._race.state === 'paused' ? 'flex' : 'none';
  }

  destroy() {
    if (this._el) {
      this._el.remove();
      this._el = null;
    }
  }
}
