import * as pc from 'playcanvas';

/**
 * Near-shore water and boat wakes
 * Game: 55_Tidewater | Categories: water, rendering
 * Mechanism: Dedicated near-shore and wake simulations participate in the ocean surface/query architecture.
 */
export class TidewaterShoreWake extends pc.Script {
    static scriptName = 'tidewater_shore_wake';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('tidewater_shore_wake:ready', this._state);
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

export function createTidewaterShoreWakeSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(TidewaterShoreWake, { properties: options });
}
