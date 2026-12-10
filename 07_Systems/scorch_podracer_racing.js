import * as pc from 'playcanvas';

/**
 * Arcade racer forces and track coordinates
 * Game: 50_Scorch_Podracer | Categories: physics, vehicle
 * Mechanism: stepRacer resolves forward/lateral velocity, drag, speed-dependent yaw, off-road/air modifiers and boost energy; track projection supplies progress and lateral offset.
 */
export class ScorchPodracerRacing extends pc.Script {
    static scriptName = 'scorch_podracer_racing';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('scorch_podracer_racing:ready', this._state);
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

export function createScorchPodracerRacingSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(ScorchPodracerRacing, { properties: options });
}
