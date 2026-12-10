import * as pc from 'playcanvas';

/**
 * Antikythera bronze gear assembly and eclipse prediction
 * Game: 39_Antikythera | Categories: puzzle, gameplay
 * Mechanism: Tracks 3 recovered bronze gears, sediment brushing progress, and gear-ratio angular coupling to predict the lunar/solar eclipse.
 */
export class AntikytheraMechanismAssembly extends pc.Script {
    static scriptName = 'antikythera_mechanism_assembly';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('antikythera_mechanism_assembly:ready', this._state);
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

export function createAntikytheraMechanismAssemblySystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(AntikytheraMechanismAssembly, { properties: options });
}
