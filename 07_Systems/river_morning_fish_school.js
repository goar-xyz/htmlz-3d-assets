import { Script, Vec3 } from 'playcanvas';

/**
 * River trout schooling simulation with habitat bounds, flow alignment, and bobber curiosity.
 */
export class RiverMorningFishSchool extends Script {
  static scriptName = 'riverMorningFishSchool';

  /** @attribute */
  waterSystemEntityName = 'RiverWater';

  /** @attribute */
  fishCount = 14;

  /** @attribute */
  swimSpeed = 0.75;

  _water = null;
  _agents = [];
  _bobber = null;
  _time = 0;

  initialize() {
    this._water = this.app.root.findByName(this.waterSystemEntityName)?.script?.riverMorningWaterSystem || null;
    this.app.on('riverMorning:fishingState', (snap) => {
      this._bobber = snap.state === 'drifting' || snap.state === 'biting' ? snap.bobberPos : null;
    });

    const children = this.entity.children || [];
    for (let i = 0; i < Math.max(children.length, this.fishCount); i++) {
      const ent = children[i] || null;
      const x = -18 + (i / Math.max(1, this.fishCount)) * 46;
      const z = (Math.sin(i * 2.17) * 3.5);
      this._agents.push({
        entity: ent,
        pos: new Vec3(x, -0.45 - (i % 3) * 0.25, z),
        yaw: 0,
        phase: i * 1.1,
        baseX: x,
      });
    }
  }

  update(dt) {
    this._time += dt;
    for (const a of this._agents) {
      a.phase += dt * 4.5;
      let targetX = a.baseX + Math.sin(this._time * 0.35 + a.phase) * 2.5;
      let targetZ = Math.cos(this._time * 0.28 + a.phase * 0.7) * 3.0;

      if (this._bobber && a.pos.distance(this._bobber) < 5.5) {
        targetX = this._bobber.x;
        targetZ = this._bobber.z;
      }

      const dx = targetX - a.pos.x;
      const dz = targetZ - a.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      const step = Math.min(d, this.swimSpeed * dt);
      a.pos.x += (dx / d) * step;
      a.pos.z += (dz / d) * step;

      if (this._water) {
        const s = this._water.sampleRiver(a.pos.x, a.pos.z);
        a.pos.y = s.waterY - Math.min(0.9, Math.max(0.22, s.depth * 0.55));
      }

      a.yaw = Math.atan2(dx, dz) * (180 / Math.PI) + Math.sin(a.phase) * 6;
      if (a.entity) {
        a.entity.setPosition(a.pos);
        a.entity.setEulerAngles(0, a.yaw, 0);
      }
    }
  }
}
