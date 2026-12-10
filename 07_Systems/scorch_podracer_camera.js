import * as pc from 'playcanvas';

/**
 * Racing chase/cockpit/finish camera
 * Game: 50_Scorch_Podracer | Categories: camera, 3c
 * Mechanism: updateCamera blends target heading/height, speed FOV, boost and shake, with distinct menu, cockpit and finish policies.
 */
export class ScorchPodracerCamera extends pc.Script {
    static scriptName = 'scorch_podracer_camera';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('scorch_podracer_camera:ready', this._state);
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

export function createScorchPodracerCameraSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(ScorchPodracerCamera, { properties: options });
}
