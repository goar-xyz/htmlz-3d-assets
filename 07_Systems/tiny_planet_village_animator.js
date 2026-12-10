import { Script, Vec3 } from 'playcanvas';

/**
 * Village landmark animator for Tiny Planet.
 * Drives continuous rotation of windmill sails, lighthouse beacon sweep,
 * and gentle wave bobbing for moored rowing boats.
 */
export class TinyPlanetVillageAnimator extends Script {
  static scriptName = 'tinyPlanetVillageAnimator';

  /** @attribute */
  sailRpm = 6.5;

  /** @attribute */
  beaconRpm = 4.0;

  /** @attribute */
  boatBobAmplitude = 0.08;

  _time = 0;
  _sails = null;
  _beacon = null;
  _boat = null;
  _boatBaseY = 0;

  initialize() {
    this._sails = this.app.root.findByName('windmill_sails');
    this._beacon = this.app.root.findByName('lighthouse_beacon');
    this._boat = this.app.root.findByName('tiny_planet_rowing_boat');
    if (this._boat) {
      this._boatBaseY = this._boat.getLocalPosition().y;
    }
  }

  update(dt) {
    this._time += dt;
    if (this._sails) {
      this._sails.rotateLocal(0, 0, this.sailRpm * 6.0 * dt);
    }
    if (this._beacon) {
      this._beacon.rotateLocal(0, this.beaconRpm * 6.0 * dt, 0);
    }
    if (this._boat) {
      const p = this._boat.getLocalPosition();
      const bob = Math.sin(this._time * 1.9) * this.boatBobAmplitude;
      const roll = Math.sin(this._time * 1.45) * 2.8;
      const pitch = Math.cos(this._time * 1.15) * 1.6;
      this._boat.setLocalPosition(p.x, this._boatBaseY + bob, p.z);
      this._boat.setLocalEulerAngles(pitch, 0, roll);
    }
  }
}
