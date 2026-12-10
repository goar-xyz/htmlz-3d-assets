import { Script, Vec3, math } from 'playcanvas';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class SkyIslandsFlightPhysics extends Script {
  static scriptName = 'skyIslandsFlightPhysics';

  baseSpeed = 14;
  maxSpeed = 60;
  accelRate = 13;
  strafeSpeed = 14;
  verticalSpeed = 12;
  lookSensitivity = 0.0021;
  baseFov = 56;
  maxFovBoost = 14;
  boundaryRadius = 2400;
  minAltitude = -175;
  maxAltitude = 800;
  active = true;

  initialize() {
    this.pos = this.entity.getPosition().clone();
    this.vel = new Vec3();
    this.targetVel = new Vec3();
    this.yaw = 0;
    this.pitch = 0;
    this.targetYaw = 0;
    this.targetPitch = 0;
    this.roll = 0;
    this.speed = this.baseSpeed;
    this.fov = this.baseFov;
    this.keys = Object.create(null);
    this.pointerLocked = false;
    this.islands = [
      { p: [0, 30, 0], R: 95, D: 115 },
      { p: [-235, 95, -120], R: 58, D: 80 },
      { p: [143, 6, -62], R: 66, D: 92 },
      { p: [150, 120, 210], R: 44, D: 62 },
      { p: [-150, -30, 230], R: 38, D: 55 },
      { p: [40, 180, -420], R: 75, D: 105 },
    ];

    this._onSetMode = (isFlight) => {
      this.active = Boolean(isFlight);
    };
    this._onRegisterIslands = (list) => {
      if (Array.isArray(list)) this.islands = list;
    };
    this._onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = true;
      if (k === ' ' && this.active) e.preventDefault();
    };
    this._onKeyUp = (e) => {
      this.keys[e.key.toLowerCase()] = false;
    };
    this._onBlur = () => {
      for (const k in this.keys) this.keys[k] = false;
    };
    this._onPointerMove = (e) => {
      if (!this.active) return;
      if (this.pointerLocked || (e.buttons & 1) || e.pointerType === 'touch') {
        this.targetYaw -= e.movementX * this.lookSensitivity;
        this.targetPitch = clamp(this.targetPitch - e.movementY * this.lookSensitivity, -1.4, 1.4);
      }
    };
    this._onPointerLockChange = () => {
      if (typeof document !== 'undefined') {
        this.pointerLocked = Boolean(document.pointerLockElement);
      }
    };

    this.app.on('sky_islands:set_flight_active', this._onSetMode);
    this.app.on('sky_islands:register_islands', this._onRegisterIslands);
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);
      window.addEventListener('pointermove', this._onPointerMove);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('pointerlockchange', this._onPointerLockChange);
    }
    this.on('destroy', () => this.cleanup());
  }

  _key(a, b) {
    return this.keys[a] || this.keys[b] ? 1 : 0;
  }

  update(dt) {
    if (!this.active) return;
    const step = Math.min(dt, 0.05);
    const k = 1 - Math.exp(-step * 8);
    const dy = this.targetYaw - this.yaw;

    this.yaw += dy * k;
    this.pitch += (this.targetPitch - this.pitch) * k;
    this.roll += (clamp(dy * 0.9, -0.3, 0.3) - this.roll) * (1 - Math.exp(-step * 2.2));
    this.speed = clamp(this.speed + (this._key('w', 'arrowup') - this._key('s', 'arrowdown')) * this.accelRate * step, 0, this.maxSpeed);

    const cp = Math.cos(this.pitch);
    const sy = Math.sin(this.yaw);
    const cy = Math.cos(this.yaw);
    const strafe = (this._key('d', 'arrowright') - this._key('a', 'arrowleft')) * this.strafeSpeed;
    const vert = (this._key(' ', 'e') - this._key('shift', 'q')) * this.verticalSpeed;

    this.targetVel.set(
      -sy * cp * this.speed + cy * strafe,
      Math.sin(this.pitch) * this.speed + vert,
      -cy * cp * this.speed - sy * strafe
    );
    this.vel.lerp(this.vel, this.targetVel, 1 - Math.exp(-step * 1.6));
    this.pos.add2(this.pos, this.vel.clone().mulScalar(step));

    const hr = Math.hypot(this.pos.x, this.pos.z + 150);
    if (hr > this.boundaryRadius) {
      this.pos.x *= this.boundaryRadius / hr;
      this.pos.z = ((this.pos.z + 150) * this.boundaryRadius) / hr - 150;
    }
    this.pos.y = clamp(this.pos.y, this.minAltitude, this.maxAltitude);

    for (const isl of this.islands) {
      const lx = this.pos.x - isl.p[0];
      const lz = this.pos.z - isl.p[2];
      if (Math.abs(lx) > isl.R * 1.1 || Math.abs(lz) > isl.R * 1.1) continue;
      const ro = typeof isl.rho === 'function' ? isl.rho(lx, lz) : Math.hypot(lx, lz) / isl.R;
      if (ro > 1.05) continue;
      const topOffset = typeof isl.top === 'function' ? isl.top(lx, lz) : 0;
      const top = isl.p[1] + topOffset + 1.7;
      const bot = isl.p[1] - 8 - isl.D * 0.95 * Math.max(0, 1 - ro * ro);

      if (this.pos.y < top && this.pos.y > top - 8) {
        this.pos.y += (top - this.pos.y) * Math.min(1, step * 8);
        if (this.vel.y < 0) this.vel.y *= 0.8;
      } else if (this.pos.y <= top - 8 && this.pos.y > bot) {
        const l = Math.hypot(lx, lz) + 1e-3;
        const push = Math.min(1, step * 6) * (1.06 - ro) * isl.R;
        this.pos.x += (lx / l) * push;
        this.pos.z += (lz / l) * push;
      }
    }

    this.fov += (this.baseFov + Math.min(this.maxFovBoost, this.vel.length() * 0.2) - this.fov) * (1 - Math.exp(-step * 1.5));

    this.entity.setPosition(this.pos);
    this.entity.setEulerAngles(this.pitch * math.RAD_TO_DEG, this.yaw * math.RAD_TO_DEG, this.roll * math.RAD_TO_DEG);
    if (this.entity.camera) {
      this.entity.camera.fov = this.fov;
    }

    this.app.fire('sky_islands:flight_telemetry', {
      speed: 13 + this.vel.length() * 0.9,
      position: this.pos,
    });
  }

  cleanup() {
    this.app.off('sky_islands:set_flight_active', this._onSetMode);
    this.app.off('sky_islands:register_islands', this._onRegisterIslands);
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('blur', this._onBlur);
      window.removeEventListener('pointermove', this._onPointerMove);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    }
  }
}
