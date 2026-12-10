import { Script } from 'playcanvas';

/**
 * Optional debug telemetry overlay toggled via query string or keybind.
 */
export class GlassBreakDebugHud extends Script {
  static scriptName = 'glassBreakDebugHud';

  enabledHud = false;
  _el = null;

  initialize() {
    if (typeof location !== 'undefined' && location.search.includes('debug')) {
      this.enabledHud = true;
    }
    if (this.enabledHud && typeof document !== 'undefined') {
      this._el = document.createElement('div');
      this._el.style.cssText = 'position:fixed;top:8px;left:8px;color:#fff;font:12px monospace;background:rgba(0,0,0,0.55);padding:6px 10px;border-radius:4px;z-index:999;pointer-events:none;';
      document.body?.appendChild(this._el);
    }
  }

  update() {
    if (!this._el) return;
    const prof = this.app.root.findByName('Perf')?.script?.glassBreakPerfProfiler;
    if (prof) {
      this._el.textContent = `FPS: ${prof.fps} | ${prof.frameMs} ms`;
    }
  }

  destroy() {
    this._el?.remove();
  }
}
