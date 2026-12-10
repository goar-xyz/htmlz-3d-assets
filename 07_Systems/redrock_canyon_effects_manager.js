import { Script, Vec3 } from 'playcanvas';

/**
 * Coordinates wheel dust emission, landing bursts, and boost/slip feedback
 * for the player rally vehicle in PlayCanvas v2+.
 */
export class RedrockCanyonEffectsManager extends Script {
  static scriptName = 'redrockCanyonEffectsManager';

  /** @attribute */
  carEntityName = 'RallyCar';

  /** @attribute */
  particleEntityName = 'ParticlePool';

  _car = null;
  _carEntity = null;
  _particles = null;
  _wasAirborne = false;
  _emitTimer = 0;
  _vel = new Vec3();

  initialize() {
    this._carEntity = this.app.root.findByName(this.carEntityName);
    this._car = this._carEntity?.script?.redrockCanyonCarPhysics || null;
    this._particles = this.app.root.findByName(this.particleEntityName)?.script?.redrockCanyonParticlePool || null;
  }

  update(dt) {
    if (!this._car || !this._carEntity || !this._particles) return;

    const pos = this._carEntity.getPosition();
    const back = this._carEntity.forward.clone().scale(-1.4);

    if (this._wasAirborne && !this._car.airborne) {
      // Landing burst
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        this._vel.set(Math.cos(ang) * 4.5, 1.6, Math.sin(ang) * 4.5);
        this._particles.emit(pos.clone().add(new Vec3(0, 0.25, 0)), this._vel, 0.85, 0.45);
      }
    }
    this._wasAirborne = this._car.airborne;

    if (!this._car.airborne && (this._car.speed > 10 || this._car.slipIntensity > 0.25)) {
      this._emitTimer += dt * (8 + this._car.slipIntensity * 18);
      while (this._emitTimer >= 1) {
        this._emitTimer -= 1;
        this._vel.set((Math.random() - 0.5) * 2.2, 1.2 + Math.random() * 1.4, (Math.random() - 0.5) * 2.2);
        this._particles.emit(pos.clone().add(back).add(new Vec3(0, 0.2, 0)), this._vel, 0.65, 0.32);
      }
    }
  }
}
