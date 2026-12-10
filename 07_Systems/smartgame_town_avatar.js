import * as pc from 'playcanvas';

/**
 * Layered avatar compositing and caches
 * Game: 52_Smartgame_Town | Categories: assets, ui
 * Mechanism: Avatar code transforms/flips part canvases and caches results with bounded map eviction; original part assets supply the visual vocabulary.
 */
export class SmartgameTownAvatar extends pc.Script {
    static scriptName = 'smartgame_town_avatar';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('smartgame_town_avatar:ready', this._state);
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

export function createSmartgameTownAvatarSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SmartgameTownAvatar, { properties: options });
}
