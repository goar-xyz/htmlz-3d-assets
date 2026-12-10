import * as pc from 'playcanvas';

/**
 * Ordered simulation/render stages
 * Game: 40_Arkenfall | Categories: architecture, performance
 * Mechanism: Named numeric stage order places input/player/combat/enemies before camera/effects/audio/UI and final render.
 */
export class ArkenfallSchedule extends pc.Script {
    static scriptName = 'arkenfall_schedule';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('arkenfall_schedule:ready', this._state);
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

export function createArkenfallScheduleSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(ArkenfallSchedule, { properties: options });
}
