import { Script, Color } from 'playcanvas';

export class BalloonRidePaint extends Script {
  static scriptName = 'balloonRidePaint';

  edgeStrength = 0.65;
  paperGrain = 0.08;
  warmTint = new Color(1.0, 0.97, 0.92);

  initialize() {
    this.uniforms = {
      uEdgeStrength: this.edgeStrength,
      uPaperGrain: this.paperGrain,
      uWarmTint: this.warmTint,
    };
    this.app.fire('balloon_ride:paint_ready', this.uniforms);
  }
}
