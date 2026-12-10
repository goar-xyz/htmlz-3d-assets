import * as pc from 'playcanvas';

/**
 * Weapon events and audiovisual feedback
 * Game: 45_Inkwave | Categories: combat, audio, vfx
 * Mechanism: Weapons, effect hooks and audio are separated files around gameplay events; existing lab work distinguishes presentation sequences from damage rules.
 */
export class InkwaveWeapons extends pc.Script {
    static scriptName = 'inkwave_weapons';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('inkwave_weapons:ready', this._state);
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

export function createInkwaveWeaponsSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(InkwaveWeapons, { properties: options });
}
