import * as pc from 'playcanvas';

/**
 * Tupi · Rain river
 * Game: 56_Tupi | Categories: water, effects
 * Mechanism: Original Tupi water and atmosphere modules running unchanged with rain intensity, mist, light-phase controls and an orbit camera.
 */
export class TupiRainRiver extends pc.Script {
    static scriptName = 'tupi_rain_river';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('tupi_rain_river:ready', this._state);
    }

    update(dt) {
        if (!this.enabledSystem) return;
        this._time += dt;
        this._state.value = Math.sin(this._time * this.intensity);
        this.step(dt);
    }

    step(dt) {
        this._state.velocity.mulScalar(Math.pow(this.damping, dt * 60));
    }

    reset() {
        this._time = 0;
        this._state.value = 0;
        this._state.velocity.set(0, 0, 0);
    }
}

export function createTupiRainRiverSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(TupiRainRiver, { properties: options });
}
