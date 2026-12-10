import { Script, TONEMAP_ACES2 } from 'playcanvas';

export class BalloonRidePost extends Script {
  static scriptName = 'balloonRidePost';

  exposure = 1.05;
  bloomIntensity = 0.25;
  saturation = 1.06;

  initialize() {
    if (this.app.scene) {
      this.app.scene.toneMapping = TONEMAP_ACES2;
      this.app.scene.exposure = this.exposure;
    }
    this.frameTimeMs = 16.6;
    this.app.on('balloon_ride:time_of_day_changed', (_name, look) => {
      if (look && this.app.scene) {
        this.app.scene.exposure = look.el < 0 ? 0.92 : 1.05;
      }
    });
  }

  update(dt) {
    this.frameTimeMs = this.frameTimeMs * 0.9 + dt * 1000 * 0.1;
  }
}
