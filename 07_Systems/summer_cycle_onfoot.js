import { Script, Vec3 } from 'playcanvas';
import { roadX, groundH, RAIL } from './summer_cycle_road.js';
import { clamp } from './summer_cycle_rng.js';

export class SummerCycleOnfoot extends Script {
  static scriptName = 'summerCycleOnfoot';

  /** @attribute */
  walkSpeed = 2.4;
  /** @attribute */
  runSpeed = 4.6;

  initialize() {
    this.mode = 'ride'; // ride | dismount | walk | mount
    this.blend = 0;
    this.side = 1;
    this.walkPos = new Vec3();
    this.walkYaw = 0;
    this.speed = 0;
    this.phase = 0;
    this.run = 0;
    this.colliders = [];
  }

  registerCollider(minX, maxX, minZ, maxZ) {
    this.colliders.push({ minX, maxX, minZ, maxZ });
  }

  toggle(bikePos, bikeYaw) {
    if (this.mode === 'ride') {
      this.mode = 'dismount';
      const sx = Math.cos(bikeYaw);
      const sz = -Math.sin(bikeYaw);
      this.walkPos.set(bikePos.x - sx * 0.65, 0, bikePos.z - sz * 0.65);
      this.walkYaw = bikeYaw;
    } else if (this.mode === 'walk') {
      this.mode = 'mount';
    }
  }

  step(dt, input, bikePos, bikeYaw) {
    if (this.mode === 'ride') {
      this.blend = 0;
      return;
    }
    if (this.mode === 'dismount') {
      this.blend = Math.min(1, this.blend + dt * 2.5);
      if (this.blend >= 1) this.mode = 'walk';
      return;
    }
    if (this.mode === 'mount') {
      this.blend = Math.max(0, this.blend - dt * 2.5);
      if (this.blend <= 0) this.mode = 'ride';
      return;
    }

    const fwd = (input?.throttle || 0) - (input?.brake || 0);
    const turn = input?.steer || 0;
    this.walkYaw += turn * 2.4 * dt;

    const sprinting = Boolean(input?.sprint);
    this.run += ((sprinting ? 1 : 0) - this.run) * Math.min(1, dt * 6);
    const maxV = sprinting ? this.runSpeed : this.walkSpeed;
    const targetV = fwd * maxV;
    this.speed += (Math.abs(targetV) - this.speed) * Math.min(1, dt * 8);

    if (Math.abs(fwd) > 0.01) {
      const dir = Math.sign(fwd);
      const nx = this.walkPos.x - Math.sin(this.walkYaw) * this.speed * dir * dt;
      const nz = this.walkPos.z - Math.cos(this.walkYaw) * this.speed * dir * dt;
      if (!this._hitsCollider(nx, nz)) {
        this.walkPos.x = nx;
        this.walkPos.z = nz;
      }
      this.phase += this.speed * 2.4 * dt;
    }

    const u = this.walkPos.x - roadX(this.walkPos.z);
    this.walkPos.y = groundH(clamp(u, -RAIL * 3, RAIL * 3), this.walkPos.z);
  }

  _hitsCollider(x, z) {
    const r = 0.35;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
    }
    return false;
  }
}
