import { Script, Entity, Vec2, Vec3, Color, StandardMaterial } from 'playcanvas';
import { windAt } from './balloon_ride_wind.js';

export class BalloonRideWindFx extends Script {
  static scriptName = 'balloonRideWindFx';

  moteCount = 48;
  radius = 45;

  initialize() {
    this.time = 0;
    this.motes = [];
    this._wind = new Vec2();
    const mat = new StandardMaterial();
    mat.diffuse = new Color(0.95, 0.96, 0.98);
    mat.emissive = new Color(0.35, 0.38, 0.42);
    mat.opacity = 0.45;
    mat.blendType = 2; // BLEND_NORMAL
    mat.update();

    for (let i = 0; i < this.moteCount; i++) {
      const e = new Entity(`balloon_ride_wind_mote_${i}`);
      e.addComponent('render', { type: 'box', material: mat });
      e.setLocalScale(0.06, 0.06, 1.4);
      e.setLocalPosition(
        (Math.random() - 0.5) * this.radius * 2,
        (Math.random() - 0.5) * 30 + 10,
        (Math.random() - 0.5) * this.radius * 2
      );
      this.entity.addChild(e);
      this.motes.push(e);
    }
  }

  update(dt) {
    this.time += dt;
    const center = this.entity.getPosition();
    windAt(center.x, center.y, center.z, this.time, this._wind);
    const yaw = Math.atan2(this._wind.x, this._wind.y) * (180 / Math.PI);
    const speed = this._wind.length();

    for (const m of this.motes) {
      const p = m.getLocalPosition();
      p.x += this._wind.x * dt * 1.4;
      p.z += this._wind.y * dt * 1.4;
      if (Math.abs(p.x) > this.radius) p.x = -Math.sign(p.x) * this.radius;
      if (Math.abs(p.z) > this.radius) p.z = -Math.sign(p.z) * this.radius;
      m.setLocalPosition(p);
      m.setLocalEulerAngles(0, yaw, 0);
      m.setLocalScale(0.05, 0.05, Math.max(0.6, speed * 0.4));
    }
  }
}
