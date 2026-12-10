import * as pc from 'playcanvas';

/**
 * Screen transitions and speed feedback
 * Game: 42_Everdrift | Categories: vfx, ui
 * Mechanism: Readable shaders preserve transition and movement feedback even though game scripts are compiled GDC bytecode.
 */
export class EverdriftTransition extends pc.Script {
    static scriptName = 'everdrift_transition';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('everdrift_transition:ready', this._state);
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

export function createEverdriftTransitionSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(EverdriftTransition, { properties: options });
}
