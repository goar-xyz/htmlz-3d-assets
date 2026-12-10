import { Script, Vec3, math } from 'playcanvas';
import { heightAt, START, START_YAW } from './firefly_jar_world_layout.js';

const ease = (x) => {
  x = math.clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};

/**
 * Fixed-timestep cinematic camera & autopilot sequence director for Firefly Jar.
 */
export class FireflyJarDirector extends Script {
  static scriptName = 'fireflyJarDirector';

  active = false;
  filmTime = 0;
  duration = 45.0;
  _controls = null;
  _flow = null;
  _tod = null;
  _lead = new Vec3();

  initialize() {
    this._controls = this.entity.script?.fireflyJarControls || null;
    this._flow = this.entity.script?.fireflyJarGameFlow || null;
    this._tod = this.entity.script?.fireflyJarTimeOfDay || null;
  }

  pose(x, z, yaw, pitch) {
    if (!this._controls) return;
    this._controls.pos.set(x, heightAt(x, z), z);
    this._controls.yaw = yaw;
    this._controls.pitch = pitch;
    this._controls.vel.set(0, 0, 0);
    this._controls.speed = 0;
  }

  startSequence() {
    this.active = true;
    this.filmTime = 0;
    this.pose(START.x, START.z, START_YAW, 0.08);
    this._tod?.set(0.05);
  }

  update(dt) {
    if (!this.active) return;
    this.filmTime += dt;
    const t = math.clamp(this.filmTime / this.duration, 0, 1);
    this._tod?.set(ease(t));
    if (this._controls) {
      this._controls.autopilot = this.filmTime > 3 && this.filmTime < 35 ? { x: 0, y: 0.45 } : { x: 0, y: 0 };
    }
    if (this.filmTime >= this.duration) {
      this.active = false;
    }
  }
}
