import * as pc from 'playcanvas';

/**
 * Tupi · Paddling fleet
 * Game: 56_Tupi | Categories: vehicle, animation
 * Mechanism: Original fleet, paddling and canoe modules with archived crew models and baked shapes. Time scaling, 1/3/6/12 canoes, camera presets and orbit controls.
 */
export class TupiPaddlingFleet extends pc.Script {
    static scriptName = 'tupi_paddling_fleet';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('tupi_paddling_fleet:ready', this._state);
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

export function createTupiPaddlingFleetSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(TupiPaddlingFleet, { properties: options });
}
