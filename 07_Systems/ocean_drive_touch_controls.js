import { Script } from 'playcanvas';

export class OceanDriveTouchControls extends Script {
  static scriptName = 'oceanDriveTouchControls';

  initialize() {
    this.state = { throttle: 0, brake: 0, steer: 0 };
    this.container = null;
    if (typeof document === 'undefined' || typeof matchMedia !== 'function' || !matchMedia('(pointer: coarse)').matches) {
      return;
    }
    const wrap = document.createElement('div');
    wrap.id = 'ocean-drive-touch';
    wrap.style.cssText = 'position:fixed;inset:auto 16px 20px 16px;display:flex;justify-content:space-between;pointer-events:none;z-index:110';
    wrap.innerHTML = `
      <div style="display:flex;gap:10px;pointer-events:auto">
        <button data-act="left" style="width:52px;height:52px;border-radius:50%;border:none;background:rgba(20,24,32,0.7);color:#fff;font-size:20px">&#9664;</button>
        <button data-act="right" style="width:52px;height:52px;border-radius:50%;border:none;background:rgba(20,24,32,0.7);color:#fff;font-size:20px">&#9654;</button>
      </div>
      <div style="display:flex;gap:10px;pointer-events:auto">
        <button data-act="brake" style="width:54px;height:54px;border-radius:50%;border:none;background:rgba(180,45,45,0.75);color:#fff;font-weight:700">BRK</button>
        <button data-act="gas" style="width:58px;height:58px;border-radius:50%;border:none;background:rgba(40,160,120,0.8);color:#fff;font-weight:700">GAS</button>
      </div>
    `;
    const bindBtn = (sel, key, val) => {
      const b = wrap.querySelector(sel);
      if (!b) return;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.state[key] = val; });
      const clr = () => { this.state[key] = 0; };
      b.addEventListener('pointerup', clr);
      b.addEventListener('pointercancel', clr);
    };
    bindBtn('[data-act="left"]', 'steer', 1);
    bindBtn('[data-act="right"]', 'steer', -1);
    bindBtn('[data-act="gas"]', 'throttle', 1);
    bindBtn('[data-act="brake"]', 'brake', 1);
    document.body?.appendChild(wrap);
    this.container = wrap;
  }

  getInput() {
    return this.state;
  }

  destroy() {
    this.container?.remove();
    this.container = null;
  }
}
