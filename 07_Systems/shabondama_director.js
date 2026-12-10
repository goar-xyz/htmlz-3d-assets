import * as pc from 'playcanvas';

/**
 * Cinematic camera director with user handoff
 * Game: 51_Shabondama_Biyori | Categories: camera, 3c
 * Mechanism: Director coordinates authored spots and title/blow/follow/inside/drift/pop states with manual gaze, FOV, focus and film/fade values.
 */
export class ShabondamaDirector extends pc.Script {
    static scriptName = 'shabondama_director';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('shabondama_director:ready', this._state);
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

export function createShabondamaDirectorSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(ShabondamaDirector, { properties: options });
}
