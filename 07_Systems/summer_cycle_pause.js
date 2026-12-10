import { Script } from 'playcanvas';

export class SummerCyclePause extends Script {
  static scriptName = 'summerCyclePause';

  initialize() {
    this.paused = false;
  }

  toggle() {
    this.paused = !this.paused;
    this.app.timeScale = this.paused ? 0 : 1;
    this.app.fire('summer_cycle:pause', this.paused);
    return this.paused;
  }

  setPaused(val) {
    this.paused = Boolean(val);
    this.app.timeScale = this.paused ? 0 : 1;
    this.app.fire('summer_cycle:pause', this.paused);
  }
}
