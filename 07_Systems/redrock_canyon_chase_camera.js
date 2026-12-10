import { Script, Vec3, math } from 'playcanvas';

/**
 * Dynamic rally chase camera with speed-reactive FOV, look-back toggle,
 * and smooth spring-damped boom for PlayCanvas v2+.
 */
export class RedrockCanyonChaseCamera extends Script {
  static scriptName = 'redrockCanyonChaseCamera';

  /** @attribute */
  targetEntityName = 'RallyCar';

  /** @attribute */
  distance = 8.4;

  /** @attribute */
  height = 2.65;

  /** @attribute */
  lookAhead = 5.5;

  /** @attribute */
  baseFov = 58;

  /** @attribute */
  maxFov = 74;

  /** @attribute */
  stiffness = 9.0;

  _target = null;
  _carPhysics = null;
  _camCollide = null;
  _desiredPos = new Vec3();
  _lookPos = new Vec3();
  _curPos = new Vec3();
  _initializedPos = false;

  initialize() {
    this._target = this.app.root.findByName(this.targetEntityName);
    this._carPhysics = this._target?.script?.redrockCanyonCarPhysics || null;
    this._camCollide = this.entity.script?.redrockCanyonCameraCollision || null;
  }

  update(dt) {
    if (!this._target) return;
    const tPos = this._target.getPosition();
    const forward = this._target.forward;
    const input = this.app.root.findByName('GameManager')?.script?.redrockCanyonInputSystem;
    const lookBack = !!input?.lookBack;

    const dirSign = lookBack ? -1 : 1;
    this._desiredPos.copy(tPos)
      .addScaled(forward, -this.distance * dirSign)
      .add(new Vec3(0, this.height, 0));

    if (this._camCollide) {
      this._desiredPos = this._camCollide.resolveOcclusion(tPos, this._desiredPos);
    }

    if (!this._initializedPos) {
      this._curPos.copy(this._desiredPos);
      this._initializedPos = true;
    } else {
      const alpha = 1 - Math.exp(-this.stiffness * dt);
      this._curPos.lerp(this._curPos, this._desiredPos, alpha);
    }

    this.entity.setPosition(this._curPos);

    this._lookPos.copy(tPos)
      .addScaled(forward, this.lookAhead * dirSign)
      .add(new Vec3(0, 1.1, 0));
    this.entity.lookAt(this._lookPos);

    if (this.entity.camera && this._carPhysics) {
      const speedRatio = math.clamp(this._carPhysics.speed / 48, 0, 1);
      const targetFov = math.lerp(this.baseFov, this.maxFov, speedRatio);
      this.entity.camera.fov = math.lerp(this.entity.camera.fov, targetFov, 1 - Math.exp(-6 * dt));
    }
  }
}
