import { Script, Vec3, math } from 'playcanvas';

/**
 * Smooth third-person orbit camera rig with terrain clearance for Tropical Island.
 */
export class TropicalIslandCameraRig extends Script {
  static scriptName = 'tropicalIslandCameraRig';

  distance = 5.2;
  minDistance = 2.2;
  maxDistance = 12.0;
  yaw = 180;
  pitch = 16;
  targetHeight = 1.45;
  sensitivity = 0.22;

  _focus = new Vec3();
  _desiredPos = new Vec3();

  initialize() {
    this.targetEntity = null;
    this.inputEntity = null;
    this.heightfield = null;
  }

  update(dt) {
    const input = this.inputEntity?.script?.tropicalIslandInput;
    if (input) {
      const { dx, dy } = input.consumeLook();
      this.yaw -= dx * this.sensitivity;
      this.pitch = math.clamp(this.pitch + dy * this.sensitivity, -12, 72);
      const wheel = input.consumeWheel();
      if (wheel !== 0) {
        this.distance = math.clamp(this.distance + wheel * 0.8, this.minDistance, this.maxDistance);
      }
    }

    if (!this.targetEntity) return;
    const tp = this.targetEntity.getPosition();
    this._focus.set(tp.x, tp.y + this.targetHeight, tp.z);

    const yawRad = this.yaw * math.DEG_TO_RAD;
    const pitchRad = this.pitch * math.DEG_TO_RAD;
    const cosP = Math.cos(pitchRad);

    const ox = Math.sin(yawRad) * cosP * this.distance;
    const oy = Math.sin(pitchRad) * this.distance;
    const oz = Math.cos(yawRad) * cosP * this.distance;

    this._desiredPos.set(this._focus.x + ox, this._focus.y + oy, this._focus.z + oz);

    if (this.heightfield) {
      const minY = this.heightfield.height(this._desiredPos.x, this._desiredPos.z) + 0.45;
      if (this._desiredPos.y < minY) this._desiredPos.y = minY;
    }
    if (this._desiredPos.y < 0.35) this._desiredPos.y = 0.35;

    const cur = this.entity.getPosition().clone();
    const alpha = Math.min(1, dt * 14);
    cur.lerp(cur, this._desiredPos, alpha);
    this.entity.setPosition(cur);
    this.entity.lookAt(this._focus);
  }
}
