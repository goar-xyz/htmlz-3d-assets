import * as pc from 'playcanvas';

/**
 * Character locomotion and camera pipeline
 * Game: 45_Inkwave | Categories: 3c, animation
 * Mechanism: Actor, procedural character, camera rig and player input are separate modules but share movement/form/weapon state. Existing lab factories preserve this composition.
 */
export class Inkwave3c extends pc.Script {
    static scriptName = 'inkwave_3c';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('inkwave_3c:ready', this._state);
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

export function createInkwave3cSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(Inkwave3c, { properties: options });
}
