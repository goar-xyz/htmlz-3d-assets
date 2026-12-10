import { Script, Vec3, math } from 'playcanvas';

/**
 * Sea turtle guide AI and procedural flipper/neck/head animation for Coral Reef.
 * Operates on the articulated `coral_reef_turtle.glb` hierarchy (Body, Neck, Head, Flipper_*_Pivot).
 */
export class CoralReefTurtleSim extends Script {
  static scriptName = 'coralReefTurtleSim';

  /** @attribute */
  baseSpeed = 0.34;

  /** @attribute */
  greetRadius = 4.2;

  _u = 0.03;
  _speed = 0.16;
  _phase = 0.88;
  _effort = 0.35;
  _age = 0;
  _following = false;
  _breathClock = 55;
  _breathing = 0;
  _yaw = 0;
  _pitch = 0.02;
  _roll = -0.4;
  _headYaw = 0;
  _headPitch = 0;

  _layout = null;
  _camera = null;
  _neck = null;
  _head = null;
  _flippers = [];
  _target = new Vec3();
  _toPlayer = new Vec3();
  _forward = new Vec3();

  initialize() {
    this._layout = this.app.root.findByName('LayoutSystem')?.script?.coralReefLayout || null;
    this._camera = this.app.root.findByName('Camera') || null;

    this.entity.setPosition(0.98, -3.12, 6.15);
    const heading = new Vec3(-0.6, -0.04, 0.8).normalize();
    this._yaw = Math.atan2(-heading.z, heading.x);

    this._neck = this.entity.findByName('Neck');
    this._head = this.entity.findByName('Head');

    const flipperTags = [
      { name: 'Flipper_Front_L_Pivot', side: 1, isFront: true },
      { name: 'Flipper_Front_R_Pivot', side: -1, isFront: true },
      { name: 'Flipper_Rear_L_Pivot', side: 1, isFront: false },
      { name: 'Flipper_Rear_R_Pivot', side: -1, isFront: false },
    ];
    for (const ft of flipperTags) {
      const node = this.entity.findByName(ft.name);
      if (node) this._flippers.push({ node, side: ft.side, isFront: ft.isFront });
    }
  }

  _wrap(a) {
    return Math.atan2(Math.sin(a), Math.cos(a));
  }

  _damp(cur, tgt, rate, dt) {
    return cur + (tgt - cur) * (1 - Math.exp(-rate * dt));
  }

  _poseFlippers() {
    const p = ((this._phase % 1) + 1) % 1;
    const theta = p < 0.58 ? (p / 0.58) * Math.PI : Math.PI + ((p - 0.58) / 0.42) * Math.PI;
    const c = Math.cos(theta);
    const s = Math.sin(theta);

    for (let i = 0; i < this._flippers.length; i++) {
      const f = this._flippers[i];
      if (f.isFront) {
        const flap = -0.08 + 0.56 * this._effort * c;
        const sweep = -0.38 + 0.34 * this._effort * c;
        const twist = 0.25 * s * this._effort;
        f.node.setLocalEulerAngles(
          (-f.side * flap) * math.RAD_TO_DEG,
          (f.side * sweep) * math.RAD_TO_DEG,
          twist * math.RAD_TO_DEG
        );
      } else {
        const kick = 0.16 * this._effort * Math.sin(theta - 1.1);
        f.node.setLocalEulerAngles(
          (f.side * kick) * math.RAD_TO_DEG,
          (f.side * -0.18) * math.RAD_TO_DEG,
          0
        );
      }
    }
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this._age += clampedDt;
    this._breathClock -= clampedDt;

    if (this._breathClock <= 0 && this._breathing <= 0) {
      this._breathing = 1;
      this._breathClock = 50 + Math.random() * 25;
    }

    if (this._layout) {
      this._layout.samplePath(this._u, this._target);
      if (this._breathing > 0) {
        this._target.y = -0.22;
        if (this.entity.getPosition().y > -0.45) {
          this._breathing = 0;
        }
      }

      const pos = this.entity.getPosition();
      this._toPlayer.copy(this._target).sub(pos);
      const dist = this._toPlayer.length();
      if (dist < 1.2) {
        this._u = (this._u + 0.015) % 1;
      }

      if (this._camera) {
        const pDist = this._camera.getPosition().distance(pos);
        if (!this._following && pDist < this.greetRadius && this._age > 3.5) {
          this._following = true;
        }
        const wantSpeed = this._following ? (pDist > 10 ? 0.18 : this.baseSpeed) : 0.12;
        this._speed = this._damp(this._speed, wantSpeed, 1.5, clampedDt);
      }

      const desiredYaw = Math.atan2(-this._toPlayer.z, this._toPlayer.x);
      const yawDiff = this._wrap(desiredYaw - this._yaw);
      this._yaw = this._wrap(this._yaw + yawDiff * Math.min(1, clampedDt * 1.4));
      const horiz = Math.hypot(this._toPlayer.x, this._toPlayer.z) || 1;
      const desiredPitch = math.clamp(Math.atan2(this._toPlayer.y, horiz), -0.45, 0.45);
      this._pitch = this._damp(this._pitch, desiredPitch, 2.0, clampedDt);
      this._roll = this._damp(this._roll, math.clamp(-yawDiff * 0.65, -0.45, 0.45), 2.5, clampedDt);

      this._forward.set(
        Math.cos(this._yaw) * Math.cos(this._pitch),
        Math.sin(this._pitch),
        -Math.sin(this._yaw) * Math.cos(this._pitch)
      );
      pos.addScaledVector(this._forward, this._speed * clampedDt);
      this.entity.setPosition(pos);
    }

    this.entity.setEulerAngles(
      this._roll * math.RAD_TO_DEG,
      this._yaw * math.RAD_TO_DEG,
      this._pitch * math.RAD_TO_DEG
    );

    if (this._neck && this._head) {
      this._headYaw = this._damp(this._headYaw, Math.sin(this._age * 0.45) * 0.18, 2.5, clampedDt);
      this._headPitch = this._damp(this._headPitch, Math.cos(this._age * 0.35) * 0.08, 2.5, clampedDt);
      this._neck.setLocalEulerAngles(0, this._headYaw * 0.45 * math.RAD_TO_DEG, this._headPitch * 0.45 * math.RAD_TO_DEG);
      this._head.setLocalEulerAngles(0, this._headYaw * 0.55 * math.RAD_TO_DEG, this._headPitch * 0.55 * math.RAD_TO_DEG);
    }

    this._effort = this._damp(this._effort, 0.35 + (this._speed / Math.max(0.1, this.baseSpeed)) * 0.65, 2.0, clampedDt);
    this._phase += clampedDt * (0.42 + this._effort * 0.38);
    this._poseFlippers();
  }
}
