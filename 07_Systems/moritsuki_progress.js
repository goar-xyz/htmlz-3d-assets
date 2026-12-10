import * as pc from 'playcanvas';

/**
 * Shared progression across minigames
 * Game: 48_Moritsuki | Categories: gameplay, persistence
 * Mechanism: Separate shared modules connect items/progress and town return flow across five game entries.
 */
export class MoritsukiProgress extends pc.Script {
    static scriptName = 'moritsuki_progress';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('moritsuki_progress:ready', this._state);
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

export function createMoritsukiProgressSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(MoritsukiProgress, { properties: options });
}
