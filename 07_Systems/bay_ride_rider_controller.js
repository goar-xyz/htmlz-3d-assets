import { Script, Vec3, math } from 'playcanvas';

/**
 * Rider locomotion and boat boarding controller for Bay Ride.
 * Handles on-foot walking, sprinting, jumping, boarding/disembarking, and anim state updates.
 */
export class BayRideRiderController extends Script {
  static scriptName = 'bayRideRiderController';

  /** @attribute */
  walkSpeed = 3.2;

  /** @attribute */
  runSpeed = 6.0;

  /** @attribute */
  jumpVelocity = 5.4;

  /** @attribute */
  gravity = 16.5;

  /** @attribute */
  boardDistance = 3.2;

  /** @attribute */
  boatEntityName = 'Skiff';

  /** @attribute */
  cameraEntityName = 'Camera';

  mode = 'onfoot'; // 'onfoot' | 'seated'
  yaw = 0;

  _vel = new Vec3();
  _pos = new Vec3();
  _grounded = true;
  _groundY = 0;
  _boatEntity = null;
  _boatPhysics = null;
  _cameraEntity = null;
  _input = null;

  initialize() {
    this._pos.copy(this.entity.getPosition());
    this._groundY = this._pos.y;
    this._boatEntity = this.app.root.findByName(this.boatEntityName);
    if (this._boatEntity?.script?.bayRideBoatPhysics) {
      this._boatPhysics = this._boatEntity.script.bayRideBoatPhysics;
    }
    this._cameraEntity = this.app.root.findByName(this.cameraEntityName);
    this._input = this.app.root.findByName('InputManager')?.script?.bayRideInput || null;
  }

  toggleBoarding() {
    if (!this._boatEntity) return;
    if (this.mode === 'seated') {
      this.mode = 'onfoot';
      if (this._boatPhysics) {
        this._boatPhysics.isOccupied = false;
        this._boatPhysics.throttle = 0;
        this._boatPhysics.steer = 0;
      }
      const boatPos = this._boatEntity.getPosition();
      this._pos.set(boatPos.x + 1.4, boatPos.y + 0.6, boatPos.z);
      this._vel.set(0, 0, 0);
      this.entity.setPosition(this._pos);
      this._setAnimState('idle');
    } else {
      const dist = this._pos.distance(this._boatEntity.getPosition());
      if (dist <= this.boardDistance) {
        this.mode = 'seated';
        if (this._boatPhysics) this._boatPhysics.isOccupied = true;
        this._setAnimState('sit_tiller');
      }
    }
  }

  _setAnimState(stateName) {
    const anim = this.entity.anim;
    if (anim && typeof anim.setBoolean === 'function') {
      anim.setBoolean('isSeated', stateName === 'sit_tiller');
      anim.setBoolean('isRunning', stateName === 'run');
      anim.setBoolean('isWalking', stateName === 'walk');
      anim.setBoolean('isJumping', stateName === 'jump');
    }
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    const moveX = this._input ? this._input.moveX : 0;
    const moveY = this._input ? this._input.moveY : 0;
    const sprint = this._input ? this._input.sprint : false;
    const jumpPressed = this._input ? this._input.consumeJump() : false;
    const interactPressed = this._input ? this._input.consumeInteract() : false;

    if (interactPressed) this.toggleBoarding();

    if (this.mode === 'seated' && this._boatEntity) {
      if (this._boatPhysics) {
        this._boatPhysics.throttle = moveY;
        this._boatPhysics.steer = moveX;
      }
      // Seat offset in boat local coordinates (port side stern bench)
      const seatLocal = new Vec3(-0.3, 0.05, 1.3);
      const worldSeat = this._boatEntity.getWorldTransform().transformPoint(seatLocal);
      this.entity.setPosition(worldSeat);
      this.entity.setRotation(this._boatEntity.getRotation());
      this._setAnimState('sit_tiller');
      return;
    }

    // On-foot movement relative to camera yaw
    let camYaw = 0;
    if (this._cameraEntity?.script?.bayRideChaseCamera) {
      camYaw = this._cameraEntity.script.bayRideChaseCamera.yaw;
    }

    const inputLen = Math.hypot(moveX, moveY);
    if (inputLen > 0.01) {
      const nx = moveX / Math.max(1, inputLen);
      const ny = moveY / Math.max(1, inputLen);
      const sinY = Math.sin(camYaw);
      const cosY = Math.cos(camYaw);
      const wx = nx * cosY + ny * sinY;
      const wz = -nx * sinY + ny * cosY;
      const spd = sprint ? this.runSpeed : this.walkSpeed;
      this._vel.x = wx * spd;
      this._vel.z = wz * spd;
      const targetYaw = Math.atan2(wx, wz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, 12 * clampedDt);
      this._setAnimState(sprint ? 'run' : 'walk');
    } else {
      this._vel.x *= Math.exp(-14 * clampedDt);
      this._vel.z *= Math.exp(-14 * clampedDt);
      if (this._grounded) this._setAnimState('idle');
    }

    if (jumpPressed && this._grounded) {
      this._vel.y = this.jumpVelocity;
      this._grounded = false;
      this._setAnimState('jump');
    }

    this._vel.y -= this.gravity * clampedDt;
    this._pos.addScaled(this._vel, clampedDt);

    if (this._pos.y <= this._groundY) {
      this._pos.y = this._groundY;
      this._vel.y = 0;
      this._grounded = true;
    }

    this.entity.setPosition(this._pos);
    this.entity.setEulerAngles(0, this.yaw * math.RAD_TO_DEG, 0);
  }
}
