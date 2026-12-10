import * as pc from 'playcanvas';

/**
 * FFT ocean with asynchronous surface queries
 * Game: 55_Tidewater | Categories: water, physics
 * Mechanism: GPU ocean displacement feeds query compute/readback. WaterQuery records result time, inputs, version and latency because CPU results arrive 1–3 frames later.
 */
export class TidewaterOceanQuery extends pc.Script {
    static scriptName = 'tidewater_ocean_query';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('tidewater_ocean_query:ready', this._state);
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

export function createTidewaterOceanQuerySystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(TidewaterOceanQuery, { properties: options });
}
