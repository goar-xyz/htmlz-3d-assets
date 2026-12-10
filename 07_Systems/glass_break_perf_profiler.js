import { Script } from 'playcanvas';

/**
 * Lightweight frame-time and FPS performance profiler.
 */
export class GlassBreakPerfProfiler extends Script {
  static scriptName = 'glassBreakPerfProfiler';

  fps = 60;
  frameMs = 16.6;
  _acc = 0;
  _frames = 0;

  update(dt) {
    this._acc += dt;
    this._frames++;
    if (this._acc >= 0.5) {
      this.fps = Math.round(this._frames / this._acc);
      this.frameMs = Number(((this._acc / this._frames) * 1000).toFixed(2));
      this._acc = 0;
      this._frames = 0;
    }
  }
}
