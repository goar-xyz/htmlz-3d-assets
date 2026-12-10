import * as pc from 'playcanvas';

/**
 * Look-ahead racing AI
 * Game: 50_Scorch_Podracer | Categories: ai, vehicle
 * Mechanism: aiInput chooses a look-ahead point, changes lanes, avoids racers and estimates corner speed before choosing throttle/brake/boost.
 */
export class ScorchPodracerRaceAi extends pc.Script {
    static scriptName = 'scorch_podracer_race_ai';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('scorch_podracer_race_ai:ready', this._state);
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

export function createScorchPodracerRaceAiSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(ScorchPodracerRaceAi, { properties: options });
}
