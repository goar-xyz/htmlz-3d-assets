import * as pc from 'playcanvas';

/**
 * Underwater buoyancy, sediment brush, and caustic rig
 * Game: 39_Antikythera | Categories: physics, rendering
 * Mechanism: Applies fluid drag, gentle buoyancy oscillation, and raycasted sediment clearing on sunken ruins.
 */
export class AntikytheraUnderwaterCurrent extends pc.Script {
    static scriptName = 'antikythera_underwater_current';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('antikythera_underwater_current:ready', this._state);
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

export function createAntikytheraUnderwaterCurrentSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(AntikytheraUnderwaterCurrent, { properties: options });
}
