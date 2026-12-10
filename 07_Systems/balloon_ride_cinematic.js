import { Script, Vec3 } from 'playcanvas';

export const CINE_DURATION = 20;
export const CINE_BURNS = [
  [1.5, 4.5],
  [9.0, 12.2],
  [15.5, 18.0],
];

export class BalloonRideCinematic extends Script {
  static scriptName = 'balloonRideCinematic';

  targetEntity = null;
  cameraEntity = null;

  initialize() {
    this.active = false;
    this.t = 0;
    this._camPos = new Vec3();
    this._lookAt = new Vec3();

    this.app.on('balloon_ride:toggle_cinematic', () => {
      this.active = !this.active;
      if (this.active) this.t = 0;
      this.app.fire('balloon_ride:cinematic_state', this.active);
    });
  }

  isBurningAt(time) {
    return CINE_BURNS.some(([a, b]) => time >= a && time <= b);
  }

  update(dt) {
    if (!this.active || !this.targetEntity || !this.cameraEntity) return;
    this.t = (this.t + dt) % CINE_DURATION;
    const p = this.t / CINE_DURATION;
    const bPos = this.targetEntity.getPosition();

    const angle = p * Math.PI * 2 - Math.PI * 0.4;
    const radius = 38 + Math.sin(p * Math.PI * 2) * 14;
    const height = 10 + Math.cos(p * Math.PI * 2) * 11;

    this._camPos.set(
      bPos.x + Math.cos(angle) * radius,
      bPos.y + height,
      bPos.z + Math.sin(angle) * radius
    );
    this._lookAt.set(bPos.x, bPos.y + 11, bPos.z);

    this.cameraEntity.setPosition(this._camPos);
    this.cameraEntity.lookAt(this._lookAt);

    this.app.fire('balloon_ride:controls', {
      burner: this.isBurningAt(this.t),
      vent: false,
    });
  }
}
