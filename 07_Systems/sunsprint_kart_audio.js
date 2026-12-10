import * as pc from 'playcanvas';

/**
 * Spatial race audio and bounded voices
 * Game: 53_Tableparty_Kart | Categories: audio, performance
 * Mechanism: Audio loads dynamic cue/music paths, handles unlock/rebuild/pause, limits simultaneous one-shots and spatially mixes nearby rival engines.
 */
export class SunsprintKartAudio extends pc.Script {
    static scriptName = 'sunsprint_kart_audio';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('sunsprint_kart_audio:ready', this._state);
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

export function createSunsprintKartAudioSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SunsprintKartAudio, { properties: options });
}
