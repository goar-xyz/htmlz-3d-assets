import { Script } from 'playcanvas';

export class BalloonRideGpuCheck extends Script {
  static scriptName = 'balloonRideGpuCheck';

  initialize() {
    this.stats = { drawCalls: 0, triangles: 0, frameMs: 0 };
  }

  update(dt) {
    const st = this.app.stats;
    if (st?.drawCalls) {
      this.stats.drawCalls = st.drawCalls.total || 0;
      this.stats.triangles = st.frame?.triangles || 0;
    }
    this.stats.frameMs = dt * 1000;
  }
}
