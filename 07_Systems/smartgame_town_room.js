import * as pc from 'playcanvas';

/**
 * Room dimensions and furnishing state
 * Game: 52_Smartgame_Town | Categories: world, gameplay
 * Mechanism: Room tiers define cell counts and upgrades; furnishing placement shares world/UI state inside the bundle.
 */
export class SmartgameTownRoom extends pc.Script {
    static scriptName = 'smartgame_town_room';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('smartgame_town_room:ready', this._state);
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

export function createSmartgameTownRoomSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SmartgameTownRoom, { properties: options });
}
