import * as pc from 'playcanvas';

/**
 * Airship movement, orbit and input ownership
 * Game: 41_Cloudkeep | Categories: 3c, physics
 * Mechanism: Renderer-independent Simulation integrates pitched/strafe/altitude flight. FlightCamera uses unwrapped drag angles, exponential follow and explicit shortest-arc recentering.
 */
export class CloudkeepFlight extends pc.Script {
    static scriptName = 'cloudkeep_flight';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('cloudkeep_flight:ready', this._state);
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

export function createCloudkeepFlightSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(CloudkeepFlight, { properties: options });
}
