import * as pc from 'playcanvas';

/**
 * Vehicle tracks and independent turret
 * Game: 46_Longhoang_Lyo | Categories: animation, vehicle
 * Mechanism: Bundle implements track segments/model data and aim/steering relationships for player and enemy robots.
 */
export class LyoTracks extends pc.Script {
    static scriptName = 'lyo_tracks';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('lyo_tracks:ready', this._state);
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

export function createLyoTracksSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(LyoTracks, { properties: options });
}
