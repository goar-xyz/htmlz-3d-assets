import { Script } from 'playcanvas';

/**
 * Debranded Redrock Canyon title screen overlay with start trigger for PlayCanvas v2+.
 */
export class RedrockCanyonTitleScreen extends Script {
  static scriptName = 'redrockCanyonTitleScreen';

  /** @attribute */
  titleText = 'REDROCK CANYON';

  /** @attribute */
  subtitleText = 'DOWNHILL RALLY';

  _el = null;
  _race = null;

  initialize() {
    this._race = this.entity.script?.redrockCanyonRaceManager || null;
    if (typeof document === 'undefined') return;

    const el = document.createElement('div');
    el.id = 'redrock-canyon-title';
    el.style.cssText = 'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(180deg,rgba(24,18,28,0.28),rgba(24,18,28,0.72));color:#fff7ea;font-family:system-ui,sans-serif;z-index:30;';
    el.innerHTML = `
      <div style="letter-spacing:0.22em;font-size:13px;opacity:0.85;margin-bottom:8px;">${this.subtitleText}</div>
      <h1 style="margin:0 0 28px;font-size:clamp(34px,6vw,64px);letter-spacing:0.06em;text-shadow:0 4px 18px rgba(0,0,0,0.45);">${this.titleText}</h1>
      <button id="rc-start-btn" style="padding:14px 36px;font-size:16px;font-weight:700;letter-spacing:0.1em;border:none;border-radius:10px;background:#ff5a24;color:#fff;cursor:pointer;box-shadow:0 6px 20px rgba(255,90,36,0.4);">START STAGE</button>
    `;
    el.querySelector('#rc-start-btn')?.addEventListener('click', () => this.startGame());
    document.body.appendChild(el);
    this._el = el;
  }

  startGame() {
    if (this._el) this._el.style.display = 'none';
    this._race?.startCountdown?.();
  }

  update() {
    if (!this._el || !this._race) return;
    const show = this._race.state === 'title';
    this._el.style.display = show ? 'flex' : 'none';
    if (show) {
      const input = this.entity.script?.redrockCanyonInputSystem;
      if (input?.confirmPressed || input?.tapPressed) {
        this.startGame();
      }
    }
  }

  destroy() {
    if (this._el) {
      this._el.remove();
      this._el = null;
    }
  }
}
