import { Script, Vec3, math } from 'playcanvas';
import { EYE, START, START_YAW } from './firefly_jar_world_layout.js';

/**
 * Root PlayCanvas v2+ orchestrator wiring camera, controls, time-of-day, audio, UI, and game flow for Firefly Jar.
 */
export class FireflyJarMain extends Script {
  static scriptName = 'fireflyJarMain';

  _controls = null;
  _tod = null;
  _flow = null;
  _audio = null;
  _ui = null;
  _cameraEntity = null;
  _jarEntity = null;

  initialize() {
    this._controls = this.entity.script?.fireflyJarControls || null;
    this._tod = this.entity.script?.fireflyJarTimeOfDay || null;
    this._flow = this.entity.script?.fireflyJarGameFlow || null;
    this._audio = this.entity.script?.fireflyJarAudioEngine || null;
    this._ui = this.entity.script?.fireflyJarUi || null;

    this._cameraEntity = this.app.root.findByName('Camera') || this.entity;
    this._jarEntity = this.app.root.findByName('MasonJarRoot') || null;

    if (this._controls) {
      this._controls.pos.copy(START);
      this._controls.yaw = START_YAW;
      this._controls.pitch = 0;
    }
    this._tod?.set(0);
    this._ui?.ready();
    this._ui?.showTitle(true);
  }

  update(dt) {
    this._audio?.update?.(dt);

    if (this._controls && this._cameraEntity) {
      const p = this._controls.pos;
      const bobY = Math.sin(this._controls.bob * 2) * 0.018 * Math.min(1, this._controls.speed);
      this._cameraEntity.setPosition(p.x, p.y + EYE + bobY, p.z);
      this._cameraEntity.setEulerAngles(
        this._controls.pitch * math.RAD_TO_DEG,
        this._controls.yaw * math.RAD_TO_DEG,
        0
      );
    }

    if (this._jarEntity && this._cameraEntity) {
      const fwd = this._cameraEntity.forward;
      const right = this._cameraEntity.right;
      const up = this._cameraEntity.up;
      const jp = new Vec3()
        .copy(this._cameraEntity.getPosition())
        .addScaled(fwd, 0.36)
        .addScaled(right, -0.14)
        .addScaled(up, -0.16);
      this._jarEntity.setPosition(jp);
    }
  }
}
