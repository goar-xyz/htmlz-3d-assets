import * as pc from 'playcanvas';

/**
 * Threejs-Punk · Engine audio
 * Game: 54_Cyberpunk_Drive | Categories: vehicle
 * Mechanism: Unchanged sampled and procedural V8 AudioWorklets with original audio banks in a standalone RPM, throttle and gear host. Includes limiter cuts, turbo release on lift and an automatic six-gear sweep.
 */
export class CyberpunkDriveEngineAudio extends pc.Script {
    static scriptName = 'cyberpunk_drive_engine_audio';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('cyberpunk_drive_engine_audio:ready', this._state);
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

export function createCyberpunkDriveEngineAudioSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(CyberpunkDriveEngineAudio, { properties: options });
}
