import { Script } from 'playcanvas';

export class BalloonRidePrecompile extends Script {
  static scriptName = 'balloonRidePrecompile';

  initialize() {
    this.warmed = false;
    this.app.once('postrender', () => {
      this.warmed = true;
      this.app.fire('balloon_ride:precompile_done');
    });
  }
}
