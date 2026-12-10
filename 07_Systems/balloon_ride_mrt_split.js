import { Script } from 'playcanvas';

export class BalloonRideMrtSplit extends Script {
  static scriptName = 'balloonRideMrtSplit';

  initialize() {
    const dev = this.app.graphicsDevice;
    this.supportsMrt = Boolean(dev?.isWebGL2 || dev?.isWebGPU);
    this.app.fire('balloon_ride:mrt_status', { supportsMrt: this.supportsMrt });
  }
}
